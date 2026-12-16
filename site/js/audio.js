// QUANTA — generative ambient synth (Web Audio port of quanta.py `Synth`).
//
// Graph (all native nodes, no worklets):
//   pad voices (3 osc each) -> panner -> padLowpass(bright) -> dryBus
//   sub bass (+breathing LFO) ------------------------------> dryBus
//   FM plucks/bells (per-note voices) -> pluckLowpass -> dryBus (0.6) + sendBus (1.0)
//   breathing noise -> band filter -> sendBus
//   cataclysm sweep -> dryBus (0.5) + sendBus
//   sendBus -> cross-fed damped echo (331 ms / 493 ms) -> mix
//           -> ConvolverNode (generated decaying-noise IR) -> mix
//   mix -> compressor (limiter) -> soft ceiling -> fade-in -> volume -> mute -> destination
//
// Scheduling is a classic lookahead scheduler: a setInterval (~25 ms) schedules a
// 16th-note grid ~120 ms ahead on audioContext.currentTime.

export const SCALES = [
  ['minor pentatonic', [0, 3, 5, 7, 10]],
  ['phrygian', [0, 1, 3, 5, 7, 8, 10]],
  ['hirajoshi', [0, 2, 3, 7, 8]],
  ['dorian', [0, 2, 3, 5, 7, 9, 10]],
  ['major pentatonic', [0, 2, 4, 7, 9]],
  ['lydian', [0, 2, 4, 6, 7, 9, 11]],
  ['whole tone', [0, 2, 4, 6, 8, 10]],
];

const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

export function mtof(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function noteName(midi) {
  const m = Math.round(midi);
  return NOTE_NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
}

// ───────────────────────────── helpers ──────────────────────────────────────
const TICK_MS = 25;          // scheduler wake-up interval
const LOOKAHEAD = 0.12;      // seconds scheduled ahead
const MAX_PENDING = 16;      // queued cues
const MAX_PLUCKS = 14;       // simultaneous pluck voices
const PAD_VOICES = 4;
const PAD_PANS = [-0.55, 0.55, -0.2, 0.2];
// [ratio, modulation index, decay seconds] — pluck, bell, soft low thump
const TIMBRES = [[2.0, 1.2, 0.7], [3.5, 2.6, 1.8], [1.0, 0.7, 0.35]];

const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
const num = (x, d) => (typeof x === 'number' && Number.isFinite(x) ? x : d);

function mulberry32(a) {
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function safeDisconnect(...nodes) {
  for (const n of nodes) {
    try { n.disconnect(); } catch (_) { /* already disconnected */ }
  }
}

function safeStop(osc, when) {
  try { osc.stop(when); } catch (_) { /* not started / already stopped */ }
}

/** Decaying-noise impulse response: stereo, progressively darker tail. */
function makeImpulse(ctx, seconds = 3.4, rng = Math.random) {
  const sr = ctx.sampleRate;
  const len = Math.floor(seconds * sr);
  const buf = ctx.createBuffer(2, len, sr);
  const rt60 = seconds * 0.85;
  const k = Math.log(1000) / rt60;           // -60 dB at rt60
  const pre = Math.floor(0.018 * sr);         // pre-delay
  const fadeIn = Math.floor(0.012 * sr);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let lp = 0;
    for (let i = pre; i < len; i++) {
      const t = (i - pre) / sr;
      // one-pole lowpass whose cutoff falls over time (air absorption)
      const a = clamp(0.55 * Math.exp(-t * 0.9) + 0.06, 0.06, 0.6);
      lp += a * ((rng() * 2 - 1) - lp);
      const fi = Math.min(1, (i - pre) / fadeIn);
      d[i] = lp * Math.exp(-k * t) * fi;
    }
  }
  return buf;
}

function makeNoiseBuffer(ctx, seconds, rng) {
  const len = Math.floor(seconds * ctx.sampleRate);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = rng() * 2 - 1;
  return buf;
}

/** Soft ceiling: y = x - x^5/5 (linear to ~0.6, hard ceiling 0.8 at |x|>=1). */
function makeCeilingCurve() {
  const n = 4097;
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    c[i] = x - Math.pow(x, 5) / 5;
  }
  return c;
}

// ───────────────────────────── engine ───────────────────────────────────────
export class SoundEngine {
  constructor({ context = null, seed = null } = {}) {
    this._ownCtx = !context;
    this.ctx = context;
    this._offline = !!context && typeof context.startRendering === 'function';
    this._built = false;
    this._disposed = false;
    this._muted = false;
    this._volume = 0.8;
    this._timer = null;
    this._streamDest = null;
    this._latest = null;          // last score received
    this._cache = new Map();      // param-key -> last target (skip redundant automation)
    this._rng = mulberry32(seed == null ? (Math.random() * 4294967296) >>> 0 : seed >>> 0);

    // sequencer state
    this.pending = [];
    this.plucks = [];
    this.nextTick = 0;
    this.tickN = 0;
    this.deg = 0;
    this.bpm = 80;
    this.arp = 0.2;
    this.root = 45;
    this.scale = [0, 3, 5, 7, 10];
    this._lastSweep = -1e9;
    this._lastResume = 0;
  }

  // ── public API ────────────────────────────────────────────────────────────
  async start() {
    if (this._disposed) return;
    this._ensureContext();
    this._build();
    if (!this._offline) {
      try { await this.ctx.resume(); } catch (_) { /* needs a gesture; retried by scheduler */ }
      if (!this._timer) {
        this.nextTick = this.ctx.currentTime + 0.08;
        this._timer = setInterval(() => this._pump(), TICK_MS);
      }
    }
    if (this._latest) this._apply(this._latest, this.ctx.currentTime);
  }

  get running() {
    return !!this.ctx && this.ctx.state === 'running' && !this._muted && !this._disposed;
  }

  get muted() { return this._muted; }

  setMuted(bool) {
    this._muted = !!bool;
    if (this._built) this._ramp(this.muteGain.gain, this._muted ? 0 : 1, 0.05);
  }

  setVolume(v) {
    this._volume = clamp(num(v, 0.8), 0, 1);
    if (this._built) this._ramp(this.volGain.gain, this._volume, 0.05);
  }

  update(score) {
    if (this._disposed || !score) return;
    this._latest = score;
    if (this._built) this._apply(score, this.ctx.currentTime);
    else if (Array.isArray(score.cues)) this._queueCues(score.cues);
  }

  streamDestination() {
    if (this._disposed || this._offline) return null;
    this._ensureContext();
    if (typeof this.ctx.createMediaStreamDestination !== 'function') return null;
    this._build();
    if (!this._streamDest) {
      this._streamDest = this.ctx.createMediaStreamDestination();
      this.muteGain.connect(this._streamDest);
    }
    return this._streamDest;
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
    if (this._built) {
      for (const p of this.plucks.slice()) this._killPluck(p, 0, true);
      this.plucks.length = 0;
      for (const o of this._oscs) { safeStop(o); }
      try { this._noiseSrc.stop(); } catch (_) { /* ignore */ }
      safeDisconnect(...this._allNodes);
      if (this._streamDest) safeDisconnect(this._streamDest);
    }
    this._allNodes = [];
    this._oscs = [];
    if (this._ownCtx && this.ctx && this.ctx.state !== 'closed') {
      try { this.ctx.close(); } catch (_) { /* ignore */ }
    }
  }

  /**
   * Offline rendering for tests: schedules the whole timeline synchronously.
   * scoreFn(t) is called every 0.5 s of audio time. Returns startRendering()'s promise.
   */
  renderOffline(seconds, scoreFn) {
    if (!this.ctx || typeof this.ctx.startRendering !== 'function') {
      throw new Error('renderOffline requires an OfflineAudioContext');
    }
    this._build();
    const step = 0.5;
    this.nextTick = 0;
    this.tickN = 0;
    for (let t0 = 0; t0 < seconds - 1e-9; t0 += step) {
      const score = typeof scoreFn === 'function' ? scoreFn(t0) : scoreFn;
      if (score) this._apply(score, t0);
      const end = Math.min(seconds, t0 + step);
      while (this.nextTick < end) {
        this._tick(this.nextTick);
        this.nextTick += 60 / this.bpm / 4;
        this.tickN++;
      }
    }
    return this.ctx.startRendering();
  }

  // ── context & graph ───────────────────────────────────────────────────────
  _ensureContext() {
    if (this.ctx) return;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) throw new Error('Web Audio API not available');
    this.ctx = new AC({ latencyHint: 'playback' });
    this._ownCtx = true;
    this._offline = false;
  }

  _build() {
    if (this._built) return;
    const ctx = this.ctx;
    const rng = this._rng;
    const now = ctx.currentTime;
    this._allNodes = [];
    this._oscs = [];
    const track = (n) => { this._allNodes.push(n); return n; };
    const gain = (v = 1) => { const g = track(ctx.createGain()); g.gain.value = v; return g; };
    const filt = (type, f, q = 0.7) => {
      const b = track(ctx.createBiquadFilter());
      b.type = type; b.frequency.value = f; b.Q.value = q;
      return b;
    };
    const osc = (type, f = 110) => {
      const o = ctx.createOscillator();
      o.type = type; o.frequency.value = f;
      this._oscs.push(o);
      track(o);
      return o;
    };
    const pan = (p) => {
      if (typeof ctx.createStereoPanner !== 'function') return gain(1);
      const n = track(ctx.createStereoPanner());
      n.pan.value = p;
      return n;
    };
    this._mk = { gain, filt, pan };

    // output chain
    this.mix = gain(0.9);
    this.comp = track(ctx.createDynamicsCompressor());
    this.comp.threshold.value = -16;
    this.comp.knee.value = 12;
    this.comp.ratio.value = 10;
    this.comp.attack.value = 0.006;
    this.comp.release.value = 0.3;
    this.ceiling = track(ctx.createWaveShaper());
    this.ceiling.curve = makeCeilingCurve();
    this.ceiling.oversample = '2x';
    this.fadeGain = gain(0);                 // 2 s fade-in on start
    this.volGain = gain(this._volume);
    this.muteGain = gain(this._muted ? 0 : 1);
    this.mix.connect(this.comp);
    this.comp.connect(this.ceiling);
    this.ceiling.connect(this.fadeGain);
    this.fadeGain.connect(this.volGain);
    this.volGain.connect(this.muteGain);
    this.muteGain.connect(ctx.destination);
    this.fadeGain.gain.setTargetAtTime(1, now + 0.05, 0.45);

    // buses
    this.dryBus = gain(1);
    this.sendBus = gain(1);
    this.dryBus.connect(this.mix);

    // echo: two damped delays, cross-fed (d1 <- x + .42*c, d2 <- .6x + .38*a)
    const d1 = track(ctx.createDelay(1.0)); d1.delayTime.value = 0.331;
    const d2 = track(ctx.createDelay(1.0)); d2.delayTime.value = 0.493;
    const damp1 = filt('lowpass', 3200, 0.5);
    const damp2 = filt('lowpass', 2600, 0.5);
    const in1 = gain(1), in2 = gain(0.6);
    const fb21 = gain(0.42), fb12 = gain(0.38);
    this.sendBus.connect(in1); this.sendBus.connect(in2);
    in1.connect(d1); fb21.connect(d1);
    in2.connect(d2); fb12.connect(d2);
    d1.connect(damp1); d2.connect(damp2);
    damp2.connect(fb21);      // c -> d1
    damp1.connect(fb12);      // a -> d2
    const out1 = gain(0.5), out2 = gain(0.4);
    const p1 = pan(-0.6), p2 = pan(0.6);
    damp1.connect(out1); out1.connect(p1); p1.connect(this.mix);
    damp2.connect(out2); out2.connect(p2); p2.connect(this.mix);

    // reverb
    this.reverb = track(ctx.createConvolver());
    this.reverb.buffer = makeImpulse(ctx, 3.4, rng);
    const revSend = gain(0.55);
    const revOut = gain(0.55);
    const revHp = filt('highpass', 160, 0.5);
    this.sendBus.connect(revSend);
    revSend.connect(this.reverb);
    this.reverb.connect(revHp);
    revHp.connect(revOut);
    revOut.connect(this.mix);

    // shared slow LFO for pad chorus (detune, in cents)
    const chorusLfo = osc('sine', 0.17);
    const chorusDepth = gain(5);
    chorusLfo.connect(chorusDepth);

    // pad: voices -> lowpass (cutoff follows `bright`) -> dry + a quiet send
    this.padFilter = filt('lowpass', 700, 0.35);
    const padOut = gain(1);
    const padSend = gain(0.25);
    this.padFilter.connect(padOut);
    padOut.connect(this.dryBus);
    padOut.connect(padSend); padSend.connect(this.sendBus);
    this.pads = [];
    for (let i = 0; i < PAD_VOICES; i++) {
      const a = osc('sine', 110); a.detune.value = -5;
      const b = osc('triangle', 110); b.detune.value = 5;
      const h = osc('sine', 220);
      chorusDepth.connect(b.detune);
      const bg = gain(0.7);
      const hg = gain(0);
      const amp = gain(0);
      const pn = pan(PAD_PANS[i % PAD_PANS.length]);
      a.connect(amp); b.connect(bg); bg.connect(amp);
      h.connect(hg); hg.connect(amp);
      amp.connect(pn); pn.connect(this.padFilter);
      this.pads.push({ a, b, h, amp, hg, fresh: true, f: 110 });
    }

    // sub bass with slow breathing
    const bass = osc('sine', 55);
    const bass2 = osc('sine', 110);
    const bass2g = gain(0.3);
    const bassAmp = gain(0);
    const breath = gain(0.75);
    const breathLfo = osc('sine', 0.11);
    const breathDepth = gain(0.25);
    bass.connect(bassAmp); bass2.connect(bass2g); bass2g.connect(bassAmp);
    bassAmp.connect(breath);
    breathLfo.connect(breathDepth); breathDepth.connect(breath.gain);
    const bassLp = filt('lowpass', 420, 0.5);
    breath.connect(bassLp); bassLp.connect(this.dryBus);
    this.bass = { o1: bass, o2: bass2, amp: bassAmp, fresh: true };

    // breathing noise ("decoherence hiss")
    this._noiseSrc = track(ctx.createBufferSource());
    this._noiseSrc.buffer = makeNoiseBuffer(ctx, 4, rng);
    this._noiseSrc.loop = true;
    const nHp = filt('highpass', 900, 0.5);
    const nLp = filt('lowpass', 5200, 0.5);
    this.noiseAmp = gain(0);
    const nBreath = gain(0.5);
    const nLfo = osc('sine', 0.13);
    const nDepth = gain(0.5);
    this._noiseSrc.connect(nHp); nHp.connect(nLp); nLp.connect(this.noiseAmp);
    this.noiseAmp.connect(nBreath);
    nLfo.connect(nDepth); nDepth.connect(nBreath.gain);
    nBreath.connect(this.sendBus);

    // pluck bus
    this.pluckBus = filt('lowpass', 4800, 0.4);
    const pluckDry = gain(0.6);
    this.pluckBus.connect(pluckDry); pluckDry.connect(this.dryBus);
    this.pluckBus.connect(this.sendBus);

    // sweep bus
    this.sweepBus = filt('lowpass', 2800, 0.5);
    const sweepDry = gain(0.5);
    this.sweepBus.connect(sweepDry); sweepDry.connect(this.dryBus);
    this.sweepBus.connect(this.sendBus);

    // start continuous sources
    for (const o of this._oscs) o.start(now);
    this._noiseSrc.start(now);
    this._built = true;
  }

  // ── automation helpers ────────────────────────────────────────────────────
  _ramp(param, target, tau, when) {
    const t = when == null ? this.ctx.currentTime : when;
    param.setTargetAtTime(target, t, tau);
  }

  /** setTargetAtTime that skips redundant automation (keeps the timeline short). */
  _set(key, param, target, tau, when, eps = 1e-4) {
    const prev = this._cache.get(key);
    if (prev !== undefined && Math.abs(prev - target) <= eps) return;
    this._cache.set(key, target);
    param.setTargetAtTime(target, when, tau);
  }

  // ── score application ─────────────────────────────────────────────────────
  _apply(s, when) {
    if (!this._built) return;
    const pad = clamp(num(s.pad, 0.5), 0, 1);
    const bassLvl = clamp(num(s.bass, 0.5), 0, 1);
    const bright = clamp(num(s.bright, 0.4), 0, 1);
    const noise = clamp(num(s.noise, 0), 0, 1);
    const chord = Array.isArray(s.chord) ? s.chord : [];

    this.root = num(s.root, this.root);
    if (Array.isArray(s.scale) && s.scale.length) this.scale = s.scale.map((x) => num(x, 0));
    this.bpm = clamp(num(s.bpm, this.bpm), 40, 180);
    this.arp = clamp(num(s.arp, this.arp), 0, 1);

    // pad chord: glide frequency & amplitude (never jump)
    for (let i = 0; i < this.pads.length; i++) {
      const v = this.pads[i];
      const note = chord[i];
      const on = typeof note === 'number' && Number.isFinite(note);
      if (on) {
        const f = mtof(note);
        if (v.fresh) {          // first assignment: snap pitch while silent
          for (const o of [v.a, v.b]) o.frequency.setValueAtTime(f, when);
          v.h.frequency.setValueAtTime(f * 2, when);
          v.fresh = false;
          this._cache.set(`pf${i}`, f);
        } else if (Math.abs((this._cache.get(`pf${i}`) ?? 0) - f) > 1e-3) {
          this._cache.set(`pf${i}`, f);
          v.a.frequency.setTargetAtTime(f, when, 0.35);
          v.b.frequency.setTargetAtTime(f, when, 0.35);
          v.h.frequency.setTargetAtTime(f * 2, when, 0.35);
        }
      }
      this._set(`pa${i}`, v.amp.gain, on ? 0.065 * pad : 0, 0.5, when);
      this._set(`ph${i}`, v.hg.gain, 0.35 * bright, 0.5, when);
    }

    // pad brightness filter
    const cutoff = 450 + 3600 * Math.pow(bright, 1.3);
    this._set('padcut', this.padFilter.frequency, cutoff, 0.5, when, 0.5);

    // sub bass
    const bf = mtof(this.root - 12);
    if (this.bass.fresh) {
      this.bass.o1.frequency.setValueAtTime(bf, when);
      this.bass.o2.frequency.setValueAtTime(bf * 2, when);
      this.bass.fresh = false;
      this._cache.set('bf', bf);
    } else if (Math.abs((this._cache.get('bf') ?? 0) - bf) > 1e-3) {
      this._cache.set('bf', bf);
      this.bass.o1.frequency.setTargetAtTime(bf, when, 0.4);
      this.bass.o2.frequency.setTargetAtTime(bf * 2, when, 0.4);
    }
    this._set('bassamp', this.bass.amp.gain, 0.2 * bassLvl, 0.5, when);

    // noise
    this._set('noise', this.noiseAmp.gain, 0.05 * noise, 0.4, when);

    // cues & sweep
    if (Array.isArray(s.cues) && s.cues.length) this._queueCues(s.cues);
    if (s.sweep && when - this._lastSweep > 1.5) {
      this._lastSweep = when;
      this._startSweep(when);
    }
  }

  _queueCues(cues) {
    for (const c of cues) {
      if (!Array.isArray(c)) continue;
      const m = num(c[0], NaN);
      if (!Number.isFinite(m)) continue;
      this.pending.push([m, clamp(num(c[1], 0.3), 0.02, 1), clamp(num(c[2], 0) | 0, 0, 2)]);
      if (this.pending.length > MAX_PENDING) this.pending.shift();
    }
  }

  // ── sequencer ─────────────────────────────────────────────────────────────
  _pump() {
    if (this._disposed || !this._built) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (ctx.state !== 'running') {
      // suspended (autoplay policy / iOS interruption): try to resume now and then
      if (ctx.state !== 'closed' && performance.now() - this._lastResume > 2000) {
        this._lastResume = performance.now();
        try { ctx.resume().catch(() => {}); } catch (_) { /* ignore */ }
      }
      this.nextTick = Math.max(this.nextTick, now + 0.05);
      return;
    }
    // fell behind (background tab throttling): resync instead of bursting notes
    if (this.nextTick < now - 0.1) this.nextTick = now + 0.05;
    while (this.nextTick < now + LOOKAHEAD) {
      this._tick(this.nextTick);
      this.nextTick += 60 / this.bpm / 4;
      this.tickN++;
    }
  }

  _tick(t) {
    if (this.pending.length) {
      const [m, v, tb] = this.pending.shift();
      this._pluck(m, v, tb, t);
    }
    if (this.tickN % 2 === 0 && this._rng() < this.arp) {
      const L = this.scale.length;
      const steps = [-2, -1, 1, 1, 2];
      this.deg = clamp(this.deg + steps[Math.floor(this._rng() * steps.length)], 0, 2 * L - 1);
      const m = this.root + 24 + this.scale[this.deg % L] + 12 * Math.floor(this.deg / L);
      this._pluck(m, 0.08 + this._rng() * 0.08, 0, t);
    }
  }

  // ── voices ────────────────────────────────────────────────────────────────
  _pluck(midi, vel, timbre, when) {
    const ctx = this.ctx;
    const t = Math.max(when, ctx.currentTime);
    const f = mtof(midi);
    const [ratio, idx, dec] = TIMBRES[timbre] || TIMBRES[0];
    const carrier = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const env = ctx.createGain();
    const pn = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    carrier.type = 'sine';
    mod.type = 'sine';
    carrier.frequency.value = f;
    mod.frequency.value = f * ratio;
    // phase-mod index I -> frequency deviation I * fm; index decays with the note
    const dev = Math.min(idx * f * ratio, 4000);
    modGain.gain.setValueAtTime(dev, t);
    modGain.gain.setTargetAtTime(dev * 0.12, t, dec * 0.6);
    const peak = 0.42 * vel;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(peak, t + 0.005);
    env.gain.setTargetAtTime(0, t + 0.005, dec);
    mod.connect(modGain); modGain.connect(carrier.frequency);
    carrier.connect(env);
    if (pn) {
      pn.pan.value = (this._rng() * 2 - 1) * 0.6;
      env.connect(pn); pn.connect(this.pluckBus);
    } else {
      env.connect(this.pluckBus);
    }
    const stopAt = t + 0.005 + dec * 8;
    carrier.start(t); mod.start(t);
    carrier.stop(stopAt); mod.stop(stopAt);
    const voice = { carrier, mod, modGain, env, pn, stopAt, dead: false };
    carrier.onended = () => this._reap(voice);
    this.plucks.push(voice);
    while (this.plucks.length > MAX_PLUCKS) this._killPluck(this.plucks.shift(), t, false);
  }

  /** Fade out and stop a voice quickly (voice stealing / dispose). */
  _killPluck(v, t, immediate) {
    if (v.dead) return;
    v.dead = true;
    if (immediate) {
      safeStop(v.carrier); safeStop(v.mod);
      this._free(v);
      return;
    }
    try {
      v.env.gain.cancelScheduledValues(t);
      v.env.gain.setTargetAtTime(0, t, 0.015);
    } catch (_) { /* ignore */ }
    const end = t + 0.12;
    safeStop(v.carrier, end); safeStop(v.mod, end);
    v.stopAt = end;
  }

  _reap(v) {
    const i = this.plucks.indexOf(v);
    if (i >= 0) this.plucks.splice(i, 1);
    this._free(v);
  }

  _free(v) {
    v.carrier.onended = null;
    safeDisconnect(v.carrier, v.mod, v.modGain, v.env);
    if (v.pn) safeDisconnect(v.pn);
  }

  _startSweep(when) {
    const ctx = this.ctx;
    const t = Math.max(when, ctx.currentTime);
    const dur = 6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.03);
    g.gain.setTargetAtTime(0, t + 0.03, 1.1);
    const oscs = [ctx.createOscillator(), ctx.createOscillator()];
    oscs.forEach((o, i) => {
      o.type = i ? 'triangle' : 'sine';
      o.detune.value = i ? 9 : 0;
      o.frequency.setValueAtTime(1500, t);
      o.frequency.exponentialRampToValueAtTime(32, t + dur - 0.5);
      o.connect(g);
      o.start(t);
      o.stop(t + dur);
    });
    g.connect(this.sweepBus);
    oscs[0].onended = () => { safeDisconnect(g, ...oscs); };
  }
}

// A Quanta universe: the GPU field (sim), its neural life, the evolution of
// its laws, an autonomous director that throws cosmic events at it, and the
// translation of all of it into a musical score.
import { makeRng } from './rule.js';
import { Life } from './life.js';
import { Evolver } from './evolver.js';
import { compose } from './music.js';

const TAU = Math.PI * 2;
const LIFE_EVERY = 3; // sim steps per generation tick

/** statistics of the coarse readback (RGBA8: |ψ|, cos φ, sin φ, activity) */
export function computeStats(rb) {
  const { cw, ch, data } = rb;
  const n = cw * ch;
  let sm = 0, sa = 0, sx = 0, sy = 0, edge = 0;
  const mb = new Array(8).fill(0);
  const pb = new Array(8).fill(0);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const i = (y * cw + x) * 4;
      const m = data[i] / 255;
      const c = data[i + 1] / 127.5 - 1;
      const s = data[i + 2] / 127.5 - 1;
      sm += m;
      sa += data[i + 3] / 255 / 2;
      sx += m * c;
      sy += m * s;
      mb[Math.min(7, Math.floor(m * 8))]++;
      pb[(Math.floor(((Math.atan2(s, c) + Math.PI) / TAU) * 8) + 8) % 8] += m;
      const r = (y * cw + ((x + 1) % cw)) * 4;
      const d = (((y + 1) % ch) * cw + x) * 4;
      edge += Math.abs(data[i] - data[r]) / 255 + Math.abs(data[i] - data[d]) / 255;
    }
  }
  const ent = (bins, total) => {
    let H = 0;
    for (const b of bins) if (b > 0) { const p = b / total; H -= p * Math.log(p); }
    return H / Math.log(8);
  };
  return {
    density: sm / n,
    activity: sa / n,
    coherence: sm > 0 ? Math.hypot(sx, sy) / sm : 0,
    phaseHist: pb,
    entropy: 0.4 * ent(mb, n) + 0.6 * (sm > 0 ? ent(pb, sm) : 0),
    edge: edge / (2 * n),
  };
}

export class World {
  /**
   * @param sim  field backend: { w, h, setRule, step(n), stamp(s), link(l), observeAll(),
   *             setEffects(eats, emits), readback() → {cw, ch, block, data} }
   */
  constructor(sim, { rule, seed = (Math.random() * 2 ** 32) >>> 0 }) {
    this.sim = sim;
    this.w = sim.w;
    this.h = sim.h;
    this.seed = seed >>> 0;
    this.rng = makeRng(this.seed);
    this.rule = rule;
    this.lockLaws = false;
    this.auto = true;
    this.log = [];
    this.cues = [];
    this.sweep = false;
    this.steps = 0;
    this.lifeTicks = 0;
    this.listeners = new Set();
    this.history = { density: [], activity: [], life: [], species: [] };
    sim.setRule(rule);
    this.bigBang(true);
    this.rb = sim.readback();
    this.stats = computeStats(this.rb);
    this.life = new Life(this);
    this.evolver = new Evolver(this);
    this.nextEvent = 900 + this.rng.int(900);
    this.field = (x, y) => {
      const { cw, ch, block, data } = this.rb;
      const cx = ((Math.floor(x / block) % cw) + cw) % cw;
      const cy = ((Math.floor(y / block) % ch) + ch) % ch;
      const i = (cy * cw + cx) * 4;
      const m = data[i] / 255;
      return [m, m * (data[i + 1] / 127.5 - 1), m * (data[i + 2] / 127.5 - 1)];
    };
    this.say(`Big Bang under laws ${rule.name}`, 'cosmic');
  }

  // ── plumbing ──
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }

  say(text, kind = 'info') {
    const entry = { step: this.steps, text, kind, t: Date.now() };
    this.log.unshift(entry);
    if (this.log.length > 60) this.log.pop();
    for (const fn of this.listeners) fn(entry);
  }

  cue(deg, octave, vel, timbre) {
    if (this.cues.length < 32) this.cues.push([deg, octave, vel, timbre]);
  }

  radiate(x, y) {
    this.sim.stamp({ x, y, r: 4, mode: 'vortex', charge: 1, phase: this.rng.range(0, TAU), amp: 0.7 });
  }

  /** advance n sim steps (0 = just refresh readback while paused) */
  tick(n) {
    if (n > 0) {
      this.sim.step(n);
      this.steps += n;
    }
    this.rb = this.sim.readback();
    this.stats = computeStats(this.rb);
    if (n <= 0) return;
    this.evolver.observe(this.stats, n);
    const due = Math.floor(this.steps / LIFE_EVERY) - this.lifeTicks;
    const ticks = Math.min(due, 3);
    for (let i = 0; i < ticks; i++) this.life.tick(this.field);
    this.lifeTicks += due;
    if (ticks > 0) this.sim.setEffects(this.life.eats, this.life.emits);
    if (this.auto && this.steps >= this.nextEvent) this.director();
    if (Math.floor(this.steps / 60) !== Math.floor((this.steps - n) / 60)) {
      const H = this.history;
      H.density.push(this.stats.density);
      H.activity.push(this.stats.activity);
      H.life.push(this.life.agents.length);
      H.species.push(this.life.species.size);
      for (const k in H) if (H[k].length > 120) H[k].shift();
    }
  }

  score() {
    const s = compose({ rule: this.rule, stats: this.stats, life: this.life.agents.length, cues: this.cues, sweep: this.sweep });
    this.cues = [];
    this.sweep = false;
    return s;
  }

  setRule(rule, announce = true) {
    this.rule = rule;
    this.sim.setRule(rule);
    if (announce) this.say(`Laws set to ${rule.name}`, 'user');
  }

  // ── events: shared by the autonomous director and by people ──
  director() {
    this.nextEvent = this.steps + 900 + this.rng.int(1500);
    const events = [
      [5, () => this.fluctuation()], [2, () => this.entangle()], [2, () => this.measure()],
      [1, () => this.vacuum()], [1, () => this.panspermia()], [2, () => this.drift()],
    ];
    let r = this.rng() * events.reduce((a, e) => a + e[0], 0);
    for (const [wgt, fn] of events) { if ((r -= wgt) < 0) return fn(); }
  }

  randXY() { return [this.rng.range(0, this.w), this.rng.range(0, this.h)]; }

  vortexAt(x, y, r = 6 + this.rng.int(10)) {
    this.sim.stamp({ x, y, r, mode: 'vortex', charge: this.rng.pick([-2, -1, 1, 1, 2]), phase: this.rng.range(0, TAU), amp: 1 });
  }

  fluctuation(x, y, user = false) {
    if (x === undefined) [x, y] = this.randXY();
    this.vortexAt(x, y);
    this.say(user ? 'You seeded a phase vortex' : 'Quantum fluctuation: a vortex is born', user ? 'user' : 'quantum');
    this.cue(this.rng.int(7), 1, 0.35, 1);
  }

  entangle(x, y, user = false) {
    if (x === undefined) [x, y] = this.randXY();
    const bx = this.w - x, by = this.h - y;
    const r = 12 + this.rng.int(12);
    this.vortexAt(x, y, r);
    this.sim.link({ ax: x, ay: y, bx, by, r, ttl: 1600 });
    this.say(user ? 'You entangled two regions' : 'Two distant regions become entangled', user ? 'user' : 'quantum');
    this.cue(0, 1, 0.35, 1);
    this.cue(4, 1, 0.35, 1);
  }

  measure(x, y, user = false) {
    if (x === undefined) [x, y] = this.randXY();
    this.sim.stamp({ x, y, r: 18 + this.rng.int(18), mode: 'collapse' });
    this.say(user ? 'You measured a region; it collapses' : 'An observer measures a region', user ? 'user' : 'quantum');
    this.cue(0, -1, 0.4, 2);
  }

  vacuum(x, y, user = false) {
    if (x === undefined) [x, y] = this.randXY();
    this.sim.stamp({ x, y, r: 20 + this.rng.int(22), mode: 'vacuum' });
    this.say(user ? 'You opened a false-vacuum bubble' : 'A false-vacuum bubble erupts', user ? 'user' : 'cosmic');
    this.sweep = true;
  }

  panspermia(x, y, user = false) {
    if (x === undefined) [x, y] = this.randXY();
    const sp = this.life.colony(x, y, 8);
    this.say(user ? `You seeded life: ${sp.name}` : `Panspermia: ${sp.name} arrives`, user ? 'user' : 'life');
  }

  drift() {
    const old = this.rule;
    const next = old.mutate(this.rng, 0.35);
    let key = 'r0', best = -1;
    for (const k of Object.keys(next.g)) {
      const d = Math.abs(next.norm(k) - old.norm(k));
      if (d > best) { best = d; key = k; }
    }
    if (this.lockLaws) return this.fluctuation();
    this.setRule(next, false);
    const d = next.g[key] - old.g[key];
    this.say(`Constants drift: ${key} ${d >= 0 ? '+' : '−'}${Math.abs(d).toPrecision(2)}`, 'law');
    this.cue(this.rng.int(7), 1, 0.25, 1);
  }

  observeAll() {
    this.sim.observeAll();
    this.say('Global observation: the wavefunction collapses', 'cosmic');
    this.sweep = true;
  }

  bigBang(silent = false) {
    this.sim.stamp({ x: 0, y: 0, r: 1e9, mode: 'noise', amp: 0.6 });
    const n = Math.max(12, Math.round((this.w * this.h) / 2600));
    for (let i = 0; i < n; i++) this.vortexAt(this.rng.range(0, this.w), this.rng.range(0, this.h), 8 + this.rng.int(14));
    if (!silent) {
      this.sweep = true;
      if (this.life) this.say('Big Bang: the universe is reborn', 'cosmic');
    }
  }

  mutate() { this.evolver.end('forced'); }
}

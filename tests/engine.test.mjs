import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Rule, PRESETS, GENES, GENE_KEYS, makeRng, encodeUniverse, decodeUniverse } from '../site/js/engine/rule.js';
import { compose, keyOf, noteName, SCALES } from '../site/js/engine/music.js';
import { think, randomBrain, mutateBrain, NI, NO } from '../site/js/engine/life.js';
import { fitness, EPOCH_STEPS } from '../site/js/engine/evolver.js';
import { World, computeStats } from '../site/js/engine/world.js';

/** CPU stand-in for the WebGL field: random waves plus whatever was stamped */
class FakeSim {
  constructor(w = 192, h = 108, block = 4, mode = 'alive') {
    this.w = w; this.h = h; this.block = block; this.mode = mode;
    this.cw = Math.ceil(w / block); this.ch = Math.ceil(h / block);
    this.data = new Uint8Array(this.cw * this.ch * 4);
    this.stamps = []; this.links = []; this.observed = 0; this.effects = 0; this.t = 0;
  }
  setRule(rule) { this.rule = rule; }
  step(n) { this.t += n; }
  stamp(s) { this.stamps.push(s); if (this.stamps.length > 64) this.stamps.shift(); }
  link(l) { this.links.push(l); }
  observeAll() { this.observed++; }
  setEffects() { this.effects++; }
  readback() {
    for (let y = 0; y < this.ch; y++) for (let x = 0; x < this.cw; x++) {
      const i = (y * this.cw + x) * 4;
      const ph = x * 0.3 + y * 0.2 + this.t * 0.01;
      const m = this.mode === 'dead' ? 0 : 0.5 + 0.45 * Math.sin(x * 0.21 + this.t * 0.003) * Math.cos(y * 0.17);
      this.data[i] = Math.round(m * 255);
      this.data[i + 1] = Math.round((Math.cos(ph) + 1) * 127.5);
      this.data[i + 2] = Math.round((Math.sin(ph) + 1) * 127.5);
      this.data[i + 3] = this.mode === 'dead' ? 0 : 60;
    }
    return { cw: this.cw, ch: this.ch, block: this.block, data: this.data };
  }
}

test('genes clamp, presets load, names are stable', () => {
  for (const [, g] of PRESETS) {
    const r = new Rule(g);
    for (const [k, , , lo, hi] of GENES) assert.ok(r.g[k] >= lo && r.g[k] <= hi, k);
    assert.match(r.name, /^Ψ-[0-9A-F]{4}$/);
    assert.equal(new Rule(r.g).name, r.name);
  }
  const wild = new Rule({ r0: 99, D: -5, gamma: NaN });
  assert.equal(wild.g.r0, 0.8);
  assert.equal(wild.g.D, 0.2);
  assert.ok(Number.isFinite(wild.g.gamma));
});

test('rng is deterministic per seed', () => {
  const a = makeRng(42), b = makeRng(42), c = makeRng(43);
  const sa = Array.from({ length: 5 }, a), sb = Array.from({ length: 5 }, b);
  assert.deepEqual(sa, sb);
  assert.notDeepEqual(sa, Array.from({ length: 5 }, c));
  for (const v of sa) assert.ok(v >= 0 && v < 1);
});

test('mutation stays in range and changes something', () => {
  const rng = makeRng(7);
  let r = Rule.preset(0);
  let changed = false;
  for (let i = 0; i < 200; i++) {
    const n = r.mutate(rng, 2);
    for (const [k, , , lo, hi] of GENES) assert.ok(n.g[k] >= lo && n.g[k] <= hi);
    if (!n.equals(r)) changed = true;
    r = n;
  }
  assert.ok(changed);
});

test('share codes round-trip exactly and reject garbage', () => {
  const rng = makeRng(1);
  for (let i = 0; i < 50; i++) {
    const r = Rule.random(rng);
    const seed = rng.int(2 ** 32);
    const code = encodeUniverse(r, seed);
    assert.match(code, /^[A-Za-z0-9_-]+$/);
    const back = decodeUniverse(code);
    assert.ok(back);
    assert.equal(back.seed, seed);
    assert.ok(back.rule.equals(r), 'genes identical after round-trip');
  }
  for (const bad of ['', 'abc', '!!!!!!!!!!!!', 'A'.repeat(200), null, 12, 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA']) {
    assert.equal(decodeUniverse(bad), null, String(bad));
  }
});

test('music: key from laws, chords within range, cues mapped to scale', () => {
  for (const [, g] of PRESETS) {
    const r = new Rule(g);
    const k = keyOf(r);
    assert.ok(k.root >= 39 && k.root <= 50);
    assert.ok(SCALES.some(([n]) => n === k.scaleName));
    const s = compose({ rule: r, stats: { density: 0.5, activity: 0.1, coherence: 0.3, phaseHist: [1, 5, 2, 8, 0, 3, 1, 1] }, life: 120, cues: [[0, 1, 0.3, 1], [9, 0, 0.2, 0]], sweep: true });
    assert.ok(s.chord.length >= 3 && s.chord.length <= 4);
    for (const m of s.chord) assert.ok(m >= k.root + 12 && m <= k.root + 48);
    assert.equal(s.cues.length, 2);
    for (const [m, v, t] of s.cues) { assert.ok(Number.isInteger(m)); assert.ok(v > 0 && v <= 1); assert.ok([0, 1, 2].includes(t)); }
    for (const key of ['pad', 'bass', 'bright', 'noise', 'arp']) assert.ok(s[key] >= 0 && s[key] <= 1, key);
    assert.ok(s.bpm >= 60 && s.bpm <= 130);
  }
  assert.equal(noteName(69), 'A4');
  assert.equal(noteName(61), 'C♯4');
});

test('neural net outputs are bounded and mutation is not identity', () => {
  const rng = makeRng(3);
  const b = randomBrain(rng);
  const out = think(b[0], b[1], Float32Array.from({ length: NI }, () => rng() * 2 - 1));
  assert.equal(out.length, NO);
  for (const v of out) assert.ok(v >= -1 && v <= 1);
  const m = mutateBrain(b, rng, 1, 0.5);
  assert.notDeepEqual(Array.from(m[0]), Array.from(b[0]));
});

test('fitness prefers structured, active, mid-density universes', () => {
  const good = fitness({ density: 0.45, activity: 0.12, entropy: 0.9, edge: 0.3 });
  assert.ok(good > 0.8);
  assert.ok(fitness({ density: 0.01, activity: 0.12, entropy: 0.9, edge: 0.3 }) < good * 0.2);
  assert.ok(fitness({ density: 0.45, activity: 0.0001, entropy: 0.9, edge: 0.3 }) < good * 0.2);
  assert.ok(fitness({ density: 0.45, activity: 0.12, entropy: 0.1, edge: 0.3 }) < good * 0.2);
});

test('stats are well-formed', () => {
  const sim = new FakeSim();
  const s = computeStats(sim.readback());
  for (const k of ['density', 'activity', 'coherence', 'entropy', 'edge']) {
    assert.ok(Number.isFinite(s[k]) && s[k] >= 0 && s[k] <= 1.0001, k);
  }
  assert.equal(s.phaseHist.length, 8);
});

test('a universe runs for many epochs: life lives under its cap, laws evolve, events fire', () => {
  const sim = new FakeSim();
  const world = new World(sim, { rule: Rule.preset(0), seed: 1234 });
  const names = new Set([world.rule.name]);
  let maxLife = 0;
  for (let f = 0; f < 6000; f++) {
    world.tick(2);
    maxLife = Math.max(maxLife, world.life.agents.length);
    names.add(world.rule.name);
    if (f % 30 === 0) world.score();
    for (const a of world.life.agents) {
      assert.ok(a.x >= 0 && a.x < sim.w && a.y >= 0 && a.y < sim.h, 'creature inside the universe');
    }
  }
  assert.ok(world.evolver.epoch >= Math.floor(12000 / EPOCH_STEPS), `epochs: ${world.evolver.epoch}`);
  assert.ok(names.size > 3, 'laws mutated');
  assert.ok(maxLife <= world.life.cap);
  assert.ok(world.life.births > 0 && world.life.deaths > 0);
  assert.ok(world.log.some((e) => e.kind === 'quantum' || e.kind === 'cosmic'), 'director fired');
  assert.ok(sim.effects > 0, 'creatures acted on the field');
});

test('locked laws stay put through epochs', () => {
  const world = new World(new FakeSim(), { rule: Rule.preset(1), seed: 9 });
  world.lockLaws = true;
  world.auto = false;
  const name = world.rule.name;
  for (let f = 0; f < 3000; f++) world.tick(2);
  assert.ok(world.evolver.epoch > 2);
  assert.equal(world.rule.name, name);
});

test('heat death triggers a new Big Bang', () => {
  const sim = new FakeSim(128, 72, 4, 'dead');
  const world = new World(sim, { rule: Rule.preset(0), seed: 5 });
  world.auto = false;
  const before = sim.stamps.length;
  for (let f = 0; f < 200; f++) world.tick(2);
  assert.ok(world.log.some((e) => /Heat death/.test(e.text)));
  assert.ok(world.evolver.epoch >= 2);
  assert.ok(sim.stamps.length >= Math.min(64, before));
});

test('user events are logged as user actions', () => {
  const world = new World(new FakeSim(), { rule: Rule.preset(2), seed: 2 });
  world.fluctuation(10, 10, true);
  world.entangle(20, 20, true);
  world.measure(30, 30, true);
  world.vacuum(40, 40, true);
  world.panspermia(50, 50, true);
  world.observeAll();
  world.mutate();
  assert.ok(world.log.filter((e) => e.kind === 'user').length >= 6);
  assert.ok(GENE_KEYS.length === 13);
});

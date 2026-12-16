// Neural lifeforms. Each creature carries a tiny neural network (12 → 8 → 5)
// that reads the quantum field around it and decides how to move, whether to
// eat probability density, emit a coherent wave, or reproduce. Offspring
// inherit mutated brains; now and then a mutation founds a new species.

export const NI = 12, NH = 8, NO = 5;
export const EMAX = 3;
const TAU = Math.PI * 2;
export const GLYPHS = 'ΨΦΩλξζθδσπβγεμηχ';
export const SPECIES_COLORS = ['#ffffff', '#ffe066', '#ff6bd6', '#5ef2ff', '#7dff8a', '#ffa14a', '#b69cff', '#ff6b6b'];

export class Species {
  constructor(id, mutant, rng) {
    this.id = id;
    this.glyph = GLYPHS[id % GLYPHS.length];
    this.color = id % SPECIES_COLORS.length;
    this.shape = id % 6;
    this.spin = rng.range(-0.15, 0.15);
    this.mutant = mutant;
    this.alive = 0;
    this.peak = 0;
    this.maxGen = 0;
    this.announced = false;
  }
  get name() {
    return `${this.glyph}${this.id}`;
  }
}

export function randomBrain(rng) {
  const w1 = new Float32Array(NH * NI);
  const w2 = new Float32Array(NO * NH);
  for (let i = 0; i < w1.length; i++) w1[i] = rng.gauss() * 0.9;
  for (let i = 0; i < w2.length; i++) w2[i] = rng.gauss() * 0.9;
  return [w1, w2];
}

export function mutateBrain([w1, w2], rng, rate = 0.25, s = 0.22) {
  const a = Float32Array.from(w1, (v) => (rng() < rate ? v + rng.gauss() * s : v));
  const b = Float32Array.from(w2, (v) => (rng() < rate ? v + rng.gauss() * s : v));
  return [a, b];
}

const hid = new Float32Array(NH);
const out = new Float32Array(NO);
/** forward pass; returns a shared Float32Array(NO) — copy if you keep it */
export function think(w1, w2, inp) {
  for (let j = 0; j < NH; j++) {
    let acc = 0;
    const o = j * NI;
    for (let i = 0; i < NI; i++) acc += inp[i] * w1[o + i];
    hid[j] = Math.tanh(acc);
  }
  for (let k = 0; k < NO; k++) {
    let acc = 0;
    const o = k * NH;
    for (let j = 0; j < NH; j++) acc += hid[j] * w2[o + j];
    out[k] = Math.tanh(acc);
  }
  return out;
}

export class Life {
  /**
   * @param {object} world  needs: w, h, rng, cue(deg, oct, vel, timbre), say(text, kind), radiate(x, y)
   */
  constructor(world, n = 48) {
    this.W = world;
    this.agents = [];
    this.species = new Map();
    this.nextId = 0;
    this.births = 0;
    this.deaths = 0;
    this.kills = 0;
    this.eats = [];
    this.emits = [];
    this.cap = Math.max(50, Math.min(380, Math.round((world.w * world.h) / 420)));
    const rng = world.rng;
    for (let s = 0; s < 4; s++) {
      this.colony(rng.range(0, world.w), rng.range(0, world.h), Math.floor(n / 4), false);
    }
    this.recount(false);
  }

  newSpecies(mutant) {
    const sp = new Species(this.nextId++, mutant, this.W.rng);
    this.species.set(sp.id, sp);
    return sp;
  }

  spawn(x, y, sp, brain, e = 1, gen = 0, ph = null) {
    const rng = this.W.rng;
    const a = {
      x: ((x % this.W.w) + this.W.w) % this.W.w,
      y: ((y % this.W.h) + this.W.h) % this.W.h,
      e, sp, gen, age: 0, dead: false,
      w1: brain[0], w2: brain[1],
      ph: ph ?? rng.range(0, TAU),
      maxAge: 420 + rng.int(340),
      eating: false, emitting: false,
    };
    this.agents.push(a);
    return a;
  }

  /** found a new species: a small colony around (x, y) */
  colony(x, y, n = 8, announce = true) {
    const rng = this.W.rng;
    const sp = this.newSpecies(false);
    const brain = randomBrain(rng);
    for (let i = 0; i < n; i++) {
      this.spawn(x + rng.range(-6, 6), y + rng.range(-6, 6), sp.id, mutateBrain(brain, rng, 0.3, 0.3));
    }
    sp.alive = n;
    if (announce) this.W.cue(sp.id % 7, 2, 0.4, 1);
    return sp;
  }

  /** one generation tick; `field` samples the coarse readback of the quantum field */
  tick(field) {
    const W = this.W;
    const rng = W.rng;
    const w = W.w, h = W.h;
    const agents = this.agents;
    // spatial hash for neighbour queries
    const B = 6;
    const bw = Math.ceil(w / B), bh = Math.ceil(h / B);
    const grid = new Map();
    for (const a of agents) {
      const key = Math.floor(a.x / B) + Math.floor(a.y / B) * bw;
      let cell = grid.get(key);
      if (!cell) grid.set(key, (cell = []));
      cell.push(a);
    }
    const nearestFoe = (a) => {
      const bx = Math.floor(a.x / B), by = Math.floor(a.y / B);
      let best = null, bd = 64;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const cell = grid.get(((bx + dx + bw) % bw) + ((by + dy + bh) % bh) * bw);
          if (!cell) continue;
          for (const o of cell) {
            if (o === a || o.dead || o.sp === a.sp) continue;
            let ex = o.x - a.x, ey = o.y - a.y;
            ex -= w * Math.round(ex / w);
            ey -= h * Math.round(ey / h);
            const d2 = ex * ex + ey * ey;
            if (d2 < bd) { bd = d2; best = [o, ex, ey, d2]; }
          }
        }
      }
      return best;
    };

    const eats = [], emits = [];
    const newborn = [];
    const inp = new Float32Array(NI);
    const total = () => agents.length + newborn.length;
    for (const a of agents) {
      if (a.dead) continue;
      const s = this.species.get(a.sp);
      const [m, re, im] = field(a.x, a.y);
      const foe = nearestFoe(a);
      inp[0] = field(a.x, a.y + 3)[0];
      inp[1] = field(a.x + 3, a.y)[0];
      inp[2] = field(a.x, a.y - 3)[0];
      inp[3] = field(a.x - 3, a.y)[0];
      inp[4] = m;
      inp[5] = re;
      inp[6] = im;
      inp[7] = a.e / EMAX - 0.5;
      inp[8] = foe ? foe[1] / 8 : 0;
      inp[9] = foe ? foe[2] / 8 : 0;
      inp[10] = Math.sin(a.age * 0.15);
      inp[11] = 1;
      const o = think(a.w1, a.w2, inp);
      let cost = 0.014;
      a.eating = o[2] > 0 && m > 0.03;
      if (a.eating) {
        a.e += 0.32 * m * m;
        eats.push(a.x, a.y, 0.85);
      }
      a.emitting = o[3] > 0.25 && a.e > 0.6;
      if (a.emitting) {
        emits.push(a.x, a.y, 0.8 * Math.cos(a.ph), 0.8 * Math.sin(a.ph));
        cost += 0.03;
      }
      a.ph += s ? s.spin : 0;
      const vx = o[0] * 0.9, vy = o[1] * 0.9;
      cost += 0.006 * Math.hypot(vx, vy);
      a.x = (a.x + vx + w) % w;
      a.y = (a.y + vy + h) % h;
      if (foe && foe[3] < 2.25 && a.e > foe[0].e && !foe[0].dead) {   // predation
        a.e += 0.7 * foe[0].e;
        foe[0].dead = true;
        foe[0].e = 0;
        this.kills++;
        this.deaths++;
        if (rng() < 0.3) W.cue(a.sp % 5, 0, 0.25, 2);
      }
      a.e = Math.min(EMAX, a.e - cost);
      a.age++;
      if (o[4] > 0 && a.e > 1.8 && total() < this.cap) {
        let sp = a.sp;
        if (rng() < 0.035) sp = this.newSpecies(true).id;            // speciation
        const brain = mutateBrain([a.w1, a.w2], rng);
        const child = {
          x: (a.x + rng.range(-2, 2) + w) % w, y: (a.y + rng.range(-2, 2) + h) % h,
          e: a.e * 0.45, sp, gen: a.gen + 1, age: 0, dead: false,
          w1: brain[0], w2: brain[1], ph: a.ph, maxAge: 420 + rng.int(340), eating: false, emitting: false,
        };
        a.e *= 0.5;
        newborn.push(child);
        this.births++;
        if (rng() < 0.35) W.cue(a.sp % 7, a.y > h / 2 ? 1 : 0, 0.22, 0);
      }
      if (a.e <= 0 || a.age > a.maxAge) {                          // death → radiation
        a.dead = true;
        this.deaths++;
        W.radiate(a.x, a.y);
      }
    }
    this.agents = agents.filter((a) => !a.dead).concat(newborn);
    this.eats = eats;
    this.emits = emits;
    this.recount(true);
    // abiogenesis: life re-emerges from bright regions if it dies out
    if (this.agents.length < 6 && rng() < 0.03) {
      let bx = 0, by = 0, bm = -1;
      for (let i = 0; i < 40; i++) {
        const x = rng.range(0, w), y = rng.range(0, h);
        const mm = field(x, y)[0];
        if (mm > bm) { bm = mm; bx = x; by = y; }
      }
      const sp = this.colony(bx, by, 8);
      W.say(`Abiogenesis: life emerges as ${sp.name}`, 'life');
    }
  }

  recount(announce) {
    for (const sp of this.species.values()) sp.alive = 0;
    for (const a of this.agents) {
      const sp = this.species.get(a.sp);
      if (!sp) continue;
      sp.alive++;
      if (a.gen > sp.maxGen) sp.maxGen = a.gen;
    }
    for (const [id, sp] of this.species) {
      if (sp.alive > sp.peak) sp.peak = sp.alive;
      if (announce && sp.mutant && !sp.announced && sp.alive >= 6) {
        sp.announced = true;
        this.W.say(`Speciation: ${sp.name} branches off`, 'life');
        this.W.cue(sp.id % 7, 2, 0.35, 1);
      }
      if (sp.alive === 0) {
        if (announce && sp.peak >= 10) {
          this.W.say(`${sp.name} went extinct at a peak of ${sp.peak}`, 'life');
          this.W.cue(0, -1, 0.3, 2);
        }
        this.species.delete(id);
      }
    }
  }

  topSpecies(n = 5) {
    return [...this.species.values()].sort((a, b) => b.alive - a.alive).slice(0, n);
  }
}

// The laws of physics of a Quanta universe: a 13-gene genome that the
// universe mutates by itself, that people can edit live, and that fits in a URL.

const PI = Math.PI;

/** key, symbol, name, lo, hi, mutation sigma, explanation */
export const GENES = [
  ['r0', 'r', 'gain', -0.1, 0.8, 0.06, 'Above zero the vacuum amplifies itself; below zero it fades.'],
  ['lam', 'λ', 'growth', 0, 1, 0.08, 'How strongly a Lenia-style growth law reshapes amplitude.'],
  ['mu', 'μ', 'growth centre', 0.5, 6, 0.3, 'Neighbour amplitude at which growth peaks.'],
  ['sigma', 'σ', 'growth width', 0.3, 2, 0.12, 'How tolerant growth is around μ.'],
  ['dt', 'Δt', 'time step', 0.05, 0.35, 0.03, 'How far the field moves per step.'],
  ['D', 'D', 'diffusion', 0.2, 3, 0.2, 'Coupling between neighbouring cells. Larger means broader waves.'],
  ['alpha', 'α', 'dispersion', -2.5, 2.5, 0.25, 'How phase waves spread out.'],
  ['beta', 'β', 'nonlinearity', -2.5, 2.5, 0.25, 'Frequency shift with amplitude. Opposite signs of α and β breed turbulence.'],
  ['twist', 'τ', 'chiral twist', -PI, PI, 0.3, 'Turns each neighbour’s phase by its direction, giving the universe a handedness.'],
  ['omega', 'ω', 'spin', -0.4, 0.4, 0.05, 'Rotates every phase a little each step.'],
  ['kappa', 'κ', 'interference', 0, 1, 0.1, 'How much interference, rather than raw amplitude, drives growth.'],
  ['gamma', 'γ', 'decoherence', 0, 0.015, 0.002, 'Chance per step that a cell is measured and collapses.'],
  ['tunnel', 'η', 'tunnelling', 0, 0.002, 0.0003, 'Chance per step that a cell’s amplitude jumps across the universe.'],
];
export const GENE_KEYS = GENES.map((g) => g[0]);
const SPEC = Object.fromEntries(GENES.map((g) => [g[0], { lo: g[3], hi: g[4], sigma: g[5] }]));

export const PRESETS = [
  ['Defect Turbulence', { r0: 0.15, lam: 0, mu: 2.5, sigma: 0.7, dt: 0.25, D: 1.6, alpha: 1.2, beta: -1.0, twist: 0, omega: 0.03, kappa: 0.5, gamma: 0.001, tunnel: 0.0002 }],
  ['Spiral Vortices', { r0: 0.3, lam: 0, mu: 2.5, sigma: 0.7, dt: 0.25, D: 1.0, alpha: -0.4, beta: 1.6, twist: 0, omega: 0.08, kappa: 0.5, gamma: 0.004, tunnel: 0.0003 }],
  ['Chiral Waves', { r0: 0.7, lam: 0, mu: 2.5, sigma: 0.7, dt: 0.25, D: 1.2, alpha: 0.6, beta: 1.4, twist: 1.0, omega: 0.05, kappa: 0.5, gamma: 0.002, tunnel: 0.0003 }],
  ['Growth Tides', { r0: 0.2, lam: 0.35, mu: 3.5, sigma: 1.2, dt: 0.25, D: 1.6, alpha: 1.2, beta: -1.0, twist: 0, omega: 0.03, kappa: 0.5, gamma: 0.001, tunnel: 0.0002 }],
  ['Quantum Foam', { r0: 0.2, lam: 0.2, mu: 3.0, sigma: 0.9, dt: 0.2, D: 0.8, alpha: 1.5, beta: -1.2, twist: -2.0, omega: 0.15, kappa: 0.8, gamma: 0.008, tunnel: 0.0015 }],
];

/** Small, fast, seedable PRNG (mulberry32). Returns floats in [0, 1). */
export function makeRng(seed) {
  let a = seed >>> 0;
  const rng = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.int = (n) => Math.floor(rng() * n);
  rng.range = (lo, hi) => lo + (hi - lo) * rng();
  rng.gauss = () => {
    const u = Math.max(1e-12, rng());
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * PI * rng());
  };
  rng.pick = (arr) => arr[Math.floor(rng() * arr.length)];
  return rng;
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function quantize(genes) {
  return GENE_KEYS.map((k) => {
    const { lo, hi } = SPEC[k];
    return Math.round(((clamp(genes[k], lo, hi) - lo) / (hi - lo)) * 65535);
  });
}

function fnv1a(words) {
  let h = 0x811c9dc5;
  for (const w of words) {
    h ^= w & 0xff; h = Math.imul(h, 0x01000193);
    h ^= w >>> 8; h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export class Rule {
  constructor(genes) {
    this.g = {};
    for (const k of GENE_KEYS) {
      const { lo, hi } = SPEC[k];
      const v = Number(genes?.[k]);
      this.g[k] = clamp(Number.isFinite(v) ? v : (lo + hi) / 2, lo, hi);
    }
    // round-trip through the URL quantisation so shared links reproduce exactly
    const q = quantize(this.g);
    GENE_KEYS.forEach((k, i) => {
      const { lo, hi } = SPEC[k];
      this.g[k] = lo + (q[i] / 65535) * (hi - lo);
    });
    this.name = 'Ψ-' + (fnv1a(q) & 0xffff).toString(16).toUpperCase().padStart(4, '0');
  }

  static random(rng) {
    return new Rule(Object.fromEntries(GENE_KEYS.map((k) => [k, rng.range(SPEC[k].lo, SPEC[k].hi)])));
  }

  static preset(i) {
    return new Rule(PRESETS[((i % PRESETS.length) + PRESETS.length) % PRESETS.length][1]);
  }

  mutate(rng, strength = 1) {
    const g = { ...this.g };
    for (const k of GENE_KEYS) {
      if (rng() < 0.6) g[k] += rng.gauss() * SPEC[k].sigma * strength;
    }
    return new Rule(g);
  }

  with(key, value) {
    return new Rule({ ...this.g, [key]: value });
  }

  norm(k) {
    const { lo, hi } = SPEC[k];
    return (this.g[k] - lo) / (hi - lo);
  }

  equals(other) {
    return !!other && other.name === this.name && GENE_KEYS.every((k) => other.g[k] === this.g[k]);
  }
}

export function geneSpec(k) {
  return SPEC[k];
}

// ── share codes: version byte + 13 × uint16 genes + uint32 seed, base64url ──
const VERSION = 1;

function toB64Url(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64Url(str) {
  const s = str.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(s + '='.repeat((4 - (s.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export function encodeUniverse(rule, seed) {
  const bytes = new Uint8Array(1 + GENE_KEYS.length * 2 + 4);
  const dv = new DataView(bytes.buffer);
  dv.setUint8(0, VERSION);
  quantize(rule.g).forEach((q, i) => dv.setUint16(1 + i * 2, q));
  dv.setUint32(1 + GENE_KEYS.length * 2, seed >>> 0);
  return toB64Url(bytes);
}

/** Returns {rule, seed} or null when the code is malformed. Never throws. */
export function decodeUniverse(code) {
  try {
    if (typeof code !== 'string' || !/^[A-Za-z0-9_-]{10,80}$/.test(code)) return null;
    const bytes = fromB64Url(code);
    if (bytes.length !== 1 + GENE_KEYS.length * 2 + 4 || bytes[0] !== VERSION) return null;
    const dv = new DataView(bytes.buffer);
    const g = {};
    GENE_KEYS.forEach((k, i) => {
      const { lo, hi } = SPEC[k];
      g[k] = lo + (dv.getUint16(1 + i * 2) / 65535) * (hi - lo);
    });
    return { rule: new Rule(g), seed: dv.getUint32(1 + GENE_KEYS.length * 2) };
  } catch {
    return null;
  }
}

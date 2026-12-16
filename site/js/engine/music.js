// Turns the state of the universe into a score for the synth.
// The laws pick the key and mode, the phase spectrum picks the chord,
// life sets tempo and arpeggio density, events become plucks and bells.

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
export const noteName = (m) => `${NOTE_NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;
export const pitchClass = (m) => NOTE_NAMES[((m % 12) + 12) % 12];

/** key + mode derived from the laws alone, so a universe always has "its" key */
export function keyOf(rule) {
  const g = rule.g;
  const si = Math.floor(((g.twist + Math.PI) / (2 * Math.PI)) * SCALES.length) % SCALES.length;
  let root = 45 + ((Math.floor(((g.mu - 0.5) / 5.5) * 11.99) * 7) % 12); // walk the circle of fifths
  if (root > 50) root -= 12;
  return { root, scaleIndex: si, scaleName: SCALES[si][0], scale: SCALES[si][1] };
}

/**
 * @param {object} p
 * @param {Rule} p.rule
 * @param {{density:number, activity:number, coherence:number, phaseHist:number[]}} p.stats
 * @param {number} p.life  living creatures
 * @param {Array<[number,number,number,number]>} p.cues  [degree, octave, velocity, timbre]
 * @param {boolean} p.sweep
 */
export function compose({ rule, stats, life, cues = [], sweep = false }) {
  const { root, scale, scaleName } = keyOf(rule);
  const L = scale.length;
  const hist = stats.phaseHist || new Array(8).fill(1);
  const order = [...hist.keys()].sort((a, b) => hist[b] - hist[a]).slice(0, 4);
  let chord = [...new Set(order.map((i) => root + 12 + scale[i % L] + 12 * Math.floor(i / L)))].sort((a, b) => a - b);
  if (chord.length < 3) chord = [root + 12, root + 12 + scale[2 % L], root + 24];
  const g = rule.g;
  return {
    root,
    scale,
    scaleName,
    chord,
    pad: Math.min(1, 0.25 + stats.density * 1.6),
    bass: 0.3 + 0.7 * (stats.coherence || 0),
    bright: Math.min(1, stats.activity * 5),
    noise: Math.min(1, (g.gamma / 0.015) * 0.6 + stats.activity * 1.5),
    bpm: Math.round(66 + Math.min(54, life / 5)),
    arp: Math.min(0.85, 0.08 + life / 320),
    cues: cues.slice(0, 16).map(([d, o, v, t]) => [root + 12 * (2 + o) + scale[((d % L) + L) % L] + 12 * Math.floor(d / L), v, t]),
    sweep,
  };
}

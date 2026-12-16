// The universe judges its own laws. Each epoch it scores how interesting the
// physics was (structure × activity × density) and mutates the next laws from
// the best rule found so far. Heat death or saturation ends an epoch early.

export const EPOCH_STEPS = 2400;

export function fitness({ density, activity, entropy, edge }) {
  const dens = Math.exp(-(((density - 0.45) / 0.3) ** 2));
  const act = Math.exp(-(((Math.log(activity + 1e-6) - Math.log(0.12)) / 1.5) ** 2));
  return entropy * dens * act * (0.5 + Math.min(1, edge * 3));
}

export class Evolver {
  constructor(world) {
    this.W = world;
    this.epoch = 1;
    this.champion = world.rule;
    this.champFit = 0;
    this.lastFit = 0;
    this.history = [];
    this.reset();
  }

  reset() {
    this.steps = 0;
    this.n = 0;
    this.sum = { density: 0, activity: 0, entropy: 0, edge: 0 };
    this.low = this.high = this.still = 0;
  }

  get progress() {
    return Math.min(1, this.steps / EPOCH_STEPS);
  }

  current() {
    const n = Math.max(1, this.n);
    return {
      density: this.sum.density / n,
      activity: this.sum.activity / n,
      entropy: this.sum.entropy / n,
      edge: this.sum.edge / n,
    };
  }

  /** called once per readback with the stats and how many sim steps elapsed */
  observe(stats, steps) {
    if (steps <= 0) return;
    this.steps += steps;
    this.n++;
    for (const k of Object.keys(this.sum)) this.sum[k] += stats[k];
    this.low = stats.density < 0.004 ? this.low + steps : 0;
    this.high = stats.density > 0.85 ? this.high + steps : 0;
    this.still = stats.activity < 0.0004 ? this.still + steps : 0;
    if (this.low > 240) this.end('heat death');
    else if (this.high > 360) this.end('saturation');
    else if (this.still > 600) this.end('frozen');
    else if (this.steps >= EPOCH_STEPS) this.end(null);
  }

  end(reason) {
    const W = this.W;
    const collapse = reason === 'heat death' || reason === 'saturation';
    const fit = collapse || this.n === 0 ? 0 : fitness(this.current());
    this.lastFit = fit;
    this.history.push(fit);
    if (this.history.length > 40) this.history.shift();
    this.champFit *= 0.97; // old records slowly fade, so the search keeps moving
    const old = W.rule;
    if (fit > 0 && fit >= this.champFit) {
      this.champion = old;
      this.champFit = fit;
      W.say(`${old.name} is the new champion, fitness ${fit.toFixed(3)}`, 'law');
    }
    this.epoch++;
    if (!W.lockLaws || reason === 'forced') {
      W.setRule(this.champion.mutate(W.rng, fit > 0 ? 1 : 1.7), false);
    }
    if (collapse) {
      W.say(reason === 'heat death' ? 'Heat death. A new Big Bang begins.' : 'Saturation. A new Big Bang begins.', 'cosmic');
      W.bigBang(false);
    } else if (reason === 'frozen') {
      W.say('The universe froze; vacuum fluctuations stir it again', 'cosmic');
      for (let i = 0; i < 8; i++) W.vortexAt(W.rng.range(0, W.w), W.rng.range(0, W.h));
    } else if (reason === 'forced') {
      W.say(`Laws rewritten by hand: ${W.rule.name}`, 'user');
    } else if (!W.lockLaws) {
      W.say(`Epoch ${this.epoch}: physics mutates into ${W.rule.name}`, 'law');
    } else {
      W.say(`Epoch ${this.epoch}: laws are locked, scored ${fit.toFixed(3)}`, 'law');
    }
    W.cue(0, 0, 0.35, 1);
    W.cue(2, 0, 0.3, 1);
    W.cue(4, 1, 0.3, 1);
    this.reset();
  }
}

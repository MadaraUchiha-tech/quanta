// Runs a Quanta universe on a canvas: GPU field + world + frame loop.
import { GLField, UnsupportedError } from './gl/sim.js';
import { World } from './engine/world.js';
import { Rule } from './engine/rule.js';
import { SPECIES_COLORS } from './engine/life.js';

export { UnsupportedError };

export const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export class Runtime {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{rule?: Rule, seed?: number, speed?: number, view?: number, cellPx?: number, maxW?: number, maxH?: number}} opts
   */
  constructor(canvas, opts = {}) {
    const small = Math.min(window.innerWidth, window.innerHeight) < 600;
    const seed = (opts.seed ?? crypto.getRandomValues(new Uint32Array(1))[0]) >>> 0;
    this.canvas = canvas;
    this.sim = new GLField(canvas, {
      seed,
      cellPx: opts.cellPx ?? (small ? 3 : 4),
      maxW: opts.maxW ?? (small ? 260 : 560),
      maxH: opts.maxH ?? (small ? 460 : 360),
      speciesColors: SPECIES_COLORS,
    });
    this.world = new World(this.sim, { rule: opts.rule ?? Rule.preset(0), seed });
    this.speed = opts.speed ?? (prefersReducedMotion() ? 1 : 2);
    this.view = opts.view ?? 0;
    this.paused = false;
    this.running = false;
    this.frameHooks = new Set();
    this.fps = 60;
    this._last = 0;
    this._raf = 0;
    this._loop = this._loop.bind(this);
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(canvas);
  }

  get seed() { return this.world.seed; }

  resize() {
    const { sim, world } = this;
    const ow = sim.w, oh = sim.h;
    if (sim.resize()) {
      const sx = sim.w / ow, sy = sim.h / oh;
      world.w = sim.w;
      world.h = sim.h;
      for (const a of world.life.agents) { a.x = Math.min(sim.w - 0.01, a.x * sx); a.y = Math.min(sim.h - 0.01, a.y * sy); }
      world.rb = sim.readback();
    }
  }

  /** replace the universe with a fresh one (new Big Bang), keeping the canvas */
  reset({ rule = this.world.rule, seed } = {}) {
    seed = (seed ?? crypto.getRandomValues(new Uint32Array(1))[0]) >>> 0;
    this.sim.seed = seed;
    this.sim.links = [];
    this.sim.stamps = [];
    const listeners = this.world.listeners;
    this.world = new World(this.sim, { rule, seed });
    for (const fn of listeners) this.world.on(fn);
    return this.world;
  }

  onFrame(fn) { this.frameHooks.add(fn); return () => this.frameHooks.delete(fn); }

  start() {
    if (this.running) return;
    this.running = true;
    this._last = performance.now();
    this._raf = requestAnimationFrame(this._loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this._raf);
  }

  _loop(now) {
    if (!this.running) return;
    const dt = Math.min(0.25, (now - this._last) / 1000);
    this._last = now;
    if (dt > 0) this.fps += (1 / dt - this.fps) * 0.05;
    try {
      this.world.tick(this.paused ? 0 : this.speed);
      this.sim.render(this.view, this.world.life.agents, (id) => this.world.life.species.get(id), now / 1000);
      for (const fn of this.frameHooks) fn(now, dt);
    } catch (e) {
      console.error(e);
    }
    this._raf = requestAnimationFrame(this._loop);
  }

  /** PNG of the current frame (renders synchronously so the drawing buffer is intact) */
  snapshot(type = 'image/png') {
    this.sim.render(this.view, this.world.life.agents, (id) => this.world.life.species.get(id), performance.now() / 1000);
    return new Promise((resolve) => this.canvas.toBlob(resolve, type, 0.92));
  }

  destroy() {
    this.stop();
    this._ro.disconnect();
  }
}

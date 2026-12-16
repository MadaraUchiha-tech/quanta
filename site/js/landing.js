// The landing-page hero: a live, silent universe behind the headline.
import { Runtime } from './runtime.js';
import { Rule } from './engine/rule.js';

const canvas = document.getElementById('hero');
const params = new URLSearchParams(location.search);

try {
  const rt = new Runtime(canvas, {
    rule: Rule.preset(2),
    seed: params.has('seed') ? Number(params.get('seed')) : undefined,
    maxW: 420,
    maxH: 280,
  });
  // the hero only runs while it is on screen
  new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? rt.start() : rt.stop()), { threshold: 0.05 }).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? rt.stop() : rt.start()));
  canvas.addEventListener('pointerdown', (e) => {
    const [x, y] = rt.sim.toGrid(e.clientX, e.clientY);
    rt.world.fluctuation(x, y, true);
  });
  rt.start();
  window.__hero = rt;
} catch (e) {
  // no WebGL2: the hero falls back to a still image of a universe
  canvas.replaceWith(Object.assign(document.createElement('img'), {
    src: 'assets/closing.jpg', alt: '', className: 'hero-fallback',
    style: 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover',
  }));
  console.warn('Quanta hero unavailable:', e.message);
}

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

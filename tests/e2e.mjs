// End-to-end check of the deployed site structure in headless Chrome.
// Usage: node tests/e2e.mjs [--shots DIR]
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { serve, launch } from './lib/browser.mjs';

const shotsIdx = process.argv.indexOf('--shots');
const SHOTS = shotsIdx > 0 ? process.argv[shotsIdx + 1] : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const shot = async (page, name) => SHOTS && page.screenshot(path.join(SHOTS, name));

const { server, origin } = await serve();
let failures = 0;
async function check(name, fn, opts) {
  const page = await launch(opts);
  try {
    await fn(page);
    const errors = page.logs.filter((l) => /EXCEPTION|\[error\]/.test(l) && !/favicon|GPU stall/.test(l));
    assert.deepEqual(errors, [], 'console errors');
    console.log(`PASS  ${name}`);
  } catch (e) {
    failures++;
    console.log(`FAIL  ${name}\n      ${e.message.split('\n').join('\n      ')}`);
    console.log(page.logs.slice(-12).map((l) => `      | ${l}`).join('\n'));
  } finally {
    await page.close();
  }
}

await check('play page boots, simulates and renders', async (page) => {
  await page.goto(`${origin}/play/?nogate&seed=42&preset=0`);
  await page.waitFor('window.__quanta && window.__quanta.world.steps > 200');
  const s = await page.eval('({d: __quanta.world.stats.density, life: __quanta.world.life.agents.length, name: document.querySelector("#ruleName").textContent})');
  assert.ok(s.d > 0.05 && s.d < 0.95, `density ${s.d}`);
  assert.ok(s.life > 0, 'creatures alive');
  assert.match(s.name, /^Ψ-[0-9A-F]{4}$/);
  await shot(page, 'desktop.png');
}, { width: 1440, height: 900 });

await check('gate shows and enters silently', async (page) => {
  await page.goto(`${origin}/play/?seed=7`);
  await page.waitFor('document.querySelector("#gate") && window.__quanta?.world.steps > 60');
  await page.sleep(600);
  await shot(page, 'gate.png');
  await page.eval('document.querySelector("#enterSilent").click()');
  await page.waitFor('!document.querySelector("#gate")');
}, { width: 1440, height: 900 });

await check('tools, transport and keyboard act on the universe', async (page) => {
  await page.goto(`${origin}/play/?nogate&seed=3`);
  await page.waitFor('window.__quanta?.world.steps > 30');
  for (const [i, t] of ['vortex', 'life', 'measure', 'vacuum', 'entangle'].entries()) {
    await page.key(String(i + 1), `Digit${i + 1}`);
    await page.click(300 + i * 120, 400);
    await page.sleep(80);
  }
  const userEvents = await page.eval('__quanta.world.log.filter(e => e.kind === "user").length');
  assert.ok(userEvents >= 5, `user events ${userEvents}`);
  assert.ok(await page.eval('__quanta.rt.sim.links.length') >= 1, 'entanglement link exists');
  await page.key(' ', 'Space');
  assert.equal(await page.eval('__quanta.rt.paused'), true);
  const steps = await page.eval('__quanta.world.steps');
  await page.sleep(400);
  assert.equal(await page.eval('__quanta.world.steps'), steps, 'paused universe does not advance');
  await page.key(' ', 'Space');
  await page.key('v', 'KeyV');
  assert.equal(await page.eval('document.querySelector("#viewBtn span").textContent'), 'Fringes');
  await page.key('+', 'Equal');
  assert.equal(await page.eval('__quanta.rt.speed'), 4);
  const before = await page.eval('__quanta.world.evolver.epoch');
  await page.key('m', 'KeyM');
  assert.equal(await page.eval('__quanta.world.evolver.epoch'), before + 1);
  await page.key('o', 'KeyO');
  await page.key('n', 'KeyN');
  await page.sleep(500);
  await shot(page, 'fringes.png');
}, { width: 1280, height: 800 });

await check('laws drawer edits the physics and locks evolution', async (page) => {
  await page.goto(`${origin}/play/?nogate&seed=11&preset=1`);
  await page.waitFor('window.__quanta?.world.steps > 30');
  await page.key('l', 'KeyL');
  await page.waitFor('!document.querySelector("#drawer").hidden');
  const name = await page.eval('__quanta.world.rule.name');
  await page.eval(`(() => { const i = document.querySelector('#in-alpha'); i.value = '900'; i.dispatchEvent(new Event('input')); i.dispatchEvent(new Event('change')); })()`);
  const after = await page.eval('({name: __quanta.world.rule.name, alpha: __quanta.world.rule.g.alpha, locked: __quanta.world.lockLaws, toggle: document.querySelector("#evolveToggle").checked})');
  assert.notEqual(after.name, name);
  assert.ok(Math.abs(after.alpha - 2.0) < 0.01, `alpha ${after.alpha}`);
  assert.equal(after.locked, true);
  assert.equal(after.toggle, false);
  await page.eval('document.querySelector(".term[data-gene=beta]").click()');
  await page.sleep(700);
  await shot(page, 'drawer.png');
}, { width: 1440, height: 900 });

await check('share link round-trips the laws', async (page) => {
  await page.goto(`${origin}/play/?nogate&seed=5&preset=2`);
  await page.waitFor('window.__quanta?.world.steps > 10');
  const url = await page.eval('__quanta.shareUrl()');
  const want = await page.eval('({name: __quanta.world.rule.name, seed: __quanta.world.seed})');
  assert.match(url, /#u=[A-Za-z0-9_-]+$/);
  await page.goto(url.replace(/\?[^#]*/, '?nogate'));
  await page.goto('about:blank');
  await page.goto(url.replace('/play/', '/play/?nogate'));
  await page.waitFor('window.__quanta?.world.steps > 10');
  const got = await page.eval('({name: __quanta.world.rule.name, seed: __quanta.world.seed})');
  assert.deepEqual(got, want);
}, { width: 1024, height: 700 });

await check('mobile layout fits and responds to touch', async (page) => {
  await page.goto(`${origin}/play/?nogate&seed=9`);
  await page.waitFor('window.__quanta?.world.steps > 60');
  const overflow = await page.eval('document.documentElement.scrollWidth > window.innerWidth + 1');
  assert.equal(overflow, false, 'no horizontal overflow');
  const dock = await page.eval('(() => { const r = document.querySelector(".dock").getBoundingClientRect(); return {l: r.left, r: r.right, b: r.bottom}; })()');
  assert.ok(dock.l >= 0 && dock.r <= 390 && dock.b <= 844, JSON.stringify(dock));
  await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 400 }] });
  await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.sleep(300);
  await shot(page, 'mobile.png');
  await page.key('l', 'KeyL');
  await page.sleep(500);
  await shot(page, 'mobile-drawer.png');
}, { width: 390, height: 844, dpr: 2, mobile: true });

await check('landing page renders its live hero', async (page) => {
  await page.goto(`${origin}/?seed=21`);
  await page.waitFor('window.__hero?.world.steps > 120');
  const links = await page.eval('[...document.querySelectorAll("a[href]")].map(a => a.getAttribute("href"))');
  assert.ok(links.some((h) => h.startsWith('play/')), 'links to the app');
  assert.ok(!links.some((h) => h.startsWith('/')), 'no root-absolute links (the site must work under any base path)');
  await shot(page, 'landing-hero.png');
}, { width: 1440, height: 900 });

server.close();
console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
process.exit(failures ? 1 : 0);

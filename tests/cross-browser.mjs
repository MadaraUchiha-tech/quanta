import { webkit, chromium, firefox, devices } from 'playwright';
import fs from 'node:fs';
// Optional cross-browser check of a deployed Quanta site (WebKit = Safari's engine, plus Chrome).
// Setup once: npm i --no-save playwright && npx playwright install webkit
// Run: node tests/cross-browser.mjs [base-url]   (default: the live site)
const B = process.argv[2] || 'https://quanta-universe.vercel.app/';
const OUT = process.env.OUT || 'cross-browser-results';
fs.mkdirSync(OUT, { recursive: true });
const targets = [
  ['WebKit desktop (Safari engine)', webkit, { viewport: { width: 1440, height: 900 } }],
  ['WebKit iPhone 15', webkit, { ...devices['iPhone 15'] }],
  ['Chrome desktop', chromium, { viewport: { width: 1440, height: 900 } }, { channel: 'chrome' }],
  ['Chrome Android (Pixel 7)', chromium, { ...devices['Pixel 7'] }, { channel: 'chrome' }],
  ['Firefox desktop', firefox, { viewport: { width: 1440, height: 900 } }, { firefoxUserPrefs: { 'media.autoplay.default': 0, 'media.autoplay.blocking_policy': 0 } }],
];
const results = [];
for (const [name, type, ctxOpts, launchOpts = {}] of targets) {
  const r = { name, checks: {} };
  const ok = (k, v, note = '') => { r.checks[k] = v ? 'pass' : `FAIL ${note}`; };
  const browser = await type.launch({ headless: true, ...launchOpts, ...(launchOpts.channel ? { args: ['--autoplay-policy=no-user-gesture-required'] } : {}) });
  const context = await browser.newContext({ ...ctxOpts, acceptDownloads: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall/.test(m.text())) errors.push(m.text()); });
  const slug = name.split(' ')[0] + (ctxOpts.isMobile ? '-mobile' : '-desktop');
  try {
    // landing
    await page.goto(B, { waitUntil: 'load' });
    const hero = await page.waitForFunction(() => window.__hero?.world.steps > 60, null, { timeout: 45000 }).then(() => true, () => false);
    ok('landing hero runs', hero);
    // app + gate + live sound
    await page.goto(B + 'play/?seed=42', { waitUntil: 'load' });
    const gl = await page.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); return { webgl2: !!c, f32: !!c?.getExtension('EXT_color_buffer_float'), f16: !!c?.getExtension('EXT_color_buffer_half_float'), renderer: c?.getParameter(c.RENDERER) }; });
    r.gl = gl;
    ok('WebGL2 + float render targets', gl.webgl2 && (gl.f32 || gl.f16));
    const sim = await page.waitForFunction(() => window.__quanta?.world.steps > 120, null, { timeout: 45000 }).then(() => true, () => false);
    ok('universe simulates', sim);
    await page.click('#enterSound');
    await page.waitForTimeout(2500);
    const snd = await page.evaluate(() => { const s = __quanta.sound; return { running: s.running, state: s.ctx?.state, t: s.ctx?.currentTime, np: document.querySelector('#nowPlaying').textContent }; });
    await page.waitForTimeout(1000);
    const t2 = await page.evaluate(() => __quanta.sound.ctx?.currentTime);
    r.sound = { ...snd, advanced: +(t2 - snd.t).toFixed(2) };
    ok('sound plays (audio clock advancing, chord shown)', snd.state === 'running' && t2 > snd.t + 0.5 && /\w/.test(snd.np));
    // tools by pointer
    const box = await page.locator('#universe').boundingBox();
    const before = await page.evaluate(() => __quanta.world.log.filter((e) => e.kind === 'user').length);
    for (const [i, tool] of ['vortex', 'life', 'entangle'].entries()) {
      await page.click(`.tool[data-tool=${tool}]`);
      if (ctxOpts.hasTouch) await page.touchscreen.tap(box.x + box.width * (0.3 + i * 0.2), box.y + box.height * 0.4);
      else await page.mouse.click(box.x + box.width * (0.3 + i * 0.2), box.y + box.height * 0.4);
    }
    const after = await page.evaluate(() => __quanta.world.log.filter((e) => e.kind === 'user').length);
    ok('tools respond to ' + (ctxOpts.hasTouch ? 'touch' : 'mouse'), after - before >= 3, `${after - before}`);
    // laws drawer
    await page.click('#lawsBtn');
    await page.locator('#in-beta').fill('100');
    ok('laws drawer edits physics', await page.evaluate(() => __quanta.world.rule.g.beta < -1.5 && __quanta.world.lockLaws));
    await page.click('#drawerClose');
    // layout
    ok('no horizontal overflow', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.screenshot({ path: `${OUT}/${slug}.png` });
    // save image
    const [img] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }).catch(() => null), page.evaluate(() => document.querySelector('#snapBtn').click())]);
    const imgPath = img && await img.path();
    const imgSize = imgPath ? fs.statSync(imgPath).size : 0;
    ok('save image downloads a PNG', imgSize > 20000 && img.suggestedFilename().endsWith('.png'), `${imgSize} bytes`);
    // record a ~4 s clip with sound
    const rec = await page.evaluate(() => !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream));
    if (rec) {
      await page.evaluate(() => document.querySelector('#recordBtn').click());
      await page.waitForTimeout(4000);
      const [vid] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }).catch(() => null), page.evaluate(() => document.querySelector('#recordBtn').click())]);
      const vPath = vid && await vid.path();
      const vSize = vPath ? fs.statSync(vPath).size : 0;
      r.clip = vid ? `${vid.suggestedFilename()} ${(vSize / 1024).toFixed(0)} KB` : 'none';
      if (vPath) fs.copyFileSync(vPath, `${OUT}/${slug}-${vid.suggestedFilename()}`);
      ok('record produces a video file', vSize > 30000, r.clip);
    } else ok('record produces a video file', false, 'MediaRecorder/captureStream missing');
    // share link
    const url = await page.evaluate(() => __quanta.shareUrl());
    const want = await page.evaluate(() => __quanta.world.rule.name);
    const p2 = await context.newPage();
    await p2.goto(url);
    await p2.waitForFunction(() => window.__quanta?.world.steps > 10, null, { timeout: 30000 });
    ok('share link reopens the same laws', (await p2.evaluate(() => __quanta.world.rule.name)) === want);
    await p2.close();
    // offline after first visit
    const sw = await page.evaluate(() => navigator.serviceWorker ? navigator.serviceWorker.ready.then((r) => !!r.active) : false).catch(() => false);
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    let offline = false;
    try {
      await page.goto(B + 'play/?nogate', { waitUntil: 'load', timeout: 20000 });
      offline = await page.waitForFunction(() => window.__quanta?.world.steps > 30, null, { timeout: 30000 }).then(() => true, () => false);
    } catch (e) { r.offlineErr = String(e).slice(0, 120); }
    await context.setOffline(false);
    ok('works offline after first visit', sw && offline, `sw=${sw}`);
    // WebKit's own media-control icons fail to load in headless mode; that is the engine, not Quanta
    const real = errors.filter((e) => !/net::ERR_INTERNET_DISCONNECTED|Failed to load resource|offline|Button failed to load, iconName =/i.test(e));
    ok('no page errors', real.length === 0, real.slice(0, 3).join(' | '));
  } catch (e) {
    r.checks.crash = 'FAIL ' + String(e).split('\n')[0];
  }
  await browser.close();
  results.push(r);
  console.log(`\n## ${name}${r.gl ? `  [${r.gl.renderer}]` : ''}`);
  for (const [k, v] of Object.entries(r.checks)) console.log(`  ${v === 'pass' ? 'PASS' : v.startsWith('FAIL') ? 'FAIL' : '    '}  ${k}${v.startsWith('FAIL') ? '  → ' + v.slice(5) : ''}`);
  if (r.sound) console.log('        sound:', JSON.stringify(r.sound));
  if (r.clip) console.log('        clip:', r.clip);
}
fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 2));

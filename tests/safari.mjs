// Real-Safari check of a deployed Quanta site through safaridriver (W3C WebDriver, no dependencies).
// One-time setup: sudo safaridriver --enable    Run: node tests/safari.mjs [base-url]
import { spawn } from 'node:child_process';

const BASE = process.argv[2] || 'https://quanta-universe.vercel.app/';
const PORT = 4444 + Math.floor(Math.random() * 400);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const driver = spawn('/usr/bin/safaridriver', ['-p', String(PORT)], { stdio: 'ignore' });
let sid = null;

async function wd(method, path, body) {
  const r = await fetch(`http://127.0.0.1:${PORT}${path}`, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json();
  if (j.value && j.value.error) throw new Error(`${j.value.error}: ${j.value.message}`);
  return j.value;
}
const s = (path) => `/session/${sid}${path}`;
const js = (script, args = []) => wd('POST', s('/execute/sync'), { script, args });
const jsAsync = (script, args = []) => wd('POST', s('/execute/async'), { script, args });
const go = (url) => wd('POST', s('/url'), { url });
const click = async (css) => { const el = await wd('POST', s('/element'), { using: 'css selector', value: css }); await wd('POST', s(`/element/${Object.values(el)[0]}/click`), {}); };
async function waitFor(expr, timeout = 45000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { try { if (await js(`return !!(${expr})`)) return true; } catch {} await sleep(250); }
  return false;
}

const results = [];
const check = (name, ok, note = '') => { results.push([name, ok, note]); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note ? `  (${note})` : ''}`); };

try {
  for (let i = 0; i < 40; i++) { try { await fetch(`http://127.0.0.1:${PORT}/status`); break; } catch { await sleep(150); } }
  const sess = await wd('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'safari' } } });
  sid = sess.sessionId;
  console.log(`Safari ${sess.capabilities.browserVersion} on ${sess.capabilities.platformName}\n`);
  await wd('POST', s('/window/rect'), { width: 1440, height: 900, x: 0, y: 0 });

  await go(BASE);
  check('landing hero runs', await waitFor('window.__hero && window.__hero.world.steps > 60'));

  await go(BASE + 'play/?seed=42');
  const gl = await js(`const c = document.createElement('canvas').getContext('webgl2'); return { webgl2: !!c, f32: !!(c && c.getExtension('EXT_color_buffer_float')), f16: !!(c && c.getExtension('EXT_color_buffer_half_float')) };`);
  check('WebGL2 with float render targets', gl.webgl2 && (gl.f32 || gl.f16), JSON.stringify(gl));
  check('universe simulates', await waitFor('window.__quanta && __quanta.world.steps > 120'));
  const stats = await js('return { d: __quanta.world.stats.density, life: __quanta.world.life.agents.length, name: __quanta.world.rule.name };');
  check('field and creatures are alive', stats.d > 0.05 && stats.d < 0.95 && stats.life > 0, `density ${stats.d.toFixed(3)}, ${stats.life} creatures, ${stats.name}`);

  await click('#enterSound');                      // a real, trusted click: Safari's audio unlock rule applies
  await sleep(2500);
  const a1 = await js('const c = __quanta.sound.ctx; return { state: c && c.state, t: c && c.currentTime, chord: document.querySelector("#nowPlaying").textContent };');
  await sleep(1500);
  const t2 = await js('return __quanta.sound.ctx && __quanta.sound.ctx.currentTime;');
  check('sound plays after Enter with sound', a1.state === 'running' && t2 > a1.t + 1, `${a1.state}, clock +${(t2 - a1.t).toFixed(2)}s, "${a1.chord}"`);

  const before = await js('return __quanta.world.log.filter(e => e.kind === "user").length;');
  for (const tool of ['vortex', 'life', 'entangle']) { await click(`.tool[data-tool=${tool}]`); await click('#universe'); }
  const after = await js('return __quanta.world.log.filter(e => e.kind === "user").length;');
  check('tools respond to clicks on the field', after - before >= 3, `${after - before} events`);

  await click('#lawsBtn');
  await js(`const i = document.querySelector('#in-beta'); i.value = '100'; i.dispatchEvent(new Event('input')); i.dispatchEvent(new Event('change')); return true;`);
  check('laws drawer edits the physics', await js('return __quanta.world.rule.g.beta < -1.5 && __quanta.world.lockLaws;'));
  await click('#drawerClose');

  const png = await jsAsync('const done = arguments[arguments.length - 1]; __quanta.rt.snapshot().then(b => done(b ? b.size : 0), () => done(0));');
  check('save image produces a PNG', png > 20000, `${(png / 1024).toFixed(0)} KB`);

  // capture the clip the Record button would download, instead of letting Safari save it.
  // The site's CSP (connect-src 'self') rightly blocks fetch() of blob: URLs, so read the
  // Blob where it is turned into a download URL instead.
  await js(`window.__clip = null; window.__blobs = new Map();
    const make = URL.createObjectURL; URL.createObjectURL = function (b) { const u = make.call(URL, b); if (b instanceof Blob) __blobs.set(u, b); return u; };
    HTMLAnchorElement.prototype.click = function () { const b = __blobs.get(this.href); if (this.download && b) window.__clip = { name: this.download, size: b.size, type: b.type }; };
    return true;`);
  const canRecord = await js('return !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream);');
  if (canRecord) {
    await click('#recordBtn'); await sleep(4000); await click('#recordBtn');
    await waitFor('window.__clip', 20000);
    const clip = await js('return window.__clip;');
    check('Record produces a video with sound', !!clip && clip.size > 30000, clip ? `${clip.name}, ${(clip.size / 1024).toFixed(0)} KB, ${clip.type}` : 'no file');
    const tracks = await js(`return (function () { const d = __quanta.sound.streamDestination(); return d ? d.stream.getAudioTracks().length : 0; })();`);
    check('recording includes the audio track', tracks > 0, `${tracks} audio track(s)`);
  } else check('Record produces a video with sound', false, 'MediaRecorder or captureStream missing');

  const url = await js('return __quanta.shareUrl();');
  const want = await js('return __quanta.world.rule.name;');
  await go('about:blank');
  await go(url);
  await waitFor('window.__quanta && __quanta.world.steps > 10');
  check('share link reopens the same laws', (await js('return __quanta.world.rule.name;')) === want, want);
  check('no horizontal overflow', await js('return document.documentElement.scrollWidth <= innerWidth + 1;'));
} catch (e) {
  check('run completed', false, e.message.split('\n')[0]);
} finally {
  if (sid) await wd('DELETE', `/session/${sid}`).catch(() => {});
  driver.kill();
  const failed = results.filter((r) => !r[1]).length;
  console.log(`\n${results.length - failed}/${results.length} passed in real Safari`);
  process.exitCode = failed ? 1 : 0;
}

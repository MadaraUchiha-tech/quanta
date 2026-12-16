// Headless-Chrome acceptance check for site/js/audio.js (CDP over WebSocket, no deps).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { findChrome } from './lib/browser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = findChrome();
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

// tiny static server: only /site and /tests are exposed
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const rel = path.normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  const file = path.join(ROOT, rel);
  if (!/^\/(site|tests)\//.test(rel) || !file.startsWith(ROOT)) { res.writeHead(404).end('nope'); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' }).end(data);
  });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const dbgPort = 9300 + Math.floor(Math.random() * 500);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'quanta-chrome-'));
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${dbgPort}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let exitCode = 1;
try {
  let targets = null;
  for (let i = 0; i < 100 && !targets; i++) {
    try { targets = await (await fetch(`http://127.0.0.1:${dbgPort}/json/list`)).json(); } catch { await sleep(100); }
  }
  if (!targets) throw new Error('Chrome DevTools endpoint never came up');
  const page = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const waiting = new Map(); const logs = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
    else if (m.method === 'Runtime.consoleAPICalled') logs.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
    else if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION ' + JSON.stringify(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; waiting.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/tests/audio-offline.html` });

  let result = null;
  const t0 = Date.now();
  while (Date.now() - t0 < 120000) {
    const r = await send('Runtime.evaluate', { expression: 'JSON.stringify(window.__result)', returnByValue: true });
    const v = r.result?.result?.value;
    if (v && v !== 'null') { result = JSON.parse(v); break; }
    await sleep(300);
  }
  if (!result) throw new Error('timed out waiting for render; console: ' + logs.join(' | '));
  if (result.error) throw new Error('page error: ' + result.error);

  const warm = result.rms.slice(2);
  const inRange = warm.filter((x) => x >= 0.03 && x <= 0.35).length;
  console.log(`sampleRate=${result.sampleRate} channels=${result.channels} samples=${result.length}`);
  console.log(`peak         = ${result.peak.toFixed(4)}`);
  console.log(`maxJump      = ${result.maxJump.toFixed(4)} (at ${result.maxJumpAt.toFixed(3)} s)`);
  console.log(`NaN count    = ${result.nan}`);
  console.log('RMS per 1 s window:');
  result.rms.forEach((x, i) => console.log(`  [${String(i).padStart(2)}-${String(i + 1).padStart(2)}s] ${x.toFixed(4)}${i < 2 ? '  (fade-in)' : ''}`));
  console.log(`RMS windows in 0.03..0.35 after fade-in: ${inRange}/${warm.length}`);
  if (logs.length) console.log('console:', logs.join(' | '));
  const checks = {
    'no NaN': result.nan === 0,
    'peak <= 0.99': result.peak <= 0.99,
    'RMS in range for >=90% windows': inRange >= 0.9 * warm.length,
    'max jump < 0.3': result.maxJump < 0.3,
  };
  let ok = true;
  for (const [k, v] of Object.entries(checks)) { console.log(`${v ? 'PASS' : 'FAIL'}  ${k}`); ok &&= v; }
  exitCode = ok ? 0 : 1;
  ws.close();
} catch (e) {
  console.error('ERROR:', e.message);
} finally {
  chrome.kill('SIGKILL');
  server.close();
  await new Promise((r) => (chrome.exitCode !== null ? r() : chrome.once('exit', r)));
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* temp dir; the OS cleans it */ }
  process.exit(exitCode);
}

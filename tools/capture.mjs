// Regenerates every marketing asset from the real engine in headless Chrome:
// figure stills, the Open Graph card, the 40-second film (with the soundtrack
// the run composed), its poster, and a GIF for the README.
// Usage: node tools/capture.mjs [stills|og|film|all]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { serve, launch, ROOT } from '../tests/lib/browser.mjs';

const OUT = path.join(ROOT, 'site', 'assets');
const what = process.argv[2] || 'all';
const { server, origin } = await serve();
const jpeg = (src, dst, q = 3) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-q:v', String(q), dst]);

async function still(name, url, { w = 1200, h = 750, frames = 360, before } = {}) {
  const page = await launch({ width: w, height: h });
  try {
    await page.goto(`${origin}${url}`);
    await page.waitFor('window.__quanta?.world.steps > 4');
    await page.eval('__quanta.rt.stop(); __quanta.world.auto = false; true');
    if (before) await page.eval(before);
    await page.eval(`(() => { const q = __quanta; for (let i = 0; i < ${frames}; i++) q.world.tick(2); q.rt.start(); return true; })()`);
    await page.sleep(700);
    const png = path.join(os.tmpdir(), `${name}.png`);
    await page.screenshot(png);
    jpeg(png, path.join(OUT, `${name}.jpg`));
    console.log('wrote', name);
  } finally { await page.close(); }
}

if (what === 'stills' || what === 'all') {
  await still('fig-field', '/play/?clean&preset=1&seed=11');
  await still('fig-life', '/play/?clean&preset=3&seed=5', { frames: 520, before: `(() => { const w = __quanta.world; for (const [x, y] of [[.3,.4],[.55,.6],[.7,.3],[.45,.5]]) w.panspermia(x * w.w, y * w.h, true); return true; })()` });
  await still('fig-laws', '/play/?nogate&preset=2&seed=8', { frames: 300, before: `(() => { __quanta.openDrawer(true); document.querySelector('#chronicle').innerHTML=''; return true; })()` });
  await still('fig-sound', '/play/?nogate&preset=3&seed=4&view=1', { frames: 420, before: `(async () => { await __quanta.setSound(true); return true; })()` });
  await still('closing', '/play/?clean&preset=2&seed=31&view=1', { w: 1600, h: 900, frames: 420 });
}

if (what === 'og' || what === 'all') {
  const page = await launch({ width: 1200, height: 630 });
  try {
    await page.goto(`${origin}/__tests/capture/og.html`);
    await page.waitFor('window.__ogReady', 120000);
    await page.sleep(500);
    const png = path.join(os.tmpdir(), 'og.png');
    await page.screenshot(png);
    jpeg(png, path.join(OUT, 'og.jpg'));
    console.log('wrote og.jpg');
  } finally { await page.close(); }
}

if (what === 'film' || what === 'all') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'quanta-film-'));
  const page = await launch({ width: 1280, height: 720 });
  try {
    await page.goto(`${origin}/__tests/capture/film.html`);
    await page.waitFor('window.__filmReady', 60000);
    const total = await page.eval('film.total');
    let i = 0;
    while (i < total) {
      const frames = await page.eval('film.next(30)');
      for (const d of frames) fs.writeFileSync(path.join(dir, `f${String(i++).padStart(5, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
      if (i % 300 === 0) console.log(`  frame ${i}/${total}`);
    }
    const wav = await page.eval('film.audio()');
    fs.writeFileSync(path.join(dir, 'audio.wav'), Buffer.from(wav, 'base64'));
    const mp4 = path.join(OUT, 'quanta-film.mp4');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(dir, 'f%05d.jpg'), '-i', path.join(dir, 'audio.wav'),
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-maxrate', '3200k', '-bufsize', '6400k', '-pix_fmt', 'yuv420p', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '160k', '-ar', '44100', '-shortest', '-movflags', '+faststart', mp4]);
    jpeg(path.join(dir, 'f00090.jpg'), path.join(OUT, 'film-poster.jpg'));
    // README GIF: 4 seconds of creatures crossing the spiral field, 480 px wide, about 4 MB
    const gif = path.join(OUT, 'quanta.gif');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '6.5', '-t', '4', '-i', mp4, '-vf',
      'fps=12,scale=480:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle', gif]);
    console.log('wrote quanta-film.mp4, film-poster.jpg, quanta.gif');
  } finally { await page.close(); fs.rmSync(dir, { recursive: true, force: true }); }
}

if (what === 'vertical' || what === 'all') {
  // 9:16 cut of the same film for Reels, TikTok and Shorts (1080×1920, same soundtrack)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'quanta-vert-'));
  const page = await launch({ width: 720, height: 1280 });
  try {
    await page.goto(`${origin}/__tests/capture/film.html?w=1080&h=1920`);
    await page.waitFor('window.__filmReady', 60000);
    const total = await page.eval('film.total');
    let i = 0;
    while (i < total) {
      const frames = await page.eval('film.next(20)');
      for (const d of frames) fs.writeFileSync(path.join(dir, `f${String(i++).padStart(5, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
      if (i % 300 === 0) console.log(`  frame ${i}/${total}`);
    }
    fs.writeFileSync(path.join(dir, 'audio.wav'), Buffer.from(await page.eval('film.audio()'), 'base64'));
    const out = path.join(ROOT, 'docs', 'launch', 'media');
    fs.mkdirSync(out, { recursive: true });
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(dir, 'f%05d.jpg'), '-i', path.join(dir, 'audio.wav'),
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-maxrate', '6000k', '-bufsize', '12000k', '-pix_fmt', 'yuv420p', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-shortest', '-movflags', '+faststart', path.join(out, 'quanta-vertical.mp4')]);
    jpeg(path.join(dir, 'f00090.jpg'), path.join(out, 'quanta-vertical-cover.jpg'));
    console.log('wrote docs/launch/media/quanta-vertical.mp4 and quanta-vertical-cover.jpg');
  } finally { await page.close(); fs.rmSync(dir, { recursive: true, force: true }); }
}

server.close();

// Quanta — the play page.
import { Runtime, UnsupportedError, prefersReducedMotion } from './runtime.js';
import { Rule, PRESETS, GENES, makeRng, encodeUniverse, decodeUniverse } from './engine/rule.js';
import { SPECIES_COLORS } from './engine/life.js';
import { noteName, pitchClass } from './engine/music.js';
import { SoundEngine } from './audio.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const VIEWS = ['Phase', 'Fringes', 'Probability'];
const SPEEDS = [1, 2, 4, 8];
const TOOLS = ['vortex', 'life', 'measure', 'vacuum', 'entangle'];

// ── boot ─────────────────────────────────────────────────────────────────────
function fromHash() {
  const m = location.hash.match(/[#&]u=([A-Za-z0-9_-]+)/);
  return m ? decodeUniverse(m[1]) : null;
}

let shared = fromHash();
let rt;
try {
  const presetParam = params.get('preset');
  rt = new Runtime($('#universe'), {
    rule: shared?.rule ?? Rule.preset(presetParam !== null ? Number(presetParam) : 0),
    seed: shared?.seed ?? (params.has('seed') ? Number(params.get('seed')) : undefined),
  });
} catch (e) {
  document.body.classList.add('failed');
  $('#fatal').hidden = false;
  $('#fatalReason').textContent = e instanceof UnsupportedError ? e.message : `The graphics engine failed to start: ${e.message}`;
  console.error(e);
  throw e;
}
const world = () => rt.world;
const sound = new SoundEngine();
let soundStarted = false;
let tool = 'vortex';
let lastScore = null;

// ── toast + live region ─────────────────────────────────────────────────────
let toastTimer = 0;
function toast(text, link) {
  const el = $('#toast');
  el.textContent = text;
  if (link) {
    const a = document.createElement('a');
    a.href = link.href;
    a.textContent = link.text;
    if (link.download) a.download = link.download;
    el.append(a);
  }
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), link ? 7000 : 3200);
}
const announce = (t) => { $('#liveRegion').textContent = t; };

// ── chronicle (what just happened) ──────────────────────────────────────────
function attachChronicle(w) {
  w.on((entry) => {
    const ol = $('#chronicle');
    const li = document.createElement('li');
    li.dataset.kind = entry.kind;
    li.textContent = entry.text;
    ol.prepend(li);
    while (ol.children.length > 5) ol.lastElementChild.remove();
    setTimeout(() => li.classList.add('fade'), 9000);
    setTimeout(() => li.remove(), 10400);
    if (entry.kind === 'user' || entry.kind === 'cosmic') announce(entry.text);
  });
}
attachChronicle(world());

// ── sound ────────────────────────────────────────────────────────────────────
async function setSound(on) {
  const btn = $('#soundBtn');
  if (on && !soundStarted) {
    try {
      await sound.start();
      soundStarted = true;
    } catch (e) {
      console.error(e);
      toast('Sound could not start in this browser.');
      return;
    }
  }
  if (soundStarted) sound.setMuted(!on);
  btn.setAttribute('aria-pressed', String(on));
  btn.querySelector('span').textContent = on ? 'Sound on' : 'Sound';
  $('#nowPlaying').hidden = !on;
}
const soundOn = () => $('#soundBtn').getAttribute('aria-pressed') === 'true';

setInterval(() => {
  lastScore = world().score();
  if (soundStarted) sound.update(lastScore);
  if (soundOn() && lastScore) {
    $('#nowPlaying').innerHTML = `<b>${pitchClass(lastScore.root)} ${lastScore.scaleName}</b> ${lastScore.chord.map(noteName).join(' ')}`;
  }
}, 500);

// ── gate ─────────────────────────────────────────────────────────────────────
function closeGate() {
  const g = $('#gate');
  g.classList.add('leaving');
  setTimeout(() => g.remove(), 520);
}
if (params.has('clean')) document.body.classList.add('clean');
if (params.has('view')) { rt.view = Number(params.get('view')) % VIEWS.length; document.querySelector('#viewBtn span').textContent = VIEWS[rt.view]; }
if (params.has('nogate') || params.has('clean')) {
  $('#gate').remove();
} else {
  if (shared) {
    const s = $('#gateShared');
    s.hidden = false;
    s.textContent = `Someone shared the laws ${shared.rule.name} with you.`;
  }
  $('#enterSound').addEventListener('click', () => { setSound(true); closeGate(); });
  $('#enterSilent').addEventListener('click', closeGate);
  $('#enterSound').focus();
}

// ── tools and pointer ───────────────────────────────────────────────────────
function setTool(t) {
  tool = t;
  for (const b of document.querySelectorAll('.tool')) b.setAttribute('aria-checked', String(b.dataset.tool === t));
}
for (const b of document.querySelectorAll('.tool')) b.addEventListener('click', () => setTool(b.dataset.tool));

function ripple(cx, cy) {
  if (prefersReducedMotion()) return;
  const r = document.createElement('span');
  r.className = 'ripple';
  r.style.left = `${cx}px`;
  r.style.top = `${cy}px`;
  $('#markers').append(r);
  setTimeout(() => r.remove(), 800);
}

function apply(clientX, clientY) {
  const [x, y] = rt.sim.toGrid(clientX, clientY);
  const w = world();
  if (tool === 'vortex') w.fluctuation(x, y, true);
  else if (tool === 'life') w.panspermia(x, y, true);
  else if (tool === 'measure') w.measure(x, y, true);
  else if (tool === 'vacuum') w.vacuum(x, y, true);
  else if (tool === 'entangle') w.entangle(x, y, true);
  const r = rt.canvas.getBoundingClientRect();
  ripple(clientX - r.left, clientY - r.top);
}

let drag = null;
rt.canvas.addEventListener('pointerdown', (e) => {
  rt.canvas.setPointerCapture(e.pointerId);
  apply(e.clientX, e.clientY);
  drag = tool === 'vortex' ? { x: e.clientX, y: e.clientY } : null;
});
rt.canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 48) {
    drag = { x: e.clientX, y: e.clientY };
    const [x, y] = rt.sim.toGrid(e.clientX, e.clientY);
    world().vortexAt(x, y, 7);
  }
});
for (const ev of ['pointerup', 'pointercancel']) rt.canvas.addEventListener(ev, () => { drag = null; });

// entanglement markers follow the links
rt.onFrame(() => {
  const box = $('#markers');
  const links = rt.sim.links;
  let marks = [...box.querySelectorAll('.marker')];
  while (marks.length < links.length * 2) {
    const m = document.createElement('span');
    m.className = `marker${marks.length % 2 ? ' pair' : ''}`;
    box.append(m);
    marks = [...box.querySelectorAll('.marker')];
  }
  marks.forEach((m, i) => {
    const l = links[i >> 1];
    if (!l) return m.remove();
    const [cx, cy] = rt.sim.toCss(i % 2 ? l.bx : l.ax, i % 2 ? l.by : l.ay);
    m.style.transform = `translate(${cx}px, ${cy}px)`;
    m.style.left = '0';
    m.style.top = '0';
  });
});

// ── transport ────────────────────────────────────────────────────────────────
function setPaused(p) {
  rt.paused = p;
  const b = $('#pauseBtn');
  b.setAttribute('aria-pressed', String(p));
  b.querySelector('span').textContent = p ? 'Play' : 'Pause';
  b.setAttribute('aria-label', p ? 'Play' : 'Pause');
}
function setSpeed(s) {
  rt.speed = s;
  $('#speedBtn span').textContent = `${s}×`;
}
function cycleSpeed(dir) {
  const i = SPEEDS.indexOf(rt.speed);
  setSpeed(SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, (i < 0 ? 1 : i) + dir))]);
}
function cycleView() {
  rt.view = (rt.view + 1) % VIEWS.length;
  $('#viewBtn span').textContent = VIEWS[rt.view];
  announce(`View: ${VIEWS[rt.view]}`);
}
setSpeed(rt.speed);
$('#pauseBtn').addEventListener('click', () => setPaused(!rt.paused));
$('#speedBtn').addEventListener('click', () => setSpeed(SPEEDS[(SPEEDS.indexOf(rt.speed) + 1) % SPEEDS.length]));
$('#viewBtn').addEventListener('click', cycleView);
$('#observeBtn').addEventListener('click', () => world().observeAll());
$('#bangBtn').addEventListener('click', () => world().bigBang());
$('#soundBtn').addEventListener('click', () => setSound(!soundOn()));

// ── laws drawer ──────────────────────────────────────────────────────────────
const geneRows = new Map();
let draggingGene = null;
function buildGenes() {
  const box = $('#genes');
  for (const [key, sym, name, lo, hi, , explain] of GENES) {
    const row = document.createElement('div');
    row.className = 'gene';
    row.id = `gene-${key}`;
    row.innerHTML = `<span class="sym" aria-hidden="true">${sym}</span><label class="name" for="in-${key}">${name}</label>
      <output for="in-${key}"></output><input id="in-${key}" type="range" min="0" max="1000" step="1" title="${explain}">`;
    const input = row.querySelector('input');
    input.setAttribute('aria-describedby', `desc-${key}`);
    const desc = document.createElement('span');
    desc.id = `desc-${key}`;
    desc.className = 'sr-only';
    desc.textContent = explain;
    row.append(desc);
    input.addEventListener('pointerdown', () => { draggingGene = key; });
    input.addEventListener('pointerup', () => { draggingGene = null; });
    input.addEventListener('input', () => {
      const v = lo + (Number(input.value) / 1000) * (hi - lo);
      const w = world();
      w.setRule(w.rule.with(key, v), false);
      if (!w.lockLaws) setEvolve(false, 'Evolution paused while you edit. Turn it back on any time.');
      paintGene(key);
    });
    input.addEventListener('change', () => world().say(`You set ${sym} to ${fmt(world().rule.g[key])}`, 'user'));
    box.append(row);
    geneRows.set(key, { row, input, out: row.querySelector('output'), lo, hi });
  }
}
const fmt = (v) => (Math.abs(v) < 0.1 && v !== 0 ? v.toFixed(4) : v.toFixed(2));
function paintGene(key) {
  const { input, out, lo, hi } = geneRows.get(key);
  const v = world().rule.g[key];
  const p = ((v - lo) / (hi - lo)) * 100;
  if (draggingGene !== key) input.value = String(Math.round(p * 10));
  input.style.setProperty('--p', `${p}%`);
  out.textContent = fmt(v);
}
function setEvolve(on, note) {
  world().lockLaws = !on;
  $('#evolveToggle').checked = on;
  $('#evolveNote').textContent = note ?? (on
    ? 'Every epoch the universe scores its laws and mutates them from the best it has found.'
    : 'The laws stay as they are. The universe still scores them each epoch.');
}
buildGenes();
$('#evolveToggle').addEventListener('change', (e) => setEvolve(e.target.checked));

const presetBox = $('#presets');
PRESETS.forEach(([name], i) => {
  const b = document.createElement('button');
  b.className = 'btn';
  b.textContent = name;
  b.addEventListener('click', () => {
    const w = world();
    w.setRule(Rule.preset(i), false);
    w.say(`You chose ${name}`, 'user');
  });
  presetBox.append(b);
});
const rng = makeRng(Date.now() >>> 0);
$('#mutateBtn').addEventListener('click', () => world().mutate());
$('#randomBtn').addEventListener('click', () => { const r = Rule.random(rng); world().setRule(r, false); world().say(`Random laws: ${r.name}`, 'user'); });

for (const t of document.querySelectorAll('.term')) {
  t.addEventListener('click', () => {
    const { row, input } = geneRows.get(t.dataset.gene);
    row.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
    row.classList.remove('flash');
    void row.offsetWidth;
    row.classList.add('flash');
    setTimeout(() => row.classList.remove('flash'), 1300);
    input.focus({ preventScroll: true });
  });
}

function openDrawer(open) {
  const d = $('#drawer');
  d.hidden = !open;
  document.body.classList.toggle('drawer-open', open);
  $('#lawsBtn').setAttribute('aria-expanded', String(open));
  if (open) { refreshDrawer(); $('#drawerClose').focus(); } else $('#lawsBtn').focus();
}
$('#lawsBtn').addEventListener('click', () => openDrawer($('#drawer').hidden));
$('#drawerClose').addEventListener('click', () => openDrawer(false));

function refreshDrawer() {
  const w = world();
  for (const key of geneRows.keys()) paintGene(key);
  const current = PRESETS.findIndex(([, g]) => new Rule(g).equals(w.rule));
  [...presetBox.children].forEach((b, i) => b.setAttribute('aria-current', String(i === current)));
  const list = $('#species');
  const top = w.life.topSpecies(6);
  const max = Math.max(1, ...top.map((s) => s.alive));
  list.innerHTML = top.length ? '' : '<li class="empty">No life right now. Seed some with the Life tool.</li>';
  for (const s of top) {
    const li = document.createElement('li');
    li.style.setProperty('--c', SPECIES_COLORS[s.color]);
    li.innerHTML = `<span class="glyph" aria-hidden="true">${s.glyph}</span><span>${s.name}</span><span class="bar" style="width:${(s.alive / max) * 100}%"></span><span class="count"></span>`;
    li.querySelector('.count').textContent = `${s.alive} alive, gen ${s.maxGen}`;
    list.append(li);
  }
  $('#seedValue').textContent = String(w.seed);
}

// ── heads-up display ─────────────────────────────────────────────────────────
setInterval(() => {
  const w = world();
  $('#ruleName').textContent = w.rule.name;
  $('#champ').hidden = !w.rule.equals(w.evolver.champion) || w.evolver.champFit <= 0;
  $('#epoch').textContent = String(w.evolver.epoch);
  $('#lifeCount').textContent = String(w.life.agents.length);
  $('#speciesCount').textContent = String(w.life.species.size);
  const p = Math.round(w.evolver.progress * 100);
  $('#epochBar').style.width = `${p}%`;
  $('.epoch-bar').setAttribute('aria-valuenow', String(p));
  if (!$('#drawer').hidden) refreshDrawer();
}, 300);

// ── share, snapshot, record ──────────────────────────────────────────────────
function shareUrl() {
  const w = world();
  return `${location.origin}${location.pathname}#u=${encodeUniverse(w.rule, w.seed)}`;
}
async function share() {
  const url = shareUrl();
  history.replaceState(null, '', url);
  const title = `Quanta universe ${world().rule.name}`;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ title, text: 'A universe that rewrites its own physics.', url }); return; } catch { /* fall through */ }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast('Link copied. It opens a universe with these laws.');
  } catch {
    toast('Copy this link:', { href: url, text: 'link to these laws' });
  }
}
$('#shareBtn').addEventListener('click', share);
$('#copyLinkBtn').addEventListener('click', share);

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return url;
}
async function snapshot() {
  const blob = await rt.snapshot();
  if (!blob) return toast('This browser could not capture the image.');
  download(blob, `quanta-${world().rule.name}.png`);
  toast('Image saved.');
}
$('#snapBtn').addEventListener('click', snapshot);

const recorder = { active: false };
function pickMime() {
  const types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  return types.find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
}
function startRecording() {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
    return toast('Recording is not supported in this browser. Try Chrome, Edge, Firefox or Safari 14.1+.');
  }
  const src = rt.canvas;
  const scale = Math.min(1, 1920 / src.width);
  const comp = document.createElement('canvas');
  comp.width = Math.round((src.width * scale) / 2) * 2;
  comp.height = Math.round((src.height * scale) / 2) * 2;
  const ctx = comp.getContext('2d');
  const stream = comp.captureStream(30);
  if (soundStarted && soundOn()) {
    const dest = sound.streamDestination();
    for (const t of dest?.stream.getAudioTracks() ?? []) stream.addTrack(t);
  }
  const mimeType = pickMime();
  const mr = new MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: 8_000_000 } : undefined);
  const chunks = [];
  mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  mr.onstop = () => {
    unhook();
    const type = mr.mimeType || mimeType || 'video/webm';
    const blob = new Blob(chunks, { type });
    const ext = type.includes('mp4') ? 'mp4' : 'webm';
    download(blob, `quanta-${world().rule.name}.${ext}`);
    toast(`Clip saved (${(blob.size / 1e6).toFixed(1)} MB).`);
    $('#recordBtn').classList.remove('recording');
    $('#recordBtn span').textContent = 'Record';
    recorder.active = false;
  };
  const fontPx = Math.round(comp.height / 34);
  const unhook = rt.onFrame(() => {
    ctx.drawImage(src, 0, 0, comp.width, comp.height);
    ctx.font = `600 ${fontPx}px "STIX Two Text", Georgia, serif`;
    ctx.fillStyle = 'rgba(237, 232, 255, 0.85)';
    ctx.shadowColor = 'rgba(9, 8, 26, 0.9)';
    ctx.shadowBlur = fontPx;
    ctx.fillText(`Quanta  ${world().rule.name}`, fontPx, comp.height - fontPx);
    ctx.shadowBlur = 0;
  });
  mr.start(1000);
  recorder.active = true;
  recorder.mr = mr;
  recorder.timer = setTimeout(stopRecording, 20000);
  $('#recordBtn').classList.add('recording');
  $('#recordBtn span').textContent = 'Stop';
  toast(soundOn() ? 'Recording with sound, up to 20 seconds.' : 'Recording without sound, up to 20 seconds. Turn sound on to include it.');
}
function stopRecording() {
  clearTimeout(recorder.timer);
  if (recorder.active && recorder.mr.state !== 'inactive') recorder.mr.stop();
}
$('#recordBtn').addEventListener('click', () => (recorder.active ? stopRecording() : startRecording()));

// ── help ─────────────────────────────────────────────────────────────────────
$('#helpBtn').addEventListener('click', () => $('#help').showModal());

// ── keyboard ─────────────────────────────────────────────────────────────────
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if ($('#help').open || document.getElementById('gate')) return;
  const target = e.target;
  if (target instanceof HTMLInputElement && target.type === 'range' && e.key.startsWith('Arrow')) return;
  if (target instanceof HTMLButtonElement && (e.key === ' ' || e.key === 'Enter')) return;
  const k = e.key;
  const w = world();
  if (k >= '1' && k <= '5') setTool(TOOLS[Number(k) - 1]);
  else if (k === ' ') { setPaused(!rt.paused); e.preventDefault(); }
  else if (k === '+' || k === '=') cycleSpeed(1);
  else if (k === '-' || k === '_') cycleSpeed(-1);
  else if (k === 'v' || k === 'V') cycleView();
  else if (k === 's' || k === 'S') setSound(!soundOn());
  else if (k === 'l' || k === 'L') openDrawer($('#drawer').hidden);
  else if (k === 'm' || k === 'M') w.mutate();
  else if (k === 'o' || k === 'O') w.observeAll();
  else if (k === 'n' || k === 'N') w.bigBang();
  else if (k === 'r' || k === 'R') (recorder.active ? stopRecording() : startRecording());
  else if (k === 'c' || k === 'C') share();
  else if (k === 'h' || k === 'H' || k === '?') $('#help').showModal();
  else if (k === 'Escape' && !$('#drawer').hidden) openDrawer(false);
});

// opening a different shared link in the same tab
window.addEventListener('hashchange', () => {
  const s = fromHash();
  if (!s) return;
  rt.reset({ rule: s.rule, seed: s.seed });
  world().say(`Opened shared laws ${s.rule.name}`, 'user');
});

// pause the simulation while the tab is hidden (saves battery; audio resyncs on return)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) rt.stop(); else rt.start();
});

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('../sw.js').catch(() => {});
}

rt.start();
window.__quanta = { rt, get world() { return rt.world; }, sound, setTool, apply, share, shareUrl, setSound, openDrawer };

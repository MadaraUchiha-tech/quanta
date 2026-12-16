// WebGL2 backend for the quantum field. The field ψ lives in a float texture
// (R = Re ψ, G = Im ψ, B = |Δψ| this step) and is advanced by a fragment shader
// that implements a twisted complex Ginzburg–Landau equation with an
// interference-driven growth law, decoherence, tunnelling, entanglement and
// "stamps" (vortices, vacuum bubbles, measurements). Creatures write into an
// effects texture; a small RGBA8 summary is read back each frame for life,
// evolution and music.

const VERT = `#version 300 es
const vec2 P[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vUv;
void main() { vec2 p = P[gl_VertexID]; vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

const COMMON = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D uState;
uniform ivec2 uSize;
vec2 cmul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
// '%' on negative ints is undefined in GLSL ES 3.0, so wrap with floor() instead
ivec2 wrap(ivec2 c) { return c - uSize * ivec2(floor(vec2(c) / vec2(uSize))); }
vec4 at4(ivec2 c) { return texelFetch(uState, wrap(c), 0); }
vec2 at(ivec2 c) { return at4(c).rg; }
vec2 wrapDelta(vec2 d) { vec2 s = vec2(uSize); return d - s * floor(d / s + 0.5); }
`;

const STEP = COMMON + `
uniform sampler2D uFx;
uniform float uLam, uMu, uInv2s2, uKappa, uGamma, uTunnel, uDtLam;
uniform float uCS;
uniform vec2 uCD, uCB, uRot;
uniform vec2 uW[8];
uniform uint uFrame, uSeed;
uniform int uObserveAll, uUseFx;
uniform int uStampCount;
uniform vec4 uStampA[8];   // x, y, radius, mode
uniform vec4 uStampB[8];   // charge, phase, amp, -
uniform int uLinkCount;
uniform vec4 uLink[4];     // ax, ay, bx, by
uniform float uLinkR[4];
out vec4 o;

uint hash(uint x) { x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; x ^= x >> 16; return x; }
float rnd(ivec2 c, uint k) {
  return float(hash(uint(c.x) * 1973u + uint(c.y) * 9277u + hash(uFrame * 26699u + k * 7919u + uSeed))) / 4294967295.0;
}
vec2 born(vec2 z, ivec2 c, uint k) {
  float m = length(z);
  return (m > 1e-6 && rnd(c, k) < m * m) ? z / m : vec2(0.0);
}

void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec2 z = at(c);
  float m = length(z);
  const ivec2 OFF[8] = ivec2[8](ivec2(-1, 1), ivec2(0, 1), ivec2(1, 1), ivec2(-1, 0),
                                ivec2(1, 0), ivec2(-1, -1), ivec2(0, -1), ivec2(1, -1));
  vec2 s = vec2(0.0);
  float p = 0.0;
  for (int k = 0; k < 8; k++) { vec2 n = at(c + OFF[k]); s += cmul(uW[k], n); p += length(n); }
  float g = 0.0;
  if (uLam > 0.0) {
    float d = p - uKappa * (p - length(s)) - uMu;
    g = uDtLam * (2.0 * exp(-d * d * uInv2s2) - 1.0);
  }
  vec2 zz = cmul(z, vec2(uCS + g, 0.0) - uCB * (m * m)) + cmul(uCD, s);
  float act = length(zz - z);
  z = cmul(zz, uRot);

  if (uUseFx == 1) {                               // creatures eat and emit
    vec4 fx = texelFetch(uFx, c, 0);
    z = z * max(0.0, 1.0 - fx.r) + fx.gb;
  }
  if (uObserveAll == 1 || rnd(c, 1u) < uGamma) z = born(z, c, 2u);      // decoherence
  if (rnd(c, 3u) < uTunnel) {                                            // tunnelling
    z = at(ivec2(rnd(c, 4u) * float(uSize.x), rnd(c, 5u) * float(uSize.y)));
  }
  vec2 pc = vec2(c) + 0.5;
  for (int i = 0; i < 4; i++) {                                          // entanglement
    if (i >= uLinkCount) break;
    vec2 d = wrapDelta(pc - uLink[i].zw);
    if (dot(d, d) < uLinkR[i] * uLinkR[i]) {
      vec2 a = at(ivec2(floor(uLink[i].xy - d)));
      z = vec2(a.x, -a.y);
    }
  }
  for (int i = 0; i < 8; i++) {                                          // stamps
    if (i >= uStampCount) break;
    vec4 A = uStampA[i];
    vec2 d = wrapDelta(pc - A.xy);
    float dd = length(d);
    if (dd >= A.z) continue;
    float edge = smoothstep(A.z, A.z * 0.65, dd);
    int mode = int(A.w + 0.5);
    if (mode == 1) {
      float ph = uStampB[i].y + uStampB[i].x * atan(d.y, d.x);
      float amp = uStampB[i].z * (0.75 + 0.25 * rnd(c, 6u)) * min(1.0, dd / 2.5);
      z = mix(z, amp * vec2(cos(ph), sin(ph)), edge);
    } else if (mode == 2) {
      z *= 1.0 - edge;
    } else if (mode == 3) {
      z = born(z, c, 7u);
    } else if (mode == 4) {
      float ph = rnd(c, 8u) * 6.2831853;
      z = rnd(c, 9u) * uStampB[i].z * vec2(cos(ph), sin(ph));
    }
  }
  float mz = length(z);
  if (mz > 1.0) z /= mz; else if (mz < 1e-4) z = vec2(0.0);
  o = vec4(z, act, 1.0);
}`;

const STATS = COMMON + `
uniform int uBlock;
out vec4 o;
void main() {
  ivec2 base = ivec2(gl_FragCoord.xy) * uBlock;
  float m = 0.0, a = 0.0;
  vec2 zs = vec2(0.0);
  for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) {
    vec4 t = at4(base + ivec2(i, j) * uBlock / 4);
    m += length(t.rg); zs += t.rg; a += t.b;
  }
  m /= 16.0; a /= 16.0;
  float ph = atan(zs.y, zs.x);
  o = vec4(clamp(m, 0.0, 1.0), cos(ph) * 0.5 + 0.5, sin(ph) * 0.5 + 0.5, clamp(a * 2.0, 0.0, 1.0));
}`;

const DISPLAY = COMMON + `
in vec2 vUv;
uniform int uView;
uniform float uTime;
uniform vec2 uRes;
out vec4 o;
vec2 sampleField(vec2 g) {                         // manual bilinear on the torus
  g -= 0.5;
  ivec2 i = ivec2(floor(g));
  vec2 f = fract(g);
  return mix(mix(at(i), at(i + ivec2(1, 0)), f.x), mix(at(i + ivec2(0, 1)), at(i + ivec2(1, 1)), f.x), f.y);
}
const vec3 PAL[5] = vec3[5](vec3(0.10, 0.07, 0.36), vec3(0.06, 0.58, 0.60), vec3(0.96, 0.84, 0.50),
                            vec3(0.94, 0.38, 0.33), vec3(0.58, 0.22, 0.70));
vec3 phaseColor(float ph) {                        // curated cyclic palette for the phase
  float t = fract(ph / 6.2831853 + 0.5) * 5.0;
  int i = int(floor(t));
  float f = smoothstep(0.0, 1.0, fract(t));
  return mix(PAL[i % 5], PAL[(i + 1) % 5], f);
}
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main() {
  vec2 g = vUv * vec2(uSize);
  vec2 z = sampleField(g);
  float m = length(z);
  float ph = atan(z.y, z.x);
  vec3 bg = vec3(0.035, 0.03, 0.085);
  vec3 col;
  if (uView == 1) {                                // interference fringes
    float f = 0.5 + 0.5 * cos(ph * 5.0);
    col = mix(bg, phaseColor(ph), smoothstep(0.0, 0.9, m)) * (0.25 + 0.95 * pow(f, 4.0));
  } else if (uView == 2) {                         // probability density |ψ|²
    float pr = m * m;
    col = mix(bg, vec3(0.30, 0.55, 1.0), smoothstep(0.0, 0.7, pr)) + vec3(1.0, 0.95, 0.85) * pow(pr, 5.0) * 0.8;
  } else {                                         // amplitude, phase and soft iso-phase lines
    float lines = 0.82 + 0.18 * cos(ph * 5.0);
    col = mix(bg, phaseColor(ph) * lines, smoothstep(0.02, 1.0, pow(m, 1.35)));
    col += vec3(1.0, 0.97, 0.9) * pow(max(m - 0.86, 0.0) * 7.0, 3.0) * 0.08;
  }
  vec2 q = vUv - 0.5;
  col *= 1.0 - dot(q, q) * 0.55;                    // vignette
  col += (hash12(gl_FragCoord.xy + uTime) - 0.5) / 255.0;  // dither against banding
  o = vec4(col, 1.0);
}`;

const POINT_VERT = `#version 300 es
in vec4 aA;          // x, y, colour index, energy/strength
in vec4 aB;          // shape, eating, emitting, value
uniform vec2 uSize;
uniform float uPx;
out vec4 vA; out vec4 vB;
void main() {
  vA = aA; vB = aB;
  gl_Position = vec4(aA.xy / uSize * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = uPx * (0.85 + 0.35 * clamp(aA.w / 2.0, 0.0, 1.0));
}`;

const AGENT_FRAG = `#version 300 es
precision highp float;
in vec4 vA; in vec4 vB;
uniform vec3 uColors[8];
out vec4 o;
float sdShape(vec2 p, int s) {
  if (s == 0) return length(p) - 0.42;                                  // disc
  if (s == 1) return abs(length(p) - 0.33) - 0.1;                       // ring
  if (s == 2) return (abs(p.x) + abs(p.y)) - 0.5;                       // diamond
  if (s == 3) return min(max(abs(p.x) - 0.12, abs(p.y) - 0.45), max(abs(p.y) - 0.12, abs(p.x) - 0.45)); // cross
  if (s == 4) { p.y += 0.1; return max(abs(p.x) * 0.866 + p.y * 0.5, -p.y) - 0.3; }  // triangle
  return max(abs(p.x), abs(p.y)) - 0.32;                                 // square
}
void main() {
  vec2 p = gl_PointCoord - 0.5;
  p.y = -p.y;
  float d = sdShape(p, int(vB.x + 0.5));
  vec3 c = uColors[int(vA.z + 0.5)];
  float core = smoothstep(0.06, -0.02, d);
  float halo = exp(-max(d, 0.0) * 9.0) * 0.55;
  float alpha = max(core, halo * (0.4 + 0.6 * clamp(vA.w / 1.5, 0.0, 1.0)));
  vec3 rgb = mix(c, vec3(1.0), 0.35 * core) * (vB.y > 0.5 ? 1.15 : 1.0);
  o = vec4(rgb * alpha, alpha * 0.95);
  if (alpha < 0.01) discard;
}`;

const FX_FRAG = `#version 300 es
precision highp float;
in vec4 vA; in vec4 vB;
out vec4 o;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float w = smoothstep(1.0, 0.2, r);
  // eat: vA.w = strength (R); emit: vB.zw = complex amplitude (GB)
  o = vec4(vA.w * w, vB.z * w, vB.w * w, 1.0);
}`;

const MODE = { vortex: 1, vacuum: 2, collapse: 3, noise: 4 };

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error('Shader compile failed: ' + log);
  }
  return s;
}

function program(gl, vs, fs, attribs = []) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  attribs.forEach((name, i) => gl.bindAttribLocation(p, i, name));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Program link failed: ' + gl.getProgramInfoLog(p));
  const u = new Proxy({}, { get: (cache, name) => (name in cache ? cache[name] : (cache[name] = gl.getUniformLocation(p, name))) });
  return { p, u };
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export class UnsupportedError extends Error {}

export class GLField {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{cellPx?: number, maxCells?: number, seed?: number, speciesColors?: string[]}} opts
   */
  constructor(canvas, { cellPx = 4, maxW = 560, maxH = 360, seed = 1, speciesColors = [] } = {}) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    if (!gl) throw new UnsupportedError('WebGL2 is not available in this browser.');
    const f32 = gl.getExtension('EXT_color_buffer_float');
    const f16 = f32 || gl.getExtension('EXT_color_buffer_half_float');
    if (!f16) throw new UnsupportedError('This GPU cannot render to floating-point textures.');
    this.gl = gl;
    this.canvas = canvas;
    this.stateFormat = f32 ? [gl.RGBA32F, gl.FLOAT] : [gl.RGBA16F, gl.HALF_FLOAT];
    this.cellPx = cellPx;
    this.maxW = maxW;
    this.maxH = maxH;
    this.seed = seed >>> 0;
    this.frame = 0;
    this.steps = 0;
    this.stamps = [];
    this.links = [];
    this.observePending = false;
    this.fxPending = false;
    this.rule = null;
    this.vao = gl.createVertexArray();
    this.progStep = program(gl, VERT, STEP);
    this.progStats = program(gl, VERT, STATS);
    this.progDisplay = program(gl, VERT, DISPLAY);
    this.progAgent = program(gl, POINT_VERT, AGENT_FRAG, ['aA', 'aB']);
    this.progFx = program(gl, POINT_VERT, FX_FRAG, ['aA', 'aB']);
    this.pointBuf = gl.createBuffer();
    this.pointVao = gl.createVertexArray();
    gl.bindVertexArray(this.pointVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.pointBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
    gl.bindVertexArray(null);
    this.colors = new Float32Array(24);
    speciesColors.slice(0, 8).forEach((h, i) => this.colors.set(hexToRgb(h), i * 3));
    this.lost = false;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    this.resize(true);
  }

  /** (re)size the canvas and grid to the element's CSS size. Keeps the field by resampling. */
  resize(force = false) {
    const gl = this.gl;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = Math.max(1, this.canvas.clientWidth), cssH = Math.max(1, this.canvas.clientHeight);
    const pw = Math.round(cssW * dpr), ph = Math.round(cssH * dpr);
    if (this.canvas.width !== pw || this.canvas.height !== ph) { this.canvas.width = pw; this.canvas.height = ph; }
    let w = Math.round(cssW / this.cellPx), h = Math.round(cssH / this.cellPx);
    const k = Math.min(1, this.maxW / w, this.maxH / h);
    w = Math.max(32, Math.round(w * k));
    h = Math.max(32, Math.round(h * k));
    // the stats block must divide the grid so the readback tiles it exactly
    this.block = 4;
    w -= w % this.block;
    h -= h % this.block;
    if (!force && w === this.w && h === this.h) return false;
    const old = this.tex ? { tex: this.tex[0], w: this.w, h: this.h } : null;
    this.w = w;
    this.h = h;
    this.cw = w / this.block;
    this.ch = h / this.block;
    const [ifmt, type] = this.stateFormat;
    const mk = (fmt, tp, ww, hh, filter = gl.NEAREST) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      const base = fmt === gl.RGBA8 ? gl.RGBA : gl.RGBA;
      gl.texImage2D(gl.TEXTURE_2D, 0, fmt, ww, hh, 0, base, tp, null);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new UnsupportedError('Framebuffer incomplete');
      return [t, fb];
    };
    const a = mk(ifmt, type, w, h), b = mk(ifmt, type, w, h);
    const fx = mk(gl.RGBA16F, gl.HALF_FLOAT, w, h);
    const st = mk(gl.RGBA8, gl.UNSIGNED_BYTE, this.cw, this.ch);
    if (this.tex) {
      // copy the old field into the new grid (nearest resample) so resizes keep the universe
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fbo[0]);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, a[1]);
      gl.blitFramebuffer(0, 0, old.w, old.h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      for (const t of [...this.tex, this.fxTex, this.statsTex]) gl.deleteTexture(t);
      for (const f of [...this.fbo, this.fxFbo, this.statsFbo]) gl.deleteFramebuffer(f);
    } else {
      for (const fb of [a[1], b[1]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    }
    this.tex = [a[0], b[0]];
    this.fbo = [a[1], b[1]];
    [this.fxTex, this.fxFbo] = fx;
    [this.statsTex, this.statsFbo] = st;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fxFbo);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.readBuf = new Uint8Array(this.cw * this.ch * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return true;
  }

  setRule(rule) {
    this.rule = rule;
    const g = rule.g;
    const dt = g.dt;
    const D = Math.min(g.D, 1.2 / (dt * 1.5 * (1 + g.alpha * g.alpha))); // explicit-Euler stability cap
    this.k = {
      cs: 1 + dt * (g.r0 - D),
      cd: [dt * D * 0.125, dt * D * g.alpha * 0.125],
      cb: [dt, dt * g.beta],
      rot: [Math.cos(g.omega), Math.sin(g.omega)],
      w: new Float32Array([3, 2, 1, 4, 0, 5, 6, 7].flatMap((a) => [Math.cos((g.twist * a) / 8), Math.sin((g.twist * a) / 8)])),
      lam: g.lam, mu: g.mu, inv2s2: 1 / (2 * g.sigma * g.sigma), kappa: g.kappa, dtLam: dt * g.lam,
      // probabilities are tuned per step of the reference implementation (~26 steps/s);
      // the GPU runs ~4× more steps per second, so scale them to keep the same feel
      gamma: g.gamma * 0.25, tunnel: g.tunnel * 0.25,
    };
  }

  stamp(s) {
    this.stamps.push(s);
    if (this.stamps.length > 96) this.stamps.splice(0, this.stamps.length - 96);
  }

  link({ ax, ay, bx, by, r, ttl }) {
    this.links.push({ ax, ay, bx, by, r, ttl });
    if (this.links.length > 4) this.links.shift();
  }

  observeAll() { this.observePending = true; }

  /** creature effects for the next step: eats [x,y,strength]*, emits [x,y,re,im]* */
  setEffects(eats, emits) {
    const gl = this.gl;
    const n = eats.length / 3 + emits.length / 4;
    const data = new Float32Array(n * 8);
    let o = 0;
    for (let i = 0; i < eats.length; i += 3) { data.set([eats[i], eats[i + 1], 0, eats[i + 2], 0, 0, 0, 0], o); o += 8; }
    for (let i = 0; i < emits.length; i += 4) { data.set([emits[i], emits[i + 1], 0, 0, 0, 0, emits[i + 2], emits[i + 3]], o); o += 8; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fxFbo);
    gl.viewport(0, 0, this.w, this.h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (n > 0) {
      gl.useProgram(this.progFx.p);
      gl.uniform2f(this.progFx.u.uSize, this.w, this.h);
      gl.uniform1f(this.progFx.u.uPx, 4.0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindVertexArray(this.pointVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.pointBuf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.POINTS, 0, n);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
    }
    this.fxPending = n > 0;
  }

  step(n = 1) {
    if (!this.rule || this.lost) return;
    const gl = this.gl;
    const { p, u } = this.progStep;
    const k = this.k;
    gl.useProgram(p);
    gl.bindVertexArray(this.vao);
    gl.viewport(0, 0, this.w, this.h);
    gl.uniform2i(u.uSize, this.w, this.h);
    gl.uniform1f(u.uLam, k.lam);
    gl.uniform1f(u.uMu, k.mu);
    gl.uniform1f(u.uInv2s2, k.inv2s2);
    gl.uniform1f(u.uKappa, k.kappa);
    gl.uniform1f(u.uDtLam, k.dtLam);
    gl.uniform1f(u.uGamma, k.gamma);
    gl.uniform1f(u.uTunnel, k.tunnel);
    gl.uniform1f(u.uCS, k.cs);
    gl.uniform2fv(u.uCD, k.cd);
    gl.uniform2fv(u.uCB, k.cb);
    gl.uniform2fv(u.uRot, k.rot);
    gl.uniform2fv(u.uW, k.w);
    gl.uniform1ui(u.uSeed, this.seed);
    gl.uniform1i(u.uState, 0);
    gl.uniform1i(u.uFx, 1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.fxTex);
    for (let i = 0; i < n; i++) {
      gl.uniform1ui(u.uFrame, this.frame++);
      gl.uniform1i(u.uObserveAll, this.observePending ? 1 : 0);
      gl.uniform1i(u.uUseFx, this.fxPending ? 1 : 0);
      this.observePending = false;
      this.fxPending = false;
      const batch = this.stamps.splice(0, 8);
      gl.uniform1i(u.uStampCount, batch.length);
      if (batch.length) {
        const A = new Float32Array(32), B = new Float32Array(32);
        batch.forEach((s, j) => {
          A.set([s.x, s.y, s.r, MODE[s.mode] || 0], j * 4);
          B.set([s.charge || 0, s.phase || 0, s.amp ?? 1, 0], j * 4);
        });
        gl.uniform4fv(u.uStampA, A);
        gl.uniform4fv(u.uStampB, B);
      }
      this.links = this.links.filter((l) => l.ttl-- > 0);
      gl.uniform1i(u.uLinkCount, this.links.length);
      if (this.links.length) {
        const L = new Float32Array(16), R = new Float32Array(4);
        this.links.forEach((l, j) => { L.set([l.ax, l.ay, l.bx, l.by], j * 4); R[j] = l.r; });
        gl.uniform4fv(u.uLink, L);
        gl.uniform1fv(u.uLinkR, R);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.tex[0]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.tex.reverse();
      this.fbo.reverse();
      this.steps++;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  readback() {
    const gl = this.gl;
    if (!this.lost) {
      const { p, u } = this.progStats;
      gl.useProgram(p);
      gl.bindVertexArray(this.vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.tex[0]);
      gl.uniform1i(u.uState, 0);
      gl.uniform2i(u.uSize, this.w, this.h);
      gl.uniform1i(u.uBlock, this.block);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.statsFbo);
      gl.viewport(0, 0, this.cw, this.ch);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.readPixels(0, 0, this.cw, this.ch, gl.RGBA, gl.UNSIGNED_BYTE, this.readBuf);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    return { cw: this.cw, ch: this.ch, block: this.block, data: this.readBuf };
  }

  /** draw the field and the creatures to the canvas */
  render(view, agents, speciesOf, time) {
    const gl = this.gl;
    if (this.lost) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    const { p, u } = this.progDisplay;
    gl.useProgram(p);
    gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex[0]);
    gl.uniform1i(u.uState, 0);
    gl.uniform2i(u.uSize, this.w, this.h);
    gl.uniform1i(u.uView, view);
    gl.uniform1f(u.uTime, time % 1000);
    gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (agents && agents.length) {
      const data = new Float32Array(agents.length * 8);
      let o = 0;
      for (const a of agents) {
        const sp = speciesOf(a.sp);
        if (!sp) continue;
        data[o] = a.x; data[o + 1] = a.y; data[o + 2] = sp.color; data[o + 3] = a.e;
        data[o + 4] = sp.shape; data[o + 5] = a.eating ? 1 : 0; data[o + 6] = a.emitting ? 1 : 0;
        o += 8;
      }
      const ap = this.progAgent;
      gl.useProgram(ap.p);
      gl.uniform2f(ap.u.uSize, this.w, this.h);
      gl.uniform1f(ap.u.uPx, Math.max(7, (this.canvas.width / this.w) * 3.2));
      gl.uniform3fv(ap.u.uColors, this.colors);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(this.pointVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.pointBuf);
      gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, o), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.POINTS, 0, o / 8);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
    }
  }

  /** grid coordinates of a CSS-pixel point on the canvas */
  toGrid(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    return [((clientX - r.left) / r.width) * this.w, (1 - (clientY - r.top) / r.height) * this.h];
  }

  /** CSS-pixel position (relative to canvas) of a grid point */
  toCss(x, y) {
    return [(x / this.w) * this.canvas.clientWidth, (1 - y / this.h) * this.canvas.clientHeight];
  }
}

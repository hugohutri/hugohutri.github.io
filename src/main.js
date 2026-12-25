import { VERT, TILE_HEIGHT, TILE_PACK, TILE_SLOPE, SURFACE, LENS } from './shaders.js';

const root = document.documentElement;
const canvas = document.getElementById('track');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
const LANE = 1.22, RB = 36.5, T = .32, PACE = 4.2;

if (gl && !/[?&]plain/.test(location.search)) start().catch(e => { console.error(e); root.classList.remove('gl'); });

// ------------------------------------------------------------------ places on the track
// s: metres along the straight (0..100), u: metres from the inner edge of lane 1.
// see: what the lens is composed around. D ahead, H below the surface (a mirrored picture)
// or on it (H = 0, paint), w across.
const pool = (id, s, u, asp, o = {}) => {
  const w = o.w ?? .46, h = w / asp;
  return { id, s, u, c: .112, pitch: 20, pool: true, w, h, z0: .012, D: .90, H: .012 + h / 2, lum: o.lum ?? 1,
    fw: o.fw ?? .43, at: [.71, .47], fh: o.fh ?? .86, ath: [.5, .29], F: .50, ap: .0052 };
};
const paint = (id, s, u, word, o = {}) => ({ id, s, u, c: .29, pitch: 26, D: .76, H: 0, w: .66, l: .74, word,
  fw: .41, at: [.70, .43], fh: .74, ath: [.5, .30], F: .80, ap: .0088, ...o });

// One puddle per project section, however many there are, spread over the wet part of the straight.
// They wander across the lane so that no two in a row have the painted line in the same place.
const WANDER = [.20, -.24, .06, .25, -.19, .16, -.10];
function projects(from, to) {
  const all = [...document.querySelectorAll('[data-at="project"]')], gap = Math.min(5.5, (to - from) / Math.max(1, all.length - 1));
  return all.map((el, i) => pool('project', from + i * gap, LANE * 3 + WANDER[i % WANDER.length], 1.6,
    { lum: 'auto', ...('big' in el.dataset && { w: .54, fw: .50, fh: .94 }) }));
}

const ST = [
  paint('hero', -31, LANE * 3.5 + .10, 'MOI', { c: .225, pitch: 24, D: .72, w: .60, l: .84, fw: .39, at: [.69, .44], fh: .74, ath: [.5, .33], F: .76, ap: .0078 }),
  pool('about', -10.5, LANE * 3 + .17, 1, { lum: .95,  // calm water here: no crumbs across the face
    w: .33, fw: .33, fh: .70 }),
  ...projects(2, 35),
  paint('y2026', 45, LANE * 2.5 + .12, '2026'),
  paint('thril', 50, LANE * 2.5 + .12, 'THRIL'),
  paint('y2022', 55, LANE * 2.5 + .12, '2022'),
  paint('y2020', 60, LANE * 2.5 + .12, '2020'),
  paint('y2019', 65, LANE * 2.5 + .12, '2019'),
  paint('stack', 71, LANE * 3 - .020, '', { c: .058, pitch: 26, D: .125, w: .10, F: .135, fw: .55, at: [.72, .5], ath: [.68, .30], ap: .0044 }),
  paint('run', 78, LANE * 3.5 + .10, 'HUGO', { w: .72, l: .84, c: .32, D: .84, F: .88 }),
  paint('finish', 98.1, LANE * 3.5 + .06, 'MAALI', { c: .29, pitch: 21, D: .98, w: .80, l: .84, F: 1.0, fw: .38, ap: .010 }),
];
const N = ST.length;
// how wet, how high the sun, per station
ST.forEach((p, i) => {
  const k = p.s;
  p.wet = k < 36 ? 1.12 - .40 * Math.max(0, (k + 31) / 67) : Math.max(0, .62 - (k - 36) / 22);
  p.sun = ss(38, 60, k); p.day = ss(34, 74, k);
});
function ss(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
const mix = (a, b, t) => a + (b - a) * t;

function where(u, s) {               // track coordinates -> world, with heading
  if (s >= 0 && s <= 100) return [u, s, 0, 1];
  const y0 = s < 0 ? 0 : 100, a = (s - y0) / RB, r = RB + u;
  return [r * Math.cos(a) - RB, y0 + r * Math.sin(a), -Math.sin(a), Math.cos(a)];
}

async function start() {
  // ---------------------------------------------------------------- plumbing
  const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const phone = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
  const tri = gl.createVertexArray(); gl.bindVertexArray(tri);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function program(fs) {
    const p = gl.createProgram();
    for (const [k, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name; u[nm.replace('[0]', '')] = gl.getUniformLocation(p, nm); }
    return { p, u };
  }
  function tex(w, h, { half: hf, wrap = gl.REPEAT, mips = true } = {}) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    const lv = mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1;
    gl.texStorage2D(gl.TEXTURE_2D, lv, hf ? gl.RGBA16F : gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return t;
  }
  const fbo = gl.createFramebuffer();
  function into(t, w, h) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? fbo : null);
    if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.viewport(0, 0, w, h);
  }
  const bind = (unit, t, kind = gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(kind, t); };
  const draw = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  // compile first: if anything fails the plain page stays
  const surf = program(SURFACE(phone ? 14 : 20)), lens = program(LENS(phone ? 26 : 42));
  const pH = program(TILE_HEIGHT), pP = program(TILE_PACK), pS = program(TILE_SLOPE);

  // ---------------------------------------------------------------- pour the rubber
  const S = phone ? 1024 : 2048;
  const raw = tex(S, S, { half: !!half }), tH = tex(S, S), tS = tex(S, S);
  gl.enable(gl.SCISSOR_TEST);
  const strips = 8;
  for (const [pr, dst] of [[pH, raw], [pP, tH], [pS, tS]]) {
    gl.useProgram(pr.p); into(dst, S, S); bind(0, dst === raw ? null : raw);
    if (pr.u.h) gl.uniform1i(pr.u.h, 0); if (pr.u.px) gl.uniform1f(pr.u.px, S);
    for (let i = 0; i < strips; i++) { gl.scissor(0, i * S / strips, S, S / strips); draw(); gl.flush(); }
    bind(0, dst); gl.generateMipmap(gl.TEXTURE_2D);
    if (aniso && dst !== raw) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, phone ? 4 : 8);
  }
  gl.disable(gl.SCISSOR_TEST);
  gl.deleteTexture(raw);

  // smooth value noise lives in a small texture
  const nz = new Uint8Array(256 * 256 * 4); let sd = 1234567;
  for (let i = 0; i < nz.length; i++) { sd ^= sd << 13; sd ^= sd >>> 17; sd ^= sd << 5; nz[i] = sd >>> 8; }
  const tN = tex(256, 256, { mips: false }); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, nz);

  // ---------------------------------------------------------------- stencils
  await Promise.race([document.fonts.load('800 200px "Sofia Sans Extra Condensed"', 'MOIHUGALTR0123456789'), new Promise(r => setTimeout(r, 2500))]);
  const words = ['MOI', '2026', '2022', '2020', '2019', 'HUGO', 'MAALI', 'THRIL', '1', '2', '3', '4', '5', '6', '7', '8'];
  const Q = phone ? 256 : 512, rect = {};
  const tT = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = Q * 4;
    const x = cv.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
    words.forEach((w, i) => {
      const cx = i % 4 * Q, cy = (i >> 2) * Q, m = Q * .07; rect[w] = [i % 4 / 4, (i >> 2) / 4, .25, .25];
      if (!w) return;
      x.save(); x.font = `800 ${Q}px "Sofia Sans Extra Condensed", "Arial Narrow", sans-serif`;
      const b = x.measureText(w), bw = b.actualBoundingBoxLeft + b.actualBoundingBoxRight, bh = b.actualBoundingBoxAscent + b.actualBoundingBoxDescent;
      x.translate(cx + m, cy + m); x.scale((Q - 2 * m) / bw, (Q - 2 * m) / bh);
      x.fillText(w, b.actualBoundingBoxLeft, b.actualBoundingBoxAscent); x.restore();
      // the bridges that hold a stencil together
      x.clearRect(cx, cy + Q * .485, Q, Q * (w.length > 1 ? .018 : .03));
    });
    const d = x.getImageData(0, 0, Q * 4, Q * 4).data, W = Q * 4; let a = new Float32Array(W * W), b = new Float32Array(W * W);
    for (let i = 0; i < W * W; i++) a[i] = d[i * 4 + 3];
    const R = phone ? 1 : 2;                       // soft edge, so roughness has something to bite
    for (let pass = 0; pass < 2; pass++) for (const st of [1, W]) {
      for (let i = 0; i < W * W; i++) { let v = 0; for (let k = -R; k <= R; k++) v += a[Math.min(W * W - 1, Math.max(0, i + k * st))]; b[i] = v / (2 * R + 1); }
      [a, b] = [b, a];
    }
    const out = new Uint8Array(W * W * 4); for (let i = 0; i < W * W; i++) out[i * 4] = a[i];
    const t = tex(W, W, { wrap: gl.CLAMP_TO_EDGE }); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, W, gl.RGBA, gl.UNSIGNED_BYTE, out);
    gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  })();

  // ---------------------------------------------------------------- pictures above the water
  const pics = ST.filter(p => p.pool); const IW = 1024, IH = 640;
  const tI = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tI);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 11, gl.RGBA8, IW, IH, pics.length);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  pics.forEach((p, i) => { p.layer = i; p.lit = 0; });
  function hang(p, src, sw, sh) {
    const c = document.createElement('canvas'); c.width = IW; c.height = IH; const x = c.getContext('2d', { willReadFrequently: true });
    // fill the puddle's shape: centred across, from the top down
    const k = Math.min(sw / p.w, sh / p.h), w = p.w * k, h = p.h * k;
    x.imageSmoothingQuality = 'high'; x.drawImage(src, (sw - w) / 2, 0, w, h, 0, 0, IW, IH);
    if (p.lum === 'auto') p.lum = exposure(x);
    bind(4, tI, gl.TEXTURE_2D_ARRAY); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, p.layer, IW, IH, 1, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY); p.lit = 1; dirty = true;
  }
  // white screenshots would glare and dark ones would sink, so meter each picture like a camera does
  function exposure(x) {
    const d = x.getImageData(0, 0, IW, IH).data; let sum = 0, n = 0;
    for (let i = 0; i < d.length; i += 4 * 97) { sum += (.3 * d[i] + .6 * d[i + 1] + .1 * d[i + 2]) / 255; n++; }
    return Math.min(1.5, Math.max(.5, 1.75 - 1.5 * sum / n));
  }
  // no picture: the project's name, as big as it fits
  function title(text) {
    const c = document.createElement('canvas'); c.width = IW; c.height = IH; const x = c.getContext('2d');
    x.fillStyle = '#16407f'; x.fillRect(0, 0, IW, IH); x.fillStyle = '#f1efe8'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const words = text.split(' '), lines = ['']; const font = s => x.font = `800 ${s}px "Sofia Sans Extra Condensed", "Arial Narrow", sans-serif`;
    font(200); for (const w of words) { const l = lines.at(-1), t = l ? l + ' ' + w : w; if (l && x.measureText(t).width > IW * .8) lines.push(w); else lines[lines.length - 1] = t; }
    const size = Math.min(420, IH * .84 / lines.length / .92, 200 * IW * .84 / Math.max(...lines.map(l => x.measureText(l).width)));
    font(size); lines.forEach((l, i) => x.fillText(l, IW / 2, IH / 2 + (i - (lines.length - 1) / 2) * size * .92));
    return c;
  }
  let dirty = true;
  const loads = pics.map(async p => {
    const sec = document.querySelectorAll('section')[ST.indexOf(p)], pic = sec.querySelector('.pic');
    if (!pic) return hang(p, title(sec.querySelector('h2').textContent), IW, IH);
    const im = new Image(); im.src = pic.src; await im.decode(); hang(p, im, im.naturalWidth, im.naturalHeight);
  });

  // ---------------------------------------------------------------- page
  root.classList.add('gl'); document.fonts.ready.then(() => layout());
  const secs = [...document.querySelectorAll('section')], caps = secs.map(s => s.querySelector('.cap'));
  const links = [...document.querySelectorAll('nav a')];
  let W = 0, H = 0, vw = 1, vh = 1, scale = 1, tC = null, tall = false, step = 1;
  function layout() {
    vw = innerWidth; vh = innerHeight; tall = vw < 760 || vw / vh < 1;
    const dpr = Math.min(devicePixelRatio || 1, phone ? 1.6 : 1.5), cap = phone ? 1.0e6 : 2.6e6;
    const k = Math.min(1, Math.sqrt(cap / (vw * vh * dpr * dpr))) * dpr * scale;
    const w = Math.max(2, Math.round(vw * k)), h = Math.max(2, Math.round(vh * k));
    if (w !== W || h !== H) {
      W = canvas.width = w; H = canvas.height = h; if (tC) gl.deleteTexture(tC);
      tC = tex(W, H, { half: !!half, wrap: gl.CLAMP_TO_EDGE });
    }
    step = secs[1].offsetTop - secs[0].offsetTop;
    for (const p of ST) {                          // choose lens and shift so the subject lands where the layout wants it
      const P = p.pitch * Math.PI / 180, cs = Math.cos(P), sn = Math.sin(P), y = p.c + p.H;
      const z = p.D * cs + y * sn, up = p.D * sn - y * cs;
      const f = tall ? p.fh : p.fw, at = tall ? p.ath : p.at;
      p.tanx = p.w / z / (2 * f); p.sx = at[0] * 2 - 1;
      const tany = p.tanx * vh / vw; p.sy = (1 - at[1] * 2) - up / z / tany;
    }
    caps.forEach(el => { el._fit = Math.min(1, (vh - (tall ? 90 : 76)) / el.offsetHeight); });
    dirty = true;
  }
  addEventListener('resize', layout); layout();

  // progress x (in stations) -> camera
  const ease = f => mix(f, f * f * f * (f * (f * 6 - 15) + 10), .86);
  const cam = {};
  function camera(x) {
    x = Math.min(N - 1, Math.max(0, x)); const i = Math.min(N - 2, Math.floor(x)), f = x - i, e = ease(f), a = ST[i], b = ST[i + 1];
    for (const k of ['s', 'u', 'pitch', 'tanx', 'sx', 'sy', 'F', 'ap', 'wet', 'sun', 'day']) cam[k] = mix(a[k], b[k], e);
    cam.c = Math.exp(mix(Math.log(a.c), Math.log(b.c), e)) * (1 + 1.1 * Math.sin(Math.PI * e) ** 2);
    cam.i = i; cam.f = f; cam.x = x; return cam;
  }
  const atS = s => { let a = 0, b = N - 1; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; camera(m).s < s ? a = m : b = m; } return a; };

  const drops = Array.from({ length: 6 }, () => ({ x: 0, y: 0, t: -99, a: 0 })); let di = 0;
  const v4 = n => new Float32Array(4 * n), pudP = v4(2), pudF = v4(2), panA = v4(2), panB = v4(2), decA = v4(3), decB = v4(3), rip = v4(6);
  const digits = new Float32Array(32); for (let i = 0; i < 8; i++) digits.set(rect[i + 1], i * 4);
  const wp = [0, 0, 0, 1]; let R = new Float32Array(9), lastS = null;

  function render(x, time, dt) {
    const c = camera(x), w = where(c.u, c.s); wp.splice(0, 4, ...w);
    const P = c.pitch * Math.PI / 180, cs = Math.cos(P), sn = Math.sin(P), [cx, cy, fx, fy] = w;
    R.set([fy, -fx, 0, fx * sn, fy * sn, cs, fx * cs, fy * cs, -sn]);
    const tany = c.tanx * H / W;
    const blur = lastS === null || !dt ? 0 : Math.min(.005, Math.abs(c.s - lastS) / dt * .0010); lastS = c.s;

    gl.useProgram(surf.p); const u = surf.u;
    into(tC, W, H);
    bind(0, tH); bind(1, tS); bind(2, tN); bind(3, tT); bind(4, tI, gl.TEXTURE_2D_ARRAY);
    gl.uniform1i(u.tH, 0); gl.uniform1i(u.tS, 1); gl.uniform1i(u.tN, 2); gl.uniform1i(u.tT, 3); gl.uniform1i(u.tI, 4);
    gl.uniformMatrix3fv(u.R, false, R); gl.uniform3f(u.cam, cx, cy, c.c);
    gl.uniform2f(u.tanv, c.tanx, tany); gl.uniform2f(u.shift, c.sx, c.sy); gl.uniform2f(u.px, 1 / W, 1 / H);
    const m = (a, b) => ((a % b) + b) % b;
    gl.uniform2f(u.camT, m(cx, T), m(cy, T)); gl.uniform2f(u.camN, cx + 64, cy + 64);
    gl.uniform2f(u.vel, fx * blur, fy * blur);
    gl.uniform1f(u.time, calm ? 0 : time % 600); gl.uniform1f(u.wet, c.wet); gl.uniform1f(u.sun, c.sun); gl.uniform1f(u.day, c.day);
    const el = mix(6, 13, ss(50, 100, c.s)) * Math.PI / 180, az = mix(38, 58, ss(40, 100, c.s)) * Math.PI / 180;
    gl.uniform3f(u.sunD, Math.sin(az) * Math.cos(el), Math.cos(az) * Math.cos(el), Math.sin(el));
    gl.uniform1f(u.stag, ST[0].s + .30);

    pudP.fill(0); pudF.fill(0); panA.fill(0); panB.fill(0); decA.fill(0); decB.fill(0); const pI = [0, 0];
    [c.i, c.i + 1].forEach((j, n) => {
      const p = ST[j], o = where(p.u, p.s);
      if (p.pool) {
        pudP.set(o, n * 4); pudF.set([p.w / 2 / p.D * 1.18, (p.c + p.H) / p.D / p.c, p.h / 2 / p.D / p.c * 1.12, 1], n * 4);
        panA.set([o[0] + o[2] * p.D - cx, o[1] + o[3] * p.D - cy, o[2], o[3]], n * 4);
        panB.set([p.w / 2, p.z0, p.h, p.layer], n * 4);
        pI[n] = p.lit * p.lum * (1 - ss(.45, .92, Math.abs(c.x - j)));
      }
    });
    [c.i - 1, c.i, c.i + 1].forEach((j, n) => { const p = ST[j]; if (p && p.word) {
      decA.set([p.u, p.s + p.D * 1.06, p.w * 1.14, p.l], n * 4); decB.set(rect[p.word], n * 4); } });
    gl.uniform4fv(u.pudP, pudP); gl.uniform4fv(u.pudF, pudF); gl.uniform4fv(u.panA, panA); gl.uniform4fv(u.panB, panB); gl.uniform1fv(u.panI, pI);
    gl.uniform4fv(u.decA, decA); gl.uniform4fv(u.decB, decB); gl.uniform4fv(u.digit, digits);
    drops.forEach((d, i) => { const age = time - d.t; rip.set([d.x - cx, d.y - cy, age, age < 2.6 ? d.a * Math.exp(-age * 1.5) : 0], i * 4); });
    gl.uniform4fv(u.rip, rip);
    draw();

    bind(0, tC); gl.generateMipmap(gl.TEXTURE_2D);
    gl.useProgram(lens.p); const l = lens.u; into(null, W, H);
    gl.uniform1i(l.tC, 0); gl.uniform2f(l.res, W, H);
    const fpx = H / 2 / tany;
    gl.uniform4f(l.dof, -cs * 2 * tany / c.c, -(cs * (-1 - c.sy) * tany - sn) / c.c, 1 / c.F, c.ap / 2 * fpx);
    gl.uniform1f(l.maxc, H * .032); gl.uniform1f(l.expo, mix(1.45, .92, c.day)); gl.uniform1f(l.seed, calm ? 1 : Math.floor(time * 24) % 97);
    if (tall) gl.uniform4f(l.shade, .42, .10, 1.2, .56); else gl.uniform4f(l.shade, .08, .47, .60, .90);
    gl.uniform1f(l.shadeK, mix(.60, .82, c.day));
    draw();
    captions(c.x);
  }

  let here = -1;
  function captions(x) {
    const n = Math.round(x);
    caps.forEach((el, i) => {
      const d = x - i, o = 1 - ss(.20, .40, Math.abs(d)), on = o > .01;
      if (!on) { if (el._on !== false) { el.style.opacity = 0; el.style.visibility = 'hidden'; el._on = false; } return; }
      el._on = true; el.style.visibility = 'visible'; el.style.opacity = o; el.style.pointerEvents = o > .5 ? '' : 'none';
      const y = calm ? 0 : d * vh * .24, k = (calm ? 1 : 1 + d * .12) * el._fit;   // they arrive with the ground, not against it
      el.style.transform = `translate3d(0,${tall ? y + 'px' : `calc(-50% + ${y}px)`},0) scale(${k})`;
    });
    if (n !== here) { here = n; let cur = null;
      links.forEach(a => { const i = secs.findIndex(s => '#' + s.id === a.hash); if (i <= n) cur = a; });
      links.forEach(a => a === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
  }

  // ---------------------------------------------------------------- moving
  const want = () => Math.min(N - 1, Math.max(0, scrollY / step));
  let x = want(), run = null, frozen = false;
  if (location.hash) { const i = secs.findIndex(s => '#' + s.id === location.hash); if (i > 0) { scrollTo(0, i * step); x = i; } }
  const go = i => { stop(); scrollTo({ top: i * step, behavior: 'instant' }); if (Math.abs(i - x) > 2.5) x = i - Math.sign(i - x) * 1.2; };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault();
    const i = secs.findIndex(s => '#' + s.id === a.hash); if (i >= 0) go(i);
  });
  // captions off screen are hidden from pointers, so give Tab a way through: arrow keys and Page keys step
  addEventListener('keydown', e => {
    if (e.target.tagName === 'BUTTON' && e.key === ' ') return; stop();
    const n = Math.round(want());
    if (['ArrowDown', 'PageDown', 'ArrowRight', ' '].includes(e.key) && !e.shiftKey) { e.preventDefault(); smooth(Math.min(N - 1, n + 1)); }
    else if (['ArrowUp', 'PageUp', 'ArrowLeft', ' '].includes(e.key)) { e.preventDefault(); smooth(Math.max(0, n - 1)); }
    else if (e.key === 'Tab') {                      // walk to the next station when this one has no more links
      const all = [...caps[n].querySelectorAll('a,button')], k = all.indexOf(document.activeElement), dir = e.shiftKey ? -1 : 1;
      const inHead = document.activeElement.closest?.('header');
      if ((inHead && !e.shiftKey && document.activeElement !== links.at(-1)) || (inHead && e.shiftKey)) return;
      let j = n, nx = k + dir, set = all; if (inHead) nx = 0; else if (k < 0) return;
      while (!set[nx]) { j += dir; if (!caps[j]) return; set = [...caps[j].querySelectorAll('a,button')]; nx = dir > 0 ? 0 : set.length - 1; }
      e.preventDefault(); if (j !== n) { go(j); x = j; } captions(x); set[nx].focus({ preventScroll: true });
    }
  });
  const smooth = i => scrollTo({ top: i * step, behavior: calm ? 'instant' : 'smooth' });
  function stop() { if (run) { run = null; btn.textContent = 'Run it for me'; } }
  ['wheel', 'touchstart'].forEach(n => addEventListener(n, stop, { passive: true }));
  const btn = document.getElementById('run'), ran = document.getElementById('ran');
  btn.addEventListener('click', () => { if (calm) return smooth(N - 1); run = { s: camera(x).s, straight: 0 }; });

  // touch the water
  const ray = (px, py) => {
    const c = cam, tany = c.tanx * vh / vw, dx = (px / vw * 2 - 1 - c.sx) * c.tanx, dy = (1 - py / vh * 2 - c.sy) * tany;
    const d = [0, 1, 2].map(k => R[k] * dx + R[3 + k] * dy + R[6 + k]); if (d[2] > -.02) return null;
    const t = c.c / -d[2]; return [wp[0] + d[0] * t, wp[1] + d[1] * t];
  };
  let lp = null;
  const drop = (a, q) => { if (!q || calm) return; const d = drops[di++ % 6]; d.x = q[0]; d.y = q[1]; d.t = clock; d.a = a; };
  addEventListener('pointerdown', e => { if (!e.target.closest('a,button')) drop(1, ray(e.clientX, e.clientY)); });
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const q = ray(e.clientX, e.clientY);
    if (q && (!lp || Math.hypot(q[0] - lp[0], q[1] - lp[1]) > .11)) { lp = q; drop(.38, q); } });

  let clock = 0, prev = 0, skip = false, rest = false, sum = 0, cnt = 0, was = 0, settled = false;
  function frame(now) {
    requestAnimationFrame(frame); if (frozen) return;
    const dt = Math.min(.1, (now - prev) / 1000 || .016), gap = now - prev; prev = now; clock += dt;
    if (run) {
      run.s += PACE * dt; const end = ST[N - 1].s;
      x = atS(Math.min(run.s, end)); scrollTo(0, x * step);
      if (run.s >= end) { run = null; ran.hidden = false; setTimeout(layout); ran.textContent = 'You just ran the whole thing without getting your shoes wet.'; }
    } else if (calm) x = Math.round(want());
    else { const w = want(); x += (w - x) * (1 - Math.exp(-dt * 6.5)); if (Math.abs(w - x) < 1e-4) x = w; }
    const wasStill = rest, still = rest = !run && Math.abs(want() - x) < 1e-3, rippling = drops.some(d => clock - d.t < 2.6);
    if (still && !wasStill) { dirty = true; lastS = null; }          // one last frame with the shutter closed
    if (still && !dirty) { if (calm) return; if (!rippling) { skip = !skip; if (skip || camera(x).wet <= 0) return; } }
    dirty = false; render(x, clock, dt);
    // give up resolution before giving up frames
    if (settled || document.hidden || still || gap > 400) return;
    sum += gap; if (++cnt < 30) return;
    const avg = sum / cnt; sum = cnt = 0;
    if (was && avg > was * .92) { scale /= .8; settled = true; layout(); }   // it was never the pixels; put them back
    else if (avg > 24 && scale > .5) { was = avg; scale *= .8; layout(); }
    else was = 0;
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); frozen = true; root.classList.remove('gl'); });
  render(x, 0, 0); requestAnimationFrame(frame);

  // for looking at one stop at a time, and timing it: __track.at(3), __track.time(3)
  if (import.meta.env.DEV) window.__track = { ready: Promise.allSettled(loads), at(i, t = 3) { frozen = true; x = i; lastS = null; layout(); render(i, t, 0); return [W, H, cam.s.toFixed(2)]; }, go() { frozen = false; }, time(i) { const px = new Uint8Array(4), f = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); render(i, 3, 0); f(); const a = performance.now(); for (let k = 0; k < 5; k++) { render(i, 3 + k, 0); f(); } return (performance.now() - a) / 5; }, drop: (px, py) => { clock = 3; drop(1, ray(px, py)); }, ST, N };
}

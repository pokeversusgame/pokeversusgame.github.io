// cenario.js — v173: o cenário vivo. Os fundos (cena/<arena>.png) e os objetos quebráveis (cena/<arena>/*.png) são desenhados por código
// (PokeVersus-ferramentas/cenarios); aqui eles ganham movimento: água, lava e pântano correndo, copas e capim balançando, sombra com a forma
// do objeto, pedaços de verdade voando quando quebra e a vida miúda de cada arena. Tudo é só desenho: nenhuma regra, posição ou dano passa por aqui.
import {OPC} from './pxopc.js';
import { aqueceMasc } from './arenas/vivo.js';
import {FIG, LIQ} from './figuras.js';
const P = 3, W = 1067, H = 600, TAU = 6.283185, E = 3200 / W, CF = .819;
const sorte = n => { let s = (n | 0) % 2147483646 + 1; return () => (s = s * 16807 % 2147483647) / 2147483647; };
const h2 = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
const abgr = h => { const n = parseInt(h.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; };
const vista = c => { const m = c.getTransform(), z = m.a || 1; return {x: -m.e / z, y: -m.f / z, w: c.canvas.width / z, h: c.canvas.height / z}; };

// medidas da figura (largura em px do desenho, ponto do pé), pelo endereço da imagem
export function medidas(d) { if (d._m !== undefined) return d._m; const k = d.src.replace(/^cena\//, '').replace(/\.png$/, ''), m = FIG[k]; return d._m = m ? {...d, w: m[0] * P, ax: m[1], ay: m[2], px: 1} : null; }

// ======================= LÍQUIDOS =======================
// cena/liq/<arena>.png guarda, por pixel: R = tom (x20), G = distância da beira (x8). Aqui os veios de luz andam e a espuma respira.
const TW = 96, TH = 64, NQ = 24;
function veios(esc) {   // ladrilho que emenda nos lados e no tempo (24 quadros): junções de um mosaico cujos centros giram
  const nx = Math.max(3, Math.round(TW / esc)), ny = Math.max(3, Math.round(TH / (esc * .66))), out = [];
  for (let q = 0; q < NQ; q++) { const a = q / NQ * TAU, t = new Uint8Array(TW * TH), pt = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = h2(i, j) * TAU, v = h2(i + 40, j + 9) * TAU; pt.push([.5 + .36 * Math.sin(a + u), .5 + .36 * Math.cos(a + v)]); }
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { const X = (x + Math.sin(y / TH * TAU + 1) * 2.4) / TW * nx, Y = (y + Math.sin(x / TW * TAU * 2) * 1.6) / TH * ny, cx = Math.floor(X), cy = Math.floor(Y); let a1 = 9, a2 = 9;
      for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) { const p = pt[((cy + b + ny) % ny) * nx + (cx + e + nx) % nx], dx = cx + e + p[0] - X, dy = cy + b + p[1] - Y, d = Math.sqrt(dx * dx + dy * dy); if (d < a1) { a2 = a1; a1 = d; } else if (d < a2) a2 = d; }
      t[y * TW + x] = a2 - a1 < .085 ? 1 : 0; }
    out.push(t); }
  return out;
}
const LQ = {}, tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let LAD = {};   // ladrilhos por tamanho de veio: 24 telinhas de 96x64
const ladrilhos = esc => LAD[esc] || (LAD[esc] = veios(esc).map(t => { const c = tela(TW, TH), k = c.getContext('2d'), g = k.createImageData(TW, TH), u = new Uint32Array(g.data.buffer); for (let i = 0; i < u.length; i++) if (t[i]) u[i] = 0xffffffff; k.putImageData(g, 0, 0); return c; }));
const QE = 4;   // quadros da espuma (vai e volta)
function preparaLiq(k) {
  let o = LQ[k]; if (o) return o.ok ? o : null; if (!LIQ[k]) return null;
  for (const n in LQ) delete LQ[n];   // só a arena da vez fica na memória
  o = LQ[k] = {ok: 0}; const im = new Image();
  im.onload = () => { try {
    const g = LIQ[k], lt = tela(W, H), x = lt.getContext('2d', {willReadFrequently: true}); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, W, H).data;
    const pal = g.p.map(abgr), M = pal.length - 1, ix = v => pal[Math.max(0, Math.min(M, Math.floor(v)))], F = [], novo = () => { const c = tela(W, H), q = c.getContext('2d'), im = q.createImageData(W, H); return {c, q, im, u: new Uint32Array(im.data.buffer)}; }, A = novo(), B = novo(), pts = [], esp = g.s ? abgr(g.s) : 0;
    if (esp) for (let i = 0; i < QE; i++) F.push(novo());
    for (let y = 0; y < H; y++) for (let u = 0; u < W; u++) { const i = y * W + u, o4 = i * 4; if (d[o4 + 3] < 128) continue; if ((u + y * 7) % 23 === 0) pts.push(i);
      const T = d[o4] / 20 + BY[(y & 3) * 4 + (u & 3)] * g.d, e = d[o4 + 1] / 8; A.u[i] = ix(T); B.u[i] = ix(T + g.c);
      if (esp && e < 5.5) { const n = h2((u / 7) | 0, (y / 6) | 0) * TAU, m = h2(u, y); for (let f = 0; f < QE; f++) { const l = 1.5 + 1.1 * Math.sin(f / (QE - 1) * 3.1416 - 1.57 + n * .35); if (e < l * .62 || (Math.abs(e - l - 1.7) < .5 && m > .38)) F[f].u[i] = esp; } } }
    for (const q of [A, B, ...F]) { q.q.putImageData(q.im, 0, 0); q.im = q.u = null; }
    const cv = tela(W, H); Object.assign(o, {cv, x: cv.getContext('2d'), a: A.c, b: B.c, f: F.map(q => q.c), pos: pts, ladr: ladrilhos(g.e), rio: g.f, v: g.v || 8, q: -1, ok: 1});
  } catch (e) { o.ok = 0; } };
  im.src = 'cena/liq/' + k + '.png'; return null;
}
// a cada passo (8 por segundo) monta a parte visível: veios do ladrilho recortados na cor clara, por cima da cor de base, e a espuma da beira
function liquido(c, k, t, v) {
  const o = preparaLiq(k); if (!o) return; const q = Math.floor(t * (OPC.calmo ? o.v * .5 : o.v)), a0 = Math.max(0, Math.floor(v.x / E) - 1), b0 = Math.max(0, Math.floor(v.y / E) - 1), a1 = Math.min(W, Math.ceil((v.x + v.w) / E) + 1), b1 = Math.min(H, Math.ceil((v.y + v.h) / E) + 1); if (a1 <= a0 || b1 <= b0) return;
  if (q !== o.q || a0 < o.x0 || b0 < o.y0 || a1 > o.x1 || b1 > o.y1) { o.q = q; const x0 = o.x0 = Math.max(0, a0 - 24), y0 = o.y0 = Math.max(0, b0 - 24), x1 = o.x1 = Math.min(W, a1 + 24), y1 = o.y1 = Math.min(H, b1 + 24), w = x1 - x0, h = y1 - y0, x = o.x;
    const L = o.ladr[q % NQ], pa = L._p || (L._p = x.createPattern(L, 'repeat')); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); x.fillStyle = pa; x.fillRect(x0, y0, w, h);
    if (o.rio) { const r0 = Math.max(x0, o.rio[0]), r1 = Math.min(x1, o.rio[1]); if (r1 > r0) { x.clearRect(r0, y0, r1 - r0, h); const des = q % TH; x.save(); x.beginPath(); x.rect(r0, y0, r1 - r0, h); x.clip(); x.translate(0, des); x.fillRect(r0, y0 - des, r1 - r0, h); x.restore(); } }
    x.globalCompositeOperation = 'source-in'; x.drawImage(o.b, x0, y0, w, h, x0, y0, w, h); x.globalCompositeOperation = 'destination-over'; x.drawImage(o.a, x0, y0, w, h, x0, y0, w, h); x.globalCompositeOperation = 'source-over';
    if (o.f.length) { const n = QE * 2 - 2, z = Math.floor(q / 2) % n; x.drawImage(o.f[z < QE ? z : n - z], x0, y0, w, h, x0, y0, w, h); } }
  c.drawImage(o.cv, a0, b0, a1 - a0, b1 - b0, a0 * E, b0 * E, (a1 - a0) * E, (b1 - b0) * E);
}

// ======================= OBJETOS =======================
// quem balança: quantos pixels a ponta anda
const BAL = {arvore1: 1.5, arvore2: 1.5, cerejeira: 1.6, palmeira: 2, pinheiro: 1.2, pinheiro2: 1.2, arvore_seca: .8, arvore_morta: .8, arvore_morta2: .8, girassois: 1.7, arbusto: .9}, CAPIM = /^(mato|junco)/;
const FOLHA = {arvore1: 1, arvore2: 1, cerejeira: 1, arbusto: 1, girassois: 1, palmeira: 1, pinheiro: 1, pinheiro2: 1, cacto: 1, cacto_bola: 1};
const SOMB = new WeakMap(), DADOS = new WeakMap(), CACOS = new WeakMap();
const dados = im => { let d = DADOS.get(im); if (!d) { const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const x = cv.getContext('2d', {willReadFrequently: true}); x.drawImage(im, 0, 0); d = x.getImageData(0, 0, cv.width, cv.height); DADOS.set(im, d); } return d; };
// sombra com a forma do objeto, deitada para a direita (a mesma luz de cima e da esquerda que pinta tudo)
function sombra(im, d, flip) {
  let s = SOMB.get(im); if (!s) SOMB.set(im, s = []); if (s[flip]) return s[flip];
  const {data, width: w, height: h} = dados(im), ox = d.ax * w, oy = d.ay * h, pr = new Set(); let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
  const poe = (x, y) => { pr.add((y + 400) * 2048 + x + 1024); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (!data[(j * w + i) * 4 + 3]) continue; const U = (oy - j) / CF; if (U < 0) continue; const X = Math.floor((flip ? ox - i : i - ox) + U * .62), Y = Math.floor(-U * .3 + 1); poe(X, Y); poe(X + 1, Y); }
  let a = w, b = 0; for (let j = Math.max(0, Math.round(oy) - 9); j < Math.min(h, oy + 1); j++) for (let i = 0; i < w; i++) if (data[(j * w + i) * 4 + 3]) { if (i < a) a = i; if (i > b) b = i; }   // largura do pé, não da copa
  const rx = Math.max(4, (b - a) * .56), ry = Math.max(2.5, rx * .32); for (let j = -Math.ceil(ry); j <= ry; j++) for (let i = -Math.ceil(rx); i <= rx; i++) if ((i / rx) ** 2 + (j / ry) ** 2 < 1) poe(i + 1, j);
  const cv = document.createElement('canvas'); cv.width = x1 - x0 + 1; cv.height = y1 - y0 + 1; const k = cv.getContext('2d'), g = k.createImageData(cv.width, cv.height), u = new Uint32Array(g.data.buffer);
  for (const q of pr) u[((Math.floor(q / 2048) - 400) - y0) * cv.width + q % 2048 - 1024 - x0] = 0xff24121a; k.putImageData(g, 0, 0); return s[flip] = {cv, x: x0, y: y0};
}
let V = null;   // a vista do quadro: o que está fora dela nem é desenhado
const fora = (p, w, h) => V && (p.x + w < V.x || p.x - w > V.x + V.w || p.y - h > V.y + V.h || p.y + 60 < V.y);
const grade = v => Math.round(v / P) * P;
export function sombras(c, objs, figura) { c.save(); c.imageSmoothingEnabled = false; for (const p of objs) { const F = figura(p.s); if (!F || !F.d.px || F.d.semSombra || fora(p, F.im.naturalWidth * 6, F.im.naturalHeight * 3)) continue; const s = sombra(F.im, F.d, p.flip ? 1 : 0); c.globalAlpha = (CAPIM.test(p.s) ? .2 : .3) * (p.a ?? 1); c.drawImage(s.cv, grade(p.x) + s.x * P, grade(p.y) + s.y * P, s.cv.width * P, s.cv.height * P); } c.restore(); }
// um objeto em pé. Rachado = a própria escultura rachada (_r)
export function objeto(c, p, F, L, figura) {
  let {im, d} = F; if (p.estado === 1) { const R = figura(p.s, '_r'); if (R) ({im, d} = R); }
  const w = im.naturalWidth, h = im.naturalHeight, ox = Math.round(d.ax * w), oy = Math.round(d.ay * h), LG = w * P, AL = h * P, bt = p._bateT ? L.t - p._bateT : 9;
  if (p._bateT && p._bv !== p._bateT) { p._bv = p._bateT; if (p._bv && bt < .3) migalhas(p, F, FOLHA[p.s] ? 6 : 4, .6); }
  if (fora(p, LG, AL)) return;
  let al = p.a ?? 1; if (d.alto && L.f.some(f => !f.fora && f.y < p.y - 4 && f.y > p.y - AL * d.ay * .95 && Math.abs(f.x - p.x) < LG * .42)) al *= .5;
  const X = grade(p.x + (bt < .25 ? Math.sin(bt * 70) * 5 * (1 - bt / .25) : 0)), Y = grade(p.y) - oy * P, cap = CAPIM.test(p.s); let A = cap ? 1.3 : BAL[p.s] || 0;
  c.save(); c.imageSmoothingEnabled = false; c.globalAlpha = al; if (p.flip) { c.translate(X * 2, 0); c.scale(-1, 1); }
  const x0 = X - ox * P;
  if (!A) c.drawImage(im, x0, Y, LG, AL);
  else { if (OPC.calmo) A *= .45; const fa = p.x * .013 + p.y * .021; let des = A * (Math.sin(L.t * (cap ? 2.1 : 1.35) + fa) * .75 + Math.sin(L.t * .57 + fa * 2) * .35);
    if (cap) for (const f of L.f) { if (f.fora || f.z > 30) continue; const dx = p.x - f.x, dy = p.y - f.y, q = 1 - Math.hypot(dx, dy * 1.6) / 95; if (q > 0) des += (dx < 0 ? -1 : 1) * q * 4.5; }
    if (bt < .5) des += Math.sin(bt * 26) * 3 * (1 - bt * 2); if (p.flip) des = -des;
    // faixas inteiras de pixels, cada uma um pouco mais para o lado: nada é esticado
    let a = 0, oa = null; for (let y = 0; y <= oy; y++) { const k = (oy - y) / oy, o = y < oy ? Math.round(des * k ** 1.5) : 0; if (oa === null) oa = o; else if (o !== oa) { c.drawImage(im, 0, a, w, y - a, x0 + oa * P, Y + a * P, LG, (y - a) * P); a = y; oa = o; } } c.drawImage(im, 0, a, w, h - a, x0 + oa * P, Y + a * P, LG, (h - a) * P); }
  c.restore();
}
// restos no chão
export function restos(c, p, F) { const {im, d} = F, w = im.naturalWidth, h = im.naturalHeight, s = sombra(im, d, 0); c.save(); c.imageSmoothingEnabled = false; c.globalAlpha = .22; c.drawImage(s.cv, grade(p.x) + s.x * P, grade(p.y) + s.y * P, s.cv.width * P, s.cv.height * P); c.globalAlpha = 1; c.drawImage(im, grade(p.x) - Math.round(d.ax * w) * P, grade(p.y) - Math.round(d.ay * h) * P, w * P, h * P); c.restore(); }

// ---------- quebrar: a figura é cortada em cacos, que voam, quicam e somem no entulho ----------
let cacos = [], bits = [];
function corta(im) {
  let r = CACOS.get(im); if (r) return r; const {data, width: w, height: h} = dados(im), rn = sorte(w * 131 + h * 7), S = [], n = Math.max(7, Math.min(13, Math.round(w * h / 620)));
  for (let t = 0; t < 900 && S.length < n; t++) { const x = rn() * w | 0, y = rn() * h | 0; if (data[(y * w + x) * 4 + 3] && !S.some(s => Math.hypot(s[0] - x, s[1] - y) < 13 - t / 90)) S.push([x, y, 1e9, 0, 1e9, 0]); }
  const dono = new Int8Array(w * h).fill(-1); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!data[(y * w + x) * 4 + 3]) continue; let m = 1e9, k = 0; for (let i = 0; i < S.length; i++) { const e = Math.hypot(S[i][0] - x, S[i][1] - y) + h2(x >> 1, y >> 1) * 3.4; if (e < m) { m = e; k = i; } } dono[y * w + x] = k; const s = S[k]; s[2] = Math.min(s[2], x); s[3] = Math.max(s[3], x); s[4] = Math.min(s[4], y); s[5] = Math.max(s[5], y); }
  r = S.filter(s => s[3] >= s[2] && s[2] < 1e9).map(s => { const k = S.indexOf(s), cw = s[3] - s[2] + 3, ch = s[5] - s[4] + 3, cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const g = cv.getContext('2d'), q = g.createImageData(cw, ch), at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && dono[y * w + x] === k;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const X = x + s[2] - 1, Y = y + s[4] - 1, i = (y * cw + x) * 4; if (at(X, Y)) { const j = (Y * w + X) * 4; q.data[i] = data[j]; q.data[i + 1] = data[j + 1]; q.data[i + 2] = data[j + 2]; q.data[i + 3] = 255; } else if (at(X - 1, Y) || at(X + 1, Y) || at(X, Y - 1) || at(X, Y + 1)) { q.data[i] = 26; q.data[i + 1] = 18; q.data[i + 2] = 30; q.data[i + 3] = 255; } }
    g.putImageData(q, 0, 0); return {cv, x: (s[2] + s[3]) / 2, y: (s[4] + s[5]) / 2}; }); CACOS.set(im, r); return r;
}
function migalhas(p, F, n, forca = 1) {   // lascas e folhas com as cores da própria figura
  const {data, width: w, height: h} = dados(F.im), ox = F.d.ax * w, oy = F.d.ay * h, fo = FOLHA[p.s]; if (OPC.calmo) n = Math.ceil(n * .5); if (bits.length > 160) return;
  for (let i = 0, t = 0; i < n && t < 400; t++) { const x = Math.random() * w | 0, y = Math.random() * h * (fo ? .7 : 1) | 0, k = (y * w + x) * 4; if (!data[k + 3] || data[k] + data[k + 1] + data[k + 2] < 130) continue; i++; const dx = (x - ox) * P * (p.flip ? -1 : 1);
    bits.push({x: p.x + dx, y: p.y + (Math.random() - .5) * 26, z: Math.max(2, (oy - y) * P), vx: dx * 1.6 * forca + (Math.random() - .5) * 170 * forca, vy: (Math.random() - .5) * 60, vz: (fo ? 60 : 140) * forca + Math.random() * 150 * forca, cor: `rgb(${data[k]},${data[k + 1]},${data[k + 2]})`, l: Math.random() < .4 ? 2 : 1, fo, t: 0, d: fo ? 1.5 + Math.random() * .9 : .7 + Math.random() * .5, f: Math.random() * 6}); }
}
export function racha(p, figura) { const F = figura(p.s); if (F && F.d.px) { migalhas(p, F, 14, 1); const R = figura(p.s, '_r'); if (R) corta(R.im); } }
export function quebra(p, figura) {
  const F = figura(p.s, '_r') || figura(p.s); if (!F || !F.d.px) return; const {im, d} = F, w = im.naturalWidth, h = im.naturalHeight, ox = d.ax * w, oy = d.ay * h, k = OPC.curto || OPC.calmo ? .6 : 1;
  for (const s of corta(im)) { const dx = (s.x - ox) * P * (p.flip ? -1 : 1), z = Math.max(4, (oy - s.y) * P); cacos.push({_caco: 1, cv: s.cv, x: p.x + dx, y: p.y + (Math.random() - .4) * 24, z, vx: (dx * 2.6 + (Math.random() - .5) * 190) * k, vy: (Math.random() - .5) * 120 * k, vz: (150 + z * 1.1 + Math.random() * 170) * k, g: 0, gt: 0, gv: (Math.random() < .5 ? -1 : 1), q: 0, t: 0, d: (OPC.curto ? .75 : 1.05) + Math.random() * .3}); }
  migalhas(p, F, FOLHA[p.s] ? 34 : 22, 1.35);
}
export const pecas = () => cacos;
export function caco(c, q) {
  const w = q.cv.width * P, h = q.cv.height * P, al = Math.min(1, (q.d - q.t) / .3); if (al <= 0) return; c.save(); c.imageSmoothingEnabled = false;
  c.globalAlpha = .26 * al; c.fillStyle = '#1a1224'; const sw = Math.max(9, grade(w * .7 * (1 - Math.min(.5, q.z / 400)))); c.fillRect(grade(q.x - sw / 2 + q.z * .3), grade(q.y - q.z * .12), sw, 6);
  c.globalAlpha = al; c.translate(grade(q.x), grade(q.y - q.z * CF)); if (q.g) c.rotate(q.g * Math.PI / 2); c.drawImage(q.cv, -grade(w / 2), -grade(h / 2), w, h); c.restore();
}
export function anda(dt) {
  if (!dt) return;
  for (const q of cacos) { q.t += dt; if (q.q < 3) { q.vz -= 980 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.gt += dt; if (q.gt > .11) { q.gt = 0; q.g = (q.g + q.gv + 4) % 4; } const ch = q.cv.height * P * .3; if (q.z < ch && q.vz < 0) { q.z = ch; q.q++; q.vz *= -.36; q.vx *= .5; q.vy *= .5; if (q.vz < 45) q.q = 3; } } }
  cacos = cacos.filter(q => q.t < q.d);
  for (const b of bits) { b.t += dt; if (b.fo) { b.vz = Math.max(-62, b.vz - 420 * dt); b.vx *= 1 - 1.8 * dt; b.x += (b.vx + Math.sin(b.t * 5 + b.f) * 46) * dt; } else { b.vz -= 760 * dt; b.x += b.vx * dt; } if (b.z > 0) { b.y += b.vy * dt; b.z += b.vz * dt; if (b.z <= 0) { b.z = 0; b.vx = 0; b.vy = 0; } } }
  bits = bits.filter(b => b.t < b.d);
}
export function frente(c) { if (!bits.length) return; c.save(); for (const b of bits) { c.globalAlpha = Math.min(1, (b.d - b.t) / .3); c.fillStyle = b.cor; const v = b.fo && Math.sin(b.t * 9 + b.f) > 0; c.fillRect(grade(b.x), grade(b.y - b.z * CF), (b.fo ? v ? 3 : 2 : b.l) * P, (b.fo ? v ? 1 : 2 : b.l) * P); } c.restore(); }

// ======================= VIDA DE CADA ARENA =======================
// miudezas no ar: n = quantas na tela, m = jeito de andar (cai, sobe, vaga), c = cores, br = acende e apaga devagar
const AR = {forest: {n: 9, m: 'cai', c: ['#8cc63c', '#c8d850', '#5c9c30'], borb: ['#fff0a0', '#ff9a5c']}, meadow: {n: 18, m: 'cai', c: ['#ffb8d0', '#ff8cb4', '#fff0f6'], borb: ['#ffffff', '#ffd85c', '#a0c8ff']}, caldera: {n: 26, m: 'sobe', c: ['#ff9a2c', '#ffd45c', '#ff5c1c'], bolha: ['#ffd45c', '#c83808']},
  swamp: {n: 16, m: 'vaga', c: ['#d8ff7c', '#a0f060'], br: 1, bolha: ['#f0c8ff', '#6018a4']}, glacier: {n: 34, m: 'cai', c: ['#ffffff', '#e4f4ff', '#c4e0f4'], neve: 1}, desert: {n: 14, m: 'lado', c: ['#ffe8b0', '#e8b868']}, crystal: {n: 18, m: 'vaga', c: ['#a8f4ff', '#d8a0ff', '#ffffff'], br: 1}, ruins: {n: 12, m: 'vaga', c: ['#8cd8ff', '#b4a0ff'], br: 1},
  sky: {n: 10, m: 'lado', c: ['#ffffff', '#fff0b8']}, moon: {n: 12, m: 'sobe', c: ['#c8d0e8', '#ffffff'], len: 1}, quarry: {n: 12, m: 'lado', c: ['#f0d0a0', '#d0a468']}, powerplant: {n: 9, m: 'sobe', c: ['#ffe25c', '#fff8c0'], br: 1}, ship: {n: 10, m: 'vaga', c: ['#ffffff', '#c8f4ec']}, tidepool: {n: 10, m: 'lado', c: ['#ffffff', '#fff0c8']}};
let ar = [], arK = null, borb = [], bolhas = [];
function vida(c, k, t, dt, v) {
  const a = AR[k]; if (k !== arK) { arK = k; ar = []; borb = []; bolhas = []; } if (!a) return; const n = Math.round(a.n * (OPC.calmo ? .35 : 1)), len = a.len ? .3 : 1;
  while (ar.length < n) ar.push({x: Math.random(), y: Math.random(), f: Math.random() * TAU, v: .6 + Math.random() * .8, c: a.c[Math.random() * a.c.length | 0], l: a.neve && Math.random() < .4 ? 2 : 1, z: Math.random()});
  // a posição mora no mundo (não gruda na câmera) e dá a volta quando sai da vista
  const LX = v.w + 120, LY = v.h + 120; for (const q of ar) { const s = q.v * dt * len; if (a.m === 'cai') { q.y += s * 46 / LY; q.x += (Math.sin(t * 1.3 + q.f) * 34 - 14) * s / LX; } else if (a.m === 'sobe') { q.y -= s * 58 / LY; q.x += Math.sin(t * 1.7 + q.f) * 24 * s / LX; } else if (a.m === 'lado') { q.x += s * 62 / LX; q.y += Math.sin(t * 1.1 + q.f) * 16 * s / LY; } else { q.x += Math.sin(t * .7 + q.f) * 26 * s / LX; q.y += Math.cos(t * .9 + q.f * 2) * 20 * s / LY; }
    const X = (((q.x * LX - v.x * 1) % LX) + LX) % LX + v.x - 60, Y = (((q.y * LY - v.y) % LY) + LY) % LY + v.y - 60; const b = a.br ? .5 + .5 * Math.sin(t * 1.6 + q.f) : 1; if (b < .12) continue; c.globalAlpha = (a.br ? .25 + .7 * b : .8); c.fillStyle = q.c; const gx = grade(X), gy = grade(Y), l = q.l * P;
    if (a.m === 'cai' && !a.neve) { const vira = Math.sin(t * 3 + q.f) > 0; c.fillRect(gx, gy, vira ? 6 : 3, vira ? 3 : 6); } else c.fillRect(gx, gy, l, l); if (a.br && b > .75) { c.globalAlpha = .3; c.fillRect(gx - 3, gy, 9, 3); c.fillRect(gx, gy - 3, 3, 9); } }
  if (a.borb && !OPC.calmo) { while (borb.length < 3) borb.push({x: v.x + Math.random() * v.w, y: v.y + Math.random() * v.h, f: Math.random() * 9, c: a.borb[borb.length % a.borb.length], a: Math.random() * TAU});
    for (const b of borb) { b.a += (Math.sin(t * .8 + b.f) * 1.6) * dt; b.x += Math.cos(b.a) * 46 * dt; b.y += Math.sin(b.a) * 30 * dt; if (b.x < v.x - 80 || b.x > v.x + v.w + 80 || b.y < v.y - 80 || b.y > v.y + v.h + 80) { b.x = v.x + Math.random() * v.w; b.y = v.y + (Math.random() < .5 ? -60 : v.h + 60); b.a = Math.atan2(v.y + v.h / 2 - b.y, v.x + v.w / 2 - b.x); } const abre = Math.sin(t * 13 + b.f) > 0, x = grade(b.x), y = grade(b.y + Math.sin(t * 4 + b.f) * 6); c.globalAlpha = .18; c.fillStyle = '#1a1224'; c.fillRect(x, y + 42, 9, 3); c.globalAlpha = 1; c.fillStyle = '#2a1c24'; c.fillRect(x + 3, y, 3, 9); c.fillStyle = b.c; if (abre) { c.fillRect(x - 3, y - 3, 6, 6); c.fillRect(x + 6, y - 3, 6, 6); c.fillRect(x, y + 3, 3, 3); c.fillRect(x + 6, y + 3, 3, 3); } else { c.fillRect(x, y - 3, 3, 9); c.fillRect(x + 6, y - 3, 3, 9); } } }
  c.globalAlpha = 1;
}
function borbulha(c, k, dt, v) {   // bolhas que incham e estouram na lava e no pântano
  const a = AR[k], o = LQ[k]; if (!a || !a.bolha || !o || !o.ok) return;
  if (bolhas.length < (OPC.calmo ? 5 : 16) && Math.random() < dt * 14) { const i = o.pos[Math.random() * o.pos.length | 0], x = i % W * E, y = (i / W | 0) * E; if (x > v.x && x < v.x + v.w && y > v.y && y < v.y + v.h) bolhas.push({x, y, t: 0, d: .8 + Math.random() * .7, r: 2 + (Math.random() * 3 | 0)}); }
  for (const b of bolhas) { b.t += dt; const u = b.t / b.d, x = grade(b.x), y = grade(b.y), r = Math.max(1, Math.round(b.r * Math.min(1, u * 1.5))) * P; if (u < .8) { c.fillStyle = a.bolha[1]; c.fillRect(x - r, y - r + 3, r * 2, r * 2 - 6); c.fillRect(x - r + 3, y - r, r * 2 - 6, r * 2); c.fillStyle = a.bolha[0]; c.fillRect(x - r + 3, y - r + 3, Math.max(3, r - 3), 3); c.fillRect(x - r + 3, y - r + 3, 3, Math.max(3, r - 3)); } else { c.fillStyle = a.bolha[0]; for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) c.fillRect(x + i * (r + 3), y + j * (r + 3), 3, 3); } }
  bolhas = bolhas.filter(b => b.t < b.d);
}
let L0 = null;
export function chao(c, k, L, dt) { if (L !== L0) { L0 = L; cacos = []; bits = []; if (LIQ[k] || k === 'glacier') aqueceMasc('cena/' + k + '.png'); } const v = V = vista(c); c.save(); c.imageSmoothingEnabled = false; liquido(c, k, L.t, v); borbulha(c, k, dt, v); c.restore(); }
export function arVivo(c, k, L, dt) { c.save(); vida(c, k, L.t, dt, vista(c)); c.restore(); }

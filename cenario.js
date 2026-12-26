// cenario.js — v175: o cenário vivo, agora liso e em alta. Os fundos (hd/<arena>.webp) e os objetos quebráveis (hd/<arena>/*.webp) são desenhados por código
// (PokeVersus-ferramentas/cenarios), com 1 ponto por unidade do mundo; aqui eles ganham movimento: água, lava e pântano correndo, copas e capim balançando,
// sombra com a forma do objeto, pedaços de verdade voando quando quebra e a vida miúda de cada arena. Tudo é só desenho: nenhuma regra, posição ou dano passa por aqui.
import {OPC} from './pxopc.js';
import {solta} from './leve.js';
import { aqueceMasc } from './arenas/vivo.js';
import {FIG, LIQ} from './figuras.js';
const P = 3, W = 1067, H = 600, TAU = 6.283185, E = 3200 / W, CF = .819;
const sorte = n => { let s = (n | 0) % 2147483646 + 1; return () => (s = s * 16807 % 2147483647) / 2147483647; };
const h2 = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, lim = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const vista = c => { const m = c.getTransform(), z = m.a || 1; return {x: -m.e / z, y: -m.f / z, w: (c.canvas._w || c.canvas.width) / z, h: (c.canvas._h || c.canvas.height) / z}; };

// medidas da figura (largura no mundo, ponto do pé), pelo endereço da imagem
export function medidas(d) { if (d._m !== undefined) return d._m; const k = d.src.replace(/^hd\//, '').replace(/\.webp$/, ''), m = FIG[k]; return d._m = m ? {...d, w: m[0], ax: m[1], ay: m[2], px: 1} : null; }

// ======================= LÍQUIDOS =======================
// hd/liq/<arena>.png (1067x600) guarda: R = tom (x20), G = distância da beira (x8), alfa = quanto do ponto é líquido. O líquido parado já está pintado no fundo;
// aqui só entram, por cima e com borda macia, os veios de luz que andam e a espuma que vai e volta na beira.
const TW = 96, TH = 64, NQ = 24, LK = 2, LE = 3 / LK;   // ladrilho de 96x64 pontos antigos (288x192 no mundo), feito com 2x2 pontos em cada um
const LQ = {}, tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const LAD = {};
function ladrilho(esc, q) {   // emenda nos lados e no tempo (24 quadros): junções de um mosaico cujos centros giram. Cada quadro é feito só quando precisa
  const L = LAD[esc] || (LAD[esc] = []); if (L[q]) return L[q]; const w = TW * LK, h = TH * LK, nx = Math.max(3, Math.round(TW / esc)), ny = Math.max(3, Math.round(TH / (esc * .66))), a = q / NQ * TAU, pt = [], c = tela(w, h), k = c.getContext('2d'), g = k.createImageData(w, h), D = g.data;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = h2(i, j) * TAU, v = h2(i + 40, j + 9) * TAU; pt.push([.5 + .36 * Math.sin(a + u), .5 + .36 * Math.cos(a + v)]); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = (x / LK + Math.sin(y / h * TAU + 1) * 2.4) / TW * nx, Y = (y / LK + Math.sin(x / w * TAU * 2) * 1.6) / TH * ny, cx = Math.floor(X), cy = Math.floor(Y); let a1 = 9, a2 = 9;
    for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) { const p = pt[((cy + b + ny) % ny) * nx + (cx + e + nx) % nx], dx = cx + e + p[0] - X, dy = cy + b + p[1] - Y, d = dx * dx + dy * dy; if (d < a1) { a2 = a1; a1 = d; } else if (d < a2) a2 = d; }
    const e = Math.sqrt(a2) - Math.sqrt(a1), o = (y * w + x) * 4; D[o] = D[o + 1] = D[o + 2] = 255; D[o + 3] = 255 * lim((.125 - e) / .085); }
  k.putImageData(g, 0, 0); return L[q] = c;
}
const QE = 6;   // fases da espuma (vai e volta)
function preparaLiq(k) {
  let o = LQ[k]; if (o) return o.ok ? o : null; if (!LIQ[k]) return null;
  for (const n in LQ) { const v = LQ[n]; delete LQ[n]; if (v.ok) for (const q of [v.cv, v.b, ...v.f]) solta(q); }   // só a arena da vez fica na memória
  o = LQ[k] = {ok: 0}; const im = new Image();
  im.onload = () => { try {
    const g = LIQ[k], lt = tela(W, H), x = lt.getContext('2d', {willReadFrequently: true}); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, W, H).data;
    const pal = g.p.map(rgb), M = pal.length - 1, novo = () => { const c = tela(W, H), q = c.getContext('2d'), im = q.createImageData(W, H); return {c, q, im, d: im.data}; }, B = novo(), F = [], pts = [], esp = g.s ? rgb(g.s) : null;
    if (esp) for (let i = 0; i < QE; i++) F.push(novo());
    for (let y = 0; y < H; y++) for (let u = 0; u < W; u++) { const i = y * W + u, o4 = i * 4, al = d[o4 + 3]; if (!al) continue; const e = d[o4 + 1] / 8; if ((u + y * 7) % 23 === 0 && e > 2) pts.push(i);
      const T = lim(d[o4] / 20 + g.c + .5, 0, M), a = Math.min(M - 1, T | 0), f = T - a; for (let b = 0; b < 3; b++) B.d[o4 + b] = pal[a][b] + (pal[a + 1][b] - pal[a][b]) * f; B.d[o4 + 3] = al * lim((e - .6) / 1.6);
      if (esp && e < 7) { const n = h2((u / 9) | 0, (y / 7) | 0) * .8 + Math.sin(u * .11 + y * .07) * 1.1; for (let f = 0; f < QE; f++) { const l = 2.4 + 1.5 * Math.sin(f / (QE - 1) * 3.1416 - 1.57 + n * .5), q = F[f].d, v = Math.max(lim(1.1 - Math.abs(e - l) / .85) * .62, lim((l * .5 - e) / 1.2) * .5); q[o4] = esp[0]; q[o4 + 1] = esp[1]; q[o4 + 2] = esp[2]; q[o4 + 3] = al * v; } } }
    for (const q of [B, ...F]) { q.q.putImageData(q.im, 0, 0); q.im = q.d = null; }
    const cv = tela(4, 4); Object.assign(o, {cv, x: cv.getContext('2d'), b: B.c, f: F.map(q => q.c), pos: pts, e: g.e, rio: g.f, v: g.v || 8, q: -1, ok: 1});
    let nl = 0; const lad = () => { if (LQ[k] !== o) return; ladrilho(o.e, nl); if (++nl < NQ) setTimeout(lad, 24); }; setTimeout(lad, 24);   // deixa os quadros do ladrilho prontos aos poucos, ainda na abertura
  } catch (e) { o.ok = 0; } };
  im.src = 'hd/liq/' + k + '.png'; return null;
}
// monta a parte visível 20 vezes por segundo: dois quadros vizinhos do ladrilho se misturam, a cor clara entra só onde há veio
function liquido(c, k, t, v) {
  const o = preparaLiq(k); if (!o) return; const vt = t * (OPC.calmo ? o.v * .5 : o.v), q = Math.floor(t * 20), LX = W * E, LY = H * E, a0 = Math.max(0, v.x), b0 = Math.max(0, v.y), a1 = Math.min(LX, v.x + v.w), b1 = Math.min(LY, v.y + v.h); if (a1 <= a0 || b1 <= b0) return;
  if (q !== o.q || a0 < o.x0 || b0 < o.y0 || a1 > o.x1 || b1 > o.y1) { o.q = q; const x0 = o.x0 = Math.floor(Math.max(0, a0 - 48)), y0 = o.y0 = Math.floor(Math.max(0, b0 - 48)), w = Math.ceil(v.w) + 98, h = Math.ceil(v.h) + 98, x = o.x; o.x1 = x0 + w; o.y1 = y0 + h;
    if (o.cv.width < w || o.cv.height < h || o.cv.width > w * 1.6) { o.cv.width = w; o.cv.height = h; } const cw = o.cv.width, ch = o.cv.height;
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, cw, ch); const i = Math.floor(vt), fr = vt - i;
    for (const [n, al] of [[i, 1 - fr], [i + 1, fr]]) { if (al < .02) continue; const L = ladrilho(o.e, n % NQ), pa = L._p || (L._p = x.createPattern(L, 'repeat')); x.globalAlpha = al; x.fillStyle = pa;
      const faixa = (xa, xb, des) => { if (xb <= xa) return; x.setTransform(LE, 0, 0, LE, -x0, -y0 + des); x.fillRect(xa / LE, (y0 - des) / LE, (xb - xa) / LE, h / LE); };
      if (o.rio) { const r0 = lim(o.rio[0] * E, x0, x0 + w), r1 = lim(o.rio[1] * E, x0, x0 + w); faixa(x0, r0, 0); faixa(r0, r1, (vt * E) % (TH * E)); faixa(r1, x0 + w, 0); } else faixa(x0, x0 + w, 0); }
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.imageSmoothingEnabled = true; const col = im => x.drawImage(im, x0 / E, y0 / E, w / E, h / E, 0, 0, w, h);
    x.globalCompositeOperation = 'source-in'; col(o.b); x.globalCompositeOperation = 'source-over';
    if (o.f.length) { const n = QE * 2 - 2, z = (t * (OPC.calmo ? 1.6 : 3)) % n, j = Math.floor(z), f = z - j, de = m => o.f[(m %= n) < QE ? m : n - m]; x.globalAlpha = 1 - f; col(de(j)); x.globalAlpha = f; col(de(j + 1)); x.globalAlpha = 1; } }
  c.drawImage(o.cv, a0 - o.x0, b0 - o.y0, a1 - a0, b1 - b0, a0, b0, a1 - a0, b1 - b0);
}

// ======================= OBJETOS =======================
// quem balança: quantos pixels a ponta anda
const BAL = {arvore1: 1.5, arvore2: 1.5, cerejeira: 1.6, palmeira: 2, pinheiro: 1.2, pinheiro2: 1.2, arvore_seca: .8, arvore_morta: .8, arvore_morta2: .8, girassois: 1.7, arbusto: .9}, CAPIM = /^(mato|junco)/;
const FOLHA = {arvore1: 1, arvore2: 1, cerejeira: 1, arbusto: 1, girassois: 1, palmeira: 1, pinheiro: 1, pinheiro2: 1, cacto: 1, cacto_bola: 1};
const SOMB = new WeakMap(), DADOS = new WeakMap(), CACOS = new WeakMap();
// os pontos da figura em 1/3 do tamanho: bastam para a sombra, os cacos e as lascas
const dados = im => { let d = DADOS.get(im); if (!d) { const w = Math.ceil(im.naturalWidth / P), h = Math.ceil(im.naturalHeight / P), x = tela(w, h).getContext('2d', {willReadFrequently: true}); x.drawImage(im, 0, 0, im.naturalWidth / P, im.naturalHeight / P); d = x.getImageData(0, 0, w, h); const a = d.data; for (let i = 3; i < a.length; i += 4) a[i] = a[i] > 110 ? 255 : 0; DADOS.set(im, d); } return d; };
// sombra com a forma do objeto, deitada para a direita (a mesma luz de cima e da esquerda que pinta tudo)
function sombra(im, d, flip) {
  let s = SOMB.get(im); if (!s) SOMB.set(im, s = []); if (s[flip]) return s[flip];
  const {data, width: w, height: h} = dados(im), ox = d.ax * w, oy = d.ay * h, pr = new Set(); let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
  const poe = (x, y) => { pr.add((y + 400) * 2048 + x + 1024); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (!data[(j * w + i) * 4 + 3]) continue; const U = (oy - j) / CF; if (U < 0) continue; const X = Math.floor((flip ? ox - i : i - ox) + U * .62), Y = Math.floor(-U * .3 + 1); poe(X, Y); poe(X + 1, Y); }
  let a = w, b = 0; for (let j = Math.max(0, Math.round(oy) - 9); j < Math.min(h, oy + 1); j++) for (let i = 0; i < w; i++) if (data[(j * w + i) * 4 + 3]) { if (i < a) a = i; if (i > b) b = i; }   // largura do pé, não da copa
  const rx = Math.max(4, (b - a) * .56), ry = Math.max(2.5, rx * .32); for (let j = -Math.ceil(ry); j <= ry; j++) for (let i = -Math.ceil(rx); i <= rx; i++) if ((i / rx) ** 2 + (j / ry) ** 2 < 1) poe(i + 1, j);
  x0 -= 3; y0 -= 3; const cv = document.createElement('canvas'), W = cv.width = x1 - x0 + 4, H = cv.height = y1 - y0 + 4, k = cv.getContext('2d'), g = k.createImageData(W, H), u = new Uint32Array(g.data.buffer);
  let m = new Float32Array(W * H); for (const q of pr) m[((Math.floor(q / 2048) - 400) - y0) * W + q % 2048 - 1024 - x0] = 255;
  for (const [o, n] of [[1, 2], [W, 2]]) for (let r = 0; r < n; r++) { const z = new Float32Array(W * H); for (let i = o; i < z.length - o; i++) z[i] = m[i - o] * .27 + m[i] * .46 + m[i + o] * .27; m = z; }   // v175: beira macia, sem degraus
  for (let i = 0; i < m.length; i++) if (m[i] > 2) u[i] = (Math.round(m[i]) << 24 | 0x24121a) >>> 0; k.putImageData(g, 0, 0); return s[flip] = {cv, x: x0, y: y0};
}
let V = null;   // a vista do quadro: o que está fora dela nem é desenhado
const fora = (p, w, h) => V && (p.x + w < V.x || p.x - w > V.x + V.w || p.y - h > V.y + V.h || p.y + 60 < V.y);
// a sombra é pequena e entra ampliada com suavização: a beira sai macia
const poeSombra = (c, s, x, y) => c.drawImage(s.cv, x + s.x * P, y + s.y * P, s.cv.width * P, s.cv.height * P);
export function sombras(c, objs, figura) { c.save(); c.imageSmoothingEnabled = true; for (const p of objs) { const F = figura(p.s); if (!F || !F.d.px || F.d.semSombra || fora(p, F.im.naturalWidth * 2, F.im.naturalHeight)) continue; const s = sombra(F.im, F.d, p.flip ? 1 : 0); c.globalAlpha = (CAPIM.test(p.s) ? .2 : .32) * (p.a ?? 1); poeSombra(c, s, p.x, p.y); } c.restore(); }
// um objeto em pé. Rachado = a própria escultura rachada (_r)
export function objeto(c, p, F, L, figura) {
  let {im, d} = F; if (p.estado === 1) { const R = figura(p.s, '_r'); if (R) ({im, d} = R); }
  const LG = im.naturalWidth, AL = im.naturalHeight, ox = d.ax * LG, oy = d.ay * AL, bt = p._bateT ? L.t - p._bateT : 9;
  if (p._bateT && p._bv !== p._bateT) { p._bv = p._bateT; if (p._bv && bt < .3) migalhas(p, F, FOLHA[p.s] ? 6 : 4, .6); }
  if (fora(p, LG, AL)) return;
  let al = p.a ?? 1; if (d.alto && L.f.some(f => !f.fora && f.y < p.y - 4 && f.y > p.y - AL * d.ay * .95 && Math.abs(f.x - p.x) < LG * .42)) al *= .5;
  const cap = CAPIM.test(p.s); let A = cap ? 1.3 : BAL[p.s] || 0, des = 0;
  if (A) { if (OPC.calmo) A *= .45; const fa = p.x * .013 + p.y * .021; des = A * (Math.sin(L.t * (cap ? 2.1 : 1.35) + fa) * .75 + Math.sin(L.t * .57 + fa * 2) * .35);
    if (cap) for (const f of L.f) { if (f.fora || f.z > 30) continue; const dx = p.x - f.x, dy = p.y - f.y, q = 1 - Math.hypot(dx, dy * 1.6) / 95; if (q > 0) des += (dx < 0 ? -1 : 1) * q * 4.5; }
    if (bt < .5) des += Math.sin(bt * 26) * 3 * (1 - bt * 2); }
  // o pé fica preso no chão e a ponta anda "des" (a planta se inclina inteira, sem degraus)
  c.save(); c.imageSmoothingEnabled = true; c.globalAlpha = al; c.translate(p.x + (bt < .25 ? Math.sin(bt * 70) * 5 * (1 - bt / .25) : 0), p.y); if (des) c.transform(1, 0, -des * P / oy, 1, 0, 0); if (p.flip) c.scale(-1, 1); c.drawImage(im, -ox, -oy, LG, AL); c.restore();
}
// restos no chão
export function restos(c, p, F) { const {im, d} = F, w = im.naturalWidth, h = im.naturalHeight, s = sombra(im, d, 0); c.save(); c.imageSmoothingEnabled = true; c.globalAlpha = .24; poeSombra(c, s, p.x, p.y); c.globalAlpha = 1; c.drawImage(im, p.x - d.ax * w, p.y - d.ay * h, w, h); c.restore(); }

// ---------- quebrar: a figura é cortada em cacos, que voam, quicam e somem no entulho ----------
let cacos = [], bits = [];
function corta(im) {
  let r = CACOS.get(im); if (r) return r; const {data, width: w, height: h} = dados(im), rn = sorte(w * 131 + h * 7), S = [], n = Math.max(7, Math.min(13, Math.round(w * h / 620)));
  for (let t = 0; t < 900 && S.length < n; t++) { const x = rn() * w | 0, y = rn() * h | 0; if (data[(y * w + x) * 4 + 3] && !S.some(s => Math.hypot(s[0] - x, s[1] - y) < 13 - t / 90)) S.push([x, y, 1e9, 0, 1e9, 0]); }
  const dono = new Int8Array(w * h).fill(-1); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!data[(y * w + x) * 4 + 3]) continue; let m = 1e9, k = 0; for (let i = 0; i < S.length; i++) { const e = Math.hypot(S[i][0] - x, S[i][1] - y) + h2(x >> 1, y >> 1) * 3.4; if (e < m) { m = e; k = i; } } dono[y * w + x] = k; const s = S[k]; s[2] = Math.min(s[2], x); s[3] = Math.max(s[3], x); s[4] = Math.min(s[4], y); s[5] = Math.max(s[5], y); }
  // cada caco: o molde sai pequeno, é ampliado macio, recorta a figura em alta e ganha um contorno escuro fino
  const IW = im.naturalWidth, IH = im.naturalHeight, molde = (cw, ch, dentro) => { const m = tela(cw, ch), g = m.getContext('2d'), q = g.createImageData(cw, ch); for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (dentro(x, y)) q.data[(y * cw + x) * 4 + 3] = 255; g.putImageData(q, 0, 0); const M = tela(cw * P, ch * P), k = M.getContext('2d'); k.imageSmoothingQuality = 'high'; for (let i = 0; i < 3; i++) k.drawImage(m, 0, 0, cw * P, ch * P); k.globalCompositeOperation = 'source-in'; return [M, k]; };
  r = S.filter(s => s[3] >= s[2] && s[2] < 1e9).map(s => { const k = S.indexOf(s), cw = s[3] - s[2] + 5, ch = s[5] - s[4] + 5, X0 = s[2] - 2, Y0 = s[4] - 2, at = (x, y) => (x += X0, y += Y0, x >= 0 && y >= 0 && x < w && y < h && dono[y * w + x] === k);
    const [cv, kc] = molde(cw, ch, (x, y) => at(x, y) || at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)); kc.fillStyle = '#1a121e'; kc.fillRect(0, 0, cv.width, cv.height);
    const [M, km] = molde(cw, ch, at); km.drawImage(im, -X0 * P, -Y0 * P, IW, IH); kc.globalCompositeOperation = 'source-atop'; kc.drawImage(M, 0, 0); return {cv, x: (s[2] + s[3]) / 2, y: (s[4] + s[5]) / 2}; }); CACOS.set(im, r); return r;
}
function migalhas(p, F, n, forca = 1) {   // lascas e folhas com as cores da própria figura
  const {data, width: w, height: h} = dados(F.im), ox = F.d.ax * w, oy = F.d.ay * h, fo = FOLHA[p.s]; if (OPC.calmo) n = Math.ceil(n * .5); if (bits.length > 160) return;
  for (let i = 0, t = 0; i < n && t < 400; t++) { const x = Math.random() * w | 0, y = Math.random() * h * (fo ? .7 : 1) | 0, k = (y * w + x) * 4; if (!data[k + 3] || data[k] + data[k + 1] + data[k + 2] < 130) continue; i++; const dx = (x - ox) * P * (p.flip ? -1 : 1);
    bits.push({x: p.x + dx, y: p.y + (Math.random() - .5) * 26, z: Math.max(2, (oy - y) * P), vx: dx * 1.6 * forca + (Math.random() - .5) * 170 * forca, vy: (Math.random() - .5) * 60, vz: (fo ? 60 : 140) * forca + Math.random() * 150 * forca, cor: `rgb(${data[k]},${data[k + 1]},${data[k + 2]})`, l: Math.random() < .4 ? 2 : 1, fo, t: 0, d: fo ? 1.5 + Math.random() * .9 : .7 + Math.random() * .5, f: Math.random() * 6}); }
}
// deixa prontos, aos poucos e ainda na abertura, os cacos e as lascas dos objetos da arena: ler imagem no meio da luta trava o jogo por um instante
export function aquece(objs, figura, vale) {
  const fila = [...new Set(objs.filter(p => p.s).map(p => p.s))].flatMap(s => [[s, '', 0], [s, '_r', 0], [s, '_q', 0]]);
  const passo = () => { const q = fila.shift(); if (!q || !vale()) return; const F = q[1] ? figura(q[0], q[1]) : figura(q[0]);
    if (!F) { if (++q[2] < 12) fila.push(q); } else if (F.d.px) { try { if (q[1] === '_r') corta(F.im); else if (!q[1]) dados(F.im); if (F.im.decode) F.im.decode().catch(() => {}); } catch {} } setTimeout(passo, 40); };
  setTimeout(passo, 60);
}
export function racha(p, figura) { const F = figura(p.s); if (F && F.d.px) { migalhas(p, F, 14, 1); const R = figura(p.s, '_r'); if (R) corta(R.im); } }
export function quebra(p, figura) {
  const F = figura(p.s, '_r') || figura(p.s); if (!F || !F.d.px) return; const {im, d} = F, {width: w, height: h} = dados(im), ox = d.ax * w, oy = d.ay * h, k = OPC.curto || OPC.calmo ? .6 : 1;
  for (const s of corta(im)) { const dx = (s.x - ox) * P * (p.flip ? -1 : 1), z = Math.max(4, (oy - s.y) * P); cacos.push({_caco: 1, cv: s.cv, x: p.x + dx, y: p.y + (Math.random() - .4) * 24, z, vx: (dx * 2.6 + (Math.random() - .5) * 190) * k, vy: (Math.random() - .5) * 120 * k, vz: (150 + z * 1.1 + Math.random() * 170) * k, g: 0, gv: (Math.random() < .5 ? -1 : 1) * (5 + Math.random() * 7) * k, q: 0, t: 0, d: (OPC.curto ? .75 : 1.05) + Math.random() * .3}); }
  migalhas(p, F, FOLHA[p.s] ? 34 : 22, 1.35);
}
export const pecas = () => cacos;
export function caco(c, q) {
  const w = q.cv.width, h = q.cv.height, al = Math.min(1, (q.d - q.t) / .3); if (al <= 0) return; c.save(); c.imageSmoothingEnabled = true;
  const sw = Math.max(5, w * .36 * (1 - Math.min(.5, q.z / 400))); c.globalAlpha = .26 * al; c.fillStyle = '#1a1224'; c.beginPath(); c.ellipse(q.x + q.z * .3, q.y - q.z * .12, sw, sw * .3, 0, 0, TAU); c.fill();
  c.globalAlpha = al; c.translate(q.x, q.y - q.z * CF); c.rotate(q.g); c.drawImage(q.cv, -w / 2, -h / 2); c.restore();
}
export function anda(dt) {
  if (!dt) return;
  for (const q of cacos) { q.t += dt; if (q.q < 3) { q.vz -= 980 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.g += q.gv * dt; const ch = q.cv.height * .3; if (q.z < ch && q.vz < 0) { q.z = ch; q.q++; q.vz *= -.36; q.vx *= .5; q.vy *= .5; q.gv *= .45; if (q.vz < 45) q.q = 3; } } }
  cacos = cacos.filter(q => q.t < q.d);
  for (const b of bits) { b.t += dt; if (b.fo) { b.vz = Math.max(-62, b.vz - 420 * dt); b.vx *= 1 - 1.8 * dt; b.x += (b.vx + Math.sin(b.t * 5 + b.f) * 46) * dt; } else { b.vz -= 760 * dt; b.x += b.vx * dt; } if (b.z > 0) { b.y += b.vy * dt; b.z += b.vz * dt; if (b.z <= 0) { b.z = 0; b.vx = 0; b.vy = 0; } } }
  bits = bits.filter(b => b.t < b.d);
}
// folha = duas curvas; lasca = pedrinha de quatro lados. Giram enquanto voam
const folha = (c, x, y, l, a, ab) => { const s = Math.sin(a), k = Math.cos(a), w = l * .42 * ab; c.beginPath(); c.moveTo(x - k * l, y - s * l); c.quadraticCurveTo(x - s * w * 2, y + k * w * 2, x + k * l, y + s * l); c.quadraticCurveTo(x + s * w * 2, y - k * w * 2, x - k * l, y - s * l); c.fill(); };
const lasca = (c, x, y, l, a) => { c.beginPath(); for (let i = 0; i < 4; i++) { const t = a + i * 1.57 + (i & 1 ? .35 : 0), r = l * (i & 1 ? .72 : 1); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(t) * r, y + Math.sin(t) * r * .85); } c.closePath(); c.fill(); };
export function frente(c) { if (!bits.length) return; c.save(); for (const b of bits) { c.globalAlpha = Math.min(1, (b.d - b.t) / .3); c.fillStyle = b.cor; const y = b.y - b.z * CF; if (b.fo) folha(c, b.x, y, 5.5, b.f + b.t * 3.4, .45 + .55 * Math.abs(Math.sin(b.t * 6 + b.f))); else lasca(c, b.x, y, b.l * 2.3, b.z > 0 ? b.f + b.t * 9 : b.f); } c.restore(); }

// ======================= VIDA DE CADA ARENA =======================
// miudezas no ar: n = quantas na tela, m = jeito de andar (cai, sobe, vaga), c = cores, br = acende e apaga devagar
const AR = {forest: {n: 9, m: 'cai', c: ['#8cc63c', '#c8d850', '#5c9c30'], borb: ['#fff0a0', '#ff9a5c']}, meadow: {n: 18, m: 'cai', c: ['#ffb8d0', '#ff8cb4', '#fff0f6'], borb: ['#ffffff', '#ffd85c', '#a0c8ff']}, caldera: {n: 26, m: 'sobe', c: ['#ff9a2c', '#ffd45c', '#ff5c1c'], bolha: ['#ffd45c', '#c83808']},
  swamp: {n: 16, m: 'vaga', c: ['#d8ff7c', '#a0f060'], br: 1, bolha: ['#f0c8ff', '#6018a4']}, glacier: {n: 34, m: 'cai', c: ['#ffffff', '#e4f4ff', '#c4e0f4'], neve: 1}, desert: {n: 14, m: 'lado', c: ['#ffe8b0', '#e8b868']}, crystal: {n: 18, m: 'vaga', c: ['#a8f4ff', '#d8a0ff', '#ffffff'], br: 1}, ruins: {n: 12, m: 'vaga', c: ['#8cd8ff', '#b4a0ff'], br: 1},
  sky: {n: 10, m: 'lado', c: ['#ffffff', '#fff0b8']}, moon: {n: 12, m: 'sobe', c: ['#c8d0e8', '#ffffff'], len: 1}, quarry: {n: 12, m: 'lado', c: ['#f0d0a0', '#d0a468']}, powerplant: {n: 9, m: 'sobe', c: ['#ffe25c', '#fff8c0'], br: 1}, ship: {n: 10, m: 'vaga', c: ['#ffffff', '#c8f4ec']}, tidepool: {n: 10, m: 'lado', c: ['#ffffff', '#fff0c8']}};
const bola = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
let ar = [], arK = null, borb = [], bolhas = [];
function vida(c, k, t, dt, v) {
  const a = AR[k]; if (k !== arK) { arK = k; ar = []; borb = []; bolhas = []; } if (!a) return; const n = Math.round(a.n * (OPC.calmo ? .35 : 1)), len = a.len ? .3 : 1;
  while (ar.length < n) ar.push({x: Math.random(), y: Math.random(), f: Math.random() * TAU, v: .6 + Math.random() * .8, c: a.c[Math.random() * a.c.length | 0], l: a.neve && Math.random() < .4 ? 2 : 1, z: Math.random()});
  // a posição mora no mundo (não gruda na câmera) e dá a volta quando sai da vista
  const LX = v.w + 120, LY = v.h + 120; for (const q of ar) { const s = q.v * dt * len; if (a.m === 'cai') { q.y += s * 46 / LY; q.x += (Math.sin(t * 1.3 + q.f) * 34 - 14) * s / LX; } else if (a.m === 'sobe') { q.y -= s * 58 / LY; q.x += Math.sin(t * 1.7 + q.f) * 24 * s / LX; } else if (a.m === 'lado') { q.x += s * 62 / LX; q.y += Math.sin(t * 1.1 + q.f) * 16 * s / LY; } else { q.x += Math.sin(t * .7 + q.f) * 26 * s / LX; q.y += Math.cos(t * .9 + q.f * 2) * 20 * s / LY; }
    const X = (((q.x * LX - v.x * 1) % LX) + LX) % LX + v.x - 60, Y = (((q.y * LY - v.y) % LY) + LY) % LY + v.y - 60; const b = a.br ? .5 + .5 * Math.sin(t * 1.6 + q.f) : 1; if (b < .12) continue; c.fillStyle = q.c; const r = 1.5 + q.l * .9 + q.z * .7;
    if (a.m === 'cai' && !a.neve) { c.globalAlpha = .9; folha(c, X, Y, 5 + q.z * 2.4, q.f + Math.sin(t * 1.4 + q.f) * 1.3, .35 + .65 * Math.abs(Math.sin(t * 2.1 + q.f))); continue; }
    if (a.br || a.m === 'sobe') { c.globalAlpha = (a.br ? b : .8) * .2; bola(c, X, Y, r * 3); } c.globalAlpha = a.br ? .25 + .7 * b : .85; bola(c, X, Y, r);
    if (a.br && b > .7) { c.globalAlpha = (b - .7) * 2.6; const g = r * 3.4; c.beginPath(); c.moveTo(X, Y - g); c.quadraticCurveTo(X, Y, X + g, Y); c.quadraticCurveTo(X, Y, X, Y + g); c.quadraticCurveTo(X, Y, X - g, Y); c.quadraticCurveTo(X, Y, X, Y - g); c.fill(); } }
  if (a.borb && !OPC.calmo) { while (borb.length < 3) borb.push({x: v.x + Math.random() * v.w, y: v.y + Math.random() * v.h, f: Math.random() * 9, c: a.borb[borb.length % a.borb.length], a: Math.random() * TAU});
    for (const b of borb) { b.a += (Math.sin(t * .8 + b.f) * 1.6) * dt; b.x += Math.cos(b.a) * 46 * dt; b.y += Math.sin(b.a) * 30 * dt; if (b.x < v.x - 80 || b.x > v.x + v.w + 80 || b.y < v.y - 80 || b.y > v.y + v.h + 80) { b.x = v.x + Math.random() * v.w; b.y = v.y + (Math.random() < .5 ? -60 : v.h + 60); b.a = Math.atan2(v.y + v.h / 2 - b.y, v.x + v.w / 2 - b.x); }
      const as = .25 + .75 * Math.abs(Math.sin(t * 10 + b.f)), x = b.x, y = b.y + Math.sin(t * 4 + b.f) * 6; c.globalAlpha = .18; c.fillStyle = '#1a1224'; c.beginPath(); c.ellipse(x, b.y + 44, 6, 2.2, 0, 0, TAU); c.fill(); c.globalAlpha = 1; c.strokeStyle = '#2a1c24'; c.lineWidth = 1.1; c.fillStyle = b.c;
      for (const l of [-1, 1]) { c.beginPath(); c.ellipse(x + l * 4.6 * as, y - 2.4, 4.8 * as, 4.4, l * .5, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.ellipse(x + l * 3.4 * as, y + 3.2, 3.4 * as, 3, l * -.5, 0, TAU); c.fill(); c.stroke(); } c.fillStyle = '#2a1c24'; c.beginPath(); c.ellipse(x, y, 1.3, 5, 0, 0, TAU); c.fill(); } }
  c.globalAlpha = 1;
}
function borbulha(c, k, dt, v) {   // bolhas que incham e estouram na lava e no pântano
  const a = AR[k], o = LQ[k]; if (!a || !a.bolha || !o || !o.ok) return;
  if (bolhas.length < (OPC.calmo ? 5 : 16) && Math.random() < dt * 14) { const i = o.pos[Math.random() * o.pos.length | 0], x = i % W * E, y = (i / W | 0) * E; if (x > v.x && x < v.x + v.w && y > v.y && y < v.y + v.h) bolhas.push({x, y, t: 0, d: .8 + Math.random() * .7, r: 2 + (Math.random() * 3 | 0)}); }
  for (const b of bolhas) { b.t += dt; const u = b.t / b.d, x = b.x, y = b.y, r = 2 + b.r * 3 * Math.min(1, u * 1.5); if (u < .8) { c.fillStyle = a.bolha[1]; bola(c, x, y, r); c.strokeStyle = a.bolha[0]; c.lineWidth = 1.8; c.beginPath(); c.arc(x, y, r * .68, 3.3, 4.9); c.stroke(); } else { const s = (u - .8) * 5; c.globalAlpha = 1 - s; c.strokeStyle = a.bolha[0]; c.lineWidth = 2.2 * (1 - s) + .4; c.beginPath(); c.ellipse(x, y, r + 7 * s, (r + 7 * s) * .7, 0, 0, TAU); c.stroke(); c.fillStyle = a.bolha[0]; for (let i = 0; i < 4; i++) bola(c, x + Math.cos(i * 1.57 + .6) * (r + 9 * s), y + Math.sin(i * 1.57 + .6) * (r + 7 * s) - 6 * s, 1.7); c.globalAlpha = 1; } }
  bolhas = bolhas.filter(b => b.t < b.d);
}
let L0 = null;
export function chao(c, k, L, dt) { if (L !== L0) { L0 = L; cacos = []; bits = []; if (LIQ[k] || k === 'glacier') aqueceMasc('hd/' + k + '.webp'); } const v = V = vista(c); c.save(); c.imageSmoothingEnabled = true; liquido(c, k, L.t, v); borbulha(c, k, dt, v); c.restore(); }
export function arVivo(c, k, L, dt) { c.save(); vida(c, k, L.t, dt, vista(c)); c.restore(); }

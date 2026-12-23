// px_proj.js — v148: projéteis (forma 'proj') e raios (forma 'raio') em pixel art grande, por tipo e por golpe.
// Fases: carga no usuário -> viagem (corpo + rastro + partículas) -> impacto no ponto do acerto (explosão em blocos, detritos, anéis) -> resto (some por pontilhado).
// Tudo desenha no canvas de pixels (Pix, 1 pixel = 4 px do mundo) com cores CHAPADAS nos níveis exatos do filtro (5 níveis por canal):
// 5 tons por paleta [contorno, escuro, médio, claro, miolo]. Sem gradiente, sem blur, sem brilho aditivo, sem transparência (fade = pontilhado/encolher).
import { registrar } from './pxreg.js';
import { Pix } from './fx.js';
import { tem } from './px_modelo.js';   // v168: golpes que já têm animação nova ficam fora daqui

const TAU = Math.PI * 2, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, hyp = Math.hypot;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, e3 = u => 1 - Math.pow(1 - clamp(u, 0, 1), 3);
const rnd = Math.random, rr = (a, b) => a + (b - a) * rnd(), pick = a => a[(rnd() * a.length) | 0];
const hs = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + 17.3) * 43758.5453; return v - Math.floor(v); };
const G = 4, OUT = 5;   // G = tamanho do pixel no mundo (Pix.N); OUT = contorno

// ---------------------------------------------------------------- paletas (níveis exatos do filtro: 15 71 128 189 255)
const LV = [15, 71, 128, 189, 255];
const C = (r, g, b) => '#' + [r, g, b].map(v => LV[v].toString(16).padStart(2, '0')).join('');
const PAL = {
  FIRE: [C(1, 0, 0), C(3, 1, 0), C(4, 2, 0), C(4, 3, 0), C(4, 4, 2)],
  WATER: [C(0, 0, 2), C(0, 1, 3), C(0, 2, 4), C(2, 3, 4), C(4, 4, 4)],
  ELECTRIC: [C(2, 1, 0), C(3, 2, 0), C(4, 3, 0), C(4, 4, 1), C(4, 4, 4)],
  GRASS: [C(0, 1, 0), C(0, 2, 0), C(1, 3, 0), C(2, 4, 1), C(3, 4, 2)],
  ICE: [C(0, 1, 2), C(1, 3, 3), C(2, 4, 4), C(3, 4, 4), C(4, 4, 4)],
  ROCK: [C(1, 1, 1), C(2, 2, 2), C(3, 3, 2), C(4, 4, 3), C(4, 4, 4)],
  GROUND: [C(1, 0, 0), C(2, 1, 0), C(3, 2, 0), C(4, 3, 1), C(4, 4, 2)],
  PSYCHIC: [C(1, 0, 1), C(3, 0, 2), C(4, 1, 3), C(4, 3, 4), C(4, 4, 4)],
  GHOST: [C(0, 0, 1), C(1, 0, 2), C(2, 1, 3), C(3, 2, 4), C(4, 3, 4)],
  DRAGON: [C(0, 0, 1), C(1, 0, 3), C(2, 1, 4), C(3, 3, 4), C(2, 4, 4)],
  DARK: [C(0, 0, 0), C(1, 0, 1), C(2, 1, 2), C(3, 2, 3), C(4, 2, 2)],
  FAIRY: [C(2, 0, 1), C(3, 1, 2), C(4, 2, 3), C(4, 3, 4), C(4, 4, 4)],
  POISON: [C(1, 0, 1), C(2, 0, 2), C(3, 1, 3), C(4, 2, 4), C(4, 3, 4)],
  STEEL: [C(1, 1, 1), C(2, 2, 3), C(3, 3, 3), C(4, 4, 4), C(4, 4, 4)],
  FIGHTING: [C(1, 0, 0), C(3, 0, 0), C(4, 1, 0), C(4, 3, 1), C(4, 4, 3)],
  FLYING: [C(1, 2, 3), C(2, 3, 4), C(3, 4, 4), C(4, 4, 4), C(4, 4, 4)],
  BUG: [C(0, 1, 0), C(1, 2, 0), C(2, 3, 0), C(3, 4, 1), C(4, 4, 2)],
  NORMAL: [C(1, 1, 1), C(3, 3, 3), C(4, 4, 3), C(4, 4, 4), C(4, 4, 4)],
  FUM: [C(0, 0, 0), C(1, 1, 1), C(2, 2, 2), C(3, 3, 3), C(4, 4, 4)],
  POEIRA: [C(1, 0, 0), C(3, 3, 2), C(4, 4, 3), C(4, 4, 4), C(4, 4, 4)],
  AURA: [C(0, 0, 2), C(0, 2, 3), C(1, 3, 4), C(3, 4, 4), C(4, 4, 4)],
  AZULFOGO: [C(0, 0, 2), C(1, 0, 3), C(1, 2, 4), C(2, 4, 4), C(4, 4, 4)],
  LUAR: [C(1, 0, 2), C(3, 1, 3), C(4, 3, 4), C(4, 4, 4), C(4, 4, 4)],
  SEMENTE: [C(1, 0, 0), C(2, 1, 0), C(3, 2, 1), C(4, 3, 1), C(4, 4, 2)],
  GEMA: [C(2, 0, 1), C(4, 1, 3), C(4, 3, 4), C(4, 4, 4), C(4, 4, 4)],
  PRATA: [C(1, 1, 2), C(2, 2, 3), C(3, 3, 4), C(4, 4, 4), C(4, 4, 4)],
};

// ---------------------------------------------------------------- formas básicas (todas preenchem; quem chama põe fillStyle)
function disco(k, x, y, r) { if (r > .4) { k.beginPath(); k.arc(x, y, r, 0, TAU); k.fill(); } }
function elip(k, x, y, rx, ry, rot) { if (rx > .4 && ry > .4) { k.beginPath(); k.ellipse(x, y, rx, ry, rot || 0, 0, TAU); k.fill(); } }
function gota(k, x, y, a, len, r) { if (r <= .4) return; k.beginPath(); k.moveTo(x + cos(a) * len, y + sin(a) * len); k.arc(x, y, r, a + PI / 2, a + PI * 1.5); k.closePath(); k.fill(); }
function losango(k, x, y, a, comp, larg) { const ca = cos(a), sa = sin(a); k.beginPath(); k.moveTo(x + ca * comp, y + sa * comp); k.lineTo(x - sa * larg, y + ca * larg); k.lineTo(x - ca * comp, y - sa * comp); k.lineTo(x + sa * larg, y - ca * larg); k.closePath(); k.fill(); }
function estrela(k, x, y, n, R, r, rot) { k.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * PI / n, q = i % 2 ? r : R; i ? k.lineTo(x + cos(a) * q, y + sin(a) * q) : k.moveTo(x + cos(a) * q, y + sin(a) * q); } k.closePath(); k.fill(); }
function folha(k, x, y, rot, len, w) { const ca = cos(rot), sa = sin(rot); k.beginPath(); k.moveTo(x - ca * len, y - sa * len); k.quadraticCurveTo(x - sa * w, y + ca * w, x + ca * len, y + sa * len); k.quadraticCurveTo(x + sa * w, y - ca * w, x - ca * len, y - sa * len); k.fill(); }
function crescente(k, x, y, R, g, rot) { const ca = cos(rot), sa = sin(rot), P = (px, py) => [x + px * ca - py * sa, y + px * sa + py * ca]; k.beginPath();
  let a = P(-R * .35 - g, -R * 1.05 - g), b = P(R * 1.1 + g * 2, 0), c2 = P(-R * .35 - g, R * 1.05 + g), d = P(R * .25 - g * 2, 0);
  k.moveTo(a[0], a[1]); k.quadraticCurveTo(b[0], b[1], c2[0], c2[1]); k.quadraticCurveTo(d[0], d[1], a[0], a[1]); k.fill(); }
function rocha(k, x, y, rot, s, sd, g) { const n = 7; k.beginPath(); for (let i = 0; i < n; i++) { const a = rot + i / n * TAU, q = s * (.72 + .5 * hs(sd, i)) + g; i ? k.lineTo(x + cos(a) * q, y + sin(a) * q) : k.moveTo(x + cos(a) * q, y + sin(a) * q); } k.closePath(); k.fill(); }
function poli(k, pts) { k.beginPath(); pts.forEach((p, i) => i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1])); k.closePath(); k.fill(); }
const cap = (k, P, ci, fn, o = 3) => { k.fillStyle = P[0]; fn(o); k.fillStyle = P[ci]; fn(0); };
function traco(k, pts, w, cor) { k.strokeStyle = cor; k.lineWidth = w; k.lineJoin = 'round'; k.lineCap = 'round'; k.beginPath(); pts.forEach((p, i) => i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1])); k.stroke(); }
function tracoCam(k, P, pts, w) { traco(k, pts, w + OUT * 2, P[0]); traco(k, pts, w, P[2]); traco(k, pts, w * .55, P[3]); traco(k, pts, w * .22, P[4]); }
function zz(x0, y0, x1, y1, n, amp) { const pts = [[x0, y0]], dx = x1 - x0, dy = y1 - y0, L = hyp(dx, dy) || 1, nx = -dy / L, ny = dx / L; for (let i = 1; i < n; i++) { const u = i / n, a = amp * (.5 + .5 * sin(u * PI)); pts.push([x0 + dx * u + nx * rr(-a, a), y0 + dy * u + ny * rr(-a, a)]); } pts.push([x1, y1]); return pts; }
// elipse/disco pontilhado: remove a fração 'rem' das células da grade do mundo (fade por pontilhado, não por transparência)
function ditEl(k, x, y, rx, ry, rem, sd = 0) {
  if (rx < 1 || ry < 1 || rem >= 1) return; const x0 = Math.floor((x - rx) / G), x1 = Math.ceil((x + rx) / G), y0 = Math.floor((y - ry) / G), y1 = Math.ceil((y + ry) / G); k.beginPath();
  for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const dx = ((i + .5) * G - x) / rx, dy = ((j + .5) * G - y) / ry; if (dx * dx + dy * dy <= 1 && hs(i + sd, j) >= rem) k.rect(i * G, j * G, G, G); }
  k.fill();
}

// ---------------------------------------------------------------- estado
const PT = [], FX = [], CG = [], M = new Map(); let T = 0, LL = null;
const pt = o => { if (PT.length < 260) PT.push(Object.assign({ t: -(o.dl || 0), g: 0, vx: 0, vy: 0, rot: 0, vr: 0, s: 8, ci: 2, d: .6 }, o)); };
const fx = o => { if (FX.length < 70) FX.push(Object.assign({ t: -(o.dl || 0), d: .5, L: 'frente' }, o)); };
const ci1 = c => Array.isArray(c) ? pick(c) : c;

// raio de acerto visual: cobre sempre p.r; golpe forte mede ~1 a 1,4x a altura de quem lança, fraco ~0,6x, status menor
function raioVis(g, dono, p, mul = 1) {
  const H = (dono ? dono.raio : 36) * 2.6, pw = g.pw || 0, kf = g.cat === 'S' ? .27 : clamp(.3 + .4 * clamp((pw - 30) / 60, 0, 1), .3, .7);
  return max(H * kf * mul, p ? p.r * 1.08 : 0, 22);
}

// ---------------------------------------------------------------- CORPOS dos projéteis (origem no centro; x = frente; S = {R,t,P,id,pw})
function bFogo(k, S, n = 7) {
  const { R, t, P } = S, o = OUT, tg = [];
  for (let i = 0; i < n; i++) { const a = PI + (i / (n - 1) - .5) * 2.7 + sin(t * 13 + i * 2.1) * .14, ln = R * (1.55 + .45 * sin(t * 19 + i * 1.9)) * (1 - abs(i - (n - 1) / 2) * .12); tg.push([cos(a) * R * .5, sin(a) * R * .5, a, ln, R * .42]); }
  k.fillStyle = P[0]; for (const [x, y, a, ln, r] of tg) gota(k, x, y, a, ln + o, r + o); disco(k, 0, 0, R + o);
  k.fillStyle = P[1]; for (const [x, y, a, ln, r] of tg) gota(k, x, y, a, ln, r); disco(k, 0, 0, R);
  k.fillStyle = P[2]; for (const [x, y, a, ln, r] of tg) gota(k, x, y, a, ln * .72, r * .68); disco(k, 0, 0, R * .8);
  k.fillStyle = P[3]; for (const [x, y, a, ln, r] of tg) gota(k, x, y, a, ln * .42, r * .36); disco(k, R * .05, 0, R * .55);
  k.fillStyle = P[4]; disco(k, R * .12, 0, R * .28);
}
function bAgua(k, S) {
  const { R, t, P } = S;
  cap(k, P, 1, g => disco(k, 0, 0, R + g), OUT); k.fillStyle = P[2]; disco(k, -R * .05, -R * .05, R * .82);
  k.strokeStyle = P[3]; k.lineWidth = max(4, R * .1); k.lineCap = 'butt';
  for (let i = 0; i < 2; i++) { const a0 = t * (4 + i * 2) * (i ? -1 : 1); k.beginPath(); k.arc(0, 0, R * (.58 - i * .24), a0, a0 + 2.1); k.stroke(); }
  k.fillStyle = P[4]; elip(k, -R * .38, -R * .4, R * .22, R * .12, -.7); disco(k, -R * .1, -R * .6, R * .07);
  for (let i = 0; i < 3; i++) { const a = t * 5 + i * TAU / 3, x = cos(a) * R * 1.3, y = sin(a) * R * 1.3; k.fillStyle = P[0]; disco(k, x, y, R * .13 + 3); k.fillStyle = P[3]; disco(k, x, y, R * .13); }
}
function bElet(k, S) {
  const { R, t, P } = S, sd = Math.floor(t * 16), n = 6, w = max(6, R * .2), arcs = [];
  for (let i = 0; i < n; i++) { const a = hs(sd, i + S.id) * TAU, r1 = R * (1.6 + .7 * hs(sd + 3, i)); const pts = [[cos(a) * R * .5, sin(a) * R * .5]]; for (let j = 1; j <= 4; j++) { const u = j / 4, aa = a + (hs(sd + j, i * 3) - .5) * .9; pts.push([cos(aa) * lerp(R * .5, r1, u), sin(aa) * lerp(R * .5, r1, u)]); } arcs.push(pts); }
  for (const [cor, ww] of [[P[0], w + 6], [P[2], w], [P[3], w * .45]]) for (const pts of arcs) traco(k, pts, ww, cor);
  cap(k, P, 2, g => disco(k, 0, 0, R * .8 + g), OUT); k.fillStyle = P[3]; disco(k, 0, 0, R * .56); k.fillStyle = P[4]; disco(k, 0, 0, R * .32);
}
function bPlanta(k, S) {
  const { R, t, P } = S;
  cap(k, P, 1, g => disco(k, 0, 0, R * .9 + g), OUT); k.fillStyle = P[2]; disco(k, -R * .06, -R * .06, R * .75); k.fillStyle = P[3]; disco(k, -R * .14, -R * .16, R * .44); k.fillStyle = P[4]; disco(k, -R * .24, -R * .26, R * .14);
  for (let i = 0; i < 5; i++) { const a = t * 4 + i * TAU / 5, x = cos(a) * R * 1.05, y = sin(a) * R * 1.05; cap(k, P, 2, g => folha(k, x, y, a + PI / 2 + sin(t * 6 + i) * .4, R * .5 + g, R * .4 + g * 2), 3); }
}
function bGelo(k, S) {
  const { R, t, P } = S;
  for (let i = 0; i < 6; i++) { const a = t * 1.2 + i * TAU / 6, x = cos(a) * R * .55, y = sin(a) * R * .55; k.fillStyle = P[0]; losango(k, x, y, a, R * .72 + OUT, R * .26 + OUT); k.fillStyle = P[3]; losango(k, x, y, a, R * .72, R * .26); k.fillStyle = P[4]; losango(k, x - cos(a) * 2, y - sin(a) * 2, a, R * .4, R * .1); }
  cap(k, P, 2, g => disco(k, 0, 0, R * .55 + g), OUT); k.fillStyle = P[3]; disco(k, 0, 0, R * .36); k.fillStyle = P[4]; disco(k, -R * .06, -R * .06, R * .18);
}
function bPedra(k, S) {
  const { R, t, P, id } = S;
  for (let i = 0; i < 4; i++) { const a = t * 3 + i * PI / 2, x = cos(a) * R * 1.0, y = sin(a) * R * .85, s = R * (.3 + .08 * hs(id, i)); k.fillStyle = P[0]; rocha(k, x, y, t * 2 + i, s, id + i, OUT); k.fillStyle = P[1]; rocha(k, x, y, t * 2 + i, s, id + i, 0); k.fillStyle = P[2]; rocha(k, x - s * .12, y - s * .12, t * 2 + i, s * .7, id + i, 0); }
  const s = R * .68; k.fillStyle = P[0]; rocha(k, 0, 0, t * 1.4, s, id, OUT); k.fillStyle = P[1]; rocha(k, 0, 0, t * 1.4, s, id, 0); k.fillStyle = P[2]; rocha(k, -s * .12, -s * .12, t * 1.4, s * .75, id, 0); k.fillStyle = P[3]; rocha(k, -s * .24, -s * .24, t * 1.4, s * .36, id, 0);
}
function bTerra(k, S) {
  const { R, t, P, id } = S;
  cap(k, P, 1, g => disco(k, 0, 0, R * .85 + g), OUT); k.fillStyle = P[2]; disco(k, -R * .08, -R * .1, R * .66);
  k.strokeStyle = P[3]; k.lineWidth = max(4, R * .08); k.lineCap = 'butt'; for (let i = 0; i < 3; i++) { const a = i * 2.1 + t * 1.2; k.beginPath(); k.moveTo(cos(a) * R * .15, sin(a) * R * .15); k.lineTo(cos(a + .3) * R * .5, sin(a + .3) * R * .5); k.lineTo(cos(a - .1) * R * .75, sin(a - .1) * R * .75); k.stroke(); }
  for (let i = 0; i < 4; i++) { const a = -t * 2.6 + i * PI / 2, x = cos(a) * R * 1.1, y = sin(a) * R * .95, s = R * .24; k.fillStyle = P[0]; rocha(k, x, y, t + i, s, id + i, OUT); k.fillStyle = P[1]; rocha(k, x, y, t + i, s, id + i, 0); k.fillStyle = P[2]; rocha(k, x - 2, y - 2, t + i, s * .6, id + i, 0); }
}
function bPsi(k, S) {
  const { R, t, P } = S, w = max(5, R * .13);
  cap(k, P, 2, g => disco(k, 0, 0, R * .7 + g), OUT); k.fillStyle = P[3]; disco(k, -R * .06, -R * .06, R * .45); k.fillStyle = P[4]; disco(k, -R * .12, -R * .12, R * .2);
  for (let i = 0; i < 3; i++) { k.strokeStyle = P[0]; k.lineWidth = w + OUT * 2; k.beginPath(); k.ellipse(0, 0, R * 1.3, R * .5, t * 3 + i * PI / 3, 0, TAU); k.stroke(); }
  for (let i = 0; i < 3; i++) { k.strokeStyle = i % 2 ? P[3] : P[2]; k.lineWidth = w; k.beginPath(); k.ellipse(0, 0, R * 1.3, R * .5, t * 3 + i * PI / 3, 0, TAU); k.stroke(); }
}
function bFant(k, S) {
  const { R, t, P } = S, n = 8; k.fillStyle = P[0];
  for (let i = 0; i < n; i++) { const a = t * 2 + i * TAU / n, s = R * .3 * (1 + .3 * sin(t * 7 + i)); disco(k, cos(a) * R * .82, sin(a) * R * .82, s + OUT); } disco(k, 0, 0, R * .95 + OUT);
  k.fillStyle = P[2]; for (let i = 0; i < n; i++) { const a = t * 2 + i * TAU / n, s = R * .3 * (1 + .3 * sin(t * 7 + i)); disco(k, cos(a) * R * .82, sin(a) * R * .82, s); } disco(k, 0, 0, R * .95);
  k.fillStyle = P[1]; disco(k, 0, 0, R * .82); k.fillStyle = P[0]; disco(k, 0, 0, R * .66);
  k.strokeStyle = P[3]; k.lineWidth = max(4, R * .08); k.lineCap = 'butt'; k.beginPath(); k.arc(0, 0, R * .5, PI * 1.05, PI * 1.6); k.stroke(); k.fillStyle = P[4]; disco(k, -R * .32, -R * .36, R * .08);
}
function bDark(k, S) {
  const { R, t, P } = S;
  k.fillStyle = P[0]; estrela(k, 0, 0, 10, R * 1.3 + OUT, R * .78 + OUT, t * 2); k.fillStyle = P[2]; estrela(k, 0, 0, 10, R * 1.3, R * .78, t * 2);
  k.fillStyle = P[1]; disco(k, 0, 0, R * .78); k.fillStyle = P[0]; disco(k, 0, 0, R * .58); k.fillStyle = P[4]; elip(k, R * .1, 0, R * .26, R * .09, 0); k.fillStyle = P[3]; disco(k, -R * .3, -R * .32, R * .08);
}
function bFada(k, S) {
  const { R, t, P } = S;
  k.fillStyle = P[0]; estrela(k, 0, 0, 4, R * 1.5 + OUT, R * .38 + OUT, t * 1.6); k.fillStyle = P[3]; estrela(k, 0, 0, 4, R * 1.5, R * .38, t * 1.6);
  cap(k, P, 2, g => disco(k, 0, 0, R * .8 + g), OUT); k.fillStyle = P[3]; disco(k, -R * .06, -R * .06, R * .52); k.fillStyle = P[4]; disco(k, -R * .12, -R * .12, R * .26);
  for (let i = 0; i < 3; i++) { const a = -t * 3 + i * TAU / 3; k.fillStyle = P[0]; estrela(k, cos(a) * R * 1.2, sin(a) * R * 1.2, 4, R * .28 + 3, R * .08 + 2, t * 4); k.fillStyle = P[4]; estrela(k, cos(a) * R * 1.2, sin(a) * R * 1.2, 4, R * .28, R * .08, t * 4); }
}
function bVeneno(k, S) {
  const { R, t, P } = S, n = 6, lb = []; for (let i = 0; i < n; i++) { const a = i * TAU / n + sin(t * 3 + i) * .4; lb.push([cos(a) * R * .45, sin(a) * R * .45, R * (.5 + .1 * sin(t * 8 + i * 2))]); }
  k.fillStyle = P[0]; for (const [x, y, s] of lb) disco(k, x, y, s + OUT); k.fillStyle = P[2]; for (const [x, y, s] of lb) disco(k, x, y, s); k.fillStyle = P[1]; for (const [x, y, s] of lb) disco(k, x + 2, y + 3, s * .7);
  k.fillStyle = P[3]; for (const [x, y, s] of lb) disco(k, x - s * .25, y - s * .3, s * .3); k.fillStyle = P[4]; disco(k, -R * .3, -R * .35, R * .1);
  for (let i = 0; i < 3; i++) { const a = t * 2.2 + i * 2.1, x = cos(a) * R * 1.05, y = sin(a) * R * .9 - R * .1; k.fillStyle = P[0]; disco(k, x, y, R * .15 + 3); k.fillStyle = P[3]; disco(k, x, y, R * .15); k.fillStyle = P[1]; disco(k, x, y, R * .08); }
}
function bAco(k, S) {
  const { R, t, P } = S, pts = []; for (let i = 0; i < 8; i++) { const a = t * 1.5 + i * TAU / 8; pts.push([cos(a) * R * .9, sin(a) * R * .9]); }
  k.fillStyle = P[0]; estrela(k, 0, 0, 8, R * .9 + OUT, R * .9 + OUT, t * 1.5 + PI / 8); k.fillStyle = P[1]; poli(k, pts);
  k.fillStyle = P[2]; poli(k, pts.map(p => [p[0] * .72 - R * .08, p[1] * .72 - R * .08])); k.fillStyle = P[3]; poli(k, pts.map(p => [p[0] * .34 - R * .22, p[1] * .34 - R * .24]));
  k.fillStyle = P[4]; estrela(k, -R * .2 + cos(t * 4) * R * .22, -R * .22 + sin(t * 4) * R * .22, 4, R * .2, R * .04, 0);
}
function bLuta(k, S) {
  const { R, t, P } = S; k.fillStyle = P[0]; estrela(k, 0, 0, 10, R * 1.35 + OUT, R * .82 + OUT, t * 4); k.fillStyle = P[2]; estrela(k, 0, 0, 10, R * 1.35, R * .82, t * 4);
  cap(k, P, 1, g => disco(k, 0, 0, R * .9 + g), OUT); k.fillStyle = P[2]; disco(k, -R * .05, -R * .05, R * .72); k.fillStyle = P[3]; disco(k, -R * .08, -R * .08, R * .5); k.fillStyle = P[4]; disco(k, -R * .1, -R * .1, R * .26);
}
function bVoo(k, S) {
  const { R, t, P } = S; k.fillStyle = P[0]; crescente(k, 0, 0, R, OUT, 0); k.fillStyle = P[2]; crescente(k, 0, 0, R, 0, 0); k.fillStyle = P[3]; crescente(k, R * .02, 0, R * .78, 0, 0); k.fillStyle = P[4]; crescente(k, R * .08, 0, R * .5, -2, 0);
}
function bInseto(k, S) {
  const { R, t, P } = S; cap(k, P, 1, g => disco(k, 0, 0, R * .62 + g), OUT); k.fillStyle = P[2]; disco(k, -R * .06, -R * .06, R * .5); k.fillStyle = P[3]; disco(k, -R * .12, -R * .12, R * .26);
  for (let i = 0; i < 7; i++) { const a = t * (2.5 + i * .3) + i * 1.3, d = R * (.95 + .18 * sin(t * 5 + i)), x = cos(a) * d, y = sin(a) * d, ro = a + PI / 2;
    k.fillStyle = P[0]; elip(k, x, y, R * .2 + 3, R * .11 + 3, ro); elip(k, x + cos(ro) * 0, y - R * .12, R * .12 + 3, R * .09 + 3, ro); k.fillStyle = P[4]; elip(k, x, y - R * .13, R * .11, R * .08, ro); k.fillStyle = P[2]; elip(k, x, y, R * .2, R * .11, ro); k.fillStyle = P[0]; disco(k, x + cos(ro) * R * .1, y + sin(ro) * R * .1, R * .05); }
}
function bNormal(k, S) {
  const { R, t, P } = S; k.fillStyle = P[0]; estrela(k, 0, 0, 5, R * 1.25 + OUT, R * .56 + OUT, t * 2.4); k.fillStyle = P[2]; estrela(k, 0, 0, 5, R * 1.25, R * .56, t * 2.4);
  k.fillStyle = P[3]; estrela(k, 0, 0, 5, R * .9, R * .4, t * 2.4); k.fillStyle = P[4]; estrela(k, 0, 0, 5, R * .5, R * .24, t * 2.4);
}

// ---------------------------------------------------------------- RASTROS e partículas de viagem por tipo
const TR = {
  FIRE: S => { pt({ k: 'chama', x: S.bx + rr(-.3, .3) * S.R, y: S.by + rr(-.3, .3) * S.R, vx: rr(-30, 30), vy: rr(-60, -170), g: -120, d: rr(.35, .65), s: S.R * rr(.3, .5), P: S.P }); if (rnd() < .5) pt({ k: 'q', x: S.bx, y: S.by, vx: rr(-60, 60), vy: rr(-120, -40), g: 300, d: rr(.5, .9), s: rr(6, 10), P: S.P, ci: pick([3, 4]) }); if (rnd() < .3) pt({ k: 'fum', x: S.bx, y: S.by - S.R * .4, vx: rr(-20, 20), vy: -rr(50, 100), d: rr(.7, 1), s: S.R * .35, P: PAL.FUM, ci: 1 }); },
  WATER: S => { pt({ k: 'gota', x: S.bx + rr(-.5, .5) * S.R, y: S.by + rr(-.5, .5) * S.R, vx: rr(-40, 40), vy: rr(-80, 20), g: 900, d: rr(.4, .7), s: S.R * rr(.12, .22), P: S.P, ci: pick([2, 3]) }); if (rnd() < .3) pt({ k: 'bolha', x: S.bx, y: S.by, vx: rr(-30, 30), vy: -rr(30, 70), d: rr(.5, .8), s: S.R * rr(.12, .2), P: S.P }); },
  ELECTRIC: S => { pt({ k: 'raio', x: S.bx + rr(-.4, .4) * S.R, y: S.by + rr(-.4, .4) * S.R, d: rr(.1, .2), s: S.R * rr(.3, .55), rot: rr(0, TAU), P: S.P, ci: pick([3, 4]) }); if (rnd() < .6) pt({ k: 'faisca', x: S.bx, y: S.by, vx: rr(-120, 120), vy: rr(-120, 120), d: .18, s: rr(10, 22), P: S.P, ci: 4 }); },
  GRASS: S => { pt({ k: 'folha', x: S.bx + rr(-.5, .5) * S.R, y: S.by + rr(-.5, .5) * S.R, vx: rr(-60, 60), vy: rr(-50, 50), g: 160, d: rr(.5, .9), s: S.R * rr(.2, .32), rot: rr(0, TAU), vr: rr(-9, 9), P: S.P, ci: pick([1, 2, 3]) }); },
  ICE: S => { pt({ k: 'estrela', x: S.bx + rr(-.6, .6) * S.R, y: S.by + rr(-.6, .6) * S.R, vx: rr(-30, 30), vy: rr(10, 60), d: rr(.35, .6), s: S.R * rr(.15, .28), rot: rr(0, 1), vr: 3, P: S.P, ci: pick([3, 4]) }); if (rnd() < .4) pt({ k: 'cristal', x: S.bx, y: S.by, vx: rr(-60, 60), vy: rr(0, 80), g: 400, d: .5, s: S.R * .18, rot: rr(0, TAU), vr: rr(-8, 8), P: S.P, ci: 3 }); },
  ROCK: S => { pt({ k: 'pedra', x: S.bx + rr(-.5, .5) * S.R, y: S.by + rr(-.3, .5) * S.R, vx: rr(-60, 60), vy: rr(-80, -10), g: 900, d: rr(.5, .8), s: S.R * rr(.1, .2), vs: hs(rnd() * 99), rot: rr(0, 6), vr: rr(-9, 9), P: S.P, ci: pick([1, 2]) }); if (rnd() < .5) pt({ k: 'fum', x: S.bx, y: S.by + S.R * .2, vx: rr(-30, 30), vy: -rr(10, 40), d: rr(.5, .8), s: S.R * .3, P: PAL.POEIRA, ci: 2 }); },
  GROUND: S => TR.ROCK(S),
  PSYCHIC: S => { if (rnd() < .22) fx({ k: 'anelA', x: S.x, y: S.y, rx0: S.R * .2, ry0: S.R * 1.1, rx1: S.R * .5, ry1: S.R * 1.5, rot: S.ang, d: .3, P: S.P, ci: 3, w: S.R * .16 }); pt({ k: 'estrela', x: S.bx + rr(-.6, .6) * S.R, y: S.by + rr(-.7, .7) * S.R, vx: rr(-20, 20), vy: rr(-60, -10), d: rr(.4, .7), s: S.R * rr(.14, .25), vr: 4, P: S.P, ci: pick([3, 4]) }); },
  GHOST: S => { pt({ k: 'fum', x: S.bx + rr(-.5, .5) * S.R, y: S.by + rr(-.5, .5) * S.R, vx: rr(-25, 25), vy: -rr(20, 70), d: rr(.5, .8), s: S.R * rr(.2, .32), P: S.P, ci: pick([1, 2]) }); if (rnd() < .08) pt({ k: 'olho', x: S.bx, y: S.by, d: .35, s: S.R * .2, P: S.P, ci: 4 }); },
  DRAGON: S => { TR.FIRE({ ...S, P: S.P }); if (rnd() < .5) pt({ k: 'faisca', x: S.bx, y: S.by, vx: rr(-80, 80), vy: rr(-80, 80), d: .22, s: rr(12, 26), P: S.P, ci: 4 }); },
  DARK: S => { pt({ k: 'caco', x: S.bx + rr(-.5, .5) * S.R, y: S.by + rr(-.5, .5) * S.R, vx: rr(-80, 80), vy: rr(-80, 80), g: 200, d: rr(.4, .7), s: S.R * rr(.12, .22), rot: rr(0, TAU), vr: rr(-10, 10), P: S.P, ci: pick([1, 2]) }); if (rnd() < .5) pt({ k: 'fum', x: S.bx, y: S.by, vx: rr(-20, 20), vy: -rr(10, 50), d: rr(.6, .9), s: S.R * .35, P: S.P, ci: 1 }); },
  FAIRY: S => { pt({ k: 'estrela', x: S.bx + rr(-.6, .6) * S.R, y: S.by + rr(-.6, .6) * S.R, vx: rr(-30, 30), vy: rr(-30, 40), g: 120, d: rr(.4, .8), s: S.R * rr(.15, .3), vr: rr(-4, 4), P: S.P, ci: pick([3, 4, 2]) }); },
  POISON: S => { pt({ k: 'gota', x: S.bx + rr(-.5, .5) * S.R, y: S.by + rr(-.2, .5) * S.R, vx: rr(-30, 30), vy: rr(0, 60), g: 800, d: rr(.4, .7), s: S.R * rr(.14, .24), P: S.P, ci: pick([2, 3]) }); if (rnd() < .35) pt({ k: 'bolha', x: S.bx, y: S.by, vx: rr(-20, 20), vy: -rr(20, 60), d: rr(.5, .9), s: S.R * rr(.12, .2), P: S.P }); },
  STEEL: S => { pt({ k: 'faisca', x: S.bx + rr(-.4, .4) * S.R, y: S.by + rr(-.4, .4) * S.R, vx: S.vbx * rr(.1, .4) + rr(-100, 100), vy: S.vby * rr(.1, .4) + rr(-100, 100), g: 500, d: rr(.2, .35), s: rr(14, 28), P: S.P, ci: pick([3, 4]) }); },
  FIGHTING: S => { pt({ k: 'linha', x: S.bx + rr(-.7, .7) * S.R * -S.uy, y: S.by + rr(-.7, .7) * S.R * S.ux, a: S.ang, s: S.R * rr(.8, 1.6), d: rr(.18, .3), P: S.P, ci: pick([2, 3]) }); if (rnd() < .5) pt({ k: 'fum', x: S.bx, y: S.by + S.R * .3, vx: rr(-30, 30), vy: -rr(0, 30), d: .6, s: S.R * .3, P: PAL.POEIRA, ci: 2 }); },
  FLYING: S => { pt({ k: 'linha', x: S.bx + rr(-.9, .9) * S.R * -S.uy, y: S.by + rr(-.9, .9) * S.R * S.ux, a: S.ang, s: S.R * rr(1, 2), d: rr(.2, .35), P: S.P, ci: pick([3, 4]) }); if (rnd() < .12) pt({ k: 'pena', x: S.bx, y: S.by, vx: rr(-40, 40), vy: rr(-30, 30), g: 40, d: rr(.6, 1), s: S.R * .3, rot: rr(0, TAU), vr: rr(-4, 4), P: S.P, ci: 4 }); },
  BUG: S => { pt({ k: 'q', x: S.bx + rr(-.7, .7) * S.R, y: S.by + rr(-.7, .7) * S.R, vx: rr(-70, 70), vy: rr(-70, 70), d: rr(.3, .6), s: rr(6, 10), P: S.P, ci: pick([1, 2, 3]) }); },
  NORMAL: S => { pt({ k: 'linha', x: S.bx + rr(-.8, .8) * S.R * -S.uy, y: S.by + rr(-.8, .8) * S.R * S.ux, a: S.ang, s: S.R * rr(.8, 1.5), d: rr(.18, .3), P: S.P, ci: pick([3, 4]) }); if (rnd() < .3) pt({ k: 'estrela', x: S.bx, y: S.by, vx: rr(-30, 30), vy: rr(-30, 30), d: .4, s: S.R * .2, vr: 4, P: S.P, ci: 4 }); },
};
const TAXA = { FIRE: 46, WATER: 36, ELECTRIC: 46, GRASS: 26, ICE: 38, ROCK: 26, GROUND: 26, PSYCHIC: 34, GHOST: 20, DRAGON: 50, DARK: 36, FAIRY: 38, POISON: 36, STEEL: 50, FIGHTING: 40, FLYING: 42, BUG: 40, NORMAL: 36 };
const FITA = { FIRE: .78, WATER: .62, GHOST: .5, DRAGON: .75, DARK: .45, FIGHTING: .35, ELECTRIC: .3 };
const CORPO = { FIRE: bFogo, WATER: bAgua, ELECTRIC: bElet, GRASS: bPlanta, ICE: bGelo, ROCK: bPedra, GROUND: bTerra, PSYCHIC: bPsi, GHOST: bFant, DRAGON: bFogo, DARK: bDark, FAIRY: bFada, POISON: bVeneno, STEEL: bAco, FIGHTING: bLuta, FLYING: bVoo, BUG: bInseto, NORMAL: bNormal };
const ORIENT = new Set([bFogo, bVoo]);   // corpos com frente/trás (os outros são esferas)

// ---------------------------------------------------------------- partículas: movimento e desenho
function updPt(dt) {
  for (let i = PT.length - 1; i >= 0; i--) {
    const p = PT[i]; p.t += dt; if (p.t >= p.d) { PT.splice(i, 1); continue; } if (p.t < 0) continue;
    if (p.seg) { const f = p.seg, dx = f.x - p.x, dy = (f.y - f.raio * .6) - p.y, dd = hyp(dx, dy) || 1, sp = min(1100, 280 + p.t * 1800); p.vx = dx / dd * sp; p.vy = dy / dd * sp; if (dd < f.raio * .7) { PT.splice(i, 1); continue; } }
    p.vy += p.g * dt; if (p.dr) { const f = 1 - p.dr * dt; p.vx *= f; p.vy *= f; } p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    if (p.gy != null && p.y >= p.gy && p.vy > 0) { p.y = p.gy; if (abs(p.vy) > 170 && !p.qk) { p.vy *= -.32; p.vx *= .55; p.vr *= .5; p.qk = 1; } else { p.vy = 0; p.vx = 0; p.vr = 0; p.g = 0; } }
  }
}
function drawPt(k, p) {
  const u = p.t / p.d, P = p.P || PAL.NORMAL, o = 3; let s = p.s; if (u > .72) s *= 1 - (u - .72) / .28; if (s < 2) return;
  const x = p.x, y = p.y, ci = ci1(p.ci);
  switch (p.k) {
    case 'q': { const q = max(G, Math.round(s / G) * G); k.fillStyle = P[0]; k.fillRect(x - q / 2 - 3, y - q / 2 - 3, q + 6, q + 6); k.fillStyle = P[ci]; k.fillRect(x - q / 2, y - q / 2, q, q); break; }
    case 'gota': { const a = atan(p.vy, p.vx); k.fillStyle = P[0]; gota(k, x, y, a, s * 1.9 + o, s * .6 + o); k.fillStyle = P[ci]; gota(k, x, y, a, s * 1.9, s * .6); k.fillStyle = P[4]; gota(k, x - cos(a) * s * .1, y - sin(a) * s * .15, a, s * .7, s * .2); break; }
    case 'chama': { const a = -PI / 2 + sin(p.t * 17 + p.x) * .25, c = u < .22 ? 4 : u < .45 ? 3 : u < .7 ? 2 : 1; k.fillStyle = P[0]; gota(k, x, y, a, s * 2.1 + o, s * .62 + o); k.fillStyle = P[c]; gota(k, x, y, a, s * 2.1, s * .62); if (u < .6) { k.fillStyle = P[min(4, c + 1)]; gota(k, x, y, a, s * 1.1, s * .3); } break; }
    case 'fum': { const r = p.s * (.45 + u * 1.1), rem = u < .3 ? 0 : (u - .3) / .7; if (rem <= 0) { k.fillStyle = P[ci]; disco(k, x, y, r); } else { k.fillStyle = P[ci]; ditEl(k, x, y, r, r, rem, p.vs || 0); } break; }
    case 'folha': { const L = s * 1.1; k.fillStyle = P[0]; folha(k, x, y, p.rot, L + o, L * .62 + o); k.fillStyle = P[ci]; folha(k, x, y, p.rot, L, L * .62); k.fillStyle = P[min(4, ci + 1)]; folha(k, x - cos(p.rot) * 1, y - sin(p.rot) * 1, p.rot, L * .6, L * .2); break; }
    case 'cristal': { k.fillStyle = P[0]; losango(k, x, y, p.rot, s * 1.3 + o, s * .5 + o); k.fillStyle = P[ci]; losango(k, x, y, p.rot, s * 1.3, s * .5); k.fillStyle = P[4]; losango(k, x, y, p.rot, s * .6, s * .14); break; }
    case 'estrela': { k.fillStyle = P[0]; estrela(k, x, y, 4, s + o, s * .28 + o, p.rot); k.fillStyle = P[ci]; estrela(k, x, y, 4, s, s * .28, p.rot); break; }
    case 'bolha': { k.fillStyle = P[0]; disco(k, x, y, s + o); k.fillStyle = P[2]; disco(k, x, y, s); k.fillStyle = P[1]; disco(k, x + s * .15, y + s * .2, s * .65); k.fillStyle = P[4]; disco(k, x - s * .3, y - s * .35, s * .22); break; }
    case 'pedra': { k.fillStyle = P[0]; rocha(k, x, y, p.rot, s, p.vs * 99, o); k.fillStyle = P[ci]; rocha(k, x, y, p.rot, s, p.vs * 99, 0); k.fillStyle = P[min(4, ci + 1)]; rocha(k, x - s * .15, y - s * .15, p.rot, s * .55, p.vs * 99, 0); break; }
    case 'raio': { const n = 3, pts = [[x, y]]; let px = x, py = y; for (let i = 0; i < n; i++) { const a = p.rot + (hs(p.t * 30 | 0, i + p.x) - .5) * 2.2; px += cos(a) * s * .5; py += sin(a) * s * .5; pts.push([px, py]); } traco(k, pts, 8, P[0]); traco(k, pts, 4, P[ci]); break; }
    case 'caco': { k.fillStyle = P[0]; losango(k, x, y, p.rot, s * 1.5 + o, s * .55 + o); k.fillStyle = P[ci]; losango(k, x, y, p.rot, s * 1.5, s * .55); break; }
    case 'faisca': { const a = atan(p.vy, p.vx), len = s; k.strokeStyle = P[0]; k.lineWidth = 9; k.lineCap = 'butt'; k.beginPath(); k.moveTo(x, y); k.lineTo(x - cos(a) * len, y - sin(a) * len); k.stroke(); k.strokeStyle = P[ci]; k.lineWidth = 4; k.stroke(); break; }
    case 'linha': { const len = s; k.strokeStyle = P[0]; k.lineWidth = 9; k.lineCap = 'butt'; k.beginPath(); k.moveTo(x, y); k.lineTo(x - cos(p.a) * len, y - sin(p.a) * len); k.stroke(); k.strokeStyle = P[ci]; k.lineWidth = 4; k.stroke(); break; }
    case 'olho': { k.fillStyle = P[4]; for (const sg of [-1, 1]) { elip(k, x + sg * s * .8, y, s * .45, s * .7, sg * .35); } k.fillStyle = P[0]; for (const sg of [-1, 1]) disco(k, x + sg * s * .8, y, s * .22); break; }
    case 'pena': { k.fillStyle = P[0]; folha(k, x, y, p.rot, s * 1.2 + o, s * .45 + o); k.fillStyle = P[ci]; folha(k, x, y, p.rot, s * 1.2, s * .45); k.fillStyle = P[2]; folha(k, x, y, p.rot, s * .8, s * .12); break; }
    case 'orbe': { k.fillStyle = P[0]; disco(k, x, y, s + o); k.fillStyle = P[ci]; disco(k, x, y, s); k.fillStyle = P[4]; disco(k, x - s * .25, y - s * .25, s * .35); break; }
    case 'nota': { k.fillStyle = P[0]; disco(k, x, y, s * .5 + o); k.fillRect(x + s * .4 - 2, y - s * 1.7 - 2, 8, s * 1.7 + 4); k.fillStyle = P[ci]; disco(k, x, y, s * .5); k.fillRect(x + s * .4, y - s * 1.7, 4, s * 1.7); k.fillRect(x + s * .4, y - s * 1.7, s * .7, 8); break; }
  }
}
const atan = Math.atan2;

// ---------------------------------------------------------------- FX (formas animadas no tempo)
function bolha(I, o) {   // explosão em lobos: contorno único + camadas que encolhem (miolo quente some primeiro)
  const n = o.n || 8, lobes = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd() * .6, d = .25 + rnd() * .5, s = .36 + rnd() * .3; lobes.push([cos(a) * d, sin(a) * d * (o.ach || .85), s]); } lobes.push([0, 0, .62]);
  fx({ k: 'bolha', x: o.x ?? I.x, y: o.y ?? I.y, R: o.R, d: o.d || .5, lobes, P: o.P || I.P, dl: o.dl || 0, sol: o.sol });
}
function anel(I, o) { fx({ k: 'anel', L: 'chao', x: o.x ?? I.x, y: o.y ?? I.gy, R: o.R, d: o.d || .45, P: o.P || I.P, ci: o.ci ?? 3, w: o.w || I.R * .15, dl: o.dl || 0, ach: o.ach || .42 }); }
function jorro(n, o) {
  for (let i = 0; i < n; i++) {
    const a = (o.a0 ?? 0) + rnd() * ((o.a1 ?? TAU) - (o.a0 ?? 0)), v = lerp(o.v0, o.v1, rnd()), r = (o.r || 0) * rnd();
    pt({ k: o.k, x: o.x + cos(a) * r, y: o.y + sin(a) * r * .8, vx: cos(a) * v, vy: sin(a) * v * (o.vy ?? 1), g: o.g ?? 900, dr: o.dr, d: lerp(o.d0 ?? .6, o.d1 ?? 1, rnd()), s: lerp(o.s0, o.s1 ?? o.s0, rnd()), P: o.P, ci: o.ci ?? 2, gy: o.gy != null ? o.gy + rr(-.3, .3) * (o.gyv ?? 20) : null, rot: rnd() * TAU, vr: rr(-10, 10), vs: rnd(), seg: o.seg, dl: o.dl ? o.dl * rnd() : 0 });
  }
}
function mancha(I, o) { fx({ k: 'mancha', L: 'chao', x: o.x ?? I.x, y: o.y ?? I.gy, rx: o.rx, ry: o.ry ?? o.rx * .38, d: o.d || 2, P: o.P || I.P, ci: o.ci ?? 1, dl: o.dl || 0 }); }
function emissor(o) { fx(Object.assign({ k: 'emit', ac: 0 }, o)); }

function drawFx(k, f, camada) {
  const u = f.t / f.d; if (f.t < 0 || u > 1 || (f.L !== camada)) return; const P = f.P;
  switch (f.k) {
    case 'bolha': {
      const sz = u < .4 ? e3(u / .4) : 1 - (u - .4) * .55, R = f.R * sz, fj = [1, .82 - .3 * u, .6 - .62 * u, .36 - 1.1 * u];
      const dib = (ci, fac, off, g) => { k.fillStyle = P[ci]; for (const [lx, ly, ls] of f.lobes) disco(k, f.x + lx * R + off, f.y + ly * R + off, max(0, ls * R * fac + g)); };
      dib(0, 1, 0, OUT); dib(1, fj[0], 0, 0); for (let j = 1; j < 4; j++) if (fj[j] > .05) dib(j + 1, fj[j], -R * .05 * j, 0);
      break;
    }
    case 'luz': { const r = f.R * (1 - u * .5), c = u < .5 ? 4 : 3; k.fillStyle = P[0]; disco(k, f.x, f.y, r + OUT); k.fillStyle = P[3]; disco(k, f.x, f.y, r); k.fillStyle = P[c]; disco(k, f.x, f.y, r * .72); break; }
    case 'anel': { const rx = f.R * e3(u), w = f.w * (1 - u * .85); if (w < 2) break; k.lineJoin = 'round'; k.strokeStyle = P[0]; k.lineWidth = w + OUT * 2; k.beginPath(); k.ellipse(f.x, f.y, rx, rx * f.ach, 0, 0, TAU); k.stroke(); k.strokeStyle = P[f.ci]; k.lineWidth = w; k.stroke(); break; }
    case 'anelA': { const e = e3(u), w = f.w * (1 - u * .8); if (w < 2) break; const rx = lerp(f.rx0, f.rx1, e), ry = lerp(f.ry0, f.ry1, e); k.strokeStyle = P[0]; k.lineWidth = w + OUT * 2; k.beginPath(); k.ellipse(f.x, f.y, rx, ry, f.rot, 0, TAU); k.stroke(); k.strokeStyle = P[f.ci]; k.lineWidth = w; k.stroke(); break; }
    case 'mancha': { const rem = u < .3 ? 0 : (u - .3) / .7; k.fillStyle = P[f.ci]; ditEl(k, f.x, f.y, f.rx * (.6 + .4 * e3(u * 4)), f.ry * (.6 + .4 * e3(u * 4)), rem, 7); break; }
    case 'bolt': { const fl = ((f.t * 40) | 0) % 2, w = f.W * (u < .5 ? 1 : 1 - (u - .5) * 1.4) * (fl ? 1 : .8); if (w < 2) break; if (!f.pts) break; for (const r of f.ramos) tracoCam(k, P, r, w * .45); tracoCam(k, P, f.pts, w); break; }
    case 'raiosR': { const w = max(5, f.R * .12) * (1 - u * .7); for (const pts of f.arcs || []) tracoCam(k, P, pts, w); break; }
    case 'arcos': { const w = max(5, f.R * .08) * (1 - u * .5); for (const pts of f.arcs || []) tracoCam(k, P, pts, w); break; }
    case 'espinho': {
      const g = u < .2 ? e3(u / .2) : u < .65 ? 1 : 1 - (u - .65) / .35, h = f.h * g, w = f.w * (.7 + .3 * g), lean = f.lean * h;
      if (h < 3) break; const A = [f.x - w / 2, f.y], B = [f.x + w / 2, f.y], Tp = [f.x + lean, f.y - h], Bm = [f.x - w * .05 + lean * .1, f.y];
      k.fillStyle = P[0]; poli(k, [[A[0] - OUT, A[1] + OUT * .5], [B[0] + OUT, B[1] + OUT * .5], [Tp[0], Tp[1] - OUT * 1.6]]);
      k.fillStyle = P[f.ci]; poli(k, [A, B, Tp]); k.fillStyle = P[min(4, f.ci + 1)]; poli(k, [A, Bm, Tp]); k.fillStyle = P[4]; if (f.brilho) poli(k, [[A[0] + w * .12, A[1] - h * .1], [A[0] + w * .28, A[1] - h * .1], [Tp[0] - w * .08, Tp[1] + h * .22]]); break;
    }
    case 'estrelaF': { const e = e3(u * 1.4), c = u < .3 ? 4 : u < .6 ? 3 : 2; for (let i = 0; i < f.n; i++) { const a = f.rot + i / f.n * TAU, len = f.R * .7 * (.35 + .65 * e), r = f.R * (f.fino ? .06 : .22) * (1 - u * .7), bx = cos(a) * f.R * .25 * e, by = sin(a) * f.R * .22 * e;
      k.fillStyle = P[0]; gota(k, f.x + bx, f.y + by, a, len + OUT, r + OUT); k.fillStyle = P[1]; gota(k, f.x + bx, f.y + by, a, len, r); k.fillStyle = P[c]; gota(k, f.x + bx, f.y + by, a, len * .7, r * .55); } break; }
    case 'corte': { const e = e3(u * 2), w = f.R * .1 * (1 - u), len = f.R * 1.5 * e; if (w < 1.5) break; for (const a of f.angs) { k.fillStyle = P[0]; losango(k, f.x, f.y, a, len + OUT, w + OUT); k.fillStyle = P[3]; losango(k, f.x, f.y, a, len, w); k.fillStyle = P[4]; losango(k, f.x, f.y, a, len * .8, w * .4); } break; }
    case 'espiral': { const w = f.R * .12 * (1 - u * .8); if (w < 2) break; for (let i = 0; i < 3; i++) { const r = f.R * (.35 + .55 * e3(u)) + i * f.R * .13, a0 = f.rot + u * 5 + i * 2.1; k.lineCap = 'butt'; k.strokeStyle = P[0]; k.lineWidth = w + OUT * 2; k.beginPath(); k.arc(f.x, f.y, r, a0, a0 + 2.4); k.stroke(); k.strokeStyle = P[3]; k.lineWidth = w; k.stroke(); } break; }
    case 'lua': { const g = u < .3 ? e3(u / .3) : 1; const rem = u < .55 ? 0 : (u - .55) / .45; if (rem <= 0) { k.fillStyle = P[0]; crescente(k, f.x, f.y, f.R * g, OUT, f.rot); k.fillStyle = P[3]; crescente(k, f.x, f.y, f.R * g, 0, f.rot); k.fillStyle = P[4]; crescente(k, f.x, f.y, f.R * g * .7, -3, f.rot); } else { k.fillStyle = P[3]; ditEl(k, f.x, f.y, f.R * 1.1, f.R * 1.1, rem, 3); } break; }
    case 'coluna': {   // coluna de terra/pedra que sobe: prisma com topo irregular
      const g = u < .22 ? e3(u / .22) : u < .7 ? 1 : 1 - (u - .7) / .3, h = f.h * g, w = f.w; if (h < 3) break; const x = f.x, y = f.y, tp = y - h;
      k.fillStyle = P[0]; k.fillRect(x - w / 2 - OUT, tp - OUT, w + OUT * 2, h + OUT); k.fillStyle = P[1]; k.fillRect(x - w / 2, tp, w, h); k.fillStyle = P[2]; k.fillRect(x - w / 2, tp, w * .62, h); k.fillStyle = P[3]; k.fillRect(x - w / 2, tp, w * .22, h);
      k.fillStyle = P[2]; poli(k, [[x - w / 2, tp], [x + w / 2, tp], [x + w * .2, tp - w * .35], [x - w * .3, tp - w * .3]]); k.fillStyle = P[0]; k.fillRect(x - w / 2, tp - 2, w, 3); break;
    }
    case 'rach': { const e = e3(u * 2), rem = u < .5 ? 0 : (u - .5) / .5; k.lineCap = 'butt'; for (const pts of f.cam) { const n = max(2, Math.ceil(pts.length * e)); const seg = pts.slice(0, n); if (rem > 0 && hs(seg.length, f.x) < rem) continue; traco(k, seg, 8, P[0]); traco(k, seg, 4, P[f.ci]); } break; }
  }
}
function updFx(dt) {
  for (let i = FX.length - 1; i >= 0; i--) {
    const f = FX[i]; f.t += dt; if (f.t >= f.d) { FX.splice(i, 1); continue; } if (f.t < 0) continue;
    if (f.k === 'emit') { f.ac += dt * f.rate; while (f.ac >= 1) { f.ac -= 1; f.fn(f); } }
    else if (f.k === 'bolt') { const n = Math.floor(f.t / .045); if (n !== f.n) { f.n = n; geraBolt(f); } }
    else if (f.k === 'raiosR') { const n = Math.floor(f.t / .05); if (n !== f.n) { f.n = n; f.arcs = []; for (let j = 0; j < f.cnt; j++) { const a = j / f.cnt * TAU + rr(-.3, .3), r1 = f.R * rr(.7, 1.25); f.arcs.push(zz(f.x, f.y, f.x + cos(a) * r1, f.y + sin(a) * r1 * .9, 5, f.R * .22)); } } }
    else if (f.k === 'arcos') { const n = Math.floor(f.t / .06); if (n !== f.n) { f.n = n; f.arcs = []; const a0 = f.f; for (let j = 0; j < f.cnt; j++) { const a = rnd() * TAU, r0 = f.R * rr(.5, .9), a2 = a + rr(-.9, .9); f.arcs.push(zz(a0.x + cos(a) * r0, a0.y - a0.raio * .6 + sin(a) * r0, a0.x + cos(a2) * f.R * rr(.9, 1.3), a0.y - a0.raio * .6 + sin(a2) * f.R * rr(.9, 1.3), 4, f.R * .2)); } } }
  }
}
function geraBolt(f) {
  const L = hyp(f.x1 - f.x0, f.y1 - f.y0); f.pts = zz(f.x0, f.y0, f.x1, f.y1, max(5, Math.round(L / 34)), f.W * 1.7); f.ramos = [];
  const nb = f.ram ?? 3; for (let j = 0; j < nb; j++) { const i = 1 + ((rnd() * (f.pts.length - 3)) | 0), b = f.pts[i], a = atan(f.y1 - f.y0, f.x1 - f.x0) + (rnd() < .5 ? -1 : 1) * rr(.35, .95), l = min(L * rr(.1, .22), 230); f.ramos.push(zz(b[0], b[1], b[0] + cos(a) * l, b[1] + sin(a) * l, 4, f.W * .9)); }
}

// ---------------------------------------------------------------- IMPACTOS por tipo (I = contexto do impacto)
function mkI(x, y, gy, Ht, g, P, ang, peq, tipo) {
  const pw = g.pw || 0, st = g.cat === 'S'; let esc = st ? .4 : clamp(.45 + (pw - 30) / 100, .5, 1.3); if (peq) esc *= .55;
  return { x, y, gy, Ht, R: Ht * esc, P, ang, pw, q: peq ? .45 : (st ? .5 : 1), peq, st, g, tipo };
}
const R6 = (n, q) => Math.max(1, Math.round(n * q));
const IMP = {
  FIRE(I) { const { x, y, R, P, gy, q } = I;
    fx({ k: 'luz', x, y, R: R * .75, d: .12, P }); bolha(I, { R, d: .52, n: 9 }); bolha(I, { R: R * .58, d: .5, n: 6, dl: .1, x: x + rr(-.3, .3) * R, y: y - R * .5 });
    anel(I, { R: R * 1.7, d: .5, ci: 2, w: R * .16 }); fx({ k: 'estrelaF', x, y, R: R * 1.45, n: 7, rot: rnd() * TAU, d: .4, P });
    jorro(R6(14, q), { k: 'q', x, y, r: R * .3, v0: 150, v1: 460, g: 760, d0: .8, d1: 1.3, s0: 6, s1: 12, P, ci: [3, 4, 2] });
    jorro(R6(9, q), { k: 'chama', x, y, r: R * .5, v0: 60, v1: 220, a0: -PI, a1: 0, g: -160, d0: .5, d1: .9, s0: R * .16, s1: R * .3, P });
    jorro(R6(7, q), { k: 'fum', x, y: y - R * .2, r: R * .7, v0: 20, v1: 90, a0: -PI, a1: 0, g: -40, d0: .9, d1: 1.4, s0: R * .15, s1: R * .25, P: PAL.FUM, ci: [2, 3], dl: .25 });
    mancha(I, { rx: R * .9, d: 2.4, P: PAL.FUM, ci: 1 });
    emissor({ x, y: gy, rate: 18 * q, d: 1.2, fn: () => pt({ k: 'chama', x: x + rr(-.8, .8) * R * .8, y: gy + rr(-.2, .3) * R * .3, vx: rr(-15, 15), vy: -rr(30, 80), g: -60, d: rr(.35, .65), s: R * rr(.1, .2), P }) }); },
  WATER(I) { const { x, y, R, P, gy, q } = I;
    fx({ k: 'luz', x, y, R: R * .5, d: .09, P }); bolha(I, { R: R * .9, d: .4, n: 8, P: [P[0], P[2], P[3], P[4], P[4]] }); anel(I, { R: R * 1.8, d: .5, ci: 3, w: R * .15 }); anel(I, { R: R * 1.2, d: .45, ci: 4, w: R * .1, dl: .08 });
    jorro(R6(16, q), { k: 'gota', x, y, r: R * .4, v0: 260, v1: 620, a0: -PI * .95, a1: -PI * .05, g: 1500, d0: .7, d1: 1.1, s0: R * .06, s1: R * .12, P, ci: [2, 3, 3], gy, gyv: R * .5 });
    jorro(R6(8, q), { k: 'gota', x, y, r: R * .3, v0: 200, v1: 400, a0: 0, a1: TAU, g: 1200, d0: .6, d1: .9, s0: R * .05, s1: R * .09, P, ci: 3, gy });
    jorro(R6(6, q), { k: 'bolha', x, y, r: R * .6, v0: 20, v1: 100, a0: -PI, a1: 0, g: -50, d0: .7, d1: 1.2, s0: R * .08, s1: R * .14, P });
    mancha(I, { rx: R * .85, d: 1.7, P, ci: 1 }); mancha(I, { rx: R * .55, d: 1.4, P, ci: 2, y: gy - 2 }); },
  ELECTRIC(I) { const { x, y, R, P, gy, q } = I;
    fx({ k: 'luz', x, y, R: R * .8, d: .14, P }); fx({ k: 'raiosR', x, y, R: R * 1.3, cnt: 8, d: .38, P, arcs: [], n: -1 }); fx({ k: 'raiosR', x, y, R: R * .8, cnt: 5, d: .3, dl: .06, P, arcs: [], n: -1 });
    anel(I, { R: R * 1.6, d: .35, ci: 3, w: R * .1 });
    jorro(R6(16, q), { k: 'faisca', x, y, r: R * .3, v0: 300, v1: 800, g: 200, d0: .18, d1: .35, s0: 16, s1: 34, P, ci: [3, 4] });
    jorro(R6(5, q), { k: 'raio', x, y, r: R * .8, v0: 40, v1: 160, g: 0, d0: .2, d1: .45, s0: R * .3, s1: R * .5, P, ci: [3, 4] });
    mancha(I, { rx: R * .7, d: 2, P: PAL.FUM, ci: 1 });
    emissor({ x, y: gy, rate: 14 * q, d: 1.1, fn: () => pt({ k: 'raio', x: x + rr(-.8, .8) * R * .6, y: gy + rr(-.2, .2) * R * .2, d: rr(.12, .2), s: R * rr(.25, .4), rot: rr(-2.6, -.5), P, ci: pick([3, 4]) }) }); },
  GRASS(I) { const { x, y, R, P, gy, q } = I;
    bolha(I, { R: R * .85, d: .4, n: 8, P: [P[0], P[1], P[2], P[3], P[4]] }); anel(I, { R: R * 1.7, d: .45, ci: 2, w: R * .15 }); fx({ k: 'luz', x, y, R: R * .5, d: .1, P: [P[0], P[2], P[3], P[4], P[4]] });
    jorro(R6(22, q), { k: 'folha', x, y, r: R * .4, v0: 180, v1: 520, g: 260, dr: .8, d0: 1, d1: 1.8, s0: R * .12, s1: R * .22, P, ci: [1, 2, 3], gy, gyv: R * .5 });
    jorro(R6(7, q), { k: 'q', x, y, r: R * .4, v0: 100, v1: 300, g: 400, d0: .5, d1: .9, s0: 6, s1: 10, P, ci: [3, 4] }); },
  ICE(I) { const { x, y, R, P, gy, q } = I;
    fx({ k: 'luz', x, y, R: R * .7, d: .12, P }); bolha(I, { R: R * .8, d: .32, n: 8, P: [P[0], P[3], P[4], P[4], P[4]] }); anel(I, { R: R * 1.8, d: .5, ci: 3, w: R * .15 });
    for (let i = 0; i < R6(7, q) + 1; i++) { const a = -PI / 2 + (i / (R6(7, q)) - .5) * 2.6 + rr(-.1, .1); fx({ k: 'espinho', x: x + sin(a) * R * rr(.35, .9), y: gy + rr(-.1, .2) * R * .2, h: R * rr(.7, 1.3) * (1 - abs(a + PI / 2) * .25), w: R * rr(.26, .4), lean: sin(a) * .4, P, ci: 3, brilho: 1, d: rr(1, 1.5), dl: rr(0, .12) }); }
    jorro(R6(14, q), { k: 'cristal', x, y, r: R * .3, v0: 200, v1: 560, g: 800, d0: .7, d1: 1.1, s0: R * .09, s1: R * .16, P, ci: [3, 4, 2], gy });
    jorro(R6(8, q), { k: 'estrela', x, y, r: R * .6, v0: 40, v1: 200, a0: -PI, a1: 0, g: 60, d0: .6, d1: 1, s0: R * .08, s1: R * .14, P, ci: 4 }); mancha(I, { rx: R * .9, d: 1.8, P, ci: 3, y: gy }); },
  ROCK(I) { const { x, y, R, P, gy, q } = I;
    fx({ k: 'luz', x, y, R: R * .45, d: .08, P: PAL.POEIRA }); bolha(I, { R: R * .95, d: .55, n: 9, P: PAL.POEIRA }); anel(I, { R: R * 1.8, d: .5, ci: 2, w: R * .16, P: PAL.POEIRA });
    jorro(R6(9, q), { k: 'pedra', x, y, r: R * .3, v0: 220, v1: 640, g: 1300, d0: 1.2, d1: 1.9, s0: R * .12, s1: R * .22, P, ci: [1, 2], gy, gyv: R * .6 });
    jorro(R6(10, q), { k: 'q', x, y, r: R * .4, v0: 150, v1: 460, g: 900, d0: .7, d1: 1.1, s0: 6, s1: 10, P, ci: [2, 3], gy });
    jorro(R6(7, q), { k: 'fum', x, y: gy - R * .2, r: R * .9, v0: 15, v1: 80, a0: -PI, a1: 0, g: -20, d0: 1, d1: 1.5, s0: R * .14, s1: R * .2, P: PAL.POEIRA, ci: [2, 3] }); fx({ k: 'rach', L: 'chao', x, y: gy, cam: rachaduras(x, gy, R * 1.1, 5), d: 2, P: PAL.FUM, ci: 1 }); },
  GROUND(I) { const { x, y, R, P, gy, q } = I;
    fx({ k: 'luz', x, y, R: R * .45, d: .08, P: PAL.POEIRA }); bolha(I, { R: R * .95, d: .55, n: 9, P: PAL.POEIRA }); anel(I, { R: R * 1.8, d: .5, ci: 2, w: R * .16, P });
    for (let i = 0; i < R6(4, q); i++) fx({ k: 'coluna', L: 'frente', x: x + (i - 1.5) * R * .4, y: gy + rr(0, .2) * R * .3, h: R * rr(.5, 1), w: R * rr(.2, .3), P, d: rr(.7, 1), dl: i * .04 });
    jorro(R6(10, q), { k: 'pedra', x, y, r: R * .3, v0: 220, v1: 620, g: 1300, d0: 1.2, d1: 1.9, s0: R * .1, s1: R * .2, P, ci: [1, 2], gy, gyv: R * .6 });
    jorro(R6(8, q), { k: 'fum', x, y: gy - R * .2, r: R * .9, v0: 15, v1: 80, a0: -PI, a1: 0, g: -20, d0: 1, d1: 1.5, s0: R * .14, s1: R * .2, P: PAL.POEIRA, ci: [1, 2] }); fx({ k: 'rach', L: 'chao', x, y: gy, cam: rachaduras(x, gy, R * 1.3, 6), d: 2.2, P: PAL.FUM, ci: 1 }); },
  PSYCHIC(I) { const { x, y, R, P, gy, q } = I;
    fx({ k: 'luz', x, y, R: R * .5, d: .1, P });
    for (let i = 0; i < 3; i++) { fx({ k: 'anelA', x, y: y - i * R * .1, rx0: R * .3, ry0: R * .12, rx1: R * (1.35 + i * .2), ry1: R * (.55 + i * .08), rot: 0, d: .5, dl: i * .1, P, ci: i % 2 ? 3 : 2, w: R * .14 }); fx({ k: 'anelA', x, y, rx0: R * .1, ry0: R * .3, rx1: R * .5, ry1: R * (1.3 + i * .2), rot: 0, d: .45, dl: i * .1, P, ci: 3, w: R * .1 }); }
    anel(I, { R: R * 1.7, d: .5, ci: 2, w: R * .12 });
    jorro(R6(14, q), { k: 'estrela', x, y, r: R * .8, v0: 40, v1: 240, g: -60, dr: .5, d0: .7, d1: 1.2, s0: R * .08, s1: R * .18, P, ci: [3, 4, 2] });
    emissor({ x, y, rate: 16 * q, d: 1, fn: () => pt({ k: 'estrela', x: x + rr(-1, 1) * R * .9, y: y + rr(-.2, 1) * R * .5, vy: -rr(50, 140), d: rr(.5, .9), s: R * rr(.07, .13), vr: 4, P, ci: pick([3, 4]) }) }); },
  GHOST(I) { const { x, y, R, P, gy, q } = I;
    fx({ k: 'luz', x, y, R: R * .55, d: .1, P: [P[0], P[2], P[3], P[4], P[4]] }); bolha(I, { R: R * .95, d: .6, n: 9, P: [P[0], P[0], P[1], P[2], P[3]] }); anel(I, { R: R * 1.7, d: .5, ci: 2, w: R * .15 });
    jorro(R6(9, q), { k: 'fum', x, y, r: R * .8, v0: 30, v1: 130, g: -80, d0: 1, d1: 1.6, s0: R * .15, s1: R * .25, P, ci: [1, 2] });
    pt({ k: 'olho', x, y: y - R * .15, d: .5, s: R * .24, P }); jorro(R6(10, q), { k: 'orbe', x, y, r: R * .4, v0: 100, v1: 320, g: -80, d0: .6, d1: 1, s0: R * .07, s1: R * .13, P, ci: [2, 3] }); },
  DRAGON(I) { const { x, y, R, P, gy, q } = I;
    fx({ k: 'luz', x, y, R: R * .75, d: .12, P }); bolha(I, { R, d: .52, n: 9 }); bolha(I, { R: R * .55, d: .5, n: 6, dl: .1, x: x + rr(-.3, .3) * R, y: y - R * .5 });
    fx({ k: 'estrelaF', x, y, R: R * 1.6, n: 9, fino: 1, rot: rnd() * TAU, d: .42, P }); anel(I, { R: R * 1.8, d: .5, ci: 2, w: R * .17 });
    jorro(R6(12, q), { k: 'chama', x, y, r: R * .5, v0: 60, v1: 240, a0: -PI, a1: 0, g: -140, d0: .5, d1: .9, s0: R * .16, s1: R * .3, P });
    jorro(R6(12, q), { k: 'faisca', x, y, r: R * .3, v0: 300, v1: 800, g: 300, d0: .2, d1: .4, s0: 16, s1: 34, P, ci: 4 }); mancha(I, { rx: R * .9, d: 2.2, P: PAL.FUM, ci: 1 }); },
  DARK(I) { const { x, y, R, P, gy, q } = I;
    fx({ k: 'luz', x, y, R: R * .6, d: .1, P: [P[0], P[2], P[3], P[3], P[4]] }); bolha(I, { R: R * .95, d: .55, n: 9, P: [P[0], P[0], P[1], P[2], P[3]] }); anel(I, { R: R * 1.8, d: .55, ci: 2, w: R * .18 }); anel(I, { R: R * 1.2, d: .5, ci: 1, w: R * .12, dl: .07 });
    jorro(R6(16, q), { k: 'caco', x, y, r: R * .3, v0: 250, v1: 700, g: 700, d0: .8, d1: 1.3, s0: R * .09, s1: R * .17, P, ci: [1, 2, 0], gy });
    jorro(R6(7, q), { k: 'fum', x, y, r: R * .7, v0: 20, v1: 90, a0: -PI, a1: 0, g: -40, d0: 1, d1: 1.5, s0: R * .15, s1: R * .2, P, ci: [1, 2] }); mancha(I, { rx: R * .9, d: 2, P, ci: 0 }); },
  FAIRY(I) { const { x, y, R, P, gy, q } = I;
    fx({ k: 'luz', x, y, R: R * .7, d: .12, P }); bolha(I, { R: R * .85, d: .42, n: 8, P: [P[0], P[2], P[3], P[4], P[4]] }); anel(I, { R: R * 1.7, d: .5, ci: 3, w: R * .14 });
    fx({ k: 'anelA', x, y, rx0: R * .2, ry0: R * .2, rx1: R * 1.4, ry1: R * 1.4, rot: 0, d: .45, P, ci: 4, w: R * .08 });
    jorro(R6(14, q), { k: 'estrela', x, y, r: R * .3, v0: 180, v1: 560, g: 100, dr: .6, d0: .7, d1: 1.2, s0: R * .1, s1: R * .22, P, ci: [3, 4, 2] });
    emissor({ x, y, rate: 20 * q, d: 1, fn: () => pt({ k: 'estrela', x: x + rr(-1, 1) * R, y: y + rr(-1, .6) * R * .8, vy: rr(20, 80), d: rr(.5, .9), s: R * rr(.07, .14), vr: 3, P, ci: pick([3, 4]) }) }); },
  POISON(I) { const { x, y, R, P, gy, q } = I;
    fx({ k: 'luz', x, y, R: R * .5, d: .08, P: [P[0], P[2], P[3], P[4], P[4]] }); bolha(I, { R: R * .9, d: .45, n: 8, ach: .7 }); anel(I, { R: R * 1.6, d: .5, ci: 2, w: R * .14 });
    jorro(R6(16, q), { k: 'gota', x, y, r: R * .4, v0: 220, v1: 600, a0: -PI, a1: 0.5, g: 1400, d0: .7, d1: 1.1, s0: R * .07, s1: R * .14, P, ci: [2, 3], gy, gyv: R * .5 });
    jorro(R6(7, q), { k: 'bolha', x, y, r: R * .7, v0: 20, v1: 110, a0: -PI, a1: 0, g: -60, d0: .8, d1: 1.4, s0: R * .09, s1: R * .16, P });
    mancha(I, { rx: R * 1, d: 2.8, P, ci: 1 }); mancha(I, { rx: R * .65, d: 2.4, P, ci: 2 });
    emissor({ x, y: gy, rate: 8 * q, d: 2, fn: () => pt({ k: 'bolha', x: x + rr(-.8, .8) * R * .7, y: gy + rr(-.2, .3) * R * .2, vy: -rr(10, 40), d: rr(.5, .9), s: R * rr(.06, .11), P }) }); },
  STEEL(I) { const { x, y, R, P, gy, q } = I;
    fx({ k: 'luz', x, y, R: R * .55, d: .1, P }); anel(I, { R: R * 1.7, d: .4, ci: 3, w: R * .12 }); anel(I, { R: R * 1.1, d: .35, ci: 4, w: R * .07, dl: .05 }); fx({ k: 'estrelaF', x, y, R: R * 1.4, n: 8, fino: 1, rot: rnd() * TAU, d: .3, P: PAL.PRATA });
    jorro(R6(20, q), { k: 'faisca', x, y, r: R * .2, v0: 350, v1: 950, g: 700, d0: .25, d1: .45, s0: 18, s1: 40, P, ci: [3, 4] });
    jorro(R6(8, q), { k: 'caco', x, y, r: R * .3, v0: 200, v1: 560, g: 1000, d0: .7, d1: 1.1, s0: R * .08, s1: R * .15, P, ci: [2, 3], gy });
    jorro(R6(4, q), { k: 'fum', x, y, r: R * .5, v0: 10, v1: 60, a0: -PI, a1: 0, g: -30, d0: .7, d1: 1, s0: R * .2, s1: R * .1, P: PAL.FUM, ci: 2 }); },
  FIGHTING(I) { const { x, y, R, P, gy, q } = I;
    fx({ k: 'luz', x, y, R: R * .65, d: .1, P }); bolha(I, { R: R * .85, d: .45, n: 8, P: PAL.POEIRA });
    fx({ k: 'anelA', x, y, rx0: R * .3, ry0: R * .3, rx1: R * 1.7, ry1: R * 1.7, rot: 0, d: .35, P, ci: 3, w: R * .18 }); anel(I, { R: R * 1.9, d: .5, ci: 2, w: R * .18 }); anel(I, { R: R * 1.2, d: .4, ci: 3, w: R * .1, dl: .06 });
    jorro(R6(12, q), { k: 'pedra', x, y, r: R * .3, v0: 220, v1: 600, g: 1300, d0: 1, d1: 1.6, s0: R * .08, s1: R * .15, P: PAL.ROCK, ci: [1, 2], gy, gyv: R * .5 });
    jorro(R6(8, q), { k: 'fum', x, y: gy - R * .2, r: R * .9, v0: 15, v1: 80, a0: -PI, a1: 0, g: -20, d0: .9, d1: 1.4, s0: R * .13, s1: R * .21, P: PAL.POEIRA, ci: [2, 3] });
    jorro(R6(10, q), { k: 'faisca', x, y, r: R * .2, v0: 300, v1: 760, g: 500, d0: .2, d1: .35, s0: 16, s1: 34, P, ci: [3, 4] }); fx({ k: 'rach', L: 'chao', x, y: gy, cam: rachaduras(x, gy, R, 4), d: 1.8, P: PAL.FUM, ci: 1 }); },
  FLYING(I) { const { x, y, R, P, gy, q } = I;
    fx({ k: 'luz', x, y, R: R * .45, d: .08, P }); fx({ k: 'espiral', x, y, R: R * 1.5, rot: rnd() * TAU, d: .5, P }); fx({ k: 'espiral', x, y, R: R * 1.1, rot: rnd() * TAU + 1, d: .45, dl: .06, P }); anel(I, { R: R * 1.8, d: .5, ci: 3, w: R * .13 });
    jorro(R6(9, q), { k: 'pena', x, y, r: R * .4, v0: 120, v1: 420, g: 80, dr: 1.2, d0: .9, d1: 1.5, s0: R * .12, s1: R * .2, P, ci: [3, 4] });
    jorro(R6(10, q), { k: 'linha', x, y, r: R * .3, v0: 0, v1: 0, g: 0, d0: .18, d1: .3, s0: R * 1, s1: R * 1.8, P, ci: [3, 4] }); jorro(R6(6, q), { k: 'fum', x, y: gy - R * .2, r: R * .9, v0: 15, v1: 80, a0: -PI, a1: 0, g: -20, d0: .8, d1: 1.2, s0: R * .2, s1: R * .19, P: PAL.NORMAL, ci: [2, 3] }); },
  BUG(I) { const { x, y, R, P, gy, q } = I;
    fx({ k: 'luz', x, y, R: R * .5, d: .08, P }); bolha(I, { R: R * .8, d: .4, n: 8, ach: .8 }); anel(I, { R: R * 1.6, d: .45, ci: 2, w: R * .13 });
    jorro(R6(18, q), { k: 'q', x, y, r: R * .3, v0: 150, v1: 480, g: 500, d0: .6, d1: 1.1, s0: 6, s1: 12, P, ci: [1, 2, 3, 4], gy });
    jorro(R6(6, q), { k: 'gota', x, y, r: R * .3, v0: 200, v1: 480, g: 1100, d0: .6, d1: .9, s0: R * .06, s1: R * .1, P, ci: [2, 3], gy }); mancha(I, { rx: R * .8, d: 1.8, P, ci: 1 }); },
  NORMAL(I) { const { x, y, R, P, gy, q } = I;
    fx({ k: 'luz', x, y, R: R * .6, d: .1, P }); bolha(I, { R: R * .85, d: .42, n: 8, P: [P[0], P[1], P[2], P[3], P[4]] }); anel(I, { R: R * 1.8, d: .5, ci: 2, w: R * .15 });
    fx({ k: 'estrelaF', x, y, R: R * 1.4, n: 8, fino: 1, rot: rnd() * TAU, d: .3, P });
    jorro(R6(10, q), { k: 'estrela', x, y, r: R * .3, v0: 200, v1: 540, g: 200, dr: .5, d0: .6, d1: 1, s0: R * .09, s1: R * .18, P, ci: [3, 4] });
    jorro(R6(7, q), { k: 'fum', x, y: gy - R * .2, r: R * .8, v0: 15, v1: 80, a0: -PI, a1: 0, g: -20, d0: .8, d1: 1.2, s0: R * .2, s1: R * .19, P: PAL.NORMAL, ci: [2, 3] }); },
};
function rachaduras(x, y, R, n) { const cam = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + rr(-.3, .3), pts = [[x, y]]; let px = x, py = y, aa = a; for (let j = 0; j < 4; j++) { aa += rr(-.5, .5); const l = R * rr(.2, .38); px += cos(aa) * l; py += sin(aa) * l * .45; pts.push([px, py]); } cam.push(pts); } return cam; }

// ---------------------------------------------------------------- RECEITAS PRÓPRIAS (golpes mais usados) — sobrepõem corpo/rastro/impacto/escala do tipo
// campos: t (tipo-base), P (paleta), corpo(k,S), orient, esc (multiplica o visual), tr (rastro), taxa, fita, imp(I), dreno, impMul
const impBase = (tipo, I, P) => IMP[tipo]({ ...I, P: P || I.P });
const REC = {};
function bPsychic(k, S) {   // Psychic: esfera rosa com 3 anéis girando e olho; anéis maiores
  const { R, t, P } = S, w = max(6, R * .13);
  for (let i = 0; i < 3; i++) { k.strokeStyle = P[0]; k.lineWidth = w + OUT * 2; k.beginPath(); k.ellipse(0, 0, R * 1.4, R * .55, t * 2.6 + i * PI / 3, 0, TAU); k.stroke(); }
  for (let i = 0; i < 3; i++) { k.strokeStyle = [P[2], P[3], P[2]][i]; k.lineWidth = w; k.beginPath(); k.ellipse(0, 0, R * 1.4, R * .55, t * 2.6 + i * PI / 3, 0, TAU); k.stroke(); }
  cap(k, P, 2, g => disco(k, 0, 0, R * .72 + g), OUT); k.fillStyle = P[1]; disco(k, R * .04, R * .06, R * .58); k.fillStyle = P[3]; disco(k, 0, 0, R * .4); k.fillStyle = P[4]; elip(k, 0, 0, R * .26, R * .14 * (1 + .3 * sin(t * 6)), 0); k.fillStyle = P[0]; disco(k, 0, 0, R * .09);
}
REC['Psychic'] = { corpo: bPsychic, esc: 1.05, imp(I) { const { x, y, R, P, gy, q } = I;
  fx({ k: 'luz', x, y, R: R * .5, d: .1, P });
  for (let i = 0; i < 5; i++) fx({ k: 'anelA', x, y: y + R * .5 - i * R * .3, rx0: R * .4, ry0: R * .14, rx1: R * (1.0 + (i % 2) * .25), ry1: R * .42, rot: 0, d: .5, dl: i * .07, P, ci: i % 2 ? 3 : 2, w: R * .12 });   // ondas subindo pelo corpo do alvo
  fx({ k: 'anelA', x, y, rx0: R * .1, ry0: R * .2, rx1: R * .8, ry1: R * 1.7, rot: 0, d: .5, P, ci: 3, w: R * .12 }); anel(I, { R: R * 1.8, d: .55, ci: 2, w: R * .13 }); anel(I, { R: R * 1.2, d: .5, ci: 3, w: R * .1, dl: .1 });
  jorro(R6(16, q), { k: 'estrela', x, y, r: R * .8, v0: 40, v1: 240, g: -80, dr: .5, d0: .8, d1: 1.3, s0: R * .08, s1: R * .18, P, ci: [3, 4, 2] });
  emissor({ x, y, rate: 18 * q, d: 1.2, fn: () => pt({ k: 'estrela', x: x + rr(-1, 1) * R * .9, y: y + rr(-.2, 1) * R * .5, vy: -rr(60, 160), d: rr(.5, .9), s: R * rr(.07, .13), vr: 4, P, ci: pick([3, 4]) }) }); } };
function bShadow(k, S) {   // Shadow Ball: esfera escura, aura roxa que pulsa, anel de energia e brilho
  const { R, t, P } = S, n = 10, pul = 1 + .08 * sin(t * 9); k.fillStyle = P[0];
  for (let i = 0; i < n; i++) { const a = t * 2.4 + i * TAU / n, s = R * .27 * (1 + .35 * sin(t * 8 + i * 1.7)); disco(k, cos(a) * R * .95 * pul, sin(a) * R * .95 * pul, s + OUT); } disco(k, 0, 0, R * .98 + OUT);
  k.fillStyle = P[2]; for (let i = 0; i < n; i++) { const a = t * 2.4 + i * TAU / n, s = R * .27 * (1 + .35 * sin(t * 8 + i * 1.7)); disco(k, cos(a) * R * .95 * pul, sin(a) * R * .95 * pul, s); } disco(k, 0, 0, R * .98);
  k.fillStyle = P[1]; disco(k, 0, 0, R * .88); k.fillStyle = P[0]; disco(k, 0, 0, R * .7);
  k.strokeStyle = P[3]; k.lineWidth = max(5, R * .09); k.lineCap = 'butt'; for (let i = 0; i < 2; i++) { const a0 = -t * 3 + i * PI; k.beginPath(); k.arc(0, 0, R * .55, a0, a0 + 1.5); k.stroke(); }
  k.fillStyle = P[1]; disco(k, 0, 0, R * .32); k.fillStyle = P[2]; disco(k, -R * .06, -R * .06, R * .18); k.fillStyle = P[4]; disco(k, -R * .42, -R * .46, R * .09); disco(k, -R * .3, -R * .55, R * .05);
}
REC['Shadow Ball'] = { corpo: bShadow, esc: 1.1, taxa: 46, imp(I) { const { x, y, R, P, gy, q } = I;
  fx({ k: 'luz', x, y, R: R * .55, d: .1, P: [P[0], P[2], P[3], P[4], P[4]] }); bolha(I, { R: R * 1.05, d: .62, n: 10, P: [P[0], P[0], P[1], P[2], P[3]] }); bolha(I, { R: R * .6, d: .55, n: 7, dl: .1, x: x + rr(-.3, .3) * R, y: y - R * .45, P: [P[0], P[0], P[1], P[2], P[3]] });
  anel(I, { R: R * 1.9, d: .55, ci: 2, w: R * .17 }); anel(I, { R: R * 1.2, d: .5, ci: 3, w: R * .1, dl: .08 }); fx({ k: 'anelA', x, y, rx0: R * .3, ry0: R * .3, rx1: R * 1.6, ry1: R * 1.6, rot: 0, d: .4, P, ci: 3, w: R * .1 });
  jorro(R6(10, q), { k: 'fum', x, y, r: R * .8, v0: 30, v1: 140, g: -90, d0: 1.1, d1: 1.7, s0: R * .15, s1: R * .25, P, ci: [1, 2] }); pt({ k: 'olho', x, y: y - R * .1, d: .55, s: R * .26, P });
  jorro(R6(14, q), { k: 'orbe', x, y, r: R * .4, v0: 120, v1: 380, g: -100, d0: .7, d1: 1.2, s0: R * .06, s1: R * .13, P, ci: [2, 3, 3] }); mancha(I, { rx: R * .9, d: 2.2, P, ci: 0 }); } };
function bArSlash(k, S) {   // Air Slash: lâmina de vento em meia-lua, com contorno e fios de vento
  const { R, t, P } = S; const rs = R * 1.25; k.fillStyle = P[0]; crescente(k, 0, 0, rs, OUT, 0); k.fillStyle = P[2]; crescente(k, 0, 0, rs, 0, 0); k.fillStyle = P[3]; crescente(k, rs * .04, 0, rs * .8, 0, 0); k.fillStyle = P[4]; crescente(k, rs * .12, 0, rs * .52, -2, 0);
  for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, off = ((t * 4 + i * .5) % 1); k.strokeStyle = P[0]; k.lineWidth = 9; k.lineCap = 'butt'; k.beginPath(); k.moveTo(-rs * .3 - off * rs * .3, s * rs * .5); k.lineTo(-rs * .9 - off * rs * .3, s * rs * .5); k.stroke(); k.strokeStyle = P[4]; k.lineWidth = 4; k.stroke(); }
}
REC['Air Slash'] = { corpo: bArSlash, orient: true, esc: 1.15, imp(I) { const { x, y, R, P, gy, q } = I;
  fx({ k: 'luz', x, y, R: R * .4, d: .08, P }); fx({ k: 'corte', x, y, R: R * 1.2, angs: [-.7, .7], d: .38, P }); fx({ k: 'corte', x, y, R: R * 1.5, angs: [-.7, .7], d: .3, dl: .05, P: [P[0], P[2], P[3], P[4], P[4]] }); fx({ k: 'espiral', x, y, R: R * 1.4, rot: rnd() * TAU, d: .45, P }); anel(I, { R: R * 1.7, d: .45, ci: 3, w: R * .12 });
  jorro(R6(9, q), { k: 'pena', x, y, r: R * .4, v0: 120, v1: 420, g: 80, dr: 1.2, d0: .9, d1: 1.5, s0: R * .12, s1: R * .2, P, ci: [3, 4] }); jorro(R6(10, q), { k: 'linha', x, y, r: R * .3, v0: 0, v1: 0, g: 0, d0: .18, d1: .3, s0: R, s1: R * 1.8, P, ci: [3, 4] });
  jorro(R6(5, q), { k: 'fum', x, y: gy - R * .2, r: R * .9, v0: 15, v1: 80, a0: -PI, a1: 0, g: -20, d0: .8, d1: 1.2, s0: R * .2, s1: R * .19, P: PAL.NORMAL, ci: [2, 3] }); } };
function bGiga(k, S) {   // Giga Drain / Mega Drain / Absorb: esfera verde com anel de luz e brotos que giram, puxando para dentro
  const { R, t, P } = S; for (let i = 0; i < 6; i++) { const a = t * 3 + i * TAU / 6, d = R * (1.35 - ((t * 1.6 + i / 6) % 1) * .5); k.fillStyle = P[0]; disco(k, cos(a) * d, sin(a) * d, R * .13 + 3); k.fillStyle = P[3]; disco(k, cos(a) * d, sin(a) * d, R * .13); }
  cap(k, P, 1, g => disco(k, 0, 0, R * .85 + g), OUT); k.fillStyle = P[2]; disco(k, -R * .05, -R * .05, R * .7); k.fillStyle = P[3]; disco(k, -R * .1, -R * .1, R * .45); k.fillStyle = P[4]; disco(k, -R * .12, -R * .12, R * .22);
  k.strokeStyle = P[4]; k.lineWidth = max(4, R * .07); k.lineCap = 'butt'; k.beginPath(); k.arc(0, 0, R * .62, t * 4, t * 4 + 1.6); k.stroke();
  for (let i = 0; i < 3; i++) { const a = -t * 2 + i * TAU / 3; cap(k, P, 2, g => folha(k, cos(a) * R * 1.0, sin(a) * R * 1.0, a + 1.2, R * .34 + g, R * .26 + g * 2), 3); }
}
REC['Giga Drain'] = { corpo: bGiga, esc: 1, dreno: 1, imp(I) { IMP.GRASS(I); const { x, y, R, P, q } = I; fx({ k: 'anelA', x, y, rx0: R * 1.3, ry0: R * 1.3, rx1: R * .3, ry1: R * .3, rot: 0, d: .4, P, ci: 3, w: R * .12 }); if (I.dono) jorro(R6(10, q), { k: 'orbe', x, y, r: R * .5, v0: 100, v1: 200, g: 0, d0: 1.4, d1: 1.6, s0: R * .08, s1: R * .13, P, ci: [3, 4], seg: I.dono }); } };
REC['Mega Drain'] = REC['Absorb'] = { ...REC['Giga Drain'], esc: .8 };
function bTempLeaf(k, S) {   // Leaf Storm: vórtice de folhas em espiral em volta de um miolo verde
  const { R, t, P } = S; cap(k, P, 1, g => disco(k, 0, 0, R * .5 + g), OUT); k.fillStyle = P[3]; disco(k, -R * .06, -R * .06, R * .28);
  for (let i = 0; i < 11; i++) { const a = t * 6 + i * TAU / 11, d = R * (.8 + .5 * ((i * .37) % 1)), x = cos(a) * d, y = sin(a) * d * .9; cap(k, P, [1, 2, 3][i % 3], g => folha(k, x, y, a + PI / 2 + sin(t * 5 + i) * .5, R * .36 + g, R * .26 + g * 2), 3); }
}
REC['Leaf Storm'] = { corpo: bTempLeaf, esc: 1.15, imp(I) { const { x, y, R, P, gy, q } = I; IMP.GRASS({ ...I, q: I.q * 1.4 }); fx({ k: 'espiral', x, y, R: R * 1.5, rot: rnd() * TAU, d: .6, P: [P[0], P[1], P[2], P[3], P[4]] }); fx({ k: 'espiral', x, y, R: R * 1.1, rot: rnd() * TAU, d: .55, dl: .05, P: [P[0], P[1], P[2], P[3], P[4]] }); jorro(R6(14, q), { k: 'folha', x, y, r: R * .5, v0: 60, v1: 260, g: -60, dr: .5, d0: 1.2, d1: 2, s0: R * .12, s1: R * .22, P, ci: [1, 2, 3] }); } };
function bMoon(k, S) {   // Moonblast: esfera rosada com lua crescente branca na frente e estrelinhas
  const { R, t, P } = S; cap(k, P, 2, g => disco(k, 0, 0, R * .85 + g), OUT); k.fillStyle = P[3]; disco(k, -R * .05, -R * .05, R * .66);
  k.fillStyle = P[0]; crescente(k, -R * .1, 0, R * .55, 3, -PI + .3); k.fillStyle = P[4]; crescente(k, -R * .1, 0, R * .55, 0, -PI + .3);
  for (let i = 0; i < 4; i++) { const a = t * 3 + i * TAU / 4, d = R * 1.2; k.fillStyle = P[0]; estrela(k, cos(a) * d, sin(a) * d, 4, R * .26 + 3, R * .07 + 2, t * 3); k.fillStyle = i % 2 ? P[3] : P[4]; estrela(k, cos(a) * d, sin(a) * d, 4, R * .26, R * .07, t * 3); }
}
REC['Moonblast'] = { corpo: bMoon, t: 'FAIRY', esc: 1.1, imp(I) { const { x, y, R, P, gy, q } = I; IMP.FAIRY(I); fx({ k: 'lua', x, y: y - R * .1, R: R * 1.0, rot: -.5, d: .7, P }); fx({ k: 'anelA', x, y, rx0: R * .2, ry0: R * .2, rx1: R * 1.9, ry1: R * 1.9, rot: 0, d: .5, dl: .05, P, ci: 3, w: R * .1 }); } };
function bSwift(k, S) {   // Swift: estrela grande girando, contorno e miolo claro
  const { R, t, P } = S; k.fillStyle = P[0]; estrela(k, 0, 0, 5, R * 1.35 + OUT, R * .56 + OUT, t * 6); k.fillStyle = P[2]; estrela(k, 0, 0, 5, R * 1.35, R * .56, t * 6); k.fillStyle = P[3]; estrela(k, 0, 0, 5, R * .95, R * .4, t * 6); k.fillStyle = P[4]; estrela(k, 0, 0, 5, R * .55, R * .26, t * 6);
}
REC['Swift'] = { corpo: bSwift, esc: .95, tr: S => { pt({ k: 'estrela', x: S.bx + rr(-.5, .5) * S.R, y: S.by + rr(-.5, .5) * S.R, vx: rr(-40, 40), vy: rr(-40, 40), d: rr(.4, .7), s: S.R * rr(.2, .38), vr: 6, P: S.P, ci: pick([2, 3, 4]) }); }, taxa: 55,
  imp(I) { IMP.NORMAL(I); const { x, y, R, P } = I; jorro(R6(8, I.q), { k: 'estrela', x, y, r: R * .3, v0: 240, v1: 600, g: 100, dr: .5, d0: .7, d1: 1.1, s0: R * .15, s1: R * .26, P, ci: [2, 3, 4] }); } };
function bEarthPower(k, S) {   // Earth Power: esfera de terra com rachaduras de luz alaranjada e pedras em volta
  const { R, t, P } = S; bTerra(k, S); k.strokeStyle = P[4]; k.lineWidth = max(4, R * .06); k.lineCap = 'butt'; for (let i = 0; i < 5; i++) { const a = i * 1.26 + t * .8; k.beginPath(); k.moveTo(cos(a) * R * .2, sin(a) * R * .2); k.lineTo(cos(a + .25) * R * .55, sin(a + .25) * R * .55); k.stroke(); }
}
REC['Earth Power'] = { corpo: bEarthPower, t: 'GROUND', esc: 1.05, imp(I) { const { x, y, R, P, gy, q } = I; IMP.GROUND({ ...I, q: I.q * .9 });
  for (let i = 0; i < R6(5, q); i++) fx({ k: 'espinho', x: x + (i - 2) * R * .38 + rr(-.1, .1) * R, y: gy + rr(0, .2) * R * .2, h: R * rr(1.1, 1.8) * (1 - abs(i - 2) * .12), w: R * rr(.28, .4), lean: rr(-.2, .2), P, ci: 2, d: rr(.8, 1.1), dl: rr(0, .1), brilho: 0 });
  fx({ k: 'rach', L: 'chao', x, y: gy, cam: rachaduras(x, gy, R * 1.6, 7), d: 2.4, P: [PAL.FUM[0], P[3], P[4], P[4], P[4]], ci: 2 }); } };
function bExtra(k, S) {   // Extrasensory: esfera com raios de luz que giram (sol de energia)
  const { R, t, P } = S; k.fillStyle = P[0]; estrela(k, 0, 0, 12, R * 1.5 + OUT, R * .6 + OUT, -t * 3); k.fillStyle = P[2]; estrela(k, 0, 0, 12, R * 1.5, R * .6, -t * 3);
  cap(k, P, 1, g => disco(k, 0, 0, R * .78 + g), OUT); k.fillStyle = P[2]; disco(k, 0, 0, R * .62); k.fillStyle = P[3]; disco(k, 0, 0, R * .42); k.fillStyle = P[4]; disco(k, -R * .06, -R * .06, R * .2);
}
REC['Extrasensory'] = { corpo: bExtra, t: 'PSYCHIC', esc: 1.05, imp(I) { const { x, y, R, P, gy, q } = I; fx({ k: 'luz', x, y, R: R * .6, d: .12, P }); fx({ k: 'estrelaF', x, y, R: R * 1.7, n: 14, fino: 1, rot: rnd() * TAU, d: .5, P }); fx({ k: 'estrelaF', x, y, R: R * 1.2, n: 10, fino: 1, rot: rnd() * TAU, d: .4, dl: .05, P: [P[0], P[2], P[3], P[4], P[4]] });
  fx({ k: 'anelA', x, y, rx0: R * .2, ry0: R * .2, rx1: R * 1.9, ry1: R * 1.9, rot: 0, d: .5, P, ci: 3, w: R * .12 }); anel(I, { R: R * 1.8, d: .5, ci: 2, w: R * .13 }); jorro(R6(14, q), { k: 'estrela', x, y, r: R * .6, v0: 80, v1: 360, g: -40, dr: .6, d0: .7, d1: 1.2, s0: R * .08, s1: R * .17, P, ci: [3, 4, 2] }); } };
function bAncient(k, S) {   // Ancient Power: pedras orbitando um miolo claro envolto em brilho
  const { R, t, P, id } = S; k.fillStyle = P[0]; estrela(k, 0, 0, 8, R * 1.25 + OUT, R * .8 + OUT, t * 2); k.fillStyle = PAL.FIRE[3]; estrela(k, 0, 0, 8, R * 1.25, R * .8, t * 2); k.fillStyle = PAL.FIRE[4]; disco(k, 0, 0, R * .82);
  bPedra(k, { ...S, R: R * .95 });
}
REC['Ancient Power'] = { corpo: bAncient, t: 'ROCK', esc: 1.05, imp(I) { const { x, y, R, P, gy, q } = I; IMP.ROCK(I); fx({ k: 'estrelaF', x, y, R: R * 1.5, n: 8, fino: 1, rot: rnd() * TAU, d: .38, P: PAL.FIRE }); jorro(R6(6, q), { k: 'pedra', x, y, r: R * .3, v0: 120, v1: 380, a0: -PI, a1: 0, g: 600, d0: 1.5, d1: 2.2, s0: R * .14, s1: R * .24, P, ci: [1, 2], gy, gyv: R * .5 }); } };
function bEnergy(k, S) {   // Energy Ball: esfera verde brilhante com anel e raios
  const { R, t, P } = S; k.fillStyle = P[0]; estrela(k, 0, 0, 8, R * 1.35 + OUT, R * .85 + OUT, t * 2); k.fillStyle = P[2]; estrela(k, 0, 0, 8, R * 1.35, R * .85, t * 2);
  cap(k, P, 1, g => disco(k, 0, 0, R * .9 + g), OUT); k.fillStyle = P[2]; disco(k, -R * .05, -R * .05, R * .75); k.fillStyle = P[3]; disco(k, -R * .1, -R * .1, R * .5); k.fillStyle = P[4]; disco(k, -R * .14, -R * .14, R * .24);
  k.strokeStyle = P[0]; k.lineWidth = max(4, R * .08); k.beginPath(); k.arc(0, 0, R * .62, -t * 3, -t * 3 + 1.8); k.stroke();
}
REC['Energy Ball'] = { corpo: bEnergy, t: 'GRASS', esc: 1, imp(I) { const { x, y, R, P, q } = I; IMP.GRASS(I); fx({ k: 'estrelaF', x, y, R: R * 1.5, n: 10, fino: 1, rot: rnd() * TAU, d: .38, P }); fx({ k: 'anelA', x, y, rx0: R * .2, ry0: R * .2, rx1: R * 1.6, ry1: R * 1.6, rot: 0, d: .4, P, ci: 4, w: R * .1 }); } };
function bSludge(k, S) {   // Sludge Bomb: bolha pesada de lodo roxo com gotas pingando e bolhas
  bVeneno(k, S); const { R, t, P } = S; for (let i = 0; i < 3; i++) { const ph = (t * 1.5 + i * .33) % 1, x = (i - 1) * R * .5, y = R * (.5 + ph * 1.1); k.fillStyle = P[0]; gota(k, x, y, -PI / 2, R * .26 + 3, R * .12 + 3); k.fillStyle = P[2]; gota(k, x, y, -PI / 2, R * .26, R * .12); }
}
REC['Sludge Bomb'] = { corpo: bSludge, esc: 1.1, imp(I) { const { x, y, R, P, gy, q } = I; IMP.POISON(I); for (let i = 0; i < R6(6, q); i++) { const bx = x + rr(-1.2, 1.2) * R, by = gy + rr(-.3, .4) * R * .3; mancha(I, { x: bx, y: by, rx: R * rr(.18, .32), d: rr(2.4, 3.4), P, ci: 2, dl: rr(0, .15) }); } } };
function bWaterPulse(k, S) {   // Water Pulse: esfera com ondas e anéis de pulso que irradiam
  bAgua(k, S); const { R, t, P } = S; for (let i = 0; i < 2; i++) { const ph = (t * 2.4 + i * .5) % 1, r = R * (1.1 + ph * .7); k.strokeStyle = P[0]; k.lineWidth = max(4, R * .12 * (1 - ph)) + OUT * 2; k.beginPath(); k.ellipse(0, 0, r * .5, r, 0, 0, TAU); k.stroke(); k.strokeStyle = P[3]; k.lineWidth = max(4, R * .12 * (1 - ph)); k.stroke(); }
}
REC['Water Pulse'] = { corpo: bWaterPulse, esc: 1, imp(I) { const { x, y, R, P } = I; IMP.WATER(I); for (let i = 0; i < 3; i++) fx({ k: 'anelA', x, y, rx0: R * .2, ry0: R * .2, rx1: R * (1.2 + i * .35), ry1: R * (1.2 + i * .35), rot: 0, d: .5, dl: i * .09, P, ci: i % 2 ? 4 : 3, w: R * .12 }); } };
function bDarkPulse(k, S) {   // Dark Pulse: anéis de energia sombria, pontiagudos, empilhados na frente
  const { R, t, P } = S; for (let i = 3; i >= 0; i--) { const off = -i * R * .45, sc = 1 - i * .12, w = R * .2; for (const [cor, ww] of [[P[0], w + OUT * 2], [P[i % 2 ? 1 : 2], w]]) { k.strokeStyle = cor; k.lineWidth = ww; k.beginPath(); k.ellipse(off, 0, R * .32 * sc, R * 1.0 * sc, 0, 0, TAU); k.stroke(); } }
  k.fillStyle = P[0]; for (let i = 0; i < 8; i++) { const a = t * 3 + i * TAU / 8, x = cos(a) * R * .3 * 0 + R * .1, y = sin(a) * R * 1.0; losango(k, x, y, a, R * .22 + 2, R * .08 + 2); } k.fillStyle = P[3]; for (let i = 0; i < 8; i++) { const a = t * 3 + i * TAU / 8; losango(k, R * .1, sin(a) * R * 1.0, a, R * .22, R * .08); }
  cap(k, P, 1, g => disco(k, R * .1, 0, R * .3 + g), OUT); k.fillStyle = P[4]; disco(k, R * .1, 0, R * .13);
}
REC['Dark Pulse'] = { corpo: bDarkPulse, orient: true, esc: 1.05, imp(I) { const { x, y, R, P, q } = I; IMP.DARK(I); for (let i = 0; i < 3; i++) fx({ k: 'anelA', x, y, rx0: R * .2, ry0: R * .2, rx1: R * (1.2 + i * .3), ry1: R * (1.2 + i * .3), rot: 0, d: .5, dl: i * .09, P, ci: i % 2 ? 3 : 2, w: R * .14 }); } };
function bSeed(k, S) {   // Seed Bomb: semente grande com listras, brilho verde e sementinhas orbitando
  const { R, t, P } = S, ps = PAL.SEMENTE; for (let i = 0; i < 3; i++) { const a = t * 5 + i * TAU / 3, x = cos(a) * R * 1.15, y = sin(a) * R * 1.0; k.fillStyle = ps[0]; elip(k, x, y, R * .22 + 3, R * .13 + 3, a); k.fillStyle = ps[2]; elip(k, x, y, R * .22, R * .13, a); }
  k.save(); k.rotate(t * 2.2); k.fillStyle = ps[0]; elip(k, 0, 0, R * .98 + OUT, R * .72 + OUT, 0); k.fillStyle = ps[1]; elip(k, 0, 0, R * .98, R * .72, 0); k.fillStyle = ps[2]; elip(k, -R * .06, -R * .08, R * .84, R * .56, 0); k.fillStyle = ps[3]; elip(k, -R * .2, -R * .2, R * .5, R * .22, -.2); k.fillStyle = PAL.GRASS[2]; k.fillRect(-R * .4, -R * .1, R * .8, max(4, R * .08)); k.restore();
}
REC['Seed Bomb'] = { corpo: bSeed, t: 'GRASS', esc: 1, imp(I) { const { x, y, R, P, gy, q } = I; fx({ k: 'luz', x, y, R: R * .7, d: .12, P: PAL.FIRE }); bolha(I, { R: R * .95, d: .5, n: 9, P: [PAL.FIRE[0], PAL.FIRE[1], PAL.FIRE[2], PAL.FIRE[3], PAL.FIRE[4]] }); bolha(I, { R: R * .6, d: .5, n: 6, dl: .08, x: x + rr(-.3, .3) * R, y: y - R * .4, P: PAL.GRASS }); anel(I, { R: R * 1.8, d: .5, ci: 2, w: R * .16 }); fx({ k: 'estrelaF', x, y, R: R * 1.4, n: 8, rot: rnd() * TAU, d: .38, P: PAL.FIRE });
  jorro(R6(12, q), { k: 'q', x, y, r: R * .3, v0: 150, v1: 460, g: 800, d0: .8, d1: 1.3, s0: 6, s1: 12, P: PAL.SEMENTE, ci: [2, 3], gy }); jorro(R6(8, q), { k: 'folha', x, y, r: R * .4, v0: 150, v1: 420, g: 240, dr: .8, d0: 1, d1: 1.6, s0: R * .1, s1: R * .18, P, ci: [1, 2, 3], gy }); jorro(R6(5, q), { k: 'fum', x, y, r: R * .7, v0: 20, v1: 90, a0: -PI, a1: 0, g: -40, d0: .9, d1: 1.4, s0: R * .14, s1: R * .22, P: PAL.FUM, ci: [1, 2] }); } };
function bGema(k, S) {   // Power Gem: diamante facetado rosa/branco, brilho girando
  const { R, t, P } = S, c = [[0, -R * 1.1], [R * .85, -R * .35], [R * .6, R * .9], [-R * .6, R * .9], [-R * .85, -R * .35]], ct = [[0, -R * 1.1 - OUT], [R * .85 + OUT, -R * .35], [R * .6 + OUT, R * .9 + OUT], [-R * .6 - OUT, R * .9 + OUT], [-R * .85 - OUT, -R * .35]];
  k.save(); k.rotate(sin(t * 2) * .25); k.fillStyle = P[0]; poli(k, ct); k.fillStyle = P[1]; poli(k, c); k.fillStyle = P[2]; poli(k, [c[0], c[1], [R * .1, R * .1], [-R * .1, R * .1], c[4]]); k.fillStyle = P[3]; poli(k, [c[0], [R * .1, R * .1], [-R * .1, -R * .1]]); k.fillStyle = P[3]; poli(k, [c[4], [-R * .1, R * .1], [-R * .6, -R * .1]]);
  k.fillStyle = P[4]; poli(k, [[-R * .1, -R * .8], [R * .05, -R * .5], [-R * .3, -R * .3]]); k.restore();
  for (let i = 0; i < 3; i++) { const a = t * 3 + i * TAU / 3, d = R * 1.3; k.fillStyle = P[0]; estrela(k, cos(a) * d, sin(a) * d, 4, R * .26 + 3, R * .07 + 2, t * 3); k.fillStyle = P[4]; estrela(k, cos(a) * d, sin(a) * d, 4, R * .26, R * .07, t * 3); }
}
REC['Power Gem'] = { corpo: bGema, P: PAL.GEMA, esc: 1, imp(I) { const { x, y, R, P, gy, q } = I; fx({ k: 'luz', x, y, R: R * .7, d: .12, P }); fx({ k: 'estrelaF', x, y, R: R * 1.6, n: 8, fino: 1, rot: rnd() * TAU, d: .42, P }); anel(I, { R: R * 1.7, d: .45, ci: 3, w: R * .14 }); fx({ k: 'anelA', x, y, rx0: R * .2, ry0: R * .2, rx1: R * 1.5, ry1: R * 1.5, rot: 0, d: .4, P, ci: 4, w: R * .09 });
  jorro(R6(14, q), { k: 'cristal', x, y, r: R * .3, v0: 260, v1: 680, g: 700, d0: .8, d1: 1.3, s0: R * .1, s1: R * .18, P, ci: [2, 3, 4], gy }); jorro(R6(10, q), { k: 'estrela', x, y, r: R * .5, v0: 60, v1: 260, g: 40, d0: .7, d1: 1.2, s0: R * .08, s1: R * .16, P, ci: [3, 4] }); } };
function bFireBlast(k, S) {   // Fire Blast: bola de fogo grande com 5 línguas em estrela
  const { R, t, P } = S; const n = 5, rot = t * 3; for (const [g, ci] of [[OUT, 0], [0, 1]]) { k.fillStyle = P[ci]; for (let i = 0; i < n; i++) { const a = rot + i * TAU / n; gota(k, cos(a) * R * .4, sin(a) * R * .4, a, R * (1.4 + .15 * sin(t * 15 + i * 2)) + g, R * .42 + g); } disco(k, 0, 0, R * .95 + g); }
  k.fillStyle = P[2]; for (let i = 0; i < n; i++) { const a = rot + i * TAU / n; gota(k, cos(a) * R * .4, sin(a) * R * .4, a, R * 1.3, R * .28); } disco(k, 0, 0, R * .78); k.fillStyle = P[3]; disco(k, R * .04, 0, R * .54); k.fillStyle = P[4]; disco(k, R * .08, 0, R * .28);
}
REC['Fire Blast'] = { corpo: bFireBlast, esc: .95, imp(I) { IMP.FIRE({ ...I, R: I.R * 1.2 }); const { x, y, R, P, q } = I; fx({ k: 'estrelaF', x, y, R: R * 2, n: 5, rot: -PI / 2, d: .5, P }); fx({ k: 'estrelaF', x, y, R: R * 1.5, n: 5, rot: -PI / 2 + PI / 5, d: .45, dl: .05, P }); } };
function bFocus(k, S) {   // Focus Blast: esfera laranja com casca em espiral e miolo branco, raios curtos
  const { R, t, P } = S; k.fillStyle = P[0]; estrela(k, 0, 0, 12, R * 1.3 + OUT, R * .9 + OUT, t * 5); k.fillStyle = P[2]; estrela(k, 0, 0, 12, R * 1.3, R * .9, t * 5);
  cap(k, P, 1, g => disco(k, 0, 0, R * .92 + g), OUT); k.fillStyle = P[2]; disco(k, 0, 0, R * .76); k.strokeStyle = P[3]; k.lineWidth = max(5, R * .1); k.lineCap = 'butt'; for (let i = 0; i < 3; i++) { const a0 = t * 5 + i * 2.1; k.beginPath(); k.arc(0, 0, R * (.6 - i * .1), a0, a0 + 1.4); k.stroke(); } k.fillStyle = P[3]; disco(k, 0, 0, R * .36); k.fillStyle = P[4]; disco(k, 0, 0, R * .2);
}
REC['Focus Blast'] = { corpo: bFocus, t: 'FIGHTING', esc: 1.1, imp(I) { const { x, y, R, P, q } = I; IMP.FIGHTING(I); fx({ k: 'estrelaF', x, y, R: R * 1.6, n: 12, fino: 1, rot: rnd() * TAU, d: .4, P }); } };
function bAura(k, S) {   // Aura Sphere: esfera azul com anéis de aura e miolo branco
  const { R, t, P } = S; for (let i = 0; i < 2; i++) { const ph = (t * 2 + i * .5) % 1, r = R * (1 + ph * .6); k.strokeStyle = P[0]; k.lineWidth = max(4, R * .12 * (1 - ph)) + OUT * 2; k.beginPath(); k.arc(0, 0, r, 0, TAU); k.stroke(); k.strokeStyle = P[3]; k.lineWidth = max(4, R * .12 * (1 - ph)); k.stroke(); }
  cap(k, P, 1, g => disco(k, 0, 0, R * .9 + g), OUT); k.fillStyle = P[2]; disco(k, -R * .05, -R * .05, R * .76); k.fillStyle = P[3]; disco(k, -R * .1, -R * .1, R * .52); k.fillStyle = P[4]; disco(k, -R * .12, -R * .12, R * .3);
}
REC['Aura Sphere'] = { corpo: bAura, P: PAL.AURA, esc: 1.05, imp(I) { const { x, y, R, P, gy, q } = I; fx({ k: 'luz', x, y, R: R * .75, d: .12, P }); bolha(I, { R: R * .95, d: .5, n: 9, P: [P[0], P[1], P[2], P[3], P[4]] }); for (let i = 0; i < 3; i++) fx({ k: 'anelA', x, y, rx0: R * .2, ry0: R * .2, rx1: R * (1.2 + i * .35), ry1: R * (1.2 + i * .35), rot: 0, d: .5, dl: i * .08, P, ci: i % 2 ? 4 : 3, w: R * .13 }); anel(I, { R: R * 1.9, d: .5, ci: 3, w: R * .15 });
  fx({ k: 'estrelaF', x, y, R: R * 1.6, n: 10, fino: 1, rot: rnd() * TAU, d: .42, P }); jorro(R6(14, q), { k: 'orbe', x, y, r: R * .3, v0: 150, v1: 480, g: 200, dr: .5, d0: .7, d1: 1.1, s0: R * .06, s1: R * .12, P, ci: [3, 4] }); jorro(R6(8, q), { k: 'fum', x, y, r: R * .7, v0: 20, v1: 90, a0: -PI, a1: 0, g: -40, d0: .9, d1: 1.3, s0: R * .13, s1: R * .20, P: PAL.NORMAL, ci: [2, 3] }); } };

// ---------------------------------------------------------------- STATUS (projéteis cat 'S'): menores, mais mágicos, mas visíveis
function bMagico(k, S) {   // orbe pequeno com brilho e estrelinhas orbitando
  const { R, t, P } = S; cap(k, P, 2, g => disco(k, 0, 0, R * .62 + g), OUT); k.fillStyle = P[3]; disco(k, -R * .08, -R * .08, R * .42); k.fillStyle = P[4]; disco(k, -R * .14, -R * .14, R * .2);
  for (let i = 0; i < 3; i++) { const a = t * 4 + i * TAU / 3, d = R * (1.05 + .1 * sin(t * 6 + i)); k.fillStyle = P[0]; estrela(k, cos(a) * d, sin(a) * d, 4, R * .3 + 3, R * .08 + 2, t * 3); k.fillStyle = P[4]; estrela(k, cos(a) * d, sin(a) * d, 4, R * .3, R * .08, t * 3); }
}
function bToxic(k, S) { bVeneno(k, S); }
function bWisp(k, S) {   // Will-O-Wisp: chama azul-fantasma com rosto sutil
  const { R, t, P } = S; const tg = []; for (let i = 0; i < 5; i++) { const a = -PI / 2 + (i - 2) * .5 + sin(t * 10 + i) * .15; tg.push([cos(a) * R * .35, sin(a) * R * .3 + R * .1, a, R * (1.2 + .35 * sin(t * 14 + i * 1.7)) * (1 - abs(i - 2) * .12), R * .36]); }
  k.fillStyle = P[0]; for (const [x, y, a, l, r] of tg) gota(k, x, y, a, l + OUT, r + OUT); disco(k, 0, R * .1, R * .62 + OUT); k.fillStyle = P[1]; for (const [x, y, a, l, r] of tg) gota(k, x, y, a, l, r); disco(k, 0, R * .1, R * .62);
  k.fillStyle = P[2]; for (const [x, y, a, l, r] of tg) gota(k, x, y, a, l * .7, r * .62); disco(k, 0, R * .1, R * .5); k.fillStyle = P[3]; disco(k, 0, R * .12, R * .3); k.fillStyle = P[4]; elip(k, -R * .14, R * .08, R * .06, R * .1, 0); elip(k, R * .14, R * .08, R * .06, R * .1, 0);
}
function bOnda(k, S) {   // Thunder Wave / Hypnosis / Sing: anéis concêntricos pulsando para a frente
  const { R, t, P } = S; for (let i = 0; i < 3; i++) { const ph = (t * 2.2 + i / 3) % 1, r = R * (.35 + ph * .85), x = -R * .6 + ph * R * .9; k.strokeStyle = P[0]; k.lineWidth = max(4, R * .15 * (1 - ph * .5)) + OUT * 2; k.beginPath(); k.ellipse(x, 0, r * .45, r, 0, 0, TAU); k.stroke(); k.strokeStyle = [P[3], P[4], P[2]][i]; k.lineWidth = max(4, R * .15 * (1 - ph * .5)); k.stroke(); }
  cap(k, P, 2, g => disco(k, R * .2, 0, R * .3 + g), OUT); k.fillStyle = P[4]; disco(k, R * .2, 0, R * .14);
}
function bEsporos(k, S) {   // pós e esporos: nuvem de pontos soltos em torno do centro
  const { R, t, P, id } = S; for (let i = 0; i < 16; i++) { const a = t * (.8 + hs(id, i) * 1.2) + i * 2.4, d = R * (.25 + .85 * hs(id, i + 9)) * (1 + .1 * sin(t * 4 + i)), s = R * (.1 + .12 * hs(id, i + 4)); k.fillStyle = P[0]; disco(k, cos(a) * d, sin(a) * d, s + 3); k.fillStyle = P[[2, 3, 1][i % 3]]; disco(k, cos(a) * d, sin(a) * d, s); }
}
function bNotas(k, S) {   // Sing / Grass Whistle: notas musicais
  const { R, t, P } = S; for (let i = 0; i < 3; i++) { const a = t * 2 + i * TAU / 3, d = R * (.5 + .3 * hs(S.id, i)), x = cos(a) * d - R * .2, y = sin(a) * d * .8 + sin(t * 5 + i) * R * .1, s = R * .42; k.fillStyle = P[0]; disco(k, x, y, s * .6 + 3); k.fillRect(x + s * .5 - 3, y - s * 2.1 - 3, 10, s * 2.1 + 6); k.fillRect(x + s * .5 - 3, y - s * 2.1 - 3, s * .9 + 6, 12); k.fillStyle = [P[3], P[4], P[2]][i]; disco(k, x, y, s * .6); k.fillRect(x + s * .5, y - s * 2.1, 4, s * 2.1); k.fillRect(x + s * .5, y - s * 2.1, s * .9, 6); }
}
function bOlhos(k, S) {   // Glare: olhos que brilham
  const { R, t, P } = S; for (const sg of [-1, 1]) { k.fillStyle = P[0]; elip(k, R * .1, sg * R * .42, R * .5 + 3, R * .26 + 3, sg * -.35); k.fillStyle = P[4]; elip(k, R * .1, sg * R * .42, R * .5, R * .26, sg * -.35); k.fillStyle = P[1]; elip(k, R * .22, sg * R * .42, R * .14, R * .22, 0); }
}
const STATUS = {
  'Toxic': { corpo: bToxic, esc: 1.2, t: 'POISON' }, 'Will-O-Wisp': { corpo: bWisp, P: PAL.AZULFOGO, orient: false, esc: 1.2, tr: S => { pt({ k: 'chama', x: S.bx + rr(-.3, .3) * S.R, y: S.by + rr(-.3, .3) * S.R, vx: rr(-20, 20), vy: -rr(30, 100), g: -80, d: rr(.35, .6), s: S.R * rr(.3, .45), P: S.P }); if (rnd() < .3) pt({ k: 'orbe', x: S.bx, y: S.by, vx: rr(-30, 30), vy: -rr(20, 60), d: .6, s: S.R * .1, P: S.P, ci: 4 }); }, taxa: 30 },
  'Thunder Wave': { corpo: bOnda, esc: 1.2, t: 'ELECTRIC' }, 'Hypnosis': { corpo: bOnda, esc: 1.2, t: 'PSYCHIC' }, 'Sing': { corpo: bNotas, esc: 1.2, t: 'NORMAL' }, 'Grass Whistle': { corpo: bNotas, esc: 1.2, t: 'GRASS' },
  'Stun Spore': { corpo: bEsporos, esc: 1.2, t: 'GRASS', P: [C(1, 1, 0), C(3, 3, 0), C(4, 4, 0), C(4, 4, 2), C(4, 4, 3)] }, 'Sleep Powder': { corpo: bEsporos, esc: 1.2, t: 'GRASS', P: [C(0, 1, 1), C(1, 3, 3), C(2, 4, 4), C(3, 4, 4), C(4, 4, 4)] },
  'Spore': { corpo: bEsporos, esc: 1.2, t: 'GRASS', P: [C(2, 0, 0), C(4, 1, 1), C(4, 3, 3), C(4, 4, 4), C(4, 4, 4)] }, 'Poison Powder': { corpo: bEsporos, esc: 1.2, t: 'POISON' }, 'Glare': { corpo: bOlhos, esc: 1.2, t: 'NORMAL', P: [C(1, 1, 0), C(2, 2, 0), C(4, 3, 0), C(4, 4, 1), C(4, 4, 4)] },
};
Object.assign(REC, STATUS);
const impStatus = (I) => { const { x, y, R, P, gy, q } = I; fx({ k: 'luz', x, y, R: R * .5, d: .1, P }); fx({ k: 'anelA', x, y, rx0: R * .3, ry0: R * .3, rx1: R * 1.5, ry1: R * 1.5, rot: 0, d: .42, P, ci: 3, w: R * .15 }); anel(I, { R: R * 1.4, d: .45, ci: 2, w: R * .12 });
  jorro(R6(8, 1), { k: 'estrela', x, y, r: R * .4, v0: 60, v1: 260, g: -90, dr: .6, d0: .7, d1: 1.2, s0: R * .1, s1: R * .2, P, ci: [3, 4, 2] });
  emissor({ x, y, rate: 14, d: 1, fn: () => pt({ k: 'estrela', x: x + rr(-1, 1) * R * .9, y: y + rr(-.4, 1) * R * .7, vy: -rr(40, 120), d: rr(.5, .9), s: R * rr(.1, .17), vr: 3, P, ci: pick([3, 4]) }) }); };

// ---------------------------------------------------------------- RAIOS (Thunder, Thunderbolt, ...): bolha desce do céu e ramifica; clarão local; chão chamuscado
const RAIO_DIRETO = new Set(['Thunder Shock', 'Shock Wave']);
function raio(e) {
  const g = e.g, f = e.f, al = LL ? LL.outro(f) : null, Ht = (al ? al.raio : 36) * 2.6, P = PAL.ELECTRIC, pw = g.pw || 60, esc = clamp(.5 + (pw - 30) / 110, .5, 1.3);
  const R = Ht * esc * .95, W = clamp(Ht * .27 * esc, 16, 44), x1 = e.x1, y1 = e.y1, gy = al ? al.y : y1 + Ht * .3;
  const direto = RAIO_DIRETO.has(g.nome), gaiola = g.nome === 'Thunder Cage';
  if (gaiola) {
    const rc = (al ? al.raio : 36) * 1.8; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, bx = x1 + cos(a) * rc, by = gy + sin(a) * rc * .45; fx({ k: 'bolt', x0: bx, y0: by - Ht * 1.9, x1: bx, y1: by, W: W * .55, P, d: .9, dl: i * .03, n: -1, ram: 1 }); }
    anel({ x: x1, gy, R, P }, { R: rc * 1.2, d: .8, ci: 3, w: R * .1 }); fx({ k: 'arcos', f: al, R: rc, cnt: 4, d: .9, P, n: -1 });
  } else {
    const sx = direto ? e.x0 : x1 + rr(-30, 30) + (x1 - e.x0) * .05, sy = direto ? e.y0 : y1 - clamp(Ht * 5, 380, 700);
    fx({ k: 'bolt', x0: sx, y0: sy, x1, y1, W: direto ? W * .6 : W, P, d: direto ? .3 : .34, n: -1, ram: direto ? 2 : 4 });
    if (!direto) fx({ k: 'bolt', x0: sx + rr(-20, 20), y0: sy, x1: x1 + rr(-14, 14), y1, W: W * .6, P, d: .26, dl: .08, n: -1, ram: 2 });
  }
  const I = { x: x1, y: y1, gy, R: R * (direto ? .6 : 1), P, q: direto ? .6 : 1, Ht };
  fx({ k: 'luz', x: x1, y: y1, R: I.R * .85, d: .16, P, dl: .02 }); fx({ k: 'raiosR', x: x1, y: y1, R: I.R * 1.2, cnt: 8, d: .4, P, arcs: [], n: -1, dl: .03 }); anel(I, { R: I.R * 1.7, d: .4, ci: 3, w: I.R * .1, dl: .03 });
  if (al && !gaiola) fx({ k: 'arcos', f: al, R: (al.raio || 30) * 1.5, cnt: 3, d: .5, dl: .04, P, n: -1 });
  jorro(R6(18, I.q), { k: 'faisca', x: x1, y: y1, r: I.R * .3, v0: 300, v1: 850, g: 300, d0: .18, d1: .38, s0: 16, s1: 36, P, ci: [3, 4], dl: 0 }); jorro(R6(5, I.q), { k: 'raio', x: x1, y: y1, r: I.R * .8, v0: 40, v1: 160, g: 0, d0: .2, d1: .45, s0: I.R * .3, s1: I.R * .5, P, ci: [3, 4] });
  jorro(R6(5, I.q), { k: 'fum', x: x1, y: y1, r: I.R * .5, v0: 10, v1: 70, a0: -PI, a1: 0, g: -40, d0: .8, d1: 1.2, s0: I.R * .2, s1: I.R * .3, P: PAL.FUM, ci: [1, 2] });
  mancha(I, { x: x1, y: gy, rx: I.R * .8, d: 2.4, P: PAL.FUM, ci: 1, dl: .04 });
  emissor({ x: x1, y: gy, rate: 12 * I.q, d: 1.3, dl: .1, fn: () => pt({ k: 'raio', x: x1 + rr(-.9, .9) * I.R * .6, y: gy + rr(-.2, .2) * I.R * .2, d: rr(.12, .2), s: I.R * rr(.22, .38), rot: rr(-2.6, -.5), P, ci: pick([3, 4]) }) });
  if (g.nome === 'Thunder' || g.nome === 'Thunderbolt') CG.push({ f, g, k: 'eletr', t: 0, d: .16, P });
}

// ---------------------------------------------------------------- núcleo: eventos, atualização, desenho
function cfgDe(g) {
  const r = REC[g.nome] || {}, tp = r.t || g.t, base = tp in CORPO ? tp : 'NORMAL', P = r.P || PAL[base];
  const status = g.cat === 'S', corpo = r.corpo || (status ? bMagico : CORPO[base]);
  return { tp: base, P, corpo, orient: r.orient ?? ORIENT.has(corpo), esc: r.esc ?? (status ? 1.1 : 1), tr: r.tr || TR[base], taxa: r.taxa || (status ? 26 : TAXA[base]), fita: status ? 0 : (r.fita ?? FITA[base] ?? 0), imp: r.imp || (status ? impStatus : IMP[base]), dreno: r.dreno, status };
}
function carga(f, g) { const cfg = cfgDe(g); CG.push({ f, g, cfg, t: 0, d: .14, R: raioVis(g, f, null, cfg.esc), k: g.forma === 'raio' ? 'eletr' : 'conv' }); }
function novo(p) {
  const cfg = cfgDe(p.g), R = raioVis(p.g, p.dono, p, cfg.esc); const pr = { p, cfg, R, t: 0, id: p.id, ang: atan(p.vy, p.vx), h: [], ac: 0, acertou: false, lx: p.x, ly: p.y };
  M.set(p, pr); const ux = cos(pr.ang), uy = sin(pr.ang);
  fx({ k: 'anelA', x: p.x - ux * R * .2, y: p.y - uy * R * .2, rx0: R * .15, ry0: R * .5, rx1: R * .4, ry1: R * 1.1, rot: pr.ang, d: .2, P: cfg.P, ci: 3, w: R * .2 });
  for (let i = 0; i < 5; i++) pt({ k: cfg.tp === 'GRASS' || cfg.tp === 'ICE' ? 'estrela' : 'q', x: p.x, y: p.y, vx: cos(pr.ang + rr(-1.2, 1.2)) * rr(60, 220), vy: sin(pr.ang + rr(-1.2, 1.2)) * rr(60, 220), d: .3, s: rr(6, 12), P: cfg.P, ci: pick([2, 3, 4]), vr: 3 });
}
function impactoProj(e) {
  const pr = [...M.values()].find(m => m.id === e.pid) || null; if (!pr) return; pr.acertou = true;
  const al = e.alvo, p = pr.p, cx = lerp(p.x, al.x, .6), cy = lerp(p.y, al.y - (al.z || 0) - al.raio * .7, .6), Ht = al.raio * 2.6;
  const I = mkI(cx, cy, al.y + al.raio * .1, Ht, pr.p.g, pr.cfg.P, pr.ang, false, pr.cfg.tp); I.dono = p.dono; I.R = max(I.R, 0) * (pr.cfg.esc > 1.05 ? 1 + (pr.cfg.esc - 1) * .5 : 1);
  pr.cfg.imp(I);
}
function fim(pr) {   // projétil sumiu sem acertar (alcance, pedra, choque): pequeno estouro onde morreu
  const p = pr.p, Ht = (p.dono ? p.dono.raio : 36) * 2.6, I = mkI(p.x, p.y, p.y + (p.dono ? p.dono.raio * .6 : 20), Ht, p.g, pr.cfg.P, pr.ang, true, pr.cfg.tp); I.dono = p.dono; pr.cfg.imp(I);
}
export const camada = registrar({
  cobre(g) { return !!g && (g.forma === 'proj' || g.forma === 'raio'); },
  evento(e, L) {
    LL = L || LL; const g = e.g || (e.p && e.p.g);
    if (!g || !(g.forma === 'proj' || g.forma === 'raio') || g.tornado || tem(g)) return;   // v153: o tornado é desenhado pelo px_area
    switch (e.tipo) {
      case 'golpe': carga(e.f, e.g); break;
      case 'proj': if (e.p) novo(e.p); break;
      case 'acerto': if (e.pid != null) impactoProj(e); break;
      case 'raio': raio(e); break;
    }
  },
  update(dt, L) {
    LL = L || LL; if (!dt) return; T += dt;
    for (const [p, pr] of M) {
      if (p.morto || !LL.proj.includes(p)) { if (!pr.acertou) fim(pr); M.delete(p); continue; }
      pr.t += dt; pr.ang = atan(p.vy, p.vx); const h = pr.h, ux = cos(pr.ang), uy = sin(pr.ang);
      if (!h.length || hyp(h[0][0] - p.x, h[0][1] - p.y) > 9) h.unshift([p.x, p.y]); let L2 = 0; for (let i = 1; i < h.length; i++) { L2 += hyp(h[i][0] - h[i - 1][0], h[i][1] - h[i - 1][1]); if (L2 > pr.R * 3) { h.length = i + 1; break; } }
      const R = pr.R * (.55 + .45 * e3(pr.t / .14)), S = { R, t: T + pr.id * .7, P: pr.cfg.P, id: pr.id, ang: pr.ang, ux, uy, x: p.x, y: p.y, bx: p.x - ux * R * .8, by: p.y - uy * R * .8, vbx: -p.vx, vby: -p.vy };
      if (pr.cfg.tr) { pr.ac += dt * pr.cfg.taxa * clamp(R / 55, .7, 1.6); while (pr.ac >= 1) { pr.ac -= 1; pr.cfg.tr(S); } }
    }
    for (let i = CG.length - 1; i >= 0; i--) { CG[i].t += dt; if (CG[i].t >= CG[i].d) CG.splice(i, 1); }
    updFx(dt); updPt(dt);
  },
  desenhar(c, camada) {
    if (camada === 'atras') return;
    const temFx = FX.length || M.size || PT.length || CG.length; if (!temFx) return;
    if (camada === 'chao') { let tem = false; for (const f of FX) if (f.L === 'chao') { tem = true; break; } if (!tem && !M.size) return; }
    const k = Pix.abrir(c); try {
      k.save(); k.lineJoin = 'round';
      if (camada === 'chao') {
        for (const f of FX) if (f.L === 'chao') try { drawFx(k, f, 'chao'); } catch (err) { console.warn('PXp', err); }
        for (const pr of M.values()) { const p = pr.p; k.fillStyle = PAL.FUM[0]; ditEl(k, p.x, p.y + (p.dono ? p.dono.raio * .6 : 20), pr.R * .8, pr.R * .26, .5, pr.id); }
      } else {
        for (const f of FX) if (f.L === 'frente') try { drawFx(k, f, 'frente'); } catch (err) { console.warn('PXp', err); }
        for (const pr of M.values()) try { drawProj(k, pr); } catch (err) { console.warn('PXp', err); }
        for (const q of CG) try { drawCarga(k, q); } catch (err) { console.warn('PXp', err); }
        for (const p of PT) if (p.t >= 0) try { drawPt(k, p); } catch (err) { console.warn('PXp', err); }
      }
      k.restore();
    } finally { Pix.fechar(c, k); }
  },
  limpar() { PT.length = 0; FX.length = 0; CG.length = 0; M.clear(); },
});
function drawProj(k, pr) {
  const p = pr.p, cfg = pr.cfg, R = pr.R * (.55 + .45 * e3(pr.t / .14)), S = { R, t: T + pr.id * .7, P: cfg.P, id: pr.id, ang: pr.ang, pw: p.g.pw };
  if (cfg.fita && pr.h.length > 1) fita(k, pr, S, cfg);
  k.save(); k.translate(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2); if (cfg.orient) k.rotate(pr.ang); cfg.corpo(k, S); k.restore();
}
function fita(k, pr, S, cfg) {   // rastro contínuo: faixa que afina para trás, em 4 tons
  const pts = [[pr.p.x, pr.p.y], ...pr.h], n = pts.length, { R, P } = S; if (n < 2) return;
  for (const [ci, wk] of [[0, 1 + OUT / R * 1.1], [1, 1], [2, .62], [3, .3]]) {
    const A = [], B = []; for (let i = 0; i < n; i++) { const a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const d = hyp(dx, dy) || 1, nx = -dy / d, ny = dx / d, w = R * cfg.fita * wk * (1 - i / n) * (1 + .12 * sin(T * 22 - i * 1.4)) * (i === 0 ? .9 : 1);
      A.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); B.push([pts[i][0] - nx * w, pts[i][1] - ny * w]); }
    k.fillStyle = P[ci]; k.beginPath(); k.moveTo(A[0][0], A[0][1]); for (let i = 1; i < n; i++) k.lineTo(A[i][0], A[i][1]); for (let i = n - 1; i >= 0; i--) k.lineTo(B[i][0], B[i][1]); k.closePath(); k.fill();
  }
}
function drawCarga(k, q) {   // carga no usuário: brilho que cresce na boca e faíscas convergindo
  const f = q.f, u = q.t / q.d, ang = f.mira || 0, x = f.x + cos(ang) * (f.raio + 6), y = f.y - f.raio * .6 + sin(ang) * (f.raio + 6), P = q.cfg ? q.cfg.P : q.P;
  if (q.k === 'eletr') { const sd = Math.floor(q.t * 25), R = f.raio * 1.6; for (let i = 0; i < 4; i++) { const a = hs(sd, i + 3) * TAU, a2 = a + (hs(sd, i + 9) - .5) * 1.2; tracoCam(k, PAL.ELECTRIC, zz(f.x + cos(a) * f.raio * .8, f.y - f.raio * .6 + sin(a) * f.raio * .8, f.x + cos(a2) * R, f.y - f.raio * .6 + sin(a2) * R, 3, f.raio * .3), 6); } return; }
  const R = q.R * (.2 + .5 * e3(u)); k.fillStyle = P[0]; disco(k, x, y, R + 4); k.fillStyle = P[2]; disco(k, x, y, R); k.fillStyle = P[4]; disco(k, x - R * .15, y - R * .15, R * .45);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + q.t * 6, r = q.R * (2.1 * (1 - u) + .35), s = 8; k.fillStyle = P[0]; k.fillRect(x + cos(a) * r - s / 2 - 2, y + sin(a) * r - s / 2 - 2, s + 4, s + 4); k.fillStyle = P[3 + (i & 1)]; k.fillRect(x + cos(a) * r - s / 2, y + sin(a) * r - s / 2, s, s); }
}

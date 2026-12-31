// px_cena.js — v179: cada golpe com a sua própria cena, como aparece no anime e nos jogos (antes, golpes do mesmo tipo dividiam o mesmo tiro com cauda e a mesma explosão).
// Uma cena é um conjunto de momentos: pre (ao soltar), corpo (quem investe), voo (o que viaja), bate (no alvo), jato, cone, onda, area, acao (raio), pilar, canal (concentrando) e eu (em si mesmo).
// Cada momento é uma lista de camadas: C = no chão, D = em volta do corpo (atrás e na frente), F = na frente. As cenas ficam em cenas_*.js.
// Só desenho, e só em função do tempo: dano, mira e ritmo continuam no motor.js.
import { G, TAU, PI, sin, cos, abs, max, min, hyp, atan, cl, lerp, sai, vai, hs, env } from './px_traco.js';
import { OPC } from './pxopc.js';
export const CENAS = Object.create(null);
export const cenas = o => { for (const n in o) { if (CENAS[n]) console.warn('cena repetida', n); CENAS[n] = o[n]; } };
// cores [contorno, escuro, médio, claro, miolo]
export const Q = {
  F: ['#5E1005', '#E2431A', '#FF9A22', '#FFD640', '#FFF6C8'], FA: ['#0B1F6A', '#2457E6', '#4FA0FF', '#A5DCFF', '#FFFFFF'], FR: ['#2C0A4E', '#7A26C9', '#B45CF5', '#E2B0FF', '#FFF2FF'], FO: ['#6B4300', '#D99A12', '#FFCC3A', '#FFEC8A', '#FFFFE6'], FV: ['#3A0408', '#B81426', '#F8481E', '#FF9A32', '#FFEBA8'],
  A: ['#0D2C74', '#2A79E6', '#5AB4FF', '#A6DCFF', '#FFFFFF'], AE: ['#081A4E', '#1B4FBE', '#3A86EE', '#7FC0FF', '#F2FAFF'], AV: ['#0A3F56', '#1C93B4', '#46C8DC', '#A8F0F4', '#FFFFFF'], AS: ['#2A2C1C', '#6A6438', '#9A9250', '#C8C07E', '#F0ECC4'],
  E: ['#5A3B00', '#E8A800', '#FFD23A', '#FFF080', '#FFFFFF'], EA: ['#0C2E6E', '#2E7BF0', '#6CC0FF', '#C8EEFF', '#FFFFFF'], V: ['#12361A', '#2E8A3A', '#57C24A', '#A4EC7A', '#F2FFD8'], VE: ['#0E2A14', '#1F6A2C', '#3C9A3A', '#74C858', '#D8F4B0'], VL: ['#2B4A0A', '#79B41E', '#B4E23A', '#E2FA84', '#FEFFE4'],
  I: ['#16466E', '#4AB4EA', '#8CE0FF', '#D8F6FF', '#FFFFFF'], S: ['#12081F', '#3A1A5E', '#7A3FC0', '#B98CF0', '#F3E6FF'], D: ['#050308', '#1C1026', '#4A2A5E', '#8A5FA8', '#E8D8F4'], X: ['#2A0A3A', '#7A2AA0', '#B04FD8', '#DD9AF5', '#FBEAFF'], XV: ['#2B3A0A', '#6F9A1E', '#A8D232', '#DCF57A', '#FBFFE0'], XL: ['#1E0F2A', '#4E2468', '#74389A', '#A765CC', '#E8C6FA'],
  N: ['#4A3A2A', '#B89A6A', '#E8CF9C', '#FFF0CC', '#FFFFFF'], O: ['#56688C', '#A4B6D8', '#DDE7FA', '#F5F9FF', '#FFFFFF'], B: ['#27460F', '#5AA82A', '#A8D83A', '#E4F47A', '#FFFFF0'], BP: ['#3A124E', '#8E3FB0', '#C878E0', '#EBB8F8', '#FFF4FF'],
  T: ['#3A200C', '#8A5426', '#C0834A', '#E2B27A', '#F8E2BA'], TA: ['#6A4A1E', '#C49A52', '#E4C27E', '#F6E0AE', '#FFF8E0'], K: ['#33241A', '#6B4D33', '#9A7450', '#C9A47A', '#F0DCB8'], KC: ['#26262E', '#55555F', '#84848F', '#B8B8C2', '#ECECF2'], LM: ['#2A1C10', '#5E4226', '#8A6438', '#B48E5A', '#DCC090'],
  M: ['#26314C', '#6B80A6', '#9DB2D6', '#DDE7F7', '#FFFFFF'], Y: ['#4E1442', '#E04AA8', '#FF6EC4', '#FFB6E4', '#FFF0FA'], YA: ['#1A1A6A', '#4A52E0', '#7F8CFF', '#BCC6FF', '#FFFFFF'], YR: ['#2E0E5E', '#7A3AD8', '#A874FF', '#D6BCFF', '#FFFFFF'],
  R: ['#7A1A4A', '#F0609C', '#FF92C4', '#FFCBE2', '#FFF6FB'], RO: ['#7A0C3A', '#E23A6E', '#FF6F9C', '#FFB3CB', '#FFF0F5'], Z: ['#1A0E58', '#4A34D8', '#6A4CFF', '#B6A6FF', '#F2FFF8'], ZV: ['#0B3B46', '#1A8F8A', '#34CFAE', '#9AF5D8', '#F4FFFB'], ZR: ['#4A0A2A', '#B0204A', '#F0486A', '#FFA0A0', '#FFF2E8'],
  W: ['#2C5A74', '#7FB8D4', '#B4DCEE', '#E4F6FF', '#FFFFFF'], L: ['#5A1206', '#CF3A14', '#F5742A', '#FFB26A', '#FFF0D4'], SG: ['#3A0408', '#A01424', '#E0303E', '#FF8A8A', '#FFE6E0'], CU: ['#0C5A34', '#2FB86A', '#62E39A', '#B6F9D0', '#F6FFF9'], OS: ['#4A3E2A', '#A8986E', '#D8CBA0', '#F2EACB', '#FFFFFF'],
};
// ---------------------------------------------------------------- camadas
export const F = (d, fn, o = {}) => ({ d, fn, cam: 'frente', ...o }), D = (d, fn, o = {}) => ({ d, fn, cam: 'dois', seg: 1, ...o }), C = (d, fn, o = {}) => ({ d, fn, cam: 'chao', ...o });
const lista = x => Array.isArray(x) ? x : [x], KD = d => OPC.curto ? d * .55 : d;
let N0 = 0;
// põe na tela as camadas de um momento. E = onde e de que tamanho; quem = lutador a seguir
export function poe(por, mom, E, quem, extra) { const sd = (N0 = (N0 + 7) % 97) + 1; for (const c of lista(mom)) for (const cam of c.cam === 'dois' ? ['atras', 'frente'] : [c.cam]) por({ k: 'cena', cam, d: KD(c.d), dl: c.dl ? KD(c.dl) : 0, des: c.fn, seg: c.seg ? quem : null, E: { ...E, sd, fr: cam === 'atras' ? 0 : 1 }, ...extra }); }

// ---------------------------------------------------------------- movimentos de conjunto
// n coisas girando em volta do corpo; só desenha as que estão do lado desta camada
export function orb(E, t, n, R, w, fn, ach = .36, dy = 0) { for (let i = 0; i < n; i++) { const a = t * w + i / n * TAU, s = sin(a); if ((s >= 0 ? 1 : 0) !== E.fr) continue; fn(E.x + cos(a) * R, E.y + dy + s * R * ach, a, i, 1 + s * .18); } }
// coisas que caem do alto, cada uma na sua hora; o.cai(x, y, i, w) desenha o que sobra no chão
export function chuva(E, u, n, fn, o = {}) { const v0 = o.v || .3, q = 1 - v0 - (o.cai ? .25 : 0); for (let i = 0; i < n; i++) { const d = (o.ord ? i / n : hs(i, E.sd)) * q, v = (u - d) / v0; if (v < 0) continue; const x = E.x + (o.x ? o.x(i) : hs(i, E.sd + 1) * 2 - 1) * E.R * (o.w || 1.2), yg = E.gy + (hs(i, E.sd + 2) - .4) * E.R * (o.p ?? .5), h = E.R * (o.h || 4); if (v <= 1) fn(x + (o.inc || 0) * (1 - v) * h, yg - (1 - v) * h, i, v, yg); else if (o.cai) { const w = (v - 1) * v0 / .25; if (w < 1) o.cai(x, yg, i, w); } } }
// estilhaços que voam em arco a partir do centro
export function jorra(E, u, n, fn, o = {}) { const a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, g = o.g ?? 1.2, R = E.R * (o.r || 1.6); for (let i = 0; i < n; i++) { const a = a0 + (i + hs(i, E.sd) * .8) / n * (a1 - a0), v = .55 + .6 * hs(i, E.sd + 3), r = R * v * sai(u * (o.vel || 1.1)); fn((o.x ?? E.x) + cos(a) * r, (o.y ?? E.y) + sin(a) * r * (o.ach ?? .85) + g * u * u * E.R, a, i, 1 - vai(.55, 1, u)); } }
// coisas que brotam do chão em volta do alvo; as ímpares ficam atrás
export function brota(E, u, n, fn, o = {}) { for (let i = 0; i < n; i++) { const tr = i % 2; if ((tr ? 0 : 1) !== E.fr) continue; const q = n > 1 ? i / (n - 1) * 2 - 1 : 0, d = (o.ord ? i / n : abs(q)) * (o.at ?? .2), g = sai((u - d) / (o.v || .22)) * (1 - vai(o.f ?? .78, 1, u)); if (g > .02) fn(E.x + q * E.R * (o.w || 1), E.gy + (tr ? -E.R * .16 : E.R * .1), g, i, q); } }
// partículas que vêm de fora para dentro
export function suga(E, u, n, fn, o = {}) { for (let i = 0; i < n; i++) { const v = (u * (o.vel || 2) + hs(i, 1)) % 1, a = hs(i, 2) * TAU + (o.gira || 0) * v, r = E.R * (o.r || 1.8) * (1 - v * v); fn(E.x + cos(a) * r, E.y + sin(a) * r * .8, a, i, min(1, v * 4) * (1 - v * .5)); } }
// fila de coisas viajando de um ponto a outro em arco
export function fluxo(x0, y0, x1, y1, u, n, fn, o = {}) { const L = hyp(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L, du = o.v || .45; for (let i = 0; i < n; i++) { const v = (u - i / n * (1 - du)) / du; if (v < 0 || v > 1) continue; const e = v * v * (3 - 2 * v), b = sin(v * PI) * (o.amp ?? .22) * L * (o.lado ? o.lado(i) : i % 2 ? 1 : -1) * (.5 + hs(i, 4)); fn(lerp(x0, x1, e) + nx * b, lerp(y0, y1, e) + ny * b, atan(y1 - y0, x1 - x0), i, v); } }
// coisas que correm dentro de um jato, da boca à ponta
export function corre(J, passo, vel, fn) { const o = (J.t * vel) % passo; for (let i = 0, s = o; s < J.L; s += passo, i++) if (s > J.s0) fn(J.x0 + J.ca * s, J.y0 + J.sa * s, s, Math.round((J.t * vel - o) / passo) - i, s / J.L); }
// cópias deixadas para trás por quem voa
export function rasto(v, n, p, fn) { for (let i = n; i > 0; i--) { const d = i * p; if (d > v.dist - 6) continue; fn(v.x - v.ca * d, v.y - v.sa * d, i / n, i); } }
// ---------------------------------------------------------------- batidas curtas
export const boom = (k, E, u, m, P, r = 1, o = {}) => { if (u < 0 || u >= 1) return; const R = E.R * r, x = o.x ?? E.x, y = o.y ?? E.y; G.luz(k, P, x, y, R * 1.6, .8 * (1 - u)); G.batida(k, m, P, x, y, R, u, o.a ?? E.sd, 1, OPC.calmo ? 0 : .3 * (1 - u)); };
// estalo de pancada: estrela de pontas tortas
export const estalo = (k, E, u, P, r = 1, n = 8, o = {}) => { if (u < 0 || u >= 1) return; const R = E.R * r * (.55 + .45 * sai(u * 3)) * (1 - vai(.5, 1, u) * .5), x = o.x ?? E.x, y = o.y ?? E.y, sd = o.sd ?? E.sd; G.luz(k, P, x, y, R * 1.5, .6 * (1 - u)); G.al(k, 1 - vai(.55, 1, u), () => { for (const [q, c] of [[1.08, P[1]], [.9, P[3]], [.6, P[4]]]) { k.fillStyle = c; k.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i + hs(i, sd) * .5) / n / 2 * TAU + sd, z = R * q * (i % 2 ? .42 : .75 + .35 * hs(i, sd + 1)); k.lineTo(x + cos(a) * z, y + sin(a) * z); } k.closePath(); k.fill(); } }); };
// poeira que se abre no chão
export const po = (k, E, u, cor, r = 1, n = 7, o = {}) => { if (u < 0 || u >= 1) return; for (let i = 0; i < n; i++) { const a = i / n * TAU + E.sd, z = E.R * r * (.35 + .85 * sai(u)) * (.75 + .4 * hs(i, E.sd)); G.fumaca(k, (o.x ?? E.x) + cos(a) * z, (o.y ?? E.gy) + sin(a) * z * .38 - E.R * .18 * u, E.R * .26 * (.6 + u), cor, .75 * env(u, .08, .7), i % 2); } };
// pancada do corpo: estalo pequeno e riscos na direção do golpe
export const tranco = (k, E, u, P, r = 1) => { estalo(k, E, u * 2.4, P, .62 * r, 6); G.riscos(k, P, E.x, E.y, E.R * .5, E.R * 1.35 * r, 9, E.sd, u * 1.2, E.R * .09); };
// bola de lodo com respingos em volta; mancha: poça de borda irregular
export const lodo = (k, P, x, y, s, t = 0, sd = 0) => { if (s < 1) return; G.disco(k, x, y, s + 2.5, P[0]); G.disco(k, x, y, s, P[1]); G.disco(k, x - s * .1, y - s * .14, s * .74, P[2]); G.disco(k, x - s * .34, y - s * .38, s * .2, P[4]); if (s > 9) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1 + sd; G.disco(k, x + cos(a) * s * 1.18, y + sin(a) * s * 1.08, s * .19, P[1]); } };
export const mancha = (k, P, x, y, R, n = 9, sd = 1, ach = 1) => { if (R < 2) return; k.save(); k.translate(x, y); k.scale(1, ach); for (const [q, c] of [[1, P[0]], [.91, P[1]], [.62, P[2]]]) { k.fillStyle = c; k.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU + sd, r = R * q * (.66 + .5 * hs(i, sd)), z = R * q * (.17 + .13 * hs(i, sd + 1)); k.moveTo(cos(a) * r + z, sin(a) * r); k.arc(cos(a) * r, sin(a) * r, z, 0, TAU); } k.moveTo(R * q * .72, 0); k.arc(0, 0, R * q * .72, 0, TAU); k.fill(); } k.fillStyle = P[4]; k.globalAlpha *= .8; k.beginPath(); k.ellipse(-R * .26, -R * .26, R * .16, R * .08, -.6, 0, TAU); k.fill(); k.restore(); };
// gotas escorrendo do alto do corpo
export const escorre = (k, P, E, u, n = 5, l = .9) => { const y0 = E.gy - E.H * .92; for (let i = 0; i < n; i++) { const q = n > 1 ? i / (n - 1) * 2 - 1 : 0, x = E.x + q * E.R * .72, y = y0 + q * q * E.R * .4, L = E.R * l * (.5 + .8 * hs(i, E.sd)) * sai(u * 1.5), w = E.R * (.1 + .05 * hs(i, 3)); k.lineCap = 'round'; for (const [z, c] of [[4, P[0]], [0, P[1]]]) { k.strokeStyle = c; k.lineWidth = w * 2 + z; k.beginPath(); k.moveTo(x, y); k.lineTo(x, y + L); k.stroke(); G.disco(k, x, y + L, w * 1.35 + z / 2, c); } G.disco(k, x - w * .3, y + L - w * .3, w * .35, P[4]); } };
export { G, TAU, PI, sin, cos, abs, max, min, hyp, atan, cl, lerp, sai, vai, hs, env, OPC };
export { ent, bez, arco, cobra, tira, solido, aceso, sombrio, rgba } from './px_traco.js';

// ---------------------------------------------------------------- liga uma cena ao golpe
// v197: os três golpes modelo de 21/12 guardam o impacto deles e ganham a matéria em volta
export function acrescenta(M, X, U) { const N = { P: M.P, tipo: M.tipo, prep() {}, folhas: M.folhas }; encena(N, { ...X, voo: null, corpo: null }, { ...U, destaque() {} }); for (const n of ['prep', 'impacto']) { const a = M[n], b = N[n]; if (b) M[n] = function (...v) { if (n === 'impacto') b.call(N, ...v); const r = a.apply(this, v); if (n === 'prep') b.call(N, ...v); return r; }; } }
export function encena(M, X, U) {
  const { por, alto, meio, forca, destaque } = U, P = X.P || M.P, GR = (X.grande ? .88 : 1.1) * .6;   // v183: tudo um pouco maior; as cenas de cenas_grandes.js já nascem no tamanho certo
 
  const E1 = (c, v = {}) => { const m = v.m || 1, f = c.f, [fx, fy] = f ? meio(f) : [c.x, c.y]; return { x: c.x, y: c.y, gy: c.gy ?? c.y + 26, H: c.H, R: c.H * GR * min(1.35, m) * (f && f.gmax ? 1.45 : 1), a: c.ang || 0, d: cos(c.ang || 0) < 0 ? -1 : 1, fx, fy, fg: f ? f.y : c.gy, fH: f ? alto(f) : 80, fR: f ? alto(f) * .62 : 50, f, al: c.al, m, v, n: v.n || 0, tipo: M.tipo }; };
  const E2 = (c, o = {}) => { const f = c.f, [x, y] = meio(f), H = alto(f), a = f.mira || 0; return { ...E1({ ...c, x, y, gy: f.y - (f.z || 0), H, ang: a }), tx: c.x, ty: c.y, tg: c.gy, tH: c.H, ta: c.ang, m: forca(c.g || { pw: 60 }), ...o }; };
  M.P = P; M.cena = X;
  const prep0 = M.prep, dash = X.corpo; M.prep = c => { if (!X.pre && !dash && X.usaPrep) prep0.call(M, c); if (X.pre) poe(por, X.pre, E2(c), c.f); if (dash) { const f = c.f; poe(por, dash, E2(c), f, { d: X.corpoD || .9, corpo: 1, vai: q => { if (!f.dash && !f.furia && q.t > (X.corpoD ? q.d - .14 : .1) && !q.sai) { q.sai = q.t; q.d = q.t + .16; } return true; } }); } };
  if (M.trilha) M.trilha = () => {};
  if (X.bate) { M.impacto = (c, v) => { if (v.crit || v.sup) destaque(c, P, v); poe(por, X.bate, E1(c, v), c.al); }; M.resto = () => {}; }
  if (X.leve) M.leve = X.leve === 1 ? (c, v) => poe(por, X.bate, E1(c, v), c.al) : (c, v) => poe(por, X.leve, E1(c, v), c.al);
  else if (X.bate) M.leve = (c, v) => { const E = E1(c, v); E.x += (hs(v.n, 3) - .5) * E.R * .8; E.y += (hs(v.n, 5) - .5) * E.R * .7; por({ k: 'cena', cam: M.tipo && X.jato ? 'topo' : 'frente', d: KD(.22), des: (k, u, t, E) => estalo(k, E, u, P, .5, 6), E: { ...E, sd: v.n, fr: 1 } }); };
  if (X.voo) { M.lanca = p => { const m = forca(p.g), f = p.dono; return { p, g: p.g, M, m, t: 0, ac: 0, x0: p.x, y0: p.y, sd: (N0 = (N0 + 7) % 97) + 1, s: 40 * m * (f && f.gmax ? 1.7 : 1), fr: f ? f.raio * .6 : 26 }; };
    M.voa = () => {}; M.pinta = (k, q) => { const p = q.p, a = atan(p.vy, p.vx), v = { x: p.x, y: p.y, a, ca: cos(a), sa: sin(a), d: cos(a) < 0 ? -1 : 1, t: q.t, s: q.s * (.45 + .55 * sai(q.t / .1)), S: q.s, m: q.m, dist: hyp(p.x - q.x0, p.y - q.y0), pr: 0, x0: q.x0, y0: q.y0, gy: p.y + q.fr, sd: q.sd, f: p.dono }; { const al = U.alvoDe(p.dono), r = al ? max(0, hyp(al.x - p.x, al.y - al.raio * .5 - p.y) - al.raio) : 0; v.pr = v.dist / (v.dist + r + 1); v.falta = r; v.tx = al ? al.x : p.x; v.tg = al ? al.y : v.gy; } k.save(); X.voo(k, v, q.t); k.restore(); k.globalAlpha = 1; k.globalCompositeOperation = 'source-over'; }; }
  if (X.cone) M.cone = (c, e) => poe(por, X.cone, E2(c, { a: e.ang, L: e.R }), c.f);
  if (X.onda) M.onda = (c, e) => poe(por, X.onda, E2(c, { L: e.R }), c.f);
  if (X.area) M.area = (c, e) => poe(por, X.area, { ...E2(c), x: e.x, y: e.y - 30, gy: e.y, L: e.R, R: e.R * .4 }, null);
  if (X.acao) M.acao = (c, e) => poe(por, X.acao, { ...E1(c), x0: e.x0 ?? E1(c).fx, y0: e.y0 ?? E1(c).fy, x: e.x1 ?? c.x, y: e.y1 ?? c.y }, null); else if (X.bate && !M.movido) M.acao = () => {};
  if (X.pilar) M.pilar = (c, e) => poe(por, X.pilar, { ...E1(c), x: e.x, y: e.y - e.r, gy: e.y, R: e.r }, null);
  if (X.canal) M.canal = (c, dt, u) => { let m = c._cv; if (m && m.u <= u + .02) { m.u = u; m.k++; return; } m = c._cv = { u, k: 0 }; poe(por, X.canal, E2(c), c.f, { d: 2.4, vai: q => { q.E.c = m.u; if (q.kk === m.k || c._cv !== m) q.par = (q.par || 0) + 1; else q.par = 0; q.kk = m.k; if ((q.par > 12 || c._cv !== m) && !q.sai) { q.sai = q.t; q.d = q.t + .16; } return true; } }); };
  // golpe em si mesmo: a cena toca durante os 2 s em que ele se concentra; se apanhar e perder o golpe, a cena some
  if (X.eu) { if (!X.canal) M.canal = (c, dt, u) => { let m = c._cv; if (m && m.u <= u + .02) { m.u = u; m.k++; return; } m = c._cv = { u, k: 0 }; poe(por, X.eu, E2(c), c.f, { d: 2.3, vai: q => { q.par = q.kk === m.k ? (q.par || 0) + 1 : 0; q.kk = m.k; if (((q.par > 12 && m.u < .93) || c._cv !== m && m.u < .93) && !q.sai) { q.sai = q.t; q.d = q.t + .16; } return true; } }); };
    M.efeito = c => { if (c._cv && c._cv.u > .5 && !X.canal) { c._cv = { u: 1, k: 0 }; return; } c._cv = null; poe(por, X.eu, E2(c), c.f); }; }
}

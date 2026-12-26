// impacto.js — v176: o que o golpe faz no lugar onde bate (só desenho; nada aqui mexe nas regras).
// Rasgo de luz no chão, cúpula de energia, onda torta que se abre, pedrinhas voando e a marca com a forma do golpe:
// a marca nasce em brasa, esfria e fica no chão até o fim da luta.
import {CENAS} from './px_cena.js';
import {OPC} from './pxopc.js';
import {LUZ, ponta, acende} from './luz.js';
import {ondaTorta} from './onda.js';
const TAU = Math.PI * 2, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, e3 = u => 1 - Math.pow(1 - cl(u), 3), rnd = Math.random, rr = (a, b) => a + (b - a) * rnd(), hs = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + 17.3) * 43758.5453; return v - Math.floor(v); };
const ACH = .52;   // o chão visto de cima e de lado: as marcas são achatadas
const mix = (C, t, a = 1) => { const m = i => (t >= 0 ? C[i] + (255 - C[i]) * t : C[i] * (1 + t)) | 0; return `rgba(${m(0)},${m(1)},${m(2)},${a})`; };

let FX = [], HOT = [], CEL = new Map(), TR = null, qi = null, qiU = -99, luvas = new WeakMap();
export function limpar(terreno) { FX = []; HOT = []; CEL = new Map(); TR = terreno; qi = null; qiU = -99; luvas = new WeakMap(); }
export function marcasQuentes() { return HOT.map(h => ({x: h.x, y: h.y, R: h.R, C: h.C, a: h.f * Math.pow(1 - h.t / h.d, 1.4)})); }

// ---------------------------------------------------------------- marcas no chão: listas de contornos em volta do ponto, já achatados
const poli = (k, L) => { k.beginPath(); for (let i = 0; i < L.length; i++) i ? k.lineTo(L[i][0], L[i][1]) : k.moveTo(L[i][0], L[i][1]); k.closePath(); k.fill(); };
// galho afinado que segue um caminho torto: grosso no começo, ponta no fim
function galho(x, y, a, len, w, n = 5, torto = .45) { const E = [], D = []; let px = x, py = y, aa = a; const pts = [[px, py, aa]]; for (let i = 0; i < n; i++) { aa += rr(-torto, torto); px += Math.cos(aa) * len / n; py += Math.sin(aa) * len / n; pts.push([px, py, aa]); }
  pts.forEach(([X, Y, A], i) => { const q = w * (1 - i / n) * .5 + .35; E.push([X - Math.sin(A) * q, Y + Math.cos(A) * q]); D.unshift([X + Math.sin(A) * q, Y - Math.cos(A) * q]); }); return {p: E.concat(D), pts}; }
const FORMAS = {
  // estrela de cinco pontas compridas (Fire Blast)
  estrela(R) { const L = [], q = [], rot = -Math.PI / 2; for (let i = 0; i < 10; i++) { const a = rot + i / 10 * TAU, r = i % 2 ? R * .3 : R * rr(.94, 1.1); L.push([Math.cos(a) * r, Math.sin(a) * r]); if (!(i % 2)) { const g = galho(0, 0, a, R * .84, R * .12, 3, .06); q.push(g.p); } } return {escuro: [L], quente: q}; },
  // raízes queimadas (raio)
  ramos(R) { const e = [], q = [], n = 7, a0 = rnd() * TAU; for (let i = 0; i < n; i++) { const g = galho(0, 0, a0 + i / n * TAU + rr(-.25, .25), R * rr(.75, 1.25), R * .17, 6, .5); e.push(g.p); q.push(galhoFino(g.pts, R * .05)); for (const j of [2, 3]) if (rnd() < .75) { const [X, Y, A] = g.pts[j], h = galho(X, Y, A + (rnd() < .5 ? .8 : -.8), R * rr(.25, .45), R * .08, 4, .5); e.push(h.p); } } return {escuro: e, quente: q}; },
  // espiral cavada (furadeira, tornado, giro)
  espiral(R) { const E = [], D = [], n = 60, v = 2.7; for (let i = 0; i <= n; i++) { const u = i / n, a = u * v * TAU, r = R * (.06 + .9 * u), w = R * (.05 + .075 * Math.sin(Math.PI * Math.min(1, u * 1.08))) * (u > .92 ? (1 - u) / .08 : 1); E.push([Math.cos(a) * (r + w), Math.sin(a) * (r + w)]); D.unshift([Math.cos(a) * (r - w), Math.sin(a) * (r - w)]); } const L = E.concat(D); return {escuro: [L], quente: [L]}; },
  // terra jogada para fora em volta do ponto do choque
  ejecta(R) { const e = [], q = [], n = 17, a0 = rnd() * TAU; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU + rr(-.12, .12), r0 = R * rr(.3, .45), r1 = R * (i % 3 ? rr(.6, .85) : rr(1, 1.35)), w = rr(.05, .1); const L = [[Math.cos(a - w) * r0, Math.sin(a - w) * r0], [Math.cos(a) * r1, Math.sin(a) * r1], [Math.cos(a + w) * r0, Math.sin(a + w) * r0]]; e.push(L); if (i % 3 === 0) q.push(L); } const m = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = R * rr(.34, .46); m.push([Math.cos(a) * r, Math.sin(a) * r]); } e.push(m); return {escuro: e, quente: q}; },
  // três talhos paralelos (garras e lâminas)
  garras(R, ang) { const e = [], ca = Math.cos(ang), sa = Math.sin(ang); for (const s of [-1, 0, 1]) { const E = [], D = [], l = R * (s ? 1 : 1.25); for (let i = 0; i <= 8; i++) { const u = i / 8 * 2 - 1, w = R * .085 * (1 - u * u), x = u * l, y = s * R * .36 + u * u * R * .16; E.push([x * ca - (y + w) * sa, x * sa + (y + w) * ca]); D.unshift([x * ca - (y - w) * sa, x * sa + (y - w) * ca]); } e.push(E.concat(D)); } return {escuro: e, quente: e}; }};
function galhoFino(pts, w) { const E = [], D = [], n = pts.length - 1; pts.forEach(([X, Y, A], i) => { const q = w * (1 - i / n) * .5 + .3; E.push([X - Math.sin(A) * q, Y + Math.cos(A) * q]); D.unshift([X + Math.sin(A) * q, Y - Math.cos(A) * q]); }); return E.concat(D); }
const QUENTE = {FIRE: 1, ELECTRIC: 1, DRAGON: .9, PSYCHIC: .8, FAIRY: .7, GHOST: .75, DARK: .6, ICE: .6, STEEL: .55, GRASS: .4, BUG: .4, FIGHTING: .6, POISON: .5};
function formaDe(g) { const n = g.nome || ''; if (/Fire Blast|Blast Burn|Sacred Fire|Inferno|Meteor Mash|Swift|Dazzling/.test(n)) return 'estrela'; if (/Drill|Twister|Hurricane|Gyro|Whirl|Tornado|Vortex|Spin|Rollout|Typhoon|Fire Spin|Heat Wave|Bleakwind/.test(n)) return 'espiral'; if (/Slash|Claw|Cut\b|Blade|Scissor|Swipe|Talon|Edge|Cutter|Shredder|Fang|Crunch|Bite/.test(n) && !/Stone|Head|Double-Edge/.test(n)) return 'garras'; return g.t === 'ELECTRIC' ? 'ramos' : 'ejecta'; }
// deixa a marca do golpe no ponto (x,y). Teto de 2 por lugar, para o chão não virar um borrão
export function marca(x, y, R, g, ang = 0) { if (!TR || OPC.curto && rnd() < .5 || TR.proibido(x, y)) return; const ch = (x / 96 | 0) + ',' + (y / 72 | 0), q = CEL.get(ch) || 0; if (q >= 2) return; CEL.set(ch, q + 1); const t = g.t, C = LUZ[t] || LUZ.NORMAL, F = FORMAS[formaDe(g)](R, ang), por = L => L.map(([a, b]) => [x + a, y + b * ACH]), k = TR.k, P = TR.pal, cond = p => !TR.proibido(p[0], p[1]);
  const E = F.escuro.map(por), H = F.quente.map(por), claro = t === 'ICE' || t === 'WATER';
  // fuligem macia por baixo, terra clara levantada na beirada e o sulco escuro por cima
  let gr = k.createRadialGradient(0, 0, 0, 0, 0, R * 1.25); const so = claro ? (t === 'ICE' ? 'rgba(226,246,255,' : 'rgba(20,40,78,') : t === 'FIRE' || t === 'ELECTRIC' ? 'rgba(18,10,10,' : P.fundo; gr.addColorStop(0, so + (claro ? '.34)' : '.5)')); gr.addColorStop(.5, so + '.24)'); gr.addColorStop(1, so + '0)'); k.save(); k.translate(x, y); k.scale(1, ACH); k.fillStyle = gr; k.beginPath(); k.arc(0, 0, R * 1.25, 0, 7); k.fill(); k.restore();
  k.save(); k.translate(0, 2.6); k.fillStyle = t === 'ICE' ? 'rgba(90,150,200,.4)' : P.luz + '.34)'; for (const L of E) if (L.every(cond)) poli(k, L); k.restore(); k.fillStyle = t === 'ICE' ? 'rgba(238,251,255,.8)' : t === 'WATER' ? 'rgba(16,34,66,.36)' : t === 'FIRE' || t === 'ELECTRIC' ? 'rgba(26,13,10,.8)' : P.fundo + '.66)'; for (const L of E) if (L.every(cond)) poli(k, L);
  const f = QUENTE[t]; if (f && !claro) { if (HOT.length > 9) HOT.shift(); HOT.push({x, y, R, C, f, L: H.filter(L => L.every(cond)), t: 0, d: (t === 'FIRE' ? 4.2 : 2.6) * (OPC.curto ? .5 : 1)}); } }
// rastro comprido de um jato: o chão fica riscado de quem lançou até onde bateu
function trilha(x0, y0, x1, y1, w, t) { const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(3, Math.round(d / 34)), E = [], D = [], nx = -(y1 - y0) / d, ny = (x1 - x0) / d, k = TR.k, P = TR.pal, H = []; for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, q = w * (.35 + .65 * u) * (i === n ? .4 : 1) * rr(.72, 1.18); if (TR.proibido(x, y)) continue; E.push([x + nx * q, y + ny * q * ACH]); D.unshift([x - nx * q, y - ny * q * ACH]); H.push([x, y]); } if (E.length < 3) return;
  const L = E.concat(D), fogo = t === 'FIRE' || t === 'ELECTRIC'; k.save(); k.translate(0, 2.4); k.fillStyle = P.luz + '.26)'; poli(k, L); k.restore(); k.fillStyle = t === 'ICE' ? 'rgba(232,248,255,.6)' : t === 'WATER' ? 'rgba(18,38,74,.3)' : fogo ? 'rgba(24,12,10,.5)' : P.fundo + '.42)'; poli(k, L);
  const f = QUENTE[t]; if (f && t !== 'ICE') { const m = H.map(([x, y], i) => [x + nx * w * .16, y + ny * w * .16]).concat(H.map(([x, y]) => [x - nx * w * .16, y - ny * w * .16]).reverse()); if (HOT.length > 9) HOT.shift(); HOT.push({x: (x0 + x1) / 2, y: (y0 + y1) / 2, R: d * .3, C: LUZ[t], f: f * .8, L: [m], t: 0, d: 2.2}); } }

// ---------------------------------------------------------------- o choque
export function bate(x, y, gy, r, t, n, ang, energia, so) { const C = LUZ[t] || LUZ.NORMAL, sd = rnd() * 99, D = OPC.curto ? .65 : 1; if (FX.length > 26) FX.splice(0, FX.length - 26);
  if (!so && n > 0) { FX.push({k: 'rasgo', x, y: gy, r: r * (n > 1 ? 3.6 : 2.3), C, t: 0, d: .2 * D, sd, m: n > 1 ? 13 : 9}); FX.push({k: 'onda', x, y: gy, r: r * (n > 1 ? 7.4 : 4.6), w: r * (n > 1 ? .9 : .55), C, t: -.05, d: (n > 1 ? .62 : .46) * D, sd}); }
  if (!so && n > 1 && !OPC.calmo) FX.push({k: 'cupula', x, y: gy, r: r * 3.1, C, t: -.03, d: .42 * D, sd}); if (!so && n > 1) FX.push({k: 'onda', x, y: gy, r: r * 4, w: r * .4, C, t: -.13, d: .5 * D, sd: sd + 3});
  if (TR && n > 0 && !TR.proibido(x, gy)) { const q = n > 1 ? 11 : 5; TR.lascas(x, gy, OPC.calmo ? q >> 1 : q, n > 1 ? 1.35 : .85, Math.max(0, (gy - y) * .4)); if (!energia || n > 1) TR.poeira(x, gy, r * (n > 1 ? 2.6 : 1.5), n > 1 ? 9 : 5, n > 1 ? 1.5 : 1); } }
// nocaute: o corpo cai e a terra pula em volta; fica uma cratera de raios escuros
export function queda(x, y, r) { bate(x, y - r * .4, y, r, 'GROUND', 1, 0, false); marca(x, y, r * 4.2, {t: 'GROUND', nome: 'ko'}); acende(x, y, 360, 'NORMAL', 1, .7); }
const FISICO = new Set(['ROCK', 'GROUND', 'FIGHTING', 'STEEL', 'NORMAL']);
export function evento(e, L) { const g = e.g; switch (e.tipo) {
  case 'acerto': { const a = e.alvo; if (!a || e.evento || a.fora) break; const hp = a.st && a.st.hp || 100, pw = g && +g.pw || 0, ch = g ? g.nome : '-', q = luvas.get(a), rep = q && q.ch === ch && L.t - q.t < .7 && !e.crit; luvas.set(a, {ch, t: rep ? q.t : L.t}); if (rep) break;
    let n = e.crit || e.pesado || a.hp <= 0 ? 2 : e.ef > 1 ? (e.dano >= hp * .06 ? 2 : 1) : e.dano >= hp * .12 || pw >= 80 ? 1 : 0; if (e.ef > 0 && e.ef < 1 && !e.crit && n > 1) n = 1; const r = Math.max(24, a.raio || 30), ang = e.f ? Math.atan2(a.y - e.f.y, a.x - e.f.x) : 0, no_ar = (a.z || 0) > 60; if (no_ar) n = Math.min(n, 0);
    bate(e.x, e.y - (a.z || 0), a.y + 2, r, g ? g.t : 'NORMAL', n, ang, !FISICO.has(g && g.t), !!(g && CENAS[g.nome]) && !(n > 0 && (g.forma === 'melee' || g.forma === 'dash')));   // v179: golpe com cena própria não ganha os anéis iguais de antes; v185: pancada forte de corpo volta a ter o tranco no chão
     if (g && !no_ar && (pw >= 60 || n > 1)) marca(e.x, a.y + 2, r * (n > 1 ? 3.7 : n ? 2.9 : 2.1), g, ang);
    if (n > 1 && e.dano >= hp * .13 && (e.crit || e.ef > 1 || pw >= 90) && a.hp > 0 && !OPC.calmo && !OPC.curto && L.t - qiU > 5) { qiU = L.t; qi = {f: a, t: 0}; } break; }
  case 'barrigada': case 'vooPousa': case 'cavaSai': if (e.agua) break; bate(e.x, e.y, e.y + 4, Math.max(26, (e.f && e.f.raio || 30)), g ? g.t : 'GROUND', 1, 0, false); marca(e.x, e.y + 4, (e.f && e.f.raio || 30) * 3.2, {t: 'GROUND', nome: ''}); break;
  case 'lavaCai': bate(e.x, e.y, e.y, 40, 'FIRE', 1, 0, true); marca(e.x, e.y, e.R || 60, {t: 'FIRE', nome: ''}); break;
  case 'choque': bate(e.x, e.y, e.y + 34, 34, e.ga ? e.ga.t : 'NORMAL', e.explode || e.venceu != null ? 2 : 1, 0, true); break; } }

export function anda(dt, L, geo) { for (const K of [FX, HOT]) for (let i = K.length - 1; i >= 0; i--) if ((K[i].t += dt) >= K[i].d) K.splice(i, 1); if (qi && (qi.t += dt) > .16) qi = null;
  if (L && TR && dt) for (const f of L.f) { const b = f.feixe; if (!b || !b.g) { f._tri = 0; continue; } f._tri = (f._tri || 0) + dt; if (f._tri > .16 && f._tri < 90) { let G; try { G = geo(f); } catch (e) { G = null; } f._tri = 99; if (G) G = ponta(f, G, L); if (G && G.len > 110) { const dy = (f.raio || 26) * .75, u = 60 / G.len; trilha(G.x0 + (G.x1 - G.x0) * u, G.y0 + (G.y1 - G.y0) * u + dy, G.x1, G.y1 + dy, Math.max(13, (b.g.larg || 26) * .5), b.g.t); } } } }

// ---------------------------------------------------------------- desenho
export function chao(c) { if (HOT.length) { c.save(); c.globalCompositeOperation = 'lighter'; for (const h of HOT) { const u = h.t / h.d, a = h.f * Math.pow(1 - u, 1.3); if (a < .02) continue; c.globalAlpha = cl(a); c.fillStyle = mix(h.C, u < .35 ? .5 * (1 - u / .35) : 0); for (const L of h.L) poli(c, L); } c.restore(); }
  if (!FX.length) return; c.save(); c.lineJoin = 'round'; for (const f of FX) { const u = f.t / f.d; if (u < 0 || u > 1) continue;
    if (f.k === 'rasgo') { const s = .45 + .55 * e3(u * 2.4), al = u < .5 ? 1 : 1 - (u - .5) / .5; c.globalAlpha = al;
      for (const [q, w, cor] of [[1.07, 1.5, mix(f.C, -.55)], [1, 1, mix(f.C, .15)], [.8, .5, mix(f.C, .8)]]) { c.fillStyle = cor; c.beginPath(); const m = f.m * 2; for (let i = 0; i < m; i++) { const a = (i + .5 * hs(i, f.sd)) / m * TAU, r = f.r * s * q * (i % 2 ? .2 + .08 * w : .55 + .5 * hs(i + 9, f.sd)); i ? c.lineTo(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * ACH) : c.moveTo(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * ACH); } c.closePath(); c.fill(); } }
    else if (f.k === 'onda') { const e = e3(u), r = f.r * (.14 + .86 * e), w = Math.max(1.5, f.w * (1 - u * .8)); c.globalAlpha = u < .45 ? .95 : .95 * (1 - (u - .45) / .55); ondaTorta(c, f.x, f.y, r, r * ACH, w, [mix(f.C, -.62, .8), mix(f.C, .12), mix(f.C, .75)], f.sd); }
    else if (f.k === 'cupula') { const e = e3(u * 1.2), R = f.r * (.35 + .75 * e), al = u < .25 ? 1 : 1 - (u - .25) / .75; c.globalAlpha = al * .9; c.fillStyle = mix(f.C, .8, .8); c.beginPath(); c.ellipse(f.x, f.y, R * .98, R * .98 * ACH, 0, 0, TAU); c.fill(); } }
  c.restore(); }
export function frente(c) { if (!FX.length) return; for (const f of FX) { if (f.k !== 'cupula') continue; const u = f.t / f.d; if (u < 0 || u > 1) continue; const e = e3(u * 1.2), R = f.r * (.35 + .75 * e), al = u < .2 ? 1 : 1 - (u - .2) / .8; c.save(); c.globalAlpha = al * .62;
    const g = c.createLinearGradient(f.x, f.y - R, f.x, f.y + R * .4); g.addColorStop(0, mix(f.C, .55, .28)); g.addColorStop(.6, mix(f.C, .7, .5)); g.addColorStop(1, mix(f.C, .9, .9)); c.fillStyle = g; c.beginPath(); c.arc(f.x, f.y, R, Math.PI, 0); c.ellipse(f.x, f.y, R, R * ACH, 0, 0, Math.PI); c.closePath(); c.fill();
    c.globalAlpha = al * .8; c.strokeStyle = mix(f.C, .85); c.lineWidth = 3 * (1 - u) + 1; c.beginPath(); c.arc(f.x, f.y, R, Math.PI, 0); c.stroke(); c.restore(); } }
// quadro de impacto: um instante de fundo preto com riscos claros e os dois em silhueta (só nos golpes mais fortes, com descanso de 7 s)
export const quadro = () => qi && qi.t > .03 && qi.t < .13 ? {f: qi.f, t: 0} : null;

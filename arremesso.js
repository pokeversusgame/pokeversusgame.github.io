// arremesso.js — v174: os treinadores de pé no começo do campo e a Pokébola que sai da mão deles.
// Tudo aqui é só desenho: nada colide, nada muda de lugar na luta e nada vai pela rede.
// As figuras (hd/tr) e as medidas (trmini.js) são geradas por código. v175: tudo em alta e com borda lisa; as medidas continuam em pontos antigos (1 ponto = 3 do mundo).
import * as MI from './trmini.js';
import * as TRN from './treinadores.js';
import {OPC} from './pxopc.js';
import {elipse} from './corpo.js';
import {acende} from './luz.js';
const P = 3, {G, MED} = MI, COR = ['#19D3FF', '#FF3D6E'], cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
// onde cada um fica, no chão livre atrás da saída do próprio Pokémon (conferido arena por arena: fora de água, lava, desnível, mato alto e objetos)
const LUGAR = {stadium: [[1260, 1300], [2610, 1300]], quarry: [[816, 1050], [2334, 1020]], caldera: [[765, 900], [2286, 900]], tidepool: [[846, 850], [2355, 850]],
  glacier: [[816, 830], [2379, 801]], swamp: [[876, 735], [2346, 759]], powerplant: [[765, 880], [2325, 940]], gym: [[864, 913], [2334, 913]], desert: [[816, 720], [2256, 1125]],
  ruins: [[864, 900], [2334, 900]], sky: [[894, 786], [2304, 830]], forest: [[1188, 984], [2664, 972]], meadow: [[864, 885], [2589, 1056]], crystal: [[864, 900], [2334, 900]],
  moon: [[864, 900], [2334, 900]], ship: [[864, 900], [2334, 885]]};
export function lugar(k, A, l) { const q = LUGAR[k] && LUGAR[k][l]; if (q) return {x: q[0], y: q[1]}; const s = A.inicio[l]; return {x: s.x + (l ? 330 : -330), y: s.y}; }

// ---------- imagens ----------
const IM = {}; const existe = id => !!MED[id];
const caminho = (id, cor) => 'hd/tr/' + id + (cor && TRN.COM_COR.has(id) && TRN.CORES.includes(cor) ? '_' + cor : '') + '.webp';
function img(src) { let i = IM[src]; if (!i) { for (const k of Object.keys(IM).slice(0, -3)) delete IM[k]; i = IM[src] = new Image(); i.src = src; } return i; }

// ---------- os dois treinadores ----------
const [J0, J1, J2, J3, J4, J5, J6, J7, J8] = G.joga;
const SEQ = {   // [quadro, segundos, o que acontece ao entrar nele]
  joga: [[J0, .1], [J1, .07], [J2, .11], [J3, .045], [J4, .06], [J5, .07], [J6, .12], [J7, .5], [J8, .12]],
  rapido: [[J2, .055], [J3, .035], [J4, .06], [J5, .06], [J6, .1], [J7, .45], [J8, .12]],
  espera: [[J7, .16], [G.apanha[0], .3], [G.apanha[1], .32], [J8, .08]],
  volta: [[G.volta[0], .05], [G.volta[1], .07], [G.volta[2], 1.2], [J8, .1]],
  aponta: [[G.aponta[0], .09], [G.aponta[1], .07], [G.aponta[2], .46], [J8, .1]],
  abala: [[G.abala[0], .17], [G.abala[1], .3]],
  vibra: [[G.vibra[0], .09], [G.vibra[1], .12], [G.vibra[2], .16], [G.vibra[3], .08], [G.vibra[0], .07], [G.vibra[1], .12], [G.vibra[2], .16], [G.vibra[3], .1]],
  perde: [[G.perde[0], .5], [G.perde[1], .55], [G.perde[2], 1e9]],
  pulo: [[G.vibra[0], .1], [G.vibra[1], .13], [G.vibra[2], .18], [G.vibra[3], .1]], giro: G.giro.map(q => [q, .075]), punho: [[G.punho[0], .15], [G.punho[1], .19]],
  arremesso: [[G.brinca[0], .14], [G.brinca[1], .62], [G.apanha[1], .3]]};
const FORCA = {aponta: 1, abala: 2, vibra: 3, espera: 3, volta: 4, joga: 5, rapido: 5};
export const SOLTA = .325, SOLTA_R = .09;   // do começo do gesto até a bola sair da mão
let LU = null, S = [null, null], efe = [], vb = [], rel = 0;
export function novo(L, arena, A) { LU = L; S = [0, 1].map(l => { const t = L.trn && L.trn[l]; if (!t || !existe(t.id)) return null; const q = lugar(arena, A, l);
  return {l, x: q.x, y: q.y, dir: l ? -1 : 1, im: img(caminho(t.id, t.cor)), nome: l === 0 ? 'YOU' : ((t.classe && t.classe !== 'ONLINE RIVAL' ? t.classe + ' ' : '') + t.nome).slice(0, 24), med: MED[t.id], pose: t.pose || 'pulo', a: null, i: 0, t: 0, r: l * 1.3, pi: 2 + l, al: 1, b: null, bt: -9, ap: -9, fim: 0}; }); efe = []; vb = []; }
export const carrega = () => Promise.race([Promise.all(S.filter(Boolean).map(s => s.im.decode ? s.im.decode().catch(() => {}) : 0)), new Promise(r => setTimeout(r, 1500))]);
export const tem = l => !!S[l];
export const de = l => S[l];
export function acao(l, a, txt) { const s = S[l]; if (!s || s.fim) return; if (s.a && (FORCA[s.a] || 0) > (FORCA[a] || 0)) return; if (a === 'aponta') { if (s.a || rel - s.ap < 2.2) return; s.ap = rel; }
  s.a = a; s.i = 0; s.t = 0; if (txt && (FORCA[a] > 3 || rel - s.bt > 2.6)) { s.b = {txt, t: 0}; s.bt = rel; } }
export function evento(e) { switch (e.tipo) {
  case 'golpe': if (e.f) acao(e.f.lado, 'aponta'); break;
  case 'acerto': if (!e.evento && e.alvo && e.f && (e.crit || e.ef > 1 || e.pesado)) { acao(e.f.lado, 'vibra', e.crit ? 'CRITICAL!' : e.ef > 1 ? 'NICE!' : 'GREAT HIT!'); acao(e.alvo.lado, 'abala', 'HANG ON!'); } break;
  case 'ko': if (e.f) { acao(e.f.lado, 'abala', 'NO!'); acao(1 - e.f.lado, 'vibra', 'YES!'); } break;
  case 'mega': if (e.f) acao(e.f.lado, 'vibra', 'MEGA EVOLVE!'); break;
  case 'tera': if (e.f) acao(e.f.lado, 'vibra', 'TERASTALLIZE!'); break;
  case 'recolhe': if (e.f) acao(e.f.lado, 'volta', e.f.nome.toUpperCase() + ', COME BACK!'); break;
  case 'entra': { const s = e.f && S[e.f.lado]; if (s && !s.fim) { if (s.a !== 'rapido' || s.i < 2) { s.a = 'rapido'; s.i = 2; s.t = 0; } s.b = {txt: 'GO, ' + e.f.nome.toUpperCase() + '!', t: 0}; s.bt = rel; } break; }
  case 'esquiva': if (e.perfeita && e.f) acao(e.f.lado, 'vibra', 'NICE DODGE!'); } }
// ponto do mundo a partir da medida (em pixels da figura, olhando para a direita)
const ponto = (s, i) => ({x: s.x + s.dir * s.med[i] * P, y: s.y + s.med[i + 1] * P});
export const mao = l => S[l] ? ponto(S[l], 0) : null;      // onde a bola é solta
export const maoRaio = l => S[l] ? ponto(S[l], 2) : null;  // bola no braço esticado (chama de volta)
const maoPega = s => ponto(s, 4);

export function anda(dt, L) { rel += dt;
  for (const s of S) { if (!s) continue; s.r += dt; s.t += dt;
    if (L.fim && !s.fim) { s.fim = 1; const v = L.fim.venc; if (v === s.l) { s.a = SEQ[s.pose] ? s.pose : 'pulo'; s.i = s.t = 0; s.tf = 0; } else if (v === 1 - s.l) { s.a = 'perde'; s.i = s.t = 0; s.b = {txt: 'NO WAY...', t: 0}; } }
    if (s.tf != null && (s.tf += dt) > 1.55) { s.tf = null; s.b = {txt: s.l === 0 ? 'WE WON!' : 'TOO EASY!', t: 0}; }   // depois do letreiro do nocaute, com a câmera já no vencedor
    const en = L.entrando && L.entrando[s.l]; if (en && en.t <= SOLTA_R && s.a !== 'rapido' && s.a !== 'joga' && !s.fim) acao(s.l, 'rapido');
    if (s.a) { const Q = SEQ[s.a]; while (s.a && s.t >= Q[s.i][1]) { s.t -= Q[s.i][1]; s.i++; if (s.i >= Q.length) { if (s.fim) s.i = 0; else { s.a = null; s.i = 0; s.t = 0; s.pi = 1.2 + Math.random() * 2.5; } } } }
    else { s.pi -= dt; if (s.pi < -.13) s.pi = 1.6 + Math.random() * 3; }
    if (s.b) { s.b.t += dt; if (s.b.t > 1.35) s.b = null; }
    // meio transparente quando alguém da luta passa por trás ou por cima
    let al = 1; for (const f of L.f) { if (!f || f.fora || f._ent) continue; const dx = Math.abs(f.x - s.x), dy = s.y - (f.y - (f.z || 0)); if (dx < 48 + f.raio && dy > -40 && dy < 110 + f.raio) al = .4; }
    s.al += (al - s.al) * Math.min(1, dt * 9); }
  for (const q of efe) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.g) { q.z += q.vz * dt; q.vz -= q.g * dt; if (q.z < 0) { q.z = 0; q.vz = 0; q.vx *= .5; } } else if (q.vz) q.z += q.vz * dt; }
  if (efe.length) efe = efe.filter(q => q.t < q.d);
  for (const q of vb) q.t += dt; if (vb.length) vb = vb.filter(q => { if (q.t < q.d) return true; const s = S[q.l]; if (s) faisca(q.x1, q.y1, 5, '#fff', 90, .22); return false; }); }
function quadroDe(s) { return s.a ? SEQ[s.a][s.i][0] : LU && LU.esc && LU.esc[s.l] ? J0 : s.pi < 0 ? G.pisca[0] : G.parado[Math.floor(s.r / .3) % 4]; }
function pulo(s) { if (s.a !== 'vibra' && s.a !== 'pulo' && s.a !== 'giro') return 0; if (s.a === 'giro') return Math.abs(Math.sin(s.r * 6)) * 12;
  const Q = SEQ[s.a], i = s.i % 4; if (i !== 1 && i !== 2) return 0; const a = Q[1][1], b = Q[2][1], u = ((i === 2 ? a : 0) + s.t) / (a + b); return Math.sin(Math.PI * cl(u)) * (s.a === 'pulo' ? 42 : 27); }
export const y = l => S[l] ? S[l].y : 0;
export function sombra(c, V) { for (const s of S) { if (!s || fora(V, s.x, s.y, 120)) continue; const h = pulo(s), k = 1 - h / 90; elipse(c, s.x + 3, s.y - 2, 36 * k, 12 * k, '#05040A', .4 * s.al); } }
const fora = (V, x, y, m) => V && (x < V.x - m || x > V.x + V.w + m || y < V.y - m || y > V.y + V.h + m + 60);
export function desenha(c, l, V) { const s = S[l]; if (!s || !s.im.complete || !s.im.naturalWidth || fora(V, s.x, s.y, 180)) return; const q = quadroDe(s), W = MI.W * MI.E, H = MI.H * MI.E;
  c.save(); c.imageSmoothingEnabled = true; c.globalAlpha *= s.al; c.translate(s.x, s.y - pulo(s)); if (s.dir < 0) c.scale(-1, 1); c.drawImage(s.im, q % MI.COL * W, (q / MI.COL | 0) * H, W, H, -MI.OX * P, -MI.OY * P, MI.W * P, MI.H * P); c.restore();
  if (s.a === 'arremesso' && s.i === 1) { const u = s.t / SEQ.arremesso[1][1], p = ponto(s, 7); bola(c, p.x, p.y - 12 - Math.sin(Math.PI * u) * 66, u * 14, s.al); } }

// ---------- a Pokébola: esfera lisa girando em 24 posições, e aberta em 3 ----------
const RB = 12.5, EB = 2, LB = 21, NB = 2 * LB * EB, TOM = {v: [[122, 20, 40], [214, 40, 48], [244, 78, 66]], b: [[126, 134, 164], [206, 212, 226], [248, 250, 255]], p: [[14, 11, 22], [30, 26, 40], [60, 54, 78]]}; let ROLA = null, ABERTA = null;
const sv = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, ent = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const tela = (w, h) => { const v = document.createElement('canvas'); v.width = w; v.height = h; return v; };
// parte: 0 inteira, 1 só a tampa, 2 só o fundo
function esfera(ang, parte) { const v = tela(NB, NB), k = v.getContext('2d'), im = k.createImageData(NB, NB), d = im.data, ca = Math.cos(ang), sa = Math.sin(ang), ct = Math.cos(.42), st = Math.sin(.42), o = NB / 2, R = RB * EB, aa = 1 / R;
  for (let j = 0; j < NB; j++) for (let i = 0; i < NB; i++) { let x = (i + .5 - o) / R, y = (o - j - .5) / R; const m = Math.hypot(x, y), bo = cl((1 + 2.1 / RB - m) / aa + .5); if (!bo) continue; const den = cl((1 - m) / aa + .5); if (m > .999) { x *= .999 / m; y *= .999 / m; }
    const z = Math.sqrt(Math.max(0, 1 - x * x - y * y)), X = ca * x + sa * y, Y0 = -sa * x + ca * y, Y = ct * Y0 - st * z, Z = st * Y0 + ct * z; let al = bo;
    if (parte === 1) al *= cl((Y + .02) / aa / 1.4 + .5); else if (parte === 2) al *= cl((.02 - Y) / aa / 1.4 + .5); if (al <= 0) continue;
    const l = x * -.42 + y * .66 + z * .62, tom = T => l < .5 ? ent(T[0], T[1], sv(-.35, .5, l)) : ent(T[1], T[2], sv(.5, .95, l)); let c = ent(tom(TOM.b), tom(TOM.v), cl(Y / aa / 1.4 + .5)); const bt = Math.hypot(X, Y);
    c = ent(c, tom(TOM.p), cl((.13 - Math.abs(Y)) / aa / 1.4 + .5)); if (Z > 0) { c = ent(c, tom(TOM.p), cl((.44 - bt) / aa / 1.4 + .5)); c = ent(c, tom(TOM.b), cl((.29 - bt) / aa / 1.4 + .5)); c = ent(c, [150, 158, 182], .8 * cl((.035 - Math.abs(bt - .17)) / aa / 1.4 + .5)); }
    c = ent(c, [255, 255, 255], .85 * (1 - sv(.1, .26, Math.hypot((x + .4) * 1.1, (y - .52) * 1.5)))); c = ent([18, 12, 24], c, den); const q = (j * NB + i) * 4; d[q] = c[0]; d[q + 1] = c[1]; d[q + 2] = c[2]; d[q + 3] = al * 255; }
  k.putImageData(im, 0, 0); return v; }
function monta() { ROLA = Array.from({length: 24}, (_, i) => esfera(i / 24 * Math.PI * 2, 0)); const fu = esfera(0, 2), ta = esfera(0, 1);
  ABERTA = [.32, .85, 1.35].map(a => { const v = tela(NB + 24, NB + 40), k = v.getContext('2d'), cx = v.width / 2, cy = v.height - NB / 2, R = RB * EB; k.save(); k.translate(cx - R * .92, cy - R * .1); k.rotate(-a); k.translate(-cx + R * .92, -cy + R * .1); k.drawImage(ta, cx - NB / 2, cy - NB / 2); k.restore();
    const g = k.createRadialGradient(cx, cy + 1, 1, cx, cy + 1, R); g.addColorStop(0, '#ffffff'); g.addColorStop(.6, '#dcf8ff'); g.addColorStop(1, '#7fd8ff'); k.fillStyle = '#120c18'; k.beginPath(); k.ellipse(cx, cy + 1, R + 3, R * .4 + 3, 0, 0, 7); k.fill(); k.drawImage(fu, cx - NB / 2, cy - NB / 2); k.fillStyle = g; k.beginPath(); k.ellipse(cx, cy + 1, R * .93, R * .34, 0, 0, 7); k.fill(); return v; }); }
export function bola(c, x, y, k, al = 1) { if (!ROLA) monta(); const v = ROLA[((Math.round(k * 1.5) % 24) + 24) % 24]; c.save(); c.imageSmoothingEnabled = true; c.globalAlpha *= al; c.drawImage(v, x - LB, y - LB, 2 * LB, 2 * LB); c.restore(); }
function aberta(c, x, y, k, dir) { if (!ABERTA) monta(); const v = ABERTA[k], w = v.width / EB, h = v.height / EB; c.save(); c.imageSmoothingEnabled = true; c.translate(x, y); if (dir < 0) c.scale(-1, 1); c.drawImage(v, -w / 2, LB - 12 - h, w, h); c.restore(); }

// ---------- luz macia, faíscas, poeira, rastro ----------
const LUZ = {}; function brilho(cor) { if (LUZ[cor]) return LUZ[cor]; const v = LUZ[cor] = tela(128, 128), k = v.getContext('2d'), g = k.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, cor); g.addColorStop(.35, cor + 'a0'); g.addColorStop(.7, cor + '30'); g.addColorStop(1, cor + '00'); k.fillStyle = g; k.fillRect(0, 0, 128, 128); return v; }
function luz(c, x, y, R, cor, al) { c.save(); c.imageSmoothingEnabled = true; c.globalCompositeOperation = 'lighter'; c.globalAlpha = cl(al); c.drawImage(brilho(cor), x - R, y - R, 2 * R, 2 * R); c.restore(); }
const estrela = (c, x, y, r) => { const q = r * .26; c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x + q * .5, y - q * .5, x + r, y); c.quadraticCurveTo(x + q * .5, y + q * .5, x, y + r); c.quadraticCurveTo(x - q * .5, y + q * .5, x - r, y); c.quadraticCurveTo(x - q * .5, y - q * .5, x, y - r); c.fill(); };
function faisca(x, y, n, cor, v, d, o = {}) { if (OPC.calmo) n = Math.ceil(n / 2); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .6, k = v * (.55 + Math.random() * .6); efe.push({x, y, z: 0, vx: Math.cos(a) * k, vy: Math.sin(a) * k * (o.chao ? .4 : 1), vz: o.vz || 0, t: 0, d: d * (.7 + Math.random() * .6), cor, k: o.k || 1, tipo: o.tipo || 'f'}); } }
function poeira(x, y, n, v) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .5; efe.push({x: x + Math.cos(a) * 9, y: y + Math.sin(a) * 4, z: 2, vx: Math.cos(a) * v * (.6 + Math.random() * .5), vy: Math.sin(a) * v * .35, vz: 18 + Math.random() * 26, t: 0, d: .3 + Math.random() * .25, cor: i % 2 ? '#EFE6D4' : '#D8CCB4', k: 1 + Math.random() * 1.4, tipo: 'p'}); } }
export function frente(c, V) { if (vb.length) for (const q of vb) { const u = q.t / q.d, x = q.x0 + (q.x1 - q.x0) * u, y = q.y0 + (q.y1 - q.y0) * u - Math.sin(Math.PI * u) * 90; rastro(c, k => { const w = u - k * .05; return w < 0 ? null : [q.x0 + (q.x1 - q.x0) * w, q.y0 + (q.y1 - q.y0) * w - Math.sin(Math.PI * w) * 90]; }, COR[q.l]); bola(c, x, y, -u * 20 * (q.l ? -1 : 1)); }
  if (efe.length) { c.save(); for (const q of efe) { if (fora(V, q.x, q.y, 40)) continue; const u = q.t / q.d, X = q.x, Y = q.y - q.z; c.fillStyle = q.cor;
    if (q.tipo === 'p') { c.globalAlpha = .6 * (1 - u) * (1 - u * .4); const r = (3 + q.k * 3.4) * (.75 + u * .7); c.beginPath(); c.arc(X, Y, r, 0, 7); c.arc(X + r * .75, Y + r * .3, r * .62, 0, 7); c.arc(X - r * .8, Y + r * .28, r * .55, 0, 7); c.fill(); }
    else { c.globalAlpha = 1 - u * u; estrela(c, X, Y, (q.k ? 8.5 : 4.5) * (1 - u * .65)); } } c.restore(); } }
// fita que afina para trás: cor do lado por fora, branco por dentro
function rastro(c, pos, cor) { const L = [pos(.2)]; for (let k = 1; k <= 8; k++) { const p = pos(k); if (!p) break; L.push(p); } if (!L[0] || L.length < 2) return; c.save(); c.lineCap = 'round'; for (const [h, l, a] of [[cor, 15, .5], ['#ffffff', 7, .85]]) { c.strokeStyle = h; for (let i = 1; i < L.length; i++) { const q = 1 - i / 9; c.globalAlpha = a * q; c.lineWidth = l * q; c.beginPath(); c.moveTo(L[i - 1][0], L[i - 1][1]); c.lineTo(L[i][0], L[i][1]); c.stroke(); } } c.restore(); }
export function falas(c, V, FONTE, L) { if (L.t < .8) for (const s of S) if (s && !fora(V, s.x, s.y, 0)) { c.save(); c.globalAlpha = .95 * cl((.8 - L.t) * 3) * s.al; c.font = `800 italic 17px ${FONTE}`; c.textAlign = 'center'; c.textBaseline = 'top'; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = '#0B0E14'; c.strokeText(s.nome, s.x, s.y + 12); c.fillStyle = COR[s.l]; c.fillText(s.nome, s.x, s.y + 12); c.restore(); }
  for (const s of S) { if (!s || !s.b || fora(V, s.x, s.y, 0)) continue; const b = s.b, u = b.t, a = Math.min(1, u * 9, (1.35 - u) * 5), sob = Math.min(1, u * 8), y = s.y - s.med[6] * P - 16 - pulo(s) - sob * 6 + 6;
  c.save(); c.globalAlpha = cl(a) * Math.max(.5, s.al); c.font = `800 italic 25px ${FONTE}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; const w = c.measureText(b.txt).width / 2; const x0 = s.x - (s.fim ? 0 : s.dir * 66), x = V ? Math.max(V.x + w + 12, Math.min(V.x + V.w - w - 12, x0)) : x0; c.lineWidth = 7; c.strokeStyle = '#0B0E14'; c.strokeText(b.txt, x, y); c.fillStyle = '#fff'; c.fillText(b.txt, x, y); c.fillStyle = COR[s.l]; c.fillRect(x - w, y + 7, w * 2, 3); c.restore(); } }

// ---------- ENTRADA: a bola voa em arco, quica, abre num clarão e o Pokémon se forma branco e ganha a cor ----------
// f._ent={t,d,s}: s = instante (em t) em que a bola sai da mão. Devolve o que o desenho do lutador precisa.
export function entrada(c, f, en, som, V) { const t = en.t - (en.s || 0), l = f.lado, s = S[l], dir = s ? s.dir : l ? -1 : 1, gx = f.x, gy = f.y - f.z, r = f.raio, lc = COR[l];
  if (t < 0) return {oculto: 1};
  if (!s) return salta(c, f, en, t, som);
  const rap = en.d < 1, VO = rap ? .28 : .4, QU = rap ? .05 : .1, AB = VO + QU, FO = AB + .06, x1 = gx - dir * r * .15, y1 = gy + 2, m = en.m || (en.m = mao(l)), H = 74 + Math.abs(x1 - m.x) * .13, h0 = s.y - m.y;
  if (!en.som) { en.som = 1; som('anim/se/PRSFX- Agility.wav', .28, 1.3); }
  const pos = u => [m.x + (x1 - m.x) * u, s.y + (y1 - s.y) * u, h0 * (1 - u) + 4 * H * u * (1 - u) + 9];
  if (t < VO) { const u = t / VO, [x, yc, z] = pos(u); elipse(c, x, yc, 15, 6, '#05040A', .32); rastro(c, k => { const w = u - k * .035; if (w < 0) return null; const p = pos(w); return [p[0], p[1] - p[2]]; }, lc); bola(c, x, yc - z, dir * u * (rap ? 16 : 26)); return {oculto: 1}; }
  if (!en.caiu) { en.caiu = 1; poeira(x1, y1, 7, 90); }
  if (t < AB) { const u = (t - VO) / QU; elipse(c, x1, y1, 15, 6, '#05040A', .36); bola(c, x1, y1 - 12 - Math.sin(Math.PI * u) * (rap ? 9 : 21), dir * u * 3); return {oculto: 1}; }
  if (!en.abriu) { en.abriu = 1; acende(gx, gy, 380, 'NORMAL', 1, .8); som('anim/se/PRSFX- Light Screen.wav', .3, 1.15); faisca(x1, y1 - 24, 12, '#ffffff', 330, .4, {k: 1}); faisca(x1, y1 - 24, 8, lc, 230, .5); poeira(gx, gy + 2, 10, 170); }
  const a = t - AB, u = cl((t - FO) / .17), v = cl((t - FO - .17) / .3), R = r * 1.5 + 34;
  if (!OPC.calmo) luz(c, x1, y1 - r * .6, R * (.7 + Math.min(1, a / .08) * .5), '#dff6ff', a < .05 ? a / .05 : .95 * (1 - cl((a - .05) / .3)));   // clarão local
  for (const [d, k, al] of [[0, 1, .95], [.07, .8, .7]]) { const w = cl((a - d) / .42); if (w > 0 && w < 1) elipse(c, gx, gy, r * .5 + (r * 1.6 + 26) * k * (1 - (1 - w) ** 2), (r * .5 + (r * 1.6 + 26) * k * (1 - (1 - w) ** 2)) * .36, d ? lc : '#ffffff', al * (1 - w), true); }
  if (a < .26) aberta(c, x1, y1, a < .04 ? 0 : a < .09 ? 1 : 2, dir);
  if (a > .22 && !en.voltou) { en.voltou = 1; const p = maoPega(s); vb.push({l, t: 0, d: .4, x0: x1, y0: y1 - 15, x1: p.x, y1: p.y}); if (s.a === 'joga' || s.a === 'rapido' || !s.a) { s.a = 'espera'; s.i = 0; s.t = 0; } }
  if (t < FO) return {oculto: 1};
  // energia em espiral que sobe em volta do corpo enquanto ele se forma
  if (u < 1 || v < .5) { const n = OPC.calmo ? 6 : 12, alt = f._hS || r * 2.6, w = (t - FO) / .32; c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const k = (w + i / n) % 1, an = i * 2.4 + t * 13, rx = r * (1.25 - k * .5); c.globalAlpha = cl(1.3 - w) * (1 - k * .7); c.fillStyle = i % 3 ? '#ffffff' : lc; estrela(c, gx + Math.cos(an) * rx, gy - k * alt * 1.15 + Math.sin(an) * rx * .3, i % 2 ? 7 : 4.5); } c.restore(); }
  if (u < 1) return {rev: u, tinta: '#ffffff', alfa: 1, borda: lc};
  return {alfa: 1, tinta: v < 1 ? `rgba(255,255,255,${(1 - v * v).toFixed(3)})` : null, dy: -Math.sin(Math.PI * cl(v * 1.25)) * 15}; }
// Pokémon sem treinador (captura, treino): cai do alto, bate no chão e levanta poeira
function salta(c, f, en, t, som) { const Q = .34, gx = f.x, gy = f.y - f.z, r = f.raio, u = cl(t / Q); if (u < 1) { elipse(c, gx, gy, r * (.4 + .6 * u), r * .36 * (.4 + .6 * u), '#05040A', .15 + .3 * u); return {cai: 1, alfa: Math.min(1, u * 4), tinta: null, dy: -(1 - u * u) * 520}; }
  if (!en.abriu) { en.abriu = 1; en.bateu = 1; som('anim/se/PRSFX- Rock Throw2.wav', .22, .8); poeira(gx, gy + 3, 16, 260); }
  const v = cl((t - Q) / .4); if (v < 1) elipse(c, gx, gy, r * (.9 + 1.5 * v), r * .36 * (.9 + 1.5 * v), '#ffffff', .8 * (1 - v), true); return {alfa: 1, tinta: null, dy: -Math.abs(Math.sin(Math.PI * Math.min(1, v * 1.4))) * 12 * (v < .72 ? 1 : 0)}; }

// ---------- RECOLHER: o treinador estica o braço, o raio alcança o Pokémon, que vira luz e corre pelo raio até a bola ----------
export function recolher(c, q, desenhaCorpo, hS, tempo) { const u = cl(q.t / q.d), s = S[q.lado], m = s ? maoRaio(q.lado) : {x: q.x + (q.lado ? 1 : -1) * 90, y: q.y - 260}, x1 = q.x, y1 = q.y - Math.min(hS * .5, 60);
  const al = cl(u / .16), f = cl((u - .24) / .56), fim = cl((u - .8) / .2);
  if (f < 1) { const topo = q.y - hS * 1.3 * (1 - f); c.save(); c.beginPath(); c.rect(q.x - 400, topo, 800, q.y + 60 - topo); c.clip(); desenhaCorpo(u < .1 ? '#ffd9d2' : '#ff5648'); c.restore(); if (f > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = '#fff'; c.globalAlpha = .9; c.beginPath(); c.ellipse(q.x, topo, q.raio * 1.1, 3.2, 0, 0, 7); c.fill(); c.restore(); }
    if (f > 0 && Math.random() < .8) efe.push({x: q.x + (Math.random() - .5) * q.raio * 1.8, y: topo, z: 0, vx: (m.x - q.x) * .9, vy: (m.y - topo) * .9, vz: 0, t: 0, d: .3, cor: Math.random() < .5 ? '#ffffff' : '#ff8a7a', k: 0, tipo: 'f'}); }
  // raio: miolo branco, casca vermelha, pulsos correndo para a mão
  const a0 = fim, bx = m.x + (x1 - m.x) * al * (1 - a0), by = m.y + (y1 - m.y) * al * (1 - a0), D = Math.hypot(bx - m.x, by - m.y); c.save(); c.lineCap = 'round';
  const traco = (h, w, a) => { c.globalAlpha = a; c.strokeStyle = h; c.lineWidth = w; c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(bx, by); c.stroke(); }; traco('#ff3a34', 15, .32); traco('#ff3a34', 10, .75); traco('#ffe9e4', 4.5, 1);
  c.fillStyle = '#ffd2ca'; for (let i = 0, n = Math.ceil(D / 60); i < n; i++) { const k = (i + 1 - (tempo * 7) % 1) * 60 / Math.max(D, 1); if (k <= 0 || k >= 1) continue; c.globalAlpha = .9; c.beginPath(); c.ellipse(m.x + (bx - m.x) * k, m.y + (by - m.y) * k, 11, 6.5, Math.atan2(by - m.y, bx - m.x), 0, 7); c.fill(); } c.restore();
  if (!OPC.calmo) luz(c, m.x, m.y, 40, '#ffb8ae', .8 * (1 - fim)); const w = cl(u / .5); if (w < 1) elipse(c, q.x, q.y, q.raio * (1.7 - w * .9), q.raio * (1.7 - w * .9) * .36, '#ff8a7a', .8 * (1 - w), true); }

// quem está trocando de Pokémon: a câmera põe o treinador no quadro enquanto recolhe e arremessa
export function trocando(l, L) { const s = S[l], f = L.f[l]; if (!s || s.fim || LU !== L) return null; return s.a === 'volta' || L.entrando && L.entrando[l] || f && f._ent && f._ent.d < 1 && f._ent.t < .55 ? s : null; }
export const visivel = (l, V) => !!S[l] && !fora(V, S[l].x, S[l].y, -30);
// ---------- câmera: na abertura vai a cada treinador (com a bola e o Pokémon no quadro); no fim, ao vencedor ----------
export const ENT0 = [-.5, -1.95], ENT_D = 1.12;   // instante em que cada bola sai, contado da abertura (3,2 s antes de a luta começar)
export function foco(L, T, larg, alt) { const l = T < 1.5 ? 0 : T < 2.95 ? 1 : -1; if (l < 0) return null; const f = L.f[l], s = S[l]; if (!f || f.fora) return null; if (!s) return {x: f.x, y: f.y - f.raio * 1.4, z: 5 / 3, snap: T < .08};
  const v = Math.min(larg / (Math.abs(f.x - s.x) + 230), alt / (Math.abs(f.y - s.y) + 250)), z = [2, 5 / 3, 4 / 3, 1, .75].find(n => n <= v) || .75; return {x: (f.x + s.x) / 2 + s.dir * 10, y: (f.y + s.y) / 2 - 62, z, snap: T < .08}; }
export function focoFim(L, larg, alt) { if (!L.fim) return null; const l = L.fim.venc, s = S[l], f = L.f[l]; if (!s) return null; const perto = f && !f.fora && f.hp > 0 && Math.hypot(f.x - s.x, f.y - s.y) < 760, x = perto ? (f.x + s.x) / 2 : s.x + s.dir * 90, v = Math.min(larg / ((perto ? Math.abs(f.x - s.x) : 0) + 300), alt / ((perto ? Math.abs(f.y - s.y) : 0) + 270)); return {x, y: (perto ? (f.y + s.y) / 2 : s.y) - 60, z: [5 / 3, 4 / 3, 1, .75].find(n => n <= v) || .75}; }

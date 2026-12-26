// v164 AMBIENTE: o cenário responde à luta (v175: em curvas lisas).
//  - choque de golpes: a arena escurece na disputa de feixes, o chão acende no ponto de contato e a fumaça depende dos tipos (fogo × água = vapor)
//  - água: quem nada deixa rastro e ondas; golpe elétrico deixa faíscas na superfície por 2,4 s
//  - ginásio: torcida no tapete e placar na parede reagem a nocaute e a choque
import {registrar} from './pxreg.js';
import {pal} from './fx.js';
import {emAgua} from './mapa.js';
import * as TRN from './treinadores.js';

const N = 3, TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
let L0 = null, puf = [], cac = [], ond = [], fai = [], luzes = [], escuro = 0, festa = 0, tempo = 0, ult = new Map();
const VAPOR = ['#FFFFFF', '#DDE9F2', '#A9BFD0'], FUMO = ['#8A8078', '#5C544E', '#332E2B'], POEIRA = ['#F0DCB0', '#C9A86A', '#8A6C3A'];

// nuvem redonda com luz em cima e barriga escura, desenhada uma vez por cor (r em pontos antigos, 1 ponto = 3 do mundo)
const bolas = new Map();
function nuvem(cores) {
  const k = cores.join(); let cv = bolas.get(k); if (cv) return cv;
  if (bolas.size > 40) bolas.clear();
  cv = document.createElement('canvas'); cv.width = cv.height = 96; const c = cv.getContext('2d'), B = [[48, 49, 27], [27, 57, 18], [69, 57, 19], [43, 34, 19], [60, 38, 16]];
  const pinta = (dx, dy, f, cor) => { c.fillStyle = cor; c.beginPath(); for (const [x, y, r] of B) { c.moveTo(x + dx + r * f, y + dy); c.arc(x + dx, y + dy, r * f, 0, TAU); } c.fill(); };
  pinta(0, 0, 1, cores[2]); c.globalCompositeOperation = 'source-atop'; pinta(-2, -5, .96, cores[1]); pinta(-6, -12, .68, cores[0]);
  bolas.set(k, cv); return cv;
}
const fumaca = (x, y, cores, n, forca) => { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(20, 90) * forca; puf.push({x: x + Math.cos(a) * 14, y: y + Math.sin(a) * 9, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .5 - rnd(20, 60), r: rnd(3, 6.5) * forca, cores, t: -rnd(0, .12), d: rnd(.6, 1.05)}); } if (puf.length > 90) puf.splice(0, puf.length - 90); };
const cacos = (x, y, cores, n, forca) => { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(90, 260) * forca; cac.push({x, y, z: rnd(4, 26), vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6, vz: rnd(120, 330), cor: cores[i % cores.length], s: Math.random() < .3 ? 5.5 : 3.2, g: rnd(0, TAU), vg: rnd(-14, 14), t: 0, d: rnd(.45, .9)}); } if (cac.length > 140) cac.splice(0, cac.length - 140); };

function choque(e) {
  const a = e.ga && e.ga.t, b = e.gb && e.gb.t; if (!a || !b) return;
  const tem = (...t) => t.includes(a) && t.includes(b) || t.length === 1 && (a === t[0] || b === t[0]), y = e.y - (e.corpo ? 0 : 30), A = pal(a), B = pal(b), k = e.explode ? 1.7 : e.forte || e.luta ? 1.25 : .85, n = Math.round(9 * k);
  if (tem('FIRE', 'WATER') || tem('FIRE', 'ICE')) { fumaca(e.x, y, VAPOR, n * 2, k * 1.15); cacos(e.x, y, ['#BFF1FF', A[1], B[1]], n, k); }
  else if (tem('FIRE', 'GRASS') || tem('FIRE', 'BUG')) { fumaca(e.x, y, FUMO, n, k); cacos(e.x, y, ['#FFB03A', '#E8421A', '#8BE04A'], n * 2, k); }
  else if (tem('ELECTRIC', 'WATER')) { cacos(e.x, y, ['#FFE84A', '#FFFFFF', '#5FB8FF'], n * 2, k); fai.push({x: e.x, y: e.y, t: 0, d: 1.2, R: 95, livre: true}); }
  else if (tem('ROCK') || tem('GROUND')) { fumaca(e.x, y, POEIRA, n, k); cacos(e.x, y, [A[1], B[1], '#6E5A20'], n * 2, k); }
  else { fumaca(e.x, y, A, n >> 1, k * .8); fumaca(e.x, y, B, n >> 1, k * .8); cacos(e.x, y, [A[0], A[1], B[0], B[1]], n * 2, k); }
  luzes.push({x: e.x, y: e.y, t: 0, d: .7, R: 190 * k, cor: A[1]});
  if (e.explode || e.venceu != null) festa = Math.max(festa, 1.6);
}
function evento(e, L) { L0 = L;
  if (e.tipo === 'choque') choque(e);
  else if (e.tipo === 'raioAgua') { const v = fai.find(q => Math.hypot(q.x - e.x, q.y - e.y) < 70 && !q.livre); if (v) v.t = Math.min(v.t, .1); else if (fai.length < 6) fai.push({x: e.x, y: e.y, t: 0, d: 2.4, R: 120}); }
  else if (e.tipo === 'ko') festa = 3.2;
}
function update(dt, L) {
  if (L !== L0) { limpar(); L0 = L; } tempo += dt; festa = Math.max(0, festa - dt);
  const l = L.duelo[0] && L.duelo[0].feixe && L.duelo[0].feixe.luta; escuro = Math.max(0, Math.min(1, escuro + (l ? dt * 5 : -dt * 3)));
  for (const f of L.f) { if (!f) continue; const u = ult.get(f), na = f.vivo && !f.fora && !(f.z > 4) && (f.fluido === 'agua' || f.mergulho > 0 || f.solo === 'agua');
    if (!u || !na) { ult.set(f, {x: f.x, y: f.y, p: 0}); continue; }
    const dx = f.x - u.x, dy = f.y - u.y, d = Math.hypot(dx, dy); u.x = f.x; u.y = f.y; if (d > 120) continue; u.p += d;
    if (d > .01) { u.ux = dx / d; u.uy = dy / d; } u.q = (u.q || 0) + dt;
    if (u.p > 24) { u.p = 0; const r = f.raio * .7; ond.push({x: f.x, y: f.y, r, t: 0, d: .95, raso: f.solo === 'agua'});
      for (const s of [-1, 1]) ond.push({esp: 1, x: f.x - u.uy * r * .6 * s, y: f.y + u.ux * r * .3 * s, vx: -u.uy * s * 46 - u.ux * 24, vy: u.ux * s * 28 - u.uy * 14, t: 0, d: .8}); }
    else if (u.q > .9) { u.q = 0; ond.push({x: f.x, y: f.y, r: f.raio * .8, t: 0, d: 1.1}); } }
  if (ond.length > 90) ond.splice(0, ond.length - 90);
  const vive = a => { for (let i = a.length - 1; i >= 0; i--) { a[i].t += dt; if (a[i].t >= a[i].d) a.splice(i, 1); } };
  vive(puf); vive(cac); vive(ond); vive(fai); vive(luzes);
  for (const p of puf) if (p.t > 0) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 2.4 * dt; p.vy *= 1 - 1.6 * dt; }
  for (const p of cac) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 900 * dt; if (p.z < 0) { p.z = 0; p.vz *= -.35; p.vx *= .5; p.vy *= .5; } }
  for (const p of ond) if (p.esp) { p.x += p.vx * dt; p.y += p.vy * dt; }
}
function anel(c, x, y, rx, ry, cor, al) { c.globalAlpha = al; c.strokeStyle = cor; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.stroke(); }
function brilho(c, x, y, R, cor, al) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = al; c.translate(x, y); c.scale(1, .5); const g = c.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, cor); g.addColorStop(.35, cor + '99'); g.addColorStop(1, cor + '00'); c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2); c.restore(); }
function raiozinho(c, x, y, tam, sem) { let a = sem * 6.28, px = x, py = y; c.beginPath(); c.moveTo(px, py); for (let i = 0; i < 5; i++) { a += Math.sin(sem * 97 + i * 2.3) * 1.3; px += Math.cos(a) * tam * 3 / 13; py += Math.sin(a) * tam * 3 / 22; c.lineTo(px, py); } c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#E0A800'; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#FFF7A0'; c.lineWidth = 3; c.stroke(); }

// ---------- ginásio ----------
let povo = null;   // hd/gente.webp: 12 pessoas x 2 poses (parada e de braço para o alto), células de 168
const DIG = {0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111'};
const GENTE = Array.from({length: 18}, (_, i) => ({x: i < 9 ? 290 + i * 92 : 1590 + (i - 9) * 98, y: 212 + (i * 37 % 5) * 6, i}));
function torcida(c) {
  if (!povo) { povo = new Image(); povo.src = 'hd/gente.webp'; } if (!povo.complete || !povo.naturalWidth) return; const S = 130;
  for (const p of GENTE) { const q = Math.sin(tempo * 9 + p.i * 1.7), an = festa > 0 ? Math.abs(q) * 30 * Math.min(1, festa) : Math.max(0, Math.sin(tempo * 2 + p.i * 2.1) - .8) * 15;
    c.globalAlpha = .3; c.fillStyle = '#2A0508'; c.beginPath(); c.ellipse(p.x + 2, p.y - 1, 26 - an * .3, 8 - an * .1, 0, 0, TAU); c.fill(); c.globalAlpha = 1; c.drawImage(povo, (p.i * 5 % 12) * 168, festa > 0 && an > 8 ? 168 : 0, 168, 168, p.x - S / 2, p.y - an - S * 50 / 56, S, S); }
  if (festa > 0) for (let i = 0; i < 3; i++) { const u = (tempo * 1.6 + i / 3) % 1, s = Math.floor(tempo * 1.6 + i / 3) * 7 + i * 13, g = GENTE[((s % GENTE.length) + GENTE.length) % GENTE.length]; if (!g || u > .14) continue; const R = 26 * (1 - u * 3); c.fillStyle = '#fff'; c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * .7854, l = k % 2 ? R * .2 : R; c.lineTo(g.x + 24 + Math.cos(a) * l, g.y - 78 + Math.sin(a) * l); } c.fill(); }
}
function placar(c, L) {
  const x0 = 1170, y0 = 18, w = 297, h = 138, v = [0, 1].map(l => L.times[1 - l].filter(f => f.hp <= 0).length), pis = festa > 0 && Math.floor(tempo * 8) % 2;
  const cx = (x, y, l, a, r, cor) => { c.fillStyle = cor; c.beginPath(); c.roundRect(x, y, l, a, r); c.fill(); };
  cx(x0 - 10, y0 - 10, w + 20, h + 20, 16, '#10131F'); cx(x0 - 5, y0 - 5, w + 10, h + 10, 12, '#6C779A'); cx(x0, y0, w, h, 9, '#161B2E'); cx(x0 + 3, y0 + 3, w - 6, 26, 7, 'rgba(255,255,255,.05)');
  for (let i = 0; i < 17; i++) { c.fillStyle = (i + (pis ? 1 : 0)) % 2 ? '#FFE08A' : festa > 0 ? '#E8423A' : '#6E5A2A'; for (const y of [y0 + 11, y0 + h - 11]) { c.beginPath(); c.arc(x0 + 10 + i * 17.3, y, 4.6, 0, TAU); c.fill(); } }
  v.forEach((n, l) => { const d = DIG[Math.min(6, n)], x = x0 + (l ? 189 : 48), cor = l ? '#FF5C7A' : '#4FD2FF'; for (let k = 0; k < 15; k++) cx(x + k % 3 * 21, y0 + 27 + Math.floor(k / 3) * 17, 18.5, 14.5, 5, d[k] === '1' ? cor : '#232A42'); });
  c.fillStyle = '#FFE08A'; for (const y of [54, 87]) { c.beginPath(); c.arc(x0 + 148.5, y0 + y, 7, 0, TAU); c.fill(); }
}
function desenhar(c, cam) { const L = L0; if (!L) return; c.save(); c.imageSmoothingEnabled = true;
  if (cam === 'chao') {
    if (L.mapa && L.mapa.nome === 'Gym') { torcida(c); placar(c, L); c.globalAlpha = 1; }
    if (ond.length) for (const p of ond) { const u = p.t / p.d; if (p.esp) { c.globalAlpha = 1 - u * u; c.fillStyle = '#FFFFFF'; c.beginPath(); c.ellipse(p.x, p.y, 6 - u * 3, 3.4 - u * 1.8, 0, 0, TAU); c.fill(); } else { const r = p.r * (.7 + u * (p.raso ? .7 : 1.5)); anel(c, p.x, p.y, r, r * .4, '#F2FCFF', (1 - u) * .9); } }
    if (escuro > 0) { c.globalAlpha = .56 * escuro; c.fillStyle = '#060A1C'; c.fillRect(-3000, -3000, 9000, 8000); }
    const l = L.duelo[0] && L.duelo[0].feixe && L.duelo[0].feixe.luta, o = L.duelo[1] && L.duelo[1].feixe;
    if (l && o && l.x != null) { const R = 230 + Math.sin(tempo * 26) * 16 + l.t * 40; brilho(c, l.x, l.y + 12, R, pal(L.duelo[0].feixe.g.t)[1], .75); brilho(c, l.x, l.y + 12, R * .8, pal(o.g.t)[1], .6); }
    for (const q of luzes) brilho(c, q.x, q.y + 10, q.R, q.cor, .8 * (1 - q.t / q.d));
    for (const q of fai) { const n = q.t < .3 ? 16 : Math.ceil(12 * (1 - q.t / q.d)), pq = Math.floor(tempo * 14); for (let i = 0; i < n; i++) { const h = Math.abs(Math.sin((pq + i * 17) * 12.9898 + q.x) * 43758.5) % 1, h2 = Math.abs(Math.sin((pq + i * 31) * 78.233) * 12543.3) % 1, x = q.x + (h - .5) * 2 * q.R, y = q.y + (h2 - .5) * q.R; if (!q.livre && !(L.mapa.agua && emAgua(L.mapa, x, y))) continue; c.globalAlpha = 1; raiozinho(c, x, y, 58, h); } }
  }
  if (cam === 'atras') for (const p of puf) { if (p.t <= 0) continue; const u = p.t / p.d, r = Math.max(2, p.r * (.7 + u * .9)) * N * 1.25; c.globalAlpha = (u < .4 ? 1 : (1 - u) / .6) * .82; c.drawImage(nuvem(p.cores), p.x - r, p.y - r, 2 * r, 2 * r); }
  if (cam === 'frente') for (const p of cac) { const u = p.t / p.d, a = p.g + p.vg * p.t, s = p.s; c.globalAlpha = Math.min(1, (1 - u) * 3); c.fillStyle = p.cor; c.beginPath(); for (const [q, l] of [[0, 1.25], [1.9, .8], [3.3, 1.1], [4.7, .75]]) c.lineTo(p.x + Math.cos(a + q) * s * l, p.y - p.z + Math.sin(a + q) * s * l); c.fill(); }
  c.restore();
}
function limpar() { puf = []; cac = []; ond = []; fai = []; luzes = []; escuro = 0; festa = 0; ult = new Map(); }

// ---------- bola do choque: metade de cada cor, miolo branco, borda viva ----------
const miolo = {};
export function bolaChoque(c, x, y, R, PA, PB, ang, t, al = 1) {
  R = Math.max(0, Math.min(320, +R || 0)); if (R < 2) return;   // o tamanho pode vir do outro aparelho: sem teto, travaria o desenho
  c.save(); c.globalAlpha = al; c.translate(x, y); c.rotate(ang);
  const n = 56, borda = (a, f) => R * f * (1 + .13 * Math.sin((a + ang) * 7 + t * 38) + .09 * Math.sin((a + ang) * 13 - t * 54)), forma = (f, a0, a1) => { c.beginPath(); const m = Math.ceil(n * (a1 - a0) / TAU); for (let i = 0; i <= m; i++) { const a = a0 + (a1 - a0) * i / m, l = borda(a, f); c.lineTo(Math.cos(a) * l, Math.sin(a) * l); } c.closePath(); c.fill(); };
  for (const [f, k] of [[1, 2], [.87, 1], [.66, 0]]) { c.fillStyle = PA[k]; forma(f, Math.PI / 2 - .02, Math.PI * 1.5 + .02); c.fillStyle = PB[k]; forma(f, -Math.PI / 2, Math.PI / 2); }
  c.fillStyle = '#FFFFFF'; forma(.44, 0, TAU); c.globalCompositeOperation = 'lighter'; const g = miolo.g || (miolo.g = (() => { const v = document.createElement('canvas'); v.width = v.height = 128; const k = v.getContext('2d'), q = k.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.45, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = q; k.fillRect(0, 0, 128, 128); return v; })()); c.globalAlpha = al * .6; c.drawImage(g, -R * .85, -R * .85, R * 1.7, R * 1.7);
  c.restore();
}
export function anelChoque(c, x, y, R, esp, PA, PB, al) {
  R = Math.max(0, Math.min(400, +R || 0)); if (R < 2) return; c.save(); c.globalAlpha = al; const r = Math.max(1, R - esp * 2.5);
  c.lineWidth = esp * 5; for (let i = 0; i < 3; i++) { c.strokeStyle = i % 2 ? PA[1] : PB[1]; c.beginPath(); c.ellipse(x, y, r, r * .62, 0, i * TAU / 3, (i + 1) * TAU / 3); c.stroke(); }
  c.strokeStyle = '#FFFFFF'; c.lineWidth = 3.5; c.beginPath(); c.ellipse(x, y, R, R * .62, 0, 0, TAU); c.stroke(); c.restore();
}
export const camada = registrar({cobre() { return false; }, evento, update, desenhar, limpar});

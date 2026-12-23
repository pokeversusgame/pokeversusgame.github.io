// v170 VIDA DO CENÁRIO: o que se mexe na arena mesmo sem golpe nenhum. Só desenho, em blocos de 3 px do mundo.
// Cada arena tem uma lista curta de "seres" (poeira, brasas, folhas, vaga-lumes, sombra de nuvem...) em ARENA.
// Tudo nasce perto do que a câmera mostra e some sozinho; nada tem colisão, nem tapa os lutadores.
import {registrar} from './pxreg.js';
import {emAgua, emLava, zonaEm} from './mapa.js';
import {OPC} from './pxopc.js';

const N = 3, TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), q3 = v => Math.round(v / N) * N, um = a => a[(Math.random() * a.length) | 0];
const sobeDesce = u => u < .2 ? u / .2 : u > .75 ? (1 - u) / .25 : 1;   // aparece, fica, some
const degrau = a => Math.ceil(Math.max(0, Math.min(1, a)) * 4) / 4;     // transparência em 4 degraus (combina com o pixel)
let L0 = null, seres = [], prox = [], cfg = null;

// parte do mundo que a câmera mostra agora
function vista() { const C = window.__cam, cv = document.getElementById('cv'); if (!C || !cv) return null; const z = C.zE || 1; return {x: -C.tx / z, y: -C.ty / z, w: cv.width / z, h: cv.height / z}; }
const px = (c, x, y, w, h, cor) => { c.fillStyle = cor; c.fillRect(q3(x), q3(y), w, h); };
// procura um ponto da vista que satisfaça a condição (água, lava...); desiste rápido
function ponto(v, L, cond) { for (let i = 0; i < 8; i++) { const x = rnd(v.x, v.x + v.w), y = rnd(v.y, v.y + v.h); if (x > 0 && y > 0 && x < (L.mapa.W || 1600) && y < (L.mapa.H || 900) && (!cond || cond(L, x, y))) return {x, y}; } return null; }
const NA_AGUA = (L, x, y) => !!L.mapa.agua && emAgua(L.mapa, x, y), NA_LAVA = (L, x, y) => !!L.mapa.lava && emLava(L.mapa, x, y);

// manchas grandes e fixas (sombra de nuvem), desenhadas uma vez com a borda em blocos
let nuvemCv = null;
function sombraNuvem() { if (nuvemCv) return nuvemCv; const w = 150, h = 62, cv = nuvemCv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.fillStyle = '#0A1430';
  const B = [[45, 34, 38, 20], [78, 26, 40, 22], [108, 36, 36, 19], [70, 42, 50, 16]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let d = 9; for (const [a, b, r, s] of B) d = Math.min(d, Math.hypot((x - a) / r, (y - b) / s)); if (d < .9 || d < 1.05 && (x + y) % 2) c.fillRect(x, y, 1, 1); } return cv; }

// ---------- seres: nasce(v, L) devolve o ponto e os dados; anda(p, dt); pinta(c, p, u) ----------
const TIPOS = {
  // grão solto que atravessa a tela no vento
  grao: {gr: 5 / 3, cam: 'frente', nasce: (v, L, o) => ({...ponto(v, L), d: rnd(3, 6), vx: rnd(.5, 1) * (o.vx || 14), vy: rnd(-5, 5) + (o.vy || 0), f: rnd(0, TAU), s: Math.random() < .45 ? 6 : 3, cor: um(o.cores)}),
    anda(p, dt) { p.x += p.vx * dt; p.y += (p.vy + Math.sin(p.t * 1.7 + p.f) * 7) * dt; }, pinta(c, p, u) { c.globalAlpha = degrau(sobeDesce(u)) * .85; px(c, p.x, p.y, p.s, 3, p.cor); }},
  // risco baixo de areia ou de vento
  risco: {gr: 4 / 3, cam: 'chao', nasce: (v, L, o) => ({...ponto(v, L), d: rnd(.7, 1.3), vx: rnd(220, 340), n: 3 + (Math.random() * 4 | 0), f: rnd(0, TAU), cor: um(o.cores)}),
    anda(p, dt) { p.x += p.vx * dt; }, pinta(c, p, u) { c.globalAlpha = degrau(sobeDesce(u)) * .75; for (let i = 0; i < p.n; i++) px(c, p.x - i * 12, p.y + Math.sin(p.f + p.t * 5 - i * .6) * 4, 9, 3, p.cor); }},
  // brasa que sobe da lava e esfria
  brasa: {gr: 4 / 3, cam: 'frente', nasce: (v, L) => { const a = ponto(v, L, NA_LAVA); return a && {...a, d: rnd(1.4, 2.8), vy: rnd(-70, -34), f: rnd(0, TAU), s: Math.random() < .3 ? 6 : 3}; },
    anda(p, dt) { p.y += p.vy * dt; p.x += Math.sin(p.t * 3 + p.f) * 18 * dt; }, pinta(c, p, u) { c.globalAlpha = degrau(1 - u * u); px(c, p.x, p.y, p.s, p.s, u < .35 ? '#FFE79A' : u < .65 ? '#FF9A2E' : '#C2331A'); }},
  // bolha que cresce e estoura (lava, brejo)
  bolha: {cam: 'chao', nasce: (v, L, o) => { const a = ponto(v, L, o.lava ? NA_LAVA : o.cond ? o.cond : null); return a && {...a, d: rnd(.8, 1.3), r: rnd(6, 11), cores: o.cores}; }, anda() {},
    pinta(c, p, u) { const [esc, cl, br] = p.cores; c.globalAlpha = 1; if (u < .75) { const r = q3(3 + p.r * u / .75); px(c, p.x - r, p.y - r / 2, r * 2, r + 3, esc); px(c, p.x - r + 3, p.y - r / 2 - 3, r * 2 - 6, r + 6, cl); px(c, p.x - r + 3, p.y - r / 2, 3, 3, br); }
      else { const r = p.r + (u - .75) * 40; c.globalAlpha = degrau((1 - u) * 4); for (let i = 0; i < 6; i++) px(c, p.x + Math.cos(i * TAU / 6) * r, p.y + Math.sin(i * TAU / 6) * r * .5 - 3, 3, 3, br); } }},
  // cintilar de água, gelo, cristal: uma cruz que abre e fecha devagar
  cintila: {cam: 'chao', nasce: (v, L, o) => { const a = ponto(v, L, o.agua ? NA_AGUA : null); return a && {...a, d: rnd(.9, 1.6), g: o.agua ? 0 : Math.random() < .35 ? 3 : 2, cor: um(o.cores), ag: o.agua}; }, anda(p, dt) { if (p.ag) p.x += 7 * dt; },
    pinta(c, p, u) { const k = Math.sin(u * Math.PI); c.globalAlpha = degrau(k) * .85; if (p.ag) { const w = q3(6 + 15 * k); px(c, p.x - w / 2, p.y, w, 3, p.cor); px(c, p.x - w / 2 + 9, p.y + 6, q3(w * .6), 3, p.cor); return; } const r = Math.round(p.g * k); px(c, p.x, p.y, 3, 3, '#FFFFFF'); for (let i = 1; i <= r; i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) px(c, p.x + a * i * 3, p.y + b * i * 3, 3, 3, p.cor); }},
  // floco de neve
  neve: {cam: 'frente', nasce: (v, L) => ({x: rnd(v.x - 60, v.x + v.w), y: rnd(v.y - 40, v.y + v.h * .8), d: rnd(3, 5), vy: rnd(24, 48), f: rnd(0, TAU), s: Math.random() < .3 ? 6 : 3}),
    anda(p, dt) { p.y += p.vy * dt; p.x += (12 + Math.sin(p.t * 1.5 + p.f) * 16) * dt; }, pinta(c, p, u) { c.globalAlpha = degrau(sobeDesce(u)) * .85; px(c, p.x, p.y, p.s, p.s, '#FFFFFF'); }},
  // folha ou pétala caindo e virando
  folha: {gr: 2, cam: 'frente', nasce: (v, L, o) => ({x: rnd(v.x - 80, v.x + v.w), y: rnd(v.y - 30, v.y + v.h * .7), d: rnd(3.2, 5.2), vy: rnd(20, 36), f: rnd(0, TAU), par: um(o.pares)}),
    anda(p, dt) { p.y += (p.vy + Math.cos(p.t * 2.6 + p.f) * 14) * dt; p.x += (16 + Math.sin(p.t * 1.3 + p.f) * 34) * dt; },
    pinta(c, p, u) { c.globalAlpha = degrau(sobeDesce(u)); const q = Math.floor(p.t * 5 + p.f) % 4, [a, b] = p.par; if (q === 0) { px(c, p.x, p.y, 9, 3, a); px(c, p.x + 3, p.y + 3, 6, 3, b); } else if (q === 1) { px(c, p.x, p.y, 6, 6, a); px(c, p.x + 3, p.y + 3, 3, 3, b); } else if (q === 2) { px(c, p.x, p.y, 3, 9, b); px(c, p.x + 3, p.y, 3, 6, a); } else { px(c, p.x, p.y + 3, 9, 3, b); px(c, p.x, p.y, 6, 3, a); } }},
  borboleta: {gr: 2, cam: 'frente', nasce: (v, L, o) => ({...ponto(v, L), d: rnd(7, 11), a: rnd(0, TAU), f: rnd(0, TAU), cor: um(o.cores)}),
    anda(p, dt) { p.a += Math.sin(p.t * 1.9 + p.f) * 2.2 * dt; p.x += Math.cos(p.a) * 34 * dt; p.y += (Math.sin(p.a) * 22 + Math.sin(p.t * 7 + p.f) * 16) * dt; },
    pinta(c, p, u) { const ab = Math.floor(p.t * 9 + p.f) % 2; c.globalAlpha = .22 * sobeDesce(u); px(c, p.x - 3, p.y + 30, 9, 3, '#000000'); c.globalAlpha = degrau(sobeDesce(u)); px(c, p.x, p.y, 3, 9, '#2A2030'); const w = ab ? 3 : 6; px(c, p.x - w, p.y - 3, w, 6, p.cor); px(c, p.x + 3, p.y - 3, w, 6, p.cor); px(c, p.x - 3, p.y + 3, 3, 3, '#FFFFFF'); px(c, p.x + 3, p.y + 3, 3, 3, '#FFFFFF'); }},
  // vaga-lume ou fogo-fátuo: acende e apaga bem devagar
  lume: {gr: 5 / 3, cam: 'frente', nasce: (v, L, o) => ({...ponto(v, L), d: rnd(5, 8), a: rnd(0, TAU), f: rnd(0, TAU), cor: o.cor, halo: o.halo, chama: o.chama}),
    anda(p, dt) { p.a += Math.sin(p.t * .9 + p.f) * 1.4 * dt; p.x += Math.cos(p.a) * 16 * dt; p.y += (Math.sin(p.a) * 11 - (p.chama ? 5 : 0)) * dt; },
    pinta(c, p, u) { const k = sobeDesce(u) * (.45 + .55 * Math.sin(p.t * 1.8 + p.f) ** 2), q = Math.floor(p.t * 6) % 2; c.globalAlpha = degrau(k) * .3; px(c, p.x - 9, p.y - 3, 21, 9, p.halo); px(c, p.x - 3, p.y - 9, 9, 21, p.halo); px(c, p.x - 6, p.y - 6, 15, 15, p.halo);
      c.globalAlpha = degrau(k); if (p.chama) { px(c, p.x - 3, p.y - 3, 9, 9, p.halo); px(c, p.x + (q ? 3 : 0), p.y - 9, 3, 6, p.halo); } px(c, p.x, p.y, 3, 3, p.cor); px(c, p.x, p.y + (p.chama ? 3 : 0), 3, 3, p.cor); }},
  // baforada de vapor ou névoa em blocos
  vapor: {cam: 'chao', nasce: (v, L, o) => { const a = ponto(v, L); return a && {...a, d: rnd(1.6, 2.8), vy: o.vy ?? -26, vx: o.vx || 4, r: o.r || 5, cor: o.cor, al: o.al || .4, f: rnd(0, 9)}; }, anda(p, dt) { p.x += p.vx * dt; p.y += p.vy * dt; },
    pinta(c, p, u) { const r = Math.round(p.r * (.5 + u)); c.globalAlpha = degrau(sobeDesce(u)) * p.al; c.fillStyle = p.cor; const X = q3(p.x), Y = q3(p.y); for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j) * 1.7 + Math.sin(j * 1.9 + p.f) * 1.5); if (w > 0) c.fillRect(X - w * N, Y + j * N, w * 2 * N, N); } }},
  // estalo elétrico pequeno
  faisca: {cam: 'chao', nasce: (v, L) => { const o = L.pedras.filter(p => p.s && p.estado < 2 && p.x > v.x && p.x < v.x + v.w && p.y > v.y && p.y < v.y + v.h); const p = o.length && um(o); return p && {x: p.x + rnd(-.8, .8) * (p.r || 40), y: p.y + rnd(0, 12), d: .42, s: Math.random() * 99}; }, anda() {},
    pinta(c, p, u) { const pq = OPC.calmo ? 0 : Math.floor(u * 3); c.globalAlpha = degrau(1 - u); let x = p.x, y = p.y; for (let i = 0; i < 5; i++) { px(c, x, y, 6, 3, i % 2 ? '#FFFFFF' : '#FFE34A'); x += Math.sin(p.s + i * 2.1 + pq) * 9; y += Math.cos(p.s * 1.7 + i * 1.3 + pq) * 5; } }},
  // sombra de nuvem atravessando o chão
  nuvem: {cam: 'chao', nasce: (v, L, o) => ({x: v.x - 640, y: rnd(v.y - 60, v.y + v.h * .8), d: 60, vx: rnd(34, 52), al: o.al || .13}), fora: (p, v) => p.x > v.x + v.w + 200,
    anda(p, dt) { p.x += p.vx * dt; p.y += 5 * dt; }, pinta(c, p) { c.globalAlpha = p.al; const s = sombraNuvem(); c.drawImage(s, q3(p.x), q3(p.y), s.width * 4, s.height * 4); }},
  // sombra de ave planando
  ave: {cam: 'chao', nasce: (v, L, o) => { const s = Math.random() < .5 ? 1 : -1; return {x: s > 0 ? v.x - 40 : v.x + v.w + 40, y: rnd(v.y + 40, v.y + v.h - 40), d: 20, vx: s * rnd(170, 240), vy: rnd(-26, 26), f: rnd(0, 9)}; }, fora: (p, v) => p.vx > 0 ? p.x > v.x + v.w + 80 : p.x < v.x - 80,
    anda(p, dt) { p.x += p.vx * dt; p.y += p.vy * dt; }, pinta(c, p) { c.globalAlpha = .24; const b = Math.sin(p.t * 3 + p.f) > .55 ? 1 : 0, s = p.vx > 0 ? 1 : -1; px(c, p.x - 9, p.y, 18, 6, '#08101E'); px(c, p.x + s * 9 - 3, p.y, 9, 3, '#08101E'); for (const l of [-1, 1]) for (let i = 1; i <= (b ? 2 : 4); i++) px(c, p.x - s * i * 3 - 3, p.y + l * i * 5, 9, 6, '#08101E'); }},
};
// n = quantos ao mesmo tempo; a = espera entre um e outro (s)
const FOLHAS = [['#5FA53A', '#3C7426'], ['#8DBB3E', '#5E8428'], ['#C99A35', '#8E6420']], PETALAS = [['#FFC4DC', '#F08AB4'], ['#FFFFFF', '#E3DDF2'], ['#FFE48A', '#E6B53C']];
const ARENA = {
  'The Quarry': [['grao', 20, 0.09, {cores: ['#F2D3A0', '#D9AE76'], vx: 22}], ['nuvem', 1, 9, {al: .12}], ['ave', 1, 8, {}]],
  'The Caldera': [['brasa', 27, 0.05, {}], ['bolha', 4, .5, {lava: 1, cores: ['#B8340E', '#FFB13A', '#FFF0A8']}], ['grao', 12, 0.18, {cores: ['#6E625C', '#8A7C74'], vx: 10, vy: -12}]],
  'Tide Pool': [['cintila', 17, 0.07, {agua: 1, cores: ['#FFFFFF', '#D8FBFF']}], ['ave', 1, 8, {}], ['nuvem', 1, 14, {al: .09}]],
  'Glacier': [['neve', 41, 0.04, {}], ['cintila', 9, 0.24, {cores: ['#DDF5FF', '#FFFFFF']}], ['risco', 3, 0.53, {cores: ['#FFFFFF']}]],
  'Swamp': [['lume', 14, 0.24, {cor: '#F8FFB8', halo: '#B6E04A'}], ['bolha', 3, .8, {cond: (L, x, y) => { const z = zonaEm(L.mapa, x, y); return z === 'lama' || z === 'toxico'; }, cores: ['#3A4A1C', '#7E9A3A', '#D4E88A']}], ['vapor', 3, .9, {vy: -4, vx: 14, r: 9, cor: '#B9C79A', al: .16}]],
  'Power Plant': [['vapor', 3, 1.1, {vy: -30, vx: 5, r: 5, cor: '#DCE3EA', al: .3}], ['faisca', 1, 1.6, {}], ['grao', 12, 0.18, {cores: ['#C9CED6', '#8D949E'], vx: 8}]],
  'Gym': [['grao', 20, 0.12, {cores: ['#FFF2C4', '#FFFFFF'], vx: 6, vy: -4}]],
  'Desert': [['risco', 12, 0.09, {cores: ['#FFE6A8', '#F4C46A']}], ['grao', 17, 0.09, {cores: ['#FFE9B4', '#E8B45A'], vx: 60}], ['ave', 1, 9, {}]],
  'Haunted Ruins': [['lume', 9, 0.47, {cor: '#F2E6FF', halo: '#9A6BFF', chama: 1}], ['vapor', 4, .8, {vy: -3, vx: 11, r: 10, cor: '#B7A8D8', al: .15}]],
  'Sky Platform': [['nuvem', 2, 5, {al: .1}], ['grao', 14, 0.18, {cores: ['#FFFFFF', '#FFF3C8'], vx: 26}], ['ave', 1, 9, {}], ['cintila', 5, 0.41, {cores: ['#FFE79A']}]],
  'Forest': [['folha', 12, 0.29, {pares: FOLHAS}], ['cintila', 9, 0.15, {agua: 1, cores: ['#E8FBFF']}], ['borboleta', 3, 1.18, {cores: ['#FFD84A', '#7FD0FF']}], ['nuvem', 1, 10, {al: .12}]],
  'Flower Meadow': [['folha', 14, 0.24, {pares: PETALAS}], ['borboleta', 7, 0.59, {cores: ['#FF9AC8', '#FFD84A', '#8FB8FF', '#FFFFFF']}], ['nuvem', 1, 9, {al: .11}]],
  'Crystal Cave': [['cintila', 14, 0.13, {cores: ['#7FE6FF', '#C79BFF']}], ['grao', 17, 0.15, {cores: ['#9FE8FF', '#C9A8FF'], vx: 5, vy: -9}]],
  'Moon Crater': [['cintila', 9, 0.29, {cores: ['#FFFFFF', '#C9D4FF']}], ['grao', 17, 0.18, {cores: ['#FFFFFF', '#BFC5D6'], vx: 4, vy: -7}]],
  'Shipwreck Cove': [['cintila', 14, 0.09, {agua: 1, cores: ['#FFFFFF', '#CFF6FF']}], ['ave', 1, 6, {}], ['grao', 12, 0.18, {cores: ['#FFFFFF', '#DCEFF5'], vx: 34}], ['nuvem', 1, 12, {al: .1}]],
};

function limpar() { seres = []; prox = []; cfg = null; L0 = null; }
function update(dt, L, dtr) {
  if (L !== L0) { limpar(); L0 = L; cfg = L.previa || !L.mapa ? null : ARENA[L.mapa.nome]; if (cfg) prox = cfg.map((k, i) => i * .1); }
  if (!cfg) return; const v = vista(); if (!v) return; dtr = Math.min(.05, dtr || 0);
  for (let i = seres.length - 1; i >= 0; i--) { const p = seres[i], T = p.T; p.t += dtr; T.anda(p, dtr); if (p.t >= p.d || T.fora && T.fora(p, v)) { p.K.vivos--; seres.splice(i, 1); } }
  const k = OPC.calmo ? .5 : document.body.classList.contains('toque') ? .75 : 1;
  cfg.forEach((q, i) => { prox[i] -= dtr; if (prox[i] > 0) return; const [tipo, n, a, o] = q, K = q.K && q.K.L === L ? q.K : (q.K = {L, vivos: 0}); prox[i] = a * rnd(.6, 1.4); if (K.vivos >= Math.max(1, Math.round(n * k))) return;
    const T = TIPOS[tipo], p = T.nasce(v, L, o); if (p && p.x != null) { p.t = 0; p.T = T; p.K = K; K.vivos++; seres.push(p); } });
}
function desenhar(c, cam) { if (!cfg || !seres.length) return; c.save(); c.imageSmoothingEnabled = false; for (const p of seres) if (p.T.cam === cam) { const g = p.T.gr; if (!g) { p.T.pinta(c, p, p.t / p.d); continue; } const x = p.x, y = p.y; c.save(); c.translate(q3(x), q3(y)); c.scale(g, g); p.x = p.y = 0; p.T.pinta(c, p, p.t / p.d); p.x = x; p.y = y; c.restore(); } c.restore(); }
export const vivos = () => seres.length;
export const camada = registrar({cobre() { return false; }, evento() {}, update, desenhar, limpar});

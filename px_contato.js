// px_contato.js — v148: golpes de contato em pixel art grande (melee, dash, barrigada, chute, voo, cavar, sombra, rola, furia, prende).
// Camada nova (ver pxreg.js): cobre(g) = true => o jogo não toca AG/EF desses golpes. Tudo é desenhado em blocos de 4 px (Pix),
// cores chapadas (3-4 tons + contorno escuro), fade por pontilhado. Nada de squash/stretch no sprite: o efeito fica em volta do corpo.
// Fases: preparo (cargas que convergem) -> avanço (aura/rastro do elemento + linhas de velocidade) -> contato (arma do golpe: arco,
// garras, mandíbulas, punho...) -> impacto grande (estrela, anel, detritos, poeira, kit do elemento) -> resto (fumaça/brasas/rachaduras).
import { registrar } from './pxreg.js';
import { Pix } from './fx.js';
const MOVEL = new Set(['voo', 'cavar', 'rola', 'sombra', 'barrigada', 'chute', 'prende']);   // movimento especial do corpo: continua desenhado aqui
import { tem } from './px_modelo.js';   // v168: golpes que já têm animação nova ficam fora daqui

const N = 4, TAU = Math.PI * 2, rnd = Math.random, RR = (a, b) => a + (b - a) * rnd(), cl = (v, a, b) => Math.max(a, Math.min(b, v));
const COBRE = new Set(['melee', 'dash', 'barrigada', 'chute', 'voo', 'cavar', 'sombra', 'rola', 'furia', 'prende']);

// paletas [claro, meio, escuro, contorno]: todos os canais em 0F/47/7F/BD/FF (o filtro do Pix usa 5 níveis)
const PAL = {
  FIRE: ['#FFFFBD', '#FFBD0F', '#FF470F', '#470F0F'], WATER: ['#BDFFFF', '#47BDFF', '#0F47FF', '#0F0F7F'], ELECTRIC: ['#FFFFBD', '#FFFF47', '#FFBD0F', '#7F470F'],
  GRASS: ['#BDFF7F', '#47BD47', '#0F7F0F', '#0F470F'], ICE: ['#FFFFFF', '#BDFFFF', '#7FBDFF', '#0F477F'], FIGHTING: ['#FFBD7F', '#FF470F', '#BD0F0F', '#470F0F'],
  POISON: ['#FF7FFF', '#BD47BD', '#7F0F7F', '#470F47'], GROUND: ['#FFBD7F', '#BD7F47', '#7F470F', '#470F0F'], ROCK: ['#FFFFBD', '#BDBD7F', '#7F7F47', '#47470F'],
  PSYCHIC: ['#FFBDFF', '#FF47BD', '#BD0F7F', '#470F47'], BUG: ['#BDFF47', '#7FBD0F', '#477F0F', '#0F470F'], GHOST: ['#BD7FFF', '#7F47BD', '#470F7F', '#0F0F47'],
  DRAGON: ['#BDBDFF', '#7F47FF', '#470FBD', '#0F0F47'], DARK: ['#BD7FBD', '#7F477F', '#470F47', '#0F0F0F'], FLYING: ['#FFFFFF', '#BDBDFF', '#7F7FBD', '#47477F'],
  STEEL: ['#FFFFFF', '#BDBDBD', '#7F7F7F', '#47477F'], FAIRY: ['#FFFFFF', '#FFBDFF', '#FF7FBD', '#BD477F'], NORMAL: ['#FFFFFF', '#FFFFBD', '#BDBD7F', '#7F470F'],
};
const FUMO = ['#BDBDBD', '#7F7F7F', '#474747', '#0F0F0F'], POEIRA = ['#FFFFBD', '#FFBD7F', '#BD7F47', '#7F470F'], OURO = ['#FFFFFF', '#FFFFBD', '#FFBD0F', '#7F470F'], AZUL = ['#FFFFFF', '#BDBDFF', '#47BDFF', '#0F47BD'];
const CORDA = ['#FFBD7F', '#BD7F47', '#7F470F', '#470F0F'];
const pal = t => PAL[t] || PAL.NORMAL;
const alt = f => (f.raio || 36) * 2.3;           // altura aproximada do sprite

// estilo da "arma" de cada golpe (o que aparece no ponto do contato)
const EST = {
  'Slash': 'corte', 'Night Slash': 'corte', 'Leaf Blade': 'lamina', 'Sacred Sword': 'lamina', 'Razor Shell': 'lamina', 'X-Scissor': 'x', 'Cross Poison': 'x', 'Cross Chop': 'x', 'Dual Chop': 'x',
  'Dragon Claw': 'garra', 'Shadow Claw': 'garra', 'Crush Claw': 'garra', 'Fury Swipes': 'garra', 'Scratch': 'garra', 'Metal Claw': 'garra',
  'Aqua Tail': 'cauda', 'Iron Tail': 'cauda', 'Wrap': 'cauda', 'Bind': 'cauda',
  'Iron Head': 'cabeca', 'Zen Headbutt': 'cabeca', 'Headbutt': 'cabeca', 'Head Smash': 'cabeca', 'Skull Bash': 'cabeca', 'Megahorn': 'cabeca', 'Horn Attack': 'cabeca', 'Horn Leech': 'cabeca', 'Drill Peck': 'cabeca', 'Drill Run': 'cabeca', 'Wood Hammer': 'cabeca',
  'Play Rough': 'briga', 'Close Combat': 'rajada', 'Superpower': 'super', 'Sucker Punch': 'punho', 'Mach Punch': 'punho',
  'Quick Attack': 'veloz', 'Extreme Speed': 'veloz', 'Aqua Jet': 'veloz', 'Double-Edge': 'invest', 'Take Down': 'invest', 'Giga Impact': 'invest', 'Flare Blitz': 'invest', 'Brave Bird': 'invest', 'Wild Charge': 'invest', 'Wave Crash': 'invest', 'Dragon Rush': 'invest',
  'Mega Kick': 'pontape', 'Blaze Kick': 'pontape', 'Low Kick': 'pontape', 'Jump Kick': 'pontape', 'High Jump Kick': 'pontape',
};
function estiloDe(g) {
  const n = g.nome; if (EST[n]) return EST[n];
  if (/Fang|Bite|Crunch|Jaw/.test(n)) return 'mand'; if (/Punch|Fist|Mash|Hammer Arm|Uppercut|Plasma/.test(n)) return 'punho';
  if (/Claw|Swipe|Scratch/.test(n)) return 'garra'; if (/Slash|Cut|Blade|Sword|Scissor|Chop/.test(n)) return 'corte';
  if (/Tail/.test(n)) return 'cauda'; if (/Head|Horn|Peck|Drill|Smash|Skull/.test(n)) return 'cabeca'; if (/Kick/.test(n)) return 'pontape';
  if (g.forma === 'dash' || g.forma === 'furia') return 'invest'; return 'impacto';
}

// ---------------------------------------------------------------------------------------------------------------- raster em blocos
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const vis = (i, j, u) => u <= .5 || B4[((j & 3) << 2) | (i & 3)] / 16 >= (u - .5) * 2;   // fade por pontilhado (u 0.5 -> 1)
function raster(k, x0, y0, x1, y1, inside, col, u = 0) {
  const ox = Pix.ox, oy = Pix.oy, ex = ox + Pix.W * N, ey = oy + Pix.H * N;
  x0 = Math.max(x0, ox); y0 = Math.max(y0, oy); x1 = Math.min(x1, ex); y1 = Math.min(y1, ey); if (x1 <= x0 || y1 <= y0) return;
  const i0 = Math.floor(x0 / N), i1 = Math.ceil(x1 / N), j0 = Math.floor(y0 / N), j1 = Math.ceil(y1 / N); k.fillStyle = col;
  for (let j = j0; j <= j1; j++) { let s = null;
    for (let i = i0; i <= i1 + 1; i++) { const on = i <= i1 && inside((i + .5) * N, (j + .5) * N) && vis(i, j, u);
      if (on) { if (s === null) s = i; } else if (s !== null) { k.fillRect(s * N, j * N, (i - s) * N, N); s = null; } } }
}
function disco(k, x, y, r, col, u = 0) {
  if (r < N * .6) r = N * .6; if (u > .5) return raster(k, x - r, y - r, x + r, y + r, (px, py) => (px - x) * (px - x) + (py - y) * (py - y) <= r * r, col, u);
  k.fillStyle = col; const cj = y / N, ci = x / N, Rr = r / N;
  for (let j = Math.floor(cj - Rr); j <= Math.ceil(cj + Rr); j++) { const dy = j + .5 - cj, h = Rr * Rr - dy * dy; if (h < 0) continue; const w = Math.sqrt(h), i0 = Math.ceil(ci - w - .5), i1 = Math.floor(ci + w - .5); if (i1 >= i0) k.fillRect(i0 * N, j * N, (i1 - i0 + 1) * N, N); }
}
function elipse(k, x, y, rx, ry, col, u = 0) { raster(k, x - rx, y - ry, x + rx, y + ry, (px, py) => { const a = (px - x) / rx, b = (py - y) / ry; return a * a + b * b <= 1; }, col, u); }
function bloco(k, px, py, th, col, u = 0) { const i = Math.round(px / N - th / 2), j = Math.round(py / N - th / 2); if (!vis(i, j, u)) return; k.fillStyle = col; k.fillRect(i * N, j * N, th * N, th * N); }
function linha(k, x0, y0, x1, y1, th, col, u = 0, taper = false) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / (N * .75)));
  for (let s = 0; s <= n; s++) { const v = s / n; bloco(k, x0 + (x1 - x0) * v, y0 + (y1 - y0) * v, taper ? Math.max(1, Math.round(th * Math.sin(Math.PI * v))) : th, col, u); }
}
function aneis(k, x, y, rx, ry, th, col, u = 0, ang0 = 0, arco = TAU) {   // contorno de elipse em blocos
  const n = Math.max(8, Math.ceil(TAU * Math.max(rx, ry) / (N * .7)));
  for (let s = 0; s < n; s++) { const a = s / n * TAU; if (arco < TAU && ((a - ang0 + TAU * 4) % TAU) > arco) continue; bloco(k, x + Math.cos(a) * rx, y + Math.sin(a) * ry, th, col, u); }
}
const uf = u => u < .62 ? 0 : .5 + .5 * (u - .62) / .38;           // pontilhado do fim da vida

// ---------------------------------------------------------------------------------------------------------------- bitmap do punho
const PUNHO = ['..#####..', '.#lllll#.', '#lo#o#os#', '#lo#o#os#', '#loooooo#', '.#oooss#.', '..#####..'];
function bitmap(k, rows, x, y, esc, P, flip, u = 0) {
  const w = rows[0].length, cor = { '#': P[3], l: P[0], o: P[1], s: P[2] };
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < w; i++) { const c = rows[j][flip ? w - 1 - i : i]; if (c === '.') continue;
    const ci = Math.round(x / N - w * esc / 2) + i * esc, cj = Math.round(y / N - rows.length * esc / 2) + j * esc; if (!vis(ci, cj, u)) continue; k.fillStyle = cor[c]; k.fillRect(ci * N, cj * N, esc * N, esc * N); }
}

// ---------------------------------------------------------------------------------------------------------------- itens vivos
let fx = [], L0 = null; const MAX = 300; const sts = new WeakMap(), bandas = new Map();
const est = f => { let s = sts.get(f); if (!s) { s = { acc: 0, rest: 0 }; sts.set(f, s); } return s; };
function add(o) {
  const peq = o.k === 'puf' || o.k === 'blk' || o.k === 'ln' || o.k === 'tw'; if (peq && fx.length > MAX) return null;
  o.t = -(o.dl || 0); o.cam = o.cam || 'frente'; if (o.d === undefined) o.d = .4; fx.push(o); return o;
}
const puf = (x, y, r0, r1, P, o = {}) => add({ k: 'puf', x, y, r0, r1, P, d: o.d || .45, vx: o.vx || 0, vy: o.vy || 0, ay: o.ay || 0, drag: o.drag ?? 1.6, cool: o.cool, cam: o.cam, dl: o.dl, tr: o.tr });
const blk = (x, y, s, col, o = {}) => add({ k: 'blk', x, y, s, c: col, ol: o.ol, vx: o.vx || 0, vy: o.vy || 0, ay: o.ay ?? 900, gy: o.gy, d: o.d || .6, cam: o.cam, dl: o.dl });
const lin = (x, y, ang, len, th, col, o = {}) => add({ k: 'ln', x, y, ang, len, th, c: col, ol: o.ol, ob: o.ob, vx: o.vx || 0, vy: o.vy || 0, ay: o.ay || 0, d: o.d || .3, cam: o.cam, dl: o.dl, taper: o.taper });
const tw = (x, y, r, P, o = {}) => add({ k: 'tw', x, y, r, P, d: o.d || .35, cam: o.cam, dl: o.dl, vx: o.vx || 0, vy: o.vy || 0 });
const anel = (x, y, r0, r1, th, P, o = {}) => add({ k: 'ring', x, y, r0, r1, th, P, ry: o.ry ?? .55, d: o.d || .45, cam: o.cam || 'chao', dl: o.dl, arco: o.arco });
const estrela = (x, y, R, pts, P, o = {}) => { const rr = []; for (let i = 0; i < pts; i++) rr.push(RR(.78, 1.12)); return add({ k: 'star', x, y, R, pts, P, rr, rot: o.rot ?? RR(0, TAU), d: o.d || .3, cam: o.cam, dl: o.dl, mx: o.mx || 1 }); };
const bolt = (x0, y0, x1, y1, P, o = {}) => add({ k: 'bolt', x0, y0, x1, y1, P, d: o.d || .12, amp: o.amp || 12, th: o.th || 1, cam: o.cam, dl: o.dl, seed: rnd() * 99 });
const arco = (x, y, R, a0, sw, th, P, o = {}) => add({ z: 1, k: 'arc', x, y, R, a0, sw, th, P, d: o.d || .32, cam: o.cam, dl: o.dl });
const lam = (x0, y0, x1, y1, th, P, o = {}) => add({ z: 1, k: 'lam', x0, y0, x1, y1, th, P, d: o.d || .3, cam: o.cam, dl: o.dl });
const rach = (x, y, R, P, o = {}) => { const segs = [], n = o.n || 7; for (let i = 0; i < n; i++) { let a = i / n * TAU + RR(-.3, .3), px = x, py = y, pts = [[px, py]]; const len = R * RR(.55, 1); for (let s = 0; s < 6; s++) { a += RR(-.5, .5); px += Math.cos(a) * len / 6; py += Math.sin(a) * len / 6 * .6; pts.push([px, py]); } segs.push(pts); } return add({ k: 'crk', segs, P, d: o.d || 1.5, cam: 'chao', dl: o.dl }); };
const fn = (dl, f) => add({ k: 'fn', fn: f, dl, d: 9 });

// ---------------------------------------------------------------------------------------------------------------- desenho dos itens
const DES = {
  puf(k, q, u) {
    const r = q.r0 + (q.r1 - q.r0) * u, ud = uf(u), P = q.P; let ol = P[3], bo = P[1], sh = P[2], hl = P[0];
    if (q.cool) { if (u < .28) { ol = P[2]; bo = P[0]; sh = P[1]; hl = P[0]; } else if (u < .62) { ol = P[3]; bo = P[1]; sh = P[2]; hl = P[0]; } else { ol = P[3]; bo = P[2]; sh = P[3]; hl = P[1]; } }
    const x = q.x, y = q.y; disco(k, x, y, r + N, ol, ud); disco(k, x, y, r, sh, ud); disco(k, x - r * .14, y - r * .16, r * .84, bo, ud); disco(k, x - r * .3, y - r * .32, r * .42, hl, ud);
  },
  blk(k, q, u) { const s = q.s, ud = uf(u); if (q.ol) { k.fillStyle = q.ol; if (vis(Math.round(q.x / N), Math.round(q.y / N), ud)) k.fillRect(Math.round(q.x / N) * N - N, Math.round(q.y / N) * N - N, s + 2 * N, s + 2 * N); }
    const i = Math.round(q.x / N), j = Math.round(q.y / N); if (!vis(i, j, ud)) return; k.fillStyle = q.c; k.fillRect(i * N, j * N, s, s); },
  ln(k, q, u) {
    const s = 1 - u * .45, len = q.len * s, ca = Math.cos(q.ang), sa = Math.sin(q.ang), x1 = q.x, y1 = q.y, x0 = x1 - ca * len, y0 = y1 - sa * len, ud = uf(u);
    if (q.ol) { if (q.ob) linha(k, x0, y0, x1, y1, q.th + 2, q.ol, ud, q.taper); else linha(k, x0 + N, y0 + N, x1 + N, y1 + N, q.th, q.ol, ud, q.taper); }
    linha(k, x0, y0, x1, y1, q.th, q.c, ud, q.taper);
  },
  tw(k, q, u) { const r = Math.max(1, Math.round(q.r * (u < .5 ? .5 + u : 1.5 - u) / N)), x = Math.round(q.x / N), y = Math.round(q.y / N), P = q.P;
    k.fillStyle = P[3]; k.fillRect((x - r - 1) * N, (y - 1) * N, (2 * r + 3) * N, 3 * N); k.fillRect((x - 1) * N, (y - r - 1) * N, 3 * N, (2 * r + 3) * N);
    k.fillStyle = P[1]; k.fillRect((x - r) * N, y * N, (2 * r + 1) * N, N); k.fillRect(x * N, (y - r) * N, N, (2 * r + 1) * N); k.fillStyle = P[0]; k.fillRect((x - 1) * N, (y - 1) * N, 3 * N, 3 * N); },
  ring(k, q, u) {
    const e = 1 - Math.pow(1 - u, 2.2), r = q.r0 + (q.r1 - q.r0) * e, ud = uf(u), th = Math.max(1, Math.round(q.th * (1 - u * .5)));
    aneis(k, q.x, q.y, r, r * q.ry, th + 2, q.P[3], ud, 0, q.arco || TAU); aneis(k, q.x, q.y, r, r * q.ry, th, q.P[1], ud, 0, q.arco || TAU); if (u < .6) aneis(k, q.x, q.y - 0, r, r * q.ry, 1, q.P[0], ud, 0, q.arco || TAU);
  },
  star(k, q, u) {
    const e = u < .25 ? 1 - Math.pow(1 - u / .25, 3) : 1, R = q.R * (.35 + .65 * e) * (u > .6 ? 1 - (u - .6) * .8 : 1), ud = uf(u), P = q.P, pts = q.pts;
    const prof = (th, s) => { const a = th - q.rot, idx = ((Math.round(a / TAU * pts) % pts) + pts) % pts; return s * q.rr[idx] * (.52 + .48 * Math.pow(Math.abs(Math.cos(a * pts / 2)), 1.1)); };
    for (const [s, c] of [[R + N * 1.6, P[3]], [R, P[2]], [R * .74, P[1]], [R * .44, P[0]]]) raster(k, q.x - s * 1.3, q.y - s * 1.3 * q.mx, q.x + s * 1.3, q.y + s * 1.3 * q.mx, (px, py) => { const dx = px - q.x, dy = (py - q.y) / q.mx; return dx * dx + dy * dy <= Math.pow(prof(Math.atan2(dy, dx), s), 2); }, c, ud);
  },
  bolt(k, q, u) {
    const seg = 6, ph = Math.floor(q.t / .04) + q.seed, dx = q.x1 - q.x0, dy = q.y1 - q.y0, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, pts = [], ud = uf(u);
    for (let i = 0; i <= seg; i++) { const v = i / seg, j = (i === 0 || i === seg) ? 0 : Math.sin(ph * 12.9898 + i * 78.233) * q.amp; pts.push([q.x0 + dx * v + nx * j, q.y0 + dy * v + ny * j]); }
    for (let i = 0; i < seg; i++) linha(k, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], q.th + 2, q.P[3], ud);
    for (let i = 0; i < seg; i++) linha(k, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], q.th + 1, q.P[1], ud);
    for (let i = 0; i < seg; i++) linha(k, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 1, q.P[0], ud);
  },
  arc(k, q, u) {
    const sg = Math.sign(q.sw) || 1, mag = Math.abs(q.sw), head = mag * Math.min(1, u / .3), tail = mag * Math.max(0, (u - .4) / .6); if (head - tail < .05) return;
    const ud = uf(u), P = q.P;
    for (const [sc, c, ex] of [[1, P[3], N * 1.4], [1, P[1], 0], [.45, P[0], 0]]) { const lim = q.R + q.th + N * 2;
      raster(k, q.x - lim, q.y - lim, q.x + lim, q.y + lim, (px, py) => { const dx = px - q.x, dy = py - q.y, r = Math.hypot(dx, dy); if (Math.abs(r - q.R) > q.th + ex) return false;
        let rel = (sg * (Math.atan2(dy, dx) - q.a0)) % TAU; if (rel < 0) rel += TAU; if (rel < tail || rel > head) return false; const v = (rel - tail) / (head - tail);
        return Math.abs(r - q.R) <= (q.th * Math.pow(Math.sin(Math.PI * v), .75) + ex) * sc + (sc < 1 ? 0 : 0); }, c, ud); }
  },
  lam(k, q, u) {
    const dx = q.x1 - q.x0, dy = q.y1 - q.y0, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, head = Math.min(1, u / .28), tail = Math.max(0, (u - .45) / .55); if (head - tail < .04) return; const ud = uf(u), P = q.P;
    for (const [sc, c, ex] of [[1, P[3], N * 1.4], [1, P[1], 0], [.45, P[0], 0]]) {
      raster(k, Math.min(q.x0, q.x1) - q.th - 8, Math.min(q.y0, q.y1) - q.th - 8, Math.max(q.x0, q.x1) + q.th + 8, Math.max(q.y0, q.y1) + q.th + 8, (px, py) => { const ax = px - q.x0, ay = py - q.y0, s = (ax * ux + ay * uy) / len; if (s < tail || s > head) return false; const v = (s - tail) / (head - tail);
        return Math.abs(-ax * uy + ay * ux) <= (q.th * Math.pow(Math.sin(Math.PI * v), .7) + ex) * sc; }, c, ud); }
  },
  crk(k, q, u) { const ud = u < .6 ? 0 : .5 + .5 * (u - .6) / .4; for (const pts of q.segs) for (let i = 0; i < pts.length - 1; i++) { linha(k, pts[i][0] + N, pts[i][1] + N, pts[i + 1][0] + N, pts[i + 1][1] + N, 1, q.P[1], ud); } for (const pts of q.segs) for (let i = 0; i < pts.length - 1; i++) linha(k, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], i < 2 ? 2 : 1, q.P[3], ud); },
  bub(k, q, u) { const ud = uf(u), r = q.r * (u > .85 ? 1.4 : 1); disco(k, q.x, q.y, r + N, q.P[3], ud); disco(k, q.x, q.y, r, q.P[1], ud); disco(k, q.x - r * .25, q.y - r * .25, r * .45, q.P[0], ud); },
  bm(k, q, u) {   // punho que entra no alvo
    const a = Math.min(1, u / .22), e = 1 - Math.pow(1 - a, 3), x = q.x0 + (q.x - q.x0) * e, y = q.y0 + (q.y - q.y0) * e, sh = u > .22 && u < .5 ? (Math.sin(u * 90) * N) : 0; bitmap(k, PUNHO, x + sh, y, q.esc, q.P, q.flip, uf(u));
  },
  jaw(k, q, u) {
    const cT = q.cT, p = cl(q.t / cT, 0, 1), gap = q.gap * (1 - p * p) - q.th * .5 * p * p, ud = u > .66 ? .5 + .5 * (u - .66) / .34 : 0, sh = q.t > cT && q.t < cT + .12 ? Math.round(Math.sin(q.t * 120) * N) : 0;
    const n = q.n, tw = q.w / n, x0 = q.x - q.w / 2 + sh, P = q.P, rows = Math.max(2, Math.round(q.th / N)), gx = Math.round(x0 / N) * N, gw = Math.round(q.w / N) * N;
    for (const sg of [-1, 1]) {
      const base = q.y + sg * gap / 2 + sg * q.th, by = Math.round(base / N) * N, gy = sg < 0 ? by - 3 * N : by;
      k.fillStyle = P[3]; k.fillRect(gx - N, gy - (sg < 0 ? 0 : 0), gw + 2 * N, 3 * N); k.fillStyle = P[2]; k.fillRect(gx, gy + N * (sg < 0 ? 0 : 1), gw, 2 * N);
      for (const pass of [0, 1]) for (let i = 0; i < n; i++) { const xc = x0 + tw * (i + .5) + (sg > 0 ? tw / 2 : 0); if (sg > 0 && i === n - 1) continue;
        for (let j = 0; j < rows; j++) { const f = j / rows, w = Math.max(N, Math.round((tw * .9 * (1 - f)) / N) * N) + (pass ? 0 : 2 * N), yy = sg < 0 ? by + j * N : by - (j + 1) * N, xx = Math.round((xc - w / 2) / N) * N; if (!vis(Math.round(xx / N), Math.round(yy / N), ud)) continue; k.fillStyle = pass ? q.tc : P[3]; k.fillRect(xx, yy, w, N); } }
    }
  },
};

// ---------------------------------------------------------------------------------------------------------------- impacto, armas, elementos
function elemento(t, x, y, gy, H, ang, sc) {
  const P = pal(t), ca = Math.cos(ang), sa = Math.sin(ang), h = H * sc, sai = (n, f) => { for (let i = 0; i < n; i++) f(i, i / n * TAU + RR(-.3, .3)); };
  switch (t) {
    case 'FIRE': case 'DRAGON':
      sai(9, (i, a) => { const v = RR(50, 150); puf(x + Math.cos(a) * h * .15, y + Math.sin(a) * h * .15, h * RR(.2, .32), h * .06, P, { vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8 - 40, ay: -70, cool: 1, d: RR(.45, .75) }); });
      sai(8, (i, a) => blk(x, y, i % 3 ? N : N * 2, i % 2 ? P[0] : P[1], { vx: Math.cos(a) * RR(80, 240), vy: -RR(120, 380), ay: 520, d: RR(.5, .9), gy }));
      puf(x, y - h * .2, h * .22, h * .5, FUMO, { vy: -60, d: .9, dl: .22 }); puf(x + RR(-1, 1) * h * .3, y - h * .1, h * .18, h * .4, FUMO, { vy: -50, d: .85, dl: .3 }); break;
    case 'WATER':
      sai(10, (i, a) => blk(x, y - h * .1, i % 2 ? N * 2 : N, i % 3 ? P[1] : P[0], { vx: Math.cos(a) * RR(80, 220), vy: -RR(220, 520), ay: 1200, d: .8, gy, ol: P[3] }));
      sai(7, (i, a) => puf(x + Math.cos(a) * h * .35, y + Math.sin(a) * h * .25, h * .2, h * .1, P, { vx: Math.cos(a) * 70, vy: -30, d: .45 })); break;
    case 'ELECTRIC':
      sai(7, (i, a) => { const L = h * RR(.6, 1.1); bolt(x + Math.cos(a) * h * .15, y + Math.sin(a) * h * .15, x + Math.cos(a) * L, y + Math.sin(a) * L, P, { d: RR(.14, .24), amp: 10, th: 1 }); });
      sai(8, (i, a) => blk(x, y, N, i % 2 ? P[0] : P[1], { vx: Math.cos(a) * RR(120, 320), vy: Math.sin(a) * RR(120, 320) - 60, ay: 300, d: .5, gy })); break;
    case 'GRASS':
      sai(11, (i, a) => lin(x, y, a, h * .2, 2, i % 2 ? P[1] : P[0], { ol: P[3], ob: 1, vx: Math.cos(a) * RR(120, 280), vy: Math.sin(a) * RR(100, 220) - 80, ay: 260, d: RR(.7, 1.1) })); break;
    case 'ICE':
      sai(9, (i, a) => lin(x, y, a, h * .24, 2, i % 2 ? P[0] : P[1], { ol: P[3], ob: 1, vx: Math.cos(a) * RR(140, 300), vy: Math.sin(a) * RR(120, 260) - 100, ay: 500, d: RR(.6, .9) }));
      sai(5, (i, a) => puf(x + Math.cos(a) * h * .3, y + Math.sin(a) * h * .2, h * .16, h * .24, P, { vx: Math.cos(a) * 40, d: .5 })); break;
    case 'POISON':
      sai(7, (i, a) => add({ k: 'bub', x: x + Math.cos(a) * h * .3, y: y + Math.sin(a) * h * .3, r: RR(6, 14), vx: Math.cos(a) * 50, vy: -RR(60, 130), ay: -20, P, d: RR(.6, .9) }));
      sai(6, (i, a) => blk(x, y, N, P[2], { vx: Math.cos(a) * RR(80, 200), vy: -RR(100, 300), ay: 800, d: .6, gy, ol: P[3] })); break;
    case 'GROUND': case 'ROCK':
      sai(10, (i, a) => blk(x, y, N * (2 + (i % 3)), i % 2 ? P[1] : P[2], { ol: P[3], vx: Math.cos(a) * RR(100, 300), vy: -RR(200, 520), ay: 1100, d: RR(.6, .9), gy }));
      sai(6, (i, a) => puf(x + Math.cos(a) * h * .3, gy - h * .05, h * .16, h * .34, POEIRA, { vx: Math.cos(a) * 90, vy: -20, d: .55, cam: 'atras' })); break;
    case 'FLYING':
      sai(6, (i, a) => lin(x, y, a, h * .26, 2, P[0], { ol: P[3], ob: 1, vx: Math.cos(a) * RR(80, 190), vy: Math.sin(a) * 60 - 40, ay: 80, d: RR(.8, 1.1) }));
      sai(8, (i, a) => lin(x + Math.cos(a) * h * .3, y + Math.sin(a) * h * .3, a, h * .6, 1, P[0], { ol: P[3], vx: Math.cos(a) * 280, vy: Math.sin(a) * 280, d: .22 })); break;
    case 'PSYCHIC':
      anel(x, y, h * .25, h * 1.05, 3, P, { ry: .85, cam: 'frente', d: .45 }); anel(x, y, h * .2, h * .8, 2, P, { ry: .85, cam: 'frente', d: .45, dl: .1 });
      sai(6, (i, a) => tw(x + Math.cos(a) * h * .6, y + Math.sin(a) * h * .6, 10, P, { d: .4, dl: i * .04 })); break;
    case 'BUG':
      sai(9, (i, a) => blk(x, y, N, i % 2 ? P[0] : P[1], { ol: P[3], vx: Math.cos(a) * RR(120, 300), vy: Math.sin(a) * RR(100, 260) - 80, ay: 600, d: .6, gy }));
      sai(6, (i, a) => lin(x + Math.cos(a) * h * .3, y + Math.sin(a) * h * .3, a, h * .45, 1, P[0], { ol: P[3], vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, d: .2 })); break;
    case 'GHOST':
      sai(7, (i, a) => puf(x + Math.cos(a) * h * .3, y + Math.sin(a) * h * .2, h * .2, h * .32, P, { vx: Math.cos(a) * 50, vy: -70, ay: -60, d: RR(.5, .8), cool: 0 })); sai(2, (i, a) => tw(x + RR(-1, 1) * h * .4, y - h * .3, 8, P, { d: .5 })); break;
    case 'DARK':
      sai(8, (i, a) => blk(x, y, N * (1 + i % 2), P[1], { ol: P[3], vx: Math.cos(a) * RR(100, 280), vy: Math.sin(a) * RR(100, 260) - 80, ay: 700, d: .65, gy }));
      sai(6, (i, a) => puf(x + Math.cos(a) * h * .3, y + Math.sin(a) * h * .25, h * .2, h * .34, P, { vx: Math.cos(a) * 60, vy: -50, d: .6 })); break;
    case 'STEEL':
      sai(5, (i, a) => tw(x + Math.cos(a) * h * .5, y + Math.sin(a) * h * .5, 12, PAL.STEEL, { d: .4, dl: i * .03 }));
      sai(9, (i, a) => lin(x + Math.cos(a) * h * .2, y + Math.sin(a) * h * .2, a, h * .5, 1, '#FFFFBD', { ol: P[3], vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, d: .2 }));
      sai(6, (i, a) => blk(x, y, N, '#FFBD0F', { vx: Math.cos(a) * RR(150, 360), vy: Math.sin(a) * RR(150, 360) - 80, ay: 700, d: .5, gy })); break;
    case 'FAIRY':
      sai(8, (i, a) => tw(x + Math.cos(a) * h * RR(.3, .7), y + Math.sin(a) * h * RR(.3, .7), 10, i % 2 ? P : PAL.NORMAL, { d: .45, dl: i * .03 }));
      anel(x, y, h * .2, h * .95, 2, P, { ry: .85, cam: 'frente', d: .4 }); break;
    default:   // normal/lutador: linhas radiais de impacto e nuvem de poeira
      sai(10, (i, a) => lin(x + Math.cos(a) * h * .4, y + Math.sin(a) * h * .4, a, h * RR(.4, .8), 1, P[0], { ol: P[3], vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, d: .22 }));
      sai(5, (i, a) => puf(x + Math.cos(a) * h * .3, gy - h * .05, h * .15, h * .32, POEIRA, { vx: Math.cos(a) * 80, vy: -15, d: .5, cam: 'atras' }));
  }
}
function arma(es, c) {
  const { g, x, y, ang, H } = c, P = pal(g.t), ca = Math.cos(ang), sa = Math.sin(ang), n = g.nome, esq = ca < 0 ? -1 : 1;
  switch (es) {
    case 'corte': { const PP = g.t === 'NORMAL' ? ['#FFFFFF', '#FFFFFF', '#BDBDBD', '#474747'] : P;
      for (let i = 0; i < 2; i++) { const am = ang + (i ? .85 : -.85), R = H * 1.2; arco(x - Math.cos(am) * R * .95, y - Math.sin(am) * R * .95, R, am - 1.0, 2.0, H * .27, PP, { dl: i * .07, d: .34 }); }
      break; }
    case 'garra': { const dx = esq * Math.cos(.95), dy = Math.sin(.95), nx = -dy, ny = dx, L = H * .85, PP = g.t === 'NORMAL' ? ['#FFFFFF', '#FFFFFF', '#BDBDBD', '#474747'] : P;
      for (let i = -1; i <= 1; i++) { const ox = nx * i * H * .3, oy = ny * i * H * .3; lam(x - dx * L + ox, y - dy * L + oy, x + dx * L + ox, y + dy * L + oy, H * .16, PP, { dl: (i + 1) * .04, d: .32 }); }
      if (g.t === 'DRAGON' || g.t === 'GHOST') for (let i = 0; i < 4; i++) puf(x + RR(-.4, .4) * H, y + RR(-.5, .5) * H, H * .14, H * .26, P, { vy: -50, d: .5, dl: .08 + i * .03, cool: 1 });
      break; }
    case 'lamina': { const dx = esq * Math.cos(.9), dy = Math.sin(.9), L = H * 1.05; lam(x - dx * L, y - dy * L, x + dx * L, y + dy * L, H * .17, P, { d: .36 }); lam(x - dx * L * .8 + 6, y - dy * L * .8 - 8, x + dx * L * .8 + 6, y + dy * L * .8 - 8, H * .08, ['#FFFFFF', '#FFFFFF', P[0], P[3]], { dl: .05, d: .3 }); break; }
    case 'x': { const L = H * 1.05, PP = P; lam(x - L * .75, y - L * .85, x + L * .75, y + L * .85, H * .23, PP, { d: .34 }); lam(x + L * .75, y - L * .85, x - L * .75, y + L * .85, H * .23, PP, { dl: .07, d: .34 });
      for (let i = 0; i < 4; i++) tw(x + RR(-1, 1) * H * .6, y + RR(-1, 1) * H * .6, 8, PAL.NORMAL, { dl: .1 + i * .03, d: .3 }); break; }
    case 'mand': { const sg = g.t === 'NORMAL' || g.t === 'DARK' || g.t === 'FIGHTING' ? '#FFFFFF' : P[0];
      add({ z: 1, k: 'jaw', x, y, w: H * 1.0, th: H * .26, gap: H * .7, n: 5, cT: c.rapido ? .09 : .2, P: g.t === 'NORMAL' ? ['#FFFFFF', '#FF7F7F', '#BD0F0F', '#470F0F'] : [P[0], P[1], P[2], P[3]], tc: sg, d: c.rapido ? .55 : .75, follow: c.alvo, fy: H * .5 }); break; }
    case 'punho': { const PP = g.t === 'NORMAL' ? PAL.FIGHTING : P, esc = Math.max(2, Math.round(H * .8 / (9 * N)));
      add({ z: 1, k: 'bm', x0: x - ca * H * 1.4, y0: y - sa * H * 1.4, x, y, esc, P: PP, flip: ca < 0, d: .4, cam: 'frente' }); break; }
    case 'super': { const esc = Math.max(3, Math.round(H * 1.5 / (9 * N))); add({ z: 1, k: 'bm', x0: x - ca * H * 2.2, y0: y - sa * H * 2.2 - H * .6, x, y, esc, P: PAL.FIGHTING, flip: ca < 0, d: .55, cam: 'frente' }); break; }
    case 'cauda': { const am = ang - .45, R = H * 1.25; arco(x - Math.cos(am) * R * .92, y - Math.sin(am) * R * .92, R, am - 1.25, 2.5, H * .3, P, { d: .42 });
      for (let i = 0; i < 6; i++) { const a = am - 1.1 + i * .44; const px = x - Math.cos(am) * R * .92 + Math.cos(a) * R, py = y - Math.sin(am) * R * .92 + Math.sin(a) * R; if (g.t === 'WATER') puf(px, py, H * .12, H * .2, P, { vx: Math.cos(a) * 60, vy: Math.sin(a) * 60 - 20, d: .4, dl: i * .035 }); else tw(px, py, 8, g.t === 'STEEL' ? PAL.STEEL : P, { dl: i * .035, d: .3 }); } break; }
    case 'pontape': { const am = ang + (esq > 0 ? -.2 : .2), R = H * 1.1; arco(x - Math.cos(am) * R * .9, y - Math.sin(am) * R * .9 + H * .2, R, am - 1.0, 2.0, H * .26, g.t === 'NORMAL' ? PAL.FIGHTING : P, { d: .34 }); break; }
    case 'cabeca': { anel(x, y, H * .3, H * .95, 3, P, { ry: .95, cam: 'frente', d: .4 }); anel(x, y, H * .2, H * .65, 2, P, { ry: .95, cam: 'frente', d: .4, dl: .08 });
      for (let i = 0; i < 7; i++) { const a = ang + Math.PI + (i - 3) * .38; lin(x + Math.cos(a) * H * 1.3, y + Math.sin(a) * H * 1.3, a + Math.PI, H * .7, 1, P[0], { ol: P[3], vx: -Math.cos(a) * 380, vy: -Math.sin(a) * 380, d: .16 }); }
      if (g.t === 'STEEL') for (let i = 0; i < 4; i++) tw(x + RR(-1, 1) * H * .5, y + RR(-1, 1) * H * .5, 12, PAL.STEEL, { dl: i * .04, d: .35 });
      if (g.t === 'PSYCHIC') anel(x, y, H * .1, H * 1.25, 2, P, { ry: .95, cam: 'frente', d: .5, dl: .14 }); break; }
    case 'invest': for (let i = 0; i < 12; i++) { const a = ang + RR(-.55, .55); lin(x + Math.cos(a) * H * .3, y + Math.sin(a) * H * .3, a, H * RR(.9, 1.7), 1 + (i % 3 === 0 ? 1 : 0), P[0], { ol: P[3], vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, d: .26 }); } break;
    case 'briga': { const NP = g.t === 'FAIRY' ? PAL.FAIRY : PAL.NORMAL;
      add({ k: 'fn2', x, y, H, P: NP, d: .55, cam: 'frente' }); for (let i = 0; i < 6; i++) tw(x + RR(-1, 1) * H * .7, y + RR(-1, 1) * H * .6, 10 + (i % 2) * 4, i % 2 ? NP : PAL.ELECTRIC, { d: .4, dl: .03 * i }); break; }
    case 'veloz': for (let i = 0; i < 9; i++) { const a = ang + Math.PI + RR(-.35, .35); lin(x + RR(-1, 1) * H * .4, y + RR(-1, 1) * H * .5, ang, H * RR(1.2, 2.2), 1, '#FFFFFF', { ol: P[3], vx: ca * 200, vy: sa * 200, d: .25 }); void a; } break;
  }
}
function rajada(c) {   // Close Combat: vários golpes seguidos com estrelas
  const { x, y, H, ang } = c, P = PAL.FIGHTING, esc = Math.max(2, Math.round(H * .6 / (9 * N)));
  for (let i = 0; i < 8; i++) fn(.05 + i * .065, () => {
    const ox = RR(-.5, .5) * H, oy = RR(-.55, .45) * H, lado = i % 2 ? 1 : -1, px = x + ox, py = y + oy;
    if (i % 3 === 2) arco(px - lado * H * .6, py, H * .8, lado > 0 ? -.9 : Math.PI - 1.0 + .2, 2.0 * (lado > 0 ? 1 : 1), H * .15, P, { d: .22 }); else add({ z: 1, k: 'bm', x0: px - lado * H * 1.1, y0: py + RR(-.2, .2) * H, x: px, y: py, esc, P, flip: lado < 0, d: .26, cam: 'frente' });
    estrela(px, py, H * RR(.45, .7), 6, i % 2 ? PAL.NORMAL : P, { d: .2, cam: 'frente' }); for (let j = 0; j < 4; j++) { const a = RR(0, TAU); lin(px + Math.cos(a) * H * .3, py + Math.sin(a) * H * .3, a, H * .35, 1, P[0], { ol: P[3], vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, d: .14 }); }
    puf(px, py + H * .3, H * .1, H * .22, POEIRA, { d: .3, vy: -20, cam: 'atras' });
  });
  void ang;
}
function impacto(e) {
  const f = e.f, al = e.alvo, g = e.g; if (!f || !g || !al) return; const st = est(f), H = alt(al), x = al.x, y = al.y - (al.z || 0) - H * .5, gy = al.y + 2, ang = Math.atan2(al.y - f.y, al.x - f.x);
  const rep = L0.t - (al._pxH || -9) < .12; al._pxH = L0.t;
  const P = g.nome === 'Double-Edge' ? OURO : g.nome === 'Brave Bird' ? AZUL : pal(g.t), sc = cl(.85 + g.pw / 240, .9, 1.35) * (e.forte ? 1.15 : 1) * (rep ? .7 : 1), es = estiloDe(g);
  const cam = (L0.t - (st.corteT || -9)) < .08;   // corte (melee) já desenhou a arma
  // base do impacto: estrela grande ATRÁS do alvo (o sprite continua legível) + miolo na frente
  estrela(x, y, H * 1.45 * sc, 8, P, { d: .36, cam: 'atras' }); estrela(x, y, H * .7 * sc, 6, P, { d: .2, cam: 'frente', rot: .4 });
  anel(al.x, al.y + 4, H * .3, H * 1.5 * sc, 3, P, { d: .42 }); if (!rep) anel(al.x, al.y + 4, H * .2, H * 1.0 * sc, 2, POEIRA, { d: .38, dl: .06 });
  for (let i = 0; i < 4; i++) puf(al.x + RR(-.5, .5) * H * .6, gy, H * .14, H * .3, POEIRA, { vx: RR(-1, 1) * 90, vy: -RR(10, 50), d: RR(.4, .6), cam: 'atras', dl: i * .02 });
  if (!rep && !cam) arma(es, { f, g, x, y, ang, H, alvo: al });
  if (es === 'rajada' && !rep) rajada({ x, y, H, ang });
  if (!rep || g.pw > 90) elemento(g.t, x, y, gy, H, ang, sc * (rep ? .6 : 1));
  if (g.pw >= 90 && !rep) rach(al.x, al.y + 4, H * 1.1, P, { n: 6, d: 1.3 });
}

// ---------------------------------------------------------------------------------------------------------------- trilha / aura durante o avanço
function veloc(bx, by, ang, H, n, P) { const ca = Math.cos(ang), sa = Math.sin(ang); for (let i = 0; i < n; i++) { const p = RR(-.6, .6) * H, fw = RR(-.2, .5) * H;
  lin(bx + ca * fw - sa * p, by + sa * fw + ca * p, ang, H * RR(.8, 1.7), 1, '#FFFFFF', { ol: P[3], vx: -ca * RR(0, 80), vy: -sa * RR(0, 80), d: RR(.16, .28), cam: rnd() < .8 ? 'atras' : 'frente' }); } }
function trilha(f, g, dt, ang, mult = 1) {
  const st = est(f), t = g.t, P = pal(t), H = alt(f), bx = f.x, by = f.y - (f.z || 0) - H * .5, hw = H * .34, ca = Math.cos(ang), sa = Math.sin(ang), n = g.nome;
  const forte = (g.pw >= 100 ? 1.5 : g.pw >= 80 ? 1.2 : 1) * mult, rate = R => { st.acc += dt * R * forte; let m = 0; while (st.acc >= 1) { st.acc--; m++; } return m; };
  const em = () => [bx + RR(-hw, hw) * 1.1, by + RR(-H * .45, H * .45)], cm = () => rnd() < .55 ? 'atras' : 'frente';
  const m = rate(60); veloc(bx, by, ang, H, Math.ceil(m * .45), P);
  if (f.z < 4) for (let i = 0; i < Math.ceil(m * .25); i++) puf(f.x - ca * RR(0, H * .4), f.y + RR(0, 6), H * .12, H * .26, POEIRA, { vx: -ca * RR(20, 90), vy: -RR(5, 40), d: RR(.3, .5), cam: 'chao' });
  let P2 = P;
  if (n === 'Double-Edge') P2 = OURO; else if (n === 'Brave Bird') P2 = AZUL;
  switch (n === 'Double-Edge' ? 'DE' : n === 'Take Down' ? 'TD' : n === 'Brave Bird' ? 'BB' : n === 'Iron Head' || n === 'Heavy Slam' ? 'STEEL' : t) {
    case 'DE': for (let i = 0; i < m; i++) { const a = rnd() * TAU, r = hw * RR(.9, 1.5); lin(bx + Math.cos(a) * r * .5 + ca * H * RR(-.2, .4), by + Math.sin(a) * r * .9, ang, H * RR(.8, 1.5), 2, i % 2 ? OURO[0] : OURO[1], { ol: OURO[3], ob: 1, vx: -ca * 80, vy: -sa * 80, d: RR(.2, .32) }); puf(...em(), H * .17, H * .05, OURO, { vx: -ca * 70, vy: -sa * 70 - 30, d: .35, cool: 1, cam: cm() }); }
      if (rnd() < .5) tw(...em(), 12, OURO, { d: .3 }); break;
    case 'TD': for (let i = 0; i < m; i++) { puf(f.x - ca * H * RR(.1, .6), f.y - RR(0, H * .5), H * .18, H * .3, FUMO, { vx: -ca * 80, vy: -RR(10, 60), d: .45, cam: 'atras' }); } if (rnd() < .4) tw(...em(), 10, PAL.NORMAL, { d: .25 }); break;
    case 'BB': for (let i = 0; i < m; i++) { puf(...em(), H * RR(.16, .26), H * .06, AZUL, { vx: -ca * 90, vy: -sa * 90 - 20, d: RR(.3, .45), cool: 1, cam: cm() }); if (i % 2) lin(...em(), ang + Math.PI + RR(-.8, .8), H * .3, 2, '#FFFFFF', { ol: AZUL[3], ob: 1, vx: -ca * 120 + RR(-60, 60), vy: -sa * 120 + 40, ay: 100, d: .7 }); }
      for (const sg of [-1, 1]) lam(bx - ca * H * .1, by - sa * H * .1, bx - ca * H * .75 + -sa * sg * H * .85, by - sa * H * .75 + ca * sg * H * .85, H * .16, AZUL, { d: .1 }); break;
    case 'FIRE': for (let i = 0; i < m; i++) { const p = em(); puf(p[0], p[1], H * RR(.16, .26), H * .05, P, { vx: -ca * RR(40, 100), vy: -sa * RR(40, 100) - RR(20, 70), ay: -120, cool: 1, d: RR(.3, .5), cam: cm() }); }
      puf(bx + ca * hw * .9, by + sa * hw * .9, H * (n === 'Flare Blitz' ? .34 : .26), H * .12, P, { cool: 1, d: .22, cam: 'frente' }); if (rnd() < .4) blk(...em(), N, P[0], { vx: -ca * 120 + RR(-60, 60), vy: -RR(60, 200), ay: 400, d: .5 }); break;
    case 'DRAGON': for (let i = 0; i < m; i++) { const p = em(); puf(p[0], p[1], H * RR(.14, .24), H * .05, P, { vx: -ca * RR(40, 100), vy: -sa * RR(40, 100) - RR(20, 70), ay: -100, cool: 1, d: RR(.3, .5), cam: cm() }); } if (rnd() < .4) tw(...em(), 9, P, { d: .3 }); break;
    case 'ELECTRIC': for (let i = 0; i < Math.ceil(m * .7); i++) { const a = rnd() * TAU, r1 = hw * RR(.6, 1.0), r2 = hw * RR(1.2, 1.9); bolt(bx + Math.cos(a) * r1, by + Math.sin(a) * r1 * 1.2, bx + Math.cos(a) * r2 + RR(-8, 8), by + Math.sin(a) * r2 * 1.3, P, { d: .1, amp: 9, th: 1 }); }
      if (n === 'Wild Charge') bolt(bx - ca * H * 1.5, by - sa * H * 1.5 + RR(-10, 10), bx, by, P, { d: .1, amp: 14, th: 2, cam: 'atras' }); if (rnd() < .5) blk(...em(), N, P[0], { vx: -ca * 100 + RR(-90, 90), vy: RR(-90, 90), ay: 200, d: .3 }); break;
    case 'WATER': for (let i = 0; i < m; i++) { const p = em(); puf(p[0], p[1], H * RR(.14, .22), H * .08, P, { vx: -ca * RR(60, 130), vy: -sa * RR(60, 130), d: RR(.3, .45), cam: cm() }); if (i % 2) blk(p[0], p[1], N, P[0], { vx: -ca * RR(80, 200) + RR(-50, 50), vy: -RR(60, 200), ay: 1000, d: .5, ol: P[3] }); } break;
    case 'STEEL': for (let i = 0; i < Math.ceil(m * .5); i++) tw(...em(), RR(8, 14), PAL.STEEL, { d: .22 }); for (let i = 0; i < m; i++) lin(...em(), ang, H * RR(.6, 1.2), 1, i % 2 ? '#FFFFFF' : P[1], { ol: P[3], vx: -ca * 100, vy: -sa * 100, d: .2 }); break;
    case 'FLYING': for (let i = 0; i < m; i++) { if (i % 3 === 0) lin(...em(), ang + Math.PI + RR(-.7, .7), H * .28, 2, P[0], { ol: P[3], ob: 1, vx: -ca * 90 + RR(-50, 50), vy: -sa * 90 + 30, ay: 120, d: .8 }); puf(...em(), H * .1, H * .2, P, { vx: -ca * 80, vy: -sa * 80, d: .35, cam: cm() }); } break;
    case 'PSYCHIC': if (rnd() < dt * 22) anel(bx + ca * hw * .7, by, H * .1, H * .55, 3, P, { ry: 1.5, cam: 'frente', d: .3 }); for (let i = 0; i < Math.ceil(m * .4); i++) tw(...em(), 9, P, { d: .3 }); break;
    case 'FIGHTING': for (let i = 0; i < m; i++) { const p = em(); puf(p[0], p[1], H * .14, H * .05, P, { vx: -ca * 80, vy: -sa * 80 - 30, ay: -90, cool: 1, d: .35, cam: cm() }); } break;
    case 'GHOST': case 'DARK': for (let i = 0; i < Math.ceil(m * .5); i++) puf(...em(), H * RR(.08, .14), H * .04, P, { vx: -ca * 70, vy: -sa * 70 - 30, d: RR(.25, .4), cam: cm() }); if (t === 'GHOST' && rnd() < .3) tw(...em(), 8, P, { d: .35 }); break;
    case 'POISON': for (let i = 0; i < Math.ceil(m * .6); i++) add({ k: 'bub', x: bx + RR(-hw, hw), y: by + RR(-H * .4, H * .4), r: RR(5, 11), vx: -ca * 50, vy: -RR(30, 90), ay: -20, P, d: RR(.4, .65), cam: cm() }); break;
    case 'BUG': case 'GRASS': for (let i = 0; i < Math.ceil(m * .6); i++) lin(...em(), RR(0, TAU), H * .18, 2, i % 2 ? P[1] : P[0], { ol: P[3], ob: 1, vx: -ca * 100 + RR(-60, 60), vy: -sa * 100 + RR(-60, 60), ay: 120, d: RR(.4, .7) }); break;
    case 'ICE': for (let i = 0; i < m; i++) { if (i % 2) lin(...em(), RR(0, TAU), H * .16, 2, P[0], { ol: P[3], ob: 1, vx: -ca * 90, vy: RR(-30, 80), d: .5 }); else puf(...em(), H * .1, H * .2, P, { vx: -ca * 70, vy: -sa * 70, d: .4, cam: cm() }); } break;
    case 'GROUND': case 'ROCK': for (let i = 0; i < Math.ceil(m * .8); i++) { blk(f.x - ca * H * RR(.1, .5), f.y + RR(-4, 0) - RR(0, H * .1), N * (1 + (i % 3)), i % 2 ? P[1] : P[2], { ol: P[3], vx: -ca * RR(60, 220), vy: -RR(120, 320), ay: 1100, d: .6, gy: f.y + 6 }); } break;
    case 'FAIRY': for (let i = 0; i < m; i++) { if (i % 2) tw(...em(), RR(8, 14), i % 4 ? P : PAL.NORMAL, { d: .3 }); else puf(...em(), H * .12, H * .05, P, { vx: -ca * 60, vy: -sa * 60 - 20, d: .35, cool: 0, cam: cm() }); } break;
    default: for (let i = 0; i < Math.ceil(m * .5); i++) puf(...em(), H * .12, H * .2, P, { vx: -ca * 80, vy: -sa * 80, d: .3, cam: cm() });
  }
  void P2;
}
function carga(f, g, dt) {   // preparo: faíscas do elemento convergem no corpo (antecipação)
  const st = est(f), P = pal(g.t), H = alt(f), bx = f.x, by = f.y - (f.z || 0) - H * .5; st.acc += dt * 28; while (st.acc >= 1) { st.acc--; const a = rnd() * TAU, r = H * RR(.9, 1.4);
    lin(bx + Math.cos(a) * r, by + Math.sin(a) * r * .8, a + Math.PI, H * .3, 1, P[0], { ol: P[3], vx: -Math.cos(a) * r * 5, vy: -Math.sin(a) * r * 4, d: .18 }); }
}

// ---------------------------------------------------------------------------------------------------------------- eventos do motor
function golpe(e) {
  const f = e.f, g = e.g, st = est(f); st.g = g; st.gt = L0.t; const H = alt(f), ang = typeof f.mira === 'number' ? f.mira : 0, ca = Math.cos(ang), sa = Math.sin(ang), P = pal(g.t), es = estiloDe(g), al = L0.outro ? L0.outro(f) : null;
  if (g.forma === 'melee') { st.lunge = .26; st.ang = ang; puf(f.x - ca * H * .25, f.y + 2, H * .14, H * .3, POEIRA, { cam: 'chao', vx: -ca * 70, vy: -20, d: .35 }); }
  if (g.forma === 'dash' || g.forma === 'furia') arrancada(f, g, ang, H);
  if ((es === 'mand') && al && (g.forma === 'dash' || g.forma === 'furia')) arma('mand', { g, x: al.x, y: al.y - al.z - alt(al) * .5, ang, H: alt(al), alvo: al });
}
function arrancada(f, g, ang, H) {
  const P = pal(g.t), ca = Math.cos(ang), sa = Math.sin(ang), bx = f.x, by = f.y - (f.z || 0) - H * .5;
  anel(f.x, f.y + 4, H * .2, H * .9, 3, P, { d: .35 }); for (let i = 0; i < 5; i++) puf(f.x - ca * H * RR(.1, .5), f.y + RR(-2, 6), H * .16, H * .36, POEIRA, { vx: -ca * RR(60, 160), vy: -RR(10, 50), d: .5, cam: 'atras', dl: i * .015 });
  veloc(bx, by, ang, H, 10, P); estrela(bx - ca * H * .2, by - sa * H * .2, H * .6, 6, P, { d: .16, cam: 'atras' });
}
function corte(e) {
  const f = e.f, g = e.g; if (!f || !g) return; const st = est(f), al = L0.outro ? L0.outro(f) : null, es = estiloDe(g), ang = e.ang ?? f.mira ?? 0, Ha = alt(f); st.corteT = L0.t;
  let x, y, H = Ha, ao = null; const dd = al ? Math.hypot(al.x - f.x, al.y - f.y) : 1e9;
  if (al && dd <= (g.alc || 80) + al.raio + 10) { H = alt(al); x = al.x; y = al.y - (al.z || 0) - H * .5; ao = al; } else { const r = f.raio + (g.alc || 80) * .55; x = f.x + Math.cos(ang) * r; y = f.y - Ha * .45 + Math.sin(ang) * r * .6; }
  if (g.forma === 'prende') { const am = ang; arco(f.x + Math.cos(am) * f.raio * .3, f.y - Ha * .4, (g.alc || 90) * .8, am - 1.1, 2.2, Ha * .14, CORDA, { d: .3 }); return; }
  arma(es, { f, g, x, y, ang, H, alvo: ao, rapido: true });
}
function barrigada(e) {   // pouso da barrigada: onda de choque no chão
  const f = e.f, st = est(f), g = st.g || { t: 'NORMAL', nome: 'Body Slam' }, P = pal(g.t), R = e.R || 150, H = alt(f), x = e.x, y = e.y, aco = g.t === 'STEEL' || g.nome === 'Heavy Slam';
  anel(x, y, R * .15, R * 1.05, 4, P, { d: .5 }); anel(x, y, R * .1, R * .7, 3, POEIRA, { d: .45, dl: .06 }); anel(x, y, R * .05, R * .4, 2, P, { d: .4, dl: .12 }); rach(x, y, R * .9, P, { n: 9, d: 1.8 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + RR(-.2, .2); puf(x + Math.cos(a) * H * .3, y - H * .05, H * .2, H * .42, POEIRA, { vx: Math.cos(a) * RR(120, 260), vy: Math.sin(a) * RR(40, 100) - 30, d: RR(.5, .8), cam: i % 2 ? 'frente' : 'atras', dl: .02 * (i % 4) }); }
  for (let i = 0; i < 10; i++) { const a = RR(0, TAU); blk(x + Math.cos(a) * 20, y, N * (2 + i % 3), i % 2 ? PAL.GROUND[1] : PAL.GROUND[2], { ol: PAL.GROUND[3], vx: Math.cos(a) * RR(100, 300), vy: -RR(260, 620), ay: 1200, d: RR(.6, .95), gy: y + 8 }); }
  estrela(x, y - H * .1, H * 1.1, 8, P, { d: .3, cam: 'atras', mx: .6 }); if (aco) for (let i = 0; i < 6; i++) tw(x + RR(-1, 1) * H * .8, y - RR(0, H * .8), 12, PAL.STEEL, { d: .35, dl: i * .03 });
}
function evento(e, L) {
  L0 = L; if (!L) return; const g = e.g; if (tem(g) && !(e.tipo === 'golpe' && MOVEL.has(g.forma))) return;
  switch (e.tipo) {
    case 'golpe': if (g && COBRE.has(g.forma)) golpe(e); break;
    case 'corte': if (g && COBRE.has(g.forma)) corte(e); break;
    case 'acerto': if (g && COBRE.has(g.forma) && e.alvo && e.f) impacto(e); break;
    case 'saltoGolpe': { const f = e.f, st = est(f), g2 = f.salto && f.salto.g; if (g2) st.g = g2; const H = alt(f); anel(f.x, f.y + 4, H * .2, H * .9, 3, pal(st.g ? st.g.t : 'NORMAL'), { d: .35 }); for (let i = 0; i < 6; i++) puf(f.x + RR(-1, 1) * H * .4, f.y + 2, H * .15, H * .34, POEIRA, { vx: RR(-1, 1) * 100, vy: -RR(10, 60), d: .5, cam: 'atras' }); break; }
    case 'barrigada': barrigada(e); break;
    case 'chuteAcerta': { const f = e.f, st = est(f), g2 = st.g || { t: 'FIGHTING', nome: 'Jump Kick', pw: 100 }, H = alt(f), P = pal(g2.t); arma('pontape', { g: g2, x: e.x, y: e.y - H * .5, ang: Math.atan2(e.y - f.y, e.x - f.x), H }); break; }
    case 'chuteFalha': { const f = e.f, H = alt(f); for (let i = 0; i < 8; i++) puf(f.x + RR(-1, 1) * H * .5, f.y, H * .16, H * .36, POEIRA, { vx: RR(-1, 1) * 150, vy: -RR(10, 70), d: .6, cam: i % 2 ? 'frente' : 'atras' }); anel(f.x, f.y + 4, H * .2, H * 1.1, 3, POEIRA, { d: .45 }); for (let i = 0; i < 4; i++) tw(f.x + RR(-1, 1) * H * .5, f.y - H * RR(.7, 1.1), 10, PAL.ELECTRIC, { d: .6, dl: i * .08 }); break; }
    case 'vooSobe': { const f = e.f, H = alt(f), g2 = est(f).g || { t: 'FLYING' }, P = pal(g2.t); anel(e.x, e.y + 4, H * .2, H * 1.4, 4, PAL.FLYING, { d: .5 }); anel(e.x, e.y + 4, H * .1, H * .9, 3, POEIRA, { d: .45, dl: .06 });
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; puf(e.x + Math.cos(a) * H * .3, e.y - 4, H * .16, H * .36, POEIRA, { vx: Math.cos(a) * RR(100, 220), vy: Math.sin(a) * 60 - 20, d: .55, cam: 'atras' }); }
      for (let i = 0; i < 12; i++) lin(e.x + RR(-1, 1) * H * .5, e.y - RR(0, H), -Math.PI / 2, H * RR(1, 2), 1, '#FFFFFF', { ol: PAL.FLYING[3], vy: -RR(200, 500), d: .35, dl: i * .01 });
      if (g2.t === 'FLYING') for (let i = 0; i < 6; i++) lin(e.x + RR(-1, 1) * H * .5, e.y - H * .5, RR(0, TAU), H * .28, 2, '#FFFFFF', { ol: P[3], ob: 1, vx: RR(-80, 80), vy: -RR(60, 160), ay: 100, d: 1 }); break; }
    case 'vooCai': { const f = e.f, H = alt(f); anel(f.x, f.y + 4, H * 1.7, H * .5, 4, pal((est(f).g || { t: 'NORMAL' }).t), { d: .2 }); break; }
    case 'vooPousa': { const f = e.f, st = est(f), g2 = st.g || { t: 'FLYING', pw: 90 }, P = pal(g2.t), H = alt(f), x = e.x, y = e.y;
      anel(x, y, H * .2, H * 1.9, 5, P, { d: .5 }); anel(x, y, H * .1, H * 1.3, 3, POEIRA, { d: .45, dl: .05 }); anel(x, y, H * .1, H * .8, 2, P, { d: .4, dl: .1 }); rach(x, y, H * 1.6, P, { n: 10, d: 1.8 });
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + RR(-.2, .2); puf(x + Math.cos(a) * H * .3, y - 4, H * .2, H * .44, POEIRA, { vx: Math.cos(a) * RR(130, 280), vy: Math.sin(a) * 90 - 30, d: RR(.5, .8), cam: i % 2 ? 'frente' : 'atras' }); }
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; lin(x + Math.cos(a) * H * .5, y + Math.sin(a) * H * .3, a, H * 1.1, 1, '#FFFFFF', { ol: P[3], vx: Math.cos(a) * 420, vy: Math.sin(a) * 260, d: .22, cam: 'frente' }); }
      for (let i = 0; i < 10; i++) { const a = RR(0, TAU); blk(x, y, N * (2 + i % 3), i % 2 ? PAL.GROUND[1] : PAL.GROUND[2], { ol: PAL.GROUND[3], vx: Math.cos(a) * RR(100, 320), vy: -RR(280, 640), ay: 1200, d: .9, gy: y + 8 }); }
      estrela(x, y - H * .2, H * 1.5, 8, P, { d: .34, cam: 'atras', mx: .7 }); break; }
    case 'cavaEntra': { const f = e.f, H = alt(f), x = e.x, y = e.y, P = e.agua ? PAL.WATER : PAL.GROUND; anel(x, y + 2, H * .15, H * .95, 3, P, { d: .45 });
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; blk(x + Math.cos(a) * H * .2, y, N * (1 + i % 3), i % 2 ? P[1] : P[2], { ol: P[3], vx: Math.cos(a) * RR(80, 200), vy: -RR(200, 440), ay: 1100, d: .7, gy: y + 6 }); puf(x + Math.cos(a) * H * .25, y - 4, H * .14, H * .3, e.agua ? PAL.WATER : POEIRA, { vx: Math.cos(a) * 110, vy: -30, d: .5, cam: i % 2 ? 'frente' : 'atras' }); }
      for (let i = 0; i < 8; i++) lin(x + Math.cos(i / 8 * TAU) * H * .5, y - 8, i / 8 * TAU + Math.PI, H * .5, 1, P[0], { ol: P[3], vx: -Math.cos(i / 8 * TAU) * 220, vy: 0, d: .22 }); break; }
    case 'rastro': { const f = e.f; if (!f.cava) break; const H = alt(f), ag = f.cava.agua; if (ag) anel(e.x, e.y + 2, H * .12, H * .5, 2, PAL.WATER, { d: .5 }); else puf(e.x, e.y + 4, H * .2, H * .12, PAL.GROUND, { d: .55, cam: 'chao', drag: 3 }); break; }
    case 'cavaSai': { const f = e.f, H = alt(f), x = e.x, y = e.y, ag = e.agua, P = ag ? PAL.WATER : PAL.GROUND;
      anel(x, y + 2, H * .2, H * 1.7, 5, P, { d: .5 }); anel(x, y + 2, H * .1, H * 1.1, 3, ag ? PAL.WATER : POEIRA, { d: .45, dl: .06 }); if (!ag) rach(x, y, H * 1.5, P, { n: 9, d: 1.8 });
      for (let i = 0; i < 14; i++) { const a = RR(-.9, .9) - Math.PI / 2; blk(x + RR(-1, 1) * H * .3, y, N * (2 + i % 3), ag ? (i % 2 ? P[0] : P[1]) : (i % 2 ? P[1] : P[2]), { ol: P[3], vx: Math.cos(a) * RR(100, 320), vy: -RR(300, 760), ay: 1200, d: RR(.7, 1), gy: y + 8 }); }
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; puf(x + Math.cos(a) * H * .3, y - 6, H * .2, H * .5, ag ? PAL.WATER : POEIRA, { vx: Math.cos(a) * RR(80, 200), vy: Math.sin(a) * 40 - RR(40, 160), d: RR(.5, .8), cam: i % 2 ? 'frente' : 'atras' }); }
      for (let i = 0; i < 8; i++) lin(x + RR(-1, 1) * H * .35, y - RR(0, H * .4), -Math.PI / 2, H * RR(.8, 1.6), 1, P[0], { ol: P[3], vy: -RR(240, 560), d: .3 });
      estrela(x, y - H * .4, H * 1.2, 8, P, { d: .3, cam: 'atras', mx: .8 }); break; }
    case 'sombraSome': { const f = e.f, H = alt(f), P = PAL.GHOST; anel(e.x, e.y + 4, H * 1.0, H * .1, 3, P, { d: .4 });
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; puf(e.x + Math.cos(a) * H * .6, e.y - H * .5 + Math.sin(a) * H * .5, H * .22, H * .06, P, { vx: -Math.cos(a) * 160, vy: -Math.sin(a) * 160, d: .38, drag: 1 }); } break; }
    case 'sombraVolta': { const f = e.f, H = alt(f), P = PAL.GHOST, x = e.x, y = e.y; anel(x, y + 4, H * .1, H * 1.3, 4, P, { d: .5 }); estrela(x, y - H * .5, H * .9, 8, P, { d: .26, cam: 'atras' });
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; puf(x + Math.cos(a) * H * .25, y - H * .5 + Math.sin(a) * H * .3, H * .1, H * .3, P, { vx: Math.cos(a) * 190, vy: Math.sin(a) * 160, d: .5, cool: 0, cam: i % 2 ? 'frente' : 'atras' }); } break; }
    case 'rolaComeca': { const f = e.f, H = alt(f); anel(e.x, e.y + 4, H * .2, H * 1.0, 3, PAL.ROCK, { d: .4 }); for (let i = 0; i < 6; i++) puf(e.x + RR(-1, 1) * H * .4, e.y + 2, H * .14, H * .32, POEIRA, { vx: RR(-1, 1) * 120, vy: -RR(10, 50), d: .5, cam: 'atras' }); break; }
    case 'rolaBate': { const f = e.f, st = est(f), g2 = (f.cava && f.cava.g) || st.g || { t: 'ROCK', pw: 60 }, P = pal(g2.t), H = alt(f), x = e.x, y = e.y - H * .4, gy = e.y + 4;
      estrela(x, y, H * (e.parede || e.pedra ? .9 : 1.0), 8, P, { d: .3, cam: 'atras' }); estrela(x, y, H * .5, 6, P, { d: .18, cam: 'frente' }); anel(e.x, gy, H * .2, H * 1.2, 3, P, { d: .4 });
      for (let i = 0; i < (e.parede || e.pedra ? 10 : 6); i++) { const a = RR(0, TAU); blk(x, y, N * (1 + i % 3), i % 2 ? PAL.ROCK[1] : PAL.ROCK[2], { ol: PAL.ROCK[3], vx: Math.cos(a) * RR(120, 320), vy: -RR(160, 460), ay: 1100, d: .8, gy }); }
      for (let i = 0; i < 4; i++) puf(e.x + RR(-1, 1) * H * .5, gy, H * .15, H * .32, POEIRA, { vx: RR(-1, 1) * 100, vy: -RR(10, 40), d: .5, cam: 'atras' }); break; }
    case 'rolaFim': { const f = e.f, H = alt(f); anel(e.x, e.y + 4, H * .2, H * 1.0, 3, PAL.ROCK, { d: .4 }); for (let i = 0; i < 6; i++) puf(e.x + RR(-1, 1) * H * .5, e.y + 2, H * .16, H * .34, POEIRA, { vx: RR(-1, 1) * 130, vy: -RR(10, 50), d: .55, cam: 'atras' }); break; }
    case 'furiaInveste': { const f = e.f, st = est(f), g2 = st.g; if (g2 && e.n > 1) { const H = alt(f), ang = f.mira || 0; veloc(f.x, f.y - H * .5, ang, H, 8, pal(g2.t)); } break; }
    case 'prende': { const al = e.alvo, g2 = est(e.f).g || { t: 'NORMAL' }, H = alt(al); bandas.set(al, { g: g2, t0: L.t }); anel(al.x, al.y - H * .5, H * 1.3, H * .55, 3, CORDA, { ry: 1.1, cam: 'frente', d: .3 }); anel(al.x, al.y + 4, H * 1.3, H * .55, 3, CORDA, { d: .3 }); break; }
    case 'solta': { const al = e.f; bandas.delete(al); const H = alt(al); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; blk(al.x + Math.cos(a) * H * .3, al.y - H * RR(.2, .8), N * (1 + i % 2), i % 2 ? CORDA[1] : CORDA[0], { ol: CORDA[3], vx: Math.cos(a) * RR(100, 260), vy: -RR(60, 260), ay: 900, d: .6, gy: al.y + 4 }); } anel(al.x, al.y + 4, H * .3, H * 1.2, 3, CORDA, { d: .35 }); break; }
    case 'recuo': { const f = e.f; if (!f) break; const st = est(f); if (L.t - (st.gt || -9) > 1.2) break; const H = alt(f), P = pal((st.g || { t: 'NORMAL' }).t); for (let i = 0; i < 6; i++) blk(f.x + RR(-1, 1) * H * .3, f.y - H * RR(.3, .9), N, i % 2 ? P[0] : P[1], { vx: RR(-1, 1) * 160, vy: -RR(80, 260), ay: 500, d: .5 }); anel(f.x, f.y + 4, H * .2, H * .8, 2, PAL.FIGHTING, { d: .3 }); break; }
  }
}

// ---------------------------------------------------------------------------------------------------------------- atualização por quadro
function update(dt, L) {
  L0 = L; if (!L) return;
  if (dt > 0) for (const f of L.f) {
    if (!f || f.fora || f.vivo === false) continue; const st = est(f), H = alt(f);
    if (f.preparo && f.preparo.g && COBRE.has(f.preparo.g.forma) && !tem(f.preparo.g)) carga(f, f.preparo.g, dt);
    if (f.dash && COBRE.has(f.dash.g.forma) && !tem(f.dash.g)) { const a = Math.atan2(f.dash.vy, f.dash.vx); st.rest = .2; st.ang = a; st.rg = f.dash.g; trilha(f, f.dash.g, dt, a); }
    else if (st.rest > 0 && st.rg) { st.rest -= dt; trilha(f, st.rg, dt, st.ang || 0, .5); }
    if (st.lunge > 0) { st.lunge -= dt; if (st.g) trilha(f, st.g, dt, st.ang || 0, .55); }
    if (f.salto && f.salto.g && COBRE.has(f.salto.g.forma)) { const s = f.salto, dz = (f.z || 0) - (st.z0 || 0), vx = (s.x1 - s.x0) / s.tot, vy = (s.y1 - s.y0) / s.tot - dz / dt * .6; st.g = s.g; if (s.t / s.tot > .12) trilha(f, s.g, dt, Math.atan2(vy, vx), .8); }
    st.z0 = f.z || 0;
    const c = f.cava;
    if (c && c.g && COBRE.has(c.g.forma)) {
      st.g = c.g;
      if (c.modo === 'voo') { if (c.fase === 0) trilha(f, c.g, dt, -Math.PI / 2, 1.2); else if (c.fase === 3) trilha(f, c.g, dt, Math.PI / 2, 2.2); }
      else if (c.modo === 'rola') {
        const P = pal(c.g.t), bx = f.x, by = f.y - H * .5; st.acc += dt * 50; while (st.acc >= 1) { st.acc--; puf(f.x - Math.cos(c.ang) * H * RR(.1, .5), f.y + RR(-2, 4), H * .16, H * .34, POEIRA, { vx: -Math.cos(c.ang) * RR(30, 120), vy: -RR(10, 50), d: .5, cam: rnd() < .5 ? 'chao' : 'atras' }); if (rnd() < .4) blk(f.x, f.y, N * (1 + (rnd() * 2 | 0)), rnd() < .5 ? PAL.ROCK[1] : PAL.ROCK[2], { ol: PAL.ROCK[3], vx: -Math.cos(c.ang) * RR(60, 200), vy: -RR(120, 320), ay: 1100, d: .6, gy: f.y + 6 }); }
        const ph = L.t * 14; arco(bx, by, H * .55, ph, 2.2, N * 1.4, P, { d: .07, cam: 'frente' }); arco(bx, by, H * .55, ph + Math.PI, 2.2, N * 1.4, P, { d: .07, cam: 'atras' }); if (c.g.t !== 'ROCK') trilha(f, c.g, dt, c.ang, .4);
      } else if (c.modo !== 'sombra' && f.sub) {   // cavar: torrões e poeira sobre o montinho
        const ag = c.agua, P = ag ? PAL.WATER : PAL.GROUND; st.acc += dt * 45; while (st.acc >= 1) { st.acc--; const a = rnd() * TAU; blk(f.x + Math.cos(a) * H * .25, f.y - H * .05, N * (1 + (rnd() * 2 | 0)), rnd() < .5 ? P[1] : P[0], { ol: P[3], vx: Math.cos(a) * RR(40, 140), vy: -RR(160, 380), ay: 1200, d: .55, gy: f.y + 6 }); if (rnd() < .5) puf(f.x + RR(-1, 1) * H * .3, f.y, H * .14, H * .3, ag ? PAL.WATER : POEIRA, { vx: RR(-1, 1) * 50, vy: -RR(20, 70), d: .45, cam: 'atras' }); }
      }
    }
  }
  for (let i = fx.length - 1; i >= 0; i--) {
    const q = fx[i]; q.t += dt; if (q.t < 0) continue;
    if (q.k === 'fn') { fx.splice(i, 1); try { q.fn(); } catch (err) { console.warn('px_contato fn', err); } continue; }
    if (q.t >= q.d) { fx.splice(i, 1); continue; }
    if (q.vx !== undefined) { const dr = Math.max(0, 1 - (q.drag || 0) * dt); q.vx *= dr; q.vy = q.vy * dr + (q.ay || 0) * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.k === 'blk' && q.gy !== undefined && q.y > q.gy && q.vy > 0) { q.y = q.gy; q.vy = -q.vy * .3; q.vx *= .5; if (Math.abs(q.vy) < 40) { q.vy = 0; q.vx = 0; q.ay = 0; } } }
    if (q.follow && q.t < q.cT) { const a = q.follow, Ha = alt(a); q.x = a.x; q.y = a.y - (a.z || 0) - Ha * .5; }
  }
}

// ---------------------------------------------------------------------------------------------------------------- desenho
function nuvem(k, q, u) {   // Play Rough: nuvem de briga que balança
  const ud = uf(u), P = q.P, H = q.H, j = () => Math.round(Math.sin(q.t * 70 + 1) * 4);
  for (const [dx, dy, r] of [[0, 0, .55], [-.45, .1, .38], [.45, -.05, .4], [-.15, -.4, .34], [.2, .4, .36], [-.4, .42, .3], [.5, .38, .28]]) { const x = q.x + dx * H + j() * (dx > 0 ? 1 : -1), y = q.y + dy * H + (dy > 0 ? 1 : -1) * j() * .5; disco(k, x, y, r * H + N, P[3], ud); disco(k, x, y, r * H, P[2], ud); disco(k, x - r * H * .12, y - r * H * .14, r * H * .84, P[1], ud); disco(k, x - r * H * .3, y - r * H * .3, r * H * .4, P[0], ud); }
}
function pontoMarca(k, x, y, R, P, u, fase) {   // zona que vai ser atingida (telegrafo do golpe)
  const ry = R * .62, pul = Math.sin(L0.t * 16) > 0; elipse(k, x, y, R, ry, FUMO[3], .83); aneis(k, x, y, R, ry, 3, P[3], 0); aneis(k, x, y, R, ry, 1, pul || fase ? P[0] : P[1], 0);
  const r2 = R * (1 - u * .75); aneis(k, x, y, r2, r2 * .62, 2, P[3], 0); aneis(k, x, y, r2, r2 * .62, 1, P[0], 0);
}
function dinamico(k, cam) {
  if (!L0 || !L0.f) return;
  for (const f of L0.f) {
    if (!f || f.fora) continue; const H = alt(f);
    if (cam === 'chao') {
      if (f.salto && f.salto.g && COBRE.has(f.salto.g.forma)) { const s = f.salto, u = cl(s.t / s.tot, 0, 1); pontoMarca(k, s.x1, s.y1, s.chute ? 105 : 150, pal(s.g.t), u, 0); }
      const c = f.cava;
      if (c && c.modo === 'voo' && c.g && COBRE.has(c.g.forma)) { const P = pal(c.g.t); if (c.fase === 1 || c.fase === 2) { pontoMarca(k, f.x, f.y, 100, P, c.fase === 2 ? cl(c.t / .35, 0, 1) : .2, c.fase === 2 && Math.floor(c.t * 14) % 2 === 0); } else if (c.fase === 3) pontoMarca(k, f.x, f.y, 100, P, 1, 1); }
      if (c && c.modo === 'sombra' && c.fase === 1 && c.dx !== undefined) { const u = cl(c.t / .6, 0, 1), P = PAL.GHOST; elipse(k, c.dx, c.dy, H * (.25 + .45 * u), H * (.14 + .22 * u), P[3], .5); elipse(k, c.dx, c.dy, H * (.2 + .35 * u), H * (.1 + .17 * u), P[2], .75); aneis(k, c.dx, c.dy, H * .8 * (1 - u * .4), H * .4 * (1 - u * .4), 1, P[0], 0.6);
        if (Math.floor(c.t * 5) % 2 === 0) { k.fillStyle = '#FFFFFF'; k.fillRect(Math.round((c.dx - H * .12) / N) * N, Math.round((c.dy - H * .1) / N) * N, N * 2, N * 2); k.fillRect(Math.round((c.dx + H * .08) / N) * N, Math.round((c.dy - H * .1) / N) * N, N * 2, N * 2); } }
    }
    if (cam === 'atras' && f.cava && !f.cava.modo && f.sub) {   // montinho de terra (ou ondas) onde o cavador está
      const ag = f.cava.agua, P = ag ? PAL.WATER : PAL.GROUND, x = f.x, y = f.y - H * .04, wob = Math.round(Math.sin(L0.t * 30) * N * .5);
      if (!ag) { elipse(k, x, y + wob, H * .42 + N, H * .24 + N, P[3]); elipse(k, x, y + wob, H * .42, H * .24, P[2]); elipse(k, x - 4, y - 4 + wob, H * .34, H * .18, P[1]); elipse(k, x - 10, y - 8 + wob, H * .16, H * .08, P[0]); }
      else { aneis(k, x, y, H * .5, H * .28, 3, P[3], 0); aneis(k, x, y, H * .5, H * .28, 1, P[0], 0); aneis(k, x, y, H * .32, H * .18, 2, P[1], 0); }
    }
    if (f.preso && bandas.has(f) && (cam === 'atras' || cam === 'frente')) {
      const b = bandas.get(f), rx = H * .36, fy = f.y - (f.z || 0), ph = L0.t * 5, nn = Math.ceil(H * .95 / (N * 1.2));
      for (const [th, col] of [[4, CORDA[3]], [2, CORDA[1]]]) for (let i = 0; i <= nn; i++) { const s = i / nn, a = s * TAU * 2.3 + ph, fr = Math.sin(a) > 0; if ((cam === 'frente') !== fr) continue; bloco(k, f.x + Math.cos(a) * rx * (.92 + .08 * Math.sin(s * 5)), fy - s * H * .95, th, col, 0); }
      void b;
    } else if (!f.preso && bandas.has(f)) bandas.delete(f);
  }
}
function desenhar(c, cam) {
  let tem = false; for (const q of fx) if (q.cam === cam && q.t >= 0 && q.k !== 'fn') { tem = true; break; }
  if (!tem && !(L0 && L0.f && L0.f.some(f => f && !f.fora && ((cam === 'chao' && (f.salto || f.cava)) || (cam === 'atras' && f.cava) || ((cam === 'atras' || cam === 'frente') && f.preso))))) return;
  const k = Pix.abrir(c);
  try {
    for (let z = 0; z < 2; z++) for (const q of fx) { if (q.cam !== cam || q.t < 0 || q.k === 'fn' || (q.z || 0) !== z) continue; const u = q.t / q.d; const d = q.k === 'fn2' ? nuvem : DES[q.k]; if (d) d(k, q, u); }
    dinamico(k, cam);
  } finally { Pix.fechar(c, k); }
}

export const camada = registrar({
  cobre(g) { return !!g && COBRE.has(g.forma); }, evento, update, desenhar, limpar() { fx = []; bandas.clear(); },
});

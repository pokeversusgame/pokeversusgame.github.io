// px_area.js — v148: golpes de ÁREA em pixel art grande: onda (Earthquake, Surf, Discharge...), cone (Hyper Voice, Rock Slide, Blizzard...),
// pilares (Stone Edge, Rock Tomb) e golpes em si mesmo (Swords Dance, Dragon Dance, Iron Defense...). Ver pxreg.js.
// Tudo desenhado em blocos de 4 px do mundo (grade do Pix), cores chapadas [contorno, escuro, médio, claro, branco] e some por pontilhado.
// O alcance vem do evento do motor (g.alc / e.R / pilar.r): nada de número fixo para a área.
import { linguaEm, temLingua } from './rastro.js';
import { registrar } from './pxreg.js';
import { fumaca } from './energia.js';
import { Pix } from './fx.js';
import { tem } from './px_modelo.js';   // v171: golpes com animação nova ficam fora daqui (menos a pedra dos pilares, que continua sendo desta camada)

const N = 4, TAU = Math.PI * 2, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, YR = .8;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = Math.random, rr = (a, b) => a + rnd() * (b - a), ri = (a, b) => Math.floor(rr(a, b + 1));
const sn = v => v;
const stg = (u, a, b) => u <= a ? 0 : u >= b ? 4 : (u - a) / (b - a) * 4;   // 0 sólido ... 4 sumiu (v175: por transparência)
const hs = (i, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// paletas [contorno, escuro, médio, claro, branco]
const PL = {
  FIRE: ['#470f0f', '#bd470f', '#ff800f', '#ffbd0f', '#ffff80'], WATER: ['#0f0f80', '#0f47bd', '#4780ff', '#80bdff', '#ffffff'],
  ICE: ['#0f4780', '#4780bd', '#80bdff', '#bdffff', '#ffffff'], ELECTRIC: ['#80470f', '#bd800f', '#ffbd0f', '#ffff47', '#ffffff'],
  GRASS: ['#0f470f', '#0f800f', '#47bd0f', '#80ff47', '#bdff80'], POISON: ['#0f0f47', '#800f80', '#bd47bd', '#ff80ff', '#ffbdff'],
  GHOST: ['#0f0f47', '#470f80', '#8047bd', '#bd80ff', '#ffffff'], DRAGON: ['#0f0f47', '#470fbd', '#8047ff', '#bdbdff', '#ffffff'],
  FLYING: ['#0f4780', '#4780bd', '#80bdff', '#bdbdff', '#ffffff'], FIGHTING: ['#470f0f', '#bd0f0f', '#ff470f', '#ff8047', '#ffbd80'],
  STEEL: ['#0f0f47', '#474780', '#8080bd', '#bdbdff', '#ffffff'], ROCK: ['#0f0f0f', '#474747', '#808080', '#bdbd80', '#ffffbd'],
  GROUND: ['#470f0f', '#80470f', '#bd8047', '#ffbd80', '#ffffbd'], PSYCHIC: ['#470f47', '#bd0f80', '#ff4780', '#ff80bd', '#ffbdff'],
  DARK: ['#0f0f0f', '#0f0f47', '#470f80', '#8047bd', '#bd80ff'], BUG: ['#0f470f', '#47800f', '#80bd0f', '#bdff47', '#ffffbd'],
  NORMAL: ['#47470f', '#808047', '#bdbd80', '#ffffbd', '#ffffff'], FAIRY: ['#800f47', '#bd4780', '#ff80bd', '#ffbdff', '#ffffff'],
  LAMA: ['#0f0f0f', '#47470f', '#80470f', '#bd8047', '#ffbd80'], ESPUMA: ['#4780bd', '#80bdff', '#bdffff', '#ffffff', '#ffffff'],
  POEIRA: ['#47470f', '#bd8047', '#ffbd80', '#ffffbd', '#ffffff'], FUMA: ['#0f0f0f', '#0f0f0f', '#474747', '#808080', '#bdbdbd'],
  CRESCE: ['#470f0f', '#bd470f', '#ff8047', '#ffbd80', '#ffffbd'], ALGODAO: ['#474780', '#8080bd', '#bdbdff', '#ffffff', '#ffffff'],
};
const pl = t => PL[t] || PL.NORMAL;

let LREF = null;
const FX = [], PUF = [], DEB = [], ESP = [];
const CAP = { PUF: 60, DEB: 140, ESP: 110 };

// ------------------------------------------------------------------ primitivas (tudo na grade de 4 px) ------------------------------------------------------------------
const apaga = (k, q, fn) => { if (q >= 4) return; if (q <= 0) return fn(); const g = k.globalAlpha; k.globalAlpha = g * (1 - q / 4); fn(); k.globalAlpha = g; };
function Q(k, x, y, w, h, c, q = 0) { apaga(k, q, () => { k.fillStyle = c; k.beginPath(); k.roundRect(x, y, Math.max(1, w), Math.max(1, h), Math.min(w, h) * .45); k.fill(); }); }
function E(k, cx, cy, rx, ry, c, q = 0) { if (rx <= 0 || ry <= 0) return; apaga(k, q, () => { k.fillStyle = c; k.beginPath(); k.ellipse(cx, cy, rx, Math.max(1, ry), 0, 0, TAU); k.fill(); }); }
function Rg(k, cx, cy, rx, ry, th, c, q = 0, a0 = 0, a1 = TAU) { if (rx <= 0 || ry <= 0) return; apaga(k, q, () => { k.strokeStyle = c; k.lineWidth = th; k.lineCap = 'round'; k.beginPath(); k.ellipse(cx, cy, rx, ry, 0, a0, a1); k.stroke(); }); }
function Rg3(k, cx, cy, rx, ry, th, P, q = 0, a0 = 0, a1 = TAU) { Rg(k, cx, cy, rx, ry, th + 7, P[0], q, a0, a1); Rg(k, cx, cy, rx, ry, th, P[2], q, a0, a1); Rg(k, cx, cy - th * .14, rx, ry, Math.max(1.5, th * .36), P[3], q, a0, a1); }
function Ln(k, x0, y0, x1, y1, th, c, q = 0) { Poly(k, [[x0, y0], [x1, y1]], th, c, q); }
function Ln3(k, x0, y0, x1, y1, th, P, q = 0) { Ln(k, x0, y0, x1, y1, th + 7, P[0], q); Ln(k, x0, y0, x1, y1, th, P[2], q); Ln(k, x0, y0, x1, y1, Math.max(2, th * .4), P[4], q); }
function Poly(k, pts, th, c, q = 0) { if (pts.length < 2) return; apaga(k, q, () => { k.strokeStyle = c; k.lineWidth = th; k.lineCap = k.lineJoin = 'round'; k.beginPath(); pts.forEach((p, i) => i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1])); k.stroke(); }); }
function Fc(k, pts, c, q = 0) { if (pts.length < 3) return; apaga(k, q, () => { k.fillStyle = c; k.beginPath(); pts.forEach((p, i) => i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1])); k.closePath(); k.fill(); }); }
function star4(k, x, y, s, c, q = 0, c2) { const e = l => [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * TAU / 8, d = i % 2 ? l * .22 : l; return [x + cos(a) * d, y + sin(a) * d]; }); Fc(k, e(s * 1.15), c, q); if (c2) Fc(k, e(s * .6), c2, q); }
function Sec(k, ox, oy, ang, half, R, c, q = 0) { apaga(k, q, () => { k.fillStyle = c; k.beginPath(); k.moveTo(ox, oy); k.arc(ox, oy, R, ang - half, ang + half); k.closePath(); k.fill(); }); }
// quem está na frente de quem: objeto no chão em (x,y) fica na camada 'frente' se estiver à frente (y maior) de algum lutador próximo
function capa(x, y, ext = 0) {
  if (LREF) for (const f of LREF.f) if (f && !f.fora && f.vivo !== false && y > f.y - 2 && Math.abs(x - f.x) < f.raio * 1.5 + ext) return 'frente';
  return 'atras';
}
// ------------------------------------------------------------------ pools globais: poeira, detritos, brilhos ------------------------------------------------------------------
function puff(x, y, r, vx, vy, l, P = PL.POEIRA, gr = 14) { if (PUF.length < CAP.PUF) PUF.push({ x, y, r, vx, vy, t: 0, l, P, gr }); }
function deb(x, y, z, vx, vy, vz, s, c, l = 1.1, g = 900) { if (DEB.length < CAP.DEB) DEB.push({ x, y, z, vx, vy, vz, s, c, t: 0, l, g, c0: '#1a1008' }); }
function esp(x, y, k, c, l, s = 8, vy = 0, vx = 0) { if (ESP.length < CAP.ESP) ESP.push({ x, y, k, c, l, s, t: 0, vy, vx }); }
function poeiraEm(x, y, n, rad, P = PL.POEIRA) { for (let i = 0; i < n; i++) { const a = rnd() * TAU; puff(x + cos(a) * rad * .5, y + sin(a) * rad * .25, rr(10, 22), cos(a) * rr(30, 90), sin(a) * 25 - rr(10, 40), rr(.5, .9), P); } }
function lascasEm(x, y, n, cor, vmax = 220) { for (let i = 0; i < n; i++) { const a = rnd() * TAU; deb(x + cos(a) * 8, y, rr(4, 26), cos(a) * rr(30, vmax), sin(a) * rr(10, vmax * .35), rr(240, 520), ri(1, 2) * N, cor[ri(0, 2)], rr(.8, 1.4)); } }
function updPools(dt) {
  for (let i = PUF.length - 1; i >= 0; i--) { const p = PUF[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 2 * dt; p.vy *= 1 - 2 * dt; p.r += p.gr * dt; if (p.t >= p.l) PUF.splice(i, 1); }
  for (let i = DEB.length - 1; i >= 0; i--) {
    const d = DEB[i]; d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vz -= d.g * dt;
    if (d.z < 0) { d.z = 0; d.vz = Math.abs(d.vz) > 120 ? -d.vz * .35 : 0; d.vx *= .55; d.vy *= .55; } if (d.t >= d.l) DEB.splice(i, 1);
  }
  for (let i = ESP.length - 1; i >= 0; i--) { const s = ESP[i]; s.t += dt; s.y += s.vy * dt; s.x += s.vx * dt; if (s.t >= s.l) ESP.splice(i, 1); }
}
function drwPools(k, cam) {
  if (cam !== 'frente') return;
  for (const p of PUF) { const q = stg(p.t / p.l, .4, 1), P = p.P, u = p.t / p.l; if (q >= 4) continue; fumaca(k, p.x, p.y, p.r * 1.45, P[2], u < .12 ? u / .12 : 1 - (u - .12) / .88, p.vx < 0); }   // v178: poeira com volume
  for (const d of DEB) { const q = stg(d.t / d.l, .6, 1), x = d.x, y = d.y - d.z, g = d.t * (d.vx > 0 ? 8 : -8) + d.l * 40, F = m => [0, 1, 2, 3, 4].map(i => { const a = g + i * TAU / 5, l = d.s * (.5 + .2 * hs(i, d.l)) + m; return [x + cos(a) * l, y + sin(a) * l * .9]; }); Fc(k, F(2.2), d.c0, q); Fc(k, F(0), d.c, q); }
  for (const s of ESP) {
    const q = stg(s.t / s.l, .55, 1), x = s.x, y = s.y; if (q >= 4) continue;
    if (s.k === 'e4') star4(k, x, y, s.s, s.c, q, '#ffffff'); else if (s.k === 'pt') Q(k, x - s.s / 2, y - s.s / 2, s.s, s.s, s.c, q);
    else if (s.k === 'bub') { Rg(k, x, y, s.s, s.s, N, s.c, q); Q(k, x - s.s * .5, y - s.s * .5, N, N, '#ffffff', q); }
    else if (s.k === 'cr') { Q(k, x - N / 2, y - s.s, N, 2 * s.s, s.c, q); Q(k, x - s.s, y - N / 2, 2 * s.s, N, s.c, q); }
    else if (s.k === 'ar') { for (let i = 0; i < 4; i++) Q(k, x - i * N - N / 2, y + i * N - s.s, (i * 2 + 1) * N, N, s.c, q); Q(k, x - N, y + 4 * N - s.s, 2 * N, s.s, s.c, q); }
  }
}

// ------------------------------------------------------------------ espinho/pilar de pedra (usado por Stone Edge, Rock Tomb e Precipice Blades) ------------------------------------------------------------------
// base em (x,y); vis = quanto já saiu do chão (0..1); p = afinamento (.85 ponta, .4 bloco rombudo)
function espinho(k, x, y, w, H, vis, P, lean, p = .85, seed = 0, quebra = 0) {
  if (vis <= .02) return; const h = H * vis, n = 7, esq = [], dir = [], meio = [], luz = [];
  for (let i = 0; i <= n; i++) { const fr = i / n, dente = i && i < n ? (hs(i, seed) - .5) * w * .1 : 0, hw = Math.max(1.5, w / 2 * Math.pow(fr, p)), xc = x + lean * (1 - fr), yy = y - h + h * fr; esq.push([xc - hw + dente, yy]); dir.push([xc + hw + (hs(i, seed + 7) - .5) * w * .1 * (i && i < n ? 1 : 0), yy]); meio.push([xc + hw * (.12 + .16 * hs(i, seed + 3)), yy]); luz.push([xc - hw * (.3 + .2 * hs(i, seed + 5)), yy]); }
  const pe = [x, y + w * .1], borda = [...esq, pe, ...dir.slice().reverse()];
  k.save(); k.lineJoin = 'round'; k.strokeStyle = P[0]; k.lineWidth = 7; k.beginPath(); borda.forEach((q, i) => i ? k.lineTo(q[0], q[1]) : k.moveTo(q[0], q[1])); k.closePath(); k.stroke();
  Fc(k, borda, P[2]); Fc(k, [...meio, pe, ...dir.slice().reverse()], P[1]); Fc(k, [...esq, ...luz.slice().reverse()], P[3]);
  k.strokeStyle = P[4]; k.lineWidth = 2; k.lineCap = 'round'; k.beginPath(); esq.slice(0, 5).forEach((q, i) => i ? k.lineTo(q[0] + 2.5, q[1]) : k.moveTo(q[0] + 1, q[1] + 3)); k.stroke();
  k.strokeStyle = P[0]; k.lineWidth = 1.8; k.globalAlpha *= .55; for (let j = 0; j < 3; j++) { const i = 2 + j * 2, a = luz[Math.min(i, n)], b = meio[Math.min(i, n)]; k.beginPath(); k.moveTo(a[0], a[1]); k.lineTo((a[0] + b[0]) / 2, a[1] + 7); k.lineTo(b[0], b[1] + 2); k.stroke(); } k.restore();
  if (quebra) for (let j = 0; j < 3; j++) { const yy = y - h * (.25 + .22 * j); Poly(k, [[x - w * .3 + j * 6, yy], [x - w * .06 + j * 5, yy - 5], [x + w * .15 + j * 4, yy - 18]], 3, P[0]); }
}

// ------------------------------------------------------------------ efeitos ------------------------------------------------------------------
function add(e) { e.t = 0; FX.push(e); return e; }
const easeOut = u => 1 - (1 - u) * (1 - u);
const easeBack = u => { const c = 1.70158; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };

// ================================================================== ONDA ==================================================================
const EST_ONDA = { Earthquake: 'terra', Bulldoze: 'terra', Magnitude: 'terra', "Land's Wrath": 'terra', 'Precipice Blades': 'espinhos', Discharge: 'raios', 'Parabolic Charge': 'raios',
  Surf: 'mar', 'Muddy Water': 'mar', 'Origin Pulse': 'mar', 'Sludge Wave': 'mar', 'Dazzling Gleam': 'fada', 'Petal Blizzard': 'petalas', 'Lava Plume': 'lava',
  'Hyper Voice': 'som', Boomburst: 'som', 'Disarming Voice': 'som', Round: 'som', Overdrive: 'som', 'Bug Buzz': 'som' };   // v153: som em volta
const EST_TIPO = { GROUND: 'terra', ROCK: 'terra', ELECTRIC: 'raios', WATER: 'mar', POISON: 'mar', FAIRY: 'fada', GRASS: 'petalas', FIRE: 'lava' };
function mkOnda(ev) {
  const f = ev.f, g = ev.g, R = ev.R || g.alc || 140, cx = ev.x, cy = ev.y, nome = g.nome, est = EST_ONDA[nome] || EST_TIPO[g.t] || 'pulso';
  const P = nome === 'Muddy Water' ? PL.LAMA : (est === 'terra' || est === 'espinhos') ? (g.t === 'ROCK' ? PL.ROCK : PL.GROUND) : pl(g.t);
  const e = { f, g, R, cx, cy, P, est, nome, dur: 3.4, cams: ['chao', 'atras', 'frente'], rg: (t) => R * easeOut(clamp(t / .42, 0, 1)), acc: 0 };
  const alvo = LREF && LREF.outro ? LREF.outro(f) : null; e.aim = alvo ? Math.atan2(alvo.y - f.y, alvo.x - f.x) : (f.mira || 0);
  e.hf = f.raio * 2.6;
  ({ terra: iniTerra, espinhos: iniTerra, raios: iniRaios, mar: iniMar, fada: iniFada, petalas: iniPetalas, lava: iniLava, pulso: iniPulso, som: iniSom }[est])(e);
  return add(e);
}
// ---- terra: o chão racha e pula em placas
function iniTerra(e) {
  const { R, cx, cy, P } = e, spk = e.est === 'espinhos'; e.dur = 3.4; e.cr = [];
  const nc = ri(9, 12);
  for (let i = 0; i < nc; i++) {
    let a = i / nc * TAU + rr(-.2, .2), x = 0, y = 0, d = 0; const pts = [[0, 0, 0]], len = R * rr(.72, 1.08);
    while (d < len) { a += rr(-.4, .4); const sg = rr(22, 34); x += cos(a) * sg; y += sin(a) * sg * YR; d += sg; pts.push([x, y, d]);
      if (pts.length > 2 && rnd() < .28) { let b = a + (rnd() < .5 ? -1 : 1) * rr(.5, .9), bx = x, by = y, dd = d; const bp = [[x, y, d]]; for (let j = 0; j < 3; j++) { b += rr(-.3, .3); bx += cos(b) * 20; by += sin(b) * 20 * YR; dd += 20; bp.push([bx, by, dd]); } e.cr.push({ p: bp, th: 8 }); } }
    e.cr.push({ p: pts, th: 12 });
  }
  e.pl = [];
  for (const [fr, n] of [[.3, 7], [.58, 11], [.86, 15]]) for (let j = 0; j < n; j++) {
    const a = j / n * TAU + rr(-.18, .18), rad = R * fr * rr(.92, 1.05);
    e.pl.push({ x: cx + cos(a) * rad, y: cy + sin(a) * rad * YR, w: ri(6, 9) * N, h: ri(4, 6) * N, t0: rad / R * .4, pk: ri(5, 10) * N, sx: ri(-1, 1) * N, sy: ri(-1, 1) * N, go: 0, H: ri(70, 130), ln: rr(-10, 10), sd: ri(0, 8) });
  }
  e.up = (dt) => {
    const t = e.t; e.acc += dt;
    for (const p of e.pl) if (!p.go && t >= p.t0) { p.go = 1; if (!spk) { if (rnd() < .5) puff(p.x, p.y, rr(12, 20), rr(-20, 20), -rr(20, 50), rr(.5, .8)); lascasEm(p.x, p.y, 2, [P[1], P[2], P[3]], 160); } else { puff(p.x, p.y, 16, 0, -20, .6); lascasEm(p.x, p.y, 2, [P[1], P[2], P[3]], 140); } }
    if (t < .45 && e.acc > .06) { e.acc = 0; const r = e.rg(t); for (let i = 0; i < 2; i++) { const a = rnd() * TAU; puff(cx + cos(a) * r, cy + sin(a) * r * YR, rr(12, 22), cos(a) * 40, -rr(10, 40), rr(.5, .8)); } }
  };
  e.dr = (k, cam) => {
    const t = e.t, r = e.rg(t);
    if (cam === 'chao') {
      const qf = stg(t, 1.9, 3.3);
      for (const c of e.cr) { const pts = c.p.filter(p => p[2] <= r * 1.02 + 20); if (pts.length < 2) continue;
        Poly(k, pts.map(p => [cx + p[0], cy + p[1]]), c.th + 6, P[3], qf); }
      for (const c of e.cr) { const pts = c.p.filter(p => p[2] <= r * 1.02 + 20); if (pts.length < 2) continue; Poly(k, pts.map(p => [cx + p[0], cy + p[1]]), c.th, '#150b05', qf); }
      if (!spk) for (const p of e.pl) {
        if (!p.go) continue; const u2 = clamp((t - p.t0) / .5, 0, 1), lift = u2 < 1 ? p.pk * sin(Math.PI * u2) : 0, sx = u2 >= 1 ? p.sx : 0, sy = u2 >= 1 ? p.sy : 0, x = p.x + sx, y = p.y + sy - lift;
        Q(k, p.x - p.w / 2 - N, p.y - p.h / 2, p.w + 2 * N, p.h + 2 * N, '#150b05', qf);
        Q(k, x - p.w / 2 - N, y - p.h / 2 - N, p.w + 2 * N, p.h + 2 * N + 8, P[0], qf);
        Q(k, x - p.w / 2, y - p.h / 2, p.w, p.h, P[3], qf); Q(k, x - p.w / 2, y - p.h / 2, p.w, N, P[4], qf);
        Q(k, x - p.w / 2, y + p.h / 2, p.w, 8, P[1], qf); Q(k, x - p.w / 2 + N, y - p.h / 2 + N + 4, N * 2, N, P[2], qf);
      }
      if (t < .75) { const q = stg(t, .45, .75); Rg3(k, cx, cy, r, r * YR, 12, P, q); if (t > .08) Rg(k, cx, cy, r * .9, r * .9 * YR, N, P[4], stg(t, .35, .65)); }
    } else if (spk) {   // espinhos do chão (Precipice Blades)
      for (const p of e.pl) { if (!p.go) continue; const u = clamp((t - p.t0) / .25, 0, 1), sink = clamp((2.4 - t) / .5, 0, 1), cp = capa(p.x, p.y, 20); if (cp !== cam) continue; espinho(k, p.x, p.y, p.w * 1.2, p.H * .8, easeBack(u) * sink, P, p.ln, .85, p.sd); }
    }
  };
}
// ---- raios: Discharge (raios saindo em volta do usuário)
function iniRaios(e) {
  const { R, cx, cy, P, f } = e; e.dur = 1.5; e.bolts = []; e.next = 0; e.by = cy - f.raio * .6;
  e.gen = () => { e.bolts = [];
    const n = 12; for (let i = 0; i < n; i++) { const a = i / n * TAU + rr(-.15, .15), len = R * rr(.85, 1.08), pts = [[0, 0]]; let x = 0, y = 0; const seg = 7, st = len / seg;
      for (let j = 1; j <= seg; j++) { const u = j / seg, bx = cos(a) * len * u, by = sin(a) * len * u * YR, jx = -sin(a) * rr(-18, 18) * Math.min(1, u * 3), jy = cos(a) * rr(-18, 18) * Math.min(1, u * 3) * YR; x = bx + jx; y = by + jy; pts.push([x, y]); }
      const fk = []; if (rnd() < .8) { const m = ri(2, 4), b = pts[m], aa = a + (rnd() < .5 ? -1 : 1) * rr(.5, .9), l2 = rr(40, 70); fk.push([b, [b[0] + cos(aa) * l2, b[1] + sin(aa) * l2 * YR]]); }
      e.bolts.push({ pts, fk, a, len }); } };
  e.gen();
  e.up = () => { if (e.t >= e.next) { e.next = e.t + .07; e.gen(); } };
  e.dr = (k, cam) => {
    const t = e.t, r = e.rg(t);
    if (cam === 'chao') {
      if (t > .05) E(k, cx, cy, r * .97, r * .97 * YR, '#150a00', Math.max(3, stg(t, .9, 1.5)));   // chão chamuscado, pontilhado
      if (t < 1.1) { const q = stg(t, .55, 1.1); Rg3(k, cx, cy, r, r * YR, 12, P, q); const n = 14; for (let i = 0; i < n; i++) { if (hs(i, Math.floor(t * 18)) < .5) continue; const a = i / n * TAU + t * .8; Q(k, cx + cos(a) * r * .8 - 6, cy + sin(a) * r * .8 * YR - 6, 12, 12, P[4], q); } }
    } else if (cam === 'frente' && t < 1.1) {
      const q = stg(t, .7, 1.1), pr = clamp(t / .16, 0, 1);
      for (const b of e.bolts) {
        const pts = b.pts.filter(p => hyp(p[0], p[1] / YR) <= b.len * pr).map(p => [cx + p[0], e.by + p[1]]); if (pts.length < 2) continue;
        Poly(k, pts, 16, P[0], q); for (const fk of b.fk) Ln(k, cx + fk[0][0], e.by + fk[0][1], cx + fk[1][0], e.by + fk[1][1], 12, P[0], q);
        Poly(k, pts, 12, P[2], q); for (const fk of b.fk) Ln(k, cx + fk[0][0], e.by + fk[0][1], cx + fk[1][0], e.by + fk[1][1], 8, P[2], q);
        Poly(k, pts, 6, P[4], q); const e1 = pts[pts.length - 1]; if (pr >= 1) star4(k, e1[0], e1[1], 12, P[3], q, P[4]);
      }
      if (t < .26) { const s = stg(t, .1, .26); E(k, cx, e.by, e.hf * .9, e.hf * .9, P[4], s); E(k, cx, e.by, e.hf * .55, e.hf * .55, '#ffffff', Math.max(0, s - 1)); }
    }
  };
}
// ---- mar: Surf/Muddy Water/Sludge Wave: onda de verdade que passa e cobre
function iniMar(e) {
  const { R, cx, cy, P, f } = e; e.dur = 2.2; e.H0 = clamp(e.hf * 1.5, 110, 210); e.sp = 0;
  e.cr = (t) => Math.max(f.raio * 1.7, R * 1.2 * easeOut(clamp(t / .42, 0, 1)));
  e.up = (dt) => { const t = e.t; if (!e.sp && t > .36) { e.sp = 1; const n = 30; for (let i = 0; i < n; i++) { const a = rnd() * TAU, x = cx + cos(a) * R, y = cy + sin(a) * R * YR; deb(x, y, rr(10, 40), cos(a) * rr(30, 120), sin(a) * 40, rr(300, 620), ri(1, 2) * N, [P[3], P[4], P[2]][ri(0, 2)], rr(.7, 1.2), 1000); if (i % 3 === 0) puff(x, y - 20, rr(16, 26), cos(a) * 40, -30, .8, PL.ESPUMA); } } };
  e.dr = (k, cam) => {
    const t = e.t, r = e.cr(t), u = clamp(t / 1.0, 0, 1), h = e.H0 * Math.pow(sin(Math.PI * u), .55);
    if (cam === 'chao') {   // lâmina de água que cobre o chão atrás da crista e vai baixando
      const q = stg(t, 1.3, 2.1), rs = Math.min(r, R * 1.02);
      if (t > .08) { E(k, cx, cy, rs, rs * YR, P[1], Math.max(1, q)); E(k, cx, cy, rs * .9, rs * YR * .9, P[2], Math.max(2, q)); }
      for (let i = 0; i < 3; i++) Rg(k, cx, cy, rs * (.35 + i * .25) + sin(t * 6 + i) * 6, rs * YR * (.35 + i * .25), N, P[3], Math.max(1, q));
      Rg(k, cx, cy, rs, rs * YR, 8, P[4], Math.max(1, stg(t, 1.1, 1.9)));   // espuma na borda
    } else if (t < 1.25) {
      const n = clamp(Math.ceil(TAU * r * .9 / 12), 16, 120), q = stg(t, .8, 1.25), cols = [];
      for (let i = 0; i < n; i++) { const a = i / n * TAU, fr = sin(a) > 0 ? 'frente' : 'atras'; if (fr !== cam) continue;
        const hi = h * (.12 + .88 * Math.pow(.5 + .5 * cos(a - e.aim), 1.4)) * (.8 + .35 * hs(i, 3)); if (hi < 6) continue;
        cols.push({ x: cx + cos(a) * r, y: cy + sin(a) * r * YR, hi, ln: cos(a) * 12 * (hi / e.H0), i }); }
      for (const c of cols) Q(k, c.x - 6 - N, c.y - c.hi - N + c.ln * .1, 12 + 2 * N, c.hi + 2 * N, P[0], q);
      for (const c of cols) {
        const x = c.x - 6, y = c.y;
        Q(k, x, y - c.hi * .45, 12, c.hi * .45, P[1], q); Q(k, x, y - c.hi * .8, 12, c.hi * .35, P[2], q); Q(k, x + c.ln * .4, y - c.hi * .93, 12, c.hi * .13 + 4, P[3], q);
        Q(k, x + c.ln, y - c.hi - N, 12, 8, P[4], q); if (hs(c.i, Math.floor(t * 12)) > .5) Q(k, x + c.ln * 1.3, y - c.hi - 8, 8, N, P[4], q);
        if (c.i % 3 === 0) Q(k, x + 2, y - c.hi * .55, N, N * 2, P[3], q);   // veio de água
      }
    }
  };
}
// ---- fada: Dazzling Gleam (clarão em estrela com anéis e brilhos)
function iniFada(e) {
  const { R, cx, cy, P, f } = e; e.dur = 1.4; e.by = cy - f.raio * .6; e.acc = 0;
  e.up = (dt) => { if (e.t < .7) { e.acc += dt; if (e.acc > .03) { e.acc = 0; const a = rnd() * TAU, d = rr(.15, 1) * R; esp(cx + cos(a) * d, e.by + sin(a) * d * YR, 'e4', [P[3], P[4], P[2]][ri(0, 2)], rr(.4, .8), ri(2, 4) * N); } } };
  e.dr = (k, cam) => {
    const t = e.t, r = e.rg(t);
    if (cam === 'chao') { const q = stg(t, .5, 1.1); Rg3(k, cx, cy, r, r * YR, 12, P, q); E(k, cx, cy, r * .6, r * .6 * YR, P[3], Math.max(2, 1 + q)); }
    else if (cam === 'frente') {
      const q = stg(t, .45, .9), len = R * clamp(t / .22, 0, 1), rot = t * .6;
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + rot, L = len * (i % 2 ? .6 : 1);
        for (let s = 0; s < 5; s++) { const d0 = L * s / 5, th = Math.max(N, 24 - s * 5); const x = cx + cos(a) * d0, y = e.by + sin(a) * d0 * YR; Ln(k, x, y, cx + cos(a) * L * (s + 1) / 5, e.by + sin(a) * L * (s + 1) / 5 * YR, th + 4, P[0], q); }
        for (let s = 0; s < 5; s++) { const th = Math.max(N, 24 - s * 5); Ln(k, cx + cos(a) * L * s / 5, e.by + sin(a) * L * s / 5 * YR, cx + cos(a) * L * (s + 1) / 5, e.by + sin(a) * L * (s + 1) / 5 * YR, th, i % 2 ? P[3] : P[4], q); } }
      if (t < .5) { const s = stg(t, .2, .5); E(k, cx, e.by, e.hf * .8, e.hf * .8, P[3], s); E(k, cx, e.by, e.hf * .5, e.hf * .5, '#ffffff', Math.max(0, s - 1)); star4(k, cx, e.by, e.hf * 1.1, P[4], s); }
    }
  };
}
// ---- pétalas: Petal Blizzard (espiral de pétalas que se abre até o alcance)
function iniPetalas(e) {
  const { R, cx, cy, P, f } = e; e.dur = 1.9; e.by = cy - f.raio * .5; const n = 70; e.pet = [];
  for (let i = 0; i < n; i++) e.pet.push({ a: rnd() * TAU, w: rr(1.8, 3.2) * (rnd() < .5 ? -1 : 1) * 0 + rr(2.2, 3.6), u: rr(.08, 1), d0: rr(0, .5), c: i % 7 === 0 ? 1 : 0, z: rr(-30, 90) });
  e.dr = (k, cam) => {
    const t = e.t;
    if (cam === 'chao') { const q = stg(t, 1.2, 1.9); Rg3(k, cx, cy, e.rg(t), e.rg(t) * YR, 8, P, Math.max(1, q)); return; }
    if (cam !== 'frente') return;
    for (const p of e.pet) { const age = t - p.d0 * .4; if (age < 0) continue; const s = R * p.u * clamp(age / .8, 0, 1), a = p.a + p.w * age * (1 - p.u * .4), x = cx + cos(a) * s, y = e.by + sin(a) * s * YR - p.z * clamp(age / .5, 0, 1) * (1 - p.u) + sin(age * 9 + p.a) * 6, q = stg(age, 1.1, 1.8);
      if (q >= 4) continue; const o = Math.floor(age * 10 + p.a * 5) % 2;
      const [c1, c2] = p.c ? [P[2], P[3]] : [PL.FAIRY[2], PL.FAIRY[3]];
      Q(k, x - 8, y - 6, 16, 12, P[0], q); Q(k, x - 4, y - 4, o ? 8 : 12, o ? 8 : 4, c1, q); Q(k, x - 4, y - (o ? 4 : 0), 8, 4, c2, q); }
  };
}
// ---- lava: Lava Plume (colunas de fogo brotando em volta)
function iniLava(e) {
  const { R, cx, cy, P } = e; e.dur = 2.4; e.col = [];
  for (let i = 0; i < 14; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * R * .95 + e.f.raio; e.col.push({ x: cx + cos(a) * d, y: cy + sin(a) * d * YR, t0: rr(0, .38) * (d / R + .3), H: rr(90, 190), w: ri(7, 10) * N, sd: rnd() * 9 }); }
  e.up = () => { for (const c of e.col) if (!c.go && e.t >= c.t0) { c.go = 1; puff(c.x, c.y, 16, 0, -30, .7, PL.FUMA); lascasEm(c.x, c.y, 2, [P[1], P[2], P[3]], 120); } };
  e.dr = (k, cam) => {
    const t = e.t;
    if (cam === 'chao') { const q = stg(t, 1.6, 2.4); for (const c of e.col) { if (!c.go) continue; E(k, c.x, c.y, c.w * 1.1, c.w * .5, P[0], q); E(k, c.x, c.y, c.w * .8, c.w * .35, P[2], q); E(k, c.x, c.y, c.w * .4, c.w * .15, P[4], q); } if (t < .6) Rg3(k, cx, cy, e.rg(t), e.rg(t) * YR, 10, P, stg(t, .3, .6)); return; }
    for (const c of e.col) { if (!c.go || capa(c.x, c.y, 20) !== cam) continue;
      const age = t - c.t0, u = clamp(age / .22, 0, 1), fall = clamp((age - .9) / .5, 0, 1), hh = c.H * easeOut(u) * (1 - fall), q = stg(age, 1.0, 1.5); if (hh < 8) continue;
      const rows = Math.ceil(hh / N);
      for (let pass = 0; pass < 2; pass++) for (let r = 0; r < rows; r++) { const v = r / rows, yy = c.y - r * N, w2 = c.w * (1 - v * .6) * (1 + .2 * sin(age * 18 + r * .5 + c.sd)), off = sin(age * 14 + r * .35 + c.sd) * 6 * v;
        if (pass === 0) Q(k, c.x - w2 / 2 + off - N, yy, w2 + 2 * N, N, P[0], q); else Q(k, c.x - w2 / 2 + off, yy, w2, N, v < .25 ? P[1] : v < .55 ? P[2] : v < .8 ? P[3] : P[4], q); }
      if (hs(Math.floor(age * 20), c.sd) > .6) esp(c.x + rr(-12, 12), c.y - hh, 'pt', P[3], .5, N, -60); }
  };
}
// ---- pulso genérico (tipos sem estilo próprio)
function iniPulso(e) { const { R, cx, cy, P, f } = e; e.dur = 1.6; e.by = cy - f.raio * .5;
  e.dr = (k, cam) => { const t = e.t, r = e.rg(t), q = stg(t, .6, 1.4);
    if (cam === 'chao') { Rg3(k, cx, cy, r, r * YR, 14, P, q); Rg3(k, cx, cy, r * .72, r * .72 * YR, 8, P, Math.max(q, stg(t, .45, 1.1))); E(k, cx, cy, r * .9, r * .9 * YR, P[3], Math.max(2, 1 + q)); }
    else if (cam === 'frente' && t < .5) { const s = stg(t, .15, .5); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; Ln3(k, cx + cos(a) * r * .5, e.by + sin(a) * r * .5 * YR, cx + cos(a) * r * .95, e.by + sin(a) * r * .95 * YR, 8, P, s); } } }; }

// ================================================================== CONE ==================================================================
const EST_CONE = { 'Hyper Voice': 'sonico', Boomburst: 'sonico', 'Disarming Voice': 'sonico', Round: 'sonico', Overdrive: 'sonico', 'Bug Buzz': 'inseto', 'Struggle Bug': 'inseto', 'Silver Wind': 'inseto',
  'Rock Slide': 'pedras', Blizzard: 'neve', 'Icy Wind': 'neve', 'Powder Snow': 'neve', 'Magical Leaf': 'folhas', 'Razor Leaf': 'folhas', 'Leaf Tornado': 'folhas', 'Heat Wave': 'fogo', 'Dragon Breath': 'fogo', 'Mystical Fire': 'fogo',
  'Air Cutter': 'lamina', 'Razor Wind': 'lamina', Twister: 'twister' };
const HALF = .6;
function mkCone(ev) {
  const f = ev.f, g = ev.g, R = ev.R || g.alc || 240, a = ev.ang, ca = cos(a), sa = sin(a), ox = f.x + ca * f.raio * .5, oy = f.y + sa * f.raio * .5 - f.raio * .55;
  const est = EST_CONE[g.nome] || { NORMAL: 'sonico', FAIRY: 'sonico', ROCK: 'pedras', ICE: 'neve', GRASS: 'folhas', FIRE: 'fogo', DRAGON: 'fogo', BUG: 'inseto', FLYING: 'lamina', ELECTRIC: 'sonico' }[g.t] || 'sonico';
  const P = g.nome === 'Silver Wind' ? PL.STEEL : g.nome === 'Mystical Fire' ? PL.FIRE : pl(g.t);
  const alvo = LREF && LREF.outro ? LREF.outro(f) : null;
  const e = { f, g, R, ang: a, ca, sa, ox, oy, est, P, nome: g.nome, dur: 1.6, cams: ['chao', 'frente'], pt: [], acc: 0, hf: f.raio * 2.6, alvo, bx: f.x, by: f.y };
  e.pos = (s, w) => [ox + ca * s - sa * w * s * Math.tan(HALF), oy + sa * s + ca * w * s * Math.tan(HALF)];
  ({ sonico: iniSonico, inseto: iniInseto, pedras: iniPedras, neve: iniNeve, folhas: iniFolhas, fogo: iniFogo, lamina: iniLamina, twister: iniTwister }[est])(e);
  e.mouth = e.dr; const dr0 = e.dr;
  e.dr = (k, cam) => { dr0(k, cam); if (cam === 'frente' && e.t < .2 && est !== 'pedras') { const s = stg(e.t, .08, .2); E(k, ox + ca * 10, oy + sa * 10, f.raio * .9, f.raio * .8, P[3], s); E(k, ox + ca * 10, oy + sa * 10, f.raio * .5, f.raio * .45, P[4], Math.max(0, s - 1)); star4(k, ox + ca * 14, oy + sa * 14, f.raio * 1.2, P[4], s); } };
  return add(e);
}
function emitir(e, dt, rate, until, mk) { if (e.t < until) { e.acc += dt * rate; while (e.acc >= 1) { e.acc--; mk(); } } }
function movPart(e, dt, drag, rmax) { for (let i = e.pt.length - 1; i >= 0; i--) { const p = e.pt[i]; p.age += dt; p.s += p.vs * dt; p.vs *= Math.max(0, 1 - drag * dt); if (p.s > rmax) { p.s = rmax; p.vs = 0; } if (p.age >= p.l) e.pt.splice(i, 1); } }
// ---- sonoro: ondas grossas em arco
function iniSonico(e) {
  const { R, P, ox, oy, ang, g } = e, big = g.nome === 'Boomburst', nb = big ? 7 : 5; e.dur = 1.4;
  e.dr = (k, cam) => {
    const t = e.t, front = Math.min(R * 1.1, t * R * 2.4);
    if (cam === 'chao') { const q = Math.max(3, stg(t, .7, 1.3)); if (front > 4) Sec(k, ox, oy + e.f.raio * .55, ang, HALF, front, P[3], q); return; }
    for (let b = 0; b < nb; b++) { const s = (t - .075 * b) * R * 2.4; if (s < 6 || s > R * 1.08) continue; const th = Math.round((12 + s * (big ? .09 : .06)) / N) * N, q = stg(s / R, .8, 1.08);
      Rg(k, ox, oy, s, s, th + 8, P[0], q, ang - HALF, ang + HALF); Rg(k, ox, oy, s, s, th, b % 2 ? P[2] : P[3], q, ang - HALF, ang + HALF); Rg(k, ox, oy, s - th * .15, s - th * .15, Math.max(N, th / 3), P[4], q, ang - HALF + .05, ang + HALF - .05); }
  };
  e.up = (dt) => { if (big && e.t < .4 && rnd() < .5) { const [x, y] = e.pos(rr(.4, 1) * R, rr(-1, 1)); deb(x, y + 10, 0, e.ca * 60, 0, rr(200, 400), N, P[2], .8, 900); } };
}
// ---- inseto: Bug Buzz (ondas verdes + enxame), Silver Wind (vento prata)
function iniInseto(e) {
  const { R, P, g } = e, prata = g.nome === 'Silver Wind', enx = g.nome === 'Struggle Bug'; e.dur = 1.5;
  e.up = (dt) => { emitir(e, dt, enx ? 60 : 70, .5, () => { if (e.pt.length < 50) e.pt.push({ s: rr(0, .15) * R, w: rr(-1, 1), vs: R * rr(2, 3.4), l: rr(.9, 1.3), age: 0, sd: rnd() * 9 }); }); movPart(e, dt, 3, R * 1.02); };
  e.dr = (k, cam) => {
    const t = e.t, front = Math.min(R * 1.1, t * R * 2.4);
    if (cam === 'chao') { Sec(k, e.ox, e.oy + e.f.raio * .55, e.ang, HALF, front, P[3], Math.max(3, stg(t, .8, 1.4))); return; }
    if (!enx) for (let b = 0; b < 3; b++) { const s = (t - .1 * b) * R * 2.4; if (s < 6 || s > R) continue; const q = stg(s / R, .8, 1);
      const n = Math.ceil(s * 1.2 / 14); let pts = []; for (let i = 0; i <= n; i++) { const aa = e.ang - HALF + 2 * HALF * i / n; pts.push([e.ox + cos(aa) * (s + (i % 2 ? 8 : -8)), e.oy + sin(aa) * (s + (i % 2 ? 8 : -8))]); }
      Poly(k, pts, 12 + 2 * N, P[0], q); Poly(k, pts, 12, prata ? P[3] : P[2], q); Poly(k, pts, 4, P[4], q); }
    for (const p of e.pt) { const [x0, y0] = e.pos(p.s, p.w), x = x0 + sin(p.age * 30 + p.sd) * 6, y = y0 + cos(p.age * 24 + p.sd) * 6, q = stg(p.age / p.l, .6, 1); if (prata) { star4(k, x, y, N * 2, P[4], q); Q(k, x - 10, y, 8, N, P[3], q); continue; }
      const fl = Math.floor(p.age * 16 + p.sd) % 2; Q(k, x - 6, y - 6, 12, 12, P[0], q); Q(k, x - 4, y - 2, 8, 8, '#1a2208', q); Q(k, x - 6, fl ? y - 10 : y + 4, 4, 6, P[4], q); Q(k, x + 2, fl ? y - 10 : y + 4, 4, 6, P[4], q); Q(k, x + 2, y - 2, N, N, P[3], q); }
  };
}
// ---- pedras: Rock Slide (rochas grandes caindo do alto, sombra e poeira)
function formaPedra(sz, sd) { const rows = []; const n = Math.max(3, Math.round(sz / N)); for (let i = 0; i < n; i++) { const v = (i + .5) / n * 2 - 1, hw = sz / 2 * Math.sqrt(1 - v * v) * (.78 + .38 * hs(i, sd)), sh = (hs(i, sd + 5) - .5) * N; rows.push([sn(-hw + sh), sn(hw + sh)]); } return rows; }
function desPedra(k, x, y, sh, P, q = 0) {
  const n = sh.length, y0 = y - n * N / 2;
  for (let i = 0; i < n; i++) { const [a, b] = sh[i]; Q(k, x + a - N, y0 + i * N, b - a + 2 * N, N, P[0], q); }
  Q(k, x + sh[0][0], y0 - N, sh[0][1] - sh[0][0], N, P[0], q); Q(k, x + sh[n - 1][0], y0 + n * N, sh[n - 1][1] - sh[n - 1][0], N, P[0], q);
  for (let i = 0; i < n; i++) { const [a, b] = sh[i], w = b - a, v = i / n; Q(k, x + a, y0 + i * N, w, N, v > .55 ? P[1] : P[2], q);
    if (v < .6) Q(k, x + a, y0 + i * N, Math.max(N, w * .42), N, P[3], q); if (v > .45) Q(k, x + b - Math.max(N, w * .3), y0 + i * N, Math.max(N, w * .3), N, P[1], q); }
  Q(k, x + sh[1][0] + N, y0 + N, N * 2, N, P[4], q); if (n > 5) Q(k, x - N, y0 + Math.floor(n / 2) * N, N, N * 2, P[0], q);
}
function iniPedras(e) {
  const { R, P } = e; e.dur = 2.7; e.rk = []; const n = 17, al = e.alvo;
  for (let i = 0; i < n; i++) {
    let s, w, tl; if (i < 3 && al) { const d = hyp(al.x - e.f.x, al.y - e.f.y); s = clamp(d, R * .3, R); w = clamp(((Math.atan2(al.y - e.f.y, al.x - e.f.x) - e.ang) / HALF) + rr(-.2, .2), -.95, .95); tl = rr(.2, .38); } else { s = rr(.25, .98) * R; w = rr(-.92, .92); tl = rr(.08, .85); }
    const [x, y] = [e.f.x + e.ca * s - e.sa * w * s * Math.tan(HALF), e.f.y + e.sa * s + e.ca * w * s * Math.tan(HALF)], sz = ri(11, 18) * N;
    e.rk.push({ x, y, sz, tl, fall: rr(.42, .55), H: rr(380, 520), fm: [formaPedra(sz, i), formaPedra(sz, i + 31), formaPedra(sz, i + 77)], pop: 0, lv: rr(1.1, 1.6) });
  }
  e.up = (dt) => { for (const r of e.rk) if (!r.pop && e.t >= r.tl) { r.pop = 1; poeiraEm(r.x, r.y, 3, r.sz * 1.4); lascasEm(r.x, r.y, 3, [P[1], P[2], P[3]], 200); } };
  e.dr = (k, cam) => {
    const t = e.t;
    for (const r of e.rk) {
      const age = t - (r.tl - r.fall), q = stg(t - r.tl, r.lv, r.lv + .6);
      if (cam === 'chao') {   // sombra que cresce e cratera
        if (age > 0 && t < r.tl) { const u = clamp(age / r.fall, 0, 1); E(k, r.x, r.y, r.sz * (.2 + .55 * u), r.sz * (.1 + .27 * u), '#0e0804', 1); }
        if (t >= r.tl) { const qq = Math.max(stg(t - r.tl, r.lv - .2, r.lv + .8), 0); E(k, r.x, r.y + 4, r.sz * .75, r.sz * .35, '#1a0e06', Math.max(1, qq)); }
        continue;
      }
      if (age < 0 || q >= 4) continue; const u = age / r.fall;
      if (t < r.tl) { if (cam !== 'frente') continue; const ry = r.y - r.H * (1 - u * u); desPedra(k, r.x, ry - r.sz * .4, r.fm[Math.floor(t * 14 + r.x) % 3], P); }
      else { const v = clamp((t - r.tl) / .22, 0, 1), hop = sin(Math.PI * v) * 14; if (capa(r.x, r.y, r.sz * .4) !== cam) continue; desPedra(k, r.x, r.y - r.sz * .4 - hop, r.fm[0], P, q); }
    }
  };
}
// ---- neve: Blizzard (nevasca densa), Icy Wind, Powder Snow
function iniNeve(e) {
  const { R, P, g } = e, bz = g.nome === 'Blizzard', pw = g.nome === 'Powder Snow'; e.dur = bz ? 2.2 : 1.7; e.cl = [];
  e.up = (dt) => {
    emitir(e, dt, bz ? 260 : pw ? 70 : 170, bz ? .75 : .55, () => { if (e.pt.length < (bz ? 150 : 100)) { const su = rr(.12, 1), k2 = rnd(); e.pt.push({ s: rr(0, .08) * R, su, w: rr(-1, 1), vs: su * R * 3.6, l: rr(.9, 1.5), age: 0, sd: rnd() * 9, k: k2 < .55 ? 0 : k2 < .85 ? 1 : 2 }); } });
    emitir(e, dt * 1, bz ? 34 : 18, .6, () => { if (e.cl.length < 20) e.cl.push({ s: rr(0, .2) * R, su: rr(.3, 1), w: rr(-.9, .9), vs: 0, r: rr(22, 40), age: 0, l: rr(.8, 1.2) }); });
    for (const c of e.cl) { c.age += dt; c.s = c.su * R * (1 - Math.pow(1 - clamp(c.age / .5, 0, 1), 2)); } e.cl = e.cl.filter(c => c.age < c.l);
    movPart(e, dt, 3.6, R * 1.02);
  };
  e.dr = (k, cam) => {
    const t = e.t, front = Math.min(R * 1.05, t * R * 2.4);
    if (cam === 'chao') { Sec(k, e.ox, e.oy + e.f.raio * .55, e.ang, HALF, front, P[3], Math.max(2, stg(t, bz ? 1.3 : .9, e.dur))); return; }
    for (const c of e.cl) { const [x, y] = e.pos(c.s, c.w), q = stg(c.age / c.l, .45, 1); E(k, x, y + 4, c.r, c.r * .8, P[1], Math.max(2, q)); E(k, x, y, c.r * .9, c.r * .72, P[3], Math.max(1, q)); E(k, x - c.r * .2, y - c.r * .2, c.r * .5, c.r * .38, P[4], Math.max(2, q)); }
    for (const p of e.pt) { const [x0, y0] = e.pos(p.s, p.w), x = x0 + sin(p.age * 9 + p.sd) * 6, y = y0 + cos(p.age * 7 + p.sd) * 6 + p.age * 20, q = stg(p.age / p.l, .55, 1);
      if (p.k === 2) { Q(k, x - 6, y - 10, 12, 20, P[0], q); Q(k, x - 4, y - 8, N, 16, P[3], q); Q(k, x - 8, y - 2, 16, N, P[3], q); Q(k, x, y - 8, N, 8, P[4], q); }
      else if (p.k === 1) { Q(k, x - 6, y - 6, 12, 12, P[1], q); Q(k, x - 4, y - 4, 8, 8, P[4], q); }
      else Q(k, x - 2, y - 2, N, N, p.sd > 4 ? P[3] : P[4], q); }
    if (bz && t < 1.3) for (let i = 0; i < 4; i++) { const w = (i - 1.5) * .5, s0 = (t * 1.6 + i * .25) % 1 * R; const [x, y] = e.pos(s0, w); Ln(k, x, y, x + e.ca * 40, y + e.sa * 40, 4, P[4], stg(t, .8, 1.3)); }
  };
}
// ---- folhas: Magical Leaf, Razor Leaf
const FOLHA = [[[-8, 0], [-4, 0], [0, 0], [4, 0], [8, 0]], [[-6, 6], [-2, 2], [2, -2], [6, -6]], [[0, -8], [0, -4], [0, 0], [0, 4], [0, 8]], [[-6, -6], [-2, -2], [2, 2], [6, 6]]];
function iniFolhas(e) {
  const { R, P, g } = e, mag = g.nome === 'Magical Leaf', lt = g.nome === 'Leaf Tornado'; e.dur = 1.5;
  if (lt) return iniTwister(e);
  e.up = (dt) => { emitir(e, dt, mag ? 70 : 90, .45, () => { if (e.pt.length < 44) e.pt.push({ s: rr(0, .1) * R, w: rr(-1, 1), vs: R * rr(2.2, 3.6), l: rr(.8, 1.1), age: 0, sd: rnd() * 9 }); });
    movPart(e, dt, 1.3, R * 1.02); if (mag) for (const p of e.pt) if (rnd() < .25) { const [x, y] = e.pos(p.s, p.w); esp(x, y, 'e4', [PL.FAIRY[3], '#ffffff', P[3]][ri(0, 2)], .35, N * 2); } };
  e.dr = (k, cam) => {
    if (cam === 'chao') { Sec(k, e.ox, e.oy + e.f.raio * .55, e.ang, HALF, Math.min(R * 1.05, e.t * R * 2.4), P[2], Math.max(3, stg(e.t, .6, 1.2))); return; }
    for (const p of e.pt) { const [x0, y0] = e.pos(p.s, p.w), x = x0, y = y0 + (mag ? sin(p.age * 12 + p.sd) * 14 : 0), q = stg(p.age / p.l, .6, 1), o = Math.floor(p.age * (mag ? 9 : 16) + p.sd) % 4, c = FOLHA[o];
      for (const [dx, dy] of c) Q(k, x + dx - 6, y + dy - 6, 12, 12, P[0], q); c.forEach(([dx, dy], i) => Q(k, x + dx - 2, y + dy - 2, 8, 8, i === 2 ? P[4] : i % 2 ? P[3] : P[2], q)); }
  };
}
// ---- fogo: Dragon Breath, Heat Wave, Mystical Fire
function iniFogo(e) {
  const { R, g } = e, hw = g.nome === 'Heat Wave', dg = g.t === 'DRAGON', P = e.P; e.dur = 1.6;
  e.up = (dt) => { emitir(e, dt, hw ? 150 : 130, .55, () => { if (e.pt.length < 80) e.pt.push({ s: rr(0, .06) * R, w: rr(-.95, .95), su: rr(.2, 1), vs: 0, l: rr(.7, 1), age: 0, sd: rnd() * 9 }); });
    for (const p of e.pt) { p.age += dt; p.s = p.su * R * easeOut(clamp(p.age / .4, 0, 1)); } e.pt = e.pt.filter(p => p.age < p.l);
    if (rnd() < .5 && e.t < .6) { const [x, y] = e.pos(rr(.2, 1) * R, rr(-1, 1)); esp(x, y, 'pt', P[3], .5, N, -50); } };
  e.dr = (k, cam) => {
    const t = e.t;
    if (cam === 'chao') { Sec(k, e.ox, e.oy + e.f.raio * .55, e.ang, HALF, Math.min(R * 1.05, t * R * 2.4), P[1], Math.max(2, stg(t, .9, 1.5))); return; }
    const ord = e.pt.slice().sort((a, b) => b.s - a.s);
    for (const pass of [0, 1]) for (const p of ord) { const [x0, y0] = e.pos(p.s, p.w), u = p.s / R, af = p.age / p.l, x = x0, y = y0 - p.age * 34, q = stg(af, .55, 1), sz = (hw ? 18 : 14) + u * (hw ? 38 : 30) * (1 - af * .3);
      const c = af > .6 ? PL.FUMA[2] : u < .2 ? P[4] : u < .45 ? P[3] : u < .75 ? P[2] : P[1];
      if (pass === 0) E(k, x, y, sz + N, (sz + N) * .85, P[0], q); else { E(k, x, y, sz, sz * .85, c, q); if (u < .6) E(k, x - sz * .2, y - sz * .25, sz * .45, sz * .35, u < .3 ? '#ffffff' : P[4], q); } }
    if (hw) for (let i = 0; i < 3; i++) { const s = ((t * 1.8 + i * .3) % 1) * R; if (t > .9) break; const pts = []; for (let j = -6; j <= 6; j++) { const w = j / 6, [x, y] = e.pos(s, w); pts.push([x, y + sin(t * 14 + j) * 8]); } Poly(k, pts, 4, P[3], stg(s / R, .6, 1)); }
  };
}
// ---- lâminas de vento: Air Cutter, Razor Wind
function iniLamina(e) {
  const { R, P, g } = e, rz = g.nome === 'Razor Wind'; e.dur = 1.3; e.bl = rz ? [{ w: 0, d: 0, rho: 70 }, { w: -.55, d: .08, rho: 44 }, { w: .55, d: .08, rho: 44 }] : [{ w: -.65, d: 0, rho: 40 }, { w: -.25, d: .06, rho: 40 }, { w: .25, d: .06, rho: 40 }, { w: .65, d: 0, rho: 40 }];
  e.dr = (k, cam) => {
    const t = e.t; if (cam === 'chao') { Sec(k, e.ox, e.oy + e.f.raio * .55, e.ang, HALF, Math.min(R * 1.05, t * R * 2.4), P[3], Math.max(3, stg(t, .6, 1.1))); return; }
    for (const b of e.bl) { const s = (t - b.d) * R * 2.6; if (s < 4 || s > R * 1.05) continue; const q = stg(s / R, .85, 1.05), [x, y] = e.pos(s, b.w), rho = b.rho;
      const cxb = x - e.ca * rho * .55, cyb = y - e.sa * rho * .55; Rg(k, cxb, cyb, rho, rho, 16, P[0], q, e.ang - 1.05, e.ang + 1.05); Rg(k, cxb, cyb, rho, rho, 8, P[3], q, e.ang - 1, e.ang + 1); Rg(k, cxb, cyb, rho + 1, rho + 1, N, P[4], q, e.ang - .9, e.ang + .9);
      for (let j = -1; j <= 1; j++) { const [x1, y1] = e.pos(Math.max(0, s - 90), b.w + j * .12), [x2, y2] = e.pos(Math.max(0, s - 24), b.w + j * .12); Ln(k, x1, y1, x2, y2, 4, j ? P[3] : P[4], q); } }
  };
}
// ---- Twister / Leaf Tornado: dois funis que andam pelo cone
function iniTwister(e) {
  const { R, g } = e, P = e.P, lt = g.nome === 'Leaf Tornado', Pf = lt ? PL.GRASS : PL.DRAGON; e.dur = 1.9; e.P = Pf;
  e.up = (dt) => { if (e.t < 1.1) for (const w of [-.4, .4]) if (rnd() < .5) { const s = clamp(e.t * R * 1.4, 0, R), [x, y] = e.pos(s, w); deb(x + rr(-20, 20), y, rr(10, 30), 0, 0, rr(100, 300), N, Pf[3], .6, 600); } };
  e.dr = (k, cam) => {
    const t = e.t; if (cam === 'chao') { const s = clamp(t * R * 1.4, 0, R); for (const w of [-.4, .4]) { const [x, y] = e.pos(s, w); E(k, x, y + 4, 30, 12, '#0e0804', 2); } return; }
    const fade = stg(t, 1.3, 1.9), ord = [-.4, .4];
    for (const w of ord) { const s = clamp(t * R * 1.4, 0, R), [x, y] = e.pos(s, w), m = 16, hh = e.hf * 2.3;
      for (let i = m - 1; i >= 0; i--) { const v = i / (m - 1), yy = y - v * hh, rx = 10 + v * 36, off = sin(t * 12 + v * 5 + w * 4) * 8 * (.3 + v), c = i % 2 ? Pf[2] : Pf[3];
        E(k, x + off, yy, rx + N, rx * .3 + N, Pf[0], fade); E(k, x + off, yy, rx, rx * .3, c, fade); Rg(k, x + off, yy, rx * .85, rx * .26, N, Pf[4], fade, sin(t * 9 + i) * 2, sin(t * 9 + i) * 2 + 2.4); } }
  };
}

// ================================================================== PILARES ==================================================================
let ULT = null;   // último golpe de pilares (nome) para diferenciar Rock Tomb
function mkPilar(ev) {
  const nome = ULT ? ULT.g.nome : 'Stone Edge', rock = nome === 'Rock Tomb', x = ev.x, y = ev.y, r = ev.r;
  const q = LREF && LREF.pedras ? LREF.pedras.find(p => p.pilar && p.estado < 2 && Math.abs(p.x - x) < 1.5 && Math.abs(p.y - y) < 1.5) : null;
  const H = clamp(r * (rock ? 2.6 : 3.9), rock ? 90 : 120, rock ? 135 : 195), w = 1.7 * r, P = rock ? PL.ROCK : (ev.t === 'ROCK' ? PL.ROCK : pl(ev.t));
  const sp = rock ? [{ dx: 0, w, H, l: 0, d: 0 }, { dx: -r * .9, w: w * .6, H: H * .6, l: -4, d: .05 }, { dx: r * .9, w: w * .6, H: H * .55, l: 4, d: .08 }, { dx: r * .3, w: w * .5, H: H * .4, l: 2, d: .1 }]
    : [{ dx: 0, w, H, l: rr(-10, 10), d: 0 }, { dx: -r * .95, w: w * .55, H: H * .62, l: -14, d: .04 }, { dx: r * .95, w: w * .5, H: H * .5, l: 16, d: .07 }, { dx: -r * .35, w: w * .32, H: H * .34, l: -6, d: .1 }, { dx: r * .5, w: w * .28, H: H * .28, l: 8, d: .12 }];
  const cr = []; for (let i = 0; i < 7; i++) { let a = i / 7 * TAU + rr(-.25, .25), px = 0, py = 0; const pts = [[0, 0]]; const len = r * rr(2, 3.4); for (let d = 0; d < len; d += 18) { a += rr(-.4, .4); px += cos(a) * 18; py += sin(a) * 18 * YR; pts.push([px, py]); } cr.push(pts); }
  const e = { x, y, r, H, w, P, q, sp, cr, rock, cams: ['chao', 'atras', 'frente'], dur: q ? Math.max(1, q.dura + q.nasce - (LREF ? LREF.t : 0) + .2) : 1.5, seed: ri(0, 9), shat: 0 };
  e.cp = capa(x, y, w * .5);
  if (LREF) { poeiraEm(x, y, 7, r * 2.2); lascasEm(x, y, 9, [P[1], P[2], P[3]], 260); }
  e.up = () => {
    const resta = e.q ? e.q.dura - (LREF.t - e.q.nasce) : e.dur - e.t;
    if (e.q && !e.shat) e.dur = e.t + 1;   // v148: o desenho vive enquanto a pedra existir (relógio da luta, não da tela)
    if (!e.shat && ((e.q && (e.q.estado >= 2 || !LREF.pedras.includes(e.q))) || resta < .12)) { e.shat = 1; poeiraEm(x, y, 5, r * 2); lascasEm(x, y - 40, 12, [P[1], P[2], P[3]], 200); e.dur = e.t + .01; }
  };
  e.dr = (k, cam) => {
    const t = e.t, resta = e.q ? e.q.dura - (LREF.t - e.q.nasce) : e.dur - t, sink = clamp(resta / .5, 0, 1);
    if (cam === 'chao') {
      const qf = sink < 1 ? stg(1 - sink, 0, 1) : 0; E(k, x, y + 2, r * 1.5, r * .6, '#120a04', qf); E(k, x, y + 2, r * 1.15, r * .45, '#2a180a', qf);
      for (const pts of cr) { const n = Math.min(pts.length, 2 + Math.floor(t / .02)); const pp = pts.slice(0, n).map(p => [x + p[0], y + p[1]]); if (pp.length > 1) { Poly(k, pp, 12, P[3], qf); Poly(k, pp, 8, '#120a04', qf); } }
      if (t < .45) Rg3(k, x, y, r * 3 * easeOut(t / .35), r * 2.4 * easeOut(t / .35), 8, P, stg(t, .2, .45));
      return;
    }
    if (cam !== e.cp) return;
    if (ev.t === 'ROCK' && temLingua('pedra')) {   // v197: a pedra que brota tem a mesma matéria dos golpes de pedra
      for (const s of e.sp) { const g = easeBack(clamp((t - s.d) / .2, 0, 1)) * sink, X = x + s.dx, Y = y + (s.dx ? 6 : 2); linguaEm(k, 'pedra', X, Y, s.w * 1.5, s.H * 1.12 * g, s.l * .012, .12 + (Math.abs(s.dx) * .37 + e.seed * .1) % 1); if (e.q && e.q.estado === 1 && !s.dx) Poly(k, [[X - s.w * .2, Y - s.H * .72], [X + s.w * .12, Y - s.H * .55], [X - s.w * .14, Y - s.H * .38], [X + s.w * .2, Y - s.H * .2]], 5, '#FFD9A0', 0); }
      return;
    }
    for (const s of e.sp) { const u = clamp((t - s.d) / .2, 0, 1); espinho(k, x + s.dx, y + (s.dx ? 4 : 0), s.w, s.H, easeBack(u) * sink, P, s.l, e.rock ? .4 : .85, e.seed + s.dx | 0, e.q && e.q.estado === 1 && !s.dx ? 1 : 0); }
  };
  return add(e);
}

// ================================================================== SI (em si mesmo) ==================================================================
const EST_SI = { 'Swords Dance': 'espadas', 'Iron Defense': 'metal', Harden: 'metal', Withdraw: 'metal', Barrier: 'metal', 'Defense Curl': 'curl', Agility: 'veloz', Autotomize: 'veloz', 'Dragon Dance': 'dragao',
  'Calm Mind': 'aneis', 'Cosmic Power': 'estrelas', 'Nasty Plot': 'sombrio', Amnesia: 'espiral', 'Bulk Up': 'forca', 'Work Up': 'forca', Howl: 'uivo', Coil: 'bobina', 'Acid Armor': 'gosma', Growth: 'crescer', 'Stuff Cheeks': 'crescer',
  'Cotton Guard': 'algodao', 'Shell Smash': 'casca', 'Quiver Dance': 'borboleta', 'Shift Gear': 'engrenagem', 'Hone Claws': 'garras', Geomancy: 'geo' };
function mkSi(f, g) {
  const nome = g.nome; let est = EST_SI[nome];
  if (!est) est = g.ef && g.ef.prot ? 'escudo' : g.ef && g.ef.cur ? 'cura' : 'aneis';
  const P = nome === 'Swords Dance' || est === 'metal' && g.t === 'NORMAL' ? PL.STEEL : est === 'forca' && g.t === 'NORMAL' ? PL.FIGHTING : est === 'crescer' ? PL.CRESCE : est === 'algodao' ? PL.ALGODAO : est === 'borboleta' ? PL.BUG : pl(g.t);
  const e = { f, g, P, est, nome, dur: 1.3, si: 1, cams: ['chao', 'atras', 'frente'], hf: f.raio * 2.6, acc: 0 };
  (SI[est] || SI.aneis)(e); return add(e);
}
const SI = {};
const fac = f => cos(f.mira || 0) >= 0 ? 1 : -1;
const bodyC = (e) => ({ x: e.f.x, y: e.f.y - (e.f.z || 0) - e.hf * .5, fy: e.f.y - (e.f.z || 0) });
// espada de pixel (ponta para cima, inclinada)
function espada(k, x, y, tilt, s, P, q = 0) { const L = 72 * s, bx = x, by = y + 14 * s, tx = x + tilt * L, ty = by - L;
  Ln(k, bx, by, tx, ty, 14, P[0], q); Ln(k, bx, by, tx, ty, 8, P[3], q); Ln(k, bx + 2, by - 4, tx + 2, ty + 6, N, P[4], q);
  Ln(k, bx - 16 * s, by, bx + 16 * s, by, 10, '#7a4a10', q); Ln(k, bx - 14 * s, by, bx + 14 * s, by, N, '#f0c030', q); Ln(k, bx, by, bx - tilt * 8, by + 14 * s, 8, '#5a3408', q); Q(k, bx - tilt * 8 - 4, by + 14 * s, 8, 8, '#f0c030', q); }
SI.espadas = (e) => { const { f, P } = e; e.dur = 1.35;
  e.dr = (k, cam) => { const t = e.t, c = bodyC(e), grow = clamp(t / .3, 0, 1), conv = clamp((t - .85) / .25, 0, 1), rx = (f.raio * 1.8 + 24) * easeOut(grow) * (1 - conv * .92), ry = rx * .42, sc = grow * (1 - conv * .6), q = stg(t, 1.1, 1.35);
    if (cam === 'chao') { Rg3(k, c.x, c.fy, f.raio * 1.9 * (1 - conv * .5), f.raio * .8, 8, P, Math.max(stg(t, .9, 1.3), t < .08 ? 3 : 0)); return; }
    for (let i = 0; i < 6; i++) { const th = t * 6.2 + i * TAU / 6, fr = sin(th) > 0; if ((cam === 'frente') !== fr) continue; if (sc <= .05) continue; espada(k, c.x + cos(th) * rx, c.y + sin(th) * ry - conv * 8, cos(th) * .38, sc, P, q); }
    if (cam === 'frente' && t > .85) { const s = stg(t, 1.0, 1.35), L = 70 * clamp((t - .85) / .15, 0, 1); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .3; Ln(k, c.x + cos(a) * 12, c.y + sin(a) * 12, c.x + cos(a) * L, c.y + sin(a) * L * .9, 8, i % 2 ? P[3] : P[4], s); } if (t < 1.1) star4(k, c.x, c.y, 28, P[4], stg(t, .95, 1.2), '#ffffff'); } }; };
// brilho metálico / escudo (Iron Defense, Harden, Withdraw, Barrier)
SI.metal = (e) => { const { f, P } = e, hard = e.nome === 'Harden'; e.dur = hard ? .9 : 1.3;
  e.dr = (k, cam) => { const t = e.t, c = bodyC(e), sc = 1.35 - .35 * easeOut(clamp(t / .22, 0, 1)), rx = (f.raio * 1.3 + 8) * sc, ry = e.hf * .62 * sc, q = stg(t, e.dur - .4, e.dur);
    if (cam === 'chao') { Rg3(k, c.x, c.fy, f.raio * 1.5 * easeOut(clamp(t / .35, 0, 1)), f.raio * .6, 8, P, Math.max(q, stg(t, .3, .6))); return; }
    const pts = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU + Math.PI / 8; pts.push([c.x + cos(a) * rx, c.y + sin(a) * ry]); }
    const bk = cam === 'atras'; if (bk) { Poly(k, pts.slice(0, 5), 12, P[0], q); Poly(k, pts.slice(0, 5), 8, P[1], q); return; }
    Poly(k, pts.slice(4), 16, P[0], q); Poly(k, pts.slice(4), 12, P[2], q); Poly(k, pts.slice(4), N, P[4], q);
    for (let i = 4; i <= 8; i++) if (e.nome === 'Barrier') { Q(k, pts[i][0] - 4, pts[i][1] - 4, 8, 8, P[4], q); }
    const gl = clamp((t - .15) / .5, 0, 1); if (gl > 0 && gl < 1) { const gx = c.x - rx + gl * rx * 2; for (let j = 0; j < 2; j++) Ln(k, gx - e.hf * .3 + j * 14, c.y + ry * .7, gx + e.hf * .3 + j * 14, c.y - ry * .7, j ? 4 : 8, P[4], q); }
    const tw = [[-1, -.5], [1, -.7], [.6, .6], [-.7, .7]]; tw.forEach((p, i) => { const ph = t - .2 - i * .12; if (ph > 0 && ph < .35) star4(k, c.x + p[0] * rx, c.y + p[1] * ry, 20 * sin(ph / .35 * Math.PI) + 4, P[4], q); }); }; };
// v153 escudos (Protect, Detect, Spiky Shield...): bolha que dura enquanto o escudo vale, cor e enfeite de cada golpe, pisca ao bloquear
const ESC_P = { Protect: ['#0f4740', '#0f8070', '#2fd0a0', '#9fffd8', '#ffffff'], Detect: PL.FIGHTING, 'Spiky Shield': PL.GRASS, 'Baneful Bunker': PL.POISON,
  'King’s Shield': PL.STEEL, "King's Shield": PL.STEEL, 'Silk Trap': PL.BUG, Obstruct: PL.DARK };
SI.escudo = (e) => { const { f } = e, nm = e.nome, P = e.P = ESC_P[nm] || pl(e.g.t); e.dur = 1; e.fim = null; e.hitT = -9; e.esc = 1;
  e.up = () => { if (e.fim != null || !LREF) return; const on = f.protegido > LREF.t; if (on) e.viu = 1; if (on) e.dur = e.t + 1; else if (e.viu || e.t > .6) { e.fim = e.t; e.dur = e.t + .25; } };   // o escudo só vale depois do aviso do golpe
  e.dr = (k, cam) => { const t = e.t, c = bodyC(e), gr = easeOut(clamp(t / .15, 0, 1)), q = e.fim == null ? 0 : stg(t - e.fim, 0, .25), rx = (f.raio * 1.35 + 10) * gr, ry = e.hf * .62 * gr, x = c.x, y = c.y,
      h = t - e.hitT, fl = h >= 0 && h < .22, Pr = fl ? [P[0], P[3], P[4], '#ffffff', '#ffffff'] : P, pt = a => [x + cos(a) * rx, y + sin(a) * ry];
    if (rx <= 4) return;
    if (cam === 'chao') { E(k, x, c.fy, rx * .9, rx * .32, P[1], Math.max(q, 3)); return; }
    if (cam === 'atras') { E(k, x, y, rx, ry, fl ? P[4] : P[2], Math.max(q, fl ? 2 : 3)); return; }
    if (cam !== 'frente') return;
    Rg3(k, x, y, rx, ry, fl ? 12 : 8, Pr, q);
    if (nm === 'Spiky Shield' || nm === 'Baneful Bunker') for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + t * .6, [bx, by] = pt(a), tx = x + cos(a) * (rx + 16), ty = y + sin(a) * (ry + 16); Ln(k, bx, by, tx, ty, 8, P[0], q); Ln(k, bx, by, tx, ty, N, P[3], q); }
    if (nm === 'Baneful Bunker') for (let i = 0; i < 3; i++) { const u = (t * 1.4 + i / 3) % 1, dx = x + (i - 1) * rx * .55; E(k, dx, y + ry * .55 + u * 26, 6, 8, P[0], Math.max(q, stg(u, .6, 1))); E(k, dx, y + ry * .55 + u * 26, 4, 6, P[3], Math.max(q, stg(u, .6, 1))); }
    if (nm === 'King’s Shield' || nm === "King's Shield") { const sx = x + fac(f) * rx * .8, sy = y; Q(k, sx - 14, sy - 16, 28, 20, P[0], q); Q(k, sx - 10, sy - 12, 20, 16, P[2], q);
      for (let j = 0; j < 4; j++) { Q(k, sx - 14 + j * 4, sy + 4 + j * 4, 28 - j * 8, N, P[0], q); Q(k, sx - 10 + j * 3, sy + 4 + j * 3, Math.max(N, 20 - j * 6), N, P[2], q); }
      Q(k, sx - 2, sy - 12, 4, 22, '#f0c030', q); Q(k, sx - 10, sy - 6, 20, 4, '#f0c030', q); }
    if (nm === 'Silk Trap') { const qq = Math.max(q, 2); for (let i = 0; i < 6; i++) { const [bx, by] = pt(i / 6 * TAU + .3); Ln(k, x, y, bx, by, N, P[4], qq); } Rg(k, x, y, rx * .45, ry * .45, N, P[4], qq); Rg(k, x, y, rx * .75, ry * .75, N, P[4], qq); }
    if (nm === 'Obstruct') { const qq = Math.max(q, 1), d = .55; Ln(k, x - rx * d, y - ry * d, x + rx * d, y + ry * d, 12, P[0], qq); Ln(k, x + rx * d, y - ry * d, x - rx * d, y + ry * d, 12, P[0], qq);
      Ln(k, x - rx * d, y - ry * d, x + rx * d, y + ry * d, 6, P[3], qq); Ln(k, x + rx * d, y - ry * d, x - rx * d, y + ry * d, 6, P[3], qq); }
    if (nm === 'Detect' && t < .45) star4(k, x, y - ry - 6, 26 * sin(t / .45 * Math.PI) + 6, P[4], q, '#ffffff');
    if (nm === 'Protect') [[-.55, -.6], [.6, -.45], [.35, .7]].forEach((p, i) => { const ph = (t * 1.6 + i * .33) % 1; if (ph < .4) star4(k, x + p[0] * rx, y + p[1] * ry, 14 * sin(ph / .4 * Math.PI) + 4, P[4], q); });
    if (fl) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + e.hitT * 3, [bx, by] = pt(a), s = 22 * (1 - h / .22) + 6; star4(k, bx, by, s, '#ffffff', 0, P[3]); }
  }; };
// Dragon Dance: duas hélices de chamas de dragão subindo em espiral
SI.dragao = (e) => { const { f, P } = e; e.dur = 1.5;
  e.dr = (k, cam) => { const t = e.t, c = bodyC(e), M = 15, vis = Math.ceil(M * clamp(t / .55, 0, 1)), qa = stg(t, 1.1, 1.5);
    if (cam === 'chao') { Rg3(k, c.x, c.fy, f.raio * 1.7 * (1 + sin(t * 8) * .06), f.raio * .7, 10, P, Math.max(qa, 0)); E(k, c.x, c.fy, f.raio * 1.3, f.raio * .5, P[1], Math.max(2, 1 + qa)); return; }
    for (let s = 0; s < 2; s++) for (let i = vis - 1; i >= 0; i--) { const u = i / M, th = t * 7.5 - i * .95 + s * Math.PI, fr = sin(th) > 0; if ((cam === 'frente') !== fr) continue;
      const rx = f.raio * (1.95 - .5 * u), x = c.x + cos(th) * rx, y = c.fy - u * e.hf * 1.9 + sin(th) * rx * .3, sz = (18 - u * 9) * (1 - clamp((t - 1) / .5, 0, 1) * u), q = Math.max(qa, stg(u, .8, 1.05)), col = u < .2 ? P[4] : u < .5 ? P[3] : u < .8 ? P[2] : P[1];
      if (sz <= 3) continue; E(k, x, y, sz + N, (sz + N) * .85, P[0], q); E(k, x, y, sz, sz * .85, col, q); E(k, x - sz * .2, y - sz * .3, sz * .4, sz * .3, P[4], q); }
    if (cam === 'frente' && t < 1.1 && rnd() < .5) { const a = rnd() * TAU; esp(c.x + cos(a) * f.raio * 1.4, c.fy - rr(0, e.hf * 1.8), 'pt', P[3], .5, N, -60); } }; };
// Agility: linhas de velocidade e imagens residuais
SI.veloz = (e) => { const { f, P } = e; e.dur = 1.05; e.d0 = fac(f);
  e.up = () => { if (e.t < .7 && rnd() < .5) { const c = bodyC(e); puff(c.x - e.d0 * f.raio, c.fy, rr(8, 14), -e.d0 * 60, -10, .5); } };
  e.dr = (k, cam) => { const t = e.t, c = bodyC(e), d = e.d0, q = stg(t, .65, 1.05);
    if (cam === 'atras') { for (let i = 1; i <= 3; i++) { const o = i * 30 * clamp(t / .12, 0, 1), sh = clamp(t - i * .05, 0, 1), qq = Math.max(q, i === 1 ? 2 : 3); if (sh <= 0) continue; E(k, c.x - d * o, c.y, f.raio * .85, e.hf * .5, P[3], qq); E(k, c.x - d * o, c.y, f.raio * .55, e.hf * .35, P[4], Math.max(qq, 3)); } return; }
    if (cam !== 'frente') return;
    for (let i = 0; i < 9; i++) { const yy = c.y - e.hf * .45 + (i / 8) * e.hf * .95 + (hs(i, 1) - .5) * 6, L = 50 + hs(i, 2) * 90, t0 = hs(i, 3) * .25, a = clamp((t - t0) / .35, 0, 1); if (a <= 0) continue; const x0 = c.x - d * (f.raio * .9 + a * 60 + hs(i, 4) * 20);
      Ln(k, x0, yy, x0 - d * L * a, yy, i % 3 ? 4 : 8, i % 2 ? P[4] : P[3], Math.max(q, stg(t - t0, .45, .7))); }
    for (let j = 0; j < 2; j++) { const a = clamp((t - .05 - j * .1) / .4, 0, 1), x = c.x - d * (f.raio * 1.3 + 30 * j + a * 30); if (a > 0 && a < 1) for (let i = 0; i < 4; i++) { Q(k, x + d * i * N - N, c.fy - e.hf * .35 - i * N * 0, N, N, P[4], 0); } }
  }; };
// Calm Mind / Cosmic Power: anéis psíquicos subindo + órbitas
SI.aneis = (e) => { const { f, P } = e, cos2 = e.nome === 'Cosmic Power'; e.dur = 1.35;
  e.dr = (k, cam) => { const t = e.t, c = bodyC(e), qa = stg(t, 1, 1.35);
    if (cam === 'chao') { const r = f.raio * 2 * easeOut(clamp(t / .5, 0, 1)); Rg3(k, c.x, c.fy, r, r * .45, 10, P, Math.max(qa, stg(t, .35, .65))); return; }
    for (let i = 0; i < 3; i++) { const u = clamp((t - i * .2) / .7, 0, 1); if (u <= 0 || u >= 1) continue; const y = c.fy - u * e.hf * 1.3, rx = f.raio * (1.5 - .4 * u), q = stg(u, .7, 1);
      if (cam === 'atras') Rg(k, c.x, y, rx, rx * .32, 8, P[1], q, Math.PI, TAU); else Rg3(k, c.x, y, rx, rx * .32, 8, P, q, 0, Math.PI); }
    if (cam === 'frente') { const hu = clamp((t - .4) / .2, 0, 1); if (hu > 0) Rg3(k, c.x, c.fy - e.hf * 1.12 + sin(t * 6) * 3, f.raio * .9, f.raio * .3, 6, P, qa);
      const n = cos2 ? 6 : 4; for (let i = 0; i < n; i++) { const th = t * 4 + i * TAU / n, x = c.x + cos(th) * f.raio * 1.5, y = c.y + sin(th) * e.hf * .35 - sin(t * 3 + i) * 10; if (t > .15 && qa < 4) { if (cos2) star4(k, x, y, 10 + (i % 2) * 6, P[4], qa, P[3]); else E(k, x, y, 8, 8, P[3], qa); } } } }; };
SI.estrelas = SI.aneis;
// Nasty Plot: fumaça sombria, olhos maldosos e faíscas roxas
SI.sombrio = (e) => { const { f, P } = e; e.dur = 1.3;
  e.up = (dt) => { e.acc += dt; if (e.t < .8 && e.acc > .07) { e.acc = 0; const c = bodyC(e); puff(c.x + rr(-f.raio, f.raio), c.fy, rr(12, 20), rr(-10, 10), -rr(50, 110), rr(.7, 1.1), PL.DARK, 10); } };
  e.dr = (k, cam) => { if (cam === 'chao') { const c = bodyC(e); E(k, c.x, c.fy, f.raio * 1.6, f.raio * .6, P[0], Math.max(1, stg(e.t, .8, 1.3))); return; } if (cam !== 'frente') return;
    const t = e.t, c = bodyC(e), hy = c.fy - e.hf * 1.15, q = stg(t, 1, 1.3);
    if (t > .2) { const bl = sin(t * 18) > .85 ? 4 : 0, ex = 22; for (const sd of [-1, 1]) { const x = c.x + sd * ex; Ln(k, x - sd * 14, hy - 8 + bl, x + sd * 10, hy + 6, 14, P[0], q); Ln(k, x - sd * 12, hy - 6 + bl, x + sd * 8, hy + 4, 8, '#ff3a78', q); Q(k, x - sd * 2 - 2, hy, N, N, '#ffffff', q); }
      Ln(k, c.x - 26, hy + 28, c.x - 8, hy + 36, 8, P[0], q); Ln(k, c.x - 8, hy + 36, c.x + 8, hy + 34, 8, P[0], q); Ln(k, c.x + 8, hy + 34, c.x + 26, hy + 24, 8, P[0], q); Poly(k, [[c.x - 24, hy + 28], [c.x - 8, hy + 35], [c.x + 8, hy + 33], [c.x + 24, hy + 25]], N, '#ff3a78', q); }
    for (let i = 0; i < 3; i++) { if (hs(Math.floor(t * 14), i) < .45) continue; const x0 = c.x + (i - 1) * 46, pts = [[x0, hy - 40]]; let x = x0, y = hy - 40; for (let j = 0; j < 4; j++) { x += rr(-12, 12); y += 14; pts.push([x, y]); } Poly(k, pts, 8, P[0], q); Poly(k, pts, 4, P[3], q); } }; };
// Amnesia: espiral hipnótica sobre a cabeça
SI.espiral = (e) => { const { f, P } = e; e.dur = 1.4;
  e.dr = (k, cam) => { if (cam === 'chao') { const c = bodyC(e); Rg3(k, c.x, c.fy, f.raio * 1.5, f.raio * .55, 8, P, Math.max(stg(e.t, .7, 1.2), 0)); return; } if (cam !== 'frente') return;
    const t = e.t, c = bodyC(e), hy = c.fy - e.hf * 1.2, q = stg(t, 1.05, 1.4), g = easeOut(clamp(t / .3, 0, 1)), pts = [], pts2 = [];
    for (let i = 0; i < 46; i++) { const u = i / 45, a = u * TAU * 2.6 + t * 9; pts.push([c.x + cos(a) * u * 42 * g, hy + sin(a) * u * 20 * g]); }
    Poly(k, pts, 14, P[0], q); Poly(k, pts, 8, P[3], q); Poly(k, pts, 4, P[4], q);
    for (let i = 0; i < 3; i++) { const a = t * 5 + i * TAU / 3; E(k, c.x + cos(a) * 56 * g, hy + sin(a) * 26 * g - 4, 8, 8, P[2], q); E(k, c.x + cos(a) * 56 * g, hy + sin(a) * 26 * g - 4, 4, 4, P[4], q); } }; };
// Bulk Up / Work Up: pulsos de força
SI.forca = (e) => { const { f, P } = e; e.dur = 1.2;
  e.dr = (k, cam) => { const t = e.t, c = bodyC(e), q = stg(t, .85, 1.2);
    if (cam === 'chao') { const r = f.raio * 2.1 * easeOut(clamp(t / .35, 0, 1)); Rg3(k, c.x, c.fy, r, r * .42, 10, P, Math.max(q, stg(t, .3, .55))); return; } if (cam !== 'frente') return;
    for (const t0 of [.05, .45]) { const a = clamp((t - t0) / .3, 0, 1); if (a <= 0 || a >= 1) continue; const q2 = stg(a, .5, 1); for (let i = 0; i < 12; i++) { const an = i / 12 * TAU + (t0 > .1 ? .26 : 0), r0 = f.raio * 1.1 + a * 14, r1 = r0 + 26 + a * 14; Ln(k, c.x + cos(an) * r0, c.y + sin(an) * r0 * 1.2, c.x + cos(an) * r1, c.y + sin(an) * r1 * 1.2, 8, i % 2 ? P[3] : P[4], q2); } }
    for (let i = 0; i < 3; i++) { const u = clamp((t - i * .12) / .7, 0, 1); if (u <= 0 || u >= 1) continue; const x = c.x + (i - 1) * f.raio * 1.1, y = c.fy - u * e.hf * 1.2; for (let j = 0; j < 4; j++) Q(k, x - j * N - 2, y + j * N - 16, (j * 2 + 1) * N, N, P[0], stg(u, .7, 1)); Q(k, x - N, y, 2 * N, 14, P[0], stg(u, .7, 1)); for (let j = 0; j < 3; j++) Q(k, x - j * N - 2, y + j * N - 12, (j * 2 + 1) * N, N, P[3], stg(u, .7, 1)); Q(k, x - 2, y, N, 10, P[3], stg(u, .7, 1)); } }; };
// Coil: serpente em espiral apertando em volta do corpo
SI.bobina = (e) => { const { f, P } = e; e.dur = 1.4;
  e.dr = (k, cam) => { const t = e.t, c = bodyC(e), prog = clamp(t / .6, 0, 1), tight = clamp((t - .85) / .25, 0, 1), q = stg(t, 1.1, 1.4);
    if (cam === 'chao') { Rg3(k, c.x, c.fy, f.raio * 1.5, f.raio * .6, 8, P, Math.max(q, 1)); return; } const n = Math.floor(70 * prog);
    for (let i = 0; i <= n; i++) { const u = i / 70, th = u * TAU * 3.4 + t * 3, fr = sin(th) > 0; if ((cam === 'frente') !== fr) continue; const rx = f.raio * (1.55 - .55 * u) * (1 - tight * .3), x = c.x + cos(th) * rx, y = c.fy - u * e.hf * 1.05 + sin(th) * rx * .32;
      Q(k, x - 9, y - 9, 18, 18, P[0], q); Q(k, x - 6, y - 6, 12, 12, fr ? P[2] : P[1], q); if (fr) Q(k, x - 6, y - 6, N * 2, N, P[3], q); }
    if (cam === 'frente' && prog > .95) { const th = 3.4 * TAU + t * 3, rx = f.raio * 1.0, x = c.x + cos(th) * rx, y = c.fy - e.hf * 1.05 + sin(th) * rx * .32; E(k, x, y - 8, 14, 12, P[0], q); E(k, x, y - 8, 10, 9, P[2], q); Q(k, x - 4, y - 10, N, N, '#ffe040', q); Q(k, x + 4, y - 10, N, N, '#ffe040', q); } }; };
// Acid Armor: bolhas e gotas de gosma
SI.gosma = (e) => { const { f, P } = e; e.dur = 1.3;
  e.up = (dt) => { e.acc += dt; if (e.t < .8 && e.acc > .06) { e.acc = 0; const c = bodyC(e); const a = rnd() * TAU; esp(c.x + cos(a) * f.raio * 1.2, c.fy - rr(0, e.hf), 'bub', [P[3], P[2], PL.POISON[3]][ri(0, 2)], rr(.7, 1.1), ri(2, 4) * N, -rr(30, 70)); if (rnd() < .5) deb(c.x + cos(a) * f.raio, c.fy, e.hf * .8, 0, 0, 0, N, P[2], .6, 500); } };
  e.dr = (k, cam) => { const t = e.t, c = bodyC(e); if (cam === 'chao') { E(k, c.x, c.fy, f.raio * 1.5 * easeOut(clamp(t / .3, 0, 1)), f.raio * .55, P[1], Math.max(1, stg(t, .7, 1.3))); E(k, c.x, c.fy, f.raio * 1, f.raio * .35, P[2], Math.max(2, stg(t, .6, 1.2))); } }; };
// Growth / Stuff Cheeks: anel de crescimento e setas
SI.crescer = (e) => { const { f, P } = e; e.dur = 1.2; e.up = () => { if (!e.go) { e.go = 1; const c = bodyC(e); for (let i = 0; i < 6; i++) esp(c.x + rr(-f.raio, f.raio) * 1.4, c.fy - rr(0, e.hf), 'e4', [P[3], P[4]][i % 2], rr(.5, .9), N * 2, -40); } };
  e.dr = (k, cam) => { const t = e.t, c = bodyC(e), q = stg(t, .8, 1.2);
    if (cam === 'chao') { for (let i = 0; i < 2; i++) { const a = clamp((t - i * .15) / .5, 0, 1), r = f.raio * (1.3 + 1.2 * a); if (a > 0 && a < 1) Rg3(k, c.x, c.fy, r, r * .42, 10, P, stg(a, .5, 1)); } return; } if (cam !== 'frente') return;
    for (let i = 0; i < 2; i++) { const u = clamp((t - i * .14) / .7, 0, 1); if (u <= 0 || u >= 1) continue; const x = c.x + (i ? 1 : -1) * f.raio * .9, y = c.fy - u * e.hf * 1.2, qq = stg(u, .7, 1); for (let j = 0; j < 5; j++) Q(k, x - j * N - 2, y + j * N - 20, (j * 2 + 1) * N, N, P[0], qq); Q(k, x - N, y, 2 * N, 14, P[0], qq); for (let j = 0; j < 4; j++) Q(k, x - j * N - 2, y + j * N - 16, (j * 2 + 1) * N, N, P[3], qq); Q(k, x - 2, y, N, 10, P[3], qq); } }; };
// Cotton Guard: bolas de algodão envolvendo o corpo
SI.algodao = (e) => { const { f, P } = e; e.dur = 1.4;
  e.dr = (k, cam) => { const t = e.t, c = bodyC(e), conv = clamp((t - .5) / .4, 0, 1), q = stg(t, 1.05, 1.4), rx = f.raio * (1.9 - .7 * conv), n = 8; if (cam === 'chao') { E(k, c.x, c.fy, f.raio * 1.4, f.raio * .5, P[1], Math.max(2, 1 + q)); return; }
    for (let i = 0; i < n; i++) { const th = t * 3.2 + i * TAU / n, fr = sin(th) > 0; if ((cam === 'frente') !== fr) continue; const u = clamp((t - i * .03) / .3, 0, 1), x = c.x + cos(th) * rx * u, y = c.y + sin(th) * rx * .35 * u + sin(i * 2) * e.hf * .22, r = 14 + (i % 3) * 3;
      E(k, x, y, r + N, r * .9 + N, P[0], q); E(k, x, y, r, r * .85, P[3], q); E(k, x - r * .2, y - r * .25, r * .6, r * .5, P[4], q); E(k, x + r * .3, y + r * .35, r * .5, r * .35, P[2], q); } }; };
// Shell Smash: carapaça se quebra em cacos
SI.casca = (e) => { const { f, P } = e; e.dur = 1.1; e.up = () => { if (!e.go && e.t > .18) { e.go = 1; const c = bodyC(e); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + rnd() * .3; deb(c.x + cos(a) * 14, c.fy, e.hf * .5 + rr(-10, 10), cos(a) * rr(120, 280), sin(a) * rr(40, 100), rr(200, 420), ri(2, 3) * N, [P[3], P[4], PL.FAIRY[2]][i % 3], rr(.7, 1.1), 900); } } };
  e.dr = (k, cam) => { const t = e.t, c = bodyC(e); if (cam === 'chao') { const a = clamp((t - .15) / .4, 0, 1), r = f.raio * (1.2 + 1.8 * a); if (a > 0) Rg3(k, c.x, c.fy, r, r * .42, 10, P, stg(a, .5, 1)); return; } if (cam !== 'frente') return;
    if (t < .2) { const pts = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU; pts.push([c.x + cos(a) * (f.raio * 1.2), c.y + sin(a) * e.hf * .55]); } Poly(k, pts, 12, P[0]); Poly(k, pts, 8, P[3]); Ln(k, c.x - 10, c.y - 20, c.x + 4, c.y + 6, 4, P[0]); }
    if (t > .18 && t < .45) { const s = stg(t, .25, .45); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; Ln(k, c.x + cos(a) * 20, c.y + sin(a) * 20, c.x + cos(a) * 74, c.y + sin(a) * 74, 8, i % 2 ? P[4] : P[3], s); } star4(k, c.x, c.y, 30, P[4], s); } }; };
// Defense Curl: setas circulares rodando
SI.curl = (e) => { const { f, P } = e; e.dur = 1.1;
  e.dr = (k, cam) => { const t = e.t, c = bodyC(e), q = stg(t, .7, 1.1), rx = f.raio * 1.3 + 8; if (cam === 'chao') { poeiraEm(c.x, c.fy, 0, 0); E(k, c.x, c.fy, f.raio * 1.2, f.raio * .45, P[1], Math.max(2, 1 + q)); return; } if (cam !== 'frente') return;
    for (let s = 0; s < 2; s++) { const a0 = t * 9 + s * Math.PI; Rg(k, c.x, c.y, rx, e.hf * .55, 12, P[0], q, a0, a0 + 2.2); Rg(k, c.x, c.y, rx, e.hf * .55, 8, P[3], q, a0, a0 + 2.2); const ae = a0 + 2.2, x = c.x + cos(ae) * rx, y = c.y + sin(ae) * e.hf * .55; E(k, x, y, 10, 10, P[4], q); } }; };
// Quiver Dance: borboletas e pó em espiral
SI.borboleta = (e) => { const { f, P } = e; e.dur = 1.5; const cl = ['#ff8ac8', '#8ac8ff', '#ffe060', '#c8a0ff'];
  e.up = (dt) => { e.acc += dt; if (e.t < .9 && e.acc > .05) { e.acc = 0; const c = bodyC(e), a = rnd() * TAU; esp(c.x + cos(a) * f.raio * 1.4, c.fy - rr(0, e.hf * 1.4), 'e4', cl[ri(0, 3)], rr(.5, .9), N * 2, -40); } };
  e.dr = (k, cam) => { const t = e.t, c = bodyC(e), q = stg(t, 1.1, 1.5); if (cam === 'chao') { Rg3(k, c.x, c.fy, f.raio * 1.6, f.raio * .6, 8, P, Math.max(q, 1)); return; } if (cam !== 'frente') return;
    for (let i = 0; i < 8; i++) { const u = clamp((t - i * .06) / .9, 0, 1); if (u <= 0) continue; const th = t * 5 + i * 1.1, x = c.x + cos(th) * f.raio * 1.5, y = c.fy - u * e.hf * 1.5 + sin(th) * 14, fl = Math.floor(t * 14 + i) % 2, w = fl ? 10 : 4, col = cl[i % 4], qq = Math.max(q, stg(u, .8, 1));
      Q(k, x - w - 4, y - 8, w * 2 + 8, 16, '#2a1030', qq); Q(k, x - w, y - 6, w - 2, 10, col, qq); Q(k, x + 2, y - 6, w - 2, 10, col, qq); Q(k, x - 2, y - 4, N, 10, '#2a1030', qq); } }; };
// Howl: ondas subindo da cabeça
SI.uivo = (e) => { const { f, P } = e; e.dur = 1.2;
  e.dr = (k, cam) => { if (cam === 'chao') { const c = bodyC(e); Rg3(k, c.x, c.fy, f.raio * 1.6, f.raio * .6, 8, P, Math.max(1, stg(e.t, .7, 1.2))); return; } if (cam !== 'frente') return;
    const t = e.t, c = bodyC(e), hy = c.fy - e.hf * 1.1; for (let i = 0; i < 4; i++) { const u = clamp((t - i * .13) / .6, 0, 1); if (u <= 0 || u >= 1) continue; const rr2 = 22 + u * 70, q = stg(u, .6, 1); Rg(k, c.x, hy - u * 24, rr2, rr2 * .7, 12, P[0], q, Math.PI * 1.15, Math.PI * 1.85); Rg(k, c.x, hy - u * 24, rr2, rr2 * .7, 8, i % 2 ? P[3] : P[4], q, Math.PI * 1.15, Math.PI * 1.85); } }; };
// Shift Gear: engrenagem girando
SI.engrenagem = (e) => { const { f, P } = e; e.dur = 1.2;
  e.dr = (k, cam) => { if (cam === 'chao') { const c = bodyC(e); Rg3(k, c.x, c.fy, f.raio * 1.6, f.raio * .6, 8, P, Math.max(1, stg(e.t, .7, 1.2))); return; } if (cam !== 'frente') return;
    const t = e.t, c = bodyC(e), gy = c.fy - e.hf * 1.25, q = stg(t, .8, 1.2), r = 24, g = easeOut(clamp(t / .2, 0, 1));
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 7; Q(k, c.x + cos(a) * r * g - 6, gy + sin(a) * r * g - 6, 12, 12, P[0], q); } Rg(k, c.x, gy, r * g, r * g, 16, P[0], q); Rg(k, c.x, gy, r * g, r * g, 8, P[3], q);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 7; Q(k, c.x + cos(a) * r * g - 4, gy + sin(a) * r * g - 4, 8, 8, P[2], q); } if (t < .4) star4(k, c.x + 30, gy - 20, 12, P[4], stg(t, .2, .4)); }; };
// Hone Claws: três arranhões de luz
SI.garras = (e) => { const { f, P } = e; e.dur = 1.1; e.d0 = fac(f);
  e.dr = (k, cam) => { if (cam === 'chao') { const c = bodyC(e); Rg3(k, c.x, c.fy, f.raio * 1.5, f.raio * .55, 8, P, Math.max(1, stg(e.t, .6, 1.1))); return; } if (cam !== 'frente') return;
    const t = e.t, c = bodyC(e), q = stg(t, .7, 1.1); for (let i = 0; i < 3; i++) { const a = clamp((t - .1 - i * .12) / .15, 0, 1); if (a <= 0) continue; const x0 = c.x + e.d0 * (f.raio * .6 + i * 22) - 30, y0 = c.y - 44 + i * 6, x1 = x0 + 50 * a * e.d0, y1 = y0 + 92 * a;
      Ln(k, x0, y0, x1, y1, 16, P[0], q); Ln(k, x0, y0, x1, y1, 8, P[3], q); Ln(k, x0, y0, x0 + (x1 - x0) * .7, y0 + (y1 - y0) * .7, N, P[4], q); }
    if (t < .5) star4(k, c.x + e.d0 * 50, c.y + 10, 16, P[4], stg(t, .3, .5)); }; };
// Geomancy: estrela no chão e coluna de luz
SI.geo = (e) => { const { f, P } = e; e.dur = 1.5;
  e.up = (dt) => { e.acc += dt; if (e.t < 1 && e.acc > .06) { e.acc = 0; const c = bodyC(e); esp(c.x + rr(-f.raio, f.raio), c.fy, 'e4', [P[3], P[4]][ri(0, 1)], rr(.6, 1), N * 2, -rr(60, 140)); } };
  e.dr = (k, cam) => { const t = e.t, c = bodyC(e), q = stg(t, 1.1, 1.5), a = easeOut(clamp(t / .35, 0, 1));
    if (cam === 'chao') { const r = f.raio * 2 * a, pts = []; for (let i = 0; i <= 8; i++) { const an = i / 8 * TAU + t * 2, rd = i % 2 ? r * .55 : r; pts.push([c.x + cos(an) * rd, c.fy + sin(an) * rd * .45]); } Poly(k, pts, 12, P[0], q); Poly(k, pts, 8, P[3], q); Rg3(k, c.x, c.fy, r, r * .45, 8, P, q); return; } if (cam !== 'frente') return;
    const w = f.raio * 1.2 * a, hh = e.hf * 2.6 * a; Q(k, c.x - w / 2, c.fy - hh, w, hh, P[3], Math.max(2, q + 1)); Q(k, c.x - w / 4, c.fy - hh, w / 2, hh, P[4], Math.max(1, q)); }; };
// cura genérica (Recover, Roost...)
SI.cura = (e) => { const { f, P } = e; e.dur = 1.2; const G = PL.GRASS;
  e.up = (dt) => { e.acc += dt; if (e.t < .8 && e.acc > .08) { e.acc = 0; const c = bodyC(e); esp(c.x + rr(-f.raio, f.raio) * 1.3, c.fy - rr(0, e.hf * .6), 'cr', G[3], rr(.7, 1), N * 3, -rr(40, 90)); } };
  e.dr = (k, cam) => { if (cam === 'chao') { const c = bodyC(e); Rg3(k, c.x, c.fy, f.raio * 1.6 * easeOut(clamp(e.t / .4, 0, 1)), f.raio * .6, 8, G, Math.max(1, stg(e.t, .7, 1.2))); } }; };


// ---- v153 som: ondas sonoras grossas que se abrem em volta (Hyper Voice, Boomburst, Bug Buzz...)
function iniSom(e) { const { R, cx, f, g } = e, big = g.nome === 'Boomburst', nb = big ? 6 : 4, P = g.nome === 'Bug Buzz' ? PL.BUG || pl('BUG') : e.P; e.dur = 1.3; e.by = e.cy - f.raio * .5;
  e.dr = (k, cam) => { const t = e.t;
    if (cam === 'chao') { const r = Math.min(R, t * R * 2.2); if (r > 4) E(k, cx, e.cy, r, r * YR, P[3], Math.max(3, stg(t, .5, 1.1))); return; }
    if (cam !== 'frente') return;
    for (let b = 0; b < nb; b++) { const r = (t - .09 * b) * R * 2.2; if (r < 8 || r > R * 1.05) continue; const th = Math.round((10 + r * (big ? .07 : .05)) / N) * N, q = stg(r / R, .75, 1.05);
      Rg(k, cx, e.by, r, r * YR, th + 8, P[0], q); Rg(k, cx, e.by, r, r * YR, th, b % 2 ? P[2] : P[3], q); Rg(k, cx, e.by, r - th * .2, (r - th * .2) * YR, N, P[4], q); } }; }

// ================================================================== ÁREA (v153) ==================================================================
// Blizzard: nevasca grande que cai na região do alvo; Rock Slide: rochas que despencam ali
function mkArea(ev) {
  const f = ev.f, g = ev.g, R = ev.R || 120, alvo = LREF && LREF.outro ? LREF.outro(f) : null;
  const e = { f, g, R, cx: ev.x, cy: ev.y, segue: ev.segue, alvo, cams: ['chao', 'atras', 'frente'], acc: 0, pt: [], cl: [] };
  e.c = () => { if (e.segue && e.alvo && e.t < .6) { e.cx = e.alvo.x; e.cy = e.alvo.y; } return [e.cx, e.cy]; };
  if (g.nome === 'Rock Slide' || g.t === 'ROCK') areaPedras(e); else areaNeve(e);
  return add(e);
}
function areaNeve(e) {
  const { R } = e, P = PL.ICE || pl('ICE'); e.dur = 2.3;
  e.up = (dt) => { const [cx, cy] = e.c();
    if (e.t < 1.5) { e.acc += dt * 240; while (e.acc >= 1) { e.acc--; if (e.pt.length < 170) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * R; e.pt.push({ dx: cos(a) * r, dy: sin(a) * r * YR, z: rr(160, 320), vz: rr(380, 560), w: rr(-1, 1), age: 0, l: rr(.6, 1), k: rnd() < .2 ? 2 : rnd() < .5 ? 1 : 0, sd: rnd() * 9 }); } } }
    if (e.t < 1.2 && e.cl.length < 14 && rnd() < .5) { const a = rnd() * TAU, r = rr(0, R * .9); e.cl.push({ dx: cos(a) * r, dy: sin(a) * r * YR, r: rr(26, 46), age: 0, l: rr(.9, 1.3) }); }
    for (const c of e.cl) c.age += dt; e.cl = e.cl.filter(c => c.age < c.l);
    for (let i = e.pt.length - 1; i >= 0; i--) { const p = e.pt[i]; p.age += dt; p.z -= p.vz * dt; p.dx += p.w * 90 * dt; if (p.z <= 0 || p.age >= p.l) e.pt.splice(i, 1); } };
  e.dr = (k, cam) => { const t = e.t, [cx, cy] = [e.cx, e.cy], a = easeOut(clamp(t / .5, 0, 1)), q = stg(t, 1.5, 2.3);
    if (cam === 'chao') { Rg3(k, cx, cy, R * a, R * a * YR, 10, P, q); E(k, cx, cy, R * .92 * a, R * .92 * a * YR, P[4], Math.max(2, q)); return; }
    if (cam === 'atras') { for (const c of e.cl) { const x = cx + c.dx, y = cy + c.dy - 230, qq = stg(c.age / c.l, .5, 1); E(k, x, y + 6, c.r, c.r * .7, P[1], Math.max(1, qq)); E(k, x, y, c.r * .9, c.r * .6, P[3], qq); E(k, x - c.r * .2, y - c.r * .2, c.r * .5, c.r * .32, P[4], qq); } return; }
    for (const p of e.pt) { const x = cx + p.dx + sin(p.age * 8 + p.sd) * 5, y = cy + p.dy - p.z, qq = stg(p.age / p.l, .6, 1);
      if (p.k === 2) { Q(k, x - 6, y - 10, 12, 20, P[0], qq); Q(k, x - 4, y - 8, N, 16, P[3], qq); Q(k, x - 8, y - 2, 16, N, P[3], qq); Q(k, x, y - 8, N, 8, P[4], qq); }
      else if (p.k === 1) { Q(k, x - 6, y - 6, 12, 12, P[1], qq); Q(k, x - 4, y - 4, 8, 8, P[4], qq); }
      else Q(k, x - 2, y - 2, N, N, p.sd > 4 ? P[3] : P[4], qq); }
    if (t < 1.4) for (let i = 0; i < 5; i++) { const u = (t * 1.8 + i * .2) % 1, x = cx - R + u * R * 2, y = cy - 60 - i * 26; Ln(k, x, y, x + 46, y + 10, 4, P[4], stg(t, 1, 1.4)); } };
}
function areaPedras(e) {
  const { R } = e, P = PL.ROCK || pl('ROCK'); e.dur = 2.6; e.rk = []; const n = 9;
  for (let i = 0; i < n; i++) { const a = rnd() * TAU, r = i === 0 ? 0 : Math.sqrt(rr(.1, 1)) * R, sz = ri(11, 18) * N;
    e.rk.push({ dx: cos(a) * r, dy: sin(a) * r * YR, sz, tl: i === 0 ? .5 : rr(.25, .9), fall: rr(.38, .5), H: rr(380, 520), fm: [formaPedra(sz, i), formaPedra(sz, i + 31), formaPedra(sz, i + 77)], pop: 0, lv: rr(1.1, 1.6) }); }
  e.up = (dt) => { const [cx, cy] = e.c(); for (const r of e.rk) if (!r.pop && e.t >= r.tl) { r.pop = 1; poeiraEm(cx + r.dx, cy + r.dy, 3, r.sz * 1.4); lascasEm(cx + r.dx, cy + r.dy, 3, [P[1], P[2], P[3]], 200); } };
  e.dr = (k, cam) => { const t = e.t;
    if (cam === 'chao') { const a = easeOut(clamp(t / .4, 0, 1)); if (t < .6) Rg(k, e.cx, e.cy, R * a, R * a * YR, N, '#2a1808', stg(t, .3, .6)); }
    for (const r of e.rk) { const x = e.cx + r.dx, y = e.cy + r.dy, age = t - (r.tl - r.fall), q = stg(t - r.tl, r.lv, r.lv + .6);
      if (cam === 'chao') { if (age > 0 && t < r.tl) { const u = clamp(age / r.fall, 0, 1); E(k, x, y, r.sz * (.2 + .55 * u), r.sz * (.1 + .27 * u), '#0e0804', 1); }
        if (t >= r.tl) E(k, x, y + 4, r.sz * .75, r.sz * .35, '#1a0e06', Math.max(1, stg(t - r.tl, r.lv - .2, r.lv + .8))); continue; }
      if (age < 0 || q >= 4) continue; const u = age / r.fall;
      if (t < r.tl) { if (cam !== 'frente') continue; desPedra(k, x, y - r.H * (1 - u * u) - r.sz * .4, r.fm[Math.floor(t * 14 + r.dx) % 3], P); }
      else { const v = clamp((t - r.tl) / .22, 0, 1), hop = sin(Math.PI * v) * 14; if (capa(x, y, r.sz * .4) !== cam) continue; desPedra(k, x, y - r.sz * .4 - hop, r.fm[0], P, q); } } };
}
// ---- v153 tornado que anda (Twister, Leaf Tornado): segue o projétil do motor
function mkTornado(p) {
  const g = p.g, lt = g.nome === 'Leaf Tornado', Pf = lt ? PL.GRASS : PL.DRAGON, f = p.dono, base = f ? f.raio * .6 : 20, hh = (f ? f.raio : 36) * 2.6 * 1.9;
  const e = { p, g, cams: ['chao', 'frente'], dur: 99, fim: null, x: p.x, y: p.y + base };
  e.up = (dt) => { if (e.fim == null && LREF && !LREF.proj.includes(p)) { e.fim = e.t; e.dur = e.t + .45; } if (e.fim == null) { e.x = p.x; e.y = p.y + base; }
    if (e.fim == null && rnd() < .6) deb(e.x + rr(-24, 24), e.y, rr(10, 40), rr(-60, 60), 0, rr(120, 320), N, Pf[3], .6, 600); };
  e.dr = (k, cam) => { const t = e.t, fade = e.fim == null ? 0 : stg(t - e.fim, 0, .45), gr = easeOut(clamp(t / .25, 0, 1));
    if (cam === 'chao') { E(k, e.x, e.y + 4, 34 * gr, 13 * gr, '#0e0804', 2); return; }
    const m = 18; for (let i = m - 1; i >= 0; i--) { const v = i / (m - 1), yy = e.y - v * hh * gr, rx = (10 + v * 42) * gr, off = sin(t * 12 + v * 5) * 9 * (.3 + v), c = i % 2 ? Pf[2] : Pf[3];
      E(k, e.x + off, yy, rx + N, rx * .3 + N, Pf[0], fade); E(k, e.x + off, yy, rx, rx * .3, c, fade); Rg(k, e.x + off, yy, rx * .85, rx * .26, N, Pf[4], fade, sin(t * 9 + i) * 2, sin(t * 9 + i) * 2 + 2.4); } };
  return add(e);
}

// ================================================================== API da camada ==================================================================
export const camada = registrar({
  cobre(g) { return !!g && (g.forma === 'cone' || g.forma === 'onda' || g.forma === 'pilares' || g.forma === 'si' || g.forma === 'area' || !!g.tornado); },
  evento(e, L) {
    LREF = L; { const gx = e.g || (e.p && e.p.g); if (tem(gx) && gx.forma !== 'pilares') return; }
    switch (e.tipo) {
      case 'golpe': if (e.g && e.g.forma === 'si') mkSi(e.f, e.g); else if (e.g && e.g.forma === 'pilares') ULT = { f: e.f, g: e.g }; break;
      case 'onda': if (e.g && this.cobre(e.g)) mkOnda(e); break;
      case 'cone': if (e.g && this.cobre(e.g)) mkCone(e); break;
      case 'pilar': mkPilar(e); break;
      case 'area': if (e.g) mkArea(e); break;
      case 'proj': if (e.p && e.p.g && e.p.g.tornado) mkTornado(e.p); break;
      case 'desviou': if (e.bloq) for (const x of FX) if (x.esc && x.f === e.f && x.fim == null) x.hitT = x.t; break;
    }
  },
  update(dt, L) {
    LREF = L; if (!dt) return;
    updPools(dt);
    for (let i = FX.length - 1; i >= 0; i--) { const e = FX[i]; e.t += dt; if (e.si && e.f && (e.f.fora || e.f.vivo === false)) { FX.splice(i, 1); continue; } if (e.up) e.up(dt); if (e.t >= e.dur) FX.splice(i, 1); }   // v148: aura some com quem saiu
  },
  desenhar(c, cam) {
    let any = cam === 'frente' && (PUF.length || DEB.length || ESP.length); if (!any) for (const e of FX) if (e.cams.includes(cam)) { any = true; break; }
    if (!any) return;
    const k = Pix.abrir(c);
    try { for (const e of FX) if (e.cams.includes(cam)) e.dr(k, cam); drwPools(k, cam); } finally { Pix.fechar(c, k); }
  },
  limpar() { FX.length = PUF.length = DEB.length = ESP.length = 0; ULT = null; },
});

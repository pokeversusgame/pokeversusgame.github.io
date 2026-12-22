// v164 TERA: cristal da Terastal, coroa enquanto ela dura, e as posturas de Counter / Mirror Coat. Tudo em blocos de pixel.
import {registrar} from './pxreg.js';
import {pal} from './fx.js';

const N = 3, TAU = Math.PI * 2, q = v => Math.round(v / N) * N, lim = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
export const TERA_D = 1.5, TERA_QUEBRA = 1;
let L0 = null, form = [], caco = [], volta = [], tempo = 0;
const cores = t => { const p = pal(t); return [p[2], p[1], p[0], '#FFFFFF']; };
const topo = f => f.y - (f.z || 0) - Math.max(f.raio * 1.6, f._hS || 0), pe = f => f.y - (f.z || 0);

function evento(e, L) { L0 = L; const f = e.f, meu = x => L.times.some(t => t.includes(x)); if (!meu(f)) return;
  if (e.tipo === 'tera' && f) form.push({f, t: 0, P: cores(e.t), quebrou: false});
  else if (e.tipo === 'rebate' && meu(e.alvo)) volta.push({a: f, b: e.alvo, t: 0, d: .4, P: cores(e.k === 'P' ? 'FIGHTING' : 'PSYCHIC')});
  else if (e.tipo === 'transforma' && f) solta(f, cores('PSYCHIC'), 22);
}
function solta(f, P, n) { const y0 = topo(f), h = pe(f) - y0; for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(110, 330); caco.push({x: f.x + Math.cos(a) * f.raio * .8, y: y0 + h * Math.random(), vx: Math.cos(a) * v, vy: Math.sin(a) * v * .5 - rnd(60, 200), t: 0, d: rnd(.45, .95), s: Math.random() < .4 ? 4 : 2, cor: P[i % 4]}); } }
function update(dt, L) {
  if (L !== L0) { limpar(); L0 = L; } tempo += dt;
  for (const o of form) { o.t += dt; if (o.t >= TERA_QUEBRA && !o.quebrou) { o.quebrou = true; solta(o.f, o.P, 34); } }
  form = form.filter(o => o.t < TERA_D);
  for (const o of volta) o.t += dt; volta = volta.filter(o => o.t < o.d);
  for (const o of caco) { o.t += dt; o.x += o.vx * dt; o.y += o.vy * dt; o.vy += 620 * dt; } caco = caco.filter(o => o.t < o.d);
}
// prisma facetado: sobe do chão, fecha em volta e quebra
function prisma(c, f, u, P) {
  const base = pe(f) + 9, H = Math.min(520, (pe(f) - topo(f)) * 1.28 + 24) || 0, W = Math.min(260, Math.max(f.raio * 1.5, H * .46)) || 0, h = H * u, n = Math.ceil(h / N);
  c.save(); for (let i = 0; i < n; i++) { const y = i * N, v = y / H, w = v < .14 ? W * (.62 + v * 2.7) : v < .66 ? W : W * (1 - (v - .66) / .34); if (w < 2) continue;
    const Y = q(base - y), a = q(f.x - w), b = q(f.x + w), m1 = q(f.x - w * .36), m2 = q(f.x + w * .3);
    c.globalAlpha = .5; c.fillStyle = P[0]; c.fillRect(a, Y, m1 - a, N); c.fillStyle = P[2]; c.fillRect(m1, Y, m2 - m1, N); c.fillStyle = P[1]; c.fillRect(m2, Y, b - m2, N);
    c.globalAlpha = .95; c.fillStyle = P[3]; c.fillRect(a, Y, N, N); c.fillRect(b - N, Y, N, N); c.fillStyle = P[2]; c.fillRect(m1, Y, N, N); c.fillRect(m2, Y, N, N); }
  c.restore();
}
const COROA = ['.....#.....', '....#2#....', '...#231#...', '.#.#231#.#.', '#2##231##2#', '#23#231#31#', '#231231231#', '.#2112112#.', '..#######..'];
function coroa(c, f, P) { const S = 4, x = q(f.x + (f._ax || 0)) - COROA[0].length * S / 2, y = q(topo(f) - 66 + Math.sin(tempo * 2.4) * 3);   // acima da barra de vida
  COROA.forEach((l, j) => [...l].forEach((k, i) => { if (k === '.') return; c.fillStyle = k === '#' ? '#1A1426' : k === '3' ? P[3] : k === '2' ? P[1] : P[0]; c.fillRect(x + i * S, y + j * S, S, S); })); }
function desenhar(c, cam) {
  const L = L0; if (!L) return; c.save();
  for (const f of L.f) { if (!f || !f.vivo || f.fora || f.sub || f.mergulho > 0) continue;
    if (f.tera && !form.some(o => o.f === f && !o.quebrou)) { const P = cores(f.tera);
      if (cam === 'chao') { c.globalAlpha = .75; const R = f.raio * 1.2; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + tempo * .6; c.fillStyle = P[1 + i % 2]; c.fillRect(q(f.x + Math.cos(a) * R), q(f.y + Math.sin(a) * R * .36), 6, 3); } }
      if (cam === 'frente' && f.hp > 0) { c.globalAlpha = 1; coroa(c, f, P); const y0 = topo(f), h = pe(f) - y0;
        for (let i = 0; i < 5; i++) { const u = (tempo * .7 + i * .2) % 1, r = Math.sin(i * 12.9 + Math.floor(tempo * .7 + i * .2) * 4.1), s = Math.sin(u * Math.PI) * 3 | 0; if (!s) continue; const x = q(f.x + r * f.raio), y = q(y0 + h * ((i * .37 + .1) % 1)); c.fillStyle = '#FFFFFF'; c.fillRect(x - s * N, y, (s * 2 + 1) * N, N); c.fillRect(x, y - s * N, N, (s * 2 + 1) * N); } } }
    if (f.rebate && L.t < f.rebate.ate && cam !== 'chao') { const P = cores(f.rebate.k === 'P' ? 'FIGHTING' : 'PSYCHIC'), y0 = topo(f), cy = (y0 + pe(f)) / 2, rx = f.raio * 1.35 + 12, ry = (pe(f) - y0) * .62 + 8;   // barreira girando em volta do corpo
      c.globalAlpha = .95; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU + tempo * 2.6, fr = Math.sin(a) > 0; if (fr !== (cam === 'frente')) continue; const x = q(f.x + Math.cos(a) * rx), y = q(cy + Math.sin(a) * ry * .34); c.fillStyle = P[i % 3]; c.fillRect(x - 4, y - q(ry * .5), 9, q(ry)); c.fillStyle = P[3]; c.fillRect(x - 4, y - q(ry * .5), 9, N); } } }
  if (cam === 'frente') {
    for (const o of form) { if (!o.quebrou) prisma(c, o.f, lim(o.t / .55, 0, 1), o.P); }
    for (const o of volta) { const u = o.t / o.d, x0 = o.a.x, y0 = (topo(o.a) + pe(o.a)) / 2, x1 = o.b.x, y1 = (topo(o.b) + pe(o.b)) / 2, n = lim(Math.round(Math.hypot(x1 - x0, y1 - y0) / 10), 4, 160); c.globalAlpha = 1 - u * u;
      for (let i = 0; i <= n; i++) { const v = i / n; if (v > u * 3) break; const s = 6 + Math.round(6 * (1 - u)), z = Math.sin(v * 22 - o.t * 40) * 9; c.fillStyle = o.P[i % 3]; c.fillRect(q(x0 + (x1 - x0) * v), q(y0 + (y1 - y0) * v + z) - s / 2, 10, s); c.fillStyle = '#FFFFFF'; c.fillRect(q(x0 + (x1 - x0) * v), q(y0 + (y1 - y0) * v), 10, N); } }
    for (const o of caco) { c.globalAlpha = 1 - o.t / o.d; c.fillStyle = o.cor; const s = o.s * N; c.fillRect(q(o.x) - s / 2, q(o.y) - N / 2, s, N); c.fillRect(q(o.x) - N / 2, q(o.y) - s / 2, N, s); } }
  c.restore();
}
function limpar() { form = []; caco = []; volta = []; }
export const camada = registrar({cobre() { return false; }, evento, update, desenhar, limpar});

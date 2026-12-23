// v164 TERA: cristal da Terastal, coroa enquanto ela dura, e as posturas de Counter / Mirror Coat. v175: em curvas lisas.
import {registrar} from './pxreg.js';
import {pal} from './fx.js';

const TAU = Math.PI * 2, lim = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const poli = (c, p, cor) => { c.fillStyle = cor; c.beginPath(); p.forEach((v, i) => i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1])); c.closePath(); c.fill(); };
const estrela = (c, x, y, r, cor, g = 0) => { const p = []; for (let i = 0; i < 8; i++) { const a = g + i * TAU / 8, d = i % 2 ? r * .24 : r; p.push([x + Math.cos(a) * d, y + Math.sin(a) * d]); } poli(c, p, cor); };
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
  const base = pe(f) + 9, H = Math.min(520, (pe(f) - topo(f)) * 1.28 + 24) || 0, W = Math.min(260, Math.max(f.raio * 1.5, H * .46)) || 0, h = H * u; if (h < 4) return;
  const larg = v => v < .14 ? W * (.62 + v * 2.7) : v < .66 ? W : W * (1 - (v - .66) / .34), vs = [0, .14, .66, 1].filter(v => v < u).concat(u), col = m => vs.map(v => [f.x + larg(v) * m, base - v * H]), a = col(-1), m1 = col(-.36), m2 = col(.3), b = col(1), face = (p, r, cor) => poli(c, [...p, ...r.slice().reverse()], cor);
  c.save(); c.globalAlpha = .5; face(a, m1, P[0]); face(m1, m2, P[2]); face(m2, b, P[1]); c.globalAlpha = .95; c.lineJoin = c.lineCap = 'round'; const risco = (p, cor, w) => { c.strokeStyle = cor; c.lineWidth = w; c.beginPath(); p.forEach((v, i) => i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1])); c.stroke(); };
  risco(m1, P[2], 2); risco(m2, P[2], 2); risco([...a, ...b.slice().reverse()], P[3], 3); c.restore();
}
function coroa(c, f, P) {   // coroa de cristal, acima da barra de vida
  const x = f.x + (f._ax || 0), y = topo(f) - 48 + Math.sin(tempo * 2.4) * 3; c.save(); c.translate(x, y); c.lineJoin = 'round'; const g = [[-15, 4, -.42, 13], [15, 4, .42, 13], [-8, 2, -.2, 17], [8, 2, .2, 17], [0, 1, 0, 24]];
  for (const [dx, dy, a, h] of g) { c.save(); c.translate(dx, dy); c.rotate(a); const w = h * .29, o = [[0, -h], [w, -h * .45], [w * .7, 5], [-w * .7, 5], [-w, -h * .45]]; c.strokeStyle = '#1A1426'; c.lineWidth = 5; c.beginPath(); o.forEach((v, i) => i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1])); c.closePath(); c.stroke(); poli(c, o, P[1]); poli(c, [[0, -h], [w, -h * .45], [w * .7, 5], [0, 5]], P[0]); poli(c, [[0, -h], [-w, -h * .45], [-w * .35, -h * .3]], P[3]); c.restore(); }
  c.fillStyle = '#1A1426'; c.beginPath(); c.roundRect(-20, 4, 40, 10, 5); c.fill(); c.fillStyle = P[1]; c.beginPath(); c.roundRect(-17.6, 6, 35.2, 5.6, 2.8); c.fill(); c.fillStyle = P[3]; c.globalAlpha *= .8; c.beginPath(); c.roundRect(-14, 6.8, 16, 1.8, .9); c.fill(); c.restore(); }
function desenhar(c, cam) {
  const L = L0; if (!L) return; c.save();
  for (const f of L.f) { if (!f || !f.vivo || f.fora || f.sub || f.mergulho > 0) continue;
    if (f.tera && !form.some(o => o.f === f && !o.quebrou)) { const P = cores(f.tera);
      if (cam === 'chao') { c.globalAlpha = .75; const R = f.raio * 1.2; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + tempo * .6; c.fillStyle = P[1 + i % 2]; c.beginPath(); c.ellipse(f.x + Math.cos(a) * R, f.y + Math.sin(a) * R * .36, 3.4, 1.7, 0, 0, 7); c.fill(); } }
      if (cam === 'frente' && f.hp > 0) { c.globalAlpha = 1; coroa(c, f, P); const y0 = topo(f), h = pe(f) - y0;
        for (let i = 0; i < 5; i++) { const u = (tempo * .7 + i * .2) % 1, r = Math.sin(i * 12.9 + Math.floor(tempo * .7 + i * .2) * 4.1), s = Math.sin(u * Math.PI) * 12; if (s < 1) continue; estrela(c, f.x + r * f.raio, y0 + h * ((i * .37 + .1) % 1), s, '#FFFFFF'); } } }
    if (f.rebate && L.t < f.rebate.ate && cam !== 'chao') { const P = cores(f.rebate.k === 'P' ? 'FIGHTING' : 'PSYCHIC'), y0 = topo(f), cy = (y0 + pe(f)) / 2, rx = f.raio * 1.35 + 12, ry = (pe(f) - y0) * .62 + 8;   // barreira girando em volta do corpo
      c.globalAlpha = .95; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU + tempo * 2.6, fr = Math.sin(a) > 0; if (fr !== (cam === 'frente')) continue; const x = f.x + Math.cos(a) * rx, y = cy + Math.sin(a) * ry * .34, w = 2 + 3.4 * Math.abs(Math.sin(a)); c.fillStyle = P[i % 3]; c.beginPath(); c.roundRect(x - w, y - ry * .5, w * 2, ry, w); c.fill(); c.fillStyle = P[3]; c.beginPath(); c.roundRect(x - w * .6, y - ry * .46, w * .7, ry * .4, w * .35); c.fill(); } } }
  if (cam === 'frente') {
    for (const o of form) { if (!o.quebrou) prisma(c, o.f, lim(o.t / .55, 0, 1), o.P); }
    for (const o of volta) { const u = o.t / o.d, x0 = o.a.x, y0 = (topo(o.a) + pe(o.a)) / 2, x1 = o.b.x, y1 = (topo(o.b) + pe(o.b)) / 2, n = 40, L = lim(u * 3, 0, 1); c.globalAlpha = 1 - u * u; c.lineCap = c.lineJoin = 'round';
      for (const [w, cor, k] of [[15 * (1 - u * .5), o.P[0], 1], [8 * (1 - u * .5), o.P[1], 1], [3.5, '#FFFFFF', 0]]) { c.strokeStyle = cor; c.lineWidth = w; c.beginPath(); for (let i = 0; i <= n; i++) { const v = i / n * L, z = Math.sin(v * 22 - o.t * 40) * 9 * k; i ? c.lineTo(x0 + (x1 - x0) * v, y0 + (y1 - y0) * v + z) : c.moveTo(x0, y0 + z); } c.stroke(); } }
    for (const o of caco) { c.globalAlpha = 1 - o.t / o.d; estrela(c, o.x, o.y, o.s * 2.1, o.cor, o.t * 5); } }
  c.restore();
}
function limpar() { form = []; caco = []; volta = []; }
export const camada = registrar({cobre() { return false; }, evento, update, desenhar, limpar});

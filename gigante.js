// v183 GIGANTAMAX (pedido dele 26/12/2026): o Pokémon cresce por um tempo. Aqui ficam a energia vermelha que sobe, a tempestade acima da cabeça,
// a onda no chão a cada golpe e os nomes dos golpes Max. As regras estão no motor (Luta.especial / fimGmax).
import {registrar} from './pxreg.js';
import {OPC} from './pxopc.js';
import {pal} from './fx.js';
import {G, tira} from './px_cena.js';
export const MAX = {NORMAL: 'Strike', FIRE: 'Flare', WATER: 'Geyser', GRASS: 'Overgrowth', ELECTRIC: 'Lightning', ICE: 'Hailstorm', FIGHTING: 'Knuckle', POISON: 'Ooze', GROUND: 'Quake', FLYING: 'Airstream', PSYCHIC: 'Mindstorm', BUG: 'Flutterby', ROCK: 'Rockfall', GHOST: 'Phantasm', DRAGON: 'Wyrmwind', DARK: 'Darkness', STEEL: 'Steelspike', FAIRY: 'Starfall'};
export const nomeMax = (f, g) => f && f.gmax && g && g.cat !== 'S' && MAX[g.t] ? 'Max ' + MAX[g.t] : g.nome;
export const CRESCE = 1.1;
const TAU = Math.PI * 2, V = ['#4A0420', '#B3123F', '#FF3F63', '#FF93A2', '#FFE3E4'], N = ['#3A0620', '#7E1238', '#C92C54', '#FF7088'];
let on = [], anel = [], T = 0, L0 = null;
const sai = v => 1 - (1 - v) ** 3, lim = v => Math.max(0, Math.min(1, v));
// tamanho do corpo: cresce (e encolhe) em degraus, como na série; nunca estica
export function tamanho(f, S) { const u = f._gig; if (u == null) return S; return Math.round(S * (1 + 1.35 * Math.floor(lim(u) * 4 + .01) / 4)); }
function evento(e, L) { L0 = L;
  if (e.tipo === 'gmax') { on = on.filter(o => o.f !== e.f); on.push({f: e.f, t: 0}); }
  else if (e.tipo === 'gmaxFim') { const o = on.find(o => o.f === e.f); if (o && o.fim == null) o.fim = 0; }
  else if (e.tipo === 'acerto' && e.f && e.f.gmax && e.g && e.alvo && !e.evento) { if (!anel.some(a => a.alvo === e.alvo && a.t < .3)) anel.push({alvo: e.alvo, x: e.alvo.x, y: e.alvo.y, t: 0, P: pal(e.g.t), R: e.alvo.raio}); } }
function update(dt, L) { if (L !== L0) { limpar(); L0 = L; } T += dt;
  for (const f of L.f) if (f && f.gmax && f.vivo && !on.some(o => o.f === f)) on.push({f, t: 9});   // aparelho convidado que perdeu o evento
  for (const o of on) { o.t += dt; if (!o.f.gmax && o.fim == null) o.fim = 0; if (o.fim != null) o.fim += dt; o.f._gig = o.fim != null ? 1 - o.fim / .5 : Math.max(0, (o.t - .25) / (CRESCE - .25)); }
  on = on.filter(o => { if (o.fim != null && o.fim >= .5) { o.f._gig = null; return false; } return true; });
  for (const a of anel) a.t += dt; anel = anel.filter(a => a.t < .7); }
// nuvem em anel, atrás e na frente da cabeça
function nuvem(k, o, frente) { const f = o.f, h = f._hS || 90, g = o.fim != null ? 1 - o.fim / .5 : lim((o.t - .5) / .8), R = Math.max(f.raio * 1.5, h * .5) * (.5 + .5 * g), y = f.y - (f.z || 0) - h * 1.02 - 38 - R * .18, n = 15; if (g <= 0) return;
  const bola = i => { const a = i / n * TAU + T * .5, sn = Math.sin(a); return sn >= 0 === frente ? [f.x + Math.cos(a) * R, y + sn * R * .26, R * (.23 + .09 * Math.sin(i * 2.7 + T * 1.4) + .05 * sn)] : null; };
  k.globalAlpha = .96 * g; for (const [c, dr, dy] of [[N[0], 4, 0], [N[1], 0, 0], [N[2], -.2, -.2], [N[3], -.62, -.42]]) for (let i = 0; i < n; i++) { const b = bola(i); if (b) G.disco(k, b[0] + (dr < 0 ? dy * b[2] * .5 : 0), b[1] + dy * b[2], dr > 0 ? b[2] + dr : b[2] * (1 + dr), c); }
  if (frente && !OPC.calmo) { const q = Math.floor(T * 2.2), a = (q * 2.39) % TAU, fr = T * 2.2 - q; if (fr < .4) { const x = f.x + Math.cos(a) * R, y0 = y + Math.abs(Math.sin(a)) * R * .3, L = []; for (let i = 0; i <= 5; i++) L.push([x + (i % 2 ? 9 : -9) * (i ? 1 : 0), y0 + i * h * .07]); k.globalAlpha = 1 - fr / .4; tira(k, L, () => 5, [[N[0], 1, 1, 2.5], [V[3], 1]]); } } }
function coluna(k, o) { const f = o.f, u = o.t / 1.5; if (u >= 1 || o.fim != null) return; const h = (f._hS || 90) * 1.5, a = u < .15 ? u / .15 : 1 - lim((u - .6) / .4); k.globalAlpha = a;   // espirais de energia que sobem pelo corpo
  for (let j = 0; j < 3; j++) { const L = []; for (let i = 0; i <= 26; i++) { const v = i / 26 * sai(lim(u * 2.4)), w = j / 3 * TAU + v * 8 - T * 7; L.push([f.x + Math.cos(w) * f.raio * (1.55 - v * .5), f.y + Math.sin(w) * f.raio * .45 - v * h]); } tira(k, L, q => f.raio * .24 * Math.sin(Math.PI * Math.min(1, q + .12)), [[V[0], 1, 1, 3], [V[2], 1], [V[4], .4]]); } }
function desenhar(k, cam) { if (!L0) return; k.save();
  if (cam === 'chao') { for (const o of on) { const f = o.f, g = o.fim != null ? 1 - o.fim / .5 : lim(o.t / .6), R = f.raio * 1.9 * g; if (f.fora || g <= 0) continue; k.globalAlpha = .55 * g; for (let i = 0; i < 3; i++) { const v = (T * .55 + i / 3) % 1, L = []; for (let j = 0; j <= 36; j++) { const a = j / 36 * TAU, r = R * (.7 + v * .7) * (1 + .04 * Math.sin(a * 7 + T * 5)); L.push([f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * .42]); } k.globalAlpha = .7 * g * (1 - v); tira(k, L, () => 7 * (1 - v) + 1, [[V[1], 1], [V[3], .45]]); } }
    for (const a of anel) { const u = a.t / .7, r = a.R * (1 + 4.6 * sai(u)), L = []; for (let j = 0; j <= 40; j++) { const w = j / 40 * TAU, z = r * (1 + .05 * Math.sin(w * 9)); L.push([a.x + Math.cos(w) * z, a.y + Math.sin(w) * z * .45]); } k.globalAlpha = 1 - u; tira(k, L, () => a.R * .55 * (1 - u) + 2, [[a.P[0], 1, 1, 3], [a.P[1], 1], [a.P[3] || '#fff', .4]]); } }
  else for (const o of on) { if (o.f.fora || o.f.sub || o.f.mergulho > 0) continue; nuvem(k, o, cam === 'frente'); if (cam === 'frente') coluna(k, o); k.globalAlpha = 1; }
  k.restore(); }
function limpar() { for (const o of on) o.f._gig = null; on = []; anel = []; }
export const camada = registrar({cobre() { return false; }, evento, update, desenhar, limpar});

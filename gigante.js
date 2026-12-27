// v183 GIGANTAMAX (pedido dele 26/12/2026): o Pokémon cresce por um tempo. As regras estão no motor (Luta.especial / fimGmax).
// v190 (pedido dele 27/12/2026, "gigantamax ... bem melhores que o nosso"): maior, em câmera lenta fora do online, dentro de um pilar de luz que nasce do chão,
// três empurrões de crescimento, o baque no piso, céu fechado enquanto dura, contorno aceso, passos que tremem. Só desenho.
import {registrar} from './pxreg.js';
import {OPC} from './pxopc.js';
import {G, tira} from './px_cena.js';
import {peca, contornoDe, K as KL} from './liso.js';
import {quadro} from './sprites.js';
import {brilho, acende, escurece, penumbra} from './luz.js';
import {ondaTorta} from './onda.js';
import * as PA from './pancada.js';
export const MAX = {NORMAL: 'Strike', FIRE: 'Flare', WATER: 'Geyser', GRASS: 'Overgrowth', ELECTRIC: 'Lightning', ICE: 'Hailstorm', FIGHTING: 'Knuckle', POISON: 'Ooze', GROUND: 'Quake', FLYING: 'Airstream', PSYCHIC: 'Mindstorm', BUG: 'Flutterby', ROCK: 'Rockfall', GHOST: 'Phantasm', DRAGON: 'Wyrmwind', DARK: 'Darkness', STEEL: 'Steelspike', FAIRY: 'Starfall'};
export const nomeMax = (f, g) => f && f.gmax && g && g.cat !== 'S' && MAX[g.t] ? 'Max ' + MAX[g.t] : g.nome;
export const CRESCE = 1.15;
const TAU = Math.PI * 2, V = ['#4A0420', '#B3123F', '#FF3F63', '#FF93A2', '#FFE3E4'];
let on = [], anel = [], T = 0, L0 = null;
const sai = v => 1 - (1 - v) ** 3, lim = v => Math.max(0, Math.min(1, v)), suave = v => v * v * (3 - 2 * v), hs = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + 17.3) * 43758.5453; return v - Math.floor(v); };
// quanto cresce: todos chegam a uma altura parecida (uns 330 pontos do campo), nunca menos que o dobro nem mais que o triplo. Nunca estica
function vezes(f, S, sp) { if (f._gV) return f._gV; const h = f._hS && !(f._gig > 0) ? f._hS : sp ? sp.meta.Idle.ay * S * .8 : 95; return f._gV = Math.max(2.1, Math.min(3.1, 330 / Math.max(60, h))); }
const degrau = u => { const n = 3, i = Math.min(n - 1, Math.floor(u * n)), q = u * n - i; return (i + suave(lim(q * 1.7))) / n; };   // três empurrões, cada um com uma parada
export function tamanho(f, S, sp) { const u = f._gig; if (u == null) { f._gV = 0; return S; } return S * (1 + (vezes(f, S, sp) - 1) * degrau(lim(u))); }
export const sobe = f => 58 + Math.min(90, (f._hS || 200) * .26);
function evento(e, L) { L0 = L;
  if (e.tipo === 'gmax') { on = on.filter(o => o.f !== e.f); on.push({f: e.f, t: 0, n: 0, pd: 0}); escurece(.42, CRESCE + .5); }
  else if (e.tipo === 'gmaxFim') { const o = on.find(o => o.f === e.f); if (o && o.fim == null) o.fim = 0; }
  else if (e.tipo === 'acerto' && e.f && e.f.gmax && e.g && e.alvo && !e.evento) { if (!anel.some(a => a.alvo === e.alvo && a.t < .3)) { anel.push({alvo: e.alvo, x: e.alvo.x, y: e.alvo.y, t: 0, P: PA.pal(e.g.t), R: e.alvo.raio}); PA.muralha(e.alvo.x, e.alvo.y, e.alvo.raio * 3.4, e.g.t, 1.35); } } }
function update(dt, L) { if (L !== L0) { limpar(); L0 = L; } T += dt;
  for (const o of on) { const f = o.f; o.t += dt; if (!f.gmax && o.fim == null) o.fim = 0; if (o.fim != null) o.fim += dt; f._gig = o.fim != null ? 1 - o.fim / .7 : Math.max(0, (o.t - .25) / (CRESCE - .25)); if (f._gig <= 0 && o.fim == null) f._gig = 1e-4;
    if (o.fim == null) { const u = lim((o.t - .25) / (CRESCE - .25)), n = o.t < .25 ? 0 : 1 + Math.min(2, Math.floor(u * 3)); if (n > o.n) { o.n = n; anel.push({x: f.x, y: f.y, t: 0, P: V, R: f.raio * (.6 + n * .25)}); PA.sacode(0, 1, 4 + n * 3); }
      if (o.t >= CRESCE && !o.pronto) { o.pronto = 1; PA.muralha(f.x, f.y, f.raio * 2.3, 'DRAGON', 1.5, V[2]); PA.sacode(0, 1, 20); anel.push({x: f.x, y: f.y, t: 0, P: V, R: f.raio * 1.7}); acende(f.x, f.y, 760, 'FIGHTING', 1.3, 1.1); }
      if (o.pronto && f.vivo) penumbra(.2);   // a arena fica na penumbra enquanto dura (usa a camada de luz que já existe)
      // passos de gigante: o chão responde a cada passada
      if (o.pronto && f.vivo) { o.pd += Math.hypot(f.vx || 0, f.vy || 0) * dt; if (o.pd > f.raio * 2.1) { o.pd = 0; o.pe = !o.pe; PA.sacode(0, 1, 6); PA.pisada(f.x + (o.pe ? 1 : -1) * f.raio * .5, f.y, f.raio); } } } }
  on = on.filter(o => { if (o.fim != null && o.fim >= .7) { o.f._gig = null; o.f._gV = 0; return false; } return true; });
  for (const a of anel) a.t += dt; anel = anel.filter(a => a.t < .8); }
// fora do online o crescimento anda pela metade da velocidade: dá tempo de ver
export const lenta = L => { const o = L && !L.rede && !L.previa && !OPC.curto && on.find(o => o.fim == null && o.t < CRESCE + .12); return o ? .52 : 1; };
export function foco(L, F, pe) { const o = on.find(o => o.fim == null && o.t < CRESCE + .3); if (!o || OPC.curto || L.dupla) return null; const f = o.f, H = Math.max(300, (f._hS || 90) * 1.35), z = Math.min(pe ? 1.35 : 1.15, (F.y1 - F.y0) * .8 / H); return {z, x: f.x, y: f.y - H * .42}; }
// durante o crescimento o corpo é uma silhueta clara; a cor volta depois do baque
export function brilhoCorpo(f) { const o = on.find(o => o.f === f); if (!o) return null; const a = o.fim != null ? .75 * (1 - o.fim / .7) : o.t < CRESCE ? .9 * lim(o.t / .3) : .9 * (1 - lim((o.t - CRESCE) / .4)); return a > .02 ? `rgba(255,${o.fim != null ? 120 : 190},${o.fim != null ? 140 : 200},${(OPC.calmo ? a * .5 : a).toFixed(3)})` : null; }
// contorno aceso: a mesma figura pintada uma vez e carimbada em volta
const AC = new WeakMap();
export function aro(c, f, sp, nome, dir, t, x, y, S, loop, alfa) { const a = sp.meta[nome]; if (!a || !sp.im[nome] || alfa < .1) return; const q = quadro(sp, nome, t, loop), row = Math.min(dir, a.dirs - 1), p = contornoDe(sp.im[nome], q * a.fw, row * a.fh, a.fw, a.fh, KL, .36); if (!p) return;
  const e = S / KL, m = Math.ceil(16 / e) + 1, lw = p.width + m * 2, lh = p.height + m * 2, ch = [nome, q, row, Math.round(S * 2), p.width].join(); let o = AC.get(f); if (!o) AC.set(f, o = {cv: document.createElement('canvas'), ch: ''});
  if (o.ch !== ch) { o.ch = ch; const cv = o.cv, z = .5; if (cv.width !== Math.ceil(lw * z) || cv.height !== Math.ceil(lh * z)) { cv.width = Math.ceil(lw * z); cv.height = Math.ceil(lh * z); } const k = cv.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, cv.width, cv.height); k.scale(cv.width / lw, cv.height / lh); for (const [r, al, n] of [[14, .14, 8], [6, .8, 8]]) { k.globalAlpha = al; for (let i = 0; i < n; i++) { const w = i / n * TAU; k.drawImage(p, m + Math.cos(w) * r / e, m + Math.sin(w) * r / e); } } k.globalAlpha = 1; k.globalCompositeOperation = 'source-in'; k.fillStyle = V[2]; k.fillRect(0, 0, lw, lh); }
  c.save(); c.globalAlpha = alfa * lim(f._gig * 2) * (.82 + .18 * Math.sin(T * 3)); c.drawImage(o.cv, x - a.ax * S - (p._f + m) * e, y - a.ay * S - (p._f + m) * e, lw * e, lh * e); c.restore(); }

// ---- nuvens: três figuras pintadas uma vez só (base escura, barriga acesa, topo com luz) ----
let NV = null;
function nuvens() { if (NV) return NV; NV = [0, 1, 2].map(s => { const k = document.createElement('canvas'); k.width = 300; k.height = 130; const x = k.getContext('2d'), B = []; for (let i = 0; i < 17; i++) { const u = i / 16 * 2 - 1, r = (18 + 24 * (1 - u * u)) * (.75 + .5 * hs(i, s)); B.push([150 + u * 108, 76 - (1 - u * u) * 22 * hs(i + 9, s) + 4 * Math.sin(i), r]); }
  const passa = (dx, dy, m, cor) => { x.fillStyle = cor; for (const [a, b, r] of B) { x.beginPath(); x.ellipse(a + dx * r, b + dy * r, r * m, r * m * .8, 0, 0, TAU); x.fill(); } };
  passa(0, 0, 1.12, '#1A0310'); passa(0, 0, 1, '#3E0A24'); passa(-.1, -.18, .8, '#5F1130'); passa(-.2, -.34, .52, '#8A1D40'); passa(-.26, -.5, .26, '#B53A58');
  x.globalCompositeOperation = 'source-atop'; const g = x.createLinearGradient(0, 78, 0, 118); g.addColorStop(0, 'rgba(255,70,90,0)'); g.addColorStop(1, 'rgba(255,70,96,.38)'); x.fillStyle = g; x.fillRect(0, 70, 300, 60); return k; }); return NV; }
function raio(k, x, y0, y1, sd, w, al) { const L = [], n = 7; for (let i = 0; i <= n; i++) L.push([x + (i ? (hs(i, sd) - .5) * w * 9 : 0), y0 + (y1 - y0) * i / n]); k.globalAlpha = al; tira(k, L, q => w * (1.1 - q * .7), [[V[1], 1, 1, 3], [V[4], 1]]); }
function coroa(k, o, frente) { const f = o.f, h = f._hS || 200, g = o.fim != null ? 1 - o.fim / .7 : lim((o.t - CRESCE) / .5); if (g <= 0) return; const N = nuvens(), R = Math.max(f.raio * 1.5, h * .56), y = f.y - (f.z || 0) - h * 1.02 - 26, n = 7;
  for (let i = 0; i < n; i++) { const a = i / n * TAU + T * .32, sn = Math.sin(a); if (sn >= 0 !== frente) continue; const w = R * (1.2 + .35 * hs(i, 4)) * (1 + .14 * sn), X = f.x + Math.cos(a) * R * 1.05, Y = y + sn * R * .24 + Math.sin(T * 1.3 + i) * 4; k.globalAlpha = g; k.drawImage(N[i % 3], X - w / 2, Y - w * .22, w, w * .433); }
  if (frente && !OPC.calmo) { const c = Math.floor(T / 1.4), u = T / 1.4 - c; if (u < .22) raio(k, f.x + (hs(c, 1) - .5) * R * 1.7, y + 10, y + h * .55, c, 7, g * (1 - u / .22)); } }
// pilar de luz do crescimento: faixas verticais que sobem, com a base presa no chão
function pilar(k, o, frente) { const f = o.f; if (o.fim != null || o.t > CRESCE + .35) return; const u = o.t / CRESCE, ab = suave(lim((o.t - .1) / .3)) * (1 - lim((o.t - CRESCE) / .3)), h = Math.max(360, (f._hS || 90) * 1.9), R = f.raio * (1.15 + .5 * u) * (o.t > CRESCE ? 1 + (o.t - CRESCE) * 3 : 1); if (ab <= 0) return;
  if (!frente) { k.save(); k.globalCompositeOperation = 'lighter'; for (const [w, c, a] of [[1.5, '255,40,90', .4], [1.05, '255,90,120', .5], [.62, '255,200,205', .55]]) { const W = R * w * ab, g = k.createLinearGradient(0, f.y, 0, f.y - h); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(.55, `rgba(${c},${a * .6})`); g.addColorStop(1, `rgba(${c},0)`); k.globalAlpha = OPC.calmo ? .5 : 1; k.fillStyle = g; k.beginPath(); k.moveTo(f.x - W, f.y); k.ellipse(f.x, f.y, W, W * .42, 0, Math.PI, 0, true); k.lineTo(f.x + W * 1.12, f.y - h); k.lineTo(f.x - W * 1.12, f.y - h); k.closePath(); k.fill(); } k.restore(); }
  // lascas de energia subindo em volta: metade atrás, metade na frente
  for (let i = 0; i < 18; i++) { const a = hs(i, 2) * TAU, sn = Math.sin(a); if (sn >= 0 !== frente) continue; const v = (o.t * (.9 + hs(i, 5)) + hs(i, 3)) % 1, x = f.x + Math.cos(a) * R * (1.05 + .5 * hs(i, 7)), y = f.y + sn * R * .42 - v * h * .8, l = 26 + 46 * hs(i, 8), w = 3 + 5 * hs(i, 6); k.globalAlpha = ab * Math.sin(Math.PI * v); k.fillStyle = V[1]; k.beginPath(); k.moveTo(x, y - l - 5); k.lineTo(x + w + 2, y); k.lineTo(x, y + l * .5 + 4); k.lineTo(x - w - 2, y); k.fill(); k.fillStyle = i % 3 ? V[3] : V[4]; k.beginPath(); k.moveTo(x, y - l); k.lineTo(x + w * .6, y); k.lineTo(x, y + l * .4); k.lineTo(x - w * .6, y); k.fill(); } }
function brasas(k, o) { const f = o.f, g = o.fim != null ? 1 - o.fim / .7 : lim((o.t - CRESCE) / .6); if (g <= 0) return; const h = f._hS || 200; for (let i = 0; i < (OPC.calmo ? 6 : 13); i++) { const v = (T * (.22 + .2 * hs(i, 1)) + hs(i, 2)) % 1, x = f.x + (hs(i, 3) * 2 - 1) * f.raio * 1.6 + Math.sin(T * 1.7 + i * 2) * 10, y = f.y - v * h * .95, r = (3.4 + 3.5 * hs(i, 4)) * (1 - v * .6); k.globalAlpha = g * Math.sin(Math.PI * v) * .95; G.disco(k, x, y, r + 1.8, V[1]); G.disco(k, x, y, r, V[3]); } }
function desenhar(k, cam) { if (!L0 || !on.length && !anel.length) return; k.save();
  if (cam === 'chao') { for (const o of on) { const f = o.f; if (f.fora) continue; const g = o.fim != null ? 1 - o.fim / .7 : lim(o.t / .4), R = f.raio * (o.fim == null && o.t < CRESCE ? 1.6 + o.t * 1.6 : 3.1 + .15 * Math.sin(T * 2.2)); k.save(); k.globalCompositeOperation = 'lighter'; k.globalAlpha = .62 * g; k.drawImage(brilho(255, 44, 88), f.x - R * 1.25, f.y - R * .6, R * 2.5, R * 1.2); k.restore();
      if (o.fim == null && o.t < CRESCE) for (let i = 0; i < 11; i++) { const v = (o.t * 1.5 + hs(i, 4)) % 1, a = i / 11 * TAU + hs(i, 1), r1 = f.raio * (4.6 * (1 - v) + .7), r2 = r1 + f.raio * .9 * (1 - v); k.globalAlpha = Math.sin(Math.PI * v) * .9; tira(k, [[f.x + Math.cos(a) * r2, f.y + Math.sin(a) * r2 * .45], [f.x + Math.cos(a + .08) * (r1 + r2) / 2, f.y + Math.sin(a + .08) * (r1 + r2) * .225], [f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1 * .45]], q => 2 + 6 * q, [[V[1], 1, 1, 2.5], [V[3], 1]]); }   // a força vem do chão, de fora para dentro
      else for (let i = 0; i < 2; i++) { const v = (T * .4 + i / 2) % 1, L = [], r0 = f.raio * (1.3 + v * 1.7); for (let j = 0; j <= 36; j++) { const a = j / 36 * TAU, r = r0 * (1 + .05 * Math.sin(a * 7 + T * 3)); L.push([f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * .42]); } k.globalAlpha = .7 * g * (1 - v) * Math.min(1, v * 6); tira(k, L, () => 7 * (1 - v) + 1.5, [[V[1], 1], [V[3], .4]]); } }
    for (const a of anel) { const u = a.t / .8, r = a.R * (1 + 4.4 * sai(u)); k.globalAlpha = (1 - u) * .85; ondaTorta(k, a.x, a.y, r, r * .46, a.R * .42 * (1 - u) + 2, [a.P[0], a.P[2], a.P[4]], a.x % 7); } }
  else if (cam === 'atras' || cam === 'frente') for (const o of on) { if (o.f.fora || o.f.sub || o.f.mergulho > 0) continue; const fr = cam === 'frente'; coroa(k, o, fr); pilar(k, o, fr); if (fr) brasas(k, o); k.globalAlpha = 1; }
  k.restore(); }
// o céu é pintado uma vez em duas faixas que emendam; no quadro são só dois carimbos (leve no iPhone)
let FX2 = null;
function faixas(w) { if (FX2 && FX2.w === w) return FX2; const N = nuvens(); FX2 = [[[0, .6, 34, 1.15], [1, .85, 6, .95]], [[2, 1, -34, 1.1]]].map(C => { const vao = w * 1.5, alt = w * .52, pe = alt * .72, r = .6, cv = document.createElement('canvas'); cv.width = Math.round(vao * r); cv.height = Math.round(alt * r); const k = cv.getContext('2d'); k.scale(cv.width / vao, cv.height / alt);
    for (const [fi, al, dy, e] of C) { const s = w * e, n = 3; k.globalAlpha = al; for (let i = -2; i < n + 1; i++) { const m = (i + n) % n, x = i * vao / n + fi * 40, y = pe - s * .36 + dy + (hs(m, fi + 3) - .5) * 44; k.drawImage(N[(m * 2 + fi) % 3], x, y, s, s * (.36 + .1 * hs(m, fi))); } } return {cv, vao, alt, pe}; }); FX2.w = w; return FX2; }
// céu fechado no alto da tela enquanto houver um gigante (fica atrás do placar)
export function teto(c, W, H, F) { let g = 0; for (const o of on) if (!o.f.fora) g = Math.max(g, o.fim != null ? 1 - o.fim / .7 : lim((o.t - .35) / .8)); if (g <= 0) return; const N = nuvens(), alto = W < 1000 ? F.y0 + 60 : 82; c.save(); const hq = alto * 1.25, q = c.createLinearGradient(0, 0, 0, hq); q.addColorStop(0, 'rgba(48,4,22,.88)'); q.addColorStop(1, 'rgba(58,4,36,0)'); c.globalAlpha = g; c.fillStyle = q; c.fillRect(0, 0, W, hq);
  const w = W < 1000 ? 620 : 760, F2 = faixas(w), s1 = Math.sin(T * .6) * 5; for (const [n, v] of [[0, 6], [1, 14]]) { const b = F2[n], X = -((T * v) % b.vao), Y = alto - b.pe - (1 - g) * 190 + (n ? s1 : -s1); for (let x = X; x < W; x += b.vao) c.drawImage(b.cv, 0, 0, b.cv.width, b.cv.height, x, Y, b.vao, b.alt); }
  c.globalAlpha = 1; if (!OPC.calmo) { const k = Math.floor(T / 2.3), u = T / 2.3 - k; if (u < .16) raio(c, W * (.1 + .8 * hs(k, 5)), alto * .8, alto * .8 + 190, k + 40, 9, g * (1 - u / .16)); } c.restore(); }
function limpar() { for (const o of on) { o.f._gig = null; o.f._gV = 0; } on = []; anel = []; }
export const camada = registrar({cobre() { return false; }, evento, update, desenhar, limpar});

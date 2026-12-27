// luz.js — v176: luz da cena (só desenho; nada aqui mexe nas regras).
// Cada golpe acende o chão e quem está perto, enquanto o resto do campo escurece um pouco; cada arena tem o próprio tom, sol e bordas escuras.
// O escuro é uma folha bem pequena (160 pontos de largura) esticada por cima do campo: custa quase nada e as luzes são furos nela.
import {OPC} from './pxopc.js';
import {marcasQuentes} from './impacto.js';
const TAU = Math.PI * 2, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
// cor da luz de cada tipo e quanto ela brilha (pedra e terra quase não brilham; fogo e raio brilham muito)
export const LUZ = {FIRE: [255, 132, 44, 1.1], WATER: [84, 164, 255, .8], ELECTRIC: [255, 214, 92, 1.15], GRASS: [140, 245, 96, .7], ICE: [150, 226, 255, .85], PSYCHIC: [255, 104, 200, .9], DRAGON: [136, 108, 255, 1], FAIRY: [255, 156, 230, .85],
  POISON: [190, 88, 250, .75], GHOST: [142, 96, 255, .8], DARK: [178, 56, 120, .6], NORMAL: [255, 236, 200, .55], FLYING: [200, 228, 255, .6], ROCK: [255, 206, 140, .45], GROUND: [255, 190, 110, .5], BUG: [206, 250, 96, .65], FIGHTING: [255, 158, 78, .75], STEEL: [206, 226, 255, .8]};
// tom de cada arena: v = véu geral, s = sol (canto de cima), b = bordas; os quatro números são vermelho, verde, azul e força. n = sombras de nuvem
const TOM = {forest: {v: [14, 36, 58, .13], s: [255, 236, 160, .2], b: [6, 20, 30, .56], n: 1}, meadow: {v: [30, 50, 80, .06], s: [255, 240, 180, .16], b: [16, 38, 58, .42], n: 1}, caldera: {v: [36, 8, 34, .18], s: [255, 110, 40, .1], b: [16, 2, 10, .6]},
  quarry: {v: [40, 14, 26, .11], s: [255, 216, 150, .16], b: [44, 16, 20, .5], n: 1}, tidepool: {v: [16, 54, 110, .08], s: [255, 242, 200, .16], b: [6, 32, 74, .46], n: 1}, swamp: {v: [18, 14, 62, .13], s: [150, 255, 176, .09], b: [6, 4, 28, .5]},
  glacier: {v: [24, 54, 124, .13], s: [255, 244, 224, .15], b: [14, 32, 84, .5], n: 1}, powerplant: {v: [16, 20, 52, .18], s: [255, 226, 150, .09], b: [6, 6, 26, .56]}, gym: {v: [40, 18, 24, .08], s: [255, 236, 200, .16], b: [26, 10, 12, .5]},
  desert: {v: [72, 24, 52, .15], s: [255, 220, 150, .14], b: [70, 26, 28, .54], n: 1}, ruins: {v: [26, 26, 84, .17], s: [150, 190, 255, .11], b: [10, 10, 42, .56]}, sky: {v: [50, 74, 160, .06], s: [255, 236, 200, .18], b: [34, 54, 130, .4], n: 1},
  crystal: {v: [36, 12, 84, .16], s: [140, 230, 255, .1], b: [16, 4, 48, .58]}, moon: {v: [12, 16, 52, .14], s: [220, 230, 255, .1], b: [2, 4, 24, .6]}, ship: {v: [14, 44, 90, .12], s: [255, 234, 184, .15], b: [6, 22, 56, .52], n: 1}, stadium: {v: [58, 30, 34, .1], s: [255, 240, 208, .16], b: [26, 12, 24, .52]}};

// luzes fixas de cada arena, em fração do mapa: [x, y, raio, vermelho, verde, azul, força, tremula]. Clareiam o véu e pintam o chão
const Q_ = [255, 226, 168], CI = [96, 226, 255], RO = [206, 120, 255], LV = [255, 122, 32];
const FIXAS = {caldera: [[.5, .1, 430, ...LV, .6, 1], [.51, .33, 380, ...LV, .55, 1], [.48, .55, 400, ...LV, .55, 1], [.54, .84, 430, ...LV, .6, 1], [.15, .18, 430, ...LV, .6, 1], [.87, .78, 430, ...LV, .6, 1]],
  crystal: [[.04, .3, 420, ...CI, .5, 0], [.03, .5, 360, ...RO, .45, 0], [.18, .2, 340, ...RO, .32, 0], [.55, .22, 380, ...CI, .32, 0], [.8, .22, 340, ...RO, .32, 0], [.28, .5, 360, ...RO, .3, 0], [.5, .5, 400, ...CI, .3, 0], [.75, .5, 380, ...CI, .3, 0], [.97, .42, 400, ...RO, .5, 0], [.2, .75, 380, ...CI, .32, 0], [.54, .74, 340, ...CI, .3, 0], [.8, .74, 340, ...RO, .32, 0], [.4, .92, 420, ...RO, .45, 0], [.92, .9, 420, ...CI, .45, 0]],
  ruins: [[.5, .49, 640, 110, 190, 255, .42, 0], [.05, .2, 340, 255, 186, 96, .5, 1], [.95, .2, 340, 255, 186, 96, .5, 1], [.04, .56, 360, 255, 186, 96, .5, 1], [.95, .52, 360, 255, 186, 96, .5, 1], [.13, .9, 340, 255, 186, 96, .5, 1], [.62, .92, 340, 255, 186, 96, .45, 1]],
  stadium: [[.27, .28, 560, ...Q_, .5, 0], [.73, .28, 560, ...Q_, .5, 0], [.27, .74, 560, ...Q_, .5, 0], [.73, .74, 560, ...Q_, .5, 0]], gym: [[.2, .36, 460, ...Q_, .42, 0], [.5, .34, 460, ...Q_, .42, 0], [.8, .36, 460, ...Q_, .42, 0], [.32, .76, 460, ...Q_, .42, 0], [.68, .76, 460, ...Q_, .42, 0]],
  powerplant: [[.37, .19, 380, 255, 214, 70, .55, 0], [.63, .19, 380, 255, 214, 70, .55, 0], [.37, .73, 380, 255, 214, 70, .55, 0], [.63, .73, 380, 255, 214, 70, .55, 0], [.5, .48, 420, 255, 226, 120, .34, 0], [.02, .4, 300, 110, 255, 150, .5, 0], [.98, .4, 300, 110, 255, 150, .5, 0]],
  swamp: [[.49, .06, 520, ...RO, .6, 0], [.48, .93, 520, ...RO, .6, 0], [.3, .5, 380, 170, 255, 140, .26, 0], [.7, .48, 380, 170, 255, 140, .26, 0]], quarry: [[.1, .42, 340, ...Q_, .5, 0], [.28, .4, 380, ...Q_, .5, 0], [.71, .41, 380, ...Q_, .5, 0], [.92, .42, 340, ...Q_, .5, 0], [.13, .84, 380, ...Q_, .5, 0], [.87, .84, 380, ...Q_, .5, 0]],
  ship: [[.31, .27, 400, ...Q_, .45, 1], [.69, .27, 400, ...Q_, .45, 1], [.5, .56, 420, ...Q_, .36, 1], [.32, .74, 380, ...Q_, .42, 1], [.68, .74, 380, ...Q_, .42, 1]], moon: [[.05, .1, 380, 190, 200, 255, .5, 0], [.9, .13, 400, 255, 220, 150, .5, 0], [.56, .88, 380, 190, 200, 255, .45, 0], [.5, .4, 640, 200, 214, 255, .26, 0]],
  glacier: [[.5, .48, 860, 190, 236, 255, .26, 0], [.27, .87, 360, 130, 214, 255, .4, 0], [.42, .9, 340, 130, 214, 255, .4, 0]], tidepool: [[.5, .16, 560, 110, 240, 255, .3, 0], [.5, .82, 560, 110, 240, 255, .3, 0]], sky: [[.5, .48, 620, 255, 230, 160, .3, 0]]};
// feixes de luz que descem entre as copas, as janelas ou as nuvens: [x, largura, comprimento, força, atraso]; cor de cada arena
const FEIXES = {forest: {c: [255, 244, 176], a: .3, l: [[.12, 190, 900], [.27, 120, 1050], [.46, 230, 900], [.7, 160, 1000], [.88, 210, 900]]}, ruins: {c: [150, 196, 255], a: .24, l: [[.2, 200, 1050], [.52, 260, 1150], [.82, 190, 1000]]}, gym: {c: [255, 240, 204], a: .2, l: [[.14, 220, 900], [.38, 220, 950], [.62, 220, 950], [.86, 220, 900]]},
  ship: {c: [255, 236, 186], a: .24, l: [[.22, 200, 950], [.5, 260, 1050], [.8, 200, 950]]}, meadow: {c: [255, 246, 200], a: .17, l: [[.2, 260, 1000], [.62, 320, 1100]]}, sky: {c: [255, 246, 214], a: .16, l: [[.18, 260, 1100], [.5, 320, 1200], [.84, 260, 1100]]}, tidepool: {c: [255, 246, 210], a: .16, l: [[.16, 260, 1000], [.8, 300, 1100]]}, crystal: {c: [150, 224, 255], a: .22, l: [[.3, 170, 950], [.68, 200, 1050]]}};
let fxs = [], fei = null, feiK = null;
function feixe(C) { const k = tela(64, 128), x = k.getContext('2d'); for (let i = 0; i < 64; i++) { const u = i / 63, a = Math.pow(Math.sin(u * Math.PI), 1.6) * (.75 + .25 * Math.sin(u * 17)); const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, `rgba(${C},0)`); g.addColorStop(.2, `rgba(${C},${(a * .92).toFixed(3)})`); g.addColorStop(.5, `rgba(${C},${(a * .6).toFixed(3)})`); g.addColorStop(1, `rgba(${C},0)`); x.fillStyle = g; x.fillRect(i, 0, 1, 128); } return k; }
export function feixes(c, V) { if (!fei) return; c.save(); c.globalCompositeOperation = 'lighter'; for (const [i, [x, w, l]] of fei.l.entries()) { const a = fei.a * (OPC.calmo ? .8 : .72 + .28 * Math.sin(rel * .35 + i * 2.1)), X = x * MWH[0] + (OPC.calmo ? 0 : Math.sin(rel * .12 + i) * 24); for (let y = -60 - i * 90; y < MWH[1]; y += 1180) { if (X + w + l * .42 < V.x || X - w > V.x + V.w || y > V.y + V.h || y + l < V.y) continue; c.save(); c.globalAlpha = a; c.transform(1, 0, .42, 1, X, y); c.drawImage(feiK, 0, 0, w, l); c.restore(); } } c.restore(); }
let MWH = [3200, 1800];

// ---- desenhos prontos: a luz redonda de cada cor, o furo e a borda ----
const tela = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; }, GL = new Map();
export function brilho(r, g, b) { const ch = r << 16 | g << 8 | b; let v = GL.get(ch); if (v) return v; v = tela(128, 128); const k = v.getContext('2d'), q = k.createRadialGradient(64, 64, 0, 64, 64, 64), m = (t, a) => `rgba(${r + (255 - r) * t | 0},${g + (255 - g) * t | 0},${b + (255 - b) * t | 0},${a})`;
  q.addColorStop(0, m(.6, 1)); q.addColorStop(.12, m(.35, .82)); q.addColorStop(.3, m(.08, .5)); q.addColorStop(.55, m(0, .2)); q.addColorStop(.8, m(0, .05)); q.addColorStop(1, m(0, 0)); k.fillStyle = q; k.fillRect(0, 0, 128, 128); GL.set(ch, v); return v; }
let furo = null; const FURO = () => { if (furo) return furo; furo = tela(64, 64); const k = furo.getContext('2d'), q = k.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(.35, 'rgba(0,0,0,.72)'); q.addColorStop(.7, 'rgba(0,0,0,.22)'); q.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = q; k.fillRect(0, 0, 64, 64); return furo; };

// ---- estado ----
let FOCO = [], LZ = [], VV = [], esc = 0, escT = 0, escF = 0, tom = TOM.quarry, rel = 0, fk = null, fx = null, bd = null, bdK = '';
export function limpar(arena, W = 3200, H = 1800) { MWH = [W, H]; fxs = (FIXAS[arena] || []).map(([x, y, r, R, G, B, f, tr], i) => ({x: x * W, y: y * H, r, C: [R, G, B, 1], f, tr, i})); fei = FEIXES[arena] || null; feiK = fei ? feixe(fei.c) : null; LZ = []; VV = []; esc = escT = escF = 0; tom = TOM[arena] || TOM.quarry; bd = null; }
// acende uma luz que nasce rápido e apaga devagar; outra igual no mesmo lugar só renova a que já existe (nunca pisca)
export function acende(x, y, r, tipo, f = 1, d = .5, o = {}) { const C = LUZ[tipo] || LUZ.NORMAL; f *= C[3] * (OPC.calmo ? .5 : 1); for (const q of LZ) if (q.C === C && Math.abs(q.x - x) < 90 && Math.abs(q.y - y) < 70 && q.t < q.d) { q.x = x; q.y = y; q.r = Math.max(q.r, r); q.a0 = nivel(q); q.f = Math.max(q.f * .9, f); q.t = 0; q.d = Math.max(q.d - q.t, d); return q; }
  if (LZ.length > 13) LZ.shift(); const q = {x, y, r, C, f, t: 0, d, alto: o.alto ?? 40, a0: 0}; LZ.push(q); return q; }
const nivel = q => { const s = .05, u = cl((q.t - s) / (q.d - s)); return q.t < s ? q.a0 + (q.f - q.a0) * q.t / s : q.f * (1 - u) * (1 - u); };
let pen = 0; export const penumbra = f => { pen = Math.max(pen, f); };   // v190: meia-luz enquanto há um gigante (pedida a cada quadro)
export function escurece(f, d) { if (OPC.calmo) f *= .4; escF = escT > 0 ? Math.max(escF, f) : f; escT = Math.max(escT, d); }
export function evento(e) { const g = e.g || e.p && e.p.g, T = g && g.t; switch (e.tipo) {
  case 'golpe': if (!e.f || !g) break; if (g.cat !== 'S') { const pw = +g.pw || 40; acende(e.f.x, e.f.y, 150 + pw * 1.3, T, .4 + pw / 420, .42, {alto: 50}); if (pw >= 85) escurece(.2 + cl((pw - 85) / 65) * .16, .75); } else acende(e.f.x, e.f.y, 170, T, .45, .5); break;
  case 'raio': { const al = e.f, x0 = al ? al.x : e.x1, y0 = al ? al.y : e.y1; if (Math.hypot(e.x1 - x0, e.y1 - y0) < 60) break; for (let i = 1; i < 4; i++) acende(x0 + (e.x1 - x0) * i / 4, y0 + (e.y1 + 40 - y0) * i / 4, 220, T, .34, .4); break; }
  case 'acerto': { const a = e.alvo; if (!a) break; const t = T || (e.lava ? 'FIRE' : 'NORMAL'), hp = a.st && a.st.hp || 100, n = e.crit || e.pesado || a.hp <= 0 ? 2 : e.dano >= hp * .12 || e.ef > 1 ? 1 : 0; acende(e.x, a.y, [230, 400, 580][n], t, [.45, .9, 1.25][n], [.3, .6, .95][n], {alto: 36}); if (n === 2) escurece(.26, .4); break; }
  case 'choque': acende(e.x, e.y + 30, 420, e.ga ? e.ga.t : 'NORMAL', 1, .7); escurece(.3, .5); break;
  case 'area': case 'onda': if (T) acende(e.x ?? (e.f && e.f.x), e.y ?? (e.f && e.f.y), Math.max(260, (e.R || e.r || 120) * 2), T, .7, .6); break;
  case 'pilar': if (T) acende(e.x, e.y, 240, T, .6, .5); break;
  case 'lavaCai': acende(e.x, e.y, 380, 'FIRE', 1, .9); break;
  case 'mega': case 'tera': if (e.f) { acende(e.f.x, e.f.y, 460, 'FAIRY', .9, 1.4); escurece(.36, 1.6); } break; } }

// até onde o jato aparece: ele para no corpo do rival, mesmo que o alcance do golpe vá mais longe
export function ponta(f, G, L) { const o = L && L.outro(f), b = f.feixe; if (!o || !o.vivo || o.fora || b.luta) return G; const ux = Math.cos(G.ang), uy = Math.sin(G.ang), px = o.x - f.x, py = o.y - f.y, u = px * ux + py * uy; if (u <= 0 || u > G.len + o.raio * .6 || Math.abs(px * uy - py * ux) > (b.g.larg || 20) + o.raio * .9) return G; const q = cl((u - o.raio * .15) / G.len); return {...G, x1: G.x0 + (G.x1 - G.x0) * q, y1: G.y0 + (G.y1 - G.y0) * q, len: G.len * q}; }
// uma vez por quadro: idade das luzes e a lista do que brilha agora (golpes, projéteis no ar, jatos e marcas ainda quentes)
export function anda(dt, L, geo) { rel += dt; for (let i = LZ.length - 1; i >= 0; i--) if ((LZ[i].t += dt) >= LZ[i].d) LZ.splice(i, 1);
  VV = LZ.map(q => ({x: q.x, y: q.y, r: q.r, C: q.C, a: nivel(q), alto: q.alto})); const k = OPC.calmo ? .5 : 1; let segura = false;
  FOCO = L ? L.f.filter(f => !f.fora && f.vivo !== false) : [];
  if (L) { let n = 0; for (const p of L.proj) { if (p.morto || n++ > 7) continue; const g = p.g || {}, C = LUZ[g.t] || LUZ.NORMAL, pw = +g.pw || 40; VV.push({x: p.x, y: p.y + 30, r: 150 + pw, C, a: (.42 + pw / 400) * C[3] * k, alto: 30}); if (pw >= 85) segura = true; }
    for (const f of L.f) if (f.feixe && f.feixe.g) { let G; try { G = geo(f); } catch (e) { G = null; } if (!G || G.len < 8) continue; G = ponta(f, G, L); const g = f.feixe.g, C = LUZ[g.t] || LUZ.NORMAL, dy = (f.raio || 26) * .7, m = Math.max(1, Math.min(6, Math.round(G.len / 150))), pw = +g.pw || 60; for (let i = 0; i <= m; i++) VV.push({x: G.x0 + (G.x1 - G.x0) * i / m, y: G.y0 + (G.y1 - G.y0) * i / m + dy, r: i === m ? 300 : 215, C, a: (i === m ? .75 : .42) * C[3] * k, alto: dy}); if (pw >= 80) segura = true; } }
  for (const q of marcasQuentes()) VV.push({x: q.x, y: q.y, r: q.R * 1.9, C: q.C, a: q.a * .34 * k, alto: 0, baixo: 1});
  if (segura) escurece(.24, .12); escT -= dt; const al = Math.max(escT > 0 ? escF : 0, OPC.calmo ? pen * .4 : pen); pen = 0; esc += (al - esc) * Math.min(1, dt * (al > esc ? 14 : 3.4)); if (esc < .004 && !al) esc = 0; }

// ---- camadas ----
// a imagem do chão entra na própria tela da luta: só assim a luz clareia a areia de verdade, em vez de cobri-la com uma névoa
export function fundo(c, im, W, H, V) { if (!im.complete || !im.naturalWidth) return false; const x0 = Math.max(0, V.x), y0 = Math.max(0, V.y), x1 = Math.min(W, V.x + V.w), y1 = Math.min(H, V.y + V.h); if (x1 <= x0 || y1 <= y0) return true; const f = im.naturalWidth / W, g = im.naturalHeight / H; c.drawImage(im, x0 * f, y0 * g, (x1 - x0) * f, (y1 - y0) * g, x0, y0, x1 - x0, y1 - y0); return true; }
const fora = (V, q) => q.x + q.r < V.x || q.x - q.r > V.x + V.w || q.y + q.r < V.y || q.y - q.r > V.y + V.h;
const viva = q => q.f * (q.tr && !OPC.calmo ? .88 + .08 * Math.sin(rel * 2.3 + q.i * 1.9) + .04 * Math.sin(rel * 5.1 + q.i) : 1);
// todas as luzes do chão são somadas numa folha pequena e entram na cena de uma vez só: o celular pinta a tela uma vez, e não uma por luz
let lk = null, lx = null;
export function chao(c, V, VW, VH, cam) { const A = VV.filter(q => q.a >= .02 && !fora(V, q)), B = fxs.filter(q => !fora(V, q)); if (!A.length && !B.length) return; const FW = VW >= VH ? 160 : 96, S = VW / FW, FH = Math.ceil(VH / S), k = cam.z / S; if (!lk || lk.width !== FW || lk.height !== FH) { lk = tela(FW, FH); lx = lk.getContext('2d'); }
  const x = lx; x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, FW, FH); x.globalCompositeOperation = 'lighter'; const poe = (q, a) => { const X = q.x * k + cam.tx / S, Y = q.y * k + cam.ty / S, R = q.r * k; x.globalAlpha = a; x.drawImage(brilho(q.C[0], q.C[1], q.C[2]), X - R, Y - R * .64, R * 2, R * 1.28); };
  for (const q of B) poe(q, viva(q) * .3); for (const q of A) poe(q, cl(q.a * .62, 0, .72));
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'lighter'; c.drawImage(lk, 0, 0, FW, FH, 0, 0, VW, FH * S); c.restore(); }
export function frente(c, V) { if (!VV.length) return; c.save(); c.globalCompositeOperation = 'lighter'; for (const q of VV.filter(q => !q.baixo && q.a >= .12 && !fora(V, q)).sort((a, b) => b.a - a.a).slice(0, 5)) { const r = q.r * .56; c.globalAlpha = cl(q.a * .32, 0, .42); c.drawImage(brilho(q.C[0], q.C[1], q.C[2]), q.x - r, q.y - q.alto - r, r * 2, r * 2); } c.restore(); }
const N0 = [[.12, .3, .34, .2], [.62, .75, .42, .24], [.9, .12, .3, .18]];
export function escuro(c, V, VW, VH, cam) {
  const FW = VW >= VH ? 160 : 96, S = VW / FW, FH = Math.ceil(VH / S); if (!fk || fk.width !== FW || fk.height !== FH) { fk = tela(FW, FH); fx = fk.getContext('2d'); bd = null; }
  if (!bd) { bd = tela(FW, FH); const k = bd.getContext('2d'), [vr, vg, vb, va] = tom.v, [sr, sg, sb, sa] = tom.s, [br, bg, bb, ba] = tom.b; k.fillStyle = `rgba(${vr},${vg},${vb},${va})`; k.fillRect(0, 0, FW, FH);
    let q = k.createRadialGradient(FW * .16, -FH * .12, 0, FW * .16, -FH * .12, Math.max(FW, FH) * .8); q.addColorStop(0, `rgba(${sr},${sg},${sb},${sa * .62})`); q.addColorStop(1, `rgba(${sr},${sg},${sb},0)`); k.fillStyle = q; k.fillRect(0, 0, FW, FH);
    k.save(); k.translate(FW / 2, FH * .5); k.scale(FW / 2, FH / 2); q = k.createRadialGradient(0, 0, .62, 0, 0, 1.42); q.addColorStop(0, `rgba(${br},${bg},${bb},0)`); q.addColorStop(.45, `rgba(${br},${bg},${bb},${ba * .34})`); q.addColorStop(1, `rgba(${br},${bg},${bb},${ba})`); k.fillStyle = q; k.fillRect(-1, -1, 2, 2); k.restore(); }
  const x = fx; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, FW, FH); x.drawImage(bd, 0, 0);
  if (tom.n && !OPC.calmo) { x.globalAlpha = .17; const LW = 2600, LH = 1500; for (const [a, b, r] of N0) { const wx = ((a * LW + rel * 26 - V.x * .96) % LW + LW) % LW - 420, wy = ((b * LH + rel * 7 - V.y * .96) % LH + LH) % LH - 300, R = r * 1100 * cam.z / S; x.drawImage(FURO(), wx * cam.z / S - R, wy * cam.z / S - R * .5, 2 * R, R); } x.globalAlpha = 1; }   // sombra das nuvens passando devagar
  if (esc > .004) { x.fillStyle = `rgba(8,5,26,${esc.toFixed(3)})`; x.fillRect(0, 0, FW, FH); }
  x.globalCompositeOperation = 'destination-out'; for (const q of fxs) { if (fora(V, q)) continue; const X = (q.x * cam.z + cam.tx) / S, Y = (q.y * cam.z + cam.ty) / S, R = q.r * 1.25 * cam.z / S; x.globalAlpha = viva(q) * .95; x.drawImage(FURO(), X - R, Y - R * .68, 2 * R, 1.36 * R); }
  for (const f of FOCO) { const h = (f.raio || 30) * 1.2, X = (f.x * cam.z + cam.tx) / S, Y = ((f.y - h - (f.z || 0)) * cam.z + cam.ty) / S, R = (f.raio || 30) * 4.6 * cam.z / S; x.globalAlpha = .62; x.drawImage(FURO(), X - R, Y - R * .9, 2 * R, 1.8 * R); }   // quem luta nunca fica apagado
  for (const q of VV) { if (q.a < .03 || fora(V, q)) continue; const X = (q.x * cam.z + cam.tx) / S, Y = ((q.y - q.alto * .5) * cam.z + cam.ty) / S, R = q.r * 1.05 * cam.z / S; x.globalAlpha = cl(q.a * 1.1); x.drawImage(FURO(), X - R, Y - R * .8, 2 * R, 1.6 * R); }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(fk, 0, 0, FW, FH, 0, 0, VW, FH * S); c.restore(); }
export const forcaEscuro = () => esc;

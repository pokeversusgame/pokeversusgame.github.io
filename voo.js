// voo.js — v190: quem voa fica no ar de verdade (só desenho; regras, alcance e dano não passam por aqui).
// O motor continua achando que o corpo está no chão (f.z = 0). Na hora de desenhar, `ergue` soma a altura do voo a f.z e `volta` devolve:
// assim corpo, barra, golpes e sombra saem no lugar certo sem ninguém mais precisar saber disso.
// Também: fitas de vento nas pontas das asas, sopro no chão a cada batida, mergulho nos golpes de corpo e queda com peso.
import {OPC} from './pxopc.js';
const NAO = new Set([83, 84, 85, 177, 225, 566, 701, 722, 941]);   // têm o tipo Voador, mas não voam
const FLUTUA = new Set([81, 82, 92, 93, 109, 110, 151, 200, 201, 251, 292, 329, 330, 337, 338, 351, 355, 358, 380, 381, 385, 386, 429, 433, 436, 437, 462, 477, 479, 480, 481, 482, 487, 488, 491, 562, 563, 577, 578, 579, 599, 600, 601, 602, 603, 604, 605, 606, 607, 608, 609, 615, 622, 635, 703, 707, 720, 738, 764, 774, 781, 792, 804, 854, 855, 886, 887, 890, 987, 990, 1002]);
const ASA = new Set([12, 41, 42, 144, 145, 146, 165, 166, 169, 193, 227, 267, 269, 284, 380, 381, 384, 414, 415, 416, 469, 472, 566, 567, 587]);   // sem o desenho Hover, mas o Walk deles já é o de voar
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const voador = f => f.mob === 'voa' && !NAO.has(f.dex) || FLUTUA.has(f.dex);
function base(f, sp) { if (!voador(f)) return 0; const bem = sp && (sp.tem('Hover') || sp.tem('Float') || ASA.has(f.dex)); return f.mob !== 'voa' ? 20 : (bem ? 44 : 32) + cl(((f._hS || 90) - 80) * .08, 0, 12); }
// que desenho usar parado no ar: bater asa em vez de ficar sentado
export function pose(f, sp, nome) { if (nome !== 'Idle' || !(f._pl > 5)) return nome; return sp.tem('Hover') ? 'Hover' : sp.tem('Float') ? 'Float' : ASA.has(f.dex) && sp.tem('Walk') ? 'Walk' : nome; }

export function anda(dt, L, SP, TR) { if (!L || !dt) return; for (const t of L.times) for (const f of t) { if (f.fora) { f._pl = 0; f._vpl = 0; f._fv = null; continue; }
  const b = base(f, SP(f)); if (!b && !f._pl) continue; const s = f.pose, g = f.golpeAtual || null, cai = f.hp <= 0 || f.caido > 0 || f.cond === 'slp' || f.cond === 'frz' || f.preso || f.sub || f.mergulho > 0 || f.cava || f.salto || f._ent || f.arremesso || f.gmax;
  // golpe de corpo e investida: mergulha até o rival e volta a subir
  const desce = f.dash || s === 'Golpe' || s === 'Golpe2' || s === 'Avanco' || s === 'Queda' || f.prendendo; let alvo = cai ? 0 : desce ? b * .15 : f.esqT > 0 ? b * 1.7 : b;
  f._bt = (f._bt || 0) + dt; if (alvo && !desce) alvo += Math.sin(f._bt * 3.1 + f.lado * 2) * (OPC.calmo ? 2 : 4.5) + (f.preparo ? 8 : 0); let p = f._pl || 0, v = f._vpl || 0;
  if (cai) { v -= 900 * dt; p += v * dt; if (p <= 0) { if (v < -90 && f.hp > 0 && !f._ent && !f.cava && !f.salto && !TR.proibido(f.x, f.y)) TR.poeira(f.x, f.y, f.raio * .9, 5, 1); p = 0; v = 0; } }
  else { const w = desce ? 17 : f.esqT > 0 ? 15 : 6.5; v += ((alvo - p) * w * w - v * 2 * w * .85) * dt; p = Math.max(0, p + v * dt); } f._pl = p; f._vpl = v;
  // sopro das asas no chão, a cada batida; e a fita de vento de quem anda depressa
  const vel = Math.hypot(f.vx || 0, f.vy || 0), ar = p + (f.z || 0); if (f.mob === 'voa' && p > 12 && ar < 110 && !cai) { f._sopro = (f._sopro || 0) + dt; if (f._sopro > .62) { f._sopro = 0; if ((f._hS || 0) > 70 && !TR.proibido(f.x, f.y)) SOPRO.push({x: f.x, y: f.y, r: f.raio, t: 0}); } }
  const fv = f._fv || (f._fv = []); if (f.mob === 'voa' && ar > 14 && (vel > Math.max(110, (f.vel || 150) * .55) || f.dash || f.esqT > 0 || f.cava && f.cava.modo === 'voo')) { const u = fv[fv.length - 1]; if (!u || Math.hypot(u.x - f.x, u.y - (f.y - ar)) > 9) fv.push({x: f.x, y: f.y - ar - (f._hS || 80) * .5, a: Math.atan2(f.vy || 0, f.vx || 1), t: 0}); }
  for (const q of fv) q.t += dt; while (fv.length && (fv[0].t > .42 || fv.length > 22)) fv.shift(); }
  for (let i = SOPRO.length - 1; i >= 0; i--) if ((SOPRO[i].t += dt) > .6) SOPRO.splice(i, 1); }
let SOPRO = [];
export function limpar() { SOPRO = []; }

// ergue: soma a altura; os projéteis saem da altura de quem lançou e chegam à altura de quem vai levar
export function ergue(L) { if (!L) return null; const M = []; for (const t of L.times) for (const f of t) if (f._pl > .2 && !f.fora) { M.push([f, 'z', f.z]); f.z = (f.z || 0) + f._pl; }
  for (const p of L.proj) { const a = p.dono, o = a && L.outro(a), pa = a && a._pl || 0, po = o && o._pl || 0; if (!pa && !po || !o) continue; const d = Math.hypot(o.x - p.x, o.y - p.y); if (p._d0 == null) p._d0 = Math.max(60, d); const k = 1 - cl(d / p._d0); M.push([p, 'y', p.y]); p.y -= pa + (po - pa) * k; }
  return M; }
export function volta(M) { if (M) for (let i = M.length - 1; i >= 0; i--) M[i][0][M[i][1]] = M[i][2]; }

// ---- desenho: 'chao' antes dos lutadores ----
export function chao(c, L) { if (!L) return; c.save(); for (const s of SOPRO) { const u = s.t / .6, e = 1 - (1 - u) ** 2; c.globalAlpha = (OPC.calmo ? .2 : .34) * (1 - u); c.strokeStyle = '#FFF8E6'; c.lineWidth = 3.4 * (1 - u) + .6; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + s.x * .01; c.beginPath(); c.ellipse(s.x, s.y, s.r * (.7 + 1.7 * e), s.r * (.28 + .72 * e), 0, a, a + .75); c.stroke(); } }
  c.restore(); }
export function fitas(c, f) { const q = f._fv; if (!q || q.length < 3 || OPC.curto) return; c.save(); c.lineCap = 'round'; const esp = Math.min(46, (f._hS || 80) * .3);
  for (const s of [-1, 1]) for (const [w, cor, al] of [[7, '#6FA8D8', .3], [3, '#FFFFFF', .75]]) { c.fillStyle = cor; c.globalAlpha = al; c.beginPath(); const E = [], D = []; q.forEach((p, i) => { const k = i / (q.length - 1), nx = -Math.sin(p.a), ny = Math.cos(p.a) * .7, on = Math.sin(p.t * 9) * 4 * (1 - k), g = w * .5 * Math.sin(Math.PI * Math.min(1, k * 1.05)) * (1 - p.t / .5); E.push([p.x + nx * (s * esp + on + g), p.y + ny * (s * esp + on + g)]); D.unshift([p.x + nx * (s * esp + on - g), p.y + ny * (s * esp + on - g)]); });
    E.concat(D).forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); } c.restore(); }

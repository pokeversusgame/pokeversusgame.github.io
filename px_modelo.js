// px_modelo.js — v168: peças reutilizáveis de animação (partícula, raio, chicote, lança, cristal, onda, corte, clarão, estrela, marca no chão)
// e os golpes que já usam essas peças. Cada golpe é uma receita curta em MODELOS: prep -> acao -> impacto -> resto.
// Só desenho: o dano, a mira e o tempo continuam no motor.js. As peças andam no relógio real (inclusive na pausa do impacto, L.hitstop).
// Estilo: canvas de pixels do Pix (1 pixel = 4 px do mundo), 5 tons chapados por paleta, contorno escuro, some por pontilhado.
import { registrar } from './pxreg.js';
import { Pix } from './fx.js';
import { OPC } from './pxopc.js';
import { figura } from './px_figuras.js';
import { ondaTorta, mancha } from './onda.js';
import { cometa, batida, passo, pede, jorro, roda, fumaca, veste } from './energia.js';
import { brilho, LUZ } from './luz.js';

const TAU = Math.PI * 2, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, hyp = Math.hypot, atan = Math.atan2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, sai = u => 1 - Math.pow(1 - clamp(u, 0, 1), 3);
const rnd = Math.random, rr = (a, b) => a + (b - a) * rnd(), hs = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7 + 17.3) * 43758.5453; return v - Math.floor(v); };
const G = 4, OUT = 5, MAX = 240;

// ---------------------------------------------------------------- paletas [contorno, escuro, médio, claro, miolo], nos 5 níveis do filtro do Pix
const LV = [15, 71, 128, 189, 255], C = (r, g, b) => '#' + [r, g, b].map(v => LV[v].toString(16).padStart(2, '0')).join('');
export const cor5 = C;
export const PAL = {
  ELECTRIC: [C(2, 1, 0), C(4, 2, 0), C(4, 3, 0), C(4, 4, 1), C(4, 4, 4)],
  GRASS: [C(0, 1, 0), C(0, 2, 0), C(1, 3, 0), C(2, 4, 1), C(4, 4, 2)],
  ICE: [C(0, 1, 2), C(1, 2, 4), C(2, 3, 4), C(3, 4, 4), C(4, 4, 4)],
  TERRA: [C(1, 0, 0), C(2, 1, 0), C(3, 2, 1), C(4, 3, 2), C(4, 4, 3)],
  CINZA: [C(1, 1, 1), C(2, 2, 2), C(3, 3, 3), C(4, 4, 4), C(4, 4, 4)],
  FIRE: [C(1, 0, 0), C(3, 1, 0), C(4, 2, 0), C(4, 3, 0), C(4, 4, 2)],
  WATER: [C(0, 0, 2), C(0, 1, 3), C(1, 2, 4), C(2, 3, 4), C(4, 4, 4)],
  PSYCHIC: [C(1, 0, 1), C(3, 0, 2), C(4, 1, 2), C(4, 2, 3), C(4, 3, 4)],
  GHOST: [C(0, 0, 1), C(1, 0, 2), C(2, 1, 3), C(3, 2, 4), C(4, 4, 4)],
  DARK: [C(0, 0, 0), C(1, 0, 1), C(1, 1, 2), C(2, 2, 3), C(4, 3, 4)],
  DRAGON: [C(0, 0, 1), C(1, 0, 3), C(2, 1, 4), C(2, 3, 4), C(4, 4, 4)],
  FLYING: [C(0, 1, 2), C(1, 2, 3), C(2, 3, 4), C(3, 4, 4), C(4, 4, 4)],
  FIGHTING: [C(1, 0, 0), C(3, 0, 0), C(4, 1, 0), C(4, 2, 1), C(4, 4, 2)],
  STEEL: [C(0, 0, 1), C(1, 1, 2), C(2, 2, 3), C(3, 3, 4), C(4, 4, 4)],
  ROCK: [C(0, 0, 0), C(1, 1, 1), C(2, 2, 2), C(3, 3, 2), C(4, 4, 3)],
  GROUND: [C(1, 0, 0), C(2, 1, 0), C(3, 2, 1), C(4, 3, 2), C(4, 4, 3)],
  BUG: [C(0, 1, 0), C(1, 2, 0), C(2, 3, 0), C(3, 4, 1), C(4, 4, 3)],
  NORMAL: [C(1, 1, 1), C(2, 2, 2), C(3, 3, 3), C(4, 4, 3), C(4, 4, 4)],
  FAIRY: [C(2, 0, 1), C(3, 1, 2), C(4, 2, 3), C(4, 3, 4), C(4, 4, 4)],
  POISON: [C(0, 0, 1), C(2, 0, 2), C(3, 1, 3), C(4, 2, 4), C(4, 3, 4)],
  OSSO: [C(1, 1, 0), C(2, 2, 1), C(3, 3, 2), C(4, 4, 3), C(4, 4, 4)],
  LAMA: [C(1, 0, 0), C(1, 1, 0), C(2, 1, 0), C(3, 2, 1), C(4, 3, 2)],
  LUZ: [C(3, 2, 0), C(4, 3, 0), C(4, 4, 1), C(4, 4, 3), C(4, 4, 4)],
  ROSA: [C(2, 0, 0), C(4, 0, 1), C(4, 1, 2), C(4, 3, 3), C(4, 4, 4)],
  CURA: [C(0, 2, 1), C(1, 3, 1), C(1, 4, 2), C(3, 4, 3), C(4, 4, 4)],
  AURORA: [C(0, 1, 2), C(0, 3, 2), C(1, 4, 3), C(3, 4, 4), C(4, 4, 4)],
  SANGUE: [C(1, 0, 0), C(2, 0, 0), C(3, 0, 1), C(4, 1, 2), C(4, 3, 3)],
  ALGODAO: [C(1, 1, 2), C(2, 2, 3), C(3, 3, 4), C(4, 4, 4), C(4, 4, 4)],
};

// ---------------------------------------------------------------- formas
const disco = (k, x, y, r) => { if (r > .5) { k.beginPath(); k.arc(x, y, r, 0, TAU); k.fill(); } };
const poli = (k, pts) => { k.beginPath(); pts.forEach((p, i) => i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1])); k.closePath(); k.fill(); };
const local = (x, y, a) => { const ca = cos(a), sa = sin(a); return (u, v) => [x + ca * u - sa * v, y + sa * u + ca * v]; };
function traco(k, pts, w, cor, junta = 'miter') { k.strokeStyle = cor; k.lineWidth = w; k.lineJoin = junta; k.miterLimit = 2.5; k.lineCap = junta === 'round' ? 'round' : 'butt'; k.beginPath(); pts.forEach((p, i) => i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1])); k.stroke(); }
function estrela(k, x, y, n, R, r, rot) { const p = []; for (let i = 0; i < n * 2; i++) { const a = rot + i * PI / n, q = i % 2 ? r : R; p.push([x + cos(a) * q, y + sin(a) * q]); } poli(k, p); }
// folha: ponta, barriga larga perto do cabo, nervura e cabinho
function folha(k, x, y, a, s, P, ci) {
  const L = local(x, y, a), f = o => { const w = s * .52 + o, q = (u, v) => L(u, v); k.beginPath(); k.moveTo(...q(s + o * 1.4, 0)); k.quadraticCurveTo(...q(s * .1, -w * 1.5), ...q(-s * .8 - o, 0)); k.quadraticCurveTo(...q(s * .1, w * 1.5), ...q(s + o * 1.4, 0)); k.fill(); };
  k.fillStyle = P[0]; f(3); k.fillStyle = P[ci]; f(0); if (s > 9) { k.fillStyle = P[min(4, ci + 1)]; k.beginPath(); k.moveTo(...L(s * .9, 0)); k.quadraticCurveTo(...L(s * .1, -s * .7), ...L(-s * .7, 0)); k.fill(); if (s > 15) traco(k, [L(-s * 1.1, 0), L(s * .4, 0)], 4, P[1]); }
}
// lança de gelo facetada: ponta para a frente (a), metade de cima clara, metade de baixo escura
function lanca(k, x, y, a, len, w, P) {
  const L = local(x, y, a), c = (o) => [L(len + o * 1.6, 0), L(len * .35, -w - o), L(-len * .7 - o, -w * .45 - o * .6), L(-len * .55, 0), L(-len * .8 - o, w * .5 + o * .6), L(len * .35, w + o)];
  k.fillStyle = P[0]; poli(k, c(OUT)); k.fillStyle = P[2]; poli(k, c(0)); k.fillStyle = P[3]; poli(k, [L(len, 0), L(len * .35, -w), L(-len * .7, -w * .45), L(-len * .55, 0)]); k.fillStyle = P[4]; poli(k, [L(len * .85, -w * .12), L(len * .35, -w * .62), L(-len * .2, -w * .35)]);
}
// disco que some por transparência (v175; antes era por pontilhado)
function pontilhado(k, x, y, rx, ry, falta) { if (rx < 2 || ry < 2 || falta >= 1) return; const g = k.globalAlpha; k.globalAlpha = g * (1 - max(0, falta)); k.beginPath(); k.ellipse(x, y, rx, ry, 0, 0, TAU); k.fill(); k.globalAlpha = g; }
// caminho em ziguezague de verdade: os vértices alternam de lado (não é tremido ao acaso)
function zigue(x0, y0, x1, y1, passo, amp) {
  const dx = x1 - x0, dy = y1 - y0, L = hyp(dx, dy) || 1, n = clamp(Math.round(L / passo) || 3, 3, 60), nx = -dy / L, ny = dx / L, s0 = rnd() < .5 ? 1 : -1, p = [[x0, y0]];
  for (let i = 1; i < n; i++) { const u = (i + rr(-.28, .28)) / n, a = (i % 2 ? s0 : -s0) * amp * rr(.55, 1.15); p.push([x0 + dx * u + nx * a, y0 + dy * u + ny * a]); } p.push([x1, y1]); return p;
}
const raioCam = (k, P, pts, w) => { if (w < 2) return; const g = k.globalAlpha; if (!OPC.calmo) { k.globalAlpha = g * .28; traco(k, pts, w * 2.6 + 6, P[2], 'round'); k.globalAlpha = g; } traco(k, pts, w * 1.15 + 3, P[1], 'round'); traco(k, pts, w, P[2], 'round'); traco(k, pts, max(2.5, w * .62), P[3], 'round'); traco(k, pts, max(1.4, w * .3), P[4], 'round'); };   // v178: brilho em volta no lugar do contorno escuro

// ---------------------------------------------------------------- PEÇAS: cada uma entra na lista IT com idade t (negativa = espera) e duração d
let IT = [], LL = null, T = 0; const TIROS = new Map(), HOOK = { som: null };
export const ligar = h => Object.assign(HOOK, h), alvoDe = f => LL && f ? LL.outro(f) : null;
const D = d => OPC.curto ? d * .5 : d, N = n => max(1, Math.round(OPC.curto ? n * .5 : n));   // efeitos curtos: metade do tempo e das partículas
// v171: TOPO = as peças criadas agora vão por cima do jato; ATE = hora em que tudo o que nascer agora já tem de ter sumido
let TOPO = false, ATE = Infinity;
const por = o => { if (IT.length >= MAX && o.k === 'pt') return o; o.t = -(o.dl || 0); o.cam = o.cam || 'frente'; if (TOPO && o.cam === 'frente') o.cam = 'topo';
  if (ATE < Infinity) { const r = ATE - T - (o.dl || 0); if (r < .05) return o; if (o.d > r) o.d = r; o.ate = ATE; } IT.push(o); return o; };
const com = (topo, ate, fn) => { const a = TOPO, b = ATE; TOPO = topo; ATE = ate; try { fn(); } finally { TOPO = a; ATE = b; } };
const LIMITE = 2.4, LONGO = new Set(['feixe', 'voo', 'cavar', 'sombra', 'barrigada', 'chute', 'area', 'raio', 'si']);   // golpes demorados pelo motor: o que sobra na tela cabe até aqui, contado do começo do golpe
const ate = (o, g, minimo) => o && o.t0 != null && LONGO.has(g.forma) ? max(T + minimo, o.t0 + LIMITE) : Infinity;
export const peca = {
  particula: o => por({ k: 'pt', forma: 'bloco', vx: 0, vy: 0, g: 0, dr: 0, rot: rnd() * TAU, vr: 0, s: 8, ci: 3, sd: rnd() * 99, ...o, d: D(o.d || .6) }),
  jorro(n, o) { for (let i = 0; i < N(n); i++) { const a = rr(o.a0 ?? 0, o.a1 ?? TAU), v = rr(o.v0, o.v1), r = (o.r || 0) * rnd();
    this.particula({ ...o, x: o.x + cos(a) * r, y: o.y + sin(a) * r, vx: cos(a) * v, vy: sin(a) * v * (o.ach ?? .85), s: rr(o.s0, o.s1), d: rr(o.d0, o.d1), ci: Array.isArray(o.ci) ? o.ci[i % o.ci.length] : o.ci, vr: rr(-1, 1) * (o.gira ?? 9), gy: o.gy == null ? null : o.gy + rr(-10, 14), dl: (o.dl || 0) + (o.espalha ? rnd() * o.espalha : 0) }); } },
  raio: o => por({ k: 'raio', passo: 46, amp: 20, w: 14, ramos: 2, formas: OPC.calmo ? 1 : 3, ...o, d: D(o.d || .4) }),
  onda: o => por({ k: 'onda', r0: 8, ach: .42, w: 10, ci: 3, cam: 'chao', ...o, d: D(o.d || .45) }),
  corte: o => por({ k: 'corte', ...o, d: D(o.d || .3) }),
  clarao: o => OPC.calmo ? null : por({ k: 'clarao', ...o, d: o.d || .1 }),
  estrela: o => por({ k: 'estrela', n: 4, rot: 0, ...o, d: D(o.d || .26) }),
  marca: o => OPC.curto ? null : por({ k: 'marca', cam: 'chao', ci: 1, ...o }),
  descarga: o => por({ k: 'descarga', n: 3, ...o, d: D(o.d || .8) }),
  chicote: o => por({ k: 'chicote', ...o, d: 2 }),
  cristais: o => por({ k: 'cristais', ...o, d: D(o.d || .4) }),
  fig: o => por({ k: 'fig', s: 20, a: 0, vx: 0, vy: 0, g: 0, vr: 0, dr: 0, sd: rnd() * 99, ent: .08, ...o, d: D(o.d || .5) }),
  coluna: o => por({ k: 'coluna', sd: rnd() * 99, ...o, d: D(o.d || .6) }),
  racha: o => { const L = []; for (let i = 0, n = o.n || 7; i < n; i++) { let a = i / n * TAU + rr(-.3, .3), x = 0, y = 0; const p = [[0, 0]], l = o.r * rr(.65, 1.1); for (let d = 0; d < l; d += 16) { a += rr(-.5, .5); x += cos(a) * 16; y += sin(a) * 16 * .5; p.push([x, y]); } L.push(p); } return por({ k: 'racha', cam: 'chao', L, ...o, d: D(o.d || 1) }); },
  cupula: o => por({ k: 'cupula', ...o, d: D(o.d || .8) }),
  raia: o => por({ k: 'raia', w: 8, ...o, d: D(o.d || .28) }),
  energia: o => por({ k: 'energia', ent: .06, ...o, d: D(o.d || .3) }),     // v178: corpo de energia preso a um ponto (fn devolve x, y, raio, ângulo)
  batida: o => por({ k: 'batida', al: 1, luz: .4, ...o, d: D(o.d || .5) }),   // v178: a explosão da matéria do golpe
  roda: o => por({ k: 'roda', r0: 12, ach: .62, cam: 'frente', ...o, d: D(o.d || .5) }),       // v178: parede ou anel da matéria do golpe, que se abre em volta do corpo
  emissor: o => por({ k: 'emissor', ac: 0, ...o, d: D(o.d || .8) }),
};

// ---------------------------------------------------------------- ajudas: corpo do lutador e força do impacto
const alto = f => f._hS || f.raio * 2.3, meio = f => [f.x, f.y - (f.z || 0) - alto(f) * .45], some = f => !f || f.fora || !f.vivo || f.hp <= 0;
const forca = g => .8 + clamp(+g.pw || 40, 20, 200) / 250;                                    // 45 -> 0,98; 90 -> 1,16; 120 -> 1,28
const nivel = e => ({ crit: !!e.crit, sup: e.ef > 1, fraco: e.ef > 0 && e.ef < 1 && !e.crit, m: forca(e.g) * (e.crit ? 1.25 : 1) * (e.ef > 1 ? 1.25 : e.ef < 1 ? .65 : 1) });
function contexto(f, al, g) { const [x, y] = al ? meio(al) : [0, 0]; return { f, al, g, x, y, gy: al ? al.y : 0, H: al ? alto(al) : 80, ang: al ? atan(al.y - f.y, al.x - f.x) : f.mira || 0 }; }
// crítico: estrela branca grande + dois riscos; supereficaz: raias para todos os lados e onda larga no chão (iguais em todos os golpes, na cor do tipo)
function destaque(c, P, v) {
  if (v.crit) { peca.estrela({ x: c.x, y: c.y, R: c.H * .78, P, d: .3 }); peca.estrela({ x: c.x, y: c.y, R: c.H * .46, rot: PI / 4, P, d: .24, dl: .04 }); }
  if (v.sup) { peca.onda({ x: c.x, y: c.gy, r1: c.H * .9, w: 10, P, d: .4, dl: .05 }); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .3; por({ k: 'raia', x: c.x, y: c.y, a, r0: c.H * .3, r1: c.H * (i % 2 ? .68 : .88), w: 6, P, d: D(.3) }); } }
}

// ---------------------------------------------------------------- OS GOLPES. som: [arquivo, volume, altura, começo em s]
export const MODELOS = {
  // raio em ziguezague do corpo de quem lança até o alvo; faíscas correm pelo corpo do alvo e o chão fica chamuscado
  'Thunderbolt': {
    P: PAL.ELECTRIC, som: { ini: ['PRSFX- Thunderbolt1.wav', 45, 115], imp: ['PRSFX- Thunderbolt2.wav', 100, 100] },
    carrega(f, dt) { const [x, y] = meio(f), H = alto(f); if (rnd() < dt * 26) { const a = rnd() * TAU; peca.raio({ x0: x + cos(a) * H * .25, y0: y + sin(a) * H * .25, x1: x + cos(a + .6) * H * .62, y1: y + sin(a + .6) * H * .62, passo: 16, amp: 9, w: 5, ramos: 0, formas: 1, d: .12, P: this.P }); } },
    prep(c) { const f = c.f; peca.descarga({ f, n: 4, d: .2, P: this.P }); c.ponta = peca.raio({ f, al: c.al, cresce: .07, dl: .03, w: 6, amp: 14, ramos: 0, formas: 1, d: .16, P: this.P, alc: c.g.alc }); },
    acao(c, e) { const F = forca(c.g), [x, y] = meio(c.f), a = atan(e.y1 - y, e.x1 - x), r = c.f.raio * .7; Object.assign(c, { x: e.x1, y: e.y1, ax: x + cos(a) * r, ay: y + sin(a) * r, a });
      peca.raio({ x0: c.ax, y0: c.ay, x1: c.x, y1: c.y, w: 10 * F, amp: 20, ramos: 2, d: .42, P: this.P }); peca.estrela({ x: c.ax, y: c.ay, R: c.f.raio * .8, n: 6, P: this.P, d: .16 }); },
    impacto(c, v) { const P = this.P, m = v.m, R = c.H * .36 * m; destaque(c, P, v); peca.clarao({ x: c.x, y: c.y, R: R * 1.05, P });
      const n = v.fraco ? 4 : 7, a0 = rnd() * TAU; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU + rr(-.2, .2), l = R * rr(1.25, 1.9); peca.raio({ x0: c.x + cos(a) * R * .3, y0: c.y + sin(a) * R * .3, x1: c.x + cos(a) * l, y1: c.y + sin(a) * l * .85, passo: 20, amp: 10, w: 5 * m, ramos: 0, formas: 2, d: rr(.2, .32), P }); }
      if (v.crit) for (const s of [-1, 1]) peca.raio({ x0: c.ax, y0: c.ay, x1: c.x, y1: c.y, desvio: s * c.H * .7, w: 8, amp: 20, ramos: 1, d: .3, P });
      peca.onda({ x: c.x, y: c.gy, r1: c.H * .6 * m, P, d: .4 });
      peca.jorro(v.fraco ? 6 : 14 * m, { forma: 'faisca', x: c.x, y: c.y, r: R * .3, v0: 260, v1: 640, g: v.fraco ? 1100 : 300, d0: .2, d1: .42, s0: 14, s1: 30, P, ci: [3, 4] }); },
    resto(c, v) { const P = this.P; if (!v.fraco) peca.descarga({ f: c.al, n: v.sup || v.crit ? 5 : 3, d: v.sup || v.crit ? 1.2 : .9, dl: .1, P }); peca.marca({ x: c.x, y: c.gy, rx: c.H * .55 * v.m, d: 1.3, P: PAL.CINZA, ci: 0 });
      peca.emissor({ taxa: v.fraco ? 5 : 12, d: .9, dl: .15, fn: () => peca.particula({ forma: 'faisca', x: c.x + rr(-.5, .5) * c.H, y: c.gy - rr(0, 6), vx: rr(-60, 60), vy: -rr(90, 200), g: 520, s: rr(10, 18), d: .3, P, ci: 3 }) }); },
    nada(c) {   // sem efeito (Terra): a corrente desce pelo corpo e se perde no chão
      for (let i = 0; i < 5; i++) { const s = i - 2; peca.raio({ x0: c.x + s * 6, y0: c.y, x1: c.x + s * c.H * .42, y1: c.gy + 8 + abs(s) * -4, passo: 22, amp: 8, w: 6, ramos: 0, formas: 1, d: .3, dl: .03 * i, P: this.P }); }
      peca.jorro(7, { forma: 'fumo', x: c.x, y: c.gy, r: c.H * .4, v0: 20, v1: 70, a0: -PI, a1: 0, g: -20, d0: .5, d1: .8, s0: 10, s1: 18, P: PAL.TERRA, ci: [2, 3] }); },
    erra(c) { peca.jorro(8, { forma: 'faisca', x: c.x, y: c.y, v0: 120, v1: 360, a0: -PI, a1: 0, g: 900, d0: .25, d1: .45, s0: 12, s1: 22, P: this.P, ci: [3, 4] }); peca.marca({ x: c.x, y: c.y + 18, rx: 30, d: 1, P: PAL.CINZA, ci: 0 }); },
  },
  // cipó que sai das costas, passa por cima e estala no alvo; solta folhas que caem balançando
  'Vine Whip': {
    P: PAL.GRASS, som: { imp: ['PRSFX- Vine Whip.wav', 150, 100, .27] },
    carrega(f, dt) { const [x, y] = meio(f), H = alto(f); if (rnd() < dt * 22) { const a = rnd() * TAU, r = H * .8; peca.particula({ forma: 'folha', x: x + cos(a) * r, y: y + sin(a) * r, vx: -cos(a) * r * 3, vy: -sin(a) * r * 3, vr: 8, s: 9, d: .28, P: this.P, ci: 2 }); } },
    prep(c) { const f = c.f; c.cipo = peca.chicote({ f, al: c.al, alc: c.g.alc, w: 8 * forca(c.g), P: this.P }); peca.jorro(3, { forma: 'folha', x: f.x, y: f.y - alto(f) * .5, v0: 60, v1: 150, a0: -PI, a1: 0, g: 200, d0: .4, d1: .6, s0: 8, s1: 11, P: this.P, ci: [2, 3] }); },
    acao(c) { const q = c.cipo; if (q) { q.ti = q.t; const p = q.fim || [c.x, c.y]; c.px = p[0]; c.py = p[1]; } },
    impacto(c, v) { const P = v.fraco ? PAL.GRASS : this.P, m = v.m, R = c.H * .42 * m, a = cos(c.ang) < 0 ? PI - .75 : .75; destaque(c, P, v); if (c.cipo) c.cipo.bate = v.fraco ? .4 : 1;
      peca.clarao({ x: c.x, y: c.y, R: R * .5, P, d: .07 }); peca.corte({ x: c.x, y: c.y, a, len: R * 1.45, w: R * .24, P, d: .3 }); if (v.crit) peca.corte({ x: c.x, y: c.y, a: PI - a, len: R * 1.45, w: R * .24, P, dl: .06, d: .3 });
      peca.onda({ x: c.x, y: c.gy, r1: c.H * .8 * m, w: 6, P, ci: 3, d: .3 });
      const dir = c.ang; peca.jorro(v.fraco ? 3 : 9 * m, { forma: 'folha', x: c.x, y: c.y, r: R * .3, a0: dir - 1.5, a1: dir + 1.5, v0: 150, v1: 400, g: 130, dr: 2.4, d0: .8, d1: 1.25, s0: 13, s1: 19, P, ci: [2, 3, 3], gy: c.gy });
      peca.jorro(v.fraco ? 3 : 7, { x: c.x, y: c.y, v0: 160, v1: 380, g: 700, d0: .25, d1: .45, s0: 5, s1: 9, P, ci: [3, 4] }); if (v.fraco) peca.jorro(4, { forma: 'fumo', x: c.x, y: c.y, r: 14, v0: 20, v1: 60, d0: .3, d1: .5, s0: 9, s1: 14, P: PAL.CINZA, ci: [3] }); },
    resto(c, v) { if (!v.fraco) peca.emissor({ taxa: v.sup || v.crit ? 14 : 7, d: .48, dl: .1, fn: () => peca.particula({ forma: 'folha', x: c.x + rr(-.6, .6) * c.H, y: c.gy - c.H * rr(.7, 1.2), vx: rr(-30, 30), vy: 20, g: 90, dr: 1, vr: rr(-5, 5), s: rr(11, 16), d: .8, P: this.P, ci: 2 + (rnd() * 2 | 0), gy: c.gy }) }); },
    nada(c) { this.erra(c); },
    erra(c) { const q = c.cipo; if (!q || !q.fim) return; const [x, y] = q.fim; peca.estrela({ x, y, R: 20, P: this.P, d: .14 }); peca.jorro(3, { forma: 'folha', x, y, v0: 60, v1: 160, g: 140, dr: 2, d0: .5, d1: .8, s0: 8, s1: 11, P: this.P, ci: [2, 3] }); },
  },
  // três lanças de gelo; cravam, o gelo cresce em volta do alvo e estilhaça
  'Icicle Crash': {
    P: PAL.ICE, som: { ini: ['PRSFX- Icicle Crash1.wav', 90, 100], imp: ['PRSFX- Icicle Crash2.wav', 100, 160] },
    carrega(f, dt) { const [x, y] = meio(f), H = alto(f); if (rnd() < dt * 30) { const a = rnd() * TAU, r = H * .85; peca.particula({ forma: 'floco', x: x + cos(a) * r, y: y + sin(a) * r, vx: -cos(a) * r * 3, vy: -sin(a) * r * 3, vr: 5, s: rr(8, 13), d: .28, P: this.P, ci: 3 }); } },
    prep(c) { const f = c.f, [x, y] = meio(f), a = f.mira || 0, r = f.raio + 8, bx = x + cos(a) * r, by = y + sin(a) * r; peca.jorro(8, { forma: 'fumo', x: bx, y: by, r: 16, v0: 20, v1: 90, g: -30, d0: .25, d1: .45, s0: 8, s1: 15, P: this.P, ci: [3, 4] }); peca.jorro(6, { forma: 'floco', x: bx, y: by, r: 20, v0: 40, v1: 150, d0: .25, d1: .45, s0: 8, s1: 12, P: this.P, ci: [4] }); },
    lanca(p) { const m = forca(p.g); return { p, g: p.g, M: this, m, t: 0, ac: 0, len: 34 * m, w: 11 * m }; },
    voa(q, dt) { const p = q.p, a = atan(p.vy, p.vx); q.ac += dt * (OPC.curto ? 18 : 40); while (q.ac >= 1) { q.ac--; const s = rr(-1, 1) * 22; peca.particula({ forma: rnd() < .5 ? 'floco' : 'fumo', x: p.x - cos(a) * 34 - sin(a) * s, y: p.y - sin(a) * 34 + cos(a) * s, vx: rr(-25, 25), vy: rr(-10, 50), vr: 3, s: rr(6, 12), d: rr(.25, .45), P: this.P, ci: 3 + (rnd() * 2 | 0) }); } },
    impacto(c, v) { const P = this.P, m = v.m, R = c.H * .36 * m; destaque(c, P, v); peca.clarao({ x: c.x, y: c.y, R: R * .8, P });
      const lascas = (n, k) => peca.jorro(n, { forma: 'caco', r: R * .4, v0: 180 * k, v1: 520 * k, g: 900, d0: .5, d1: .9, s0: 9 * m, s1: 17 * m, P, ci: [2, 3, 4], gy: c.gy, x: c.x, y: c.y });
      if (v.fraco) { lascas(8, .7); peca.onda({ x: c.x, y: c.gy, r1: c.H * .6, w: 7, P, d: .35 }); return; }   // pouco eficaz: as lanças quebram no corpo, sem cristal
      lascas(5, .8); peca.onda({ x: c.x, y: c.gy, r1: c.H * m, P, d: .4 });
      const n = v.sup || v.crit ? 9 : 7, L = []; for (let i = 0; i < n; i++) { const u = i / (n - 1) - .5; L.push({ x: u * c.H * .66, a: -PI / 2 + u * 1.5 + rr(-.12, .12), h: c.H * rr(.33, .52) * (1 - abs(u) * .5) * min(1.35, m), w: c.H * rr(.07, .1), tras: i % 2 }); }
      const nasce = { al: c.al, x: c.al.x, y: c.gy, L, P, d: .42 }; peca.cristais({ ...nasce, tras: 1, cam: 'atras' }); peca.cristais({ ...nasce, tras: 0, fim: (x, y) => { const q = { x, y: y - c.H * .4 }; peca.jorro(16 * m, { forma: 'caco', ...q, r: c.H * .4, v0: 160, v1: 480, g: 900, d0: .55, d1: .75, s0: 9 * m, s1: 18 * m, P, ci: [2, 3, 4], gy: y }); peca.jorro(6, { forma: 'fumo', ...q, r: c.H * .4, v0: 20, v1: 90, g: -20, d0: .35, d1: .6, s0: 12, s1: 20, P, ci: [3, 4] }); peca.onda({ x, y, r1: c.H * .8, w: 7, P, ci: 4, d: .3 }); } }); },
    resto(c, v) { peca.marca({ x: c.x, y: c.gy, rx: c.H * .55 * v.m, d: 1.15, P: this.P, ci: 3 }); if (!v.fraco) peca.emissor({ taxa: 9, d: .4, dl: .35, fn: () => peca.particula({ forma: 'floco', x: c.x + rr(-.6, .6) * c.H, y: c.gy - rr(0, .9) * c.H, vy: rr(10, 40), vr: 2, s: rr(8, 13), d: .4, P: this.P, ci: 4 }) }); },
    nada(c) { peca.jorro(8, { forma: 'caco', x: c.x, y: c.y, v0: 100, v1: 300, g: 900, d0: .4, d1: .7, s0: 8, s1: 13, P: this.P, ci: [2, 3], gy: c.gy }); },
    erra(c) { const P = this.P; peca.jorro(10, { forma: 'caco', x: c.x, y: c.y, v0: 100, v1: 340, a0: -PI, a1: .3, g: 900, d0: .4, d1: .75, s0: 8, s1: 14, P, ci: [2, 3, 4], gy: c.y + 26 }); peca.onda({ x: c.x, y: c.y + 24, r1: 46, w: 7, P, d: .35 }); peca.jorro(4, { forma: 'fumo', x: c.x, y: c.y, r: 12, v0: 20, v1: 70, d0: .3, d1: .5, s0: 9, s1: 14, P, ci: [4] }); },
  },
};
export const nucleo = { por, TAU, PI, sin, cos, abs, max, min, hyp, atan, clamp, lerp, sai, rnd, rr, hs, alto, meio, some, forca, destaque, contexto, D, N };
export const tem = g => !!g && Object.prototype.hasOwnProperty.call(MODELOS, g.nome);

// ---------------------------------------------------------------- desenho das peças (u = idade de 0 a 1)
const TORRAO = new Set([PAL.TERRA, PAL.GROUND, PAL.ROCK, PAL.LAMA, PAL.OSSO]);
const FORMA = {
  bloco(k, p, s) { if (!TORRAO.has(p.P)) { const v = hyp(p.vx, p.vy), e = 1 + min(2.6, v / 130), r = max(1.6, s * .3); k.save(); k.translate(p.x, p.y); k.rotate(atan(p.vy, p.vx)); k.fillStyle = p.P[max(2, p.ci)]; k.beginPath(); k.ellipse(-r * e * .5, 0, r * e, r, 0, 0, TAU); k.fill(); k.fillStyle = p.P[4]; k.beginPath(); k.ellipse(-r * e * .25, 0, r * e * .62, r * .5, 0, 0, TAU); k.fill(); k.restore(); return; } const r = max(2, s * .52); k.fillStyle = p.P[0]; disco(k, p.x, p.y, r + 2.4); k.fillStyle = p.P[p.ci]; disco(k, p.x, p.y, r); k.fillStyle = p.P[4]; disco(k, p.x - r * .3, p.y - r * .32, max(.8, r * .3)); },
  faisca(k, p, s) { const a = atan(p.vy, p.vx), l = s * 1.15, f = [[p.x, p.y], [p.x - cos(a) * l * .4 - sin(a) * s * .22, p.y - sin(a) * l * .4 + cos(a) * s * .22], [p.x - cos(a) * l * .55 + sin(a) * s * .16, p.y - sin(a) * l * .55 - cos(a) * s * .16], [p.x - cos(a) * l, p.y - sin(a) * l]]; traco(k, f, max(2, s * .24), p.P[max(1, p.ci - 1)], 'round'); traco(k, f, max(1, s * .1), p.P[4], 'round'); },   // v178: fio de faísca fino e aceso
  folha(k, p, s) { folha(k, p.x, p.y, p.rot, s, p.P, p.ci); },
  caco(k, p, s) { const L = local(p.x, p.y, p.rot), c = o => [L(s + o * 1.5, 0), L(-s * .3, -s * .42 - o), L(-s * .7 - o, s * .1), L(-s * .1, s * .45 + o)]; k.fillStyle = p.P[0]; poli(k, c(4)); k.fillStyle = p.P[p.ci]; poli(k, c(0)); k.fillStyle = p.P[4]; poli(k, [L(s * .8, 0), L(-s * .2, -s * .3), L(-s * .1, 0)]); },
  floco(k, p, s) { for (const [w, cor] of [[9, p.P[0]], [4, p.P[p.ci]]]) for (let i = 0; i < 3; i++) { const a = p.rot + i * PI / 3, c = cos(a) * s * .7, d = sin(a) * s * .7; traco(k, [[p.x - c, p.y - d], [p.x + c, p.y + d]], w, cor); } },
  fumo(k, p, s, u) { fumaca(k, p.x, p.y, p.s * (.75 + u) * 1.35, p.P[p.ci], (u < .15 ? u / .15 : 1 - (u - .15) / .85) * .9, (p.sd | 0) % 2); },
};
// pontos do cipó: sai das costas, sobe em arco e desce na ponta; p = quanto já esticou
function cipoPts(q) {
  const f = q.f, H = alto(f), al = q.al, some1 = some(al), a = some1 ? f.mira || 0 : atan(al.y - f.y, al.x - f.x), d = some1 ? q.alc : hyp(al.x - f.x, al.y - f.y), perto = !some1 && d <= q.alc + al.raio + 20 && abs(atan(sin(a - (f.mira || 0)), cos(a - (f.mira || 0)))) < 1.5;
  let ex, ey; if (q.ti != null && q.fim) [ex, ey] = q.fim; else if (perto) { [ex, ey] = meio(al); } else { ex = f.x + cos(f.mira || 0) * q.alc; ey = f.y - (f.z || 0) - H * .4 + sin(f.mira || 0) * q.alc; }
  const x0 = f.x - cos(a) * f.raio * .35, y0 = f.y - (f.z || 0) - H * .5, rec = q.ti == null ? 0 : clamp((q.t - q.ti - .16) / .2, 0, 1), p = q.ti == null ? sai((q.t - .015) / .095) : 1 - rec * rec;
  const dx = ex - x0, dy = ey - y0, L = hyp(dx, dy) || 1, lado = abs(dx) < L * .25 ? [dx >= 0 ? -1 : 1, -.35] : [0, -1], sobe = (L * .35 + H * .55) * (q.ti == null ? 1.25 - p * .25 : 1), mx = (x0 + ex) / 2 + lado[0] * sobe, my = (y0 + ey) / 2 + lado[1] * sobe;
  const pts = [], n = 16, tb = q.ti == null ? 9 : q.t - q.ti, bal = 13 * (q.bate || .5) * Math.exp(-tb * 11);   // onda do estalo que volta pelo cipó
  for (let i = 0; i <= n; i++) { const u = i / n * p, v = 1 - u, o = sin(i * 1.1 - tb * 60) * bal * sin(i / n * PI); pts.push([v * v * x0 + 2 * u * v * mx + u * u * ex + o * -dy / L, v * v * y0 + 2 * u * v * my + u * u * ey + o * dx / L]); }
  if (q.ti == null) q.fim = [ex, ey]; q.acabou = rec >= 1; return pts;
}
// clarão redondo e macio, somado à cena (v178)
export function halo(k, tipo, x, y, r, a) { const C = LUZ[tipo] || LUZ.NORMAL; if (OPC.calmo) a *= .5; k.save(); k.globalCompositeOperation = 'lighter'; k.globalAlpha *= clamp(a, 0, 1); k.drawImage(brilho(C[0], C[1], C[2]), x - r, y - r, r * 2, r * 2); k.restore(); }
const DES = {
  // v179: camada de uma cena própria de golpe (px_cena.js); segue o lutador e some macio quando acaba
  cena(k, q, u) { const E = q.E, f = q.seg; if (f && !some(f)) { const [x, y] = meio(f); E.x = x; E.y = y; E.gy = f.y - (f.z || 0); } k.save(); if (q.sai != null) k.globalAlpha = clamp((q.d - q.t) / .16, 0, 1); q.des(k, u, q.t, E); k.restore(); },
  energia(k, q, u) { const p = q.fn(q, u); if (!p) return; const s = p[2] * sai(q.t / q.ent) * (u > .8 && !q.dura ? 1 - (u - .8) * 4 : 1); if (s < 2) return; halo(k, q.tipo, p[0], p[1], s * 3.4, .55); cometa(k, q.mat, q.P, p[0], p[1], s, p[3] || 0, q.t, { cauda: q.cauda ?? .6, luz: OPC.calmo ? 0 : .3 }); },
  roda(k, q, u) { const R = lerp(q.r0, q.r1, sai(u * 1.05)), al = u > .55 ? 1 - (u - .55) / .45 : 1, h = q.h * (.5 + .5 * sai(u * 3)) * (1 - max(0, u - .5) * .9); if (R < 6 || h < 3) return; const g = k.globalAlpha; k.globalAlpha = g * al; roda(k, q.mat, q.P, q.x, q.y, R, q.ach, h, q.t, { empe: q.empe, luz: OPC.calmo ? 0 : .22 }); k.globalAlpha = g; },
  batida(k, q, u) { const v = q.rev ? 1 - u : u, R = q.R * (q.rev ? 1 - u * .45 : 1); if (q.tipo) halo(k, q.tipo, q.x, q.y, R * 1.5, (q.rev ? .3 + u * .4 : .95 * (1 - u) * (1 - u)) * q.al); batida(k, q.mat, q.P, q.x, q.y, R, v, q.a || 0, q.al, OPC.calmo ? 0 : q.luz * (1 - v)); },
  pt(k, p, u) { let s = p.s; if (u > .7) s *= 1 - (u - .7) / .3; if (s >= 3 || p.forma === 'fumo') { const F = FORMA[p.forma]; F ? F(k, p, s, u) : figura(k, p.forma, p.x, p.y, s, p.rot, p.P, { t: p.t, sd: p.sd, u: 1 }); } },
  fig(k, q, u) { const p = q.fn ? q.fn(q, u) : [q.x, q.y, q.s, q.a]; if (!p) return; let s = p[2] * (q.ent ? sai(q.t / q.ent) : 1); if (u > .75 && !q.dura) s *= 1 - (u - .75) / .25; const o = { t: q.t, u: p[4] ?? 1, sd: q.sd, fl: q.fl, ach: q.ach }; if (q.rs && s > 12 && u < .8) cometa(k, q.rs, q.P, p[0], p[1], s * 1.12, q.ra, q.t + q.sd, { cauda: .85, al: min(1, (1 - u) * 3) * .95, luz: OPC.calmo ? 0 : .35, sd: q.sd | 0 }); if (q.mt && s > 12) veste(k, q.mt, q.P, p[0], p[1], s, q.t + q.sd, (z, x, y, r) => figura(z, q.n, x, y, r, p[3], q.P, o), OPC.calmo ? 0 : .5); else figura(k, q.n, p[0], p[1], s, p[3], q.P, o); },
  // jorro que sobe do chão: água, luz, terra ou fogo
  coluna(k, q, u) { const mj = { luz: 'luz', chama: 'fogo', agua: 'agua' }[q.est]; if (mj) { const s = u < .22 ? sai(u / .22) : 1, some = u > .6 ? (1 - u) / .4 : 1, H = (q.est === 'luz' ? q.h * 1.15 : q.h * 1.25), w = q.w * (q.est === 'luz' ? .62 : .8) * (.45 + .55 * some), ga = k.globalAlpha; k.globalAlpha = ga * min(1, some * 1.6);   // v178: a coluna é um jato da mesma matéria, de pé
      if (q.est === 'luz') jorro(k, mj, q.P, q.x, q.y - H, PI / 2, H * s, w, q.t, { luz: OPC.calmo ? 0 : .3, vel: 1200, fim: .3 }); else { jorro(k, mj, q.P, q.x, q.y, -PI / 2, H * s, w, q.t, { luz: OPC.calmo ? 0 : .25, vel: 700, fim: 1.4 }); batida(k, mj, q.P, q.x, q.y - H * s, w * 1.9, (q.t * 2.2) % 1, 0, .85, 0); }
      batida(k, q.est === 'luz' ? 'choque' : mj, q.P, q.x, q.y, w * 2.4, min(.99, u * 1.2), 0, .9, 0); k.globalAlpha = ga; return; }
    const P = q.P, h = q.h * (u < .3 ? sai(u / .3) : 1 - Math.pow((u - .3) / .7, 2)), w = q.w * (1 - u * .35), t = q.t * 16 + q.sd; if (h < 8) return;
    if (q.est === 'luz') { for (const [o, c] of [[1, 2], [.68, 3], [.34, 4]]) { k.fillStyle = P[c]; const m = w * o * (1 - u * u); k.fillRect(q.x - m, q.y - q.h, m * 2, q.h); k.beginPath(); k.ellipse(q.x, q.y, m, m * .4, 0, 0, TAU); k.fill(); } return; }
    if (q.est === 'chama') { for (let i = 0; i < 4; i++) { const v = i / 4; figura(k, 'chama', q.x + sin(t * .6 + i * 2) * w * .18, q.y - h * v - w * .3, w * (1 - v * .55), -PI / 2, P, { t: q.t, sd: i * 3 + q.sd }); } return; }
    const l = o => { k.beginPath(); k.moveTo(q.x - w - o, q.y + 4 + o); for (let i = 0; i <= 6; i++) { const v = i / 6; k.lineTo(q.x - w * (1 - v * .45) - o + sin(t + i * 1.7) * 5, q.y - h * v); } for (let i = 6; i >= 0; i--) { const v = i / 6; k.lineTo(q.x + w * (1 - v * .45) + o + sin(t + i * 2.1) * 5, q.y - h * v); } k.lineTo(q.x + w + o, q.y + 4 + o); k.closePath(); k.fill(); };
    k.fillStyle = P[0]; l(OUT); k.fillStyle = P[1]; l(0); k.fillStyle = P[2]; l(-w * .28); k.fillStyle = P[3]; l(-w * .6); for (const o of [OUT, 0]) for (let i = 0; i < 9; i++) { const v = i / 4 - 1, a = v * w * 1.15, r = w * (.2 + .1 * hs(i, 3)), y = q.y - h - w * .5 * (1 - v * v) + sin(t * .7 + i * 2.3) * 5 + abs(v) * w * .35; k.fillStyle = o ? P[0] : P[q.est === 'terra' ? 2 + i % 2 : abs(v) > .6 ? 2 : 3]; disco(k, q.x + a, y, r + o); } k.fillStyle = P[q.est === 'terra' ? 3 : 4]; k.fillRect(q.x - w * .35, q.y - h - w * .3, w * .5, w * .16); },
  racha(k, q, u) { const a = sai(u * 5), b = clamp((u - .55) / .45, 0, 1); for (const [w, c] of [[9, q.P[0]], [4, q.P[q.ci ?? 1]]]) for (const p of q.L) { const n = Math.ceil(p.length * a), i0 = Math.floor(p.length * b); if (n - i0 > 1) traco(k, p.slice(i0, n).map(z => [q.x + z[0], q.y + z[1]]), w, c); } },
  cupula(k, q, u) { const [x, y] = q.f ? meio(q.f) : [q.x, q.y], r = q.r * (u < .15 ? sai(u / .15) : 1), P = q.P, f = u > .75 ? (u - .75) / .25 : 0; k.fillStyle = P[3]; pontilhado(k, x, y, r, r, .72 + f * .28, 3); k.lineCap = 'butt'; for (const [w, c] of [[15, 0], [8, 2], [3, 4]]) { k.strokeStyle = P[c]; k.lineWidth = w * (1 - f * .8); k.beginPath(); k.arc(x, y, r, 0, TAU); k.stroke(); } k.strokeStyle = P[4]; k.lineWidth = 7 * (1 - f); k.beginPath(); k.arc(x, y, r * .8, -2.5 + q.t * 2.2, -1.5 + q.t * 2.2); k.stroke(); },
  raio(k, q, u) {
    let w = q.w * (u < .25 ? 1 : 1 - (u - .25) * .95), i0 = 0; const f = Math.min(q.fs.length - 1, Math.floor(u * q.fs.length)); let F = q.fs[f]; if (!F) return; let pts = F.pts;
    if (q.cresce) { const n = max(2, Math.ceil(pts.length * clamp(q.t / q.cresce, 0, 1))); pts = pts.slice(0, n); }
    if (u > .6 && pts.length > 5) { i0 = Math.floor((u - .6) / .4 * (pts.length - 3)); pts = pts.slice(i0); }   // apaga de quem lançou para o alvo
    if (!i0) for (const r of F.ramos) raioCam(k, q.P, r, w * .5); raioCam(k, q.P, pts, w);
  },
  descarga(k, q, u) { if (some(q.f)) return; const [x, y] = meio(q.f), H = alto(q.f), pa = OPC.calmo ? .3 : .11, sd = Math.floor(q.t / pa) + q.sd, w = 6 * (1 - u * .4); for (let i = 0; i < q.n * (1 - u * .5); i++) { const a = hs(sd, i) * TAU, b = a + (hs(sd, i + 9) < .5 ? -1 : 1) * rrs(sd, i, .6, 1.1), p = []; for (let j = 0; j <= 4; j++) { const v = j / 4, z = lerp(a, b, v), r = H * (j % 2 ? .56 : .3) + hs(sd + j, i) * 8; p.push([x + cos(z) * r * .85, y + sin(z) * r]); } raioCam(k, q.P, p, w); } },
  onda(k, q, u) { const r = max(0, lerp(q.r0, q.r1, sai(u))), w = q.w * (1 - u * .9); if (w < 2) return; k.globalAlpha *= u < .5 ? 1 : 1 - (u - .5) * 1.7; ondaTorta(k, q.x, q.y, r, r * q.ach, w * 1.5, [q.P[0], q.P[q.ci], q.P[4]], q.sd ??= rnd() * 99); },
  corte(k, q, u) {   // meia-lua fina que varre e afina
    const L = local(q.x, q.y, q.a), a = sai(u / .35), b = clamp((u - .4) / .6, 0, 1), x0 = lerp(-q.len, q.len, b), x1 = lerp(-q.len, q.len, a), w = q.w * (1 - b * .6), cv = q.len * .28; if (x1 - x0 < 8) return;
    const f = (o, g) => { k.beginPath(); k.moveTo(...L(x0 - o, cv)); k.quadraticCurveTo(...L((x0 + x1) / 2, -cv - w * g - o), ...L(x1 + o, cv)); k.quadraticCurveTo(...L((x0 + x1) / 2, -cv + w * g + o), ...L(x0 - o, cv)); k.fill(); }; k.fillStyle = q.P[0]; f(OUT, 1.6); k.fillStyle = q.P[3]; f(0, 1.6); k.fillStyle = q.P[4]; f(-4, .7); },
  raia(k, q, u) { const a = lerp(q.r0, q.r1, sai(u * 1.6)), b = lerp(q.r0, a, clamp((u - .25) / .75, 0, 1)), L = local(q.x, q.y, q.a), w = q.w * (1 - u * .6); if (a - b < 6) return; const m = b + (a - b) * .68; for (const [z, c, al] of [[1, q.P[2], .75], [.62, q.P[3], 1], [.3, q.P[4], 1]]) { k.globalAlpha = al * (u > .7 ? (1 - u) / .3 : 1); k.fillStyle = c; poli(k, [L(b, 0), L(m, -w * z), L(a, 0), L(m, w * z)]); } k.globalAlpha = 1; },   // v178: risco de luz que afina, sem contorno
  clarao(k, q, u) { const r = q.R * (1 - u * .4); k.fillStyle = q.P[3]; disco(k, q.x, q.y, r); k.fillStyle = q.P[4]; disco(k, q.x, q.y, r * .74); },
  estrela(k, q, u) { const R = q.R * (u < .3 ? sai(u / .3) : 1 - (u - .3) * .9), r = R * (q.n > 4 ? .36 : .16) * (1 - u * .4); if (R < 5) return; k.globalAlpha = u > .6 ? (1 - u) / .4 : 1; k.fillStyle = q.P[2]; estrela(k, q.x, q.y, q.n, R, r * 1.25, q.rot); k.fillStyle = q.P[3]; estrela(k, q.x, q.y, q.n, R * .86, r, q.rot); k.fillStyle = q.P[4]; estrela(k, q.x, q.y, q.n, R * .62, r * .7, q.rot); k.globalAlpha = 1; },   // v178: brilho de pontas finas, sem contorno preto
  marca(k, q, u) { const s = sai(u * 6); mancha(k, q.x, q.y, q.rx * 1.3 * s, q.rx * .55 * s, q.P[q.ci], .62 * (1 - max(0, (u - .3) / .7))); },
  chicote(k, q) {
    const pts = cipoPts(q), n = pts.length - 1, P = q.P, w = i => max(5, q.w * (1 - i / n * .6)); if (hyp(pts[n][0] - pts[0][0], pts[n][1] - pts[0][1]) < 6) return;
    const linha = (o, c, dy) => { for (let i = 0; i < n; i++) traco(k, [[pts[i][0], pts[i][1] + dy], [pts[i + 1][0], pts[i + 1][1] + dy]], w(i) * o[0] + o[1], c, 'round'); };
    linha([1, OUT * 2], P[0], 0); for (let i = 3; i < n; i += 3) { const a = atan(pts[i + 1][1] - pts[i - 1][1], pts[i + 1][0] - pts[i - 1][0]) + (i % 2 ? -.9 : .9), s = 13 * (1 - i / n * .3); folha(k, pts[i][0] + cos(a) * s, pts[i][1] + sin(a) * s, a, s, P, i % 2 ? 2 : 3); }
    linha([1, 0], P[1], 0); linha([.66, 0], P[2], -1); linha([.26, 0], P[3], -2); const a = atan(pts[n][1] - pts[n - 1][1], pts[n][0] - pts[n - 1][0]); folha(k, pts[n][0] + cos(a) * 6, pts[n][1] + sin(a) * 6, a, 14, P, 3);
  },
  cristais(k, q, u) { const g = sai(q.t / .09), tr = u > .72 ? sin(q.t * 90) * 2 : 0; for (const c of q.L) if (!!c.tras === !!q.tras) { const h = c.h * g, x = q.x + c.x + tr, y = q.y + (c.tras ? -6 : 6), L = local(x, y, c.a), w = c.w * (.6 + .4 * g), P = q.P;
    k.fillStyle = P[0]; poli(k, [L(-4, -w - OUT), L(h * .7, -w - OUT), L(h + OUT * 2, 0), L(h * .7, w + OUT), L(-4, w + OUT)]); k.fillStyle = P[2]; poli(k, [L(0, -w), L(h * .7, -w), L(h, 0), L(h * .7, w), L(0, w)]); k.fillStyle = P[3]; poli(k, [L(0, -w), L(h * .7, -w), L(h, 0), L(h * .62, w * .1), L(0, w * .1)]); k.fillStyle = P[4]; poli(k, [L(h * .1, -w * .7), L(h * .66, -w * .7), L(h * .8, -w * .1), L(h * .1, -w * .25)]); } },
};
const rrs = (sd, i, a, b) => lerp(a, b, hs(sd, i + 5));
function formaRaio(q) {   // o caminho nasce pronto (idade zero): aparece junto com o dano mesmo na pausa do impacto
  if (q.f) { const f = q.f, al = q.al, m = f.mira || 0, ok = !some(al) && hyp(al.x - f.x, al.y - f.y) <= q.alc && abs(atan(sin(atan(al.y - f.y, al.x - f.x) - m), cos(atan(al.y - f.y, al.x - f.x) - m))) < .55, [x, y] = meio(f), e = ok ? meio(al) : [f.x + cos(m) * q.alc, y + sin(m) * q.alc], a = atan(e[1] - y, e[0] - x); q.x0 = x + cos(a) * f.raio * .7; q.y0 = y + sin(a) * f.raio * .7; [q.x1, q.y1] = e; }
  q.fs = []; for (let i = 0; i < q.formas; i++) { const pts = zigue(q.x0, q.y0, q.x1, q.y1, q.passo, q.amp), ramos = [], ang = atan(q.y1 - q.y0, q.x1 - q.x0); if (q.desvio) pts.forEach((p, j) => { const o = q.desvio * sin(j / (pts.length - 1) * PI); p[0] += -sin(ang) * o; p[1] += cos(ang) * o; });
    if (pts.length > 4) for (let j = 0; j < q.ramos; j++) { const b = pts[1 + (rnd() * (pts.length - 3) | 0)], a = ang + (j % 2 ? 1 : -1) * rr(.5, 1), l = rr(40, 90); ramos.push(zigue(b[0], b[1], b[0] + cos(a) * l, b[1] + sin(a) * l, 24, 9)); } q.fs.push({ pts, ramos }); }
}

// ---------------------------------------------------------------- eventos do motor
const ATO = new Map();   // último golpe novo de cada lutador: { c, g, espera } — espera = ação já saiu e ainda não se sabe se acertou
const DESV = new Map(); let PIL = null;   // quem acabou de desviar; último golpe de pilares
const mesmo = (a, b) => a.nome === b.nome;   // no online o golpe chega como outro objeto
const toca = (s, k = 1) => { if (s && HOOK.som) HOOK.som(s[0], s[1] * k, s[2], s[3] || 0); };
const somDe = (M, g) => M.som || (M.som = M.sons ? M.sons(HOOK.sons ? HOOK.sons(g.nome) : [], g) : {});
const ato = (f, g) => { let o = ATO.get(f); const c = contexto(f, LL.outro(f), g); if (!o || !mesmo(o.g, g)) ATO.set(f, o = { c, g }); else Object.assign(o.c, c); return o; };
const espera = o => { o.espera = true; o.tE = 0; };
function evento(e, L) {
  LL = L || LL; if (!LL) return; const g = e.g || (e.p && e.p.g);
  if (e.tipo === 'desviou') { DESV.set(e.f, T); return; }
  if (e.tipo === 'pilar') { if (PIL && MODELOS[PIL.g.nome].pilar) MODELOS[PIL.g.nome].pilar(PIL.c, e); return; }
  if (e.tipo === 'interrompe') { const o = ATO.get(e.f); if (o) o.si = null; return; }
  if (e.tipo === 'imune' && tem(g)) { for (const o of ATO.values()) if (o.c.al === e.f && mesmo(o.g, g) && (o.espera || g.forma === 'proj' || o.dash)) { o.espera = false; o.c.bateu = 1; const M = MODELOS[g.nome]; M.nada({ ...o.c, ...contexto(o.c.f, e.f, g), cipo: o.c.cipo }); toca(somDe(M, g).imp, .4); } for (const q of TIROS.values()) if (mesmo(q.g, g)) q.fim = 1; return; }
  if (!tem(g)) return; const M = MODELOS[g.nome]; if (e.tipo !== 'proj' && e.tipo !== 'estoura' && !LL.times.some(t => t.includes(e.f))) return;
  if (e.tipo === 'golpe') { const c = contexto(e.f, LL.outro(e.f), g), ant = ATO.get(e.f), o = { c, g, espera: false, t0: ant && ant.canal && mesmo(ant.g, g) && T - ant.t0 < 2.6 ? ant.t0 : T }; ATO.set(e.f, o); if (g.forma === 'si') o.si = { t: 0, d: .25 }; if (g.forma === 'pilares') PIL = o; M.prep(c); toca(somDe(M, g).ini); if (M.linha && HOOK.soSom) HOOK.soSom(g.nome); }
  else if (e.tipo === 'canal') { const o = ato(e.f, g); if (!(T - o.t0 < .1)) o.t0 = T; o.canal = g.forma !== 'si'; o.si = { t: 0, d: (e.f.canal && e.f.canal.tot) || 2, canal: 1, carga: g.forma !== 'si' }; }
  else if (e.tipo === 'raio' || e.tipo === 'corte') { const o = ato(e.f, g); M.acao(o.c, e); if (!M.movido) espera(o); }
  else if ((e.tipo === 'onda' || e.tipo === 'cone' || e.tipo === 'area') && M[e.tipo]) M[e.tipo](ato(e.f, g).c, e);
  else if (e.tipo === 'proj' && e.p && M.lanca) TIROS.set(e.p, M.lanca(e.p));
  else if (e.tipo === 'estoura') { for (const q of TIROS.values()) if (mesmo(q.g, g) && hyp(q.p.x - e.x, q.p.y - e.y) < 40) { q.fim = 1; M.erra({ x: e.x, y: e.y, gy: e.y + 30, H: 80, g, ang: 0 }); toca(somDe(M, g).imp, .4); break; } }
  else if (e.tipo === 'acerto' && e.alvo && e.f) { const o = ATO.get(e.f), meu = o && mesmo(o.g, g), c = { ...(meu ? o.c : {}), ...contexto(e.f, e.alvo, g) }, v = nivel(e); if (o) o.espera = false; for (const q of TIROS.values()) if (q.p.id === e.pid) q.fim = 1;
    if (M.lanca) { c.ax = c.x; c.ay = c.y; } bate(M, g, meu ? o : null, c, v); }
}
// n = quantas vezes este mesmo golpe já pegou (vários acertos e pulsos de feixe): só o primeiro tem o impacto cheio
function bate(M, g, o, c, v) {
  let n = 0; if (o) { o.c.bateu = 1; n = o.n || 0; o.n = n + 1; } c.n = n; v.n = n; const S = somDe(M, g);
  const topo = g.forma === 'feixe';
  if (n && M.leve) { com(topo, ate(o, g, .16), () => M.leve(c, v)); if (g.forma !== 'feixe') toca(S.imp, .6); return; }
  com(topo, ate(o, g, .4), () => { M.impacto(c, v); M.resto(c, v); }); toca(S.imp, v.fraco ? .7 : 1);
}
function update(dtv, L, dt = dtv) {
  LL = L || LL; passo(3); if (LL && LL.f) for (const f of LL.f) if (f && f.golpes && AQ.get(f.lado) !== f.golpes) { AQ.set(f.lado, f.golpes); aquece(f.golpes); if (HOOK.materia) HOOK.materia(f.golpes); } if (!LL || !(dt > 0)) return; T += dt;
  for (const f of LL.f) if (f && !f.fora && f.preparo && tem(f.preparo.g) && !(LL.oculto && LL.oculto(f))) MODELOS[f.preparo.g.nome].carrega(f, dt);   // telégrafo da IA: mostra o que vem
  for (const f of LL.f) if (f && f.dash && tem(f.dash.g) && MODELOS[f.dash.g.nome].trilha) { const o = ato(f, f.dash.g); if (o.dash !== f.dash) { o.dash = f.dash; o.c.bateu = 0; } if (dtv > 0) MODELOS[o.g.nome].trilha(o.c, dtv); }
  for (const f of LL.f) if (f && f.feixe && tem(f.feixe.g) && MODELOS[f.feixe.g.nome].corpo && dtv > 0) MODELOS[f.feixe.g.nome].corpo(ato(f, f.feixe.g).c, dtv);
  for (const [f, o] of ATO) { const M = MODELOS[o.g.nome];
    if (o.espera && (o.tE += dt) > .001) { o.espera = false; o.c.bateu = 1; M.erra(o.c); toca(somDe(M, o.g).imp, .4); }
    if (o.dash && !f.dash) { o.dash = null; if (!o.c.bateu) { o.c.bateu = 1; M.erra({ ...o.c, x: f.x, y: meio(f)[1], gy: f.y }); } }
    if (o.si) { const s = o.si; if (some(f)) o.si = null; else if (dtv > 0) { s.t += dtv; if (s.canal && M.canal && s.t < s.d) M.canal(o.c, dtv, s.t / s.d); if (s.t >= s.d) { o.si = null; if (!s.carga && M.efeito) { Object.assign(o.c, contexto(f, LL.outro(f), o.g)); com(false, ate(o, o.g, .3), () => M.efeito(o.c)); toca(somDe(M, o.g).imp); } } } }
    if (!LL.f.includes(f)) ATO.delete(f); }
  for (const [p, q] of TIROS) { const M = q.M; if (p.morto || q.fim || !LL.proj.includes(p)) {
      if (!q.fim) { const al = p.dono && LL.outro(p.dono), c = { ...contexto(p.dono, al, q.g), n: 0 };   // golpe de status não avisa que pegou: vale o projétil ter sumido em cima do alvo
        if (q.g.cat === 'S' && !some(al) && hyp(p.x - c.x, p.y - c.y) < al.raio * 1.4 + p.r + 24 && !(T - (DESV.get(al) ?? -9) < .1)) { M.impacto(c, { m: 1, st: 1 }); M.resto(c, { m: 1, st: 1 }); toca(somDe(M, q.g).imp); }
        else { M.erra({ ...c, x: p.x, y: p.y, gy: p.y + (p.dono ? p.dono.raio * .6 : 26), H: 80 }); toca(somDe(M, q.g).imp, .4); } }
      TIROS.delete(p); continue; } q.t += dtv; if (dtv > 0) M.voa(q, dtv); }
  for (let i = IT.length - 1; i >= 0; i--) { const q = IT[i]; q.t += dt; if (q.t < 0) continue;
    if (q.k === 'chicote' ? q.acabou || some(q.f) || (q.ti == null && q.t > .3) : q.t >= q.d || (q.vai && !q.vai(q))) { IT.splice(i, 1); if (q.fim && q.k === 'cristais') q.fim(q.x, q.y); continue; }
    if (q.k === 'raio' && !q.fs) formaRaio(q);
    else if (q.k === 'emissor') { q.ac += dt * q.taxa; while (q.ac >= 1) { q.ac--; com(q.cam === 'topo', q.ate ?? Infinity, () => q.fn(q)); } }
    else if (q.k === 'cristais') { if (q.al) { if (some(q.al)) q.t = q.d; else { q.x = q.al.x; q.y = q.al.y - (q.al.z || 0); } } }
    else if (q.k === 'fig') { if (!q.fn) { const f = max(0, 1 - q.dr * dt); q.vx *= f; q.vy = q.vy * f + q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.vr * dt; } }
    else if (q.k === 'pt') { const f = max(0, 1 - q.dr * dt); q.vx *= f; q.vy = q.vy * f + q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot = q.seg ? atan(q.vy, q.vx) : q.rot + q.vr * dt; if ((q.forma === 'folha' || q.bal) && q.t > .25) q.x += sin(T * 6 + q.sd) * 34 * dt;
      if (q.gy != null && q.vy > 0 && q.y >= q.gy) { q.y = q.gy; if (q.forma === 'folha' || q.vy < 160 || q.qk) { q.vx = q.vy = q.vr = q.g = 0; } else { q.qk = 1; q.vy *= -.3; q.vx *= .5; } } } }
}
function desenhar(c, cam) {
  const tiros = cam === 'frente' && TIROS.size, vai = IT.some(q => q.cam === cam && q.t >= 0); if (!tiros && !vai && !(cam === 'frente' && IT.some(q => q.k === 'raio' && !q.fs))) return;
  const k = Pix.abrir(c); try { k.save();
    for (const q of IT) { if (q.cam !== cam || q.t < 0) continue; k.globalAlpha = 1; k.globalCompositeOperation = 'source-over'; if (q.k === 'raio' && !q.fs) formaRaio(q); if (q.k === 'descarga' && q.sd == null) q.sd = rnd() * 999 | 0; const d = DES[q.k]; if (d) d(k, q, clamp(q.t / q.d, 0, 1)); }
    k.globalAlpha = 1; k.globalCompositeOperation = 'source-over'; if (tiros) for (const q of TIROS.values()) { const { p, len, w, t, M } = q; if (M.pinta) { M.pinta(k, q); continue; } const a = atan(p.vy, p.vx), g = .4 + .6 * sai(t / .1), P = M.P; for (const [u, v, e] of [[-26, -21, .72], [-34, 20, .66], [0, 0, 1]]) { const o = sin(T * 16 + v) * 3, L = local(p.x, p.y, a)(u, v + o); lanca(k, L[0], L[1], a, len * e * g, w * e * g, P); } }
    k.restore(); } finally { Pix.fechar(c, k); }
}
// v178: abre a luta com os desenhos dos golpes já a caminho
const AQ = new Map();
export const aquece = golpes => { const L = golpes.filter(g => tem(g)).flatMap(g => MODELOS[g.nome].folhas || []); for (const e of [0, 1]) for (const x of L) if ((x[0] === 'e') === !!e) pede(...x); };   // primeiro os corpos dos golpes, depois as batidas
export const vivos = () => IT.length + TIROS.size;   // para os testes: tem de voltar a zero
export const camada = registrar({ cobre: tem, evento, update, desenhar, limpar() { IT = []; TIROS.clear(); ATO.clear(); DESV.clear(); PIL = null; } });

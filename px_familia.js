// px_familia.js — v171: transforma uma linha curta ("soco punho n=2 cr") em golpe completo: preparo, ação, impacto e resíduo.
// Cada tipo tem a sua língua em TIPO (cores, formas, jeito de se mover, marca no chão); cada golpe escolhe o gesto, a figura e os detalhes.
// As linhas ficam em px_golpes.js. Só desenho: dano, mira e tempo continuam no motor.js.
import { MODELOS, PAL, peca, nucleo, alvoDe, halo } from './px_modelo.js';
import { cometa } from './energia.js';
import { folhasDoJato } from './jatos.js';
import { folhasDe } from './cenas_folhas.js';
import { figura } from './px_figuras.js';
import { OPC } from './pxopc.js';
import { CENAS, encena } from './px_cena.js';
const { TAU, PI, sin, cos, abs, max, min, hyp, atan, clamp, lerp, sai, rnd, rr, hs, alto, meio, some, forca, destaque } = nucleo;
const pega = v => v[rnd() * v.length | 0], sg = a => cos(a) < -.01 ? -1 : 1;

// ---------------------------------------------------------------- a língua de cada tipo
// f: formas das partículas; v/d/s: velocidade, duração, tamanho; g: gravidade; dr: freio; sobe: solta para cima; imp: a assinatura do impacto; fim: o que sobra
const chuvisco = (c, P, forma, o) => peca.emissor({ taxa: o.taxa || 9, d: o.d || .5, dl: o.dl ?? .1, fn: () => peca.particula({ forma, x: c.x + rr(-.55, .55) * c.H, y: o.chao ? c.gy - rr(0, 8) : c.y + rr(-.45, .45) * c.H, vx: rr(-30, 30), vy: o.vy ? rr(o.vy * .5, o.vy) : 0, g: o.g || 0, dr: o.dr || 0, vr: o.vr ?? 3, s: rr(o.s0 || 8, o.s1 || 14), d: o.dp || .45, P, ci: o.ci ?? 3, gy: o.g > 0 ? c.gy : null, bal: o.bal, rot: o.rot ?? rnd() * TAU }) });
export const TIPO = {
  NORMAL: { f: ['bloco', 'fumo'], v: [150, 430], d: [.3, .55], s: [8, 15], g: 420, dr: 1, ci: [3, 4], mk: [PAL.CINZA, 1], carga: 'bloco', tr: 'fumo', ini: 'PRSFX- Pound.wav',
    imp(c, R, v) { peca.estrela({ x: c.x, y: c.y, R: R * 1.25, n: 6, rot: .3, P: this.P, d: .24 }); poeira(c, 5, R); }, fim: c => poeira(c, 3, c.H * .4, .15) },
  FIRE: { f: ['chama', 'bloco'], v: [90, 330], d: [.4, .75], s: [14, 26], g: -260, dr: 1.8, ci: [2, 3, 4], sobe: 1, mk: [PAL.CINZA, 0], carga: 'chama', tr: 'chama',
    imp(c, R, v) { const n = v.fraco ? 4 : 7; for (let i = 0; i < n; i++) { const a = i / n * TAU - PI / 2; peca.fig({ n: 'chama', x: c.x + cos(a) * R * .35, y: c.y + sin(a) * R * .35, vx: cos(a) * R * 3.4, vy: sin(a) * R * 3 - 60, dr: 4, s: R * rr(.34, .5), a, d: rr(.36, .5), P: this.P }); } peca.jorro(4, { forma: 'fumo', x: c.x, y: c.y - R * .3, r: R * .4, v0: 20, v1: 70, g: -120, d0: .5, d1: .8, s0: 10, s1: 18, P: PAL.CINZA, ci: [1, 2], dl: .15 }); },
    fim(c) { chuvisco(c, this.P, 'chama', { taxa: 14, d: .55, vy: -120, chao: 1, rot: -PI / 2, vr: 0, s0: 9, s1: 17 }); } },
  WATER: { f: ['gota', 'bolha'], v: [170, 430], d: [.45, .75], s: [9, 17], g: 900, dr: .4, ci: [2, 3, 4], sobe: 1, seg: 1, mk: [PAL.WATER, 2], carga: 'gota', tr: 'gota',
    imp(c, R, v) { for (const [k, dl] of [[1.5, 0], [1, .08]]) peca.onda({ x: c.x, y: c.gy, r1: R * k, w: 8, P: this.P, d: .45, dl }); const n = v.fraco ? 4 : 8; for (let i = 0; i < n; i++) { const u = i / (n - 1) - .5, a = -PI / 2 + u * 2.3; peca.fig({ n: 'gota', x: c.x + u * R * .8, y: c.y + R * .3, vx: cos(a) * R * 5.5, vy: sin(a) * R * 6.5, g: 1100, s: R * rr(.18, .3), a, d: .5, P: this.P }); } },
    fim(c) { chuvisco(c, this.P, 'gota', { taxa: 9, d: .4, g: 700, s0: 6, s1: 10, rot: PI / 2, vr: 0 }); } },
  ELECTRIC: { f: ['faisca', 'faisca'], v: [260, 620], d: [.2, .42], s: [14, 28], g: 300, dr: 0, ci: [3, 4], mk: [PAL.CINZA, 0], carga: 'faisca', tr: 'faisca',
    imp(c, R, v) { const n = v.fraco ? 3 : 6, a0 = rnd() * TAU; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU + rr(-.2, .2), l = R * rr(1.2, 1.8); peca.raio({ x0: c.x + cos(a) * R * .25, y0: c.y + sin(a) * R * .25, x1: c.x + cos(a) * l, y1: c.y + sin(a) * l * .85, passo: 26, amp: 14, w: 7 * v.m, ramos: 0, formas: 2, d: rr(.2, .32), P: this.P }); } },
    fim(c, v) { if (!v.fraco) peca.descarga({ f: c.al, n: 3, d: .7, dl: .08, P: this.P }); } },
  GRASS: { f: ['folha', 'bloco'], v: [140, 380], d: [.7, 1.05], s: [12, 18], g: 130, dr: 2.4, ci: [2, 3], mk: [PAL.GRASS, 1], carga: 'folha', tr: 'folha',
    imp(c, R, v) { const n = v.fraco ? 4 : 8, w = rnd() * TAU; for (let i = 0; i < n; i++) { const a0 = w + i / n * TAU; peca.fig({ n: 'petala', s: R * .3, P: this.P, d: .42, fn: (q, u) => { const a = a0 + u * 2.2, r = R * (.25 + sai(u * 1.3) * .95); return [c.x + cos(a) * r, c.y + sin(a) * r * .85, R * .28 * (1 - u * .4), a + 1.2]; } }); } },
    fim(c) { chuvisco(c, this.P, 'folha', { taxa: 7, d: .4, vy: 20, g: 90, bal: 1, s0: 10, s1: 15, dp: .7 }); } },
  ICE: { f: ['caco', 'floco'], v: [170, 480], d: [.45, .75], s: [9, 17], g: 850, dr: .3, ci: [2, 3, 4], mk: [PAL.ICE, 3], carga: 'floco', tr: 'floco',
    imp(c, R, v) { if (!v.fraco) espetos(c, this.P, 5, .5 * v.m, .34); peca.jorro(5, { forma: 'fumo', x: c.x, y: c.gy - 6, r: R * .5, v0: 20, v1: 90, a0: -PI, a1: 0, d0: .4, d1: .6, s0: 11, s1: 18, P: this.P, ci: [3, 4] }); },
    fim(c) { chuvisco(c, this.P, 'floco', { taxa: 9, d: .45, vy: 40, s0: 8, s1: 13, ci: 4 }); } },
  FIGHTING: { f: ['bloco', 'faisca'], v: [260, 620], d: [.22, .42], s: [9, 18], g: 500, dr: .5, ci: [2, 3, 4], mk: [PAL.CINZA, 1], carga: 'faisca', tr: 'bloco',
    imp(c, R, v) { peca.estrela({ x: c.x, y: c.y, R: R * 1.5, n: 8, rot: .2, P: this.P, d: .26 }); peca.onda({ x: c.x, y: c.y, r1: R * 1.3, ach: 1, cam: 'frente', w: 9, P: this.P, d: .28 }); raias(c, this.P, v.fraco ? 4 : 8, R * .8, R * 1.9); },
    fim: c => poeira(c, 5, c.H * .45, .08) },
  POISON: { f: ['gota', 'bolha'], v: [110, 320], d: [.5, .85], s: [9, 16], g: 620, dr: .8, ci: [1, 2, 3], sobe: 1, seg: 1, mk: [PAL.POISON, 1], carga: 'bolha', tr: 'bolha',
    imp(c, R, v) { for (let i = 0; i < (v.fraco ? 3 : 6); i++) { const a = rnd() * TAU; peca.fig({ n: 'bolha', x: c.x + cos(a) * R * .5, y: c.y + sin(a) * R * .5, vx: cos(a) * R * 1.6, vy: sin(a) * R - 40, dr: 2, s: R * rr(.2, .38), d: rr(.35, .6), dl: i * .02, P: this.P }); } },
    fim(c) { chuvisco(c, this.P, 'bolha', { taxa: 10, d: .55, vy: -80, s0: 5, s1: 11, dp: .5 }); } },
  GROUND: { f: ['bloco', 'fumo'], v: [170, 460], d: [.45, .8], s: [9, 19], g: 1000, dr: .3, ci: [1, 2, 3], sobe: 1, mk: [PAL.GROUND, 1], carga: 'bloco', tr: 'bloco',
    imp(c, R, v) { if (!v.fraco) peca.racha({ x: c.x, y: c.gy, r: R * 1.6, P: this.P, d: .9 }); peca.coluna({ est: 'terra', x: c.x, y: c.gy, h: R * 1.1, w: R * .45, P: this.P, d: .42, cam: 'atras' }); poeira(c, 6, R, 0, this.P); }, fim(c) { poeira(c, 4, c.H * .5, .15, this.P); } },
  FLYING: { f: ['pena', 'fumo'], v: [150, 420], d: [.55, .95], s: [11, 18], g: 90, dr: 2.2, ci: [3, 4], mk: null, carga: 'fumo', tr: 'fumo', bal: 1,
    imp(c, R, v) { for (let i = 0; i < (v.fraco ? 2 : 4); i++) peca.corte({ x: c.x + rr(-.3, .3) * R, y: c.y + rr(-.4, .4) * R, a: c.ang + (i - 1.5) * .55, len: R * rr(.8, 1.3), w: R * .13, P: this.P, d: .28, dl: i * .03 }); peca.onda({ x: c.x, y: c.gy, r1: R * 1.5, w: 6, P: this.P, d: .35 }); },
    fim(c) { chuvisco(c, this.P, 'pena', { taxa: 6, d: .4, vy: 30, g: 60, bal: 1, s0: 10, s1: 15, dp: .7 }); } },
  PSYCHIC: { f: ['bloco', 'estrela5'], v: [60, 260], d: [.45, .8], s: [8, 15], g: -40, dr: 2.6, ci: [2, 3, 4], mk: null, carga: 'bloco', tr: 'anel',
    imp(c, R, v) { for (let i = 0; i < (v.fraco ? 2 : 3); i++) peca.onda({ x: c.x, y: c.y, r0: 6, r1: R * (1.7 - i * .4), ach: 1, cam: 'frente', w: 10, P: this.P, ci: 2 + i % 3, d: .42, dl: i * .07 }); peca.fig({ n: 'espiral', x: c.x, y: c.y, s: R * .8, vr: 5, d: .4, P: this.P }); },
    fim(c) { chuvisco(c, this.P, 'bloco', { taxa: 9, d: .5, vy: -60, s0: 6, s1: 11 }); } },
  BUG: { f: ['bloco', 'raiozinho'], v: [140, 420], d: [.4, .7], s: [7, 13], g: 60, dr: 2, ci: [2, 3, 4], mk: [PAL.BUG, 1], carga: 'bloco', tr: 'bloco', bal: 1,
    imp(c, R, v) { for (const s of [-1, 1]) peca.corte({ x: c.x, y: c.y, a: s * .8, len: R * 1.1, w: R * .16, P: this.P, d: .26, dl: s > 0 ? .04 : 0 }); enxame(c, this.P, v.fraco ? 4 : 9, R); }, fim(c) { enxame(c, this.P, 5, c.H * .4, .12); } },
  ROCK: { f: ['pedra', 'fumo'], v: [180, 480], d: [.5, .85], s: [10, 21], g: 1100, dr: .2, ci: [2, 3], sobe: 1, mk: [PAL.CINZA, 1], carga: 'pedra', tr: 'fumo',
    imp(c, R, v) { if (!v.fraco) peca.racha({ x: c.x, y: c.gy, r: R * 1.5, P: PAL.ROCK, d: .9 }); peca.estrela({ x: c.x, y: c.y, R: R * 1.1, n: 7, rot: .5, P: this.P, d: .2 }); poeira(c, 7, R * 1.1); }, fim: c => poeira(c, 4, c.H * .5, .18) },
  GHOST: { f: ['chama', 'fumo'], v: [50, 200], d: [.5, .9], s: [11, 21], g: -110, dr: 2.2, ci: [1, 2, 3], mk: [PAL.GHOST, 0], carga: 'chama', tr: 'fumo', bal: 1,
    imp(c, R, v) { const n = v.fraco ? 3 : 6, w = rnd() * TAU; for (let i = 0; i < n; i++) { const a0 = w + i / n * TAU; peca.fig({ n: 'chama', P: this.P, d: .55, dl: i * .015, fn: (q, u) => { const a = a0 + u * 3, r = R * (.2 + u * 1.05); return [c.x + cos(a) * r, c.y + sin(a) * r * .8 - u * R * .5, R * .34 * (1 - u * .4), -PI / 2]; } }); } peca.jorro(6, { forma: 'fumo', x: c.x, y: c.y, r: R * .5, v0: 20, v1: 80, g: -40, d0: .5, d1: .85, s0: 14, s1: 24, P: this.P, ci: [0, 1] }); },
    fim(c) { chuvisco(c, this.P, 'chama', { taxa: 6, d: .5, vy: -70, bal: 1, rot: -PI / 2, vr: 0, s0: 9, s1: 15, ci: 2 }); } },
  DRAGON: { f: ['chama', 'escama'], v: [140, 420], d: [.4, .7], s: [12, 22], g: -80, dr: 1.6, ci: [2, 3, 4], mk: [PAL.CINZA, 0], carga: 'chama', tr: 'chama',
    imp(c, R, v) { for (const s of [-1, 1]) for (let i = 0; i < (v.fraco ? 2 : 4); i++) peca.fig({ n: 'chama', P: s > 0 ? this.P : PAL.PSYCHIC, d: .45, dl: i * .025, fn: (q, u) => { const a = s * u * 4 + i * .5 + (s > 0 ? 0 : PI), r = R * (.25 + u); return [c.x + cos(a) * r, c.y + sin(a) * r * .85, R * .38 * (1 - u * .4), a + s * 1.4]; } }); peca.estrela({ x: c.x, y: c.y, R: R * 1.2, n: 6, P: this.P, d: .24 }); },
    fim(c) { chuvisco(c, this.P, 'chama', { taxa: 9, d: .45, vy: -110, rot: -PI / 2, vr: 0, s0: 9, s1: 15 }); } },
  DARK: { f: ['caco', 'fumo'], v: [140, 420], d: [.35, .65], s: [9, 17], g: 200, dr: 1.4, ci: [0, 1, 2], mk: [PAL.DARK, 0], carga: 'fumo', tr: 'fumo',
    imp(c, R, v) { const n = v.fraco ? 5 : 9; for (let i = 0; i < n; i++) { const a = i / n * TAU + rr(-.2, .2), r = R * 1.6; peca.particula({ forma: 'caco', x: c.x + cos(a) * r, y: c.y + sin(a) * r, vx: -cos(a) * r * 7, vy: -sin(a) * r * 7, rot: a + PI, s: R * .2, d: .13, P: this.P, ci: 1 }); } peca.estrela({ x: c.x, y: c.y, R: R * 1.45, n: 7, rot: rnd(), P: [this.P[2], this.P[1], this.P[0], this.P[0], this.P[1]], d: .3, dl: .05 }); },
    fim(c) { peca.jorro(5, { forma: 'fumo', x: c.x, y: c.y, r: c.H * .35, v0: 10, v1: 50, g: -50, d0: .5, d1: .8, s0: 13, s1: 21, P: this.P, ci: [0, 1], dl: .08 }); } },
  STEEL: { f: ['faisca', 'caco'], v: [240, 580], d: [.25, .5], s: [12, 24], g: 700, dr: .2, ci: [3, 4], mk: [PAL.CINZA, 1], carga: 'faisca', tr: 'faisca',
    imp(c, R, v) { for (let i = 0; i < (v.fraco ? 1 : 3); i++) peca.estrela({ x: c.x + rr(-.5, .5) * R, y: c.y + rr(-.5, .5) * R, R: R * rr(.7, 1.3), n: 4, P: this.P, d: .22, dl: i * .05 }); raias(c, this.P, 6, R * .7, R * 1.6); peca.jorro(6, { forma: 'faisca', x: c.x, y: c.y, v0: 260, v1: 560, g: 800, d0: .25, d1: .45, s0: 12, s1: 22, P: PAL.ELECTRIC, ci: [3, 4] }); },
    fim(c) { peca.emissor({ taxa: 9, d: .35, dl: .1, fn: () => peca.estrela({ x: c.x + rr(-.45, .45) * c.H, y: c.y + rr(-.45, .45) * c.H, R: rr(14, 24), P: this.P, d: .2 }) }); } },
  FAIRY: { f: ['estrela5', 'coracao'], v: [100, 320], d: [.5, .85], s: [8, 15], g: 40, dr: 2.2, ci: [2, 3], mk: null, carga: 'estrela5', tr: 'estrela5', bal: 1,
    imp(c, R, v) { const n = v.fraco ? 4 : 8; for (let i = 0; i < n; i++) { const a = i / n * TAU; peca.fig({ n: i % 2 ? 'coracao' : 'estrela5', x: c.x, y: c.y, vx: cos(a) * R * 4.2, vy: sin(a) * R * 3.8, dr: 3.4, s: R * .23, a: i % 2 ? 0 : a, vr: i % 2 ? 0 : 4, d: .5, P: i % 2 ? PAL.ROSA : this.P }); } peca.onda({ x: c.x, y: c.y, r1: R * 1.3, ach: 1, cam: 'frente', w: 8, P: this.P, d: .35 }); },
    fim(c) { peca.emissor({ taxa: 10, d: .45, dl: .08, fn: () => peca.estrela({ x: c.x + rr(-.6, .6) * c.H, y: c.y + rr(-.5, .5) * c.H, R: rr(12, 22), P: this.P, d: .24 }) }); } },
};
for (const t in TIPO) { TIPO[t].P = PAL[t]; TIPO[t].nome = t; }

// ---------------------------------------------------------------- v178: a matéria de cada golpe (energia.js), no lugar do disco com ícone
const MT = { NORMAL: 'luz', FIRE: 'fogo', WATER: 'agua', ELECTRIC: 'raio', GRASS: 'planta', ICE: 'gelo', FIGHTING: 'aura', POISON: 'lodo', GROUND: 'rocha', FLYING: 'vento', PSYCHIC: 'psi', BUG: 'planta', ROCK: 'rocha', GHOST: 'sombra', DRAGON: 'fogo', DARK: 'sombra', STEEL: 'metal', FAIRY: 'lua' };
const MF = { anel: 'anel', nuvem: 'nuvem', tornado: 'tornado', pedra: 'rocha', chama: 'fogo', estrela5: 'estrela', lua: 'lamina', sol: 'sol', espiral: 'vortice', gelo: 'gelo', portal: 'portal' };
const BT = { planta: 'folhas', luz: 'estelar', estrela: 'estelar', lua: 'estelar', fogo: 'fogo', sol: 'fogo', fogo5: 'fogo', agua: 'agua', raio: 'raio', sombra: 'sombra', portal: 'sombra', gelo: 'gelo', rocha: 'rocha', lodo: 'lodo', vento: 'vento', tornado: 'vento', lamina: 'vento' };
// corpo do tiro: pelo que a linha pede (m=...), pela figura ou pelo tipo. Figura com desenho próprio (osso, nota, coração...) fica, com um rastro de luz
function materia(T, s) { const f = s.fig || 'bola', lama = s.p === 'LAMA' || s.pt === 'LAMA'; if (s.m) return s.m; if (f === 'bola') return lama ? 'lodo' : MT[T.nome]; if (f === 'gota') return T.nome === 'WATER' ? 'agua' : 'lodo'; if ((f === 'agulha' || f === 'espinho') && T.nome === 'ICE') return 'gelo'; return MF[f] || null; }
const COL = { luz: ['luz', 'choque'], chama: ['fogo', 'fogo'], agua: ['agua', 'agua'] };   // colunas (co=, torre=): folhas que elas usam
const DETRITO = new Set(['GRASS', 'ICE', 'ROCK', 'GROUND', 'FLYING', 'WATER', 'FAIRY', 'BUG']);   // tipos em que sobra algo sólido voando (folha, lasca, pedra, pena, gota)
const batidaDe = (T, m) => m && BT[m] || (m === 'nuvem' || !m || m === 'anel' ? BT[MT[T.nome]] : null) || 'choque';

// figuras grandes de contato (punho, garra, cauda, dentes, asa...): qual energia corre por dentro delas
const VESTE = { FIRE: 'fogo', WATER: 'agua', ELECTRIC: 'raio', ICE: 'gelo', PSYCHIC: 'espiral', GHOST: 'fogo', DARK: 'fogo', DRAGON: 'fogo', POISON: 'bolhas', FIGHTING: 'fogo' }, vesteDe = T => VESTE[T.nome] || 'luz';
const RASTRO = { FIRE: 'fogo', DRAGON: 'fogo', WATER: 'agua', ELECTRIC: 'raio', GHOST: 'sombra', DARK: 'sombra', FLYING: 'vento', STEEL: 'luz', NORMAL: 'luz', FAIRY: 'luz', ICE: 'luz', ROCK: 'luz', GROUND: 'luz' }, rastroDe = T => RASTRO[T.nome] || 'aura';   // cauda de energia atrás do punho, da garra, da asa...
// ---------------------------------------------------------------- pedaços usados por vários gestos
const PO = PAL.NORMAL;
function poeira(c, n, R, dl = 0, P = PO) { peca.jorro(n, { forma: 'fumo', x: c.x, y: c.gy - 4, r: R * .5, v0: 40, v1: 150, a0: -PI, a1: 0, ach: .35, dr: 2, d0: .35, d1: .6, s0: 9, s1: 17, P, ci: [2, 3], dl }); }
function raias(c, P, n, r0, r1, w = 7) { const a0 = rnd() * TAU; for (let i = 0; i < n; i++) peca.raia({ x: c.x, y: c.y, a: a0 + i / n * TAU + rr(-.12, .12), r0, r1: r1 * rr(.8, 1.1), w, P, d: .24 }); }
function enxame(c, P, n, R, dl = 0) { for (let i = 0; i < n; i++) { const a0 = rnd() * TAU, w = rr(5, 9), z = rnd() * 9; peca.fig({ n: 'bolinha', P, d: rr(.4, .6), dl: dl + i * .012, s: 6, ent: 0, fn: (q, u) => [c.x + cos(a0) * R * u * 1.4 + sin(q.t * w * 3 + z) * R * .28, c.y + sin(a0) * R * u * 1.1 + cos(q.t * w * 2.6 + z) * R * .22, 7 * (1 - u * .4), 0] }); } }
function espetos(c, P, n, h, d, al = c.al) { const L = []; for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) - .5 : 0; L.push({ x: u * c.H * .9, a: -PI / 2 + u * 1.4 + rr(-.1, .1), h: c.H * h * rr(.75, 1.15) * (1 - abs(u) * .5), w: c.H * rr(.08, .13), tras: i % 2 }); } const b = { x: c.x, y: c.gy, al, L, P, d }; peca.cristais({ ...b, tras: 1, cam: 'atras' }); peca.cristais({ ...b, tras: 0 }); }
// v178: pontos de luz alongados que voam para fora
function fagulhas(P, x, y, n, v0, v1, a0 = 0, a1 = TAU) { peca.jorro(Math.round(n), { forma: 'bloco', x, y, r: 6, v0, v1, a0, a1, g: 260, dr: 3, d0: .22, d1: .5, s0: 6, s1: 13, P, ci: [3, 4] }); }
// partículas do tipo saindo do ponto do impacto
function estouro(T, c, R, n, k = 1) { const [a, b] = T.f, o = { x: c.x, y: c.y, r: R * .3, v0: T.v[0] * k, v1: T.v[1] * k, g: T.g, dr: T.dr, d0: T.d[0], d1: T.d[1], s0: T.s[0], s1: T.s[1], P: T.P, ci: T.ci, gy: T.g > 0 ? c.gy : null, bal: T.bal, seg: T.seg, ...(T.sobe ? { a0: -PI * .95, a1: -PI * .05 } : {}) }; peca.jorro(n * .65, { forma: a, ...o }); peca.jorro(n * .35, { forma: b, ...o, s0: T.s[0] * .7, s1: T.s[1] * .7 }); }
function junta(T, f, dt, taxa = 24, r = .85) { const [x, y] = meio(f), H = alto(f); if (rnd() < dt * taxa) { const a = rnd() * TAU, R = H * r; peca.particula({ forma: T.carga, x: x + cos(a) * R, y: y + sin(a) * R, vx: -cos(a) * R * 3, vy: -sin(a) * R * 3, vr: 5, s: rr(8, 14), d: .28, P: T.P, ci: 3, seg: T.seg }); } }
const boca = c => { const f = c.f, [x, y] = meio(f), a = f.mira || 0, r = f.raio + 8; return [x + cos(a) * r, y + sin(a) * r, a]; };

// caminho da "arma" em volta do alvo: u de 0 a 1 -> [dx, dy, ângulo, tamanho] em unidades de R
const VIA = {
  reto: (u, a) => { const p = sai(u * 2.6); return [cos(a) * (-1.1 + p * 1.15), sin(a) * (-1.1 + p * 1.15), a, 1]; },
  cima: (u, a) => { const p = sai(u * 2.6); return [-sg(a) * .25 * (1 - p), -2.3 * (1 - p) - .1, PI / 2, 1]; },
  baixo: (u, a) => { const p = sai(u * 2.2); return [cos(a) * -.35, 1.2 - p * 1.7, -PI / 2, 1]; },
  arco: (u, a) => { const s = sg(a), p = sai(u * 1.9), z = -PI / 2 + s * (-1.5 + p * 2.5); return [cos(z) * .85, sin(z) * .85 + .15, z + s * PI / 2, 1]; },
  volta: (u, a) => { const s = sg(a), z = a + PI + s * u * 5.6; return [cos(z) * .95, sin(z) * .6, z + s * PI / 2, 1]; },
  marreta: (u, a) => { const s = sg(a), p = Math.pow(clamp(u * 2.6, 0, 1), 2), z = -PI / 2 + s * (-1.1 + p * 1.7); return [-s * 1.0 + cos(z) * .95, .35 + sin(z) * .95, z, 1.15]; },
  gira: (u, a) => { const p = sai(u * 2.6); return [cos(a) * (-1 + p), sin(a) * (-1 + p), a + u * 14, 1]; },
  dentro: (u, a) => [0, 0, 0, 1.15],
  passa: (u, a) => { const p = -1.6 + u * 3.2; return [cos(a) * p, sin(a) * p, a, 1]; },
};

// ---------------------------------------------------------------- lê a linha: "gesto figura chave=valor marca"
function ler(t) { const [arq, ...r] = t.trim().split(/\s+/), o = { arq }; for (const x of r) { const i = x.indexOf('='); if (i > 0) { const v = x.slice(i + 1); o[x.slice(0, i)] = v !== '' && !isNaN(v) ? +v : v; } else if (!o.fig && (!/^(cr|ch|dr|giro|tras|ar|pula|raios|esp2|reto|neve|ele|jorra|ceu|gaiola|ond|empe|fecha|espi|garra2|nuv|aura)$/.test(x))) o.fig = x; else o[x] = 1; } return o; }
const cor = (s, P) => s ? PAL[s] || P : P;

// o que todo impacto tem: destaque, clarão, assinatura do tipo, partículas, marca e os extras pedidos na linha
function impactoBase(T, s, c, v, R) {
  const P = T.P, F = v.m, pw = +c.g.pw || 40, mt = s._m, bt = batidaDe(T, mt); destaque(c, P, v);
  peca.batida({ mat: bt, tipo: T.nome, P: s._P || P, x: c.x, y: c.y - (bt === 'agua' ? R * .15 : 0), R: R * (bt === 'choque' ? 1.45 : mt ? 1.95 : 1.5) * (v.fraco ? .8 : 1), a: bt === 'fogo' || bt === 'choque' ? rnd() * TAU : 0, d: bt === 'raio' ? .4 : bt === 'choque' || bt === 'vento' ? .46 : .56, luz: bt === 'rocha' || bt === 'lodo' ? .12 : .45, cam: 'frente' });
  if (mt || bt === 'fogo' || bt === 'agua' || bt === 'sombra') { raias(c, s._P || P, v.fraco ? 4 : 8, R * .8, R * 2, 6); fagulhas(s._P || P, c.x, c.y, (v.fraco ? 6 : 12 + pw / 12) * (OPC.curto ? .5 : 1), 160, 520 + pw * 1.5); if (DETRITO.has(T.nome)) estouro(T, c, R, 4 + pw / 30, .9); } else { if (s.sem !== 'tipo') T.imp(c, R, v); estouro(T, c, R, (v.fraco ? 5 : 8 + pw / 14) * (s.q || 1), .8 + pw / 400); }
  if (T.t2) { if (mt) peca.batida({ mat: batidaDe(T.t2, null), tipo: T.t2.nome, P: T.t2.P, x: c.x, y: c.y, R: R * 1.35, a: rnd() * TAU, d: .5, dl: .07, al: .9, cam: 'frente' }); else { T.t2.imp(c, R * .75, v); estouro(T.t2, c, R, 6); } }
  if (pw >= 110 && !v.fraco) { peca.onda({ x: c.x, y: c.gy, r1: c.H * 1.6, w: 13, P, d: .42 }); raias(c, P, 8, R * .9, R * 2.2, 9); }
  if ((s.cr || pw >= 130) && !v.fraco) peca.racha({ x: c.x, y: c.gy, r: c.H * (s.cr ? .95 : .8), n: 8, P: PAL.ROCK, d: .9 });
  if (s.ch) peca.onda({ x: c.x, y: c.gy, r1: c.H * 1.25 * F, w: 9, P, d: .38 });
  if (s.co && !v.fraco) for (const [i, e] of String(s.co).split(',').entries()) { if (e === 'gelo' || e === 'pedra' || e === 'raiz') espetos(c, e === 'gelo' ? PAL.ICE : e === 'raiz' ? PAL.GRASS : PAL.ROCK, 7, .85 * F, .45); else peca.coluna({ est: e, x: c.x, y: c.gy, h: c.H * (e === 'luz' ? 3.2 : 1.7) * F, w: c.H * .3 * F, P: e === 'terra' ? PAL.GROUND : P, d: .5, dl: i * .06, cam: 'atras' }); }
  if (s.im && (!mt || mt === 'luz' && !s.m)) for (const [i, n] of String(s.im).split(',').entries()) peca.fig({ n, x: c.x, y: c.y - (i ? R * .4 : 0), s: R * (s.ims || .85), a: 0, vy: s.imv || 0, d: s.imd || .45, dl: .03 + i * .08, P: cor(s.imp, P), vr: s.imr || 0 });
  if (s.so) { const nm = String(s.so).split(','); for (let i = 0; i < 4; i++) peca.fig({ n: nm[i % nm.length], x: c.x + rr(-.5, .5) * c.H, y: c.y - rr(0, .3) * c.H, vy: -rr(50, 100), vx: rr(-15, 15), s: c.H * .13, d: .65, dl: .06 + i * .08, P: cor(s.sop, P) }); }
  if (s.dr) suga(c, T, s);
}
// energia que volta do alvo para quem atacou
function suga(c, T, s) { const f = c.f; peca.emissor({ taxa: 24, d: .4, dl: .08, fn: () => { const x0 = c.x + rr(-.35, .35) * c.H, y0 = c.y + rr(-.35, .35) * c.H, o = rr(-70, 70), P = cor(s.drp, PAL.CURA); peca.fig({ n: s.drf || 'gota', P, d: .42, ent: .05, fn: (q, u) => { const [x, y] = meio(f), e = u * u, z = sin(u * PI) * o; return [lerp(x0, x, e), lerp(y0, y, e) + z, 11 * (1 - u * .3), atan(y - y0, x - x0)]; } }); } }); }
function restoBase(T, s, c, v) { if (T.mk) peca.marca({ x: c.x, y: c.gy, rx: c.H * .5 * v.m, d: .95, P: T.mk[0], ci: T.mk[1] }); if (!v.fraco) { T.fim(c, v); if (T.t2) T.t2.fim(c, v); } }

// ---------------------------------------------------------------- GESTOS
const raio = (c, v, s) => c.H * .52 * v.m * (s.s || 1);
function base(T, s) {
  return {
    P: T.P, carrega: (f, dt) => junta(T, f, dt), prep() {}, acao() {},
    impacto(c, v) { impactoBase(T, s, c, v, raio(c, v, s)); }, resto(c, v) { restoBase(T, s, c, v); },
    leve(c, v) { const R = raio(c, v, s); estouro(T, c, R, 5, .7); peca.estrela({ x: c.x + rr(-.3, .3) * R, y: c.y + rr(-.3, .3) * R, R: R * .7, n: 5, rot: rnd(), P: T.P, d: .16 }); },
    nada(c) { peca.jorro(6, { forma: 'fumo', x: c.x, y: c.y, r: c.H * .3, v0: 20, v1: 70, d0: .35, d1: .55, s0: 9, s1: 15, P: PAL.CINZA, ci: [2, 3] }); estouro(T, c, 20, 4, .4); },
    erra(c) { const q = { ...c, gy: c.gy ?? c.y + 26, H: c.H || 80 }; estouro(T, q, 16, 6, .5); peca.jorro(3, { forma: 'fumo', x: c.x, y: c.y, r: 14, v0: 20, v1: 60, d0: .3, d1: .5, s0: 8, s1: 14, P: T.P, ci: [2, 3] }); },
  };
}
// contato: a figura sai da frente do atacante e bate no alvo pelo caminho escolhido
function contato(T, s, forma) {
  const B = base(T, s), via = VIA[s.via] || VIA.reto, P = cor(s.p, T.P), fig = s.fig, n = s.n || 1, corpo = !fig || s.arq === 'corpo';
  const bate = (c, R, dl, i) => { if (corpo) return; const z = n > 1 ? [rr(-.5, .5) * R, rr(-.55, .45) * R] : [0, 0], a = c.ang, vi = s.via === 'cruz' ? VIA.reto : via, aa = s.via === 'cruz' ? (i % 2 ? PI - .4 : .4) : a + (n > 1 && s.via !== 'dentro' ? rr(-.35, .35) : 0);
    peca.fig({ n: fig, mt: vesteDe(T), rs: n > 1 || fig === 'presa' ? null : rastroDe(T), ra: c.ang, P, d: s.dur || .34, dl, ent: .03, a, fn: (q, u) => { const p = vi(min(1, u + .12), aa); return [c.x + z[0] + p[0] * R, c.y + z[1] + p[1] * R, R * p[3] * (n > 1 ? .62 : .85) * (s.f || 1), p[2] + (s.giro ? q.t * 16 : 0), fig === 'presa' ? clamp(u * 3.2, 0, 1) : 1]; } }); };
  const riscos = (c, R, v) => { const m = s.garra || s.corte; if (!m) return; const g = sg(c.ang), P2 = cor(s.rp, P); if (s.garra) for (let i = 0; i < m; i++) { const o = (i - (m - 1) / 2) * R * .42; peca.corte({ x: c.x + o * .7, y: c.y + o * .35 * g, a: g > 0 ? 1.05 : PI - 1.05, len: R * 1.15, w: R * .16, P: P2, dl: i * .018, d: .3 }); if (s.garra2) peca.corte({ x: c.x - o * .7, y: c.y + o * .35 * g, a: g > 0 ? PI - 1.05 : 1.05, len: R * 1.05, w: R * .14, P: P2, dl: .09 + i * .018, d: .28 }); }
    else for (let i = 0; i < m; i++) peca.corte({ x: c.x, y: c.y, a: (g > 0 ? 1 : PI - 1) * (i % 2 ? -1 : 1) * (s.ang ?? .75) + i * .22, len: R * (s.len || 1.5), w: R * .26, P: P2, dl: i * .07, d: .32 }); };
  return { ...B, folhas: [...(corpo ? [] : [['j', vesteDe(T), P], ['c', rastroDe(T), P]]), ['e', batidaDe(T, null), T.P]],
    prep(c) { const f = c.f, H = alto(f), a = c.ang, t0 = forma === 'dash' ? 1 : .115; if (forma === 'dash') { poeira({ x: f.x, gy: f.y }, 4, H * .5); peca.onda({ x: f.x, y: f.y, r1: H * .6, w: 6, P, d: .25 }); } else peca.jorro(3, { forma: 'fumo', x: f.x - cos(a) * 14, y: f.y - 4, r: 10, v0: 30, v1: 90, a0: PI + a - .5, a1: PI + a + .5, ach: .4, d0: .25, d1: .4, s0: 7, s1: 12, P: PO, ci: [3] });
      if (corpo && !s.aura) return; if (corpo) return aura(c, T, s);   // a figura cresce na frente do corpo enquanto ele avança
      peca.fig({ n: fig, mt: vesteDe(T), rs: fig === 'presa' ? null : rastroDe(T), ra: a, P, d: t0, dura: 1, ent: .06, vai: q => !c.bateu && (forma !== 'dash' || f.dash || q.t < .06), fn: q => { const [x, y] = meio(f), r = f.raio * .6 + H * .2 + (forma === 'dash' ? 0 : q.t / t0 * H * .35), m = f.mira ?? a, L = fig === 'presa' ? 0 : m; return [x + cos(m) * r, y + sin(m) * r, H * .3 * (s.f || 1) * (s.s || 1), L + (s.giro || s.via === 'gira' ? q.t * 18 : 0), 0]; } }); if (s.aura) aura(c, T, s); },
    trilha(c, dt) { const f = c.f, [x, y] = meio(f), H = alto(f), a = atan(f.dash.vy, f.dash.vx); c.acT = (c.acT || 0) + dt * (OPC.curto ? 22 : 48); while (c.acT >= 1) { c.acT--; const o = rr(-.45, .45) * H, q = { x: x - cos(a) * f.raio * .5 - sin(a) * o, y: y - sin(a) * f.raio * .5 + cos(a) * o }; if (rnd() < .4) peca.raia({ ...q, a: a + PI, r0: 0, r1: H * rr(.5, .95), w: 5, P, d: .2, cam: 'atras' }); else peca.particula({ ...q, forma: T.tr === 'anel' ? 'bloco' : T.tr, vx: -cos(a) * 90 + rr(-40, 40), vy: -sin(a) * 90 + rr(-40, 40) + (T.g < 0 ? -60 : 0), dr: 2, s: rr(T.s[0], T.s[1]), d: rr(.22, .42), P: T.P, ci: pega(T.ci), cam: rnd() < .6 ? 'atras' : 'frente', vr: 5, seg: T.seg, rot: T.tr === 'chama' ? a + PI : rnd() * TAU }); } },
    impacto(c, v) { const R = raio(c, v, s); impactoBase(T, s, c, v, R); for (let i = 0; i < (v.fraco ? 1 : n); i++) { bate(c, R, i * .055, i); if (i) peca.estrela({ x: c.x + rr(-.5, .5) * R, y: c.y + rr(-.5, .5) * R, R: R * .6, n: 5, rot: rnd(), P, d: .16, dl: i * .055 + .03 }); } riscos(c, R, v); if (corpo && T.f[0] !== 'bloco') poeira(c, 4, R); },
    leve(c, v) { const R = raio(c, v, s) * .8; bate(c, R, 0, c.n); riscos(c, R, v); B.leve(c, v); },
    erra(c) { const [x, y] = meio(c.f), a = c.f.mira || 0; peca.raia({ x: x + cos(a) * c.f.raio, y: y + sin(a) * c.f.raio, a, r0: 0, r1: alto(c.f) * .7, w: 7, P, d: .2 }); poeira({ x: c.f.x + cos(a) * c.f.raio, gy: c.f.y }, 3, 30); },
  };
}
// brilho do tipo em volta do corpo de quem investe
function aura(c, T, s) { const f = c.f; peca.emissor({ taxa: OPC.curto ? 14 : 34, d: .24, fn: () => { const [x, y] = meio(f), H = alto(f), a = rnd() * TAU; peca.fig({ n: s.aura === 1 ? T.carga === 'fumo' ? 'bolha' : T.carga : s.aura, x: x + cos(a) * H * .38, y: y + sin(a) * H * .42, vx: cos(a) * 40, vy: sin(a) * 40 - 30, s: H * .13, a: T.f[0] === 'chama' ? -PI / 2 : a, d: .28, P: T.P }); } }); }

// projéteis: figura(s) que seguem o tiro de verdade (posição e direção vêm do motor)
const MOV = {
  reto(k, q, X) { X.fig(q.p.x, q.p.y, X.s, X.a + X.gi); },
  tres(k, q, X) { const n = X.n; for (let i = n - 1; i >= 0; i--) { const u = i - (n - 1) / 2, o = sin(q.t * 14 + i * 2) * 4; X.loc(-abs(u) * X.s * 1.1 - i * 3, u * X.s * 1.15 + o, X.s * (i === (n - 1) >> 1 ? 1 : .82)); } },
  fila(k, q, X) { for (let i = X.n - 1; i >= 0; i--) X.loc(-i * X.s * 1.7, sin(q.t * 12 - i) * X.s * .3, X.s * (1 - i * .08)); },
  helice(k, q, X) { for (let i = 0; i < X.n; i++) { const z = q.t * 13 + i / X.n * TAU; X.loc(cos(z) * X.s * .5, sin(z) * X.s * 1.15, X.s * .7); } },
  zigue(k, q, X) { X.loc(0, sin(q.t * 26) * X.s * .8, X.s); },
  volta(k, q, X) { for (let i = 0; i < X.n; i++) { const z = q.t * 9 + i / X.n * TAU; X.fig(q.p.x + cos(z) * X.s * 1.1, q.p.y + sin(z) * X.s * .8, X.s * .6, z * 2); } },
  aneis(k, q, X) { const n = X.n; for (let i = n - 1; i >= 0; i--) X.loc(-i * X.s * .62, 0, X.s * (.55 + .45 * (n - i) / n) * min(1, .5 + q.t * 2), 0); },
  queda(k, q, X) { const al = q.al, r = al ? max(0, hyp(al.x - q.p.x, al.y - q.p.y) - al.raio) : 0; for (let i = X.n - 1; i >= 0; i--) { const h = min(520, r * 1.15) + i * 46, x = q.p.x + (i ? (i % 2 ? 1 : -1) * (24 + i * 12) : 0) - X.d * h * .35; X.fig(x, q.p.y - h, X.s * (i ? .62 : 1), X.giro ? X.gi : atan(1, X.d * .35)); } },
  arco(k, q, X) { const al = q.al, r = al ? hyp(al.x - q.p.x, al.y - q.p.y) : 0, tot = q.tot || (q.tot = max(60, r)), u = clamp(1 - r / tot, 0, 1), h = sin(u * PI) * min(130, tot * .4); for (let i = X.n - 1; i >= 0; i--) X.fig(q.p.x - cos(X.a) * i * X.s * 1.4, q.p.y - h - sin(X.a) * i * X.s, X.s * (i ? .8 : 1), X.a + X.gi - cos(u * PI) * .6); },
  solo(k, q, X) { const g = q.p.y + X.r * .6; for (let i = X.n - 1; i >= 0; i--) { const x = q.p.x - cos(X.a) * i * X.s * 1.1, y = g - sin(X.a) * i * X.s * 1.1, h = X.s * (1 - i * .18) * (1 + sin(q.t * 30 + i) * .1); X.fig(x, y - h * .4, h, X.pe ? -PI / 2 : X.a); } },
  nada() {},
};
// v178: com corpo de energia, quem gira em volta aponta para onde vai, e quem brota do chão sobe
const MOVE = {
  volta(k, q, X) { for (let i = 0; i < X.n; i++) { const z = q.t * 9 + i / X.n * TAU; X.fig(q.p.x + cos(z) * X.s * 1.15, q.p.y + sin(z) * X.s * .85, X.s * .62, z + PI / 2); } },
  helice(k, q, X) { const L = []; for (let i = 0; i < X.n; i++) L.push(q.t * 13 + i / X.n * TAU); L.sort((a, b) => cos(a) - cos(b)); for (const z of L) X.loc(cos(z) * X.s * .3, sin(z) * X.s * 1.1, X.s * (.66 + .1 * cos(z)), cos(z) * .45); },
  solo(k, q, X) { const g = q.p.y + X.r * .6; for (let i = X.n - 1; i >= 0; i--) { const x = q.p.x - cos(X.a) * i * X.s * 1.2, y = g - sin(X.a) * i * X.s * 1.2, h = X.s * (1 - i * .16) * (1 + sin(q.t * 24 + i) * .08); X.fig(x, y - h * .45, h, X.pe ? PI / 2 - cos(X.a) * .35 : X.a); } },
};
function projetil(T, s) {
  const P = cor(s.p, T.P), mt = materia(T, s); s._m = mt || 'luz'; s._P = P; const bt = batidaDe(T, mt), B = base(T, s), fig = s.fig || 'bola', mov = (mt && MOVE[s.mov]) || MOV[s.mov] || (s.n > 1 ? MOV.tres : MOV.reto), n = s.n || 1, chao = s.mov === 'solo';
  const muitos = n > 1, cd = s.mov === 'fila' || s.mov === 'volta' ? .42 : muitos ? .62 : 1, me = mt === 'anel' ? 1.15 : mt === 'tornado' ? 1.25 : mt === 'nuvem' ? 1.1 : muitos ? .82 : .98;   // quanto da cauda aparece e o tamanho do corpo
  const folhas = [['c', mt || 'luz', P], ['e', bt, P], ['e', 'choque', P]];
  return { ...B, P: T.P, folhas,
    prep(c) { const [x, y, a] = boca(c), F = forca(c.g), pw = +c.g.pw || 40, H = alto(c.f), S0 = min(H * .3, 30) * F * min(1.3, s.s || 1);
      peca.batida({ mat: bt, tipo: T.nome, P, x, y, R: S0 * 2.3, d: .15, rev: 1, al: .9, luz: .4 });   // a energia se junta na boca
      peca.energia({ mat: mt && mt !== 'tornado' && mt !== 'anel' ? mt : 'luz', tipo: T.nome, P, d: .14, dura: 1, ent: .13, cauda: .3, fn: () => { const z = boca(c); return [z[0], z[1], S0 * .8, z[2]]; } });
      peca.batida({ mat: 'choque', tipo: T.nome, P, x, y, R: S0 * (1.5 + pw / 160), d: .26, dl: .12, al: .8, luz: .3 });   // clarão da saída
      fagulhas(P, x, y, 6 + pw / 20, 120, 420, a - .8, a + .8); if (pw >= 80) peca.onda({ x, y, r1: H * .5 * F, ach: 1, cam: 'frente', w: 7, P, d: .22, dl: .06 }); if (pw >= 120) { peca.onda({ x: c.f.x, y: c.f.y, r1: H * 1.1, w: 11, P, d: .35 }); poeira({ x: c.f.x, gy: c.f.y }, 6, H * .6); }
      if (s.mov === 'queda') peca.raia({ x: c.f.x, y: y - H * .3, a: -PI / 2, r0: 0, r1: H * 2.4, w: 12, P, d: .3 }); },
    lanca(p) { return { p, g: p.g, M: this, m: forca(p.g), t: 0, ac: 0, al: alvoDe(p.dono) }; },
    voa(q, dt) { const p = q.p, a = atan(p.vy, p.vx), tr0 = s.tr || T.tr, tr = mt && !/^(folha|floco|raio|anel)$/.test(tr0) || tr0 === 'fumo' ? 'bloco' : tr0; if (tr0 === 'nao') return; q.ac += dt * (s.tx || 34) * (mt ? .6 : .8) * (OPC.curto ? .5 : 1); const S = tam(p.g, s); let y = p.y; if (chao) y = p.y + (p.dono ? p.dono.raio : 30) * .6;
      if (s.mov === 'queda') { q.ac = min(q.ac, 1); const al = q.al, r = al ? max(0, hyp(al.x - p.x, al.y - p.y) - al.raio) : 0; y = p.y - min(520, r * 1.15); }
      while (q.ac >= 1) { q.ac--; const o = rr(-.7, .7) * S; if (tr === 'anel') { if (rnd() < .3) peca.onda({ x: p.x, y, r0: 4, r1: S * 1.1, ach: 1, cam: 'atras', w: 6, P: T.P, d: .28 }); continue; } if (tr === 'raio') { if (rnd() < .4) { const z = rnd() * TAU; peca.raio({ x0: p.x, y0: y, x1: p.x + cos(z) * S * 1.9, y1: y + sin(z) * S * 1.9, passo: 16, amp: 9, w: 5, ramos: 0, formas: 1, d: .1, P: T.P }); } continue; }
        peca.particula({ forma: tr, x: p.x - cos(a) * S * .6 - sin(a) * o, y: y - sin(a) * S * .6 + cos(a) * o, vx: -cos(a) * 50 + rr(-30, 30), vy: -sin(a) * 50 + rr(-30, 30) + (chao ? -rr(60, 220) : T.g < 0 ? -50 : 20), g: chao ? 700 : 0, dr: 1.5, vr: 4, s: rr(T.s[0], T.s[1]) * .85, d: rr(.25, .45), P: T.P, ci: pega(T.ci), cam: rnd() < .5 ? 'atras' : 'frente', seg: T.seg, bal: T.bal, rot: tr === 'chama' ? a + PI : rnd() * TAU }); } },
    pinta(k, q) { const p = q.p, a = atan(p.vy, p.vx), S = tam(p.g, s) * (.45 + .55 * sai(q.t / .12)), giro = !mt && s.giro ? q.t * 15 * sg(a) : 0, ca = cos(a), sa = sin(a), lz = OPC.calmo ? 0 : .28; let nv = 0;
      const corpo = (x, y, z, an) => { halo(k, T.nome, x, y, z * (muitos ? 2.6 : 3.6), muitos ? .32 : .6); cometa(k, mt, P, x, y, z * me, an, q.t, { cauda: cd * min(1, .25 + q.t * 5), luz: mt === 'rocha' || mt === 'lodo' ? 0 : lz, sd: nv++ * 5 }); };
      if (!mt) { halo(k, T.nome, p.x, chao ? p.y + 10 : p.y, S * 3.4, .55); if (s.mov !== 'queda' && s.mov !== 'arco' && !chao) cometa(k, 'luz', P, p.x, p.y, S * .8, a, q.t, { cauda: min(1, .25 + q.t * 5), al: .8, luz: lz }); }
      const fu = mt ? corpo : (x, y, z, an) => figura(k, fig, x, y, z, an, P, { t: q.t, sd: p.id || 0, u: 1, ach: s.ach });
      mov(k, q, { s: S, n, a, gi: giro, giro: !mt && s.giro, d: sg(a), r: p.dono ? p.dono.raio : 30, pe: s.empe, fig: fu, loc: (u, v, z, g = giro) => fu(p.x + ca * u - sa * v, p.y + sa * u + ca * v, z, a + g) }); if (s.f2 && !mt) figura(k, s.f2, p.x, p.y, S * .55, a - q.t * 6, cor(s.p2, P), { t: q.t, u: 1 }); },
    impacto(c, v) { if (v.st) return pegou(T, s, c, v); const R = raio(c, v, s); if (s.bate || s.mov === 'queda' && !mt) peca.fig({ n: s.bate || fig, P, x: c.x, y: c.y, s: R * .8, a: s.mov === 'queda' ? PI / 2 : c.ang, vr: s.giro ? 8 : 0, d: .16 }); impactoBase(T, s, c, v, R); },
    resto(c, v) { if (!v.st) restoBase(T, s, c, v); },
  };
}
const tam = (g, s) => (13 + (+g.pw || 45) * .13) * (s.s || 1) * 1.25;
// golpe de status que pegou: nada de explosão; o efeito envolve o corpo
function pegou(T, s, c, v) {
  const P = cor(s.sp, T.P), n = s.sn || 6, H = c.H, fs = String(s.pega || s.fig || T.f[0]).split(','), jeito = s.j || 'volta', al = c.al;
  peca.onda({ x: c.x, y: c.gy, r1: H * .8, w: 8, P, d: .4 });
  for (let i = 0; i < n; i++) { const a0 = i / n * TAU, nm = fs[i % fs.length], dl = i * .03;
    if (jeito === 'volta') peca.fig({ n: nm, P, d: .85, dl, fn: (q, u) => { const [x, y] = some(al) ? [c.x, c.y] : meio(al), a = a0 + u * 5; return [x + cos(a) * H * .55, y - H * .1 + sin(a) * H * .2 - u * H * .25, H * .13, nm === 'folha' || nm === 'gota' ? a : 0]; } });
    else if (jeito === 'sobe') peca.fig({ n: nm, P, d: .7, dl: dl * 2, x: c.x + rr(-.5, .5) * H, y: c.y + rr(0, .4) * H, vy: -rr(70, 140), s: H * .14, a: 0 });
    else if (jeito === 'cai') peca.fig({ n: nm, P, d: .65, dl: dl * 1.6, x: c.x + (i / (n - 1) - .5) * H, y: c.y - H * .75, vy: rr(110, 170), s: H * .15, a: nm === 'seta' || nm === 'divisa' ? PI / 2 : 0 });
    else if (jeito === 'fecha') peca.fig({ n: nm, P, d: .5, dl, fn: (q, u) => { const r = H * (1.1 - sai(u * 1.6) * .75), a = a0 + u; return [c.x + cos(a) * r, c.y + sin(a) * r * .85, H * .15, a + PI]; } }); }
  if (jeito === 'grande') peca.fig({ n: fs[0], P, x: c.x, y: c.y, s: H * .6, a: 0, d: .7 });
  if (s.im) peca.fig({ n: s.im, P: cor(s.imp, P), x: c.x, y: c.y - H * .2, s: H * .42, vy: -30, d: .75, dl: .08 });
  if (s.ele) peca.descarga({ f: al, n: 4, d: .9, P: PAL.ELECTRIC }); if (s.nuv) peca.jorro(9, { forma: 'fumo', x: c.x, y: c.y, r: H * .45, v0: 10, v1: 50, g: -20, d0: .5, d1: .9, s0: 13, s1: 22, P, ci: [2, 3] });
}
// raio de verdade (o do Thunderbolt, com outras formas)
function trovao(T, s) {
  const B = base(T, s), P = T.P; return { ...B,
    prep(c) { peca.descarga({ f: c.f, n: 3 + forca(c.g) * 2, d: .2, P }); if (s.ceu) for (let i = 0; i < 3; i++) peca.fig({ n: 'nuvem', x: c.x + (i - 1) * c.H * .7, y: c.y - c.H * 2.5, s: c.H * .5, d: .75, P: PAL.CINZA, a: 0 }); },
    acao(c, e) { Object.assign(c, { x: e.x1, y: e.y1 }); const f = c.f, F = forca(c.g), [x, y] = meio(f), a = atan(e.y1 - y, e.x1 - x), x0 = s.ceu ? c.x : x + cos(a) * f.raio * .7, y0 = s.ceu ? c.y - c.H * 2.6 : y + sin(a) * f.raio * .7, w = (s.w || 13) * F;
      for (let i = 0; i < (s.n || 1); i++) peca.raio({ x0: x0 + (s.ceu ? (i - ((s.n || 1) - 1) / 2) * c.H * .6 : 0), y0, x1: c.x, y1: s.ceu ? c.gy : c.y, desvio: !s.ceu && s.n > 1 ? (i - (s.n - 1) / 2) * c.H * .55 : 0, w, amp: s.amp || 22, passo: s.passo || 46, ramos: s.ramos ?? 2, d: .4, dl: i * .04, P });
      if (s.ond) for (let i = 1; i < 5; i++) peca.onda({ x: lerp(x0, c.x, i / 5), y: lerp(y0, c.y, i / 5), r1: 26 + i * 5, ach: 1, cam: 'frente', w: 6, P, d: .3, dl: i * .03 });
      if (s.fig) peca.fig({ n: s.fig, P, d: .3, fn: (q, u) => [lerp(x0, c.x, min(1, u * 1.4)), lerp(y0, c.y, min(1, u * 1.4)), c.H * .3 * F, q.t * 12] });
      if (s.gaiola) for (let i = 0; i < 5; i++) { const o = (i / 4 - .5) * c.H * 1.3; peca.raio({ x0: c.x + o * .5, y0: c.gy - c.H * 1.5, x1: c.x + o, y1: c.gy + 8, passo: 24, amp: 8, w: 7, ramos: 0, formas: 3, d: .75, dl: .05 + i * .03, P }); } },
  };
}
// jato contínuo: o corpo do jato é o do jatos.js; aqui entram a carga, o que corre por dentro e o impacto do tipo
function jato(T, s) {
  const B = base(T, s), P = cor(s.p, T.P); return { ...B, linha: 1,
    prep(c) { const [x, y] = boca(c), H = alto(c.f), F = forca(c.g); estouro({ ...T, sobe: 0 }, { x, y, gy: c.f.y }, 14, 8, .5); peca.onda({ x, y, r1: H * .7 * F, ach: 1, cam: 'frente', w: 9, P, d: .28 }); if ((+c.g.pw || 0) >= 100) { peca.onda({ x: c.f.x, y: c.f.y, r1: H * 1.2, w: 11, P, d: .35 }); poeira({ x: c.f.x, gy: c.f.y }, 6, H * .6); } },
    canal(c, dt, u) { junta(T, c.f, dt, 20 + u * 40, 1.1); },
    corpo(c, dt) { const f = c.f, b = f.feixe; if (!b || !(b.len > 40)) return; c.acF = (c.acF || 0) + dt * 26 * (OPC.curto ? .4 : 1); while (c.acF >= 1) { c.acF--; const [x, y] = meio(f), a = b.ang, u = rr(.1, .95) * b.len, l = rnd() < .5 ? -1 : 1, o = l * alto(f) * .2, fl = T.nome === 'ICE' && rnd() < .4; peca.particula({ forma: fl ? 'floco' : 'bloco', P, ci: 4, x: x + cos(a) * u - sin(a) * o, y: y + sin(a) * u + cos(a) * o, vx: cos(a) * rr(180, 420) - sin(a) * l * rr(40, 150), vy: sin(a) * rr(180, 420) + cos(a) * l * rr(40, 150), g: T.nome === 'FIRE' ? -200 : 160, dr: 2, s: rr(6, 12), d: rr(.2, .4), vr: 4 }); } },   // v178: fagulhas que se soltam do jato (antes eram ícones andando em fila)
    impacto(c, v) { impactoBase(T, { ...s, co: null, _m: MT[T.nome], _P: P }, c, { ...v, m: v.m * .8 }, raio(c, v, { s: .62 })); },
    leve(c, v) { estouro(T, c, c.H * .3, 4, .7); }, erra() {},
  };
}
// onda em volta do corpo. v178: o anel principal é feito da matéria do tipo (mar em pé, muro de fogo, anel de raios, de luz...)
const RODA = { FIRE: ['labareda', 1], WATER: ['mar', 1], POISON: ['mar', 1], ELECTRIC: ['raio'], NORMAL: ['luz'], PSYCHIC: ['espiral'], FAIRY: ['luz'], GRASS: ['luz'], BUG: ['luz'], DRAGON: ['labareda', 1], FLYING: ['luz'], DARK: ['labareda', 1], GHOST: ['labareda', 1], ICE: ['gelo'] };
function emVolta(T, s) {
  const B = base(T, s), P = cor(s.p, T.P), rm = RODA[T.nome]; return { ...B, folhas: [...(rm ? [['j', rm[0], P]] : []), ['e', batidaDe(T, null), T.P]],
    prep(c) { peca.jorro(5, { forma: T.carga === 'fumo' ? 'bloco' : T.carga, x: c.f.x, y: meio(c.f)[1], r: 20, v0: 60, v1: 160, d0: .15, d1: .25, s0: 10, s1: 16, P: T.P, ci: [3, 4] }); },
    onda(c, e) { const f = c.f, R = e.R || c.g.alc, [x, y] = meio(f), H = alto(f), n = s.n || 14, F = forca(c.g);
      if (rm) peca.roda({ mat: rm[0], empe: rm[1], P, x: f.x, y: s.ar && !rm[1] ? y : f.y, r1: R * .95, ach: s.ar ? .8 : .62, h: rm[1] ? min(H * .55, 52) * F : min(H * .2, 20) * F, d: .62 });
      for (let i = rm ? 1 : 0; i < (s.an || 2); i++) peca.onda({ x: f.x, y: s.ar ? y : f.y, r0: 14, r1: R * (1 - i * .24), ach: s.ar ? .8 : .62, w: 15 * F - i * 3, P, ci: 2 + i % 3, d: .42, dl: i * .07, cam: s.ar ? 'frente' : 'chao' });
      if (s.cr) peca.racha({ x: f.x, y: f.y, r: R * .9, n: 11, P: PAL.ROCK, d: 1 });
      if (s.fig && !(rm && rm[1] && /^(onda|chama)$/.test(s.fig))) for (let i = 0; i < n; i++) { const a = i / n * TAU + rr(-.1, .1), so = s.pula ? 1 : 0, dl = rr(0, .05); peca.fig({ n: s.fig, P, d: s.dur || .5, dl, ent: .06, fn: (q, u) => { const r = R * (.12 + .84 * sai(u * 1.15)), z = so ? sin(min(1, u * 1.1) * PI) * H * .55 : 0, an = s.vira ? a + u * s.vira : a; return [f.x + cos(an) * r, (s.ar ? y : f.y - H * .12) + sin(an) * r * .62 - z, H * (s.f || .2) * (1 + u * .3), s.empe ? 0 : s.fig === 'onda' ? (cos(a) < 0 ? PI : 0) : s.giro ? q.t * 9 : an]; } }); }
      if (s.raios) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + rr(-.15, .15); peca.raio({ x0: x, y0: y, x1: f.x + cos(a) * R * .95, y1: f.y + sin(a) * R * .6, passo: 34, amp: 17, w: 8 * F, ramos: 1, d: rr(.28, .42), P }); }
      if (s.esp2) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = R * rr(.45, .85), q = { x: f.x + cos(a) * r, gy: f.y + sin(a) * r * .62, H: H * .9 }; peca.cristais({ x: q.x, y: q.gy, P, d: .5, dl: r / R * .15, cam: sin(a) > 0 ? 'frente' : 'atras', L: [-1, 0, 1].map(z => ({ x: z * 13, a: -PI / 2 + z * .35, h: H * (z ? .4 : .75), w: 9 })) }); }
      if (s.torre) peca.coluna({ est: s.torre, x: f.x, y: f.y, h: H * 2, w: H * .4, P, d: .5, cam: 'atras' }); },
  };
}
function leque(T, s) {
  const B = base(T, s), P = cor(s.p, T.P); return { ...B, folhas: [...(s.fig === 'chama' ? [['c', 'fogo', P]] : []), ['e', batidaDe(T, null), T.P]],
    prep(c) { const [x, y] = boca(c); peca.onda({ x, y, r1: alto(c.f) * .45, ach: 1, cam: 'frente', w: 7, P, d: .2 }); },
    cone(c, e) { const f = c.f, [x, y] = meio(f), H = alto(f), R = e.R, n = max(6, Math.round((s.n || 18) * (OPC.curto ? .5 : 1))), vel = R * 2.4;
      for (let i = 0; i < n; i++) { const a = e.ang + (hs(i, 2) - .5) * (s.abre || .95), v = vel * rr(.85, 1.1), dl = i / n * .16; peca.fig({ n: s.fig, P: s.p2 && i % 2 ? PAL[s.p2] : P, d: R / v, dl, x: x + cos(a) * f.raio, y: y + sin(a) * f.raio, vx: cos(a) * v, vy: sin(a) * v, s: H * (s.f || .15) * (s.fig === 'chama' ? 1.7 : 1) * rr(.8, 1.3), a, vr: s.giro ? 12 : 0, ent: .08, ach: s.ach }); }
      peca.jorro(8, { forma: T.f[1], x: x + cos(e.ang) * f.raio, y: y + sin(e.ang) * f.raio, a0: e.ang - .45, a1: e.ang + .45, v0: vel * .5, v1: vel, dr: 1, d0: .25, d1: .42, s0: 10, s1: 18, P: T.P, ci: T.ci });
      if (s.arcos) for (let i = 0; i < s.arcos; i++) peca.fig({ n: 'anel', P, d: .4, dl: i * .06, a: e.ang, ach: .3, fn: (q, u) => [x + cos(e.ang) * R * u, y + sin(e.ang) * R * u, 12 + R * .3 * u, e.ang] }); },
  };
}
// queda numa região: as peças chegam ao chão junto com o dano (0,55 s)
function regiao(T, s) {
  const B = base(T, s), P = cor(s.p, T.P); return { ...B,
    prep(c) { peca.raia({ x: c.f.x, y: meio(c.f)[1], a: -PI / 2, r0: 10, r1: alto(c.f) * 2, w: 9, P, d: .3 }); },
    area(c, e) { const R = e.R, n = Math.round((s.n || 14) * (OPC.curto ? .5 : 1)); peca.onda({ x: e.x, y: e.y, r0: R * .9, r1: R, w: 7, P, d: .6 }); peca.marca({ x: e.x, y: e.y, rx: R * .9, d: .8, P, ci: 3 });
      for (let i = 0; i < n; i++) { const a = rnd() * TAU, r = R * Math.sqrt(rnd()) * .9, x = e.x + cos(a) * r, y = e.y + sin(a) * r * .62, t = .22, dl = i < 3 ? .33 : rr(.02, .32), S = rr(.7, 1.25) * (s.f || 24), ve = s.vento || 0; peca.fig({ n: s.fig, P, d: t, dl, dura: 1, ent: 0, fn: (q, u) => [x - ve * (1 - u), y - 380 * (1 - u) - S * .5, S, s.giro ? q.t * 10 + i : i] });
        peca.jorro(3, { forma: T.f[0], x, y, v0: 60, v1: 220, a0: -PI, a1: 0, g: 800, d0: .25, d1: .45, s0: 7, s1: 13, P: T.P, ci: T.ci, dl: dl + t, gy: y + 4 }); if (i % 3 === 0) peca.onda({ x, y, r1: S * 1.8, w: 5, P, d: .25, dl: dl + t }); }
      if (s.neve) peca.emissor({ taxa: 60, d: .6, fn: () => peca.particula({ forma: 'floco', x: e.x + rr(-1, 1) * R + 120, y: e.y - rr(0, 260), vx: -420, vy: 210, s: rr(8, 15), d: .4, P, ci: pega([3, 4]) }) }); },
  };
}
// pilares: a pedra em si é do px_area (fica em pé); aqui vêm o chão que se abre e o impacto
function pilares(T, s) { const B = base(T, s); return { ...B, prep(c) { peca.racha({ x: c.f.x, y: c.f.y, r: alto(c.f) * .9, P: T.P, d: .6 }); poeira({ x: c.f.x, gy: c.f.y }, 6, alto(c.f) * .7); }, pilar(c, e) { peca.racha({ x: e.x, y: e.y, r: e.r * 1.9, P: T.P, d: .8 }); peca.jorro(s.n || 6, { forma: 'pedra', x: e.x, y: e.y, r: e.r * .6, v0: 180, v1: 460, a0: -PI * .85, a1: -PI * .15, g: 1100, d0: .45, d1: .75, s0: 9, s1: 18, P: T.P, ci: [2, 3], gy: e.y + 4 }); peca.onda({ x: e.x, y: e.y, r1: e.r * 1.7, w: 8, P: T.P, d: .3 }); } }; }
// golpes em si mesmo: enquanto canaliza junta energia; no fim, o efeito em volta do corpo
function proprio(T, s) {
  const B = base(T, s), P = cor(s.p, T.P), fs = String(s.fig || T.carga).split(','), n = s.n || 6, jeito = s.j || s.arq;
  const sobe = (c, m, d) => { const f = c.f, H = alto(f); for (let i = 0; i < m; i++) { const u = m > 1 ? i / (m - 1) - .5 : 0, nm = fs[i % fs.length]; peca.fig({ n: nm, P, d, dl: i * .02, a: 0, fn: (q, v) => { const [x, y] = meio(f); return [x + u * H * 1.1, y + H * .4 - v * H * .95, H * .15 * (s.f || 1), nm === 'seta' || nm === 'divisa' || nm === 'chama' ? -PI / 2 : s.giro ? q.t * 8 : 0]; } }); } };
  const orbita = (c, m, d, vz = 6) => { const f = c.f, H = alto(f); for (let i = 0; i < m; i++) { const a0 = i / m * TAU, nm = fs[i % fs.length]; for (const cam of ['atras', 'frente']) peca.fig({ n: nm, P, d, cam, fn: (q, u) => { const a = a0 + q.t * vz, z = sin(a); if ((z > 0) !== (cam === 'frente')) return null; const [x, y] = meio(f), r = H * .72 * (1 - (s.fecha ? u * .75 : 0)); return [x + cos(a) * r, y + z * r * .34 - (s.espi ? (u - .5) * H * .8 : 0), H * .15 * (s.f || 1), s.reto ? -PI / 2 : s.giro ? q.t * 10 : 0]; } }); } };
  return { ...B, carrega() {},
    prep(c) { const f = c.f, H = alto(f); peca.onda({ x: f.x, y: f.y, r0: H * .8, r1: H * .3, w: 8, P, d: .3 }); },
    canal(c, dt, u) { const f = c.f; c.acS = (c.acS || 0) + dt * (4 + u * 5) * (OPC.curto ? .6 : 1); while (c.acS >= 1) { c.acS--; const H = alto(f), a0 = rnd() * TAU, nm = pega(fs), sb = jeito === 'sobe' || jeito === 'cura';
        peca.fig({ n: nm, P, d: .44, fn: (q, v) => { const [x, y] = meio(f), a = a0 + v * 2.4, r = H * (1.05 - v * .8); return sb ? [x + cos(a0) * H * .6, y + H * .5 - v * H, H * .1 * (s.f || 1), nm === 'seta' || nm === 'chama' ? -PI / 2 : 0] : [x + cos(a) * r, y + sin(a) * r * .7, H * .1 * (s.f || 1), s.reto ? -PI / 2 : a]; } }); if (rnd() < .3) peca.onda({ x: f.x, y: f.y, r0: H * .7, r1: H * .2, w: 6, P, d: .3 }); } },
    efeito(c) { const k0 = c.g.ef && !c.g.ef.prot && !c.g.ef.rebate ? .48 : 1, K = d => d * k0; const f = c.f, H = alto(f), [x, y] = meio(f), q = { ...c, x, y, gy: f.y, H };
      if (jeito === 'cura') { peca.coluna({ est: 'luz', x: f.x, y: f.y, h: H * 2, w: H * .42, P: cor(s.lp, PAL.CURA), d: K(.42), cam: 'atras' }); sobe(c, n, K(.7)); peca.emissor({ taxa: 12, d: K(.4), fn: () => peca.estrela({ x: x + rr(-.5, .5) * H, y: y + rr(-.5, .5) * H, R: rr(12, 22), P: cor(s.lp, PAL.CURA), d: K(.22) }) }); }
      else if (jeito === 'escudo') { peca.cupula({ f, r: H * .72, P, d: K(.85) }); orbita(c, n, K(.8), 4); peca.estrela({ x: x + H * .4, y: y - H * .4, R: H * .4, P, d: K(.25), dl: .08 }); }
      else if (jeito === 'parede') { const a = f.mira || 0; for (let i = 0; i < 3; i++) peca.fig({ n: fs[0], P, d: K(.8), dl: K(i * .05), fn: () => { const [X, Y] = meio(f); return [X + cos(a) * (H * .55 + i * 11), Y + sin(a) * H * .45, H * .55 * (s.f || 1), 0]; } }); peca.onda({ x: x + cos(a) * H * .6, y, r1: H * .8, ach: 1, cam: 'frente', w: 7, P, d: K(.4) }); }
      else if (jeito === 'orbita') orbita(c, n, K(.85), s.vz || 7);
      else if (jeito === 'grande') { peca.fig({ n: fs[0], P, d: K(.75), fn: (z, u) => { const [X, Y] = meio(f); return [X, Y - H * (.15 + u * .3), H * .62 * (s.f || 1), s.giro ? z.t * 6 : 0]; }, cam: s.tras ? 'atras' : 'frente' }); }
      else sobe(c, n, K(.7));
      if (s.im) peca.fig({ n: s.im, P: cor(s.imp, P), d: K(.7), dl: .06, x, y: y - H * .3, vy: -40, s: H * .4, a: 0, vr: s.imr || 0 });
      peca.onda({ x: f.x, y: f.y, r1: H * 1.05, w: 11, P, d: K(.42) }); if (s.co) peca.coluna({ est: s.co, x: f.x, y: f.y, h: H * 1.7, w: H * .34, P, d: K(.5), cam: 'atras' }); if (s.cr) peca.racha({ x: f.x, y: f.y, r: H, P: PAL.ROCK, d: K(.8) }); if (s.ele) peca.descarga({ f, n: 5, d: K(.8), P: PAL.ELECTRIC });
      if (s.jorra) estouro(T, q, H * .4, 12, .8); },
  };
}

const ARQ = { proj: projetil, melee: contato, dash: contato, furia: contato, raio: trovao, feixe: jato, onda: emVolta, cone: leque, area: regiao, pilares, si: proprio };
const MOVIDO = new Set(['voo', 'cavar', 'rola', 'sombra', 'barrigada', 'chute', 'prende']);   // o corpo faz um movimento especial (px_contato): aqui só o impacto muda
export const movido = g => !!g && MOVIDO.has(g.forma);

// sons: o arquivo já existia; o do impacto passa a sair junto do acerto. PICO = onde está o estalo de cada arquivo usado sozinho
let PICO = {"PRSFX- Energy Ball2.wav":0.4,"PRSFX- Dragon Breath.wav":0.13,"PRSFX- Will O Wisp2.wav":0.08,"PRSFX- Water Pulse2.wav":0.09,"PRSFX- Aqua Tail.wav":0.17,"PRSFX- Quick Attack.wav":0.18,"PRSFX- Shadow Ball2.wav":0.18,"PRSFX- Waterfall2.wav":0.19,"PRSFX- Leaf Blade.wav":0.38,"PRSFX- Meteor Mash2.wav":0.06,"PRSFX- Assurance.wav":0.07,"PRSFX- Astonish2.wav":0.06,"PRSFX- Aura Sphere2.wav":0.74,"PRSFX- Fly2.wav":0.26,"PRSFX- Brave Bird2.wav":0.13,"PRSFX- Coil.wav":0.62,"PRSFX- Psyshock2.wav":0.11,"PRSFX- Double Kick.wav":0.09,"PRSFX- Drain Punch2.wav":0.16,"PRSFX- Draining Kiss2.wav":0.24,"PRSFX- Drill Peck.wav":0.71,"PRSFX- Drill Run.wav":1.19,"PRSFX- Fire Blast.wav":0.6,"PRSFX- Fire Spin.wav":0.23,"PRSFX- Frost Breath2.wav":0.15,"PRSFX- FusionFlare3.wav":0.06,"PRSFX- Giga Impact1.wav":0.06,"PRSFX- Gust.wav":0.53,"PRSFX- Harden.wav":0.07,"PRSFX- Flamethrower.wav":0.13,"PRSFX- Leaf Tornado2.wav":0.38,"PRSFX- Liquidation4.wav":0.17,"PRSFX- Mega Drain2.wav":0.24,"PRSFX- Mystical Fire2.wav":0.06,"PRSFX- Overheat2.wav":0.08,"PRSFX- Petal Blizzard2.wav":0.41,"PRSFX- Razor Leaf1.wav":0.06,"PRSFX- Shell Trap2.wav":0.11,"PRSFX- Spacial Rend.wav":0.18,"PRSFX- Stored Power2.wav":0.1,"PRSFX- Thunder Fang.wav":0.31,"PRSFX- Triple Kick.wav":0.09,"PRSFX- Volt Switch1.wav":0.06,"PRSFX- Weather Ball1.wav":0.18,"PRSFX- Whirlpool2.wav":0.17,"PRSFX- Wild Charge2.wav":0.15,"PRSFX- Wrap.wav":0.24,"PRSFX- Wring Out2.wav":0.43,"PRSFX- Aurora Veil3.wav":0.36,"PRSFX- Blast Burn3.wav":0.09,"PRSFX- Burn Up1.wav":0.26,"Fire1":0.12,"PRSFX- Captivate.wav":0.53,"PRSFX- Chatter.wav":0.06,"PRSFX- Constrict.wav":0.06,"PRSFX- Curse.wav":0.34,"PRSFX- Brutal Swing2.wav":0.07,"PRSFX- Draco Meteor1.wav":0.08,"PRSFX- Beak Blast3":0.23,"PRSFX- Dream Eater3.wav":0.25,"PRSFX- Fiery Dance2.wav":0.06,"PRSFX- Fire Pledge.wav":0.06,"PRSFX- Force Palm1.wav":0.23,"PRSFX- Gear Up6.wav":0.16,"PRSFX- Grass Pledge2.wav":0.27,"PRSFX- King's Shield2.wav":0.07,"PRSFX- Magma Storm2.wav":0.13,"PRSFX- Mind Blow3.wav":0.17,"PRSFX- Natural Gift2.wav":0.42,"PRSFX- Outrage2.wav":0.25,"PRSFX- Petal Dance.wav":0.06,"PRSFX- Play Nice2.wav":0.32,"PRSFX- Poison Gas.wav":0.52,"PRSFX- Psycho Cut.wav":0.2,"PRSFX- Psystrike1.wav":0.26,"PRSFX- Relic Song2.wav":0.34,"PRSFX- Snore.wav":0.06,"PRSFX- Steam Eruption2.wav":0.12,"PRSFX- String Shot2.wav":0.09,"PRSFX- Swallow.wav":0.23,"PRSFX- Dark Pulse1":0.16,"PRSFX- Uproar2.wav":0.16,"PRSFX- Water Spout2.wav":0.07}; export const picos = o => { PICO = o; };
// v171: golpe de dano que só tinha som no lançamento bate com o som curto do tipo [arquivo que já existia, volume]
const BATIDA = { GRASS: ['PRSFX- Seed Bomb2.wav', 60], POISON: ['PRSFX- Toxic2.wav', 50], DRAGON: ['PRSFX- Dragon Claw.wav', 60], FIRE: ['PRSFX- Fire Lash4.wav', 55], NORMAL: ['Blow1.ogg', 60], FLYING: ['PRSFX- Acrobatics3.wav', 55], WATER: ['PRSFX- Brine.wav', 70], DARK: ['PRSFX- Feint Attack2.wav', 65], STEEL: ['PRSFX- Iron Head.wav', 70], PSYCHIC: ['PRSFX- Headbutt2.wav', 65], GHOST: ['PRSFX- Shadow Sneak1.wav', 80], ROCK: ['PRSFX- Smack Down3.wav', 55], GROUND: ['PRSFX- Mud Slap.wav', 60], BUG: ['Blow3.ogg', 55], ICE: ['PRSFX- Ice Fang2.wav', 60], FIGHTING: ['PRSFX- Close Combat.wav', 40], FAIRY: ['Saint3.ogg', 55], ELECTRIC: ['PRSFX- Zap Cannon2.wav', 70] };
const MUDOS = { 'Psychic': 'Psychic', 'Disarming Voice': 'Echoed Voice', 'Howl': 'Noble Roar1', 'Hyper Voice': 'Uproar1', 'Stuff Cheeks': 'Swallow', 'Counter': 'Force Palm1', 'Mirror Coat': 'Mirror Shot', 'Transform': 'Gear Up6', 'Alluring Voice': 'Echoed Voice', 'Confide': 'Confide', 'Growl': 'Noble Roar2' };   // golpes que não tinham som nenhum
// v171: nestes golpes o próprio jogo.js já toca estes arquivos nos eventos do corpo (sobe, cava, rola, cai...); aqui eles não tocam de novo
const DO_JOGO = { voo: ['Fly2', 'Aerial Ace', 'Brutal Swing2', 'Flying Press2'], cavar: ['Dive2', 'Dive3', 'Dig2', 'Earthquake1'], rola: ['Rollout1', 'Rollout2'], sombra: ['Phantom Force2', 'Shadow Force2'], barrigada: ['Body Slam1', 'Heavy Slam2'], chute: ['Hi Jump Kick1', 'Hi Jump Kick2', 'Jump Kick2'], prende: ['Rock Climb'], furia: ['Outrage1', 'Thrash2'] };
const jaToca = (g, s) => !!s && ((DO_JOGO[g.forma] || []).includes(s[0].replace(/^PRSFX- |\.wav$/g, '')));
function sons(forma) { const pega1 = sonsDo(forma); return (l, g) => { const r = pega1(l, g); if (!g) return r; if (jaToca(g, r.ini)) r.ini = null;
  if (g.nome === 'Fire Spin') r.imp = null;   // o redemoinho que prende já faz esse som
  if (jaToca(g, r.imp)) { const b = (forma === 'sombra' || forma === 'furia') && BATIDA[g.t]; r.imp = b ? [b[0], b[1], 100, 0] : null; } return r; }; }
function sonsDo(forma) { return (l, g) => { const r = {}; if (!l.length && g && MUDOS[g.nome]) l = [[0, 'PRSFX- ' + MUDOS[g.nome] + '.wav', 80, 100]]; if (!l.length) return r; const z = x => [x[1], x[2], x[3], PICO[x[1]] || 0]; if (forma === 'feixe') return r; if (l.length > 1) { r.ini = [l[0][1], l[0][2], l[0][3]]; const u = l.filter(x => x[1] !== l[0][1]); r.imp = z(u.length ? u[u.length - 1] : l[l.length - 1]); } else if (forma === 'melee' || forma === 'dash' || forma === 'furia' || MOVIDO.has(forma)) r.imp = z(l[0]); else { r.ini = [l[0][1], l[0][2], l[0][3]]; if (g && g.cat !== 'S' && BATIDA[g.t]) { const [n, vol] = BATIDA[g.t]; r.imp = [n, vol, 100, 0]; } } return r; }; }

// registra uma tabela "Nome|linha" de um tipo
export function lote(tipo, texto, forma) {
  const feitos = []; for (const l of texto.trim().split('\n')) { const i = l.indexOf('|'); if (i < 0) continue; const nome = l.slice(0, i).trim(), g = forma(nome); if (!g) { console.warn('golpe sem ficha', nome); continue; } if (Object.prototype.hasOwnProperty.call(MODELOS, nome)) continue; const s = ler(l.slice(i + 1)), fm = g.forma, T = { ...(TIPO[tipo]) };
    if (s.t2) T.t2 = TIPO[s.t2]; if (s.pt) { T.P = PAL[s.pt] || T.P; } if (s.mk === 'nao') T.mk = null;
    const mk = MOVIDO.has(fm) ? contato : ARQ[fm]; if (!mk) continue; const M = mk(T, s, fm); if (MOVIDO.has(fm)) { M.movido = 1; M.prep = () => {}; M.trilha = null; M.carrega = () => {}; } M.folhas = M.folhas || (fm === 'si' ? null : [['e', batidaDe(T, null), T.P], ...(fm === 'feixe' ? folhasDoJato(g) : [])]); for (const e of ((s.co || '') + ',' + (s.torre || '')).split(',')) if (COL[e] && M.folhas) M.folhas = [...M.folhas, ['j', COL[e][0], T.P], ['e', COL[e][1], T.P]]; M.som = null; M.sons = sons(fm); M.tipo = tipo; M.linhaTxt = l; if (CENAS[nome]) { encena(M, CENAS[nome], { ...nucleo, alvoDe }); M.folhas = folhasDe(nome) || []; } MODELOS[nome] = M; feitos.push(nome); }
  return feitos;
}

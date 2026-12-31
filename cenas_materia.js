// cenas_materia.js — v197 (amostra 2): golpes com matéria de verdade (rastro.js). Entram por cima da cena que o golpe já tinha; momento não escrito aqui continua o de antes.
// Cada golpe tem quatro tempos: a força junta nos pés, o corpo corre com rastro, o impacto abre com uma figura própria e os restos ficam no chão e no ar.
import { CENAS, F, C, TAU, PI, sin, cos, cl, lerp, sai, vai, hs } from './px_cena.js';
import { PRECISA } from './materia.js';
import { golpeArco, marcaChao, linguas, pedacos, estouro, cometaCorpo, rachas, vulto } from './rastro.js';
const velho = {}, troca = o => { for (const n in o) { velho[n] = CENAS[n]; CENAS[n] = { ...CENAS[n], ...o[n], grande: 1, mat: 2 }; } };
const T = (d, fn, o) => F(d, fn, { cam: 'atras', ...o });            // atrás dos dois lutadores, parado no lugar
const chao = (d, est, r) => C(d, (k, u, t, E) => marcaChao(k, est, E.x, E.gy, E.R * r, u));
const brotam = (d, est, r, h, n, v = 1) => [T(d, (k, u, t, E) => linguas(k, est, E, E.R * r, E.R * h, u, t * v, n, 0)), F(d, (k, u, t, E) => linguas(k, est, E, E.R * r, E.R * h, u, t * v, n, 1))];
const restos = (d, est, n, r) => F(d, (k, u, t, E) => pedacos(k, est, E, u, n, t, r));
const racha = (d, est, r, n) => C(d, (k, u, t, E) => rachas(k, est, E.x, E.gy, E.R * r, u, E.sd, n));
// a força junta nos pés de quem ataca: marca que abre depressa e línguas em volta
const carga = est => [C(.6, (k, u, t, E) => marcaChao(k, est, E.x, E.gy, E.R * 1.7, u)), ...brotam(.55, est, 1.15, 1.25, 9)];
const corre = (est, s = 1.25) => T(.9, (k, u, t, E) => cometaCorpo(k, est, E, E.R * s, t), { seg: 1 });
const AR = (k, est, E, dx, dy, R, a, u, inv) => golpeArco(k, est, E.x + cos(E.a) * E.R * dx, E.y + sin(E.a) * E.R * dx + E.R * dy, E.R * R, E.a + a * E.d, u, (E.d < 0) !== !!inv);
troca({
  // a mão de sombra se ergue atrás do alvo e três garras descem
  'Shadow Claw': { pre: carga('sombra'), corpo: corre('sombra'), bate: [chao(1.7, 'sombra', 3.5), ...brotam(1.45, 'sombra', 2.7, 2.3, 18), T(1.3, (k, u, t, E) => vulto(k, 'sombra', 'mao', E.x, E.y - E.R * 2.5, E.R * 3.3, .1 * sin(t * 5), u, E.d)),
    F(1.5, (k, u, t, E) => { for (let i = 0; i < 3; i++) AR(k, 'sombra', E, -.6 + (i - 1) * .55, (i - 1) * .3, 3.2 - i * .2, (i - 1) * .2, (u - i * .07) * 1.45); }), restos(1.7, 'sombra', 26, 3.6)] },
  // duas lâminas cruzam e o mato cresce de uma vez
  'Leaf Blade': { pre: carga('folha'), corpo: corre('folha', 1.1), bate: [chao(1.6, 'folha', 3), ...brotam(1.4, 'folha', 2.2, 2.4, 30, .3),
    F(1.5, (k, u, t, E) => { AR(k, 'folha', E, -.7, 0, 3.7, 0, u * 1.35); AR(k, 'folha', E, -.4, 0, 2.9, .5, (u - .16) * 1.45, 1); }), restos(1.8, 'folha', 28, 3.7)] },
  // pássaro de fogo atrás da explosão, chão rachado e brasas subindo
  'Flare Blitz': { pre: carga('fogo'), corpo: corre('fogo', 1.5), bate: [chao(1.8, 'fogo', 4), racha(1.9, 'fogo', 3.4, 8), ...brotam(1.6, 'fogo', 3, 2.7, 20), T(1.4, (k, u, t, E) => vulto(k, 'fogo', 'passaro', E.x, E.y - E.R * (1.5 + u * 1.5), E.R * 4.2, -.35 * E.d, u, E.d)),
    ...[].concat(CENAS['Flare Blitz'].bate), F(1.5, (k, u, t, E) => { for (const s of [-1, 1]) AR(k, 'fogo', E, 0, 0, 3.6, s * .6, u * 1.4, s > 0); }), restos(1.9, 'fogo', 28, 3.8)] },
  // a onda inteira dobra por cima do alvo e a água sobe em volta
  'Aqua Tail': { pre: carga('agua'), corpo: corre('agua'), bate: [chao(1.7, 'agua', 3.4), ...brotam(1.4, 'agua', 2.5, 2.1, 16),
    F(1.5, (k, u, t, E) => { AR(k, 'agua', E, -.8, -.2, 3.9, -.15, u * 1.35); AR(k, 'agua', E, -.5, .2, 2.7, .25, (u - .1) * 1.4); }), restos(1.6, 'agua', 30, 3.7)] },
  // descarga: estrela quebrada, chão rachado e aceso
  'Wild Charge': { pre: carga('raio'), corpo: corre('raio', 1.35), bate: [chao(1.4, 'raio', 3.2), racha(1.9, 'raio', 3.9, 10), F(1, (k, u, t, E) => { estouro(k, 'raio', E.x, E.y, E.R * 3.3, u * 1.15, .3); estouro(k, 'raio', E.x, E.y, E.R * 2.2, (u - .16) * 1.4, 1.3); }), ...[].concat(CENAS['Wild Charge'].bate), restos(1.4, 'raio', 24, 3.9)] },
  // o soco congela: o cristal cresce do chão, fica um instante e quebra
  'Ice Punch': { pre: carga('gelo'), corpo: corre('gelo', 1.05), bate: [chao(1.8, 'gelo', 3), ...brotam(1.6, 'gelo', 1.8, 2.7, 13, 0), ...brotam(1.45, 'gelo', 2.7, 1.6, 17, 0), F(.9, (k, u, t, E) => estouro(k, 'gelo', E.x, E.y, E.R * 2.7, u * 1.1, .2)), ...[].concat(CENAS['Ice Punch'].bate), restos(1.7, 'gelo', 26, 3.4)] },
  // cabeça de dragão morde por cima das garras
  'Dragon Claw': { pre: carga('dragao'), corpo: corre('dragao', 1.3), bate: [chao(1.6, 'dragao', 3.4), ...brotam(1.4, 'dragao', 2.6, 2.4, 12), T(1.4, (k, u, t, E) => vulto(k, 'dragao', 'dragao', E.x - E.d * E.R * (1 - 1.3 * sai(u * 3)), E.y - E.R * 1.5, E.R * 3, .12 * E.d, u, E.d)),
    F(1.35, (k, u, t, E) => { for (let i = 0; i < 3; i++) AR(k, 'dragao', E, -.9 + i * .5, 0, 3.1, 0, (u - i * .05) * 1.5); }), restos(1.6, 'dragao', 24, 3.5)] },
  // a cabeçada racha o chão e levanta um anel de rochas em volta do alvo
  'Head Smash': { pre: carga('pedra'), corpo: corre('pedra', 1.3), bate: [racha(2.1, 'pedra', 4.2, 10), chao(1.6, 'pedra', 3), ...brotam(1.6, 'pedra', 2.6, 3, 12, 0), F(1.1, (k, u, t, E) => { estouro(k, 'pedra', E.x, E.y, E.R * 3.1, u * 1.2, .4); estouro(k, 'pedra', E.x, E.y, E.R * 1.9, (u - .15) * 1.4, 1.5); }), ...[].concat(CENAS['Head Smash'].bate), restos(1.7, 'pedra', 26, 3.8)] },
  // a lâmina da mente viaja e corta em duas direções; o olho se abre atrás
  'Psycho Cut': { pre: carga('mente'), voo(k, v, t) { for (let i = 3; i >= 0; i--) { const d = i * v.s * .6; if (d > v.dist) continue; k.globalAlpha = 1 - i * .24; golpeArco(k, 'mente', v.x - v.ca * (d + v.s), v.y - v.sa * (d + v.s), v.s * 2.1, v.a + .25, .32, 0); } k.globalAlpha = 1; },
    bate: [chao(1.5, 'mente', 2.9), T(1.3, (k, u, t, E) => vulto(k, 'mente', 'olho', E.x, E.y - E.R * 1.9, E.R * 3.2, 0, u, 1)), F(1.35, (k, u, t, E) => { AR(k, 'mente', E, -.6, 0, 3.4, -.25, u * 1.4); AR(k, 'mente', E, .6, 0, 3.4, PI - .25, (u - .12) * 1.4); }), restos(1.5, 'mente', 22, 3.4)] },
  // corte em X que derrete numa poça borbulhante
  'Cross Poison': { pre: carga('veneno'), corpo: corre('veneno'), bate: [chao(2, 'veneno', 3.5), ...brotam(1.4, 'veneno', 2.4, 1.6, 15, .7), T(1.4, (k, u, t, E) => vulto(k, 'veneno', 'caveira', E.x, E.y - E.R * (1.8 + u * .6), E.R * 3, 0, u, 1)),
    F(1.4, (k, u, t, E) => { AR(k, 'veneno', E, -.9, -.4, 4.2, .75, u * 1.3); AR(k, 'veneno', E, -.9, .4, 4.2, -.75, (u - .1) * 1.4, 1); }), restos(1.8, 'veneno', 26, 3.2)] },
  // rajada de estouros curtos e, no fim, o soco grande que afunda o chão
  'Close Combat': { pre: carga('luta'), corpo: corre('luta', 1.2), bate: [racha(2, 'luta', 4, 11), C(1.6, (k, u, t, E) => marcaChao(k, 'luta', E.x, E.gy, E.R * 3.3, (u - .3) / .7)), T(1.5, (k, u, t, E) => vulto(k, 'luta', 'punho', E.x - E.d * E.R * lerp(2.6, .2, sai((u - .25) * 5)), E.y - E.R * .5, E.R * 3.7, 0, (u - .22) / .78, E.d)), ...[].concat(CENAS['Close Combat'].bate),
    F(1.4, (k, u, t, E) => { for (let i = 0; i < 6; i++) { const a = i * 2.4 + E.sd; estouro(k, 'luta', E.x + cos(a) * E.R * 1.1, E.y + sin(a) * E.R * .9, E.R * 1.15, (u - i * .055) * 3.4, a); } estouro(k, 'luta', E.x, E.y, E.R * 3.5, (u - .36) * 1.7, .2); }), restos(1.7, 'luta', 22, 3.6)] },
});
// de que folhas cada modelo precisa (as dos outros golpes a materia.js descobre sozinha)
const USA = { 'Shadow Claw': ['sombra', 'mao'], 'Leaf Blade': ['folha'], 'Flare Blitz': ['fogo', 'passaro'], 'Aqua Tail': ['agua'], 'Wild Charge': ['raio'], 'Ice Punch': ['gelo'], 'Dragon Claw': ['dragao', 'dragao'], 'Head Smash': ['pedra'], 'Psycho Cut': ['mente', 'olho'], 'Cross Poison': ['veneno', 'caveira'], 'Close Combat': ['luta', 'punho'] };
for (const n in USA) { const [e, f] = USA[n]; CENAS[n].est = e; PRECISA[n] = new Set(['marca', 'lingua', 'cometa', /Wild|Ice|Head|Close/.test(n) ? 'estouro' : 'arco'].concat(n === 'Flare Blitz' ? ['arco'] : []).map(t => t + '|' + e).concat(f ? ['fig|' + e + '|' + f] : [])); }

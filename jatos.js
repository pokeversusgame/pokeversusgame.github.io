// jatos.js — v178: todos os golpes de forma `feixe` (Flamethrower, Hydro Pump, Ice Beam, Dragon Pulse, Solar Beam...) com a matéria da energia.js.
// O corpo é uma faixa de fogo, água, gelo, luz ou raio calculada ponto a ponto, que corre da boca à ponta. Antes eram formas chapadas com contorno (v149).
//   - BOCA: a energia pulsa e solta anéis; PONTA: no ar é a cabeça do jato, no alvo é uma explosão contínua da mesma matéria;
//   - FIM: o jato se solta da boca, afina e se apaga;
//   - LUTA DE FEIXES (b.luta): os dois jatos terminam no ponto de contato, e ali estouram as duas matérias.
// Tudo em coordenadas do mundo e só em função do relógio t: congelar o relógio congela o desenho.
import { jorro, cometa, batida } from './energia.js';
import { brilho, LUZ } from './luz.js';
import { OPC } from './pxopc.js';
import { CENAS } from './px_cena.js';
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ease = x => 1 - (1 - x) * (1 - x);
const hash = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

const PAL = {
  fogo: { o: '#5E1005', d: '#E2431A', m: '#FF9A22', l: '#FFD640', c: '#FFF6C8' },
  agua: { o: '#0D2C74', d: '#2A79E6', m: '#5AB4FF', l: '#A6DCFF', c: '#FFFFFF' },
  vapor: { o: '#1B3F78', d: '#4A9CF0', m: '#8FD0FF', l: '#DDF2FF', c: '#FFFFFF' },
  gelo: { o: '#16466E', d: '#4AB4EA', m: '#8CE0FF', l: '#D8F6FF', c: '#FFFFFF' },
  psi: { o: '#4E1442', d: '#E04AA8', m: '#FF6EC4', l: '#FFB6E4', c: '#FFF0FA' },
  dragao: { o: '#1A0E58', d: '#4A34D8', m: '#6A4CFF', l: '#B6A6FF', c: '#F2FFF8', t1: '#0C4A40', t2: '#5AF0C8' },
  aco: { o: '#26314C', d: '#7388B0', m: '#9DB2D6', l: '#DDE7F7', c: '#FFFFFF' },
  solar: { o: '#7A3E00', d: '#F2A81C', m: '#FFC93A', l: '#FFEE6A', c: '#FFFFFF' },
  hyper: { o: '#5E2A05', d: '#E8541A', m: '#FF9A22', l: '#FFE04A', c: '#FFFFFF' },
  foton: { o: '#0E3A5E', d: '#2AB4E8', m: '#7AE6FF', l: '#E0FAFF', c: '#FFFFFF' },
  raio: { o: '#5A3B00', d: '#E8A800', m: '#FFD23A', l: '#FFF080', c: '#FFFFFF' },
  inseto: { o: '#27460F', d: '#5AA82A', m: '#B8E03A', l: '#F6F06A', c: '#FFFFFF' },
  folha: { o: '#12461E', d: '#2EA84A', m: '#6BDC5A', l: '#CFF59A', c: '#FFFFFF' },
  normal: { o: '#4A3A2A', d: '#C8A878', m: '#F0D8A8', l: '#FFF2D0', c: '#FFFFFF' },
};

// k: corpo; b: ponta (explosão); w: largura do corpo em x altura do Pokémon (0,6 a 0,9)
const EST = {
  'Flamethrower': { k: 'chama', p: 'fogo', w: .88, b: 'fogo' },
  'Hydro Pump': { k: 'jato', p: 'agua', w: .85, b: 'agua' },
  'Water Gun': { k: 'jato', p: 'agua', w: .42, b: 'agua', fino: 1 },
  'Scald': { k: 'jato', p: 'vapor', w: .66, b: 'agua', vapor: 1 },
  'Ice Beam': { k: 'cristal', p: 'gelo', w: .82, b: 'gelo' },
  'Aurora Beam': { k: 'cristal', p: 'gelo', w: .82, b: 'gelo', arco: 1 },
  'Psybeam': { k: 'fita', p: 'psi', w: .68, b: 'energia', aneis: 1, rainbow: 1 },
  'Signal Beam': { k: 'fita', p: 'inseto', w: .62, b: 'energia', zig: 1 },
  'Dragon Pulse': { k: 'fita', p: 'dragao', w: .78, b: 'energia', chama: 1 },
  'Flash Cannon': { k: 'luz', p: 'aco', w: .66, b: 'luz', duro: 1 },
  'Solar Beam': { k: 'luz', p: 'solar', w: .92, b: 'luz', brilho: 1, passa: 1 },
  'Hyper Beam': { passa: 1, k: 'luz', p: 'hyper', w: .9, b: 'luz', aneis: 1, duro: 1, fogo: 1 },
  'Photon Geyser': { k: 'luz', p: 'foton', w: .8, b: 'luz', brilho: 1 },
  'Charge Beam': { k: 'raio', p: 'raio', w: .46, b: 'raio' },
  'Bubble Beam': { k: 'bolhas', p: 'agua', w: .8, b: 'bolhas' },
  'Bubble': { k: 'bolhas', p: 'agua', w: .64, b: 'bolhas', poucas: 1 },
};
const POR_TIPO = {   // golpes de feixe sem receita própria caem na do tipo
  FIRE: EST['Flamethrower'], WATER: EST['Hydro Pump'], ICE: EST['Ice Beam'], PSYCHIC: EST['Psybeam'], DRAGON: EST['Dragon Pulse'], STEEL: EST['Flash Cannon'],
  ELECTRIC: EST['Charge Beam'], GRASS: { k: 'luz', p: 'folha', w: .85, b: 'luz', brilho: 1 }, BUG: EST['Signal Beam'], NORMAL: EST['Hyper Beam'],
  FAIRY: { k: 'fita', p: 'psi', w: .66, b: 'energia', aneis: 1 }, FLYING: EST['Photon Geyser'], GHOST: { k: 'fita', p: 'dragao', w: .7, b: 'energia', chama: 1 },
};

// matéria do corpo, da cabeça e da batida de cada desenho
const CORPO = { chama: 'fogo', jato: 'agua', cristal: 'gelo', fita: 'espiral', luz: 'luz', raio: 'raio', bolhas: 'bolhas' };
const CABECA = { chama: 'fogo', jato: 'agua', cristal: 'luz', fita: 'aura', luz: 'luz', raio: 'raio', bolhas: null };
const BATE = { fogo: 'fogo', agua: 'agua', gelo: 'gelo', energia: 'choque', luz: 'estelar', raio: 'raio', bolhas: 'agua' };
// paleta na ordem [contorno, escuro, médio, claro, miolo]; 'arco' = colorido como arco-íris
const CORES = new Map(); function cores(S) { const k = S.p + (S.arco || S.rainbow ? 'arco' : ''); let q = CORES.get(k); if (!q) { const p = PAL[S.p]; q = [p.o, p.d, p.m, p.t2 || p.l, p.c]; CORES.set(k, q = { base: q, corpo: S.arco || S.rainbow ? [...q, 'arco'] : q }); } return q; }
const estilo = g => EST[g.nome] || POR_TIPO[g.t] || EST['Hyper Beam'];
export function folhasDoJato(g) { const S = estilo(g), P = cores(S), L = [['j', CORPO[S.k], P.corpo], ['e', BATE[S.b], P.base], ['c', CABECA[S.k] || 'agua', P.base]]; if (S.aneis) L.push(['c', 'anel', P.base]); return L; }
function clarao(c, tipo, x, y, r, a) { const C = LUZ[tipo] || LUZ.NORMAL; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= clamp(OPC.calmo ? a * .5 : a); c.drawImage(brilho(C[0], C[1], C[2]), x - r, y - r, r * 2, r * 2); c.restore(); }
// explosão contínua: três batidas em idades diferentes, cada uma girada do seu jeito
function estoura(c, S, P, x, y, R, t, n = 3) { const m = BATE[S.b], per = m === 'raio' ? .3 : .48, gira = m === 'fogo' || m === 'choque'; for (let i = 0; i < n; i++) { const z = t / per + i / n, k = Math.floor(z), u = z - k; batida(c, m, P, x + (hash(k * 3 + i) - .5) * R * .5, y + (hash(k * 5 + i + 9) - .5) * R * .4, R * (.8 + .35 * hash(k + i * 7)), .08 + u * .92, gira ? hash(k * 7 + i) * TAU : 0, 1, OPC.calmo ? 0 : .35 * (1 - u)); } }

// c: contexto; f: lutador com f.feixe; G: geometria (EF.geoFeixe); t: relógio
export function desenharJato(c, f, G, t) {
  const b = f.feixe, g = b && b.g; if (!g || !G || G.len < 6) return false;
  const S = estilo(g), P = cores(S), dur = g.dur || 1, age = b.t || 0;
  const H = (f.raio || 30) * 2.5, W = clamp(Math.max(H * S.w, (g.larg || 20) * 1.7) * (g.pw >= 120 ? 1.4 : 1.18) * .62, 24, 105);
  const luta = !!b.luta, rest = dur - age, p = luta ? 0 : clamp(1 - rest / .3);
  if (p >= .995) return true;
  // onde o jato bate: no corpo do rival (a ponta para na frente dele) ou no fim do alcance
  const L = globalThis.__arena && globalThis.__arena.luta, o = L && L.f && L.outro(f), ref = Math.abs(G.ang - b.ang) > 1e-6 && b.ref;
  let q = 1, bate = false;
  if (!luta && o && o.vivo !== false && !o.fora) {
    const ox = ref ? b.ref.x : f.x, oy = ref ? b.ref.y : f.y, len = ref ? b.ref.len : b.len, r0 = ref ? 0 : f.raio * .6, ux = Math.cos(G.ang), uy = Math.sin(G.ang), px = o.x - ox, py = o.y - oy, u = px * ux + py * uy, lat = Math.abs(px * uy - py * ux);
    if (u > 0 && lat <= (g.larg || 20) + o.raio * .9 && len >= u - o.raio * .6) { const vis = Math.min(len, u - o.raio * .15); q = len - r0 > 1 && !(S.passa && !ref) ? clamp((vis - r0) / (len - r0), .03, 1) : 1; bate = true; }
  }
  const x1 = G.x0 + (G.x1 - G.x0) * q, y1 = G.y0 + (G.y1 - G.y0) * q, G2 = { x0: G.x0, y0: G.y0, x1, y1, ang: G.ang, len: G.len * q, len2: Math.max(1, Math.hypot(x1 - G.x0, y1 - G.y0)) };
  const ang = Math.atan2(y1 - G.y0, x1 - G.x0), len = G2.len2, pul = 1 + .05 * Math.sin(t * 34), h = W * .5 * (.55 + .45 * clamp(age / .08)) * (1 - p * .7) * pul, lz = OPC.calmo ? 0 : .26, mc = CABECA[S.k];
  c.save(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1 - p * .55;
  try {
    const X = CENAS[g.nome];   // v179: cada jato com o seu desenho (px_cena.js)
    if (X && X.jato) { X.jato(c, { x0: G.x0, y0: G.y0, x1, y1, a: ang, ca: Math.cos(ang), sa: Math.sin(ang), L: len, W, H, h: W * .5 * (1 - p * .7) * (.55 + .45 * clamp(age / .08)), t, age, p, e: ease(clamp(age / .2)), s0: p * len * .85, bate, luta, gy0: f.y, gy1: o ? o.y : y1 + H * .4, lz }); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; if (!luta) return true; }
    else { clarao(c, g.t, G.x0, G.y0, W * 1.2 * (1 - p), .45); clarao(c, g.t, x1, y1, W * (bate || luta ? 2.6 : 1.7), .75);
    jorro(c, CORPO[S.k], P.corpo, G.x0, G.y0, ang, len, h, t, { s0: p * len * .85, luz: S.k === 'bolhas' ? 0 : lz, vel: S.k === 'bolhas' ? 420 : S.k === 'cristal' ? 700 : 950, fim: bate || luta ? .5 : 1 });
    if (S.aneis) for (let i = 0; i < 4; i++) { const z = (t * 2.1 + i / 4) % 1, s = z * len; if (s > p * len * .85) cometa(c, 'anel', P.base, G.x0 + Math.cos(ang) * s, G.y0 + Math.sin(ang) * s, h * 1.05 * (.6 + .5 * z), ang, t, { sd: i * 3, al: 1 - z * .5 }); }
    if (mc && !bate && !luta) cometa(c, mc, P.base, x1 - Math.cos(ang) * h * .4, y1 - Math.sin(ang) * h * .4, h * 1.12, ang, t, { cauda: .3, luz: lz });
    // boca: a energia pulsa e solta um anel de tempos em tempos
    if (p < .5) { const e = ease(clamp(age / .2)), r = h * (S.fino ? 1.1 : .9) * (.5 + .5 * e) * (1 - p); cometa(c, mc || 'agua', P.base, G.x0, G.y0, r, ang, t * 1.3, { cauda: .12, luz: lz }); const z = t * 3 % 1; batida(c, 'choque', P.base, G.x0 + Math.cos(ang) * h * .5, G.y0 + Math.sin(ang) * h * .5, W * .62, z, 0, .55 * (1 - z), 0); }
    }
    const R = W * 1.45 * (1 - p * .6);
    if (luta) {
      if (f.lado === 1) { let x = x1, y = y1, So = S, R2 = W;   // quem desenha o choque é o lado 1, que vem depois do lado 0
        if (o && o.feixe) { const bo = o.feixe; So = estilo(bo.g); x = (x1 + o.x + Math.cos(bo.ang) * bo.len) / 2; y = (y1 + o.y - o.raio * .5 - (o.z || 0) - (bo.zAlvo || 0) + Math.sin(bo.ang) * bo.len) / 2; R2 = Math.max(W, clamp(o.raio * 2.5 * So.w, 30, 120)); clarao(c, bo.g.t, x, y, R2 * 3.4, .7); }
        const z = t * 2.4 % 1; batida(c, 'choque', P.base, x, y, R2 * 2.6, z, 0, .8 * (1 - z), 0); estoura(c, So, cores(So).base, x, y - R2 * .25, R2 * 1.7, t + .13, 3); estoura(c, S, P.base, x, y + R2 * .1, R2 * 1.5, t, 3); }
    } else if (bate) estoura(c, S, P.base, S.passa && !ref ? o.x : x1, S.passa && !ref ? o.y - (o.z || 0) - o.raio * .5 : y1, R, t, OPC.curto ? 2 : 3);
  } finally { c.restore(); }
  return true;
}

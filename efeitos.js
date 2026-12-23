// Fire Ash Alvorada (web) — efeitos procedurais dos golpes.
// Porte de mod/12 (AlvTex), 13 (AlvFx), 14 (receitas), 25 (FxPlus), 34b (FxImpacto), 34e (GolpesFortes) e 34f (GolpesFinos).
// Tudo em "px do Ruby": o canvas inteiro é desenhado com scale(escala) (o mod usa os Pokémon a 2x, a web a 3x -> 1.5).
// Texturas geradas por código em canvas fora da tela, com cache (como o AlvTex). Sem imagens externas, sem clarão de tela inteira.

import { Pix } from './fx.js';
import { desenharJato } from './jatos.js';
import { ampliar } from './liso.js';
// v175: as texturas miúdas vão à tela alisadas (4x maiores, contorno em curva). As de borda macia só ganham a suavização
const LISAS = new WeakMap();
function poe(ctx, im, x, y) {
  let v = LISAS.get(im); if (v === undefined) { v = null; const w = im.width, h = im.height; if (w * h < 24000) { const c = mk(w, h).getContext('2d', { willReadFrequently: true }); c.drawImage(im, 0, 0); const d = c.getImageData(0, 0, w, h).data; let n = 0, m = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) { n++; if (d[i] < 250) m++; } if (n && m < n * .05) { v = mk(w * 4, h * 4); v.getContext('2d').putImageData(new ImageData(ampliar(d, w, h, 4), w * 4, h * 4), 0, 0); } } LISAS.set(im, v); }
  ctx.imageSmoothingEnabled = true; v ? ctx.drawImage(v, x, y, im.width, im.height) : ctx.drawImage(im, x, y);
}
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = Math.random;
const rint = n => Math.floor(rnd() * n);
const hyp = Math.hypot;
function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hex = h => '#' + (h & 0xffffff).toString(16).padStart(6, '0');
const rgbi = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); if (w * h < 24000) c.getContext('2d', { willReadFrequently: true }); return c; };   // v175: textura miúda fica na memória comum, para ser lida e alisada sem esperar a placa de vídeo
const misturar = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, (a[3] ?? 255) + ((b[3] ?? 255) - (a[3] ?? 255)) * t];

// cor de cada tipo (Alv::HEX) e tabelas de brilho/faísca/paleta de bolhas
const HEX = { NORMAL: 0xa8a878, FIRE: 0xf08030, WATER: 0x6890f0, ELECTRIC: 0xf8d030, GRASS: 0x78c850, ICE: 0x98d8d8, FIGHTING: 0xc03028, POISON: 0xa040a0, GROUND: 0xe0c068, FLYING: 0xa890f0, PSYCHIC: 0xf85888, BUG: 0xa8b820, ROCK: 0xb8a038, GHOST: 0x705898, DRAGON: 0x7038f8, DARK: 0x705848, STEEL: 0xb8b8d0, FAIRY: 0xee99ac };
const hexT = t => HEX[t] ?? 0xffffff;
const FAISCA = { FIRE: [0xff7a1a, 0xffe27a], WATER: [0x3a9cff, 0xd8f0ff], ELECTRIC: [0xffe23a, 0xffffff], GRASS: [0x5ad83a, 0xd8ffb0], ICE: [0x8ff0ff, 0xffffff], PSYCHIC: [0xff5aa8, 0xffd0ec], DRAGON: [0x7a5aff, 0xc8b8ff], FAIRY: [0xff8fe0, 0xffffff], POISON: [0xb050e0, 0xf0c8ff], GHOST: [0x8a5ad0, 0xd8c0ff], DARK: [0xc03a5a, 0xffb0c0], NORMAL: [0xf0f0e8, 0xffffff], FLYING: [0xbfe0ff, 0xffffff], ROCK: [0xc8b48a, 0xfff0c8], GROUND: [0xc89a5a, 0xffe0a8], BUG: [0xb8d83a, 0xf0ffb0], FIGHTING: [0xff8a3a, 0xffe0b0], STEEL: [0xc8e0f0, 0xfff2b0] };
const faisca = t => FAISCA[t] || [0xffffff, 0xffffff];
const BRILHO = { FIRE: 0xff8a2a, WATER: 0x4ab0ff, ELECTRIC: 0xffe23a, GRASS: 0x7ae04a, ICE: 0x9ef0ff, PSYCHIC: 0xff6ac0, DRAGON: 0x8a6aff, FAIRY: 0xff9ae8, POISON: 0xc060f0, GHOST: 0x9a6ae0, DARK: 0xd04a6a, NORMAL: 0xffe2a8, FLYING: 0xcfe8ff, ROCK: 0xe0c890, GROUND: 0xe0b070, BUG: 0xc8e84a, FIGHTING: 0xffa040, STEEL: 0xdcecff };
const brilhoCor = t => BRILHO[t] ?? 0xffffff;
const PAL = {
  FIRE: [0x8a1408, 0xe8481a, 0xff9a2a, 0xfff0a0], WATER: [0x1848a0, 0x3a8ae8, 0x9ad8ff, 0xffffff], ICE: [0x2a78a8, 0x8ad8f0, 0xd8f8ff, 0xffffff],
  ELECTRIC: [0x9a6a00, 0xf8c818, 0xfff07a, 0xffffff], GRASS: [0x1a5a1a, 0x4aa83a, 0x9ae06a, 0xe8ffc8], POISON: [0x3a0a5a, 0x8a3ac0, 0xc87af0, 0xf8d8ff],
  PSYCHIC: [0x8a1a5a, 0xf0589a, 0xff9ad0, 0xffe8f4], GHOST: [0x2a1a4a, 0x6a4aa8, 0xa88ae0, 0xe8d8ff], DARK: [0x1a0a14, 0x4a2a3a, 0x8a4a5a, 0xd88a9a],
  DRAGON: [0x1a0a6a, 0x5a3ae0, 0x9a8aff, 0xc8fff0], FAIRY: [0x9a2a7a, 0xf088c8, 0xffc0e8, 0xffffff], ROCK: [0x3e3020, 0x8a7450, 0xc0a878, 0xe8d8b0],
  GROUND: [0x5a3a18, 0xb08850, 0xd8b880, 0xf0e0b8], STEEL: [0x4a5868, 0x9aa8b8, 0xd0dce8, 0xffffff], FIGHTING: [0x7a1a0a, 0xd84a20, 0xff9a50, 0xffe0b0],
  NORMAL: [0x6a6450, 0xc8c0a0, 0xe8e2c8, 0xffffff], BUG: [0x3a4a0a, 0x8aa820, 0xc8e05a, 0xf0ffb0], FLYING: [0x4a5a8a, 0xa8b8e8, 0xd8e4ff, 0xffffff],
  FUMACA: [0x2a2a30, 0x5a5a62, 0x86868e, 0xa8a8b0], ESPUMA: [0x6aa0d0, 0xd8f0ff, 0xffffff, 0xffffff]
};
// paletas da estrela de contato dos golpes finos [contorno, corpo, miolo]
const EST = { NORMAL: [0x5a4a30, 0xfff0c8, 0xffffff], FIGHTING: [0x7a1a0a, 0xff8a3a, 0xffe8b0], DARK: [0x1a0a14, 0x8a3a5a, 0xffb8cc], ELECTRIC: [0x7a4a00, 0xffd23a, 0xffffff], PSYCHIC: [0x7a1050, 0xff5ab0, 0xffe0f0], FIRE: [0x7a1a08, 0xff7a2a, 0xfff0a0], ICE: [0x1a5a88, 0x9ae8ff, 0xffffff], POISON: [0x3a0a5a, 0xb050e0, 0xf8d8ff] };
const est = t => EST[t] || EST.NORMAL;

//==============================================================================
// Texturas (AlvTex)
//==============================================================================
const BRANCAS = {
  ball: ['.###.', '#####', '#####', '#####', '.###.'], dot: ['.#.', '###', '.#.'],
  spark: ['...#...', '...#...', '..###..', '#######', '..###..', '...#...', '...#...'],
  star: ['...#...', '..###..', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'],
  twinkle: ['..#..', '..#..', '#####', '..#..', '..#..'],
  seta: ['...#...', '..###..', '.#####.', '###.###', '##...##', '#.....#'],
  nota: ['....#..', '....##.', '....#.#', '....#..', '....#..', '.####..', '#####..', '.###...'],
  impact: ['......#......', '......#......', '.#....#....#.', '..#..###..#..', '...#######...', '....#####....', '#############', '....#####....', '...#######...', '..#..###..#..', '.#....#....#.', '......#......', '......#......'],
  puff: ['...####...', '.########.', '.#########', '##########', '##########', '##########', '.########.', '.########.', '..######..', '....##....'],
  wisp: ['..##..', '.####.', '.####.', '######', '######', '.####.', '..##..', '...#..', '..#...'],
  shard: ['.#.', '.#.', '###', '###', '###', '###', '###', '.#.', '.#.'], needle: ['######.', '.######'],
  note: ['..####', '..#..#', '..#..#', '..#..#', '###.##', '###.##', '###...', '......'],
  arrowUp: ['...#...', '..###..', '.#####.', '#######', '..###..', '..###..', '..###..', '..###..'],
  arrowDn: ['..###..', '..###..', '..###..', '..###..', '#######', '.#####.', '..###..', '...#...'],
  heart: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], zz: ['######', '....#.', '...#..', '..#...', '.#....', '######']
};
const FL = [
  ['...#...', '..#o#..', '..#o#..', '.#oyo#.', '.#oyo#.', '#oyyyo#', '#oyWyo#', '.#oyo#.', '..###..'],
  ['..#....', '..##...', '.#oo#..', '.#oy#..', '#oyyo#.', '#oyyyo#', '#oyWyo#', '.#oyo#.', '..###..'],
  ['....#..', '...##..', '..#oo#.', '..#yo#.', '.#oyyo#', '#oyyyo#', '#oyWyo#', '.#oyo#.', '..###..'],
  ['...#...', '...#...', '..#o#..', '.#oyo#.', '.#oyo#.', '#oyyyo#', '#oyyyo#', '.#oWo#.', '..###..']
];
const CORES = {
  ember: [['.o.', 'oyo', '.o.'], { o: 'ff7a1a', y: 'ffe27a' }],
  drop: [['..#..', '..#..', '.#b#.', '#bbb#', '#bWb#', '#bbb#', '.###.'], { '#': '1f63c8', b: '4aa2f2', W: 'e8f6ff' }],
  bubble: [['..###..', '.#...#.', '#.WW..#', '#.W...#', '#.....#', '.#...#.', '..###..'], { '#': '8fd0ff', W: 'ffffff' }],
  foam: [['.##.', '#WW#', '#WW#', '.##.'], { '#': 'bfe6ff', W: 'ffffff' }],
  leaf: [['..###..', '.#lll#.', '#ldddl#', '.#lll#.', '..###..'], { '#': '2f7a2a', l: '6cd04a', d: 'a6f070' }],
  leaf2: [['..#..', '.#l#.', '#lld#', '#ldl#', '#dll#', '.#l#.', '..#..'], { '#': '2f7a2a', l: '6cd04a', d: 'a6f070' }],
  petal: [['.##.', '#pp#', '.##.'], { '#': 'ff8fc8', p: 'ffd0ea' }],
  rock0: [['.###.', '#lmm#', '#mmd#', '.###.'], { '#': '4e4a44', l: 'c4bcae', m: '948b7c', d: '6e665a' }],
  rock1: [['.##.', '#lm#', '#md#', '.##.'], { '#': '4e4a44', l: 'c4bcae', m: '948b7c', d: '6e665a' }],
  rock2: [['..###..', '.#llm#.', '#lmmmd#', '#mmmdd#', '.#mdd#.', '..###..'], { '#': '4e4a44', l: 'c4bcae', m: '948b7c', d: '6e665a' }],
  dirt: [['.d.', 'dmd', '.d.'], { d: '7a5a38', m: 'a07a4c' }],
  clip: [['l.', 'l#', '#l', '.#'], { l: '8ed86a', '#': '3f8a3c' }],
  ice: [['.#..', '#W#.', '#Wc#', '#cc#', '#cc#', '.#c#', '.##.', '..#.'], { '#': '3a9ad0', c: '9ee8ff', W: 'ffffff' }],
  goo: [['.####.', '#ppWp#', '#pppp#', '#ppdp#', '.####.'], { '#': '4a1a6a', p: 'a050d0', d: '7a30a8', W: 'f0c8ff' }],
  feather: [['.#####.', '#WWWWW#', '.#####.', '......#'], { '#': 'b8c8d8', W: 'ffffff' }],
  smoke: [['...####...', '.##aaaa##.', '.#aaabbaa#', '#aaabbbaa#', '#aabbbbba#', '#aabbbbaa#', '#aaabbaaa#', '.#aaaaaa#.', '..##aa##..', '....##....'], { '#': '8a8a8a', a: 'b4b4b4', b: 'd8d8d8' }],
  dust: [['..####..', '.#aaaa#.', '#aabbaa#', '#abbbba#', '#abbbba#', '#aabbaa#', '.#aaaa#.', '..####..'], { '#': 'b89a6a', a: 'd2b888', b: 'e8d4aa' }]
};
const COR_FLAME = { '#': 'e8401c', o: 'ff8a1e', y: 'ffd23a', W: 'fff6c8' }, COR_BFLAME = { '#': '4a2a9a', o: '7a5aff', y: 'b8a8ff', W: 'ffffff' };
const DECAIS = ['scorch', 'crater', 'crack', 'splat', 'puddle', 'frost', 'skid'];
// golpes de status lançados: cada grupo tem cabeça, rastro e chegada próprios (nada de risco amarelo)
const ESTILO_ST = { 'Sleep Powder': ['po', 0x8ad8ff], 'Poison Powder': ['po', 0xc060f0], 'Stun Spore': ['po', 0xffe04a], 'Spore': ['po', 0xc8e07a],
  'Sing': ['som', 0xff8ad8], 'Grass Whistle': ['som', 0x8ae07a], 'Hypnosis': ['hipno', 0xc87aff], 'Glare': ['olhar', 0xffd23a],
  'Will-O-Wisp': ['fogo', 0x8a8aff], 'Thunder Wave': ['choque', 0xffe23a], 'Toxic': ['toxico', 0xa040e0] };
const NAO_BRANCAS = ['esfera_sombra', 'esfera_lodo', 'esfera_aura', 'esfera_folha', 'lua', 'eletro'];
const MACIAS = new Set(['glow', 'light', 'disco_macio', 'disco_suave', 'estrela8', 'anel_grosso', 'linha_vel', 'fita', 'faixa_macia', 'orbe', 'raio_luz', 'lamina', 'crescente', 'streak', 'coluna']);
const branca = n => !CORES[n] && !/^(flame|bflame|vb_|vbp_|espinho_|f_)/.test(n) && !DECAIS.includes(n) && !NAO_BRANCAS.includes(n);

function pix(rows, mapa) {
  const c = mk(rows[0].length, rows.length), x = c.getContext('2d');
  rows.forEach((r, j) => { [...r].forEach((ch, i) => { const col = mapa[ch]; if (col) { x.fillStyle = col; x.fillRect(i, j, 1, 1); } }); });
  return c;
}
const mapaHex = m => { const o = {}; for (const k in m) o[k] = '#' + m[k]; return o; };
// bitmap por pixel: fn(x,y) -> [r,g,b,a?] | null
function ppx(w, h, fn) {
  const c = mk(w, h), x = c.getContext('2d'), d = x.createImageData(c.width, c.height);
  for (let y = 0; y < c.height; y++) for (let xx = 0; xx < c.width; xx++) {
    const v = fn(xx, y); if (!v) continue; const i = (y * c.width + xx) * 4;
    d.data[i] = v[0]; d.data[i + 1] = v[1]; d.data[i + 2] = v[2]; d.data[i + 3] = v[3] === undefined ? 255 : Math.max(0, Math.min(255, Math.round(v[3])));
  }
  x.putImageData(d, 0, 0); return c;
}
const BR = [255, 255, 255];
function fillpx(c, x, y, w, h, col) { const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); }
const rgba = (c, a = 255) => `rgba(${c[0]},${c[1]},${c[2]},${a / 255})`;
const rgbaH = (h, a = 255) => rgba(rgbi(h), a);

// anel e disco por rasterização (Alv.anel / Alv.disco): centro na célula (r+1)
const ANEIS = new Map();
function anelTex(r, esp, cor, disco = false) {
  const k = `${disco ? 'd' : 'a'}${r}_${esp}_${cor}`; let b = ANEIS.get(k); if (b) return b;
  const ri = disco ? -1 : Math.max(r - esp, 0), [cr, cg, cb] = rgbi(cor & 0xffffff), ca = cor > 0xffffff ? (cor >>> 24) : 255;
  b = ppx(r * 2 + 2, r * 2 + 2, (x, y) => { const d = hyp(x - r - 0.5 + 0.5 - 0.0, y - r - 0.5 + 0.5 - 0.0); return d <= r + 0.4 && d >= ri - 0.4 ? [cr, cg, cb, ca] : null; });
  ANEIS.set(k, b); return b;
}
function elipses(w, h, lista) {
  const c = mk(w, h);
  for (const [rx, ry, col] of lista) for (let y = 0; y < h; y++) {
    const dy = (y + 0.5 - h / 2) / ry; if (Math.abs(dy) >= 1) continue; const lw = rx * Math.sqrt(1 - dy * dy);
    fillpx(c, w / 2 - lw, y, lw * 2, 1, col);
  } return c;
}
function arco(c, cx, cy, r, a0, a1, col, larg) { for (let a = a0; a <= a1; a += 0.03) fillpx(c, Math.floor(cx + Math.cos(a) * r), Math.floor(cy + Math.sin(a) * r), larg, larg, col); }

function esfera(nucleo, borda, r = 7, arcos = 3) {
  const n = (r + 4) * 2, c = n / 2, cn = rgbi(nucleo), cb = rgbi(borda), passo = TAU / Math.max(arcos, 1);
  return ppx(n, n, (x, y) => {
    const dx = x + 0.5 - c, dy = y + 0.5 - c, d = hyp(dx, dy);
    if (d <= r) { const k = hyp(dx + r * 0.35, dy + r * 0.35) / (r * 1.3); let col = misturar(cn, cb, clamp(0.55 - k * 0.6, 0, 0.55)); if (k < 0.18) col = misturar(col, BR, 0.7); if (d > r - 1.2) col = misturar(col, cb, 0.6); return col; }
    if (d <= r + 2.3 && arcos > 0 && ((Math.atan2(dy, dx) + TAU) % passo) < passo * 0.5) return [...cb, 235];
    if (d <= r + 3.6) return [...cb, 70]; return null;
  });
}
function bolha(pal, r, k) {
  const rng = mulberry(k * 7919 + r * 31 + pal[1]), p1 = rng() * 6.283, p2 = rng() * 6.283, a1 = 0.1 + rng() * 0.08, a2 = 0.05 + rng() * 0.06;
  const n = Math.ceil(r * 1.25 + 3) * 2, c = n / 2, con = rgbi(pal[0]), cor = rgbi(pal[1]), luz = rgbi(pal[2]), mio = rgbi(pal[3]);
  const som = [0, 1, 2].map(i => Math.round(cor[i] * 0.72 + con[i] * 0.28));
  return ppx(n, n, (x, y) => {
    const dx = x + 0.5 - c, dy = y + 0.5 - c, d = hyp(dx, dy), a = Math.atan2(dy, dx), rr = r * (1 + a1 * Math.sin(3 * a + p1) + a2 * Math.sin(5 * a + p2));
    if (d > rr) return null; if (d > rr - 1.15) return con;
    const kd = hyp(dx + r * 0.34, dy + r * 0.38) / r; return kd < 0.26 ? mio : (kd < 0.6 ? luz : ((dx + dy) > r * 0.55 ? som : cor));
  });
}
function pintar(w, h, m, cores, contorno) {
  const c = mk(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = m[y][x];
    if (v > 0) fillpx(c, x, y, 1, 1, cores[v]);
    else if ((x > 0 && m[y][x - 1] > 0) || (x < w - 1 && m[y][x + 1] > 0) || (y > 0 && m[y - 1][x] > 0) || (y < h - 1 && m[y + 1][x] > 0)) fillpx(c, x, y, 1, 1, contorno);
  } return c;
}
const grade = (w, h) => Array.from({ length: h }, () => new Array(w).fill(0));
function estrela(o, f, c) {
  const n = 33, cc = n / 2, m = grade(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x + 0.5 - cc, dy = y + 0.5 - cc, r = hyp(dx, dy) / (cc - 1.5), a = Math.atan2(dy, dx), k = Math.round(a / (Math.PI / 4)), da = Math.abs(a - k * Math.PI / 4);
    const fp = Math.max(1 - da / 0.36, 0), lim = 0.24 + ((k % 2 === 0) ? 0.76 : 0.4) * fp ** 1.5; if (r > lim) continue; m[y][x] = r < 0.17 + 0.12 * fp ? 2 : 1;
  } return pintar(n, n, m, [null, hex(f), hex(c)], hex(o));
}
function linhaVel(f) {
  const w = 30, h = 5, fc = rgbi(f);
  return ppx(w, h, (x, y) => { const s = Math.sin(Math.PI * (x + 0.5) / w), t = 2.2 * s ** 0.7, a = 255 * Math.min(s * 1.6, 1), d = Math.abs(y - 2); if (d <= t - 1) return [...fc, a]; if (d <= t) return [48, 52, 70, a * 0.55]; return null; });
}
// raio grosso (3 camadas) — origem em (0,0) apontando para +x; guarda a origem no canvas
function raioTex(l, w, ramos, k) {
  const rng = mulberry(k * 977 + l * 13 + w * 7 + ramos * 31), R = () => rng();
  const fino = (pts, a) => { const nv = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.max(hyp(dx, dy), 0.01), off = (R() * 2 - 1) * a; nv.push([(p[0] + q[0]) / 2 - dy / d * off, (p[1] + q[1]) / 2 + dx / d * off], q); } return nv; };
  const zig = (x0, y0, x1, y1, nseg, amp) => {
    const dx = x1 - x0, dy = y1 - y0, d = Math.max(hyp(dx, dy), 0.01), nx = -dy / d, ny = dx / d; const pts = [[x0, y0]]; let sinal = R() < 0.5 ? -1 : 1;
    for (let i = 1; i < nseg; i++) { const t = (i + (R() - 0.5) * 0.45) / nseg, o = sinal * amp * (0.4 + R() * 0.8); if (R() < 0.8) sinal = -sinal; pts.push([x0 + dx * t + nx * o, y0 + dy * t + ny * o]); }
    pts.push([x1, y1]); return fino(pts, amp * 0.22);
  };
  const nseg = Math.max(Math.round(l / 27), 2), principal = zig(0, 0, l, 0, nseg, Math.max(l * 0.06, 2.5)), cam = [[principal, w]];
  for (let i = 0; i < ramos; i++) { const j = Math.floor(principal.length * (0.2 + 0.6 * (i + 0.5) / ramos)), p = principal[j], ang = (i % 2 === 0 ? -1 : 1) * (0.5 + R() * 0.45), comp = l * (0.13 + R() * 0.1); cam.push([zig(p[0], p[1], p[0] + Math.cos(ang) * comp, p[1] + Math.sin(ang) * comp, 2, comp * 0.2), Math.max(w * 0.5, 1)]); }
  const pad = Math.ceil(w / 2 + 3), ys = cam.flatMap(([c]) => c.map(q => q[1])), xs = cam.flatMap(([c]) => c.map(q => q[0]));
  const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad, bw = Math.ceil(Math.max(...xs) - x0 + pad + 1), bh = Math.ceil(Math.max(...ys) - y0 + pad + 1), b = mk(bw, bh);
  for (const [c, extra] of [[0xc87800, 1.1], [0xfff06a, 0], [0xffffff, -1]]) for (const [pts, ww] of cam) {
    const r = extra >= 0 ? ww / 2 + extra : Math.max(ww * 0.3, 0.6), lado = Math.max(Math.round(r * 2), 1), passo = Math.max(r * 0.7, 1);
    for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1], d = hyp(q[0] - p[0], q[1] - p[1]), n = Math.max(Math.ceil(d / passo), 1); for (let j = 0; j <= n; j++) { const t = j / n; fillpx(b, p[0] + (q[0] - p[0]) * t - x0 - lado / 2, p[1] + (q[1] - p[1]) * t - y0 - lado / 2, lado, lado, hex(c)); } }
  }
  b.origem = [-x0, -y0]; return b;
}
function dentadura(v, baixo) {
  const w = 40, h = 22, m = grade(w, h), nd = 6, tw = (w - 4) / nd;
  for (let x = 0; x < w; x++) {
    const u = (x + 0.5 - w / 2) / (w / 2), yb = 4 + 6 * u * u;
    for (let y = Math.floor(yb - 3); y <= Math.ceil(yb) - 1; y++) if (y >= 0 && y < h && x > 1 && x < w - 2) m[y][x] = 3;
    for (let i = 0; i < nd; i++) { const xi = 2 + tw * (i + 0.5), presa = v === 'p' && (i === 1 || i === nd - 2), prof = presa ? 14 : 8, f = 1 - Math.abs(x + 0.5 - xi) / (tw / 2); if (f <= 0) continue; const yt = yb + prof * f; for (let y = Math.floor(yb); y <= Math.floor(yt); y++) if (y >= 0 && y < h) m[y][x] = (x + 0.5 > xi ? 2 : 1); }
  }
  if (baixo) m.reverse();
  return pintar(w, h, m, [null, '#ffffff', '#d0c8dc', '#7a2034'], '#1a1018');
}
function elipseTex(rx, ry, esp, c, bo) {
  const w = rx * 2 + 6, h = ry * 2 + 6, cx = w / 2, cy = h / 2, b = mk(w, h), cc = hex(c), cb = rgbaH(bo, 200);
  const meia = (a, bb, y) => (bb <= 0 || Math.abs(y) >= bb) ? null : a * Math.sqrt(1 - (y / bb) ** 2);
  for (let yy = 0; yy < h; yy++) {
    const y = yy + 0.5 - cy, w0 = meia(rx + 1.4, ry + 1.4, y); if (w0 == null) continue;
    const w1 = meia(rx, ry, y), w2 = meia(rx - esp, ry - esp, y), w3 = meia(rx - esp - 1.4, ry - esp - 1.4, y), fx = [];
    if (w1 == null) fx.push([-w0, w0, cb]); else { fx.push([w1, w0, cb], [-w0, -w1, cb]); if (w2 == null) fx.push([-w1, w1, cc]); else { fx.push([w2, w1, cc], [-w1, -w2, cc]); if (w3 == null) fx.push([-w2, w2, cb]); else fx.push([w3, w2, cb], [-w2, -w3, cb]); } }
    for (const [a, bb2, col] of fx) { const xa = Math.round(cx + a), xb = Math.round(cx + bb2); fillpx(b, xa, yy, Math.max(xb - xa, 1), 1, col); }
  } return b;
}

const CACHE = new Map();
function tex(n) { let b = CACHE.get(n); if (!b) { b = criar(n); CACHE.set(n, b); } return b; }
function criar(nome) {
  let m;
  if (BRANCAS[nome]) return pix(BRANCAS[nome], { '#': '#fff' });
  if (CORES[nome]) return pix(CORES[nome][0], mapaHex(CORES[nome][1]));
  if ((m = /^(b?flame)(\d)$/.exec(nome))) return pix(FL[+m[2]], mapaHex(m[1] === 'flame' ? COR_FLAME : COR_BFLAME));
  if ((m = /^vb_([A-Z]+)_(\d)$/.exec(nome))) return bolha(PAL[m[1]] || PAL.NORMAL, 6, +m[2]);
  if ((m = /^vbp_([A-Z]+)_(\d)$/.exec(nome))) return bolha(PAL[m[1]] || PAL.NORMAL, 4, +m[2]);
  if ((m = /^espinho_([A-Z]+)$/.exec(nome))) {
    const pal = PAL[m[1]] || PAL.ROCK, w = 11, h = 22, [con, cor, luz, mio] = pal.map(rgbi);
    return ppx(w, h, (x, y) => { const t = y / (h - 1), half = 0.6 + t * (w / 2 - 0.6), dx = x + 0.5 - w / 2; if (Math.abs(dx) > half) return null; let col = (Math.abs(dx) > half - 1.1 || y === h - 1) ? con : (dx < -half * 0.25 ? luz : (dx < half * 0.3 ? cor : con)); if (Math.abs(dx) < 0.8 && t < 0.35 && y > 1) col = mio; return col; });
  }
  if ((m = /^f_star_([0-9a-f]{6})_([0-9a-f]{6})_([0-9a-f]{6})$/.exec(nome))) return estrela(parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16));
  if ((m = /^f_vel_([0-9a-f]{6})$/.exec(nome))) return linhaVel(parseInt(m[1], 16));
  if ((m = /^f_bolt_(\d+)_(\d+)_(\d+)_(\d+)$/.exec(nome))) return raioTex(+m[1], +m[2], +m[3], +m[4]);
  if ((m = /^f_jaw_(sup|inf)_([np])$/.exec(nome))) return dentadura(m[2], m[1] === 'inf');
  if ((m = /^f_eli_(\d+)_(\d+)_(\d+)_([0-9a-f]{6})_([0-9a-f]{6})$/.exec(nome))) return elipseTex(+m[1], +m[2], +m[3], parseInt(m[4], 16), parseInt(m[5], 16));
  switch (nome) {
    case 'glow': case 'light': {
      const n = nome === 'glow' ? 16 : 32, r = n / 2;
      return ppx(n, n, (x, y) => { const d = hyp(x + 0.5 - r, y + 0.5 - r) / r; if (d >= 1) return null; const a = nome === 'glow' ? (d < 0.35 ? 1 - d * 1.3 : 0.55 * (1 - d) / 0.65) : (d < 0.5 ? 0.7 - d : 0.2 * (1 - d) / 0.5); return [255, 255, 255, a * 255]; });
    }
    case 'ring': return anelTex(7, 2, 0xffffff);
    case 'streak': { const b = mk(12, 2); for (let i = 0; i < 12; i++) fillpx(b, i, 0, 1, 2, `rgba(255,255,255,${0.25 + i / 16})`); return b; }
    case 'slash': { const b = mk(18, 9); arco(b, 9, 15, 12, Math.PI * 1.18, Math.PI * 1.82, '#fff', 2); arco(b, 9, 16, 10, Math.PI * 1.22, Math.PI * 1.78, 'rgba(255,255,255,.5)', 1); return b; }
    case 'pena': return ppx(11, 5, (x, y) => { const t = x / 10, meia = y === 2 ? 0 : Math.abs(y - 2); if (y === 2 && x < 10) return [255, 255, 255]; if (meia === 1 && x >= 2 && x <= 9) return [235, 235, 240, 230]; if (meia === 2 && x >= 4 && x <= 8) return [210, 210, 220, 170 * (1 - t * 0.3)]; return null; });
    case 'palma': return pintar(9, 11, [
      [0,1,0,1,0,1,0,0,0],[0,1,0,1,0,1,0,1,0],[0,1,0,1,0,1,0,1,0],[0,1,1,1,1,1,0,1,0],[0,1,1,1,1,1,1,1,0],
      [1,1,1,1,1,1,1,1,0],[1,1,1,1,1,1,1,1,0],[0,1,1,1,1,1,1,1,0],[0,1,1,1,1,1,1,0,0],[0,0,1,1,1,1,1,0,0],[0,0,0,0,0,0,0,0,0]], [null, '#fff'], 'rgba(120,40,60,.9)');
    case 'claw': { const b = mk(14, 14); for (let k = 0; k < 3; k++) for (let j = 0; j < 14; j++) { const t = j / 13, x = (2 + k * 4) + 2 * (1 - (2 * t - 1) ** 2); fillpx(b, x, j, 2, 1, '#fff'); } return b; }
    case 'swirl': { const b = mk(11, 11); for (let a = 0; a < 12; a += 0.1) { const r = a * 0.42; fillpx(b, clamp(Math.floor(5.5 + Math.cos(a) * r), 0, 10), clamp(Math.floor(5.5 + Math.sin(a) * r), 0, 10), 1, 1, '#fff'); } return b; }
    case 'scorch': return elipses(22, 12, [[10.5, 5.5, 'rgba(30,20,12,.5)'], [6, 3, 'rgba(14,8,4,.5)']]);
    case 'crater': { const b = elipses(28, 16, [[13.5, 7.5, 'rgba(70,48,28,.55)'], [9, 4.8, 'rgba(40,26,14,.65)']]); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; fillpx(b, 14 + Math.cos(a) * 12.5, 8 + Math.sin(a) * 6.8, 2, 1, 'rgba(150,118,76,.85)'); } return b; }
    case 'splat': return elipses(16, 9, [[6, 3.2, 'rgba(255,255,255,.55)']]);
    case 'puddle': return elipses(24, 12, [[11, 5, 'rgba(40,110,200,.55)'], [6, 2.4, 'rgba(150,200,255,.47)']]);
    case 'frost': { const b = elipses(24, 14, [[11, 6, 'rgba(200,240,255,.45)']]); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; for (let k = 0; k < 7; k++) fillpx(b, 12 + Math.cos(a) * k * 1.4, 7 + Math.sin(a) * k * 0.8, 1, 1, 'rgba(255,255,255,.9)'); } return b; }
    case 'crack': { const b = mk(24, 14), R = mulberry(77); for (const [x2, y2] of [[2, 2], [22, 3], [4, 13], [20, 12], [12, 0]]) for (let k = 0; k < 10; k++) { const t = k / 9; fillpx(b, 12 + (x2 - 12) * t + Math.floor(R() * 2), 7 + (y2 - 7) * t, 1, 1, 'rgba(40,26,14,.75)'); } return b; }
    case 'skid': { const b = mk(16, 6); for (let i = 0; i < 16; i++) { const a = 0.15 + 0.45 * Math.sin(i / 15 * Math.PI); fillpx(b, i, 1, 1, 1, `rgba(40,28,16,${a})`); fillpx(b, i, 4, 1, 1, `rgba(40,28,16,${a})`); } return b; }
    case 'px': { const b = mk(2, 2); fillpx(b, 0, 0, 2, 2, '#fff'); return b; }
    case 'esfera_sombra': return esfera(0x1a0a2a, 0xa07aff, 7, 3);
    case 'esfera_lodo': return esfera(0x4a1a6a, 0xd080ff, 7, 4);
    case 'esfera_aura': return esfera(0x3a6ad8, 0xbfe0ff, 7, 3);
    case 'esfera_folha': return esfera(0x2a7a2a, 0xb8ff7a, 7, 3);
    case 'lua': return ppx(22, 22, (x, y) => { const d = hyp(x + 0.5 - 11, y + 0.5 - 11); if (d <= 7.5) return hyp(x + 0.5 - 14.5, y + 0.5 - 9.5) <= 5.6 ? [216, 144, 224] : [255, 236, 250]; if (d <= 10.5) return [255, 143, 224, 110 * (10.5 - d) / 3]; return null; });
    case 'eletro': {
      const b = ppx(20, 20, (x, y) => { const d = hyp(x + 0.5 - 10, y + 0.5 - 10); if (d <= 3.6) return [255, 255, 255]; if (d <= 6.5) return [255, 242, 122, 235]; if (d <= 9.5) return [255, 226, 58, 120 * (9.5 - d) / 3]; return null; });
      for (const [a, l] of [[0.3, 1.1], [2.2, 0.9], [4.1, 1.3]]) for (let k = 0; k < 6; k++) { const r = 4 + k * l; fillpx(b, 10 + Math.cos(a + k * 0.15) * r, 10 + Math.sin(a + k * 0.15) * r, 1, 1, 'rgb(255,250,200)'); } return b;
    }
    case 'crescente': return ppx(16, 16, (x, y) => { const d = hyp(x + 0.5 - 8, y + 0.5 - 8), d2 = hyp(x + 0.5 - 4.5, y + 0.5 - 8); if (d <= 7.5 && d2 >= 5.6) return d2 < 6.5 ? [255, 255, 255, 110] : [255, 255, 255]; return null; });
    case 'estrela8': {
      const n = 96, c = n / 2;
      return ppx(n, n, (x, y) => { const dx = x + 0.5 - c, dy = y + 0.5 - c, r = hyp(dx, dy) / c; if (r >= 1) return null; const a = Math.atan2(dy, dx), k = Math.round(a / (Math.PI / 4)), da = Math.abs(a - k * Math.PI / 4), f = Math.max(1 - da / 0.17, 0), lim = 0.16 + ((k % 2 === 0) ? 0.84 : 0.5) * f ** 1.6, v = r < lim ? 1 : Math.max(1 - (r - lim) / 0.05, 0), core = Math.max(1 - r / 0.3, 0), al = Math.max(v, core * 0.9); return al <= 0.01 ? null : [255, 255, 255, al * 255]; });
    }
    case 'linha_vel': return ppx(64, 5, (x, y) => { const t = x / 63, a = t < 0.25 ? t / 0.25 : (1 - t) / 0.75, w = y === 2 ? 1 : (y === 1 || y === 3 ? 0.55 : 0.18); return [255, 255, 255, 255 * a * w]; });
    case 'anel_grosso': { const n = 96, c = n / 2; return ppx(n, n, (x, y) => { const r = hyp(x + 0.5 - c, y + 0.5 - c) / c, d = Math.abs(r - 0.82) / 0.16; return d >= 1 ? null : [255, 255, 255, 255 * (1 - d) ** 1.5]; }); }
    case 'lamina': return ppx(48, 48, (x, y) => { const dx = x + 0.5 - 24, dy = y + 0.5 - 24, d1 = hyp(dx, dy), d2 = hyp(dx + 7, dy); if (d1 > 22 || d2 < 19.5) return null; const ang = Math.abs(Math.atan2(dy, dx)); if (ang > 1.45) return null; const t = 1 - ang / 1.45, borda = Math.min((d2 - 19.5) / 3, 1); return [255, 255, 255, 255 * Math.min(t * 1.6, 1) * (0.45 + 0.55 * borda)]; });
    case 'orbe': return ppx(20, 20, (x, y) => { const d = hyp(x + 0.5 - 10, y + 0.5 - 10), al = d <= 3.5 ? 255 : d <= 5 ? 200 : d <= 6.6 ? 255 : d <= 9.8 ? 110 * (9.8 - d) / 3.2 : 0; return al > 0 ? [255, 255, 255, al] : null; });
    case 'fita': return ppx(16, 8, (x, y) => { const dy = Math.abs(y + 0.5 - 4) / 4, tx = 1 - Math.abs(x + 0.5 - 8) / 8, al = 255 * (1 - dy * dy) * Math.min(tx * 2, 1); return al > 0 ? [255, 255, 255, al] : null; });
    case 'raio_luz': return ppx(6, 32, (x, y) => { const fy = y < 8 ? y / 8 : (32 - y) / 24, fx = 1 - Math.abs(x + 0.5 - 3) / 3, al = 255 * fx * fy; return al > 0 ? [255, 255, 255, al] : null; });
    case 'disco_macio': return ppx(16, 16, (x, y) => { const d = hyp(x + 0.5 - 8, y + 0.5 - 8) / 8; if (d >= 1) return null; return [255, 255, 255, d < 0.65 ? 255 : 255 * (1 - (d - 0.65) / 0.35)]; });
    case 'disco_suave': return ppx(64, 64, (x, y) => { const d = hyp(x + 0.5 - 32, y + 0.5 - 32) / 32; return d >= 1 ? null : [255, 255, 255, (1 - d) ** 1.6 * 255]; });
    case 'faixa_macia': return ppx(8, 16, (x, y) => { const d = Math.abs(y + 0.5 - 8) / 8; return [255, 255, 255, (1 - d * d) ** 0.7 * 255]; });
    case 'coluna': return ppx(24, 96, (x, y) => { const fy = Math.min(y / 30, 1), fx = 1 - Math.abs(x + 0.5 - 12) / 12, a = 255 * fx ** 1.6 * fy; return a > 0 ? [255, 255, 255, a] : null; });
  }
  return pix(BRANCAS.ball, { '#': '#fff' });
}
// textura tingida (as "brancas" recebem a cor do golpe, como s.color = cor no RGSS: troca o RGB e mantém o alfa)
const TINTAS = new Map();
function tingida(n, cor) {
  const k = n + '|' + cor; let b = TINTAS.get(k); if (b) return b;
  const o = tex(n); b = mk(o.width, o.height); const g = b.getContext('2d'); g.drawImage(o, 0, 0);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = hex(cor); g.fillRect(0, 0, b.width, b.height);
  if (o.origem) b.origem = o.origem; TINTAS.set(k, b); return b;
}

//==============================================================================
// Núcleo (AlvFx): partículas em pool, extras, marcas, agenda
//==============================================================================
const K = 2.0, KS = 2.4;           // K = Alv::ESCALA do mod; KS = tamanho das partículas (px do Ruby)
const NUCLEO_T = 0.12, VIDA_MARCA = 1.5;
const idDe = n => String(n).toUpperCase().replace(/[^A-Z]/g, '');

export class Efeitos {
  constructor({ escala = 1.5, leve = false, max = null, altura = null, desenharCorpo = null } = {}) {
    this.P = escala; this.leve = !!leve; this.max = max ?? (leve ? 110 : 380);
    this.hAltura = altura; this.hCorpo = desenharCorpo;
    this.ps = []; this.ex = []; this.marcas = []; this.ag = []; this.desl = [];
    this.L = null; this.relogio = 0; this.kick = 0; this.kickF = 0; this.kickD = .1;
    this.proj = new Map(); this.feixe = new Map(); this.estados = new Map();
    this.fino = null; this.fino_uso = null; this.fisico = null; this.tick_leve = false;
    this.grandes = []; this._mat = null; this.ultStatus = [null, null]; this.tqs = 0;
  }
  limpar() { this.ps.length = 0; this.ex.length = 0; this.marcas.length = 0; this.ag.length = 0; this.desl.length = 0; this.proj.clear(); this.feixe.clear(); this.estados.clear(); this.kick = 0; this.grandes.length = 0; }
  cor(h) { return h; }
  rr(dt, taxa) { if (this.leve) taxa *= 0.4; return Math.floor(dt * taxa + rnd()); }
  depois(t, fn) { this.ag.push([t, fn]); }
  grande(x, y, dur) {
    this.grandes = this.grandes.filter(g => g[2] > this.relogio);
    const n = this.grandes.filter(g => Math.abs(g[0] - x) < 76 && Math.abs(g[1] - y) < 64).length;
    this.grandes.push([x, y, this.relogio + dur]); return n < 2 ? 1 : (n === 2 ? 0.6 : 0.4);
  }

  // ---- emissor de partículas: e(x, y, {opções}) como no Alvorada ----
  e(x, y, o) {
    let n = o.n ?? 1; if (this.leve && n > 1) n = Math.ceil(n * 0.4);
    for (let i = 0; i < n; i++) {
      if (this.ps.length >= this.max) break;
      const frames = o.frames || null, t = frames ? frames + '0' : (o.tex || 'glow');
      const a = o.dir != null ? o.dir + (rnd() - 0.5) * 2 * (o.spread ?? 0.5) : rnd() * TAU;
      const sp = (o.speed ?? 40) * K * (0.4 + rnd() * 0.8), j = (o.jitter || 0) * K;
      const esc = o.size ? o.size / 8 : (o.scale ?? 1);
      const vida = Math.min((o.life ?? 0.4) * (0.8 + rnd() * 0.4), 2);
      const p = {
        tex: t, frames, x: x + (rnd() - 0.5) * 2 * j, y: y + (rnd() - 0.5) * 2 * j, z: (o.z || 0) * K,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.75, vz: (o.vz || 0) * K * (0.6 + rnd() * 0.4), g: (o.grav || 0) * K, drag: o.drag || 0,
        t: 0, vida, s0: esc * KS, s1: esc * KS * (o.end ?? 1), spin: (o.spin || 0) * (rnd() < 0.5 ? -1 : 1),
        ang: typeof o.rot === 'number' ? o.rot : rnd() * TAU, girarDir: o.rot === 'dir', alfa: o.alpha ?? 1, tarde: o.fade === 'late',
        quica: o.bounce, chao: !!o.ground, st: (o.stretch || 0) / K, add: o.add !== false, cor: (o.color != null && branca(t)) ? o.color : null, seed: rint(4)
      };
      if (o.rot === 'dir') p.ang = a;
      this.ps.push(p);
    }
  }
  tex(p) { return p.frames ? tex(p.frames + ((Math.floor(p.t * 14) + p.seed) % 4)) : tex(p.tex); }

  // ---- extras: sprites com desenho próprio (upd(q, fr) posiciona) ----
  extra(t, x, y, vida, o = {}, upd = null) {
    if (this.ex.length > (this.leve ? 25 : 70)) return null;
    const img = typeof t === 'string' ? tex(t) : t;
    const s = { tex: t, x: 0, y: 0, zx: 1, zy: 1, ang: 0, op: 255, ox: o.ox ?? img.width / 2, oy: o.oy ?? img.height / 2, add: o.add !== false, color: o.color ?? null, mirror: false, layer: o.layer || 'frente', draw: null, vis: true };
    const q = { s, x, y, t: 0, vida: Math.min(vida, 2), upd, o };
    s.x = x; s.y = y; this.ex.push(q); if (upd) upd(q, 0); return q;
  }
  fextra(t, x, y, vida, o, upd) { return this.extra(t, x, y, vida, o, upd); }

  anel(x, y, c, r, vida, o = {}) {
    if (this.ex.length > (this.leve ? 25 : 70)) return;
    const mult = o.mult ?? 1; r = clamp(Math.round(r * K * mult), 3, 150);
    const q = this.extra(anelTex(r, Math.round(Math.max((o.width ?? 1.5) * K, 2)), c), x, y, vida, { add: true, ox: r + 1, oy: r + 1, layer: o.chao ? 'chao' : 'frente' }, null);
    if (!q) return;
    const z0 = o.z0 ?? 0.25 / mult, achata = o.squash ?? 0.55, alfa = o.alpha ?? 1;
    let fill = null; if (o.fill && !this.leve) fill = { tex: anelTex(r, 0, c, true), o: o.fill };
    q.upd = (q, fr) => { const s = q.s, z = z0 + (1 - z0) * (1 - (1 - fr) ** 2); s.x = q.x; s.y = q.y; s.zx = z; s.zy = z * achata; s.op = 255 * alfa * Math.min(1, (1 - fr) * 1.4); if (fill) { s.fill = fill.tex; s.fillOp = 255 * fill.o * (1 - fr); } };
    q.upd(q, 0);
  }
  shock(x, y, c, r, vida) { this.anel(x, y, c, r, vida, { squash: 0.45, width: 2, chao: true, fill: 0.22, z0: 0.15 }); this.anel(x, y, 0xffffff, r * 0.9, vida * 0.8, { squash: 0.45, width: 0.8, chao: true, z0: 0.1 }); }
  // anel em mistura normal (lê em chão claro) — :fecha / :expande / :gira
  anelCor(x, y, c, r, vida, larg, modo) {
    r = clamp(Math.round(r), 6, 140);
    this.extra(anelTex(r, larg, c), x, y, vida, { add: false, ox: r + 1, oy: r + 1, layer: modo === 'expande' ? 'chao' : 'frente' }, (q, fr) => {
      const s = q.s; s.x = q.x; s.y = q.y;
      if (modo === 'fecha') { const z = 1 - 0.75 * (1 - (1 - fr) ** 2); s.zx = z; s.zy = z * 0.85; }
      else if (modo === 'abre') { const z = 0.3 + 0.9 * (1 - (1 - fr) ** 2); s.zx = z; s.zy = z * 0.85; }
      else if (modo === 'expande') { const z = 0.35 + 0.75 * (1 - (1 - fr) ** 2); s.zx = z; s.zy = z * 0.48; }
      else { const z = 0.8 + 0.2 * fr; s.zx = z; s.zy = z * 0.32; s.y = q.y - fr * 10; }
      s.op = 240 * (fr < 0.6 ? 1 : (1 - fr) / 0.4);
    });
  }
  luz(x, y, c, r, vida, a = 0.6) {
    if (this.fino) return; if (this.fino_uso && r > 16) return;
    if (this.fisico) { r = Math.min(r, 14); a *= 0.5; }
    this.ult = [x, y]; if (this.leve && r > 30) return;
    this.extra('light', x, y, vida, { color: c, ox: 16, oy: 16 }, (q, fr) => { const s = q.s; s.x = q.x; s.y = q.y; s.zx = s.zy = r * K / 16; s.op = 255 * a * (1 - fr); });
  }
  clarao(c, a, x = null, y = null) { if (this.fino || this.fino_uso || this.fisico) return; x = x ?? (this.ult && this.ult[0]); y = y ?? (this.ult && this.ult[1]); if (x == null) return; this.luz(x, y, c, 30 + a * 70, 0.14, Math.min(0.35 + a, 0.85)); }
  tremer(forca, dur) { this.kickF = this.kick > 0 ? Math.max(this.kickF, forca * 10) : forca * 10; this.kick = Math.max(this.kick, dur); this.kickD = Math.max(this.kick, 0.01); }
  // tremida (px do canvas) que o chamador pode somar à câmera/fundo; local, nunca flash
  tremor() { if (this.kick <= 0) return { x: 0, y: 0 }; const f = this.kickF * clamp(this.kick / this.kickD * 1.5, 0.35, 1) * this.P * 0.5; const t = performance.now() / 1000; return { x: Math.sin(t * 29) * f * 0.5, y: Math.sin(t * 21 + 1.1) * f }; }

  // raio em zigue-zague (polilinha: halo, corpo colorido, miolo branco)
  raio(x1, y1, x2, y2, c, vida, o = {}) {
    if (this.leve && this.ex.length > 25) return; if (this.ex.length > 70) return;
    const amp = (o.amp ?? 4) * K, larg = Math.max(Math.round((o.width ?? 1.2) * K), 2), seg = o.seg ?? 7, pts = [[x1, y1]];
    const dx = x2 - x1, dy = y2 - y1, d = Math.max(hyp(dx, dy), 1), nx = -dy / d, ny = dx / d;
    for (let i = 1; i < seg; i++) { const t = i / seg, k = (rnd() - 0.5) * 2 * amp; pts.push([x1 + dx * t + nx * k, y1 + dy * t + ny * k]); }
    pts.push([x2, y2]);
    const q = this.extra('px', x1, y1, vida, { add: false }, (q, fr) => { const s = q.s; s.op = ((Math.floor(q.t * 40) % 2) === 0) ? 255 * (1 - fr * 0.5) : 120; });
    if (!q) return;
    q.s.draw = (ctx, s) => {
      ctx.globalAlpha = clamp(s.op / 255, 0, 1); ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'miter'; ctx.lineCap = 'square';
      const tr = (w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); };
      if (!this.leve) { ctx.globalAlpha *= 0.27; tr(larg * 3, hex(c)); ctx.globalAlpha = clamp(s.op / 255, 0, 1); }
      tr(larg + 1, hex(c)); tr(Math.max(larg - 1, 1), '#fff');
    };
  }
  // marca no chão (decal) com fade; até VIDA_MARCA
  marca(nome, x, y, o = {}) {
    if (this.marcas.length > (this.leve ? 8 : 30)) return;
    this.marcas.push({ nome, x, y, t: 0, vida: clamp(o.life ?? 10, 0.2, VIDA_MARCA), alfa: o.alpha ?? 0.8, sc: (o.scale ?? 1) * K, tint: o.tint ?? null, rot: o.rot ?? 0 });
  }
  // imagem residual: precisa do gancho desenharCorpo (sem ele, não faz nada)
  residual(f, c, a, vida, off = null, tinta = null) {
    if (this.leve || !this.hCorpo || !f) return;
    const x = f.x, y = f.y, z = f.z || 0, P = this.P, dxy = off ? [off[0] * P, off[1] * P] : [0, 0];
    const cor = tinta || `rgba(${rgbi(c).join(',')},.78)`;
    const q = this.extra('px', x / P, y / P, vida, { add: false, layer: 'atras' }, (q, fr) => { q.s.op = 255 * a * (1 - fr); });
    if (q) q.s.draw = (ctx, s) => { ctx.save(); ctx.setTransform(this.m0 || new DOMMatrix()); ctx.globalAlpha = clamp(s.op / 255, 0, 1); this.hCorpo(ctx, f, { x: x + dxy[0], y: y + dxy[1] - z, alfa: clamp(s.op / 255, 0, 1), tinta: cor, fantasma: true }); ctx.restore(); };
  }

  // ---- passo ----
  update(dt, L) {
    if (L) this.L = L; dt = Math.min(dt, 0.05); if (dt <= 0) return; this.relogio += dt;
    if (this.ag.length) { for (const a of this.ag) a[0] -= dt; const prontos = this.ag.filter(a => a[0] <= 0); this.ag = this.ag.filter(a => a[0] > 0); for (const a of prontos) try { a[1](); } catch (err) { console.warn('efeitos', err); } }
    try { this.sondar(dt); } catch (err) { console.warn('efeitos.sondar', err); }
    for (const p of this.ps) {
      p.t += dt;
      if (p.drag > 0) { const f = Math.max(1 - p.drag * dt, 0); p.vx *= f; p.vy *= f; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vz -= p.g * dt; p.z += p.vz * dt;
      if (p.z < 0 && p.g > 0) { if (p.quica && p.vz < -40) { p.z = 0; p.vz = -p.vz * p.quica; } else { p.z = 0; p.vz = 0; p.vx *= 0.8; p.vy *= 0.8; } }
      p.ang += p.spin * dt;
    }
    this.ps = this.ps.filter(p => p.t < p.vida);
    for (const q of this.ex) { q.t += dt; const fr = Math.min(q.t / q.vida, 1); if (q.upd) q.upd(q, fr); q.fr = fr; }
    this.ex = this.ex.filter(q => q.t < q.vida);
    for (const m of this.marcas) m.t += dt; this.marcas = this.marcas.filter(m => m.t < m.vida);
    for (const d of this.desl) d.t += dt; this.desl = this.desl.filter(d => d.t < d.dur);
    if (this.kick > 0) this.kick -= dt;
  }

  // ---- desenho ----
  desenhar(ctx, camada) {
    if (!this.ps.length && !this.ex.length && !(camada === 'chao' && this.marcas.length)) return;
    const k = Pix.abrir(ctx);   // pixel art: tudo passa pelo canvas pequeno (fx.js)
    k.save(); k.scale(this.P, this.P);
    if (camada === 'chao') for (const m of this.marcas) this.dMarca(k, m);
    const lay = camada === 'atras' ? p => p.chao : p => !p.chao;
    for (const p of this.ps) if (lay(p)) this.dPart(k, p);
    for (const q of this.ex) if (q.s.layer === camada && q.s.vis) this.dSprite(k, q.s);
    k.restore(); Pix.fechar(ctx, k);
  }
  dPart(ctx, p) {
    const fr = p.t / p.vida, z = Math.max(p.s0 + (p.s1 - p.s0) * Math.min(fr, 1), 0.05);
    const al = (p.tarde ? (fr < 0.6 ? 1 : (1 - fr) / 0.4) : (1 - fr)) * p.alfa; if (al <= 0.01) return;
    const t = p.cor != null ? tingida(p.tex, p.cor) : this.tex(p);
    let img = p.cor != null ? t : this.tex(p), zx = z, ang = 0;
    if (p.st > 0) { const vy = p.vy - p.vz; zx = z * (1 + hyp(p.vx, vy) * p.st); ang = Math.atan2(vy, p.vx); }
    else if (!p.frames && (p.girarDir || p.spin !== 0 || p.ang !== 0)) ang = p.ang;
    ctx.globalAlpha = clamp(al, 0, 1); ctx.globalCompositeOperation = p.add ? 'lighter' : 'source-over';
    ctx.imageSmoothingEnabled = MACIAS.has(p.tex);
    ctx.save(); ctx.translate(p.x, p.y - p.z); if (ang) ctx.rotate(ang); ctx.scale(zx, z); poe(ctx, img, -img.width / 2, -img.height / 2); ctx.restore();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  dSprite(ctx, s) {
    ctx.save();
    if (s.draw) { s.draw(ctx, s); ctx.restore(); return; }
    const img = typeof s.tex === 'string' ? (s.color != null && branca(s.tex) ? tingida(s.tex, s.color) : tex(s.tex)) : s.tex;
    const a = clamp(s.op / 255, 0, 1); if (a <= 0.01) { ctx.restore(); return; }
    ctx.imageSmoothingEnabled = typeof s.tex === 'string' && MACIAS.has(s.tex);
    ctx.translate(s.x, s.y); if (s.ang) ctx.rotate(-s.ang * Math.PI / 180); ctx.scale(s.zx * (s.mirror ? -1 : 1), s.zy);
    ctx.globalCompositeOperation = s.add ? 'lighter' : 'source-over';
    if (s.fill) { ctx.globalAlpha = clamp(s.fillOp / 255, 0, 1); poe(ctx, s.fill, -s.ox, -s.oy); }
    ctx.globalAlpha = a; poe(ctx, img, -s.ox, -s.oy); ctx.restore();
  }
  dMarca(ctx, m) {
    const fr = m.t / m.vida, a = m.alfa * (fr < 0.55 ? 1 : (1 - fr) / 0.45); if (a <= 0.01) return;
    const img = m.tint != null ? tingida(m.nome, m.tint) : tex(m.nome);
    ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.imageSmoothingEnabled = false; ctx.translate(m.x, m.y); if (m.rot) ctx.rotate(m.rot); ctx.scale(m.sc, m.sc); poe(ctx, img, -img.width / 2, -img.height / 2); ctx.restore();
  }
}

//==============================================================================
// Tabelas das receitas
//==============================================================================
const RECEITA = new Set(['Dragon Pulse', 'Psybeam', 'Hydro Pump', 'Ice Beam', 'Flash Cannon', 'Psychic', 'Shadow Ball', 'Air Slash', 'Stone Edge', 'Thunder Wave', 'Iron Defense', 'Slash', 'Night Slash', 'Bite', 'Fire Fang', 'Ice Fang', 'Quick Attack', 'Crunch', 'X-Scissor', 'Close Combat', 'Thunderbolt']);
// [contorno, meio, miolo, estilo]
const FEIXES = {
  'Dragon Pulse': [0x3a1ab8, 0x8a6aff, 0xe8fff8, 'energia'], 'Flash Cannon': [0x4a5a7a, 0xa8bcd8, 0xffffff, 'energia'], 'Ice Beam': [0x3a9ad0, 0x9ee8ff, 0xffffff, 'gelo'],
  'Psybeam': [0xc04a9a, 0xff8ad0, 0xffffff, 'psi'], 'Hydro Pump': [0x1a5ad8, 0x5ab0ff, 0xffffff, 'agua'], 'Flamethrower': [0xe8401c, 0xff8a1e, 0xfff6c8, 'fogo']
};
// por tipo: [textura, cor|null, n, velocidade, grav]
const ASSINATURA = {
  FIRE: ['ember', null, 9, 70, 40], WATER: ['drop', null, 8, 80, 90], ELECTRIC: ['spark', 0xffe23a, 8, 90, 0], GRASS: ['leaf', null, 8, 60, 10], ICE: ['ice', null, 7, 70, 50],
  POISON: ['goo', null, 7, 60, 60], ROCK: ['rock0', null, 7, 80, 130], GROUND: ['dirt', null, 10, 80, 120], GHOST: ['wisp', 0xa88ae0, 6, 40, -20], DARK: ['smoke', 0x4a2a3a, 6, 40, -10],
  PSYCHIC: ['twinkle', 0xff9ad0, 8, 50, -10], FAIRY: ['heart', 0xff9ae8, 6, 40, -20], DRAGON: ['spark', 0x9a7aff, 8, 80, 0], STEEL: ['shard', 0xdcecff, 7, 90, 60],
  FIGHTING: ['dust', null, 7, 70, 20], BUG: ['clip', null, 6, 60, 60], NORMAL: ['star', 0xfff0c8, 6, 70, 40], FLYING: ['feather', null, 6, 60, -10]
};
const MARCA_TIPO = { FIRE: ['scorch', null], ELECTRIC: ['scorch', null], WATER: ['puddle', null], ICE: ['frost', null], GROUND: ['crater', null], ROCK: ['crack', null], FIGHTING: ['crack', null], POISON: ['splat', 0xa040a0], GHOST: ['scorch', 0x705898], DARK: ['scorch', null], STEEL: ['crack', null], DRAGON: ['scorch', 0x7038f8], PSYCHIC: ['splat', 0xf85888], GRASS: ['splat', 0x5ad83a] };
const PRIO_TIPO_COR = t => faisca(t)[0];
const RAPIDOS_NOMES = /quick|extreme|aerial|bullet/i;
function estiloCorpo(n) {
  if (/x-scissor/i.test(n)) return 'x'; if (/slash|leaf blade/i.test(n)) return 'slash'; if (/fang/i.test(n)) return 'fang'; if (/bite|crunch/i.test(n)) return 'bite';
  if (/tail/i.test(n)) return 'tail'; if (/claw/i.test(n)) return 'claw'; if (/horn/i.test(n)) return 'stab'; if (/quick|extreme|aerial/i.test(n)) return 'tackle'; return 'soco';
}


//==============================================================================
// Eventos e receitas
//==============================================================================
const KP = Efeitos.prototype;
const SPR = 2.3;                                    // altura aproximada do corpo = raio * SPR (se não houver gancho)
const dist2 = (a, b, c, d) => hyp(c - a, d - b);
const FINOS = new Set(['Thunderbolt', 'Quick Attack', 'Bite', 'Crunch', 'Ice Fang', 'Fire Fang', 'Close Combat', 'Psychic']);
// Golpes de contato por família (revisão de 11/12): cada família tem impacto próprio no lugar da estrela genérica.
// Contato que não está aqui vira 'investida'. Golpes com receita própria (RECEITA) ficam de fora.
const FAMILIA = {};
for (const [f, l] of Object.entries({
  garra: 'Scratch,Fury Swipes,Metal Claw,Shadow Claw,Crush Claw,Breaking Swipe,Razor Shell,Cross Poison,Sacred Sword',
  soco: 'Mega Punch,Dynamic Punch,Sky Uppercut,Dizzy Punch,Thunder Punch,Ice Punch,Drain Punch,Hammer Arm,Sucker Punch,Brick Break,Rock Smash,Cross Chop,Dual Chop,Throat Chop,Submission,Plasma Fists,Superpower,Strength,Vital Throw,Revenge,Reversal',
  chute: 'Jump Kick,High Jump Kick,Mega Kick,Low Kick,Blaze Kick,Double Kick,Triple Kick,Stomp,Stomping Tantrum,High Horsepower',
  bico: 'Peck,Drill Peck,Pluck,Fury Attack,Poison Jab,Fell Stinger,Needle Arm,Horn Leech,Drill Run',
  asa: 'Wing Attack,Steel Wing,Brave Bird,Acrobatics,Fly',
  cauda: 'Tail Slap,Dragon Tail,Power Whip,Fire Lash,Slam',
  tapa: 'Pound,Double Slap,Wake-Up Slap,Covet,Lick,Nuzzle,Draining Kiss,Astonish,Feint Attack',
  mordida: 'Bug Bite,Poison Fang,Super Fang,Hyper Fang,Thunder Fang,Psychic Fangs,Jaw Lock,Leech Life',
  aperto: 'Wrap,Wring Out,Infestation',
  giro: 'Rapid Spin,Gyro Ball',
  esmaga: 'Wood Hammer,Ice Hammer,Dragon Hammer,Crabhammer,Heavy Slam,Heat Crash,Body Press,Steamroller,Body Slam'
})) for (const n of l.split(',')) FAMILIA[n] = f;
const CHAMA_TIPOS = new Set(['FIRE']);

Object.assign(KP, {
  // ---- geometria (tudo em "px do mod" = canvas / escala) ----
  H(f) { const h = this.hAltura ? this.hAltura(f) : (f.raio || 20) * SPR; return h / this.P; },
  pes(f) { return [f.x / this.P, f.y / this.P]; },
  zf(f) { return (f.z || 0) / this.P; },
  cen(f) { const P = this.P; return [f.x / P, f.y / P - this.zf(f) - this.H(f) * 0.5]; },
  cor1(t) { return faisca(t)[0]; }, cor2(t) { return faisca(t)[1]; },
  aoAlvo(f, alvo) { return (f && alvo) ? Math.atan2(alvo.y - f.y, alvo.x - f.x) : -Math.PI / 2; },
  temReceita(n) { return RECEITA.has(n); },
  estiloStatus(n) { return ESTILO_ST[n] || null; },

  // ---- helpers de composição ----
  estrela(x, y, t, esc = 1, vida = 0.22, cores = null) { return;   // 13/12 (pedido dele): nenhuma estrela de impacto em lugar nenhum
    const c = cores || est(t); if (this.leve && this.ex.length > 20) return;
    const n = `f_star_${(c[0] & 0xffffff).toString(16).padStart(6, '0')}_${(c[1] & 0xffffff).toString(16).padStart(6, '0')}_${(c[2] & 0xffffff).toString(16).padStart(6, '0')}`;
    const rot = (rnd() - 0.5) * 24;
    this.extra(n, x, y, vida, { add: false, ox: 16.5, oy: 16.5, layer: 'frente' }, (q, fr) => { const s = q.s, z = (0.45 + 0.75 * Math.sin(Math.min(fr * 1.6, 1) * Math.PI / 2)) * esc * 1.9 * (1 - fr * 0.18); s.x = q.x; s.y = q.y; s.zx = s.zy = z; s.ang = rot; s.op = 255 * (fr < 0.7 ? 1 : (1 - fr) / 0.3); });
  },
  estrela8(x, y, c, esc, vida = 0.24) { return; this.extra('estrela8', x, y, vida, { color: c, ox: 48, oy: 48 }, (q, fr) => { const s = q.s; s.x = q.x; s.y = q.y; s.zx = s.zy = esc * (0.5 + 0.6 * Math.min(fr * 2.2, 1)); s.ang = fr * 18; s.op = 255 * (1 - fr * fr); }); },
  linhas(x, y, c, n, comp, vida = 0.22, ang0 = null, abre = TAU) {
    for (let i = 0; i < n; i++) {
      const a = ang0 == null ? (i / n) * TAU + rnd() * 0.3 : ang0 + (rnd() - 0.5) * abre, d0 = (6 + rnd() * 10), l = comp * (0.7 + rnd() * 0.6);
      this.extra('linha_vel', x + Math.cos(a) * d0, y + Math.sin(a) * d0 * 0.8, vida, { color: c, ox: 0, oy: 2.5 }, (q, fr) => { const s = q.s; s.x = q.x + Math.cos(a) * fr * 26; s.y = q.y + Math.sin(a) * fr * 20; s.ang = -a * 180 / Math.PI * 0.8; s.zx = l / 64 * (1 - fr * 0.4); s.zy = 1; s.op = 255 * (1 - fr); });
    }
  },
  fagulhas(x, y, t, n, vel = 90, o = {}) {
    const [c1, c2] = faisca(t);
    this.e(x, y, { tex: 'px', n: Math.ceil(n * 0.6), color: c1, speed: vel, life: 0.34, stretch: 0.022, grav: o.grav ?? 60, z: o.z, spread: o.spread, dir: o.dir, alpha: 1, size: 3 });
    this.e(x, y, { tex: 'px', n: Math.ceil(n * 0.4), color: c2, speed: vel * 1.1, life: 0.26, stretch: 0.02, grav: o.grav ?? 60, z: o.z, spread: o.spread, dir: o.dir, size: 2.4 });
  },
  assinatura(x, y, t, k = 1, o = {}) {
    const a = ASSINATURA[t]; if (!a) return;
    const [tx, cor, n, vel, grav] = a, ctex = t === 'FIRE' ? { frames: 'flame', size: 4 } : { tex: tx };
    this.e(x, y, { ...ctex, n: Math.ceil(n * k), color: cor ?? undefined, speed: vel, life: 0.5, grav, vz: 30, size: o.size ?? (tx === 'smoke' || tx === 'dust' ? 5 : 3.4), end: 0.5, spread: o.spread, dir: o.dir, add: (t === 'FIRE' || t === 'ELECTRIC' || t === 'PSYCHIC' || t === 'DRAGON'), spin: 5, jitter: 4 });
  },
  bolhas(x, y, t, n = 5, o = {}) {
    const k = PAL[t] ? t : 'NORMAL';
    for (let i = 0; i < n; i++) { const big = rnd() < 0.5; this.e(x, y, { tex: `${big ? 'vb' : 'vbp'}_${k}_${rint(4)}`, n: 1, add: false, speed: o.speed ?? 55, life: o.life ?? 0.55, grav: o.grav ?? 70, vz: 40, size: big ? 7 : 5, end: 0.45, jitter: 3, dir: o.dir, spread: o.spread, alpha: 1, fade: 'late' }); }
  },
  poeira(x, y, n = 6, o = {}) { if (this.hPoeira) { this.hPoeira(x * this.P, y * this.P, n, o); return; }   // v170: poeira em pixel art (terreno.js)
    this.e(x, y, { tex: 'dust', n, speed: o.speed ?? 36, life: o.life ?? 0.5, size: o.size ?? 7, end: 1.6, add: false, alpha: 0.75, vz: 12, jitter: 6, spread: o.spread, dir: o.dir, drag: 2, fade: 'late' }); },
  fumaca(x, y, n = 4, c = null) { this.e(x, y, { tex: 'smoke', n, speed: 14, life: 0.7, size: 7, end: 1.8, add: false, alpha: 0.55, vz: 22, jitter: 5, color: c ?? undefined, fade: 'late', dir: -Math.PI / 2, spread: 0.7 }); },
  marcaTipo(x, y, t, forte = false) {
    const m = MARCA_TIPO[t]; if (!m) return; const sc = forte ? 1.25 : 0.85;
    this.marca(m[0], x, y, { life: forte ? 1.5 : 1.0, alpha: 0.85, scale: sc, tint: m[1] });
  },
  // ---- amassa/estica (consultado pelo chamador) ----
  amassar(f, amt, dur = 0.15) { this.desl = this.desl.filter(d => d.f !== f || d.tipo !== 'amasso'); this.desl.push({ f, t: 0, dur, amt, tipo: 'amasso' }); },
  deslocamento(f) {
    let sx = 1, sy = 1, dx = 0, dy = 0, alfa = 1, achou = false;
    for (const d of this.desl) {
      if (d.f !== f) continue; const k = clamp(d.t / d.dur, 0, 1); achou = true;
      if (d.tipo === 'amasso') { const a = d.amt * Math.cos(k * Math.PI * 1.6) * (1 - k); sx *= 1 + a; sy *= 1 - a * 0.9; }
    }
    return achou ? { dx, dy, sx, sy, alfa } : null;
  },
  // ---- silhueta e aura que seguem o lutador (precisa do gancho desenharCorpo) ----
  contorno(f, cor, vida, a = 0.8, extra = null) {
    const q = this.extra('px', f.x / this.P, f.y / this.P, vida, { add: true, layer: 'atras' }, (q, fr) => { q.s.op = 255 * a * (fr < 0.12 ? fr / 0.12 : (fr > 0.75 ? (1 - fr) / 0.25 : 1)); });
    if (!q) return null;
    q.s.draw = (ctx, s) => {
      if (!this.hCorpo || !f.vivo && f.vivo !== undefined && false) return; const op = clamp(s.op / 255, 0, 1); if (op <= 0.01) return;
      const m = this.m0; if (m) ctx.setTransform(m); else ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over'; const tin = `rgb(${rgbi(cor).join(',')})`, P = this.P, ph = (q.t * 7), r = 3.5 * P;
      for (let i = 0; i < 4; i++) { const ang = i * Math.PI / 2 + Math.PI / 4; this.hCorpo(ctx, f, { x: f.x + Math.cos(ang) * r, y: f.y - (f.z || 0) + Math.sin(ang) * r * 0.9 - Math.sin(ph) * 1.5, alfa: op * 0.8, tinta: tin, fantasma: true, contorno: true }); }
      if (extra) extra(ctx, f, op);
    };
    return q;
  },
  anelCorpo(f, cor, vida = 0.5, grande = 1) { const [x, y] = this.pes(f); this.anelCor(x, y - 2, cor, 26 * grande, vida, 3, 'fecha'); this.anel(x, y, cor, 22 * grande / K * 1.2, vida, { chao: true, squash: 0.45, width: 1.4, z0: 0.3 }); },
  estado(f, tipo, dur, o = {}) { const k = tipo + ':' + (f.id ?? this.L.f.indexOf(f)); this.estados.set(k, { f, tipo, t: 0, dur, ac: 0, ...o }); },
  idF(f) { return f.id ?? (this.L ? this.L.f.indexOf(f) : 0); },

  // reforço próprio: setas subindo na cor de cada atributo (ataque, especial, defesa, def. especial, velocidade);
  // os reforços que quase não apareciam ganham um efeito de corpo próprio
  evBuff(e) {
    const f = e.f, g = e.g; if (!f || !g || !g.ef || !g.ef.eu) return; const eu = g.ef.eu, n = g.nome;
    const P = this.P, x = f.x / P, pe = f.y / P - this.zf(f), h = this.H(f), w = Math.max(14, (f.raio || 20) / P * 1.1);
    const COR = { ATK: 0xff5a3a, SPA: 0xc86aff, DEF: 0x5ab0ff, SPD: 0x5ae0a8, SPE: 0xffe04a };
    const lista = []; for (const k in eu) if (COR[k] && eu[k] > 0) for (let i = 0; i < 2 + eu[k]; i++) lista.push(COR[k]);
    lista.forEach((c, i) => this.depois(0.05 + i * 0.06, () => {
      const ox = (rnd() - 0.5) * w * 2;
      this.e(x + ox, pe - h * (0.1 + rnd() * 0.3), { tex: 'seta', color: c, size: 4.2, life: 0.8, speed: 60, dir: -Math.PI / 2, spread: 0, add: false, end: 0.9 });
    }));
    const [cx, cy] = this.cen(f), tingir = (r, gg, b, a, d) => { f._tinta = { r, g: gg, b, a, t: d, d }; };
    if (n === 'Bulk Up') {   // incha: aura vermelha que pulsa duas vezes e o corpo brilha em vermelho
      for (let i = 0; i < 2; i++) this.depois(i * 0.18, () => { this.anelCor(cx, cy, 0xff5a3a, h * 0.9, 0.3, 3, 'fecha'); tingir(255, 70, 40, 0.6, 0.2); });
      this.depois(0.36, () => { this.e(cx, cy, { tex: 'glow', color: 0xff8a3a, n: 10, speed: 60, life: 0.4, jitter: 6, alpha: 0.7 }); this.tremer && this.tremer(3, 0.12); });
    } else if (n === 'Work Up') {   // esquenta: chama laranja subindo do chão
      this.anelCor(x, pe, 0xff9a3a, w * 1.8, 0.5, 3, 'expande');
      for (let i = 0; i < 10; i++) this.depois(i * 0.035, () => this.e(x + (rnd() - 0.5) * w * 1.8, pe - 2, { tex: 'glow', color: rnd() < 0.5 ? 0xff9a3a : 0xffd04a, size: 3.2, life: 0.55, speed: 70, dir: -Math.PI / 2, spread: 0.2, alpha: 0.75 }));
      this.depois(0.1, () => tingir(255, 150, 50, 0.55, 0.35));
    } else if (n === 'Harden' || n === 'Iron Defense') {   // endurece: o corpo vira metal por um instante, com um brilho que corre de cima a baixo
      const aco = n === 'Iron Defense', tinta = aco ? 'rgb(190,205,225)' : 'rgb(235,235,225)';
      if (aco) tingir(185, 200, 225, 0.8, 0.55); else tingir(240, 240, 225, 0.7, 0.4);
      for (let i = 0; i < (aco ? 6 : 4); i++) this.depois(0.04 + i * 0.05, () => this.e(cx + (rnd() - 0.5) * w * 1.6, cy - h * 0.45 + i * h * 0.16, { tex: 'twinkle', color: 0xffffff, size: 3.4, life: 0.3, end: 0.2 }));
      if (aco) this.depois(0.1, () => this.anelCor(cx, cy, 0x9ab4d8, h * 0.85, 0.4, 3, 'fecha'));
    }
  },
  // ---- ouvinte principal ----
  evento(e, L) { if (L) this.L = L; try { this._ev(e); } catch (err) { console.warn('efeitos.evento', e && e.tipo, err); } },
  _ev(e) {
    switch (e.tipo) {
      case 'golpe': return this.evGolpe(e);
      case 'buff': return this.evBuff(e);
      case 'proj': if (e.p) this.proj.set(e.p, { t: 0, ac: 0, ox: e.p.x, oy: e.p.y }); return;
      case 'estoura': return this.evEstoura(e);
      case 'acerto': return this.evAcerto(e);
      case 'corte': return this.evCorte(e);
      case 'raio': return this.evRaio(e);
      case 'onda': return this.evOnda(e);
      case 'cone': return this.evCone(e);
      case 'pedraCai': return this.evPedraCai(e);
      case 'tombo': return this.evTombo(e);
      case 'empurra': if (e.f) this.estado(e.f, 'skid', 0.45 + 0.1 * (e.forca || 1), { forca: e.forca || 1 }); return;
      case 'bateuPedra': { const x = e.x / this.P, y = e.y / this.P; this.e(x, y, { tex: 'rock0', n: 5, speed: 80, life: 0.6, grav: 220, vz: 80, size: 3.5, spin: 9, add: false, fade: 'late', jitter: 6 }); this.poeira(x, y, 3, { size: 5 }); this.tremer(0.3, 0.16);   /* 13/12 sem estrela */ return; }
      case 'cond': return this.evCond(e);
      case 'pousou': if (e.f && !this.hPoeira) { const [x, y] = this.pes(e.f); this.poeira(x, y, 3, { size: 5, speed: 22 }); } return;
      case 'esquiva': if (e.f) { const [x, y] = this.pes(e.f); this.poeira(x, y, 5, { speed: 34 }); this.linhas(x, y - this.H(e.f) * 0.4, 0xffffff, 4, 36, 0.2, e.f.dir > 0 ? Math.PI : 0, 0.5); } return;
      case 'ko': if (e.f) { const [x, y] = this.cen(e.f); this.estrela(x, y, 'NORMAL', 1.6, 0.3); this.fagulhas(x, y, 'NORMAL', 12, 120); } return;
    }
  },

  evGolpe(e) {
    const f = e.f, g = e.g; if (!f || !g) return; const t = g.t, n = g.nome, [c1, c2] = faisca(t), P = this.P;
    const [cx, cy] = this.cen(f), ang = typeof f.mira === 'number' ? f.mira : (f.dir > 0 ? 0 : Math.PI), dx = Math.cos(ang), dy = Math.sin(ang), fr = f.raio / P + 4;
    const bx = cx + dx * fr, by = cy + dy * fr;
    if (g.forma === 'proj' && g.cat !== 'S' || g.forma === 'cone') {
      this.e(bx, by, { tex: 'glow', n: 1, color: c1, size: 7, life: 0.2, end: 0.4, alpha: 0.9 }); this.fagulhas(bx, by, t, 6, 70, { dir: ang, spread: 0.7, grav: 0 });
      this.extra('estrela8', bx, by, 0.18, { color: c2, ox: 48, oy: 48 }, (q, fr2) => { q.s.x = q.x; q.s.y = q.y; q.s.zx = q.s.zy = 0.35 * (0.5 + fr2); q.s.op = 220 * (1 - fr2); q.s.ang = fr2 * 10; });
    }
    if (g.forma === 'proj' && g.cat === 'S') { this.e(bx, by, { tex: 'twinkle', n: 4, color: 0xfff06a, speed: 40, life: 0.4, size: 4, dir: ang, spread: 1, add: true }); }
    if (g.forma === 'feixe') { this.tremer(0.15, 0.1); this.e(bx, by, { tex: 'glow', n: 1, color: (FEIXES[n] || [0, c1])[1], size: 9, life: 0.25, end: 0.4 }); }
    if (g.forma === 'dash') {
      const [px, py] = this.pes(f); this.poeira(px, py - 2, 7, { speed: 40, dir: ang + Math.PI, spread: 0.8, size: 8 }); this.linhas(cx, cy, 0xffffff, 5, 46, 0.22, ang + Math.PI, 0.6);
      this.estado(f, 'dash', (g.dur || 0.3) + 0.15, { g }); this.amassar(f, -0.12, 0.2);
    }
    if (g.forma === 'raio') { for (let i = 0; i < 3; i++) this.raio(cx + (rnd() - 0.5) * 24, cy + (rnd() - 0.5) * 24, cx + (rnd() - 0.5) * 70, cy - 10 - rnd() * 30, 0xffe23a, 0.13, { amp: 3, width: 1, seg: 4 }); this.e(cx, cy, { tex: 'glow', color: 0xffe23a, size: 8, life: 0.25, end: 1.4 }); }
    if (g.forma === 'si' || (g.cat === 'S' && g.ef && g.ef.eu)) this.auraSi(f, g);
    if (n === 'Psychic') { const hy = cy - this.H(f) * 0.2; this.estado(f, 'olhos', 0.7); this.e(cx, hy, { tex: 'glow', n: 1, color: 0xff5aa8, size: 10, life: 0.5, end: 0.5, alpha: 0.9 }); this.anelCor(cx, cy + this.H(f) * 0.4, 0xff9ad0, 30, 0.45, 2, 'fecha'); if (this.hCorpo) this.contorno(f, 0xff5aa8, 0.7, 0.8); }
    if (n === 'Quick Attack' || n === 'Extreme Speed') { this.linhas(cx, cy, 0xffffff, 4, 60, 0.28, ang + Math.PI, 0.5); }
  },
  auraSi(f, g) {
    const t = g.t, n = g.nome, cor = (n === 'Iron Defense') ? 0xe8f4ff : (n === 'Agility' ? 0xcfe8ff : brilhoCor(t)), [px, py] = this.pes(f);
    this.estado(f, 'aura', n === 'Agility' ? 1.0 : 0.85, { cor, t2: faisca(t)[1], g, nome: n });
    this.anel(px, py, cor, 30 / K * 1.3, 0.6, { chao: true, squash: 0.45, width: 2, fill: 0.18, z0: 0.2 }); this.anel(px, py, 0xffffff, 24 / K * 1.3, 0.45, { chao: true, squash: 0.45, width: 0.8, z0: 0.15 });
    this.anelCor(px, py - 2, cor, 34, 0.55, 3, 'fecha');
    if (this.hCorpo) this.contorno(f, cor, 0.8, 0.9);
    if (n === 'Iron Defense') { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; this.e(px + Math.cos(a) * 36, py - this.H(f) * 0.5 + Math.sin(a) * 28, { tex: 'shard', n: 1, color: 0xd8e8f8, speed: 0, life: 0.45, size: 4, end: 0.3, rot: a, add: true }); } }
    if (n === 'Swords Dance') { for (let i = 0; i < 4; i++) this.depois(i * 0.07, () => this.extra('slash', px + (rnd() - 0.5) * 40, py - this.H(f) * 0.5 + (rnd() - 0.5) * 30, 0.22, { color: 0xffffff, ox: 9, oy: 8 }, (q, fr) => { q.s.x = q.x; q.s.y = q.y; q.s.zx = q.s.zy = 2.4 + fr; q.s.ang = (i % 2 ? 40 : -40); q.s.op = 255 * (1 - fr); })); }
    if (n === 'Calm Mind') this.anelCor(px, py - this.H(f) * 0.9, 0xff9ad0, 24, 0.7, 2, 'gira');
    if (n === 'Nasty Plot') this.e(px, py - this.H(f) * 0.9, { tex: 'glow', color: 0xc03a5a, size: 7, life: 0.7, end: 1.5, alpha: 0.8 });
    if (n === 'Dragon Dance') this.anelCor(px, py - this.H(f) * 0.3, 0x9a7aff, 28, 0.7, 2, 'gira');
    if (n === 'Rock Polish') { this.e(px, py - this.H(f) * 0.5, { tex: 'spark', n: 8, color: 0xfff0c8, speed: 60, life: 0.5, size: 4, add: true }); }
    if (n === 'Growth') { this.e(px, py, { tex: 'leaf', n: 8, speed: 40, life: 0.8, grav: -20, vz: 60, size: 4, spin: 4, add: false, dir: -Math.PI / 2, spread: 1.2, jitter: 20 }); }
    if (n === 'Withdraw') { this.anelCor(px, py - this.H(f) * 0.5, 0x9ad8ff, 30, 0.5, 3, 'fecha'); }
  },

  evCorte(e) {
    const f = e.f, g = e.g; if (!f || !g) return; const t = g.t, [c1, c2] = faisca(t), [cx, cy] = this.cen(f), a = e.ang ?? (f.dir > 0 ? 0 : Math.PI), est1 = estiloCorpo(g.nome);
    const d = f.raio / P_(this) + 18, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.8, big = g.pw >= 75 ? 1.25 : 1;
    const sw = this.fino_uso;
    if (est1 === 'soco' || est1 === 'tackle') { this.linhas(x, y, 0xffffff, 3, 40, 0.18, a + Math.PI, 0.5); }
    // arco de golpe: lâmina na cor do tipo com borda clara
    const lam = (cor, esc, ang0, vida, atraso = 0) => this.depois(atraso, () => this.extra('lamina', x, y, vida, { color: cor, ox: 24, oy: 24 }, (q, fr) => { const s = q.s; s.x = q.x + Math.cos(a) * fr * 8; s.y = q.y + Math.sin(a) * fr * 6; s.zx = s.zy = esc * (0.7 + 0.5 * fr); s.ang = -(ang0 * 180 / Math.PI) + (fr * 40 - 20) * (est1 === 'slash' ? 1 : 0.4); s.op = 255 * (fr < 0.6 ? 1 : (1 - fr) / 0.4); }));
    switch (est1) {
      case 'slash': case 'claw': lam(0xffffff, 1.5 * big, a + 0.3, 0.2); lam(c1, 1.2 * big, a + 0.3, 0.22, 0.02); break;
      case 'x': lam(0xe0ff8a, 1.4, a + 0.6, 0.2); lam(0xffffff, 1.4, a - 0.6, 0.2, 0.06); break;
      case 'tail': lam(c2, 1.7, a - 1.2, 0.26); lam(c1, 1.4, a - 1.2, 0.28, 0.02); break;
      case 'stab': this.extra('linha_vel', x - Math.cos(a) * 20, y - Math.sin(a) * 16, 0.2, { color: 0xffffff, ox: 0, oy: 2.5 }, (q, fr) => { q.s.x = q.x + Math.cos(a) * fr * 34; q.s.y = q.y + Math.sin(a) * fr * 26; q.s.ang = -a * 180 / Math.PI; q.s.zx = 1.3; q.s.zy = 1.6; q.s.op = 255 * (1 - fr); }); break;
      case 'fang': case 'bite': break;
      default: lam(c2, 1.1 * big, a + 0.2, 0.18);
    }
  },

  evRaio(e) {
    const g = e.g, P = this.P; if (!g) return;
    const x0 = e.x0 / P, y0 = e.y0 / P, x1 = e.x1 / P, y1 = e.y1 / P, d = hyp(x1 - x0, y1 - y0), ang = Math.atan2(y1 - y0, x1 - x0);
    if (g.nome === 'Thunderbolt') {
      const L = Math.max(16, Math.round(d / 8) * 8), k0 = rint(4), vida = 0.3, vidaF = 0.22, fino = (k) => this.extra(`f_bolt_${L}_3_2_${k}`, x0, y0, vidaF, { ox: 0, oy: 0 });
      const bolt = (w, delay, vv) => this.depois(delay, () => {
        const q = this.extra('px', x0, y0, vv, { add: false }); if (!q) return;
        q.s.draw = (ctx, s) => { const k = (k0 + Math.floor(q.t / 0.05)) % 4, img = tex(`f_bolt_${L}_${w}_${w === 7 ? 3 : 2}_${k}`), o = img.origem || [0, 0]; ctx.globalAlpha = clamp(1 - Math.max(q.t / vv - 0.55, 0) / 0.45, 0, 1); ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = false; ctx.translate(x0, y0); ctx.rotate(ang); ctx.scale(d / L, 1); poe(ctx, img, -o[0], -o[1]); };
      });
      bolt(7, 0, vida); bolt(3, 0.08, vidaF);
      this.extra('px', x0, y0, vida, { add: true }, (q, fr) => { q.s.op = 0; q.s.draw = (ctx) => { ctx.globalCompositeOperation = 'lighter'; const gl = tingida('glow', 0xffe23a); for (let i = 0; i < 6; i++) { const t = i / 5, rr = 1.4 + 0.5 * Math.sin(q.t * 40 + i); ctx.globalAlpha = 0.5 * (1 - fr); ctx.drawImage(gl, x0 + (x1 - x0) * t - 12 * rr, y0 + (y1 - y0) * t - 12 * rr, 24 * rr, 24 * rr); } ctx.globalCompositeOperation = 'source-over'; }; });
      this.estrela(x0, y0, 'ELECTRIC', 0.8, 0.18); this.fagulhas(x0, y0, 'ELECTRIC', 8, 80, { dir: ang, spread: 0.8, grav: 0 }); this.tremer(0.2, 0.12);
      this.depois(0, () => this.marca('scorch', x1, y1 + 10, { life: 1.2, alpha: 0.6, scale: 0.8 }));
      return;
    }
    this.raio(x0, y0, x1, y1, faisca(g.t)[0], 0.18);
  },
  evOnda(e) {
    const f = e.f, g = e.g; if (!g) return; const t = g.t, P = this.P, x = e.x / P, y = e.y / P, R = e.R / P, [c1, c2] = faisca(t);
    this.shock(x, y, hexT(t), R / K, 0.5); this.anel(x, y, c2, R * 0.6 / K, 0.4, { chao: true, squash: 0.45, width: 1.2, z0: 0.2 });
    if (t === 'GROUND' || t === 'ROCK' || t === 'FIGHTING') {
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + rnd() * 0.3, d = R * (0.35 + rnd() * 0.6); this.depois(0.03 * i, () => { const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.5; this.marca('crack', px, py, { life: 1.4, alpha: 0.8, scale: 0.9, rot: a * 0.2 }); this.poeira(px, py, 4, { size: 8, speed: 18 }); this.e(px, py, { tex: 'rock1', n: 2, speed: 20, vz: 100, grav: 260, life: 0.6, size: 3.5, spin: 8, add: false, fade: 'late' }); }); }
      this.tremer(0.5, 0.3);
    } else this.fagulhas(x, y, t, 14, R * 1.2, { grav: 0 });
    if (f) this.amassar(f, -0.14, 0.2);
  },
  evCone(e) {
    const f = e.f, g = e.g; if (!f || !g) return; const [cx, cy] = this.cen(f), t = g.t, a = e.ang, R = e.R / this.P, d0 = f.raio / this.P;
    const arr = ASSINATURA[t] || ASSINATURA.NORMAL;
    for (let i = 0; i < 6; i++) this.depois(i * 0.04, () => { const x = cx + Math.cos(a) * d0, y = cy + Math.sin(a) * d0; this.e(x, y, t === 'FIRE' ? { frames: 'flame', n: 5, size: 5 } : { tex: arr[0], n: 5, size: 4, color: arr[1] ?? undefined }, ); this.e(x, y, { ...(t === 'FIRE' ? { frames: 'flame', size: 5 } : { tex: arr[0], size: 4, color: arr[1] ?? undefined }), n: 5, dir: a, spread: 0.35, speed: R * 1.6, life: 0.35, end: 1.6, add: t !== 'DARK', drag: 1 }); });
  },
  evPedraCai(e) {
    const P = this.P, x = e.x / P, y = e.y / P, R = (e.R || 40) / P;
    for (let i = 0; i < 9; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * R, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.7, dl = rnd() * 0.25;
      this.depois(dl, () => { this.e(px, py, { tex: 'rock2', n: 1, z: 150, vz: -80, grav: 180, life: 0.5, size: 6, spin: 6, add: false, alpha: 1, ground: false }); this.depois(0.28, () => { this.poeira(px, py, 3, { size: 8, speed: 24 }); this.e(px, py, { tex: 'rock1', n: 3, speed: 40, vz: 80, grav: 260, life: 0.5, size: 3.5, add: false, spin: 8 }); this.marca('crack', px, py, { life: 1.2, alpha: 0.7, scale: 0.6 }); }); }); }
    this.tremer(0.3, 0.2);
  },
  evTombo(e) {
    const f = e.f; if (!f) return; const [x, y] = this.pes(f);
    this.poeira(x, y, 4, { speed: 40, size: 5.5 });   // 13/12 queda: poeira baixa, sem anel
    this.marca('crack', x, y + 2, { life: 1.4, alpha: 0.8, scale: 1.1 }); this.marca('crater', x, y + 2, { life: 1.1, alpha: 0.5, scale: 0.8 });
    this.e(x, y, { tex: 'rock1', n: 5, speed: 50, vz: 90, grav: 260, life: 0.55, size: 3.4, spin: 9, add: false, fade: 'late' });
    this.tremer(0.35, 0.18); this.amassar(f, 0.2, 0.22);
    for (const [k, s] of this.estados) if (s.f === f && (s.tipo === 'psi')) s.dur = Math.min(s.dur, s.t + 0.12);
  },
  evCond(e) {
    const f = e.f; if (!f) return; const [cx, cy] = this.cen(f), c = e.c;
    if (c === 'par') {
      for (let i = 0; i < 4; i++) this.depois(i * 0.04, () => { const a = i / 6 * TAU; this.raio(cx + Math.cos(a) * 18, cy + Math.sin(a) * 14 - 6, cx + Math.cos(a) * 32, cy + Math.sin(a) * 24 - 10, 0xffe23a, 0.14, { amp: 3, width: 1, seg: 3 }); });
    } else if (c === 'brn') { this.e(cx, cy, { frames: 'flame', n: 6, speed: 30, life: 0.5, size: 4, dir: -Math.PI / 2, spread: 0.9, jitter: 10, end: 0.4 }); }
    else if (c === 'psn') { this.bolhas(cx, cy, 'POISON', 6, { speed: 25, grav: -40 }); }
    else if (c === 'slp') { this.e(cx, cy - this.H(f) * 0.4, { tex: 'zz', n: 3, speed: 24, life: 0.9, size: 5, dir: -Math.PI / 2, spread: 0.5, add: false, color: 0xe8e8ff }); }
    else if (c === 'frz') { this.e(cx, cy, { tex: 'ice', n: 8, speed: 36, life: 0.6, size: 4, add: false, jitter: 14, vz: 30, grav: 80 }); this.anelCor(cx, cy, 0x9ee8ff, 26, 0.4, 2, 'fecha'); }
  },
  evEstoura(e) {
    const g = e.g, P = this.P; if (!g) return; const x = e.x / P, y = e.y / P, t = g.t;
    this.estrela(x, y, t, 0.7, 0.16, [faisca(t)[0], faisca(t)[1], 0xffffff]); this.fagulhas(x, y, t, 8, 70); this.e(x, y, { tex: 'glow', size: 7, life: 0.25, end: 1.3, color: faisca(t)[0], alpha: 0.9 });
  },

  //----------------------------------------------------------------------------
  evAcerto(e) {
    const f = e.f, alvo = e.alvo, g = e.g; if (!alvo || !g) return;
    const t = g.t, n = g.nome, [c1, c2] = faisca(t), forma = g.forma, pp = (g.pw || 40) / 60, P = this.P;
    const [cx, cy] = this.cen(alvo), [px, py] = this.pes(alvo), a = this.aoAlvo(f, alvo), fino = FINOS.has(n), forte = !!(e.forte || e.crit || pp >= 1.45);
    const leveTick = forma === 'feixe';
    this.amassar(alvo, leveTick ? 0.06 : (forte ? 0.24 : 0.15), leveTick ? 0.12 : 0.15);
    if (leveTick) { // pulso do feixe: faíscas pequenas e brilho; sem estrela grande
      this.fagulhas(cx, cy, t, 3, 70, { dir: a, spread: 1.2, grav: 20 });
      if (rnd() < 0.5) this.e(cx, cy, { tex: 'glow', size: 6, color: (FEIXES[n] || [0, c1])[1], life: 0.2, end: 0.5, alpha: 0.9 });
      if (n === 'Hydro Pump') this.bolhas(cx, cy, 'WATER', 1, { speed: 60, dir: a, spread: 0.9 }); if (n === 'Ice Beam' && rnd() < 0.4) this.e(cx, cy, { tex: 'ice', size: 3.4, speed: 60, life: 0.4, add: false, grav: 80, vz: 40 });
      return;
    }
    const sx = cx, sy = cy;
    // 13/12 (pedido dele): acerto limpo. Nada de estrela, anel, clarão grande ou explosão; só uma faísca curta na cor do tipo
    // e poeira nos pés no sentido do empurrão. O que mostra a força do golpe é o alvo sendo jogado para longe.
    if (!fino) {
      this.e(sx, sy, { tex: 'glow', size: forte ? 6 : 4.5, life: 0.13, end: 1.15, color: c1, alpha: 0.75 });
      this.fagulhas(sx, sy, t, forte ? 6 : 4, 90, { dir: a, spread: 0.9 });
      if (forte) this.poeira(px, py, 2, { size: 4, speed: 30, dir: a, spread: 0.6 });
    }
    // ---- receitas por golpe ----
    switch (n) {
      case 'Thunderbolt': this.choqueEletrico(alvo, sx, sy); break;
      case 'Thunder Wave': break;
      case 'Quick Attack': break;
      case 'Bite': case 'Crunch': case 'Fire Fang': case 'Ice Fang': this.mordida(alvo, sx, sy, n, t, a); break;
      case 'Close Combat': this.rajada(f, alvo, sx, sy, a); break;
      case 'Psychic': this.psiquico(alvo, sx, sy, px, py); break;
      case 'Shadow Ball': this.bolaSombria(sx, sy, px, py); break;
      case 'Stone Edge': this.espinhos(px, py, 'ROCK', 7); break;
      case 'Night Slash': this.lamina2(sx, sy, a, 0xc82a4a, 0.22); this.bolhas(sx, sy, 'DARK', 5, { dir: a, spread: 1.3 }); break;
      case 'X-Scissor': this.depois(0, () => { this.lamina2(sx, sy, a + 0.7, 0xe0ff8a, 0.2); this.lamina2(sx, sy, a - 0.7, 0xffffff, 0.2, 0.06); }); this.e(sx, sy, { tex: 'glow', size: 9, color: 0xe0ff8a, life: 0.3, end: 1.2 }); break;
      case 'Slash': this.lamina2(sx, sy, a + 0.25, 0xffffff, 0.2); this.lamina2(sx, sy, a + 0.25, c1, 0.22, 0.03); break;
      case 'Air Slash': for (let i = 0; i < 3; i++) this.lamina2(sx + (rnd() - 0.5) * 20, sy + (rnd() - 0.5) * 20, a + (i - 1) * 0.5, 0xd8f0ff, 0.2, i * 0.04); break;
      case 'Dragon Claw': case 'Leaf Blade': case 'Aerial Ace': this.lamina2(sx, sy, a + 0.3, 0xffffff, 0.2); this.lamina2(sx, sy, a - 0.3, c1, 0.2, 0.05); break;
      case 'Iron Tail': case 'Aqua Tail': this.lamina2(sx, sy, a - 1.2, c2, 0.24, 0, 1.8); break;
    }
    // reação do alvo: arremesso/queda e levante para quem é lançado
    if (alvo.arremesso && n !== 'Psychic') this.amassar(alvo, -0.12, 0.2);
  },
  // rasgo de garra: 3 traços em lente (ponta fina, barriga no meio) que se revelam do início ao fim e depois afinam
  garra(x, y, ang, L, cor) {
    const vida = 0.34, q = this.extra('px', x, y, vida, { add: false }); if (!q) return;
    const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx, esp = L * 0.2, col = rgbi(cor);
    q.s.draw = (ctx) => {
      const k = clamp(q.t / vida, 0, 1), rev = Math.min(k / 0.22, 1), fin = k < 0.4 ? 1 : 1 - (k - 0.4) / 0.6, op = k < 0.55 ? 1 : (1 - k) / 0.45;
      ctx.globalAlpha = clamp(op, 0, 1); ctx.lineJoin = 'round';
      for (let j = -1; j <= 1; j++) {
        const Lj = L * (j === 0 ? 1 : 0.82), w = L * 0.085 * (j === 0 ? 1 : 0.8) * (0.35 + 0.65 * fin);
        const ox = x + nx * esp * j - dx * Lj / 2 + dx * L * 0.06 * Math.abs(j), oy = y + ny * esp * j - dy * Lj / 2 + dy * L * 0.06 * Math.abs(j);
        const pts = [], N = 14, ini = Math.max(0, rev - 1) , fimT = rev;
        for (let s = 0; s <= N; s++) { const u = ini + (fimT - ini) * s / N, curva = Math.sin(u * Math.PI) * L * 0.09, ww = w * Math.sin(Math.min(u, 0.999) * Math.PI) ** 0.7; pts.push([ox + dx * Lj * u + nx * curva, oy + dy * Lj * u + ny * curva, ww]); }
        const caminho = (extra) => { ctx.beginPath(); pts.forEach(([px, py, ww], s) => { const X = px + nx * (ww + extra), Y = py + ny * (ww + extra); s ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); for (let s = N; s >= 0; s--) { const [px, py, ww] = pts[s]; ctx.lineTo(px - nx * (ww + extra), py - ny * (ww + extra)); } ctx.closePath(); };
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},0.55)`; caminho(L * 0.05); ctx.fill();
        ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(30,14,22,0.85)'; caminho(L * 0.018); ctx.fill();
        ctx.fillStyle = '#ffffff'; caminho(0); ctx.fill();
      }
    };
  },
  // marca da mão do tapa: palma e dedos vermelhos que estalam (crescem e assentam) e somem
  mao(x, y, ang, tam, esp) {
    const vida = 0.42, q = this.extra('px', x, y, vida, { add: false }); if (!q) return;
    q.s.draw = (ctx) => {
      const k = clamp(q.t / vida, 0, 1), pop = k < 0.1 ? 1.35 - k * 3.5 : 1, op = k < 0.5 ? 1 : (1 - k) / 0.5, u = tam / 10;
      ctx.translate(x, y); ctx.rotate(ang); ctx.scale(pop * esp, pop);
      const forma = () => { ctx.beginPath(); ctx.ellipse(0, 1.5 * u, 3.4 * u, 3.6 * u, 0, 0, Math.PI * 2);
        for (const [fx, comp, inc] of [[-2.5, 4.2, -0.18], [-0.8, 4.9, -0.05], [0.95, 4.7, 0.06], [2.6, 3.8, 0.2]]) { ctx.save(); ctx.translate(fx * u, -1 * u); ctx.rotate(inc); ctx.roundRect(-0.8 * u, -comp * u, 1.6 * u, comp * u + 1 * u, 0.8 * u); ctx.restore(); }
        ctx.save(); ctx.translate(-3.2 * u, 2.2 * u); ctx.rotate(-0.9); ctx.roundRect(-0.85 * u, -3.4 * u, 1.7 * u, 3.6 * u, 0.85 * u); ctx.restore(); };
      ctx.globalAlpha = clamp(op, 0, 1) * 0.9; ctx.fillStyle = 'rgba(70,10,24,0.9)'; ctx.save(); ctx.scale(1.12, 1.08); forma(); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#ff5a6e'; forma(); ctx.fill();
      ctx.globalAlpha = clamp(op, 0, 1) * 0.55; ctx.fillStyle = '#ffd0d6'; ctx.save(); ctx.translate(-0.6 * u, -0.6 * u); ctx.scale(0.55, 0.55); forma(); ctx.fill(); ctx.restore();
    };
  },
  // impacto de contato por família (ver FAMILIA)
  contato(fam, f, alvo, x, y, px, py, a, t, c1, c2, forte, n) {
    const deg = a * 180 / Math.PI, big = forte ? 1.25 : 1, lado = Math.cos(a) >= 0 ? 1 : -1;
    const pop = (tx, vida, o, upd) => this.extra(tx, x, y, vida, o, upd);
    this.fagulhas(x, y, t, forte ? 9 : 6, 90, { dir: a, spread: 1.2 });
    this.assinatura(x, y, t, forte ? 1.1 : 0.7, { dir: a, spread: 1.3 });
    switch (fam) {
      case 'garra': {   // três rasgos afiados que correm na diagonal sobre o alvo (desenho liso, ponta fina, borda da cor do tipo)
        const vezes = /Fury/.test(n) ? 3 : 1, h = this.H(alvo);
        for (let i = 0; i < vezes; i++) this.depois(i * 0.1, () => {
          const inv = i % 2 ? -1 : 1, ang = (lado > 0 ? 0.95 : Math.PI - 0.95) * 1 + (inv < 0 ? (lado > 0 ? -1.9 : 1.9) : 0);
          this.garra(x + (rnd() - 0.5) * 6, y + (rnd() - 0.5) * 4, ang, h * 1.25 * big, c1);
          this.depois(0.05, () => this.estrela(x, y, t, 0.45, 0.14));
        });
        break;
      }
      case 'soco': {   // anel de choque redondo + linhas de impacto atravessando o alvo
        this.estrela(x, y, t, 0.85 * big, 0.2);
        pop('anel_grosso', 0.2, { color: 0xffffff, ox: 48, oy: 48 }, (q, fr) => { const s = q.s; s.x = q.x; s.y = q.y; s.zx = s.zy = (0.15 + 0.55 * Math.sin(fr * Math.PI / 2)) * big; s.op = 255 * (1 - fr); });
        pop('anel_grosso', 0.26, { color: c1, ox: 48, oy: 48 }, (q, fr) => { const s = q.s; s.x = q.x; s.y = q.y; s.zx = s.zy = (0.1 + 0.8 * Math.sin(fr * Math.PI / 2)) * big; s.op = 220 * (1 - fr); });
        this.linhas(x, y, 0xffffff, 7, 60, 0.2, a, 0.9);
        this.tremer(forte ? 0.3 : 0.18, 0.12);
        break;
      }
      case 'chute': {   // arco de varrida grande + poeira nos pés
        const giro = lado > 0 ? 1 : -1;
        for (const [cor, esc, at] of [[0xffffff, 4.2 * big, 0], [c1, 3.6 * big, 0.03]]) this.depois(at, () => pop('slash', 0.24, { color: cor, ox: 9, oy: 9 }, (q, fr) => { const s = q.s; s.x = q.x; s.y = q.y; s.zx = esc * giro; s.zy = esc; s.ang = -deg * 0.4 + giro * (60 - fr * 90); s.op = 255 * (fr < 0.55 ? 1 : (1 - fr) / 0.45); }));
        this.estrela(x, y, t, 0.7 * big, 0.18);
        this.poeira(px, py, 6, { size: 7, speed: 40 });
        if (/Kick/.test(n) && /Double|Triple/.test(n)) this.depois(0.12, () => { this.estrela(x + 8, y - 6, t, 0.6, 0.16); this.linhas(x, y, 0xffffff, 3, 36, 0.16, a, 0.6); });
        break;
      }
      case 'bico': {   // estocadas finas e rápidas na direção do golpe
        const vezes = /Fury|Drill/.test(n) ? 4 : 2;
        for (let i = 0; i < vezes; i++) this.depois(i * 0.05, () => {
          const jx = x + (rnd() - 0.5) * 16, jy = y + (rnd() - 0.5) * 14;
          this.extra('raio_luz', jx - Math.cos(a) * 18, jy - Math.sin(a) * 18, 0.14, { color: 0xffffff, ox: 3, oy: 32 }, (q, fr) => { const s = q.s, k = Math.min(fr / 0.35, 1); s.x = q.x + Math.cos(a) * 18 * k; s.y = q.y + Math.sin(a) * 18 * k; s.ang = -deg - 90; s.zx = 1.4; s.zy = 1.3 * (0.3 + 0.7 * k); s.op = 255 * (1 - fr * fr); });
          this.estrela(jx, jy, t, 0.4, 0.12);
        });
        break;
      }
      case 'asa': {   // golpe de asa largo + penas soltas caindo
        this.lamina2(x, y, a + 1.0 * lado, 0xffffff, 0.24, 0, 2.1 * big);
        this.lamina2(x, y, a + 1.0 * lado, c1, 0.24, 0.03, 1.8 * big);
        this.e(x, y, { tex: 'pena', n: forte ? 8 : 5, speed: 55, life: 1.0, grav: 18, vz: 34, size: 3.2, add: false, spin: 3, drag: 2, jitter: 6, fade: 'late', color: n === 'Steel Wing' ? 0xb8c4d0 : undefined });
        this.estrela(x, y, t, 0.6 * big, 0.16);
        break;
      }
      case 'cauda': {   // chicotada longa e estalo na ponta
        this.lamina2(x, y, a - 1.2 * lado, 0xffffff, 0.22, 0, 2.2 * big);
        this.lamina2(x, y, a - 1.2 * lado, c2, 0.24, 0.03, 1.9 * big);
        this.depois(0.08, () => { const ex = x + Math.cos(a) * 14, ey = y + Math.sin(a) * 10; this.estrela(ex, ey, t, 0.7 * big, 0.16); this.linhas(ex, ey, 0xffffff, 5, 40, 0.16); });
        break;
      }
      case 'tapa': {   // toque leve; os tapas deixam a marca vermelha da mão e um estalo achatado
        const mao = /Pound|Slap/.test(n), vezes = /Double/.test(n) ? 2 : 1, h = this.H(alvo);
        for (let i = 0; i < vezes; i++) this.depois(i * 0.13, () => {
          const jx = x + (i ? -8 : 6) * lado, ang = (i ? 0.35 : -0.3) * lado;
          if (mao) this.mao(jx, y - 2, ang, h * 0.75, lado * (i ? -1 : 1));
          this.estrela(jx, y, t, 0.6, 0.14); this.linhas(jx, y, 0xffffff, 5, 34, 0.14);
          this.amassar(alvo, 0.12, 0.1);
        });
        break;
      }
      case 'mordida': this.mordida(alvo, x, y, n, t, a); break;
      case 'aperto': {   // anéis apertando o corpo
        const h = this.H(alvo);
        for (let i = 0; i < 3; i++) this.depois(i * 0.07, () => this.anelCor(px, py - h * (0.25 + i * 0.25), c1, 30 + h * 0.3, 0.42, 3, 'fecha'));
        this.estrela(x, y, t, 0.6, 0.16);
        break;
      }
      case 'giro': {   // redemoinho girando sobre o alvo
        for (const [cor, esc, ad] of [[0xffffff, 5 * big, true], [c1, 4.2 * big, true]]) pop('swirl', 0.36, { color: cor, add: ad, ox: 5.5, oy: 5.5 }, (q, fr) => { const s = q.s; s.x = q.x; s.y = q.y; s.ang = fr * 540 * lado; s.zx = s.zy = esc * (0.6 + 0.5 * fr); s.op = 255 * (1 - fr); });
        this.estrela(x, y, t, 0.7 * big, 0.18); this.poeira(px, py, 5, { size: 6, speed: 50 });
        break;
      }
      case 'esmaga': {   // pancada de cima: linhas descendo, choque e rachadura no chão
        this.linhas(x, y - 26, 0xffffff, 6, 56, 0.2, Math.PI / 2, 0.35);
        this.estrela(x, y, t, 1.05 * big, 0.24, [0x1a1a22, c1, 0xffffff]);
        this.shock(px, py, c1, 36 / K * big, 0.5);
        this.poeira(px, py, 10, { size: 9, speed: 52 }); this.marca('crack', px, py + 2, { life: 1.4, alpha: 0.85, scale: 1.2 }); this.tremer(0.35, 0.16);
        break;
      }
      default: {   // investida: trombada com o corpo, poeira para trás do alvo e linhas de velocidade
        this.estrela(x, y, t, 0.95 * big, 0.22, [0x1a1a22, c1, 0xffffff]);
        this.linhas(x, y, 0xffffff, 8, 60, 0.22, a, 0.55);
        this.poeira(px, py, 7, { dir: a, spread: 0.7, speed: 60, size: 8 });
        this.marca('skid', px, py + 2, { life: 1.0, alpha: 0.7, scale: 1.0 });
        if (forte) { const gr = this.grande(x, y, 0.5); this.estrela8(x, y, c2, 1.4 * gr, 0.26); this.tremer(0.28, 0.14); }
      }
    }
  },
  lamina2(x, y, a, cor, vida = 0.2, atraso = 0, esc = 1.4) {
    this.depois(atraso, () => this.extra('lamina', x, y, vida, { color: cor, ox: 24, oy: 24 }, (q, fr) => { const s = q.s; s.x = q.x; s.y = q.y; s.zx = s.zy = esc * (0.8 + 0.5 * fr); s.ang = -(a * 180 / Math.PI) + (fr * 30 - 15); s.op = 255 * (fr < 0.55 ? 1 : (1 - fr) / 0.45); }));
  },
  espinhos(px, py, tipo, n) {
    const tx = `espinho_${tipo}`;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rnd() * 0.4, d = i === 0 ? 0 : 14 + rnd() * 26, x = px + Math.cos(a) * d, y = py + Math.sin(a) * d * 0.55, h = 1.3 + rnd() * 0.9, inc = (rnd() - 0.5) * 30, at = i * 0.025;
      this.depois(at, () => { this.extra(tx, x, y, 0.55, { add: false, ox: 5.5, oy: 21, layer: 'frente' }, (q, fr) => { const s = q.s, k = fr < 0.25 ? fr / 0.25 : 1; s.x = q.x; s.y = q.y + 2; s.zx = 1.0; s.zy = h * (fr < 0.25 ? 1 - (1 - k) ** 2 : 1) * (fr > 0.7 ? 1 - (fr - 0.7) / 0.3 : 1); s.ang = inc; s.op = 255 * (fr > 0.8 ? (1 - fr) / 0.2 : 1); }); this.poeira(x, y, 2, { size: 5, speed: 20 }); this.e(x, y, { tex: 'rock1', n: 2, speed: 25, vz: 90, grav: 240, life: 0.5, size: 3, add: false, spin: 8 }); });
    }
    this.marca('crack', px, py + 2, { life: 1.4, alpha: 0.85, scale: 1.2 }); this.tremer(0.25, 0.14);
  },
  mordida(alvo, x, y, n, t, a) {
    const grande = /crunch/i.test(n), c = grande ? 1.3 : 1.0, p = /fang/i.test(n) ? 'p' : 'n', cor = n === 'Fire Fang' ? 'FIRE' : n === 'Ice Fang' ? 'ICE' : (t || 'DARK');
    const vida = 0.3; let q = this.extra('px', x, y, vida, { add: false });
    if (q) q.s.draw = (ctx, s) => {
      const k = clamp(q.t / vida, 0, 1), fech = Math.min(k / 0.18, 1), gap = (1 - fech) * 18 * c + (k > 0.3 ? (k - 0.3) * 18 : 0) + 2, op = k < 0.6 ? 1 : (1 - k) / 0.4;
      ctx.imageSmoothingEnabled = false; ctx.globalAlpha = clamp(op, 0, 1); const sup = tex(`f_jaw_sup_${p}`), inf = tex(`f_jaw_inf_${p}`), sc = c * 1.5;
      ctx.translate(x, y); ctx.scale(sc, sc); poe(ctx, sup, -sup.width / 2, -gap - sup.height + 6); poe(ctx, inf, -inf.width / 2, gap - 6);
    };
    this.depois(0.05, () => { this.estrela(x, y, cor, 0.9 * c, 0.2); this.linhas(x, y, 0xffffff, 5, 40, 0.2); this.bolhas(x, y, cor, 4); });
    if (grande) { const [px, py] = this.pes(alvo); this.marca('crack', px, py + 2, { life: 1.3, alpha: 0.8, scale: 1.0 }); this.tremer(0.3, 0.14); }
    if (n === 'Fire Fang') this.e(x, y, { frames: 'flame', n: 6, size: 4, speed: 40, life: 0.4, dir: -Math.PI / 2, spread: 1 });
    if (n === 'Ice Fang') this.e(x, y, { tex: 'ice', n: 6, size: 3.4, speed: 50, life: 0.5, add: false, grav: 100, vz: 40 });
  },
  rajada(f, alvo, x, y, a) {
    const [px, py] = this.pes(alvo);
    for (let i = 0; i < 5; i++) {
      const jx = x + (rnd() - 0.5) * 36, jy = y + (rnd() - 0.5) * 30, ult = i === 4;
      this.depois(i * 0.07, () => { this.estrela(jx, jy, 'FIGHTING', ult ? 1.5 : 0.95, ult ? 0.28 : 0.18); this.linhas(jx, jy, 0xffffff, ult ? 8 : 4, ult ? 56 : 36, 0.2); this.amassar(alvo, ult ? 0.24 : 0.14, 0.12);
        if (ult) { this.anel(px, py, 0xffb070, 30 / K, 0.4, { chao: true, squash: 0.45, width: 2, fill: 0.18 }); this.poeira(px, py, 8, { size: 9, speed: 46 }); this.bolhas(jx, jy, 'FIGHTING', 6, { dir: a, spread: 1.5 }); this.tremer(0.5, 0.25); this.marca('crack', px, py + 2, { life: 1.4, alpha: 0.85, scale: 1.2 }); } else this.poeira(px, py, 2, { size: 5, speed: 24 }); });
    }
  },
  psiquico(alvo, x, y, px, py) {
    this.estrela(x, y, 'PSYCHIC', 1.2, 0.24); this.anelCor(px, py - this.H(alvo) * 0.5, 0xff9ad0, 44, 0.45, 3, 'fecha'); this.anelCor(px, py - this.H(alvo) * 0.5, 0xff5aa8, 56, 0.55, 2, 'fecha');
    this.anel(px, py, 0xff9ad0, 34 / K, 0.55, { chao: true, squash: 0.45, width: 2, fill: 0.2 });
    this.e(x, y, { tex: 'glow', size: 12, life: 0.5, end: 1.4, color: 0xff5aa8, alpha: 0.85 });
    for (let i = 0; i < 4; i++) this.e(px + (rnd() - 0.5) * 40, py, { tex: 'rock1', n: 1, speed: 6, vz: 60, grav: -20, life: 0.8, size: 3.4, add: false, spin: 3 });
    this.estado(alvo, 'psi', 3.0, { min: 0.35 }); if (this.hCorpo) this.contorno(alvo, 0xff5aa8, 1.5, 0.95);
    this.amassar(alvo, -0.14, 0.2);
  },
  bolaSombria(x, y, px, py) {
    this.extra('esfera_sombra', x, y, 0.3, { add: false, ox: 11, oy: 11 }, (q, fr) => { const s = q.s; s.x = q.x; s.y = q.y; s.zx = s.zy = 1.6 + 2.2 * Math.sin(fr * Math.PI); s.ang = fr * 160; s.op = 255 * (fr < 0.7 ? 1 : (1 - fr) / 0.3); });
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; this.raio(x + Math.cos(a) * 6, y + Math.sin(a) * 5, x + Math.cos(a) * 40, y + Math.sin(a) * 32, 0xe8d8ff, 0.16, { amp: 3, width: 1, seg: 4 }); }
    for (let i = 0; i < 8; i++) this.depois(0.16, () => this.e(x, y, { tex: 'px', n: 1, color: 0xffffff, speed: 130, life: 0.28, stretch: 0.03, size: 3, dir: i / 8 * TAU, spread: 0.05 }));
    this.anel(px, py, 0xb08aff, 30 / K, 0.45, { chao: true, squash: 0.45, width: 2, fill: 0.2 }); this.marca('splat', px, py + 2, { life: 1.3, alpha: 0.7, scale: 1.3, tint: 0x2a1a4a });
    this.e(x, y, { tex: 'wisp', n: 6, color: 0xa88ae0, speed: 40, life: 0.6, size: 5, add: true, vz: 30, grav: -30 }); this.tremer(0.3, 0.16);
  },
  choqueEletrico(alvo, x, y) {
    const [px, py] = this.pes(alvo);
    this.e(x, y, { tex: 'glow', size: 5, life: 0.2, end: 1.1, color: 0xffe23a, alpha: 0.7 });
    for (let i = 0; i < 3; i++) { const a = rnd() * TAU; this.raio(x + Math.cos(a) * 8, y + Math.sin(a) * 6, x + Math.cos(a) * (28 + rnd() * 16), y + Math.sin(a) * (22 + rnd() * 12), 0xffe23a, 0.15, { amp: 3, width: 1, seg: 4 }); }
    this.fagulhas(x, y, 'ELECTRIC', 16, 120, { grav: 80 }); this.e(x, y, { tex: 'px', n: 4, color: 0xffffff, speed: 80, life: 0.7, grav: 280, vz: 120, bounce: 0.55, size: 3 });
    this.fumaca(x, y - 6, 3, 0x6a6a72);
    for (let i = 0; i < 5; i++) this.depois(0.12 + i * 0.09, () => { if (!alvo) return; const [c2x, c2y] = this.cen(alvo), a = rnd() * TAU; this.raio(c2x + Math.cos(a) * 10, c2y + Math.sin(a) * 8, c2x + Math.cos(a) * 28, c2y + Math.sin(a) * 22, 0xffe23a, 0.12, { amp: 3, width: 1, seg: 3 }); });
    this.estado(alvo, 'choque', 0.7);
  },
});
function P_(s) { return s.P; }

//==============================================================================
// Polling por quadro: rastros, carga, feixes, auras, derrapagem, choque
//==============================================================================
Object.assign(KP, {
  desenhar(ctx, camada) {
    this.m0 = ctx.getTransform(); ctx.save(); ctx.scale(this.P, this.P);
    if (camada === 'chao') for (const m of this.marcas) this.dMarca(ctx, m);
    const lay = camada === 'atras' ? p => p.chao : p => !p.chao;
    for (const p of this.ps) if (lay(p)) this.dPart(ctx, p);
    for (const q of this.ex) if (q.s.layer === camada && q.s.vis) this.dSprite(ctx, q.s);
    ctx.restore();
  },
  residual(f, c, a, vida, off = null, tinta = null) {
    if (this.leve || !this.hCorpo || !f) return; const P = this.P, x = f.x, y = f.y - (f.z || 0), dxy = off ? [off[0] * P, off[1] * P] : [0, 0];
    const cor = tinta || `rgb(${rgbi(c).join(',')})`;
    const q = this.extra('px', x / P, y / P, vida, { add: false, layer: 'atras' }, (q, fr) => { q.s.op = 255 * a * (1 - fr); });
    if (q) q.s.draw = (ctx, s) => { const op = clamp(s.op / 255, 0, 1); if (op < 0.01) return; ctx.setTransform(this.m0 || new DOMMatrix()); ctx.globalCompositeOperation = 'source-over'; this.hCorpo(ctx, f, { x: x + dxy[0], y: y + dxy[1], alfa: op, tinta: cor, fantasma: true }); };
  },
  sondar(dt) {
    const L = this.L; if (!L) return; const P = this.P;
    for (const [p, s] of this.proj) {
      if (!L.proj.includes(p)) { const es = p.g && p.g.cat === 'S' && ESTILO_ST[p.g.nome]; if (es) this.chegaStatus(es, p.x / P, p.y / P); this.proj.delete(p); continue; }
      s.t += dt; this.rastro(p, s, dt); s.ox = p.x; s.oy = p.y;
    }
    for (const f of L.f) {
      if (!f) continue;
      if (f.preparo && f.preparo.g) this.carga(f, dt);
      if (f.feixe) this.emFeixe(f, dt);
      if (f.choque > 0) { const a = this.acum(f, 'ch', dt, 22); if (a) { const [cx, cy] = this.cen(f), r = rnd() * TAU; this.raio(cx + Math.cos(r) * 8, cy + Math.sin(r) * 6, cx + Math.cos(r) * 26, cy + Math.sin(r) * 20 - 4, 0xffe23a, 0.1, { amp: 3, width: 1, seg: 3 }); this.e(cx, cy, { tex: 'px', n: 2, color: 0xffffff, speed: 60, life: 0.2, size: 2.2, jitter: 12 }); } }
      const sp = hyp(f.kx || 0, f.ky || 0), forca = this.skidForca(f);
      if ((sp > 200 || forca) && (f.z || 0) < 3 && !f.arremesso) { const a = this.acum(f, 'sk', dt, 18); if (a) this.skid(f, sp, forca); }   // 13/12 poeira do empurrão mais rala
      if (f.arremesso && !this.tem(f, 'psi')) { const a = this.acum(f, 'ar', dt, 30); if (a) { const [cx, cy] = this.cen(f); this.e(cx, cy, { tex: 'linha_vel', n: 1, speed: 0, life: 0.18, size: 6, color: 0xffffff, alpha: 0.6, rot: Math.atan2(f.ky || 0, f.kx || 1), stretch: 0 }); } }
    }
    for (const [k, s] of this.estados) {
      s.t += dt; if (s.t >= s.dur) { this.estados.delete(k); continue; }
      const f = s.f; if (!f) continue;
      switch (s.tipo) {
        case 'psi': this.emPsi(s, dt); break;
        case 'aura': this.emAura(s, dt); break;
        case 'dash': this.emDash(s, dt); break;
        case 'olhos': { const x = f.x / P + (f.dir || 1) * this.H(f) * 0.12, y = f.y / P - this.zf(f) - this.H(f) * 0.78; this.e(x, y, { tex: 'glow', color: 0xff5aa8, size: 5, life: 0.1, end: 1.2, alpha: 0.9 }); this.e(x, y, { tex: 'twinkle', color: 0xffffff, size: 3, life: 0.14, alpha: 0.9, end: 0.5 }); break; }
      }
    }
  },
  acum(f, k, dt, taxa) { const key = k + this.idF(f); const v = (this._ac ??= {}); v[key] = (v[key] || 0) + dt * taxa * (this.leve ? 0.5 : 1); if (v[key] >= 1) { v[key] -= 1; return true; } return false; },
  tem(f, tipo) { for (const s of this.estados.values()) if (s.f === f && s.tipo === tipo) return true; return false; },
  skidForca(f) { for (const s of this.estados.values()) if (s.f === f && s.tipo === 'skid') return s.forca; return 0; },
  skid(f, sp, forca) {
    const [px, py] = this.pes(f), a = Math.atan2(f.ky || 0, f.kx || 0), nx = -Math.sin(a), ny = Math.cos(a);
    for (const o of [-6, 6]) this.e(px + nx * o, py + ny * o * 0.6, { tex: 'dust', n: 1, speed: 14, life: 0.35, size: 3.2, end: 1.4, add: false, alpha: 0.7, vz: 6, dir: a + Math.PI, spread: 0.4, drag: 2, fade: 'late' });
    this.e(px, py, { tex: 'px', n: 2, color: 0xe0c898, speed: 40, life: 0.28, stretch: 0.02, size: 2.4, dir: a + Math.PI, spread: 0.5, vz: 30, grav: 160, add: false });
    if (rnd() < 0.35) this.marca('skid', px, py + 3, { life: 0.9, alpha: 0.6, scale: 0.9, rot: a });
  },
  carga(f, dt) {
    const g = f.preparo.g, tot = Math.max(f.preparo.tot || 0.5, 0.1), k = clamp(1 - (f.preparo.t || 0) / tot, 0, 1), [c1, c2] = faisca(g.t), [cx, cy] = this.cen(f), a = f.dir > 0 ? 0 : Math.PI;
    if (g.forma === 'si') return; const bx = cx + Math.cos(a) * 8, by = cy;
    this.e(bx, by, { tex: 'glow', size: 4 + 8 * k, color: c1, life: 0.1, end: 1.1, alpha: 0.5 + 0.4 * k });
    if (this.acum(f, 'cg', dt, 40)) { const r = (30 + rnd() * 10) * (1 - k * 0.3), aa = rnd() * TAU; this.e(bx + Math.cos(aa) * r, by + Math.sin(aa) * r * 0.8, { tex: 'px', color: c2, size: 3, life: 0.18, speed: r / 0.18 / K, dir: aa + Math.PI, spread: 0.01, stretch: 0.018 }); }
    if (k > 0.8 && this.acum(f, 'cg2', dt, 14)) this.e(bx, by, { tex: 'twinkle', color: 0xffffff, size: 4, life: 0.15, alpha: 0.9 });
  },
  rastro(p, s, dt) {
    const g = p.g || {}, t = g.t || 'NORMAL', P = this.P, x = p.x / P, y = p.y / P, ox = s.ox / P, oy = s.oy / P, [c1, c2] = faisca(t), n = g.nome, big = (g.pw || 0) >= 80 ? 1 : 0, st = g.cat === 'S';
    const d = hyp(x - ox, y - oy), N = clamp(Math.ceil(d / 6), 1, 5), ang = Math.atan2(p.vy || 0, p.vx || 1);
    const cB = n === 'Shadow Ball' ? 0x6a3aaa : (n === 'Psychic' ? 0xff5aa8 : (st ? 0xfff06a : c1));
    if (!(st && ESTILO_ST[n])) for (let i = 0; i < N; i++) { const u = (i + 1) / N, xx = ox + (x - ox) * u, yy = oy + (y - oy) * u; this.e(xx, yy, { tex: 'glow', color: cB, size: 4.5 + 2 * big, life: 0.22, end: 0.3, alpha: 0.75 }); this.e(xx, yy, { tex: 'glow', color: n === 'Shadow Ball' ? 0xa88ae0 : c2, size: 2.8, life: 0.14, end: 0.3, alpha: 0.8 }); }
    const rate = (r) => this.acum(p, 'rs' + r, dt, r);
    if (st) { const es = ESTILO_ST[n], k = es ? es[0] : 'po', col = es ? es[1] : 0xfff06a;
      switch (k) {
        case 'po': if (rate(50)) this.e(x, y, { tex: 'glow', color: col, size: 2 + rnd() * 1.6, life: 0.9 + rnd() * 0.5, speed: 8, jitter: 9, grav: -4, alpha: 0.6, end: 0.6, add: false }); if (rate(16)) this.e(x, y, { tex: 'twinkle', color: 0xffffff, size: 1.8, life: 0.6, speed: 6, jitter: 9, end: 0.3 }); break;
        case 'som': if (rate(7)) this.e(x, y - 4, { tex: 'nota', color: col, size: 2.6, life: 0.8, speed: 22, dir: -Math.PI / 2, spread: 0.8, add: false, jitter: 4 }); if (rate(5)) this.anelCor(x, y, col, 12, 0.35, 1, 'abre'); break;
        case 'hipno': if (rate(7)) this.anelCor(x, y, col, 14, 0.4, 2, 'abre'); if (rate(20)) this.e(x, y, { tex: 'glow', color: col, size: 2.2, life: 0.35, alpha: 0.6 }); break;
        case 'olhar': if (rate(40)) this.e(x, y, { tex: 'glow', color: col, size: 1.6, life: 0.3, alpha: 0.8, end: 0.4 }); break;
        case 'fogo': if (rate(26)) this.e(x, y, { tex: 'glow', color: rnd() < 0.5 ? col : 0xd8d0ff, size: 2.4, life: 0.55, speed: 10, dir: -Math.PI / 2, spread: 0.6, jitter: 6, alpha: 0.8, end: 0.2 }); break;
        case 'choque': if (rate(30)) this.e(x, y, { tex: 'px', color: col, size: 2.2, life: 0.2, speed: 50, jitter: 5 }); if (rate(10)) this.raio(x, y, x + (rnd() - 0.5) * 30, y + (rnd() - 0.5) * 24, col, 0.08, { amp: 2, width: 1, seg: 3 }); break;
        case 'toxico': if (rate(22)) this.e(x, y + 4, { tex: 'glow', color: col, size: 2.4, life: 0.45, grav: 160, jitter: 3, add: false, alpha: 0.85 }); break;
      }
      return; }
    switch (t) {
      case 'FIRE': if (rate(40)) this.e(x, y, { frames: 'flame', size: 4.5, life: 0.3, speed: 10, jitter: 4, end: 0.3, dir: ang + Math.PI, spread: 0.5 }); if (rate(25)) this.e(x, y, { tex: 'ember', size: 3, life: 0.5, speed: 24, vz: 20, grav: 40, jitter: 4 }); break;
      case 'WATER': if (rate(30)) this.e(x, y, { tex: 'drop', size: 3.4, life: 0.4, speed: 24, grav: 120, jitter: 4, dir: ang + Math.PI, spread: 0.9, add: false }); break;
      case 'ELECTRIC': if (rate(40)) this.e(x, y, { tex: 'px', color: 0xffe23a, size: 2.4, life: 0.2, speed: 60, jitter: 5 }); if (rate(9)) this.raio(x, y, x + (rnd() - 0.5) * 36, y + (rnd() - 0.5) * 30, 0xffe23a, 0.08, { amp: 2, width: 1, seg: 3 }); break;
      case 'GRASS': if (rate(26)) this.e(x, y, { tex: 'leaf', size: 3.4, life: 0.5, speed: 20, grav: 40, jitter: 5, spin: 6, add: false, dir: ang + Math.PI, spread: 1 }); break;
      case 'ICE': if (rate(26)) this.e(x, y, { tex: 'ice', size: 3, life: 0.4, speed: 16, grav: 50, jitter: 4, add: false, dir: ang + Math.PI, spread: 1 }); break;
      case 'GHOST': if (rate(20)) this.e(x, y, { tex: 'puff', color: 0x2a1040, size: 5, life: 0.5, end: 1.7, add: false, alpha: 0.6, speed: 8, jitter: 4 }); if (rate(12)) this.e(x, y, { tex: 'vbp_GHOST_' + rint(4), size: 4, life: 0.5, speed: 20, add: false, vz: 20, jitter: 6 }); if (rate(30)) this.e(x, y + 10 + 2, { tex: 'glow', color: 0x1a0a2a, size: 4, life: 0.12, ground: true, alpha: 0.6, add: false }); break;
      case 'PSYCHIC': if (rate(20)) { const r = 8; this.anelCor(x, y, 0xff9ad0, 16, 0.3, 2, 'fecha'); } break;
      case 'DARK': if (rate(20)) this.e(x, y, { tex: 'smoke', color: 0x3a2030, size: 5, life: 0.5, end: 1.6, add: false, alpha: 0.6, speed: 10, jitter: 4 }); break;
      case 'ROCK': case 'GROUND': if (rate(24)) this.e(x, y, { tex: 'dirt', size: 3, life: 0.4, speed: 18, grav: 90, jitter: 4, add: false }); break;
      case 'DRAGON': case 'STEEL': case 'FAIRY': case 'FLYING': if (rate(30)) this.e(x, y, { tex: 'spark', color: c2, size: 3, life: 0.28, speed: 24, jitter: 5, end: 0.5 }); break;
      default: if (rate(22)) this.e(x, y, { tex: 'star', color: 0xfff0c8, size: 3, life: 0.3, speed: 16, jitter: 5, end: 0.4 });
    }
  },
  geoFeixe(f) {
    const b = f.feixe, P = this.P, raio = f.raio || 20, z = f.z || 0, ang = b.ang, len = b.len || 0;
    return { x0: f.x + Math.cos(ang) * raio * 0.6, y0: f.y - raio * 0.7 - z + Math.sin(ang) * raio * 0.6, x1: f.x + Math.cos(ang) * len, y1: f.y - raio * 0.5 - z - (b.zAlvo || 0) + Math.sin(ang) * len, ang, len, receita: !!(b.g && FEIXES[b.g.nome] && b.g.nome !== 'Flamethrower' && RECEITA.has(b.g.nome)) };
  },
  emFeixe(f, dt) {
    const b = f.feixe, g = b.g, n = g.nome, P = this.P, G = this.geoFeixe(f); if (G.len < 6) return;
    const rec = FEIXES[n] || [0, faisca(g.t)[0], 0xffffff, 'energia'], est1 = rec[3], x0 = G.x0 / P, y0 = G.y0 / P, x1 = G.x1 / P, y1 = G.y1 / P, d = hyp(x1 - x0, y1 - y0), a = G.ang, [c1, c2] = faisca(g.t);
    // v91: o corpo do feixe é a forma sólida do jatos.js; aqui só faíscas na ponta e luz no chão (sem bolhas/chamas soltas ao redor)
    if (this.acum(f, 'fe2', dt, 14)) this.fagulhas(x1, y1, g.t, 3, 70, { dir: a + Math.PI, spread: 1.4, grav: 40 });
    if (this.acum(f, 'fe3', dt, 16)) this.luz(x1, y1, rec[1], 16, 0.14, 0.4);
  },
  emPsi(s, dt) {
    const f = s.f, P = this.P, [cx, cy] = this.cen(f), H = this.H(f);
    if (s.t > (s.min || 0.3) && !f.arremesso && (f.z || 0) < 2) { s.dur = Math.min(s.dur, s.t + 0.1); return; }
    this.e(cx, cy, { tex: 'glow', color: 0xff5aa8, size: 11, life: 0.1, end: 1.0, alpha: 0.28 });
    if (this.acum(f, 'p1', dt, 70)) { const a = rnd() * TAU, rr = H * 0.45 * rnd(); this.e(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.9, { tex: 'wisp', color: rnd() < 0.5 ? 0xff5aa8 : 0xc060f0, size: 4, life: 0.45, speed: 22, vz: 30, grav: -20, dir: -Math.PI / 2, spread: 0.5, end: 0.4 }); }
    if (this.acum(f, 'p2', dt, 30)) this.e(cx, cy, { tex: 'twinkle', color: 0xffd0ec, size: 3.4, life: 0.35, speed: 30, jitter: H * 0.4, end: 0.3 });
    if (this.acum(f, 'p3', dt, 8)) this.anelCor(cx, cy, 0xff9ad0, H * 0.55 + 14, 0.3, 2, 'fecha');
    if (this.acum(f, 'p4', dt, 40)) this.e(f.x / P, f.y / P, { tex: 'glow', color: 0xff5aa8, size: 5, life: 0.2, ground: true, alpha: 0.5, end: 0.4 });
    if (this.acum(f, 'p5', dt, 24)) this.e(cx, cy - H * 0.4, { tex: 'px', color: 0xffffff, size: 3, life: 0.3, speed: 40, dir: -Math.PI / 2, spread: 0.3, stretch: 0.03, jitter: H * 0.3 });
  },
  emAura(s, dt) {
    const f = s.f, P = this.P, [cx, cy] = this.cen(f), H = this.H(f), cor = s.cor, c2 = s.t2, px = f.x / P, py = f.y / P - this.zf(f), k = s.t / s.dur, nome = s.nome;
    const fx = 1 - k * 0.5;
    if (this.acum(f, 'a1', dt, 90 * fx)) { const a = (rnd() - 0.5) * 2, x = px + a * H * 0.35; this.e(x, py - rnd() * H * 0.2, { tex: 'wisp', color: cor, size: 4.5, life: 0.55, speed: 6, vz: 70 + rnd() * 50, dir: -Math.PI / 2, spread: 0.2, end: 0.3, alpha: 0.85, jitter: 2 }); }
    if (this.acum(f, 'a2', dt, 36 * fx)) this.e(px, cy, { tex: 'spark', color: c2, size: 3.4, life: 0.5, speed: 20, vz: 60, grav: -10, jitter: H * 0.4, end: 0.4 });
    if (this.acum(f, 'a3', dt, 22 * fx)) { const x = px + (rnd() - 0.5) * H * 0.7; this.extra('linha_vel', x, py - H * 0.2 - rnd() * H * 0.6, 0.3, { color: 0xffffff, ox: 0, oy: 2.5 }, (q, fr) => { q.s.x = q.x; q.s.y = q.y - fr * 30; q.s.ang = 90; q.s.zx = 0.45; q.s.zy = 0.6; q.s.op = 200 * (1 - fr); }); }
    this.e(px, cy, { tex: 'glow', color: cor, size: 10, life: 0.1, end: 1.0, alpha: 0.35 * fx });
    if (nome === 'Agility') { if (this.acum(f, 'a4', dt, 18)) { this.residual(f, cor, 0.55, 0.28, [-(f.dir || 1) * 6 * (1 + rnd()), 0]); this.extra('linha_vel', px - (f.dir || 1) * 20, cy + (rnd() - 0.5) * H * 0.6, 0.22, { color: 0xffffff, ox: 0, oy: 2.5 }, (q, fr) => { q.s.x = q.x - (f.dir || 1) * fr * 24; q.s.y = q.y; q.s.ang = (f.dir || 1) > 0 ? 180 : 0; q.s.zx = 0.9; q.s.zy = 1; q.s.op = 220 * (1 - fr); }); } }
    if (nome === 'Dragon Dance' && this.acum(f, 'a5', dt, 5)) this.anelCor(px, py - H * 0.4, 0x9a7aff, 26, 0.4, 2, 'gira');
  },
  emDash(s, dt) {
    const f = s.f, P = this.P, g = s.g, d = f.dash; if (!d && s.t > 0.08) { s.dur = Math.min(s.dur, s.t + 0.02); return; }
    const t = g.t, [c1, c2] = faisca(t), px = f.x / P, py = f.y / P, a = d ? Math.atan2(d.vy, d.vx) : (f.dir > 0 ? 0 : Math.PI), cy = this.cen(f)[1];
    if (this.acum(f, 'd3', dt, 12)) { this.extra('linha_vel', px - Math.cos(a) * 14, cy + (rnd() - 0.5) * this.H(f) * 0.8, 0.22, { color: 0xffffff, ox: 0, oy: 2.5 }, (q, fr) => { q.s.x = q.x - Math.cos(a) * fr * 30; q.s.y = q.y - Math.sin(a) * fr * 24; q.s.ang = -(a + Math.PI) * 180 / Math.PI; q.s.zx = 1.1; q.s.zy = 1.2; q.s.op = 230 * (1 - fr); }); }
    if (this.acum(f, 'd5', dt, 12)) this.marca('skid', px, py + 3, { life: 0.9, alpha: 0.55, scale: 1.0, rot: a });
    if (t === 'FIRE' && this.acum(f, 'd6', dt, 40)) this.e(px, py - 8, { frames: 'flame', size: 4, life: 0.3, speed: 12, dir: -Math.PI / 2, spread: 0.8 });
  },

  //----------------------------------------------------------------------------
  // golpe de status a caminho: desenho do grupo (pó, som, hipnose, olhar, fogo-fátuo, onda elétrica, tóxico)
  cabecaStatus(ctx, [k, col], x, y, R, t, ang) {
    const [r, g, b] = rgbi(col), C = (a) => `rgba(${r},${g},${b},${a})`;
    ctx.save(); ctx.translate(x, y);
    const brilho = (rad, a) => { const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, rad); gr.addColorStop(0, C(a)); gr.addColorStop(1, C(0)); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; };
    if (k === 'po') {   // nuvem de pó: grãos que se mexem dentro de uma névoa
      brilho(R * 1.4, 0.35);
      for (let i = 0; i < 14; i++) { const fi = (i * 0.618) % 1, a = i * 2.4 + t * (1.2 + fi), rr = R * (0.25 + 0.75 * fi); const px = Math.cos(a) * rr, py = Math.sin(a * 1.3) * rr * 0.8;
        ctx.fillStyle = C(0.85); ctx.beginPath(); ctx.arc(px, py, R * (0.1 + 0.08 * ((i * 0.37) % 1)), 0, Math.PI * 2); ctx.fill();
        if (i % 4 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(px - 1, py - 1, 2, 2); } }
    } else if (k === 'som') {   // nota musical que balança
      brilho(R * 1.2, 0.4); ctx.translate(0, Math.sin(t * 12) * R * 0.2); ctx.rotate(Math.sin(t * 9) * 0.25);
      const nota = (dx, dy, s) => { ctx.save(); ctx.translate(dx, dy); ctx.scale(s, s);
        ctx.lineWidth = R * 0.16; ctx.strokeStyle = 'rgba(40,20,40,0.9)'; ctx.fillStyle = C(1);
        ctx.beginPath(); ctx.ellipse(0, 0, R * 0.36, R * 0.26, -0.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(R * 0.3, -R * 0.08); ctx.lineTo(R * 0.3, -R * 1.15); ctx.quadraticCurveTo(R * 0.75, -R * 0.85, R * 0.65, -R * 0.45); ctx.strokeStyle = C(1); ctx.lineWidth = R * 0.12; ctx.stroke(); ctx.restore(); };
      nota(-R * 0.35, R * 0.25, 1); nota(R * 0.45, R * 0.05, 0.75);
    } else if (k === 'hipno') {   // anéis que pulsam para fora, como uma espiral
      for (let i = 0; i < 4; i++) { const f = (t * 1.6 + i / 4) % 1; ctx.strokeStyle = C(0.95 * (1 - f)); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, R * (0.2 + f * 1.1), R * (0.2 + f * 1.1) * 0.85, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); for (let s = 0; s <= 30; s++) { const a = s * 0.42 + t * 8, rr = R * 0.03 * s; s ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(0, 0); } ctx.stroke();
    } else if (k === 'olhar') {   // olho amarelo de pupila fina
      brilho(R * 1.5, 0.45); const w = R * 0.95, h = R * 0.5 * (0.8 + 0.2 * Math.sin(t * 20));
      ctx.beginPath(); ctx.moveTo(-w, 0); ctx.quadraticCurveTo(0, -h * 2, w, 0); ctx.quadraticCurveTo(0, h * 2, -w, 0); ctx.closePath();
      ctx.fillStyle = C(1); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(60,30,0,0.9)'; ctx.stroke();
      ctx.fillStyle = 'rgba(20,10,0,0.95)'; ctx.beginPath(); ctx.ellipse(0, 0, R * 0.11, h * 0.9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(-R * 0.35, -h * 0.5, 3, 3);
    } else if (k === 'fogo') {   // três chamas fantasmas girando
      brilho(R * 1.3, 0.35);
      for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.094, px = Math.cos(a) * R * 0.55, py = Math.sin(a) * R * 0.35, s = R * (0.42 + 0.08 * Math.sin(t * 15 + i));
        const gr = ctx.createRadialGradient(px, py, 0, px, py - s * 0.3, s * 1.2); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.45, C(0.9)); gr.addColorStop(1, C(0));
        ctx.fillStyle = gr; ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.moveTo(px, py - s * 1.6); ctx.quadraticCurveTo(px + s, py, px, py + s * 0.7); ctx.quadraticCurveTo(px - s, py, px, py - s * 1.6); ctx.fill(); }
      ctx.globalCompositeOperation = 'source-over';
    } else if (k === 'choque') {   // anel de faíscas em zigue-zague
      brilho(R * 1.3, 0.45); ctx.rotate(t * 5);
      ctx.beginPath(); for (let s = 0; s <= 16; s++) { const a = s / 16 * Math.PI * 2, rr = R * (s % 2 ? 0.55 : 0.85) * (0.9 + 0.1 * Math.sin(t * 40 + s)); s ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(rr, 0); }
      ctx.strokeStyle = C(1); ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke();
    } else if (k === 'toxico') {   // gota de veneno escura que pinga
      brilho(R * 1.1, 0.3); const s = R * 0.6, w = 1 + 0.08 * Math.sin(t * 18);
      ctx.fillStyle = 'rgba(70,16,100,0.95)'; ctx.beginPath(); ctx.ellipse(0, 0, s * w, s / w, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C(0.95); ctx.beginPath(); ctx.ellipse(-s * 0.15, -s * 0.15, s * 0.7 * w, s * 0.6 / w, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,220,255,0.8)'; ctx.beginPath(); ctx.arc(-s * 0.35, -s * 0.35, s * 0.18, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 2; i++) { const f = (t * 2.2 + i * 0.5) % 1; ctx.fillStyle = C(1 - f); ctx.beginPath(); ctx.ellipse((i ? 1 : -1) * s * 0.35, s * 0.8 + f * R, s * 0.14, s * 0.22, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
  },
  // chegada do golpe de status no alvo (o efeito da condição em si fica com evCond)
  chegaStatus([k, col], x, y) {
    switch (k) {
      case 'po': this.e(x, y, { tex: 'glow', color: col, n: 22, speed: 40, life: 1.1, jitter: 12, grav: -6, alpha: 0.55, end: 0.7, drag: 2, add: false, size: 2.4 }); this.e(x, y, { tex: 'twinkle', color: 0xffffff, n: 8, speed: 30, life: 0.7, jitter: 12, end: 0.3 }); break;
      case 'som': this.e(x, y, { tex: 'nota', color: col, n: 5, speed: 34, life: 0.9, dir: -Math.PI / 2, spread: 1.4, add: false, jitter: 8 }); this.anelCor(x, y, col, 26, 0.4, 2, 'abre'); break;
      case 'hipno': for (let i = 0; i < 3; i++) this.depois(i * 0.08, () => this.anelCor(x, y, col, 34, 0.4, 2, 'fecha')); break;
      case 'olhar': this.anelCor(x, y, col, 30, 0.35, 2, 'fecha'); this.e(x, y, { tex: 'spark', color: col, size: 5, life: 0.3, end: 0.3 }); break;
      case 'fogo': this.e(x, y, { tex: 'glow', color: col, n: 8, speed: 30, life: 0.7, dir: -Math.PI / 2, spread: 1.2, jitter: 10, alpha: 0.6, size: 2.6 }); break;
      case 'choque': for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; this.raio(x, y, x + Math.cos(a) * 30, y + Math.sin(a) * 24, col, 0.12, { amp: 3, width: 1, seg: 3 }); } break;
      case 'toxico': this.e(x, y, { tex: 'glow', color: col, n: 12, speed: 60, life: 0.6, grav: 200, vz: 40, add: false, alpha: 0.9, jitter: 6 }); break;
    }
  },
  // cabeça do projétil (canvas); o rastro é emitido no update
  desenharProjetil(ctx0, p, t) { const ctx = Pix.abrir(ctx0); try { this._projetil(ctx, p, t); } finally { Pix.fechar(ctx0, ctx); } },
  _projetil(ctx, p, t) {
    const g = p.g || {}, tipo = g.t || 'NORMAL', n = g.nome, [c1, c2] = faisca(tipo), D = (p.r || 16) * (g.cat === 'S' ? 2.6 : 3.5), st = g.cat === 'S';
    const spin = (idDe(n) === 'SHADOWBALL' ? 9 : 4) * t + (p.id || 0), ang = Math.atan2(p.vy || 0, p.vx || 1), x = p.x, y = p.y;
    const blit = (img, w, rot, add, al) => { ctx.save(); ctx.globalAlpha = al; ctx.globalCompositeOperation = add ? 'lighter' : 'source-over'; ctx.translate(x, y); if (rot) ctx.rotate(rot); const s = w / img.width; ctx.scale(s, s); poe(ctx, img, -img.width / 2, -img.height / 2); ctx.restore(); };
    if (st && ESTILO_ST[n]) { this.cabecaStatus(ctx, ESTILO_ST[n], x, y, Math.max(p.r || 16, 14) * 1.7, t, ang); return; }
    ctx.save(); ctx.imageSmoothingEnabled = false;
    const halo = n === 'Shadow Ball' ? 0x6a3aaa : n === 'Psychic' ? 0xff5aa8 : st ? 0xfff06a : c1;
    ctx.imageSmoothingEnabled = true; blit(tingida('glow', halo), D * 2.0 * (1 + 0.06 * Math.sin(t * 30)), 0, true, 0.6); ctx.imageSmoothingEnabled = false;
    if (n === 'Shadow Ball') blit(tex('esfera_sombra'), D * 1.15, spin, false, 1);
    else if (n === 'Air Slash') blit(tingida('crescente', 0xe8f6ff), D * 1.5, ang, true, 1);
    else if (n === 'Psychic') { blit(tingida('orbe', 0xe8409a), D * 1.2, 0, false, 1); blit(tingida('orbe', 0xff9ad0), D * 0.8, spin, true, 0.9); }
    else if (st) blit(tingida('orbe', 0xffe23a), D * 1.0, spin, false, 1);
    else switch (tipo) {
      case 'FIRE': blit(tex('flame' + (Math.floor(t * 14) % 4)), D * 1.3, ang + Math.PI / 2, false, 1); break;
      case 'WATER': blit(tex('esfera_aura'), D * 1.15, spin * 0.2, false, 1); break;
      case 'GRASS': blit(tex('esfera_folha'), D * 1.15, spin, false, 1); break;
      case 'POISON': blit(tex('esfera_lodo'), D * 1.15, spin, false, 1); break;
      case 'GHOST': case 'DARK': blit(tex('esfera_sombra'), D * 1.1, spin, false, 1); break;
      case 'ELECTRIC': blit(tex('eletro'), D * 1.5, spin * 2, true, 1); break;
      case 'ICE': blit(tex('ice'), D * 1.2, ang + Math.PI / 2 + 0.6, false, 1); break;
      case 'ROCK': case 'GROUND': blit(tex('rock2'), D * 1.1, spin * 1.4, false, 1); break;
      case 'FLYING': blit(tingida('crescente', 0xe8f6ff), D * 1.4, ang, true, 1); break;
      default: blit(tingida('orbe', c1), D * 1.05, spin, false, 1); blit(tingida('orbe', 0xffffff), D * 0.55, 0, true, 0.8);
    }
    ctx.imageSmoothingEnabled = true; blit(tingida('glow', 0xffffff), D * 0.55, 0, true, 0.7);
    ctx.restore();
  },
  // feixe: núcleo branco que pisca, corpo na cor, brilho largo e pulsos que correm
  desenharFeixe(ctx0, f, t) { const ctx = Pix.abrir(ctx0); try { desenharJato(ctx, f, this.geoFeixe(f), t); } finally { Pix.fechar(ctx0, ctx); } },
  _feixe(ctx, f, t) {
    const b = f.feixe; if (!b) return; const G = this.geoFeixe(f); if (G.len < 4) return;
    const g = b.g, rec = FEIXES[g.nome] || [0, faisca(g.t)[0], 0xffffff, 'energia'], dur = g.dur || 1, ent = clamp(b.t / 0.06, 0, 1), sai = clamp((dur - b.t) / 0.14, 0, 1), env = Math.min(ent, sai);
    const w0 = (g.larg || 18) * 1.25 * (0.5 + 0.5 * env), { x0, y0, x1, y1, ang } = G, ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux, len = G.len;
    const col = h => '#' + (h & 0xffffff).toString(16).padStart(6, '0');
    const wave = (s, ph = 0) => 1 + 0.16 * Math.sin(s * 0.09 - t * 34 + ph);
    const camada = (wmul, cor, al, add, off = 0, ph = 0) => {
      ctx.globalAlpha = al * env; ctx.globalCompositeOperation = add ? 'lighter' : 'source-over'; ctx.strokeStyle = col(cor); ctx.lineCap = 'round';
      const passo = 12; for (let s = 0; s < len; s += passo) { const s2 = Math.min(s + passo, len); ctx.lineWidth = Math.max(w0 * wmul * wave(s, ph), 1); ctx.beginPath(); ctx.moveTo(x0 + ux * (s - 0) * 1 + nx * off, y0 + (y1 - y0) * (s / len) + ny * off + (x0 + ux * s - (x0 + (x1 - x0) * (s / len))) * 0); ctx.lineTo(x0 + (x1 - x0) * (s2 / len) + nx * off, y0 + (y1 - y0) * (s2 / len) + ny * off); ctx.stroke(); }
    };
    // reta de verdade entre os dois extremos (ux/uy seguem o ângulo, mas as pontas usam a geometria do jogo)
    const seg = (wmul, cor, al, add, off = 0, ph = 0) => {
      ctx.globalAlpha = al * env; ctx.globalCompositeOperation = add ? 'lighter' : 'source-over'; ctx.strokeStyle = col(cor); ctx.lineCap = 'round';
      const dx = x1 - x0, dy = y1 - y0, L2 = Math.max(hyp(dx, dy), 1), passo = 12;
      for (let s = 0; s < L2; s += passo) { const s2 = Math.min(s + passo, L2); ctx.lineWidth = Math.max(w0 * wmul * wave(s, ph), 1); ctx.beginPath(); ctx.moveTo(x0 + dx * s / L2 + nx * off, y0 + dy * s / L2 + ny * off); ctx.lineTo(x0 + dx * s2 / L2 + nx * off, y0 + dy * s2 / L2 + ny * off); ctx.stroke(); }
    };
    ctx.save();
    // pixel art: corrente grossa de bolas com contorno escuro (borda, corpo, miolo claro), que corre do atacante para a ponta
    { const dx0 = x1 - x0, dy0 = y1 - y0, L0 = Math.max(hyp(dx0, dy0), 1), ex = dx0 / L0, ey = dy0 / L0, r0 = Math.max(w0 * 0.78, 14) * (g.nome === 'Hydro Pump' ? 1.15 : 1), pas = r0 * 0.95, desl = (t * 420) % pas;
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = env;
      const bola = (px, py, r, a) => { ctx.fillStyle = col(rec[0]); ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill(); ctx.fillStyle = col(rec[1]); ctx.beginPath(); ctx.arc(px, py, r * 0.8, 0, TAU); ctx.fill(); ctx.fillStyle = col(rec[2]); ctx.beginPath(); ctx.arc(px - r * 0.12, py - r * 0.18, r * 0.42, 0, TAU); ctx.fill(); };
      const n = Math.ceil(L0 / pas) + 1; for (let i = n; i >= 0; i--) { const sI = i * pas - desl + (i % 2 ? 0 : 0); if (sI < 0 || sI > L0) continue; const u = sI / L0, w = 0.78 + 0.22 * Math.sin(i * 1.9 + t * 14), cresce = 0.7 + 0.3 * u, jx = Math.sin(i * 2.7 + t * 9) * r0 * 0.28;
        bola(x0 + dx0 * u - ey * jx, y0 + dy0 * u + ex * jx, r0 * w * cresce); }
      // corpo contínuo no miolo para não abrir vãos entre as bolas
      ctx.strokeStyle = col(rec[1]); ctx.lineWidth = r0 * 0.9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.strokeStyle = col(rec[2]); ctx.lineWidth = r0 * 0.3; ctx.stroke();
      // ponta: bola grande com estrela de impacto
      bola(x1, y1, r0 * 1.35); }
    // pulsos que correm e extremos brilhantes
    const dx = x1 - x0, dy = y1 - y0, L2 = Math.max(hyp(dx, dy), 1); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = col(rec[2]);
    for (let s = (t * 520) % 70; s < L2; s += 70) { ctx.globalAlpha = 0.85 * env; ctx.beginPath(); ctx.arc(x0 + dx * s / L2, y0 + dy * s / L2, w0 * 0.3, 0, TAU); ctx.fill(); }
    if (g.nome === 'Dragon Pulse') { ctx.fillStyle = col(0x6af0d0); for (let k = 0; k < 2; k++) for (let s = 0; s < L2; s += 11) { const o = Math.sin(s * 0.07 - t * 16 + k * Math.PI) * w0 * 0.75; ctx.globalAlpha = 0.85 * env; ctx.fillRect(x0 + dx * s / L2 + nx * o - 2, y0 + dy * s / L2 + ny * o - 2, 4, 4); } }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = env; ctx.fillStyle = col(0xffffff); for (let q = 0; q < 3; q++) { const aq = (t * 11 + q * 2.1) % TAU; ctx.fillRect(x1 + Math.cos(aq) * w0 * 1.1 - 3, y1 + Math.sin(aq) * w0 * 0.9 - 3, 6, 6); }   // faíscas quadradas na ponta
    ctx.restore();
  }
});

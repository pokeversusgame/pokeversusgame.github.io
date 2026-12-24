// onda.js — v176: onda de choque desenhada à mão. Anel torto, de grossura irregular, sempre igual para a mesma semente (não treme).
// v178: a borda agora é curva (antes eram retas e, de perto, parecia um polígono). Usado por todas as camadas de golpe no lugar das elipses perfeitas de antes.
const TAU = Math.PI * 2, hs = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + 17.3) * 43758.5453; return v - Math.floor(v); };
export function faixaTorta(k, x, y, rx, ry, w, sd = 1, pad = 0) { if (rx <= 1 || ry <= 1 || w <= .3) return; const n = 17, ex = ry / rx, X = [], Y = []; k.beginPath();
  for (const dentro of [0, 1]) { for (let i = 0; i < n; i++) { const a = (i + .5 * hs(i, sd)) / n * TAU, q = 1 + .045 * Math.sin(a * 2 + sd * 5) + .075 * (hs(i + 31, sd) - .5), g = w * (.55 + .9 * hs(i + 63, sd)), s = Math.max(.5, rx * q + (dentro ? -(g + pad) : pad)); X[i] = x + Math.cos(a) * s; Y[i] = y + Math.sin(a) * s * ex; }
    for (let j = 0; j <= n; j++) { const i = (dentro ? n * 2 - j : j) % n, p = (i + (dentro ? n - 1 : 1)) % n, mx = (X[i] + X[p]) / 2, my = (Y[i] + Y[p]) / 2; j ? k.quadraticCurveTo(X[i], Y[i], mx, my) : k.moveTo(mx, my); } k.closePath(); }
  k.fill('evenodd'); }
// três tons: contorno escuro, corpo e um fio claro por dentro
export function ondaTorta(k, x, y, rx, ry, w, cores, sd = 1) { const [esc, cor, claro] = cores; k.fillStyle = esc; faixaTorta(k, x, y, rx, ry, w, sd, 3.4); k.fillStyle = cor; faixaTorta(k, x, y, rx, ry, w, sd, 0); if (claro && w > 5) { k.fillStyle = claro; faixaTorta(k, x, y, rx - w * .3, ry * (1 - w * .3 / rx), w * .36, sd, 0); } }
// mancha macia no chão (antes era um disco chapado)
export function mancha(k, x, y, rx, ry, cor, al) { if (rx < 2 || al < .01) return; const n = parseInt(cor.slice(1), 16), m = a => `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; k.save(); k.translate(x, y); k.scale(1, ry / rx); const g = k.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, m(al)); g.addColorStop(.55, m(al * .6)); g.addColorStop(1, m(0)); k.fillStyle = g; k.beginPath(); k.arc(0, 0, rx, 0, TAU); k.fill(); k.restore(); }

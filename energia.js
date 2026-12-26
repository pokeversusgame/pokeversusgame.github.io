import {LEVE} from './leve.js';
// energia.js — v178: a matéria dos golpes. Cada golpe de tiro tem corpo, cauda e batida calculados ponto a ponto (nada de disco liso com ícone).
// Uma "matéria" é uma conta que diz, para cada ponto (x, y) e instante T, o quanto ele brilha. x cresce para a frente do tiro; 1 = raio da cabeça.
// O resultado vira uma folha de quadros pronta (feita uma vez, aos poucos, enquanto a luta abre) e depois é só colar na tela: custa quase nada por quadro.
// Só desenho: posição, direção, dano e tempo continuam no motor.js.
const TAU = Math.PI * 2, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, hyp = Math.hypot, atan = Math.atan2, sqrt = Math.sqrt, exp = Math.exp, pow = Math.pow, floor = Math.floor;
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mix = (a, b, u) => a + (b - a) * u;
const hs = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7 + 17.3) * 43758.5453; return v - floor(v); };

// ---------------------------------------------------------------- ruído que se repete sem emenda (256 x 256): a base de chama, fumaça, água e pedra
const NT = 256; let R1 = null;
function ruido() {
  R1 = new Float32Array(NT * NT); let lo = 9, hi = -9;
  for (let o = 0, cel = 6, amp = 1; o < 5; o++, cel *= 2, amp *= .52) { const g = new Float32Array(cel * cel); for (let i = 0; i < g.length; i++) g[i] = hs(i * 1.37 + o * 91.7, o * 7.1 + i * .031);
    for (let y = 0; y < NT; y++) { const fy = y / NT * cel, y0 = floor(fy), v = fy - y0, vv = v * v * (3 - 2 * v), a = y0 * cel, b = ((y0 + 1) % cel) * cel; for (let x = 0; x < NT; x++) { const fx = x / NT * cel, x0 = floor(fx), u = fx - x0, uu = u * u * (3 - 2 * u), x1 = (x0 + 1) % cel; R1[y * NT + x] += amp * mix(mix(g[a + x0], g[a + x1], uu), mix(g[b + x0], g[b + x1], uu), vv); } } }
  for (const v of R1) { if (v < lo) lo = v; if (v > hi) hi = v; } const k = 1 / (hi - lo); for (let i = 0; i < R1.length; i++) R1[i] = cl(((R1[i] - lo) * k - .5) * 1.35 + .5);
}
// u e v em voltas: 1 volta = o desenho inteiro; somar um número inteiro devolve o mesmo valor (é o que fecha o ciclo da animação)
function nz(u, v) { u = (u - floor(u)) * NT; v = (v - floor(v)) * NT; const x = u | 0, y = v | 0, a = u - x, b = v - y, x1 = (x + 1) & 255, y0 = y * NT, y1 = ((y + 1) & 255) * NT; const p = R1[y0 + x], q = R1[y1 + x]; return (p + (R1[y0 + x1] - p) * a) * (1 - b) + (q + (R1[y1 + x1] - q) * a) * b; }
const na = (a, k, t = 0, o = 0) => nz(cos(a) * k + t, sin(a) * k + o);                        // ruído em volta de um círculo: sem emenda e sem lados iguais
const crista = (u, v) => 1 - abs(nz(u, v) - .5) * 2;                                        // linhas finas e claras (raio, reflexo na água, rachadura)

// ---------------------------------------------------------------- saída de cada ponto: V = lugar na paleta (0 contorno, 1 miolo), A = quanto cobre, B = branco somado
let V = 0, A = 0, B = 0;
const larg = (x, L, p) => x > 0 ? sqrt(max(0, 1 - x * x)) : pow(max(0, 1 + x / L), p);      // meia largura do cometa: cabeça redonda, cauda que afina
const sai = (v, a = A) => { V = v; A = a; };
// cauda de energia: devolve o brilho; tr = o quanto a turbulência rasga a ponta
function cauda(x, y, T, L, p, tr, fx = .13, fy = .2) { const k = cl(-x / L), w = larg(x, L, p); if (x <= 0 && w <= .02 || x > 1.2) return -1; const y2 = y + (nz(x * .09 + T, .37) - .5) * 1.7 * k; return 1 - (x > 0 ? hyp(x, y) : abs(y2) / w) - (nz(x * fx + T * 2, y * fy + .1) - .3) * tr * (.35 + 1.5 * k); }
// fitas que se enrolam em volta do caminho (energia de planta, fada, mente e aura)
function fitas(x, y, T, n, L, amp, fino) { if (x > .5) return 0; const k = cl((-x + .5) / L); if (k >= 1) return 0; let s = 0; for (let i = 0; i < n; i++) { const a = x * 1.9 + T * TAU + i / n * TAU, yc = sin(a) * amp * (1 - k * .75), z = cos(a) * .5 + .5, d = abs(y - yc) / (fino * (.45 + .75 * z) * (1 - k * .8)); s = max(s, exp(-d * d) * (.45 + .55 * z)); } return s * (1 - k * k) * ss(.5, -.15, x); }
const bola3 = (x, y, r = 1) => { const q = 1 - (x * x + y * y) / (r * r); return q > 0 ? sqrt(q) : 0; };   // altura da esfera (0 na borda, 1 no meio)

const MAT = {
  // língua de fogo com miolo branco: a cauda rasga em labaredas
  fogo(x, y, T) { const d = hyp(x, y), a = atan(y, x), c = cauda(x, y, T, 4.3, .6, .86), v = c * .88 + .6 * exp(-d * d * 1.5) + (x > -.4 ? (na(a, .22, T, .3) - .5) * .5 * ss(.3, 1, d) * ss(-.4, .3, x) : 0) + ss(.7, .92, crista(x * .12 + T * 2, y * .2)) * .12; sai(v, ss(-.02, .1, v)); B = ss(.98, 1.3, v) * .5; },
  // sol: coroa de labaredas pontudas em volta de um miolo que cega
  sol(x, y, T) { const d = hyp(x, y), a = atan(y, x), pt = i => pow(abs(sin(a * 5.5 + T * PI * (i ? -1 : 1) + i)), 1.6), R = 1.02 + .5 * pt(0), R2 = .86 + .42 * pt(1), t = x < 0 ? cauda(x, y, T, 4, .7, .95) * .62 : -1, v = max(1 - d / R - (nz(a * .32 + T, d * .3 - T) - .5) * .22, (1 - d / R2) * 1.5, t); const m = v * 1.05 + .75 * exp(-d * d * 3.2); sai(m, ss(-.01, .07, m)); B = exp(-d * d * 4) * .8; },
  // estrela de fogo de cinco braços (Fire Blast)
  fogo5(x, y, T) { const d = hyp(x, y), a = atan(y, x) + sin(T * TAU) * .12, q = pow(abs(cos(a * 2.5)), .8), R = .5 + 1.05 * q, n = nz(a * .48 + .5, d * .42 - T * 2), t = x < -.2 ? cauda(x, y, T, 4.2, .9, 1.05) * .7 : -1, v = max(1 - d / R - (n - .42) * .62 * ss(.2, 1, d), t) + .55 * exp(-d * d * 3); sai(v, ss(-.01, .09, v)); B = exp(-d * d * 7) * .6; },
  // água: esfera de vidro com reflexo, borda de espuma e gotas que se soltam da cauda
  agua(x, y, T) { const d = hyp(x, y), a = atan(y, x), R = .98 + (na(a, .25, T, .2) - .5) * .24, h = bola3(x, y, R), t = cauda(x, y, T, 4.4, .72, .95, .2, .3); let v = -1; A = 0; B = 0;
    if (t > 0) { v = .3 + t * .55 + ss(.62, .9, crista(x * .2 + T * 2, y * .4)) * .4; if (t < .16) v = .86; A = ss(0, .06, t); }
    if (h > 0) { const c = ss(.7, .95, crista(x * .2 + T, y * .22 + .3)), e = ss(.36, .05, h); const m = .3 + .3 * h * (.6 - y * .5) + c * .28 + e * .5; v = mix(v < 0 ? m : v, m, ss(0, .2, h)); A = max(A, ss(0, .16, h)); B = ss(.24, .1, hyp(x - .1 + .36, (y + .44) * 1.5)) * .95 + ss(.12, .04, hyp(x - .42, y - .42)) * .5; }
    V = v; },
  // eletricidade: miolo branco, coroa trêmula e fios quebrados que se abrem para trás
  raio(x, y, T) { const d = hyp(x, y), a = atan(y, x), q = floor(T * 6 + .01), jag = (u, i) => { const k = floor(u), g = u - k; return mix(hs(k, i + q * 1.7), hs(k + 1, i + q * 1.7), g) - .5; }; let v = 1.35 * exp(-d * d * 2.6) + .5 * exp(-pow(d - .74, 2) * 26) * (.3 + na(a, .3, q * .17)), f = 0;
    for (let i = 0; i < 6; i++) { const b = (i + hs(i, q)) / 6 * TAU, cb = cos(b), sb = sin(b), u = x * cb + y * sb, w = -x * sb + y * cb, l = 1.1 + .55 * hs(i, q + 3); if (u > .3 && u < l) f = max(f, (1 - abs(w - jag(u * 4.5 + i * 7, i) * .5 * ss(.3, .7, u)) / (.12 * (1.2 - u / l))) * (1.15 - u / l * .5)); }
    if (x < .2) for (let i = 0; i < 5; i++) { const g = i > 2, l = g ? 3.1 : 4.4, k = cl(-x / l), yc = (g ? (i - 3.5) * 1.1 : (i - 1) * .34) * (1 - k * .25) + jag(x * (g ? 2.6 : 1.7) + i * 9, i) * (.45 + 1.1 * k) * ss(.2, -.8, x); f = max(f, (1 - abs(y - yc) / ((g ? .07 : .15) * (1.05 - k))) * (1.15 - k * .75)); }
    const g = .34 * exp(-d * d * .8); v = max(v, f > 0 ? .3 + f * .8 : 0); sai(v > g ? v : g + .12, max(ss(.1, .26, v), g * 1.1)); B = ss(.85, 1.2, v) * .6; },
  // energia viva: esfera de luz com veios que giram e fitas que se enrolam atrás
  planta(x, y, T) { const d = hyp(x, y), a = atan(y, x), h = bola3(x, y), f = fitas(x, y, T, 3, 4.6, .92, .2), t = cauda(x, y, T, 3.4, .8, .7) * .55; let v = -1; A = 0;
    if (t > 0) { v = .28 + t * .7; A = ss(0, .16, t) * .8; } if (f > .12) { v = max(v, .42 + f * .62); A = max(A, ss(.12, .4, f)); }
    if (h > 0) { const e = ss(.62, .9, crista(a * .159 * 2 + d * .5 - T, d * .3)); v = .38 + .72 * exp(-d * d * 2.4) + e * .3 * (1 - d * .5) + ss(.4, .06, h) * .3; A = 1 - ss(.12, 0, h); }
    V = v; B = exp(-d * d * 5) * .75; },
  // esfera de aura: miolo claro, anel escuro e labaredas que correm em volta
  aura(x, y, T) { const d = hyp(x, y), a = atan(y, x), fl = 1.36 + (na(a, .3, T, d * .1) - .5) * 1.05, t = cauda(x, y, T, 4, .72, .9), f = fitas(x, y, T, 2, 4.4, 1.05, .15); let v = max((1 - d / fl) * 1.25, t * .8), al = ss(0, .1, v);
    if (f > .15) { v = max(v, .55 + f * .5); al = max(al, ss(.15, .4, f)); }
    if (d < .82) { const e = ss(.55, .85, crista(a * .159 - T + d * .45, d * .22 + .4)); v = mix(1.05 - d * .62 + e * .22, v, ss(.72, .82, d)); if (d > .6) v -= .3 * ss(.6, .68, d) * ss(.82, .74, d); al = 1; } sai(v, al); B = exp(-d * d * 4.5) * .8; },
  // sombra: bola quase preta, borda acesa, redemoinho por dentro e fumaça que fica para trás
  sombra(x, y, T) { const d = hyp(x, y), a = atan(y, x), t = cauda(x, y, T, 4.5, .66, .95, .1, .16), h = bola3(x, y, 1.02); let v = -1; A = 0; B = 0;
    if (t > 0) { v = .06 + t * .62 + ss(.72, .92, crista(x * .1 + T, y * .2)) * .3; A = ss(0, .22, t) * .95; }
    const fl = 1.3 + (na(a, .28, T, .5) - .5) * 1.0, o = 1 - d / fl; if (o > 0 && o * 1.2 > v) { v = max(v, .2 + o * 1.5); A = max(A, ss(0, .12, o)); }
    if (h > 0) { const e = ss(.6, .92, crista(a * .159 + d * .55 - T, d * .2)), m = .04 + e * .5 * ss(.05, .5, d) + ss(.5, .08, h) * .95; v = mix(v, m, ss(0, .12, h)); A = 1; B = ss(.13, .05, hyp(x - .28 + .1, y + .42)) * .5; } V = v; },
  // cristal de gelo: lança lapidada, faces claras e escuras, névoa e lascas atrás
  gelo(x, y, T) { const px = x * .62 + .05, py = y, R = (px > 0 ? 1 - px * .98 : 1 + px * .62) * .78; let v = -1; A = 0; B = 0; const t = cauda(x, y, T, 4.4, .8, 1.15, .24, .34); if (t > 0) { v = .55 + t * .4; A = ss(0, .3, t) * .8; }
    const e = 1 - abs(py) / max(.01, R); if (R > 0 && e > 0 && px > -1.15) { const f = py < -R * .28 ? 3 : py < R * .2 ? 2 : 1, q = floor(px * 2.6 + f * .37 + 9), br = [.2, .34, .62, .8][f] + (hs(q, f) - .5) * .26; v = br + ss(.12, .02, e) * -.35; const li = min(abs(py + R * .28), abs(py - R * .2)); v += ss(.07, .01, li) * .5; A = 1; B = ss(.1, .02, abs(px - .15 - T * 1.2 + .3 + py * .5)) * .55 * (T < .7 ? 1 : 0); } V = v; },
  // pedra: relevo de verdade com luz de cima, rachaduras e poeira grossa
  rocha(x, y, T) { const a0 = T * TAU, c = cos(a0), s = sin(a0), u = x * c + y * s, w = -x * s + y * c, a = atan(w, u), d = hyp(x, y), R = .92 + (nz(a * .159, .6) - .5) * .62; let v = -1; A = 0; B = 0; const t = cauda(x, y, T, 3.8, .62, 1.0, .16, .24);
    if (t > 0) { v = .42 + t * .42 + (nz(x * .15 + T, y * .2 - .06) - nz(x * .15 + T, y * .2 + .06)) * .9; A = ss(0, .3, t) * .85; }
    if (d < R) { const e = .035, g = (p, q) => nz(p * .17 + .2, q * .17 + .4) * .9 + bola3(p, q, R) * .75, h0 = g(u, w), nx = h0 - g(u + e * 4, w), ny = h0 - g(u, w + e * 4), lx = nx * c - ny * s, ly = nx * s + ny * c, l = .5 - (lx * -.35 + ly * -1) * -1.9; v = cl(.16 + l * .62 - y * .16) - ss(.9, .97, crista(u * .1 + .7, w * .1)) * .45; if (R - d < .09) v = .04; A = 1; } V = v; },
  // lodo: massa grossa e brilhante que ondula, com bolhas e pingos
  lodo(x, y, T) { let f = 0, gx = 0, gy = 0; const M = (cx, cy, r) => { const dx = x - cx, dy = y - cy, q = dx * dx + dy * dy + .02, w = r * r / q; f += w; gx += w * dx / q; gy += w * dy / q; };
    M(sin(T * TAU) * .08, cos(T * TAU) * .06, .74); M(-.5 + sin(T * TAU + 1) * .14, .4 * cos(T * TAU), .4); for (let i = 0; i < 7; i++) { const u = (T + i / 7) % 1; M(-.6 - u * 3.6, sin(i * 2.4) * (.42 + u * .3) + u * u * .35, .36 * (1 - u) + .04); }
    A = ss(.86, .98, f); if (A <= 0) { V = 0; B = 0; return; } const l = hyp(gx, gy) + .3, nx = gx / l, ny = gy / l, e = ss(1.9, .95, f), b = ss(.7, .9, crista(x * .15 + T, y * .2 + .2)); let v = .44 + ny * -.3 * e - e * .2 + b * .14; if (f < 1.14) v = .05;
    for (let i = 0; i < 4; i++) { const u = (T * 2 + hs(i, 2)) % 1, r = .12 + .1 * hs(i, 4), q = hyp(x + .2 - (hs(i, 6) - .5) * 1.1, y + .1 - (hs(i, 7) - .5) * .9); if (q < r && u < .8) v += q > r * .68 ? .28 : -.1; } V = v; B = ss(.2, .08, hyp((x + .22) * .8, (y + .42) * 1.7)) * .85; },
  // mente: globo lapidado e meio transparente, com anéis que correm para fora
  psi(x, y, T) { const d = hyp(x, y), a = atan(y, x) + PI, n = 8, s = TAU / n, b = ((a + T * s) % s) - s / 2, po = d * cos(b) / .98, f = fitas(x, y, T, 2, 4.6, 1.1, .16), t = cauda(x, y, T, 3.6, .85, .6) * .6; let v = -1; A = 0; B = 0;
    if (t > 0) { v = .3 + t * .6; A = ss(0, .25, t) * .7; } if (f > .12) { v = max(v, .5 + f * .55); A = max(A, ss(.12, .4, f)); }
    const an = ss(.13, .02, abs(d - 1.1 - T * .5)) * (1 - T); if (an > .1) { v = max(v, .8); A = max(A, an * .8); }
    if (po < 1) { const k = floor((a + T * s) / s), b2 = ((a + T * s + s / 2) % s) - s / 2, p2 = d * cos(b2) / .6, me = p2 < 1, li = me ? 1 - p2 : min(abs(abs(b) - s / 2) * d, (p2 - 1) * .6), lum = .5 + .5 * cos(a - T * s + 2.2); v = me ? .62 + (1 - d) * .4 + ss(.72, .93, crista(x * .18 + T, y * .18 + .2)) * .25 : .22 + lum * .42 + (hs(k, 3) - .5) * .16; v += ss(.05, .012, li) * .34 + ss(.9, .985, po) * .4; A = .95; B = exp(-d * d * 9) * .7 + ss(.13, .04, hyp(x + .3, (y + .34) * 1.5)) * .6; } V = v; },
  // lua cheia com crateras, luz de um lado e halo
  lua(x, y, T) { const d = hyp(x, y), h = bola3(x, y), f = fitas(x, y, T, 3, 4.6, 1, .17), t = cauda(x, y, T, 3.6, .8, .7) * .6; let v = -1; A = 0; B = 0; if (t > 0) { v = .35 + t * .7; A = ss(0, .2, t) * .75; } if (f > .12) { v = max(v, .55 + f * .5); A = max(A, ss(.12, .4, f)); }
    const o = exp(-pow(max(0, d - 1), 2) * 16); if (o > .1 && d > 1) { v = max(v, .55 + o * .4); A = max(A, o * .85); }
    if (h > 0) { let m = .62 + h * .3 - (x * .5 + y * .75) * .34 + (nz(x * .16 + .3, y * .16 + .1) - .5) * .42; for (let i = 0; i < 7; i++) { const cx = (hs(i, 1) - .5) * 1.4, cy = (hs(i, 2) - .5) * 1.4, r = .09 + .17 * hs(i, 3), q = hyp(x - cx, y - cy) / r; if (q < 1.3) { const s = ((x - cx) * .55 + (y - cy) * .83) / r; m += q < 1 ? s * .2 * ss(1, .75, q) - .1 * ss(1, .8, q) : -s * .1; } } v = m; A = ss(0, .1, h); B = ss(.7, 0, hyp(x + .4, y + .45)) * .3; } V = v; },
  // metal polido: faixas de reflexo, brilho duro e fagulhas
  metal(x, y, T) { const h = bola3(x, y), d = hyp(x, y); let v = -1; A = 0; B = 0; const t = 1 - abs(y) / max(.01, larg(x, 4.4, .9)), g = nz(y * .55 + .2, x * .03 + T); if (x < .3 && t > 0 && g > .5) { v = .5 + (g - .5) * 1.8; A = ss(.5, .62, g) * ss(0, .3, t) * (1 + (x - .3) / 4.8); }
    if (h > 0) { const ry = y + x * .25, r = ry * (1 + .5 * (1 - h)), on = (nz(x * .14 + T, .3) - .5) * .28; v = r < on ? mix(.98, .52, ss(-1.1, 0, r - on)) : mix(.14, .74, ss(0, .95, r - on)); v += ss(.09, .02, abs(r - on + .1)) * .3; if (h < .2) v = .05; A = ss(0, .1, h); B = ss(.24, .06, hyp(x + .34, (y + .42) * 1.4)) * .95 + ss(.07, .02, hyp(x - .4, y - .5)) * .7; }
    const q = floor(T * 6), st = (cx, cy, r) => { const p = abs(x - cx), z = abs(y - cy); return max(0, 1 - (p + z) / r - min(p, z) * 5 / r); }, e = max(st(hs(q, 1) * 1.2 - .6, hs(q, 2) * 1.2 - .6, .6), st(-1 - hs(q, 3) * 2, hs(q, 4) - .5, .45)); if (e > .02) { v = max(v, .8 + e * .4); A = max(A, ss(.02, .3, e)); B = max(B, e); } V = v; },
  // vento: riscos brancos que se dobram em volta de um miolo de ar
  vento(x, y, T) { const d = hyp(x, y), a = atan(y, x), w = larg(x, 4.4, .55) * 1.1, e = 1 - abs(y) / max(.01, w), s = nz(x * .035 + T, y * .62 + sin(x * .8 + T * TAU) * .07), r = d < 1.15 ? nz(a * .159 * 2 - T * 2 + d * .4, d * .55) : 0; let v = -1; A = 0; B = 0; if (e > 0) { const q = max(ss(.52, .74, s) * ss(0, .3, e), r * ss(1.15, .8, d) * 1.1); v = .34 + q * .75; A = q * .95 + .16 * ss(0, .4, e); } V = v; B = ss(.8, 1.1, v) * .4; },
  // luz pura: miolo branco, raios que giram e riscos atrás
  luz(x, y, T) { const d = hyp(x, y), a = atan(y, x), r = (pow(abs(cos(a * 4 + T * PI)), 14) * .9 + pow(abs(cos(a * 2 - T * PI)), 30) * 1.1) * ss(1.65, .9, d), t = cauda(x, y, T, 4, .85, .8), v = max(1.35 * exp(-d * d * 1.9), r * exp(-d * 1.15), t * .85); sai(v, ss(.05, .3, v)); B = exp(-d * d * 3) * .9; },
  // anel visto de lado, com a borda rasgada (pulsos)
  anel(x, y, T) { const ex = x / .36, d = hyp(ex, y / 1.25), a = atan(y / 1.25, ex), n = nz(a * .318 + T, .3), w = .15 + .2 * n + (ex > 0 ? .07 : 0), v0 = 1 - abs(d - 1) / w, i = d < 1 ? ss(.2, 1, d) * .3 : 0, t = x < 0 ? (1 - abs(d - 1.0) / .5) * nz(y * .5, x * .1 + T) * .9 * ss(-2.4, -.2, x) : 0; let v = v0 > 0 ? .25 + v0 * .85 : -1; A = ss(0, .22, v0); if (i > A) { v = max(v, .42 + n * .2); A = max(A, i); } const s = x < 0 && x > -2.6 ? ss(.58, .75, nz(y * .7 + .3, x * .04 + T)) * ss(1.2, .7, abs(y)) * (1 + x / 2.6) : 0; if (s > A) { v = .62; A = s * .7; } V = v; B = v0 > .7 ? .4 : 0; },
  // nuvem com volume: a luz vem de cima e a sombra fica embaixo
  nuvem(x, y, T) { let f = 0; const M = (cx, cy, r) => { const q = hyp(x - cx, y - cy) / r; if (q < 1) f = max(f, 1 - q * q); }; M(0, 0, .9); M(-.6, -.2, .68); M(-.7, .32, .55); M(.3, .42, .5); M(.42, -.32, .5); M(.68, .06, .42); M(-.1, -.6, .46); for (let i = 0; i < 4; i++) { const u = (T + i / 4) % 1; M(-1 - u * 2.8, (hs(i, 3) - .5) * 1.1, .62 * (1 - u * .85)); }
    if (f <= 0) { V = A = B = 0; return; } const n = nz(x * .16 + T, y * .2), n2 = nz(x * .16 + T, y * .2 - .035); f -= Math.max(0, n - .3) * .6; const v = .42 + f * .28 + (n - n2) * 2.2 - y * .24; sai(f < .12 ? .16 : v, ss(0, .14, f) * .94); B = 0; },
  // funil de vento: faixas que dão a volta, a da frente mais clara que a de trás
  tornado(x, y, T) { const h = cl((y + 1.75) / 3.4), cxd = z => sin(z * 4.4 + T * TAU) * .16 * (1.15 - z), rd = z => (.24 + 1.05 * pow(1 - z, 1.35)) * (1 + .1 * sin(z * 11 - T * TAU)); let v = -1; A = 0; B = 0; const r = rd(h), q = (x - cxd(h)) / r, tb = hyp((x - cxd(.06)) / rd(.06), (y + 1.55) / .36);
    if (abs(q) < 1 && y > -1.55 && y < 1.62) { const a = Math.asin(q) / TAU, s = nz(a + T * 2 + h * 1.1, h * .5 + a * .25), n = nz(a * 2 + T * 3 + h * 2, h * 1.4), li = ss(.5, .72, s * .7 + n * .34); v = .3 + li * .72 - abs(q) * .1; A = (.4 + .6 * li) * ss(1, .82, abs(q)); if (abs(q) > .9) v = .3; B = ss(.8, 1, li) * .35; }
    if (tb < 1) { const a = atan((y + 1.55) / .36, x - cxd(.06)) / TAU, s = nz(a * 1 - T * 2 + tb * .5, tb * .4); if (y < -1.55 || tb < .8) { v = .16 + ss(.42, .7, s) * .7 + ss(.75, 1, tb) * .35; A = .55 + .45 * ss(.7, 1, tb); if (tb > .93) { v = .9; A = 1 - ss(.97, 1, tb); } } }
    const pz = 1 - hyp(x / 1.5, (y - 1.55) / .34); if (pz > 0 && y > 1.2) { const n = nz(x * .16 + T * 2, y * .5), e = ss(.12, .5, pz * n * 2.2) * .8; if (e > A) { v = .4 + n * .45; A = e; } } V = v; },
  // lâmina de energia em meia-lua, com o fio na frente
  lamina(x, y, T) { const d = hyp(x + .75, y * .82), R = 1.62, a = abs(atan(y * .82, x + .75)), w = .52 * pow(max(0, 1 - a / 1.25), .7); let v = -1; A = 0; B = 0; if (w > 0) { const u = (R - d) / w; if (u > -.06 && u < 1) { v = 1.12 - u * .85 + (nz(d * .3 + T, a * .4) - .5) * .22; A = ss(1, .8, u); if (u < .03) v = .3; B = ss(.28, .08, u) * .6; } }
    if (d < R - w * .9 && x > -4) { const s = nz(y * .6 + .4, x * .03 + T), e = ss(1.35, .5, abs(y)) * ss(-3.8, .2, x); const q = ss(.55, .74, s) * e; if (q > A) { v = .5 + q * .35; A = q * .85; } } V = v; },
  // estrela lapidada, com metade de cada ponta na luz
  estrela(x, y, T) { const a = atan(y, x) + PI + .3, s = TAU / 5, b = ((a % s) + s) % s - s / 2, d = hyp(x, y), u = d * cos(b), w = abs(d * sin(b)), R = 1.25, e = 1 - (u + w * 2.1) / R, e2 = e, t = cauda(x, y, T, 3.6, .9, .9); let v = -1; A = 0; B = 0; if (t > 0) { v = .45 + t * .5; A = ss(0, .3, t) * .75; } if (e2 > 0) { v = (b > 0 ? .9 : .58) + ss(.3, .8, e2) * .16; if (e2 < .09) v = .1; A = ss(0, .03, e2); B = exp(-d * d * 6) * .5; } V = v; },
  // redemoinho visto de frente: braços que giram para dentro
  vortice(x, y, T) { const d = hyp(x, y), a = atan(y, x), R = 1.24 + (na(a, .3, T, .2) - .5) * .5, lg = Math.log(d + .06), q = ((a / TAU * 2 + lg * .62 - T * 2) % 1 + 1) % 1, q2 = ((a / TAU * 5 + lg * 1.4 - T * 3) % 1 + 1) % 1, n = nz(a * .159 * 2 + lg * .5 - T * 2, lg * .4), s = ss(.5, 1, 1 - abs(q * 2 - 1)) * (.6 + .7 * n), s2 = ss(.7, 1, 1 - abs(q2 * 2 - 1)) * .55 * ss(.2, .6, d), e = 1 - d / R, f = fitas(x, y, T, 2, 4.4, 1.05, .15), t = cauda(x, y, T, 3.8, .8, .9) * .55; let v = -1; A = 0; B = 0; if (t > 0) { v = .25 + t * .6; A = ss(0, .25, t) * .75; } if (f > .15) { v = max(v, .5 + f * .4); A = max(A, ss(.15, .45, f) * .9); }
    if (e > 0) { const g = 1.25 * exp(-d * d * 7); v = .1 + max(s, s2) * .85 + g * .7 + ss(.1, .02, e) * .2; A = max(A, ss(0, .16, e) * (.62 + .38 * max(s, s2, g))); B = exp(-d * d * 16) * .9 + ss(1, 1.25, s) * .4; } V = v; },
  // buraco escuro com a borda acesa
  portal(x, y, T) { const d = hyp(x, y), a = atan(y, x), n = nz(a * .318 + T, d * .3 - T), R = 1.05 + (n - .5) * .4, e = 1 - d / (R * 1.25), q = ((a / TAU * 2 + d * 1.4 + T) % 1 + 1) % 1, t = cauda(x, y, T, 4, .8, 1); let v = -1; A = 0; B = 0; if (t > 0) { v = .1 + t * .5; A = ss(0, .3, t) * .85; } if (e > 0) { v = d < R * .72 ? .02 + ss(.35, 0, abs(q - .5)) * .22 * d : .35 + ss(.3, 0, abs(d - R * .92)) * .75; A = ss(0, .14, e); } V = v; },
};

// ---------------------------------------------------------------- JATOS: faixa contínua. x corre pelo jato e se repete a cada LP; y de -1 a 1 é a largura
const LP = 6, lin = (u, n, i) => { const k = floor(u), g = u - k, m = z => ((z % n) + n) % n; return mix(hs(m(k), i), hs(m(k + 1), i), g) - .5; };
const JATO = {
  fogo(x, y, T) { const l = y > 0 ? .5 : 0, b = nz(x / LP * 2, l + T), b2 = nz(x / LP * 5 + l, y * .3 + T), w = .98 + (b - .5) * 1.0 + (b2 - .5) * .45, e = 1 - abs(y) / w, n = nz(x / LP * 3, y * .26 + T), v = e * 1.12 + .3 * exp(-y * y * 6) - (n - .4) * .62 * ss(.1, .5, abs(y)); sai(v, ss(-.02, .09, v) * ss(-.02, .05, e)); B = ss(.95, 1.35, v) * .55; },
  agua(x, y, T) { const w = .9 + (nz(x / LP * 3, (y > 0 ? .5 : 0) + T) - .5) * .42, e = 1 - abs(y) / w; if (e <= 0) { V = A = B = 0; const g = nz(x / LP * 6, y * .5 + T * 1), h = ss(1.35, .95, abs(y)); if (g > .7) { V = .8; A = ss(.7, .76, g) * h; } return; } const r = ss(.7, .95, crista(x / LP, y * .3 + T)), r2 = ss(.8, .96, crista(x / LP * 2 + .3, y * .55 - T)), f = ss(.58, .7, nz(x / LP * 5, y * .5 + T)) * ss(.55, .1, e); V = .3 + .34 * sqrt(e) * (1 - y * .45) + r * .3 + r2 * .22; V = mix(V, .93, max(f, ss(.16, .05, e))); A = ss(0, .07, e); B = exp(-pow(y + .34, 2) * 60) * .75 * (.6 + .4 * r) + exp(-y * y * 9) * .18; },
  gelo(x, y, T) { const n = nz(x / LP * 2, y * .4 + T), e = 1 - abs(y) / (1.05 + (n - .5) * .7), k = exp(-y * y * 5.5); let v = .52 + k * .62 + (n - .5) * .3; A = ss(0, .4, e) * .9; V = v; B = exp(-y * y * 16) * .75; for (let i = 0; i < 9; i++) { const cx = (i + .5) / 9 * LP, cy = ((i * .618 + .2) % 1 - .5) * 1.8, a = (hs(i, 2) - .5) * .9, c = cos(a), s = sin(a); let dx = x - cx; dx -= Math.round(dx / LP) * LP; const u = dx * c + (y - cy) * s, w = -dx * s + (y - cy) * c, l = .5 + .3 * hs(i, 3), q = 1 - abs(u) / l - abs(w) / (l * .3); if (q > 0) { V = q < .16 ? .1 : w < 0 ? .97 : .42 + .16 * hs(i, 4); A = 1; B = 0; } } },
  espiral(x, y, T) { const k = exp(-y * y * 22); let v = 1.3 * k, a = ss(.1, .45, v), z0 = -9; const n = nz(x / LP * 2, y * .4 + T), g = (1 - abs(y) / 1.05) * (.35 + n * .5); if (g > 0 && a < .55) { v = max(v, .22 + n * .3); a = max(a, ss(0, .35, g) * .62); } for (let i = 0; i < 3; i++) { const q = i < 2 ? x / LP * TAU * 2 + i * PI - T * TAU : x / LP * TAU + 1 + T * TAU, yc = sin(q) * (i < 2 ? .84 + (n - .5) * .3 : .5), z = cos(q), w = (i < 2 ? .15 : .07) + .1 * (z * .5 + .5), d = abs(y - yc) / w / sqrt(1 + pow(cos(q) * .84 * TAU * 2 / LP, 2)) * 1.35; if (d < 1 && (z > 0 || k < .35) && z > z0) { z0 = z; v = z > 0 ? .62 + (1 - d) * .5 : .3 + (1 - d) * .3; if (d > .8) v = .1; a = 1; } } V = v; A = a; B = k * .8; },
  luz(x, y, T) { const n = nz(x / LP, y * .7 + T), n2 = nz(x / LP * 4, (y > 0 ? .5 : 0) + T), e = 1 - abs(y) / (.94 + (n2 - .5) * .3), r = ss(.62, .9, crista(x / LP, y * .8 + T)); const v = 1.3 * exp(-y * y * 3.3) + (n - .5) * .5 + r * .4 * abs(y) - .02; sai(e < .07 ? .1 : v, ss(0, .08, e)); B = exp(-y * y * 9) * .85; },
  raio(x, y, T) { const q = floor(T * 6 + .01); let v = 0; for (let i = 0; i < 5; i++) { const g = i > 2, yc = (g ? (i - 3.5) * 1.05 : (i - 1) * .22) + lin(x * (g ? 2.5 : 1.5), g ? 15 : 9, i + q * 3) * (g ? 1.0 : 1.35), w = g ? .07 : i === 1 ? .2 : .12; v = max(v, (1 - abs(y - yc) / w) * (g ? .9 : 1.25)); } const g = .42 * exp(-y * y * 2.6); sai(v > 0 ? .34 + v * .8 : .5, max(ss(0, .3, v), g)); B = ss(.7, 1.1, v) * .7; },
  // muro de fogo: base quente e línguas que sobem
  labareda(x, y, T) { const H = (1 - (y + .62) / 1.62), n = nz(x / LP * 2, T), n2 = nz(x / LP * 5, H * .35 - T * 1), z = .55 + .95 * n + (n2 - .5) * .9, e = 1 - H / z; if (y > 1) { V = A = B = 0; return; } const v = e * 1.15 - (nz(x / LP * 4, H * .4 - T * 2) - .4) * .55; sai(v, ss(-.02, .08, v) * ss(1, .8, y)); B = ss(1, 1.3, v) * .5; },
  // onda do mar em pé: crista de espuma que se dobra, corpo de água com reflexos
  mar(x, y, T) { const n = nz(x / LP * 2, T), topo = -.62 + (n - .5) * .75 + sin(x / LP * TAU * 3 + T * TAU) * .1, d = y - topo; if (d < 0) { const g = nz(x / LP * 7, y * .6 + T); V = .95; A = ss(.66, .74, g) * ss(-.5, -.05, d); B = 0; return; } const r = ss(.66, .92, crista(x / LP * 2, y * .45 - T)), f = ss(.36, .12, d - nz(x / LP * 6, T * 2 + y * .3) * .2); V = mix(.62 - d * .26 + r * .34, .97, f); A = ss(1.02, .62, y); B = f * .35 + ss(.1, .02, abs(d - .52 - (n - .5) * .3)) * .4; },
  bolhas(x, y, T) { V = .55; A = .14 * ss(1.1, .2, abs(y)); B = 0; for (let i = 0; i < 26; i++) { const cx = (i / 26 * LP + hs(i, 5) * .3) % LP, r = .14 + .3 * pow((i * .382 + .13) % 1, 1.7), cy = ((i * .618 + .1) % 1 - .5) * 2.3 * (1 - r * .5) + sin(T * TAU + i) * .06; let dx = x - cx; dx -= Math.round(dx / LP) * LP; const d = hyp(dx, y - cy) / r; if (d < 1) { const h = sqrt(1 - d * d); V = .34 + .34 * d * d + ss(.8, .95, d) * .35 - (y - cy) / r * .12; A = .62 + .38 * ss(.55, .9, d); if (d > .95) V = .2; B = ss(.3, .12, hyp((dx + r * .34) / r, (y - cy + r * .38) / r)) + ss(.16, .05, hyp((dx - r * .4) / r, (y - cy - r * .4) / r)) * .6; } } },
};

// ---------------------------------------------------------------- BATIDAS: cada família estoura do seu jeito. u = idade de 0 a 1; 1 = raio cheio
const cresce = u => 1 - pow(1 - u, 3.2);
const EXP = {
  // bola de fogo que incha, abre buracos e vira fumaça
  fogo(x, y, u) { const d = hyp(x, y), a = atan(y, x), R = .3 + .68 * cresce(u), n = na(a, .24, 0, u * .25), n2 = nz(x * .17 + .3, y * .17 + u * .45), n3 = nz(x * .4 + .1, y * .4 + u * .8), e = 1 - d / (R * (.66 + .62 * n)), v = e * 1.55 - u * 1.0 + .34 - (n2 - .45) * (.4 + 1.5 * u) - (n3 - .5) * .35, al = ss(-.02, .1, e - max(0, n2 - .25) * max(0, u - .28) * 1.6); sai(v, al * ss(1, .8, u)); B = ss(.35, 0, u) * exp(-d * d * 7); },
  // coroa de água: o meio esvazia, a borda sobe e se parte em gotas
  agua(x, y, u) { const d = hyp(x, y), a = atan(y, x), yy = y - u * u * .17, R = .2 + .53 * cresce(u), n = na(a, .55, .2), n3 = na(a, 1.3, .6), dd = hyp(x, yy), n2 = nz(cos(a) * .7 + .1, sin(a) * .7 + dd * .25 - u * .5), w = (.46 - .3 * u) * (.45 + n), e = 1 - abs(dd - R * (.52 + .36 * n + .26 * n3)) / w, i = u < .42 ? (1 - dd / (R * (.75 + .3 * n))) * (1 - u * 1.6) : -1; let q = max(e - (n2 - .32) * (.3 + 1.9 * u), i); const c = ss(.74, .94, crista(x * .22 + .3, y * .22 - u * .3)), v = q < .13 ? .92 : .3 + q * .45 + c * .45; sai(v, ss(0, .1, q) * ss(1, .85, u)); B = ss(.3, 0, u) * exp(-d * d * 9) * .9; },
  // descarga: raios quebrados para todos os lados, com o caminho refeito a cada dois quadros
  raio(x, y, u) { const d = hyp(x, y), q = floor(u * 7), R = .55 + .45 * cresce(u), n = 9, jag = (s, i) => { const k = floor(s), g = s - k; return mix(hs(k, i + q * 1.7), hs(k + 1, i + q * 1.7), g) - .5; }; let v = 0; for (let i = 0; i < n * 2; i++) { const g = i >= n, b = (i + hs(i, q) * .8) / n * TAU, cb = cos(b), sb = sin(b), s = x * cb + y * sb, w = -x * sb + y * cb, l = R * (g ? .3 + .4 * hs(i, q + 2) : .6 + .4 * hs(i, q + 2)); if (s > 0 && s < l) v = max(v, (1 - abs(w - jag(s * 6 + i * 5, i) * .34 * min(1, s * 4)) / (((g ? .035 : .07) - .03 * u) * (1.3 - s / l))) * 1.25); } const c = 1.5 * exp(-d * d * (9 + u * 60)) * (1 - u); v = max(v, c); sai(.28 + v * .8, ss(0, .25, v) * ss(1, .7, u)); B = ss(.6, 1.1, v) * .6 * (1 - u); },
  // redemoinho escuro: puxa para dentro e solta fumaça em espiral
  sombra(x, y, u) { const d = hyp(x, y), a = atan(y, x), z = a + d * 2.4 - u * 3.4, R = .3 + .68 * cresce(u), s = na(z, .42, .1), n2 = nz(x * .2 + .4, y * .2 + u * .4), e = 1 - d / (R * (.6 + .75 * s)), f = ss(.62, .92, 1 - abs(na(z, .55, .5, d * .15) - .5) * 2.4); const v = .05 + f * .5 + ss(.3, .02, e) * .5 + (n2 - .5) * .3 - u * .15, al = ss(0, .12, e - max(0, n2 - .25) * max(0, u - .3) * 1.7) * ss(1, .75, u); sai(v, al); B = ss(.22, 0, u) * exp(-d * d * 12); },
  // coroa de cristais que cresce e depois se parte em lascas
  gelo(x, y, u) { const d = hyp(x, y), a = atan(y, x) + PI, n = 12, s = TAU / n, k = floor(a / s), b = a - (k + .5) * s, l = .55 + .45 * hs(k, 3), r1 = l * cresce(min(1, u * 2.2)), r0 = u > .42 ? (u - .42) * 1.15 : 0, m = (r0 + r1 * 1) / 2, un = d * cos(b), w = abs(d * sin(b)), W = .15 * (1 - ss(.6, 1, u) * .7), hh = max(.02, (r1 - r0) / 2 + (u > .42 ? 0 : 0)), e = 1 - abs(un - m) / hh - w / W; let v = -1; A = 0; B = 0; const g = exp(-d * d * 8) * (1 - u) * 1.4, ne = (1 - d / .95) - nz(x * .25 + .5, y * .25 - u * .2) * (.7 + u * .6); if (ne > 0) { v = .78; A = ne * 1.3 * (1 - u); } if (e > 0 && r1 > r0) { v = (b > 0 ? .4 : .82) + (hs(k, 7) - .5) * .2; if (e < .16) v = .12; A = 1; } if (g > .3) { v = max(v, g); A = max(A, ss(.3, .6, g)); } V = v; A *= ss(1, .82, u); B = g * .6; },
  // pedras e poeira
  rocha(x, y, u) { const d = hyp(x, y); let v = -1; A = 0; B = 0; const R = .3 + .7 * cresce(u), a = atan(y, x), n = nz(x * .22 + .2, y * .22 + u * .15), n2 = nz(x * .22 + .2, y * .22 + u * .15 - .04), e = 1 - d / (R * (.66 + .56 * na(a, .3, .8))) - (n - .3) * (.4 + u * 1.2); if (e > 0) { v = .5 + (n - n2) * 2 + e * .3 - y * .16; A = ss(0, .25, e) * ss(1, .5, u) * .9; } for (let i = 0; i < 11; i++) { const b = i / 11 * TAU + hs(i, 1) * .5, q = cresce(u) * (.5 + .48 * hs(i, 2)), cx = cos(b) * q, cy = sin(b) * q * .9 + u * u * .35 - u * .22, r = (.09 + .09 * hs(i, 3)) * (1 - u * .45), z = hyp(x - cx, y - cy), t = r * (.8 + .4 * nz(atan(y - cy, x - cx) * .159 + u, i * .13)); if (z < t) { v = z > t * .78 ? .03 : .5 - (y - cy) / r * .28 + (hs(i, 9) - .5) * .2; A = ss(1, .9, u); } } V = v; B = ss(.18, 0, u) * exp(-d * d * 8) * .8; },
  // lodo que se espatifa
  lodo(x, y, u) { let f = 0, gy = 0; const M = (cx, cy, r) => { const dx = x - cx, dy = y - cy, q = dx * dx + dy * dy + .004, w = r * r / q; f += w; gy += w * dy / q; }; M(0, u * .1, .25 * (1 - u * .75)); for (let i = 0; i < 12; i++) { const b = i / 12 * TAU + hs(i, 1) * .5, q = (.34 + .66 * cresce(u)) * (.42 + .5 * hs(i, 2)), r = (.09 + .1 * hs(i, 3)) * (1 - u * .6); M(cos(b) * q, sin(b) * q * .9 + u * u * .4 - u * .18, r); if (i % 2) M(cos(b) * q * .55, sin(b) * q * .5 + u * u * .2, r * .7); } A = ss(.85, 1, f) * ss(1, .85, u); const e = ss(2.4, 1, f); V = f < 1.2 ? .05 : .46 - cl(gy * .12, -.3, .3) - e * .1 + ss(.75, .95, crista(x * .4, y * .4)) * .15; B = f > 1.4 && gy < -1.6 ? ss(-1.6, -4, gy) * .5 : 0; },
  // bolha de choque: casca fina que se abre, raios e miolo que cega (mente, planta, aura, luz, metal)
  choque(x, y, u) { const d = hyp(x, y), a = atan(y, x), R = .2 + .76 * cresce(u), n = na(a, .4, u * .2, d * .2 - u * .3), w = .18 * (1 - u) + .02, e = 1 - abs(d - R) / (w * (.55 + .9 * n)), i = (1 - d / R) * (1 - u * 1.7), ra = pow(abs(cos(a * 6 + hs(floor(a * 3), 2))), 22) * ss(1.02, .3, d) * (1 - u * 1.4) * ss(.05, .3, d), f = ss(.62, .85, crista(a * .318 + d * .4 - u * .5, d * .5)) * ss(R, R * .5, d) * (1 - u); let v = max(e > 0 ? .24 + e * .62 : 0, i > 0 ? .35 + i * .9 : 0, ra * 1.1, f * .8); sai(v, max(ss(0, .3, e), ss(0, .7, i) * .85, ss(.1, .4, ra), f * .8) * ss(1, .8, u)); B = exp(-d * d * (6 + u * 40)) * (1 - u) * 1.1; },
  // folhas de luz que se abrem girando, com um sopro claro no meio (planta, inseto)
  folhas(x, y, u) { const d = hyp(x, y), g = cresce(u); let v = -1; A = 0; B = 0; const n = nz(x * .2 + .2, y * .2 + u * .3), e = 1 - d / (.25 + .7 * g), s = ss(.6, .9, crista(atan(y, x) * .159 + d * .7 - u * .8, d * .4)); if (e > 0) { v = .45 + e * .5 + s * .3 - u * .3; A = ss(0, .5, e - (n - .3) * u * 1.4) * (.75 + .25 * s) * ss(.95, .4, u); }
    for (let k = 0; k < 14; k++) { const vo = k % 2, b = k / 14 * TAU + (vo ? 1.5 : 1.1) * g + hs(k, 1) * .4, q = g * (vo ? .8 : .52) * (.85 + .3 * hs(k, 2)), cx = cos(b) * q, cy = sin(b) * q, a = b + 1.0 + u * 2.2 + hs(k, 3), c = cos(a), z = sin(a), L = (.2 + .07 * hs(k, 4)) * (1 - ss(.55, 1, u) * .8) * ss(0, .12, u), p = ((x - cx) * c + (y - cy) * z) / L, w = (-(x - cx) * z + (y - cy) * c) / L; if (abs(p) < 1) { const m = .42 * (1 - p * p) * (1 - p * .25), f = 1 - abs(w) / m; if (f > 0) { v = (w > 0 ? .5 : .72) + f * .1; if (abs(w) < .05) v = .92; if (f < .2) v = .14; A = 1; } } }
    V = v; B = exp(-d * d * (9 + u * 40)) * (1 - u); },
  // estouro de luz: raios longos que giram devagar e cintilações que se espalham (normal, fada, estrela)
  estelar(x, y, u) { const d = hyp(x, y), a = atan(y, x) + u * .5, g = cresce(u), n = 9, k = floor((a + PI) / TAU * n), b = ((a + PI) / TAU * n - k - .5) / n * TAU, l = (.55 + .45 * hs(k, 5)) * (.3 + .7 * g), w = abs(d * sin(b)), r = d < l ? (1 - w / ((.075 + .03 * hs(k, 6)) * (1 - d / l) * (1 - u * .6) + .002)) : -1; let v = max(r > 0 ? .5 + r * .6 * (1 - u * .5) : 0, 1.3 * exp(-d * d * (10 + u * 26)) * (1.15 - u)); const an = 1 - abs(d - (.2 + .7 * g)) / (.09 * (1 - u) + .012); if (an > 0) v = max(v, .35 + an * .4 * (1 - u));
    for (let i = 0; i < 10; i++) { const z = hs(i, 7) * TAU, q = g * (.45 + .5 * hs(i, 8)), s = (.09 + .1 * hs(i, 9)) * pow(sin(PI * cl(u * 1.25 + hs(i, 4) * .25)), .7), px = abs(x - cos(z) * q), py = abs(y - sin(z) * q), e = 1 - (px + py) / s - min(px, py) * 5 / s; if (e > 0) v = max(v, .75 + e * .5); }
    sai(v, ss(.22, .5, v) * ss(1, .75, u)); B = ss(.85, 1.2, v) * .7 + exp(-d * d * (12 + u * 60)) * (1 - u); },
  // rajada de ar: arcos soltos girando para fora
  vento(x, y, u) { const d = hyp(x, y), a = atan(y, x), R = .25 + .75 * cresce(u), s = nz(a * .159 + d * .35 - u * .6, d * .9 - u * .9), e = 1 - abs(d - R * .68) / (R * .52), q = ss(.5, .72, s) * ss(0, .4, e); sai(.4 + q * .7, q * (1 - u * u)); B = ss(.3, 0, u) * exp(-d * d * 9) * .7; },
};

// ---------------------------------------------------------------- folhas prontas
const PPU = 28, QC = 12, CX = 4.7, CW = 6.5, CH = 3.6, QE = 15, LE = 124;                 // pontos por raio, quadros do ciclo, medidas do cometa; quadros e lado da batida
const DIM = { tornado: [2.2, 4.4, 3.8], anel: [3, 4.6, 3.6] };                            // [x da cabeça, largura, altura] de quem não tem cauda comprida
const CONTA = { c: MAT, e: EXP, j: JATO }, JH = 3.2, medida = (tipo, mat) => tipo === 'e' ? [1.03, 2.06, 2.06, LE / 2.06] : tipo === 'j' ? [0, LP, JH, 27] : [...(DIM[mat] || [CX, CW, CH]), PPU];
function rampa(P) { const c = P.slice(0, 5).map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), pos = [.06, .25, .47, .7, .96], t = new Uint8ClampedArray(256 * 3); for (let i = 0; i < 256; i++) { const v = i / 200; let k = 0; while (k < 4 && v > pos[k + 1]) k++; const a = c[k], b = c[min(4, k + 1)], u = k > 3 ? 0 : ss(.18, .82, (v - pos[k]) / (pos[k + 1] - pos[k])), f = v > 1 ? cl((v - 1) * 3) : 0; for (let j = 0; j < 3; j++) { const z = mix(a[j], b[j], u); t[i * 3 + j] = z + (255 - z) * f; } } return t; }
// calcula um quadro: tipo 'c' (cometa, ciclo) ou 'e' (batida)
export function quadro(tipo, mat, P, i) {
  if (!R1) ruido(); const e = tipo === 'e', f = CONTA[tipo][mat], [cx, cw, ch, u0] = medida(tipo, mat), arco = P[5], w = Math.round(cw * u0), h = Math.round(ch * u0), px = new Uint8ClampedArray(w * h * 4), L = P._r || (P._r = rampa(P)), T = e ? (i + .5) / QE : i / QC;
  for (let y = 0, o = 0; y < h; y++) { const Y = (y + .5 - h / 2) / u0; for (let x = 0; x < w; x++, o += 4) { V = A = B = 0; f((x + .5) / u0 - cx, Y, T); if (A <= .004) continue; if (arco) { const z = ((x + .5) / u0 / LP + Y * .07 + 9) % 1 * 6, r = cl(abs(z - 3) - 1), g = cl(2 - abs(z - 2)), bl = cl(2 - abs(z - 4)), v = cl(V), k = v < .5 ? .35 + v * 1.3 : 1, m = v > .62 ? (v - .62) * 2.2 : 0, mb = min(1, m + B); px[o] = (r + (1 - r) * mb) * 255 * k; px[o + 1] = (g + (1 - g) * mb) * 255 * k; px[o + 2] = (bl + (1 - bl) * mb) * 255 * k; px[o + 3] = min(1, A) * 255; continue; }
    const q = min(255, max(0, V * 200 | 0)) * 3, b = B > 0 ? min(1, B) : 0; px[o] = L[q] + (255 - L[q]) * b; px[o + 1] = L[q + 1] + (255 - L[q + 1]) * b; px[o + 2] = L[q + 2] + (255 - L[q + 2]) * b; px[o + 3] = min(1, A) * 255; } }
  return { px, w, h };
}
let REG = null, PED = 0; export const anotaFolhas = f => { REG = f; };   // só para gerar a lista cenas_folhas.js
const FL = new Map(), FILA = [], TETO = 56;
const chave = (tipo, mat, P) => tipo + mat + P[0] + P[2] + P[3] + (P[5] || '');
function folha(tipo, mat, P) { if (REG && !PED) REG(tipo, mat, P); const k = chave(tipo, mat, P); let q = FL.get(k); if (q) { q.uso = ++relogio; return q; } if (FL.size >= TETO) { let v = null; for (const [a, b] of FL) if (!v || b.uso < v[1].uso) v = [a, b]; FL.delete(v[0]); v[1].cv.width = 0; if (v[1].bm) v[1].bm.close(); }
  const e = tipo === 'e', [cx, cw, ch, u] = medida(tipo, mat), w = Math.round(cw * u), h = Math.round(ch * u), n = e ? QE : QC, col = e ? 5 : 3, cv = document.createElement('canvas'); cv.width = w * col; cv.height = h * Math.ceil(n / col); q = { k, tipo, mat, P, n, w, h, col, cx, cw, ch, cv, x: cv.getContext('2d'), ok: new Uint8Array(n), falta: n, uso: ++relogio }; FL.set(k, q); return q; }
let relogio = 0;
function poe(q, i, f) { if (q.ok[i]) return; q.x.putImageData(new ImageData(f.px, f.w, f.h), i % q.col * q.w, (i / q.col | 0) * q.h); q.ok[i] = 1; q.falta--; if (!q.falta && !lento() && typeof createImageBitmap === 'function') createImageBitmap(q.cv).then(b => { if (FL.get(q.k) === q) { q.bm = b; q.cv.width = 0; } else b.close(); }).catch(() => {}); }   // folha pronta vira imagem fixa: desenha mais leve que uma tela
function faz(q, i) { if (!q.ok[i]) poe(q, i, quadro(q.tipo, q.mat, q.P, i)); }
const lento = () => typeof window !== 'undefined' && window.__exato === 1;   // só nos testes quadro a quadro
// quadro a desenhar: o certo, ou o mais parecido que já esteja pronto; -1 = nenhum ainda (a oficina entrega em um ou dois quadros da tela)
function qual(q, i) {
  if (q.ok[i]) return i; if (lento()) { faz(q, i); return i; } pede(q.tipo, q.mat, q.P); if (!q.urg && q.of) { q.urg = 1; q.of.postMessage({ urge: q.k }); }
  if (q.falta < q.n) for (let d = 1, m = q.tipo === 'e' ? 3 : q.n; d < m; d++) { if (q.ok[(i + d) % q.n] && q.tipo !== 'e') return (i + d) % q.n; if (i - d >= 0 && q.ok[i - d]) return i - d; if (i + d < q.n && q.ok[i + d]) return i + d; }
  if (q.of) { const h = performance.now(); if (h - (q.t0 ??= h) < 160) return -1; } faz(q, i); return i;
}
// oficina em segundo plano (energia_of.js); sem ela, passo() faz um pouco por quadro
let OF = null, vez = 0; function oficina() { if (OF !== null) return OF && OF[vez++ % OF.length]; OF = false; try { if (typeof document !== 'undefined' && typeof Worker !== 'undefined') { const L = [], cai = () => { OF = false; for (const q of FL.values()) { q.of = null; if (q.falta && !FILA.includes(q)) FILA.push(q); } }; for (let i = (navigator.hardwareConcurrency || 2) >= 6 && !LEVE ? 2 : 1; i > 0; i--) { const w = new Worker(new URL('./energia_of.js', import.meta.url), { type: 'module' }); w.onerror = cai; w.onmessage = e => { const m = e.data; if (m.erro) return cai(); const q = FL.get(m.k); if (q && q.cv.width) poe(q, m.i, m); }; L.push(w); } OF = L; } } catch (e) { OF = false; } return OF && OF[0]; }
// na abertura da luta: põe na fila as folhas dos golpes dos dois lados; passo() faz um pouco por quadro
export function pede(tipo, mat, P) { if (CONTA[tipo][mat]) { PED = 1; const q = folha(tipo, mat, P); PED = 0; if (!q.falta || q.ped) return; q.ped = 1; if (lento()) return; const w = oficina(); if (w) { q.of = w; w.postMessage({ k: q.k, tipo, mat, P: [...P], n: q.n }); } else FILA.push(q); } }
export function passo(ms = 4) { if (!FILA.length) return 0; const t0 = performance.now(); do { const q = FILA[0]; if (!FL.has(q.k) || !q.falta) { FILA.shift(); continue; } faz(q, q.ok.indexOf(0)); } while (FILA.length && performance.now() - t0 < ms); return FILA.length; }
export const prontas = () => [FL.size, FILA.length];
export const MATERIAS = Object.keys(MAT), BATIDAS = Object.keys(EXP), JATOS = Object.keys(JATO);

// cola um quadro do cometa: cabeça em (x, y), raio s, virado para a; encurta = comprimento da cauda (1 = inteira)
export function cometa(c, mat, P, x, y, s, a, t, o = {}) {
  const q = folha('c', mat, P), i = qual(q, floor(t * 20 + (o.sd || 0)) % QC), u = s, X = i % q.col * q.w, Y = (i / q.col | 0) * q.h, de = !!DIM[mat]; if (i < 0) return;
  c.save(); c.translate(x, y); if (mat !== 'tornado') { c.rotate(a); if (abs(a) > PI / 2 && !o.gira) c.scale(1, -1); } if (o.gira) c.rotate(o.gira); const ga = c.globalAlpha; c.globalAlpha = ga * (o.al ?? 1); const l = de ? 1 : o.cauda ?? 1;
  // v179: com a cauda curta, o brilho somado também encurta (antes ele desenhava a cauda inteira e a bola parecia um raio)
  const poe = (ex, ey) => { if (l === 1) c.drawImage(q.bm || q.cv, X, Y, q.w, q.h, -q.cx * u * ex, -q.ch / 2 * u * ey, q.cw * u * ex, q.ch * u * ey); else { const cab = (q.cw - q.cx + 1.05) * PPU | 0, r = q.w - cab; c.drawImage(q.bm || q.cv, X + r, Y, cab, q.h, -1.05 * u, -q.ch / 2 * u * ey, cab / PPU * u, q.ch * u * ey); if (l > 0) c.drawImage(q.bm || q.cv, X, Y, r + .5, q.h, (-1.05 - r / PPU * l) * u, -q.ch / 2 * u * ey, (r / PPU * l + .02) * u, q.ch * u * ey); } };
  if (o.esfera) { c.beginPath(); c.arc(0, 0, u * o.esfera, 0, TAU); c.clip(); } poe(1, 1);
  if (o.luz) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = ga * o.luz; poe(1.06, 1.12); }
  c.restore();
}
// cola um quadro da batida; u de 0 a 1; R = raio cheio
export function batida(c, mat, P, x, y, R, u, a = 0, al = 1, luz = 0) { const q = folha('e', mat, P), i = qual(q, min(QE - 1, max(0, u * QE | 0))); if (i < 0) return; const X = i % q.col * q.w, Y = (i / q.col | 0) * q.h; c.save(); c.translate(x, y); if (a) c.rotate(a); const g = c.globalAlpha; c.globalAlpha = g * al; c.drawImage(q.bm || q.cv, X, Y, q.w, q.h, -R, -R, R * 2, R * 2); if (luz) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = g * luz; c.drawImage(q.bm || q.cv, X, Y, q.w, q.h, -R * 1.08, -R * 1.08, R * 2.16, R * 2.16); } c.restore(); }
// estende o jato de (x, y) na direção a: L = comprimento, h = meia largura, vel = velocidade do que corre por dentro, s0 = de onde já se soltou da boca
export function jorro(c, mat, P, x, y, a, L, h, t, o = {}) {
  const q = folha('j', mat, P), i = qual(q, floor(t * 18) % QC), X = i % q.col * q.w, Y = (i / q.col | 0) * q.h, u = q.w / LP, s0 = o.s0 || 0, bico = h * 1.7, fim = h * (o.fim ?? 1); if (L - s0 < 4 || i < 0) return;
  c.save(); c.translate(x, y); c.rotate(a); if (abs(a) > PI / 2) c.scale(1, -1); const ga = c.globalAlpha * (o.al ?? 1);
  for (const [al, k, op] of [[1, 1, 'source-over'], [o.luz || 0, 1.22, 'lighter']]) { if (!al) continue; c.globalAlpha = ga * al; c.globalCompositeOperation = op;
    for (let s = s0; s < L - .5;) { const tx = (((s / h - t * (o.vel || 900) / h) % LP) + LP) % LP, na = s - s0 < bico, nf = L - s < fim, b = na ? h * .16 : nf ? h * .14 : L - fim - s, w = Math.max(.5, min(b, L - s, (LP - tx) * h)), e = (na ? .34 + .66 * sin(min(1, (s - s0) / bico) * PI / 2) : 1) * (nf && o.fim !== 0 ? sqrt(max(.02, 1 - pow(1 - (L - s) / fim, 2))) : 1), hh = JH / 2 * h * k * e;
      c.drawImage(q.bm || q.cv, X + tx * u, Y, max(.5, min(q.w - tx * u, w / h * u)), q.h, s, -hh, w + (op === 'lighter' ? 0 : .7), hh * 2); s += w; } }
  c.restore();
}
// fumaça com volume (gomos com luz de cima), no lugar do disco chapado. Um desenho por cor
const PUFO = new Map(); function pufo(cor) { let cv = PUFO.get(cor); if (cv) return cv; cv = document.createElement('canvas'); cv.width = cv.height = 72; const c = cv.getContext('2d'), n = parseInt(cor.slice(1), 16), R = n >> 16 & 255, G = n >> 8 & 255, B = n & 255, m = (k, a) => `rgba(${min(255, R * k + (k > 1 ? 22 : 0)) | 0},${min(255, G * k + (k > 1 ? 22 : 0)) | 0},${min(255, B * k + (k > 1 ? 22 : 0)) | 0},${a})`;
  // nuvem macia: gomos desiguais sem anel escuro entre eles, luz em cima e sombra embaixo
  const L = [[38, 40, 21], [20, 45, 14], [55, 46, 12], [29, 26, 16], [48, 30, 14], [33, 55, 11]];
  for (const [x, y, r] of L) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, m(1, 1)); g.addColorStop(.72, m(1, .92)); g.addColorStop(1, m(1, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  c.globalCompositeOperation = 'source-atop'; const v = c.createLinearGradient(0, 10, 0, 66); v.addColorStop(0, m(1.16, .8)); v.addColorStop(.45, m(1, 0)); v.addColorStop(1, m(.7, .75)); c.fillStyle = v; c.fillRect(0, 0, 72, 72);
  for (const [x, y, r] of L) { const g = c.createRadialGradient(x - r * .3, y - r * .4, 0, x - r * .3, y - r * .4, r * .9); g.addColorStop(0, m(1.2, .5)); g.addColorStop(1, m(1.2, 0)); c.fillStyle = g; c.fillRect(0, 0, 72, 72); } c.globalCompositeOperation = 'source-over'; PUFO.set(cor, cv); return cv; }
export function fumaca(k, x, y, r, cor, al, vira) { if (r < 1 || al < .02) return; const g = k.globalAlpha; k.globalAlpha = g * al; k.save(); k.translate(x, y); if (vira) k.scale(-1, 1); k.drawImage(pufo(cor), -r, -r, r * 2, r * 2); k.restore(); k.globalAlpha = g; }
// roda: a faixa do jato dobrada em círculo. empe = parede de pé (onda do mar, muro de fogo); sem ele, anel deitado no chão
export function roda(c, mat, P, x, y, R, ach, h, t, o = {}) {
  const q = folha('j', mat, P), i = qual(q, floor(t * 18) % QC), X0 = i % q.col * q.w, Y0 = (i / q.col | 0) * q.h, u = q.w / LP, volta = max(1, Math.round(TAU * R * .8 / (LP * h))) * LP, n = max(24, min(64, Math.ceil(R / 4))), L = []; if (i < 0) return;
  for (let k = 0; k < n; k++) L.push(k / n * TAU); if (o.empe) L.sort((a, b) => sin(a + PI / n) - sin(b + PI / n)); const g = c.globalAlpha;
  for (const [al, op, e] of [[1, 'source-over', 1], [o.luz || 0, 'lighter', 1.15]]) { if (!al) continue; c.globalAlpha = g * al; c.globalCompositeOperation = op;
    for (const a of L) { const b = a + TAU / n * 1.04, xa = x + cos(a) * R, ya = y + sin(a) * R * ach, xb = x + cos(b) * R, yb = y + sin(b) * R * ach, tx = (a / TAU * volta + t * (o.vel || 2)) % LP, sw = min(volta / n * 1.04, LP - tx) * u, H = JH / 2 * h * e; c.save();
      if (o.empe) { c.transform(xb - xa, yb - ya, 0, 1, xa, ya); c.drawImage(q.bm || q.cv, X0 + tx * u, Y0, max(.6, sw), q.h, 0, -H * 1.62, 1, H * 2); }
      else { c.transform(xb - xa, yb - ya, cos(a + PI / n) * -1, sin(a + PI / n) * -1, xa, ya); c.drawImage(q.bm || q.cv, X0 + tx * u, Y0, max(.6, sw), q.h, 0, -H, 1, H * 2); }
      c.restore(); } }
  c.globalAlpha = g; c.globalCompositeOperation = 'source-over';
}
// v179: a matéria do jato dobrada por qualquer caminho (chicote de fogo, espiral de água, dragão, laço). pts = [[x, y], ...]; h = meia largura (número ou função de 0 a 1)
export function faixa(c, mat, P, pts, h, t, o = {}) {
  const n = pts.length; if (n < 2) return; const q = folha('j', mat, P), i = qual(q, floor(t * 18) % QC); if (i < 0) return; const X0 = i % q.col * q.w, Y0 = (i / q.col | 0) * q.h, u = q.w / LP, f = typeof h === 'function' ? h : () => h, hm = max(4, o.hm || f(.5)), N = [];
  for (let k = 0; k < n; k++) { const a = pts[max(0, k - 1)], b = pts[min(n - 1, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = hyp(dx, dy) || 1; N.push([-dy / l, dx / l]); }
  const g0 = c.globalAlpha, g = g0 * (o.al ?? 1); for (const [al, op, e] of [[1, 'source-over', 1], [o.luz || 0, 'lighter', 1.2]]) { if (!al) continue; c.globalAlpha = g * al; c.globalCompositeOperation = op; let s = 0;
    for (let k = 0; k < n - 1; k++) { const a = pts[k], b = pts[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = hyp(dx, dy); if (L < .3) continue; const v = (k + .5) / (n - 1), H = JH / 2 * f(v) * e, tx = (((s / hm - t * (o.vel ?? 5)) % LP) + LP) % LP, w = min(L / hm * 1.06, LP - tx); s += L; if (H < .6) continue;
      const nx = (N[k][0] + N[k + 1][0]) / 2, ny = (N[k][1] + N[k + 1][1]) / 2, z = 1 + min(.6, 1.2 / L); c.save(); c.transform(dx * z, dy * z, nx, ny, a[0], a[1]); c.drawImage(q.bm || q.cv, X0 + tx * u, Y0, max(.6, w * u), q.h, 0, -H, 1, H * 2); c.restore(); } }
  c.globalAlpha = g0; c.globalCompositeOperation = 'source-over';
}
// veste uma figura (punho, cauda, mandíbula, asa...) com a matéria do tipo: a figura vira o molde, a energia corre por dentro, com volume e brilho em volta
let OV = null, OX = null, MV = null, MX = null; const LV = 320;
export function veste(c, mat, P, x, y, s, t, desenha, luz = .4) {
  if (!OV) { OV = document.createElement('canvas'); OV.width = OV.height = LV; OX = OV.getContext('2d'); MV = document.createElement('canvas'); MV.width = MV.height = LV; MX = MV.getContext('2d'); }
  const z = min(1.6, LV / (s * 3.7)), r = s * z, m = LV / 2, k = OX; k.globalCompositeOperation = 'source-over'; k.globalAlpha = 1; k.clearRect(0, 0, LV, LV); desenha(k, m, m, r);
  const q = folha('j', mat, P), i = qual(q, floor(t * 18) % QC), X = i % q.col * q.w, Y = (i / q.col | 0) * q.h; MX.clearRect(0, 0, LV, LV); MX.drawImage(OV, 0, 0); k.globalCompositeOperation = 'multiply'; if (i >= 0) { k.globalAlpha = .55;
  const a = r * 3.7, y0 = m - a / 2, dx = (t * 1.4 % 1) * a; k.drawImage(q.bm || q.cv, X, Y + q.h * .24, q.w / 2, q.h * .52, m - a / 2 - dx, y0, a + 1, a); k.drawImage(q.bm || q.cv, X + q.w / 2, Y + q.h * .24, q.w / 2, q.h * .52, m + a / 2 - dx, y0, a + 1, a);
  k.globalCompositeOperation = 'source-atop'; k.globalAlpha = .16; k.drawImage(q.bm || q.cv, X, Y + q.h * .24, q.w / 2, q.h * .52, m - a / 2 - dx, y0, a + 1, a); k.drawImage(q.bm || q.cv, X + q.w / 2, Y + q.h * .24, q.w / 2, q.h * .52, m + a / 2 - dx, y0, a + 1, a);
  } k.globalCompositeOperation = 'source-atop'; k.globalAlpha = 1; const g = k.createRadialGradient(m - r * .45, m - r * .55, r * .1, m, m, r * 1.7); g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(.35, 'rgba(255,255,255,.04)'); g.addColorStop(.62, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(6,8,30,.5)'); k.fillStyle = g; k.fillRect(0, 0, LV, LV); k.globalCompositeOperation = 'destination-in'; k.drawImage(MV, 0, 0);
  const d = LV / z, ga = c.globalAlpha; if (luz) { c.globalCompositeOperation = 'lighter'; for (const [e, al] of [[1.22, .22], [1.1, .3]]) { c.globalAlpha = ga * luz * al; c.drawImage(OV, x - d / 2 * e, y - d / 2 * e, d * e, d * e); } c.globalCompositeOperation = 'source-over'; }
  c.globalAlpha = ga * .94; c.drawImage(OV, x - d / 2, y - d / 2, d, d); c.globalAlpha = ga;
}

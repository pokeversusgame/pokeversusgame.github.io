// rastro_conta.js — v197: a conta das folhas da matéria (rastro.js), sem nada de tela: roda no ajudante (rastro_of.js) para a luta não engasgar.
const TAU = Math.PI * 2, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, hyp = Math.hypot, atan = Math.atan2;
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, sai = u => 1 - Math.pow(1 - cl(u), 3), vai = (a, b, u) => { u = cl((u - a) / (b - a)); return u * u * (3 - 2 * u); };
const hs = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7 + 17.3) * 43758.5453; return v - Math.floor(v); };
const N = 128, RU = new Float32Array(N * N);
{ for (let o = 0, c = 4, amp = 1; o < 4; o++, c *= 2, amp *= .5) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fx = x / N * c, fy = y / N * c, i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), g = (p, q) => hs(p % c + o * 31, q % c + o * 17); RU[y * N + x] += amp * lerp(lerp(g(i, j), g(i + 1, j), a), lerp(g(i, j + 1), g(i + 1, j + 1), a), b); } let lo = 9, hi = -9; for (const v of RU) { lo = min(lo, v); hi = max(hi, v); } for (let i = 0; i < RU.length; i++) RU[i] = (RU[i] - lo) / (hi - lo); }
const nz = (u, v) => { u = (u - Math.floor(u)) * N; v = (v - Math.floor(v)) * N; const x = u | 0, y = v | 0, a = u - x, b = v - y, X = (x + 1) % N, Y = (y + 1) % N; return (RU[y * N + x] * (1 - a) + RU[y * N + X] * a) * (1 - b) + (RU[Y * N + x] * (1 - a) + RU[Y * N + X] * a) * b; };
const serra = v => abs((v - Math.floor(v)) * 2 - 1), hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
// recorte da borda de cada matéria (0 a 1 por volta): pena/folha serrada, água em escama redonda, raio quebrado, cristal em degrau, chama irregular
const REC = { serra, escama: v => abs(sin(v * PI)), quebra: v => { const i = Math.floor(v * 2), f = v * 2 - i; return f < .5 ? hs(i, 3) : hs(i + .5, 7) * (1.6 - f); }, faceta: v => { const i = Math.floor(v); return hs(i, 5) * .7 + .3 * (v - i); }, bolha: v => Math.pow(abs(cos(v * PI)), .4) };
// estilos: cores [miolo, textura, borda, fio claro]; barba = quanto a borda é recortada; fibra = quantas nervuras; sopro = quanto ela ondula
export const EST = {
  sombra: { c: ['#0C0518', '#2B1152', '#7A3FE0', '#D9BCFF'], barba: .5, fibra: 13, sopro: .8, peca: 'pena', rec: 'serra' },
  folha: { c: ['#0B2A12', '#1F6B26', '#69C23C', '#E4F9A0'], barba: .34, fibra: 17, sopro: .3, peca: 'folha', rec: 'serra' },
  fogo: { c: ['#5A0E06', '#C2300C', '#FF8A1E', '#FFE27A'], barba: .72, fibra: 5, sopro: .95, peca: 'brasa', rec: 'serra' },
  agua: { c: ['#06224E', '#12509E', '#3FA4EC', '#EAFBFF'], barba: .42, fibra: 8, sopro: .55, peca: 'gota', rec: 'escama', jorro: 1 },
  raio: { c: ['#1A1440', '#3A2C8A', '#F2B705', '#FFF6B0'], barba: .95, fibra: 9, sopro: .25, peca: 'faisca', rec: 'quebra' },
  gelo: { c: ['#123A66', '#3C86BE', '#A8E2FA', '#FFFFFF'], barba: .6, fibra: 8, sopro: 0, peca: 'lasca', rec: 'faceta', reto: 1 },
  dragao: { c: ['#140A3C', '#3A1E8C', '#5A6CFF', '#A8F0FF'], barba: .46, fibra: 11, sopro: 1.05, peca: 'escama', rec: 'escama' },
  pedra: { c: ['#2A1C12', '#5E422A', '#A97C4C', '#F0D3A0'], barba: .7, fibra: 6, sopro: 0, peca: 'pedra', rec: 'faceta', reto: 1 },
  mente: { c: ['#2C0838', '#7A1C7E', '#F04FB4', '#FFD6F2'], barba: .16, fibra: 21, sopro: .35, peca: 'crescente', rec: 'escama' },
  veneno: { c: ['#1E0A2C', '#55206E', '#C24DEB', '#D8F56A'], barba: .55, fibra: 7, sopro: .8, peca: 'bolha', rec: 'bolha' },
  luta: { c: ['#3A0A0C', '#8C1E16', '#F0562A', '#FFE0A8'], barba: .6, fibra: 6, sopro: .4, peca: 'pedra', rec: 'quebra' },
  normal: { c: ['#33271B', '#7C6446', '#E6D0A2', '#FFFFFF'], barba: .5, fibra: 9, sopro: .45, peca: 'farpa', rec: 'serra' },
  metal: { c: ['#161C2B', '#4A5A78', '#B4C8E2', '#FFFFFF'], barba: .34, fibra: 12, sopro: 0, peca: 'lamina', rec: 'faceta', reto: 1 },
  inseto: { c: ['#1E2A08', '#58780F', '#B6DA34', '#FBFFC0'], barba: .5, fibra: 19, sopro: .3, peca: 'asa', rec: 'escama' },
  fada: { c: ['#3E1238', '#9E3A86', '#FF94D4', '#FFF0FF'], barba: .3, fibra: 15, sopro: .5, peca: 'estrela', rec: 'bolha' },
  vento: { c: ['#2A4660', '#6A98BA', '#CDE8F7', '#FFFFFF'], barba: .38, fibra: 7, sopro: 1, peca: 'pena', rec: 'serra' },
  terra: { c: ['#2E1C0C', '#7A5022', '#CF9242', '#FFE2A6'], barba: .5, fibra: 7, sopro: .5, peca: 'pedra', rec: 'bolha' },
  treva: { c: ['#070409', '#2C1020', '#B0234A', '#FFB0B8'], barba: .7, fibra: 15, sopro: .6, peca: 'farpa', rec: 'quebra' },
  luz: { c: ['#4A3206', '#B8861C', '#F6D054', '#FFFFEA'], barba: .25, fibra: 23, sopro: .2, peca: 'estrela', rec: 'serra', reto: 1 },
  lama: { c: ['#20140A', '#4E3418', '#96703A', '#DCC494'], barba: .42, fibra: 6, sopro: .5, peca: 'gota', rec: 'escama', jorro: 1 },
  azul: { c: ['#081048', '#1C3FC0', '#4FA8FF', '#E6FAFF'], barba: .72, fibra: 5, sopro: .95, peca: 'brasa', rec: 'serra' },
  aurora: { c: ['#10284A', '#3568A6', '#7FE6CC', '#FFD6F0'], barba: .28, fibra: 13, sopro: .7, peca: 'crescente', rec: 'escama' },
  som: { c: ['#272042', '#62549A', '#BFAEF0', '#FFFFFF'], barba: .12, fibra: 5, sopro: .15, peca: 'nota', rec: 'escama' },
};
// cada desenho devolve a distância até a borda (positivo = dentro) e a textura do miolo
export const S = 192, DES = {
  arco: { w: S, h: S, n: 10, f(x, y, T, e) { const r = hyp(x, y), a = atan(y, x), A0 = -2.15, h = lerp(A0 + .15, 1.55, sai(T * 2.6)), l = (h - a) / (h - A0 + .3); if (l < 0 || l > 1 || r > 1) return -1;
    const D = REC[e.rec](a * e.fibra / PI + r * 2.2), esp = .5 * Math.pow(1 - l, .62) * min(1, l * 9) * (1 - .35 * T), q = r - (.94 - esp) - D * e.barba * .42 * (.3 + l) * esp, z = .94 - r + (nz(a * .4, T) - .5) * .05, come = (nz(a * .55 - T * .5, r * 1.1) + l * .5) * vai(.3, 1, T) * .52; TX = nz(a * .9 - T * .6, r * 2.4) * .5 + .5 * D; return min(q, z) - come; } },
  marca: { w: S, h: S, n: 10, f(x, y, T, e) { const r = hyp(x, y), a = atan(y, x) / TAU, R = .9 * sai(.25 + T * 2.4), D = REC[e.rec](a * Math.round(e.fibra * 1.6)), rec = (nz(a * 2, T * .4) - .5) * .26 * e.sopro + D * e.barba * .15, fora = R - rec - r, come = vai(.16, .95, T), dentro = r - R * come * 1.02 + (nz(a * 3, r * 1.2 - T * .5) - .5) * .5 * come; TX = nz(a * 5, r * 1.4 - T) * .75 + .25 * D; return min(fora, come > .02 ? dentro : 9) - vai(.7, 1, T) * .16; } },
  estouro: { w: S, h: S, n: 10, f(x, y, T, e) { const r = hyp(x, y), a = atan(y, x) / TAU, n = e.fibra + 4, i = Math.floor((a + .5) * n), q = 1 - abs(((a + .5) * n - i) * 2 - 1), L = .55 + .45 * hs(i, 9), R = sai(T * 3.2) * (.36 + .6 * L * Math.pow(q, e.reto ? 1 : 1.5)) + (nz(a * 3, T) - .5) * .2 * e.sopro, come = vai(.18, .95, T) * 1.05, d = min(R - r, r - come * (.55 + .5 * nz(a * 4 + .3, r - T))); TX = e.reto ? (((a + .5) * n - i) > .5 ? .9 : .2) : nz(a * 5, r * 1.6 - T * 1.5); return T < .14 ? R - r : d; } },
  lingua: { w: 64, h: 116, n: 8, f(x, y, T, e) { const v = (1 - y) / 2, bal = sin(v * 4.2 - T * TAU) * .24 * v * e.sopro * 1.3, lar = e.jorro ? (v > .93 ? 0 : .4 * Math.pow(1 - v, .6) + .5 * Math.exp(-Math.pow((v - .72) / .13, 2)) + .3 * Math.pow(1 - v, 5)) : .86 * Math.pow(max(0, 1 - v), e.reto ? .8 : .9), d = lar - abs(x - bal + (e.reto ? (v - .5) * .16 : 0)) - (nz(x * .3 + .2, v * .7 + T) - .42) * .5 * e.sopro * (.25 + v); TX = e.reto ? (x > .12 - v * .2 ? 1 : 0) : nz(x * .5, v + T) * .8; return d; } },
  // rastro de quem investe: cabeça à direita, cauda rasgada; gira em volta
  cometa: { w: 224, h: 112, n: 8, f(x, y, T, e) { const X = x * 2, k = cl((1.25 - X) / 3.2), lar = X > .85 ? Math.sqrt(max(0, 1 - Math.pow((X - .85) / 1.05, 2))) * .86 : .86 * Math.pow(1 - k, .55), on = (nz(X * .22 + T, .3) - .5) * .9 * k, D = REC[e.rec](X * e.fibra * .22 + T * 2), d = lar - abs(y - on) - (nz(X * .28 + T * 2, y * .35) - .3) * 1.15 * k * (.5 + e.sopro * .6) - D * e.barba * .34 * k; TX = nz(X * .3 + T * 2, y * .8); return min(d, (2 - abs(X)) * 2); } },
};
let TX = 0;
export function quadro(tp, est, i) { const D = DES[tp], e = EST[est], { w, h } = D, p = new Uint8ClampedArray(w * h * 4), C = e.c.map(hx), T = i / (tp === 'lingua' || tp === 'cometa' ? D.n : D.n - 1); for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) { const d = D.f((x + .5) / w * 2 - 1, (y + .5) / h * 2 - 1, T, e); if (d <= -.012) continue; const al = vai(-.012, .014, d), bd = 1 - vai(.03, .115, d), fio = vai(0, .02, d) * (1 - vai(.026, .05, d)), tx = vai(.45, .85, TX); for (let j = 0; j < 3; j++) { let v = lerp(C[0][j], C[1][j], tx); v = lerp(v, C[2][j], bd); p[o + j] = lerp(v, C[3][j], fio * .85); } p[o + 3] = al * 255 * (tp === 'lingua' ? vai(0, .3, 1 - (y + .5) / h) : 1); } return { p, w, h }; }
export const FS = 150, FN = 7;
// veste uma silhueta com a matéria: f.d = distância até a borda, f.ln = linhas de dentro
export function figQuadro(est, f, i) { const e = EST[est], C = e.c.map(hx), p = new Uint8ClampedArray(FS * FS * 4), T = i / (FN - 1); for (let y = 0, j = 0; y < FS; y++) for (let x = 0; x < FS; x++, j++) { if (!f.d[j] && !f.ln[j]) continue; const n = nz(x / 90, y / 90 + T * .3), d = (f.ln[j] ? 2.6 : f.d[j]) - max(0, T * 1.2 - n) * 24; if (d <= 0) continue; const bd = f.ln[j] ? 1 : 1 - vai(1, 4, d), fio = vai(0, 1, d) * (1 - vai(1.2, 2.4, d)), tx = vai(.45, .8, nz(x / 50, y / 34)), o = j * 4; for (let z = 0; z < 3; z++) p[o + z] = lerp(lerp(lerp(C[0][z], C[1][z], tx), C[2][z], bd), C[3][z], fio * .85); p[o + 3] = min(1, d) * 255; } return { p, w: FS, h: FS }; }
export function distancia(p) { const d = new Float32Array(FS * FS), ln = new Uint8Array(FS * FS); for (let i = 0; i < d.length; i++) { const dentro = p[i * 4 + 3] > 130, claro = p[i * 4] > 120; d[i] = dentro && claro ? 99 : 0; ln[i] = dentro && !claro ? 1 : 0; } for (let y = 1; y < FS - 1; y++) for (let x = 1; x < FS - 1; x++) { const i = y * FS + x; d[i] = min(d[i], d[i - 1] + 1, d[i - FS] + 1, d[i - FS - 1] + 1.4, d[i - FS + 1] + 1.4); } for (let y = FS - 2; y > 0; y--) for (let x = FS - 2; x > 0; x--) { const i = y * FS + x; d[i] = min(d[i], d[i + 1] + 1, d[i + FS] + 1, d[i + FS + 1] + 1.4, d[i + FS - 1] + 1.4); } return { d, ln }; }

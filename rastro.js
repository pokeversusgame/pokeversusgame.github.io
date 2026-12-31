// rastro.js — v197: golpe com matéria. Miolo escuro com textura, só a borda acesa; marca no chão; pedaços que voam e ficam no ar.
// As folhas são calculadas ponto a ponto uma vez (rastro_conta.js, no ajudante rastro_of.js) e depois é só colar. Nada de luz somada: não clareia a tela. Só desenho.
import { TAU, PI, sin, cos, abs, max, min, cl, lerp, sai, vai, hs } from './px_traco.js';
import { OPC } from './pxopc.js';
import { figura } from './px_figuras.js';
import { LEVE, solta } from './leve.js';
import { EST, DES, FS, FN, quadro, figQuadro, distancia } from './rastro_conta.js';
export { EST };
// guarda de folhas: a menos usada sai primeiro e devolve a memória na hora. TETO em bytes
const CX = new Map(), TETO = (LEVE ? 22 : 46) * 1048576; let soma = 0, n0 = 0;
const nova = (ch, tp, est, nome) => { const w = tp === 'fig' ? FS : DES[tp].w, h = tp === 'fig' ? FS : DES[tp].h, n = tp === 'fig' ? FN : DES[tp].n, f = { ch, tp, est, nome, n, q: Array(n).fill(null), ped: 0, peso: w * h * 4 * n, uso: ++n0 }; CX.set(ch, f); soma += f.peso;
  while (soma > TETO && CX.size > 3) { let v = null; for (const x of CX.values()) if (x !== f && (!v || x.uso < v.uso)) v = x; CX.delete(v.ch); soma -= v.peso; v.fora = 1; v.q.forEach(solta); } return f; };
function folha(tp, est, nome) { const ch = tp === 'fig' ? 'fig' + nome + '|' + est : tp + '|' + est; const f = CX.get(ch); if (f) { f.uso = ++n0; return f; } return nova(ch, tp, est, nome); }
// pedidos: o ajudante faz a conta; sem ajudante, a própria página faz um quadro de cada vez, com folga entre eles
let OF = null, conta = 0, anda = false; const ESPERA = new Map(), fila = [], SIL = new Map();
const guarda = (f, i, p, w, h) => { if (f.fora) return; const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(p, w, h), 0, 0); f.q[i] = c; };
function silhueta(nome) { let s = SIL.get(nome); if (s) return s; const c = document.createElement('canvas'); c.width = c.height = FS; const k = c.getContext('2d', { willReadFrequently: true }); if (PROPRIA[nome]) { k.save(); k.translate(FS / 2, FS / 2); k.scale(FS * .47, FS * .47); k.fillStyle = '#fff'; PROPRIA[nome](k); k.restore(); } else figura(k, nome, FS / 2, FS / 2, FS * (GRANDE[nome] || .33), 0, ['#000000', '#ffffff', '#ffffff', '#ffffff', '#ffffff'], { u: 1 }); const p = k.getImageData(0, 0, FS, FS).data; solta(c); if (OF) OF.postMessage({ sil: p, nome }); SIL.set(nome, s = OF ? { ok: 1 } : distancia(p)); return s; }
function local() { const j = fila.shift(); if (!j) { anda = false; return; } const [f, i] = j; if (!f.fora && !f.q[i]) { const r = f.tp === 'fig' ? figQuadro(f.est, silhueta(f.nome), i) : quadro(f.tp, f.est, i); guarda(f, i, r.p, r.w, r.h); } setTimeout(local, 12); }
function pede(f) { if (f.ped) return; f.ped = 1; if (f.tp === 'fig') silhueta(f.nome); const o = []; for (const p of [4, 2, 1]) for (let i = 0; i < f.n; i += p) if (!o.includes(i)) o.push(i);   // primeiro alguns quadros espalhados, depois os do meio
  for (const i of o) if (OF) { const id = ++conta; ESPERA.set(id, [f, i]); OF.postMessage({ id, tp: f.tp, est: f.est, nome: f.nome, i }); } else { fila.push([f, i]); if (!anda) { anda = true; setTimeout(local, 0); } } }
try { if (typeof document !== 'undefined' && typeof Worker !== 'undefined') { OF = new Worker(new URL('./rastro_of.js', import.meta.url), { type: 'module' }); const cai = () => { if (!OF) return; OF = null; SIL.clear(); for (const j of ESPERA.values()) fila.push(j); ESPERA.clear(); if (!anda) { anda = true; setTimeout(local, 0); } }; OF.onerror = cai; OF.onmessage = e => { const m = e.data, j = ESPERA.get(m.id); if (m.erro) return cai(); ESPERA.delete(m.id); if (j) guarda(j[0], j[1], new Uint8ClampedArray(m.p), m.w, m.h); }; } } catch (e) { OF = null; }
export const pronto = () => !ESPERA.size && !fila.length;
export const memoria = () => [CX.size, Math.round(soma / 1048576)];
export function aquece(est, quais = Object.keys(DES)) { for (const tp of quais) pede(folha(tp, est)); }
const vizinho = (f, i) => { if (f.q[i]) return f.q[i]; pede(f); for (let d = 1; d < f.n; d++) { const c = f.q[i - d] || f.q[i + d]; if (c) return c; } return null; };   // ainda não chegou: usa o mais perto, ou nada; nunca para a luta para calcular
function pega(tp, est, u) { const f = folha(tp, est), n = f.n; return vizinho(f, tp === 'lingua' || tp === 'cometa' ? Math.floor((u - Math.floor(u)) * n) % n : Math.round(cl(u) * (n - 1))); }
const cola = (k, c, x, y, w, h, a, vira) => { if (!c) return; k.save(); k.translate(x, y); k.rotate(a); if (vira) k.scale(1, -1); k.drawImage(c, -w / 2, -h / 2, w, h); k.restore(); };
// ---------------------------------------------------------------- o que as cenas usam
export const golpeArco = (k, est, x, y, R, a, u, vira) => { if (u > 0 && u < 1) cola(k, pega('arco', est, u), x, y, R * 2, R * 2, a, vira); };
export const marcaChao = (k, est, x, y, R, u, ach = .5) => { const c = u > 0 && u < 1 && pega('marca', est, u); if (c) { k.save(); k.globalAlpha *= 1 - vai(.8, 1, u); k.drawImage(c, x - R, y - R * ach, R * 2, R * 2 * ach); k.restore(); } };
export const linguas = (k, est, E, R, h, u, t, n, lado, ach = .5) => { const g = sai(u * 5) * (1 - vai(.35, .9, u)); if (g < .04) return; for (let i = 0; i < n; i++) { const a = (i + .5 * hs(i, E.sd)) / n * TAU, s = sin(a); if ((s >= 0 ? 1 : 0) !== lado) continue; const z = hs(i, E.sd + 2), H = h * g * (.36 + .95 * z * z + .2 * z) * (lado ? .72 : 1.1), w = min(H * (est === 'folha' ? .3 : .56), h * .5) + h * .05; const c = pega('lingua', est, t * 1.9 + hs(i, 4)); if (!c) return; k.save(); k.translate(E.x + cos(a) * R, E.gy + s * R * ach); k.rotate(cos(a) * .42 + (z - .5) * .3); k.drawImage(c, -w / 2, -H * .93, w, H); k.restore(); } };
// figura grande de sombra: pega a silhueta de um desenho nosso, mede a distância até a borda e veste com a matéria; depois ela se desfaz
// silhuetas próprias (de -1 a 1): mão fantasma de garras longas e cabeça de dragão de boca aberta, virada para a direita
const PROPRIA = {
  mao(k) { k.beginPath(); k.moveTo(-.34, .98); k.quadraticCurveTo(-.2, .6, -.42, .3); k.quadraticCurveTo(-.62, .12, -.96, .06); k.quadraticCurveTo(-.7, -.1, -.4, -.02); k.quadraticCurveTo(-.5, -.45, -.62, -.8); k.quadraticCurveTo(-.3, -.5, -.18, -.14); k.quadraticCurveTo(-.18, -.6, -.14, -.98); k.quadraticCurveTo(.08, -.55, .08, -.14); k.quadraticCurveTo(.2, -.55, .38, -.88); k.quadraticCurveTo(.42, -.45, .32, -.04); k.quadraticCurveTo(.55, -.3, .84, -.52); k.quadraticCurveTo(.74, -.1, .5, .24); k.quadraticCurveTo(.3, .6, .44, .98); k.quadraticCurveTo(.2, .8, .06, .97); k.quadraticCurveTo(-.1, .8, -.34, .98); k.fill();
    k.strokeStyle = '#000'; k.lineWidth = .045; for (const [a, b, c, d] of [[-.3, .12, -.2, .34], [-.04, .06, -.02, .34], [.2, .08, .16, .34]]) { k.beginPath(); k.moveTo(a, b); k.lineTo(c, d); k.stroke(); } },
  dragao(k) { k.beginPath(); k.moveTo(-.95, .75); k.quadraticCurveTo(-.85, .1, -.5, -.18); k.lineTo(-.98, -.42); k.lineTo(-.44, -.42); k.lineTo(-.72, -.92); k.quadraticCurveTo(-.2, -.75, .02, -.44); k.quadraticCurveTo(.4, -.42, .66, -.24); k.lineTo(.78, -.36); k.quadraticCurveTo(.98, -.12, .94, .06); k.lineTo(.8, .02); k.lineTo(.74, .24); k.lineTo(.62, .04); k.lineTo(.5, .2); k.lineTo(.4, .05); k.lineTo(.26, .16); k.lineTo(.12, .08); k.quadraticCurveTo(.1, .3, .3, .42); k.lineTo(.4, .26); k.lineTo(.5, .46); k.lineTo(.62, .3); k.lineTo(.78, .52); k.quadraticCurveTo(.6, .74, .28, .72); k.quadraticCurveTo(0, .72, -.2, .5); k.lineTo(-.16, .82); k.lineTo(-.42, .56); k.lineTo(-.5, .95); k.lineTo(-.68, .66); k.closePath(); k.fill();
    k.fillStyle = '#000'; k.beginPath(); k.moveTo(.1, -.2); k.lineTo(.42, -.12); k.lineTo(.2, -.05); k.fill(); k.beginPath(); k.arc(.8, -.17, .04, 0, TAU); k.fill(); k.strokeStyle = '#000'; k.lineWidth = .04; k.beginPath(); k.moveTo(-.4, -.05); k.quadraticCurveTo(-.2, .2, -.3, .5); k.stroke(); },
};
const GRANDE = { passaro: .27, olho: .27, caveira: .27, punho: .27 };
export const vulto = (k, est, nome, x, y, s, a, u, dir = 1, al = .92) => { if (u <= 0 || u >= 1) return; const g = .55 + .45 * sai(u * 5), c = vizinho(folha('fig', est, nome), Math.round(vai(.46, 1, u) * (FN - 1))); if (!c) return; k.save(); k.globalAlpha *= al * min(1, u * 9); k.translate(x, y); k.rotate(a); k.scale(dir, 1); k.drawImage(c, -s * g, -s * g, s * 2 * g, s * 2 * g); k.restore(); };
export const aqueceVulto = (est, nome) => pede(folha('fig', est, nome));
export const estouro = (k, est, x, y, R, u, a = 0, ach = 1) => { const c = u > 0 && u < 1 && pega('estouro', est, u); if (c) { k.save(); k.translate(x, y); k.scale(1, ach); k.rotate(a); k.drawImage(c, -R, -R, R * 2, R * 2); k.restore(); } };
// cometa solto: cabeça em (x, y), virado para a
export const cometaEm = (k, est, x, y, s, a, t, al = 1) => { const c = pega('cometa', est, t * 2.4); if (!c || al < .02) return; k.save(); k.globalAlpha *= al; k.translate(x, y); k.rotate(a); if (cos(a) < 0) k.scale(1, -1); k.drawImage(c, -s * 2.75, -s, s * 4, s * 2); k.restore(); };
export const cometaCorpo = (k, est, E, s, t, al = 1) => cometaEm(k, est, E.x, E.y, s, E.a, t, al);
// uma língua sozinha: pé em (x, y), altura H, largura w, inclinada por a (0 = para cima)
export const temLingua = est => !!pega('lingua', est, 0);
export const linguaEm = (k, est, x, y, w, H, a, ph) => { if (H < 3) return; const c = pega('lingua', est, ph); if (!c) return; k.save(); k.translate(x, y); if (a) k.rotate(a); k.drawImage(c, -w / 2, -H * .93, w, H); k.restore(); };
// rachaduras escuras no chão, com um fio aceso por dentro que apaga
export const rachas = (k, est, x, y, R, u, sd, n = 7, ach = .5) => { if (u <= 0 || u >= 1) return; const g = sai(u * 4), al = 1 - vai(.7, 1, u), C = EST[est].c; k.save(); k.translate(x, y); k.scale(1, ach); k.lineJoin = 'round'; k.globalAlpha *= al; for (const [w, cor, aa] of [[.11, C[0], 1], [.045, C[2], 1 - vai(.25, .75, u)]]) { if (aa <= .02) continue; k.strokeStyle = cor; k.save(); k.globalAlpha *= aa; for (let i = 0; i < n; i++) { const a0 = (i + hs(i, sd) * .7) / n * TAU, L = R * (.65 + .45 * hs(i, sd + 1)) * g; let px = 0, py = 0; for (let j = 1; j <= 5; j++) { const r = L * j / 5, a = a0 + (hs(i * 7 + j, sd) - .5) * .5, X = cos(a) * r, Y = sin(a) * r; k.lineWidth = R * w * (1.15 - j / 5); k.beginPath(); k.moveTo(px, py); k.lineTo(X, Y); k.stroke(); px = X; py = Y; } } k.restore(); } k.restore(); };
const FORMA = { // contorno de cada pedaço, em 72 x 34
  pena: (k, v) => { k.moveTo(-32, 0); k.quadraticCurveTo(-8, -14, 30, -3 - v * 3); for (let i = 0; i < 4; i++) { k.lineTo(20 - i * 11, 7 + (i & 1) * 2); k.lineTo(17 - i * 11, 3); } },
  folha: (k, v) => { k.moveTo(-30, 0); k.quadraticCurveTo(-4, -15 - v * 2, 30, 0); k.quadraticCurveTo(-4, 13, -30, 0); },
  brasa: (k, v) => { k.moveTo(-22, 2); k.quadraticCurveTo(-6, -11, 24, -2 - v * 3); k.quadraticCurveTo(4, 11, -22, 2); },
  gota: (k, v) => { k.moveTo(-26, 0); k.quadraticCurveTo(0, -5, 8, -9 - v); k.arc(12, 0, 10, -1.9, 1.9); k.quadraticCurveTo(0, 5, -26, 0); },
  faisca: (k, v) => { k.moveTo(-32, 3); k.lineTo(-4, -9 - v * 2); k.lineTo(-1, -1); k.lineTo(32, -5); k.lineTo(4, 10); k.lineTo(0, 3); },
  lasca: (k, v) => { k.moveTo(-28, 1); k.lineTo(-8, -9 - v * 3); k.lineTo(31, -1); k.lineTo(-4, 9); },
  escama: (k, v) => { k.moveTo(-20, 0); k.quadraticCurveTo(-8, -14, 8, -11 - v); k.lineTo(26, 0); k.lineTo(8, 11); k.quadraticCurveTo(-8, 14, -20, 0); },
  pedra: (k, v) => { k.moveTo(-18, -4); k.lineTo(-6, -13); k.lineTo(12, -10 - v * 2); k.lineTo(20, 2); k.lineTo(8, 13); k.lineTo(-14, 10); },
  crescente: (k, v) => { k.moveTo(-26, 9); k.quadraticCurveTo(0, -25 - v * 2, 26, 9); k.quadraticCurveTo(0, -7, -26, 9); },
  bolha: (k, v) => { k.arc(0, 0, 12 - v * 3, 0, TAU); },
  farpa: (k, v) => { k.moveTo(-32, 2); k.lineTo(6, -7 - v * 3); k.lineTo(32, -2); k.lineTo(2, 6); },
  lamina: (k, v) => { k.moveTo(-26, 7); k.lineTo(-18, -8); k.lineTo(26, -9 + v * 3); k.lineTo(16, 8); },
  asa: (k, v) => { k.moveTo(-28, 5); k.quadraticCurveTo(-10, -16 - v, 22, -10); k.quadraticCurveTo(34, -2, 14, 5); k.quadraticCurveTo(-6, 11, -28, 5); },
  estrela: (k, v) => { for (let i = 0; i < 8; i++) { const r = i % 2 ? 4.5 : 15 - v * 2, a = i / 8 * TAU; k.lineTo(cos(a) * r * (i % 4 ? 1 : 1.7), sin(a) * r); } },
  nota: (k, v) => { k.ellipse(-9, 7, 8, 6, -.4, 0, TAU); k.moveTo(-3, 6); k.lineTo(-1, -14); k.lineTo(17, -11 - v * 2); k.lineTo(17, -4); k.lineTo(2, -7); k.lineTo(0, 8); },
};const PC = {}; function peca(est, v) { const ch = est + v; if (PC[ch]) return PC[ch]; const c = document.createElement('canvas'); c.width = 72; c.height = 34; const k = c.getContext('2d'), [a, b, d, f] = EST[est].c, tp = EST[est].peca; k.translate(36, 17); k.lineJoin = 'round'; k.beginPath(); FORMA[tp](k, v);
  k.closePath(); k.fillStyle = tp === 'brasa' || tp === 'pedra' || tp === 'lasca' ? b : a; k.fill(); k.lineWidth = 2.6; k.strokeStyle = d; k.stroke(); k.lineWidth = 1.6; k.strokeStyle = tp === 'pena' || tp === 'folha' ? b : f; k.beginPath(); if (tp === 'bolha' || tp === 'gota') k.arc(tp === 'gota' ? 12 : 0, 0, 6, -2.4, -1.2); else { k.moveTo(-14, 0); k.quadraticCurveTo(0, -4, 13, -1); } k.stroke(); return PC[ch] = c; }
const PESO = { gota: 1, pedra: 1, lasca: 1, escama: 1, lamina: 1 }; export const pedaco = (k, est, i, x, y, s, a, vir = 1) => cola(k, peca(est, i & 1), x, y, s * 1.5, s * .71 * vir, a, 0);
// pedaços: saem na direção do golpe, freiam no ar e descem balançando
export const pedacos = (k, est, E, u, n, t, r = 2) => { if (OPC.calmo) n = n >> 1; k.save(); const g0 = k.globalAlpha; for (let i = 0; i < n; i++) { const h1 = hs(i, E.sd), h2 = hs(i, E.sd + 3), a = E.a + (h1 - .5) * 2.7, v = E.R * r * (.35 + .8 * h2) * sai(u * 1.7), q = max(0, u - .3), x = E.x + cos(a) * v + sin(t * 4 + i * 2) * E.R * .16 * q * 3, y = E.y + sin(a) * v * .7 - E.R * .7 * sin(min(1, u * 1.6) * PI) * h1 + ((est === 'fogo' ? -q * 1.3 : PESO[EST[est].peca] ? q * q * 5 : q * q * 2.2) * E.R), s = E.R * (.4 + .36 * h2) * (est === 'fogo' ? .62 * (1 - u * .6) : 1); k.globalAlpha = g0 * (1 - vai(.62 + .3 * h1, 1, u)); cola(k, peca(est, i & 1), x, y, s * 1.5, s * .71 * (.45 + .55 * abs(cos(t * 5 + i))), a + (h2 - .5) * 9 * u, 0); } k.restore(); };

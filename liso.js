import {LEVE, solta} from './leve.js';
// liso.js — v175: tira o "quadrado" do jogo. Recebe um desenho pequeno em pixel art e devolve o mesmo desenho grande e de contorno liso.
// 1) cada degrau de pixel vira linha inclinada: compara as diferenças de cor nas duas diagonais da vizinhança 5x5 (ideia do xBR) e corta o canto na direção da linha mais forte;
// 2) cada pontinho do resultado é decidido por votação dos vizinhos (peso maior perto): os cantos viram curva, a borda sai macia e os tons parecidos se misturam.
// Só desenho. Nada daqui entra nas regras da luta.
export const K = 4;   // quantas vezes maior (1 pixel do desenho vira 4x4)

// corte do canto de baixo à direita: 45 graus, deitado (1:2), em pé (2:1) e os dois juntos. Tabela por subpixel
const TAB = new Map();
function tabela(k) {
  let t = TAB.get(k); if (t) return t; const n = 4, F = [(x, y) => x + y - 1.5, (x, y) => .5 * x + y - 1, (x, y) => 2 * x + y - 2];
  t = [0, 1, 2, 3].map(m => { const o = new Uint8Array(k * k); for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) { let s = 0; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const X = (x + (a + .5) / n) / k, Y = (y + (b + .5) / n) / k; if (F[0](X, Y) > 0 || m & 1 && F[1](X, Y) > 0 || m & 2 && F[2](X, Y) > 0) s++; } o[y * k + x] = s * 2 >= n * n ? 1 : 0; } return o; });
  TAB.set(k, t); return t;
}
const VOTO = new Map();
function votos(k, raio) {
  const ch = k + ':' + raio; let v = VOTO.get(ch); if (v) return v; const R = Math.ceil(raio * k), s = raio * .55; v = [];
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y) / k; if (d <= raio) v.push([x, y, Math.exp(-d * d / (2 * s * s))]); }
  const t = v.reduce((a, q) => a + q[2], 0); v = { x: Int16Array.from(v, q => q[0]), y: Int16Array.from(v, q => q[1]), p: Float32Array.from(v, q => q[2] / t), R }; VOTO.set(ch, v); return v;
}
// d: RGBA de w x h. Devolve RGBA de w*k x h*k. raio = tamanho da curva dos cantos (em pixels do desenho). macio = até que diferença dois tons se misturam no sombreado
export function ampliar(d, w, h, k = K, { raio = .62, macio = 95 } = {}) {
  const M = 3, L = w + M * 2, N = L * (h + M * 2), W = w * k, H = h * k, T = tabela(k);
  const cor = new Uint32Array(N), Y = new Float32Array(N).fill(-260), U = new Float32Array(N), V = new Float32Array(N);   // transparente fica longe de qualquer cor
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (d[i + 3] < 100) continue; const j = (y + M) * L + x + M, r = d[i], g = d[i + 1], b = d[i + 2]; cor[j] = (255 << 24 | r << 16 | g << 8 | b) >>> 0; Y[j] = .299 * r + .587 * g + .114 * b; U[j] = -.169 * r - .331 * g + .5 * b; V[j] = .5 * r - .419 * g - .081 * b; }
  const D = (a, b) => cor[a] === cor[b] ? 0 : !cor[a] || !cor[b] ? 420 : Math.abs(Y[a] - Y[b]) + Math.abs(U[a] - U[b]) * .6 + Math.abs(V[a] - V[b]) * .6;
  const eq = (a, b) => D(a, b) < 15, R = [[1, L], [L, -1], [-1, -L], [-L, 1]], z = k - 1;
  const S = Math.ceil(raio * k), LW = W + S * 2, lab = new Uint32Array(LW * (H + S * 2)), cheio = new Uint8Array(w * h);   // lab = cor escolhida em cada subpixel, com folga na volta
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const e = (y + M) * L + x + M, ce = cor[e]; let liso = 1; for (const o of [1, -1, L, -L, L + 1, L - 1, -L + 1, -L - 1]) if (cor[e + o] !== ce) { liso = 0; break; }
    cheio[y * w + x] = liso; if (ce) for (let b = 0; b < k; b++) { const q = (y * k + b + S) * LW + x * k + S; lab.fill(ce, q, q + k); }
    if (liso) continue;
    for (let q = 0; q < 4; q++) {
      const [r, b] = R[q], f = e + r, hh = e + b; if (cor[f] === ce || cor[hh] === ce) continue;
      const i = e + r + b, c = e + r - b, g = e - r + b, B = e - b, dd = e - r, h5 = hh + b, f4 = f + r, i5 = i + b, i4 = i + r;
      const w1 = D(e, c) + D(e, g) + D(i, h5) + D(i, f4) + 4 * D(hh, f), w2 = D(hh, dd) + D(hh, i5) + D(f, i4) + D(f, B) + 4 * D(e, i); if (w1 >= w2) continue;
      if (!((!eq(f, B) && !eq(f, c)) || (!eq(hh, dd) && !eq(hh, g)) || (eq(e, i) && ((!eq(f, f4) && !eq(f, i4)) || (!eq(hh, h5) && !eq(hh, i5)))) || eq(e, g) || eq(e, c))) continue;
      const ke = D(f, g), ki = D(hh, c), deita = 2 * ke <= ki && cor[g] !== ce && cor[dd] !== cor[g], pe = ke >= 2 * ki && cor[c] !== ce && cor[B] !== cor[c];
      const t = T[(deita ? 1 : 0) | (pe ? 2 : 0)], cp = cor[D(e, f) <= D(e, hh) ? f : hh];
      for (let v = 0; v < k; v++) for (let u = 0; u < k; u++) if (t[v * k + u]) { const X = q === 0 ? u : q === 1 ? z - v : q === 2 ? z - u : v, Z = q === 0 ? v : q === 1 ? u : q === 2 ? z - v : z - u; lab[(y * k + Z + S) * LW + x * k + X + S] = cp; }
    }
  }
  const out = new Uint8ClampedArray(W * H * 4), vt = votos(k, raio), n = vt.p.length, of = new Int32Array(n), P = vt.p, qc = new Uint32Array(12), qp = new Float32Array(12); for (let i = 0; i < n; i++) of[i] = vt.y[i] * LW + vt.x[i];
  const dif = (a, b) => { const r = (a >> 16 & 255) - (b >> 16 & 255), g = (a >> 8 & 255) - (b >> 8 & 255), l = (a & 255) - (b & 255); return Math.abs(.299 * r + .587 * g + .114 * l) + .5 * Math.max(Math.abs(r), Math.abs(l)); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (cheio[y * w + x]) { const ce = cor[(y + M) * L + x + M]; if (!ce) continue; for (let b = 0; b < k; b++) { let q = ((y * k + b) * W + x * k) * 4; for (let a = 0; a < k; a++, q += 4) { out[q] = ce >> 16 & 255; out[q + 1] = ce >> 8 & 255; out[q + 2] = ce & 255; out[q + 3] = 255; } } continue; }
    for (let b = 0; b < k; b++) for (let a = 0; a < k; a++) {
      const c0 = (y * k + b + S) * LW + x * k + a + S; let m = 0; for (let i = 0; i < n; i++) { const c = lab[c0 + of[i]]; let j = 0; while (j < m && qc[j] !== c) j++; if (j === m) { if (m > 11) continue; qc[m] = c; qp[m++] = 0; } qp[j] += P[i]; }
      let i1 = 0; for (let j = 1; j < m; j++) if (qp[j] > qp[i1]) i1 = j; const c1 = qc[i1], p1 = qp[i1]; let i2 = -1; for (let j = 0; j < m; j++) if (j !== i1 && (i2 < 0 || qp[j] > qp[i2])) i2 = j;
      const q = ((y * k + b) * W + x * k + a) * 4; let cr = c1 >> 16 & 255, cg = c1 >> 8 & 255, cb = c1 & 255, al = c1 ? 1 : 0;
      if (i2 >= 0) { const c2 = qc[i2], a2 = c2 ? 1 : 0, sua = c1 && c2 && dif(c1, c2) < macio, p = p1 / (p1 + qp[i2]), t = sua ? p : Math.min(1, .5 + (p - .5) * 3.2);   // t = quanto fica da cor vencedora: borda curta entre cores diferentes, longa entre tons parecidos
        const A = al * t + a2 * (1 - t); if (A > 0) { cr = (cr * al * t + (c2 >> 16 & 255) * a2 * (1 - t)) / A; cg = (cg * al * t + (c2 >> 8 & 255) * a2 * (1 - t)) / A; cb = (cb * al * t + (c2 & 255) * a2 * (1 - t)) / A; } al = A; }
      if (al > 0) { out[q] = cr; out[q + 1] = cg; out[q + 2] = cb; out[q + 3] = al * 255; }
    }
  }
  return out;
}

// ---------- guarda: cada pedaço de folha é alisado uma vez só e fica pronto para os próximos quadros (os mais antigos saem) ----------
let lei = null; const GU = new Map(); let bytes = 0; const TETO = (typeof navigator !== 'undefined' && (navigator.deviceMemory || 8) <= 4 || typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches) ? (LEVE ? 20e6 : 44e6) : 110e6;
export function guarda(ch, faz) { let cv = GU.get(ch); if (cv) { GU.delete(ch); GU.set(ch, cv); return cv; } cv = faz(); if (!cv) return null; GU.set(ch, cv); bytes += cv.width * cv.height * 4;
  while (bytes > TETO && GU.size > 8) { const [k, v] = GU.entries().next().value; GU.delete(k); bytes -= v.width * v.height * 4; setTimeout(solta, 2000, v); } return cv; }   // v187: solta de verdade, 2 s depois (nenhuma tela usa uma pose por mais de 0,15 s)
export function esvazia() { for (const v of GU.values()) setTimeout(solta, 2000, v); GU.clear(); bytes = 0; }
const pixels = (im, x, y, w, h) => { if (!lei) lei = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); const c = lei.canvas; if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); } lei.clearRect(0, 0, w, h); lei.drawImage(im, x, y, w, h, 0, 0, w, h); return lei.getImageData(0, 0, w, h).data; };
// pedaço x,y,w,h de uma imagem em pixel art, alisado e k vezes maior
export function recorte(im, x, y, w, h, k = K, o) { const cv = document.createElement('canvas'); cv.width = w * k; cv.height = h * k; cv.getContext('2d').putImageData(new ImageData(ampliar(pixels(im, x, y, w, h), w, h, k, o), w * k, h * k), 0, 0); return cv; }
let nIm = 0; const IDS = new WeakMap(), id = im => { let i = IDS.get(im); if (!i) IDS.set(im, i = ++nIm); return i; };
const nome = (im, x, y, w, h, k) => id(im) + ':' + x + ',' + y + ',' + w + 'x' + h + '@' + k;
// ---------- oficina: as poses são alisadas em segundo plano (liso_of.js). Aparelho sem esse recurso alisa na hora, como antes ----------
let OF = null; const MANDADA = new Set(), PEDIDO = new Map(), FOLHAS = new Map();
const naHora = () => !OF || typeof window !== 'undefined' && window.__lento === 0;   // teste quadro a quadro: sem espera
// v182: só a página cria a oficina. A oficina também carrega este arquivo: sem o teste de document, cada uma criava outra, sem fim, e o iPhone fechava o jogo
try { if (typeof document !== 'undefined' && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap === 'function') {
  OF = new Worker(new URL('./liso_of.js', import.meta.url), { type: 'module' });
  const fecha = () => { OF = null; PEDIDO.clear(); FOLHAS.clear(); MANDADA.clear(); }; OF.onerror = fecha;
  OF.onmessage = e => { const m = e.data; if (m.erro) return fecha(); if (m.caiu) { MANDADA.delete(m.caiu); return; }
    if (m.falta) { const p = PEDIDO.get(m.falta); PEDIDO.delete(m.falta); if (p) pede(...p); return; }
    PEDIDO.delete(m.ch); if (GU.has(m.ch)) return m.bmp.close && m.bmp.close(); guarda(m.ch, () => m.bmp); };
} } catch { OF = null; }
function pede(im, x, y, w, h, k = K) {
  const ch = nome(im, x, y, w, h, k); if (!OF || GU.has(ch) || PEDIDO.has(ch)) return; const i = id(im); PEDIDO.set(ch, [im, x, y, w, h, k]); let nova = FOLHAS.has(i);
  if (!MANDADA.has(i)) { MANDADA.add(i); FOLHAS.set(i, 1); nova = true; createImageBitmap(im).then(bmp => { FOLHAS.delete(i); OF && OF.postMessage({ i, bmp }, [bmp]); }).catch(() => { OF = null; PEDIDO.clear(); }); }
  OF.postMessage({ ch, i, x, y, w, h, k, nova });
}
// pose pronta; ou null enquanto a oficina trabalha (quem chama desenha a pose simples nesse instante)
export const peca = (im, x, y, w, h, k = K) => { const ch = nome(im, x, y, w, h, k); if (naHora() || GU.has(ch)) return guarda(ch, () => recorte(im, x, y, w, h, k)); pede(im, x, y, w, h, k); return null; };
// adianta as poses de uma fileira (a animação que está começando)
export const adianta = (im, y, w, h, n, k = K) => { if (naHora()) return; for (let i = 0; i < n; i++) pede(im, i * w, y, w, h, k); };
// contorno por fora de uma peça já lisa: a silhueta espalhada em roda, numa cor só. folga = largura em pixels do desenho
export const contornoDe = (im, x, y, w, h, k = K, folga = .8, cor = '#0D0A15') => guarda('c' + id(im) + ':' + x + ',' + y + ',' + w + 'x' + h + '@' + k + folga + cor, () => { const p = peca(im, x, y, w, h, k); if (!p) return null; const F = Math.ceil(folga * k), cv = document.createElement('canvas'); cv.width = p.width + F * 2; cv.height = p.height + F * 2; const c = cv.getContext('2d');
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; c.drawImage(p, F + Math.cos(a) * folga * k, F + Math.sin(a) * folga * k); } c.globalCompositeOperation = 'source-in'; c.fillStyle = cor; c.fillRect(0, 0, cv.width, cv.height); cv._f = F; return cv; });

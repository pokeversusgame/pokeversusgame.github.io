// jatos.js — v149: TODOS os golpes de forma `feixe` (Flamethrower, Hydro Pump, Water Gun, Scald, Ice Beam, Aurora Beam, Psybeam, Signal Beam,
// Dragon Pulse, Flash Cannon, Solar Beam, Hyper Beam, Photon Geyser, Charge Beam, Bubble Beam, Bubble) em pixel art grande, no estilo da referência:
//   - jato GROSSO (0,6 a 0,9 x a altura do Pokémon) feito de formas chapadas com contorno escuro, 3-4 tons, borda ondulante;
//   - CARGA na boca (bola que cresce, faíscas entrando) e, no corpo, movimento forte: labaredas que se soltam, espuma, cristais girando, bolhas, anéis;
//   - PONTA com explosão contínua enquanto bate no alvo (fogo em bolas de pixel + fumaça, espirro, estilhaços de gelo, faíscas, bolhas estourando);
//   - FIM em pedaços: o corpo se parte em blocos que avançam e encolhem, a explosão vai minguando;
//   - LUTA DE FEIXES (b.luta): os dois jatos terminam no ponto de contato e ali sobe uma explosão grande (nuvem de fumaça + bolas das duas cores + estilhaços).
// Tudo em coordenadas do mundo no canvas de pixels (Pix), sem gradiente, sem brilho aditivo, sem criar canvas por quadro, partículas sem estado
// (função do relógio t), então congelar o relógio congela o desenho.
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ease = x => 1 - (1 - x) * (1 - x);
const hash = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- primitivas ----------------
// tubo ao longo de G: hw(u,s) = meia largura, off(u,s) = deslocamento lateral do eixo (u = 0 na boca, 1 na ponta)
function tubo(c, G, hw, off, u0 = 0, u1 = 1, passo = 6) {
  const dx = G.x1 - G.x0, dy = G.y1 - G.y0, L = Math.max(1, Math.hypot(dx, dy)), nx = -dy / L, ny = dx / L;
  const n = Math.max(2, Math.ceil(L * (u1 - u0) / passo)), E = [], D = [];
  for (let i = 0; i <= n; i++) {
    const u = u0 + (u1 - u0) * i / n, s = u * L, h = Math.max(0, hw(u, s)), o = off ? off(u, s) : 0, px = G.x0 + dx * u + nx * o, py = G.y0 + dy * u + ny * o;
    E.push(px + nx * h, py + ny * h); D.push(px - nx * h, py - ny * h);
  }
  c.beginPath(); c.moveTo(E[0], E[1]); for (let i = 2; i < E.length; i += 2) c.lineTo(E[i], E[i + 1]);
  for (let i = D.length - 2; i >= 0; i -= 2) c.lineTo(D[i], D[i + 1]); c.closePath(); c.fill();
}
function eixo(G, u, o = 0) { const dx = G.x1 - G.x0, dy = G.y1 - G.y0, L = Math.max(1, Math.hypot(dx, dy)), nx = -dy / L, ny = dx / L; return [G.x0 + dx * u + nx * o, G.y0 + dy * u + ny * o, nx, ny, L]; }
function gota(c, x, y, a, len, r) { c.beginPath(); c.moveTo(x + Math.cos(a) * len, y + Math.sin(a) * len); c.arc(x, y, r, a + Math.PI / 2, a + Math.PI * 1.5); c.closePath(); c.fill(); }
function gotaCam(c, x, y, a, len, r, P, borda = 3) {   // gota em camadas: contorno, corpo, miolo
  c.fillStyle = P[0]; gota(c, x, y, a, len + borda, r + borda);
  c.fillStyle = P[1]; gota(c, x, y, a, len, r);
  if (P[2]) { c.fillStyle = P[2]; gota(c, x - Math.cos(a) * r * .15, y - Math.sin(a) * r * .15, a, len * .62, r * .5); }
}
function losango(c, x, y, a, comp, larg) {
  const ca = Math.cos(a), sa = Math.sin(a); c.beginPath(); c.moveTo(x + ca * comp, y + sa * comp); c.lineTo(x - sa * larg, y + ca * larg);
  c.lineTo(x - ca * comp, y - sa * comp); c.lineTo(x + sa * larg, y - ca * larg); c.closePath(); c.fill();
}
function bola(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(.5, r), 0, TAU); c.fill(); }
function floco(c, x, y, r, a, cor) { c.strokeStyle = cor; c.lineCap = 'round'; c.lineWidth = Math.max(1.4, r * .34); c.beginPath(); for (let i = 0; i < 3; i++) { const g = a + i * Math.PI / 3, X = Math.cos(g) * r, Y = Math.sin(g) * r; c.moveTo(x - X, y - Y); c.lineTo(x + X, y + Y); } c.stroke(); }
function brilho4(c, x, y, r) { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = i % 2 ? r * .26 : r; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } c.fill(); }
function quad(c, x, y, s, cor, borda, cb) { if (s < 1) return; const r = s * .55; if (borda) { c.fillStyle = cb; c.beginPath(); c.arc(x, y, r + borda * .8, 0, 7); c.fill(); } c.fillStyle = cor; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
function anel(c, x, y, ang, rx, ry, cor, lw) { c.save(); c.translate(x, y); c.rotate(ang); c.strokeStyle = cor; c.lineWidth = lw; c.beginPath(); c.ellipse(0, 0, Math.max(1, rx), Math.max(1, ry), 0, 0, TAU); c.stroke(); c.restore(); }
function estrela(c, x, y, r, n, rot, fund) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * TAU, q = i % 2 ? r * fund : r; i ? c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }
// aglomerado de bolas com 4 tons (contorno, corpo, claro, miolo): fogo, fumaça, espuma. L = [[x,y,r],...]
function nuvem(c, L, P) {
  c.fillStyle = P[0]; for (const [x, y, r] of L) bola(c, x, y, r + 3);
  c.fillStyle = P[1]; for (const [x, y, r] of L) bola(c, x, y, r);
  c.fillStyle = P[2]; for (const [x, y, r] of L) bola(c, x - r * .18, y - r * .26, r * .66);
  if (P[3]) { c.fillStyle = P[3]; for (const [x, y, r] of L) bola(c, x - r * .28, y - r * .38, r * .32); }
}
// partículas cíclicas sem estado: fn(i, fase 0..1, r1, r2, r3) — cada ciclo sorteia de novo
function prt(n, t, per, seed, fn) { for (let i = 0; i < n; i++) { const u = t / per + hash(i * 3.17 + seed), cy = Math.floor(u), s = i * 11.3 + cy * 7.9 + seed; fn(i, u - cy, hash(s + 1), hash(s + 2), hash(s + 3)); } }

// ---------------- paletas (contorno, escuro, médio, claro, miolo) — pensadas para o filtro de 5 níveis por canal ----------------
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
const FUMACA = ['#2E3342', '#8A91A6', '#CDD3E2', '#F4F7FF'], ESPUMA = ['#2A6FC0', '#9ED4FF', '#E0F4FF', '#FFFFFF'], BRASA = ['#3A0C06', '#8A2A12', '#C8501E', '#FF9A22'];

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
  'Solar Beam': { k: 'luz', p: 'solar', w: .92, b: 'luz', brilho: 1 },
  'Hyper Beam': { k: 'luz', p: 'hyper', w: .9, b: 'luz', aneis: 1, duro: 1, fogo: 1 },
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

// ---------------- CORPOS ----------------
// X: contexto {c, G (até a ponta visível), t, P, S, W, up, a/b (trecho de u deste pedaço), mod(u), tb(cor,hw,off,u0,u1,passo,pad)}
function linguasFogo(X, perfil, treme, off, esp, v, n) {   // labaredas em escama: correm da boca à ponta, alternando os lados, e se soltam para fora
  const { G, t } = X, L = G.len2, lab = [];
  for (let k = 0; k < n; k++) {
    const s = (k * esp + t * v) % (L + esp) - esp * .5, u = s / L; if (s < X.W * .25 || u > .97 || !X.dentro(u)) continue;
    const lado = k % 2 ? 1 : -1, h = perfil(u) * treme(s, 0) * X.mod(u), sol = clamp((u - .15) * 1.2) * hash(k + Math.floor(t * 2 + k)) , [x, y] = eixo(G, u, off(u, s) + lado * h * (.55 + sol * .5));
    const grow = Math.min(1, u * 2.6);
    lab.push([x, y, G.ang + lado * (.78 + sol * .5) + Math.sin(t * 19 + k) * .1, h * 1.1 * grow * (1 - sol * .3), h * .46 * grow * (1 - sol * .3)]);
  }
  return lab;
}
function corpoChama(X) {
  const { c, G, t, P } = X, L = G.len2, W = X.W;
  const perfil = u => { const s = u * L; return W / 2 * (.16 + .84 * Math.sin(Math.min(1, s / 70) * Math.PI / 2) * (1 + .1 * Math.sin(Math.min(1, u) * Math.PI * .9))); };
  const treme = (s, ph) => 1 + .1 * Math.sin(s * .08 - t * 32 + ph) + .05 * Math.sin(s * .19 - t * 49 + ph * 2);
  const off = (u, s) => Math.sin(s * .02 - t * 7) * W * .06 * u;
  const hw = (k, ph) => (u, s) => perfil(u) * treme(s, ph) * k;
  // bolotas de fogo nas bordas: o contorno do jato fica em bolas, não liso
  const esp = W * .4, v = Math.max(260, L * 2), n = Math.ceil(L / esp) + 2, lum = [];
  for (let k = 0; k < n; k++) {
    const s = (k * esp + t * v) % (L + esp) - esp * .5, u = s / L; if (s < W * .25 || u > .99 || !X.dentro(u)) continue;
    const lado = k % 2 ? 1 : -1, h = perfil(u) * treme(s, 0) * X.mod(u), [x, y] = eixo(G, u, off(u, s) + lado * h * .66);
    lum.push([x, y, h * (.3 + .12 * hash(k * 3 + Math.floor(t * 5))) * Math.min(1, u * 3)]);
  }
  const lab = linguasFogo(X, perfil, treme, off, W * .52, Math.max(240, L * 1.9), Math.ceil(L / (W * .52)) + 2);
  X.tb(P.o, hw(1, 0), off, 0, 1, 6, 5);
  c.fillStyle = P.o; for (const [x, y, r] of lum) bola(c, x, y, r + 5);
  for (const [x, y, a, len, r] of lab) { c.fillStyle = P.o; gota(c, x, y, a, len + 5, r + 5); }
  X.tb(P.d, hw(1, 0), off, 0, 1, 6);
  c.fillStyle = P.d; for (const [x, y, r] of lum) bola(c, x, y, r);
  c.fillStyle = P.m; for (const [x, y, r] of lum) bola(c, x - r * .1, y - r * .25, r * .62);
  for (const [x, y, a, len, r] of lab) { c.fillStyle = P.d; gota(c, x, y, a, len, r); c.fillStyle = P.m; gota(c, x - Math.cos(a) * r * .1, y - Math.sin(a) * r * .1, a, len * .7, r * .62); c.fillStyle = P.l; gota(c, x - Math.cos(a) * r * .2, y - Math.sin(a) * r * .2, a, len * .38, r * .3); }
  X.tb(P.m, hw(.68, 1.3), off, .02, .98);
  X.tb(P.l, hw(.44, 2.1), off, .03, .96);
  X.tb(P.c, (u, s) => perfil(u) * .2, off, .04, .85);
  // brasas que saem do jato e sobem
  prt(9, t, .8, 3, (i, ph, r1, r2) => { const u = .25 + .7 * r1; if (!X.dentro(u)) return; const lado = r2 < .5 ? 1 : -1, h = perfil(u) * X.mod(u), [x, y] = eixo(G, u, lado * (h + 6 + ph * 34));
    quad(c, x, y - ph * ph * 40, (1 - ph * .6) * 9, ph < .5 ? P.l : P.m, 2, P.o); });
}
function corpoJato(X) {
  const { c, G, t, P, S } = X, L = G.len2, W = X.W, fino = S.fino, up = X.up;
  const base = u => W * .5 * (.3 + .7 * Math.min(1, u * L / 55));
  const hw = (u, s) => base(u) * (1 + .13 * Math.sin(s * .045 - t * 20) + .07 * Math.sin(s * .12 - t * 34 + 1));
  const off = (u, s) => Math.sin(s * .028 - t * 11) * W * .08 * Math.min(1, u * 3);
  X.tb(P.o, hw, off, 0, 1, 6, 4);
  X.tb(P.d, hw, off, 0, 1, 6);
  X.tb(P.m, (u, s) => hw(u, s) * .74, (u, s) => off(u, s) + up * hw(u, s) * .14, .01, 1);
  if (!fino) X.tb(P.l, (u, s) => hw(u, s) * .46, (u, s) => off(u, s) + up * hw(u, s) * .22, .02, 1);
  X.tb(P.c, (u, s) => hw(u, s) * (fino ? .3 : .17), (u, s) => off(u, s) + up * hw(u, s) * .26, .03, 1);
  // ondas: crescentes brancos correndo pelas bordas
  const n = Math.ceil(L / (fino ? 60 : 44)) + 1;
  for (let k = 0; k < n; k++) {
    const s = (k * (fino ? 60 : 44) + t * 820) % L, u = s / L; if (!X.dentro(u)) continue;
    const lado = k % 2 ? 1 : -1, h = hw(u, s) * X.mod(u), [x, y] = eixo(G, u, off(u, s) + lado * h * .8), r = Math.max(3, h * (.2 + .14 * hash(k + 4)));
    c.fillStyle = P.o; bola(c, x, y, r + 3); c.fillStyle = P.l; bola(c, x, y, r); c.fillStyle = P.c; bola(c, x - r * .2, y - r * .25, r * .5);
  }
  c.strokeStyle = P.c; c.lineWidth = 4; c.lineCap = 'butt';
  for (let k = 0; k < Math.ceil(L / 34) + 1; k++) { const s = (k * 34 + t * 1150) % L, u = s / L, u2 = Math.min(1, (s + 22) / L); if (!X.dentro(u) || !X.dentro(u2)) continue; const o = off(u, s) + (hash(k * 3) - .5) * hw(u, s) * X.mod(u) * 1.1, [xa, ya] = eixo(G, u, o), [xb, yb] = eixo(G, u2, o); c.beginPath(); c.moveTo(xa, ya); c.lineTo(xb, yb); c.stroke(); }
  // gotas que saem do jato
  prt(fino ? 8 : 16, t, .5, 2, (i, ph, r1, r2, r3) => { const u = .12 + .85 * r1; if (!X.dentro(u)) return; const lado = r2 < .5 ? 1 : -1, [x0, y0, nx, ny] = eixo(G, u, 0), h = base(u) * X.mod(u), d = h * .9 + ph * 70 * (.6 + r3);
    quad(c, x0 + nx * lado * d + Math.cos(G.ang) * ph * 60, y0 + ny * lado * d + ph * ph * 44, (1 - ph) * 8 + 2, ph < .6 ? P.l : P.c, 2, P.d); });
  if (S.vapor) prt(10, t, 1.1, 7, (i, ph, r1, r2) => { const u = .1 + .85 * r1; if (!X.dentro(u)) return; const [x, y] = eixo(G, u, (r2 - .5) * base(u) * 1.2), r = (7 + 12 * ph) * (1 - ph * .5); nuvem(c, [[x + ph * 20, y - 10 - ph * 70, r]], FUMACA); });
}
function corpoCristal(X) {
  const { c, G, t, P, S } = X, L = G.len2, W = X.W, up = X.up;
  const base = u => W * .5 * (.3 + .7 * Math.min(1, u * L / 55)) * .72;
  const hw = (u, s) => base(u) * (1 + .1 * Math.sin(s * .06 - t * 24) + .05 * Math.sin(s * .17 - t * 38));
  const off = (u, s) => Math.sin(s * .035 - t * 13) * W * .1 * Math.min(1, u * 3);
  X.tb(P.o, hw, off, 0, 1, 6, 4);
  if (S.arco) {   // Aurora Beam: faixas de cor que correm
    const AR = ['#FF5A5A', '#FFA03C', '#FFE84A', '#5AE88A', '#4AD8F0', '#5A78FF', '#C05AFF'], esp = 30, n = Math.ceil(L / esp) + 1;
    for (let k = 0; k < n; k++) { const s0 = (k * esp + t * 380) % (L + esp) - esp, u0 = Math.max(0, s0 / L), u1 = Math.min(1, (s0 + esp + 2) / L); if (u1 <= u0) continue; X.tb(AR[((k - Math.floor(t * 12)) % 7 + 7) % 7], hw, off, u0, u1, 4); }
  } else X.tb(P.d, hw, off, 0, 1, 6);
  X.tb(P.m, (u, s) => hw(u, s) * .68, (u, s) => off(u, s) + up * hw(u, s) * .16, .01, 1);
  X.tb(P.l, (u, s) => hw(u, s) * .4, (u, s) => off(u, s) + up * hw(u, s) * .2, .02, 1);
  X.tb(P.c, (u, s) => hw(u, s) * .16, (u, s) => off(u, s) + up * hw(u, s) * .24, .03, 1);
  // cristais crescendo nas bordas, girando
  const esp = 30, n = Math.ceil(L / esp) + 1;
  for (let k = 0; k < n; k++) {
    const s = (k * esp + t * 300) % (L + esp) - esp * .3, u = s / L; if (u > .97 || s < 20 || !X.dentro(u)) continue;
    const lado = k % 2 ? 1 : -1, h = hw(u, s) * X.mod(u), cr = Math.min(1, s / 60) * (.8 + .5 * hash(k + 3)), [x, y] = eixo(G, u, off(u, s) + lado * h * .92);
    const a = G.ang + lado * (.95 + .3 * hash(k + 3)) + Math.sin(t * 6 + k) * .25, comp = W * .24 * cr, lar = W * .085 * cr;
    c.fillStyle = P.o; losango(c, x, y, a, comp + 3, lar + 3); c.fillStyle = P.l; losango(c, x, y, a, comp, lar); c.fillStyle = P.c; losango(c, x - Math.cos(a) * 2, y - Math.sin(a) * 2, a, comp * .55, lar * .45);
  }
  // flocos
  prt(14, t, .7, 4, (i, ph, r1, r2, r3) => { const u = .1 + .88 * r1; if (!X.dentro(u)) return; const [x0, y0, nx, ny] = eixo(G, u, 0), d = (base(u) * X.mod(u) + 6 + ph * 30) * (r2 < .5 ? 1 : -1), x = x0 + nx * d, y = y0 + ny * d + ph * 20, s = 3 + 2 * r3;
    floco(c, x, y, s * 1.5, t * 2 + i, P.c); });
}
function fitaSeg(X, off, pad, cor, lw, f) {   // fita de espessura que oscila (hélice): traços curtos de largura variável
  const { c, G } = X, L = G.len2, n = Math.ceil(L / 8); c.strokeStyle = cor; c.lineCap = 'round';
  for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n; if (!X.dentro(u0) || !X.dentro(u1)) continue; const s0 = u0 * L, s1 = u1 * L, m = X.mod((u0 + u1) / 2); c.lineWidth = Math.max(0, (lw * (.5 + .5 * f(s0)) + pad) * clamp(m * 3));
    if (c.lineWidth < 1) continue; const [xa, ya] = eixo(G, u0, off(u0, s0)), [xb, yb] = eixo(G, u1, off(u1, s1)); c.beginPath(); c.moveTo(xa, ya); c.lineTo(xb, yb); c.stroke(); }
}
function corpoFita(X) {
  const { c, G, t, P, S } = X, L = G.len2, W = X.W, up = X.up;
  const base = u => W * .5 * (.34 + .66 * Math.min(1, u * L / 55)) * (S.chama ? .78 : .62);
  const amp = (u) => W * (S.zig ? .2 : .26) * Math.min(1, u * 4);
  const hw = (u, s) => base(u) * (1 + .08 * Math.sin(s * .08 - t * 28));
  const off = (u, s) => Math.sin(s * .052 - t * 18) * amp(u) * (S.zig ? 0 : .6);
  let lab = null, perfil, treme;
  if (S.chama) { perfil = hw; treme = () => 1; lab = linguasFogo(X, (u) => base(u) * 1.15, (s, ph) => 1 + .1 * Math.sin(s * .09 - t * 30 + ph), off, W * .5, Math.max(240, L * 1.8), Math.ceil(L / (W * .5)) + 2); for (const [x, y, a, len, r] of lab) { c.fillStyle = P.o; gota(c, x, y, a, len + 4, r + 4); } }
  X.tb(P.o, hw, off, 0, 1, 5, 4);
  X.tb(P.d, hw, off, 0, 1, 5);
  if (lab) for (const [x, y, a, len, r] of lab) { c.fillStyle = P.d; gota(c, x, y, a, len, r); c.fillStyle = P.m; gota(c, x - Math.cos(a) * r * .1, y - Math.sin(a) * r * .1, a, len * .66, r * .55); c.fillStyle = P.t2; gota(c, x - Math.cos(a) * r * .2, y - Math.sin(a) * r * .2, a, len * .32, r * .25); }
  X.tb(P.m, (u, s) => hw(u, s) * .72, (u, s) => off(u, s) + up * hw(u, s) * .14, .01, 1, 5);
  X.tb(P.l, (u, s) => hw(u, s) * .4, (u, s) => off(u, s) + up * hw(u, s) * .2, .02, 1, 5);
  if (S.zig) {   // Signal Beam: duas fitas em zigue-zague, amarela e roxa, cruzando
    const zz = (s, ph) => { const q = ((s * .018 - t * 3.2 + ph) % 1 + 1) % 1; return (q < .5 ? q * 4 - 1 : 3 - q * 4); };
    for (let k = 0; k < 2; k++) { const ph = k * .5, cor = k ? '#9A5AFF' : '#FFE83A'; fitaSeg(X, (u, s) => zz(s, ph) * amp(u) * 1.4, 8, P.o, 6, () => 1); fitaSeg(X, (u, s) => zz(s, ph) * amp(u) * 1.4, 0, cor, 6, () => 1); }
  } else {
    const cols = S.rainbow ? [['#7AD8FF', '#16466E'], ['#FFEC5A', '#6A5A00']] : [[P.t2, P.t1], [P.l, P.o]];
    cols.forEach(([cor, bord], k) => { const ph = k * Math.PI, o2 = (u, s) => Math.sin(s * .06 - t * 17 + ph) * hw(u, s) * 1.25 + off(u, s), f = s => Math.cos(s * .06 - t * 17 + ph); fitaSeg(X, o2, 6, bord, 7, f); fitaSeg(X, o2, 0, cor, 7, f); });
  }
  X.tb(P.c, (u, s) => hw(u, s) * .16, (u, s) => off(u, s) + up * hw(u, s) * .22, .03, 1, 5);
  if (S.aneis) {   // anéis psíquicos correndo
    for (let k = 0; k < Math.ceil(L / 70) + 1; k++) { const s = (k * 70 + t * 420) % L, u = s / L; if (!X.dentro(u)) continue; const [x, y] = eixo(G, u, off(u, s)), r = W * (.36 + .22 * u) * X.mod(u);
      anel(c, x, y, G.ang, r * .28, r, P.o, 9); anel(c, x, y, G.ang, r * .28, r, P.l, 5); }
  }
  if (S.chama) prt(8, t, .8, 3, (i, ph, r1, r2) => { const u = .2 + .75 * r1; if (!X.dentro(u)) return; const [x, y] = eixo(G, u, (r2 < .5 ? 1 : -1) * (base(u) * X.mod(u) + 6 + ph * 34)); quad(c, x, y - ph * ph * 36, (1 - ph * .6) * 9, ph < .5 ? P.t2 : P.l, 2, P.o); });
}
function corpoLuz(X) {
  const { c, G, t, P, S } = X, L = G.len2, W = X.W;
  const base = u => W * .5 * (.28 + .72 * Math.min(1, u * L / 50));
  const hw = (u, s) => base(u) * (1 + (S.duro ? .035 : .07) * Math.sin(s * .1 - t * 40));
  X.tb(P.o, hw, null, 0, 1, 6, 4);
  X.tb(P.d, hw, null, 0, 1, 6);
  X.tb(P.m, (u, s) => hw(u, s) * .8, null, .01, 1);
  X.tb(P.l, (u, s) => hw(u, s) * .56, null, .02, 1);
  X.tb(P.c, (u, s) => hw(u, s) * .3, null, .03, 1);
  // riscos de luz correndo dentro e fora
  c.lineCap = 'butt';
  for (let k = 0; k < Math.ceil(L / 70) + 1; k++) { const s = (k * 70 + t * 1500) % L, u = s / L, u2 = Math.min(1, (s + 44) / L); if (!X.dentro(u) || !X.dentro(u2)) continue; const o = (hash(k + 2) - .5) * hw(u, s) * X.mod(u) * 1.2, [xa, ya] = eixo(G, u, o), [xb, yb] = eixo(G, u2, o);
    c.strokeStyle = P.c; c.lineWidth = 4; c.beginPath(); c.moveTo(xa, ya); c.lineTo(xb, yb); c.stroke(); }
  if (S.aneis) for (let k = 0; k < Math.ceil(L / 90) + 1; k++) { const s = (k * 90 + t * 520) % L, u = s / L; if (!X.dentro(u)) continue; const [x, y] = eixo(G, u, 0), r = W * (.5 + .25 * u) * X.mod(u); anel(c, x, y, G.ang, r * .2, r, P.o, 9); anel(c, x, y, G.ang, r * .2, r, P.c, 5); }
  if (S.brilho) prt(12, t, .9, 6, (i, ph, r1, r2) => { const u = .1 + .88 * r1; if (!X.dentro(u)) return; const [x0, y0, nx, ny] = eixo(G, u, 0), d = (base(u) * X.mod(u) + 4 + ph * 30) * (r2 < .5 ? 1 : -1), x = x0 + nx * d, y = y0 + ny * d - ph * 24, s = (1 - ph) * 5 + 2;
    c.fillStyle = P.o; brilho4(c, x, y, s * 1.9 + 4); c.fillStyle = P.c; brilho4(c, x, y, s * 1.9); });
  if (S.duro) prt(8, t, .5, 8, (i, ph, r1, r2) => { const u = .1 + .85 * r1; if (!X.dentro(u)) return; const [x0, y0, nx, ny] = eixo(G, u, 0), d = (base(u) * X.mod(u) + ph * 36) * (r2 < .5 ? 1 : -1); quad(c, x0 + nx * d + Math.cos(G.ang) * ph * 50, y0 + ny * d, (1 - ph) * 7 + 1, ph < .5 ? P.c : P.l, 2, P.o); });
}
function corpoRaio(X) {
  const { c, G, t, P } = X, L = G.len2, W = X.W, base = u => W * .5 * (.3 + .7 * Math.min(1, u * L / 50));
  const hw = (u, s) => base(u) * .42 * (1 + .1 * Math.sin(s * .2 - t * 50));
  X.tb(P.o, hw, null, 0, 1, 6, 5); X.tb(P.m, hw, null, 0, 1, 6); X.tb(P.l, (u, s) => hw(u, s) * .6, null, .01, 1); X.tb(P.c, (u, s) => hw(u, s) * .26, null, .02, 1);
  // arcos elétricos em zigue-zague em volta (refeitos 22 vezes por segundo)
  const fr = Math.floor(t * 22), pts = Math.max(4, Math.ceil(L / 16));
  c.lineJoin = 'miter'; c.lineCap = 'butt';
  for (let k = 0; k < 3; k++) {
    const raios = [], pa = []; for (let i = 0; i <= pts; i++) { const u = i / pts; if (!X.dentro(u)) { pa.push(null); continue; } const j = (hash(i * 1.7 + k * 31 + fr * 3.1) - .5) * 2, amp = W * (.2 + .24 * hash(k + 5)) * Math.min(1, u * 5) * X.mod(u); pa.push(eixo(G, u, j * amp)); }
    for (const [cor, lw] of [[P.o, 9], [P.l, 4]]) { c.strokeStyle = cor; c.lineWidth = lw; c.beginPath(); let on = false; for (const q of pa) { if (!q) { on = false; continue; } on ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); on = true; } c.stroke(); }
  }
  prt(10, t, .35, 9, (i, ph, r1, r2) => { const u = .1 + .88 * r1; if (!X.dentro(u)) return; const [x0, y0, nx, ny] = eixo(G, u, 0), d = (W * .3 + ph * 40) * (r2 < .5 ? 1 : -1); quad(c, x0 + nx * d, y0 + ny * d, (1 - ph) * 7 + 2, P.c, 2, P.o); });
}
function bolhaUma(c, x, y, r, P) {
  c.fillStyle = P.o; bola(c, x, y, r + 3); c.fillStyle = P.m; bola(c, x, y, r); c.fillStyle = P.l; bola(c, x + r * .08, y + r * .12, r * .78);
  c.fillStyle = P.c; bola(c, x - r * .34, y - r * .38, Math.max(1.5, r * .2)); c.fillRect(x - r * .1, y - r * .72, Math.max(2, r * .22), Math.max(2, r * .12));
}
function corpoBolhas(X) {
  const { c, G, t, P, S } = X, L = G.len2, W = X.W, esp = S.poucas ? 56 : 30, n = Math.ceil(L / esp) + 2, lista = [];
  for (let k = 0; k < n; k++) {
    const s = (k * esp + t * 560) % (L + esp) - esp * .5, u = s / L; if (s < 8 || u > .99 || !X.dentro(u)) continue;
    const w = Math.sin(k * 2.3 + s * .02 + t * 3) * W * .3, [x, y] = eixo(G, u, w * Math.min(1, u * 3)), r = W * (.15 + .15 * hash(k * 5.1 + 2)) * (.6 + .7 * Math.min(1, u * 1.4)) * X.mod(u) * (S.poucas ? 1.3 : 1);
    lista.push([x, y, r, hash(k)]);
  }
  // fio de água no meio, só para ligar as bolhas
  X.tb(P.o, (u, s) => W * .1 * Math.min(1, u * L / 40), null, 0, 1, 8, 3); X.tb(P.m, (u, s) => W * .1 * Math.min(1, u * L / 40), null, 0, 1, 8);
  lista.sort((a, b) => a[3] - b[3]);
  for (const [x, y, r] of lista) bolhaUma(c, x, y, r, P);
  prt(10, t, .6, 5, (i, ph, r1, r2) => { const u = .15 + .8 * r1; if (!X.dentro(u)) return; const [x, y, nx, ny] = eixo(G, u, 0), d = (W * .4 + ph * 50) * (r2 < .5 ? 1 : -1); quad(c, x + nx * d, y + ny * d - ph * 20, (1 - ph) * 6 + 2, P.l, 2, P.d); });
}
const CORPO = { chama: corpoChama, jato: corpoJato, cristal: corpoCristal, fita: corpoFita, luz: corpoLuz, raio: corpoRaio, bolhas: corpoBolhas };

// ---------------- BOCA: bola de carga que cresce, faíscas entrando ----------------
function boca(X, esc) {
  const { c, G, t, P, S, age } = X, W = X.W, x = G.x0, y = G.y0, cresce = ease(clamp(age / .22)), pul = 1 + .08 * Math.sin(t * 38);
  const r = W * (S.fino ? .28 : .36) * (.4 + .6 * cresce) * pul * esc * (age < .3 ? 1 + .45 * (1 - age / .3) : 1);
  if (r < 2) return;
  if (S.k === 'luz' && S.aneis) { for (let i = 0; i < 2; i++) { const q = ((t * 3.2 + i * .5) % 1); anel(c, x + Math.cos(G.ang) * q * W * .5, y + Math.sin(G.ang) * q * W * .5, G.ang, W * .1 * (1 - q * .4), W * .56 * (.8 + q * .5) * esc, P.o, 9); anel(c, x + Math.cos(G.ang) * q * W * .5, y + Math.sin(G.ang) * q * W * .5, G.ang, W * .1 * (1 - q * .4), W * .56 * (.8 + q * .5) * esc, q < .6 ? P.c : P.l, 5); } }
  nuvem(c, [[x, y, r]], [P.o, P.d, P.l, P.c]);
  if (S.k === 'chama') nuvem(c, [[x + Math.cos(G.ang) * r * .6, y + Math.sin(G.ang) * r * .6 - r * .2, r * .6]], [P.o, P.d, P.m, P.l]);
  if (age < .4) prt(10, t, .22, 11, (i, ph, r1, r2) => { const a = r1 * TAU, d = r * (2.2 - ph * 1.8); quad(c, x + Math.cos(a) * d, y + Math.sin(a) * d * .8, 6 + 4 * r2, ph < .7 ? P.l : P.c, 2, P.o); });
}

// ---------------- PONTAS: explosão contínua onde o jato bate ----------------
function chao(c, x, y, R, cor, t, per, lw) { prt(2, t, per, 21, (i, ph) => { const r = R * (.3 + ph * 1.1); c.strokeStyle = cor; c.lineWidth = Math.max(2, lw * (1 - ph)); c.beginPath(); c.ellipse(x, y + R * .5, r, r * .34, 0, 0, TAU); if (ph < .92) c.stroke(); }); }
function bomFogo(X, x, y, R) {
  const { c, t, P, G } = X, a = G.ang;
  chao(c, x, y, R, P.o, t, .55, 7);
  prt(9, t, .75, 1, (i, ph, r1, r2, r3) => { if (ph < .42) return; const rr = R * (.3 + .3 * r1) * (1 - clamp((ph - .75) / .25) * .85), x1 = x + (r2 - .5) * R * 1.5 + Math.cos(a) * ph * R * .25, y1 = y + (r3 - .5) * R * .8 - ph * R * .9; nuvem(c, [[x1, y1, rr]], ph < .62 ? BRASA : FUMACA); });
  prt(10, t, .75, 1, (i, ph, r1, r2, r3) => { if (ph >= .42) return; const rr = R * (.22 + .4 * r1) * (.25 + .75 * ease(clamp(ph / .2))), x1 = x + (r2 - .5) * R * 1.5 + Math.cos(a) * ph * R * .2, y1 = y + (r3 - .5) * R * .8 - ph * R * .55; nuvem(c, [[x1, y1, rr]], [P.o, P.d, P.m, P.l]); });
  nuvem(c, [[x, y, R * .6 * (1 + .1 * Math.sin(t * 30))], [x + R * .22, y - R * .12, R * .42], [x - R * .2, y + R * .14, R * .38]], [P.o, P.m, P.l, P.c]);
  prt(16, t, .7, 5, (i, ph, r1, r2, r3) => { const an = r1 * TAU, sp = 100 + 190 * r2, tt = ph * .7, ex = x + Math.cos(an) * sp * tt, ey = y + Math.sin(an) * sp * tt * .75 + .5 * 440 * tt * tt - 50 * tt; quad(c, ex, ey, (r3 < .4 ? 9 : 6) * (1 - ph * .7), ph < .5 ? P.l : P.m, 2, P.o); });
}
function bomAgua(X, x, y, R) {
  const { c, t, P, G } = X, a = G.ang;
  chao(c, x, y, R, P.l, t, .5, 7);
  prt(9, t, .65, 1, (i, ph, r1, r2, r3) => { const rr = R * (.22 + .3 * r1) * (.3 + .7 * ease(clamp(ph / .3))) * (1 - clamp((ph - .75) / .25) * .9); nuvem(c, [[x + (r2 - .5) * R * 1.6, y + (r3 - .5) * R * .6 - Math.sin(ph * Math.PI) * R * .8 * (.5 + r1), rr]], ESPUMA); });
  nuvem(c, [[x, y, R * .5 * (1 + .1 * Math.sin(t * 28))], [x - R * .25, y + R * .1, R * .34], [x + R * .12, y - R * .22, R * .3]], ESPUMA);
  prt(20, t, .66, 3, (i, ph, r1, r2, r3) => { const an = a + Math.PI + (r1 - .5) * 2.6 + (i % 3 === 0 ? Math.PI * .6 * (r3 - .5) : 0), sp = 120 + 170 * r2, tt = ph * .66, ex = x + Math.cos(an) * sp * tt, ey = y + Math.sin(an) * sp * tt * .7 - 40 * tt + .5 * 420 * tt * tt;
    quad(c, ex, ey, (r3 < .5 ? 10 : 7) * (1 - ph * .6), ph < .6 ? P.l : P.c, 2, P.d); });
}
function bomGelo(X, x, y, R) {
  const { c, t, P } = X;
  c.fillStyle = P.o; c.beginPath(); c.ellipse(x, y + R * .5, R * 1.05 + 3, R * .38 + 3, 0, 0, TAU); c.fill(); c.fillStyle = P.l; c.beginPath(); c.ellipse(x, y + R * .5, R * 1.05, R * .38, 0, 0, TAU); c.fill(); c.fillStyle = P.c; c.beginPath(); c.ellipse(x - R * .1, y + R * .46, R * .6, R * .2, 0, 0, TAU); c.fill();
  chao(c, x, y, R, P.m, t, .6, 6);
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .42 + Math.sin(t * 2 + i) * .06, d = R * .45, len = R * (.65 + .35 * hash(i + 2) + .08 * Math.sin(t * 9 + i)), lar = R * .13, cx = x + Math.cos(a) * d, cy = y + R * .2 + Math.sin(a) * d * .8;
    c.fillStyle = P.o; losango(c, cx, cy, a, len / 2 + 3, lar + 3); c.fillStyle = P.m; losango(c, cx, cy, a, len / 2, lar); c.fillStyle = P.c; losango(c, cx - Math.cos(a) * 2, cy - Math.sin(a) * 2, a, len / 4, lar * .45); }
  nuvem(c, [[x, y, R * .4 * (1 + .08 * Math.sin(t * 26))]], [P.o, P.m, P.l, P.c]);
  prt(12, t, .8, 3, (i, ph, r1, r2, r3) => { const an = r1 * TAU, sp = 90 + 150 * r2, tt = ph * .8, ex = x + Math.cos(an) * sp * tt, ey = y + Math.sin(an) * sp * tt * .75 + .5 * 380 * tt * tt - 70 * tt, rot = t * 6 + i;
    c.fillStyle = P.o; losango(c, ex, ey, rot, 9 * (1 - ph * .5) + 2, 4 * (1 - ph * .5) + 2); c.fillStyle = ph < .5 ? P.c : P.l; losango(c, ex, ey, rot, 9 * (1 - ph * .5), 4 * (1 - ph * .5)); });
}
function bomEnergia(X, x, y, R, o = {}) {
  const { c, t, P } = X;
  chao(c, x, y, R, P.o, t, .55, 7);
  if (o.rastros !== false) prt(2, t, .5, 31, (i, ph) => { const r = R * (.4 + ph * 1.2); anel(c, x, y, 0, r, r * .9, P.o, 10 * (1 - ph) + 2); anel(c, x, y, 0, r, r * .9, ph < .6 ? P.l : P.m, 5 * (1 - ph) + 1); });
  const rot = t * 1.4;
  c.fillStyle = P.o; estrela(c, x, y, R * 1.12 + 4, 8, rot, .38); c.fillStyle = P.m; estrela(c, x, y, R * 1.12, 8, rot, .38);
  c.fillStyle = P.l; estrela(c, x, y, R * .78, 8, -rot * 1.3, .45);
  nuvem(c, [[x, y, R * .46 * (1 + .1 * Math.sin(t * 30))]], [P.o, P.l, P.c, null]);
  if (o.puffs) prt(8, t, .7, 2, (i, ph, r1, r2, r3) => { const rr = R * (.2 + .3 * r1) * (.3 + .7 * ease(clamp(ph / .25))) * (1 - clamp((ph - .7) / .3) * .9); nuvem(c, [[x + (r2 - .5) * R * 1.5, y + (r3 - .5) * R * .8 - ph * R * .6, rr]], [P.o, P.d, P.m, P.l]); });
  prt(16, t, .55, 7, (i, ph, r1, r2, r3) => { const an = r1 * TAU, d = R * (.6 + ph * 1.5) + 20 * r2; quad(c, x + Math.cos(an) * d, y + Math.sin(an) * d * .8 + ph * ph * 20, (1 - ph) * 9 + 2, ph < .5 ? P.c : P.l, 2, P.o); });
}
function bomLuz(X, x, y, R) {
  const { c, t, P, S } = X;
  if (S.fogo) { bomFogo({ ...X, P: PAL.hyper }, x, y, R); return; }
  bomEnergia(X, x, y, R, { puffs: true });
  // raios longos que giram
  for (let i = 0; i < 6; i++) { const a = t * 1.1 + i / 6 * TAU, len = R * (1.7 + .5 * hash(i)), lar = R * .1; c.fillStyle = P.o; losango(c, x + Math.cos(a) * len * .5, y + Math.sin(a) * len * .5, a, len * .5 + 3, lar + 3); c.fillStyle = P.c; losango(c, x + Math.cos(a) * len * .5, y + Math.sin(a) * len * .5, a, len * .5, lar); }
  nuvem(c, [[x, y, R * .42]], [P.o, P.l, P.c, null]);
}
function bomRaio(X, x, y, R) {
  const { c, t, P } = X, fr = Math.floor(t * 20);
  chao(c, x, y, R, P.o, t, .5, 6);
  for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + hash(fr + k) * .7, n = 5; const pts = []; for (let i = 0; i <= n; i++) { const d = R * 1.3 * i / n, j = (hash(fr * 3.1 + k * 9 + i) - .5) * R * .45 * (i ? 1 : 0); pts.push([x + Math.cos(a) * d - Math.sin(a) * j, y + Math.sin(a) * d * .85 + Math.cos(a) * j]); }
    for (const [cor, lw] of [[P.o, 9], [P.l, 4]]) { c.strokeStyle = cor; c.lineWidth = lw; c.lineJoin = 'miter'; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); } }
  nuvem(c, [[x, y, R * .46 * (1 + .12 * Math.sin(t * 34))]], [P.o, P.m, P.l, P.c]);
  prt(14, t, .4, 6, (i, ph, r1, r2) => { const an = r1 * TAU, d = R * (.4 + ph * 1.5); quad(c, x + Math.cos(an) * d, y + Math.sin(an) * d * .8, (1 - ph) * 8 + 2, ph < .5 ? P.c : P.l, 2, P.o); });
}
function bomBolhas(X, x, y, R) {
  const { c, t, P } = X;
  chao(c, x, y, R, P.l, t, .5, 6);
  prt(9, t, .7, 1, (i, ph, r1, r2, r3) => { const rr = R * (.14 + .22 * r1) * (.4 + .6 * ph), bx = x + (r2 - .5) * R * 1.6, by = y + (r3 - .5) * R * .6 - ph * R * .8; if (ph < .82) bolhaUma(c, bx, by, rr, P);
    else { const q = (ph - .82) / .18; for (let j = 0; j < 5; j++) { const a = j / 5 * TAU; quad(c, bx + Math.cos(a) * (rr + q * 26), by + Math.sin(a) * (rr + q * 26), (1 - q) * 7 + 1, P.l, 2, P.d); } } });
  nuvem(c, [[x, y, R * .42 * (1 + .1 * Math.sin(t * 28))], [x - R * .3, y + R * .1, R * .3]], ESPUMA);
  prt(14, t, .6, 3, (i, ph, r1, r2, r3) => { const an = r1 * TAU, sp = 90 + 120 * r2, tt = ph * .6; quad(c, x + Math.cos(an) * sp * tt, y + Math.sin(an) * sp * tt * .7 - 30 * tt + 200 * tt * tt, (1 - ph) * 8 + 2, P.l, 2, P.d); });
}
const BOM = { fogo: bomFogo, agua: bomAgua, gelo: bomGelo, energia: bomEnergia, luz: bomLuz, raio: bomRaio, bolhas: bomBolhas };

// ---------------- CHOQUE DE FEIXES: nuvem de fumaça enorme + bolas das duas cores + estilhaços ----------------
function choque(X, x, y, R, P2) {
  const { c, t, P } = X;
  chao(c, x, y, R * 1.2, '#2E3342', t, .5, 9);
  prt(3, t, .45, 41, (i, ph) => { const r = R * (.6 + ph * 1.9); anel(c, x, y + R * .15, 0, r, r * .62, FUMACA[0], 12 * (1 - ph) + 2); anel(c, x, y + R * .15, 0, r, r * .62, ph < .5 ? '#FFFFFF' : FUMACA[2], 7 * (1 - ph) + 1); });
  // bolas de cada lado (cor do golpe de quem empurra)
  prt(6, t, .7, 51, (i, ph, r1, r2, r3) => { const A = i % 2 ? P : P2, rr = R * (.3 + .3 * r1) * (.3 + .7 * ease(clamp(ph / .25))) * (1 - clamp((ph - .7) / .3) * .9); nuvem(c, [[x + (r2 - .5) * R * 2.2, y + (r3 - .5) * R * 1.2 - ph * R * .5, rr]], [A.o, A.d, A.m, A.l]); });
  // nuvem de fumaça pesada, bamboleando
  const bob = (k, f) => Math.sin(t * f + k * 1.9) * R * .07;
  const L = [[0, 0, .78], [-.52, .1, .52], [.52, .06, .54], [-.3, -.5, .5], [.3, -.52, .48], [0, -.82, .42], [-.74, -.3, .36], [.74, -.3, .36], [0, .42, .46]].map(([a, b, r], k) => [x + a * R * 1.1 + bob(k, 7), y + b * R * .95 + bob(k + 3, 9), r * R * (.92 + .08 * Math.sin(t * 8 + k))]);
  nuvem(c, L, FUMACA);
  // miolo quente no centro
  nuvem(c, [[x, y + R * .08, R * .34 * (1 + .12 * Math.sin(t * 32))]], [P.o, P.m, P.l, P2.l]);
  // estilhaços das duas cores voando e caindo
  prt(28, t, .8, 61, (i, ph, r1, r2, r3) => { const A = i % 2 ? P : P2, an = r1 * TAU, sp = 130 + 230 * r2, tt = ph * .8, ex = x + Math.cos(an) * sp * tt, ey = y + Math.sin(an) * sp * tt * .7 + .5 * 460 * tt * tt - 90 * tt; quad(c, ex, ey, (r3 < .4 ? 11 : 7) * (1 - ph * .65), ph < .55 ? A.l : A.m, 2, A.o); });
}

// ---------------- principal ----------------
function pedacos(p) {
  if (p <= 0) return [{ a: 0, b: 1, ws: 1, inteiro: 1 }];
  const N = 7, out = [];
  for (let i = 0; i < N; i++) {
    const h = hash(i * 5 + 1), gap = .03 + .1 * p, sh = p * (.08 + .6 * (i / N) + .1 * h), a = i / N + gap / 2 + sh, b = Math.min(1, (i + 1) / N - gap / 2 + sh), ws = clamp(1 - p * (.5 + .75 * h));
    if (b - a < .03 || a >= 1 || ws < .1) continue; out.push({ a, b, ws });
  }
  return out;
}
const angDif = (a, b) => { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };

// c: contexto (de preferência o canvas de pixels já aberto); f: lutador com f.feixe; G: geometria (EF.geoFeixe); t: relógio
export function desenharJato(c, f, G, t) {
  const b = f.feixe, g = b && b.g; if (!g || !G || G.len < 6) return false;
  const S = EST[g.nome] || POR_TIPO[g.t] || EST['Hyper Beam'], P = PAL[S.p], dur = g.dur || 1, age = b.t || 0;
  const H = (f.raio || 30) * 2.5, W = clamp(Math.max(H * S.w, (g.larg || 20) * 1.7), 30, 120);
  const luta = !!b.luta, rest = dur - age, p = luta ? 0 : clamp(1 - rest / .3);
  if (p >= .995) return true;
  // onde o jato bate: no corpo do rival (a ponta para na frente dele) ou no fim do alcance
  const L = globalThis.__arena && globalThis.__arena.luta, o = L && L.f && L.f[1 - f.lado], ref = Math.abs(G.ang - b.ang) > 1e-6 && b.ref;
  let q = 1, bate = false;
  if (!luta && o && o.vivo !== false && !o.fora) {
    const ox = ref ? b.ref.x : f.x, oy = ref ? b.ref.y : f.y, len = ref ? b.ref.len : b.len, r0 = ref ? 0 : f.raio * .6, ux = Math.cos(G.ang), uy = Math.sin(G.ang), px = o.x - ox, py = o.y - oy, u = px * ux + py * uy, lat = Math.abs(px * uy - py * ux);
    if (u > 0 && lat <= (g.larg || 20) + o.raio * .9 && len >= u - o.raio * .6) { const vis = Math.min(len, u - o.raio * .15); q = len - r0 > 1 ? clamp((vis - r0) / (len - r0), .03, 1) : 1; bate = true; }
  }
  const x1 = G.x0 + (G.x1 - G.x0) * q, y1 = G.y0 + (G.y1 - G.y0) * q, G2 = { x0: G.x0, y0: G.y0, x1, y1, ang: G.ang, len: G.len * q, len2: Math.max(1, Math.hypot(x1 - G.x0, y1 - G.y0)) };
  const X = { c, G: G2, g, b, f, t, S, P, W, H, age, up: Math.cos(G.ang) >= 0 ? -1 : 1, a: 0, b: 1, mod: () => 1 };
  const wIni = .55 + .45 * clamp(age / .08);
  X.dentro = u => u >= X.a - 1e-6 && u <= X.b + 1e-6;
  X.tb = (cor, hw, off, u0 = 0, u1 = 1, passo = 6, pad = 0) => {
    const A = Math.max(u0, X.a), B = Math.min(u1, X.b); if (B - A < .004) return; c.fillStyle = cor;
    tubo(c, G2, (u, s) => { const m = X.mod(u); return hw(u, s) * m + (m > .02 ? pad * Math.min(1, m * 2.5) : 0); }, off, A, B, passo);
  };
  c.save(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.lineJoin = 'round';
  try {
    for (const pc of pedacos(p)) {
      X.a = pc.a; X.b = pc.b;
      X.mod = pc.inteiro ? () => wIni : (u => pc.ws * wIni * Math.pow(Math.max(0, Math.sin(Math.PI * clamp((u - pc.a) / Math.max(.01, pc.b - pc.a)))), .55));
      CORPO[S.k](X);
    }
    X.a = 0; X.b = 1;
    boca(X, 1 - p);
    // ponta: explosão contínua. No alvo é grande; no ar/chão (fim do alcance) é menor; na luta só um dos lados desenha a explosão do choque
    const R = W * 1.2 * (1 - p * .75);
    if (luta) {
      if (f.lado === 1 && o && o.feixe) {   // desenha por último: o do lado 1 vem depois do lado 0 em L.f
        const bo = o.feixe, tx = o.x + Math.cos(bo.ang) * bo.len, ty = o.y - o.raio * .5 - (o.z || 0) - (bo.zAlvo || 0) + Math.sin(bo.ang) * bo.len, So = EST[bo.g.nome] || POR_TIPO[bo.g.t] || EST['Hyper Beam'];
        choque(X, (x1 + tx) / 2, (y1 + ty) / 2, Math.max(W, clamp(Math.max(o.raio * 2.5 * So.w, 30), 30, 120)) * 1.15, PAL[So.p]);
      } else if (f.lado === 1) choque(X, x1, y1, W * 1.1, P);
    } else BOM[S.b](X, x1, y1, bate ? R : R * .62);
  } finally { c.restore(); }
  return true;
}

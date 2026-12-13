// jatos.js — 13/12 v91: os seis feixes (Flamethrower, Hydro Pump, Ice Beam, Psybeam, Dragon Pulse, Flash Cannon) desenhados como
// FORMA SÓLIDA, no estilo dos jogos de referência: polígono com perfil de largura ao longo do jato e camadas chapadas
// (contorno escuro, corpo, meio claro, miolo). Nada de bolinhas em fila nem brilho aditivo: o movimento vem das bordas que
// correm (labaredas, riscos, cristais) e do perfil que tremula. Desenha em coordenadas do mundo no canvas de pixels (Pix).
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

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
// ponto do eixo (com deslocamento lateral) e normal
function eixo(G, u, o = 0) { const dx = G.x1 - G.x0, dy = G.y1 - G.y0, L = Math.max(1, Math.hypot(dx, dy)), nx = -dy / L, ny = dx / L; return [G.x0 + dx * u + nx * o, G.y0 + dy * u + ny * o, nx, ny, L]; }
// gota/labareda: base redonda em (x,y), ponta a 'len' na direção a
function gota(c, x, y, a, len, r) { c.beginPath(); c.moveTo(x + Math.cos(a) * len, y + Math.sin(a) * len); c.arc(x, y, r, a + Math.PI / 2, a + Math.PI * 1.5); c.closePath(); c.fill(); }
function gotaCam(c, x, y, a, len, r, cores, borda = 3) {   // gota em camadas: contorno, corpo, miolo
  c.fillStyle = cores[0]; gota(c, x, y, a, len + borda, r + borda);
  c.fillStyle = cores[1]; gota(c, x, y, a, len, r);
  if (cores[2]) { c.fillStyle = cores[2]; gota(c, x - Math.cos(a) * r * .15, y - Math.sin(a) * r * .15, a, len * .62, r * .5); }
}
function losango(c, x, y, a, comp, larg) {
  const ca = Math.cos(a), sa = Math.sin(a); c.beginPath(); c.moveTo(x + ca * comp, y + sa * comp); c.lineTo(x - sa * larg, y + ca * larg);
  c.lineTo(x - ca * comp, y - sa * comp); c.lineTo(x + sa * larg, y - ca * larg); c.closePath(); c.fill();
}
function bola(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(.5, r), 0, TAU); c.fill(); }
const hash = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- FOGO: língua de fogo que alarga e afina na ponta, com labaredas em escama correndo para fora ----------------
function fogo(c, G, g, t, env) {
  const W = clamp((g.larg || 20) * 3.6, 54, 84) * (.55 + .45 * env), L = G.len2;
  const perfil = u => { const s = u * L, ab = Math.sin(Math.min(1, s / 80) * Math.PI / 2), fim = u < .8 ? 1 + .08 * Math.sin(u / .8 * Math.PI) : Math.cos((u - .8) / .2 * Math.PI / 2) * .8 + .2; return W / 2 * (.16 + .84 * ab * fim); };   // abre nos primeiros 80 px (não cobre quem cospe)
  const treme = (s, ph) => 1 + .1 * Math.sin(s * .08 - t * 32 + ph) + .05 * Math.sin(s * .19 - t * 49 + ph * 2);
  const off = (u, s) => Math.sin(s * .02 - t * 7) * W * .06 * u;
  const COR = ['#5E1005', '#F2581C', '#FFC93A'];
  c.fillStyle = COR[0]; tubo(c, G, (u, s) => perfil(u) * treme(s, 0) + 5, off);
  // labaredas em escama (contorno primeiro, junto com o do corpo): correm da boca para a ponta, alternando os lados, apontando para fora e para a frente
  const esp = W * .6, v = Math.max(240, L * 1.9), n = Math.ceil(L / esp) + 2, lab = [];
  for (let k = 0; k < n; k++) {
    const s = (k * esp + t * v) % (L + esp) - esp * .5; if (s < W * .3 || s > L * .9) continue;
    const u = s / L, lado = k % 2 ? 1 : -1, h = perfil(u) * treme(s, 0), [x, y] = eixo(G, u, off(u, s) + lado * h * .55);
    lab.push([x, y, G.ang + lado * .78 + Math.sin(t * 19 + k) * .1, h * 1.15 * Math.min(1, u * 2.6), h * .5 * Math.min(1, u * 2.6)]);
  }
  for (const [x, y, a, len, r] of lab) { c.fillStyle = COR[0]; gota(c, x, y, a, len + 5, r + 5); }
  c.fillStyle = '#E2431A'; tubo(c, G, (u, s) => perfil(u) * treme(s, 0), off);
  for (const [x, y, a, len, r] of lab) { c.fillStyle = '#E8481C'; gota(c, x, y, a, len, r); c.fillStyle = '#FF9A22'; gota(c, x - Math.cos(a) * r * .1, y - Math.sin(a) * r * .1, a, len * .7, r * .62); c.fillStyle = '#FFD640'; gota(c, x - Math.cos(a) * r * .2, y - Math.sin(a) * r * .2, a, len * .38, r * .3); }
  c.fillStyle = '#FF9A22'; tubo(c, G, (u, s) => perfil(u) * treme(s, 1.3) * .68, off, .02, .96);
  c.fillStyle = '#FFD640'; tubo(c, G, (u, s) => perfil(u) * treme(s, 2.1) * .44, off, .03, .9);
  c.fillStyle = '#FFF6C8'; tubo(c, G, (u, s) => perfil(u) * .2, off, .04, .66);
  // ponta: línguas para a frente que tremulam
  { const [x, y] = eixo(G, .95, off(.95, L * .95)), h = perfil(.85), P = ['#5E1005', '#F2581C', '#FFD640'];
    for (let i = -1; i <= 1; i++) { const a = G.ang + i * .6 + Math.sin(t * 23 + i * 2) * .12, len = h * (1.1 + .3 * Math.sin(t * 31 + i)) * (i ? .75 : 1);
      gotaCam(c, x, y, a, len, h * (i ? .42 : .58), P, 5); } }
  // brasas soltas
  c.fillStyle = '#FFE27A';
  for (let i = 0; i < 5; i++) { const ph = (t * 1.6 + hash(i)) % 1, u = .3 + .65 * hash(i + 9), lado = i % 2 ? 1 : -1, [x, y] = eixo(G, u, lado * (perfil(u) + 8 + ph * 26)); if (ph < .8) c.fillRect(x - 4, y - 4 - ph * 10, 8, 8); }
}

// ---------------- ÁGUA: dois jatos paralelos com miolo branco e riscos, leque de respingo na ponta ----------------
function agua(c, G, g, t, env) {
  const W = clamp((g.larg || 30) * 2.5, 56, 80) * (.55 + .45 * env), L = G.len2, hj = u => W * .18 * (.78 + .32 * u), sep = W * .24;
  const offs = [-1, 1].map(lado => (u, s) => lado * sep * (.55 + .45 * u) + Math.sin(s * .06 - t * 26 + lado) * 1.8);
  c.fillStyle = '#0D2C74'; for (const off of offs) tubo(c, G, u => hj(u) + 4, off, 0, 1, 8);
  c.fillStyle = '#2A79E6'; for (const off of offs) tubo(c, G, u => hj(u), off, 0, 1, 8);
  c.fillStyle = '#7CC8FF'; for (const off of offs) tubo(c, G, u => hj(u) * .55, (u, s) => off(u, s) - hj(u) * .25, .02, .99, 8);
  c.fillStyle = '#FFFFFF'; for (const off of offs) tubo(c, G, u => hj(u) * .2, (u, s) => off(u, s) - hj(u) * .3, .03, .97, 8);
  // riscos brancos correndo rápido
  c.strokeStyle = '#FFFFFF'; c.lineWidth = 3; c.lineCap = 'butt';
  offs.forEach((off, j) => { for (let k = 0; k < Math.ceil(L / 38) + 1; k++) { const s = (k * 38 + t * 1150 + j * 19) % L, u = s / L, u2 = Math.min(1, (s + 16) / L), o = off(u, s) + (hash(k * 3 + j) - .5) * hj(u) * .9;
    const [xa, ya] = eixo(G, u, o), [xb, yb] = eixo(G, u2, o); c.beginPath(); c.moveTo(xa, ya); c.lineTo(xb, yb); c.stroke(); } });
  // boca: anel de água
  { c.fillStyle = '#0D2C74'; bola(c, G.x0, G.y0, W * .26 + 3); c.fillStyle = '#7CC8FF'; bola(c, G.x0, G.y0, W * .26); c.fillStyle = '#FFFFFF'; bola(c, G.x0, G.y0, W * .12); }
  // ponta: espuma + leque de gotas para trás e para os lados
  { const x = G.x1, y = G.y1, pul = 1 + .12 * Math.sin(t * 30), COR = ['#0D2C74', '#5AB4FF', '#FFFFFF'];
    for (let i = 0; i < 9; i++) { const a = G.ang + Math.PI + (i - 4) * .36 + Math.sin(t * 17 + i) * .08, len = W * (.6 + .35 * hash(i) + .18 * Math.sin(t * 24 + i * 1.7)) * pul;
      gotaCam(c, x + Math.cos(a) * W * .2, y + Math.sin(a) * W * .2, a, len, W * .1, COR, 4); }
    c.fillStyle = '#0D2C74'; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + t * 3; bola(c, x + Math.cos(a) * W * .2, y + Math.sin(a) * W * .14, W * .2 * pul + 3); }
    c.fillStyle = '#E8F7FF'; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + t * 3; bola(c, x + Math.cos(a) * W * .2, y + Math.sin(a) * W * .14, W * .2 * pul); }
    c.fillStyle = '#FFFFFF'; bola(c, x, y, W * .22 * pul);
    c.fillStyle = '#BFE6FF'; for (let i = 0; i < 8; i++) { const ph = (t * 2.2 + hash(i + 4)) % 1, a = G.ang + Math.PI + (hash(i) - .5) * 2.6, d = W * (.4 + ph * .9); if (ph < .8) c.fillRect(x + Math.cos(a) * d - 3, y + Math.sin(a) * d - 3 - ph * 8, 6, 6); } }
}

// ---------------- GELO: raio fino e frio com cristais em losango crescendo nas bordas ----------------
function gelo(c, G, g, t, env) {
  const W = clamp((g.larg || 15) * 2.4, 30, 46) * (.55 + .45 * env), L = G.len2, hw = W * .2;
  c.fillStyle = '#16466E'; tubo(c, G, () => hw + 4);
  c.fillStyle = '#7FD8FF'; tubo(c, G, (u, s) => hw * (1 + .1 * Math.sin(s * .1 - t * 30)));
  c.fillStyle = '#FFFFFF'; tubo(c, G, () => hw * .38, null, .02, .98);
  const esp = 24;
  for (let k = 0; k < Math.ceil(L / esp); k++) {
    const s = k * esp + 12, u = s / L; if (u > .96) break; const lado = k % 2 ? 1 : -1, cr = Math.min(1, (L - s) / 40 + .2) * (.75 + .25 * hash(k)), [x, y] = eixo(G, u, lado * (hw + 5));
    const a = G.ang + lado * (.9 + .25 * hash(k + 3)), comp = 14 * cr * (1 + .08 * Math.sin(t * 9 + k));
    c.fillStyle = '#16466E'; losango(c, x, y, a, comp + 3, 6 * cr + 3); c.fillStyle = '#D8F6FF'; losango(c, x, y, a, comp, 6 * cr); c.fillStyle = '#FFFFFF'; losango(c, x - Math.cos(a) * 2, y - Math.sin(a) * 2, a, comp * .5, 2.5 * cr);
  }
  { const x = G.x1, y = G.y1, rot = t * 2;
    for (let i = 0; i < 6; i++) { const a = rot + i / 6 * TAU, d = W * .32; c.fillStyle = '#16466E'; losango(c, x + Math.cos(a) * d, y + Math.sin(a) * d, a, W * .38 + 3, W * .12 + 3); c.fillStyle = '#E6FAFF'; losango(c, x + Math.cos(a) * d, y + Math.sin(a) * d, a, W * .38, W * .12); }
    c.fillStyle = '#FFFFFF'; bola(c, x, y, W * .22);
    for (let i = 0; i < 4; i++) { const ph = (t * 3 + i * .25) % 1, a = i * 1.7, d = W * (.5 + ph * .4); if (ph < .6) { c.fillRect(x + Math.cos(a) * d - 1.5, y + Math.sin(a) * d - 7, 3, 14); c.fillRect(x + Math.cos(a) * d - 7, y + Math.sin(a) * d - 1.5, 14, 3); } } }
}

// ---------------- PSÍQUICO: fita ondulada rosa com anéis que correm ----------------
function psi(c, G, g, t, env) {
  const W = clamp((g.larg || 13.5) * 2.6, 30, 44) * (.55 + .45 * env), L = G.len2, hw = W * .15;
  const off = (u, s) => Math.sin(s * .055 - t * 20) * W * .32 * Math.min(1, u * 4);
  c.fillStyle = '#4E1442'; tubo(c, G, () => hw + 4, off, 0, 1, 5);
  c.fillStyle = '#FF6EC4'; tubo(c, G, () => hw, off, 0, 1, 5);
  c.fillStyle = '#FFE2F4'; tubo(c, G, () => hw * .4, off, .02, .98, 5);
  c.lineWidth = 5;
  for (let k = 0; k < Math.ceil(L / 52) + 1; k++) {
    const s = (k * 52 + t * 360) % L, u = s / L, [x, y] = eixo(G, u, 0), r = W * (.35 + .25 * u);
    c.save(); c.translate(x, y); c.rotate(G.ang); c.strokeStyle = '#4E1442'; c.lineWidth = 8; c.beginPath(); c.ellipse(0, 0, r * .3, r, 0, 0, TAU); c.stroke();
    c.strokeStyle = '#FF9AD8'; c.lineWidth = 4; c.stroke(); c.restore();
  }
  { const x = G.x1, y = G.y1, p = (t * 3) % 1; c.fillStyle = '#4E1442'; bola(c, x, y, W * .4 + 4); c.fillStyle = '#FF6EC4'; bola(c, x, y, W * .4); c.fillStyle = '#FFE2F4'; bola(c, x, y, W * .2);
    c.strokeStyle = '#FF9AD8'; c.lineWidth = 4; c.globalAlpha = 1 - p; c.beginPath(); c.ellipse(x, y, W * (.5 + p * .8), W * (.4 + p * .6), 0, 0, TAU); c.stroke(); c.globalAlpha = 1; }
}

// ---------------- DRAGÃO: raio grosso roxo com duas fitas verde-água em hélice ----------------
function dragao(c, G, g, t, env) {
  const W = clamp((g.larg || 18) * 2.6, 36, 52) * (.55 + .45 * env), L = G.len2, hw = W * .26;
  c.fillStyle = '#1A0E58'; tubo(c, G, (u, s) => hw * (.7 + .3 * u) * (1 + .08 * Math.sin(s * .08 - t * 28)) + 4);
  c.fillStyle = '#6A4CFF'; tubo(c, G, (u, s) => hw * (.7 + .3 * u) * (1 + .08 * Math.sin(s * .08 - t * 28)));
  c.fillStyle = '#B6A6FF'; tubo(c, G, u => hw * (.7 + .3 * u) * .55, null, .02, .98);
  c.fillStyle = '#F2FFF8'; tubo(c, G, u => hw * (.7 + .3 * u) * .2, null, .03, .95);
  for (let k = 0; k < 2; k++) { const ph = k * Math.PI;
    c.fillStyle = '#0C4A40'; tubo(c, G, () => 5, (u, s) => Math.sin(s * .07 - t * 16 + ph) * hw * 1.35, .04, .98, 5);
    c.fillStyle = '#5AF0C8'; tubo(c, G, () => 2.5, (u, s) => Math.sin(s * .07 - t * 16 + ph) * hw * 1.35, .04, .98, 5); }
  { const x = G.x1, y = G.y1, pul = 1 + .1 * Math.sin(t * 26); c.fillStyle = '#1A0E58'; bola(c, x, y, W * .55 * pul + 4); c.fillStyle = '#6A4CFF'; bola(c, x, y, W * .55 * pul);
    c.fillStyle = '#B6A6FF'; bola(c, x, y, W * .34 * pul); c.fillStyle = '#F2FFF8'; bola(c, x, y, W * .16);
    c.fillStyle = '#5AF0C8'; for (let i = 0; i < 6; i++) { const a = t * 5 + i / 6 * TAU, d = W * .7 * pul; c.fillRect(x + Math.cos(a) * d - 3, y + Math.sin(a) * d - 3, 6, 6); } }
}

// ---------------- AÇO: canhão de luz prateada reto, contorno duro e estrela na ponta ----------------
function aco(c, G, g, t, env) {
  const W = clamp((g.larg || 18) * 2.6, 36, 52) * (.55 + .45 * env), L = G.len2, hw = u => W * .27 * (.55 + .45 * Math.min(1, u * 5));
  c.fillStyle = '#26314C'; tubo(c, G, u => hw(u) + 4);
  c.fillStyle = '#9DB2D6'; tubo(c, G, (u, s) => hw(u) * (1 + .05 * Math.sin(s * .12 - t * 40)));
  c.fillStyle = '#DDE7F7'; tubo(c, G, u => hw(u) * .6, null, .01, .99);
  c.fillStyle = '#FFFFFF'; tubo(c, G, u => hw(u) * .26, null, .02, .98);
  c.fillStyle = '#26314C'; for (let k = 0; k < Math.ceil(L / 46) + 1; k++) { const s = (k * 46 + t * 700) % L, u = s / L, [x, y, nx, ny] = eixo(G, u); const h = hw(u) * .95; c.fillRect(x + nx * h - 2, y + ny * h - 2, 4, 4); c.fillRect(x - nx * h - 2, y - ny * h - 2, 4, 4); }
  { const x = G.x1, y = G.y1, r = W * .62 * (1 + .1 * Math.sin(t * 30)), est = (rr, cor) => { c.fillStyle = cor; c.beginPath(); for (let i = 0; i < 16; i++) { const a = t * 2 + i / 16 * TAU, q = i % 2 ? rr * .42 : rr; i ? c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); };
    est(r + 4, '#26314C'); est(r, '#DDE7F7'); c.fillStyle = '#FFFFFF'; bola(c, x, y, r * .35); }
}

const POR_NOME = { 'Flamethrower': fogo, 'Hydro Pump': agua, 'Ice Beam': gelo, 'Psybeam': psi, 'Dragon Pulse': dragao, 'Flash Cannon': aco };
const POR_TIPO = { FIRE: fogo, WATER: agua, ICE: gelo, PSYCHIC: psi, DRAGON: dragao, STEEL: aco };

// c: contexto (de preferência o canvas de pixels já aberto); f: lutador com f.feixe; G: geometria (EF.geoFeixe); t: relógio
export function desenharJato(c, f, G, t) {
  const b = f.feixe, g = b && b.g; if (!g || !G || G.len < 6) return false;
  const fn = POR_NOME[g.nome] || POR_TIPO[g.t] || aco, dur = g.dur || 1, env = Math.min(clamp(b.t / .07, 0, 1), clamp((dur - b.t) / .14, 0, 1));
  if (env <= .02) return true;
  const G2 = { ...G, len2: Math.max(1, Math.hypot(G.x1 - G.x0, G.y1 - G.y0)) };
  c.save(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.lineJoin = 'round';
  try { fn(c, G2, g, t, env); } finally { c.restore(); }
  return true;
}

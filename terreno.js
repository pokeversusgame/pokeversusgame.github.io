// PokeVersus (ex-Dawnclash) (web) — o chão que quebra e FICA quebrado até o fim da luta.
// Tudo é feito com a textura do próprio cenário (a imagem de fundo), não com cores pintadas por cima:
// placas do piso que saltam, giram e caem tombadas; crateras com borda levantada; rachaduras que crescem;
// túnel do Dig com terra revirada; pedrinhas da cor do chão onde caem; poeira que sobe e assenta.
// Regra dele: a arena quebra e muda, nunca encolhe. Nada aqui bloqueia passagem.

const PAL = {
  quarry: { fundo: 'rgba(52,24,12,', sombra: 'rgba(70,34,18,', lado: '#6E3E22', luz: 'rgba(255,236,210,', poeira: [214, 168, 124] },
  caldera: { fundo: 'rgba(8,5,4,', sombra: 'rgba(20,12,10,', lado: '#1E1613', luz: 'rgba(255,170,110,', poeira: [96, 80, 74] },
  gym: { fundo: 'rgba(70,50,22,', sombra: 'rgba(98,72,36,', lado: '#8E6C3C', luz: 'rgba(255,246,220,', poeira: [226, 198, 142] },
  tidepool: { fundo: 'rgba(40,36,28,', sombra: 'rgba(62,56,44,', lado: '#6B6450', luz: 'rgba(255,248,225,', poeira: [196, 186, 160] },
};
const ELEV = Math.asin(.55);   // inclinação da câmera: o chão aparece achatado a 55% na vertical
const G = 1100;

function rng(seed) { let s = (seed | 0) % 233280; if (s <= 0) s += 9973; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

export class Terreno {
  constructor() {
    this.W = 1600; this.H = 900; this.cv = document.createElement('canvas'); this.k = this._folha(this.cv);
    this.parts = []; this.poeiras = []; this.placasV = []; this.rachas = []; this.cel = new Map(); this.pal = PAL.quarry; this.proibido = () => false; this.img = null; this.amostra = null;
    this._iniDecais();
  }

  // nova luta: chão limpo; `proibido(x,y)` diz onde não marcar (lava, água); `img` = imagem de fundo da arena
  limpar(arena, proibido, img, pal, W = 1600, H = 900) {
    // v106: mapa grande (W x H do mundo); as camadas acompanham o tamanho
    if (this.W !== W || this.H !== H) { this.W = W; this.H = H; this._folha(this.cv); if (this.dc) this._folha(this.dc); }
    this.k.clearRect(0, 0, W, H); this.parts = []; this.poeiras = []; this.placasV = []; this.rachas = []; this.cel = new Map(); this._iniDecais();
    this.pal = PAL[arena] || (typeof pal === 'object' && pal) || PAL.quarry; this.proibido = proibido || (() => false); this.img = img || null; this.amostra = null;
  }

  // v172: folha de marcas em pixel art: 1 px = 3 do mundo (o mesmo pixel do cenário e dos Pokémon); quem desenha continua usando medidas do mundo
  _folha(cv) { cv.width = Math.ceil(this.W / 3); cv.height = Math.ceil(this.H / 3); const k = cv.getContext('2d'); k.setTransform(1 / 3, 0, 0, 1 / 3, 0, 0); k.imageSmoothingEnabled = false; return k; }
  _poe(c, cv) { const s = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(cv, 0, 0, cv.width * 3, cv.height * 3); c.imageSmoothingEnabled = s; }

  // quanto daquele tipo já caiu nesta célula de 48 px; devolve true se ainda cabe e conta
  _cabe(tipo, x, y, max) { const ch = tipo + ((x / 48) | 0) + ',' + ((y / 48) | 0), n = this.cel.get(ch) || 0; if (n >= max) return false; this.cel.set(ch, n + 1); return true; }

  // ---------- textura do chão ----------
  _pronta() { return !!(this.img && this.img.complete && this.img.naturalWidth); }
  _fk() { return this.img.naturalWidth / this.W; }
  // copia o chão da região (sx,sy,w,h) para (dx,dy,dw,dh) no contexto k
  _chao(k, sx, sy, w, h, dx, dy, dw = w, dh = h) {
    if (!this._pronta()) { k.fillStyle = this.pal.lado; k.fillRect(dx, dy, dw, dh); return; }
    const f = this._fk(); k.drawImage(this.img, sx * f, sy * f, w * f, h * f, dx, dy, dw, dh);
  }
  // cor média do chão num ponto (para as pedrinhas terem a cor de onde caem)
  _cor(x, y, luz = 0) {
    if (!this.amostra && this._pronta()) { const c = document.createElement('canvas'); c.width = 400; c.height = 225; const k = c.getContext('2d', { willReadFrequently: true }); k.drawImage(this.img, 0, 0, 400, 225); this.amostra = k.getImageData(0, 0, 400, 225).data; }
    if (!this.amostra) return this.pal.lado;
    const i = (Math.max(0, Math.min(224, Math.round(y * 225 / this.H))) * 400 + Math.max(0, Math.min(399, Math.round(x * 400 / this.W)))) * 4, d = this.amostra;
    const m = v => Math.max(0, Math.min(255, Math.round(v * (1 + luz))));
    return `rgb(${m(d[i])},${m(d[i + 1])},${m(d[i + 2])})`;
  }

  // ---------- rachaduras que crescem a partir do impacto ----------
  racha(x, y, R, seed = Math.random() * 1e5) {
    if (this.proibido(x, y)) return; const r = rng(seed), n = 4 + Math.floor(r() * 2), segs = []; R *= .6;
    const galho = (px, py, a0, comp, w, nivel, d0) => {
      const seg = 4 + Math.floor(r() * 3); let d = d0;
      for (let s = 1; s <= seg; s++) {
        const a = a0 + (r() - .5) * .8, l = comp / seg, nx = px + Math.cos(a) * l, ny = py + Math.sin(a) * l * .56;
        if (this.proibido(nx, ny)) break;
        segs.push({ x0: px, y0: py, x1: nx, y1: ny, w: w * (1 - s / (seg + 2)), d }); d += l; px = nx; py = ny;
        if (nivel < 1 && s === 2 && r() < .35) galho(px, py, a + (r() < .5 ? .75 : -.75), comp * .4, w * .6, nivel + 1, d);
      }
    };
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r() * .5; galho(x + Math.cos(a) * R * .1, y + Math.sin(a) * R * .06, a, R * (.5 + r() * .5), 2.6 - (i % 3) * .5, 0, 0); }
    segs.sort((a, b) => a.d - b.d);
    this.rachas.push({ segs, i: 0, t: 0, vel: 900 + R * 4, dmax: segs.length ? segs[segs.length - 1].d : 0 });
    // miolo levemente afundado no ponto do impacto
    const k = this.k, P = this.pal, gr = k.createRadialGradient(x, y, 1, x, y, R * .3);
    gr.addColorStop(0, P.fundo + '.35)'); gr.addColorStop(1, P.fundo + '0)'); k.fillStyle = gr; k.beginPath(); k.ellipse(x, y, R * .3, R * .17, 0, 0, 7); k.fill();
  }
  _segRacha(s) {
    const k = this.k, P = this.pal; k.save(); k.lineCap = 'round';
    k.globalAlpha = .55; k.strokeStyle = this._cor(s.x0, s.y0, .25); k.lineWidth = 3; k.beginPath(); k.moveTo(s.x0, s.y0 + 3); k.lineTo(s.x1, s.y1 + 3); k.stroke();   // beirada de baixo pega luz
    k.globalAlpha = .8; k.strokeStyle = this._cor(s.x0, s.y0, -.62); k.lineWidth = s.w > 1.7 ? 5 : 3; k.beginPath(); k.moveTo(s.x0, s.y0); k.lineTo(s.x1, s.y1); k.stroke();
    k.restore();
  }

  // ---------- cratera: borda de terra levantada + fundo afundado, tudo com a textura do chão ----------
  buraco(x, y, r, seed = Math.random() * 1e5, fundo = 1) {
    if (this.proibido(x, y) || !this._cabe('b', x, y, 2)) return; const k = this.k, P = this.pal, rn = rng(seed), ry = r * .55;
    // sombra macia que a borda joga para baixo/direita
    let g = k.createRadialGradient(x + r * .1, y + ry * .35, r * .5, x + r * .1, y + ry * .35, r * 1.45);
    g.addColorStop(0, P.sombra + (.3 * fundo) + ')'); g.addColorStop(1, P.sombra + '0)'); k.fillStyle = g; k.beginPath(); k.ellipse(x + r * .1, y + ry * .35, r * 1.45, ry * 1.5, 0, 0, 7); k.fill();
    // borda levantada: anel do próprio chão empurrado para cima, com luz em cima e sombra embaixo
    k.save(); k.beginPath(); k.ellipse(x, y - 2, r * 1.32, ry * 1.38, 0, 0, 7); k.ellipse(x, y, r, ry, 0, 0, 7, true); k.clip('evenodd');
    this._chao(k, x - r * 1.4, y - ry * 1.5 + 4, r * 2.8, ry * 3, x - r * 1.4, y - ry * 1.5, r * 2.8, ry * 3);
    g = k.createLinearGradient(x, y - ry * 1.4, x, y + ry * 1.4); g.addColorStop(0, P.luz + '.22)'); g.addColorStop(.5, P.luz + '0)'); g.addColorStop(.62, P.sombra + '0)'); g.addColorStop(1, P.sombra + '.38)');
    k.fillStyle = g; k.fillRect(x - r * 1.4, y - ry * 1.5, r * 2.8, ry * 3); k.restore();
    // fundo: o chão visto mais embaixo (desce na tela), escurecido; a parede do fundo (lado de cima) aparece clara
    k.save(); k.beginPath(); k.ellipse(x, y, r, ry, 0, 0, 7); k.clip();
    this._chao(k, x - r, y - ry, r * 2, ry * 2, x - r * .92, y - ry * .7, r * 1.84, ry * 1.84);
    g = k.createLinearGradient(x, y - ry, x, y + ry); g.addColorStop(0, P.fundo + (.2 * fundo) + ')'); g.addColorStop(.35, P.fundo + (.45 * fundo) + ')'); g.addColorStop(1, P.fundo + (.78 * fundo) + ')');
    k.fillStyle = g; k.fillRect(x - r, y - ry, r * 2, ry * 2);
    k.lineWidth = 2; k.strokeStyle = P.luz + '.25)'; k.beginPath(); k.ellipse(x, y + 1.5, r * .94, ry * .9, 0, Math.PI + .3, -.3); k.stroke();
    k.restore();
    // torrões soltos em volta
    for (let i = 0; i < 9; i++) { const a = rn() * 6.28, d = r * (1.2 + rn() * .5); this._torrao(x + Math.cos(a) * d, y + Math.sin(a) * d * .55, r * (.07 + rn() * .08), rn); }
  }

  // torrão permanente: pedacinho do chão levantado (textura + luz em cima + sombra)
  _torrao(x, y, s, r) {
    if (this.proibido(x, y)) return; const k = this.k, P = this.pal, n = 6;
    k.fillStyle = 'rgba(0,0,0,.25)'; k.beginPath(); k.ellipse(x + s * .35, y + s * .4, s * 1.1, s * .45, 0, 0, 7); k.fill();
    k.save(); k.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * 6.28 + r() * .4, rr = s * (.75 + r() * .4); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * .7; i ? k.lineTo(px, py) : k.moveTo(px, py); } k.closePath();
    k.fillStyle = this._cor(x, y, -.1); k.fill(); k.clip(); this._chao(k, x - s * 1.2, y - s * 1.2 + s * .6, s * 2.4, s * 2.4, x - s * 1.2, y - s * 1.2, s * 2.4, s * 2.4);
    const g = k.createLinearGradient(x, y - s, x, y + s); g.addColorStop(0, P.luz + '.32)'); g.addColorStop(1, P.sombra + '.4)'); k.fillStyle = g; k.fillRect(x - s * 1.3, y - s, s * 2.6, s * 2);
    k.restore();
  }

  // ---------- placas do piso que saltam (o chão se parte em pedaços que voam e caem tombados) ----------
  placas(x, y, R, n = 8, forca = 1) {
    if (this.proibido(x, y)) return; const P = this.pal, k = this.k;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.28 + Math.random() * .6, d = R * (.25 + Math.random() * .55), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * .55;
      if (this.proibido(px, py)) continue;
      if (!this._cabe('p', px, py, 3)) continue;
      const grande = i < (n > 6 ? 2 : 1), s = R * (grande ? .2 + Math.random() * .1 : .07 + Math.random() * .06) * (.85 + .25 * forca);
      const nv = (grande ? 4 : 3) + Math.floor(Math.random() * 2), est = 1 + Math.random() * .7, giro = Math.random() * 3.14, verts = [];
      for (let j = 0; j < nv; j++) { const b = j / nv * 6.28 + (Math.random() - .5) * (4 / nv), rr = s * (.55 + Math.random() * .6), vx = Math.cos(b) * rr * est, vy = Math.sin(b) * rr;
        verts.push([vx * Math.cos(giro) - vy * Math.sin(giro), vx * Math.sin(giro) + vy * Math.cos(giro)]); }
      // o vão de onde a placa saiu fica no chão
      k.save(); k.translate(px, py); k.scale(1, .55); k.beginPath(); verts.forEach(([vx, vy], j) => j ? k.lineTo(vx, vy) : k.moveTo(vx, vy)); k.closePath();
      k.fillStyle = P.fundo + '.38)'; k.fill(); k.restore();
      const v = (30 + Math.random() * 70) * forca * (grande ? .5 : 1);
      this.placasV.push({ sx: px, sy: py, x: px, y: py, z: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .55, vz: (200 + Math.random() * 200) * forca * (grande ? .75 : 1), rot: (Math.random() - .5) * .5, vr: (Math.random() - .5) * 5,
        tilt: 0, vt: (Math.random() < .5 ? -1 : 1) * (3 + Math.random() * 6), repouso: (Math.random() < .5 ? -1 : 1) * (.2 + Math.random() * .45), verts, s, q: 0, t0: 0 });
    }
  }
  _desenhaPlaca(k, p) {
    const P = this.pal, ys = Math.sin(ELEV + p.tilt), esp = Math.max(3, p.s * .4) * Math.max(.35, Math.abs(Math.cos(ELEV + p.tilt)));
    k.fillStyle = 'rgba(0,0,0,' + (.2 - Math.min(.14, p.z / 600)) + ')'; k.beginPath(); k.ellipse(p.x + 2, p.y + 2, p.s * (1 + p.z / 300), p.s * .48 * (1 + p.z / 300), 0, 0, 7); k.fill();
    k.save(); k.translate(p.x, p.y - p.z); k.rotate(p.rot);
    const caminho = () => { k.beginPath(); p.verts.forEach(([vx, vy], j) => j ? k.lineTo(vx, vy) : k.moveTo(vx, vy)); k.closePath(); };
    // espessura: a lateral de terra aparece embaixo da face
    k.save(); k.translate(0, esp); k.scale(1, ys || .01); caminho(); k.fillStyle = P.lado; k.fill(); k.restore();
    k.save(); k.scale(1, ys || .01); caminho();
    if (ys > 0) {
      k.save(); k.clip(); this._chao(k, p.sx - p.s * 1.3, p.sy - p.s * 1.3 * .55, p.s * 2.6, p.s * 2.6 * .55, -p.s * 1.3, -p.s * 1.3, p.s * 2.6, p.s * 2.6);
      const luz = Math.sin(p.tilt) * .2; k.fillStyle = luz > 0 ? P.luz + luz.toFixed(2) + ')' : 'rgba(0,0,0,' + (-luz).toFixed(2) + ')'; k.fillRect(-p.s * 1.5, -p.s * 1.5, p.s * 3, p.s * 3); k.restore();
    } else { k.fillStyle = P.lado; k.fill(); }
    k.strokeStyle = P.fundo + '.3)'; k.lineWidth = 1 / Math.max(.3, Math.abs(ys)); k.stroke(); k.restore();
    k.restore();
  }

  // ---------- túnel do Dig: terra revirada dos dois lados e um rego no meio ----------
  sulco(x0, y0, x1, y1, w = 12) {
    if (this.proibido(x1, y1) || this.proibido(x0, y0)) return; const k = this.k, P = this.pal, d = Math.hypot(x1 - x0, y1 - y0); if (d < 1) return;
    const nx = -(y1 - y0) / d, ny = (x1 - x0) / d;
    // tudo opaco e com ponta redonda: segmentos seguidos se fundem num rastro só, sem emendas
    const L = (ox, oy, cor, lw) => { k.strokeStyle = cor; k.lineWidth = lw; k.beginPath(); k.moveTo(x0 + ox, y0 + oy); k.lineTo(x1 + ox, y1 + oy); k.stroke(); };
    k.save(); k.lineCap = 'round';
    L(0, 0, this._cor(x1, y1, -.28), w * .75);                                        // terra revirada (mais escura que o chão)
    L(0, 0, this._cor(x1, y1, -.12), w * .38);                                        // meio já assentando
    k.restore();
    const rn = rng(x1 * 7 + y1 * 13); if (rn() < .5) { const s = rn() < .5 ? -1 : 1, u = rn(); this._torrao(x0 + (x1 - x0) * u + nx * w * (1.05 + rn() * .4) * s, y0 + (y1 - y0) * u + ny * w * .6 * s, w * (.14 + rn() * .1), rn); }
  }

  // ---------- partículas ----------
  lascas(x, y, n, forca = 1, alt = 0) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (60 + Math.random() * 180) * forca;
      this.parts.push({ x, y, z: alt + Math.random() * 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .55, vz: (180 + Math.random() * 260) * forca, s: 2.2 + Math.random() * 4 * Math.min(1.6, forca), rot: Math.random() * 6, vr: (Math.random() - .5) * 14, cor: this._cor(x, y, (Math.random() - .5) * .35), q: 0 }); } }
  poeira(x, y, R, n = 8, dur = 1.4) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = R * (.4 + Math.random() * .8);
    this.poeiras.push({ x: x + Math.cos(a) * R * .2, y: y + Math.sin(a) * R * .1, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .45, s: R * (.22 + Math.random() * .2), t: 0, d: dur * (.7 + Math.random() * .6), sobe: 14 + Math.random() * 26 }); } }

  update(dt) { if (!dt) return; this._updDecais(dt);
    // rachaduras avançam pelo chão
    for (let i = this.rachas.length - 1; i >= 0; i--) { const r = this.rachas[i]; r.t += dt; const lim = r.t * r.vel;
      while (r.i < r.segs.length && r.segs[r.i].d <= lim) this._segRacha(r.segs[r.i++]); if (r.i >= r.segs.length) this.rachas.splice(i, 1); }
    // placas: voam girando, quicam uma vez e assentam tombadas (viram parte do chão)
    for (let i = this.placasV.length - 1; i >= 0; i--) { const p = this.placasV[i]; p.vz -= G * dt; p.z += p.vz * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.q === 0) { p.tilt += p.vt * dt; if (p.tilt > .95 || p.tilt < -.45) { p.vt = -p.vt * .8; p.tilt = Math.max(-.45, Math.min(.95, p.tilt)); } } else p.tilt += (p.repouso - p.tilt) * Math.min(1, dt * 9);
      if (p.z <= 0) { p.z = 0;
        if (p.q < 1 && Math.abs(p.vz) > 90) { p.q++; p.vz = -p.vz * .3; p.vx *= .4; p.vy *= .4; p.vr *= .35; }
        else { p.tilt = p.repouso; if (!this.proibido(p.x, p.y)) this._desenhaPlaca(this.k, p); this.placasV.splice(i, 1); } } }
    for (let i = this.parts.length - 1; i >= 0; i--) { const p = this.parts[i]; p.vz -= G * dt; p.z += p.vz * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.z <= 0) { p.z = 0; if (p.q < 1 && Math.abs(p.vz) > 120) { p.q++; p.vz = -p.vz * .32; p.vx *= .45; p.vy *= .45; p.vr *= .5; } else {
          if (p.s > 4 && !this.proibido(p.x, p.y)) this._torrao(p.x, p.y, p.s * .8, rng(p.x * 31 + p.y * 17)); this.parts.splice(i, 1); } } }
    for (let i = this.poeiras.length - 1; i >= 0; i--) { const q = this.poeiras[i]; q.t += dt; const am = Math.exp(-dt * 2.2); q.vx *= am; q.vy *= am; q.x += q.vx * dt; q.y += q.vy * dt; if (q.t >= q.d) { this._assenta(q); this.poeiras.splice(i, 1); } }
  }
  // bojo de terra que anda por cima de quem cava (desenhado a cada quadro no canvas da luta)
  bojo(c, x, y, r, t) { const P = this.pal, h = r * .5 + Math.sin(t * 26) * 1.6;
    c.save(); c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(x + 3, y + 3, r * 1.05, r * .38, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(x, y, r, h, 0, Math.PI, 0); c.ellipse(x, y, r, r * .3, 0, 0, Math.PI); c.closePath(); c.fillStyle = this._cor(x, y, -.15); c.fill(); c.save(); c.clip();
    this._chao(c, x - r, y - r * .5, r * 2, r, x - r, y - h - r * .1, r * 2, h + r * .45);
    const g = c.createLinearGradient(x - r * .4, y - h, x + r * .5, y + r * .3); g.addColorStop(0, P.luz + '.3)'); g.addColorStop(.5, P.luz + '0)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); c.fillStyle = g; c.fillRect(x - r, y - h - 2, r * 2, h + r * .5);
    c.restore(); c.restore(); }
  // um tufo pronto (guardado): r = raio em blocos, some = 0 inteiro a 4 quase nada, va = 3 formatos
  _tufo(r, some, va) { const ch = r + '|' + some + '|' + va + '|' + this.pal.poeira; const G = this._tufos || (this._tufos = new Map()); let cv = G.get(ch); if (cv) return cv; if (G.size > 400) G.clear();
    const w = r * 3 + 3, h = r * 2 + 3, cx = w / 2, cy = h / 2, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], tom = m => 'rgb(' + this.pal.poeira.map(v => Math.max(0, Math.min(255, Math.round(v * m)))).join() + ')', T = [tom(1.14), tom(.98), tom(.8)];
    const L = [[0, 0, r], [-r * .62, r * .22, r * (.6 + va * .06)], [r * .6, r * (.3 - va * .14), r * (.68 - va * .07)]]; cv = document.createElement('canvas'); cv.width = w; cv.height = h; const k = cv.getContext('2d');
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let d = 9; for (const [a, b, s] of L) d = Math.min(d, Math.hypot(x + .5 - cx - a, (y + .5 - cy - b) * 1.15) / Math.max(.8, s)); if (d > 1 || B[(y & 3) * 4 + (x & 3)] < some * 3.4) continue; const l = (x - cx) * .4 + (y - cy); k.fillStyle = l < -r * .25 ? T[0] : l < r * .5 ? T[1] : T[2]; k.fillRect(x, y, 1, 1); }
    G.set(ch, cv); return cv; }
  _assenta(q) { if (this.proibido(q.x, q.y) || !this._cabe('d', q.x, q.y, 5)) return; const k = this.k, [r, g, b] = this.pal.poeira, s = q.s * 1.8;
    const gr = k.createRadialGradient(q.x, q.y, 0, q.x, q.y, s); gr.addColorStop(0, `rgba(${r},${g},${b},.07)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    k.fillStyle = gr; k.beginPath(); k.ellipse(q.x, q.y, s, s * .55, 0, 0, 7); k.fill(); }
  desenharChao(c) { this._poe(c, this.cv); this._desenhaDecais(c); }
  desenharParticulas(c) { const P = this.pal; c.save();
    for (const p of this.placasV) this._desenhaPlaca(c, p);
    for (const p of this.parts) { c.globalAlpha = .3; c.fillStyle = '#000'; c.beginPath(); c.ellipse(p.x, p.y, p.s, p.s * .4, 0, 0, 7); c.fill(); c.globalAlpha = 1;
      c.save(); c.translate(p.x, p.y - p.z); c.rotate(p.rot); c.fillStyle = p.cor; c.beginPath(); c.moveTo(-p.s, -p.s * .5); c.lineTo(p.s * .3, -p.s); c.lineTo(p.s, p.s * .2); c.lineTo(-p.s * .2, p.s * .8); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; c.stroke(); c.restore(); }
    // v170: poeira em pixel art: nuvenzinhas de blocos de 3 px, em 3 tons, que crescem e se desfazem em pontilhado
    const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.globalAlpha = .8;
    for (const q of this.poeiras) { const u = q.t / q.d, y = q.y - q.sobe * u, r = Math.max(1, Math.min(9, Math.round(q.s * (.42 + u * .5) / 3))), im = this._tufo(r, u < .35 ? 0 : Math.min(4, 1 + Math.floor((u - .35) / .1625)), (q.va ??= (Math.random() * 3) | 0));
      c.drawImage(im, Math.round(q.x / 3 - im.width / 2) * 3, Math.round(y / 3 - im.height / 2) * 3, im.width * 3, im.height * 3); }
    c.imageSmoothingEnabled = sm;
    c.restore(); }

  // =====================================================================================================
  // DECAIS: marcas no chão que ficam até o fim da luta (só visual, não mexem em nada do jogo).
  // Pixel art: blocos de 4 px do mundo, poucas cores. Carimbos opacos num canvas próprio (dc), desenhado de uma vez com
  // alpha fixo (o fundo pintado da arena continua aparecendo e o carimbo de cima não soma com o de baixo).
  // Fogo: chamas pequenas vivas por 6 a 10 s e depois mancha de queimado. Veneno: poça com bolhas. Fantasma/sombrio: manchas e fiapos.
  // Tetos: DEC_MAX carimbos no total, DEC_VIVOS efeitos vivos (chamas, bolhas, fiapos), máximo por célula de 56 px.
  // =====================================================================================================
  _iniDecais() {
    if (!this.dc) { this.dc = document.createElement('canvas'); this.dk = this._folha(this.dc); }
    this.dk.clearRect(0, 0, this.W, this.H); this.nDec = 0; this.vivos = []; this.dcel = new Map(); this.dcT = {}; this.rel = 0;
  }
  // um disco irregular de blocos 4x4 (achatado pela perspectiva); cols = [borda, corpo, brilho]
  _bloco(k, x, y, R, cols, seed, ratio = .55, brilho = .05) {
    const rn = rng(seed), p1 = rn() * 6.28, p2 = rn() * 6.28, C = 3, rx = R, ry = R * ratio;
    const gx0 = Math.floor((x - rx - C) / C), gx1 = Math.ceil((x + rx + C) / C), gy0 = Math.floor((y - ry - C) / C), gy1 = Math.ceil((y + ry + C) / C);
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
      const dx = gx * C + 1.5 - x, dy = (gy * C + 1.5 - y) / ratio, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const lim = R * (.86 + .14 * Math.sin(a * 3 + p1) + .1 * Math.sin(a * 5 + p2));
      if (d > lim) continue;
      k.fillStyle = d > lim - C * 1.15 ? cols[0] : (rn() < brilho ? cols[2] : cols[1]); k.fillRect(gx * C, gy * C, C, C);
    }
  }
  _quadradinhos(k, x, y, n, esp, cor, seed, tam = 4) { const rn = rng(seed); k.fillStyle = cor; for (let i = 0; i < n; i++) { const a = rn() * 6.28, d = rn() * esp; k.fillRect(Math.round((x + Math.cos(a) * d) / 4) * 4, Math.round((y + Math.sin(a) * d * .55) / 4) * 4, tam, tam); } }
  _pedrinha(k, x, y, s, seed) { const C = 4, w = s, rn = rng(seed); x = Math.round(x / C) * C; y = Math.round(y / C) * C;
    k.fillStyle = 'rgba(30,20,14,1)'; k.fillRect(x - C, y + w * C - C, (w + 2) * C, C);        // sombra embaixo
    const col = ['#8a7566', '#a89580', '#6a584c'][(rn() * 3) | 0];
    k.fillStyle = col; k.fillRect(x, y, w * C, w * C); k.fillStyle = '#5a4a40'; k.fillRect(x, y + (w - 1) * C, w * C, C); k.fillStyle = '#d4c4aa'; k.fillRect(x, y, C, C); }
  _podeDecal(tipo, x, y, max = 3) {
    if (x < 8 || y < 8 || x > this.W - 8 || y > this.H - 8 || this.proibido(x, y)) return false;   // v172: valia só até 1600x900, e nos mapas grandes a luta quase não deixava marca
    const ch = tipo + ((x / 56) | 0) + ',' + ((y / 56) | 0), n = this.dcel.get(ch) || 0; if (n >= max) return false; this.dcel.set(ch, n + 1); return true; }
  // pede uma marca do tipo no ponto (x,y) do chão; R = tamanho do alvo (raio); o.feixe = vindo de feixe contínuo (mais espaçado)
  decal(tipo, x, y, R = 26, o = {}) {
    const gap = o.feixe ? .14 : .2; if (this.rel - (this.dcT[tipo] ?? -9) < gap) return; this.dcT[tipo] = this.rel;
    const k = this.dk, forte = !!o.forte, rn = Math.random, seed = (rn() * 1e5) | 0, off = (r) => [x + (rn() - .5) * 2 * r, y + (rn() - .5) * r];
    const tam = Math.max(18, R);
    switch (tipo) {
      case 'WATER': { if (this.nDec >= 260) return; const [px, py] = off(tam * 1.1); if (!this._podeDecal('w', px, py, 3)) return;
        this._bloco(k, px, py, tam * (.9 + rn() * .7) * (forte ? 1.2 : 1), ['#2a63a8', '#3f86d0', '#9edcff'], seed, .5, .035); this.nDec++;
        if (rn() < .5) { const [qx, qy] = off(tam * 1.6); if (this._podeDecal('w', qx, qy, 3)) { this._bloco(k, qx, qy, tam * .35, ['#2a63a8', '#3f86d0', '#9edcff'], seed + 1, .5, 0); this.nDec++; } } break; }
      case 'FIRE': { const [px, py] = off(tam * 1.1); if (!this._podeDecal('f', px, py, 2) || this.vivos.length >= 28) return;
        this._bloco(k, px, py + 2, tam * .55, ['#1e130e', '#33211a', '#4a3226'], seed, .5, .05); this.nDec++;
        const n = forte ? 2 : 1; for (let i = 0; i < n; i++) { const [fx, fy] = off(tam * .5); this.vivos.push({ k: 'chama', x: Math.round(fx / 4) * 4, y: Math.round(fy / 4) * 4, t: 0, vida: 6 + rn() * 4, h: 3 + ((rn() * 3) | 0), ph: rn() * 9, R: tam * .5 }); } break; }
      case 'ELECTRIC': { if (this.nDec >= 260) return; const [px, py] = off(tam); if (!this._podeDecal('e', px, py, 2)) return;
        this._bloco(k, px, py, tam * .5, ['#1c1612', '#2e2620', '#5a4a30'], seed, .5, .05); k.fillStyle = '#ffe23a';
        let zx = Math.round(px / 4) * 4, zy = Math.round(py / 4) * 4; for (let i = 0; i < 6; i++) { k.fillRect(zx, zy, 4, 4); zx += (i % 2 ? 4 : -4) + ((rn() * 3 | 0) - 1) * 4; zy += 4 * (rn() < .5 ? 0 : 1); } this.nDec++; break; }
      case 'GRASS': { if (this.nDec >= 260) return; const [px, py] = off(tam * 1.3); if (!this._podeDecal('g', px, py, 3)) return;
        for (let i = 0; i < 4; i++) { const lx = Math.round((px + (rn() - .5) * tam) / 4) * 4, ly = Math.round((py + (rn() - .5) * tam * .5) / 4) * 4, c = ['#2e8a2a', '#5ad83a', '#9af06a'][(rn() * 3) | 0];
          k.fillStyle = '#1a5a1c'; k.fillRect(lx, ly + 4, 8, 4); k.fillStyle = c; k.fillRect(lx, ly, 8, 4); k.fillRect(lx + 4, ly - 4, 4, 4); } this.nDec++; break; }
      case 'ICE': { if (this.nDec >= 260) return; const [px, py] = off(tam * 1.1); if (!this._podeDecal('i', px, py, 2)) return;
        this._bloco(k, px, py, tam * .9, ['#7fc8e0', '#bfeaf5', '#ffffff'], seed, .5, .09); this.nDec++;
        for (let i = 0; i < 3; i++) { const cx = Math.round((px + (rn() - .5) * tam * 1.5) / 4) * 4, cy = Math.round((py + (rn() - .5) * tam * .7) / 4) * 4; k.fillStyle = '#e8fbff'; k.fillRect(cx, cy - 8, 4, 12); k.fillRect(cx - 4, cy - 4, 12, 4); } break; }
      case 'ROCK': case 'GROUND': case 'FIGHTING': case 'STEEL': { if (this.nDec >= 260) return; const [px, py] = off(tam * 1.5); if (!this._podeDecal('r', px, py, 3)) return;
        if (tipo === 'GROUND') this._bloco(k, px, py, tam * .6, ['#4a3020', '#6a4a30', '#8a6a48'], seed, .5, .04);
        const n = tipo === 'FIGHTING' ? 2 : 3 + ((rn() * 3) | 0); for (let i = 0; i < n; i++) { const a = rn() * 6.28, d = rn() * tam * 1.2; this._pedrinha(k, px + Math.cos(a) * d, py + Math.sin(a) * d * .55, 1 + ((rn() * 2.4) | 0), seed + i); } this.nDec++; break; }
      case 'POISON': { if (this.nDec >= 260) return; const [px, py] = off(tam); if (!this._podeDecal('p', px, py, 2)) return;
        this._bloco(k, px, py, tam * .85, ['#5a1f78', '#8a3cb0', '#c078e8'], seed, .5, .05); this.nDec++;
        if (this.vivos.length < 28) for (let i = 0; i < 2; i++) { const [bx, by] = off(tam * .7); this.vivos.push({ k: 'bolha', x: Math.round(bx / 4) * 4, y: Math.round(by / 4) * 4, t: 0, vida: 1e9, ph: rn() * 9, per: .9 + rn() * .8 }); } break; }
      case 'GHOST': case 'DARK': case 'DRAGON': case 'PSYCHIC': { if (this.nDec >= 260) return; const [px, py] = off(tam); if (!this._podeDecal('s', px, py, 2)) return;
        const P = { GHOST: ['#2a1848', '#3e2668', '#6a48a8'], DARK: ['#150e1a', '#241a2e', '#3a2a4a'], DRAGON: ['#2a1a6a', '#3e2a98', '#7a5aff'], PSYCHIC: ['#8a2058', '#c0407e', '#ff9ad0'] }[tipo];
        this._bloco(k, px, py, tam * .7, P, seed, .5, .05); this.nDec++;
        if ((tipo === 'GHOST' || tipo === 'DARK') && this.vivos.length < 28) this.vivos.push({ k: 'fiapo', x: Math.round(px / 4) * 4, y: Math.round(py / 4) * 4, t: 0, vida: 1e9, ph: rn() * 9, cor: tipo === 'GHOST' ? '#b898ff' : '#8a6a9a' }); break; }
    }
  }
  _updDecais(dt) {
    this.rel += dt;
    for (let i = this.vivos.length - 1; i >= 0; i--) { const v = this.vivos[i]; v.t += dt;
      if (v.t >= v.vida) { if (v.k === 'chama') { this._bloco(this.dk, v.x, v.y + 2, v.R * 1.1, ['#17100c', '#261912', '#3a281e'], (v.x * 7 + v.y) | 0, .5, .06); } this.vivos.splice(i, 1); } }
  }
  _desenhaDecais(c) {
    c.save(); c.globalAlpha = .8; this._poe(c, this.dc); c.globalAlpha = 1;
    const t = this.rel;
    for (const v of this.vivos) {
      if (v.k === 'chama') { const rest = v.vida - v.t, esc = rest < 1.2 ? Math.max(.34, rest / 1.2) : (v.t < .3 ? .4 + v.t / .3 * .6 : 1), h = Math.max(1, Math.round(v.h * esc)), f = Math.floor(t * 9 + v.ph) % 3;
        const x = v.x, y = v.y; c.fillStyle = 'rgba(20,10,6,.45)'; c.fillRect(x - 8, y + 2, 20, 4);
        c.fillStyle = '#d8340e'; c.fillRect(x - 4, y - 4, 12, 4); c.fillRect(x, y - 8, 4, 4);      // base larga
        c.fillStyle = '#ff8a1e'; c.fillRect(x - 4 + (f === 1 ? 4 : 0), y - 8, 8, 4);
        if (h > 2) { c.fillRect(x + (f === 0 ? 0 : 4) - 0, y - 12, 4, 4); }
        if (h > 3) { c.fillStyle = '#d8340e'; c.fillRect(x + (f === 2 ? -4 : 4), y - 4 * h + 4, 4, 4); }
        c.fillStyle = '#ffd23a'; c.fillRect(x, y - 4, 4, 4); if (h > 1) c.fillRect(x + (f === 1 ? 4 : 0), y - 8, 4, 4); if (h > 4) { c.fillStyle = '#ff8a1e'; c.fillRect(x + (f === 0 ? 4 : 0), y - 4 * h, 4, 4); } }
      else if (v.k === 'bolha') { const u = ((t + v.ph) % (v.per * 2)) / (v.per * 2), r = u < .85 ? 4 + Math.floor(u * 6) * 2 : 12;
        if (u < .85) { c.fillStyle = '#c078e8'; c.fillRect(v.x, v.y - r + 4, r, r); c.fillStyle = '#e8c0ff'; c.fillRect(v.x, v.y - r + 4, 4, 4); c.fillStyle = '#5a1f78'; c.fillRect(v.x, v.y, r, 4); }
        else { c.fillStyle = '#e8c0ff'; c.fillRect(v.x - 4, v.y - 8, 4, 4); c.fillRect(v.x + 12, v.y - 8, 4, 4); c.fillRect(v.x + 4, v.y - 16, 4, 4); } }
      else if (v.k === 'fiapo') { const u = ((t * .7 + v.ph) % 1); c.globalAlpha = (1 - u) * .8; c.fillStyle = v.cor; const y = v.y - u * 44, x = v.x + Math.round(Math.sin(u * 9 + v.ph) * 2) * 4; c.fillRect(x, y, 8, 4); c.fillRect(x + 4, y - 4, 4, 4); c.fillRect(x - 4, y + 4, 4, 4); c.globalAlpha = 1; }
    }
    c.restore();
  }
}

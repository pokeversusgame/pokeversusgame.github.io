// Fire Ash Alvorada - player das animações de golpe (porte de mod/34_Alvorada_AnimGolpes.rb para canvas).
// Toca as animações desenhadas à mão (PBAnimation / pacote PRAS) no mundo da luta em tempo real:
// - focus 1 (no alvo) e 2 (no usuário) acompanham os lutadores de verdade;
// - focus 3 (ponto a ponto) é mapeado no vetor real usuário -> alvo (posição, giro e escala; espelhado se o alvo está à esquerda);
// - focus 4 (de tela) fica centrado no ponto do golpe, em escala;
// - fases: a carga toca no usuário, a viagem acompanha o projétil real, o impacto toca onde ele acerta;
// - jatos: o desenho estica do usuário até a ponta do jato enquanto ele dura;
// - fundo/frente de tela inteira e flashes viram luz (ou sombra) local em volta do alvo;
// - sons: só avisa por callback (aoSom), não toca áudio. Tudo termina em ~0,9 s (fps_para).
// Sem DOM além de canvas/Image. Não importa nada.

import { Pix } from './fx.js';
const CEL = 192;
const UX = 128, UY = 224, TX = 384, TY = 96;        // FOCUSUSER / FOCUSTARGET da batalha clássica
const CX = TX - UX, CY = TY - UY;                   // vetor clássico usuário -> alvo
const CL2 = CX * CX + CY * CY, CL = Math.sqrt(CL2);
const FPS = 20;                                      // PBAnimationPlayerX: 20 quadros por segundo
const ESCALA = 1.3;                                  // multiplicador geral do desenho em relação aos lutadores
const MAX_FOLHAS = 4;                                // folhas inteiras mantidas na memória (os átlas já ficam prontos)

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ti = v => Math.trunc(v);                       // Ruby: to_i (os quadros foram empacotados como inteiros)

let DADOS = null;                                    // nome -> registro bruto do golpes.json
let CHAVES = null;                                   // chave normalizada -> nome
let BASE = 'anim/';
const DEFS = new Map();                              // nome -> Def
const FOLHAS = new Map();                            // url -> Promise<Image>

const chave = n => String(n).toLowerCase().replace(/[^a-z0-9]/g, '');

// Cor média dos fundos de tela inteira (o Ruby mede a imagem; aqui as imagens de fundo não vêm no pacote,
// então ficam estas cores estimadas pelo nome). Dá para ajustar com CORES_FUNDO['nome do arquivo'] = [r,g,b].
export const CORES_FUNDO = {
  'underwater bg': [40, 100, 190], 'black bg': [0, 0, 0], 'psychic bg': [190, 60, 170],
  'earthquake bg': [120, 85, 50], 'sandstorm': [205, 175, 115], 'megahorn bg': [110, 90, 60],
  'speed bg': [200, 220, 255], 'spotlight bg': [10, 10, 14], 'space bg': [14, 10, 50], 'flash fg': [255, 255, 255]
};
function corMedia(nome) {
  const k = String(nome).toLowerCase().replace(/\.[a-z]+$/, '').replace(/^pras-\s*/, '').trim();
  return CORES_FUNDO[k] || CORES_FUNDO[String(nome).toLowerCase()] || [255, 255, 255];
}

function mkCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}

export async function carregarAnims(base = 'anim/') {
  BASE = base.endsWith('/') ? base : base + '/';
  if (!DADOS) {
    const r = await fetch(BASE + 'golpes_sons.json');
    if (!r.ok) throw new Error('golpes.json: ' + r.status);
    DADOS = await r.json();
    CHAVES = new Map(Object.keys(DADOS).map(n => [chave(n), n]));
  }
  return Object.keys(DADOS);
}

function folha(grafico) {
  const arq = /\.png$/i.test(grafico) ? grafico : grafico + '.png';   // um dos gráficos vem sem extensão
  const url = BASE + encodeURIComponent(arq);
  let p = FOLHAS.get(url);
  if (!p) {
    p = new Promise((ok, falha) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = () => { FOLHAS.delete(url); falha(new Error('folha não encontrada: ' + url)); };
      im.src = url;
    });
    FOLHAS.set(url, p);
    while (FOLHAS.size > MAX_FOLHAS) FOLHAS.delete(FOLHAS.keys().next().value);
  }
  return p;
}

// hue_change do RGSS: gira o matiz (HSV) de cada pixel. Se o canvas estiver "sujo" (file://), cai no filtro CSS.
function girarMatiz(cv, graus) {
  const g = cv.getContext('2d');
  try {
    const im = g.getImageData(0, 0, cv.width, cv.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255;
      const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), c = mx - mn;
      if (c === 0) continue;                                   // cinza: matiz não muda
      let h = mx === r ? ((gg - b) / c) % 6 : mx === gg ? (b - r) / c + 2 : (r - gg) / c + 4;
      h = (((h * 60 + graus) % 360) + 360) % 360;
      const s = c / mx, v = mx, hh = h / 60, x = c * (1 - Math.abs(hh % 2 - 1)), m = v - c;
      let rr, g2, bb;
      if (hh < 1) [rr, g2, bb] = [c, x, 0]; else if (hh < 2) [rr, g2, bb] = [x, c, 0];
      else if (hh < 3) [rr, g2, bb] = [0, c, x]; else if (hh < 4) [rr, g2, bb] = [0, x, c];
      else if (hh < 5) [rr, g2, bb] = [x, 0, c]; else [rr, g2, bb] = [c, 0, x];
      void s;
      d[i] = Math.round((rr + m) * 255); d[i + 1] = Math.round((g2 + m) * 255); d[i + 2] = Math.round((bb + m) * 255);
    }
    g.putImageData(im, 0, 0);
  } catch (e) {
    const c2 = mkCanvas(cv.width, cv.height), g2 = c2.getContext('2d');
    g2.filter = `hue-rotate(${graus}deg)`;                       // aproximação (rotação linear de cor)
    g2.drawImage(cv, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height); g.drawImage(c2, 0, 0);
  }
}

// Desenhos "de tela inteira" da batalha clássica que na arena viram retângulo (revisão de 11/12, golpe por golpe):
// 'fora' = não desenha as células de tela; 'grande' = só tira as enormes; 'mascara' = desenha num disco suave em volta do golpe.
const TELA = {
  'Seismic Toss': 'fora', 'Luster Purge': 'fora',
  'Surf': 'mascara', 'Sludge Wave': 'mascara', 'Muddy Water': 'mascara'
};
// células que viram defeito na arena: bola escura do Fly ("bomba" preta no alvo), quadrado branco do Origin Pulse,
// anel verde do Night Daze (desenhado a 5700% em modo diferença, cruza a arena inteira)
const OCULTA = { 'Fly': [1], 'Origin Pulse': [9], 'Night Daze': [0] };

function mkCel(c, j) {
  const n = (v, d) => ti(v ?? d);
  const zx = n(c[2], 100);
  return {
    p: n(c[7], 0), x: n(c[0], 0), y: n(c[1], 0), zx, zy: n(c[11], zx), an: n(c[3], 0), mi: n(c[4], 0),
    bl: n(c[5], 0), op: n(c[8], 255), fo: n(c[26], j === 0 ? 2 : 1), pr: n(c[25], 1), vi: n(c[6], 1),
    cr: n(c[12], 0), cg: n(c[13], 0), cb: n(c[14], 0), ca: n(c[15], 0),
    tr: n(c[16], 0), tg: n(c[17], 0), tb: n(c[18], 0), tk: n(c[19], 0), ix: j
  };
}

//===============================================================================
// Uma animação compilada: quadros, fases (carga, viagem, impacto), sons e fundos.
//===============================================================================
// v186: golpes_sons.json (55 KB) no lugar do golpes.json (8,5 MB): nenhum golpe usa mais o desenho antigo, só os sons e os tempos deles
class SoSons { constructor(nome, [ini, sons]) { this.nome = nome; this.ini = ini; this.sons = new Map(); for (const [f, ...x] of sons) { if (!this.sons.has(f)) this.sons.set(f, []); this.sons.get(f).push(x); } } }
class Def {
  constructor(nome, reg) {
    this.nome = nome; this.grafico = reg.grafico; this.hue = ti(reg.matiz || 0);
    this.quadros = reg.quadros.map(f => { const L = []; (f || []).forEach((c, j) => { if (c) L.push(mkCel(c, j)); }); return L; });
    if (reg.inv) {   // "OppMove": usuário e alvo trocados na tela clássica
      for (const f of this.quadros) for (const c of f) {
        if (c.ix < 2) continue;
        if (c.fo === 1) { c.fo = 2; c.x += UX - TX; c.y += UY - TY; }
        else if (c.fo === 2) { c.fo = 1; c.x += TX - UX; c.y += TY - UY; }
        else if (c.fo === 3) { c.x = UX + TX - c.x; c.y = UY + TY - c.y; }
      }
    }
    this.sons = new Map(); this.fundos = [];
    for (const t of reg.tempos || []) {
      const nm = t.som ?? t.nome ?? '';
      if (t.tipo === 0) { if (nm !== '') { if (!this.sons.has(t.f)) this.sons.set(t.f, []); this.sons.get(t.f).push([nm, t.vol ?? 80, t.pit ?? 100]); } }
      else if (t.tipo >= 1 && t.tipo <= 4) this.fundos.push({ f: t.f, tipo: t.tipo, nome: nm, r: t.r, g: t.g, b: t.b, op: t.op, dur: t.dur ?? 5 });
    }
    this.fundos.sort((a, b) => a.f - b.f);
    this.atlas = null; this.erro = false; this._p = null;
    this.analisar();
  }

  visivel(c) { return c.vi === 1 && c.op > 0 && c.ix >= 2; }

  // posição ao longo do vetor usuário -> alvo (0 = usuário, 1 = alvo); null = de tela
  uDe(c) {
    if (c.fo === 1) return 1.0; if (c.fo === 2) return 0.0; if (c.fo === 4) return null;
    const px = c.x - UX, py = c.y - UY;
    return (px * CX + py * CY) / CL2;
  }

  analisar() {
    const n = this.quadros.length, pad = new Set();
    const cheio = new Array(n).fill(false), umax = new Array(n).fill(null), alvo1 = new Array(n).fill(false);
    this.tela = false; this.usuarioSo = true;
    this.quadros.forEach((f, k) => {
      for (const c of f) {
        if (!this.visivel(c)) continue;
        cheio[k] = true;
        if (c.p >= 0) {
          pad.add(c.p);
          const u = this.uDe(c);
          if (u !== null && c.fo !== 1) umax[k] = Math.max(umax[k] ?? -9, u);
          if (c.fo === 1) alvo1[k] = true;
          if (c.fo === 4) this.tela = true;
          if (c.fo !== 2) this.usuarioSo = false;
        }
      }
    });
    this.padroes = [...pad].sort((a, b) => a - b);
    this.esfumar = new Set();   // desenho "de tela inteira" grande: a borda de baixo some em vez de ficar no meio da arena
    for (const f of this.quadros) for (const c of f) {
      if (c.ix < 2 || c.p < 0 || c.fo !== 4) continue;
      if (c.zx >= 150 || c.zy >= 150) this.esfumar.add(c.p);
    }
    this.ini = Math.max(0, cheio.indexOf(true));
    this.fim = cheio.lastIndexOf(true) + 1;
    if (this.fim < this.ini) this.fim = this.ini;
    let k = this.ini;
    while (k < this.fim && !alvo1[k] && (umax[k] ?? 0) <= 0.33) k++;
    this.cargaFim = k;
    while (k < this.fim && !alvo1[k] && (umax[k] ?? 0) < 0.9) k++;
    this.impactoIni = k;
    this.cheio = cheio; this.umax = umax;
    this.ev = new Set(this.fundos.map(t => t.f));
  }

  get vazia() { return this.fim <= this.ini || this.padroes.length === 0; }
  get viagem() { return this.impactoIni > this.cargaFim; }
  get carga() { return this.cargaFim > this.ini; }
  get impacto() { return this.fim > this.impactoIni; }

  // sequência de quadros [a, b), sem os buracos longos (3+ quadros vazios viram 1)
  seq(a, b) {
    const s = []; let vazio = 0;
    for (let k = a; k < b; k++) {
      if (this.cheio[k] || this.sons.has(k) || this.ev.has(k)) { vazio = 0; s.push(k); }
      else { vazio++; if (vazio <= 1) s.push(k); }
    }
    return s;
  }
  seqInteira() { return this.seq(this.ini, this.fim); }
  seqCarga() { return this.seq(this.ini, this.cargaFim); }
  seqViagem() { return this.seq(this.cargaFim, this.impactoIni); }
  seqImpacto() { return this.seq(this.impactoIni, this.fim); }
  uCabeca(k) { return this.umax[k] ?? 0.6; }

  // átlas: só os quadros de 192x192 usados, numa folha pequena (com matiz e esfumaçado aplicados)
  carregar() {
    if (this._p) return this._p;
    this._p = (async () => {
      let img;
      try { img = await folha(this.grafico); } catch (e) { this.erro = true; console.warn(e.message); return; }
      const ps = this.padroes, cols = Math.min(ps.length, 5), rows = Math.ceil(ps.length / cols);
      const cv = mkCanvas(cols * CEL, rows * CEL), g = cv.getContext('2d'), mapa = new Map();
      ps.forEach((p, k) => {
        const x = (k % cols) * CEL, y = Math.floor(k / cols) * CEL, sx = (p % 5) * CEL, sy = Math.floor(p / 5) * CEL;
        if (this.esfumar.has(p)) {
          const corte = Math.round(CEL * 0.62), faixas = 12, alt = Math.ceil((CEL - corte) / faixas);
          g.drawImage(img, sx, sy, CEL, corte, x, y, CEL, corte);
          for (let i = 0; i < faixas; i++) {
            const yy = corte + i * alt; if (yy >= CEL) break;
            const h = Math.min(alt, CEL - yy);
            g.globalAlpha = 1 - (i + 1) / (faixas + 1);
            g.drawImage(img, sx, sy + yy, CEL, h, x, y + yy, CEL, h);
          }
          g.globalAlpha = 1;
        } else g.drawImage(img, sx, sy, CEL, CEL, x, y, CEL, CEL);
        mapa.set(p, [x, y]);
      });
      if (this.hue !== 0) girarMatiz(cv, this.hue);
      this.atlas = { cv, mapa };
    })();
    return this._p;
  }
}

// v134: golpes sem animação própria (quase todos da 9ª geração) usam a de um golpe parecido
const ALIAS = {"Alluring Voice": "Disarming Voice", "Aqua Cutter": "Razor Shell", "Aqua Step": "Aqua Jet", "Armor Cannon": "Fire Blast", "Axe Kick": "High Jump Kick", "Bitter Blade": "Flare Blitz", "Chilling Water": "Water Gun", "Collision Course": "Close Combat", "Comeuppance": "Payback", "Double Shock": "Wild Charge", "Electro Shot": "Zap Cannon", "Fickle Beam": "Dragon Pulse", "Fillet Away": "Belly Drum", "Flower Trick": "Leaf Blade", "Gigaton Hammer": "Heavy Slam", "Glaive Rush": "Dragon Rush", "Hard Press": "Iron Head", "Hydro Steam": "Scald", "Hyper Drill": "Drill Run", "Ice Spinner": "Rapid Spin", "Ivy Cudgel": "Wood Hammer", "Jet Punch": "Mach Punch", "Kowtow Cleave": "Night Slash", "Last Respects": "Shadow Punch", "Make It Rain": "Pay Day", "Malignant Chain": "Sludge Bomb", "Matcha Gotcha": "Bullet Seed", "Mortal Spin": "Rapid Spin", "Order Up": "Dragon Rush", "Population Bomb": "Tail Slap", "Pounce": "Bug Bite", "Psyblade": "Psycho Cut", "Psychic Noise": "Psyshock", "Rage Fist": "Shadow Punch", "Raging Bull": "Take Down", "Salt Cure": "Rock Smash", "Silk Trap": "Protect", "Spin Out": "Gyro Ball", "Supercell Slam": "Volt Tackle", "Syrup Bomb": "Seed Bomb", "Temper Flare": "Fire Punch", "Tera Blast": "Tri Attack", "Tera Starstorm": "Swift", "Tidy Up": "Swords Dance", "Torch Song": "Mystical Fire", "Trailblaze": "Leaf Blade", "Triple Dive": "Dive", "Twin Beam": "Psybeam", "Upper Hand": "Sky Uppercut", "Agility": "Quick Attack", "Body Press": "Heavy Slam", "Bounce": "Fly", "Confusion": "Psyshock", "Grassy Glide": "Leaf Blade", "Heat Wave": "Flamethrower", "Magnitude": "Earthquake", "Night Shade": "Shadow Ball", "Ominous Wind": "Hex", "Secret Power": "Swift", "Work Up": "Swords Dance", "Bind": "Wrap", "Confide": "Disarming Voice", "Meditate": "Calm Mind", "Morning Sun": "Synthesis", "Sky Drop": "Wing Attack", "Tail Whip": "Leer", "Teeter Dance": "Confuse Ray", "Tickle": "Charm"};
export const temAnim = nome => { try { return !!defDe(nome); } catch (e) { return false; } };
function defDe(nome, semAlias) {
  if (!DADOS) throw new Error('chame carregarAnims() antes');
  const n = DADOS[nome] ? nome : CHAVES.get(chave(nome));
  let d = null;
  if (n) { d = DEFS.get(n); if (!d) { d = Array.isArray(DADOS[n]) ? new SoSons(n, DADOS[n]) : new Def(n, DADOS[n]); DEFS.set(n, d); } if (d.vazia) d = null; }
  if (!d && !semAlias && ALIAS[nome]) return defDe(ALIAS[nome], true);   // v134: sem animação (ou vazia): usa a de um golpe parecido
  return d;
}

const fpsPara = (seq, teto) => seq.length <= 0 ? FPS : Math.max(FPS, seq.length / teto);

// ---------------------------------------------------------------------------------------------
// Desenho de uma célula (com cor/tom numa passada extra quando precisa)
// ---------------------------------------------------------------------------------------------
let scratch = null;
function tingida(atlas, sx, sy, m) {
  if (!scratch) scratch = mkCanvas(CEL, CEL);
  const g = scratch.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none';
  g.clearRect(0, 0, CEL, CEL);
  if (m.tk > 0) g.filter = `grayscale(${clamp(m.tk / 255, 0, 1)})`;     // tom: 4º canal = dessaturação (se o navegador tiver ctx.filter)
  g.drawImage(atlas, sx, sy, CEL, CEL, 0, 0, CEL, CEL);
  g.filter = 'none';
  if (m.tr > 0 || m.tg > 0 || m.tb > 0) {                              // tom positivo clareia (soma)
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = `rgb(${Math.max(m.tr, 0)},${Math.max(m.tg, 0)},${Math.max(m.tb, 0)})`; g.fillRect(0, 0, CEL, CEL);
  }
  if (m.tr < 0 || m.tg < 0 || m.tb < 0) {                              // tom negativo escurece (aprox. por multiplicação)
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = `rgb(${255 + Math.min(m.tr, 0)},${255 + Math.min(m.tg, 0)},${255 + Math.min(m.tb, 0)})`; g.fillRect(0, 0, CEL, CEL);
  }
  g.globalCompositeOperation = 'destination-in';                       // devolve o recorte (alfa) original
  g.drawImage(atlas, sx, sy, CEL, CEL, 0, 0, CEL, CEL);
  if (m.ca > 0) {                                                      // cor da célula: mistura RGB com alfa ca/255, mantendo o recorte
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = `rgba(${m.cr},${m.cg},${m.cb},${clamp(m.ca / 255, 0, 1)})`; g.fillRect(0, 0, CEL, CEL);
  }
  g.globalCompositeOperation = 'source-over';
  return scratch;
}

function pintarCel(ctx, atlas, m) {
  ctx.save();
  ctx.globalAlpha = clamp(m.opac / 255, 0, 1);
  // blend 1 = soma ('lighter'); blend 2 = subtração: o canvas não tem, 'difference' (|dst - src|) é o mais próximo
  // (igual à subtração quando o fundo é mais claro que o desenho, que é o caso comum)
  ctx.globalCompositeOperation = m.bl === 1 ? 'lighter' : m.bl === 2 ? 'difference' : 'source-over';
  ctx.translate(m.x, m.y);
  ctx.rotate(-m.ang * Math.PI / 180);          // RGSS: ângulo positivo = anti-horário
  ctx.scale(m.mir ? -m.zx : m.zx, m.zy);       // espelho vira antes do giro, como no Sprite do RGSS
  const tinge = m.ca > 0 || m.tr || m.tg || m.tb || m.tk;
  if (tinge) ctx.drawImage(tingida(atlas, m.sx, m.sy, m), 0, 0, CEL, CEL, -CEL / 2, -CEL / 2, CEL, CEL);
  else ctx.drawImage(atlas, m.sx, m.sy, CEL, CEL, -CEL / 2, -CEL / 2, CEL, CEL);
  ctx.restore();
}

// células de tela desenhadas à parte e recortadas num disco de borda suave (sem quina de retângulo na arena)
let auxM = null;
function pintarMascarado(ctx, lista) {
  const W = ctx.canvas.width, H = ctx.canvas.height, res = W / (ctx.canvas._w || W);
  if (!auxM || auxM.width !== W || auxM.height !== H) auxM = mkCanvas(W, H);
  const a = auxM.getContext('2d'), T = ctx.getTransform();
  a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-over'; a.globalAlpha = 1; a.clearRect(0, 0, W, H);
  a.setTransform(T.a * res, T.b * res, T.c * res, T.d * res, T.e * res, T.f * res);
  for (const m of lista) pintarCel(a, m.cv, { ...m, bl: m.bl === 2 ? 0 : m.bl });
  const [cx, cy, r] = lista[0].mask;
  a.globalCompositeOperation = 'destination-in'; a.globalAlpha = 1;
  const gr = a.createRadialGradient(cx, cy, 0, cx, cy, r);
  gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.55, 'rgba(0,0,0,.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  a.fillStyle = gr; a.fillRect(-1e5, -1e5, 2e5, 2e5);
  a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = lista.every(m => m.bl === 1) ? 'lighter' : 'source-over';
  ctx.drawImage(auxM, 0, 0, W / res, H / res); ctx.restore();
}

// disco suave (luz/sombra local): gradiente radial com a mesma queda (1-d)^1.6 do Ruby
function pintarLuz(ctx, m) {
  ctx.save();
  ctx.globalCompositeOperation = m.claro ? 'lighter' : 'source-over';
  ctx.translate(m.x, m.y); ctx.scale(m.raio, m.raio * 0.8);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1), a = clamp(m.opac / 255, 0, 1);
  for (let i = 0; i <= 8; i++) { const d = i / 8; g.addColorStop(d, `rgba(${m.cor[0] | 0},${m.cor[1] | 0},${m.cor[2] | 0},${(a * Math.pow(1 - d, 1.6)).toFixed(4)})`); }
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

//===============================================================================
// Uma animação tocando no mundo.
//===============================================================================
class Inst {
  constructor(ger, d, o) {
    this.ger = ger; this.d = d; this.o = o;
    this.seq = o.seq; this.fps = o.fps || FPS;
    this.t = 0; this.ult = -1; this.k = null; this.feito = !this.seq || this.seq.length === 0;
    this.alfa = o.alfa ?? 1.0; this.acertou = false;
    this.fundo = [null, 0]; this.frente = [null, 0]; this.mud = [];
    this.saindo = null; this.alfaSaida = 1; this.espera = 0; this.cmds = [];
    this.morto = false; this.graca = 0; this.pv = null; this.prev = null; this.kProj = 0;
    this.semDesenho = !!o.semDesenho;
    d.carregar();
  }

  get indice() { return this.d.nome; }
  get ehProj() { return !!this.o.proj; }

  // centro de um lutador: pés (x,y) e altura h em px de canvas
  centro(l) { return l ? [l.x, l.y - (l.h || 0) * 0.5] : null; }
  // tamanho do desenho em relação ao lutador (em unidades Ruby: altura em px do mundo Ruby = h / escala)
  esc(l) {
    if (!l) return 0.7 * ESCALA;
    const h = clamp((l.h || 40) / this.ger.E, 16, 140);
    return clamp(0.42 + h / 150, 0.6, 1.0) * ESCALA;
  }

  geometria() {
    const o = this.o, E = this.ger.E;
    const u = o.u ? o.u() : null, t = o.t ? o.t() : null;
    const f = this.f;
    const dir = o.dir || [1, 0];
    const longe = (o.longe ?? 60) * E;
    const pto = o.pontoImpacto ? o.pontoImpacto() : null;
    let T;
    if (f) T = [f.x1, f.y1];
    else if (pto) T = [pto.x, pto.y];
    else if (t) T = this.centro(t);
    else T = null;
    let U = f ? [f.x0, f.y0] : (u ? this.centro(u) : (o.origem || null));
    if (!U) U = T ? [T[0] - dir[0] * 80 * E, T[1] - dir[1] * 80 * E] : [0, 0];
    if (!T) T = [U[0] + dir[0] * longe, U[1] + dir[1] * longe];
    this.ux = U[0]; this.uy = U[1]; this.tx = T[0]; this.ty = T[1];
    this.su = this.esc(u); this.st = t ? this.esc(t) : this.su;
    this.s = (this.su + this.st) / 2;
    this.dx = this.tx - this.ux; this.dy = this.ty - this.uy;
    if (Math.abs(this.dx) + Math.abs(this.dy) < 1) { this.dx = dir[0] * 40 * E; this.dy = dir[1] * 40 * E; }
    this.esp = o.espelho == null ? this.dx < 0 : !!o.espelho;
    const dd = Math.hypot(this.dx, this.dy);
    this.dist = dd; this.nx = -this.dy / dd; this.ny = this.dx / dd;
    const tc = this.esp ? Math.atan2(CY, -CX) : Math.atan2(CY, CX);
    this.rot = -(Math.atan2(this.dy, this.dx) - tc) * 180 / Math.PI;
    const c = o.centro ? o.centro() : null;
    this.ex = c ? c.x : this.tx; this.ey = c ? c.y : this.ty;
    this.uL = u; this.tL = t;
  }

  update(dt) {
    if (this.feito) return;
    this.cmds = [];
    const d = this.d;
    if (!d.atlas) {   // folha ainda carregando: o tempo não corre (no máx. 2,5 s)
      if (d.erro) { this.feito = true; return; }
      if ((this.espera += dt) > 2.5) this.feito = true;
      return;
    }
    const o = this.o;
    this.f = o.feixe ? o.feixe() : null;
    const ativo = !!(this.f && this.f.ativo);
    if (this.saindo !== null) {
      this.saindo -= dt; this.alfaSaida = Math.max(this.saindo / 0.15, 0);
      if (this.saindo <= 0) { this.feito = true; return; }
    }
    this.t += dt;
    let pos = Math.floor(this.t * this.fps);
    if (o.proj) {
      this.atualizarProj(dt);
      if (this.feito || this.morto) return;
      pos = this.kProj;
    } else if (pos >= this.seq.length) {
      if (o.laco && o.feixe && ativo) {
        const n = this.seq.length;
        pos = n - Math.min(o.laco, n) + (pos - n) % Math.max(o.laco, 1);
      } else { this.feito = true; return; }
    }
    if (o.feixe && this.saindo === null && !ativo) this.saindo = 0.15;
    if (pos > this.ult) {
      for (let p = this.ult + 1; p <= pos; p++) {
        const k = this.seq[p] ?? this.seq[this.seq.length - 1];
        this.sons(k); this.fundoEm(k);
      }
      this.ult = pos;
    }
    this.k = this.seq[Math.min(pos, this.seq.length - 1)];
    this.atualizarFundos(dt);
    if (!this.semDesenho) this.montar();
  }

  atualizarProj(dt) {
    const o = this.o, E = this.ger.E;
    if (this.morto) {
      // dá uma folga curta para o jogo chamar impacto() (acerto) antes de tratar como "bateu na parede / fim do alcance"
      this.graca -= dt;
      if (this.acertou || o.semImpactoAoFim) this.feito = true;
      else if (this.graca <= 0) { this.feito = true; this.ger.impactoNoPonto(this); }
      return;
    }
    const p = o.proj();
    if (!p || p.vivo === false) {
      this.morto = true; this.graca = 0.06; this.k = null;
      return;
    }
    if (!this.pv) {   // primeira leitura: ponto de partida e distância até o alvo
      this.x0 = p.x; this.y0 = p.y;
      const t = o.t ? o.t() : null, ct = t ? this.centro(t) : null;
      this.distAlvo = o.dist ?? (ct ? Math.hypot(ct[0] - p.x, ct[1] - p.y) : (o.alcance ?? 500 * E));
      let vx = o.dir ? o.dir[0] : 1, vy = o.dir ? o.dir[1] : 0;
      if (ct) { vx = ct[0] - p.x; vy = ct[1] - p.y; }
      const n = Math.max(Math.hypot(vx, vy), 0.001);
      this.vx = vx / n; this.vy = vy / n;
    } else {
      const mx = p.x - this.pv.x, my = p.y - this.pv.y;
      if (Math.hypot(mx, my) > 0.01) {   // velocidade = direção do deslocamento (suavizada)
        const n = Math.hypot(mx, my);
        this.vx = this.vx * 0.5 + (mx / n) * 0.5; this.vy = this.vy * 0.5 + (my / n) * 0.5;
      }
    }
    this.pv = { x: p.x, y: p.y };
    const andou = Math.hypot(p.x - this.x0, p.y - this.y0);
    const fr = andou / Math.max(this.distAlvo, 30 * E);   // progresso da viagem escolhe o quadro; depois do fim, repete
    const n = this.seq.length;
    if (fr < 1) this.kProj = clamp(Math.floor(fr * n), 0, n - 1);
    else { const laco = Math.min(n, 4); this.kProj = n - laco + (Math.floor(this.t * FPS) % laco); }
    this.p = p;
  }

  sons(k) {
    const ls = this.d.sons.get(k);
    if (!ls || this.o.soImpactoInterno) return;
    for (const [nome, vol, pit] of ls) this.ger.som(nome, vol, pit);
  }

  // Fundo/frente da tela clássica: só a cor e a opacidade (vira luz ou sombra local)
  fundoEm(k) {
    if (this.ger.leve) return;
    for (const tm of this.d.fundos) {
      if (tm.f !== k) continue;
      const alvo = tm.tipo <= 2 ? this.fundo : this.frente;
      if (tm.tipo === 1 || tm.tipo === 3) {
        alvo[0] = tm.nome !== '' ? corMedia(tm.nome) : [tm.r || 0, tm.g || 0, tm.b || 0];
        alvo[1] = tm.op || 0;
      } else {
        if (tm.nome === '' && !alvo[0] && (tm.r != null || tm.g != null || tm.b != null)) alvo[0] = [tm.r ?? 0, tm.g ?? 0, tm.b ?? 0];
        if (tm.op != null) this.mud.push({ alvo, de: alvo[1], para: tm.op, dur: Math.max(tm.dur, 1) / this.fps, t: 0 });
      }
    }
  }

  atualizarFundos(dt) {
    for (const m of this.mud) { m.t += dt; m.alvo[1] = m.de + (m.para - m.de) * Math.min(m.t / m.dur, 1); }
    this.mud = this.mud.filter(m => m.t < m.dur);
  }

  alfaTotal() { return this.alfa * (this.saindo !== null ? this.alfaSaida : 1); }

  // Monta a lista de comandos de desenho do quadro atual (feito no update; desenhar só pinta)
  montar() {
    this.geometria();
    const d = this.d, E = this.ger.E, o = this.o, leve = this.ger.leve;
    const { cv, mapa } = d.atlas;
    let lista = d.quadros[this.k].filter(c => d.visivel(c) || (c.ix < 2 && c.p < 0));
    if (o.proj) {
      const uc = d.uCabeca(this.k);
      lista = lista.filter(c => c.ix >= 2 && c.fo === 3 && (d.uDe(c) ?? 0) >= uc - 0.35);
    }
    if (leve && lista.length > 9) { const passo = lista.length / 9; lista = Array.from({ length: 9 }, (_, i) => lista[Math.floor(i * passo)]); }
    const a = this.alfaTotal();
    // muitas células somadas umas sobre as outras estouram em branco: dosa pela quantidade
    const nAdd = lista.filter(c => c.bl === 1 && c.ix >= 2).length;
    const kAdd = nAdd > 6 ? Math.sqrt(6 / nAdd) : 1;
    const vistos = [], dMin = 13 * this.s / 0.64 * E;
    for (const c of lista) {
      if (c.ix < 2) { this.tremer(c); continue; }
      if (c.p < 0) { if (!leve) this.copia(c, a); continue; }   // cópia do sprite do lutador
      const pos = mapa.get(c.p); if (!pos) continue;
      const modo = c.fo === 4 ? TELA[d.nome] : null;
      if (modo === 'fora' || (modo === 'grande' && c.zx * c.zy >= 150 * 150) || (OCULTA[d.nome] && OCULTA[d.nome].includes(c.p))) continue;
      if (!this.ger.gastar()) break;
      const [wx, wy, ang, zx, zy, mir] = this.transformar(c);
      if (c.bl === 1 && nAdd > 6) {   // células somadas iguais quase no mesmo ponto: desenha uma só
        if (vistos.some(q => q[0] === c.p && Math.abs(q[1] - wx) + Math.abs(q[2] - wy) < dMin)) continue;
        vistos.push([c.p, wx, wy]);
      }
      let op = c.op * a;
      if (c.bl === 1) op *= kAdd;
      if (c.bl === 0 && zx * zy > 1.4 * E * E) op *= 0.8;   // células enormes de cor sólida não tampam a luta
      const camada = o.feixe ? 'atras' : (c.pr === 0 || c.pr === 2 ? 'atras' : 'frente');
      this.cmds.push({
        tipo: 'cel', camada, cv, sx: pos[0], sy: pos[1], x: wx, y: wy, ang, zx, zy, mir, bl: c.bl, opac: Math.round(op),
        cr: c.cr, cg: c.cg, cb: c.cb, ca: c.ca, tr: c.tr, tg: c.tg, tb: c.tb, tk: c.tk,
        mask: modo === 'mascara' ? [this.ex, this.ey, 150 * this.s * 0.8 * E] : null
      });
    }
    if (!leve) this.luzes(a);
  }

  // Tamanho: até 100% igual; acima disso cresce menos (células de 300-400% cobririam a arena)
  zc(z) { return z <= 1 ? z : Math.pow(z, 0.8); }

  transformar(c) {
    const E = this.ger.E, f = c.fo;
    let zx, zy;
    if (f === 4) { zx = c.zx / 100; zy = c.zy / 100; }   // células de tela se encaixam lado a lado: o tamanho acompanha a posição
    else { zx = this.zc(c.zx / 100); zy = this.zc(c.zy / 100); }
    let ang = c.an, mir = c.mi === 1;
    const sg = this.esp ? -1 : 1;
    if (this.esp) { ang = -ang; mir = !mir; }
    if (this.o.feixe) { zx *= 0.72; zy *= 0.72; }   // jato mais fino
    if (f === 1) { const k = this.st * 0.8 * E; return [this.tx + (c.x - TX) * sg * k, this.ty + (c.y - TY) * k, ang, zx * this.st * E, zy * this.st * E, mir]; }
    if (f === 2) { const k = this.su * 0.8 * E; return [this.ux + (c.x - UX) * sg * k, this.uy + (c.y - UY) * k, ang, zx * this.su * E, zy * this.su * E, mir]; }
    if (f === 4) { const s4 = this.s * 0.8 * E; return [this.ex + (c.x - 256) * sg * s4, this.ey + (c.y - 192) * s4, ang, zx * s4, zy * s4, mir]; }
    const px = (c.x - UX) * sg, py = c.y - UY, cx = CX * sg;
    const u = (px * cx + py * CY) / CL2, v = (-px * CY + py * cx) / CL;
    if (this.o.proj) {
      // viagem: a célula mais adiantada fica no projétil; as outras atrás dele, em escala
      const p = this.p, vx = this.vx, vy = this.vy, dn = Math.max(Math.hypot(vx, vy), 0.001), ex = vx / dn, ey = vy / dn;
      const back = (u - this.d.uCabeca(this.k)) * CL * this.s * 0.8 * E, lat = v * this.s * 0.8 * E;
      const rot = -(Math.atan2(vy, vx) - (this.esp ? Math.atan2(CY, -CX) : Math.atan2(CY, CX))) * 180 / Math.PI;
      return [p.x + ex * back - ey * lat, p.y + ey * back + ex * lat, ang + rot, zx * this.s * E, zy * this.s * E, mir];
    }
    // de lado, a curva acompanha a distância real (senão um jato curto vira um arco enorme)
    const kv = Math.min(this.s * E, this.dist / CL);
    return [this.ux + u * this.dx + v * kv * this.nx, this.uy + u * this.dy + v * kv * this.ny, ang + this.rot, zx * this.s * E, zy * this.s * E, mir];
  }

  // Células 0/1 da tela clássica = o próprio lutador (tremida, recuo): vira um deslocamento pequeno, entregue por callback
  tremer(c) {
    if (!this.o.deslocar) return;
    const E = this.ger.E, user = c.ix === 0;
    const [bx, by] = user ? [UX, UY] : [TX, TY], s = user ? this.su : this.st;
    const ox = clamp((c.x - bx) * s * (this.esp ? -1 : 1), -16, 16) * E, oy = clamp((c.y - by) * s, -36, 16) * E;
    this.o.deslocar(user ? 'u' : 't', ox, oy);
  }

  // Cópia do sprite do lutador (padrão -1 usuário / -2 alvo, tingida e pulsando): quem desenha os lutadores é o chamador
  copia(c, a) {
    if (!this.o.copia || !this.ger.gastar()) return;
    const [wx, wy, , zx, zy] = this.transformar(c);
    this.cmds.push({
      tipo: 'copia', camada: 'frente', lado: c.p === -1 ? 'u' : 't', x: wx, y: wy,
      zx: c.zx / 100, zy: c.zy / 100, bl: c.bl === 2 ? 2 : 1, opac: Math.round(c.op * a * 0.85),
      cor: [c.cr, c.cg, c.cb, c.ca], tom: [c.tr, c.tg, c.tb, c.tk], fn: this.o.copia
    });
    void zx; void zy;
  }

  // Fundo escuro/claro da tela clássica vira sombra ou luz em volta do alvo
  luzes(a) {
    const E = this.ger.E;
    [[this.fundo, 'atras'], [this.frente, 'frente']].forEach(([[cor, op], quando]) => {
      if (!cor || op <= 4) return;
      const lum = cor[0] * 0.3 + cor[1] * 0.59 + cor[2] * 0.11, claro = lum >= 90;
      const [cx, cy] = this.d.tela ? [this.ex, this.ey] : [this.tx, this.ty];
      this.cmds.push({
        tipo: 'luz', camada: claro ? quando : 'atras', claro, x: cx, y: cy + 8 * E, raio: 150 * this.st * E, cor,
        opac: Math.round(op * (claro ? 0.45 : 0.5) * a)
      });
    });
  }
}

//===============================================================================
// Gerente
//===============================================================================
export class AnimGolpes {
  constructor({ escala = 1.5, aoSom = null, leve = false } = {}) {
    this.E = escala; this.aoSom = aoSom; this.leve = leve;
    this.lista = [];
    this.teto = leve ? 26 : 84;          // células desenhadas por quadro (teto de sprites do Ruby)
    this.maxInst = leve ? 4 : 9;         // animações simultâneas
    this.gasto = 0; this.relogio = 0; this.sonsT = [];
  }

  gastar() { if (this.gasto >= this.teto) return false; this.gasto++; return true; }

  // fps: ~0,9 s no total (as longas aceleram, as curtas ficam em 20 quadros/s)
  som(nome, vol, pit) {
    this.sonsT = this.sonsT.filter(t => this.relogio - t <= 4 / 60);
    if (this.sonsT.length >= 3) return;
    this.sonsT.push(this.relogio);
    if (this.aoSom) this.aoSom(nome, Math.round(vol * 0.85), pit);
  }

  _novo(d, o) {
    const i = new Inst(this, d, o);
    if (i.feito) return null;
    this.lista.push(i);
    if (this.lista.length > this.maxInst) this.lista.shift().feito = true;
    return i;
  }

  // dá para pré-carregar as folhas (retorna Promise)
  async precarregar(nomes) {
    await Promise.all(nomes.map(n => { const d = defDe(n); return d && d.quadros ? d.carregar() : null; }));
  }

  // só os sons do golpe, nos tempos do mod (para golpes cujo desenho vem de efeitos.js)
  soSom(nome) {
    const d = defDe(nome); if (!d || !d.sons.size) return false;
    for (const [f, lst] of d.sons) {
      const t = Math.max(0, (f - (d.ini || 0)) / FPS);
      for (const [nm, vol, pit] of lst) setTimeout(() => this.som(nm, vol, pit), t * 1000);
    }
    return true;
  }

  // v171: os mesmos sons em lista [tempo, arquivo, volume, altura], na ordem
  sonsDe(nome) { const d = defDe(nome), r = []; if (d) for (const [f, lst] of d.sons) for (const [nm, vol, pit] of lst) r.push([Math.max(0, (f - (d.ini || 0)) / FPS), nm, Math.round(vol * .85), pit]); return r.sort((a, b) => a[0] - b[0]); }

  info(nome) {
    const d = defDe(nome);
    return d && d.quadros ? { carga: d.carga, viagem: d.viagem, impacto: d.impacto, tela: d.tela, usuarioSo: d.usuarioSo, quadros: d.quadros.length } : null;
  }

  tocar(nome, op = {}) {
    const d = defDe(nome); if (!d || !d.quadros) return null;
    if (op.soImpacto) return this.impacto(nome, op);
    const base = { u: op.u, t: op.t, pontoImpacto: op.pontoImpacto, centro: op.centro, deslocar: op.deslocar, copia: op.copia, id: op.id, nome, espelho: op.espelho, alfa: op.alfa, dir: op.dir, origem: op.origem };
    const dir = op.dir || this._dir(op);
    base.dir = dir;
    if (op.proj) {
      let ic = null;
      if (d.carga) {   // a carga toca no usuário
        const s = d.seqCarga();
        ic = this._novo(d, { ...base, seq: s, fps: fpsPara(s, 0.22), longe: 120, nome });
      }
      const s = d.seqViagem();
      const comum = { ...base, proj: op.proj, dist: op.dist, alcance: op.alcance, semImpactoAoFim: op.semImpacto, nome };
      if (!s.length) return this._novo(d, { ...comum, seq: [d.impactoIni], semDesenho: true }) || ic;   // sem desenho de viagem: só acompanha para o impacto
      return this._novo(d, { ...comum, seq: s, fps: FPS }) || ic;
    }
    if (op.feixe) {
      const dur = op.duracao ?? 1.0;
      let s = d.seqInteira(), ic = null;
      if (s.length / dur > 30 && d.carga) {   // carga longa: toca a carga rápida no usuário e o jato em seguida
        const c = d.seqCarga();
        ic = this._novo(d, { ...base, seq: c, fps: fpsPara(c, 0.22), feixe: op.feixe });
        s = d.seq(Math.max(d.cargaFim - 2, d.ini), d.fim);
      }
      return this._novo(d, { ...base, seq: s, fps: clamp(s.length / dur, 12, 34), feixe: op.feixe, laco: 6 }) || ic;
    }
    // sem projétil nem jato: desenho inteiro entre usuário e alvo (corpo a corpo, cone, onda, em si...)
    const s = d.seqInteira();
    return this._novo(d, { ...base, seq: s, fps: fpsPara(s, op.teto ?? 0.9), longe: op.longe });
  }

  // só o impacto, no alvo (ou no pontoImpacto). Marca como "acertou" o projétil em voo desse golpe.
  impacto(nome, op = {}) {
    const d = defDe(nome); if (!d || !d.quadros) return null;
    for (const i of this.lista) if (i.o.proj && !i.acertou && i.o.nome === nome && (op.id == null || i.o.id === op.id)) i.acertou = true;
    let s;
    if (op.corpo) s = d.impacto ? d.seq(d.impactoIni === d.fim ? d.ini : Math.max(d.impactoIni - 2, d.ini), d.fim) : d.seqInteira();
    else { if (!d.impacto) return null; s = d.seqImpacto(); }
    return this._novo(d, {
      u: op.u, t: op.t, pontoImpacto: op.pontoImpacto, centro: op.centro, deslocar: op.deslocar, copia: op.copia, id: op.id, nome,
      espelho: op.espelho, alfa: op.alfa, dir: op.dir || this._dir(op), origem: op.origem,
      seq: s, fps: fpsPara(s, op.teto ?? 0.6)
    });
  }

  // projétil que acabou numa parede ou no fim do alcance: o impacto toca ali, um pouco mais fraco
  impactoNoPonto(inst) {
    const d = inst.d, p = inst.pv;
    if (!d.impacto || !p) return;
    const s = d.seqImpacto(), n = Math.max(Math.hypot(inst.vx, inst.vy), 0.001);
    this._novo(d, {
      u: inst.o.u, pontoImpacto: () => p, seq: s, fps: fpsPara(s, 0.5), alfa: 0.8, nome: inst.o.nome,
      dir: [inst.vx / n, inst.vy / n], deslocar: inst.o.deslocar, copia: inst.o.copia
    });
  }

  _dir(op) {
    const u = op.u ? op.u() : null, t = op.t ? op.t() : null, pto = op.pontoImpacto ? op.pontoImpacto() : null;
    const a = pto ? [pto.x, pto.y] : t ? [t.x, t.y - (t.h || 0) * 0.5] : null;
    if (!a || !u) return [1, 0];
    const dx = a[0] - u.x, dy = a[1] - (u.y - (u.h || 0) * 0.5), n = Math.hypot(dx, dy);
    return n > 0 ? [dx / n, dy / n] : [1, 0];
  }

  update(dt) {
    this.relogio += dt; this.gasto = 0;
    for (const i of this.lista) i.update(dt);
    this.lista = this.lista.filter(i => !i.feito);
  }

  // camada: 'atras' (antes dos lutadores), 'frente' (depois deles) ou omitida = as duas, em ordem
  desenhar(ctx, camada) {
    if (!camada) { this.desenhar(ctx, 'atras'); this.desenhar(ctx, 'frente'); return; }
    if (!this.lista.length) return;
    const c0 = ctx; ctx = Pix.abrir(c0);   // pixel art (fx.js)
    ctx.save();
    for (const i of this.lista) {
      if (i.feito) continue;
      const mk = i.cmds.filter(m => m.camada === camada && m.tipo === 'cel' && m.mask);
      if (mk.length) pintarMascarado(ctx, mk);
      for (const m of i.cmds) {
        if (m.camada !== camada || m.mask) continue;
        if (m.tipo === 'cel') pintarCel(ctx, m.cv, m);
        else if (m.tipo === 'luz') pintarLuz(ctx, m);
        else if (m.tipo === 'copia' && m.fn) m.fn(ctx, m.lado, m);
      }
    }
    ctx.restore(); Pix.fechar(c0, ctx);
  }

  limpar() { this.lista = []; this.sonsT = []; }
}

// PokeVersus (ex-Dawnclash) (web) — camada "anime" dos golpes, comum às animações prontas (AG) e aos efeitos por código (EF).
// Lê só os eventos do motor e o estado da luta, então vale para qualquer golpe:
// - no acerto: estrela de impacto, clarão LOCAL, onda de choque no chão e no ar, linhas de velocidade e o detalhe do elemento
//   (raio que se ramifica, brasas e fuligem, respingos e chão molhado, lascas e poeira, cacos de gelo, folhas...);
// - projétil no ar: rastro brilhante e luz no chão embaixo dele;
// - feixe ativo: luz no chão ao longo do feixe e faíscas na ponta.
// Tudo dimensionado pelo tamanho do alvo (raio), nada de tela inteira, nada que deforme o sprite.

import { Pix } from './fx.js';
import { desenharJato } from './jatos.js';
import { cobre } from './pxreg.js';
import { tem } from './px_modelo.js';
import { OPC } from './pxopc.js';
const TAU = Math.PI * 2, rnd = Math.random;
const COR = { // [miolo, cor, escura]
  FIRE: ['#FFF2B0', '#FF7A1A', '#B8260A'], WATER: ['#E8F8FF', '#3A9CFF', '#1A4AA8'], ELECTRIC: ['#FFFFFF', '#FFE23A', '#C89000'],
  GRASS: ['#F0FFD0', '#5AD83A', '#1E6A1E'], ICE: ['#FFFFFF', '#8FF0FF', '#2A88B8'], PSYCHIC: ['#FFE0F0', '#FF5AA8', '#9A1A6A'],
  DRAGON: ['#E8E0FF', '#7A5AFF', '#3A1AA8'], FAIRY: ['#FFFFFF', '#FF8FE0', '#B83A98'], POISON: ['#F8E0FF', '#B050E0', '#5A1A7A'],
  GHOST: ['#F0E0FF', '#8A5AD0', '#3A1A6A'], DARK: ['#FFD0D8', '#C03A5A', '#3A0A1A'], NORMAL: ['#FFFFFF', '#F0EAD8', '#8A8470'],
  FLYING: ['#FFFFFF', '#BFE0FF', '#5A88B8'], ROCK: ['#FFF0C8', '#D8B880', '#6A5030'], GROUND: ['#FFE8B8', '#D8A060', '#6A4420'],
  BUG: ['#F0FFC0', '#B8D83A', '#5A7010'], FIGHTING: ['#FFF0D0', '#FF8A3A', '#A8300A'], STEEL: ['#FFFFFF', '#C8E0F0', '#5A6A80'],
};
const cor = t => COR[t] || COR.NORMAL;
const CONTATO = new Set(['melee', 'dash', 'barrigada', 'prende']);
const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
const e3 = u => 1 - Math.pow(1 - u, 3);

export class Anime {
  constructor({ terreno = null, proibido = () => false, geo = null } = {}) { this.TR = terreno; this.proibido = proibido; this.geo = geo; this.limpar(); }
  limpar() { this.fx = []; this.pix = []; this.ps = []; this.rastros = new Map(); this.chao = []; this.t = 0; this.ult = new Map(); }

  // ---------- eventos do motor ----------
  // v149: impacto em pixel art de verdade, escalonado por força (0 comum discreto, 1 forte, 2 crítico/super eficaz/pesado/nocaute).
  // Tamanho da estrela: raio ~1,1 / 2,1 / 3,1 x o raio do alvo (alvo mede ~2,6 raios de altura => 0,8x / 1,6x / 2,4x a altura, em diâmetro).
  // Se a camada px_* cobre o golpe (cobre(g)), só o impacto genérico é desenhado: o detalhe do elemento (brasas, respingos, lascas...) fica com ela.
  evento(e, L) { this.lt = L ? L.t : this.t;
    if ((e.tipo === 'acerto' || e.tipo === 'estoura') && tem(e.g)) return;   // v168: o golpe novo desenha o próprio impacto; o genérico o escondia
    if (e.tipo === 'acerto' && e.alvo) {
      const a = e.alvo, g = e.g, t = g ? g.t : (e.lava ? 'FIRE' : 'NORMAL'), hpm = (a.st && a.st.hp) || 100, dano = +e.dano || 0;
      let n = (e.crit || e.pesado || a.hp <= 0) ? 2 : e.ef > 1 ? (dano >= hpm * .06 ? 2 : 1) : (e.forte || dano >= hpm * .12) ? 1 : 0;
      if (e.ef > 0 && e.ef < 1 && !e.crit && n > 1) n = 1;                      // pouco eficaz nunca vira o impacto máximo
      const chave = 'a|' + a.lado + '|' + (g ? g.nome : '-'), ult = this.ult.get(chave); this.ult.set(chave, this.lt);
      const rep = ult != null && !e.crit && this.lt - ult < (g && g.forma === 'feixe' ? .6 : .3);   // feixe/multi-golpe: só um estalo pequeno nos pulsos seguintes
      const cob = !!(g && cobre(g)), contato = !!(g && CONTATO.has(g.forma));
      const y = e.y - (a.z || 0), ang = e.f ? Math.atan2(a.y - e.f.y, a.x - e.f.x) : (a.lado === 0 ? Math.PI : 0);
      this._burst(e.x, y, a.y, a.raio || 30, t, n, ang, rep);
      if (!rep && n >= 1 && !cob) {   // detalhe do elemento só quando nenhuma camada px_* desenha o golpe
        if (this.TR && this.TR.decal && !this.proibido(e.x, a.y)) this.TR.decal(t, e.x, a.y, Math.max(18, a.raio || 26), { forte: n > 1 });
        this.elemento(e.x, y, a.y, Math.max(18, a.raio || 26) * (n === 2 ? 1.5 : 1), t, cor(t), ang, false, contato);
      }
    } else if (e.tipo === 'choque') { const ga = e.ga ? e.ga.t : 'NORMAL', r = 34;
      this._burst(e.x, e.y, e.y + 40, r, ga, 2, rnd() * TAU, false);
      if (!(e.ga && cobre(e.ga))) this.elemento(e.x, e.y, e.y + 40, r * 1.5, ga, cor(ga), rnd() * TAU, true);
    } else if (e.tipo === 'estoura' && e.g) { const r = 26;
      this._burst(e.x, e.y, e.y + 20, r, e.g.t, 0, rnd() * TAU, false);
      if (!cobre(e.g)) this.elemento(e.x, e.y, e.y + 20, r * .8, e.g.t, cor(e.g.t), rnd() * TAU, false, true);
    }
  }

  // compat: chamadas antigas (jogo.js não usa direto)
  impacto(x, y, alvo, t, k, por, choque = false, pequeno = false) {
    const ang = por ? Math.atan2(y - (por.y - por.raio * .7), x - por.x) : rnd() * TAU;
    this._burst(x, y, alvo.y ?? y + 26, alvo.raio || 26, t, choque ? 2 : k > 1.2 ? 1 : 0, ang, pequeno);
    if (!choque) this.elemento(x, y, alvo.y ?? y + 26, Math.max(18, alvo.raio || 26) * k, t, cor(t), ang, false);
  }

  // o impacto genérico: clarão branco, estrela em blocos, linhas de velocidade radiais, anéis de choque e cacos
  _burst(x, y, gy, raio, t, n, ang, rep) {
    const C = cor(t), r = Math.max(22, raio), P = this.pix, seed = rnd() * 1e4 | 0;
    if (this.pix.length > 60) this.pix.splice(0, this.pix.length - 60);
    if (rep) { P.push({ k: 'flash', x, y, r: r * .7, c: C, t: 0, d: .08 }); this._cacos(x, y, 3, ang, C, 1, .7); return; }
    if (n === 0) {
      P.push({ k: 'flash', x, y, r: r * 1.1, c: C, t: 0, d: .09 });
      P.push(this._novaEstrela(x, y, r * 1.2, 7, ang, C, .17, seed));
      this._linhas(x, y, ang, C, r * 1.3, r * 3.2, 7, .15);
      this._cacos(x, y, 5, ang, C, 1, 1);
    } else if (n === 1) {
      P.push({ k: 'flash', x, y, r: r * 1.7, c: C, t: 0, d: .13 });
      P.push(this._novaEstrela(x, y, r * 2.1, 9, ang, C, .27, seed));
      this._linhas(x, y, ang, C, r * 1.9, r * 6, 14, .23);
      P.push({ k: 'aro', x, y, r: r * 3, c: C, t: 0, d: .3, rot: ang, w: r * .22 });
      this.chao.push({ k: 'anelPx', x, y: gy, r: r * 4.2, c: C, t: 0, d: .42, w: r * .24 });
      this._cacos(x, y, 12, ang, C, 1.3, 1);
    } else {
      P.push({ k: 'flash', x, y, r: r * 2.5, c: C, t: 0, d: .17 });
      const s2 = this._novaEstrela(x, y, r * 2.7, 8, ang + Math.PI / 8, C, .34, seed + 1); s2.dbl = true; P.push(s2);
      P.push(this._novaEstrela(x, y, r * 3.2, 10, ang, C, .34, seed));
      this._linhas(x, y, ang, C, r * 2.6, r * 10, 24, .32);
      P.push({ k: 'aro', x, y, r: r * 4.2, c: C, t: 0, d: .34, rot: ang, w: r * .28 });
      P.push({ k: 'aro', x, y, r: r * 2.6, c: C, t: -.05, d: .3, rot: ang + 1.57, w: r * .2 });
      this.chao.push({ k: 'anelPx', x, y: gy, r: r * 6, c: C, t: 0, d: .5, w: r * .3 });
      this.chao.push({ k: 'anelPx', x, y: gy, r: r * 3.4, c: C, t: -.08, d: .4, w: r * .2 });
      this._cacos(x, y, 22, ang, C, 1.7, 1.2);
    }
  }
  _novaEstrela(x, y, r, n, rot, c, d, seed) { const rr = []; let s = seed; for (let i = 0; i < n; i++) { s = (s * 9301 + 49297) % 233280; rr.push(.72 + .28 * (s / 233280)); } return { k: 'estrela', x, y, r, n, rot, c, t: 0, d, rr }; }
  _linhas(x, y, ang, c, r0, r1, n, d) { const L = []; for (let i = 0; i < n; i++) L.push({ b: (i + rnd() * .7) / n * TAU, l: .55 + rnd() * .45, w: .03 + rnd() * .025 }); this.pix.push({ k: 'linhas', x, y, r0, r1, c, t: 0, d, L, ang }); }
  _cacos(x, y, q, ang, C, esc, vel) {
    for (let i = 0; i < q; i++) { const a = ang + (rnd() - .5) * 2.8 + (rnd() < .3 ? Math.PI : 0), v = (240 + rnd() * 460) * vel, s = rnd() < .25 ? 12 * Math.min(esc, 1.5) : rnd() < .6 ? 8 : 4;
      this.ps.push({ k: 'chip', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8 - 90, g: 900, t: 0, d: .3 + rnd() * .3, s: Math.round(s / 4) * 4 || 4, c: [C[0], C[1], '#FFFFFF'][i % 3] }); }
  }
  _pont(u, c) { c.globalAlpha = u < .6 ? 1 : Math.max(0, 1 - (u - .6) / .4); return true; }   // v175: some por transparência (antes piscava)
  _pixDesenhar(c) {
    const DK = '#1A1420';
    for (const f of this.pix) { const u = f.t / f.d; if (u < 0 || u > 1) continue; const C = f.c;
      if (f.k === 'flash') { if (OPC.calmo || !this._pont(u, c)) continue; const r = f.r * (1 - .35 * u); c.fillStyle = C[0]; c.beginPath(); c.arc(f.x, f.y, r, 0, TAU); c.fill(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(f.x, f.y, r * .72, 0, TAU); c.fill(); }
      else if (f.k === 'estrela') { if (!this._pont(u, c)) continue; const s = u < .22 ? 1.2 * e3(u / .22) : 1.2 - .35 * (u - .22) / .78, R = f.r * s;
        const poly = (rad, rot) => { c.beginPath(); for (let i = 0; i < f.n * 2; i++) { const b = rot + i / (f.n * 2) * TAU, q = i % 2 ? rad * .3 : rad * f.rr[i >> 1]; i ? c.lineTo(f.x + Math.cos(b) * q, f.y + Math.sin(b) * q) : c.moveTo(f.x + Math.cos(b) * q, f.y + Math.sin(b) * q); } c.closePath(); c.fill(); };
        if (f.dbl) { c.fillStyle = DK; poly(R * 1.1, f.rot); c.fillStyle = C[2]; poly(R, f.rot); continue; }
        c.fillStyle = DK; poly(R * 1.13, f.rot); c.fillStyle = C[2]; poly(R, f.rot); c.fillStyle = C[1]; poly(R * .82, f.rot + .05); c.fillStyle = '#FFFFFF'; poly(R * .5, f.rot + .12); }
      else if (f.k === 'linhas') { if (!this._pont(u, c)) continue; const dr = f.r1 - f.r0;
        for (let pass = 0; pass < 2; pass++) { c.fillStyle = pass ? '#FFFFFF' : C[1];
          for (const l of f.L) { const out = f.r0 + dr * l.l * e3(Math.min(1, u * 1.7)), inn = f.r0 + (out - f.r0) * Math.max(0, (u - .15) / .85) * .85, w = l.w * (pass ? 1 : 1.9);
            if (out - inn < 6) continue; const cb = Math.cos(l.b), sb = Math.sin(l.b);
            c.beginPath(); c.moveTo(f.x + Math.cos(l.b - w) * inn, f.y + Math.sin(l.b - w) * inn); c.lineTo(f.x + cb * out, f.y + sb * out); c.lineTo(f.x + Math.cos(l.b + w) * inn, f.y + Math.sin(l.b + w) * inn); c.closePath(); c.fill(); } } }
      else if (f.k === 'aro') { if (!this._pont(u, c)) continue; const r = f.r * e3(u), w = Math.max(4, f.w * (1 - u));
        c.save(); c.translate(f.x, f.y); c.rotate(f.rot); c.lineJoin = 'round';
        for (const [lw, col] of [[w + 8, DK], [w, C[1]], [Math.max(4, w * .35), '#FFFFFF']]) { if (lw === Math.max(4, w * .35) && u > .6) continue; c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.ellipse(0, 0, r * .5, r, 0, 0, TAU); c.stroke(); }
        c.restore(); } }
    for (const p of this.ps) { if (p.k !== 'chip') continue; const u = p.t / p.d; if (!this._pont(u, c)) continue; const s = p.s * (u > .6 ? 1 - (u - .6) * 1.2 : 1);
      c.fillStyle = DK; c.beginPath(); c.arc(p.x, p.y, s * .52 + 2.4, 0, 7); c.fill(); c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, s * .52, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  }
  _anelChao(c, f) { const u = f.t / f.d; if (u < 0 || u > 1 || !this._pont(u, c)) return; const r = f.r * e3(u), w = Math.max(4, f.w * (1 - u)); c.lineJoin = 'round';
    for (const [lw, col] of [[w + 8, '#1A1420'], [w, f.c[1]], [Math.max(4, w * .35), '#FFFFFF']]) { if (lw === Math.max(4, w * .35) && u > .55) continue; c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.ellipse(f.x, f.y, r, r * .42, 0, 0, TAU); c.stroke(); } }

  elemento(x, y, gy, R, t, C, ang, choque, contato = false) {
    const P = this.ps, TR = this.TR;
    if (t === 'ELECTRIC') {
      this.fx.push({ k: 'raios', x, y, r: R * 2.6, c: C, t: 0, d: .34, n: 5 });
      for (let i = 0; i < 14; i++) { const a = rnd() * TAU, v = 200 + rnd() * 380; P.push({ k: 'risco', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0, t: 0, d: .18 + rnd() * .15, c: '#FFFFFF', w: 1.5 }); }
    } else if (t === 'FIRE') {
      for (let i = 0; i < 18; i++) { const a = rnd() * TAU, v = 60 + rnd() * 220;
        P.push({ k: 'brasa', x: x + Math.cos(a) * R * .4, y: y + Math.sin(a) * R * .3, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6 - 80, g: -260, t: 0, d: .6 + rnd() * .6, s: 3 + rnd() * 4 }); }
      this.fx.push({ k: 'labaredas', x, y, r: R * 1.9, c: C, t: 0, d: .45, n: 9, rot: rnd() * TAU });
    } else if (t === 'WATER') {
      for (let i = 0; i < 22; i++) { const a = -Math.PI / 2 + (rnd() - .5) * 2.6, v = 220 + rnd() * 360;
        P.push({ k: 'gota', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 1300, t: 0, d: .7 + rnd() * .3, s: 2.5 + rnd() * 3.5, chao: gy + (rnd() - .5) * R * .6 }); }
      this.fx.push({ k: 'coroa', x, y: gy - 4, r: R * 1.6, c: C, t: 0, d: .4 });
    } else if (t === 'ROCK' || t === 'GROUND' || t === 'STEEL') {
      if (TR) { TR.lascas(x, gy, choque ? 10 : 7, 1.1, Math.max(0, gy - y)); TR.poeira(x, gy, R * 2.4, 10, 1.5); }
      if (t !== 'STEEL') for (let i = 0; i < 9; i++) { const a = ang + (rnd() - .5) * 2.6, v = 200 + rnd() * 320, s = 8 + rnd() * 9, nv = 5, vs = [];
        for (let j = 0; j < nv; j++) { const b = j / nv * TAU + (rnd() - .5) * .9, rr = s * (.4 + rnd() * .7); vs.push([Math.cos(b) * rr, Math.sin(b) * rr]); }
        P.push({ k: 'pedaco', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7 - 120, g: 1100, t: 0, d: 1.1, s, vs, rot: rnd() * 6, vr: (rnd() - .5) * 14, chao: gy + (rnd() - .5) * R * .5, c: t === 'GROUND' ? ['#E0B888', '#A87A4A', '#5A3A1E'] : ['#C8B498', '#8E7A62', '#4C3E30'] }); }
      if (t === 'STEEL') for (let i = 0; i < 16; i++) { const a = ang + (rnd() - .5) * 3, v = 300 + rnd() * 500; P.push({ k: 'risco', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 900, t: 0, d: .35, c: '#FFF4C0', w: 1.6 }); }
    } else if (t === 'ICE') {
      for (let i = 0; i < 14; i++) { const a = rnd() * TAU, v = 160 + rnd() * 320; P.push({ k: 'caco', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8, g: 700, t: 0, d: .6, s: 4 + rnd() * 5, rot: rnd() * 6, vr: (rnd() - .5) * 20 }); }
    } else if (t === 'GRASS' || t === 'BUG') {
      for (let i = 0; i < 12; i++) { const a = rnd() * TAU, v = 120 + rnd() * 240; P.push({ k: 'folha', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7 - 60, g: 200, t: 0, d: 1 + rnd() * .5, s: 4 + rnd() * 3, rot: rnd() * 6, vr: (rnd() - .5) * 12, c: C[1] }); }
    } else {
      // energias (psíquico, fantasma, dragão, fada, veneno, sombrio, voador, lutador): bolhas de energia; normal fica só com o impacto genérico
      if (t === 'NORMAL') return;
      if (!contato) this.fx.push({ k: 'anelAr', x, y, r: R * 3.2, c: C, t: -.06, d: .36, rot: ang + 1.2 });
      for (let i = 0; i < (contato ? 4 : 12); i++) { const a = rnd() * TAU, v = 80 + rnd() * 200; P.push({ k: 'orbe', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7, g: -40, t: 0, d: .5 + rnd() * .4, s: 3 + rnd() * 5, c: C }); }
    }
  }

  // ---------- por quadro ----------
  update(dt, L, dtl = dt) {   // dt: relógio dos efeitos (anda no hitstop); dtl: relógio da luta (rastro e feixes)
    this.t += dt; this._L = L || this._L; if (!dt) return;
    for (const lst of [this.fx, this.chao, this.pix]) for (let i = lst.length - 1; i >= 0; i--) { const f = lst[i]; f.t += dt; if (f.t >= f.d) lst.splice(i, 1); }
    for (let i = this.ps.length - 1; i >= 0; i--) { const p = this.ps[i]; p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.vr) p.rot += p.vr * dt;
      if (p.k === 'brasa' || p.k === 'orbe') { p.vx *= Math.exp(-dt * 2); p.vy *= Math.exp(-dt * 1.2); }
      if (p.k === 'folha') { p.vx *= Math.exp(-dt * 2.5); p.vy = Math.min(p.vy, 90); p.x += Math.sin(this.t * 6 + i) * 30 * dt; }
      if (p.k === 'pedaco' && p.vy > 0 && p.y >= p.chao) { p.y = p.chao; if (!p.q) { p.q = 1; p.vy *= -.3; p.vx *= .45; p.vr *= .4; } else { p.vy = 0; p.vx *= .8; p.vr = 0; } }
      if (p.k === 'gota' && p.vy > 0 && p.y >= p.chao) { if (!this.proibido(p.x, p.y)) this.chao.push({ k: 'pingo', x: p.x, y: p.chao, r: p.s * 2.2, t: 0, d: 2.5 }); this.ps.splice(i, 1); continue; }
      if (p.t >= p.d) this.ps.splice(i, 1); }
    if (this.ps.length > 500) this.ps.splice(0, this.ps.length - 500);
    // rastro dos projéteis (qualquer projétil do motor, desenhado por AG ou EF)
    if (L) { const vivos = new Set();
      this.tr = (this.tr || 0) + dtl; const T = this.tr, VIDA = .3;   // rastro por tempo: ~9 pontos de 1/30 s, igual em 30, 60 ou 120 Hz
      for (const p of L.proj) { if (p.morto || (p.g && (p.g.cat === 'S' || tem(p.g)))) continue; vivos.add(p.id); let r = this.rastros.get(p.id); if (!r) this.rastros.set(p.id, r = { t: (p.g && p.g.t) || 'NORMAL', pts: [] });
        if (!r.pts.length || T - r.pts[0].k >= 1 / 30) r.pts.unshift({ x: p.x, y: p.y, k: T }); else { r.pts[0].x = p.x; r.pts[0].y = p.y; } }
      for (const [id, r] of this.rastros) { while (r.pts.length && T - r.pts[r.pts.length - 1].k > VIDA) r.pts.pop(); if (!vivos.has(id) && !r.pts.length) this.rastros.delete(id); }
      this._feixes(dtl, L); }
  }

  // feixes ativos: faíscas na ponta e, no fogo, o jato de chamas — taxa por segundo (independe do fps)
  _feixes(dt, L) { if (!this.geo) return;
    for (const f of L.f) { if (!f.feixe || !f.feixe.g) continue; let G; try { G = this.geo(f) } catch { G = null } if (!G || G.len < 8) continue;
      const C = cor(f.feixe.g.t), n = (q) => Math.floor(q * dt + rnd());
      if (this.TR && this.TR.decal && f.feixe.g.t === 'FIRE') { const u = .25 + rnd() * .75, dy = (f.raio || 26) * .75, gx = G.x0 + (G.x1 - G.x0) * u, gy = G.y0 + (G.y1 - G.y0) * u + dy; if (!this.proibido(gx, gy)) this.TR.decal(f.feixe.g.t, gx, gy, 24, { feixe: true }); }   // rastro no chão ao longo do feixe
      for (let i = n(20); i > 0; i--) { const a = rnd() * TAU, v = 150 + rnd() * 250; this.ps.push({ k: 'risco', x: G.x1, y: G.y1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 400, t: 0, d: .22, c: rnd() < .5 ? C[0] : C[1], w: 2 }); }
    } }

  // camada do chão: luz no chão (golpe, projétil, feixe), anéis achatados, fuligem, molhado
  desenharChao(c0, L, geoFeixe) {
    if (!this.chao.length && !(L && (L.proj.length || L.f.some(f => f.feixe)))) return;
    const c = Pix.abrir(c0);
    c.save();
    for (const f of this.chao) { const u = f.t / f.d;
      if (f.k === 'anelPx') { c.globalCompositeOperation = 'source-over'; this._anelChao(c, f); c.globalAlpha = 1; continue; }
      if (f.k === 'fuligem') { const a = .32 * (1 - Math.max(0, u - .6) / .4); this._mancha(c, f.x, f.y, f.r, `rgba(20,10,6,${a})`); continue; }
      if (f.k === 'molhado') { const a = .3 * (1 - Math.max(0, u - .5) / .5); this._mancha(c, f.x, f.y, f.r, `rgba(30,40,70,${a})`); continue; }
      if (f.k === 'geada') { const a = .4 * (1 - Math.max(0, u - .5) / .5); this._mancha(c, f.x, f.y, f.r, `rgba(220,245,255,${a})`); continue; }
      if (f.k === 'pingo') { const a = .28 * (1 - u); this._mancha(c, f.x, f.y, f.r, `rgba(30,40,70,${a})`); continue; }
      c.globalCompositeOperation = 'lighter';
      if (f.k === 'luz') { const a = (u < .12 ? u / .12 : 1 - (u - .12) / .88) * .55; this._luz(c, f.x, f.y, f.r, f.c, a); }
      else if (f.k === 'anel') { const r = f.r * e3(u), a = (1 - u) * .8; c.strokeStyle = rgba(f.c, a); c.lineWidth = Math.max(1, f.w * (1 - u)); c.beginPath(); c.ellipse(f.x, f.y, r, r * .42, 0, 0, TAU); c.stroke(); }
      c.globalCompositeOperation = 'source-over';
    }
    c.globalCompositeOperation = 'lighter';
    if (L) {
      for (const p of L.proj) if (!p.morto) this._luz(c, p.x, p.y + 34, 80, cor((p.g && p.g.t) || 'NORMAL')[1], .4);
      if (geoFeixe) for (const f of L.f) if (f.feixe && f.feixe.g) { let G; try { G = geoFeixe(f) } catch { G = null } if (!G || G.len < 8) continue;
        const C = cor(f.feixe.g.t), dy = (f.raio || 26) * .75, n = Math.max(2, Math.round(G.len / 40));
        for (let i = 0; i <= n; i++) { const u = i / n; this._luz(c, G.x0 + (G.x1 - G.x0) * u, G.y0 + (G.y1 - G.y0) * u + dy, 50 + 14 * Math.sin(this.t * 30 + i), C[1], .12); }
        this._luz(c, G.x1, G.y1 + dy, 100, C[1], .22);
      }
    }
    c.restore(); Pix.fechar(c0, c);
  }
  _luz(c, x, y, r, h, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(h, a)); g.addColorStop(1, rgba(h, 0)); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r, r * .45, 0, 0, TAU); c.fill(); }
  _mancha(c, x, y, r, cor) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, cor); g.addColorStop(1, cor.replace(/[\d.]+\)$/, '0)')); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r, r * .45, 0, 0, TAU); c.fill(); }

  // camada da frente: tudo que fica no ar
  desenhar(c0) {
    if (!this.fx.length && !this.pix.length && !this.ps.length && !this.rastros.size && !(this._L && this._L.f.some(f => f.feixe))) return;
    const c = Pix.abrir(c0);
    c.save();
    // feixes: forma sólida com contorno, corpo e miolo (jatos.js) — substitui a corrente de bolas e o monte de chamas soltas
    if (this.geo && this._L) for (const f of this._L.f) { if (!f.feixe || !f.feixe.g) continue; let G; try { G = this.geo(f) } catch { G = null } if (!G || G.len < 8) continue; desenharJato(c, f, G, this.t);
      const R = f.feixe.ref; if (R && R.len > 8) { const h = (f.raio || 30) * .6; desenharJato(c, f, { x0: R.x, y0: R.y - h, x1: R.x + Math.cos(R.ang) * R.len, y1: R.y - h + Math.sin(R.ang) * R.len, ang: R.ang, len: R.len }, this.t); } }   // v135: ricochete no cristal   // v91: os seis feixes viram forma sólida (jatos.js)
    // rastros dos projéteis
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (const r of this.rastros.values()) { const C = cor(r.t), p = r.pts;
      for (let i = 1; i < p.length; i++) { const u = 1 - i / p.length; c.strokeStyle = rgba(C[1], .55 * u); c.lineWidth = 16 * u + 2; c.beginPath(); c.moveTo(p[i - 1].x, p[i - 1].y); c.lineTo(p[i].x, p[i].y); c.stroke();
        c.strokeStyle = rgba(C[0], .7 * u); c.lineWidth = 6 * u + 1; c.stroke(); } }
    for (const f of this.fx) { const u = f.t / f.d; if (u < 0) continue; const C = f.c;
      if (f.k === 'bloom') { const a = u < .1 ? u / .1 : 1 - (u - .1) / .9, g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * (.6 + .4 * e3(u)));
        g.addColorStop(0, rgba(C[0], .75 * a)); g.addColorStop(.25, rgba(C[1], .45 * a)); g.addColorStop(1, rgba(C[1], 0)); c.fillStyle = g; c.beginPath(); c.arc(f.x, f.y, f.r, 0, TAU); c.fill(); }
      else if (f.k === 'estrela') { const s = u < .25 ? 1.25 * e3(u / .25) : 1.25 - .5 * (u - .25) / .75, a = u < .6 ? 1 : 1 - (u - .6) / .4;
        c.globalCompositeOperation = 'source-over'; this._estrela(c, f.x, f.y, f.r * s, f.n, f.rot, rgba(C[1], a)); this._estrela(c, f.x, f.y, f.r * s * .62, f.n, f.rot + .2, rgba(C[0], a));
        c.globalCompositeOperation = 'lighter'; }
      else if (f.k === 'anelAr') { const r = f.r * e3(u); c.save(); c.translate(f.x, f.y); c.rotate(f.rot); c.strokeStyle = rgba(C[1], (1 - u) * .9); c.lineWidth = Math.max(1, 10 * (1 - u)); c.beginPath(); c.ellipse(0, 0, r * .45, r, 0, 0, TAU); c.stroke();
        c.strokeStyle = rgba(C[0], (1 - u) * .8); c.lineWidth = Math.max(.5, 3 * (1 - u)); c.stroke(); c.restore(); }
      else if (f.k === 'linhas') { const a = 1 - u; c.fillStyle = rgba(C[0], a);
        for (let i = 0; i < f.n; i++) { const b = f.ang + Math.PI + (i / f.n - .5) * 2.4 + Math.sin(i * 7.3) * .15, r0 = f.r0 + (f.r1 - f.r0) * u * .5, r1 = f.r1 * (.6 + .4 * ((i * 37) % 10) / 10), w = .03;
          c.beginPath(); c.moveTo(f.x + Math.cos(b - w) * r0, f.y + Math.sin(b - w) * r0); c.lineTo(f.x + Math.cos(b) * r1, f.y + Math.sin(b) * r1); c.lineTo(f.x + Math.cos(b + w) * r0, f.y + Math.sin(b + w) * r0); c.fill();
          const b2 = b + Math.PI; c.beginPath(); c.moveTo(f.x + Math.cos(b2 - w) * r0, f.y + Math.sin(b2 - w) * r0); c.lineTo(f.x + Math.cos(b2) * r1 * .7, f.y + Math.sin(b2) * r1 * .7); c.lineTo(f.x + Math.cos(b2 + w) * r0, f.y + Math.sin(b2 + w) * r0); c.fill(); } }
      else if (f.k === 'raios') { if (!f.seg || (f.t - (f.tr || 0)) > .05) { f.tr = f.t; f.seg = []; for (let i = 0; i < f.n; i++) f.seg.push(this._raio(f.x, f.y, rnd() * TAU, f.r * (.6 + rnd() * .5))); }
        const a = 1 - u; for (const s of f.seg) { this._traco(c, s, rgba(C[1], a * .6), 7); this._traco(c, s, rgba(C[0], a), 2.2); } }
      else if (f.k === 'labaredas') { const a = u < .15 ? u / .15 : 1 - (u - .15) / .85;
        for (let i = 0; i < f.n; i++) { const b = f.rot + i / f.n * TAU, L = f.r * (.5 + .5 * e3(u)) * (.7 + .3 * Math.sin(i * 5.1)), x1 = f.x + Math.cos(b) * L, y1 = f.y + Math.sin(b) * L * .75 - L * .35 * u;
          const g = c.createLinearGradient(f.x, f.y, x1, y1); g.addColorStop(0, rgba(C[0], .9 * a)); g.addColorStop(.5, rgba(C[1], .7 * a)); g.addColorStop(1, rgba(C[2], 0)); c.fillStyle = g;
          const nx = -Math.sin(b) * L * .22, ny = Math.cos(b) * L * .22; c.beginPath(); c.moveTo(f.x + nx, f.y + ny); c.quadraticCurveTo(f.x + (x1 - f.x) * .5 + nx * 1.4, f.y + (y1 - f.y) * .5 + ny * 1.4, x1, y1);
          c.quadraticCurveTo(f.x + (x1 - f.x) * .5 - nx * 1.4, f.y + (y1 - f.y) * .5 - ny * 1.4, f.x - nx, f.y - ny); c.fill(); } }
      else if (f.k === 'coroa') { const a = 1 - u; c.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 12; i++) { const b = i / 12 * TAU, rx = f.r * e3(u), px = f.x + Math.cos(b) * rx, py = f.y + Math.sin(b) * rx * .42, h = f.r * .9 * Math.sin(Math.min(1, u * 1.6) * Math.PI) * (.7 + .3 * Math.sin(i * 3.7));
          c.strokeStyle = rgba(C[1], .75 * a); c.lineWidth = 4 * (1 - u) + 1; c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + Math.cos(b) * 6, py - h * .7, px + Math.cos(b) * 10, py - h); c.stroke();
          c.fillStyle = rgba(C[0], .9 * a); c.beginPath(); c.arc(px + Math.cos(b) * 10, py - h, 2.5, 0, TAU); c.fill(); }
        c.globalCompositeOperation = 'lighter'; }
    }
    // partículas
    for (const p of this.ps) { if (p.k === 'chip') continue; const u = p.t / p.d, a = 1 - u;
      if (p.k === 'risco') { const l = .035; c.strokeStyle = p.c.startsWith('#') ? rgba(p.c, a) : p.c; c.lineWidth = p.w; c.beginPath(); c.moveTo(p.x - p.vx * l, p.y - p.vy * l); c.lineTo(p.x, p.y); c.stroke(); }
      else if (p.k === 'brasa') { const fl = .7 + .3 * Math.sin(this.t * 40 + p.x), h = u < .4 ? '#FFE27A' : u < .7 ? '#FF7A1A' : '#C8260A'; c.fillStyle = rgba(h, a * fl); c.beginPath(); c.arc(p.x, p.y, p.s * (1 - u * .5), 0, TAU); c.fill(); }
      else if (p.k === 'chama') { const s = p.s0 + (p.s1 - p.s0) * u, a2 = u < .85 ? 1 : 1 - (u - .85) / .15; c.globalCompositeOperation = 'source-over'; c.globalAlpha = a2;   // bola de fogo em pixel art: borda, corpo, miolo
        c.fillStyle = u < .55 ? '#D8400E' : '#A02808'; c.beginPath(); c.arc(p.x, p.y, s, 0, TAU); c.fill();
        c.fillStyle = u < .3 ? '#FFB02A' : '#FF8A1E'; c.beginPath(); c.arc(p.x - s * .06, p.y - s * .1, s * .86, 0, TAU); c.fill();
        if (u < .75) { c.fillStyle = u < .35 ? '#FFF2B0' : '#FFD23A'; c.beginPath(); c.arc(p.x - s * .14, p.y - s * .2, s * .42, 0, TAU); c.fill(); }
        c.globalAlpha = 1; c.globalCompositeOperation = 'lighter'; }
      else if (p.k === 'orbe') { const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s * 2); g.addColorStop(0, rgba(p.c[0], a)); g.addColorStop(.4, rgba(p.c[1], a * .7)); g.addColorStop(1, rgba(p.c[1], 0)); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.s * 2, 0, TAU); c.fill(); }
      else { c.globalCompositeOperation = 'source-over';
        if (p.k === 'gota') { const l = .03; c.strokeStyle = `rgba(150,210,255,${.9 * a})`; c.lineWidth = p.s; c.beginPath(); c.moveTo(p.x - p.vx * l, p.y - p.vy * l); c.lineTo(p.x, p.y); c.stroke(); c.fillStyle = `rgba(235,250,255,${a})`; c.beginPath(); c.arc(p.x, p.y, p.s * .45, 0, TAU); c.fill(); }
        else if (p.k === 'caco') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = `rgba(210,250,255,${a})`; c.strokeStyle = `rgba(80,170,220,${a})`; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -p.s); c.lineTo(p.s * .45, p.s * .6); c.lineTo(-p.s * .45, p.s * .6); c.closePath(); c.fill(); c.stroke(); c.restore(); }
        else if (p.k === 'pedaco') { const al = u < .7 ? 1 : 1 - (u - .7) / .3; c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.beginPath(); p.vs.forEach(([vx, vy], j) => j ? c.lineTo(vx, vy) : c.moveTo(vx, vy)); c.closePath();
          c.fillStyle = rgba(p.c[2], al); c.fill(); c.save(); c.clip(); c.fillStyle = rgba(p.c[1], al); c.beginPath(); c.moveTo(-p.s, -p.s); c.lineTo(p.s * .5, -p.s); c.lineTo(-p.s * .2, p.s * .1); c.lineTo(-p.s, p.s * .2); c.closePath(); c.fill(); c.restore();
          c.strokeStyle = `rgba(40,24,12,${al})`; c.lineWidth = 1.5; c.stroke(); c.restore(); }
        else if (p.k === 'folha') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = rgba(p.c, a); c.beginPath(); c.ellipse(0, 0, p.s, p.s * .45, 0, 0, TAU); c.fill(); c.restore(); }
        c.globalCompositeOperation = 'lighter'; } }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; this._pixDesenhar(c);
    c.restore(); Pix.fechar(c0, c);
  }
  _cadeia(c, f, G) {
    const g = f.feixe.g, C = cor(g.t), dur = g.dur || 1, b = f.feixe, env = Math.min(1, b.t / .08, Math.max(0, (dur - b.t) / .15)); if (env <= .02) return;
    const dx = G.x1 - G.x0, dy = G.y1 - G.y0, L = Math.max(Math.hypot(dx, dy), 1), ex = dx / L, ey = dy / L, r0 = Math.max(26, (g.larg || 20) * 1.5) * (.55 + .45 * env), pas = r0 * .95, desl = (this.t * 420) % pas, T = this.t;
    c.save(); c.globalCompositeOperation = 'source-over';
    const bola = (px, py, r) => { c.fillStyle = C[2]; c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill(); c.fillStyle = C[1]; c.beginPath(); c.arc(px, py, r * .8, 0, TAU); c.fill(); c.fillStyle = C[0]; c.beginPath(); c.arc(px - r * .12, py - r * .18, r * .4, 0, TAU); c.fill(); };
    c.strokeStyle = C[1]; c.lineWidth = r0 * .9; c.lineCap = 'round'; c.beginPath(); c.moveTo(G.x0, G.y0); c.lineTo(G.x1, G.y1); c.stroke();   // corpo contínuo (sem vão entre as bolas)
    const n = Math.ceil(L / pas) + 1;
    for (let i = n; i >= 0; i--) { const s = i * pas - desl; if (s < 0 || s > L) continue; const u = s / L, w = .8 + .2 * Math.sin(i * 1.9 + T * 14), jx = Math.sin(i * 2.7 + T * 9) * r0 * .3;
      bola(G.x0 + dx * u - ey * jx, G.y0 + dy * u + ex * jx, r0 * w * (.75 + .25 * u)); }
    c.strokeStyle = C[0]; c.lineWidth = r0 * .28; c.beginPath(); c.moveTo(G.x0, G.y0); c.lineTo(G.x1, G.y1); c.stroke();
    bola(G.x1, G.y1, r0 * 1.25); c.restore();
  }
  _estrela(c, x, y, r, n, rot, cor) { c.fillStyle = cor; c.beginPath(); for (let i = 0; i < n * 2; i++) { const b = rot + i / (n * 2) * TAU, rr = i % 2 ? r * .22 : r * (.75 + .25 * Math.sin(i * 2.3)); i ? c.lineTo(x + Math.cos(b) * rr, y + Math.sin(b) * rr) : c.moveTo(x + Math.cos(b) * rr, y + Math.sin(b) * rr); } c.closePath(); c.fill(); }
  _raio(x, y, a, L) { const pts = [[x, y]]; let px = x, py = y; const n = 6; for (let i = 1; i <= n; i++) { const u = i / n; px = x + Math.cos(a) * L * u + (rnd() - .5) * L * .3; py = y + Math.sin(a) * L * u + (rnd() - .5) * L * .3; pts.push([px, py]); } return pts; }
  _traco(c, pts, cor, w) { c.strokeStyle = cor; c.lineWidth = w; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }
}

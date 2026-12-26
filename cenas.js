// v164 CENAS por cima do resultado: replay do nocaute decisivo e captura (bola, três balanços, cartão).
// O resultado já foi registrado quando elas começam: fechar o app no meio não perde nada. Um toque ou tecla pula.
import {desenhar, anim, altCorpo} from './sprites.js';
import {ESPECIES, COR_TIPO} from './dados.js';
import {MOVEL, solta, passo as marca} from './leve.js';
const EC = MOVEL ? .7 : 1;   // v187: no celular o replay é gravado menor e a memória volta assim que ele acaba
const N = 3, TAU = Math.PI * 2, q3 = v => Math.round(v / N) * N, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const HZ = 1 / 22, MAX = 46;
let anel = [], reserva = [], acum = 0, tempo = 0, tKo = null, viva = null;

// ---------- gravação: recorte em volta da luta, sem o fundo (o fundo é redesenhado com a câmera guardada) ----------
export function limparReplay() { if (MOVEL) { for (const q of anel) solta(q.cv); reserva.forEach(solta); reserva = []; } else reserva.push(...anel.map(q => q.cv)); anel = []; acum = 0; tempo = 0; tKo = null; if (reserva.length > MAX) reserva.length = MAX; }
export function gravar(dt, cv, cam, foco, ko) {
  tempo += dt; if (ko && tKo == null) tKo = tempo; acum += dt; if (acum < HZ) return; acum = Math.min(acum - HZ, HZ);
  const VW = cv._w || cv.width, VH = cv._h || cv.height, R = cv.width / VW, w = VW >> 1, h = Math.min(VH, 1600) >> 1, x = Math.round(cl(foco.x * cam.z + cam.tx - w / 2, 0, VW - w)), y = Math.round(cl(foco.y * cam.z + cam.ty - h * .55, 0, VH - h));
  let q = anel.length >= MAX ? anel.shift().cv : reserva.pop(); if (!q) q = document.createElement('canvas');
  const cw = Math.round(w * EC), ch = Math.round(h * EC); if (q.width !== cw || q.height !== ch) { q.width = cw; q.height = ch; } const c = q.getContext('2d'); if (!c) return; c.clearRect(0, 0, cw, ch); c.drawImage(cv, x * R, y * R, w * R, h * R, 0, 0, cw, ch);
  anel.push({cv: q, w, h, t: tempo, z: cam.z, tx: cam.tx - x, ty: cam.ty - y});
}
export const temReplay = () => tKo != null && anel.filter(q => q.t < tKo).length > 10;

// ---------- palco das cenas ----------
function abrir(w, h, passo, fim) {
  if (viva) viva.fechar();
  const el = document.createElement('div'); el.id = 'cena'; el.innerHTML = '<canvas></canvas>'; document.getElementById('palco').appendChild(el);
  const cv = el.firstChild; cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  const RS = MOVEL && document.getElementById('resultado'); if (RS) RS.style.visibility = 'hidden';   // v188: no celular o cartão de baixo não é pintado enquanto a cena corre
  let t0 = performance.now(), t = 0, fechado = false; const eu = {el, c, w, h, trava: false, fechar(pulou) { if (fechado) return; fechado = true; removeEventListener('keydown', tec, true); el.remove(); if (RS) RS.style.visibility = ''; if (viva === eu) viva = null; fim(pulou); }};
  const pula = e => { e.preventDefault(); e.stopPropagation(); if (!eu.trava) eu.pular ? eu.pular() : eu.fechar(true); }, tec = e => { if (['Tab', 'Meta', 'Alt', 'Control', 'Shift'].includes(e.key)) return; pula(e); };
  setTimeout(() => { if (!fechado) { el.addEventListener('click', e => { if (!eu.trava || e.target === cv) pula(e); }); addEventListener('keydown', tec, true); } }, 350);
  const roda = ag => { if (fechado) return; const dt = Math.min(.05, (ag - t0) / 1000) * (window.__lento ?? 1); t0 = ag; t += dt; let ok = true; try { ok = passo(eu, t, dt); } catch (e) { console.warn('cena', e); ok = false; } if (ok === false) eu.fechar(); else requestAnimationFrame(roda); };
  viva = eu; requestAnimationFrame(roda); return eu;
}
export function fecharCena() { if (viva) viva.fechar(true); }

export function tocarReplay(fundo, mw, mh, fim) {
  const qs = anel.filter(q => q.t > tKo - 1.25 && q.t < tKo + .62); if (qs.length < 8) return fim();
  const a = qs[0], w = a.w, h = a.h, dur = qs[qs.length - 1].t - a.t, V = .72;
  // v188: no celular o cenário é recortado uma vez só, já pequeno. Reduzir a imagem inteira da arena a cada quadro era a parte mais pesada do jogo no Safari
  const K = MOVEL ? 1 : 2; let bg = null, X0 = 0, Y0 = 0, BW = 0, BH = 0, lentos = 0, ult = performance.now(), sg = -1; marca('replay');
  if (MOVEL && fundo && fundo.complete && fundo.naturalWidth) { let X1 = -1e9, Y1 = -1e9; X0 = Y0 = 1e9; for (const q of qs) { X0 = Math.min(X0, -q.tx / q.z); Y0 = Math.min(Y0, -q.ty / q.z); X1 = Math.max(X1, (w - q.tx) / q.z); Y1 = Math.max(Y1, (h - q.ty) / q.z); }
    X0 = cl(X0, 0, mw); Y0 = cl(Y0, 0, mh); BW = cl(X1, 0, mw) - X0; BH = cl(Y1, 0, mh) - Y0;
    if (BW > 1 && BH > 1) { const s = Math.min(a.z, Math.sqrt(1.6e6 / (BW * BH))), fx = fundo.naturalWidth / mw, fy = fundo.naturalHeight / mh; bg = document.createElement('canvas'); bg.width = Math.ceil(BW * s); bg.height = Math.ceil(BH * s); const g = bg.getContext('2d'); if (g) g.drawImage(fundo, X0 * fx, Y0 * fy, BW * fx, BH * fy, 0, 0, bg.width, bg.height); else bg = null; } }
  const e = abrir(w * K, h * K, (eu, t) => {
    if (MOVEL) { const g = performance.now(); lentos += g - ult > 150 ? 1 : 0; ult = g; if (lentos > 8) return false; if ((t | 0) !== sg) { sg = t | 0; marca('replay ' + sg + 's'); } }
    const u = a.t + t * V; if (u > a.t + dur + .12) return false; let q = a; for (const k of qs) if (k.t <= u) q = k;
    const {c} = eu, z = 1 + .16 * cl(t * V / dur), ox = -w * (z - 1), oy = -h * (z - 1) * 1.1; c.setTransform(K * z, 0, 0, K * z, ox * K / 2, oy * K / 2); c.fillStyle = '#10131F'; c.fillRect(0, 0, w, h);
    if (bg) c.drawImage(bg, q.tx + X0 * q.z, q.ty + Y0 * q.z, BW * q.z, BH * q.z); else if (fundo && fundo.complete && fundo.naturalWidth) c.drawImage(fundo, q.tx, q.ty, mw * q.z, mh * q.z); c.drawImage(q.cv, 0, 0, w, h); c.setTransform(1, 0, 0, 1, 0, 0);
    const b = 27 * K * cl(t / .18); c.fillStyle = '#0B0E14'; c.fillRect(0, 0, w * K, b); c.fillRect(0, h * K - b, w * K, b);
  }, p => { clearTimeout(lim); marca('depois do replay'); solta(bg); solta(e.c.canvas); limparReplay(); fim(p); }); const lim = setTimeout(() => e.fechar(), (dur / V + 3) * 1000 / (window.__lento || 1));   // v188: o replay nunca segura o jogo e.el.insertAdjacentHTML('beforeend', '<div class="cnTag"><i></i>REPLAY</div>');
}

// ---------- captura ----------
function bola(c, x, y, p, rot = 0, abre = 0, escuro = 0) {   // Pokébola lisa, 13p de largura
  const R = 6.3 * p, ab = abre * p * 5; c.save(); c.translate(x, y); c.rotate(rot); c.lineWidth = p * 1.05; c.strokeStyle = '#1A1622';
  if (ab) { c.fillStyle = '#3A2A40'; c.beginPath(); c.ellipse(0, -ab * .35, R * .9, ab * .5 + p, 0, 0, TAU); c.fill(); }
  const meia = (dy, a0, a1, cores, lx) => { const g = c.createRadialGradient(lx, dy - R * .4, R * .1, 0, dy, R * 1.15); cores.forEach((k, i) => g.addColorStop(i / (cores.length - 1), k)); c.fillStyle = g; c.beginPath(); c.arc(0, dy, R - p * .5, a0, a1); c.closePath(); c.fill(); c.stroke(); };
  meia(0, 0, Math.PI, ['#FFFFFF', '#F2F5FA', '#AEB8CC'], -R * .3); meia(-ab, Math.PI, TAU, ['#FF8088', '#E8323E', '#A21C2C'], -R * .35);
  c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(-R * .42, -R * .5 - ab, R * .2, R * .13, -.7, 0, TAU); c.fill();
  c.fillStyle = '#1A1622'; c.fillRect(-R + p * .5, -p * .7 - ab * .5, (R - p * .5) * 2, p * 1.4); c.beginPath(); c.arc(0, -ab * .5, p * 2.3, 0, TAU); c.fill(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(0, -ab * .5, p * 1.45, 0, TAU); c.fill(); c.strokeStyle = '#C4CCDC'; c.lineWidth = p * .3; c.beginPath(); c.arc(0, -ab * .5, p * .85, 0, TAU); c.stroke();
  if (escuro) { c.globalAlpha = escuro; c.fillStyle = '#1A1622'; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); } c.restore(); }
const anelP = (c, x, y, R, cor, al, ry = 1) => { if (al <= 0) return; c.save(); c.globalAlpha = al; c.strokeStyle = cor; c.lineWidth = 6; c.beginPath(); c.ellipse(x, y, R, R * ry, 0, 0, TAU); c.stroke(); c.restore(); };
const estrela = (c, x, y, p, cor, al) => { c.save(); c.globalAlpha = al; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, d = p * (i % 2 ? 1.35 : 3); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } c.closePath(); c.strokeStyle = '#8A5A10'; c.lineWidth = p * .7; c.stroke(); c.fillStyle = cor; c.fill(); c.restore(); };

// o: {sp, dex, dir, fundo, mw, mh, x, y, som, lv, golpes, retrato, W, H}
export function capturar(o, fim) {
  const W = o.W, H = o.H, cx = W / 2, chao = H * (o.retrato ? .46 : .6), S = Math.max(6, Math.min(11, Math.round(210 / altCorpo(o.sp, 'Idle')))), alt = Math.max(110, altCorpo(o.sp, 'Idle') * S), feito = new Set(), uma = (k, f) => { if (!feito.has(k)) { feito.add(k); f(); } }, soa = (n, v, r) => o.som('anim/se/PRSFX- ' + n + '.wav', v, r), pt = [];
  const Z = 2.4, bx = cl(cx - o.x * Z, W - o.mw * Z, 0), by = cl(chao - o.y * Z, H - o.mh * Z, 0), T = {joga: .25, bate: .85, abre: 1.05, some: 1.75, cai: 2.0, chao: 2.3, fim: 4.75}, BAL = [2.75, 3.4, 4.05];
  marca('captura'); const e = abrir(W, H, (eu, t, dt) => { const {c} = eu; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#10131F'; c.fillRect(0, 0, W, H);
    if (o.fundo && o.fundo.complete && o.fundo.naturalWidth) c.drawImage(o.fundo, bx, by, o.mw * Z, o.mh * Z); c.fillStyle = 'rgba(8,12,30,.34)'; c.fillRect(0, 0, W, H);
    const p = 7, bAr = {x: cx - 10, y: chao - alt * 1.05 - 90}, corpo = (al, tinta) => desenhar(c, o.sp, anim(o.sp, 'Idle'), o.dir, t < T.bate ? t : T.bate, cx, chao, S, true, al, tinta);
    const sombra = (x, r) => { c.save(); c.globalAlpha = .32; c.fillStyle = '#000'; c.beginPath(); c.ellipse(x, chao + 6, r, r * .3, 0, 0, TAU); c.fill(); c.restore(); };
    if (t < T.bate) { sombra(cx, alt * .42); corpo(1); }
    if (t >= T.joga && t < T.bate) { uma('j', () => soa('Agility', .4, 1.1)); const u = (t - T.joga) / (T.bate - T.joga), pos = v => [-60 + (cx + 60) * v, H * .86 + (chao - alt * .55 - H * .86) * v - Math.sin(Math.PI * v) * H * .34]; for (let k = 6; k > 0; k--) { const v = u - k * .04; if (v < 0) continue; const [x, y] = pos(v); c.globalAlpha = .5 - k * .07; c.fillStyle = '#FFFFFF'; const s = 24 - k * 3; c.beginPath(); c.arc(x, y, s / 2, 0, TAU); c.fill(); } c.globalAlpha = 1; const [x, y] = pos(u); bola(c, x, y, p, u * 15); }
    if (t >= T.bate && t < T.some + .1) { uma('b', () => soa('Light Screen', .4, 1.2)); const u = cl((t - T.bate) / (T.abre - T.bate)), x = cx + (bAr.x - cx) * u, y = chao - alt * .55 + (bAr.y - chao + alt * .55) * (1 - (1 - u) ** 2), v = cl((t - T.abre) / (T.some - T.abre - .1));
      if (t < T.some) { sombra(cx, alt * .42 * (1 - v)); if (v < 1) { const topo = chao - alt * 1.5, corte = topo + alt * 1.5 * v; c.save(); c.beginPath(); c.rect(0, 0, W, chao + 60 - (corte - topo)); c.clip(); corpo(1, `rgba(255,60,80,${cl(u * .5 + v * 2, 0, .95)})`); c.restore(); if (v > 0) { const yb = chao + 60 - (corte - topo); for (let i = 0; i < 3; i++) pt.push({x: cx + (Math.random() - .5) * alt * .8, y: yb, t: 0, d: .3 + Math.random() * .2, x0: 0}); } } }
      for (const q of pt) { q.t += dt; const k = cl(q.t / q.d), s = 6.5 - 4 * k; if (k >= 1) continue; c.fillStyle = k < .4 ? '#FFFFFF' : '#FF5C6E'; c.beginPath(); c.arc(q.x + (bAr.x - q.x) * k * k, q.y + (bAr.y - q.y) * k, s, 0, TAU); c.fill(); }
      anelP(c, bAr.x, bAr.y, 40 + 90 * v, '#FF8A98', u < 1 ? 0 : .8 * (1 - v)); bola(c, x, y, p, 0, u < 1 ? 0 : v < .92 ? 1 : 0); }
    if (t >= T.some + .1) { let y = bAr.y, rot = 0, yf = chao - 6.5 * p + 6; if (t < T.chao) { const u = cl((t - T.cai) / (T.chao - T.cai)); y = bAr.y + (yf - bAr.y) * u * u; } else { const k = t - T.chao; y = yf - (k < .3 ? Math.sin(k / .3 * Math.PI) * 46 : k < .45 ? Math.sin((k - .3) / .15 * Math.PI) * 14 : 0); uma('q', () => soa('Pound', .35, 1.5)); }
      BAL.forEach((b, i) => { if (t >= b && t < b + .42) { uma('s' + i, () => soa('Tackle', .22, 1.9)); rot = Math.sin((t - b) / .42 * TAU) * .42 * (i % 2 ? -1 : 1); } });
      const f = t - T.fim; sombra(cx, 46); if (f >= 0) uma('f', () => soa('Morning Sun', .5, 1.15)); bola(c, cx - 10 + Math.sin(rot) * 26, y, p, rot, 0, f > 0 && f < .35 ? .35 : 0);
      if (f >= 0 && f < 1) { anelP(c, cx - 10, y, 50 + f * 260, '#FFE08A', 1 - f); for (const s of [-1, 0, 1]) estrela(c, q3(cx - 10 + s * (60 + f * 130)), q3(y - 60 - Math.sin(cl(f * 1.2) * Math.PI * .75) * (s ? 110 : 160)), 7, '#FFD23A', f < .7 ? 1 : (1 - f) / .3); } }
    if (t > T.fim + .75) uma('c', cartao);
  }, fim);
  const cartao = () => { const d = o.dex, E = ESPECIES[d], NM = ['HP', 'ATK', 'DEF', 'SP.A', 'SP.D', 'SPD']; e.trava = true; e.pular = null;
    e.el.insertAdjacentHTML('beforeend', `<div class="cnCart glass"><div class="cnTopo" style="--c:${COR_TIPO[E.tipos[0]]};--d:${COR_TIPO[E.tipos[1] || E.tipos[0]]}"><img src="hd/home/${E.home || d}.webp" alt=""></div><div class="cnTx"><h2>${E.nome}</h2><div class="cnTp">${E.tipos.map(t => `<span style="background:${COR_TIPO[t]}">${t}</span>`).join('')}</div>
      <div class="cnSt">${E.st.map((v, i) => `<div><small>${NM[i]}</small><b>${v}</b><i><u style="width:${cl(v / 160) * 100}%"></u></i></div>`).join('')}</div><div class="cnGo">${o.golpes.map(g => `<span style="--c:${COR_TIPO[g.t]}">${g.nome}</span>`).join('')}</div><div class="btn volt" id="cnOk">Continue</div></div></div>`);
    e.el.querySelector('#cnOk').onclick = ev => { ev.stopPropagation(); e.fechar(); }; e.pular = () => e.fechar(); e.travaTec = true; };
  e.pular = () => { if (!feito.has('c')) { feito.add('c'); cartao(); } else e.fechar(); };
}

// v164 CENAS por cima do resultado: replay do nocaute decisivo e captura (bola, três balanços, cartão).
// O resultado já foi registrado quando elas começam: fechar o app no meio não perde nada. Um toque ou tecla pula.
import {desenhar, anim, altCorpo} from './sprites.js';
import {ESPECIES, COR_TIPO} from './dados.js';
const N = 3, TAU = Math.PI * 2, q3 = v => Math.round(v / N) * N, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const HZ = 1 / 22, MAX = 46;
let anel = [], reserva = [], acum = 0, tempo = 0, tKo = null, viva = null;

// ---------- gravação: recorte em volta da luta, sem o fundo (o fundo é redesenhado com a câmera guardada) ----------
export function limparReplay() { reserva.push(...anel.map(q => q.cv)); anel = []; acum = 0; tempo = 0; tKo = null; if (reserva.length > MAX) reserva.length = MAX; }
export function gravar(dt, cv, cam, foco, ko) {
  tempo += dt; if (ko && tKo == null) tKo = tempo; acum += dt; if (acum < HZ) return; acum = Math.min(acum - HZ, HZ);
  const w = cv.width >> 1, h = Math.min(cv.height, 1600) >> 1, x = Math.round(cl(foco.x * cam.z + cam.tx - w / 2, 0, cv.width - w)), y = Math.round(cl(foco.y * cam.z + cam.ty - h * .55, 0, cv.height - h));
  let q = anel.length >= MAX ? anel.shift().cv : reserva.pop(); if (!q) q = document.createElement('canvas');
  if (q.width !== w || q.height !== h) { q.width = w; q.height = h; } const c = q.getContext('2d'); c.clearRect(0, 0, w, h); c.drawImage(cv, x, y, w, h, 0, 0, w, h);
  anel.push({cv: q, t: tempo, z: cam.z, tx: cam.tx - x, ty: cam.ty - y});
}
export const temReplay = () => tKo != null && anel.filter(q => q.t < tKo).length > 10;

// ---------- palco das cenas ----------
function abrir(w, h, passo, fim) {
  if (viva) viva.fechar();
  const el = document.createElement('div'); el.id = 'cena'; el.innerHTML = '<canvas></canvas>'; document.getElementById('palco').appendChild(el);
  const cv = el.firstChild; cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  let t0 = performance.now(), t = 0, fechado = false; const eu = {el, c, w, h, trava: false, fechar(pulou) { if (fechado) return; fechado = true; removeEventListener('keydown', tec, true); el.remove(); if (viva === eu) viva = null; fim(pulou); }};
  const pula = e => { e.preventDefault(); e.stopPropagation(); if (!eu.trava) eu.pular ? eu.pular() : eu.fechar(true); }, tec = e => { if (['Tab', 'Meta', 'Alt', 'Control', 'Shift'].includes(e.key)) return; pula(e); };
  setTimeout(() => { if (!fechado) { el.addEventListener('click', e => { if (!eu.trava || e.target === cv) pula(e); }); addEventListener('keydown', tec, true); } }, 350);
  const roda = ag => { if (fechado) return; const dt = Math.min(.05, (ag - t0) / 1000) * (window.__lento ?? 1); t0 = ag; t += dt; let ok = true; try { ok = passo(eu, t, dt); } catch (e) { console.warn('cena', e); ok = false; } if (ok === false) eu.fechar(); else requestAnimationFrame(roda); };
  viva = eu; requestAnimationFrame(roda); return eu;
}
export function fecharCena() { if (viva) viva.fechar(true); }

export function tocarReplay(fundo, mw, mh, fim) {
  const qs = anel.filter(q => q.t > tKo - 1.25 && q.t < tKo + .62); if (qs.length < 8) return fim();
  const a = qs[0], w = a.cv.width, h = a.cv.height, dur = qs[qs.length - 1].t - a.t, V = .72;
  const e = abrir(w * 2, h * 2, (eu, t) => {
    const u = a.t + t * V; if (u > a.t + dur + .12) return false; let q = a; for (const k of qs) if (k.t <= u) q = k;
    const {c} = eu, z = 1 + .16 * cl(t * V / dur), ox = -w * (z - 1), oy = -h * (z - 1) * 1.1; c.setTransform(2 * z, 0, 0, 2 * z, ox, oy); c.fillStyle = '#10131F'; c.fillRect(0, 0, w, h);
    if (fundo && fundo.complete && fundo.naturalWidth) c.drawImage(fundo, q.tx, q.ty, mw * q.z, mh * q.z); c.drawImage(q.cv, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0);
    const b = 54 * cl(t / .18); c.fillStyle = '#0B0E14'; c.fillRect(0, 0, w * 2, b); c.fillRect(0, h * 2 - b, w * 2, b);
  }, fim); e.el.insertAdjacentHTML('beforeend', '<div class="cnTag"><i></i>REPLAY</div>');
}

// ---------- captura ----------
const BOLA = ['....kkkkk....', '..kkrrrrrkk..', '.krrwwrrrrrk.', '.krwwrrrrrrk.', 'krrwrrrrrrrDk', 'krrrrkkkrrrDk', 'kkkkkwwwkkkkk', 'kwwwkwwwkwwgk', 'kwwwwkkkwwwgk', '.kwwwwwwwwgk.', '.kwwwwwwwggk.', '..kkwwgggkk..', '....kkkkk....'], CB = {k: '#1A1622', r: '#E8323E', D: '#A81E30', w: '#FFFFFF', g: '#C4CCDC'};
function bola(c, x, y, p, rot = 0, abre = 0, escuro = 0) { c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(rot); for (let j = 0; j < 13; j++) for (let i = 0; i < 13; i++) { const k = BOLA[j][i]; if (k === '.') continue; c.fillStyle = CB[k]; c.fillRect((i - 6.5) * p, (j - 6.5) * p - (j < 7 ? abre * p * 5 : 0), p + .5, p + .5); if (escuro) { c.globalAlpha = escuro; c.fillStyle = '#1A1622'; c.fillRect((i - 6.5) * p, (j - 6.5) * p, p + .5, p + .5); c.globalAlpha = 1; } } c.restore(); }
const anelP = (c, x, y, R, cor, al, ry = 1) => { if (al <= 0) return; c.save(); c.globalAlpha = al; c.fillStyle = cor; const n = Math.max(12, Math.round(R * .5)); for (let i = 0; i < n; i++) { const a = i / n * TAU; c.fillRect(q3(x + Math.cos(a) * R), q3(y + Math.sin(a) * R * ry), 6, 6); } c.restore(); };
const estrela = (c, x, y, p, cor, al) => { c.save(); c.globalAlpha = al; c.fillStyle = cor; for (const [i, j, w, h] of [[-.5, -2.5, 1, 5], [-2.5, -.5, 5, 1], [-1.5, -1.5, 3, 3]]) c.fillRect(x + i * p, y + j * p, w * p, h * p); c.restore(); };

// o: {sp, dex, dir, fundo, mw, mh, x, y, som, lv, golpes, retrato, W, H}
export function capturar(o, fim) {
  const W = o.W, H = o.H, cx = W / 2, chao = H * (o.retrato ? .46 : .6), S = Math.max(6, Math.min(11, Math.round(210 / altCorpo(o.sp, 'Idle')))), alt = Math.max(110, altCorpo(o.sp, 'Idle') * S), feito = new Set(), uma = (k, f) => { if (!feito.has(k)) { feito.add(k); f(); } }, soa = (n, v, r) => o.som('anim/se/PRSFX- ' + n + '.wav', v, r), pt = [];
  const Z = 2.4, bx = cl(cx - o.x * Z, W - o.mw * Z, 0), by = cl(chao - o.y * Z, H - o.mh * Z, 0), T = {joga: .25, bate: .85, abre: 1.05, some: 1.75, cai: 2.0, chao: 2.3, fim: 4.75}, BAL = [2.75, 3.4, 4.05];
  const e = abrir(W, H, (eu, t, dt) => { const {c} = eu; c.imageSmoothingEnabled = false; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#10131F'; c.fillRect(0, 0, W, H);
    if (o.fundo && o.fundo.complete && o.fundo.naturalWidth) c.drawImage(o.fundo, bx, by, o.mw * Z, o.mh * Z); c.fillStyle = 'rgba(8,12,30,.34)'; c.fillRect(0, 0, W, H);
    const p = 7, bAr = {x: cx - 10, y: chao - alt * 1.05 - 90}, corpo = (al, tinta) => desenhar(c, o.sp, anim(o.sp, 'Idle'), o.dir, t < T.bate ? t : T.bate, cx, chao, S, true, al, tinta);
    const sombra = (x, r) => { c.save(); c.globalAlpha = .32; c.fillStyle = '#000'; c.beginPath(); c.ellipse(x, chao + 6, r, r * .3, 0, 0, TAU); c.fill(); c.restore(); };
    if (t < T.bate) { sombra(cx, alt * .42); corpo(1); }
    if (t >= T.joga && t < T.bate) { uma('j', () => soa('Agility', .4, 1.1)); const u = (t - T.joga) / (T.bate - T.joga), pos = v => [-60 + (cx + 60) * v, H * .86 + (chao - alt * .55 - H * .86) * v - Math.sin(Math.PI * v) * H * .34]; for (let k = 6; k > 0; k--) { const v = u - k * .04; if (v < 0) continue; const [x, y] = pos(v); c.globalAlpha = .5 - k * .07; c.fillStyle = '#FFFFFF'; const s = 24 - k * 3; c.fillRect(q3(x - s / 2), q3(y - s / 2), s, s); } c.globalAlpha = 1; const [x, y] = pos(u); bola(c, x, y, p, u * 15); }
    if (t >= T.bate && t < T.some + .1) { uma('b', () => soa('Light Screen', .4, 1.2)); const u = cl((t - T.bate) / (T.abre - T.bate)), x = cx + (bAr.x - cx) * u, y = chao - alt * .55 + (bAr.y - chao + alt * .55) * (1 - (1 - u) ** 2), v = cl((t - T.abre) / (T.some - T.abre - .1));
      if (t < T.some) { sombra(cx, alt * .42 * (1 - v)); if (v < 1) { const topo = chao - alt * 1.5, corte = topo + alt * 1.5 * v; c.save(); c.beginPath(); c.rect(0, 0, W, chao + 60 - (corte - topo)); c.clip(); corpo(1, `rgba(255,60,80,${cl(u * .5 + v * 2, 0, .95)})`); c.restore(); if (v > 0) { const yb = chao + 60 - (corte - topo); for (let i = 0; i < 3; i++) pt.push({x: cx + (Math.random() - .5) * alt * .8, y: yb, t: 0, d: .3 + Math.random() * .2, x0: 0}); } } }
      for (const q of pt) { q.t += dt; const k = cl(q.t / q.d), s = k < .5 ? 12 : 6; if (k >= 1) continue; c.fillStyle = k < .4 ? '#FFFFFF' : '#FF5C6E'; c.fillRect(q3(q.x + (bAr.x - q.x) * k * k), q3(q.y + (bAr.y - q.y) * k), s, s); }
      anelP(c, bAr.x, bAr.y, 40 + 90 * v, '#FF8A98', u < 1 ? 0 : .8 * (1 - v)); bola(c, x, y, p, 0, u < 1 ? 0 : v < .92 ? 1 : 0); }
    if (t >= T.some + .1) { let y = bAr.y, rot = 0, yf = chao - 6.5 * p + 6; if (t < T.chao) { const u = cl((t - T.cai) / (T.chao - T.cai)); y = bAr.y + (yf - bAr.y) * u * u; } else { const k = t - T.chao; y = yf - (k < .3 ? Math.sin(k / .3 * Math.PI) * 46 : k < .45 ? Math.sin((k - .3) / .15 * Math.PI) * 14 : 0); uma('q', () => soa('Pound', .35, 1.5)); }
      BAL.forEach((b, i) => { if (t >= b && t < b + .42) { uma('s' + i, () => soa('Tackle', .22, 1.9)); rot = Math.sin((t - b) / .42 * TAU) * .42 * (i % 2 ? -1 : 1); } });
      const f = t - T.fim; sombra(cx, 46); if (f >= 0) uma('f', () => soa('Morning Sun', .5, 1.15)); bola(c, cx - 10 + Math.sin(rot) * 26, y, p, rot, 0, f > 0 && f < .35 ? .35 : 0);
      if (f >= 0 && f < 1) { anelP(c, cx - 10, y, 50 + f * 260, '#FFE08A', 1 - f); for (const s of [-1, 0, 1]) estrela(c, q3(cx - 10 + s * (60 + f * 130)), q3(y - 60 - Math.sin(cl(f * 1.2) * Math.PI * .75) * (s ? 110 : 160)), 7, '#FFD23A', f < .7 ? 1 : (1 - f) / .3); } }
    if (t > T.fim + .75) uma('c', cartao);
  }, fim);
  const cartao = () => { const d = o.dex, E = ESPECIES[d], NM = ['HP', 'ATK', 'DEF', 'SP.A', 'SP.D', 'SPD']; e.trava = true; e.pular = null;
    e.el.insertAdjacentHTML('beforeend', `<div class="cnCart glass"><div class="cnTopo" style="--c:${COR_TIPO[E.tipos[0]]};--d:${COR_TIPO[E.tipos[1] || E.tipos[0]]}"><img src="home_m/${E.home || d}.webp" alt=""></div><div class="cnTx"><h2>${E.nome}</h2><div class="cnTp">${E.tipos.map(t => `<span style="background:${COR_TIPO[t]}">${t}</span>`).join('')}</div>
      <div class="cnSt">${E.st.map((v, i) => `<div><small>${NM[i]}</small><b>${v}</b><i><u style="width:${cl(v / 160) * 100}%"></u></i></div>`).join('')}</div><div class="cnGo">${o.golpes.map(g => `<span style="--c:${COR_TIPO[g.t]}">${g.nome}</span>`).join('')}</div><div class="btn volt" id="cnOk">Continue</div></div></div>`);
    e.el.querySelector('#cnOk').onclick = ev => { ev.stopPropagation(); e.fechar(); }; e.pular = () => e.fechar(); e.travaTec = true; };
  e.pular = () => { if (!feito.has('c')) { feito.add('c'); cartao(); } else e.fechar(); };
}

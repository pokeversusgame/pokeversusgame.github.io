// PokeVersus (ex-Dawnclash) — ranqueado online ao vivo (13/12, decisão dele: tempo real, a Arena vira treino para um jogador).
// Modelo: o aparelho de quem esperava na fila ("anfitrião", lado 0) roda a luta inteira; o outro ("convidado", lado 1)
// manda só os comandos e desenha o que recebe. Motivo: Math.sin/cos/atan2 não são idênticos entre Safari e Chrome,
// então rodar a luta nos dois aparelhos ao mesmo tempo (lockstep) sairia de sincronia.
// No convidado a luta-espelho é montada com ele no lado 0 (o desenho da luta continua achando que "eu" é o lado 0):
// toda referência de lado que chega do anfitrião é invertida aqui.
// Conexão: WebRTC (aparelho a aparelho). O Firestore serve só para a fila, para trocar o convite da conexão e para o ranking;
// nada da luta passa por ele. O Realtime Database do projeto não é tocado.
import {SP_TOTAL} from './progresso.js';
import {ESPECIES, GOLPES, MEGAS} from './dados.js';
import {golpe, TERA_TIPOS, GMAX_R} from './motor.js';

export const VERSAO_REDE = 192;           // os dois aparelhos precisam estar na mesma versão do jogo
// v143 formato online (1V1/3V3/6V6, pedido dele 14/12): vai no campo v da fila/partida (versão × 10 + tamanho; troca = 0), sem mudar as regras
export const FORMATOS_ON = [1, 3, 6];
export const vDe = n => VERSAO_REDE * 10 + n, nDe = v => typeof v === 'number' ? v - VERSAO_REDE * 10 : -1;
export const PTS_INICIAL = 1000, PTS_PERDE = 20, PTS_GANHA = 25;   // a derrota é cobrada no início (quem abandona perde igual)
const ICE = [{urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302']}];

// ---------- codificação do estado ----------
// campos do lutador que nunca mudam na luta (os dois aparelhos já montam iguais)
const FIXOS = new Set(['dex', 'lado', 'raio', 'ia', 'golpes', 'mob', 'movEsp', 'idx', 'item', 'teraTipo', 'teraOk', 'espOk', 'gmaxOk', 'raio0']);   // nome/tipos/st/vel mudam na Mega: vão no estado
const arred = v => Number.isFinite(v) ? (Number.isInteger(v) ? v : Math.round(v * 100) / 100) : (v > 0 ? 1e9 : v < 0 ? -1e9 : 0);

export function emissor(L) {
  const refL = new Map(), refG = new Map();
  const vistos = new Map(), refs = () => L.times.forEach(t => t.forEach(f => { if (vistos.get(f) === f.golpes) return; vistos.set(f, f.golpes); refL.set(f, [f.lado, f.idx]); f.golpes.forEach((g, i) => refG.set(g, [f.lado, f.idx, i])); })); refs();   // v165: Transform troca os golpes no meio da luta
  const enc = (v, d, cru) => {
    if (v == null || typeof v === 'boolean' || typeof v === 'string') return v;
    if (typeof v === 'number') return arred(v);
    if (typeof v !== 'object') return undefined;
    if (refL.has(v)) return {$L: refL.get(v)};
    if (refG.has(v)) return {$G: refG.get(v)};
    if (!cru && v.hpMax !== undefined && L.pedras.includes(v)) return {$P: v.id};
    if (!cru && L.proj.includes(v)) return {$J: v.id, d: enc(v, d + 1, true)};
    if (d > 6) return undefined;
    if (Array.isArray(v)) return v.map(x => { const e = enc(x, d + 1); return e === undefined ? null : e; });
    const o = {}; for (const k in v) { if (k[0] === '_') continue; const e = enc(v[k], d + 1); if (e !== undefined) o[k] = e; } return o;
  };
  const lutador = f => { const o = {}; for (const k in f) { if (k[0] === '_' || FIXOS.has(k)) continue; const e = enc(f[k], 1); if (e !== undefined) o[k] = e; } return o; };
  const ult = {};
  const secao = (k, v, s) => { const j = JSON.stringify(v); if (ult[k] !== j) { ult[k] = j; s[k] = v; } };
  return {
    eventos: ev => { refs(); return ev.map(e => enc(e, 0)); },
    estado() {
      const s = {}; refs();
      L.times.forEach((t, l) => t.forEach((f, i) => secao('f' + l + i, lutador(f), s)));
      secao('g', {t: arred(L.t), hitstop: arred(L.hitstop), fim: enc(L.fim, 1), trocaCd: enc(L.trocaCd, 1), entrando: enc(L.entrando, 1), esc: enc(L.esc, 1), energia: enc(L.energia, 1), espUsado: enc(L.espUsado, 1),
        evAtivo: enc(L.evAtivo, 1), evProx: arred(L.evProx), clima: enc(L.clima, 1), ativos: L.f.map(f => enc(f, 1))}, s);
      secao('j', L.proj.map(p => enc(p, 1, true)), s);
      secao('p', L.pedras.map(p => enc(p, 1, true)), s);
      secao('o', enc(L.pocas, 1), s);
      secao('m', enc(L.marcas, 1), s);
      secao('c', enc(L.solo || [], 1), s);   // v130: marcas de golpe no chão (gelo, poça)
      secao('a', enc(L.arena, 1), s);   // v106: estado vivo da arena
      return s;
    },
  };
}

// nome/tipos/retrato/forma nunca vêm do outro aparelho: saem da espécie ou da Mega da tabela local (13/12, revisão de segurança)
function identidade(f, L) {
  const tem = (o, k) => k != null && Object.prototype.hasOwnProperty.call(o, k);
  const e = tem(ESPECIES, f.dex) ? ESPECIES[f.dex] : null, m = f.mega && tem(MEGAS, f.item) && MEGAS[f.item].dex === f.dex ? MEGAS[f.item] : null;
  if (!e) { f.nome = '?'; f.tipos = []; f.home = undefined; f.forma = undefined; f.mega = undefined; return; }
  if (m) { f.nome = m.nome; f.tipos = m.tipos.slice(); f.home = m.home; f.forma = m.sprite; }
  else { f.nome = e.nome; f.tipos = e.tipos.slice(); f.home = undefined; f.forma = undefined; f.mega = undefined; }
  // v165 Transform: só vale a cópia de alguém do outro time; golpes e corpo saem da tabela local. Terastal: só o tipo combinado no começo
  const alvo = f.transf && !f.mega && L.times[1 - f.lado].find(x => x.dex === f.transf);
  if (alvo) { const a = ESPECIES[alvo.dex], c = alvo._antes || alvo; if (!f._antes) { f._antes = {golpes: f.golpes, mob: f.mob, movEsp: f.movEsp, raio: f.raio}; Object.assign(f, {golpes: c.golpes.map(g => golpe(g.nome)), mob: c.mob, movEsp: c.movEsp, raio: c.raio}); }
    f.nome = a.nome; f.tipos = a.tipos.slice(); f.home = alvo.dex; f.forma = alvo.dex; }
  else { f.transf = undefined; if (f._antes) { const a = f._antes; f.golpes = a.golpes; f.mob = a.mob; f.movEsp = a.movEsp; f.raio = a.raio; f._antes = null; } }
  if (f.tera && f.teraOk) { f.tera = f.teraTipo; f.tipos = [f.tera]; } else f.tera = undefined;
}
// medidas do lutador que chegam do outro aparelho entram no desenho: sempre número e dentro do que o jogo usa
const faixaN = (v, a, b, pad) => { v = +v; return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : pad; };
function limites(f) { f.gmax = f.gmaxOk ? faixaN(f.gmax, 0, 20, 0) : 0; if (!f.transf) f.raio = f.gmax ? f.raio0 * GMAX_R : f.raio0 || f.raio; f.raio = faixaN(f.raio, 10, 80, 30); f.x = faixaN(f.x, -4000, 8000, 800); f.y = faixaN(f.y, -4000, 8000, 450); f.z = faixaN(f.z, -400, 2000, 0);
  // v166: vida, atributos e números do resultado também; texto ou objeto no lugar travava a tela de quem recebia
  f.hp = faixaN(f.hp, 0, 1e5, 0); f.kos = faixaN(f.kos, 0, 99, 0); f.danoFeito = Math.round(faixaN(f.danoFeito, 0, 1e7, 0)); f.golpesDados = faixaN(f.golpesDados, 0, 1e5, 0); f.tCampo = faixaN(f.tCampo, 0, 1e5, 0);
  if (!f.st || typeof f.st !== 'object') f.st = {}; for (const k of ['hp', 'atk', 'def', 'spa', 'spd', 'spe']) f.st[k] = faixaN(f.st[k], 1, 1e5, 1); }
const fimDe = x => x && typeof x === 'object' ? {...x, venc: [0, 1, -1].includes(x.venc) ? x.venc : -1, porque: typeof x.porque === 'string' ? x.porque : '', t: faixaN(x.t, 0, 1e4, 0)} : null;
export function receptor(L) {
  const fL = a => L.times[1 - a[0]] && L.times[1 - a[0]][a[1]] || null;
  const vira = (k, x) => (k === 'lado' || k === 'venc') && (x === 0 || x === 1) ? 1 - x : x;
  const conhecidos = () => { const s = new Set(L.times.flat()); for (const f of L.times.flat()) for (const g of f.golpes) s.add(g); for (const p of L.pedras) s.add(p); for (const p of L.proj) s.add(p); return s; };
  const dec = v => {
    if (typeof v === 'string') return v.replace(/[<>"`]/g, '');   // texto do outro aparelho nunca vira HTML
    if (v == null || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(dec);
    if (v.$L) return fL(v.$L);
    if (v.$G) { const f = fL(v.$G); return f ? f.golpes[v.$G[2]] : null; }
    if (v.$P != null) return L.pedras.find(p => p.id === v.$P) || null;
    if (v.$J != null) { let p = L.proj.find(q => q.id === v.$J); if (!p && v.d) { p = dec(v.d); L.proj.push(p); } return p || null; }
    const o = {}; for (const k in v) { if (k[0] === '_' || k === 'constructor' || k === 'prototype') continue; o[k] = vira(k, dec(v[k])); } return o;
  };
  // mescla no lugar: mantém a identidade dos objetos (os efeitos guardam projéteis e feixes por referência)
  const mesclar = (alvo, novo, ref, topo) => {
    for (const k in novo) {
      if (k[0] === '_' || k === 'constructor' || k === 'prototype' || (topo && FIXOS.has(k))) continue;   // '_...' é anotação deste aparelho: nunca vem de fora
        // dex/item/lado... são do começo da partida, nunca do outro aparelho
      const a = alvo[k], n = novo[k];
      if (n && a && typeof n === 'object' && typeof a === 'object' && !Array.isArray(n) && !Array.isArray(a) && !ref.has(n) && !ref.has(a)) mesclar(a, n, ref, false);
      else alvo[k] = n;
    }
    for (const k of Object.keys(alvo)) if (!(k in novo) && k[0] !== '_' && !(topo && FIXOS.has(k))) { if (topo) alvo[k] = undefined; else delete alvo[k]; }
  };
  const porId = (lista, novos, ref) => novos.map(n => { const o = lista.find(x => x.id === n.id); if (o) { mesclar(o, n, ref, false); return o; } return n; });
  return {
    eventos: ev => ev.map(dec),
    aplicar(s) {
      const ref = conhecidos();
      for (const k in s) if (k[0] === 'f' && k.length === 3) { const f = L.times[1 - +k[1]][+k[2]]; if (f) { mesclar(f, dec(s[k]), ref, true); identidade(f, L); limites(f); } }
      if (s.p) L.pedras = porId(L.pedras, dec(s.p), ref);
      if (s.j) L.proj = porId(L.proj, dec(s.j), ref);
      if (s.o) L.pocas = porId(L.pocas, dec(s.o), ref);
      if (s.m) L.marcas = dec(s.m);
      if (s.c) L.solo = (dec(s.c) || []).filter(q => q && (q.k === 'gelo' || q.k === 'agua')).slice(0, 20).map(q => ({id: +q.id || 0, k: q.k, x: +q.x || 0, y: +q.y || 0, r: Math.min(140, Math.max(10, +q.r || 40)), t: +q.t || 0, n: +q.n || 0}));
      if (s.a) L.arena = dec(s.a);
      if (s.g) { const g = dec(s.g), inv = a => a ? [a[1], a[0]] : a;
        L.t = faixaN(g.t, 0, 1e5, 0); L.hitstop = faixaN(g.hitstop, 0, 10, 0); L.fim = fimDe(g.fim); L.trocaCd = inv(g.trocaCd); L.entrando = inv(g.entrando); L.esc = inv(g.esc); if (g.energia) L.energia = inv(g.energia); if (g.espUsado) L.espUsado = inv(g.espUsado);
        L.evAtivo = g.evAtivo; L.evProx = g.evProx; L.clima = g.clima && typeof g.clima.c === 'string' ? {c: g.clima.c, t: +g.clima.t || 0} : null; const at = inv(g.ativos); if (at && L.times[0].includes(at[0]) && L.times[1].includes(at[1])) L.f = at; }
    },
    // posição do quadro seguinte (para desenhar no meio entre dois retratos de estado)
    meio(s) { for (const k in s) if (k[0] === 'f' && k.length === 3) { const f = L.times[1 - +k[1]][+k[2]], n = s[k]; if (!f || f.fora) continue;
      for (const c of ['x', 'y', 'z']) if (typeof n[c] === 'number' && typeof f[c] === 'number' && Math.abs(n[c] - f[c]) < 80) f[c] = (f[c] + n[c]) / 2; } },
  };
}

// ---------- conferência do time recebido ----------
export function timeValido(time, builds, n) {
  if (!Array.isArray(time) || time.length !== n || !Array.isArray(builds) || builds.length !== n) return false;
  if (new Set(time).size !== n) return false;
  return time.every((d, i) => { const e = ESPECIES[d], b = builds[i]; if (!e || !b) return false;
    if (!Array.isArray(b.iv) || b.iv.length !== 6 || b.iv.some(v => !Number.isInteger(v) || v < 0 || v > 31)) return false;
    if (!Array.isArray(b.ev) || b.ev.length !== 6 || b.ev.some(v => !Number.isInteger(v) || v < 0 || v > 252) || b.ev.reduce((a, v) => a + v, 0) > (SP_TOTAL + 12) * 8) return false;   // build(): ev = pontos × 8, teto 252
    if (b.item != null && !(Object.hasOwn(MEGAS, b.item) && MEGAS[b.item].dex === +d)) return false;   // v192: item agora só diz qual Mega foi escolhida
    if (b.tera != null && !TERA_TIPOS.includes(b.tera)) return false;
    if (b.lv != null || b.bonus != null) return false;   // v121: nível acima do 50 é só do rival da Arena; online todo mundo é 50
    if (b.gmax != null && typeof b.gmax !== 'boolean') return false;
    if (b.golpes != null && (!Array.isArray(b.golpes) || b.golpes.length !== 4 || b.golpes.some(g => !GOLPES[g]))) return false;
    return true; });
}

// ---------- canais ----------
// mesmo formato para os dois: enviar(obj), aoReceber(fn), aoFechar(fn), fechar(), ocupado()
function canalDe(enviarCru, fecharCru) {
  const ouv = [], fim = [], espera = []; let fechado = false;   // guarda o que chegar antes de a luta começar a ouvir
  return {
    enviar: o => { if (!fechado) try { enviarCru(JSON.stringify(o)); } catch (e) {} },
    aoReceber: fn => { ouv.push(fn); while (espera.length) { const o = espera.shift(); for (const f of ouv) f(o); } }, aoFechar: fn => fim.push(fn),
    receber: txt => { let o; try { o = JSON.parse(txt); } catch (e) { return; } if (!ouv.length) { espera.push(o); return; } for (const fn of ouv) fn(o); },
    fechou: () => { if (fechado) return; fechado = true; for (const fn of fim) fn(); },
    fechar() { if (fechado) return; this.enviar({k: 'sai'}); fechado = true; try { fecharCru(); } catch (e) {} },
    get fechado() { return fechado; }, ocupado: () => false,
  };
}
// teste local: duas abas do mesmo navegador (BroadcastChannel), com atraso opcional em ms
export function canalLocal(sala, papel, atraso = 0) {
  const bc = new BroadcastChannel('dawnclash-teste-' + sala);
  const c = canalDe(txt => bc.postMessage({de: papel, txt}), () => bc.close());
  bc.onmessage = e => { if (e.data.de === papel) return; atraso ? setTimeout(() => c.receber(e.data.txt), atraso) : c.receber(e.data.txt); };
  return c;
}
function canalRtc(pc, dc) {
  const c = canalDe(txt => dc.send(txt), () => { dc.close(); pc.close(); });
  dc.onmessage = e => c.receber(e.data); dc.onclose = () => c.fechou();
  pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) c.fechou(); };
  c.ocupado = () => dc.bufferedAmount > 256 * 1024;
  return c;
}
const esperarIce = pc => new Promise(ok => { if (pc.iceGatheringState === 'complete') return ok();
  const t = setTimeout(ok, 4000); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
const abriu = dc => new Promise((ok, erro) => { if (dc.readyState === 'open') return ok(); const t = setTimeout(() => erro(new Error('timeout')), 20000);
  dc.onopen = () => { clearTimeout(t); ok(); }; });

// ---------- fila, convite e ranking (Firestore) ----------
// fila/{uid}: quem procura partida. partidas/{id}: a e b (a = anfitrião), oferta/resposta da conexão, resultado de cada um.
// ranked/{uid}: pontos online, separados da Arena. As regras do Firestore conferem cada mudança de pontos contra a partida.
let aberta = '';   // v165 partida ranqueada que este aparelho ainda está acertando: a aba Online não pode fechá-la como derrota antes da hora
export function online() {
  const fb = globalThis.DC && globalThis.DC.fb;
  if (!fb || !fb.auth.currentUser) return null;
  const {F, db, auth} = fb, uid = auth.currentUser.uid;
  const dRank = u => F.doc(db, 'ranked', u), dFila = u => F.doc(db, 'fila', u), dPart = id => F.doc(db, 'partidas', id), dSala = c => F.doc(db, 'salas', c);
  let parar = [], cancelado = false;
  // v102: o nome do rival vem do perfil dele no servidor (nome de treinador protegido pelas regras), nunca do que o outro aparelho manda
  const nomeDe = async u => { try { const s = await F.getDoc(F.doc(db, 'perfis', u)); return (s.exists() && s.data().handle) || 'Trainer'; } catch (e) { return 'Trainer'; } };
  const limpar = () => { for (const fn of parar) try { fn(); } catch (e) {} parar = []; };

  async function meuRank(nick, fechaTudo) {
    const s = await F.getDoc(dRank(uid));
    if (s.exists()) { const r = s.data();
      // partida antiga que ficou aberta (fechou o app no meio): fecha sem mexer nos pontos (a derrota já foi cobrada)
      if (r.fase === 'jogando' && (fechaTudo || r.partida !== aberta)) { await F.updateDoc(dRank(uid), {fase: 'ok', der: (r.der || 0) + 1}).catch(() => {}); r.fase = 'ok'; r.der = (r.der || 0) + 1; }
      if (nick && r.nick !== nick) F.updateDoc(dRank(uid), {nick}).catch(() => {});
      return r; }
    const r = {pts: PTS_INICIAL, nick: nick || 'Trainer', fase: 'ok', partida: '', vit: 0, der: 0, emp: 0};
    await F.setDoc(dRank(uid), r); return r;
  }

  async function ranking(n = 20) {
    const q = F.query(F.collection(db, 'ranked'), F.orderBy('pts', 'desc'), F.limit(n));
    return (await F.getDocs(q)).docs.map(d => ({uid: d.id, ...d.data()}));
  }

  // procura partida: devolve {papel, canal, partida, rival:{uid,nick,pts}}; aoEstado(texto) mostra o andamento
  async function procurar({nick, pts, n = 3, aoEstado, modo = 'rank', codigo = '', entrando = false}) {
    if (modo === 'sala') return sala({nick, n, codigo, entrando, aoEstado});
    // v164: o casual usa a mesma fila com outra marca em v (só casa com marca igual) e nunca mexe no ranking
    const v = modo === 'casual' ? 'c' + vDe(n) : vDe(n), rank = modo === 'rank';
    cancelado = false; limpar();
    await F.setDoc(dFila(uid), {nick, pts, v, partida: null, t: F.serverTimestamp(), vivo: F.serverTimestamp()});
    const vivo = setInterval(() => F.updateDoc(dFila(uid), {vivo: F.serverTimestamp()}).catch(() => {}), 8000); parar.push(() => clearInterval(vivo));
    const meu = (await F.getDoc(dFila(uid))).data();
    aoEstado && aoEstado('SEARCHING FOR AN OPPONENT');
    return await new Promise((ok, erro) => {
      let feito = false, minha = null, indo = false;   // v164 minha = partida que EU criei ao escolher alguém: nela sou o convidado, não o anfitrião
      const pronto = r => { if (feito) return; feito = true; limpar(); ok({...r, modo, n, confirma: true, amistosa: !rank}); };
      const falhou = e => { if (feito) return; feito = true; limpar(); F.deleteDoc(dFila(uid)).catch(() => {}); erro(e); };
      parar.push(() => { if (!feito) { feito = true; erro(new Error('cancelado')); } });
      // alguém me escolheu: sou o anfitrião
      parar.push(F.onSnapshot(dFila(uid), s => { const d = s.data(); if (feito || !d || !d.partida || d.partida === minha) return;
        aoEstado && aoEstado('OPPONENT FOUND · CONNECTING');
        if (indo) return; indo = true; anfitriao(d.partida).then(pronto, falhou); }));
      // eu procuro alguém que chegou antes de mim
      const olhar = async () => { if (feito || cancelado || indo) return;
        const q = F.query(F.collection(db, 'fila'), rank ? F.where('partida', '==', null) : F.where('v', '==', v), F.limit(25));
        const agora = meu.vivo && meu.vivo.toMillis ? meu.vivo.toMillis() : Date.now();
        const lista = (await F.getDocs(q)).docs.map(d => ({uid: d.id, ...d.data()}))
          .filter(o => o.uid !== uid && o.partida === null && o.v === v && o.t && meu.t && o.t.toMillis() < meu.t.toMillis() && o.vivo && agora - o.vivo.toMillis() < 30000)
          .sort((a, b) => Math.abs(a.pts - pts) - Math.abs(b.pts - pts) || a.t.toMillis() - b.t.toMillis());
        for (const o of lista) {
          if (indo || feito || cancelado) return;
          const id = F.doc(F.collection(db, 'partidas')).id; minha = id;
          try {
            await F.runTransaction(db, async tr => { const s = await tr.get(dFila(o.uid)); if (!s.exists() || s.data().partida) throw new Error('ocupado');
              const e = await tr.get(dFila(uid)); if (!e.exists() || e.data().partida) throw new Error('ja escolhido');   // alguém me escolheu primeiro
              tr.set(dPart(id), {a: o.uid, b: uid, na: rank ? o.nick : MARCA, nb: nick, estado: 'conectando', v, criado: F.serverTimestamp(), res: {}});
              tr.update(dFila(o.uid), {partida: id}); tr.update(dFila(uid), {partida: id}); });
          } catch (e) { continue; }
          aoEstado && aoEstado('OPPONENT FOUND · CONNECTING');
          indo = true; convidado(id, o).then(pronto, falhou); return;
        }
      };
      olhar(); const t = setInterval(() => olhar().catch(() => {}), 3000); parar.push(() => clearInterval(t));
    });
  }

  // v167 sala por código: salas/{código}, fora da fila. As regras só deixam abrir quem já sabe o código; ninguém consegue listar as salas
  const K_SALA = 'pokeversus.sala'; let minhaSala = '';
  const apagarSala = c => { if (minhaSala === c) minhaSala = ''; return F.deleteDoc(dSala(c)).then(() => { if (localStorage.getItem(K_SALA) === uid + ':' + c) localStorage.removeItem(K_SALA); }).catch(() => {}); };
  const salaServe = (d, n) => d && d.uid !== uid && d.partida === null && d.v === VERSAO_REDE && FORMATOS_ON.includes(d.n) && (!n || d.n === n);
  async function acharSala(codigo) { const s = await F.getDoc(dSala(codigo)); return s.exists() && salaServe(s.data()) ? {n: s.data().n} : null; }
  async function sala({nick, n, codigo, entrando, aoEstado}) {
    cancelado = false; limpar();
    return await new Promise((ok, erro) => {
      let feito = false, indo = false;
      const sair = () => { if (!entrando) apagarSala(codigo); };
      const pronto = r => { if (feito) return; feito = true; limpar(); sair(); ok({...r, modo: 'sala', n, confirma: true, amistosa: true}); };
      const falhou = e => { if (feito) return; feito = true; limpar(); sair(); erro(e); };
      parar.push(() => { if (!feito) { feito = true; erro(new Error('cancelado')); } });
      const achou = () => aoEstado && aoEstado('OPPONENT FOUND · CONNECTING');
      const entrar = async () => { const id = F.doc(F.collection(db, 'partidas')).id; let dono;
        try { await F.runTransaction(db, async tr => { const s = await tr.get(dSala(codigo)); dono = s.exists() ? s.data() : null;
          if (feito) throw new Error('cancelado'); if (!salaServe(dono, n)) throw new Error('sala fechada');
          tr.set(dPart(id), {a: dono.uid, b: uid, na: MARCA, nb: nick, estado: 'conectando', v: `s${VERSAO_REDE}-${n}`, criado: F.serverTimestamp(), res: {}});
          tr.update(dSala(codigo), {partida: id}); }); }
        catch (e) { throw e && e.code === 'permission-denied' ? new Error('sala fechada') : e; }   // as regras recusam sala parada há mais de 60 s
        if (feito) return; achou(); return convidado(id, dono); };
      const criar = async () => {
        const velha = (localStorage.getItem(K_SALA) || '').split(':'); if (velha[0] === uid && velha[1]) await apagarSala(velha[1]);   // sobra de quando o jogo fechou no meio
        if (feito) return; minhaSala = codigo; localStorage.setItem(K_SALA, uid + ':' + codigo);
        await F.setDoc(dSala(codigo), {uid, nick, n, v: VERSAO_REDE, partida: null, t: F.serverTimestamp(), vivo: F.serverTimestamp()});
        if (feito) { apagarSala(codigo); return; }   // cancelou enquanto gravava
        const vivo = setInterval(() => F.updateDoc(dSala(codigo), {vivo: F.serverTimestamp()}).catch(() => {}), 15000); parar.push(() => clearInterval(vivo));
        aoEstado && aoEstado('WAITING FOR YOUR OPPONENT');
        parar.push(F.onSnapshot(dSala(codigo), s => { const d = s.data(); if (feito || indo || !d || !d.partida) return;
          indo = true; achou(); anfitriao(d.partida).then(pronto, falhou); }, falhou)); };
      if (entrando) entrar().then(r => r && pronto(r), falhou); else criar().catch(falhou);
    });
  }

  async function anfitriao(id) {
    const pc = new RTCPeerConnection({iceServers: ICE}), dc = pc.createDataChannel('luta', {ordered: true});
    await pc.setLocalDescription(await pc.createOffer()); await esperarIce(pc);
    await F.updateDoc(dPart(id), {oferta: pc.localDescription.sdp});
    const p = (await F.getDoc(dPart(id))).data();
    await new Promise((ok, erro) => { const t = setTimeout(() => erro(new Error('sem resposta')), 25000);
      const pare = F.onSnapshot(dPart(id), async s => { const d = s.data(); if (!d || !d.resposta || pc.remoteDescription) return;
        if (d.resposta === 'cancelado') { clearTimeout(t); pare(); return erro(new Error('desistiu')); }
        clearTimeout(t); pare(); try { await pc.setRemoteDescription({type: 'answer', sdp: d.resposta}); ok(); } catch (e) { erro(e); } }); });
    await abriu(dc);
    F.deleteDoc(dFila(uid)).catch(() => {});
    return {papel: 'host', canal: canalRtc(pc, dc), partida: id, rival: {uid: p.b, nick: await nomeDe(p.b)}};
  }
  async function convidado(id, o) {
    const pc = new RTCPeerConnection({iceServers: ICE});
    const dcP = new Promise(ok => pc.ondatachannel = e => ok(e.channel));
    const oferta = await new Promise((ok, erro) => { const t = setTimeout(() => erro(new Error('sem oferta')), 25000);
      const pare = F.onSnapshot(dPart(id), s => { const d = s.data(); if (d && d.oferta) { clearTimeout(t); pare(); ok(d.oferta); } }); });
    await pc.setRemoteDescription({type: 'offer', sdp: oferta});
    await pc.setLocalDescription(await pc.createAnswer()); await esperarIce(pc);
    await F.updateDoc(dPart(id), {resposta: pc.localDescription.sdp});
    const dc = await Promise.race([dcP, new Promise((_, e) => setTimeout(() => e(new Error('timeout')), 20000))]);
    await abriu(dc);
    F.deleteDoc(dFila(uid)).catch(() => {});
    return {papel: 'guest', canal: canalRtc(pc, dc), partida: id, rival: {uid: o.uid, nick: await nomeDe(o.uid), pts: o.pts}};
  }

  // a luta vai começar: o anfitrião marca o início; cada um cobra a própria derrota antecipada
  // vivo() = a partida ainda está de pé; se o outro saiu antes da cobrança, nada é cobrado (v165)
  async function comecar(id, papel, dur, vivo = () => true) {
    const confere = () => { if (!vivo()) throw new Error('desistiu'); };
    confere();
    if (papel === 'host') await F.updateDoc(dPart(id), {estado: 'jogando', inicio: F.serverTimestamp(), dur: Math.round(dur)});
    else await new Promise((ok, erro) => { const t = setTimeout(() => erro(new Error('sem início')), 15000);
      const pare = F.onSnapshot(dPart(id), s => { const d = s.data(); if (d && d.estado === 'jogando') { clearTimeout(t); pare(); ok(); } }); });
    await meuRank('', true);   // garante a ficha do ranking (e fecha partida antiga que ficou aberta) antes de cobrar
    aberta = id;
    try { await F.runTransaction(db, async tr => { const r = (await tr.get(dRank(uid))).data(); confere();
      tr.update(dRank(uid), {pts: r.pts - PTS_PERDE, fase: 'jogando', partida: id}); }); } catch (e) { if (aberta === id) aberta = ''; throw e; }
  }
  // resultado: venc = uid do vencedor, 'empate', ou null (derrota sem acordo). Devolve a mudança de pontos que valeu.
  async function terminar(id, papel, venc, abandono) {
    const solta = () => { if (aberta === id) aberta = ''; };
    let r; try { r = await acerta(id, papel, venc, abandono); } finally { if (!(r && r.pendente)) solta(); }
    if (r && r.pendente) { const c = r.confirmar; r.confirmar = () => c().finally(solta); }
    return r;
  }
  async function acerta(id, papel, venc, abandono) {
    const chave = papel === 'host' ? 'a' : 'b', outra = chave === 'a' ? 'b' : 'a';
    await F.updateDoc(dPart(id), {['res.' + chave]: venc || 'derrota'}).catch(() => {});
    const r = (await F.getDoc(dRank(uid))).data(); if (!r || r.fase !== 'jogando' || r.partida !== id) return 0;
    const fecha = (dpts, campo) => F.updateDoc(dRank(uid), {pts: r.pts + dpts, fase: 'ok', [campo]: (r[campo] || 0) + 1}).then(() => dpts);
    if (venc !== uid && venc !== 'empate') return fecha(0, 'der').then(() => -PTS_PERDE).catch(() => -PTS_PERDE);
    // espera o outro confirmar (até 20 s); sem ele, abandono só vale depois do tempo da luta (as regras conferem)
    for (let i = 0; i < 20; i++) {
      const p = (await F.getDoc(dPart(id))).data(), o = p.res && p.res[outra];
      if (o === venc) return venc === 'empate' ? fecha(PTS_PERDE, 'emp').then(() => 0) : fecha(PTS_PERDE + PTS_GANHA, 'vit').then(() => PTS_GANHA);
      if (o && o !== venc) return fecha(0, 'der').then(() => -PTS_PERDE).catch(() => -PTS_PERDE);   // discordou: ninguém ganha
      if (abandono && i >= 2) break;
      await new Promise(ok => setTimeout(ok, 1000));
    }
    if (venc === uid) { const p = (await F.getDoc(dPart(id))).data(), libera = p.inicio.toMillis() + (p.dur + 60) * 1000;
      const espera = Math.max(0, libera - Date.now()) + 3000;
      return {pendente: true, espera, confirmar: () => fecha(PTS_PERDE + PTS_GANHA, 'vit').then(() => PTS_GANHA).catch(() => -PTS_PERDE)}; }
    return 0;
  }

  // v126: revanche pela mesma conexão. Quem era o convidado cria a partida nova (a = anfitrião), igual à fila; o resto segue o caminho normal.
  async function revanche(anfitriaoUid, na, nb, n = 3) {
    const id = F.doc(F.collection(db, 'partidas')).id;
    await F.setDoc(dPart(id), {a: anfitriaoUid, b: uid, na: String(na || 'Trainer').slice(0, 24), nb: String(nb || 'Trainer').slice(0, 24), estado: 'conectando', v: vDe(n), criado: F.serverTimestamp(), res: {}});
    return id;
  }
  // ---------- v140 AMIGOS (pedido dele 14/12) ----------
  // Sem coleção nova: a lista fica no save de cada um; o convite é uma partida comum (b = quem convida, a = o amigo, que vira o
  // anfitrião), que as regras atuais já deixam criar e só os dois leem. O amigo escuta as partidas abertas com ele (a == ele).
  // Luta entre amigos não mexe no ranking (o jogo não chama comecar/terminar nelas).
  const CONVITE_S = 60;
  async function acharTreinador(h) { h = String(h || '').toLowerCase().trim(); if (!/^[a-z0-9_]{3,14}$/.test(h)) return {erro: 'USE 3-14 LETTERS, NUMBERS OR _'};
    try { const u = await F.getDoc(F.doc(db, 'usuarios', h)); if (!u.exists()) return {erro: 'NO TRAINER WITH THIS NAME'};
      const id = u.data().uid; if (id === uid) return {erro: 'THAT IS YOU'}; return {uid: id, h}; } catch (e) { return {erro: 'NO CONNECTION'}; } }
  async function perfilDe(u) { try { const s = await F.getDoc(F.doc(db, 'perfis', u)); return s.exists() ? s.data() : null; } catch (e) { return null; } }
  // convida: cria a partida e espera o amigo aceitar (ele grava a oferta da conexão); sem resposta em 60 s, desiste
  const MARCA = '#amigo', MARCA_TROCA = '#troca';   // na = marca separa o convite de amigo (luta ou troca) das partidas da fila e das revanches
  let convite = null;   // id da partida do meu convite pendente (para avisar o amigo se eu desistir)
  async function convidar(amigo, meuNome, tipo = 'luta', n = 3) {
    cancelado = false; limpar();
    const id = F.doc(F.collection(db, 'partidas')).id; convite = id;
    await F.setDoc(dPart(id), {a: amigo.uid, b: uid, na: tipo === 'troca' ? MARCA_TROCA : MARCA, nb: String(meuNome || 'Trainer').slice(0, 24), estado: 'conectando', v: vDe(tipo === 'troca' ? 0 : n), criado: F.serverTimestamp(), res: {}});
    const desistir = () => { if (convite === id) { convite = null; F.updateDoc(dPart(id), {resposta: 'cancelado'}).catch(() => {}); } };
    const pc = new RTCPeerConnection({iceServers: ICE});
    const dcP = new Promise(ok => pc.ondatachannel = e => ok(e.channel));
    let oferta;
    try {
      oferta = await new Promise((ok, erro) => { let pare = () => {};
        const t = setTimeout(() => { pare(); erro(new Error('sem resposta')); }, CONVITE_S * 1000);
        pare = F.onSnapshot(dPart(id), s => { const d = s.data(); if (d && d.oferta) { clearTimeout(t); pare(); ok(d.oferta); } }, e => { clearTimeout(t); erro(e); });
        parar.push(() => { clearTimeout(t); pare(); erro(new Error('cancelado')); }); });
    } catch (e) { desistir(); try { pc.close(); } catch (x) {} throw e; }
    parar = []; convite = null;
    await pc.setRemoteDescription({type: 'offer', sdp: oferta});
    await pc.setLocalDescription(await pc.createAnswer()); await esperarIce(pc);
    await F.updateDoc(dPart(id), {resposta: pc.localDescription.sdp});
    const dc = await Promise.race([dcP, new Promise((_, e) => setTimeout(() => e(new Error('timeout')), 20000))]);
    await abriu(dc);
    return {papel: 'guest', canal: canalRtc(pc, dc), partida: id, amistosa: true, tipo, n, rival: {uid: amigo.uid, nick: await nomeDe(amigo.uid)}};
  }
  // escuta convites: partidas abertas comigo de anfitrião, recentes e ainda sem oferta nem resposta; aoSumiu quando o outro desiste
  function ouvirConvites(aoConvite, aoSumiu) {
    const q = F.query(F.collection(db, 'partidas'), F.where('a', '==', uid), F.where('estado', '==', 'conectando'));
    return F.onSnapshot(q, s => { for (const m of s.docChanges()) { const d = m.doc.data(), id = m.doc.id;
      if (m.type !== 'added' || d.oferta || d.resposta) { aoSumiu && aoSumiu(id); continue; }
      if (typeof d.v !== 'number') continue;   // v165 casual e sala usam a mesma marca (as regras nunca deixam virar ranqueada), mas não são convite
      const t = d.criado && d.criado.toMillis ? d.criado.toMillis() : Date.now();
      if (Date.now() - t > (CONVITE_S + 20) * 1000 || (d.na !== MARCA && d.na !== MARCA_TROCA) || typeof d.b !== 'string' || d.b === uid) continue;
      const tipo = d.na === MARCA_TROCA ? 'troca' : 'luta', n = nDe(d.v); if (tipo === 'troca' ? n !== 0 : !FORMATOS_ON.includes(n)) continue;
      nomeDe(d.b).then(nome => aoConvite({id, de: d.b, nome, tipo, n, ate: Math.min(t, Date.now()) + CONVITE_S * 1000})); } },
      e => console.warn('[amigos] convites', e && e.code));
  }
  // aceita: vira o anfitrião daquela partida
  // a partida amistosa nunca passa a 'jogando': esse estado é o que o ranking exige para cobrar/pagar pontos (regras do Firestore)
  // v144 presença dos amigos: escuta o perfil público de cada um (est + visto); devolve a função que para de escutar
  function ouvirPresenca(uids, aoMudar) {
    const pares = uids.slice(0, 50).map(u => F.onSnapshot(F.doc(db, 'perfis', u), s => { const d = s.data() || {};
      aoMudar(u, {est: ['on', 'luta'].includes(d.est) ? d.est : 'off',   // só valores conhecidos: o perfil é gravado pelo próprio amigo
         visto: d.visto && d.visto.toMillis ? d.visto.toMillis() : 0}); }, () => {}));
    return () => pares.forEach(p => p()); }
  async function aceitar(id, tipo = 'luta') { const r = await anfitriao(id); return {...r, amistosa: true, tipo}; }
  return {uid, meuRank, ranking, procurar, acharSala, comecar, terminar, revanche, acharTreinador, perfilDe, convidar, ouvirConvites, aceitar, ouvirPresenca,
    cancelar() { cancelado = true; limpar(); if (minhaSala) apagarSala(minhaSala); F.deleteDoc(dFila(uid)).catch(() => {}); if (convite) { F.updateDoc(dPart(convite), {resposta: 'cancelado'}).catch(() => {}); convite = null; } }};
}

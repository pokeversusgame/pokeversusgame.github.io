// PokeVersus (ex-Dawnclash) — contas (12/12). Roda antes do jogo: escolhe qual save carregar e sincroniza com a nuvem.
// Local primeiro: o jogo sempre abre e salva no aparelho; a nuvem (Firebase) só copia. Sem configuração = convidado.
// Nuvem: saves/{uid} (privado: o save inteiro como texto) e perfis/{uid} (público para quem tem conta: apelido, faixa, time).
import CFG from './firebase-config.js?v=166';

const K_CONTA = 'dawnclash.conta', ativo = localStorage.getItem(K_CONTA) || 'local';
const kSave = c => 'dawnclash.save.' + c, kTime = c => 'dawnclash.time.' + c, kNick = c => 'dawnclash.nick.' + c, kHandle = c => 'dawnclash.handle.' + c;
export const HANDLE_OK = /^[a-z0-9_]{3,14}$/;
// v158 (pedido dele 15/12: celular e PC fora de sincronia): base = salvoEm da nuvem que este aparelho viu por último. Antes só se comparava
// ao abrir e quem salvava por último vencia, então um aparelho parado em segundo plano apagava o progresso feito no outro.
const kBase = c => 'dawnclash.base.' + c;
const lerSave = s => { try { return (typeof s === 'string' ? JSON.parse(s) : s) || {}; } catch (e) { return {}; } };
const lutasDe = o => Math.max(o.nl | 0, (o.vitorias | 0) + (o.derrotas | 0), (o.hist || []).length), pokesDe = o => Object.keys(o.poke || {}).length;
// 'nuvem' | 'local' | 'igual': só um lado mudou desde a base → esse vence; os dois mudaram (ou aparelho sem base) → o save com mais lutas,
// depois mais Pokémon, depois o mais recente
function decidir(uid, nuvem) {
  const local = lerSave(localStorage.getItem(kSave(uid))), ls = local.salvoEm || 0;
  if (!nuvem) return 'local';
  const ns = nuvem.salvoEm || 0; if (Math.abs(ns - ls) <= 1000) return 'igual';
  const base = +localStorage.getItem(kBase(uid)) || 0, mN = ns > base + 1000, mL = ls > base + 1000;
  if (!mN && !mL) return 'igual'; if (mN && !mL) return 'nuvem'; if (mL && !mN) return 'local';
  const n = lerSave(nuvem.prog), dl = lutasDe(n) - lutasDe(local), dp = pokesDe(n) - pokesDe(local);
  return dl > 0 || (dl === 0 && (dp > 0 || (dp === 0 && ns > ls))) ? 'nuvem' : 'local';
}
// troca o save deste aparelho pelo da nuvem; o anterior fica guardado em dawnclash.backup.<uid> (nada se perde de vez)
function puxar(uid, nuvem) { const atual = localStorage.getItem(kSave(uid)); if (atual) localStorage.setItem('dawnclash.backup.' + uid, atual);
  localStorage.setItem(kSave(uid), nuvem.prog); localStorage.setItem(kTime(uid), nuvem.time || '[]'); localStorage.setItem(kBase(uid), String(nuvem.salvoEm || 0)); }
const emLuta = () => { const L = globalThis.__arena && globalThis.__arena.luta; return !!(L && !L.fim); };
// teste local de troca (só 127.0.0.1 com ?livre): ?conta=X separa o save de cada aba sem mexer na nuvem
const contaTeste = location.hostname === '127.0.0.1' && /[?&]livre/.test(location.search) && (new URLSearchParams(location.search).get('conta') || '').replace(/[^a-z0-9]/gi, '');
globalThis.DC_CONTA = contaTeste ? 'teste_' + contaTeste : ativo;
// v102: handle = nome de treinador único e permanente (aparece nas lutas). conferido = promessa que resolve quando a conta foi checada.
let conferir; const conferido = new Promise(r => conferir = r);
const DC = globalThis.DC = {pronto: false, logado: ativo !== 'local', handle: localStorage.getItem(kHandle(ativo)) || '',
  nick: localStorage.getItem(kHandle(ativo)) || localStorage.getItem(kNick(ativo)) || '', conferido,
  entrar: async () => 'NO CONNECTION', sair: () => {}, escolherHandle: async () => 'NO CONNECTION', livre: async () => null};
const recarregar = () => location.reload();
const redesenhar = () => { const t = document.getElementById('escTopo'), m = document.getElementById('metaTopo');
  import('./telas.js').then(T => { for (const el of [t, m]) { const c = el && el.querySelector('[data-conta]'); if (c) { c.outerHTML = T.chipConta(); T.ligarConta(el); } }
    const mc = document.getElementById('metaCorpo'); if (mc && mc.classList.contains('casa') && document.getElementById('meta').classList.contains('on')) T.abrir('casa'); }).catch(() => {}); };

await import('./jogo.js?v=166');
if (CFG) ligarNuvem().catch(e => { console.warn('[conta] nuvem indisponível:', e && e.message); DC.offline = true; conferir(); });
else { DC.offline = true; conferir(); }

async function ligarNuvem() {
  const V = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const [{initializeApp}, A, F] = await Promise.all([import(V + 'firebase-app.js'), import(V + 'firebase-auth.js'), import(V + 'firebase-firestore.js')]);
  const app = initializeApp(CFG), auth = A.getAuth(app), db = F.getFirestore(app);
  // testes locais com o emulador do Firebase (só em 127.0.0.1 com ?emu)
  if (location.hostname === '127.0.0.1' && new URLSearchParams(location.search).has('emu')) {
    A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', {disableWarnings: true}); F.connectFirestoreEmulator(db, '127.0.0.1', 8085); }
  const P = await import('./progresso.js');
  const docSave = uid => F.doc(db, 'saves', uid), docPerfil = uid => F.doc(db, 'perfis', uid);
  const perfil = () => { const p = P.prog, f = P.faixaDe(p.pontos);
    return {nick: DC.handle || DC.nick, ...(DC.handle ? {handle: DC.handle} : {}), faixa: f.n, pontos: p.pontos, vitorias: p.vitorias, derrotas: p.derrotas || 0, fav: P.favorito(), ins: p.liga.venc.slice(0, 20), roupa: p.treinador.roupa, cor: p.treinador.cor || null, titulo: p.treinador.titulo, colecao: Object.keys(p.poke || {}).length,
      time: JSON.parse(localStorage.getItem(kTime(ativo)) || '[]').slice(0, 6), ...(P.prog.ocultoOnline ? {est: 'off', visto: null} : {atualizado: Date.now(), est: estadoAgora(), visto: F.serverTimestamp()})}; };   // v147: escondido = sem nenhum horário no perfil
  let timer = 0, sujo = false;
  const enviar = async () => { clearTimeout(timer); if (!sujo || !auth.currentUser) return; sujo = false; const uid = auth.currentUser.uid;
    try { const sn = await F.getDoc(docSave(uid)), nv = sn.exists() ? sn.data() : null;   // v158: outro aparelho salvou depois? não grava por cima
      if (decidir(uid, nv) === 'nuvem') { if (emLuta()) { sujo = true; return; } puxar(uid, nv); return recarregar(); }
      const se = P.prog.salvoEm || Date.now();
      await F.setDoc(docSave(uid), {prog: localStorage.getItem(kSave(uid)) || '{}', time: localStorage.getItem(kTime(uid)) || '[]', salvoEm: se, v: 1}); localStorage.setItem(kBase(uid), String(se));
      await F.setDoc(docPerfil(uid), perfil()); } catch (e) { sujo = true; console.warn('[conta] envio falhou', e.message); } };
  const agendar = () => { sujo = true; clearTimeout(timer); timer = setTimeout(enviar, 4000); };
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') enviar(); else conferirNuvem(); });
  // v158: ao voltar para o jogo (celular que ficou em segundo plano), pega o progresso feito no outro aparelho antes de jogar
  let conferindo = false;
  async function conferirNuvem() { const u = auth.currentUser; if (!u || !DC.logado || conferindo || emLuta()) return; conferindo = true;
    try { const sn = await F.getDoc(docSave(u.uid)), nv = sn.exists() ? sn.data() : null;
      if (decidir(u.uid, nv) === 'nuvem' && !emLuta()) { puxar(u.uid, nv); return recarregar(); } }
    catch (e) {} finally { conferindo = false; } }
  // v144 presença (pedido dele 14/12): os amigos veem quem está com o jogo aberto. No perfil público: est = 'on' | 'luta' | 'off' e visto (hora do
  // servidor). Grava ao mudar de estado e, parado, uma vez por minuto; quem lê considera fora quem não aparece há mais de 2,5 min.
  function estadoAgora() { if (document.visibilityState === 'hidden' || P.prog.ocultoOnline) return 'off';   // v146: quem escondeu aparece sempre fora
    const L = globalThis.__arena && globalThis.__arena.luta;
    return L && L.modo === 'online' && !L.fim ? 'luta' : 'on'; }
  let estUlt = '', estT = 0;
  const presenca = async forca => { const u = auth.currentUser; if (!u || !DC.logado) return; const est = estadoAgora();
    const oculto = P.prog.ocultoOnline === true;   // v147: escondido grava só uma vez (est fora, visto apagado) e depois não bate mais o ponto
    if (oculto ? estUlt === 'oculto' : !forca && est === estUlt && Date.now() - estT < 55000) return; estUlt = oculto ? 'oculto' : est; estT = Date.now();
    try { await F.updateDoc(docPerfil(u.uid), oculto ? {est: 'off', visto: null} : {est, visto: F.serverTimestamp()}); } catch (e) { estUlt = ''; } };
  setInterval(() => presenca(false), 20000);
  addEventListener('visibilitychange', () => presenca(true));
  addEventListener('pagehide', () => presenca(true));
  DC.presenca = () => presenca(false);   // o jogo avisa quando uma luta online começa ou termina

  DC.pronto = true;
  DC.fb = {F, db, auth};   // 13/12: o online (rede.js) usa o mesmo Firestore
  DC.instalado = !!(navigator.standalone || (matchMedia && matchMedia('(display-mode: standalone)').matches));
  DC.entrar = async () => { if (DC.instalado && /iPhone|iPad|iPod/.test(navigator.userAgent)) return 'IN THE INSTALLED APP USE E-MAIL · GOOGLE WORKS IN SAFARI'; try { await A.signInWithPopup(auth, new A.GoogleAuthProvider()); return null; }
    catch (e) { return e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request' ? 'SIGN IN CANCELLED' : 'SIGN IN FAILED'; } };
  // e-mail e senha (12/12, decisão dele): o apelido é separado do login; a senha some do aparelho e fica só no Firebase Auth
  auth.useDeviceLanguage();
  const erroEmail = e => ({'auth/invalid-credential': 'WRONG E-MAIL OR PASSWORD', 'auth/wrong-password': 'WRONG E-MAIL OR PASSWORD', 'auth/user-not-found': 'NO ACCOUNT WITH THIS E-MAIL',
    'auth/email-already-in-use': 'THIS E-MAIL ALREADY HAS AN ACCOUNT', 'auth/invalid-email': 'CHECK THE E-MAIL', 'auth/missing-email': 'TYPE YOUR E-MAIL',
    'auth/weak-password': 'PASSWORD NEEDS 6+ CHARACTERS', 'auth/missing-password': 'TYPE A PASSWORD', 'auth/too-many-requests': 'TOO MANY TRIES · WAIT A BIT',
    'auth/operation-not-allowed': 'E-MAIL SIGN IN IS NOT ON YET', 'auth/network-request-failed': 'NO CONNECTION'})[e && e.code] || 'SIGN IN FAILED';
  DC.entrarEmail = async (email, senha) => { try { await A.signInWithEmailAndPassword(auth, String(email).trim(), senha); return null; } catch (e) { return erroEmail(e); } };
  // nome livre? (lê usuarios/{nome}, que qualquer um pode consultar)
  DC.livre = async h => { h = String(h || '').toLowerCase().trim(); if (!HANDLE_OK.test(h)) return 'USE 3-14 LETTERS, NUMBERS OR _';
    try { const u = await F.getDoc(F.doc(db, 'usuarios', h)); return u.exists() && (!auth.currentUser || u.data().uid !== auth.currentUser.uid) ? 'THIS NAME IS TAKEN' : null; }
    catch (e) { return 'NO CONNECTION'; } };
  DC.criarConta = async (email, senha, nome) => { nome = String(nome || '').toLowerCase().trim();
    const r = await DC.livre(nome); if (r) return r; sessionStorage.setItem('dawnclash.handleNovo', nome);
    try { await A.createUserWithEmailAndPassword(auth, String(email).trim(), senha); return null; } catch (e) { sessionStorage.removeItem('dawnclash.handleNovo'); return erroEmail(e); } };
  // escolhe o nome de treinador (uma vez só): reserva usuarios/{nome} e grava no perfil na mesma transação
  DC.escolherHandle = async h => { h = String(h || '').toLowerCase().trim(); if (!HANDLE_OK.test(h)) return 'USE 3-14 LETTERS, NUMBERS OR _';
    const u = auth.currentUser; if (!u) return 'SIGN IN FIRST'; if (DC.handle) return null;
    try { await F.runTransaction(db, async tr => { const d = await tr.get(F.doc(db, 'usuarios', h));
        if (d.exists() && d.data().uid !== u.uid) throw new Error('ocupado');
        if (!d.exists()) tr.set(F.doc(db, 'usuarios', h), {uid: u.uid, t: F.serverTimestamp()});
        tr.set(docPerfil(u.uid), {...perfil(), nick: h, handle: h}); }); }
    catch (e) { console.warn('[conta] nome', e && (e.code || e.message)); return e && (e.message === 'ocupado' || e.code === 'permission-denied') ? 'THIS NAME IS TAKEN' : 'COULD NOT SAVE · TRY AGAIN'; }
    DC.handle = DC.nick = h; localStorage.setItem(kHandle(u.uid), h); localStorage.setItem(kNick(u.uid), h); return null; };
  DC.recuperar = async email => { try { await A.sendPasswordResetEmail(auth, String(email).trim()); return null; } catch (e) { return erroEmail(e); } };
  DC.salvarNuvem = () => { sujo = true; return enviar(); };   // v142: troca grava na nuvem na hora
  DC.sair = async () => { await enviar(); await A.signOut(auth); localStorage.setItem(K_CONTA, 'local'); recarregar(); };

  const falhou = e => { console.warn('[conta] falha ao ligar a conta', e && (e.code || e.message));
    import('./telas.js').then(T => T.aviso('ACCOUNT SYNC FAILED · ' + String((e && e.code) || 'error').replace(/^[a-z-]+\//, '').toUpperCase())).catch(() => {}); };
  A.onAuthStateChanged(auth, u => ligarConta(u).catch(falhou));
  async function ligarConta(u) {
    if (!u) { if (ativo !== 'local') { localStorage.setItem(K_CONTA, 'local'); recarregar(); } else { redesenhar(); conferir(); } return; }
    const uid = u.uid, snap = await F.getDoc(docSave(uid)), nuvem = snap.exists() ? snap.data() : null;
    if (ativo !== uid) {
      // acabou de entrar: a conta já tem save na nuvem → usa o da nuvem; conta nova → leva o progresso de convidado deste aparelho
      if (nuvem) { localStorage.setItem(kSave(uid), nuvem.prog); localStorage.setItem(kTime(uid), nuvem.time || '[]'); localStorage.setItem(kBase(uid), String(nuvem.salvoEm || 0)); }
      else { localStorage.setItem(kSave(uid), localStorage.getItem(kSave(ativo)) || '{}'); localStorage.setItem(kTime(uid), localStorage.getItem(kTime(ativo)) || '[]'); }
      const pf = await F.getDoc(docPerfil(uid)).catch(() => null), pd = pf && pf.exists() ? pf.data() : {};
      if (pd.handle) { localStorage.setItem(kHandle(uid), pd.handle); localStorage.setItem(kNick(uid), pd.handle); }
      else if (!localStorage.getItem(kNick(uid))) localStorage.setItem(kNick(uid), pd.nick || 'Trainer' + String(Math.floor(1000 + Math.random() * 9000)));
      sessionStorage.setItem('pv.direto', '1');   // depois de entrar, a abertura segue sozinha
      if (!nuvem) { const se = Date.now(); await F.setDoc(docSave(uid), {prog: localStorage.getItem(kSave(uid)), time: localStorage.getItem(kTime(uid)), salvoEm: se, v: 1}); localStorage.setItem(kBase(uid), String(se)); }
      localStorage.setItem(K_CONTA, uid); return recarregar();
    }
    // mesma conta: se outro aparelho salvou depois, a nuvem vence
    const lado = decidir(uid, nuvem);   // v158: decide pela base (ver decidir)
    if (lado === 'nuvem') { puxar(uid, nuvem); return recarregar(); }
    if (lado === 'igual' && nuvem) localStorage.setItem(kBase(uid), String(nuvem.salvoEm || 0));
    // nome de treinador: o do perfil vale; conta sem nome tenta o que foi digitado ao criar a conta
    const pf = await F.getDoc(docPerfil(uid)).catch(() => null), h = pf && pf.exists() && pf.data().handle;
    if (h) { DC.handle = DC.nick = h; localStorage.setItem(kHandle(uid), h); localStorage.setItem(kNick(uid), h); }
    else { DC.handle = ''; localStorage.removeItem(kHandle(uid)); const novo = sessionStorage.getItem('dawnclash.handleNovo');
      if (novo) { sessionStorage.removeItem('dawnclash.handleNovo'); await DC.escolherHandle(novo); } }
    // v128: impressão (SHA-256 com sal) do e-mail da conta, para presentes ligados à conta; o e-mail em si não fica guardado
    try { DC.contaHash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('pv1:' + String(u.email || '').trim().toLowerCase())))].map(b => b.toString(16).padStart(2, '0')).join(''); } catch (e) { DC.contaHash = ''; }
    DC.logado = true; redesenhar(); conferir(); P.aoSalvar(agendar); if (lado === 'local') { sujo = true; enviar(); }
  }
}

// PokeVersus (ex-Dawnclash) — contas (12/12). Roda antes do jogo: escolhe qual save carregar e sincroniza com a nuvem.
// Local primeiro: o jogo sempre abre e salva no aparelho; a nuvem (Firebase) só copia. Sem configuração = convidado.
// Nuvem: saves/{uid} (privado: o save inteiro como texto) e perfis/{uid} (público para quem tem conta: apelido, faixa, time).
import CFG from './firebase-config.js?v=101';

const K_CONTA = 'dawnclash.conta', ativo = localStorage.getItem(K_CONTA) || 'local';
const kSave = c => 'dawnclash.save.' + c, kTime = c => 'dawnclash.time.' + c, kNick = c => 'dawnclash.nick.' + c;
globalThis.DC_CONTA = ativo;
const DC = globalThis.DC = {pronto: false, logado: ativo !== 'local', nick: localStorage.getItem(kNick(ativo)) || '',
  entrar: async () => 'ACCOUNTS ARE COMING SOON', sair: () => {}, mudarNick: async () => 'ACCOUNTS ARE COMING SOON'};
const recarregar = () => location.reload();
const redesenhar = () => { const t = document.getElementById('escTopo'), m = document.getElementById('metaTopo');
  import('./telas.js').then(T => { for (const el of [t, m]) { const c = el && el.querySelector('[data-conta]'); if (c) { c.outerHTML = T.chipConta(); T.ligarConta(el); } }
    const mc = document.getElementById('metaCorpo'); if (mc && mc.classList.contains('casa') && document.getElementById('meta').classList.contains('on')) T.abrir('casa'); }).catch(() => {}); };

await import('./jogo.js?v=101');
if (CFG) ligarNuvem().catch(e => console.warn('[conta] nuvem indisponível:', e && e.message));

async function ligarNuvem() {
  const V = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const [{initializeApp}, A, F] = await Promise.all([import(V + 'firebase-app.js'), import(V + 'firebase-auth.js'), import(V + 'firebase-firestore.js')]);
  const app = initializeApp(CFG), auth = A.getAuth(app), db = F.getFirestore(app);
  const P = await import('./progresso.js');
  const docSave = uid => F.doc(db, 'saves', uid), docPerfil = uid => F.doc(db, 'perfis', uid);
  const perfil = () => { const p = P.prog, f = P.faixaDe(p.pontos);
    return {nick: DC.nick, faixa: f.n, pontos: p.pontos, vitorias: p.vitorias, colecao: Object.keys(p.poke || {}).length,
      time: JSON.parse(localStorage.getItem(kTime(ativo)) || '[]').slice(0, 6), atualizado: Date.now()}; };
  let timer = 0, sujo = false;
  const enviar = async () => { clearTimeout(timer); if (!sujo || !auth.currentUser) return; sujo = false; const uid = auth.currentUser.uid;
    try { await F.setDoc(docSave(uid), {prog: localStorage.getItem(kSave(uid)) || '{}', time: localStorage.getItem(kTime(uid)) || '[]', salvoEm: P.prog.salvoEm || Date.now(), v: 1});
      await F.setDoc(docPerfil(uid), perfil()); } catch (e) { sujo = true; console.warn('[conta] envio falhou', e.message); } };
  const agendar = () => { sujo = true; clearTimeout(timer); timer = setTimeout(enviar, 4000); };
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') enviar(); });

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
  DC.criarConta = async (email, senha, nick) => { nick = String(nick || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 14);
    if (nick.length < 3) return 'NAME NEEDS 3+ LETTERS'; sessionStorage.setItem('dawnclash.nickNovo', nick);
    try { await A.createUserWithEmailAndPassword(auth, String(email).trim(), senha); return null; } catch (e) { sessionStorage.removeItem('dawnclash.nickNovo'); return erroEmail(e); } };
  DC.recuperar = async email => { try { await A.sendPasswordResetEmail(auth, String(email).trim()); return null; } catch (e) { return erroEmail(e); } };
  DC.sair = async () => { await enviar(); await A.signOut(auth); localStorage.setItem(K_CONTA, 'local'); recarregar(); };
  DC.mudarNick = async n => { n = String(n || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 14);
    if (n.length < 3) return 'NAME NEEDS 3+ LETTERS'; DC.nick = n; localStorage.setItem(kNick(ativo), n); sujo = true; await enviar(); return null; };

  const falhou = e => { console.warn('[conta] falha ao ligar a conta', e && (e.code || e.message));
    import('./telas.js').then(T => T.aviso('ACCOUNT SYNC FAILED · ' + String((e && e.code) || 'error').replace(/^[a-z-]+\//, '').toUpperCase())).catch(() => {}); };
  A.onAuthStateChanged(auth, u => ligarConta(u).catch(falhou));
  async function ligarConta(u) {
    if (!u) { if (ativo !== 'local') { localStorage.setItem(K_CONTA, 'local'); recarregar(); } else redesenhar(); return; }
    const uid = u.uid, snap = await F.getDoc(docSave(uid)), nuvem = snap.exists() ? snap.data() : null;
    if (ativo !== uid) {
      // acabou de entrar: a conta já tem save na nuvem → usa o da nuvem; conta nova → leva o progresso de convidado deste aparelho
      if (nuvem) { localStorage.setItem(kSave(uid), nuvem.prog); localStorage.setItem(kTime(uid), nuvem.time || '[]'); }
      else { localStorage.setItem(kSave(uid), localStorage.getItem(kSave(ativo)) || '{}'); localStorage.setItem(kTime(uid), localStorage.getItem(kTime(ativo)) || '[]'); }
      const nickNovo = sessionStorage.getItem('dawnclash.nickNovo'); sessionStorage.removeItem('dawnclash.nickNovo');
      if (nickNovo) localStorage.setItem(kNick(uid), nickNovo);
      if (!localStorage.getItem(kNick(uid))) { const pf = await F.getDoc(docPerfil(uid)).catch(() => null);
        localStorage.setItem(kNick(uid), (pf && pf.exists() && pf.data().nick) || 'Trainer' + String(Math.floor(1000 + Math.random() * 9000))); }
      if (!nuvem) { await F.setDoc(docSave(uid), {prog: localStorage.getItem(kSave(uid)), time: localStorage.getItem(kTime(uid)), salvoEm: Date.now(), v: 1}); }
      localStorage.setItem(K_CONTA, uid); return recarregar();
    }
    // mesma conta: se outro aparelho salvou depois, a nuvem vence
    const local = JSON.parse(localStorage.getItem(kSave(uid)) || '{}');
    if (nuvem && (nuvem.salvoEm || 0) > (local.salvoEm || 0) + 1000) { localStorage.setItem(kSave(uid), nuvem.prog); localStorage.setItem(kTime(uid), nuvem.time || '[]'); return recarregar(); }
    DC.logado = true; redesenhar(); P.aoSalvar(agendar); if (!nuvem || (local.salvoEm || 0) > (nuvem.salvoEm || 0)) { sujo = true; enviar(); }
  }
}

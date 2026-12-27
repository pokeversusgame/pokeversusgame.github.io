// Alvorada Arena — telas fora da luta (11/12): topo com abas, coleção, ficha (treino por TP no estilo Champions),
// Centro Pokémon, loja, missões + captura + faixas, sala de treino, evolução e prêmio de faixa.
import * as LV from './leve.js';import {ponto} from './leve.js';
import {ESPECIES, GOLPES, COR_TIPO, MEGAS, efetividade} from './dados.js';
import {HABS} from './habilidades.js';
import {HAB_MEGA, HABS_NOVAS} from './habil_dados.js';
import {statsL50, NATUREZAS, golpe as golpeM} from './motor.js';
import * as P from './progresso.js';
import * as RD from './rede.js';
import * as TRN from './treinadores.js';
import * as TO from './torre.js';
import {insignia, estojo} from './insignias.js';
const {prog} = P;

const $ = id => document.getElementById(id);
const TIPOS = Object.keys(COR_TIPO);
const pad = n => String(n).padStart(3, '0');
const chips = ts => ts.map(t => `<span class="chip" style="background:${COR_TIPO[t]}">${t}</span>`).join('');
const grad = t => { const c = COR_TIPO[t]; return `linear-gradient(160deg,${c},${c}cc 60%,#33477F)`; };   // v149: base azul-marinho médio, não preta
const mmss = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const nomeHab = s => s ? s.charAt(0) + s.slice(1).toLowerCase() : '—';
let J = null;                     // ligações com jogo.js: {iniciar, irArena}
let aprende = null;               // aprende.js só carrega quando a ficha abre (arquivo grande)
const carregarAprende = () => aprende || (aprende = Promise.all([import('./aprende.js'), import('./habilidades.js'), import('./habil_dados.js')]).then(([a, h, n]) => ({...a, HABS: {...h.HABS, ...n.HABS_NOVAS}})));

export function ligar(j) { J = {...(J || {}), ...j}; }

// ---------- aviso rápido ----------
let tAviso = 0;
export function aviso(txt, bom) {
  const a = $('avisoMeta'); if (!a) return; a.textContent = txt; a.className = 'avisoMeta on' + (bom ? ' bom' : '');
  clearTimeout(tAviso); tAviso = setTimeout(() => a.className = 'avisoMeta', 1700);
}

// ---------- topo com abas (igual em todas as telas) ----------
const ABAS = [['casa', 'Home'], ['liga', 'League'], ['online', 'Online'], ['arena', 'Arena'], ['col', 'Collection'], ['loja', 'Shop'], ['missoes', 'Missions']];   // v159 (pedido dele): sem Training; a Liga (modo história) ganha aba própria
export function topo(aba) {
  const fx = P.faixaDe(prog.pontos), desc = P.donos().filter(P.descansa).length, ms = P.missoesHoje().filter(m => m.n >= m.alvo && !m.pego).length;
  return `<div class="logo">POKE<b>VERSUS</b></div><div class="abas">${ABAS.map(([k, n]) => `<div class="aba ${k === aba ? 'on' : ''}" data-aba="${k}">${n}${
    k === 'centro' && desc ? `<em>${desc}</em>` : k === 'missoes' && ms ? `<em>${ms}</em>` : ''}</div>`).join('')}</div>
   <div class="rank" style="--c:${fx.cor}">${fx.n}</div><div class="moeda"><i></i>${prog.moedas.toLocaleString('en')}</div><div class="tpv" title="Training Points"><i></i>${prog.tp.toLocaleString('en')} TP</div>${chipConta()}`;
}
// ---------- conta (conta.js publica globalThis.DC) ----------
export function chipConta() {
  const c = globalThis.DC; if (!c) return '';
  return c.logado ? `<div class="conta" data-conta title="Account"><b>${(c.nick || 'P').slice(0, 1).toUpperCase()}</b><span>${esc(c.nick || 'PLAYER')}</span></div>`
    : `<div class="conta sair" data-conta>${c.pronto ? 'SIGN IN' : 'GUEST'}</div>`;
}
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
export function ligarConta(el) {
  const b = el.querySelector('[data-conta]'); if (!b) return; const c = globalThis.DC;
  b.onclick = () => {
    if (!c.pronto) return aviso('ACCOUNTS ARE COMING SOON');
    if (!c.logado) return modalConta();
    const f = modal(`<div class="h tit">${esc(c.nick)}</div><div class="mut" style="margin:-6px 0 14px">Your trainer name · friends find you by it<br>Progress saved to your account</div>
      <div class="btn vid" id="mSair">Sign out</div>`, m => {
      m.querySelector('#mSair').onclick = () => { f(); c.sair(); };
    });
  };
}
export function modalConta(modo = 'entrar', fixo) {
  const c = globalThis.DC, novo = modo === 'criar';
  const f = modal(`<div class="h tit">${novo ? 'Create account' : 'Sign in'}</div><div class="mut introConta" style="margin:-6px 0 14px;max-width:380px">Your Pokémon, coins and training are saved online. Play on your phone and computer with the same progress.</div>
    <form class="fConta" id="fConta" autocomplete="on" onsubmit="return false">
     ${novo ? '<input class="busca" id="mNome" maxlength="14" placeholder="Trainer name" autocomplete="off" autocapitalize="none" spellcheck="false"><div class="dicaNome">Unique and permanent. Shown in battles; friends find you by it. 3-14 letters, numbers or _</div>' : ''}
     <input class="busca" id="mEmail" type="email" placeholder="E-mail" autocomplete="${novo ? 'email' : 'username'}" inputmode="email">
     <input class="busca" id="mSenha" type="password" placeholder="Password${novo ? ' (6+ characters)' : ''}" autocomplete="${novo ? 'new-password' : 'current-password'}">
     <button class="btn volt" id="mEntrar" type="submit">${novo ? 'Create account' : 'Sign in'}</button></form>
    <div class="lnkConta">${novo ? '<a id="mTroca">I already have an account</a>' : '<a id="mTroca">Create account</a><a id="mEsqueci">Forgot password?</a>'}</div>
    <div class="ouConta"><span>or</span></div>
    <div class="btn vid" id="mGoogle">Continue with Google</div>`, m => {
    const v = id => (m.querySelector('#' + id) || {}).value || '';
    m.querySelector('#fConta').onsubmit = async ev => { ev.preventDefault(); const b = m.querySelector('#mEntrar'); if (b.dataset.ocupado) return; b.dataset.ocupado = 1; b.classList.add('desl');
      const r = novo ? await c.criarConta(v('mEmail'), v('mSenha'), v('mNome')) : await c.entrarEmail(v('mEmail'), v('mSenha'));
      delete b.dataset.ocupado; b.classList.remove('desl'); if (r) aviso(r); else { f(); aviso(novo ? 'ACCOUNT CREATED' : 'SIGNED IN', 1); } return false; };
    m.querySelector('#mTroca').onclick = () => { f(); modalConta(novo ? 'entrar' : 'criar', fixo); };
    const nm = m.querySelector('#mNome'); if (nm) nm.oninput = () => { const v = nm.value.toLowerCase().replace(/[^a-z0-9_]/g, ''); if (v !== nm.value) nm.value = v; };
    const esq = m.querySelector('#mEsqueci'); if (esq) esq.onclick = async () => { if (!v('mEmail')) return aviso('TYPE YOUR E-MAIL FIRST');
      const r = await c.recuperar(v('mEmail')); aviso(r || 'RESET LINK SENT · CHECK YOUR E-MAIL', !r); };
    m.querySelector('#mGoogle').onclick = async () => { const r = await c.entrar(); if (r) aviso(r); else f(); };
  }, fixo);
  if (!c.pronto) aviso('ACCOUNTS ARE LOADING · TRY AGAIN');
}
// ---------- v137 LIGA DE TREINADORES (pedido dele 14/12): 8 líderes, Elite dos Quatro e campeão, em ordem; cada um abre o próximo ----------
let ligaSel = null;
function liga(arg) {
  const LG = TRN.LIGA, iDe = id => LG.findIndex(x => x.id === id); ligaSel = arg || null;   // sem escolha: abre no próximo a vencer
  if (iDe(ligaSel) < 0 || !P.ligaAberta(iDe(ligaSel))) ligaSel = LG[P.ligaAtual()].id;
  const x = LG[iDe(ligaSel)], [w, h] = TRN.TAM[x.roupa] || [80, 140], venc = P.ligaVenceu(x.id), nV = prog.liga.venc.length;
  const carta = (y, j) => { const ab = P.ligaAberta(j), v = P.ligaVenceu(y.id);
    return `<div class="kF lgC ${y.id === x.id ? 'on' : ''} ${ab ? '' : 'trava'} ${v ? 'venc' : ''}" data-l="${y.id}" style="--f:url(hd/mini/${y.arena}.webp?2);--c:${COR_TIPO[y.tipo]}"><img src="${TRN.src(y.roupa)}" alt="" loading="lazy" draggable="false">${insignia(y.id, v)}<b>${y.nome}</b><small>${v ? 'BEATEN' : ab ? y.tipo : 'LOCKED'}</small></div>`; };
  const sec = (t, ...cl) => `<div class="sub">${t}</div><div class="lgG n${cl.length > 1 ? 5 : 4}">${LG.map((y, j) => cl.includes(y.classe) ? carta(y, j) : '').join('')}</div>`;
  $('metaCorpo').innerHTML = `<div class="trEsq glass"><div class="sub">${x.classe}</div><div class="trPalco lgP" style="--f:url(hd/mini/${x.arena}.webp?2)"><img src="${TRN.src(x.roupa)}" width="${w * 2}" height="${h * 2}" alt="" draggable="false">${insignia(x.id, venc)}</div>
    <div class="h trNm">${x.nome}</div><div class="mut"><span class="chip" style="background:${COR_TIPO[x.tipo]}">${x.tipo}</span> ${(P.NOME_ARENA[x.arena] || '').toUpperCase()} · LV ${x.lv}</div>
    <div class="lgTime">${x.time.map(d => `<div style="--g:${grad(ESPECIES[d].tipos[0])}"><img src="hd/home/${d}.webp" alt="" draggable="false"><span>${ESPECIES[d].nome}</span></div>`).join('')}</div>
    <div class="trMo">${venc ? `${x.ins.toUpperCase()} · REMATCH <b class="cMo">${TRN.LIGA_REVANCHE}</b>` : `<b class="cMo">${x.moedas.toLocaleString('en')}</b> COINS + OUTFIT`}</div>
    <div class="acoes"><div class="btn volt" id="lgVai">${venc ? 'Rematch' : 'Challenge'}</div><div class="btn vid mini" id="lgVolta">Back to home</div></div></div>
    <div class="trDir"><div class="lgTopo"><div class="esQd"><div class="sub">BADGE CASE · ${nV} / ${LG.length}</div>${estojo(prog.liga.venc)}</div>${cartaTorre()}</div>${sec('GYM LEADERS', 'GYM LEADER')}${sec('ELITE FOUR · CHAMPION', 'ELITE FOUR', 'CHAMPION')}${sec('WORLD CIRCUIT', 'WORLD CIRCUIT')}</div>`;
  for (const b of $('metaCorpo').querySelectorAll('.esI')) b.onclick = () => { const y = LG[iDe(b.dataset.l)]; if (!P.ligaAberta(iDe(y.id))) return aviso(`${y.ins.toUpperCase()} · BEAT ${LG[iDe(y.id) - 1].nome} FIRST`); refazer('liga', y.id); };
  $('lgTorre').onclick = () => abrir('torre');
  $('lgVai').onclick = () => J.irLiga(x.id);
  $('lgVolta').onclick = () => abrir('casa');
  for (const b of $('metaCorpo').querySelectorAll('.lgC')) b.onclick = () => { const j = iDe(b.dataset.l); if (!P.ligaAberta(j)) return aviso(`BEAT ${LG[j - 1].nome} FIRST`); refazer('liga', b.dataset.l); };
}

// ---------- v183 TORRE ----------
function cartaTorre() { const r = TO.run(); return `<div class="kF kTo" id="lgTorre" style="--f:url(hd/mini/sky.webp?2)"><b>Battle Tower</b><small>${r ? `CLIMBING · FLOOR ${r.andar}` : prog.torre.rec ? `BEST FLOOR ${prog.torre.rec}` : 'HOW HIGH CAN YOU GO?'}</small></div>`; }
function torre() {
  const r = TO.run(), a = r ? r.andar : 1, x = r && r.prox, vida = y => Math.round(y.hp * 100), cor = h => h > .5 ? '#3FB950' : h > .2 ? '#FFB02E' : '#FF4D5E', arena = x ? x.arena : 'sky';
  const time = r ? `<div class="toTime">${r.time.map(y => `<div class="${y.hp > 0 ? '' : 'ko'}" style="--g:${grad(ESPECIES[y.d].tipos[0])}"><img src="hd/home/${y.d}.webp" alt="" draggable="false"><span>${ESPECIES[y.d].nome}</span><i class="toV"><u style="width:${vida(y)}%;background:${cor(y.hp)}"></u></i><small>${y.hp > 0 ? vida(y) + '% HP' : 'FAINTED'}</small></div>`).join('')}</div>` : '';
  const bon = r ? [['atk', 'ATTACK'], ['def', 'DEFENSE'], ['vel', 'SPEED']].filter(([k]) => r.bon[k]).map(([k, n]) => `<span class="chip" style="background:${TO.AJUDAS[k].cor}">${n} +${r.bon[k] * 10}%</span>`).join('') : '';
  const dir = !r ? `<div class="toBloco"><div class="h toTit">Battle Tower</div><p class="toP">Pick 3 Pokémon and climb. Every floor is harder than the last, and your team's HP carries over.</p>
      <div class="toRegras"><div><b>After each win</b><span>Choose 1 of 3 aids: heal, revive or a boost.</span></div><div><b>Every 5 floors</b><span>A famous trainer waits, with 200 extra coins.</span></div><div><b>If all 3 faint</b><span>The climb ends. Your coins and best floor stay.</span></div></div>
      <div class="btn volt" id="toVai">Choose team</div></div>`
    : r.cartas ? `<div class="toBloco"><div class="sub">FLOOR ${a - 1} CLEARED</div><div class="h toTit">${r.cartas.length > 1 ? 'Choose one aid' : 'Take your aid'}</div><div class="toCartas">${r.cartas.map(k => { const c = TO.AJUDAS[k]; return `<div class="toCarta" data-k="${k}" style="--c:${c.cor}"><i>${ICO[k]}</i><b>${c.nome}</b><span>${c.txt}</span></div>`; }).join('')}</div>${time}</div>`
    : `<div class="toBloco"><div class="toRival"><img class="toTr" src="${TRN.src(x.tr.id)}" alt="" draggable="false"><div><div class="sub">FLOOR ${a}${TO.ehChefe(a) ? ' · STAR TRAINER' : ''}</div><div class="h toTit">${x.tr.classe} ${x.tr.nome}</div><div class="mut">${(P.NOME_ARENA[x.arena] || '').toUpperCase()} · LV ${x.lv} · <b class="cMo">${TO.premio(a)}</b> COINS</div>
      <div class="lgTime">${x.time.map(d => `<div style="--g:${grad(ESPECIES[d].tipos[0])}"><img src="hd/home/${d}.webp" alt="" draggable="false"><span>${ESPECIES[d].nome}</span></div>`).join('')}</div></div></div>
      <div class="sub">YOUR TEAM</div>${time}${bon ? `<div class="toBon">${bon}</div>` : ''}<div class="acoes"><div class="btn volt" id="toVai">Fight</div><div class="btn vid mini" id="toFim">End climb</div></div></div>`;
  $('metaCorpo').innerHTML = `<div class="toEsq" style="--f:url(hd/mini/${arena}.webp?2)">${TO.desenho(a, prog.torre.rec)}<div class="toRec"><small>BEST FLOOR</small><b>${prog.torre.rec || '0'}</b></div></div><div class="toDir glass">${dir}</div>`;
  if ($('toVai')) $('toVai').onclick = () => r ? J.lutarTorre() : J.irTorre();
  if ($('toFim')) $('toFim').onclick = () => confirmar(`End this climb at floor ${a}? You keep the coins.`, () => { TO.desistir(); refazer('torre'); });
  for (const b of $('metaCorpo').querySelectorAll('.toCarta')) b.onclick = () => { TO.pegar(b.dataset.k); refazer('torre'); };
}
const ICO = {cura: '<svg viewBox="0 0 48 48"><path d="M18 6h12v12h12v12H30v12H18V30H6V18h12Z"/></svg>', volta: '<svg viewBox="0 0 48 48"><path d="M24 3l6 14 15 2-11 10 3 15-13-8-13 8 3-15L3 19l15-2Z"/></svg>', atk: '<svg viewBox="0 0 48 48"><path d="M40 4L20 24l4 4L44 8V4ZM14 24l10 10-4 4-4-4-8 9-4-4 9-8-3-3Z"/></svg>', def: '<svg viewBox="0 0 48 48"><path d="M24 4l17 6v14c0 10-7 16-17 20C14 40 7 34 7 24V10Z"/></svg>', vel: '<svg viewBox="0 0 48 48"><path d="M28 3L8 27h13l-3 18 22-26H26Z"/></svg>', moedas: '<svg viewBox="0 0 48 48"><path d="M24 5l17 12-6 22H13L7 17Z"/></svg>'};

// ---------- v132 TREINADOR (pedido dele 14/12): roupa do seu treinador; o nome é o da conta (único e fixo) ----------
function treinador() {
  const t = prog.treinador, c = globalThis.DC, nome = c && c.logado ? (c.nick || 'Trainer') : 'Guest trainer', rAt = TRN.ROUPAS.find(x => x.id === t.roupa) || TRN.ROUPAS[0], [w, h] = TRN.TAM[t.roupa] || [80, 140];
  const carta = r => { const tem = P.temRoupa(r.id); return `<div class="trOp ${r.id === t.roupa ? 'on' : ''} ${tem ? '' : 'trava'}" data-r="${r.id}"><img src="${TRN.src(r.id, t.cor)}" alt="" loading="lazy" draggable="false"><span>${r.nome.split(' · ')[0]}</span>${tem ? '' : r.liga ? '<b class="mut">LOCKED</b>' : `<b class="cMo">${r.preco.toLocaleString('en')}</b>`}</div>`; };
  $('metaCorpo').innerHTML = `<div class="trEsq glass"><div class="sub">YOUR TRAINER</div><div class="trPalco"><img src="${TRN.src(t.roupa, t.cor)}" width="${w * 2}" height="${h * 2}" alt="" draggable="false"></div>
    <div class="h trNm">${esc(nome)}</div><div class="trTit">${TRN.tituloTxt(t.titulo)}</div><div class="mut">${esc(rAt.nome)}</div><div class="trMo"><b class="cMo">${prog.moedas.toLocaleString('en')}</b> COINS</div>
    <div class="btn vid mini" id="trVolta">Back to home</div></div>
    <div class="trDir">${TRN.COM_COR.has(t.roupa) ? `<div class="sub">OUTFIT COLOR</div><div class="trCores"><div class="trCor ${t.cor ? '' : 'on'}" data-c="" title="Original"><i class="orig"></i></div>${TRN.CORES.map(k => `<div class="trCor ${t.cor === k ? 'on' : ''}" data-c="${k}" title="${k}"><i style="background:${TRN.COR_HEX[k]}"></i></div>`).join('')}</div>` : ''}
    <div class="sub" style="margin-top:14px">TITLE</div><div class="trChips">${TRN.TITULOS.map(x => { const tem = P.temTitulo(x.id); return `<div class="trChip ${t.titulo === x.id ? 'on' : ''} ${tem ? '' : 'trava'}" data-t="${x.id}">${x.txt}${tem ? '' : ` · ${x.liga} BADGES`}</div>`; }).join('')}</div>
    <div class="sub" style="margin-top:14px">FAVOURITE POKÉMON</div><div class="trFav" id="trFav">${P.favorito() ? `<img src="hd/home/${P.favorito()}.webp" alt="" draggable="false"><b>${ESPECIES[P.favorito()].nome}</b>` : ''}<span class="btn vid mini">Change</span></div>
    <div class="sub" style="margin-top:14px">VICTORY POSE</div><div class="trChips">${TRN.POSES.map(x => `<div class="trChip ${t.pose === x.id ? 'on' : ''}" data-p="${x.id}">${x.nome}</div>`).join('')}</div>
    <div class="sub" style="margin-top:18px">OUTFITS</div><div class="trGrade">${TRN.ROUPAS.filter(r => !r.preco && !r.liga).map(carta).join('')}</div>
    <div class="sub" style="margin-top:18px">LEAGUE OUTFITS · BEAT THEM IN THE TRAINER LEAGUE</div><div class="trGrade">${TRN.ROUPAS.filter(r => r.liga).map(carta).join('')}</div>
    <div class="sub" style="margin-top:18px">CHAMPION OUTFITS · ${TRN.PRECO_CAMPEAO.toLocaleString('en')} COINS EACH</div><div class="trGrade">${TRN.ROUPAS.filter(r => r.preco).map(carta).join('')}</div></div>`;
  $('trVolta').onclick = () => abrir('casa'); $('trFav').onclick = escolherFav;
  const mc = $('metaCorpo'), fica = () => { const y = mc.querySelector('.trDir').scrollTop; refazer('treinador'); const d = $('metaCorpo').querySelector('.trDir'); if (d) d.scrollTop = y; };
  for (const b of mc.querySelectorAll('.trCor')) b.onclick = () => { P.usarCor(b.dataset.c || null); fica(); };
  for (const b of mc.querySelectorAll('.trChip[data-t]')) b.onclick = () => { if (P.usarTitulo(b.dataset.t)) { const x = TRN.TITULOS.find(y => y.id === b.dataset.t); return aviso(`BEAT ${x.liga} TRAINER LEAGUE OPPONENTS FIRST`); } fica(); };
  for (const b of mc.querySelectorAll('.trChip[data-p]')) b.onclick = () => { P.usarPose(b.dataset.p); fica(); };
  for (const b of $('metaCorpo').querySelectorAll('.trOp')) b.onclick = () => {
    const id = b.dataset.r, r = TRN.ROUPAS.find(x => x.id === id);
    if (P.temRoupa(id)) { P.usarRoupa(id); return refazer('treinador'); }
    if (r.liga) { const lx = TRN.LIGA.find(y => y.id === r.liga); return aviso(`BEAT ${lx ? lx.nome : 'THEM'} IN THE TRAINER LEAGUE`); }
    const f = modal(`<div class="h tit">${esc(r.nome)}</div><div class="trPalco mini"><img src="${TRN.src(id)}" alt=""></div><div class="mut" style="margin:6px 0 14px">Unlock this outfit for ${r.preco.toLocaleString('en')} coins. You have ${prog.moedas.toLocaleString('en')}.</div>
      <div class="btn volt" id="trCompra">Buy and wear</div>`, m => { m.querySelector('#trCompra').onclick = () => { const e = P.comprarRoupa(id); if (e) return aviso(e); f(); aviso('NEW OUTFIT UNLOCKED', true); refazer('treinador'); }; });
  };
}
export function ligarTopo(el) { for (const a of el.querySelectorAll('[data-aba]')) a.onclick = () => abrir(a.dataset.aba); }

let relogio = 0;
let abaN = 0, chaveTela = '', trocaTela = 0;
// v169: refazer a mesma tela (comprar, treinar, escolher) não volta a lista para o topo
const ROLA = ['.fMeio', '.fDir', '.colM', '.capt', '.trDir', '.trEsq', '.oEsq', '.oDir', '.oGrade', '.ofertas', '.gradeMini'];
function guardarRola() { const C = $('metaCorpo'), l = [[null, C.scrollTop, 0], ...ROLA.map(q => { const e = C.querySelector(q); return [q, e ? e.scrollTop : 0, e ? e.scrollLeft : 0]; })];
  return () => { for (const [q, y, x] of l) { const e = q ? C.querySelector(q) : C; if (e && (y || x)) { e.scrollTop = y; e.scrollLeft = x; } } }; }
addEventListener('touchstart', () => {}, {passive: true});   // o Safari só mostra o estado apertado (:active) com um ouvinte de toque na página
export function abrir(aba, arg) { ponto('menu ' + aba);
  abaN++;
  if (!liberado) return abertura();
  clearInterval(relogio);
  if (buscaOn && aba !== 'online') { buscaOn.cancelar(); buscaOn = null; }
  if (prog.escolher) aba = 'inicio';
  if (trocaViva) fecharTroca();
  pararPresenca();
  if (aba === 'arena') return J.irArena();
  ouvirConvites();
  const T = {casa, online, col: colecao, ficha, treino, centro, loja, missoes, inicio, treinador, liga, torre}[aba]; if (!T) return;
  const top = $('metaTopo'); top.innerHTML = aba === 'inicio' ? topoInicio() : topo(aba === 'ficha' ? 'col' : aba === 'treinador' ? 'casa' : aba === 'torre' ? 'liga' : aba); ligarTopo(top); ligarConta(top);
  const ch = aba + (aba === 'ficha' ? arg : ''), mesma = ch === chaveTela && $('meta').classList.contains('on'), volta = mesma ? guardarRola() : null; chaveTela = ch;
  if (!mesma) { $('metaCorpo').innerHTML = ''; $('metaCorpo').scrollTop = 0; trocaTela ^= 1; }
  $('metaCorpo').className = 'corpo ' + aba + (mesma ? '' : ' entra' + trocaTela);
  for (const s of document.querySelectorAll('.tela')) s.classList.toggle('on', s.id === 'meta');
  const r = T(arg); if (volta) { volta(); if (r && r.then) r.then(volta); }
  if (aba === 'casa' && !aprende) setTimeout(carregarAprende, 1500);   // lista de golpes pronta antes de abrir a primeira ficha
}
const refazer = (aba, arg) => abrir(aba, arg);

// ---------- ABERTURA (13/12 v102, pedido dele): abertura → login obrigatório → nome de treinador → jogo ----------
// testes automáticos locais (127.0.0.1 com ?livre ou ?teste) pulam o portão
let liberado = location.hostname === '127.0.0.1' && /[?&](livre|teste)/.test(location.search), abrindo = false;
export function abertura() {
  if (liberado) return J.comecar();
  for (const s of document.querySelectorAll('.tela')) s.classList.toggle('on', s.id === 'abertura');
  const el = $('abertura'), est = $('abEst'), bt = $('abToque');
  const seguir = async () => {
    if (abrindo || $('modalMeta').classList.contains('on')) return; abrindo = true;
    const c = globalThis.DC; bt.classList.add('off'); est.textContent = 'Connecting…';
    await Promise.race([c.conferido, new Promise(r => setTimeout(r, c.logado ? 6000 : 15000))]);
    abrindo = false; bt.classList.remove('off'); est.textContent = '';
    if (c.logado && (c.handle || !c.pronto)) return entrar();   // conta neste aparelho: sem internet, joga assim mesmo
    if (c.logado) return modalNome();
    if (!c.pronto) { est.textContent = 'No connection · connect to the internet to sign in'; return; }
    modalConta('entrar', true);
  };
  ponto('abertura'); { const q = LV.ultErro(); if (q && !est.textContent) est.textContent = `LAST PROBLEM: ${q.p} · ${q.m} · v${q.v}`.slice(0, 190); } { const q = LV.parouEm(); if (q && !est.textContent) est.textContent = `LAST STOP: ${q.n} · v${q.v}`; } if (LV.LEVE) { const q = LV.queda(); if (q && !est.textContent) est.textContent = `LIGHT MODE ON · CLOSED AT: ${q.ponto} · ${q.tela} · ${q.seg}s · v${q.v}`; }
  el.onclick = seguir;
  addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && $('abertura').classList.contains('on')) seguir(); });
  if (sessionStorage.getItem('pv.direto')) { sessionStorage.removeItem('pv.direto'); seguir(); }
}
function entrar() { liberado = true; $('modalMeta').classList.remove('on', 'fixo'); J.comecar(); }
function modalNome() {
  const c = globalThis.DC;
  modal(`<div class="h tit">Choose your trainer name</div>
    <div class="mut" style="margin:-6px 0 14px;max-width:380px">It is unique and permanent: it shows in battles and friends find you by it.</div>
    <input class="busca" id="mNome" maxlength="14" placeholder="Trainer name" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="done" style="width:100%">
    <div class="dicaNome" style="margin-top:8px">3-14 letters, numbers or _</div>
    <div class="btn volt" id="mNomeOk">Save</div><div class="lnkConta"><a id="mSair">Sign out</a></div>`, m => {
    const nm = m.querySelector('#mNome'); nm.value = String(c.nick || '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 14);
    nm.oninput = () => { const v = nm.value.toLowerCase().replace(/[^a-z0-9_]/g, ''); if (v !== nm.value) nm.value = v; };
    m.querySelector('#mNomeOk').onclick = async () => { const b = m.querySelector('#mNomeOk'); if (b.dataset.ocupado) return; b.dataset.ocupado = 1;
      const r = await c.escolherHandle(nm.value); delete b.dataset.ocupado; if (r) return aviso(r); aviso('WELCOME, ' + c.handle.toUpperCase(), 1); entrar(); };
    nm.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); nm.blur(); m.querySelector('#mNomeOk').click(); } };   // v108: Return do teclado salva
    m.querySelector('#mSair').onclick = () => c.sair();
  }, true);
}

// ---------- v163 CARTÃO DE TREINADOR: o mesmo desenho na Home, nos amigos e no ranking ----------
export function favoritoAtual() {
  return P.favorito();
}
export function meuCartao() {
  const c = globalThis.DC, t = prog.treinador;
  return {nick: c && c.logado ? (c.nick || 'Trainer') : 'Guest trainer', roupa: t.roupa, cor: t.cor, titulo: t.titulo, pontos: prog.pontos, v: prog.vitorias || 0, d: prog.derrotas || 0, fav: favoritoAtual(), ins: prog.liga.venc, col: P.donos().length};
}
// tudo que vem de outra pessoa passa por validação: roupa, cor, título, números e espécie
export function cartaoTreinador(x) {
  const n = v => Math.max(0, Math.min(1e6, Math.floor(+v || 0))), pts = n(x.pontos), fx = P.faixaDe(pts), v = n(x.v), d = n(x.d), tot = v + d, fav = ESPECIES[x.fav] ? +x.fav : 0, ins = Array.isArray(x.ins) ? x.ins : [];
  const roupa = TRN.roupaValida(x.roupa) ? x.roupa : 'm0', cor = TRN.corValida(x.cor) ? x.cor : null, tit = TRN.tituloValido(x.titulo) ? TRN.tituloTxt(x.titulo) : '';
  return `<div class="cT" style="--c:${fx.cor}"><div class="cTcena" style="--g:${fav ? grad(ESPECIES[fav].tipos[0]) : 'linear-gradient(#5B8DEF,#3657C9)'}"><img class="cTtr" src="${TRN.src(roupa, cor)}" alt="" draggable="false">${fav ? `<img class="cTfav" src="hd/home/${fav}.webp" alt="" title="${ESPECIES[fav].nome}" draggable="false">` : ''}</div>
    <div class="cTnm h">${esc(x.nick || 'Trainer')}</div>${tit ? `<div class="cTit">${tit}</div>` : ''}
    <div class="cTrk"><b>${fx.n}</b><span>${pts.toLocaleString('en')} PTS</span></div>
    <div class="cTins">${TRN.LIGA.map(y => `<i class="${ins.includes(y.id) ? 'on' : ''}" style="--t:${COR_TIPO[y.tipo] || '#fff'}" title="${y.ins}"></i>`).join('')}</div>
    <div class="cTnum"><div><b>${v.toLocaleString('en')}</b><small>WINS</small></div><div><b>${tot && x.d != null ? Math.round(v / tot * 100) + '%' : '–'}</b><small>WIN RATE</small></div><div><b>${n(x.col)}</b><small>POKÉMON</small></div></div></div>`;
}

// cartão de outra pessoa (amigo ou ranking): lê o perfil público dela
async function verCartao(net, uid, nick) {
  let vivo = true; const f = modal('<div class="cTm"><div class="oRoda"></div></div>', m => { const b = m.querySelector('.fechar'), v = b.onclick; b.onclick = () => { vivo = false; v(); }; });
  const p = uid === net.uid ? null : await net.perfilDe(uid); if (!vivo) return; const el = document.querySelector('#modalMeta .cTm'); if (!el) return;
  if (uid !== net.uid && !p) { f(); return aviso('COULD NOT LOAD THIS TRAINER'); }
  el.innerHTML = cartaoTreinador(p ? {nick: p.handle || nick, roupa: p.roupa, cor: p.cor, titulo: p.titulo, pontos: p.pontos, v: p.vitorias, d: p.derrotas, fav: p.fav, ins: p.ins, col: p.colecao} : meuCartao());
}
// pódio dos três primeiros: o treinador de cada um, com a roupa do perfil
async function podio(net, top) {
  const el = $('oTop'); if (!el) return; const tr = top.slice(0, 3);
  const pd = tr.length ? `<div class="pod">${[1, 0, 2].map(i => { const r = tr[i]; return r ? `<div class="podP p${i + 1}" data-u="${esc(r.uid)}"><img src="${TRN.src('m0')}" alt="" draggable="false"><b>${esc(r.nick || 'Trainer')}</b><div class="podB"><i>${i + 1}</i><em>${(+r.pts || 0).toLocaleString('en')}</em></div></div>` : `<div class="podP p${i + 1} vago"><div class="podB"><i>${i + 1}</i></div></div>`; }).join('')}</div>` : '';
  el.innerHTML = top.length ? pd + top.slice(3).map((r, i) => `<div class="oLin ${r.uid === net.uid ? 'eu' : ''}" data-u="${esc(r.uid)}"><b>${i + 4}</b><span>${esc(r.nick || 'Trainer')}</span><em>${(+r.pts || 0).toLocaleString('en')}</em></div>`).join('') : '<span class="mut">No matches yet. Be the first.</span>';
  for (const b of el.querySelectorAll('[data-u]')) b.onclick = () => verCartao(net, b.dataset.u, top.find(r => r.uid === b.dataset.u).nick);
  for (const r of tr) (r.uid === net.uid ? Promise.resolve(prog.treinador) : net.perfilDe(r.uid)).then(p => { const im = [...el.querySelectorAll('.podP')].find(x => x.dataset.u === r.uid); if (im && p && TRN.roupaValida(p.roupa)) im.querySelector('img').src = TRN.src(p.roupa, TRN.corValida(p.cor) ? p.cor : null); }).catch(() => {});
}
function escolherFav() {
  const grade = q => P.donos().sort((a, b) => (P.fav(b) - P.fav(a)) || a - b).filter(d => !q || ESPECIES[d].nome.toUpperCase().includes(q)).map(d => `<div class="oP ${d === P.favorito() ? 'sel' : ''}" data-d="${d}"><img loading="lazy" src="hd/home/${d}.webp"><span>${ESPECIES[d].nome}</span></div>`).join('') || '<span class="mut">Nothing here</span>';
  const f = modal(`<div class="h tit">Favourite Pokémon</div><input class="busca" id="fvB" placeholder="Search" autocomplete="off"><div class="oGrade fvG" id="fvG"></div>`, m => {
    const g = m.querySelector('#fvG'), pinta = q => { g.innerHTML = grade(q); for (const b of g.querySelectorAll('[data-d]')) b.onclick = () => { P.usarFav(+b.dataset.d); f(); refazer('treinador'); }; };
    pinta(''); m.querySelector('#fvB').oninput = e => pinta(e.target.value.trim().toUpperCase()); });
}

// ---------- INÍCIO (12/12, pedido dele: tela ao entrar com resumo da conta, faixa e menu) ----------
function casa() {
  const c = globalThis.DC, fx = P.faixaDe(prog.pontos), prox = P.FAIXAS[fx.i + 1], donos = P.donos();
  const pct = prox ? Math.max(0, Math.min(100, (prog.pontos - fx.min) / (prox.min - fx.min) * 100)) : 100;
  const tm = JSON.parse(localStorage.getItem(P.K_TIME) || '[]').filter(P.tem).slice(0, 6), time = [...tm, ...donos.filter(d => !tm.includes(d) && !P.descansa(d)), ...donos.filter(d => !tm.includes(d))].filter((d, i, l) => l.indexOf(d) === i).slice(0, Math.max(3, tm.length));
  const ms = P.missoesHoje(), msF = ms.filter(m => m.pego).length, msP = ms.filter(m => m.n >= (P.MISSOES.find(x => x.id === m.id) || {}).alvo && !m.pego).length;
  const cap = P.capturaHoje(), rd = P.raidSemana(), rdOn = P.raidAberto() && rd.dex && !rd.pego;
  const lgI = P.ligaAtual(), lgX = TRN.LIGA[lgI], lgN = prog.liga.venc.length, lgFim = lgN >= TRN.LIGA.length, arP = localStorage.getItem('alvArenaMapa') || 'random';
  const foto = (k, cl, ir, html, id) => `<div class="kF ${cl}" ${ir ? `data-ir="${ir}"` : ''} ${id ? `id="${id}"` : ''} style="--f:url(hd/mini/${k}.webp?2)">${html}</div>`;
  $('metaCorpo').innerHTML = `
  <div class="hEsq glass">${cartaoTreinador(meuCartao())}
    <div class="cTbar"><div class="bar"><i style="width:${pct}%;background:${fx.cor}"></i></div><small>${prox ? `${(prox.min - prog.pontos).toLocaleString('en')} PTS TO ${prox.n} · NEW POKÉMON` : 'TOP RANK REACHED'}</small></div>
    ${c && c.pronto && !c.logado ? '<div class="btn volt mini" id="hEntrar">Sign in or create account</div>' : ''}<div class="btn vid mini" id="hTrE">Edit trainer</div></div>
  <div class="hMeio">
    ${foto(lgX.arena, 'kLiga', 'liga', `<img class="kTr" src="${TRN.src(lgX.roupa)}" alt="" draggable="false"><div class="kTx"><small>TRAINER LEAGUE · ${lgN} / ${TRN.LIGA.length}</small><b>${lgFim ? 'You are a World Legend' : lgX.classe + ' ' + lgX.nome}</b></div>
      <div class="kPk">${lgX.time.map(d => `<img src="hd/home/${d}.webp" alt="" draggable="false">`).join('')}</div><div class="btn volt">${lgFim ? 'Rematch' : 'Challenge'}</div>`)}
    <div class="kLinha">
      <div class="glass kTime"><div class="hSp n${time.length > 3 ? 6 : 3}">${time.map(d => `<div class="hP" data-d="${d}" style="--g:${grad(ESPECIES[d].tipos[0])}"><img src="hd/home/${d}.webp">${P.itemDe(d) ? `<img class="hIt" src="hd/it/${P.SEGURA[P.itemDe(d)].img}.webp">` : ''}<span>${ESPECIES[d].nome}</span></div>`).join('')}</div></div>
      <div class="kJogar">${foto('gym', 'kOn', '', '<b>Online battle</b>', 'hOn')}${foto(arP === 'random' ? 'quarry' : arP, 'kAr', '', '<b>Arena</b>', 'hLuta')}${foto('sky', 'kAr', 'torre', `<b>Tower</b><small>${TO.run() ? 'FLOOR ' + TO.run().andar : prog.torre.rec ? 'BEST ' + prog.torre.rec : 'NEW'}</small>`)}</div></div>
    <div class="kLinha tres">
      ${foto('meadow', 'kMs', 'missoes', `<b>Missions</b><div class="kBarras">${ms.map(m => { const al = (P.MISSOES.find(x => x.id === m.id) || {}).alvo || m.alvo || 1; return `<i class="${m.pego ? 'ok' : m.n >= al ? 'pr' : ''}"><u style="width:${Math.min(100, m.n / al * 100)}%"></u></i>`; }).join('')}</div><small>${msP ? `${msP} REWARD${msP > 1 ? 'S' : ''} TO CLAIM` : `${msF} / ${ms.length} CLAIMED`}</small>`)}
      ${foto('forest', 'kCap', 'missoes', `${cap.dex ? `<img class="kSil ${cap.pego ? 'visto' : ''}" src="hd/home/${cap.dex}.webp" alt="" draggable="false">` : ''}<b>Capture</b><small>${cap.dex ? cap.pego ? 'CAUGHT TODAY' : 'TODAY' : 'NONE TODAY'}</small>`)}
      ${foto('ruins', 'kRaid', 'missoes', `${rd.dex ? `<img class="kSil ${rd.pego ? 'visto' : ''}" src="hd/home/${rd.dex}.webp" alt="" draggable="false">` : ''}<b>Legendary raid</b><small>${rd.pego ? 'CAUGHT THIS WEEK' : rdOn ? `${P.RAID_TENTATIVAS - rd.tent} TRIES LEFT` : 'OPENS SATURDAY'}</small>`)}</div>
  </div>`;
  const C = $('metaCorpo');
  for (const b of C.querySelectorAll('[data-ir]')) b.onclick = () => abrir(b.dataset.ir);
  for (const b of C.querySelectorAll('.hP')) b.onclick = () => abrir('ficha', +b.dataset.d);
  $('hLuta').onclick = () => J.irArena();
  $('hOn').onclick = () => abrir('online');
  $('hTrE').onclick = () => abrir('treinador');
  if ($('hEntrar')) $('hEntrar').onclick = () => modalConta();
}

// ---------- ONLINE AO VIVO (13/12, decisão dele: ranqueado de verdade é online, a Arena vira treino) ----------
let buscaOn = null, modoOn = 'rank';   // v164: rank | casual | sala
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', novoCodigo = () => [...crypto.getRandomValues(new Uint8Array(5))].map(b => LETRAS[b % 32]).join('');
export const timeOnline = () => { const n = P.formatoOnline(), t = P.timeOnlineSalvo(); return t.length === n ? t : P.timeCompleto(n); };
// v143 (pedido dele 14/12): formato e time escolhidos na própria tela online; um toque põe ou tira; tocar no slot de cima tira
async function online() {
  const c = globalThis.DC, net = RD.online();
  $('metaCorpo').innerHTML = `
  <div class="glass oEsq">
    <div class="oCab"><div><div class="sub">ONLINE · LIVE</div><div class="h oTit">Fight real trainers</div></div><div class="oRat" id="oRat">${net ? '<span class="mut">Loading rating…</span>' : ''}</div></div>
    <div class="oLinha"><div class="sub">MATCH</div><div class="oFmt" id="oModo"></div></div>
    <div class="oLinha"><div class="sub">FORMAT</div><div class="oFmt" id="oFmt"></div></div>
    <div class="oLinha"><div class="sub" id="oTimeTit">YOUR TEAM</div><div class="oSlots" id="oSlots"></div></div>
    <div class="oEscolha"><input class="busca" id="oBusca" placeholder="Search your Pokémon" autocomplete="off"><div class="oGrade" id="oGrade"></div></div>
    <div id="oAcao"></div>
  </div>
  <div class="glass oDir"><div class="oAbas" id="oAbas"><div class="on" data-aba="oAm">Friends</div><div data-aba="oTop">Top trainers</div></div>
    <div id="oAm" class="oAm"></div><div id="oTop" class="oTop" hidden><span class="mut">${net ? 'Loading…' : 'Sign in to see the ranking'}</span></div></div>`;
  for (const b of $('oAbas').children) b.onclick = () => { for (const x of $('oAbas').children) { x.classList.toggle('on', x === b); $(x.dataset.aba).hidden = x !== b; } };
  const acao = $('oAcao');
  let n = P.formatoOnline(), time = P.timeOnlineSalvo(), busca = '';
  const guarda = () => P.salvarOnline(n, time);
  function pintaFmt() { $('oFmt').innerHTML = RD.FORMATOS_ON.map(k => `<div class="${k === n ? 'on' : ''}" data-n="${k}">${k}V${k}</div>`).join('');
    for (const b of $('oFmt').children) b.onclick = () => { if (buscaOn) return aviso('CANCEL THE SEARCH TO CHANGE THE FORMAT'); const ant = time; n = +b.dataset.n; time = P.timeDoFormato(n); if (!time.length) time = ant.slice(0, n); guarda(); pintaTudo(); }; }
  function pintaModo() { $('oModo').innerHTML = [['rank', 'Ranked'], ['casual', 'Casual'], ['sala', 'Private room']].map(([k, t]) => `<div class="${k === modoOn ? 'on' : ''}" data-m="${k}">${t}</div>`).join('');
    for (const b of $('oModo').children) b.onclick = () => { if (buscaOn) return aviso('CANCEL THE SEARCH TO CHANGE THE MATCH TYPE'); modoOn = b.dataset.m; pintaModo(); pintaAcao(); }; }
  function pintaSlots() { $('oTimeTit').textContent = `YOUR TEAM · ${time.length}/${n}`;
    $('oSlots').className = 'oSlots n' + n;
    $('oSlots').innerHTML = Array.from({length: n}, (_, i) => { const d = time[i]; if (!d) return `<div class="oSl vazio"><b>${i + 1}</b></div>`;
      return `<div class="oSl" data-d="${d}" style="--g:${grad(ESPECIES[d].tipos[0])}" title="Remove"><img src="hd/home/${d}.webp">${P.itemDe(d) ? `<img class="hIt" src="hd/it/${P.SEGURA[P.itemDe(d)].img}.webp">` : ''}<span>${ESPECIES[d].nome}</span><i>×</i></div>`; }).join('');
    for (const b of $('oSlots').querySelectorAll('[data-d]')) b.onclick = () => tirar(+b.dataset.d); }
  function pintaGrade() { const q = busca.trim().toUpperCase();
    const l = P.donos().sort((a, b) => (P.fav(b) - P.fav(a)) || a - b).filter(d => !q || ESPECIES[d].nome.toUpperCase().includes(q) || ESPECIES[d].tipos.some(t => t.startsWith(q)));
    $('oGrade').innerHTML = l.map(d => { const i = time.indexOf(d);
      return `<div class="oP ${i >= 0 ? 'sel' : ''}" data-d="${d}"><img loading="lazy" src="hd/home/${d}.webp"><span>${ESPECIES[d].nome}</span>${i >= 0 ? `<b>${i + 1}</b>` : ''}${P.fav(d) ? '<i class="oFav">★</i>' : ''}</div>`; }).join('') || '<span class="mut">Nothing here</span>';
    for (const b of $('oGrade').querySelectorAll('[data-d]')) b.onclick = () => { const d = +b.dataset.d; time.includes(d) ? tirar(d) : por(d); }; }
  function por(d) { if (buscaOn) return aviso('CANCEL THE SEARCH TO CHANGE YOUR TEAM'); if (time.length >= n) return aviso('TEAM IS FULL · TAP ONE IN YOUR TEAM TO REMOVE IT'); time.push(d); guarda(); pintaTudo(); }
  function tirar(d) { if (buscaOn) return aviso('CANCEL THE SEARCH TO CHANGE YOUR TEAM'); time = time.filter(x => x !== d); guarda(); pintaTudo(); }
  function pintaTudo() { pintaModo(); pintaFmt(); pintaSlots(); pintaGrade(); if (!buscaOn) pintaAcao(); amigos(net); }
  $('oBusca').oninput = e => { busca = e.target.value; pintaGrade(); };
  let rank = null;
  function pintaAcao() {
    if (!c || !c.logado || !net) { acao.innerHTML = `<div class="mut oAviso">${c && c.pronto ? 'Online needs an account, so your rating is saved and nobody can play as you.' : 'Online is unavailable right now. Check your internet.'}</div>${c && c.pronto ? '<div class="btn volt oBt" id="oEntrar">Sign in or create account</div>' : ''}`;
      if ($('oEntrar')) $('oEntrar').onclick = () => modalConta(); return; }
    const falta = n - time.length;
    if (modoOn === 'sala') { acao.innerHTML = `<div class="oSala"><div class="btn ${falta ? 'vid desl' : 'volt'} oBt" id="oCria">${falta ? `Pick ${falta} more Pokémon` : `Create a ${n}V${n} room`}</div><div class="oCod"><input class="busca" id="oCodI" maxlength="5" placeholder="ROOM CODE" autocomplete="off" autocapitalize="characters" spellcheck="false"><div class="btn vid oBt" id="oEntra">Join</div></div></div>`;
      $('oCria').onclick = () => { if (!falta) buscar(novoCodigo()); }; $('oEntra').onclick = entrar; $('oCodI').onkeydown = e => { if (e.key === 'Enter') entrar(); }; return; }
    acao.innerHTML = `<div class="btn ${falta ? 'vid desl' : 'volt'} oBt" id="oBusca2">${falta ? `Pick ${falta} more Pokémon` : `Find a ${modoOn === 'casual' ? 'casual ' : ''}${n}V${n} match`}</div>${modoOn === 'casual' ? '<div class="mut oNota">Your rating does not change</div>' : ''}`;
    $('oBusca2').onclick = () => { if (!falta) buscar(); };
  }
  // sala: o formato é o de quem criou; se o meu time não serve, entra o completo daquele formato
  async function entrar() {
    const cod = $('oCodI').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (cod.length !== 5) return aviso('THE ROOM CODE HAS 5 CHARACTERS');
    const b = $('oEntra'); if (b.classList.contains('desl')) return; b.classList.add('desl');
    let s = null, erro = false; try { s = await net.acharSala(cod); } catch (e) { erro = true; console.warn('[online] sala', e); }
    if (!$('oEntra')) return; $('oEntra').classList.remove('desl');
    if (!s) return aviso(erro ? 'NO CONNECTION · TRY AGAIN' : 'NO ROOM WITH THIS CODE');
    if (s.n !== n) { const t = P.timeDoFormato(s.n), tt = t.length === s.n ? t : P.timeCompleto(s.n); if (tt.length < s.n) return aviso(`THIS ROOM IS ${s.n}V${s.n} · YOU NEED ${s.n} POKÉMON`); n = s.n; time = tt; guarda(); pintaTudo(); }
    else if (time.length < n) return aviso(`PICK ${n - time.length} MORE POKÉMON FIRST`);
    buscar(cod, true);
  }
  async function buscar(codigo = '', entrando = false) {
    acao.innerHTML = codigo && !entrando ? `<div class="oBusc"><div class="oRoda"></div><div class="oCodT"><div class="mut">ROOM CODE</div><div class="h oCodG">${codigo}</div></div><div class="btn vid mini" id="oCopia">Copy</div></div><div class="mut oNota" id="oEst">WAITING FOR YOUR OPPONENT</div><div class="btn vid oBt" id="oCanc">Cancel</div>`
      : `<div class="oBusc"><div class="oRoda"></div><div class="h" id="oEst">${entrando ? 'JOINING ROOM' : `SEARCHING ${n}V${n}`}</div></div><div class="btn vid oBt" id="oCanc">Cancel</div>`;
    if ($('oCopia')) $('oCopia').onclick = () => navigator.clipboard.writeText(codigo).then(() => aviso('CODE COPIED', 1), () => aviso(codigo));
    let achou = false; const limite = entrando ? setTimeout(() => { if (!achou && buscaOn) { buscaOn.cancelar(); buscaOn = null; aviso('THIS ROOM IS CLOSED'); if ($('oAcao')) pintaAcao(); } }, 15000) : 0;
    $('oCanc').onclick = () => { if (buscaOn) buscaOn.cancelar(); buscaOn = null; pintaAcao(); };
    buscaOn = net; const meu = [...time];
    try {
      const con = await net.procurar({nick: c.nick || 'Trainer', pts: rank ? rank.pts : RD.PTS_INICIAL, n, modo: modoOn, codigo, entrando, aoEstado: t => { if (t.includes('FOUND')) achou = true; const e = $('oEst'); if (e && !(entrando && !achou)) e.textContent = t; }});
      buscaOn = null; clearTimeout(limite);
      J.lutaOnline({...con, net, time: meu, builds: meu.map(P.build)});
    } catch (e) { buscaOn = null; clearTimeout(limite); if (e.message !== 'cancelado') { aviso(e.message === 'sala fechada' ? 'THIS ROOM IS CLOSED' : e && e.code === 'permission-denied' ? 'SERVER REFUSED THE SEARCH · TRY AGAIN LATER' : 'COULD NOT CONNECT TO THE OPPONENT · TRY AGAIN'); console.warn('[online]', e); } if ($('oAcao')) pintaAcao(); }
  }
  pintaTudo();
  if (!c || !c.logado || !net) return;
  vigiarAmigos(net);
  try { rank = await net.meuRank(c.nick); const tot = (rank.vit || 0) + (rank.der || 0) + (rank.emp || 0);
    if ($('oRat')) $('oRat').innerHTML = `<div class="h oPts">${rank.pts.toLocaleString('en')}</div><span class="mut">RATING · ${rank.vit || 0}W ${rank.der || 0}L${rank.emp ? ' ' + rank.emp + 'D' : ''}${tot ? '' : ' · first match pending'}</span>`;
  } catch (e) { if ($('oRat')) $('oRat').innerHTML = '<span class="mut">Rating unavailable</span>'; console.warn('[online] rank', e); }
  try { const top = await net.ranking(20); podio(net, top);
  } catch (e) { if ($('oTop')) $('oTop').innerHTML = '<span class="mut">Ranking unavailable</span>'; }
}

// ---------- v140 AMIGOS (pedido dele 14/12) · v143 mais clara: seu nome, adicionar e a lista em blocos separados ----------
// v144 quem está online agora: escuta o perfil dos amigos enquanto a tela online está aberta
const pres = {}; let pararPres = null, presT = 0, repT = 0;
const ONLINE_MS = 150000;
const estadoAmigo = u => { const p = pres[u]; return p && (p.est === 'on' || p.est === 'luta') && Number.isFinite(p.visto) && Date.now() - p.visto < ONLINE_MS ? p.est : 'off'; };   // lista fechada: o valor vai para o HTML
function pararPresenca() { if (pararPres) pararPres(); pararPres = null; clearInterval(presT); }
function vigiarAmigos(net) { pararPresenca(); if (!net || !net.ouvirPresenca || !prog.amigos.length) return;
  const repinta = () => { clearTimeout(repT); repT = setTimeout(() => amigos(net), 80); };
  pararPres = net.ouvirPresenca(prog.amigos.map(a => a.uid), (u, p) => { pres[u] = p; repinta(); });
  presT = setInterval(repinta, 30000); }
function amigos(net) {
  const el = $('oAm'), c = globalThis.DC; if (!el) return;
  if (!c || !c.logado || !net) { el.innerHTML = '<span class="mut">Sign in to add friends</span>'; return; }
  const ORD = {luta: 0, on: 0, off: 1}, lista = prog.amigos.map((a, i) => ({...a, i, e: estadoAmigo(a.uid)})).sort((x, y) => ORD[x.e] - ORD[y.e] || x.i - y.i),
    nOn = lista.filter(a => a.e !== 'off').length, n = P.formatoOnline(), foco = document.activeElement && document.activeElement.id === 'amNome', txt = $('amNome') ? $('amNome').value : '';
  el.innerHTML = `${c.handle ? `<div class="amMeu"><div class="sub">YOUR TRAINER NAME</div><b>${esc(c.handle)}</b><span class="mut">Friends add you by this name</span><label class="amVis"><input type="checkbox" id="amVis" ${prog.ocultoOnline ? '' : 'checked'}><span>Show me as online</span></label></div>` : ''}
    <div class="sub">ADD A FRIEND</div>
    <div class="amAdd"><input class="busca" id="amNome" maxlength="14" placeholder="Their trainer name" autocomplete="off" autocapitalize="none" spellcheck="false"><div class="btn volt mini" id="amBt">Add</div></div>
    <div class="sub">YOUR FRIENDS · ${lista.length}${nOn ? ` · <span class="amOnN">${nOn} ONLINE</span>` : ''}</div>
    <div class="amLista">${lista.length ? lista.map(a => `<div class="amCard"><div class="amTopo" data-ver="${a.uid}"><span class="amAv ${a.e}">${esc(a.h[0].toUpperCase())}</span><span class="amNm">${esc(a.h)}${a.e !== 'off' ? `<small class="amEst">${a.e === 'luta' ? 'In a battle' : 'Online'}</small>` : ''}</span><span class="amTira" data-tira="${a.uid}">Remove</span></div>
      <div class="amBts"><div class="btn volt mini" data-luta="${a.uid}">Battle ${n}V${n}</div><div class="btn vid mini" data-troca="${a.uid}">Trade</div></div></div>`).join('') : '<span class="mut amVazio">No friends yet</span>'}</div>`;
  if (txt) $('amNome').value = txt; if (foco) $('amNome').focus();
  const add = async () => { const i = $('amNome'), b = $('amBt'); if (!i || b.classList.contains('desl')) return; b.classList.add('desl');
    const r = await net.acharTreinador(i.value); b.classList.remove('desl');
    if (r.erro) return aviso(r.erro);
    const e = P.addAmigo(r.uid, r.h); if (e) return aviso(e); i.value = ''; aviso(r.h.toUpperCase() + ' ADDED', 1); amigos(net); vigiarAmigos(net); };
  if ($('amVis')) $('amVis').onchange = e => { P.mostrarOnline(e.target.checked); c.presenca && c.presenca(); };
  $('amBt').onclick = add; $('amNome').onkeydown = ev => { if (ev.key === 'Enter') add(); };
  for (const b of el.querySelectorAll('[data-ver]')) b.onclick = () => verCartao(net, b.dataset.ver, lista.find(x => x.uid === b.dataset.ver).h);
  for (const b of el.querySelectorAll('[data-tira]')) b.onclick = ev => { ev.stopPropagation(); const a = lista.find(x => x.uid === b.dataset.tira);
    confirmar(`Remove ${esc(a.h)} from your friends?`, () => { P.tirarAmigo(a.uid); amigos(net); vigiarAmigos(net); }); };
  for (const b of el.querySelectorAll('[data-luta]')) b.onclick = () => convidarAmigo(net, lista.find(x => x.uid === b.dataset.luta));
  for (const b of el.querySelectorAll('[data-troca]')) b.onclick = () => convidarAmigo(net, lista.find(x => x.uid === b.dataset.troca), 'troca');
}
function convidarAmigo(net, a, tipo = 'luta') {
  if (!a) return; const troca = tipo === 'troca', n = P.formatoOnline(), time = P.timeOnlineSalvo();
  if (troca ? P.donos().length < 2 : time.length < n) return aviso(troca ? 'YOU NEED 2 POKÉMON TO TRADE' : `PICK ${n} POKÉMON FOR YOUR TEAM FIRST`);
  if (buscaOn) { buscaOn.cancelar(); buscaOn = null; }
  let feito = false, fim = Date.now() + 60000;
  const fecha = modal(`<div class="h tit">${troca ? 'Trade' : `Friendly battle · ${n}V${n}`}</div><div class="mut amEspera">WAITING FOR <b>${esc(a.h).toUpperCase()}</b> · <span id="amSeg">60</span>s</div><div class="oRoda amRoda"></div>`,
    m => { const f = m.querySelector('.fechar'); f.classList.add('amFecha'); f.textContent = 'Cancel'; f.onclick = () => { if (feito) return; feito = true; clearInterval(t); net.cancelar(); fecha(); }; }, true);
  const t = setInterval(() => { const e = $('amSeg'); if (e) e.textContent = Math.max(0, Math.ceil((fim - Date.now()) / 1000)); }, 500);
  net.convidar(a, (globalThis.DC && DC.nick) || 'Trainer', tipo, n).then(con => { clearInterval(t); if (feito) return; feito = true; fecha();
      if (troca) abrirTroca(con); else J.lutaOnline({...con, net, time, builds: time.map(P.build)}); },
    e => { clearInterval(t); if (feito) return; feito = true; fecha(); console.warn('[amigos] convite', e);
      aviso(e.message === 'sem resposta' ? a.h.toUpperCase() + ' DID NOT ANSWER' : e.code === 'permission-denied' ? 'SERVER REFUSED THE INVITE' : 'COULD NOT CONNECT · TRY AGAIN'); });
}
// convites recebidos: começa a ouvir assim que a conta está ligada; só aparece nos menus (nunca no meio de uma luta)
let ouvindo = null, convAberto = null; const recusados = new Set();
function ouvirConvites() {
  const c = globalThis.DC; if (ouvindo || !c || !c.logado) return; const net = RD.online(); if (!net) return;
  ouvindo = net.ouvirConvites(cv => mostrarConvite(net, cv), id => { if (convAberto && convAberto.id === id && !convAberto.indo) { convAberto.fecha(); convAberto = null; aviso('INVITE CANCELLED'); } });
}
function mostrarConvite(net, cv) {
  const m = $('modalMeta');
  // nunca durante a busca ranqueada, no meio de uma luta ou por cima de outra janela aberta
  if (recusados.has(cv.de) || convAberto || buscaOn || trocaViva || Date.now() > cv.ate || !$('meta').classList.contains('on') || m.classList.contains('on')) return;
  const amigo = P.ehAmigo(cv.de), troca = cv.tipo === 'troca', n = cv.n, salvo = P.timeOnlineSalvo(),
    time = troca ? [] : salvo.length === n && P.formatoOnline() === n ? salvo : P.timeCompleto(n), falta = troca ? P.donos().length < 2 : time.length < n;
  const x = convAberto = {id: cv.id, indo: false};
  x.fecha = modal(`<div class="h tit">${troca ? 'Trade' : 'Friendly battle'}</div><div class="mut amEspera"><b>${esc(cv.nome).toUpperCase()}</b> ${troca ? 'WANTS TO TRADE' : `WANTS A ${n}V${n} BATTLE`}${amigo ? '' : ' · NOT ON YOUR FRIEND LIST'} · <span id="amSeg"></span>s</div>
    ${falta ? `<div class="mut">${troca ? 'You need 2 Pokémon to trade.' : `You need ${n} Pokémon for this battle.`}</div>` : `<div class="btn volt oBt" id="amAceita">${amigo ? 'Accept' : 'Add friend and accept'}</div>`}`,
    mm => { const f = mm.querySelector('.fechar'); f.classList.add('amFecha'); f.textContent = 'Decline'; f.onclick = () => { clearInterval(t); recusados.add(cv.de); if (convAberto === x) convAberto = null; x.fecha(); }; }, true);
  const t = setInterval(() => { const e = $('amSeg'), r = Math.ceil((cv.ate - Date.now()) / 1000); if (e) e.textContent = Math.max(0, r);
    if ((r <= 0 || !$('meta').classList.contains('on')) && !x.indo) { clearInterval(t); if (convAberto === x) convAberto = null; x.fecha(); } }, 500);
  if ($('amAceita')) $('amAceita').onclick = async () => { if (x.indo) return; x.indo = true; clearInterval(t);
    if (buscaOn) { buscaOn.cancelar(); buscaOn = null; }
    if (!amigo && /^[a-z0-9_]{3,14}$/.test(cv.nome)) P.addAmigo(cv.de, cv.nome);
    $('amAceita').classList.add('desl'); $('amAceita').textContent = 'Connecting…';
    try { const con = await net.aceitar(cv.id, cv.tipo); convAberto = null; x.fecha(); if (troca) abrirTroca(con); else J.lutaOnline({...con, net, time, builds: time.map(P.build)}); }
    catch (e) { console.warn('[amigos] aceitar', e); convAberto = null; x.fecha(); aviso(e && e.message === 'desistiu' ? 'INVITE CANCELLED' : 'COULD NOT CONNECT · TRY AGAIN'); } };
}

// ---------- v142 TROCA ao vivo entre amigos (decisão dele 14/12) ----------
// cada um escolhe um, os dois confirmam; o anfitrião conduz: tcommit → o convidado recebe (trec) → o anfitrião recebe e entrega (tfim) → o convidado entrega.
// recebe antes de entregar: se a conexão cair no meio, alguém fica com uma cópia a mais, mas ninguém perde o Pokémon.
const TROCA_V = 1;
let trocaViva = null;
function fecharTroca(txt) { const S = trocaViva; if (!S) return; trocaViva = null; S.morto = true; clearTimeout(S.relogio); try { S.canal.fechar(); } catch (e) {} if (txt) aviso(txt); }
function abrirTroca(con) {
  abrir('online');
  const canal = con.canal, host = con.papel === 'host', nome = esc(con.rival.nick || 'Trainer').toUpperCase();
  const S = trocaViva = {canal, morto: false, meu: null, dele: null, ficha: null, okEu: false, okEle: false, fase: 'escolha', donosDele: null, busca: '', recebi: false};
  const corpo = $('metaCorpo'); corpo.className = 'corpo troca';
  corpo.innerHTML = `<div class="glass trcEsq" id="trcEsq"></div><div class="glass trcDir"><div class="sub">YOUR POKÉMON</div>
    <input class="busca" id="trcBusca" placeholder="Search" autocomplete="off"><div class="trcGrade" id="trcGrade"></div></div>`;
  const enviar = o => canal.enviar(o), nm = d => ESPECIES[d].nome;
  const info = f => f ? `<em>IV ${f.iv.reduce((a, b) => a + b, 0)} · ${String(f.nat).toUpperCase()}</em>` : '';
  const estado = () => S.fase === 'trocando' ? 'TRADING…' : !S.meu ? 'PICK A POKÉMON TO OFFER' : !S.dele ? `WAITING FOR ${nome} TO PICK`
    : P.tem(S.dele) ? `YOU ALREADY HAVE ${nm(S.dele).toUpperCase()} · ASK FOR ANOTHER` : S.okEu && !S.okEle ? `WAITING FOR ${nome} TO CONFIRM`
    : S.okEle && !S.okEu ? `${nome} CONFIRMED` : 'BOTH PICKED · CONFIRM TO TRADE';
  function pintaEsq() { if (S.morto && S.fase !== 'feito') return; const e = $('trcEsq'); if (!e) return;
    if (S.fase === 'feito') { const g = S.ganhou;
      e.innerHTML = `<div class="sub">TRADE · ${nome}</div><div class="trcFeito"><img src="hd/home/${g}.webp"><div class="h">Trade complete</div><div class="mut">${nm(g).toUpperCase()} JOINED YOUR COLLECTION</div></div>
        <div class="trcBts"><div class="btn ${S.morto ? 'vid desl' : 'volt'}" id="trcDeNovo">Trade again</div><div class="btn vid" id="trcSai">Done</div></div>`;
      $('trcDeNovo').onclick = () => { if (S.morto) return; S.fase = 'escolha'; pintaEsq(); pintaGrade(); };
      $('trcSai').onclick = () => { fecharTroca(); abrir('online'); }; return; }
    const meuF = S.meu ? P.fichaTroca(S.meu) : null, jaTem = S.dele && P.tem(S.dele), pode = S.meu && S.dele && !jaTem && S.fase === 'escolha' && !S.okEu;
    e.innerHTML = `<div class="sub">TRADE · ${nome}</div><div class="trcPar">
      <div class="trcSlot ${S.okEu ? 'ok' : ''}"><div class="sub">YOU GIVE</div>${S.meu ? `<img src="hd/home/${S.meu}.webp"><b>${nm(S.meu)}</b>${info(meuF)}` : '<span class="mut">Pick one below</span>'}</div>
      <div class="trcSlot ${S.okEle ? 'ok' : ''}"><div class="sub">YOU GET</div>${S.dele ? `<img src="hd/home/${S.dele}.webp"><b>${nm(S.dele)}</b>${jaTem ? '<em class="ruim">ALREADY YOURS</em>' : info(S.ficha)}` : `<span class="mut">${nome} is choosing</span>`}</div></div>
      <div class="mut trcEst">${estado()}</div>
      <div class="trcBts"><div class="btn ${pode ? 'volt' : 'vid desl'}" id="trcOk">${S.okEu ? 'Confirmed' : 'Confirm trade'}</div><div class="btn vid" id="trcSai">Leave</div></div>`;
    $('trcOk').onclick = () => { if (!(S.meu && S.dele && !P.tem(S.dele) && S.fase === 'escolha' && !S.okEu) || P.motivoTroca(S.meu)) return;
      S.okEu = true; enviar({k: 'tok', meu: S.meu, dele: S.dele}); pintaEsq(); pintaGrade(); tentar(); };
    $('trcSai').onclick = () => { fecharTroca(); abrir('online'); };
  }
  function pintaGrade() { const g = $('trcGrade'); if (!g || S.fase !== 'escolha') { if (g && S.fase !== 'escolha') g.classList.add('desl'); return; } g.classList.remove('desl');
    const b = S.busca.toLowerCase(), l = P.donos().sort((a, c) => a - c).filter(d => !b || nm(d).toLowerCase().includes(b));
    g.classList.toggle('desl', S.okEu);
    g.innerHTML = l.map(d => { const m = P.motivoTroca(d) || (S.donosDele && S.donosDele.has(d) ? 'THEY HAVE IT' : null);
      return `<div class="trcP ${m ? 'desl' : ''} ${S.meu === d ? 'sel' : ''}" data-d="${d}"><img loading="lazy" src="hd/home/${d}.webp"><span>${nm(d)}</span>${m ? `<em>${m}</em>` : ''}</div>`; }).join('') || '<span class="mut">Nothing here</span>';
    for (const c of g.querySelectorAll('.trcP:not(.desl)')) c.onclick = () => escolher(+c.dataset.d); }
  function escolher(d) { if (S.fase !== 'escolha' || S.okEu || P.motivoTroca(d)) return; S.meu = d; S.okEu = S.okEle = false;
    enviar({k: 'tpick', d, p: P.fichaTroca(d)}); pintaEsq(); pintaGrade(); }
  function tentar() { if (!host || !S.okEu || !S.okEle || S.fase !== 'escolha' || P.tem(S.dele) || P.motivoTroca(S.meu) || !P.limparFicha(S.dele, S.ficha)) return;
    S.fase = 'trocando'; vigiar(); enviar({k: 'tcommit', dar: S.meu, receber: S.dele}); pintaEsq(); pintaGrade(); }
  function feito() { const deu = S.meu, ganhou = S.dele; S.fase = 'feito'; S.ganhou = ganhou; S.recebi = false; clearTimeout(S.relogio); nuvem();
    if (S.donosDele) { S.donosDele.delete(ganhou); S.donosDele.add(deu); } S.meu = S.dele = S.ficha = null; S.okEu = S.okEle = false;
    aviso(nm(ganhou).toUpperCase() + ' JOINED YOUR COLLECTION', 1); pintaEsq(); pintaGrade(); }
  const nuvem = () => { try { globalThis.DC && DC.salvarNuvem && DC.salvarNuvem(); } catch (e) {} };
  // depois de uma falha os dois mandam de novo o que estão oferecendo, para ninguém ficar com a escolha velha do outro
  const reenvia = () => { if (S.meu) enviar({k: 'tpick', d: S.meu, p: P.fichaTroca(S.meu)}); };
  const reset = () => { clearTimeout(S.relogio); S.fase = 'escolha'; S.okEu = S.okEle = false; pintaEsq(); pintaGrade(); reenvia(); };
  const vigiar = () => { clearTimeout(S.relogio); S.relogio = setTimeout(() => { if (S.fase === 'trocando' && !S.morto) { fecharTroca('TRADE TIMED OUT'); abrir('online'); } }, 20000); };
  function saiu() { if (S.morto) return; S.morto = true; clearTimeout(S.relogio); if (trocaViva === S) trocaViva = null;
    if (S.fase === 'feito') { aviso(nome + ' LEFT'); pintaEsq(); return; }
    aviso(nome + ' LEFT THE TRADE'); if ($('meta').classList.contains('on') && $('metaCorpo').classList.contains('troca')) abrir('online'); }
  canal.aoReceber(m => { if (S.morto || !m || typeof m.k !== 'string') return;
    switch (m.k) {
      case 'tola': if (m.v !== TROCA_V) { fecharTroca('YOUR FRIEND HAS ANOTHER GAME VERSION · RELOAD THE PAGE'); return abrir('online'); }
        if (Array.isArray(m.donos)) S.donosDele = new Set(m.donos.slice(0, 2000).map(Number).filter(d => ESPECIES[d])); pintaGrade(); break;
      case 'tpick': { const d = +m.d; if (!ESPECIES[d] || S.fase === 'trocando') break; if (S.fase === 'feito') S.fase = 'escolha';
        if (P.limparFicha(d, m.p)) { S.dele = d; S.ficha = m.p; } else { S.dele = S.ficha = null; aviso('INVALID POKÉMON FROM YOUR FRIEND'); }
        S.okEu = S.okEle = false; pintaEsq(); pintaGrade(); break; }
      case 'tok': if (+m.meu === S.dele && +m.dele === S.meu && S.fase === 'escolha') { S.okEle = true; pintaEsq(); tentar(); } break;
      case 'tcommit': if (host || S.fase !== 'escolha') break;
        if (+m.dar !== S.dele || +m.receber !== S.meu || !S.okEu || !S.okEle || P.motivoTroca(S.meu)) { enviar({k: 'tfalha'}); reset(); break; }
        { const e = P.receberTroca(S.dele, S.ficha); if (e) { enviar({k: 'tfalha'}); aviso(e); reset(); break; } }
        S.fase = 'trocando'; S.recebi = true; vigiar(); nuvem(); enviar({k: 'trec'}); pintaEsq(); pintaGrade(); break;
      case 'trec': if (!host || S.fase !== 'trocando') break;
        { const e = P.receberTroca(S.dele, S.ficha); if (e) { aviso(e); enviar({k: 'tdesfaz'}); reset(); break; } } P.darTroca(S.meu); enviar({k: 'tfim'}); feito(); break;
      case 'tdesfaz': if (host || S.fase !== 'trocando' || !S.recebi) break; P.darTroca(S.dele); S.recebi = false; nuvem(); aviso('TRADE FAILED · TRY AGAIN'); reset(); break;
      case 'tfim': if (host || S.fase !== 'trocando') break; P.darTroca(S.meu); feito(); break;
      case 'tfalha': if (!host || S.fase !== 'trocando') break; aviso('TRADE FAILED · TRY AGAIN'); reset(); break;
      case 'sai': saiu(); break;
    } });
  canal.aoFechar(saiu);
  $('trcBusca').oninput = ev => { S.busca = ev.target.value; pintaGrade(); };
  enviar({k: 'tola', v: TROCA_V, donos: P.donos()});
  pintaEsq(); pintaGrade();
}

// ---------- COLEÇÃO ----------
let filtro = 'all', busca = '';
function dica(d) {
  if (P.capturaHoje().dex === d) return ['CAPTURE CHALLENGE', 'var(--coral)'];
  const l = P.lojaHoje(); if (l.of.includes(d) && !l.vendido.includes(d)) return [`SHOP · ${P.preco(d).toLocaleString('en')}`, 'var(--gold)'];
  for (let i = 1; i < P.FAIXAS.length; i++) if (P.poolFaixa(i).includes(d)) return [`${P.FAIXAS[i].n} TIER PICK`, P.FAIXAS[i].cor];
  return ['EVOLVE TO UNLOCK', 'var(--mut)'];
}
function cartaCol(d) {
  const e = ESPECIES[d], t = P.tem(d), r = prog.reg[d];
  if (!t && !r) { const [h, c] = dica(d); return `<div class="cc falta" data-d="${d}"><img src="hd/home/${d}.webp" loading="lazy" draggable="false"><div class="nm">???</div><div class="nr">#${pad(d)}</div><div class="st" style="color:${c}">${h}</div></div>`; }
  if (!t) return `<div class="cc ev" data-d="${d}" style="--g:${grad(e.tipos[0])}"><img src="hd/home/${d}.webp" loading="lazy" draggable="false"><div class="nm">${e.nome}</div><div class="nr">#${pad(d)}</div><div class="st">EVOLVED</div></div>`;
  const ds = P.descansa(d), rz = P.resumoEvo(d);
  const st = ds ? `<span style="color:#FF7A9A">RESTING · ${mmss(ds)}</span>` : rz.pronto ? `<span style="color:var(--volt)">${rz.txt}</span>` : rz.txt;
  return `<div class="cc ${ds ? 'resta' : ''}" data-d="${d}" style="--g:${grad(e.tipos[0])}"><b class="fav ${P.fav(d) ? 'on' : ''}" data-fav="${d}" title="Favorite">★</b><img src="hd/home/${d}.webp" loading="lazy" draggable="false">
    <div class="nm">${e.nome}</div><div class="nr">#${pad(d)}</div><div class="st">${st}</div>${rz.pct != null ? `<div class="bar"><i style="width:${Math.min(100, rz.pct * 100)}%"></i></div>` : ''}</div>`;
}
let colPos = null;
function colecao() {
  const todos = Object.keys(ESPECIES).map(Number), n = todos.filter(P.tem).length;
  $('metaCorpo').innerHTML = `<div class="cab"><h1>Collection</h1><span class="mut cnt">${n} OWNED · ${Object.keys(prog.reg).length} / ${todos.length} REGISTERED</span>
    <div class="filtros">${[['all', 'ALL'], ['tem', 'OWNED'], ['fav', '★ FAVORITES'], ['falta', 'MISSING']].map(([k, t]) => `<b data-f="${k}" class="${filtro === k ? 'on' : ''}">${t}</b>`).join('')}
    <select id="fTipo"><option value="">ALL TYPES</option>${TIPOS.map(t => `<option ${filtro === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
    <input class="busca" id="cBusca" placeholder="Search Pokémon" value="${busca}" autocomplete="off"></div></div><div class="gradeCol" id="gCol"></div>`;
  const montar = () => {
    const q = busca.trim().toUpperCase();
    const l = todos.filter(d => filtro === 'all' || (filtro === 'tem' ? P.tem(d) : filtro === 'fav' ? P.fav(d) : filtro === 'falta' ? !P.tem(d) : ESPECIES[d].tipos.includes(filtro)))
      .filter(d => !q || (P.tem(d) || prog.reg[d]) && ESPECIES[d].nome.toUpperCase().includes(q) || String(d) === q);
    l.sort((a, b) => (P.tem(b) - P.tem(a)) || (P.fav(b) - P.fav(a)) || a - b);
    // v129 (pedido dele: menus mais leves): monta as primeiras cartas na hora e o resto aos poucos, sem travar a abertura; um só ouvinte de toque para a grade inteira
    const g = $('gCol'), vez = g._vez = (g._vez || 0) + 1;
    g.innerHTML = l.slice(0, 30).map(cartaCol).join('') || `<div class="mut vazio">${filtro === 'fav' ? 'Tap the ★ on a Pokémon to make it a favorite.' : 'Nothing here yet.'}</div>`;
    let k = 30; const mais = n => { if (k >= l.length) return; g.insertAdjacentHTML('beforeend', l.slice(k, k + n).map(cartaCol).join('')); k += n; };
    // v169: só monta o que está perto de aparecer; voltando da ficha, a lista abre onde estava
    g.onscroll = () => { if (g._vez !== vez) return; while (k < l.length && g.scrollHeight - g.scrollTop - g.clientHeight < 900) mais(28); colPos = {f: filtro, q: busca, k, y: g.scrollTop}; };
    if (colPos && colPos.f === filtro && colPos.q === busca && colPos.y) { const y = colPos.y; mais(colPos.k - k); g.scrollTop = y; }
    g.onclick = ev => { const s = ev.target.closest('[data-fav]'); if (s) { ev.stopPropagation(); const on = P.alternarFav(+s.dataset.fav); s.classList.toggle('on', on); if (filtro === 'fav' && !on) montar(); return; }
      const c = ev.target.closest('.cc'); if (!c) return; const d = +c.dataset.d; if (P.tem(d)) abrir('ficha', d); else if (c.classList.contains('falta')) aviso(dica(d)[0]); };
  };
  for (const b of $('metaCorpo').querySelectorAll('[data-f]')) b.onclick = () => { filtro = b.dataset.f; colecao(); };
  $('fTipo').onchange = () => { filtro = $('fTipo').value || 'all'; colecao(); };
  $('cBusca').oninput = () => { busca = $('cBusca').value; montar(); };
  montar();
}

// ---------- FICHA (treino por TP) ----------
const NOME_NAT = i => ['', 'ATK', 'DEF', 'SP.ATK', 'SP.DEF', 'SPEED'][i];
const descNat = n => { const [a, b] = NATUREZAS[n]; return a === b ? 'NEUTRAL' : `+${NOME_NAT(a)} −${NOME_NAT(b)}`; };
function infoGolpe(n) {
  const g = GOLPES[n]; if (!g) return '';
  const ef = g.ef || {}, k = Object.keys(ef)[0];
  return g.cat === 'S' ? (ef.eu ? Object.entries(ef.eu).map(([s, v]) => `${s} +${v}`).join(' ') : k ? k.toUpperCase() : 'STATUS') : `${g.cat === 'P' ? 'PHYSICAL' : 'SPECIAL'} · POWER ${g.pw}`;
}
// v150 (pedido dele): cada golpe explicado na ficha e na troca — como acerta, efeito e recarga
const FORMA_TXT = {proj: 'Projectile', feixe: 'Beam', raio: 'Lightning strike', cone: 'Cone in front', melee: 'Close range', dash: 'Dash into the target', onda: 'Shockwave around you',
  pilares: 'Stone pillars in a line', si: 'Used on itself', barrigada: 'Leaps onto the target', voo: 'Flies up, then dives', cavar: 'Digs, then strikes from below', chute: 'Jump kick',
  sombra: 'Vanishes, then strikes', prende: 'Grabs and holds the target', rola: 'Rolls into the target', furia: 'Rampage'};
const NST = {ATK: 'Attack', DEF: 'Defense', SPA: 'Sp. Atk', SPD: 'Sp. Def', SPE: 'Speed'};
const COND_TXT = {brn: ['Burns the target', 'burn'], par: ['Paralyzes the target', 'paralysis'], psn: ['Poisons the target', 'poison'], slp: ['Puts the target to sleep', 'sleep'],
  frz: ['Freezes the target', 'freeze'], cnf: ['Confuses the target', 'confusion'], fl: ['Makes the target flinch', 'flinch']};
const stTxt = o => Object.entries(o).filter(([s]) => NST[s]).map(([s, v]) => `${NST[s]} ${v > 0 ? '+' : '−'}${Math.abs(v)}`).join(', ');
const euTxt = o => { const up = Object.fromEntries(Object.entries(o).filter(([, v]) => v > 0)), dn = Object.fromEntries(Object.entries(o).filter(([, v]) => v < 0)), r = [];
  if (Object.keys(up).length) r.push(`Raises your ${stTxt(up)}`); if (Object.keys(dn).length) r.push(`Lowers your ${stTxt(dn)}`); return r.join(' · '); };
const chance = v => `${Math.round(v * 100)}% chance`;
function descGolpe(n) {
  let G; try { G = golpeM(n); } catch (e) { return ''; }
  const ef = G.ef || {}, p = [];
  if (FORMA_TXT[G.forma] && !(G.forma === 'si' && G.cat === 'S')) p.push(FORMA_TXT[G.forma]);
  if (G.prio) p.push('Strikes first');
  if (G.crit) p.push('High critical-hit chance');
  if (ef.rebate) p.push(`Guard stance for 1.3 s: ${ef.rebate === 'P' ? 'physical' : 'special'} damage taken goes back doubled`);
  if (ef.transf) p.push('Becomes a copy of the opponent, with its moves and stats; keeps your HP until you switch out');
  if (n === 'Tera Blast') p.push('Takes your Tera Type while Terastallized');
  if (ef.prot) p.push(`Blocks ${/King|Silk Trap|Obstruct/.test(n) ? 'damaging moves' : 'attacks'} for 1 s; a block halves the recharge`);
  if (n === 'Hyperspace Hole') p.push('Goes through and breaks shields');
  if (ef.eu && euTxt(ef.eu)) p.push(euTxt(ef.eu));
  if (ef.eud) { const up = Object.values(ef.eud).some(v => v > 0); p.push((ef.eudp ?? 1) >= 1 ? euTxt(ef.eud) : `${chance(ef.eudp)} to ${up ? 'raise' : 'lower'} your ${stTxt(ef.eud)}`); }
  if (ef.euc) p.push(`${chance(ef.euc.p)} to raise your ${stTxt(ef.euc)}`);
  if (ef.ele) p.push((ef.elep ?? 1) >= 1 ? `Lowers its ${stTxt(ef.ele)}` : `${chance(ef.elep)} to lower its ${stTxt(ef.ele)}`);
  for (const [k, [sempre, nome]] of Object.entries(COND_TXT)) if (ef[k]) p.push(ef[k] >= 1 ? sempre : `${chance(ef[k])} of ${nome}`);
  if (ef.tri) p.push(`${chance(ef.tri)} to burn, freeze or paralyze`);
  if (ef.dr) p.push(`Heals ${Math.round(ef.dr * 100)}% of the damage dealt`);
  if (ef.cur) p.push(ef.dorme ? 'Heals all HP, then sleeps' : `Heals ${Math.round(ef.cur * 100)}% HP`);
  if (ef.rc) p.push(`Recoil: ${Math.round(ef.rc * 100)}% of the damage dealt`);
  if (ef.custo) p.push(`Costs ${Math.round(ef.custo * 100)}% HP`);
  if (ef.arrasta) p.push('Forces the target out');
  if (ef.troca) p.push('You switch out after it');
  if (G.rec) p.push(`Reload ${Math.round(G.rec * 10) / 10} s`);
  return p.filter(Boolean).join(' · ');
}
// v151 (pedido dele): o que cada Mega muda — atributos (antes → depois), tipo e habilidade
const NST6 = ['HP', 'Atk', 'Def', 'Sp. Atk', 'Sp. Def', 'Speed'], capT = t => t.charAt(0) + t.slice(1).toLowerCase();
function megaInfo(k) {
  const m = MEGAS[k], e = m && ESPECIES[m.dex]; if (!e) return '';
  const d = m.st.map((v, i) => v - e.st[i]), tot = d.reduce((a, x) => a + x, 0);
  const sts = m.st.map((v, i) => d[i] ? `<span class="${d[i] > 0 ? 'up' : 'dn'}">${NST6[i]} ${e.st[i]}→${v}</span>` : '').filter(Boolean).join('');
  const tp = m.tipos.join() !== e.tipos.join() ? `<div>Type: ${e.tipos.map(capT).join('/')} → <b>${m.tipos.map(capT).join('/')}</b></div>` : '';
  const hk = HAB_MEGA[m.nome], h = hk && (HABS_NOVAS[hk] || HABS[hk]);
  return `<div class="mgInfo"><div class="mgSt">${sts}<span class="tot">${tot >= 0 ? '+' : ''}${tot} total</span></div>${tp}${h ? `<div>Ability: <b>${h[0]}</b> · ${h[1]}</div>` : ''}</div>`;
}
function contra(tipos) {
  const forte = new Set(), fraco = [], imune = [];
  for (const t of tipos) for (const u of TIPOS) if (efetividade(t, [u]) > 1) forte.add(u);
  for (const u of TIPOS) { const e = efetividade(u, tipos); if (e === 0) imune.push(u); else if (e > 1) fraco.push(u); }
  return {forte: [...forte], fraco, imune};
}
async function ficha(d) {
  const e = ESPECIES[d], p = prog.poke[d]; if (!p) return abrir('col');
  const vez = abaN, A = await carregarAprende(); if (vez !== abaN) return;   // v162: já saiu da ficha enquanto a lista de golpes carregava
  const st = statsL50(e.st, P.build(d)), base = statsL50(e.st), vals = [st.hp, st.atk, st.def, st.spa, st.spd, st.spe], bvs = [base.hp, base.atk, base.def, base.spa, base.spd, base.spe];
  const nv = P.nivel(p.xp), cx = contra(e.tipos), gs = P.golpesDe(d), [na, nb] = NATUREZAS[p.nat], livres = P.spLivres(p);
  const rz = P.resumoEvo(d), ds = P.descansa(d);
  const known = (A.APRENDE[d] || []).filter(n => GOLPES[n]);
  $('metaCorpo').innerHTML = `
  <div class="fEsq" style="--g:${grad(e.tipos[0])}"><b class="fav grande ${P.fav(d) ? 'on' : ''}" id="fFav" title="Favorite">★</b><img src="hd/home/${d}.webp" draggable="false"><div class="fNome">${e.nome}</div><div class="nr">#${pad(d)}</div>
    <div class="tp">${chips(e.tipos)}</div>
    <div class="mut fRes">${p.lutas} battles · ${p.v} wins · ${p.ko} KOs · ${rz.txt.toLowerCase()}</div></div>
  <div class="fMeio">
    <div class="sub">MOVES <span class="mut">· CHANGE ONE FOR ${P.CUSTO.golpe} TP · ${known.length} LEARNABLE</span></div>
    ${gs.map((n, i) => { const g = GOLPES[n] || {}; return `<div class="gl gd" style="--c:${COR_TIPO[g.t] || '#888'}"><div class="glN"><b>${n}</b><em>${descGolpe(n)}</em></div><small>${infoGolpe(n)}</small><span class="trc" data-i="${i}">CHANGE</span></div>`; }).join('')}
    <div class="pn stBox"><div class="sub">STATS AT LV 50</div>
    <div class="stAj"><span><b class="cTp">TRAINING</b> ${p.sp.reduce((a, b) => a + b, 0)} / ${P.SP_TOTAL} points used${livres ? ` · <b>${livres} free</b>` : ''} · new point ${P.CUSTO.sp} TP · max ${P.SP_MAX} per stat</span>
     <span><b class="cMo">IV</b> natural talent, 0 to 31 · +1 costs ${P.CUSTO.iv} TP · lowering is free</span></div>
    <div class="srow scab"><span class="sn"></span><span class="sv">VALUE</span><span class="sb"></span><span class="stCol">TRAINING</span><span class="ivCol">IV</span></div>
    ${P.NOMES_ST.map((n, i) => { const nat = i && na !== nb ? (i === na ? 'up' : i === nb ? 'down' : '') : '', cor = nat;
      return `<div class="srow"><span class="sn ${cor}">${n}${nat === 'up' ? ' ▲' : nat === 'down' ? ' ▼' : ''}</span><span class="sv">${vals[i]}</span><div class="bar sb"><i style="width:${Math.min(100, vals[i] / 2.2)}%;background:${vals[i] >= 140 ? '#2EC973' : vals[i] >= 90 ? '#9BE000' : vals[i] >= 70 ? '#FFB13D' : '#FF5A5A'}"></i></div>
       <span class="stCol"><span class="spb ${p.sp[i] ? '' : 'off'}" data-m="${i}">−</span><span class="spn">${p.sp[i]}<small>/${P.SP_MAX}</small></span><span class="spb ${p.sp[i] >= P.SP_MAX ? 'off' : ''}" data-p="${i}">+</span></span>
       <span class="ivCol"><span class="spb ${p.iv[i] ? '' : 'off'}" data-ivm="${i}">−</span><span class="ivN ${p.iv[i] >= 31 ? 'ok' : ''}">${p.iv[i]}</span><span class="spb ${p.iv[i] >= 31 ? 'off' : ''}" data-ivp="${i}">+</span>${p.iv[i] >= 31 ? '<span class="ivB ok">MAX</span>' : `<span class="ivB" data-iv="${i}">MAX · ${P.custoIvMax(d, i)} TP</span>`}</span></div>`; }).join('')}
    <div class="natl">NATURE <b>${p.nat}</b> <span class="mut">${descNat(p.nat)}</span><span class="trc" id="bNat">CHANGE · ${P.CUSTO.nat} TP</span></div></div>
  </div>
  <div class="fDir"><div class="pn">
    <div class="sub">STRONG AGAINST</div><div class="tp">${chips(cx.forte) || '<span class="mut">—</span>'}</div>
    <div class="sub">WEAK AGAINST</div><div class="tp">${chips(cx.fraco) || '<span class="mut">—</span>'}</div>
    ${cx.imune.length ? `<div class="sub">IMMUNE TO</div><div class="tp">${chips(cx.imune)}</div>` : ''}
    <div class="sub">HELD ITEM</div>${itemFicha(d)}${p.segEvo && P.OBJ_EVO[p.segEvo] ? `<div class="mut" style="font-size:13px;margin-top:6px">Also holding ${P.OBJ_EVO[p.segEvo].nome}, for evolution</div>` : ''}
    <div class="sub">ABILITY${P.habsDe(d).length > 1 ? ` <span class="trc" id="bHab">CHANGE · ${P.CUSTO.hab} TP</span>` : ''}</div><div class="hab">${(A.HABS[P.habDe(d)] || [nomeHab(P.habDe(d))])[0]}</div><div class="mut" style="font-size:14px">${(A.HABS[P.habDe(d)] || [])[1] || ''}</div>
    <div class="sub">SPECIAL POWER</div><div class="trChips espE" style="margin:0 0 8px"><div class="trChip ${P.gmaxDe(d) ? '' : 'on'}" data-e="0">Terastal</div><div class="trChip ${P.gmaxDe(d) ? 'on' : ''}" data-e="1">Gigantamax</div></div>${P.gmaxDe(d) ? '<div class="mut" style="font-size:14px">Fill the bar in battle to grow giant for 15 seconds: +50% HP, +25% damage, cannot be knocked back</div>' : ''}
    <div class="sub">TERA TYPE <span class="trc" id="bTera">CHANGE · ${P.CUSTO.tera} TP</span></div><div class="tp">${chips([P.teraDe(d)])}</div><div class="mut" style="font-size:14px">${P.itemDe(d) && P.SEGURA[P.itemDe(d)] && P.SEGURA[P.itemDe(d)].mega === d ? 'Holding its Mega Stone: it Mega Evolves instead' : P.gmaxDe(d) ? 'Not in use while Gigantamax is chosen' : 'Fill the bar in battle to Terastallize'}</div></div>
    <div class="pn tpbox"><div class="sub">TRAINING POINTS</div><div class="tpg"><i></i>${prog.tp} TP</div>
     <div class="mut">Win battles (+${P.TP_LUTA.v}), finish missions and climb ranks to earn more. Spend them on stat points, IVs, nature and moves.</div></div>
    ${ds ? `<div class="btn vid" id="bCura">Resting ${mmss(ds)} · heal ${P.MOEDAS_CURA}</div>` : `<div class="btn volt" id="bUsar">Use in Arena</div>`}
    ${P.temEvo(d) ? `<div class="btn ${rz.pronto ? 'volt' : 'vid'}" id="bEvo">Evolution${rz.pronto ? ' · ready' : ''}</div>` : ''}
  </div>`;
  const C = $('metaCorpo'), de = () => abrir('ficha', d);
  $('fFav').onclick = () => { const on = P.alternarFav(d); $('fFav').classList.toggle('on', on); aviso(on ? 'ADDED TO FAVORITES' : 'REMOVED FROM FAVORITES', on); };
  for (const b of C.querySelectorAll('[data-p]')) b.onclick = () => { const r = P.spMais(d, +b.dataset.p); if (r) aviso(r); de(); };
  for (const b of C.querySelectorAll('[data-m]')) b.onclick = () => { P.spMenos(d, +b.dataset.m); de(); };
  for (const b of C.querySelectorAll('[data-ivp]')) b.onclick = () => { const r = P.ivMais(d, +b.dataset.ivp); if (r) aviso(r); de(); };
  for (const b of C.querySelectorAll('[data-ivm]')) b.onclick = () => { P.ivMenos(d, +b.dataset.ivm); de(); };
  for (const b of C.querySelectorAll('[data-iv]')) b.onclick = () => { if (p.iv[+b.dataset.iv] >= 31) return; confirmar(`Max ${P.NOMES_ST[+b.dataset.iv]} IV to 31 for ${P.custoIvMax(d, +b.dataset.iv)} TP?`, () => { const r = P.ivMax(d, +b.dataset.iv); if (r) aviso(r); else aviso('IV MAXED', 1); de(); }); };
  for (const b of C.querySelectorAll('.gl .trc')) b.onclick = () => escolherGolpe(d, +b.dataset.i, known);
  $('bNat').onclick = () => escolherNat(d);
  if ($('bHab')) $('bHab').onclick = () => escolherHab(d, A);
  for (const b of $('metaCorpo').querySelectorAll('.espE .trChip')) b.onclick = () => { P.usarGmax(d, b.dataset.e === '1'); refazer('ficha', d); };
  $('bTera').onclick = () => escolherTera(d);
  $('bItem').onclick = () => escolherItem(d);
  if ($('bUsar')) $('bUsar').onclick = () => J.irArena(d);
  if ($('bCura')) $('bCura').onclick = () => { const r = P.curar(d); if (r) aviso(r); else aviso('HEALED', 1); de(); };
  if ($('bEvo')) $('bEvo').onclick = () => arvoreEvo(d);
}
function modal(html, ligacoes, fixo) {
  const m = $('modalMeta'); const solto = html.includes('pvL');   // v184: o miolo rola e o Close fica embaixo (sticky com zoom sai do lugar no Safari e cobria o Confirm)
  m.innerHTML = `<div class="glass cx ${solto ? '' : 'cxR'}">${solto ? html : `<div class="rola">${html}</div>`}<div class="btn vid fechar">Close</div></div>`; m.classList.add('on'); m.classList.toggle('fixo', !!fixo);
  m.querySelector('.fechar').onclick = () => m.classList.remove('on'); m.onclick = ev => { if (ev.target === m && !fixo) m.classList.remove('on'); };
  ligacoes(m); return () => m.classList.remove('on', 'fixo');
}
// ---------- v99: árvore de evolução da família ----------
const icoEvo = k => k === 'cabo' ? '<em class="icoCabo"></em>' : `<img class="icoEvo" src="hd/it/evo/${k}.webp" alt="">`;
function linhaReq(d, r, minha) {
  const ps = P.partesEvo(d, r), ls = ps.map(x => `<div class="rq ${minha && x.ok ? 'ok' : ''}">${x.k === 'p' || x.k === 'i' ? icoEvo(r[x.k]) : x.k === 't' ? icoEvo('cabo') : ''}<span>${x.txt}</span>${minha && x.meta ? `<b>${x.cur}/${x.meta}</b>` : ''}${minha && x.ok ? '<i>✓</i>' : ''}</div>`);
  if (r.ou) { const b = Math.min(prog.batalhas[d] || 0, r.ou); ls.push(`<div class="rq ou ${minha && b >= r.ou ? 'ok' : ''}"><span>or battle ${r.ou} times</span>${minha ? `<b>${b}/${r.ou}</b>` : ''}</div>`); }
  if (r.bonus && ESPECIES[r.bonus]) ls.push(`<div class="rq ou"><span>${ESPECIES[r.bonus].nome} joins too</span></div>`);
  return ls.join('');
}
function noEvo(x, d, seta) {
  const e = ESPECIES[x], eu = x === +d, dono = P.tem(x) && !eu, minha = seta && seta.de === +d;
  let acao = '';
  if (minha) {
    const c = {alvo: x, r: seta.r}, est = P.estadoEvo(d, c), ps = P.partesEvo(d, seta.r);
    if (est === 'pronto' || est === 'ou') acao = `<div class="btn volt mini" data-ev="${x}">Evolve</div>`;
    else if (est === 'compra') { const cp = ps.filter(q => !q.ok).map(q => q.compra); acao = `<div class="btn volt mini" data-cp="${x}">${cp.map(q => q.nome).join(' + ')} · ${cp.reduce((a, q) => a + q.m, 0)}</div>`; }
    else { const g = ps.find(q => q.compra && q.compra.seg); if (g) acao = `<div class="btn vid mini" data-dar="${x}|${g.compra.k}">Give ${g.compra.nome} · ${g.compra.m}</div>`; }
    if (dono) acao = '';
  }
  return `<div class="nEvo ${eu ? 'eu' : ''} ${minha ? 'minha' : ''}" style="--g:${grad(e.tipos[0])}"><img src="hd/home/${x}.webp" alt=""><div class="nm">${e.nome}</div>
    ${eu ? '<div class="tag">THIS ONE</div>' : dono ? '<div class="tag dono">OWNED</div>' : ''}${seta ? `<div class="rqs">${linhaReq(d, seta.r, minha)}</div>` : ''}${acao}</div>`;
}
function arvoreEvo(d) {
  const F = P.familia(d), setaDe = x => F.setas.find(s => s.alvo === x);
  const html = `<div class="h tit">Evolution</div><div class="mut" style="margin-bottom:12px">Each card shows how to get there. Stones and the Link Cable are bought here.</div>
   <div class="arv">${F.est.map((col, i) => `${i ? '<div class="arvSeta"></div>' : ''}<div class="arvCol ${col.length > 4 ? 'duas' : ''}">${col.map(x => noEvo(x, d, setaDe(x))).join('')}</div>`).join('')}</div>`;
  const f = modal(html, m => {
    for (const b of m.querySelectorAll('[data-ev]')) b.onclick = () => { f(); prog.fila.push({t: 'evo', d, alvo: +b.dataset.ev}); P.salvar(); seguirFila(); };
    for (const b of m.querySelectorAll('[data-cp]')) b.onclick = () => { const a = +b.dataset.cp; confirmar(`${b.textContent.replace(/ · (\d+)$/, ' for $1 coins')} on ${ESPECIES[d].nome}?`, () => { const r = P.comprarEvo(d, a); if (r) return aviso(r); prog.fila.push({t: 'evo', d, alvo: a}); P.salvar(); seguirFila(); }); };
    for (const b of m.querySelectorAll('[data-dar]')) b.onclick = () => { const [a, k] = b.dataset.dar.split('|'); confirmar(`Give ${P.OBJ_EVO[k].nome} to ${ESPECIES[d].nome} for ${P.OBJ_EVO[k].m} coins?`, () => { const r = P.darObjEvo(d, k); if (r) aviso(r); else aviso(`${P.OBJ_EVO[k].nome.toUpperCase()} GIVEN · WIN BATTLES HOLDING IT`, 1); abrir('ficha', d); arvoreEvo(d); }); };
  });
}
function confirmar(txt, sim) { const f = modal(`<div class="h tit">${txt}</div><div class="btn volt" id="mSim">Confirm</div>`, m => { m.querySelector('#mSim').onclick = () => { f(); sim(); }; }); }
function escolherGolpe(d, i, known) {
  const gs = P.golpesDe(d), l = known.filter(n => !gs.includes(n));
  l.sort((a, b) => (GOLPES[b].cat !== 'S') - (GOLPES[a].cat !== 'S') || (GOLPES[b].pw || 0) - (GOLPES[a].pw || 0));
  const f = modal(`<div class="h tit">Replace ${gs[i]} · ${P.CUSTO.golpe} TP</div><div class="mut" style="margin-bottom:12px">You have ${prog.tp} TP</div>
   <div class="pvG"><canvas width="1200" height="440"></canvas><div class="pvN"></div></div>
   <div class="listaG pvL">${l.map(n => `<div class="gl mini gl3" data-n="${n}" style="--c:${COR_TIPO[GOLPES[n].t]}"><b>${n}</b><small>${GOLPES[n].t} · ${infoGolpe(n)}</small><em>${descGolpe(n)}</em></div>`).join('') || '<div class="mut">No other moves.</div>'}</div><div class="btn volt desl" id="pvOk">Choose a move</div>`,
   m => { const cv = m.querySelector('.pvG canvas'), ok = m.querySelector('#pvOk'); let sel = null;
     const ver = n => { m.querySelector('.pvN').innerHTML = `<b style="--c:${COR_TIPO[GOLPES[n].t]}">${n}</b>`; J.previaGolpe && Promise.resolve(J.previaGolpe(d, n, cv)).catch(e => console.warn('previa', e)); }; ver(gs[i]);
     for (const g of m.querySelectorAll('[data-n]')) g.onclick = () => { sel = g.dataset.n; for (const x of m.querySelectorAll('[data-n]')) x.classList.toggle('on', x === g); ok.classList.remove('desl'); ok.textContent = `Learn ${sel} · ${P.CUSTO.golpe} TP`; ver(sel); };
     ok.onclick = () => { if (!sel) return; const r = P.trocarGolpe(d, i, sel); f(); if (r) aviso(r); else aviso('MOVE LEARNED', 1); abrir('ficha', d); };
     const obs = new MutationObserver(() => { if (m.classList.contains('on') && m.contains(cv)) return; obs.disconnect(); if (!document.querySelector('.pvG')?.isConnected || !m.classList.contains('on')) J.previaGolpe && J.previaGolpe(); }); obs.observe(m, {attributes: true, attributeFilter: ['class'], childList: true}); });
}
const imgIt = k => `<img class="itIco" src="hd/it/${P.SEGURA[k].img}.webp" alt="">`;
function itemFicha(d) {
  const k = P.itemDe(d);
  return `<div class="itF" id="bItem">${k ? `${imgIt(k)}<div><b>${P.SEGURA[k].nome}</b><small>${P.SEGURA[k].txt}</small>${megaInfo(k)}</div>` : `<div><b>None</b><small>${Object.keys(prog.segura).length ? 'Tap to give an item' : 'Buy held items in the Shop'}</small></div>`}<span class="trc">CHANGE</span></div>`;
}
function escolherItem(d) {
  const meus = Object.keys(P.SEGURA).filter(k => P.temSegura(k) && (!P.SEGURA[k].mega || P.SEGURA[k].mega === +d)), at = P.itemDe(d);
  const f = modal(`<div class="h tit">Held item · ${ESPECIES[d].nome}</div><div class="mut" style="margin-bottom:12px">Items you own can be held by any Pokémon (a Mega Stone only by its own Pokémon). Get more in the Shop.</div>
   <div class="listaIt"><div class="itL ${!at ? 'on' : ''}" data-k=""><b>No item</b></div>${meus.map(k => `<div class="itL ${k === at ? 'on' : ''}" data-k="${k}">${imgIt(k)}<div><b>${P.SEGURA[k].nome}</b><small>${P.SEGURA[k].txt}</small>${megaInfo(k)}</div></div>`).join('')}</div>`,
   m => { for (const g of m.querySelectorAll('[data-k]')) g.onclick = () => { P.equipar(d, g.dataset.k); f(); aviso(g.dataset.k ? `${P.SEGURA[g.dataset.k].nome.toUpperCase()} EQUIPPED` : 'ITEM REMOVED', 1); abrir('ficha', d); }; });
}
function escolherHab(d, A) {
  const at = P.habDe(d);
  const f = modal(`<div class="h tit">Change ability · ${P.CUSTO.hab} TP</div><div class="listaN">${P.habsDe(d).map(k => `<div class="nt ${k === at ? 'on' : ''}" data-h="${k}"><b>${(A.HABS[k] || [nomeHab(k)])[0]}</b><small>${(A.HABS[k] || [])[1] || ''}</small></div>`).join('')}</div>`,
   m => { for (const g of m.querySelectorAll('[data-h]')) g.onclick = () => { if (g.dataset.h === at) return; const r = P.trocarHab(d, g.dataset.h); f(); if (r) aviso(r); else aviso('ABILITY CHANGED', 1); abrir('ficha', d); }; });
}
// v164: tipo Tera (18 tipos)
function escolherTera(d) {
  const at = P.teraDe(d), nat = ESPECIES[d].tipos;
  const f = modal(`<div class="h tit">Change Tera Type · ${P.CUSTO.tera} TP</div><div class="mut" style="margin-bottom:12px">When it Terastallizes, it becomes only this type. A type it already has makes those moves hit twice as hard instead of 1.5×.</div><div class="gTera">${Object.keys(COR_TIPO).map(t => `<div class="tT ${t === at ? 'on' : ''}" data-t="${t}" style="--c:${COR_TIPO[t]}">${t}${nat.includes(t) ? '<i>2×</i>' : ''}</div>`).join('')}</div>`,
   m => { for (const g of m.querySelectorAll('[data-t]')) g.onclick = () => { if (g.dataset.t === at) return; const r = P.trocarTera(d, g.dataset.t); f(); if (r) aviso(r); else aviso('TERA TYPE CHANGED', 1); abrir('ficha', d); }; });
}
function escolherNat(d) {
  const p = prog.poke[d];
  const f = modal(`<div class="h tit">Change nature · ${P.CUSTO.nat} TP</div><div class="listaN">${Object.keys(NATUREZAS).map(n => `<div class="nt ${n === p.nat ? 'on' : ''}" data-n="${n}"><b>${n}</b><small>${descNat(n)}</small></div>`).join('')}</div>`,
   m => { for (const g of m.querySelectorAll('[data-n]')) g.onclick = () => { if (g.dataset.n === p.nat) return; const r = P.trocarNat(d, g.dataset.n); f(); if (r) aviso(r); else aviso('NATURE CHANGED', 1); abrir('ficha', d); }; });
}

// ---------- SALA DE TREINO ----------
const ALVOS = [202, 143, 95];
let treinoSel = null, alvoSel = 202;
function treino(d) {
  const gm = $('metaCorpo').querySelector('.gradeMini'), y = gm ? gm.scrollTop : 0; if (d) treinoSel = d; const ds = P.donos(); if (!ds.includes(treinoSel)) treinoSel = ds[0];
  $('metaCorpo').innerHTML = `<div class="cab"><h1>Training</h1></div>
   <div class="gradeMini">${ds.map(x => `<div class="mn ${x === treinoSel ? 'on' : ''}" data-d="${x}" style="--g:${grad(ESPECIES[x].tipos[0])}"><img src="hd/home/${x}.webp" loading="lazy"><b>${ESPECIES[x].nome}</b></div>`).join('')}</div>
   <div class="glass barraTreino"><span class="h btT">Target</span>${ALVOS.filter(a => ESPECIES[a]).map(a => `<div class="alvo ${a === alvoSel ? 'on' : ''}" data-a="${a}"><img src="hd/home/${a}.webp"><b>${ESPECIES[a].nome}</b></div>`).join('')}
    <div class="mut btG">${ESPECIES[treinoSel].nome} · ${P.golpesDe(treinoSel).join(' · ')}</div><div class="btn volt" id="bTr">Start training</div></div>`;
  for (const c of $('metaCorpo').querySelectorAll('[data-d]')) c.onclick = () => treino(+c.dataset.d);
  for (const c of $('metaCorpo').querySelectorAll('[data-a]')) c.onclick = () => { alvoSel = +c.dataset.a; treino(); };
  $('metaCorpo').querySelector('.gradeMini').scrollTop = y;
  $('bTr').onclick = () => J.iniciar([treinoSel], [alvoSel], {treino: true});
}

// ---------- CENTRO POKÉMON ----------
function centro() {
  const r = P.donos().filter(P.descansa).sort((a, b) => P.descansa(a) - P.descansa(b));
  $('metaCorpo').innerHTML = `<div class="cab"><h1>Poké Center</h1><span class="mut cnt">HEAL NOW · ${P.MOEDAS_CURA} COINS</span>
    ${r.length > 1 ? `<div class="btn vid mini" id="bTudo">Heal all · ${P.MOEDAS_CURA * r.length}</div>` : ''}</div>
   <div class="listaCentro">${r.map(d => { const u = prog.poke[d].ult || {}; return `<div class="glass cent" data-d="${d}"><img src="hd/home/${d}.webp"><div class="ci">
     <div class="h nm">${ESPECIES[d].nome}</div><div class="tempo" data-t="${d}">${mmss(P.descansa(d))}</div><div class="mut">UNTIL READY</div>
     <div class="ult"><span><b>${u.t != null ? mmss(u.t * 1000) : '—'}</b>IN COMBAT</span><span><b>${u.dano ?? '—'}</b>DAMAGE</span><span><b>${u.por || '—'}</b>KNOCKED OUT BY</span></div>
     <div class="btn vid mini" data-c="${d}">Heal · ${P.MOEDAS_CURA}</div></div></div>`; }).join('') || `<div class="vazio glass ctOk"><img src="hd/home/113.webp" alt="" draggable="false"><div class="h">Everyone is ready to fight</div><div class="mut">Pokémon that faint in battle come here to rest.</div><div class="btn volt" id="ctVai">Go to the Arena</div></div>`}</div>`;
  if ($('ctVai')) $('ctVai').onclick = () => J.irArena();
  for (const b of $('metaCorpo').querySelectorAll('[data-c]')) b.onclick = () => { const e = P.curar(+b.dataset.c); if (e) aviso(e); else aviso('HEALED', 1); abrir('centro'); };
  if ($('bTudo')) $('bTudo').onclick = () => { if (prog.moedas < P.MOEDAS_CURA * r.length) return aviso('NOT ENOUGH COINS'); for (const d of r) P.curar(d); aviso('ALL HEALED', 1); abrir('centro'); };
  relogio = setInterval(() => { let fim = false; for (const t of document.querySelectorAll('[data-t]')) { const ms = P.descansa(+t.dataset.t); if (!ms) fim = true; t.textContent = mmss(ms); } if (fim) abrir('centro'); }, 1000);
}

// ---------- ESCOLHA INICIAL (conta nova): 6 Pokémon, primeiras formas, sem lendários ----------
let iniSel = [], iniTipo = '', iniBusca = '';
function topoInicio() { return `<div class="logo">POKE<b>VERSUS</b></div><div style="flex:1"></div>${chipConta()}`; }
function inicio() {
  const pool = P.poolInicial(), N = P.N_INICIAIS;
  iniSel = iniSel.filter(d => pool.includes(d));
  $('metaCorpo').innerHTML = `<div class="cab"><h1>Pick your first ${N}</h1>
    <div class="filtros"><select id="iTipo"><option value="">ALL TYPES</option>${TIPOS.map(t => `<option ${iniTipo === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
    <input class="busca" id="iBusca" placeholder="Search Pokémon" value="${esc(iniBusca)}" autocomplete="off"></div></div>
   <div class="gradeCol ini" id="gIni"></div>
   <div class="barraIni glass"><div class="cntIni"><b id="iCnt">0</b> / ${N}</div><div class="slIni" id="iSl"></div>
    <div class="btn vid mini" id="iAleat">Random team</div><div class="btn volt" id="iOk">Start</div></div>`;
  const marcar = () => {
    $('iCnt').textContent = iniSel.length;
    $('iSl').innerHTML = iniSel.map(d => `<img src="hd/home/${d}.webp" data-x="${d}" title="${ESPECIES[d].nome}">`).join('');
    for (const i of $('iSl').querySelectorAll('[data-x]')) i.onclick = () => { iniSel = iniSel.filter(d => d !== +i.dataset.x); marcar(); };
    for (const c of $('gIni').querySelectorAll('.cc')) c.classList.toggle('sel', iniSel.includes(+c.dataset.d));
    $('iOk').classList.toggle('desl', iniSel.length !== N);
  };
  const montar = () => {
    const q = iniBusca.trim().toUpperCase();
    const l = pool.filter(d => (!iniTipo || ESPECIES[d].tipos.includes(iniTipo)) && (!q || ESPECIES[d].nome.toUpperCase().includes(q) || String(d) === q));
    $('gIni').innerHTML = l.map(d => { const e = ESPECIES[d]; return `<div class="cc" data-d="${d}" style="--g:${grad(e.tipos[0])}"><img src="hd/home/${d}.webp" loading="lazy" draggable="false">
      <div class="nm">${e.nome}</div><div class="nr">#${pad(d)}</div><div class="tp">${chips(e.tipos)}</div></div>`; }).join('') || '<div class="mut vazio">No Pokémon found.</div>';
    $('gIni').onclick = ev => { const c = ev.target.closest('.cc'); if (!c) return;
      const d = +c.dataset.d; if (iniSel.includes(d)) iniSel = iniSel.filter(x => x !== d); else if (iniSel.length >= N) return aviso(`ALREADY ${N} PICKED`); else iniSel.push(d); marcar(); };
    marcar();
  };
  $('iTipo').onchange = () => { iniTipo = $('iTipo').value; montar(); };
  $('iBusca').oninput = () => { iniBusca = $('iBusca').value; montar(); };
  $('iAleat').onclick = () => { if (iniSel.length >= N) iniSel = [];   // v157: com o time cheio, sorteia os 6 de novo
    const resto = pool.filter(d => !iniSel.includes(d)); while (iniSel.length < N && resto.length) iniSel.push(resto.splice(Math.floor(Math.random() * resto.length), 1)[0]); marcar(); };
  $('iOk').onclick = () => { if (iniSel.length !== N) return aviso(`PICK ${N - iniSel.length} MORE`);
    confirmar(`Start with these ${N} Pokémon?`, () => { const r = P.escolherIniciais(iniSel); if (r) return aviso(r); iniSel = []; aviso('YOUR TEAM IS READY', 1); J.irArena(); }); };
  montar();
}

// ---------- LOJA ----------
function loja() {
  const l = P.lojaHoje();
  // v157 (pedido dele 15/12): o que já foi comprado some da loja; Pokémon que ele já teve (evoluiu e saiu da coleção) pode voltar, com a marca de capturado
  const todas = Object.entries(P.SEGURA).filter(([, it]) => it.mega), pedras = todas.filter(([k, it]) => P.tem(it.mega) && !P.temSegura(k)), pedrasFora = todas.filter(([k, it]) => !P.tem(it.mega) && !P.temSegura(k)).length;
  const ofs = l.of.filter(d => !l.vendido.includes(d) && !P.tem(d)), itens = Object.entries(P.SEGURA).filter(([k, it]) => !it.mega && !P.temSegura(k));
  $('metaCorpo').innerHTML = `<div class="cab"><h1>Shop</h1><span class="mut cnt">${ofs.length} POKÉMON TODAY</span><div class="btn vid mini" id="bRenova" style="margin-left:auto"><span class="mo"></span>${P.MOEDAS_RENOVA} · New offers</div></div>
   <div class="ofertas">${ofs.map(d => { const e = ESPECIES[d], cap = prog.reg && prog.reg[d]; return `<div class="of" style="--g:${grad(e.tipos[0])}">${cap ? '<i class="jaCap" title="Caught before"></i>' : ''}<img src="hd/home/${d}.webp"><div class="nm h">${e.nome}</div><div class="tp">${chips(e.tipos)}</div>
     <div class="btn volt" data-b="${d}"><span class="mo"></span>${P.preco(d).toLocaleString('en')}</div></div>`; }).join('') || '<div class="mut vazio">You bought every offer today. Tap New offers for more.</div>'}</div>
   <div class="sub" style="margin:22px 0 10px">HELD ITEMS <span class="mut">· BUY ONCE, ANY POKÉMON CAN HOLD IT</span></div>
   <div class="segura">${itens.map(([k, it]) => `<div class="glass sg" data-s="${k}">${imgIt(k)}<div class="sgT"><b>${it.nome}</b><small>${it.txt}</small></div><div class="btn volt mini"><span class="mo"></span>${it.m.toLocaleString('en')}</div></div>`).join('') || '<div class="mut">You own every held item.</div>'}</div>
   <div class="sub" style="margin:22px 0 10px">MEGA STONES <span class="mut">· ONLY FOR POKÉMON YOU OWN · ${pedrasFora} MORE UNLOCK WITH NEW POKÉMON</span></div>
   <div class="segura">${pedras.map(([k, it]) => `<div class="glass sg" data-s="${k}">${imgIt(k)}<div class="sgT"><b>${it.nome}</b><small>${it.txt}</small>${megaInfo(k)}</div><div class="btn volt mini"><span class="mo"></span>${it.m.toLocaleString('en')}</div></div>`).join('') || `<div class="mut">${pedrasFora ? 'Catch or buy a Pokémon that can Mega Evolve to see its stone here.' : 'You own every Mega Stone.'}</div>`}</div>
   <div class="sub" style="margin:22px 0 10px">SUPPLIES</div>
   <div class="itens">${Object.entries(P.ITENS).map(([k, it]) => `<div class="glass it"><div class="h">${it.nome}</div><div class="mut">${it.txt}</div><div class="btn vid mini" data-i="${k}"><span class="mo"></span>${it.m}</div></div>`).join('')}</div>`;
  $('bRenova').onclick = () => confirmar(`New offers for ${P.MOEDAS_RENOVA} coins?`, () => { const r = P.renovarLoja(); if (r) aviso(r); abrir('loja'); });
  for (const b of $('metaCorpo').querySelectorAll('[data-b]')) b.onclick = () => { const d = +b.dataset.b; confirmar(`Buy ${ESPECIES[d].nome} for ${P.preco(d)} coins?`, () => { const r = P.comprar(d); if (r) aviso(r); else aviso(`${ESPECIES[d].nome.toUpperCase()} JOINED YOUR TEAM`, 1); abrir('loja'); }); };
  for (const b of $('metaCorpo').querySelectorAll('[data-s]')) b.onclick = () => { const k = b.dataset.s, it = P.SEGURA[k]; if (P.temSegura(k)) return;
    confirmar(`Buy ${it.nome} for ${it.m} coins?`, () => { const r = P.comprarSegura(k); if (r) aviso(r); else aviso(`${it.nome.toUpperCase()} · GIVE IT IN A POKÉMON'S PAGE`, 1); abrir('loja'); }); };
  for (const b of $('metaCorpo').querySelectorAll('[data-i]')) b.onclick = () => {
    const k = b.dataset.i;
    if (k === 'tp1' || k === 'tp2') { const it = P.ITENS[k]; return confirmar(`Buy ${it.nome} for ${it.m} coins?`, () => { const r = P.usarItem(k); if (r) aviso(r); else aviso(it.txt.toUpperCase(), 1); abrir('loja'); }); }
    const l2 = P.donos().filter(d => P.caminhos(d).some(c => c.r.b || c.r.ou));
    const f = modal(`<div class="h tit">Give a Rare Candy to…</div><div class="gradeMini">${l2.map(x => `<div class="mn" data-d="${x}" style="--g:${grad(ESPECIES[x].tipos[0])}"><img src="hd/home/${x}.webp"><b>${ESPECIES[x].nome}</b></div>`).join('') || '<div class="mut">No Pokémon that can evolve.</div>'}</div>`,
      m => { for (const c of m.querySelectorAll('[data-d]')) c.onclick = () => { const r = P.usarItem('doce', +c.dataset.d); f(); if (r) aviso(r); else aviso('+1 BATTLE', 1); if (prog.fila.length) seguirFila(); else abrir('loja'); }; });
  };
}

// ---------- MISSÕES, CAPTURA E FAIXAS ----------
function missoes() {
  const ms = P.missoesHoje(), cap = P.capturaHoje(), fx = P.faixaDe(prog.pontos), prox = P.FAIXAS[fx.i + 1];
  const cd = cap.dex && ESPECIES[cap.dex];
  $('metaCorpo').innerHTML = `<div class="cab"><h1>Missions</h1></div>
   <div class="colM"><div class="sub">TODAY</div>${ms.map(m => `<div class="glass ms"><div style="flex:1"><div class="h">${m.txt}</div><div class="bar"><i style="width:${m.n / m.alvo * 100}%"></i></div>
     <div class="mut">${Math.min(m.n, m.alvo).toLocaleString('en')} / ${m.alvo.toLocaleString('en')} · <span class="mo"></span>${m.m} · ${m.tp} TP</div></div>
     <div class="btn ${m.pego ? 'vid desl' : m.n >= m.alvo ? 'volt' : 'vid desl'} mini" data-m="${m.id}">${m.pego ? 'Claimed' : 'Claim'}</div></div>`).join('')}
    <div class="sub" style="margin-top:22px">LEGENDARY SHARDS</div><div class="glass rk frag"><div style="display:flex;align-items:center;gap:14px"><div class="h" style="font-size:34px;color:var(--gold)">${Math.min(prog.frag, P.FRAG_META)} / ${P.FRAG_META}</div>
     ${prog.frag >= P.FRAG_META && P.opcoesLendario().length ? '<div class="btn volt mini" id="bFrag" style="margin-left:auto">Choose a legendary</div>' : ''}</div>
     <div class="bar" style="margin:8px 0 6px"><i style="width:${Math.min(100, prog.frag / P.FRAG_META * 100)}%;background:linear-gradient(90deg,#F2A900,#FFE9A0)"></i></div>
     <div class="mut">1 shard per mission claimed · 2 per capture challenge won. ${P.FRAG_META} shards = pick 1 of 3 legendaries.</div></div>
    <div class="sub" style="margin-top:22px">RANK</div><div class="glass rk"><div class="h rkN" style="--c:${fx.cor}">${fx.n}</div><div class="mut">${prog.pontos.toLocaleString('en')} PTS${prox ? ` · ${prox.min - prog.pontos} TO ${prox.n}` : ' · TOP RANK'}</div>
     <div class="faixas">${P.FAIXAS.map((f, i) => `<span style="--c:${f.cor}" class="${i <= fx.i ? 'on' : ''}">${f.n}<small>${f.min}</small></span>`).join('')}</div>
     <div class="mut" style="margin-top:8px">Reaching a new rank lets you choose 1 of 3 Pokémon.</div>
     ${(() => { const tp = P.temporada(); if (tp) { P.salvar(); setTimeout(() => aviso(`SEASON ${tp.mes} ENDED · ${tp.faixa} · +${tp.moedas} COINS`, true), 300); } const fxm = P.FAIXAS[Math.min(P.FAIXAS.length - 1, (prog.temp && prog.temp.max) | 0)], u = prog.tempUlt;   // v126: temporada mensal
       return `<div class="glass" style="margin-top:12px;padding:12px 14px;border-radius:14px;display:flex;align-items:center;gap:12px;flex-wrap:wrap"><div class="mut" style="font-weight:700;letter-spacing:.06em">SEASON ENDS IN ${P.diasTemporada()} DAY${P.diasTemporada() > 1 ? 'S' : ''}</div>
         <div class="mut" style="margin-left:auto">BEST RANK THIS MONTH <b class="rkP" style="--c:${fxm.cor}">${fxm.n}</b> · PRIZE <span class="mo"></span>${P.PREMIO_TEMP[P.FAIXAS.indexOf(fxm)]}</div>
         ${u ? `<div class="mut" style="width:100%;font-size:12px">LAST SEASON (${u.mes}): ${u.faixa} · +${u.moedas} COINS</div>` : ''}</div>`; })()}
     ${(() => { const r = P.resumoArena(20); return r.n ? `<div style="display:flex;align-items:center;gap:12px;margin-top:12px"><div class="mut">ARENA · LAST ${r.n}: <b style="color:var(--voltT)">${r.v}W</b> <b style="color:var(--coral)">${r.d}L</b>${r.e ? ` ${r.e}D` : ''} · ${Math.round(r.v / r.n * 100)}%</div><div class="btn vid mini" id="bLog" style="margin-left:auto">Copy log</div></div>` : ''; })()}</div>
</div>
   <div class="capt glass">${P.raidAberto() && !P.raidSemana().pego && P.raidSemana().dex ? raidHtml(true) : ''}${cd ? `<div class="sub" style="color:var(--coral)">CAPTURE CHALLENGE · TODAY</div><img src="hd/home/${cap.dex}.webp" class="${cap.pego ? '' : 'sil'}">
     <div class="h nm">${cap.pego ? cd.nome : '???'}</div><div class="tp">${chips(cd.tipos)}</div>
     <div class="mut">${cap.pego ? 'Caught! A new challenge comes tomorrow.' : `A wild boss with ${P.CHEFE_HP}× HP. Beat it 1v1 to catch it.`}</div>
     ${cap.pego ? '' : `<div class="btn volt" id="bCap">Fight with ${ESPECIES[capLutador()].nome}</div><div class="mut" style="font-size:12px">Uses the first Pokémon of your Arena team</div>`}` : '<div class="mut">No challenge today.</div>'}
     ${P.raidAberto() && !P.raidSemana().pego && P.raidSemana().dex ? '' : raidHtml()}</div>`;
  for (const b of $('metaCorpo').querySelectorAll('[data-m]')) b.onclick = () => { const it = P.pegarMissao(b.dataset.m); aviso(it ? `ALL DONE · NEW HELD ITEM: ${P.SEGURA[it].nome.toUpperCase()}` : 'REWARD CLAIMED', 1); abrir('missoes'); };
  if ($('bRaid')) $('bRaid').onclick = () => { const d = capLutador(), x = P.raidSemana(); if (P.descansa(d)) return aviso(`${ESPECIES[d].nome.toUpperCase()} IS RESTING`);
    if (!P.usarTentativaRaid()) return aviso('NO TRIES LEFT'); J.iniciar([d], [x.dex], {chefe: x.dex, raid: true}); };
  if ($('bFrag')) $('bFrag').onclick = () => { const op = P.opcoesLendario();
    const f = modal(`<div class="h tit">Choose a legendary</div><div class="mut" style="margin:-4px 0 14px">${P.FRAG_META} shards</div><div class="gradeMini lendOp">${op.map(d => `<div class="mn" data-l="${d}" style="--g:${grad(ESPECIES[d].tipos[0])}"><img src="hd/home/${d}.webp"><b>${ESPECIES[d].nome}</b></div>`).join('')}</div>`, m => {
      for (const b of m.querySelectorAll('[data-l]')) b.onclick = () => confirmar(`Take ${ESPECIES[b.dataset.l].nome}?`, () => { const r = P.trocarFragmentos(b.dataset.l); if (r) return aviso(r); f(); aviso(`${ESPECIES[b.dataset.l].nome.toUpperCase()} JOINED YOUR TEAM`, 1); abrir('missoes'); });
    }); };
  if ($('bLog')) $('bLog').onclick = () => { const txt = JSON.stringify({v: 1, pontos: prog.pontos, hist: prog.hist || []});   // v124: para mandar o histórico da Arena
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => aviso('ARENA LOG COPIED'), () => aviso('COULD NOT COPY')); };
  if ($('bCap')) $('bCap').onclick = () => { const d = capLutador(); if (P.descansa(d)) return aviso(`${ESPECIES[d].nome.toUpperCase()} IS RESTING`); J.iniciar([d], [cap.dex], {chefe: cap.dex}); };
}
function raidHtml(topo) {
  const x = P.raidSemana(), d = x.dex && ESPECIES[x.dex], ab = P.raidAberto(), resta = P.RAID_TENTATIVAS - x.tent;
  if (!d) return '<div class="raid"><div class="sub" style="color:var(--gold)">LEGENDARY RAID</div><div class="mut">You caught every legendary!</div></div>';
  const corpo = x.pego ? '<div class="mut">Caught! A new legendary comes next week.</div>'
    : !ab ? '<div class="mut">Opens Saturday and Sunday · 3 tries</div>'
    : resta <= 0 ? '<div class="mut">No tries left · a new raid comes next weekend</div>'
    : `<div class="mut">A legendary boss with ${P.RAID_HP}× HP. Beat it 1v1 to catch it.</div><div class="btn volt" id="bRaid">Fight with ${ESPECIES[capLutador()].nome} · ${resta}/${P.RAID_TENTATIVAS}</div>`;
  return `<div class="raid${topo ? ' topo' : ''}"><div class="sub" style="color:var(--gold)">LEGENDARY RAID · THIS WEEKEND</div><img src="hd/home/${x.dex}.webp" class="${x.pego || ab ? '' : 'sil'}">
   <div class="h nm">${x.pego || ab ? d.nome : '???'}</div><div class="tp">${chips(d.tipos)}</div>${corpo}</div>`;
}
function capLutador() { const tm = JSON.parse(localStorage.getItem(P.K_TIME) || '[]').filter(P.tem); const l = tm.length ? tm : P.donos(); return l.find(d => !P.descansa(d)) || l[0]; }

// ---------- fila depois da luta: prêmio de faixa e evoluções ----------
export function seguirFila() {
  clearInterval(relogio);
  const x = prog.fila.shift(); P.salvar();
  if (!x) return J.irArena();
  if (x.t === 'faixa') return premio(x.i, x.item);
  if (x.t === 'evo' && P.prontoEvo(x.d, x.alvo)) return evolucao(x.d, x.alvo ?? P.caminhos(x.d).find(c => P.prontoEvo(x.d, c.alvo)).alvo);
  seguirFila();
}
function premio(i, item) {
  const f = P.FAIXAS[i]; let pool = P.poolFaixa(i).filter(d => !P.tem(d)); const op = [];
  while (op.length < 3 && pool.length) op.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  if (!op.length) { prog.tp += 100; P.salvar(); aviso(item ? `+100 TP · ${P.SEGURA[item].nome.toUpperCase()}` : '+100 TP', 1); return seguirFila(); }
  const s = $('evo'); s.innerHTML = `<div class="bg" style="background-image:url(fundos/estadio.jpg);filter:blur(5px) brightness(.45)"></div>
   <div class="prem"><div class="mut h" style="font-size:22px">NEW RANK REACHED</div><h1 style="color:${f.cor};font-size:96px">${f.n}</h1>${item && P.SEGURA[item] ? `<div class="itGanho" style="justify-content:center;margin:0 0 18px">${imgIt(item)}BONUS HELD ITEM · ${P.SEGURA[item].nome.toUpperCase()}</div>` : ''}<div class="h" style="font-size:30px;margin-bottom:28px">Choose 1 Pokémon</div>
   <div class="ofertas">${op.map(d => `<div class="of pk" data-d="${d}" style="--g:${grad(ESPECIES[d].tipos[0])}"><img src="hd/home/${d}.webp"><div class="nm h">${ESPECIES[d].nome}</div><div class="tp">${chips(ESPECIES[d].tipos)}</div></div>`).join('')}</div></div>`;
  telaEvo();
  for (const c of s.querySelectorAll('[data-d]')) c.onclick = () => { P.ganhar(+c.dataset.d); P.salvar(); aviso(`${ESPECIES[+c.dataset.d].nome.toUpperCase()} JOINED YOUR TEAM`, 1); seguirFila(); };
}
function evolucao(d, t) {
  const e = ESPECIES[d], n = ESPECIES[t], s = $('evo');
  s.innerHTML = `<div class="bg" style="background-image:url(fundos/evolucao.jpg)"></div><div class="veu" style="background:radial-gradient(circle at 50% 45%,transparent 20%,rgba(4,6,12,.7))"></div>
   <div class="evoPalco"><img id="eA" src="hd/home/${d}.webp"><img id="eB" src="hd/home/${t}.webp"><div class="brilho"></div></div>
   <div class="evoTxt glass" id="eTxt"><span class="h">What? ${e.nome} is evolving!</span><div class="btn vid mini" id="eParar">Stop</div></div>`;
  telaEvo(); s.classList.add('anda'); s.classList.remove('feito');
  const fim = setTimeout(() => {
    P.evoluir(d, t); s.classList.remove('anda'); s.classList.add('feito');
    $('eTxt').innerHTML = `<div style="text-align:center"><div class="h" style="font-size:42px;color:var(--volt)">Congratulations!</div><div style="font-size:22px;margin:6px 0 18px">Your ${e.nome} evolved into <b>${n.nome}</b>!</div><div class="btn volt" id="eOk">Continue</div></div>`;
    $('eOk').onclick = seguirFila;
  }, 4200);
  $('eParar').onclick = () => { clearTimeout(fim); prog.poke[d].semEvo = true; P.salvar(); s.classList.remove('anda'); aviso(`${e.nome.toUpperCase()} DID NOT EVOLVE`); setTimeout(seguirFila, 900); };
}
function telaEvo() { LV.passo('evolucao ou premio'); for (const s of document.querySelectorAll('.tela')) s.classList.toggle('on', s.id === 'evo'); }
// teste local da troca: duas abas em 127.0.0.1 com ?livre&conta=a&troca=host&sala=X e ?livre&conta=b&troca=guest&sala=X
{ const q = new URLSearchParams(location.search), pp = q.get('troca');
  if (location.hostname === '127.0.0.1' && q.has('livre') && (pp === 'host' || pp === 'guest'))
    setTimeout(() => abrirTroca({papel: pp, canal: RD.canalLocal(q.get('sala') || 'x', pp), rival: {nick: pp === 'host' ? 'GUEST' : 'HOST'}}), 1500); }

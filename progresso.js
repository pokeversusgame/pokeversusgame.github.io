// Alvorada Arena — progresso do jogador (só neste aparelho, localStorage).
// v192 (pedido dele 28/12): sem EV, IV, natureza, itens e pontos de treino. Cada Pokémon tem força e habilidade fixas; Mega, Gigantamax ou Tera
// é só escolher na ficha; evolui em 2 batalhas ou com moedas. Coleção, faixas, missões, loja, captura e raide continuam.
import {ESPECIES, MEGAS, GOLPES, COR_TIPO} from './dados.js';
import {NATUREZAS} from './motor.js';
import {EVOS, OBJ_EVO, CABO} from './evolucoes.js';
import {HAB_FIXA} from './habil_fixa.js';
import {ROUPAS, roupaValida, LIGA, LIGA_REVANCHE, TITULOS, corValida, tituloValido, poseValida} from './treinadores.js';
export {EVOS, OBJ_EVO, CABO};

// 12/12: cada conta tem o próprio save ('local' = jogando sem conta). O save antigo 'alvoradaArena.v1' fica intocado como cópia.
export const CONTA = globalThis.DC_CONTA || 'local';
export const SAVE = 'dawnclash.save.' + CONTA, K_TIME = 'dawnclash.time.' + CONTA;
export const prog = Object.assign({moedas: 500, pontos: 1000, batalhas: {}, vitorias: 0, derrotas: 0}, JSON.parse(localStorage.getItem(SAVE) || '{}'));
// v162: vitórias e derrotas ficaram sem contar da v137 à v161. O que dá para recuperar é o histórico da Arena (últimas 80 lutas), uma vez só.
// nl = total de lutas, só sobe: é o que decide qual save vale quando o celular e o PC jogaram separados.
if (prog.nl == null) { const h = (prog.hist || []).filter(x => x.d > 1797247500000);
  prog.vitorias = (prog.vitorias | 0) + h.filter(x => x.r > 0).length; prog.derrotas = (prog.derrotas | 0) + h.filter(x => x.r < 0).length;
  prog.nl = Math.max(prog.vitorias + prog.derrotas, prog.hist ? prog.hist.length : 0); for (const d in prog.poke || {}) (prog.reg ??= {})[d] = 1; }
const ouvintes = [];
export const aoSalvar = f => ouvintes.push(f);
export const salvar = () => { prog.salvoEm = Date.now(); try { localStorage.setItem(SAVE, JSON.stringify(prog)); } catch (e) { console.warn('salvar', e); } for (const f of ouvintes) try { f(prog); } catch (e) { console.warn('salvar', e); } };   // v187: sem espaço no aparelho o jogo não para no fim da luta

// ---------- regras (números provisórios) ----------
export const SP_MAX = 32, SP_TOTAL = 66;                       // força fixa: até 32 num atributo, 66 no total (1 ponto = 8 EVs)
export const EVO_LUTAS = 2, PREMIO_EXTRA = {m: 150, f: 1};     // v192: batalhas para evoluir; prêmio que entrou no lugar dos itens
export const MOEDAS_CURA = 30, DESCANSO_MS = 15 * 60e3, CHEFE_HP = 2.2, RAID_HP = 3, RAID_TENTATIVAS = 3, FRAG_META = 10;
export const NOMES_ST = ['HP', 'ATK', 'DEF', 'SP.ATK', 'SP.DEF', 'SPEED'];
export const N_INICIAIS = 6;   // v157 (pedido dele 15/12): 6 iniciais, com sorteio
// lendários e míticos (PokeAPI is_legendary/is_mythical) + Ultra Beasts + Paradoxo: fora da escolha inicial
export const LENDARIOS = new Set([144,145,146,150,151,243,244,245,249,250,251,377,378,379,380,381,382,383,384,385,386,480,481,482,483,484,485,486,487,488,489,490,491,492,493,494,638,639,640,641,642,643,644,645,646,647,648,649,716,717,718,719,720,721,772,785,786,787,788,789,792,800,801,802,807,808,888,889,890,891,894,895,896,897,898,905,1004,1007,1015,1016,1017,1024,1025,1001,1002,1003,1008,1014,791,
  793,794,795,796,797,798,799,803,804,805,806, 984,985,986,987,988,989,990,991,992,993,994,995,1005,1006,1009,1010,1020,1021,1022,1023]);

export const FAIXAS = [
  {n: 'BRONZE', min: 0, cor: '#D08A52'}, {n: 'SILVER', min: 1100, cor: '#C8D2E0'}, {n: 'GOLD', min: 1250, cor: '#FFC83D'},
  {n: 'PLATINUM', min: 1450, cor: '#7FE3D6'}, {n: 'DIAMOND', min: 1700, cor: '#8AB8FF'}, {n: 'MASTER', min: 2000, cor: '#D27AFF'}];
export function faixaDe(p) { let i = 0; FAIXAS.forEach((f, k) => { if (p >= f.min) i = k; }); return {...FAIXAS[i], i}; }

// ---------- dados derivados das espécies ----------
const alvoEvo = new Set(Object.values(ESPECIES).filter(e => e.evo).map(e => e.evo[0]));
for (const L of Object.values(EVOS)) for (const [a] of L) alvoEvo.add(a);   // v99: todos os ramos (Vaporeon etc. não são primeira forma)
const bst = d => ESPECIES[d].st.reduce((a, b) => a + b, 0);
function bstFinal(d) { let x = +d, n = 0; while (ESPECIES[x] && ESPECIES[x].evo && ESPECIES[ESPECIES[x].evo[0]] && n++ < 4) x = ESPECIES[x].evo[0]; return bst(x); }
export const BST = bst;
// conjunto de espécies que cada faixa sorteia (só primeiras formas; lendários no Mestre)
const poolCache = {};
export function poolFaixa(i) {
  return poolCache[i] || (poolCache[i] = Object.keys(ESPECIES).map(Number).filter(d => !alvoEvo.has(d)).filter(d => {
    const b = bst(d), evo = !!ESPECIES[d].evo, fin = bstFinal(d);
    if (i <= 1) return evo && b <= 330;
    if (i === 2) return (evo && b > 330 && b <= 420 && fin < 600) || (!evo && b <= 470);
    if (i === 3) return (!evo && b > 470 && b <= 540) || (evo && fin >= 600);
    if (i === 4) return !evo && b > 540 && b < 580;
    return !evo && b >= 580;
  }));
}

// ---------- criação e migração ----------
const sorteio = n => Math.floor(Math.random() * n);
// iv, sp e nat ficam no save só para as versões antigas e a troca entre amigos lerem; a luta usa forca(d)
export function novoPoke() { return {iv: [31, 31, 31, 31, 31, 31], sp: [0, 0, 0, 0, 0, 0], spComprados: 0, nat: 'Hardy', golpes: null, xp: 0, v: 0, ko: 0, lutas: 0}; }
export function ganhar(d) { d = +d; if (!ESPECIES[d]) return; if (!prog.poke[d]) prog.poke[d] = novoPoke(); prog.reg[d] = 1; if (prog.batalhas[d] == null) prog.batalhas[d] = 0; }
if (!prog.poke) { prog.poke = {}; prog.reg = {}; prog.escolher = true; prog.faixaPaga = faixaDe(prog.pontos).i; }   // conta nova: escolhe os 6

// ---------- escolha inicial: 6 Pokémon, só primeiras formas, nenhum lendário ----------
// formas evoluídas por caminho alternativo (Espeon, Slowking…) que os dados do jogo não marcam como evolução (PokeAPI evolves_from_species)
const EVOLUIDOS = new Set([107,134,135,136,182,186,196,197,199,237,268,292,368,414,470,471,475,478,521,593,617,733,792,842,863,867,879,900,902,903,904,930,937,980,1000,1011]);
export const poolInicial = () => Object.keys(ESPECIES).map(Number).filter(d => !alvoEvo.has(d) && !EVOLUIDOS.has(d) && !LENDARIOS.has(d)).sort((a, b) => a - b);
export function escolherIniciais(lista) {
  const ok = new Set(poolInicial()), l = [...new Set(lista.map(Number))].filter(d => ok.has(d));
  if (l.length !== N_INICIAIS) return `PICK ${N_INICIAIS} POKÉMON`;
  for (const d of l) ganhar(d); delete prog.escolher; localStorage.setItem(K_TIME, JSON.stringify([l[0]])); prog.online = {n: 3, time: l.slice(0, 3), times: {1: l.slice(0, 1), 3: l.slice(0, 3), 6: l.slice(0, 6)}}; salvar(); return null;
}
prog.liga ??= {venc: []}; if (!Array.isArray(prog.liga.venc)) prog.liga.venc = []; prog.liga.venc = prog.liga.venc.filter((id, i, l) => LIGA.some(x => x.id === id) && l.indexOf(id) === i);   // v137 liga
// v140 amigos (pedido dele 14/12): a lista fica no save (vai para a nuvem com ele); cada amigo = {uid, h} (h = nome de treinador)
const UID_OK = /^[A-Za-z0-9]{10,40}$/, H_OK = /^[a-z0-9_]{3,14}$/;
if (!Array.isArray(prog.amigos)) prog.amigos = [];
prog.amigos = prog.amigos.filter((a, i, l) => a && UID_OK.test(a.uid) && H_OK.test(a.h) && l.findIndex(b => b && b.uid === a.uid) === i).slice(0, 50).map(a => ({uid: a.uid, h: a.h}));
// v143 time do online separado do da Arena (pedido dele 14/12: escolher o time e o formato na própria tela online); vai no save, então segue para a nuvem
if (!prog.online || typeof prog.online !== 'object') { const t = JSON.parse(localStorage.getItem(K_TIME) || '[]').map(Number).filter(d => prog.poke && prog.poke[d]);   // começa igual ao online antigo: o time da Arena completado até 3
  prog.online = {n: 3, time: [...t, ...Object.keys(prog.poke || {}).map(Number).filter(d => !t.includes(d))].slice(0, 3)}; }
if (![1, 3, 6].includes(prog.online.n)) prog.online.n = 3;
const limpaOn = l => (Array.isArray(l) ? l : []).map(Number).filter((d, i, l2) => ESPECIES[d] && l2.indexOf(d) === i);
prog.online.time = limpaOn(prog.online.time).slice(0, 6);
// v144 (pedido dele 14/12): cada formato guarda o próprio time; ir de 6V6 para 3V3 e voltar não perde os 3 últimos
if (!prog.online.times || typeof prog.online.times !== 'object') prog.online.times = {};
for (const k of [1, 3, 6]) prog.online.times[k] = limpaOn(prog.online.times[k] || prog.online.time).slice(0, k);
for (const k of Object.keys(prog.online.times)) if (![1, 3, 6].includes(+k)) delete prog.online.times[k];
prog.ocultoOnline = prog.ocultoOnline === true;   // v146 (decisão dele 14/12): cada um pode esconder dos outros que está online
prog.treinador ??= {roupa: 'm0', comprados: []}; if (!roupaValida(prog.treinador.roupa)) prog.treinador.roupa = 'm0'; if (!Array.isArray(prog.treinador.comprados)) prog.treinador.comprados = [];
prog.treinador.cor = corValida(prog.treinador.cor) ? (prog.treinador.cor || null) : null; if (!tituloValido(prog.treinador.titulo)) prog.treinador.titulo = 'trainer'; if (!poseValida(prog.treinador.pose)) prog.treinador.pose = 'pulo';   // v138 editor
prog.fav ??= {}; prog.tp ??= 0; prog.reg ??= {}; prog.fila ??= []; prog.faixaPaga ??= 0; prog.missoes ??= null; prog.captura ??= null; prog.raid ??= null; prog.segura ??= {}; prog.frag ??= 0; prog.fragUsados ??= 0; prog.loja ??= null;
// ---------- v192: devolução do que saiu do jogo (uma vez só, com cópia do save antigo antes) ----------
const PRECO_ANTIGO = {leftovers: 300, lifeorb: 350, choiceband: 350, choicespecs: 350, choicescarf: 350, focussash: 250, sitrus: 200, assaultvest: 300, rockyhelmet: 250, eviolite: 250, lum: 200, expertbelt: 300};
if (!prog.v192) {
  const temAlgo = Object.keys(prog.poke).length > 0; let itens = 0, tp = Math.max(0, prog.tp | 0), evo = 0;
  if (temAlgo) try { localStorage.setItem('dawnclash.antes192.' + CONTA, JSON.stringify(prog)); } catch (e) { console.warn('copia', e); }
  for (const k in prog.segura) if (prog.segura[k]) itens += MEGAS[k] ? (MEGAS[k].lend ? 500 : 250) : PRECO_ANTIGO[k] || 150;
  for (const d in prog.poke) { const p = prog.poke[d], pedra = p.item && MEGAS[p.item] && MEGAS[p.item].dex === +d && prog.segura[p.item];
    tp += Math.max(0, p.spComprados | 0); if (p.segEvo && OBJ_EVO[p.segEvo]) evo += OBJ_EVO[p.segEvo].m;
    p.esp = pedra ? p.item : p.gmax ? 'gmax' : 'tera'; delete p.semEvo; }
  const m = temAlgo ? Math.round(itens + tp * .5 + evo) : 0; prog.moedas += m;
  prog.v192 = {d: Date.now(), itens, tp, evo, m}; if (m) prog.aviso192 = m;
}
salvar();

export const tem = d => !!prog.poke[d];
export const donos = () => Object.keys(prog.poke).map(Number);

// ---------- força, habilidade e especial (v192) ----------
// força de um Pokémon bem treinado, igual para todos os aparelhos: ataque principal, velocidade, vida e a melhor defesa
export function forca(d) { const st = ESPECIES[d].st, sp = [10, 0, 0, 0, 0, 18]; sp[st[1] >= st[3] ? 1 : 3] = SP_MAX; sp[st[2] >= st[4] ? 2 : 4] = 6; return {iv: [31, 31, 31, 31, 31, 31], ev: sp.map(s => Math.min(252, s * 8)), nat: 'Hardy'}; }
export const megasDe = d => Object.keys(MEGAS).filter(k => MEGAS[k].dex === +d);
export const nomeMega = k => { const n = MEGAS[k].nome, f = / ([XYZ])$/.exec(n); return (n.startsWith('Primal') ? 'Primal' : 'Mega') + (f ? ' ' + f[1] : ''); };
// opções do especial: [chave, nome]; a Mega usa a chave da tabela MEGAS
export const especiais = d => [...megasDe(d).sort().map(k => [k, nomeMega(k)]), ['gmax', 'Gigantamax'], ['tera', 'Tera']];
export function espDe(d) { const p = prog.poke[d], e = p && p.esp; return e === 'gmax' || e === 'tera' || e && MEGAS[e] && MEGAS[e].dex === +d ? e : megasDe(d).sort()[0] || 'tera'; }
export function usarEsp(d, k) { const p = prog.poke[d]; if (!p || !especiais(d).some(x => x[0] === k)) return; p.esp = k; salvar(); }
export const teraDe = d => { const p = prog.poke[d]; return p && COR_TIPO[p.tera] ? p.tera : ESPECIES[d].tipos[0]; };
export function trocarTera(d, t) { const p = prog.poke[d]; if (!p || !COR_TIPO[t]) return; p.tera = t; p.esp = 'tera'; salvar(); }
export const habDe = d => HAB_FIXA[d] || null;
export function build(d) { const p = prog.poke[d]; if (!p) return null; const k = espDe(d); return {...forca(d), golpes: p.golpes || undefined, item: MEGAS[k] ? k : null, tera: teraDe(d), ...(k === 'gmax' ? {gmax: true} : {})}; }
export const golpesDe = d => (prog.poke[d] && prog.poke[d].golpes) || ESPECIES[d].golpes;
export function trocarGolpe(d, i, nome) {
  const p = prog.poke[d], gs = [...golpesDe(d)]; if (gs.includes(nome)) return 'ALREADY KNOWN';
  gs[i] = nome; p.golpes = gs; salvar(); return null;
}

// rivais: sem itens nem natureza (v192); a dificuldade vem do nível, da força e da inteligência de cada faixa
// v121 (pedido dele: "com somente 1 pokémon forte estou conseguindo derrotar 6"): rival da Arena mais forte — nível 54 a 64 pela faixa,
// 66 pontos de atributo como um time treinado (ataque principal, velocidade e vida), IVs altos e quase sempre com objeto
export const IA_FAIXA = [.1, .25, .4, .5, .7, .9];   // v162: quanto mais alta a faixa, melhor o rival desvia, ataca e escolhe o golpe (.5 = como era)
export const NIVEL_RIVAL = [52, 54, 56, 58, 60, 62];   // v157 (pedido dele: levemente mais fáceis): antes 54 a 64
export function buildRival(d, chefe) {
  const i = faixaDe(prog.pontos).i, e = d && ESPECIES[d], sp = [0, 0, 0, 0, 0, 0];
  if (chefe || !e) { for (let k = 0; k < i * 10; k++) { const j = sorteio(6); if (sp[j] < SP_MAX) sp[j]++; } }   // chefe/raide/captura: como antes
  else { const at = e.st[1] >= e.st[3] ? 1 : 3, def = e.st[2] >= e.st[4] ? 2 : 4; sp[at] = SP_MAX; sp[5] = 18; sp[0] = 10; sp[def] = 6; }
  const ps = d ? megasDe(d) : [], item = ps.length && i >= 1 && Math.random() < .6 ? ps[sorteio(ps.length)] : null;   /* v150: X ou Y */
  if (chefe || !e) return {iv: Array.from({length: 6}, () => 12 + sorteio(20)), ev: sp.map(s => Math.min(252, s * 8)), nat: 'Hardy', item};
  return {iv: Array.from({length: 6}, () => 20 + sorteio(12)), ev: sp.map(s => Math.min(252, s * 8)), nat: 'Hardy', item, lv: NIVEL_RIVAL[i], ia: IA_FAIXA[i], ...(!item && Math.random() < .3 ? {gmax: true} : {})};
}
// v121: rivais da Arena do mesmo porte do seu Pokémon mais forte (antes vinha qualquer espécie, até Caterpie e Magikarp)
export function poolRival(meu, fora) {
  const ref = Math.max(...meu.map(bst)), leg = meu.some(d => LENDARIOS.has(d)) || ref >= 600, todos = Object.keys(ESPECIES).map(Number).filter(d => !fora.includes(d));
  for (const [lo, hi] of [[-40, 50], [-70, 80], [-110, 120]]) { const p = todos.filter(d => { const b = bst(d); return b >= ref + lo && b <= ref + hi && (leg || !LENDARIOS.has(d)); }); if (p.length >= 12) return p; }
  return todos;
}

// ---------- nível de Arena (só exibição; a luta segue no nível 50) ----------
export function nivel(xp) { let lv = 1, r = xp || 0, prec = 120; while (r >= prec && lv < 100) { r -= prec; lv++; prec = 120 + lv * 20; } return {lv, r, prec}; }

// ---------- Centro Pokémon ----------
export const descansa = () => 0;   // v157 (pedido dele 15/12): sem descanso no Centro Pokémon; quem desmaia luta de novo na hora (saves antigos com 'resta' ficam livres)
export function curar(d) { if (!descansa(d)) return null; if (prog.moedas < MOEDAS_CURA) return 'NOT ENOUGH COINS'; prog.moedas -= MOEDAS_CURA; prog.poke[d].resta = 0; salvar(); return null; }

// ---------- evolução ----------
// v192 (pedido dele): 2 batalhas (ganhando ou perdendo, no banco também) ou moedas na hora. Sem pedra, troca, objeto, horário ou arena.
// se você já tem a forma evoluída, a evolução não é oferecida (não sobrescreve o Pokémon que você já tem)
// caminhos de d: [{alvo, bonus}] só com espécies que existem no jogo
export const caminhos = d => (EVOS[d] || []).filter(([a], i, l) => ESPECIES[a] && l.findIndex(x => x[0] === a) === i).map(([alvo, r]) => ({alvo, bonus: r.bonus}));
export const temEvo = d => caminhos(d).length > 0;
export const custoEvo = alvo => bst(alvo) >= 580 ? 200 : 100;
export const lutasEvo = d => Math.min(EVO_LUTAS, prog.batalhas[d] || 0);
export const caminhosLivres = d => tem(d) ? caminhos(d).filter(c => !tem(c.alvo)) : [];
export const NOME_ARENA = {stadium: 'The Stadium', quarry: 'The Quarry', caldera: 'The Caldera', tidepool: 'Tidepool', glacier: 'The Glacier', swamp: 'The Swamp', powerplant: 'Power Plant', gym: 'The Gym', desert: 'The Desert', ruins: 'Haunted Ruins', sky: 'Sky Platform', forest: 'The Forest', meadow: 'Flower Meadow', crystal: 'Crystal Cave', moon: 'Moon Crater', ship: 'Shipwreck Cove'};
export const prontoEvo = (d, alvo) => caminhosLivres(d).some(c => (alvo == null || c.alvo === +alvo) && (lutasEvo(d) >= EVO_LUTAS || prog.poke[d].pago === c.alvo));
export function resumoEvo(d) {
  if (!temEvo(d)) return {txt: 'FINAL FORM', pct: null};
  if (!caminhosLivres(d).length) return {txt: 'EVOLUTION ALREADY OWNED', pct: null};
  if (prontoEvo(d)) return {txt: 'READY TO EVOLVE', pct: 1, pronto: true};
  const f = EVO_LUTAS - lutasEvo(d); return {txt: `EVOLVES IN ${f} BATTLE${f > 1 ? 'S' : ''}`, pct: lutasEvo(d) / EVO_LUTAS};
}
// paga para evoluir na hora; se já está pronto, não cobra
export function comprarEvo(d, alvo) {
  if (!caminhosLivres(d).some(c => c.alvo === +alvo)) return 'NO SUCH EVOLUTION'; if (prontoEvo(d, alvo)) return null;
  const m = custoEvo(alvo); if (prog.moedas < m) return 'NOT ENOUGH COINS'; prog.moedas -= m; prog.poke[d].pago = +alvo; salvar(); return null;
}

// 13/12 v102 (pedido dele): favoritos. A estrela acompanha a evolução.
export const fav = d => !!prog.fav[d];
export function alternarFav(d) { d = +d; if (!tem(d)) return false; if (prog.fav[d]) delete prog.fav[d]; else prog.fav[d] = 1; salvar(); return !!prog.fav[d]; }
export function evoluir(d, alvo) {
  d = +d;
  const cs = caminhos(d), c = cs.find(c => c.alvo === +alvo) || cs[0], t = c.alvo, p = prog.poke[d];
  if (tem(t)) return t;
  delete p.pago; if (MEGAS[p.esp]) delete p.esp; prog.poke[t] = p; delete prog.poke[d]; if (prog.fav[d]) { delete prog.fav[d]; prog.fav[t] = 1; }
  if (c.bonus && ESPECIES[c.bonus] && !tem(c.bonus)) ganhar(c.bonus);   // Nincada: Shedinja vem junto
  prog.batalhas[d] = 0; prog.reg[t] = 1; prog.batalhas[t] = prog.batalhas[t] || 0;
  const tm = JSON.parse(localStorage.getItem(K_TIME) || '[]'); localStorage.setItem(K_TIME, JSON.stringify(tm.map(x => x === d ? t : x)));
  const muda = l => Array.isArray(l) && l.forEach((x, i) => { if (x === d) l[i] = t; }); muda(prog.online.time); for (const k in prog.online.times) muda(prog.online.times[k]);
  if (prog.torre && prog.torre.run) for (const x of prog.torre.run.time) if (x.d === d) x.d = t;   // v192: evoluir no meio da subida não encerra a Torre
  salvar(); return t;
}

// ---------- dia (missões, loja e captura mudam à meia-noite) ----------
export const hoje = () => new Date().toLocaleDateString('en-CA');
function semente(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }

export const MISSOES = [
  {id: 'v2', txt: 'Win 2 battles', alvo: 2, k: 'v', m: 150}, {id: 'g40', txt: 'Use 40 moves', alvo: 40, k: 'g', m: 80},
  {id: 'd2k', txt: 'Deal 2,000 damage', alvo: 2000, k: 'd', m: 100}, {id: 'ko3', txt: 'Knock out 3 Pokémon', alvo: 3, k: 'ko', m: 120},
  {id: 't1', txt: 'Play a 3V3 or 6V6 battle', alvo: 1, k: 't', m: 100}, {id: 'l3', txt: 'Play 3 battles', alvo: 3, k: 'l', m: 90},
  {id: 'fl', txt: 'Win without fainting', alvo: 1, k: 'fl', m: 140}, {id: 'cp', txt: 'Win a capture challenge', alvo: 1, k: 'cp', m: 150}];
export function missoesHoje() {
  if (!prog.missoes || prog.missoes.dia !== hoje()) {
    const r = semente('m' + hoje()), l = [...MISSOES]; const it = [];
    while (it.length < 3) it.push({id: l.splice(Math.floor(r() * l.length), 1)[0].id, n: 0, pego: false});
    prog.missoes = {dia: hoje(), it}; salvar();
  }
  return prog.missoes.it.map(x => ({...MISSOES.find(m => m.id === x.id), ...x}));
}
export function pegarMissao(id) { const x = prog.missoes.it.find(m => m.id === id), m = MISSOES.find(m => m.id === id); if (!x || x.pego || x.n < m.alvo) return; x.pego = true; prog.moedas += m.m; prog.frag += 1; const tudo = prog.missoes.it.every(y => y.pego); if (tudo) premioExtra(); salvar(); return tudo; }
// v192: entrou no lugar do item sorteado (3 missões do dia, raide, faixa nova e andar de chefe da Torre)
export function premioExtra() { prog.moedas += PREMIO_EXTRA.m; prog.frag += PREMIO_EXTRA.f; return true; }

// ---------- lendários (12/12, decisão dele): chefe semanal, fragmentos e desafio diário no Diamante+ ----------
export const lendariosJogo = () => [...LENDARIOS].filter(d => ESPECIES[d]).sort((a, b) => a - b);
const segunda = () => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.toLocaleDateString('en-CA'); };
export const raidAberto = () => { const g = new Date().getDay(); return g === 6 || g === 0; };   // sábado e domingo
export function raidSemana() {
  const sem = segunda();
  if (!prog.raid || prog.raid.sem !== sem) {
    const r = semente('raid' + sem), pool = lendariosJogo().filter(d => !tem(d));
    prog.raid = {sem, dex: pool.length ? pool[Math.floor(r() * pool.length)] : null, tent: 0, pego: false}; salvar();
  }
  return prog.raid;
}
export function usarTentativaRaid() { const x = raidSemana(); if (!raidAberto() || !x.dex || x.pego || x.tent >= RAID_TENTATIVAS) return false; x.tent++; salvar(); return true; }
export function opcoesLendario() {
  const r = semente('frag' + prog.fragUsados + ':' + (prog.criado || 0)), pool = lendariosJogo().filter(d => !tem(d)), o = [];
  while (o.length < 3 && pool.length) o.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return o;
}
export function trocarFragmentos(d) { d = +d; if (prog.frag < FRAG_META || !opcoesLendario().includes(d)) return 'NOT ENOUGH SHARDS'; prog.frag -= FRAG_META; prog.fragUsados++; ganhar(d); salvar(); return null; }
export function capturaHoje() {
  if (!prog.captura || prog.captura.dia !== hoje()) {
    const r = semente('c' + hoje()), i = Math.min(4, faixaDe(prog.pontos).i + 1);
    let pool = []; for (let k = i; k >= 1 && pool.length < 5; k--) pool = poolFaixa(k).filter(d => !tem(d));
    // 12/12 (decisão dele): Diamante tem 1/3 de chance de o desafio ser um lendário; Mestre, 1/2
    const fi = faixaDe(prog.pontos).i, lend = lendariosJogo().filter(d => !tem(d));
    if (fi >= 4 && lend.length && r() < (fi >= 5 ? .5 : 1 / 3)) pool = lend;
    prog.captura = {dia: hoje(), dex: pool.length ? pool[Math.floor(r() * pool.length)] : null, pego: false}; salvar();
  }
  return prog.captura;
}
export const N_OFERTAS = 8, MOEDAS_RENOVA = 25;
function sortearLoja(giro) {
  const r = semente('l' + hoje() + ':' + giro), cap = capturaHoje().dex, i = faixaDe(prog.pontos).i, of = [];
  const tiers = [Math.max(1, i), Math.max(1, i), Math.min(5, i + 1), Math.min(5, i + 1), Math.min(5, i + 2), 1, 2, 3];   // 2 da sua faixa, 2 da próxima, 1 acima e 3 variados
  for (const k of tiers) { const pool = poolFaixa(k).filter(d => !tem(d) && d !== cap && !of.includes(d)); if (pool.length) of.push(pool[Math.floor(r() * pool.length)]); }
  return of.sort((a, b) => preco(a) - preco(b));
}
export function lojaHoje() {
  if (!prog.loja || prog.loja.dia !== hoje() || !prog.loja.v2) { prog.loja = {dia: hoje(), of: sortearLoja(0), vendido: [], giro: 0, v2: 1}; salvar(); }
  return prog.loja;
}
export function renovarLoja() {
  if (prog.moedas < MOEDAS_RENOVA) return 'NOT ENOUGH COINS'; prog.moedas -= MOEDAS_RENOVA;
  const g = (prog.loja.giro || 0) + 1; prog.loja = {dia: hoje(), of: sortearLoja(g), vendido: [], giro: g, v2: 1}; salvar(); return null;
}
// preço provisório (12/12): comum ≈ 2–4 vitórias, linha forte ≈ 6, lendário ≈ 10 (vitória = 120 moedas)
// 13/12 v96: preços pela metade (ele achou a loja cara): comum ≈ 1 vitória, linha forte ≈ 3, lendário ≈ 5
export const preco = d => { const p = Math.max(100, Math.round((bstFinal(d) - 250) / 10) * 10); return LENDARIOS.has(+d) ? Math.round(p * 1.5 / 10) * 10 : p; };
export function comprar(d) { const l = lojaHoje(); if (!l.of.includes(d) || l.vendido.includes(d) || tem(d)) return 'SOLD OUT'; const p = preco(d); if (prog.moedas < p) return 'NOT ENOUGH COINS'; prog.moedas -= p; l.vendido.push(d); ganhar(d); salvar(); return null; }
// ---------- fim de luta ----------
// r = {venceu, empate, formato, lutadores:[{dex, entrou, hp, kos, golpes, dano, t, koPor}], golpes, dano, kos, chefe}
export function contarOnline(time) { for (const d of time) if (prog.poke[d]) prog.batalhas[d] = (prog.batalhas[d] || 0) + 1; }   // a batalha online também conta para evoluir
// v126: temporada mensal da Arena. Vale a MAIOR faixa alcançada no mês; na virada do mês paga moedas por ela (uma vez) e começa a próxima.
// Os pontos não zeram (decisão: o ranking online é protegido pelo servidor e fica como está).
export const PREMIO_TEMP = [100, 200, 350, 500, 750, 1000];
export const mesAtual = () => hoje().slice(0, 7);
export function temporada() { const m = mesAtual(), fx = faixaDe(prog.pontos).i;
  if (!prog.temp || typeof prog.temp.m !== 'string') { prog.temp = {m, max: fx}; return null; }
  if (prog.temp.m === m || m < prog.temp.m) { prog.temp.max = Math.max(prog.temp.max | 0, fx); return null; }   // relógio para trás não paga de novo
  const i = Math.max(0, Math.min(FAIXAS.length - 1, prog.temp.max | 0)), r = {mes: prog.temp.m, faixa: FAIXAS[i].n, cor: FAIXAS[i].cor, moedas: PREMIO_TEMP[i]};
  prog.moedas += r.moedas; prog.temp = {m, max: fx}; prog.tempUlt = r; return r; }
export function diasTemporada() { const d = new Date(), fim = new Date(d.getFullYear(), d.getMonth() + 1, 1); return Math.max(1, Math.ceil((fim - d) / 864e5)); }
// v124: histórico das lutas da Arena (últimas 80), para medir a dificuldade com lutas de verdade
export function registrarArena(x) { prog.hist ??= []; prog.hist.push({d: Date.now(), ...x}); if (prog.hist.length > 80) prog.hist.splice(0, prog.hist.length - 80); }
export function resumoArena(n = 20) { const h = (prog.hist || []).slice(-n), v = h.filter(x => x.r > 0).length, d = h.filter(x => x.r < 0).length; return {n: h.length, v, d, e: h.length - v - d}; }
export function registrarLuta(r) {
  const ms = prog.missoes && prog.missoes.dia === hoje() ? prog.missoes.it : missoesHoje() && prog.missoes.it, feitas = [];
  const soma = {v: r.venceu ? 1 : 0, g: r.golpes, d: r.dano, ko: r.kos, t: r.formato > 1 ? 1 : 0, l: 1, fl: r.venceu && r.lutadores.every(f => f.hp > 0) ? 1 : 0, cp: r.chefe && r.venceu ? 1 : 0};
  for (const x of ms) { const m = MISSOES.find(m => m.id === x.id), a = x.n; x.n = Math.min(m.alvo, x.n + (soma[m.k] || 0)); if (a < m.alvo && x.n >= m.alvo) feitas.push(m.txt); }
  const xp = {};
  for (const f of r.lutadores) {
    if (!prog.poke[f.dex]) continue; const p = prog.poke[f.dex];
    if (!f.entrou) continue;   // no banco não ganha XP; a batalha para evoluir é contada em jogo.js
    xp[f.dex] = (r.venceu ? 100 : r.empate ? 60 : 40) + f.kos * 30; p.xp += xp[f.dex]; p.lutas++; if (r.venceu) p.v++; p.ko += f.kos;
    p.ult = {t: Math.round(f.t), dano: f.dano, golpes: f.golpes, xp: xp[f.dex], por: f.koPor || null, venceu: r.venceu};
  }
  let pego = null, extra = false; if (r.chefe && r.venceu && !tem(r.chefe)) { ganhar(r.chefe); pego = r.chefe;
    if (r.raid) { if (prog.raid) prog.raid.pego = true; extra = premioExtra(); } else { if (prog.captura) prog.captura.pego = true; prog.frag += 2; } }
  const fx = faixaDe(prog.pontos).i; while (prog.faixaPaga < fx) { prog.faixaPaga++; prog.fila.unshift({t: 'faixa', i: prog.faixaPaga, extra: premioExtra()}); }
  salvar(); return {xp, feitas, pego, extra};
}

// v132 treinador: roupa em uso e roupas de campeão compradas com moedas
export const temRoupa = id => { const r = ROUPAS.find(x => x.id === id); return !!r && (r.liga ? prog.liga.venc.includes(r.liga) : !r.preco || prog.treinador.comprados.includes(id)); };
// v137 LIGA: degrau i abre quando o anterior foi vencido; vencer pela 1ª vez paga as moedas do líder e libera a roupa dele (o campeão libera a roupa do Blue)
export const AMIGOS_MAX = 50;
export const ehAmigo = uid => prog.amigos.some(a => a.uid === uid);
export function addAmigo(uid, h) { if (!UID_OK.test(uid) || !H_OK.test(h)) return 'INVALID'; if (ehAmigo(uid)) return 'ALREADY YOUR FRIEND';
  if (prog.amigos.length >= AMIGOS_MAX) return 'FRIEND LIST IS FULL'; prog.amigos.push({uid, h}); salvar(); return null; }
export function tirarAmigo(uid) { prog.amigos = prog.amigos.filter(a => a.uid !== uid); salvar(); }
// ---------- v143 time e formato do online ----------
export const formatoOnline = () => prog.online.n;
export function mostrarOnline(sim) { prog.ocultoOnline = !sim; salvar(); }
export const timeDoFormato = k => (prog.online.times[k] || []).filter(tem).slice(0, k);
export const timeOnlineSalvo = () => timeDoFormato(prog.online.n);
export function salvarOnline(n, time) { if ([1, 3, 6].includes(n)) prog.online.n = n; n = prog.online.n;
  prog.online.times[n] = prog.online.time = [...new Set(time.map(Number))].filter(tem).slice(0, n); salvar(); }
// time pronto para um formato: o desse formato primeiro, depois o do formato em uso, e completa com os outros (convite de outro tamanho)
export function timeCompleto(n) { const t = [...new Set([...timeDoFormato(n), ...timeOnlineSalvo()])]; return [...t, ...donos().filter(d => !t.includes(d))].slice(0, n); }

// ---------- v142 TROCA ao vivo entre amigos (decisão dele 14/12: os dois conectados ao mesmo tempo) ----------
// pode oferecer: tem, não está descansando, não está no time salvo, sem evolução na fila, e sobra pelo menos 1 Pokémon
export function motivoTroca(d) { d = +d; if (!tem(d)) return 'NOT YOURS';
  if (descansa(d)) return 'RESTING'; if (JSON.parse(localStorage.getItem(K_TIME) || '[]').includes(d)) return 'IN YOUR TEAM';
  if (prog.fila.some(x => x.d === d)) return 'EVOLUTION PENDING'; if (donos().length < 2) return 'YOUR ONLY POKÉMON'; return null; }
// o que vai pelo canal: só os dados de treino (item e progresso de evolução ficam com o dono)
export function fichaTroca(d) { const p = prog.poke[+d]; if (!p) return null;
  return {iv: [...p.iv], sp: [...p.sp], spComprados: p.spComprados, nat: p.nat, golpes: p.golpes ? [...p.golpes] : null, xp: p.xp, v: p.v, ko: p.ko, lutas: p.lutas}; }
// confere e limpa a ficha que chegou; inválida = null
export function limparFicha(d, e) { d = +d; if (!ESPECIES[d] || !e || typeof e !== 'object') return null;
  const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b, n = x => Number.isFinite(x) && x >= 0 && x < 1e9 ? Math.floor(x) : 0;
  if (!Array.isArray(e.iv) || e.iv.length !== 6 || !e.iv.every(x => int(x, 0, 31))) return null;
  const meu = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);   // nada de 'constructor' e afins
  if (!Array.isArray(e.sp) || e.sp.length !== 6 || !e.sp.every(x => int(x, 0, SP_MAX))) return null;
  const soma = e.sp.reduce((a, b) => a + b, 0); if (soma > SP_TOTAL + 12) return null;   // mesmo teto do online (timeValido)
  const spc = Math.max(soma, int(e.spComprados, 0, SP_TOTAL + 12) ? e.spComprados : 0);
  if (!meu(NATUREZAS, e.nat)) return null;
  let golpes = null; if (e.golpes != null) { if (!Array.isArray(e.golpes) || e.golpes.length !== 4 || !e.golpes.every(g => meu(GOLPES, g)) || new Set(e.golpes).size !== 4) return null; golpes = [...e.golpes]; }
  const p = {iv: [...e.iv], sp: [...e.sp], spComprados: spc, nat: e.nat, golpes, xp: n(e.xp), v: n(e.v), ko: n(e.ko), lutas: n(e.lutas)};
  return p; }
// recebe primeiro, entrega depois: se a conexão cair no meio, ninguém perde o Pokémon
export function receberTroca(d, e) { d = +d; if (tem(d)) return 'YOU ALREADY HAVE IT'; const p = limparFicha(d, e); if (!p) return 'INVALID POKÉMON';
  prog.poke[d] = p; prog.reg[d] = 1; if (prog.batalhas[d] == null) prog.batalhas[d] = 0; salvar(); return null; }
export function darTroca(d) { d = +d; if (!tem(d)) return; delete prog.poke[d]; delete prog.fav[d];
  const tm = JSON.parse(localStorage.getItem(K_TIME) || '[]'); if (tm.includes(d)) localStorage.setItem(K_TIME, JSON.stringify(tm.filter(x => x !== d))); salvar(); }
export const ligaAberta = i => i === 0 || (i > 0 && i < LIGA.length && prog.liga.venc.includes(LIGA[i - 1].id));
export const ligaVenceu = id => prog.liga.venc.includes(id);
export function ligaAtual() { const i = LIGA.findIndex(x => !prog.liga.venc.includes(x.id)); return i < 0 ? LIGA.length - 1 : i; }
export function venceuLiga(id) { const x = LIGA.find(y => y.id === id); if (!x) return null; const prim = !prog.liga.venc.includes(id);
  if (prim) { prog.liga.venc.push(id); prog.moedas += x.moedas; if (x.roupa.startsWith('c_') && !prog.treinador.comprados.includes(x.roupa)) prog.treinador.comprados.push(x.roupa); } else prog.moedas += LIGA_REVANCHE;
  salvar(); return {prim, moedas: prim ? x.moedas : LIGA_REVANCHE, roupa: prim ? x.roupa : null, ins: x.ins}; }
// v138 editor: cor da roupa, título (os de liga pedem líderes vencidos) e pose de vitória
export const temTitulo = id => { const t = TITULOS.find(x => x.id === id); return !!t && (!t.liga || prog.liga.venc.length >= t.liga); };
export function usarCor(c) { if (!corValida(c)) return 'INVALID'; prog.treinador.cor = c || null; salvar(); return null; }
export function usarTitulo(id) { if (!temTitulo(id)) return 'LOCKED'; prog.treinador.titulo = id; salvar(); return null; }
// v164 favorito do cartão: o escolhido; sem escolha, o que mais lutou
export function favorito() { const f = prog.treinador.fav; if (f && tem(f)) return +f; return donos().sort((a, b) => (prog.batalhas[b] || 0) - (prog.batalhas[a] || 0))[0] || 0; }
export function usarFav(d) { if (!tem(d)) return 'NOT YOURS'; prog.treinador.fav = +d; salvar(); return null; }
export function usarPose(id) { if (!poseValida(id)) return 'INVALID'; prog.treinador.pose = id; salvar(); return null; }
// v162: o nível sobe a cada degrau e q (0 a 1) é o quanto o time foi treinado (IV e EV); q e ia medidos em simulação para a dificuldade subir junto
export function buildLiga(d, lv, ia = .5, q = 1) { const b = buildRival(d, false); b.lv = lv; b.ia = ia; b.iv = b.iv.map(v => Math.round(v * q)); b.ev = b.ev.map(v => Math.round(v * q)); return b; }
export function usarRoupa(id) { if (!temRoupa(id)) return 'LOCKED'; prog.treinador.roupa = id; salvar(); return null; }
export function comprarRoupa(id) { const r = ROUPAS.find(x => x.id === id); if (!r) return 'UNKNOWN'; if (temRoupa(id)) return null;
  if (prog.moedas < r.preco) return 'NOT ENOUGH COINS'; prog.moedas -= r.preco; prog.treinador.comprados.push(id); prog.treinador.roupa = id; salvar(); return null; }

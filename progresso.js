// Alvorada Arena — progresso do jogador (só neste aparelho, localStorage).
// 11/12: coleção (Pokémon que você tem), treino por pontos no estilo Champions (TP ganhos em lutas e missões,
// gastos em pontos de atributo, IV, natureza e golpes), evolução por batalhas, Centro Pokémon, faixas, missões, loja e captura.
import {ESPECIES, MEGAS, GOLPES, COR_TIPO} from './dados.js';
import {NATUREZAS} from './motor.js';
import {EVOS, OBJ_EVO, CABO} from './evolucoes.js';
import {HAB_ESP} from './habil_dados.js';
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
export const SP_MAX = 32, SP_TOTAL = 66;                       // pontos de atributo: até 32 num atributo, 66 no total (1 ponto = 8 EVs)
export const CUSTO = {sp: 1, iv: 2, nat: 60, golpe: 25, hab: 40, tera: 40};      // em TP
export const TP_LUTA = {v: 50, e: 25, d: 15}, TP_INICIAL = 300;   // v157: antes 30/15/10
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
const NAT = Object.keys(NATUREZAS);
export function novoPoke() { return {iv: Array.from({length: 6}, () => 12 + sorteio(20)), sp: [0, 0, 0, 0, 0, 0], spComprados: 0, nat: NAT[sorteio(NAT.length)], golpes: null, xp: 0, v: 0, ko: 0, lutas: 0}; }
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
prog.fav ??= {}; prog.tp ??= TP_INICIAL; prog.reg ??= {}; prog.fila ??= []; prog.faixaPaga ??= 0; prog.missoes ??= null; prog.captura ??= null; prog.raid ??= null; prog.segura ??= {}; prog.frag ??= 0; prog.fragUsados ??= 0; prog.loja ??= null;
salvar();

export const tem = d => !!prog.poke[d];
export const donos = () => Object.keys(prog.poke).map(Number);

// ---------- treino (pontos) ----------
export function build(d) { const p = prog.poke[d]; if (!p) return null; return {iv: p.iv, ev: p.sp.map(s => Math.min(252, s * 8)), nat: p.nat, golpes: p.golpes || undefined, item: itemDe(d), hab: habDe(d), tera: teraDe(d), ...(p.gmax ? {gmax: true} : {})}; }
export const gmaxDe = d => !!(prog.poke[d] && prog.poke[d].gmax);
export function usarGmax(d, sim) { const p = prog.poke[d]; if (!p) return; if (sim) p.gmax = 1; else delete p.gmax; salvar(); }   // v183: o especial deste Pokémon, Terastal ou Gigantamax (livre, sem custo)
// v165 tipo Tera: começa no primeiro tipo da espécie
export const teraDe = d => { const p = prog.poke[d]; return p && COR_TIPO[p.tera] ? p.tera : ESPECIES[d].tipos[0]; };
export function trocarTera(d, t) { const p = prog.poke[d]; if (!p || teraDe(d) === t || !COR_TIPO[t]) return null; if (!gastarTP(CUSTO.tera)) return 'NOT ENOUGH TP'; p.tera = t; salvar(); return null; }
// 13/12 habilidade: uma das opções da espécie (normais + oculta); sem escolha = a primeira
export function habsDe(d) { return HAB_ESP[d] || []; }
export function habDe(d) { const l = habsDe(d), p = prog.poke[d]; return p && l.includes(p.hab) ? p.hab : (l[0] || null); }
export function trocarHab(d, k) { const p = prog.poke[d]; if (!p || habDe(d) === k || !habsDe(d).includes(k)) return null; if (!gastarTP(CUSTO.hab)) return 'NOT ENOUGH TP'; p.hab = k; salvar(); return null; }
export const golpesDe = d => (prog.poke[d] && prog.poke[d].golpes) || ESPECIES[d].golpes;
export function gastarTP(n) { if (prog.tp < n) return false; prog.tp -= n; salvar(); return true; }
export const spLivres = p => p.spComprados - p.sp.reduce((a, b) => a + b, 0);
export function spMais(d, i) {
  const p = prog.poke[d]; if (p.sp[i] >= SP_MAX) return 'MAX 32 IN ONE STAT';
  if (spLivres(p) <= 0) { if (p.spComprados >= SP_TOTAL) return 'ALL 66 POINTS USED'; if (!gastarTP(CUSTO.sp)) return 'NOT ENOUGH TP'; p.spComprados++; }
  p.sp[i]++; salvar(); return null;
}
export function spMenos(d, i) { const p = prog.poke[d]; if (p.sp[i] > 0) { p.sp[i]--; salvar(); } }
// 12/12 (pedido dele: editar o IV, não só pôr no máximo): subir 1 ponto custa CUSTO.iv TP, descer é grátis
export const custoIvMax = (d, i) => (31 - prog.poke[d].iv[i]) * CUSTO.iv;
export function ivMax(d, i) { const p = prog.poke[d]; if (p.iv[i] >= 31) return 'ALREADY 31'; if (!gastarTP(custoIvMax(d, i))) return 'NOT ENOUGH TP'; p.iv[i] = 31; salvar(); return null; }
export function ivMais(d, i) { const p = prog.poke[d]; if (p.iv[i] >= 31) return 'MAX IS 31'; if (!gastarTP(CUSTO.iv)) return 'NOT ENOUGH TP'; p.iv[i]++; salvar(); return null; }
export function ivMenos(d, i) { const p = prog.poke[d]; if (p.iv[i] > 0) { p.iv[i]--; salvar(); } }
export function trocarNat(d, n) { const p = prog.poke[d]; if (p.nat === n || !NATUREZAS[n]) return null; if (!gastarTP(CUSTO.nat)) return 'NOT ENOUGH TP'; p.nat = n; salvar(); return null; }
export function trocarGolpe(d, i, nome) {
  const p = prog.poke[d], gs = [...golpesDe(d)]; if (gs.includes(nome)) return 'ALREADY KNOWN';
  if (!gastarTP(CUSTO.golpe)) return 'NOT ENOUGH TP'; gs[i] = nome; p.golpes = gs; salvar(); return null;
}

// rivais: IV e natureza sorteados como os seus; a cada faixa ganham 10 pontos de atributo espalhados
// v121 (pedido dele: "com somente 1 pokémon forte estou conseguindo derrotar 6"): rival da Arena mais forte — nível 54 a 64 pela faixa,
// 66 pontos de atributo como um time treinado (ataque principal, velocidade e vida), IVs altos e quase sempre com objeto
export const IA_FAIXA = [.1, .25, .4, .5, .7, .9];   // v162: quanto mais alta a faixa, melhor o rival desvia, ataca e escolhe o golpe (.5 = como era)
export const NIVEL_RIVAL = [52, 54, 56, 58, 60, 62];   // v157 (pedido dele: levemente mais fáceis): antes 54 a 64
export function buildRival(d, chefe) {
  const i = faixaDe(prog.pontos).i, e = d && ESPECIES[d], sp = [0, 0, 0, 0, 0, 0];
  if (chefe || !e) { for (let k = 0; k < i * 10; k++) { const j = sorteio(6); if (sp[j] < SP_MAX) sp[j]++; } }   // chefe/raide/captura: como antes
  else { const at = e.st[1] >= e.st[3] ? 1 : 3, def = e.st[2] >= e.st[4] ? 2 : 4; sp[at] = SP_MAX; sp[5] = 18; sp[0] = 10; sp[def] = 6; }
  let item = null; const chance = (chefe ? [0, .5, .75, .75, 1, 1] : [.6, .7, .8, .9, .9, .9])[i];   // v157: Arena antes .7/.8/.9/1/1/1
  if (d && Math.random() < chance) { const tp = Object.keys(SEGURA).find(k => SEGURA[k].t === e.tipos[0]);
    const cl = Object.keys(SEGURA).filter(k => !SEGURA[k].t && !SEGURA[k].mega && (k !== 'eviolite' || e.evo));
    item = tp && Math.random() < .4 ? tp : cl[sorteio(cl.length)]; }
  { const ps = d ? Object.keys(SEGURA).filter(k => SEGURA[k].mega === d) : [], pedra = ps.length ? ps[sorteio(ps.length)] : null;   /* v150: X ou Y */ if (pedra && i >= 1 && Math.random() < .6) item = pedra; }
  if (chefe || !e) return {iv: Array.from({length: 6}, () => 12 + sorteio(20)), ev: sp.map(s => Math.min(252, s * 8)), nat: NAT[sorteio(NAT.length)], item};
  return {iv: Array.from({length: 6}, () => 20 + sorteio(12)), ev: sp.map(s => Math.min(252, s * 8)), nat: NAT[sorteio(NAT.length)], item, lv: NIVEL_RIVAL[i], ia: IA_FAIXA[i], ...(Math.random() < .3 ? {gmax: true} : {})};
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
// se você já tem a forma evoluída, a evolução não é oferecida (não sobrescreve o Pokémon treinado)
// ---------- v99: árvore de evolução (evolucoes.js) ----------
// caminhos de d: [{alvo, r}] só com espécies que existem no jogo
export const caminhos = d => (EVOS[d] || []).filter(([a]) => ESPECIES[a]).map(([alvo, r]) => ({alvo, r}));
export const temEvo = d => caminhos(d).length > 0;
export const ehDia = () => { const h = new Date().getHours(); return h >= 5 && h < 20; };
function evDe(d) { const p = prog.poke[d]; if (!p) return {a: 0, ar: {}, it: {}, on: 0}; if (!p.ev) p.ev = {a: p.v || 0, ar: {}, it: {}, on: 0}; return p.ev; }   // amizade de saves antigos parte das vitórias
// partes de um requisito: [{k, txt, cur, meta, ok, compra?}]
export function partesEvo(d, r) {
  const ev = evDe(d), p = prog.poke[d] || {}, out = [], b = prog.batalhas[d] || 0;
  if (r.b) out.push({k: 'b', txt: `Battle ${r.b} times`, cur: Math.min(b, r.b), meta: r.b, ok: b >= r.b});
  if (r.a) out.push({k: 'a', txt: `Win ${r.a} times without fainting`, cur: Math.min(ev.a, r.a), meta: r.a, ok: ev.a >= r.a});
  if (r.ar) { const n = (ev.ar[r.ar] || 0); out.push({k: 'ar', txt: `Win ${r.n} times in ${NOME_ARENA[r.ar] || r.ar}`, cur: Math.min(n, r.n), meta: r.n, ok: n >= r.n}); }
  if (r.i) { const seg = p.segEvo === r.i, n = seg ? (ev.it[r.i] || 0) : 0; out.push({k: 'i', txt: `Battle ${r.n} times holding ${OBJ_EVO[r.i].nome}`, cur: Math.min(n, r.n), meta: r.n, ok: seg && n >= r.n, compra: seg ? null : {k: r.i, nome: OBJ_EVO[r.i].nome, m: OBJ_EVO[r.i].m, seg: 1}}); }
  if (r.p) out.push({k: 'p', txt: `Use a ${OBJ_EVO[r.p].nome}`, ok: false, compra: {k: r.p, nome: OBJ_EVO[r.p].nome, m: OBJ_EVO[r.p].m}});
  if (r.t) out.push({k: 't', txt: 'Trade: win online with it, or use a Link Cable', ok: !!ev.on, compra: ev.on ? null : {k: 'cabo', nome: CABO.nome, m: CABO.m}});
  if (r.h) { const ok = r.h === 'd' ? ehDia() : !ehDia(); out.push({k: 'h', txt: r.h === 'd' ? 'During the day (5:00–19:59)' : 'At night (20:00–4:59)', ok}); }
  return out;
}
export const NOME_ARENA = {stadium: 'The Stadium', quarry: 'The Quarry', caldera: 'The Caldera', tidepool: 'Tidepool', glacier: 'The Glacier', swamp: 'The Swamp', powerplant: 'Power Plant', gym: 'The Gym', desert: 'The Desert', ruins: 'Haunted Ruins', sky: 'Sky Platform', forest: 'The Forest', meadow: 'Flower Meadow', crystal: 'Crystal Cave', moon: 'Moon Crater', ship: 'Shipwreck Cove'};
// estado de um caminho: 'pronto' (tudo cumprido), 'compra' (falta só comprar: pedra / cabo), 'ou' (a alternativa em batalhas fechou), false
export function estadoEvo(d, c) {
  if (!tem(d) || tem(c.alvo)) return false;
  const ps = partesEvo(d, c.r), falta = ps.filter(x => !x.ok);
  if (!falta.length) return 'pronto';
  if (c.r.ou && (prog.batalhas[d] || 0) >= c.r.ou) return 'ou';
  if (falta.every(x => x.compra && !x.compra.seg)) return prog.poke[d].pago === c.alvo ? 'pronto' : 'compra';   // pago = já comprou a pedra/cabo
  return false;
}
// pronto sem gastar nada (para o selo "ready" e a fila depois da luta)
export const prontoEvo = (d, alvo) => caminhos(d).some(c => (alvo == null || c.alvo === +alvo) && ['pronto', 'ou'].includes(estadoEvo(d, c)));
// fila automática só quando há um caminho, sem hora do dia
const autoEvo = d => { const cs = caminhos(d); return cs.length === 1 && !cs[0].r.h && prontoEvo(d) ? cs[0].alvo : null; };
export function resumoEvo(d) {
  const cs = caminhos(d); if (!cs.length) return {txt: 'FINAL FORM', pct: null};
  if (cs.every(c => tem(c.alvo))) return {txt: 'EVOLUTION ALREADY OWNED', pct: null};
  if (prontoEvo(d)) return {txt: 'READY TO EVOLVE', pct: 1, pronto: true};
  if (cs.length > 1) return {txt: `${cs.length} WAYS TO EVOLVE`, pct: null};
  const ps = partesEvo(d, cs[0].r), m = ps.find(x => x.meta && !x.ok);
  if (m && m.k === 'b') { const f = m.meta - m.cur; return {txt: `EVOLVES IN ${f} BATTLE${f > 1 ? 'S' : ''}`, pct: m.cur / m.meta}; }
  if (m) return {txt: m.txt.toUpperCase(), pct: m.cur / m.meta};
  const c = ps.find(x => x.compra); return {txt: c ? `NEEDS ${c.compra.nome.toUpperCase()}` : 'SEE THE EVOLUTION TREE', pct: null};
}
// árvore inteira da família de d: estágios [[dex…], …] e as setas [{de, alvo, r}]
export function familia(d) {
  const pai = {}; for (const [k, L] of Object.entries(EVOS)) for (const [a] of L) if (ESPECIES[a] && ESPECIES[k] && pai[a] == null) pai[a] = +k;
  let raiz = +d, n = 0; while (pai[raiz] != null && n++ < 5) raiz = pai[raiz];
  const est = [[raiz]], setas = [], vis = new Set([raiz]);
  while (est.length < 5) { const prox = []; for (const x of est[est.length - 1]) for (const c of caminhos(x)) if (!vis.has(c.alvo)) { vis.add(c.alvo); prox.push(c.alvo); setas.push({de: x, ...c}); } if (!prox.length) break; est.push(prox); }
  return {est, setas};
}
// compra o que falta (pedra / Link Cable) e evolui; objeto segurado: compra e entrega para este Pokémon
export function comprarEvo(d, alvo) {
  const c = caminhos(d).find(c => c.alvo === +alvo); if (!c) return 'NO SUCH EVOLUTION';
  const est = estadoEvo(d, c); if (est === 'pronto' || est === 'ou') return null;
  if (est !== 'compra') return 'NOT READY YET';
  const custo = partesEvo(d, c.r).filter(x => !x.ok).reduce((a, x) => a + x.compra.m, 0);
  if (prog.moedas < custo) return 'NOT ENOUGH COINS';
  prog.moedas -= custo; prog.poke[d].pago = +alvo; salvar(); return null;
}
export function darObjEvo(d, k) {
  const p = prog.poke[d], o = OBJ_EVO[k]; if (!p || !o) return null; if (p.segEvo === k) return null;
  if (prog.moedas < o.m) return 'NOT ENOUGH COINS'; prog.moedas -= o.m; p.segEvo = k; evDe(d).it[k] = 0; salvar(); return null;
}

// 13/12 v102 (pedido dele): favoritos. A estrela acompanha a evolução.
export const fav = d => !!prog.fav[d];
export function alternarFav(d) { d = +d; if (!tem(d)) return false; if (prog.fav[d]) delete prog.fav[d]; else prog.fav[d] = 1; salvar(); return !!prog.fav[d]; }
export function evoluir(d, alvo) {
  const cs = caminhos(d), c = cs.find(c => c.alvo === +alvo) || cs.find(c => ['pronto', 'ou'].includes(estadoEvo(d, c))) || cs[0], t = c.alvo, p = prog.poke[d];
  if (tem(t)) return t;
  delete p.semEvo; p.ev = {a: 0, ar: {}, it: {}, on: 0}; delete p.segEvo; delete p.pago; prog.poke[t] = p; delete prog.poke[d]; if (prog.fav[d]) { delete prog.fav[d]; prog.fav[t] = 1; }
  if (c.r.bonus && ESPECIES[c.r.bonus] && !tem(c.r.bonus)) ganhar(c.r.bonus);   // Nincada: Shedinja vem junto
  prog.batalhas[d] = 0; prog.reg[t] = 1; prog.batalhas[t] = prog.batalhas[t] || 0;
  const tm = JSON.parse(localStorage.getItem(K_TIME) || '[]'); localStorage.setItem(K_TIME, JSON.stringify(tm.map(x => x === d ? t : x)));
  salvar(); return t;
}

// ---------- dia (missões, loja e captura mudam à meia-noite) ----------
export const hoje = () => new Date().toLocaleDateString('en-CA');
function semente(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }

export const MISSOES = [
  {id: 'v2', txt: 'Win 2 battles', alvo: 2, k: 'v', m: 150, tp: 40}, {id: 'g40', txt: 'Use 40 moves', alvo: 40, k: 'g', m: 80, tp: 25},
  {id: 'd2k', txt: 'Deal 2,000 damage', alvo: 2000, k: 'd', m: 100, tp: 30}, {id: 'ko3', txt: 'Knock out 3 Pokémon', alvo: 3, k: 'ko', m: 120, tp: 35},
  {id: 't1', txt: 'Play a 3V3 or 6V6 battle', alvo: 1, k: 't', m: 100, tp: 30}, {id: 'l3', txt: 'Play 3 battles', alvo: 3, k: 'l', m: 90, tp: 30},
  {id: 'fl', txt: 'Win without fainting', alvo: 1, k: 'fl', m: 140, tp: 40}, {id: 'cp', txt: 'Win a capture challenge', alvo: 1, k: 'cp', m: 150, tp: 50}];
export function missoesHoje() {
  if (!prog.missoes || prog.missoes.dia !== hoje()) {
    const r = semente('m' + hoje()), l = [...MISSOES]; const it = [];
    while (it.length < 3) it.push({id: l.splice(Math.floor(r() * l.length), 1)[0].id, n: 0, pego: false});
    prog.missoes = {dia: hoje(), it}; salvar();
  }
  return prog.missoes.it.map(x => ({...MISSOES.find(m => m.id === x.id), ...x}));
}
export function pegarMissao(id) { const x = prog.missoes.it.find(m => m.id === id), m = MISSOES.find(m => m.id === id); if (!x || x.pego || x.n < m.alvo) return; x.pego = true; prog.moedas += m.m; prog.tp += m.tp; prog.frag += 1; let it = null; if (prog.missoes.it.every(y => y.pego)) it = ganharSegura(); salvar(); return it; }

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
export const ITENS = {
  doce: {nome: 'Rare Candy', txt: '+1 battle toward evolution', m: 20},
  tp1: {nome: 'Training Pack', txt: '+60 Training Points', m: 30},
  tp2: {nome: 'Training Crate', txt: '+250 Training Points', m: 100}};
// ---------- itens equipados (12/12, pedido dele): comprar libera o item para o time todo; um item por Pokémon ----------
const TIPO_IT = [['NORMAL','silkscarf','Silk Scarf','silk-scarf'],['FIRE','charcoal','Charcoal','charcoal'],['WATER','mysticwater','Mystic Water','mystic-water'],
  ['GRASS','miracleseed','Miracle Seed','miracle-seed'],['ELECTRIC','magnet','Magnet','magnet'],['ICE','nevermeltice','Never-Melt Ice','never-melt-ice'],
  ['FIGHTING','blackbelt','Black Belt','black-belt'],['POISON','poisonbarb','Poison Barb','poison-barb'],['GROUND','softsand','Soft Sand','soft-sand'],
  ['FLYING','sharpbeak','Sharp Beak','sharp-beak'],['PSYCHIC','twistedspoon','Twisted Spoon','twisted-spoon'],['BUG','silverpowder','Silver Powder','silver-powder'],
  ['ROCK','hardstone','Hard Stone','hard-stone'],['GHOST','spelltag','Spell Tag','spell-tag'],['DRAGON','dragonfang','Dragon Fang','dragon-fang'],
  ['DARK','blackglasses','Black Glasses','black-glasses'],['STEEL','metalcoat','Metal Coat','metal-coat'],['FAIRY','fairyfeather','Fairy Feather','fairy-feather']];
export const SEGURA = {
  leftovers: {nome: 'Leftovers', img: 'leftovers', m: 300, txt: 'Recovers a little HP every second'},
  lifeorb: {nome: 'Life Orb', img: 'life-orb', m: 350, txt: '+30% damage, but each hit costs some HP'},
  choiceband: {nome: 'Choice Band', img: 'choice-band', m: 350, txt: '+40% physical damage, the other moves wait 1.5 s after each use'},
  choicespecs: {nome: 'Choice Specs', img: 'choice-specs', m: 350, txt: '+40% special damage, the other moves wait 1.5 s after each use'},
  choicescarf: {nome: 'Choice Scarf', img: 'choice-scarf', m: 350, txt: 'Runs 35% faster, the other moves wait 1.5 s after each use'},
  focussash: {nome: 'Focus Sash', img: 'focus-sash', m: 250, txt: 'Survives the first knockout hit with 1 HP'},
  sitrus: {nome: 'Sitrus Berry', img: 'sitrus-berry', m: 200, txt: 'Heals 25% HP once, when below half'},
  assaultvest: {nome: 'Assault Vest', img: 'assault-vest', m: 300, txt: 'Takes 33% less special damage, but cannot use status moves'},
  rockyhelmet: {nome: 'Rocky Helmet', img: 'rocky-helmet', m: 250, txt: 'Attackers that touch it lose 6% HP'},
  eviolite: {nome: 'Eviolite', img: 'eviolite', m: 250, txt: 'Takes 33% less damage while it can still evolve'},
  lum: {nome: 'Lum Berry', img: 'lum-berry', m: 200, txt: 'Blocks the first status condition'},
  expertbelt: {nome: 'Expert Belt', img: 'expert-belt', m: 300, txt: '+20% damage on super effective hits'}};
for (const [t, k, nome, img] of TIPO_IT) SEGURA[k] = {nome, img, m: 150, t, txt: `+20% damage with ${t[0] + t.slice(1).toLowerCase()} moves`};
// 13/12 pedras de Mega: só no próprio Pokémon; vale uma por time; Mega Evolui quando a barra de energia enche
for (const [k, m] of Object.entries(MEGAS)) { const n = ESPECIES[m.dex].nome; SEGURA[k] = {nome: m.pedra, img: m.img, m: m.lend ? 500 : 250, mega: m.dex, txt: `${n} only: ${/^Primal/.test(m.nome) ? "Primal Reverts" : "Mega Evolves"} into ${m.nome} when the energy bar is full (one Mega per team)`}; }
export const temSegura = k => !!(prog.segura && prog.segura[k]);
export function comprarSegura(k) { const it = SEGURA[k]; if (!it || temSegura(k)) return null; if (prog.moedas < it.m) return 'NOT ENOUGH COINS'; prog.moedas -= it.m; prog.segura[k] = 1; salvar(); return null; }
export function equipar(d, k) { const p = prog.poke[d]; if (!p) return; if (k && !temSegura(k)) return; p.item = k || null; salvar(); }
export const itemDe = d => { const p = prog.poke[d]; return p && p.item && temSegura(p.item) ? p.item : null; };
// prêmio: um item que ele ainda não tem (pedra de Mega só de Pokémon que ele tem) (sem nenhum faltando, 150 moedas)
export function ganharSegura() { const l = Object.keys(SEGURA).filter(k => !temSegura(k) && (!SEGURA[k].mega || tem(SEGURA[k].mega))); if (!l.length) { prog.moedas += 150; return null; } const k = l[sorteio(l.length)]; prog.segura[k] = 1; return k; }
export function usarItem(k, d) {
  const it = ITENS[k]; if (prog.moedas < it.m) return 'NOT ENOUGH COINS';
  if (k === 'doce') { if (!ESPECIES[d] || !caminhos(d).some(c => c.r.b || c.r.ou) || !tem(d)) return 'PICK A POKÉMON THAT EVOLVES'; prog.batalhas[d] = (prog.batalhas[d] || 0) + 1; delete prog.poke[d].semEvo; if (autoEvo(d) && !prog.fila.some(x => x.t === 'evo' && x.d === d)) prog.fila.push({t: 'evo', d, alvo: autoEvo(d)}); }
  if (k === 'tp1' || k === 'tp2') prog.tp += k === 'tp1' ? 60 : 250;
  if (k === 'cura') { const r = donos().filter(descansa); if (!r.length) return 'NOBODY IS RESTING'; for (const x of r) prog.poke[x].resta = 0; }
  prog.moedas -= it.m; salvar(); return null;
}

// ---------- fim de luta ----------
// r = {venceu, empate, formato, lutadores:[{dex, entrou, hp, kos, golpes, dano, t, koPor}], golpes, dano, kos, chefe}
// v119 (pedido dele): quem ficou no banco também avança na evolução (batalhas, vitórias, arena, objeto segurado)
function contaBanco(d, venceu, arena) {
  const p = prog.poke[d]; if (!p) return; const ev = evDe(d);
  if (venceu) { ev.a++; if (arena) ev.ar[arena] = (ev.ar[arena] || 0) + 1; } if (p.segEvo) ev.it[p.segEvo] = (ev.it[p.segEvo] || 0) + 1;
  const a = autoEvo(d); if (a && !p.semEvo && !prog.fila.some(x => x.t === 'evo' && x.d === d)) prog.fila.push({t: 'evo', d, alvo: a});
}
export function contarOnline(time, venceu) {
  for (const d of time) { if (!prog.poke[d]) continue; prog.batalhas[d] = (prog.batalhas[d] || 0) + 1; if (venceu) evDe(d).on = 1; contaBanco(d, venceu, null); }
}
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
  const tp = r.venceu ? TP_LUTA.v : r.empate ? TP_LUTA.e : TP_LUTA.d; prog.tp += tp;
  const ms = prog.missoes && prog.missoes.dia === hoje() ? prog.missoes.it : missoesHoje() && prog.missoes.it, feitas = [];
  const soma = {v: r.venceu ? 1 : 0, g: r.golpes, d: r.dano, ko: r.kos, t: r.formato > 1 ? 1 : 0, l: 1, fl: r.venceu && r.lutadores.every(f => f.hp > 0) ? 1 : 0, cp: r.chefe && r.venceu ? 1 : 0};
  for (const x of ms) { const m = MISSOES.find(m => m.id === x.id), a = x.n; x.n = Math.min(m.alvo, x.n + (soma[m.k] || 0)); if (a < m.alvo && x.n >= m.alvo) feitas.push(m.txt); }
  const xp = {};
  for (const f of r.lutadores) {
    if (!prog.poke[f.dex]) continue; const p = prog.poke[f.dex];
    if (!f.entrou) { contaBanco(f.dex, r.venceu, r.arena); continue; }   // v119: no banco não ganha XP nem cansa, mas a evolução anda
    xp[f.dex] = (r.venceu ? 100 : r.empate ? 60 : 40) + f.kos * 30; p.xp += xp[f.dex]; p.lutas++; if (r.venceu) p.v++; p.ko += f.kos;
    p.ult = {t: Math.round(f.t), dano: f.dano, golpes: f.golpes, xp: xp[f.dex], por: f.koPor || null, venceu: r.venceu};
    { const ev = evDe(f.dex); if (r.venceu && f.hp > 0) ev.a++; if (r.venceu && r.arena) ev.ar[r.arena] = (ev.ar[r.arena] || 0) + 1; if (p.segEvo) ev.it[p.segEvo] = (ev.it[p.segEvo] || 0) + 1; if (r.online && r.venceu) ev.on = 1; }   // v99: contadores da árvore
    { const a = autoEvo(f.dex); if (a && !p.semEvo && !prog.fila.some(x => x.t === 'evo' && x.d === f.dex)) prog.fila.push({t: 'evo', d: f.dex, alvo: a}); }
  }
  let pego = null, item = null; if (r.chefe && r.venceu && !tem(r.chefe)) { ganhar(r.chefe); pego = r.chefe;
    if (r.raid) { if (prog.raid) prog.raid.pego = true; item = ganharSegura(); } else { if (prog.captura) prog.captura.pego = true; prog.frag += 2; } }
  const fx = faixaDe(prog.pontos).i; while (prog.faixaPaga < fx) { prog.faixaPaga++; prog.fila.unshift({t: 'faixa', i: prog.faixaPaga, item: ganharSegura()}); }
  salvar(); return {tp, xp, feitas, pego, item};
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
  return {iv: [...p.iv], sp: [...p.sp], spComprados: p.spComprados, nat: p.nat, golpes: p.golpes ? [...p.golpes] : null, xp: p.xp, v: p.v, ko: p.ko, lutas: p.lutas, hab: p.hab}; }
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
  const p = {iv: [...e.iv], sp: [...e.sp], spComprados: spc, nat: e.nat, golpes, xp: n(e.xp), v: n(e.v), ko: n(e.ko), lutas: n(e.lutas), ev: {a: 0, ar: {}, it: {}, on: 0}};
  if (typeof e.hab === 'string' && habsDe(d).includes(e.hab)) p.hab = e.hab; return p; }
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

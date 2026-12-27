// v183 TORRE (pedido dele 26/12/2026): lutas em sequência, cada andar mais difícil. A vida do seu time segue de um andar para o outro;
// a cada vitória você escolhe 1 de 3 ajudas. A cada 5 andares, um treinador famoso. Caiu o time inteiro, a subida acaba.
import {ESPECIES} from './dados.js';
import {ROUPAS, LIGA, rival, TAM} from './treinadores.js';
import * as P from './progresso.js';
const {prog} = P, sorteia = l => l[Math.floor(Math.random() * l.length)];
prog.torre ??= {rec: 0, run: null};
export const TN = 3, CURA = .12, CHEFE = 5;
export const AJUDAS = {
  cura: {nome: 'Hyper Potion', txt: 'Heals 50% of the whole team', cor: '#3FB950'},
  volta: {nome: 'Max Revive', txt: 'A fainted Pokémon returns with 60% HP', cor: '#FFB02E'},
  atk: {nome: 'X Attack', txt: '+10% Attack and Sp. Atk', cor: '#FF5D5D'},
  def: {nome: 'X Defense', txt: '+10% Defense and Sp. Def', cor: '#3D9BE0'},
  vel: {nome: 'X Speed', txt: '+10% Speed', cor: '#E85D9A'},
  moedas: {nome: 'Nugget', txt: '+150 coins', cor: '#E8B820'}};
export const nivelDe = a => Math.min(75, 45 + a), ehChefe = a => a % CHEFE === 0, premio = a => 30 + a * 10 + (ehChefe(a) ? 200 : 0);
const ARN = ['meadow', 'forest', 'tidepool', 'quarry', 'desert', 'swamp', 'powerplant', 'ruins', 'glacier', 'ship', 'caldera', 'crystal', 'gym', 'moon', 'sky', 'stadium'];
export function andarNovo(a, fora = []) {
  const n = a <= 2 ? 1 : a <= 4 ? 2 : 3, alvo = Math.min(590, 370 + a * 15), q = Math.min(1.25, .1 + a * .07), ia = Math.min(.95, .08 + a * .05);
  const fim = Object.keys(ESPECIES).map(Number).filter(d => !fora.includes(d) && ESPECIES[d].golpes && Math.abs(P.BST(d) - alvo) < 45 && (a >= 15 || !P.LENDARIOS.has(d)));
  const time = []; while (time.length < (ehChefe(a) ? 3 : n)) { if (!fim.length) { const x = Object.keys(ESPECIES).map(Number).find(d => ESPECIES[d].golpes && !fora.includes(d) && !time.includes(d)); if (!x) break; time.push(x); continue; } time.push(fim.splice(Math.floor(Math.random() * fim.length), 1)[0]); }
  let tr; if (ehChefe(a)) { const l = ROUPAS.filter(r => r.id.startsWith('c_') && TAM[r.id]), r = sorteia(l); tr = {id: r.id, nome: r.nome.split(' ')[0].toUpperCase(), classe: 'TOWER STAR'}; } else tr = rival(time.map(d => ESPECIES[d].tipos));
  return {a, time, lv: nivelDe(a) + (ehChefe(a) ? 2 : 0), ia: +ia.toFixed(2), q: +q.toFixed(2), arena: ARN[(a * 7 + Math.floor(Math.random() * 3)) % ARN.length], tr};
}
export function comecar(time) { prog.torre.run = {andar: 1, time: time.slice(0, TN).map(d => ({d, hp: 1})), bon: {atk: 0, def: 0, vel: 0}, ganhou: 0, cartas: null, prox: andarNovo(1, time)}; P.salvar(); }
export const run = () => { const r = prog.torre.run; if (r && (!r.prox || !r.time.every(x => P.tem(x.d)))) { prog.torre.run = null; P.salvar(); return null; } return r; };
export const vivos = r => r.time.filter(x => x.hp > 0);
export function build(d) { const r = prog.torre.run, b = P.build(d); return {...b, bonus: {atk: 1 + r.bon.atk * .1, def: 1 + r.bon.def * .1, vel: 1 + r.bon.vel * .1}}; }
function sorteiaCartas(r) { const l = ['atk', 'def', 'vel', 'moedas'].filter(k => k === 'moedas' || r.bon[k] < 5), f = [];
  if (r.time.some(x => x.hp > 0 && x.hp < .95)) f.push('cura'); if (r.time.some(x => x.hp <= 0)) f.push('volta');
  // v189: com os reforços no máximo sobram menos de 3 opções; antes o sorteio não acabava nunca e o jogo congelava ao vencer
  while (f.length < 3 && l.length) f.push(l.splice(Math.floor(Math.random() * l.length), 1)[0]); return f; }
// fim de um andar: vidas = {dex: fração}
export function resultado(venceu, vidas) {
  const r = prog.torre.run; if (!r) return null; const a = r.andar;
  for (const x of r.time) if (vidas[x.d] != null) x.hp = Math.max(0, Math.min(1, vidas[x.d]));
  if (!venceu) { const s = {fim: true, andar: a, subiu: a - 1, ganhou: r.ganhou, rec: prog.torre.rec}; prog.torre.run = null; P.salvar(); return s; }
  for (const x of r.time) if (x.hp > 0) x.hp = Math.min(1, x.hp + CURA);
  const m = premio(a), novo = a > prog.torre.rec; prog.moedas += m; r.ganhou += m; prog.torre.rec = Math.max(prog.torre.rec, a);
  let item = null; if (novo && ehChefe(a)) item = P.ganharSegura();   // item só na primeira vez que passa daquele andar
  r.andar = a + 1; r.cartas = sorteiaCartas(r); r.prox = andarNovo(a + 1, r.time.map(x => x.d)); P.salvar(); return {andar: a, moedas: m, novo, item};
}
export function pegar(k) { const r = prog.torre.run; if (!r || !r.cartas || !r.cartas.includes(k)) return; r.cartas = null;
  if (k === 'cura') { for (const x of r.time) if (x.hp > 0) x.hp = Math.min(1, x.hp + .5); }
  else if (k === 'volta') { const x = r.time.find(x => x.hp <= 0); if (x) x.hp = .6; } else if (k === 'moedas') { prog.moedas += 150; r.ganhou += 150; } else r.bon[k]++;
  P.salvar(); }
export function desistir() { prog.torre.run = null; P.salvar(); }

// a torre desenhada: andares à volta do atual, com janela acesa nos vencidos
export function desenho(a, rec) {
  const N = 9, b = Math.max(1, a - 3), H = 58, L = []; let s = '';
  for (let i = N - 1; i >= 0; i--) { const f = b + i, y = 40 + (N - 1 - i) * H, w = 92 + (N - 1 - i) * 5, x = 150 - w, on = f === a, ok = f < a, ch = ehChefe(f), c = on ? ['#FFE98A', '#F0A81E'] : ok ? ['#7FD8FF', '#2C7FC8'] : ch ? ['#8E6FD8', '#4A2F96'] : ['#5C6E9E', '#33416E'];
    s += `<g><rect x="${x - 7}" y="${y + H - 13}" width="${w * 2 + 14}" height="13" rx="4" fill="#E9EEF8" stroke="#10182c" stroke-width="3"/><rect x="${x}" y="${y}" width="${w * 2}" height="${H - 12}" fill="${c[1]}" stroke="#10182c" stroke-width="3"/><rect x="${x + 3}" y="${y + 2}" width="${w * .55}" height="${H - 16}" fill="${c[0]}" opacity=".55"/>`;
    for (const k of [-1, 1]) s += `<path d="M${150 + k * w * .62 - 11} ${y + 36} v-14 a11 11 0 0 1 22 0 v14Z" fill="${ok || on ? '#FFF3B0' : '#1B2546'}" stroke="#10182c" stroke-width="2.5"/>`;
    s += ch ? `<path d="M126 ${y + 38} l-4 -24 l13 10 l15 -17 l15 17 l13 -10 l-4 24Z" fill="${ok ? '#FFE46A' : '#FFC83D'}" stroke="#10182c" stroke-width="3" stroke-linejoin="round"/><text x="150" y="${y + 35}" class="tw p">${f}</text>` : `<text x="150" y="${y + 33}" class="tw">${f}</text>`;
    s += (on ? `<path d="M${x - 40} ${y + 12} l22 11 l-22 11Z" fill="#FF4D6D" stroke="#10182c" stroke-width="3" stroke-linejoin="round"/>` : '') + (f === rec && f !== a ? `<text x="${x + w * 2 + 14}" y="${y + 31}" class="tr">BEST</text>` : '') + '</g>'; }
  return `<svg class="torreD" viewBox="-34 0 372 566" preserveAspectRatio="xMidYMid meet"><path d="M150 2 V40 M150 6 l34 9 l-34 11" fill="#FF4D6D" stroke="#10182c" stroke-width="3" stroke-linejoin="round"/>${s}</svg>`;
}

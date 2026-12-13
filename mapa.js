// Pedreira (The Quarry) — mapa lógico sobre fundos/pedreira.jpg, em pixels da tela 1600x900.
// alto = platô (terreno alto); rampas ligam o chão ao platô; pedras bloqueiam corpo e projéteis e QUEBRAM.
export const PEDREIRA = {
  nome:'The Quarry', cavavel:true, fundo:'fundos/pedreira.jpg', regra:'ROCKS BLOCK MOVES · HIGH GROUND',
  limite:{x0:88, y0:70, x1:1515, y1:745},
  // contorno do platô (topo), sentido horário
  alto:[[512,258],[560,236],[660,232],[800,240],[930,228],[1040,240],[1100,280],[1104,470],[1080,515],[960,540],
        [800,548],[640,545],[560,525],[508,480]],
  // face do penhasco (abaixo da borda sul do platô): ninguém fica em pé ali
  penhasco:[[508,480],[560,525],[640,545],[800,548],[960,540],[1080,515],[1104,470],[1104,555],[1030,605],[800,612],[600,605],[512,560]],
  rampas:[ {x0:330,y0:310,x1:520,y1:520}, {x0:1085,y0:310,x1:1275,y1:520} ],
  pedras:[
    {x:700,y:172,r:20},{x:470,y:78,r:30},{x:1103,y:76,r:32},{x:1372,y:150,r:38},{x:215,y:132,r:46},{x:1462,y:72,r:42},
    {x:556,y:308,r:20},{x:666,y:250,r:16},{x:1060,y:345,r:17},{x:1038,y:425,r:20},{x:592,y:470,r:20},{x:965,y:515,r:20},
    {x:552,y:258,r:24},{x:955,y:232,r:28},{x:1100,y:272,r:18},
    {x:1140,y:535,r:32},{x:1090,y:607,r:26},{x:530,y:612,r:22},{x:1462,y:598,r:38},{x:1556,y:385,r:34},
    {x:155,y:650,r:44},{x:1385,y:732,r:55},{x:225,y:748,r:60},{x:330,y:342,r:18},{x:118,y:385,r:22},
  ],
  // pontos de partida (1v1): jogador à esquerda, rival à direita
  inicio:[{x:250,y:560},{x:1350,y:420}],
};

export function dentroPoligono(px,py,pol){let d=false;for(let i=0,j=pol.length-1;i<pol.length;j=i++){const[xi,yi]=pol[i],[xj,yj]=pol[j];
  if(((yi>py)!==(yj>py))&&(px<(xj-xi)*(py-yi)/(yj-yi)+xi))d=!d}return d}
export function naRampa(m,x,y){return m.rampas.some(r=>x>=r.x0&&x<=r.x1&&y>=r.y0&&y<=r.y1)}
// altura: 0 chão · 0.5 rampa · 1 platô · -1 penhasco (bloqueado)
export function altura(m,x,y){if(dentroPoligono(x,y,m.alto))return 1;if(dentroPoligono(x,y,m.penhasco))return -1;if(naRampa(m,x,y))return .5;return 0}

// Caldeira (The Caldera) — mod/91 e REGRAS_LUTA §10/§11.3, sobre fundos/caldera.jpg (2048x1152 -> 1600x900).
// Rio de lava no meio com duas pontes de pedra secas; duas piscinas de lava; 4 pilares de obsidiana (quebram).
// Lava: 3% da vida a cada 0,5 s e 3% de chance de queimar; Fogo é imune e anda 10% mais rápido nela. Erupção deixa poças de lava.
export const CALDEIRA = {
  nome:'The Caldera', cavavel:true, fundo:'fundos/caldera.jpg', regra:'LAVA BURNS · ERUPTIONS', evento:'erupcao',
  limite:{x0:85, y0:82, x1:1515, y1:772},
  alto:[], penhasco:[], rampas:[],
  lava:{pol:[
    [[640,40],[905,40],[912,190],[632,190]],                                   // rio acima da ponte de cima
    [[700,289],[928,289],[915,360],[905,430],[935,551],[690,551],[712,470],[700,380]], // rio entre as pontes
    [[648,662],[906,662],[920,800],[630,800]],                                 // rio abaixo da ponte de baixo
  ], circ:[{x:176,y:406,r:96},{x:1422,y:406,r:96}]},
  pedras:[{x:383,y:205,r:50},{x:1219,y:205,r:50},{x:372,y:684,r:50},{x:1232,y:676,r:50}],
  inicio:[{x:300,y:430},{x:1300,y:430}],
  entrada:[{x:330,y:430},{x:1270,y:430}],
};
// Piscina (Tide Pool) — mod/90 e REGRAS_LUTA §10, sobre fundos/tidepool.jpg (2048x1152 -> 1600x900).
// Tanque de água no meio com ilha redonda e duas pontes de madeira; 4 pilares de pedra (quebram).
// Água (regra dele, 08/12): só tipo Água anda nela (nada 25% mais rápido e MERGULHA no botão do pulo); Voador/Levitate só passa voando;
// os outros param na margem; quem cai (empurrado ou pousando de um pulo) afunda e nada devagar até a margem.
export const PISCINA = {
  nome:'Tide Pool', fundo:'fundos/tidepool.jpg', regra:'ONLY WATER TYPES SWIM · DIVE', evento:'nenhum',
  limite:{x0:62, y0:72, x1:1540, y1:808},
  alto:[], penhasco:[], rampas:[],
  agua:{pol:[[[398,70],[1195,70],[1219,273],[1301,352],[1301,547],[1227,625],[1203,812],[398,812],[352,625],[297,547],[297,352],[367,273]]],
    // o que é seco dentro do tanque: a ilha e as duas pontes
    seco:{elip:[{x:798,y:432,rx:172,ry:142}], ret:[{x0:283,y0:385,x1:640,y1:470},{x0:958,y0:385,x1:1320,y1:470}]}},
  pedras:[{x:215,y:178,r:50},{x:1387,y:170,r:50},{x:209,y:688,r:50},{x:1389,y:684,r:50}],
  // caminho seco de um lado ao outro (IA de quem não nada): margem esquerda → ponte → ilha → ponte → margem direita
  caminho:[{x:262,y:428},{x:470,y:428},{x:798,y:432},{x:1130,y:428},{x:1340,y:428}],
  inicio:[{x:180,y:430},{x:1420,y:430}],
  entrada:[{x:200,y:430},{x:1400,y:430}],
};
import {GLACIER} from './arenas/glacier.js';
import {SWAMP} from './arenas/swamp.js';
import {POWERPLANT} from './arenas/powerplant.js';
import {GINASIO} from './arenas/ginasio.js';
import {DESERTO} from './arenas/deserto.js';
import {RUINAS} from './arenas/ruinas.js';
import {CEU} from './arenas/ceu.js';
import {FLORESTA} from './arenas/floresta.js';
export const ARENAS = {quarry:PEDREIRA, caldera:CALDEIRA, tidepool:PISCINA, glacier:GLACIER, swamp:SWAMP, powerplant:POWERPLANT, gym:GINASIO, desert:DESERTO, ruins:RUINAS, sky:CEU, forest:FLORESTA};
// ZONAS DE TERRENO (gelo, lama, tóxico, grama, elétrico, sombra…): m.zonas = [{tipo, pol:[[x,y]…]} | {tipo, circ:{x,y,r}} | {tipo, elip:{x,y,rx,ry}} | {tipo, ret:{x0,y0,x1,y1}}]
// em pixels da tela 1600x900; a primeira zona da lista que contém o ponto vence. As regras de cada tipo ficam em m.regras[tipo] (ver motor.js, "ganchos de terreno").
export function zonaEm(m,x,y){const Z=m.zonas;if(!Z)return null;for(const z of Z){
  if(z.pol&&dentroPoligono(x,y,z.pol))return z.tipo;
  if(z.circ&&Math.hypot(x-z.circ.x,y-z.circ.y)<z.circ.r)return z.tipo;
  if(z.elip&&((x-z.elip.x)/z.elip.rx)**2+((y-z.elip.y)/z.elip.ry)**2<1)return z.tipo;
  if(z.ret&&x>=z.ret.x0&&x<=z.ret.x1&&y>=z.ret.y0&&y<=z.ret.y1)return z.tipo}return null}
// índice da zona (para saber se dois lutadores estão na MESMA moita, por exemplo)
export function zonaIdx(m,x,y){const Z=m.zonas;if(!Z)return -1;for(let i=0;i<Z.length;i++){const z=Z[i];
  if((z.pol&&dentroPoligono(x,y,z.pol))||(z.circ&&Math.hypot(x-z.circ.x,y-z.circ.y)<z.circ.r)||(z.elip&&((x-z.elip.x)/z.elip.rx)**2+((y-z.elip.y)/z.elip.ry)**2<1)||(z.ret&&x>=z.ret.x0&&x<=z.ret.x1&&y>=z.ret.y0&&y<=z.ret.y1))return i}return -1}
export function emLava(m,x,y,pocas){const l=m.lava;if(!l)return false;
  if(l.circ.some(c=>Math.hypot(x-c.x,(y-c.y)*1.25)<c.r))return true;
  if(l.pol.some(p=>dentroPoligono(x,y,p)))return true;
  return !!(pocas&&pocas.some(p=>p.t<p.dur&&Math.hypot(x-p.x,(y-p.y)*1.6)<p.r))}
// água (Tide Pool do mod, §10): mesma consulta da lava; arena de água usa m.agua = {pol:[...], circ:[...]}
export function emAgua(m,x,y){const l=m.agua;if(!l)return false;
  const s=l.seco;if(s&&((s.elip||[]).some(e=>((x-e.x)/e.rx)**2+((y-e.y)/e.ry)**2<1)||(s.ret||[]).some(r=>x>=r.x0&&x<=r.x1&&y>=r.y0&&y<=r.y1)))return false;
  return (l.circ||[]).some(c=>Math.hypot(x-c.x,(y-c.y)*1.25)<c.r)||(l.pol||[]).some(p=>dentroPoligono(x,y,p))}

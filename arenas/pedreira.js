// Quarry (mapa grande, v106). Mundo 3200x1800, câmera segue a luta. Fundo = chão pintado (fundos/px/quarry.png, 3840x2160);
// rochas, vagonetes, caixas de TNT, andaimes e blocos são figuras soltas (fundos/quarry/*.png): quebradas, deixam o entulho (a TNT deixa a cratera).
// TERRENO: platô elevado no alto, no meio (alto), face do penhasco proibida (penhasco) e duas rampas ligando o chão ao platô (rampas).
// EVENTO: desmoronamento de pedras (padrão do motor). REAÇÕES: FOGO ou qualquer golpe que quebre uma caixa de TNT a faz explodir em área
// (fere quem está perto e racha os obstáculos vizinhos, inclusive outras TNT). ARMADILHA: pedra rolando pelo chão da pedreira (faixa).
import {faixa,ferir,aviso,noChao,hyp} from './vivo.js';

const W=3200,H=1800,S='fundos/quarry/';
const TR=faixa({nome:'BOULDER!',txt:'BOULDER!',cor:'#E0B070',src:S+'pedra_rola.png',w:200,h:200,estilo:'gira',t0:14,ciclo:24,av:3,vel:650,frac:.12,chave:'pr'});
const roc=(x,y,s='rocha')=>({x,y,r:s==='rocha'?76:54,s,q:s+'_q',hpMax:s==='rocha'?320:230});
const car=(x,y)=>({x,y,r:60,s:'carrinho',q:'carrinho_q',hpMax:240});
const tnt=(x,y)=>({x,y,r:50,s:'tnt',q:'tnt_q',hpMax:90,alto:true});
const and=(x,y)=>({x,y,r:44,s:'andaime',q:'andaime_q',hpMax:300,alto:true});
const blo=(x,y)=>({x,y,r:68,s:'blocos',q:'blocos_q',hpMax:280});
const PED=[
  // platô
  roc(1180,300),blo(2050,360),tnt(1650,280),car(1430,490),and(1900,250),
  // chão: esquerda
  roc(520,1250),car(700,900),and(450,1050),blo(1000,1330),tnt(1320,1290),roc(900,1480,'rocha2'),
  // chão: meio
  roc(1560,1020,'rocha2'),tnt(1600,1480),
  // chão: direita
  car(2500,900),roc(2700,1300),blo(2250,1280),tnt(1880,1310),and(2780,1000),roc(2050,1500,'rocha2'),
];
const EXPL=new Set(['tnt']);

// explosão da TNT: fere quem está perto (mais no centro), joga longe e racha os vizinhos
function explode(L,p){const R=230;L.emit({tipo:'lavaCai',x:p.x,y:p.y,R});L.emit({tipo:'mapaFx',anim:'Rock Blast',x:p.x,y:p.y});
  for(const f of L.f){if(!noChao(f)||f.iframes>0)continue;const d=hyp(f.x-p.x,(f.y-p.y)/.75);if(d>R+f.raio*.3)continue;
    ferir(L,f,.16-.08*Math.min(1,d/R));aviso(L,f,'BOOM!','#FFB040');f.caido=Math.max(f.caido||0,.5);const a=Math.atan2(f.y-p.y,f.x-p.x);f.kx=Math.cos(a)*340;f.ky=Math.sin(a)*340}
  for(const q of L.pedras)if(q!==p&&q.estado<2&&q.parte==null){const d=hyp(q.x-p.x,q.y-p.y);if(d<R+q.r)L.danoPedra(q,EXPL.has(q.s)?q.hpMax:q.hpMax*(d<R*.6?.7:.4))}}

export const PEDREIRA = {
  nome:'The Quarry', W, H, cavavel:true, fundo:'fundos/px/quarry.png',
  regra:'BIG MAP · FIRE DETONATES TNT · ROLLING BOULDERS · HIGH GROUND',
  limite:{x0:160, y0:215, x1:3040, y1:1630},
  // platô (terreno alto), sentido horário
  alto:[[1000,25],[1600,15],[2200,25],[2290,70],[2312,200],[2332,300],[2335,400],[2340,470],[2300,520],[2200,552],[2000,580],[1700,598],[1300,598],[1100,584],[1000,552],[900,505],[855,475],[850,400],[855,300],[855,200],[900,100],[950,45]],
  // face do penhasco (embaixo da borda sul do platô): ninguém fica em pé ali
  penhasco:[[855,475],[900,505],[1000,552],[1100,584],[1300,598],[1700,598],[2000,580],[2200,552],[2300,520],[2340,470],[2385,500],[2395,600],[2340,690],[2200,730],[2000,752],[1700,765],[1300,765],[1050,755],[900,700],[820,630],[800,540]],
  // rampas diagonais (degraus de retângulos ao longo de cada faixa pintada)
  rampas:[{x0:720,y0:300,x1:860,y1:500},{x0:600,y0:350,x1:730,y1:540},{x0:480,y0:400,x1:610,y1:590},{x0:360,y0:450,x1:490,y1:650},
          {x0:2320,y0:300,x1:2450,y1:500},{x0:2440,y0:350,x1:2580,y1:540},{x0:2570,y0:400,x1:2700,y1:590},{x0:2690,y0:450,x1:2830,y1:650}],
  sprites:{rocha:{src:S+'rocha.png',w:240,ay:.8},rocha2:{src:S+'rocha2.png',w:170,ay:.8},carrinho:{src:S+'carrinho.png',w:220,ay:.82},tnt:{src:S+'tnt.png',w:190,ay:.82,alto:true},
    andaime:{src:S+'andaime.png',w:190,ay:.93,alto:true},blocos:{src:S+'blocos.png',w:220,ay:.82},
    rocha_q:{src:S+'rocha_q.png',w:290,ay:.72},rocha2_q:{src:S+'rocha2_q.png',w:220,ay:.72},carrinho_q:{src:S+'carrinho_q.png',w:280,ay:.72},tnt_q:{src:S+'tnt_q.png',w:270,ay:.6,semSombra:true},
    andaime_q:{src:S+'andaime_q.png',w:260,ay:.72},blocos_q:{src:S+'blocos_q.png',w:270,ay:.72}},
  pedras:PED,
  iniciar(L){L.arena={bum:[]};TR.iniciar(L.arena)},
  aoGolpe(L,g,x,y,por,R){if(g.t!=='FIRE')return;for(const p of L.pedras)if(p.estado<2&&EXPL.has(p.s)&&hyp(p.x-x,p.y-y)<p.r+R*.8)L.danoPedra(p,p.hpMax)},
  passo(L,dt){const A=L.arena;if(!A||!A.bum)return;
    for(const p of L.pedras)if(p.estado===2&&EXPL.has(p.s)&&!A.bum.includes(p.id)){A.bum.push(p.id);explode(L,p)}
    TR.passo(L,dt,PEDREIRA.limite);const T=A.pr;
    if(T&&!T.aj){T.aj=1;T.y=900+(T.y-PEDREIRA.limite.y0-180)/(PEDREIRA.limite.y1-PEDREIRA.limite.y0-360)*620}   // a pedra rola só pelo chão, abaixo do penhasco
    if(T&&T.aj&&L.t-T.t0>=3){T.pq=T.pq||[];for(const p of L.pedras)if(p.estado<2&&p.parte==null&&!T.pq.includes(p.id)&&Math.abs(p.y-T.y)<100+p.r*.5&&Math.abs(p.x-T.x)<100+p.r*.6){T.pq.push(p.id);L.danoPedra(p,160)}}},
  pal:{fundo:'rgba(46,32,16,', sombra:'rgba(60,44,24,', lado:'#6A5030', luz:'rgba(255,240,200,', poeira:[160,130,90]},
  desenharFrente(c,L){if(L.arena&&L.arena.bum)TR.desenhar(c,L,PEDREIRA.limite)},
  inicio:[{x:1150,y:1050},{x:2000,y:1050}],
  entrada:[{x:1170,y:1050},{x:1980,y:1050}],
};

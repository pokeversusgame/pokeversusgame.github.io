// Tide Pool (mapa grande, v106) — pedido dele 13/12: arenas pequenas e sem vida; cada arena vira mapa grande com obstáculos, reações e armadilha.
// Mundo 3200x1800, câmera segue a luta. Fundo = pintura limpa (fundos/px/tidepool.png, 3840x2160): faixa de água turquesa no meio de cima a baixo,
// ilha redonda de areia no centro, duas passarelas de madeira ligando as praias à ilha. A água vem de uma máscara lida da cor da pintura
// (passarelas, ilha e praias ficam de fora sozinhas). Palmeiras, corais, cracas, caixotes, barcos e conchas são figuras soltas (fundos/tidepool/*.png).
// REGRA (08/12, mantida): só tipo Água anda na água (25 por cento mais rápido e MERGULHA no pulo); Voador passa voando; os outros param na margem (motor.js: emAgua).
// REAÇÕES: GELO congela um disco de água (220 px, 10 s) que vira chão andável; FOGO derrete; ELÉTRICO dá choque em quem nada a até 520 px.
// ARMADILHA: gêiseres (círculo de aviso e depois jato de vapor, animação Water Spout) só na areia seca e nas passarelas.
import {mascara,naMasc} from '../mapa.js';
import {camada,desenharGelo,pixelado,rachasEm,faiscas,pontoMasc,semente,img,marcas,aviso,ferir,hyp} from './vivo.js';

const AGUA=mascara('AAAAAAAAWPj//////////z8AAAAAAAAAAAAAAAAAAAD4//////////9/AAAAAAAAAAAAAAAAAAAg/v///////////wEAAAAAAAAAAAAAAAAAkP////////////8HAAAAAAAAAAAAwMAAAID/////////////PwAAAAAAAAAAAACAAQDA/v////////////8AAAAAAAAAAAAAwAAAgP////////////+/BQAAAAAAAAAAAAAAAID/////////////fyEBAAAAAAAAAAAAAADg//////////////9lAAAAAAAAAAAAAAAA4P//////////////kwAAAAAAAAAAAAAAAMD//////////////+8AAAAAAAAAAAAAAADA//////////////8fAAAAAAAAAAAAAAAA4P//////////////HwAAAAAAAAAAAAAAAID//////////////w8AAAAAAAAAAAAAAAAA//////////////8PAAAAAAAAAAAAAAAAAP//////////////AwAAAAAAAAAAAAAAAID//////////////wEAAAAAAAAAAAAAAAAA//////////////8DAAAAAAAAAAAAAAAAgP//////////////BwAAAAAAAAAAAAAAAOD//////////////w8AAAAAAAAAAAAAAADg//////////////8HAAAAAAAAAAAAAAAA8P//////////////FwAAAAAAAAAAAAAAAPD//////////////x8AAAAAAAAAAAAAAADw//////////////8/AAAAAAAAAAAAAAAA4P//////////////PwAAAAAAAAAAAAAAAOD//////////////z8AAAAAAAAAAAAAAADg//////////////8fAAAAAAAAAAAAAAAA4P//////////////PwAAAAAAAAAAAAAAAPD//////////////x8AAAAAAAAAAAAAAADw//////////////8fAAAAAAAAAAAAAAAA+P//////////////PwAAAAAAAAAAAAAAAPD//////////////z8AAAAAAAAAAAAAAADw//////////////8/AAAAAAAAAAAAAAAA8P//////////////PwAAAAAAAAAAAAAAAPD///////77/////z8AAAAAAAAAAAAAAADw///////n9f////8/AAAAAAAAAAAAAAAA+P////8fAOD/////PwAAAAAAAAAAAAAAAPj/////BwDg/////z8AAAAAAAAAAAAAAAD4/////wEAAP7///8/AAAAAAAAAAAAAAAA+P///38AAAD8////PwAAAAAAAAAAAAAAAPD///9/AAAA+P///z8AAAAAAAAAAAAAAADw////HwAAAPD///8fAAAAAAAAAAAAAAAA8P///x8AAADg////HwAAAAAAAAAAAAAAAPD///8PAAAA4P///z8AAAAAAAAAAAAAAADg////BwAAAMD///8fAAAAAAAAAAAAAAAA4P///wMAAACA////DwAAAAAAAAAAAAAAAMD///8DAAAAAP///wcAAAAAAAAAAAAAAACA9//3AQAAAAD/+98XAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACA////AwAAAAD///8HAAAAAAAAAAAAAAAAwP///wMAAAAA////DwAAAAAAAAAAAAAAAMD///8HAAAAgP///wcAAAAAAAAAAAAAAACA////BwAAAMD///8HAAAAAAAAAAAAAAAAwP///w8AAADg////DwAAAAAAAAAAAAAAAOD///8fAAAA4P///x8AAAAAAAAAAAAAAADg////PwAAAPD///8PAAAAAAAAAAAAAAAAwP///38AAAD4////HwAAAAAAAAAAAAAAAOD/////AQAA/v///x8AAAAAAAAAAAAAAADg/////wcAAP////8fAAAAAAAAAAAAAAAA4P////8fAID/////DwAAAAAAAAAAAAAAAOD//////wHw/////w8AAAAAAAAAAAAAAADg//////9f/P////8PAAAAAAAAAAAAAAAA4P//////////////HwAAAAAAAAAAAAAAAOD//////////////w8AAAAAAAAAAAAAAADg//////////////8fAAAAAAAAAAAAAAAA4P//////////////HwAAAAAAAAAAAAAAAOD//////////////w8AAAAAAAAAAAAAAADg//////////////8fAAAAAAAAAAAAAAAAwP//////////////HwAAAAAAAAAAAAAAAMD//////////////x8AAAAAAAAAAAAAAADA//////////////8fAAAAAAAAAAAAAAAAwP//////////////HwAAAAAAAAAAAAAAAMD//////////////x8AAAAAAAAAAAAAAADA//////////////8fAAAAAAAAAAAAAAAAwP//////////////HwAAAAAAAAAAAAAAAMD//////////////x8AAAAAAAAAAAAAAADg//////////////8fAAAAAAAAAAAAAAAAwP//////////////DwAAAAAAAAAAAAAAAMD//////////////z8AAAAAAAAAAAAAAADg//////////////8/AAAAAAAAAAAAAAAA8P//////////////PwAAAAAAAAAAAAAAAPj//////////////x8AAAAAAAAAAAAAAAD4//////////////8HAAAAAAAAAAAAAAAAwP//////////////BwAAAAAAAAAAAAAAAMD//////////////wcAAAAAAAAAAAAAAADA//////////////8PAAAAAAAAAAAAAAAA4P//////////////fwAAAAAAAAAAAAAAAPj//////////////+8AAAAAAAAAQAAAAAD4////////////////AgAAAAAAAIABAADw////////////////vfMAAAAAAAAAAQAA8P//////////////////AQAAAwAAAAAAAP7//////////////////wEAAAAAAAAAAID///////////////////8DAAAAAAAAAADA/8///////////////+f/HwAAAAAAAAAAIIH///////////////8HfxsAAAAAADAACDUA+P//////////////DyD5ASAAAADAAOAvAPj3/////////////w++fuMHAAAAwAHADwDw3/////////////+fPQz/CAAAAIADwA8A8Kv//////////////yPoPwgAAABAAMAHAOjr/v////////////8D/wgAAAAAAABABgDww///////////////J38OAAAAAAAAAAAA8AD///////////9//6/9AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',200,113,16);
const W=3200,H=1800,FUNDO=img('fundos/px/tidepool.png');
const regraAgua=(r,g,b)=>b-r>-8&&g>85&&g-r>12&&b>90;
const RAIO=220, DUR=10, CHOQUE=520, MAXD=6;
let LC=null;   // luta corrente (o frio() da água precisa ler os discos de gelo em L.arena)
const frio=(x,y)=>{const A=LC&&LC.arena;if(!A||!A.discos)return false;for(const d of A.discos)if(d.t>LC.t&&hyp(x-d.x,(y-d.y)*1.15)<RAIO)return true;return false};
const sr=semente(777);
const RACHAS=rachasEm(sr,rn=>pontoMasc(AGUA,rn),70);
const GEI=marcas({nome:'GEYSER',txt:'GEYSER!',cor:'#BFEFFF',anim:'Water Spout',t0:11,ciclo:15,n:2,av:1.6,R:80,frac:.09,chave:'gei'});
const S='fundos/tidepool/';
const pal=(x,y)=>({x,y,r:44,s:'palmeira',q:'palmeira_q',hpMax:360,alto:true});
const cor=(x,y)=>({x,y,r:70,s:'coral',q:'coral_q',hpMax:300});
const cra=(x,y)=>({x,y,r:72,s:'craca',q:'craca_q',hpMax:320});
const cai=(x,y)=>({x,y,r:56,s:'caixote',q:'caixote_q',hpMax:170});
const con=(x,y)=>({x,y,r:62,s:'conchas',q:'conchas_q',hpMax:220});
const PED=[pal(380,330),pal(700,1420),cor(640,560),cai(260,1000),con(420,620),
  pal(2800,330),pal(2500,1420),cra(2560,560),cai(2940,1000),con(2780,640),
  con(1520,690),cor(1670,990),
  cra(1260,330),cor(1960,1380)];
// barcos: 3 círculos (o do meio tem a figura; as pontas são "parte" dele e quebram junto)
for(const [x,y] of [[560,1150],[2640,1150]]){const i=PED.length;PED.push({x,y,r:56,s:'barco',q:'barco_q',hpMax:260});PED.push({x:x-86,y:y+8,r:44,parte:i},{x:x+86,y:y-8,r:44,parte:i})}

export const PISCINA = {
  nome:'Tide Pool', W, H, fundo:'fundos/px/tidepool.png',
  regra:'BIG MAP · ONLY WATER TYPES SWIM · ICE FREEZES WATER · GEYSERS', evento:'nenhum',
  limite:{x0:150, y0:100, x1:3050, y1:1650},
  alto:[], penhasco:[], rampas:[],
  agua:{masc:AGUA, frio},
  sprites:{palmeira:{src:S+'palmeira.png',w:300,ay:.95,alto:true},coral:{src:S+'coral.png',w:230,ay:.8},craca:{src:S+'craca.png',w:220,ay:.8},
    caixote:{src:S+'caixote.png',w:165,ay:.8},barco:{src:S+'barco.png',w:310,ay:.7},conchas:{src:S+'conchas.png',w:210,ay:.75},
    palmeira_q:{src:S+'palmeira_q.png',w:360,ay:.7},coral_q:{src:S+'coral_q.png',w:245,ay:.75},craca_q:{src:S+'craca_q.png',w:240,ay:.75},
    caixote_q:{src:S+'caixote_q.png',w:210,ay:.75},barco_q:{src:S+'barco_q.png',w:310,ay:.75},conchas_q:{src:S+'conchas_q.png',w:175,ay:.75}},
  pedras:PED,
  // caminho seco de um lado ao outro (IA de quem não nada): praia esquerda → passarela → ilha → passarela → praia direita
  caminho:[{x:420,y:850},{x:760,y:850},{x:1100,y:850},{x:1600,y:850},{x:2100,y:850},{x:2440,y:850},{x:2780,y:850}],
  iniciar(L){LC=L;const A=L.arena={};A.discos=[];A.choque={x:0,y:0,t:0};GEI.iniciar(A)},
  aoGolpe(L,g,x,y,por,R){LC=L;const A=L.arena;if(!A||!A.discos)return;
    // ponto do golpe que está na água (centro ou 8 pontos a 70 por cento do raio)
    let pa=null;for(const [px,py] of [[x,y],...Array.from({length:8},(_,i)=>[x+Math.cos(i*.785)*R*.7,y+Math.sin(i*.785)*R*.7])]){if(naMasc(AGUA,px,py)||frio(px,py)){pa=[px,py];break}}
    if(g.t==='ICE'){if(!pa)return;if(A.discos.some(d=>d.t>L.t&&hyp(d.x-pa[0],d.y-pa[1])<RAIO*.35))return;
      const v=A.discos.findIndex(d=>d.t<=L.t);const d={x:Math.round(pa[0]),y:Math.round(pa[1]),t:L.t+DUR};
      if(v>=0)A.discos[v]=d;else if(A.discos.length<MAXD)A.discos.push(d);else{let k=0;A.discos.forEach((q,i)=>{if(q.t<A.discos[k].t)k=i});A.discos[k]=d}
      aviso(L,por,'FROZEN!','#BFEFFF')}
    else if(g.t==='FIRE'){let n=0;for(const d of A.discos)if(d.t>L.t&&hyp(d.x-x,d.y-y)<RAIO+R*.7){d.t=0;n++}if(n)aviso(L,por,'MELTED','#FFB070')}
    else if(g.t==='ELECTRIC'&&pa&&L.t>A.choque.t){A.choque={x:Math.round(x),y:Math.round(y),t:L.t+1.2};
      for(const f of L.f){if(!f.vivo||f.fora||f.z>2||f.sub||f.fluido!=='agua'||f.iframes>0)continue;if(hyp(f.x-x,f.y-y)>CHOQUE)continue;
        ferir(L,f,.08,por);aviso(L,f,'SHOCK!','#FFE14A');if(!f.cond&&L.rnd()<.3)L.condicao(f,'par',por)}}},
  passo(L,dt){LC=L;if(!L.arena)return;GEI.passo(L,dt,PISCINA.limite,(x,y)=>!naMasc(AGUA,x,y)&&!frio(x,y))},
  semMarca(x,y){return naMasc(AGUA,x,y)},
  pal:{fundo:'rgba(60,46,22,', sombra:'rgba(110,90,50,', lado:'#8A6A3A', luz:'rgba(255,248,220,', poeira:[214,190,140]},
  desenharChao(c,L){const A=L.arena;if(!A||!A.discos)return;const cam=camada(FUNDO,'tidepool',W,H,regraAgua,null,0);
    for(const d of A.discos){const r=d.t-L.t;if(r<=0)continue;const al=Math.min(1,(DUR-r)*2.5)*Math.min(1,r*3);
      pixelado(c,d.x-RAIO,d.y-RAIO,d.x+RAIO,d.y+RAIO,k=>{k.beginPath();k.ellipse(d.x,d.y,RAIO,RAIO/1.15,0,0,6.283);k.clip();
        desenharGelo(k,cam,W,H,al,RACHAS.filter(g=>g.length&&hyp(g[0][0]-d.x,g[0][1]-d.y)<RAIO*1.1))})}
    const ch=A.choque;if(ch&&ch.t-L.t>.6){c.save();c.globalAlpha=Math.min(1,(ch.t-L.t-.6)*2);faiscas(c,()=>pontoMasc(AGUA,Math.random,(x,y)=>hyp(x-ch.x,y-ch.y)<CHOQUE&&!frio(x,y)),16);c.restore()}},
  desenharFrente(c,L){if(!L.arena)return;GEI.desenhar(c,L)},
  inicio:[{x:1180,y:850},{x:2020,y:850}],
  entrada:[{x:1200,y:850},{x:2000,y:850}],
};

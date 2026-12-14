// Caldera (mapa grande, v106). Mundo 3200x1800, câmera segue a luta. Fundo = chão pintado (fundos/px/caldera.png, 3840x2160);
// espinhos de obsidiana, basaltos, árvores queimadas, cristais, magma e fumarolas são figuras soltas (fundos/caldera/*.png): quebradas, deixam o entulho.
// LAVA lida da cor da pintura (máscara); as duas pontes de pedra ficam fora dela. Lava queima (3% da vida a cada 0,5 s e 3% de chance de queimar);
// Fogo é imune e mais rápido nela (regra do motor). EVENTO: erupção (bombas de lava, poças que viram crosta).
// REAÇÕES: ÁGUA ou GELO resfria uma mancha de lava (~220 px) por 10 s, que vira crosta andável; FOGO numa fumarola ou no magma a faz estourar e ferir em volta
// (também estoura se for quebrada por qualquer golpe).
import {mascara,naMasc} from '../mapa.js';
import {camada,pixelado,ferir,aviso,img,hyp,noChao} from './vivo.js';

const LAVA=mascara('AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD4//8AAAAAAAAAAAAAAAAAAAAAAAAAAAAA8P//AgAAAAAAAAAAAAAAAAAA/gAAAAAAAOAf/wMAAAAAAAAAAAAAAAAAkP8HAAAAAADgf/4HAAAAAAAAAAAAAAAAAMD/HwAAAAAAwP//BwAAAAAAAAAAAAAAAAD8/38AAAAAAID//wcAAAAAAAAAAAAAAAAA////AAAAAACA//sOAAAAAAAAAAAAAAAAAP3//wAAAAAAAP3/GQAAAAAAAAAAAAAAAAD///8AAAAAAAD//x8AAAAAAAAAAAAAAAAA////AQAAAAAAzv8fAAAAAAAAAAAAAAAAgP///wEAAAAAAP7/PwAAAAAAAAAAAAAAAID///8DAAAAAAD+/x8AAAAAAAAAAAAAAACA////AQAAAAAAzP8fAAAAAAAAAAAAAAAA4P///wMAAAAAAPz/HwAAAAAAAAAAAAAAAOD///8BAAAAAAD8/w8AAAAAAAAAAAAAAADg////AQAAAAAA/P8PAAAAAAAAAAAAAAAAwP///wAAAAAAAAAAAAAAAAAAAAAAAAAAAID///8AAAAAAAAAAAAAAAAAAAAAAAAAAAAA//9/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAP//PwAAAAAAAAAAAAAAAAAAAAAAAAAAAAD8/x8AAAAAAAAAAAAAAAAAAAAAAAAAAAAA/P8PAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPj/BwAAAAAAAAAAAAAAAAAAAAAAAAAAAADg/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAF4BAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADA/zEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwP8nAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/PwAAAAAAAAAAAAAAAAAAAAAAAAAAAACA/v8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAgP3/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD//wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP//AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD//wEAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//8BAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP//AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAD//wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP//AAAAAAAAAAAAAAAAAAAAAAAAAAAAAID/fwAAAAAAAAAAAAAAAAAAAAAAAAAAAACA/38AAAAAAAAAAAAAAAAAAAAAAAAAAAAAQP9/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAMD3PwAAAAAAAAAAAAAAAAAAAAAAAAAAAACA+T8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAoPwfAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPD/HwAAAAAAAAAAAAAAAAAAAAAAAAAAAABw/A8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAuP8HAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIz/BwAAAAAAAAAAAAAAAAAAAAAAAAAAAADO/wMAAAAAAAAAAAAAAAAAAAAAAAAAAAAA7v8DAAAAAAAAAAAAAAAAAAAAAAAAAAAAgP7/AQAAAAAAAAAAAAAAAAAAAAAAAAAAAIA//wEAAAAAAAAAAAAAAAAAAAAAAAAAAACA//8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAwP//AAAAAAAAAAAAAAAAAAAAAAAAAAAAAMD/fwAAAAAAAAAAAAAAAAAAAAAAAAAAAADA/38AAAAAAAAAAAAAAAAAAAAAAAAAAAAAwP9/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAID//wAAAAAAAAAAAAAAAAAAAAAAAAAAAACA//8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAgP//AAAAAAAAAAAAAAAAAAAAAAAAAAAAAID//wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP7/AQAAAAAAAAAAAAAAAAAAAAAAAAAAAADE9wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAfwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP8bAAAAAAAAAAAAAAAAAAAAAAAAAAAAAODvPwAAAAAAAAAAAAAAAAAAAAAAAAAAAAD4/f8AAAAAAAAAAAAAAAAAmP8fAAAAAAAA/v//AAAAAAAAAAAAAAAAAID/PwAAAAAAAP///wAAAAAAAAAAAAAAAAD4//8AAAAAAAD+//8BAAAAAAAAAAAAAAAA8P98AAAAAAAA////AwAAAAAAAAAAAAAAAPj/PwAAAAAAgP///wcAAAAAAAAAAAAAAADw//8AAAAAAID///8PAAAAAAAAAAAAAAAA8P//AQAAAACA////BwAAAAAAAAAAAAAAAOD//wcAAAAAwP///wcAAAAAAAAAAAAAAADg//8HAAAAAMD///8HAAAAAAAAAAAAAAAAwP//BwAAAADg////AwAAAAAAAAAAAAAAAED//wsAAAAA4P///wMAAAAAAAAAAAAAAACA//8PAAAAAMD///8BAAAAAAAAAAAAAAAAAP//HwAAAACA////AQAAAAAAAAAAAAAAAAD//y8AAAAAAP///wAAAAAAAAAAAAAAAAAA/v9/AAAAAAD+//8AAAAAAAAAAAAAAAAAAP7//wAAAAAA/v8/AAAAAAAAAAAAAAAAAAD6//8BAAAAAPj/PwAAAAAAAAAAAAAAAAAA+P//AQAAAAD4/x8AAAAAAAAAAAAAAAAAAPD//wMAAAAA4P8HAAAAAAAAAAAAAAAAAADw//8HAAAAAAD/AAAAAAAAAAAAAAAAAAAA8P//DwAAAAAAAAAAAAAAAAAAAAAAAAAAAOD//x8AAAAAAAAAAAAAAAAAAAAAAAAAAABA//8fAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP//PwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',200,113,16);
const W=3200,H=1800,FUNDO=img('fundos/px/caldera.png');
const regraLava=(r,g,b)=>r>180&&g>40&&g<215&&b<75&&r-b>130;
const corpoLava=(x,y)=>naMasc(LAVA,x,y)?0:-1;
// referência à luta corrente (o motor chama lava.frio(x,y) sem passar a luta); o estado em si fica em L.arena
let LC=null;
const RFRIO=110,DUR_FRIO=10,MAX_FRIO=8;
const frio=(x,y)=>{const A=LC&&LC.arena;if(!A||!A.crosta)return false;const t=LC.t;return A.crosta.some(c=>c.ate>t&&hyp(c.x-x,c.y-y)<c.r)};

const S='fundos/caldera/';
const esp=(x,y)=>({x,y,r:44,s:'espinho',q:'espinho_q',hpMax:360,alto:true});
const bas=(x,y)=>({x,y,r:68,s:'basalto',q:'basalto_q',hpMax:320});
const arv=(x,y)=>({x,y,r:38,s:'arvore',q:'arvore_q',hpMax:240,alto:true});
const cri=(x,y)=>({x,y,r:48,s:'cristal',q:'cristal_q',hpMax:220});
const mag=(x,y)=>({x,y,r:60,s:'magma',q:'magma_q',hpMax:200});
const fum=(x,y)=>({x,y,r:48,s:'fumarola',q:'fumarola_q',hpMax:200,alto:true});
const PED=[esp(700,700),bas(1100,540),arv(450,1000),cri(800,1250),mag(800,470),fum(1150,1350),bas(540,1380),bas(1130,1130),arv(1000,300),
  esp(2500,560),bas(2300,640),arv(2800,880),cri(2450,1150),mag(2150,1250),fum(2600,360),bas(2900,1150),arv(2150,320),esp(2250,1480)];
const REAGE=new Set(['fumarola','magma']);

// estouro de fumarola/magma: fere em volta (Fogo não sofre), joga longe e quebra os vizinhos
function estoura(L,p){const R=165;L.emit({tipo:'lavaCai',x:p.x,y:p.y,R});L.emit({tipo:'mapaFx',anim:'Rock Blast',x:p.x,y:p.y});
  for(const f of L.f){if(!noChao(f)||f.iframes>0)continue;const d=hyp(f.x-p.x,(f.y-p.y)/.7);if(d>R+f.raio*.3)continue;
    if(f.tipos.includes('FIRE')){aviso(L,f,'IMMUNE','#FFB070');continue}
    ferir(L,f,.1);aviso(L,f,'ERUPTED!','#FF8A3A');f.caido=Math.max(f.caido||0,.4);const a=Math.atan2(f.y-p.y,f.x-p.x);f.kx=Math.cos(a)*260;f.ky=Math.sin(a)*260;
    if(!f.cond&&L.rnd()<.25)L.condicao(f,'brn',null)}
  for(const q of L.pedras)if(q!==p&&q.estado<2&&q.parte==null&&hyp(q.x-p.x,q.y-p.y)<R+q.r)L.danoPedra(q,90)}

export const CALDEIRA = {
  nome:'The Caldera', W, H, cavavel:true, fundo:'fundos/px/caldera.png',
  regra:'BIG MAP · LAVA BURNS · WATER OR ICE CRUSTS LAVA · FIRE BLOWS VENTS · ERUPTIONS', evento:'erupcao',
  limite:{x0:230, y0:150, x1:2990, y1:1600},
  alto:[], penhasco:[], rampas:[],
  lava:{masc:LAVA, frio},
  sprites:{espinho:{src:S+'espinho.png',w:230,ay:.9,alto:true},basalto:{src:S+'basalto.png',w:240,ay:.78},arvore:{src:S+'arvore.png',w:250,ay:.93,alto:true},
    cristal:{src:S+'cristal.png',w:210,ay:.85},magma:{src:S+'magma.png',w:240,ay:.78},fumarola:{src:S+'fumarola.png',w:200,ay:.88,alto:true},
    espinho_q:{src:S+'espinho_q.png',w:290,ay:.72},basalto_q:{src:S+'basalto_q.png',w:290,ay:.72},arvore_q:{src:S+'arvore_q.png',w:270,ay:.72},
    cristal_q:{src:S+'cristal_q.png',w:270,ay:.72},magma_q:{src:S+'magma_q.png',w:290,ay:.72},fumarola_q:{src:S+'fumarola_q.png',w:260,ay:.72}},
  pedras:PED,
  iniciar(L){LC=L;L.arena={crosta:[],est:[]}},
  aoGolpe(L,g,x,y,por,R){const A=L.arena;if(!A)return;
    if(g.t==='WATER'||g.t==='ICE'){   // resfria a mancha de lava atingida
      let alvo=null;for(const [px,py] of [[x,y],...Array.from({length:8},(_,i)=>[x+Math.cos(i*.785)*R*.7,y+Math.sin(i*.785)*R*.7])])
        if(naMasc(LAVA,px,py)&&!frio(px,py)){alvo=[px,py];break}
      if(alvo){A.crosta.push({x:Math.round(alvo[0]),y:Math.round(alvo[1]),r:RFRIO,t0:L.t,ate:L.t+DUR_FRIO});if(A.crosta.length>MAX_FRIO)A.crosta.shift();aviso(L,por,'LAVA CRUSTED!','#BFE6FF')}}
    else if(g.t==='FIRE'){for(const p of L.pedras)if(p.estado<2&&REAGE.has(p.s)&&hyp(p.x-x,p.y-y)<p.r+R*.8)L.danoPedra(p,p.hpMax*.55)}},
  passo(L,dt){const A=L.arena;if(!A||!A.est)return;
    for(const p of L.pedras)if(p.estado===2&&REAGE.has(p.s)&&!A.est.includes(p.id)){A.est.push(p.id);estoura(L,p)}
    if(A.crosta.length&&A.crosta[0].ate<L.t-2)A.crosta.shift()},
  semMarca(x,y){return naMasc(LAVA,x,y)},
  pal:{fundo:'rgba(26,16,12,', sombra:'rgba(30,20,16,', lado:'#3A2A22', luz:'rgba(255,200,140,', poeira:[96,80,72]},
  // crosta: escurece só a lava (camada lida da pintura) dentro da mancha resfriada
  desenharChao(c,L){const A=L.arena;if(!A||!A.crosta||!A.crosta.length)return;
    for(const m of A.crosta){const r=m.ate-L.t;if(r<=0)continue;const cam=camada(FUNDO,'caldera',W,H,regraLava,corpoLava,0,[46,38,36]);if(!cam)continue;
      const ga=Math.min(1,(L.t-m.t0)*3)*Math.min(1,r/1.5)*.92;
      pixelado(c,m.x-m.r,m.y-m.r,m.x+m.r,m.y+m.r,k=>{k.globalAlpha=ga;k.beginPath();k.arc(m.x,m.y,m.r,0,6.283);k.clip();k.drawImage(cam,0,0,W,H)})}},
  inicio:[{x:1100,y:900},{x:1950,y:900}],
  entrada:[{x:1120,y:900},{x:1930,y:900}],
};

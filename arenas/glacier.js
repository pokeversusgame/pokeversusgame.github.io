// Glacier (mapa grande, v106) — pedido dele 13/12: arenas pequenas e sem vida; cada arena vira mapa grande com obstáculos, reações e armadilha.
// Mundo 3200x1800, câmera segue a luta. Fundo = pintura limpa (hd/glacier.webp, 1067x600): grande lâmina de gelo azul no centro, neve em volta.
// O gelo vem de uma máscara lida da cor da pintura; pinheiros, blocos de gelo, pedras, cristais e rochas são figuras soltas (hd/glacier/*.webp).
// REGRA (11/12, mantida): o gelo escorrega para quem NÃO é do tipo Gelo; Gelo patina 25 por cento mais rápido. A neve em volta é chão normal.
// REAÇÕES: FOGO derrete uma mancha do gelo em lama/água rasa por 15 s (mais lenta, sem escorregar); GELO recongela.
// ARMADILHAS: estalactites de gelo caem em círculos de aviso (Icicle Crash) e, de vez em quando, uma bola de neve atravessa o mapa.
import {mascara,naMasc} from '../mapa.js';
import {camada,pintaCam,pixelado,faixa,marcas,aviso,img,hyp,mancha} from './vivo.js';

const GELOM=mascara('AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADADwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA+D8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPx/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD+/wAAAAAAAAAAAAAAAAAAAAAAAAAAAPjP//8AAAAAAAAAAAAAAAAAAAAAAAAAAAD+////AAAAAAAAAAAAAAAAAAAAAAAAAACA/////wAAAAAAAAAAAAAAAAAAAAAA4AMAwP///94BAAAAAAAAAAAAAAAAAAAAAP4PAOD/////HwAAAAAAAAAAAAAAAAAAAID/PwD4//////8XAAAAAAAAAAAAAAAAAADg//8G/v///////x8AAAAAAAAAAAAAAAAA/v//////////////AAAAAAAAAAAAAAAAAP///////////5///wcAAAAAAAAAAAAAAOD/////////////////AAAAAAAAAAAAAADw/////////////////wMAAAAAAAAAAAAA+P/////9//////////8HAAAAAAAAAAAAAPj//////v//////////DwAAAAAAAAAAAAD4/////////////////w8AAAAAAAAAAAAA+P////////////+///8PAAAAAAAAAAAAAPj////////////9////HwAAAAAAAAAAAAD8/////////////9///x8AAAAAAAAAAAAA/v/////////////v//8fAAAAAAAAAAAAgP/////v////////////DwAAAAAAAAAAAP//////9////////////wcAAAAAAAAAAMD///////////////////8BAAAAAAAAAADw//////////////////9/AAAAABAAAAAA+P//////////////////PwAAAAAgAAAAAPz//////////////////x8AAAAAAAAAAAD8//////////////9///8LAAAAAAAAAAAA/P//////////////////DwAAAAAAAAAAAP7//////////////////w8AAAAAAAAAAAD///////////////+///8PAAAAAAAAAAAA////////////////3///DwAAAAAAAAAA4P///////////////////w8AAAAAAAAAAPD///////////////////8fAAAAAAAAAAD8////////////////////PwAAAAAAAAAAfP///////////////////38AAAAAAAAAAN7/////////////////////DwAAAAAAAAD+//////////////////////8AAAAAAAAA/v//////////////////////BwAAAAAAAP7///9//////////////////x8AAAAAAAD+////f/7///////////////8/AAAAAAAA/v///3//////////////////PwAAAAAAAPz///8P/v///////////////38AAAAAAAD4////H/z/////////////////AAAAAAAA4P///xn8/////////////////wAAAAAAAID///+D/P////////////////8AAAAAAAAA/v//B///////////////////AAAAAAAAAPj//4///////////////////wAAAAAAAADw//8v//////////////////8AAAAAAAAA4P//d/z///////////////9/AAAAAAAAAPD///P+////////////////PwAAAAAAAADg///77P///////////////x8AAAAAAAAA4P///3/+//////////////8HAAAAAAAAAOD///3///////////////9/AAAAAAAAAADw///+//////////////+/PwAAAAAAAAAA8P///////////////////x8AAAAAAAAAAPD/f/////////////////8fAAAAAAAAAADw/7//////////////////HwAAAAAAAAAA8P/f////////////9////x8AAAAAAAAAAPD/3/////////////////cfAAAAAAAAAADg//f/////////////////HwAAAAAAAAAAwP/z////////////APj//w8AAAAAAAAAAAD+5///////////BwDA//8HAAAAAAAAAAAAAP//////////HwAAAP//AwAAAAAAAAAAAAD+/////////wcAAAD+/wEAAAAAAAAAAAAA/v////////8DAAAAwH8AAAAAAAAAAAAAAPz/+//8////AQAAAAAAAAAAAAAAAAAAAAD4/+cB4P///wAAAAAAAAAAAAAAAAAAAAAAgN8BAID///8AAAAAAAAAAAAAAAAAAAAAAAAAAACA//8/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAP//HwAAAAAAAAAAAAAAAAAAAAAAAAAAAAD//w8AAAAAAAAAAAAAAAAAAAAAAAAAAAAA/P8DAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',200,113,16);
const W=3200,H=1800,FUNDO=img('hd/glacier.webp');
const regraGelo=(r,g,b)=>b-r>62&&g>180&&b>215;
const RAIO=170, DUR=15, MAXD=6;
// ---- números (ajustáveis) ----
const ADER_GELO=.1;      // aderência do não-Gelo no gelo (1 = normal)
const VEL_GELO=1.25;     // Gelo patina 25 por cento mais rápido
const VEL_LAMA=.72;      // mancha derretida: mais lenta para todo mundo (Gelo um pouco menos)
const KB_EXTRA=2;        // empurrão desliza mais no gelo: devolve KB_EXTRA*1,5 por segundo do amortecimento (7/s) do motor, só p/ não-Gelo
const gelo=f=>f.tipos.includes('ICE');
const lama=(L,f)=>{const A=L.arena;if(!A||!A.derret)return false;for(const d of A.derret)if(d.t>L.t&&hyp(f.x-d.x,(f.y-d.y)*1.15)<RAIO)return true;return false};

const ICI=marcas({nome:'ICICLES',txt:'ICICLE!',cor:'#9FD8FF',anim:'Icicle Crash',t0:10,ciclo:17,n:3,av:1.6,R:80,frac:.1,cond:'frz',chCond:.12,poupa:gelo,chave:'ici'});
const BOLA=faixa({nome:'SNOWBALL',txt:'SNOWBALL!',cor:'#DDEEFF',src:'hd/glacier/bola.webp',w:170,h:170,t0:24,ciclo:30,av:3,vel:620,frac:.1,estilo:'gira',chave:'bl'});
const S='hd/glacier/';
const pin=(x,y,s='pinheiro')=>({x,y,r:44,s,q:s+'_q',hpMax:360,alto:true});
const blo=(x,y)=>({x,y,r:78,s:'bloco',q:'bloco_q',hpMax:420,alto:true});
const ped=(x,y)=>({x,y,r:68,s:'pedra',q:'pedra_q',hpMax:320});
const cri=(x,y)=>({x,y,r:70,s:'cristais',q:'cristais_q',hpMax:300,alto:true});
const pge=(x,y)=>({x,y,r:72,s:'pedra_gelo',q:'pedra_gelo_q',hpMax:340});
const PED=[pin(260,420),pin(2980,330),pin(320,1330,'pinheiro2'),pin(2950,1150,'pinheiro2'),pin(1500,1580,'pinheiro2'),
  ped(700,1520),ped(2400,1520),ped(1200,230),ped(2200,260),
  blo(1450,620),cri(1700,990),pge(2300,700),blo(2300,1060),cri(900,1100),pge(1300,1200)];

export const GLACIER = {
  nome:'Glacier', W, H, fundo:'hd/glacier.webp', regra:'BIG MAP · ICE SLIDES · FIRE MELTS ICE · FALLING ICICLES', evento:'nenhum',
  limite:{x0:150, y0:120, x1:3050, y1:1650},
  alto:[], penhasco:[], rampas:[],
  sprites:{pinheiro:{src:S+'pinheiro.webp',w:290,ay:.95,alto:true},pinheiro2:{src:S+'pinheiro2.webp',w:250,ay:.95,alto:true},
    bloco:{src:S+'bloco.webp',w:270,ay:.8,alto:true},pedra:{src:S+'pedra.webp',w:230,ay:.8},cristais:{src:S+'cristais.webp',w:250,ay:.82,alto:true},pedra_gelo:{src:S+'pedra_gelo.webp',w:250,ay:.8},
    pinheiro_q:{src:S+'pinheiro_q.webp',w:260,ay:.7},pinheiro2_q:{src:S+'pinheiro2_q.webp',w:240,ay:.7},bloco_q:{src:S+'bloco_q.webp',w:270,ay:.75},
    pedra_q:{src:S+'pedra_q.webp',w:240,ay:.75},cristais_q:{src:S+'cristais_q.webp',w:250,ay:.75},pedra_gelo_q:{src:S+'pedra_gelo_q.webp',w:270,ay:.75}},
  pedras:PED,
  zonas:[{tipo:'gelo', masc:GELOM}],
  regras:{
    gelo:{
      vel:(L,f)=>lama(L,f)?(gelo(f)?.85:VEL_LAMA):gelo(f)?VEL_GELO:1,
      aderencia:(L,f)=>lama(L,f)?1:gelo(f)?1:ADER_GELO,
      // empurrão desliza mais longe no gelo (só não-Gelo, e não na lama): devolve parte do amortecimento que o motor aplica depois
      passo:(L,f,dt)=>{if(gelo(f)||lama(L,f))return;const m=Math.hypot(f.kx,f.ky);if(m>2){const g=1+dt*KB_EXTRA*1.5;f.kx*=g;f.ky*=g}},
    },
  },
  iniciar(L){const A=L.arena={};A.derret=[];ICI.iniciar(A);BOLA.iniciar(A)},
  aoGolpe(L,g,x,y,por,R){const A=L.arena;if(!A||!A.derret)return;
    const noGelo=(px,py)=>naMasc(GELOM,px,py);
    if(g.t==='FIRE'){
      // só derrete se a área do golpe toca o gelo; a mancha nasce no ponto do golpe que está no gelo
      let pa=null;for(const [px,py] of [[x,y],...Array.from({length:8},(_,i)=>[x+Math.cos(i*.785)*R*.7,y+Math.sin(i*.785)*R*.7])])if(noGelo(px,py)){pa=[px,py];break}
      if(!pa||A.derret.some(d=>d.t>L.t&&hyp(d.x-pa[0],d.y-pa[1])<RAIO*.35))return;
      const d={x:Math.round(pa[0]),y:Math.round(pa[1]),t:L.t+DUR},v=A.derret.findIndex(q=>q.t<=L.t);
      if(v>=0)A.derret[v]=d;else if(A.derret.length<MAXD)A.derret.push(d);else{let k=0;A.derret.forEach((q,i)=>{if(q.t<A.derret[k].t)k=i});A.derret[k]=d}
      aviso(L,por,'MELTED','#FFB070')}
    else if(g.t==='ICE'){let n=0;for(const d of A.derret)if(d.t>L.t&&hyp(d.x-x,d.y-y)<RAIO+R*.7){d.t=0;n++}if(n)aviso(L,por,'REFROZEN','#BFEFFF')}},
  passo(L,dt){if(!L.arena)return;ICI.passo(L,dt,GLACIER.limite);BOLA.passo(L,dt,GLACIER.limite)},
  pal:{ fundo:'rgba(30,60,110,', sombra:'rgba(60,100,150,', lado:'#7FB0D8', luz:'rgba(235,248,255,', poeira:[220,236,248] },
  desenharChao(c,L){const A=L.arena;if(!A||!A.derret)return;const cam=camada(FUNDO,'glacier',W,H,regraGelo,null,0);
    for(const d of A.derret){const r=d.t-L.t;if(r<=0)continue;const al=Math.min(1,(DUR-r)*1.2)*Math.min(1,r*.8);
      if(cam)pixelado(c,d.x-RAIO,d.y-RAIO,d.x+RAIO,d.y+RAIO,k=>mancha(k,d.x,d.y,RAIO,RAIO/1.15,'#F4FCFF',k=>{k.globalAlpha=.94*al;pintaCam(k,cam,W,H);k.globalCompositeOperation='source-atop';
        // brilho de água rasa: anéis de 1 pixel
        k.globalAlpha=.25*al;k.strokeStyle='#CFEFFF';k.lineWidth=3;for(let i=0;i<2;i++){const u=(L.t*.35+i*.5)%1;k.beginPath();k.ellipse(d.x,d.y,RAIO*u,RAIO*u/1.15,0,0,6.283);k.stroke()}}))}},
  desenharFrente(c,L){if(!L.arena)return;ICI.desenhar(c,L);BOLA.desenhar(c,L,GLACIER.limite)},
  inicio:[{x:1150,y:830},{x:2000,y:830}],
  entrada:[{x:1170,y:830},{x:1980,y:830}],
};

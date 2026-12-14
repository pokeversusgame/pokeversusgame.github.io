// Desert (mapa grande, v106) — pedido dele 13/12: "arenas pequenas e sem vida". Mundo 3200x1800, câmera segue a luta.
// Fundo = pintura limpa (fundos/px/desert.png, 3840x2160). Cactos, arenito, crânio, pilares e arbustos secos são figuras soltas
// (fundos/desert/*.png): ficam em pé na frente/atrás dos lutadores e, quebrados, deixam o entulho no lugar.
// REGRA (mantida): TEMPESTADE DE AREIA aos 20 s e a cada 30 s, dura 8 s; quem não é Pedra, Terra ou Aço perde 1,5% da vida por segundo (nunca mata).
// Terra anda 20% mais rápido na areia e pode cavar.
// TERRENO: dois REDEMOINHOS de areia movediça (elipses medidas sobre os pintados): puxam para o centro e deixam lento (Terra é imune);
// OÁSIS (máscara lida da cor da água): quem não é Água anda 30% mais devagar, Água 25% mais rápido.
// REAÇÕES: GELO congela o oásis (anda-se por cima, escorregando; Fogo derrete); ELÉTRICO na água dá choque; FOGO num arbusto seco
// o queima e solta uma chama curta que pode pular para o arbusto vizinho.
// ARMADILHA: bola de feno (tumbleweed) cruzando o mapa numa faixa (de 20 em 20 s).
import {mascara,naMasc} from '../mapa.js';
import {aguaViva,faixa,camada,desenharGelo,rachasEm,faiscas,pontoMasc,semente,img,ferir,aviso,noChao,naElip,espiral,fogoNaElipse,hyp} from './vivo.js';

const OASIS=mascara('AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAmAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPw/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD//wAAAAAAAAAAAAAAAAAAAAAAAAAAAACA//8DAAAAAAAAAAAAAAAAAAAAAAAAAAAAgP//BwAAAAAAAAAAAAAAAAAAAAAAAAAAAMD//w8AAAAAAAAAAAAAAAAAAAAAAAAAAADA//8PAAAAAAAAAAAAAAAAAAAAAAAAAAAA4P//HwAAAAAAAAAAAAAAAAAAAAAAAAAAAMD//x8AAAAAAAAAAAAAAAAAAAAAAAAAAADA//8/AAAAAAAAAAAAAAAAAAAAAAAAAAAA4P//fwAAAAAAAAAAAAAAAAAAAAAAAAAAAMD//38AAAAAAAAAAAAAAAAAAAAAAAAAAADA////AAAAAAAAAAAAAAAAAAAAAAAAAAAAwP///wEAAAAAAAAAAAAAAAAAAAAAAAAAAMD///8BAAAAAAAAAAAAAAAAAAAAAAAAAACA////AQAAAAAAAAAAAAAAAAAAAAAAAAAAAP///wEAAAAAAAAAAAAAAAAAAAAAAAAAAAD+//8BAAAAAAAAAAAAAAAAAAAAAAAAAAAA+P//AAAAAAAAAAAAAAAAAAAAAAAAAAAAAPD//wAAAAAAAAAAAAAAAAAAAAAAAAAAAADA/38AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP8fAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD8BwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',200,113,16);
const W=3200,H=1800,FUNDO=img('fundos/px/desert.png');
const corpo=(x,y)=>naMasc(OASIS,x,y)?0:-1;
const regraAgua=(r,g,b)=>b>r+40&&b>g-30&&b>90;
const AG=aguaViva({corpo,n:1,fluido:true,seca:true});
const TR=faixa({nome:'TUMBLEWEED',txt:'TUMBLED!',src:'fundos/desert/feno.png',w:190,h:190,estilo:'gira',chave:'tr',t0:15,ciclo:20,vel:620,frac:.09});
const sr=semente(5151);
const RACHAS=[rachasEm(sr,rn=>pontoMasc(OASIS,rn),14)];
const CH=espiral(9,sr);
// redemoinhos (areia movediça): elipses medidas sobre os dois pintados
const REDE=[{x:2570,y:365,rx:230,ry:165},{x:1595,y:880,rx:225,ry:180}];
const IMUNE=['ROCK','GROUND','STEEL'];
const tem=(f,l)=>l.some(t=>f.tipos.includes(t));
const T0=20,CICLO=30,DURA=8,DANO_S=.015,VEL_TERRA=1.2;
export const tempestade=t=>t>=T0&&((t-T0)%CICLO)<DURA;
const PUXA_MIN=70,PUXA_MAX=210,VEL_AREIA_MOVEDICA=.55,FOGO_DUR=3,FOGO_E={rx:120,ry:75};
const S='fundos/desert/';
// obstáculos
const cac=(x,y)=>({x,y,r:40,s:'cacto',q:'q_cacto',hpMax:240,alto:true});
const are=(x,y)=>({x,y,r:80,s:'arenito',q:'q_arenito',hpMax:330});
const cra=(x,y)=>({x,y,r:50,s:'cranio',q:'q_cranio',hpMax:180});
const cab=(x,y)=>({x,y,r:44,s:'cacto_bola',q:'q_cacto_bola',hpMax:200});
const pil=(x,y)=>({x,y,r:46,s:'pilar',q:'q_pilar',hpMax:260,alto:true});
const arb=(x,y)=>({x,y,r:42,s:'arbusto',q:'q_arbusto',hpMax:100,alto:false});
const PED=[cac(620,430),cac(2050,1470),cac(2910,930),
  are(1040,470),are(2300,1010),are(2720,1500),
  cra(880,1080),cra(2000,290),
  cab(1330,1380),cab(1950,640),
  pil(480,900),pil(2860,1280),pil(1560,330),
  arb(2400,720),arb(2570,850),arb(1000,1290),arb(1190,1200),arb(1480,1560),arb(2130,1190)];
const redeIdx=(x,y)=>REDE.findIndex(e=>naElip(x,y,e));

export const DESERTO = {
  nome:'Desert', W, H, cavavel:true, fundo:'fundos/px/desert.png',
  regra:'BIG MAP · SANDSTORMS · QUICKSAND PULLS · FIRE BURNS BUSHES AND DRIES THE OASIS · TUMBLEWEEDS · WIND BLOWS THEM BACK', evento:'nenhum',
  limite:{x0:170, y0:150, x1:3030, y1:1640},
  alto:[], penhasco:[], rampas:[],
  sprites:{cacto:{src:S+'cacto.png',w:170,ay:.95,alto:true},arenito:{src:S+'arenito.png',w:300,ay:.8},cranio:{src:S+'cranio.png',w:230,ay:.7},
    cacto_bola:{src:S+'cacto_bola.png',w:170,ay:.85},pilar:{src:S+'pilar.png',w:200,ay:.92,alto:true},arbusto:{src:S+'arbusto.png',w:230,ay:.85},
    q_cacto:{src:S+'q_cacto.png',w:270,ay:.8},q_arenito:{src:S+'q_arenito.png',w:330,ay:.75},q_cranio:{src:S+'q_cranio.png',w:290,ay:.7},
    q_cacto_bola:{src:S+'q_cacto_bola.png',w:250,ay:.75},q_pilar:{src:S+'q_pilar.png',w:260,ay:.85},q_arbusto:{src:S+'q_arbusto.png',w:240,ay:.8}},
  pedras:PED,
  // a primeira que casar vence: oásis, redemoinhos, depois a areia do mapa inteiro
  agua:{masc:OASIS, frio:(x,y)=>!!(AG.frio&&AG.frio(x,y))},   // v122: o oásis é líquido de verdade
  zonas:[{tipo:'agua',masc:OASIS},{tipo:'movedica',elip:REDE[0]},{tipo:'movedica',elip:REDE[1]},{tipo:'areia',ret:{x0:0,y0:0,x1:W,y1:H}}],
  iniciar(L){if(AG.ligar)AG.ligar(L);const A=L.arena={};AG.iniciar(A);TR.iniciar(A);A.areiaN=-1;A.fogo=[]},
  regras:{
    agua:AG.regra,
    areia:{vel:(L,f)=>f.tipos.includes('GROUND')?VEL_TERRA:1},
    // areia movediça: lenta e puxa para o centro (mais forte perto dele); Terra anda e cava sem problema
    movedica:{vel:(L,f)=>f.tipos.includes('GROUND')?VEL_TERRA:VEL_AREIA_MOVEDICA,evitar:(L,f)=>!f.tipos.includes('GROUND'),cor:'#C99A4A',
      passo(L,f,dt){if(f.tipos.includes('GROUND')||f.preso||f.sub||!noChao(f))return;const e=REDE[redeIdx(f.x,f.y)];if(!e)return;
        const dx=e.x-f.x,dy=e.y-f.y,d=hyp(dx/e.rx,dy/e.ry),dist=hyp(dx,dy)||1;if(dist<14)return;
        const v=PUXA_MIN+(PUXA_MAX-PUXA_MIN)*Math.max(0,1-d),acc=v*7;f.kx+=dx/dist*acc*dt;f.ky+=dy/dist*acc*dt;
        if(L.t-(f._qsAv||-9)>4){f._qsAv=L.t;aviso(L,f,'QUICKSAND!','#E0B060')}}},
  },
  aoGolpe(L,g,x,y,por,R){AG.aoGolpe(L,g,x,y,por,R);if(TR.soprar)TR.soprar(L,g,x,y,por,R);if(g.t!=='FIRE')return;
    for(const p of L.pedras)if(p.s==='arbusto'&&p.estado<2&&hyp(p.x-x,p.y-y)<p.r+R)acender(L,p,por)},
  // tempestade de areia: roda a cada passo para cada lutador vivo
  regrasPasso(L,f,dt){const A=L.arena,n=L.t>=T0?Math.floor((L.t-T0)/CICLO):-1;
    if(tempestade(L.t)&&A.areiaN!==n){A.areiaN=n;L.emit({tipo:'evento',nome:'SANDSTORM'})}
    if(!tempestade(L.t)||tem(f,IMUNE)||f.sub){f._areiaT=0;return}
    f._areiaT=(f._areiaT||0)+dt;
    if(f._areiaT>=1){f._areiaT-=1;ferir(L,f,DANO_S)}},
  passo(L,dt){if(AG.ligar)AG.ligar(L);TR.passo(L,dt,DESERTO.limite);const A=L.arena;if(!A||!A.fogo)return;
    // chamas curtas dos arbustos: ferem quem está nelas e, depois de 1 s, pulam para um arbusto seco a menos de 300 px
    for(let i=A.fogo.length-1;i>=0;i--){const q=A.fogo[i],idade=L.t-q.t;
      if(idade>=FOGO_DUR){A.fogo.splice(i,1);continue}
      if(!q.p&&idade>=1){q.p=1;for(const p of L.pedras)if(p.s==='arbusto'&&p.estado<2&&hyp(p.x-q.x,p.y-q.y)<300)acender(L,p,null)}
      for(const f of L.f){if(!noChao(f)||f.tipos.includes('FIRE')||!naElip(f.x,f.y,{x:q.x,y:q.y-10,rx:FOGO_E.rx,ry:FOGO_E.ry}))continue;
        f._fgT=(f._fgT||0)+dt;if(f._fgT>=.5){f._fgT-=.5;ferir(L,f,.015);if(!f.cond&&L.rnd()<.08)L.condicao(f,'brn',null)}}}},
  semMarca(x,y){return naMasc(OASIS,x,y)||redeIdx(x,y)>=0},
  pal:{fundo:'rgba(90,50,16,', sombra:'rgba(120,70,26,', lado:'#9A6A34', luz:'rgba(255,236,200,', poeira:[226,176,110]},
  // ---- visual (Math.random liberado) ----
  desenharChao(c,L){const A=L.arena;if(!A||!A.gelo)return;
    A.gelo.forEach((t,k)=>{const r=t-L.t;if(r<=0)return;desenharGelo(c,camada(FUNDO,'deserto',W,H,regraAgua,corpo,k),W,H,Math.min(1,r/1.5)*Math.min(1,(12-r)*4),RACHAS[k])});
    A.choque.forEach((t,k)=>{const r=t-L.t;if(r<.6)return;c.save();c.globalAlpha=Math.min(1,(r-.6)*2);faiscas(c,()=>pontoMasc(OASIS,Math.random));c.restore()});if(AG.desenharSecos)AG.desenharSecos(c,L)},
  // chamas dos arbustos + bola de feno + faixas de areia correndo da esquerda para a direita durante a tempestade
  desenharFrente(c,L,dt=1/60){const A=L.arena;if(!A)return;TR.desenhar(c,L,DESERTO.limite);
    for(const q of A.fogo||[])fogoNaElipse(c,L,{x:q.x,y:q.y+20,rx:FOGO_E.rx,ry:FOGO_E.ry},FOGO_DUR-(L.t-q.t),FOGO_DUR,CH);
    const S=DESERTO._s||(DESERTO._s=[]);const on=tempestade(L.t);
    if(on&&S.length<300)for(let i=0;i<10;i++)S.push({x:-80-Math.random()*400,y:Math.random()*H,v:900+Math.random()*900,c:70+Math.random()*180,a:.12+Math.random()*.22});
    c.save();c.lineCap='round';
    for(let i=S.length-1;i>=0;i--){const s=S[i];s.x+=s.v*dt;s.y+=Math.sin((s.x+s.y)*.005)*40*dt;
      if(s.x>W+100){if(on){s.x=-80-Math.random()*200;s.y=Math.random()*H}else{S.splice(i,1);continue}}
      c.strokeStyle='rgba(236,196,130,'+s.a+')';c.lineWidth=4;c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.x-s.c,s.y-s.c*.08);c.stroke()}
    c.restore()},
  inicio:[{x:1150,y:720},{x:1950,y:1020}],
  entrada:[{x:1170,y:720},{x:1930,y:1020}],
};
// arbusto seco: queima de uma vez (vira o toco chamuscado) e solta uma chama curta no lugar
function acender(L,p,por){const A=L.arena;if(p.estado>=2||A.fogo.length>=10)return;
  A.fogo.push({x:p.x,y:p.y,t:L.t});aviso(L,por,'BUSH ON FIRE!','#FF8A3A');L.danoPedra(p,p.hp+1)}

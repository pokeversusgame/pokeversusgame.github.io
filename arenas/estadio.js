// Stadium (v172) — estádio de futebol inspirado num vídeo de referência.
// Mundo 2601x1500 (menor que as outras, para a torcida ficar sempre por perto). O fundo (fundos/px/stadium.png, 867x500, 1 px = 3 do mundo) é gerado por PokeVersus-ferramentas/arenas/estadio_gen.js: gramado listrado,
// linhas brancas, placas de propaganda e arquibancada vazia. A TORCIDA é desenhada aqui, por cima, em 4 grupos que pulam fora de passo;
// no nocaute todos pulam, com flashes de câmera e papel picado. Campo aberto: sem obstáculo, sem terreno perigoso, nada muda nas regras.
import {OPC} from '../pxopc.js';
const P=3,W=2601,H=1500,CW=867,CH=500;
// geometria em px do desenho (a mesma do gerador)
export const GEO={gr:{x0:84,y0:104,x1:783,y1:412},topo:84,base:432,lado:66};
const CAB=['#2A1C18','#5A3420','#8C5A2C','#D8A84A','#1E2238','#A83A2A','#6A4A8C','#E8D8B0'],PELE=['#F2C79C','#D8A070','#A86C44','#6E452C'],
  ROUPA=['#C8443C','#3C6CC8','#D8A838','#4C9C58','#D87038','#8C54B4','#D8D4CC','#38405C','#C85C94','#48A0A8'],OL='#17121F';
const rng=s=>()=>(s=(s*16807)%2147483647)/2147483647;
let GR=null,bracos=null;
// uma pessoa de 9x13: cabelo, rosto, camisa e contorno escuro
function pessoa(k,x,y,r,alto){const h=CAB[r()*CAB.length|0],p=PELE[r()*PELE.length|0],c=ROUPA[r()*ROUPA.length|0],bone=r()<.22,q=(a,b,w,z,s)=>{k.fillStyle=s;k.fillRect(x+a,y+b,w,z)};
  q(1,0,7,7,OL);q(0,1,9,5,OL);q(0,6,9,7,OL);q(1,1,7,3,bone?c:h);q(2,3,5,3,p);q(1,3,1,2,h);q(7,3,1,2,h);q(3,4,1,1,OL);q(5,4,1,1,OL);
  q(1,7,7,5,c);q(3,7,3,1,p);q(1,11,7,1,'rgba(0,0,0,.28)');
  if(alto){q(-1,1,2,7,OL);q(8,1,2,7,OL);q(0,2,1,5,c);q(8,2,1,5,c);q(0,1,1,1,p);q(8,1,1,1,p)}else{q(0,8,1,3,c);q(8,8,1,3,c)}}
function monta(){GR=[];bracos=[];for(let g=0;g<4;g++)for(const L of [GR,bracos]){const cv=document.createElement('canvas');cv.width=CW;cv.height=CH;L.push(cv)}
  const K=GR.map(c=>c.getContext('2d')),B=bracos.map(c=>c.getContext('2d')),r=rng(4711);
  const poe=(x,y,ch)=>{if(r()>ch)return;const g=r()*4|0,s=1+(r()*2e9|0),q=(r()*3|0)-1;pessoa(K[g],x+q,y,rng(s),false);pessoa(B[g],x+q,y,rng(s),true)};
  for(let y=GEO.topo-22;y>-14;y-=15)for(let x=2+(y%2)*4;x<CW-9;x+=11)if((x+30)%132>14)poe(x,y,.86);            // atrás do gol de cima
  for(let y=GEO.base+16;y<CH;y+=15)for(let x=2;x<CW-9;x+=11)if((x+30)%132>14)poe(x,y,.86);                        // embaixo
  for(const l of [0,1])for(let y=GEO.topo+6;y<GEO.base-8;y+=16)for(let c=0;c<5;c++){const d=GEO.lado-19-c*13;if((y+20)%110>13)poe(l?CW-9-d:d,y,.84)}}
let L0=null,t0=0,festa=0,papel=[],flashes=[],relogio=0;
function vista(){const C=window.__cam,cv=document.getElementById('cv');if(!C||!cv)return{x:0,y:0,w:W,h:H};const z=C.zE||1;return{x:-C.tx/z,y:-C.ty/z,w:cv.width/z,h:cv.height/z}}
// copia só o pedaço da camada que aparece na tela
function pedaco(c,im,v,dy){const x=Math.max(0,Math.floor(v.x/P)),y=Math.max(0,Math.floor(v.y/P)-3),w=Math.min(CW-x,Math.ceil(v.w/P)+2),h=Math.min(CH-y,Math.ceil(v.h/P)+6);if(w>0&&h>0)c.drawImage(im,x,y,w,h,x*P,(y+dy)*P,w*P,h*P)}

export const ESTADIO={
  nome:'Stadium',W,H,cavavel:true,fundo:'fundos/px/stadium.png',
  regra:'OPEN PITCH · NO OBSTACLES · NO HAZARDS',evento:'nenhum',
  limite:{x0:310,y0:380,x1:2290,y1:1200},
  alto:[],penhasco:[],rampas:[],pedras:[],sprites:{},
  tecnicos:[{x:960,y:297},{x:1641,y:297}],   // os treinadores, de pé na pista de cima
  semMarca:(x,y)=>x<GEO.gr.x0*P||x>GEO.gr.x1*P||y<GEO.gr.y0*P||y>GEO.gr.y1*P,
  pal:{fundo:'rgba(30,20,12,',sombra:'rgba(24,44,24,',lado:'#5A4028',luz:'rgba(196,226,170,',poeira:[176,150,112]},
  desenharChao(c,L,dt=0){if(!GR)monta();dt=Math.min(.05,dt||0);relogio+=dt;
    if(L!==L0){L0=L;festa=0;papel=[];flashes=[]}
    const ko=L.f.some(f=>f.hp<=0&&f.koT!=null&&L.t-f.koT<2.2),bate=L.f.some(f=>f._imp&&f._imp.k>=3);
    festa=ko||L.fim?2.2:Math.max(bate?Math.max(.6,festa):0,festa-dt);
    const v=vista(),fora=v.x<GEO.gr.x0*P||v.y<GEO.gr.y0*P||v.x+v.w>GEO.gr.x1*P||v.y+v.h>GEO.gr.y1*P;c.save();c.imageSmoothingEnabled=false;
    // os quatro geradores do campo pulsam
    const pu=.5+.5*Math.sin(relogio*2.6);for(const [x,y] of PADS){c.globalAlpha=.10+.16*pu;c.fillStyle='#FF4A5C';c.fillRect(x*P-30,y*P-15,60,30);c.fillRect(x*P-39,y*P-9,78,18);c.globalAlpha=.55+.45*pu;c.fillStyle='#FFB0B0';c.fillRect(x*P-6,y*P-9,9,3)}
    c.globalAlpha=1;
    if(fora){for(let g=0;g<4;g++){const f=festa>0,w=relogio*(f?11:3.1)+g*1.63,s=Math.sin(w),dy=f?-Math.round(Math.max(0,s)*3):s>.82?-1:0;pedaco(c,f&&s>.1?bracos[g]:GR[g],v,dy)}
      if(festa>.8&&!OPC.calmo&&Math.random()<dt*16){const lado=Math.random();flashes.push({x:v.x+Math.random()*v.w,y:lado<.5?Math.random()*GEO.topo*P*.8:(GEO.base+20+Math.random()*50)*P,t:0})}
      for(const q of flashes){const n=q.t<.05?2:1;c.fillStyle='#fff';c.fillRect(q.x-3*n,q.y,6*n+3,3);c.fillRect(q.x,q.y-3*n,3,6*n+3)}}
    for(const q of flashes)q.t+=dt;flashes=flashes.filter(q=>q.t<.12);
    c.restore()},
  desenharFrente(c,L,dt=0){dt=Math.min(.05,dt||0);
    if(festa>1.6&&papel.length<(OPC.calmo?30:90)&&dt)for(let i=0;i<2;i++){const v=vista();papel.push({x:v.x+Math.random()*v.w,y:v.y-20,vy:120+Math.random()*120,f:Math.random()*6,c:['#FFD84A','#FF6A7A','#6AC8FF','#FFFFFF','#8CE08A'][Math.random()*5|0],t:0})}
    if(!papel.length)return;c.save();for(const q of papel){q.t+=dt;q.y+=q.vy*dt;q.x+=Math.sin(q.t*4+q.f)*40*dt;c.globalAlpha=Math.min(1,(3.2-q.t)*2);c.fillStyle=q.c;const l=Math.sin(q.t*9+q.f)>0;c.fillRect(Math.round(q.x/P)*P,Math.round(q.y/P)*P,l?6:3,l?3:6)}
    c.restore();papel=papel.filter(q=>q.t<3.2)},
  inicio:[{x:930,y:774},{x:1670,y:774}],
  entrada:[{x:960,y:774},{x:1640,y:774}],
};
export const PADS=[[262,184],[604,184],[262,332],[604,332]];

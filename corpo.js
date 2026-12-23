// corpo.js — v172: presença dos Pokémon no campo (só desenho; nada aqui mexe nas regras).
// Contorno escuro grosso, sombra e anel em pixel art, riscos brancos nas arrancadas, sulco no chão de quem é empurrado,
// círculo de conjuração nos pés, penumbra nos golpes fortes, quadro de impacto no nocaute e treinadores na beira do campo.
import {desenhar,quadro} from './sprites.js';
import {OPC} from './pxopc.js';
const P=3,q3=v=>Math.round(v/P)*P;
// espécies gigantes: desenhadas em 4 px por pixel (as outras em 3). A área de acerto não muda, igual já era nas Megas.
const GIGANTES=new Set([95,130,131,143,144,145,146,149,150,208,226,229,230,232,242,248,249,250,289,297,304,305,306,321,350,373,376,377,378,379,382,383,384,389,398,409,411,424,445,460,464,466,467,473,483,484,485,486,487,491,493,500,526,530,534,537,555,565,567,579,593,604,609,612,614,623,635,637,643,644,646,652,687,691,697,699,713,715,716,717,718,740,750,760,768,773,776,784,791,792,797,799,800,805,812,834,839,851,858,861,869,870,879,884,887,888,889,890,895,896,897,898,901,936,937,943,964,970,975,977,978,983,984,990,994,998,999,1000,1007,1008]);
export const escala=f=>GIGANTES.has(f.dex)?4:3;

// contorno de 1 pixel do sprite por fora do desenho. Guarda só os 64 quadros mais recentes, somando todos os Pokémon, e reaproveita as telas (memória do celular)
const CONT=new Map();let nSp=0;
export function contorno(c,sp,nome,dir,t,x,y,S,loop,alfa){const a=sp.meta[nome];if(!a||!sp.im[nome]||alfa<=.02)return;const f=quadro(sp,nome,t,loop),row=Math.min(dir,a.dirs-1),ch=(sp._cid??=++nSp)+nome+f+'_'+row;let cv=CONT.get(ch);if(cv){CONT.delete(ch);CONT.set(ch,cv)}
  if(!cv){if(CONT.size>=64){const [k0,v0]=CONT.entries().next().value;CONT.delete(k0);cv=v0}else cv=document.createElement('canvas');cv.width=a.fw+2;cv.height=a.fh+2;const k=cv.getContext('2d');for(const [ox,oy] of [[0,1],[2,1],[1,0],[1,2]])k.drawImage(sp.im[nome],f*a.fw,row*a.fh,a.fw,a.fh,ox,oy,a.fw,a.fh);
    k.globalCompositeOperation='source-in';k.fillStyle='#0D0A15';k.fillRect(0,0,cv.width,cv.height);CONT.set(ch,cv)}
  const k=desenhar.cam,z=k?k.z:1,X=x-a.ax*S,Y=y-a.ay*S,dx=k?(Math.round(z*X+k.tx)-k.tx)/z:Math.round(X),dy=k?(Math.round(z*Y+k.ty)-k.ty)/z:Math.round(Y);   // mesma grade da tela que o sprite usa
  c.save();c.globalAlpha=alfa;c.imageSmoothingEnabled=false;c.drawImage(cv,dx-S,dy-S,cv.width*S,cv.height*S);c.restore()}

// elipse em blocos de 3 px (cheia = sombra; vazada = anel do lado)
const ELI=new Map();
export function elipse(c,x,y,rx,ry,cor,alfa,oca){const a=Math.max(2,Math.round(rx/P)),b=Math.max(1,Math.round(ry/P)),ch=a+','+b+cor+(oca?'o':'');let cv=ELI.get(ch);
  if(!cv){if(ELI.size>160)ELI.clear();cv=document.createElement('canvas');cv.width=a*2+1;cv.height=b*2+1;const k=cv.getContext('2d'),d=(i,j)=>((i-a)/(a+.3))**2+((j-b)/(b+.3))**2<=1;k.fillStyle=cor;
    for(let j=0;j<=2*b;j++)for(let i=0;i<=2*a;i++)if(d(i,j)&&(!oca||!(d(i-1,j)&&d(i+1,j)&&d(i,j-1)&&d(i,j+1))))k.fillRect(i,j,1,1);ELI.set(ch,cv)}
  c.save();c.globalAlpha=alfa;c.imageSmoothingEnabled=false;c.drawImage(cv,q3(x)-a*P,q3(y)-b*P,cv.width*P,cv.height*P);c.restore()}

// ---- arrancada: riscos brancos atrás do corpo, estouro de poeira na saída e sulco de quem é empurrado ----
export function arranca(f,dt,TR,hS){if(!dt||f.sub||f.fora)return;const R=f._risc||(f._risc=[]),px=f._cpX??f.x,py=f._cpY??f.y,dx=f.x-px,dy=f.y-py,d=Math.hypot(dx,dy);f._cpX=f.x;f._cpY=f.y;
  for(let i=R.length-1;i>=0;i--)if((R[i].t+=dt)>=R[i].d)R.splice(i,1);
  if(d>90)return;const vel=d/dt,emp=Math.hypot(f.kx||0,f.ky||0),rapido=vel>330&&(f.dash||f.esqT>0||emp>200);
  if(!rapido){f._arr=false;return}const ux=dx/(d||1),uy=dy/(d||1),r=f.raio,chao=(f.z||0)<6&&!TR.proibido(f.x,f.y);
  if(!f._arr){f._arr=true;if(chao){TR.poeira(f.x-ux*r*.5,f.y-uy*r*.2,r*1.1,7,.8);for(const q of TR.poeiras.slice(-7)){q.vx-=ux*70;q.vy-=uy*35}TR.lascas(f.x,f.y,3,.6)}}
  f._rAc=(f._rAc||0)+dt;while(f._rAc>.016){f._rAc-=.016;if(R.length>=(OPC.calmo?6:18))break;const h=Math.random();R.push({x:f.x-ux*r*.4-uy*(Math.random()-.5)*r*.8,y:f.y-(f.z||0)-hS*(.1+h*.8),ux,uy,l:50+Math.random()*90,t:0,d:.12+Math.random()*.1,w:Math.random()<.3?6:3})}
  // empurrado com força: os pés abrem um sulco e levantam terra
  if(emp>260&&!f.dash&&!(f.esqT>0)&&chao&&!TR.proibido(px,py)&&d>1){TR.sulco(px,py,f.x,f.y,Math.min(22,r*.55));f._suA=(f._suA||0)+d;if(f._suA>24){f._suA=0;TR.poeira(f.x-ux*r*.3,f.y,r*.8,2,.7);TR.lascas(f.x,f.y,1,.5)}}}
export function riscos(c,f,alfa){const R=f._risc;if(!R||!R.length)return;c.save();for(const q of R){const u=q.t/q.d,l=q.l*(1-u),n=Math.max(1,Math.round(l/P/2));c.globalAlpha=alfa*(1-u)*.85;c.fillStyle=u<.4?'#FFFFFF':'#CFE6F5';
    if(Math.abs(q.uy)<.12)c.fillRect(q3(q.ux>0?q.x-l:q.x),q3(q.y),q3(l)+P,q.w);else if(Math.abs(q.ux)<.12)c.fillRect(q3(q.x),q3(q.uy>0?q.y-l:q.y),q.w,q3(l)+P);
    else for(let i=0;i<n;i++)c.fillRect(q3(q.x-q.ux*i*P*2),q3(q.y-q.uy*i*P*2),P*2,q.w)}c.restore()}

// ---- círculo de conjuração nos pés (golpes especiais e de status) ----
export function conjura(f,cor){f._conj={t:0,d:OPC.curto?.35:.55,cor}}
export function circulo(c,f,dt){const q=f._conj;if(!q)return;q.t+=dt;const u=q.t/q.d;if(u>=1||f.fora||f.hp<=0){f._conj=null;return}
  const e=Math.min(1,u/.25),al=u<.6?1:(1-u)/.4,rx=f.raio*(1.1+.75*e),ry=rx*.42,y=f.y;elipse(c,f.x,y,rx*.72,ry*.72,q.cor,al*.22);elipse(c,f.x,y,rx,ry,q.cor,al*.95,true);elipse(c,f.x,y,rx*.72,ry*.72,'#FFFFFF',al*.7,true);
  c.save();c.fillStyle=q.cor;for(let i=0;i<8;i++){const a=i*.785+u*2.4;c.globalAlpha=al;c.fillRect(q3(f.x+Math.cos(a)*rx*.86)-3,q3(y+Math.sin(a)*ry*.86),9,3);c.fillRect(q3(f.x+Math.cos(a)*rx*.86),q3(y+Math.sin(a)*ry*.86)-3,3,9)}
  for(let i=0;i<7;i++){const s=Math.sin(i*91.7)*437.5,r=s-Math.floor(s),h=((u*1.5+r)%1)*f.raio*2.2,a=i*.9;c.globalAlpha=al*(1-h/(f.raio*2.2));c.fillRect(q3(f.x+Math.cos(a)*rx*.9),q3(y+Math.sin(a)*ry*.9-h),3,9)}c.restore()}

// ---- penumbra: o campo escurece de leve nos golpes muito fortes, para o efeito aparecer; entra e sai macio, com descanso entre uma e outra ----
let pen=null,penU=-9;
export function penumbra(t,forca=1){if(t<penU)penU=-9;if(t-penU<2.4)return;penU=t;pen={t:0,d:1,f:forca}}
export function penDesenha(c,dt,W,H){if(!pen)return;pen.t+=dt;const u=pen.t/pen.d;if(u>=1){pen=null;return}const a=(u<.15?u/.15:u<.6?1:(1-u)/.4)*(OPC.calmo?.16:.36)*pen.f;c.save();c.fillStyle=`rgba(9,6,24,${a.toFixed(3)})`;c.fillRect(-1200,-1200,W+2400,H+2400);c.restore()}
export function limpar(){pen=null;penU=-9}

// ---- quadro de impacto do nocaute: um instante de fundo preto com riscos brancos e os dois em silhueta. Uma vez só, nunca no modo Reduced ----
export function quadroKO(c,ko,fs,pinta,CAM,VW,VH){if(OPC.calmo||!ko||ko.t>.1)return false;const f=ko.f,px=f.x*CAM.zE+CAM.tx,py=(f.y-f.raio)*CAM.zE+CAM.ty;c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.fillStyle='#07060C';c.fillRect(0,0,VW,VH);c.fillStyle='#D9DCE6';
  const n=30,D=Math.hypot(VW,VH);c.beginPath();for(let i=0;i<n;i++){const s=Math.sin(i*37.1+f.dex)*951.7,r=s-Math.floor(s),a=(i+r*.6)/n*6.2832,w=.012+r*.03,r0=150+r*170;c.moveTo(px+Math.cos(a)*r0,py+Math.sin(a)*r0);c.lineTo(px+Math.cos(a-w)*D,py+Math.sin(a-w)*D);c.lineTo(px+Math.cos(a+w)*D,py+Math.sin(a+w)*D)}c.fill();c.restore();
  for(const x of fs)pinta(x);return true}

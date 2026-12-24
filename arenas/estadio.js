// Stadium (v180): estádio redondo e grande, como na referência do dono: o campo tem quase duas telas para cada lado e a arquibancada dá a volta inteira.
// Mundo 3840x2400. Dois campos (gerados por PokeVersus-ferramentas/arenas/estadio2_gen.js): desfiladeiro com rio (hd/stadium_a.webp) e campina com trilhas (hd/stadium_b.webp).
// Em luta de time o campo troca no meio da luta; em 1 contra 1 o campo é sorteado. É só desenho: campo aberto, sem obstáculo e sem terreno perigoso nos dois.
// A TORCIDA é desenhada aqui, por cima, uma pessoa de cada vez; no nocaute todos pulam, com flashes de câmera e papel picado.
import {OPC} from '../pxopc.js';
const W=3840,H=2400;
// campo oval (a mesma medida do gerador)
export const OVAL={x:1920,y:1230,rx:1560,ry:860};
const {x:CX0,y:CY0,rx:RX,ry:RY}=OVAL;
const CAB=['#2A1C18','#5A3420','#8C5A2C','#D8A84A','#1E2238','#A83A2A','#6A4A8C','#E8D8B0'],PELE=['#F2C79C','#D8A070','#A86C44','#6E452C'],
  ROUPA=['#C8443C','#3C6CC8','#D8A838','#4C9C58','#D87038','#8C54B4','#D8D4CC','#38405C','#C85C94','#48A0A8'],OL='#17121F';
const rng=s=>()=>(s=(s*16807)%2147483647)/2147483647;
// folha com 36 pessoas em 4 poses (de frente parada e de braços para o alto; de costas, idem). Célula de 48x66 do mundo, desenhada a 1,5
const NP=36,CX=48,CY=66,Q=1.5;let folha=null,gente=null;
function pessoa(k,r,alto,costas){const cab=CAB[r()*CAB.length|0],pe=PELE[r()*PELE.length|0],ro=ROUPA[r()*ROUPA.length|0],bone=r()<.22,longo=r()<.3,e=(x,y,a,b,s)=>{k.fillStyle=s;k.beginPath();k.ellipse(x,y,a,b,0,0,6.2832);k.fill()};
  const braco=(s,cor,w)=>{k.strokeStyle=cor;k.lineWidth=w;k.lineCap='round';k.beginPath();if(alto){k.moveTo(24+s*8,42);k.quadraticCurveTo(24+s*16,36,24+s*14.5,22)}else{k.moveTo(24+s*8,43);k.quadraticCurveTo(24+s*13.5,48,24+s*11.5,56)}k.stroke()};
  for(const s of [-1,1])braco(s,OL,10);k.fillStyle=OL;k.beginPath();k.roundRect(12.2,36.5,23.6,27,9);k.fill();if(longo)e(24,30,13.6,14,OL);e(24,26,13.2,13.2,OL);
  for(const s of [-1,1]){braco(s,ro,6);e(24+s*(alto?14.5:11.5),alto?21:56.5,3.1,3.1,pe)}
  const g=k.createLinearGradient(0,38,0,63);g.addColorStop(0,ro);g.addColorStop(1,'#2a2036');k.fillStyle=ro;k.beginPath();k.roundRect(14.2,38.5,19.6,23.5,7.5);k.fill();k.globalAlpha=.38;k.fillStyle=g;k.fill();k.globalAlpha=1;
  if(longo)e(24,30.5,11.4,12,cab);if(costas){e(24,26,11.1,11.1,bone?ro:cab);e(20.5,21,5,3.4,'rgba(255,255,255,.16)');if(bone){e(24,33.5,7,3,cab);e(24,29.6,3.4,1.7,OL)}return}
  e(24,26,11.1,11.1,cab);e(24,28.4,9.3,8.4,pe);k.fillStyle=cab;k.beginPath();k.arc(24,25.4,10.4,Math.PI*1.02,-Math.PI*.02);k.quadraticCurveTo(28,21.4,24.5,24.4);k.quadraticCurveTo(20,21.6,13.8,25);k.fill();e(20,18.6,4.6,2.4,'rgba(255,255,255,.2)');
  if(bone){k.fillStyle=ro;k.beginPath();k.arc(24,24,11,Math.PI,0);k.closePath();k.fill();e(24,24.4,11.6,2.5,OL);e(24,23.9,10.6,1.7,ro);e(20,17.6,4,2,'rgba(255,255,255,.25)')}
  for(const s of [-1,1])e(24+s*3.7,29,1.35,1.9,OL);if(alto)e(24,33.2,2.2,1.9,'#7a2430');else{k.strokeStyle='#8a4038';k.lineWidth=1.2;k.beginPath();k.arc(24,31.4,2,.4,2.74);k.stroke()}}
function monta(){folha=document.createElement('canvas');folha.width=12*CX*Q;folha.height=12*CY*Q;const k=folha.getContext('2d');for(let i=0;i<NP;i++)for(let po=0;po<4;po++){k.save();k.scale(Q,Q);k.translate(i%12*CX,((i/12|0)*4+po)*CY);pessoa(k,rng(911+i*7919),po&1,po>1);k.restore()}
  gente=[];const r=rng(4711);
  for(let i=0;i<27;i++){const a=RX+262+i*44,q=RY+(262+i*44)*.86,n=Math.floor(Math.PI*(a+q)/43);for(let j=0;j<n;j++){const u=(j+(i%2)*.5)/n*6.2832,co=Math.cos(u),se=Math.sin(u),x=CX0+co*a,y=CY0+se*q-10;if(x<-30||x>W+30||y<-10||y>H+70)continue;
    if(Math.abs(((u-.157+6.2832)%.31416)-.15708)>.15708-26/a||r()>.87)continue;gente.push({x:x+(r()-.5)*8,y:y+(r()-.5)*6,i:r()*NP|0,c:se>.3?2:0,f:r()*6.28})}}
  gente.sort((a,b)=>a.y-b.y)}
const novaImg=u=>{if(typeof Image==='undefined')return {};const i=new Image();i.src=u;return i};
let CAMPINA={},BASE={},campo=0,troca=null,mudou=false;
// campo da vez: 0 = desfiladeiro, 1 = campina. Time: troca no meio da luta (2x2: no 1º nocaute; 3x3: no 2º; 6x6: no 5º); 1 contra 1: sorteio
function campoDe(L){if(!CAMPINA.src){CAMPINA=novaImg('hd/stadium_b.webp');BASE=novaImg('hd/stadium_a.webp')}const T=L.times||[],n=T[0]?T[0].length:1;if(n<2)return (L.s0??=(L.seed|0))%2?1:0;let k=0;for(const t of T)for(const f of t)if(f.hp<=0)k++;return k>=Math.max(1,n-1)?1:0}
// brilho da correnteza e das três quedas d'água
const RIO=y=>1330+Math.sin(y*.0052)*46+(y>1010?(y-1010)*.34+Math.sin((y-1010)*.0068)*96:0),QUEDAS=[[1349,479,552,40],[1321,627,706,40],[1283,845,978,52]];
function agua(c,v,t){c.lineCap='round';c.strokeStyle='#E6F8FF';for(let i=0;i<34;i++){const y=1110+((i*197+t*120)%970),x=RIO(y)+Math.sin(i*5.3)*34;if(y<v.y-40||y>v.y+v.h||x<v.x-40||x>v.x+v.w+40)continue;c.globalAlpha=.5*Math.sin((y-1110)/970*3.14);c.lineWidth=3.5;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(RIO(y+16)+Math.sin(i*5.3)*34+5,y+16,RIO(y+34)+Math.sin(i*5.3)*34,y+34);c.stroke()}
  for(const [x,y0,y1,w] of QUEDAS){if(x<v.x-90||x>v.x+v.w+90||y1<v.y||y0>v.y+v.h)continue;c.lineWidth=5;for(let i=0;i<9;i++){const u=(t*1.3+i*.37)%1,X=x-w+i*w/4,Y=y0+u*(y1-y0-18);c.globalAlpha=.75*(1-u*.5);c.beginPath();c.moveTo(X,Y);c.lineTo(X,Y+18);c.stroke()}c.fillStyle='#fff';for(let i=0;i<7;i++){const u=(t*.9+i*.29)%1;c.globalAlpha=.6*(1-u);c.beginPath();c.ellipse(x-w+i*w/3,y1+4,10+16*u,6+8*u,0,0,7);c.fill()}}c.globalAlpha=1}
let L0=null,t0=0,festa=0,papel=[],flashes=[],relogio=0;
function vista(){const C=window.__cam,cv=document.getElementById('cv');if(!C||!cv)return{x:0,y:0,w:W,h:H};const z=C.zE||1;return{x:-C.tx/z,y:-C.ty/z,w:(cv._w||cv.width)/z,h:(cv._h||cv.height)/z}}

export const ESTADIO={
  nome:'Stadium',W,H,cavavel:true,fundo:'hd/stadium_a.webp',
  regra:'OPEN PITCH · NO OBSTACLES · NO HAZARDS',evento:'nenhum',
  limite:{x0:360,y0:370,x1:3480,y1:2090},oval:OVAL,
  alto:[],penhasco:[],rampas:[],pedras:[],sprites:{},
  foraProprio:true,   // o estádio já tem a própria arquibancada em volta
  semMarca:(x,y)=>((x-CX0)/(RX-20))**2+((y-CY0)/(RY-20))**2>1,
  imagem:()=>campo&&CAMPINA.complete&&CAMPINA.naturalWidth?CAMPINA:null,   // v180: qual campo está valendo (null = o de hd/stadium_a.webp)
  carrega:L=>{campoDe(L);const i=CAMPINA;return !i.decode?0:Promise.race([i.decode().catch(()=>{}),new Promise(r=>setTimeout(r,2500))])},
  trocou:()=>{const v=mudou;mudou=false;return v},
  pal:{fundo:'rgba(30,20,12,',sombra:'rgba(24,44,24,',lado:'#5A4028',luz:'rgba(196,226,170,',poeira:[176,150,112]},
  desenharChao(c,L,dt=0){if(!folha)monta();dt=Math.min(.05,dt||0);relogio+=dt;
    if(L!==L0){L0=L;festa=0;papel=[];flashes=[];troca=null;campo=campoDe(L);mudou=true}
    else if(!troca&&campo!==campoDe(L)&&(campo||CAMPINA.complete&&CAMPINA.naturalWidth))troca={t:0,de:campo,para:campoDe(L)};
    const ko=L.f.some(f=>f.hp<=0&&f.koT!=null&&L.t-f.koT<2.2),bate=L.f.some(f=>f._imp&&f._imp.k>=3);
    festa=ko||L.fim?2.2:Math.max(bate?Math.max(.6,festa):0,festa-dt);
    const v=vista(),fora=[[v.x,v.y],[v.x+v.w,v.y],[v.x,v.y+v.h],[v.x+v.w,v.y+v.h]].some(([x,y])=>((x-CX0)/(RX+200))**2+((y-CY0)/(RY+170))**2>1);c.save();c.imageSmoothingEnabled=true;
    // troca de campo: o novo abre do meio para as beiras, com uma onda de luz na frente
    if(troca){troca.t+=dt;const u=Math.min(1,troca.t/1.5),q=u*u*(3-2*u),im=troca.para?CAMPINA:BASE;if(im.complete&&im.naturalWidth){c.save();c.beginPath();c.ellipse(CX0,CY0,RX*q,RY*q,0,0,6.2832);c.clip();const f=im.naturalWidth/W,X=Math.max(0,v.x),Y=Math.max(0,v.y),X1=Math.min(W,v.x+v.w),Y1=Math.min(H,v.y+v.h);c.drawImage(im,X*f,Y*f,(X1-X)*f,(Y1-Y)*f,X,Y,X1-X,Y1-Y);c.restore();
        for(const [w,al] of [[46,.16],[16,.5],[5,.9]]){c.globalAlpha=al*(1-u*u);c.lineWidth=w;c.strokeStyle='#D8F6FF';c.beginPath();c.ellipse(CX0,CY0,RX*q,RY*q,0,0,6.2832);c.stroke()}c.globalAlpha=1}
      if(u>=1){campo=troca.para;troca=null;mudou=true}}
    if(!campo&&!troca)agua(c,v,relogio);
    c.globalAlpha=1;
    if(fora){const f=festa>0,x0=v.x-30,x1=v.x+v.w+30,y0=v.y-20,y1=v.y+v.h+70;for(const g of gente){if(g.x<x0||g.x>x1||g.y<y0||g.y>y1)continue;const s=Math.sin(relogio*(f?10+(g.i%5)*.5:2.4+(g.i%7)*.2)+g.f),al=f&&s>.05?1:0,dy=f?-Math.max(0,s)*10:-Math.max(0,s-.55)*4;
        c.drawImage(folha,g.i%12*CX*Q,((g.i/12|0)*4+g.c+al)*CY*Q,CX*Q,CY*Q,g.x-CX/2,g.y-CY+3+dy,CX,CY)}
      if(festa>.8&&!OPC.calmo&&Math.random()<dt*16){const lado=Math.random();flashes.push({x:v.x+Math.random()*v.w,y:lado<.5?Math.random()*170:H-Math.random()*90,t:0})}
      for(const q of flashes){const u=q.t/.16,R=30*(1-u*.5);c.globalAlpha=1-u*u;c.fillStyle='#fff';c.beginPath();for(let i=0;i<8;i++){const a=i*.7854,l=i%2?R*.2:i%4?R*.62:R;c.lineTo(q.x+Math.cos(a)*l,q.y+Math.sin(a)*l)}c.fill()}c.globalAlpha=1}
    for(const q of flashes)q.t+=dt;flashes=flashes.filter(q=>q.t<.16);
    c.restore()},
  desenharFrente(c,L,dt=0){dt=Math.min(.05,dt||0);
    if(festa>1.6&&papel.length<(OPC.calmo?30:90)&&dt)for(let i=0;i<2;i++){const v=vista();papel.push({x:v.x+Math.random()*v.w,y:v.y-20,vy:120+Math.random()*120,f:Math.random()*6,c:['#FFD84A','#FF6A7A','#6AC8FF','#FFFFFF','#8CE08A'][Math.random()*5|0],t:0})}
    if(!papel.length)return;c.save();for(const q of papel){q.t+=dt;q.y+=q.vy*dt;q.x+=Math.sin(q.t*4+q.f)*40*dt;c.globalAlpha=Math.min(1,(3.2-q.t)*2);c.fillStyle=q.c;const a=q.f+q.t*3,g=.25+.75*Math.abs(Math.sin(q.t*7+q.f)),x=Math.cos(a),y=Math.sin(a);c.beginPath();for(const [u,w] of [[-5,-3*g],[5,-3*g],[5,3*g],[-5,3*g]])c.lineTo(q.x+x*u-y*w,q.y+y*u+x*w);c.fill()}
    c.restore();papel=papel.filter(q=>q.t<3.2)},
  inicio:[{x:1580,y:1310},{x:2300,y:1310}],
  entrada:[{x:1610,y:1310},{x:2270,y:1310}],
};

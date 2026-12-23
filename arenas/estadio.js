// Stadium (v172) — estádio de futebol inspirado num vídeo de referência.
// Mundo 2601x1500 (menor que as outras, para a torcida ficar sempre por perto). O fundo (hd/stadium.webp, 2601x1500, v175: em curvas lisas) é gerado por PokeVersus-ferramentas/arenas/estadio_gen.js: gramado listrado,
// linhas brancas, placas de propaganda e arquibancada vazia. A TORCIDA é desenhada aqui, por cima, uma pessoa de cada vez, cada uma no seu passo;
// no nocaute todos pulam, com flashes de câmera e papel picado. Campo aberto: sem obstáculo, sem terreno perigoso, nada muda nas regras.
import {OPC} from '../pxopc.js';
const P=3,W=2601,H=1500,CW=867,CH=500;
// geometria em pontos do desenho (a mesma do gerador; 1 ponto = 3 do mundo)
export const GEO={gr:{x0:84,y0:104,x1:783,y1:412},topo:84,base:432,lado:66};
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
  gente=[];const r=rng(4711),poe=(x,y,ch,costas,m)=>{if(r()>ch)return;gente.push({x:(x+4.5+(r()-.5)*2)*P,y:(y+13)*P,i:r()*NP|0,c:costas?2:0,f:r()*6.28,m})};
  for(let y=GEO.topo-22-15*4;y<GEO.topo-20;y+=15)for(let x=2;x<CW-9;x+=11)if((x+30)%132>14)poe(x,y,.86,0,1-(GEO.topo-22-y)/60*.45);            // atrás do gol de cima
  for(const l of [0,1])for(let y=GEO.topo+6;y<GEO.base-8;y+=16)for(let c=0;c<5;c++){const d=GEO.lado-19-c*13;if((y+20)%110>13)poe(l?CW-9-d:d,y,.84,0,1-c*.1)}
  for(let y=GEO.base+16;y<CH+6;y+=15)for(let x=2;x<CW-9;x+=11)if((x+30)%132>14)poe(x,y,.86,1,1);                                          // embaixo: de costas
  gente.sort((a,b)=>a.y-b.y)}
let CL=null;function clarao(){if(CL)return CL;CL=document.createElement('canvas');CL.width=128;CL.height=66;const k=CL.getContext('2d'),g=k.createRadialGradient(0,0,2,0,0,64);g.addColorStop(0,'rgba(255,196,196,.95)');g.addColorStop(.35,'rgba(255,84,104,.6)');g.addColorStop(1,'rgba(255,74,92,0)');k.translate(64,33);k.scale(1,.51);k.fillStyle=g;k.beginPath();k.arc(0,0,64,0,7);k.fill();return CL}
let L0=null,t0=0,festa=0,papel=[],flashes=[],relogio=0;
function vista(){const C=window.__cam,cv=document.getElementById('cv');if(!C||!cv)return{x:0,y:0,w:W,h:H};const z=C.zE||1;return{x:-C.tx/z,y:-C.ty/z,w:(cv._w||cv.width)/z,h:(cv._h||cv.height)/z}}

export const ESTADIO={
  nome:'Stadium',W,H,cavavel:true,fundo:'hd/stadium.webp',
  regra:'OPEN PITCH · NO OBSTACLES · NO HAZARDS',evento:'nenhum',
  limite:{x0:310,y0:380,x1:2290,y1:1200},
  alto:[],penhasco:[],rampas:[],pedras:[],sprites:{},
  foraProprio:true,   // o estádio já tem a própria arquibancada em volta
  semMarca:(x,y)=>x<GEO.gr.x0*P||x>GEO.gr.x1*P||y<GEO.gr.y0*P||y>GEO.gr.y1*P,
  pal:{fundo:'rgba(30,20,12,',sombra:'rgba(24,44,24,',lado:'#5A4028',luz:'rgba(196,226,170,',poeira:[176,150,112]},
  desenharChao(c,L,dt=0){if(!folha)monta();dt=Math.min(.05,dt||0);relogio+=dt;
    if(L!==L0){L0=L;festa=0;papel=[];flashes=[]}
    const ko=L.f.some(f=>f.hp<=0&&f.koT!=null&&L.t-f.koT<2.2),bate=L.f.some(f=>f._imp&&f._imp.k>=3);
    festa=ko||L.fim?2.2:Math.max(bate?Math.max(.6,festa):0,festa-dt);
    const v=vista(),fora=v.x<GEO.gr.x0*P||v.y<GEO.gr.y0*P||v.x+v.w>GEO.gr.x1*P||v.y+v.h>GEO.gr.y1*P;c.save();c.imageSmoothingEnabled=true;
    // os quatro geradores do campo pulsam
    const pu=.5+.5*Math.sin(relogio*2.6);for(const [x,y] of PADS){c.globalAlpha=.16+.3*pu;c.drawImage(clarao(),x*P-66,y*P-36,132,68)}
    c.globalAlpha=1;
    if(fora){const f=festa>0,x0=v.x-30,x1=v.x+v.w+30,y0=v.y-20,y1=v.y+v.h+70;for(const g of gente){if(g.x<x0||g.x>x1||g.y<y0||g.y>y1)continue;const s=Math.sin(relogio*(f?10+(g.i%5)*.5:2.4+(g.i%7)*.2)+g.f),al=f&&s>.05?1:0,dy=f?-Math.max(0,s)*10:-Math.max(0,s-.55)*4;
        c.drawImage(folha,g.i%12*CX*Q,((g.i/12|0)*4+g.c+al)*CY*Q,CX*Q,CY*Q,g.x-CX/2,g.y-CY+3+dy,CX,CY)}
      if(festa>.8&&!OPC.calmo&&Math.random()<dt*16){const lado=Math.random();flashes.push({x:v.x+Math.random()*v.w,y:lado<.5?Math.random()*GEO.topo*P*.8:(GEO.base+20+Math.random()*50)*P,t:0})}
      for(const q of flashes){const u=q.t/.16,R=30*(1-u*.5);c.globalAlpha=1-u*u;c.fillStyle='#fff';c.beginPath();for(let i=0;i<8;i++){const a=i*.7854,l=i%2?R*.2:i%4?R*.62:R;c.lineTo(q.x+Math.cos(a)*l,q.y+Math.sin(a)*l)}c.fill()}c.globalAlpha=1}
    for(const q of flashes)q.t+=dt;flashes=flashes.filter(q=>q.t<.16);
    c.restore()},
  desenharFrente(c,L,dt=0){dt=Math.min(.05,dt||0);
    if(festa>1.6&&papel.length<(OPC.calmo?30:90)&&dt)for(let i=0;i<2;i++){const v=vista();papel.push({x:v.x+Math.random()*v.w,y:v.y-20,vy:120+Math.random()*120,f:Math.random()*6,c:['#FFD84A','#FF6A7A','#6AC8FF','#FFFFFF','#8CE08A'][Math.random()*5|0],t:0})}
    if(!papel.length)return;c.save();for(const q of papel){q.t+=dt;q.y+=q.vy*dt;q.x+=Math.sin(q.t*4+q.f)*40*dt;c.globalAlpha=Math.min(1,(3.2-q.t)*2);c.fillStyle=q.c;const a=q.f+q.t*3,g=.25+.75*Math.abs(Math.sin(q.t*7+q.f)),x=Math.cos(a),y=Math.sin(a);c.beginPath();for(const [u,w] of [[-5,-3*g],[5,-3*g],[5,3*g],[-5,3*g]])c.lineTo(q.x+x*u-y*w,q.y+y*u+x*w);c.fill()}
    c.restore();papel=papel.filter(q=>q.t<3.2)},
  inicio:[{x:930,y:774},{x:1670,y:774}],
  entrada:[{x:960,y:774},{x:1640,y:774}],
};
export const PADS=[[262,184],[604,184],[262,332],[604,332]];

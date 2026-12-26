// arenas/vivo.js — peças comuns dos mapas grandes (v106, pedido dele 13/12: "faltam obstáculos, interações etc, em todas").
// Cada arena monta as suas reações com estas peças. Estado sempre em L.arena (campos simples: vai pela rede);
// sorteio de jogo só com L.rnd(); o desenho pode usar Math.random.
import {naMasc} from '../mapa.js';
import {ROLA} from '../figuras.js';

export const hyp=Math.hypot;
export const tem=(f,l)=>l.some(t=>f.tipos.includes(t));
export const naElip=(x,y,e,m=1)=>((x-e.x)/(e.rx*m))**2+((y-e.y)/(e.ry*m))**2<1;
// a área do golpe encosta na forma? (centro ou 8 pontos a 70% do raio)
export const toca=(fn,x,y,R)=>{if(fn(x,y))return true;for(let a=0;a<6.28;a+=.785)if(fn(x+Math.cos(a)*R*.7,y+Math.sin(a)*R*.7))return true;return false};
// v106: imagem preguiçosa — só baixa na primeira vez que alguém pergunta se está pronta (não baixa as 10 pinturas 4K ao abrir o jogo)
export const img=src=>typeof Image!=='undefined'?Object.assign(new Image(),{_src:src}):{};
const pronta=i=>{if(!i)return false;if(i._src&&!i.getAttribute('src'))i.src=i._src;return i.complete&&i.naturalWidth};
export const noChao=f=>f.vivo&&!f.fora&&f.z<=2&&!f.sub;
// dano de cenário: fração da vida, nunca mata
export function ferir(L,f,frac,por=null){const d=Math.min(Math.max(1,Math.round(f.st.hp*frac)),f.hp-1);if(d>0){f.hp-=d;L.emit({tipo:'acerto',f:por,alvo:f,dano:d,ef:1,x:f.x,y:f.y-f.raio*.7,evento:1})}return d}
export const aviso=(L,f,txt,cor)=>f&&L.emit({tipo:'zonaAviso',f,txt,cor});
// sementes fixas para o desenho (não mudam de quadro para quadro)
export const semente=n=>()=>(n=(n*16807)%2147483647)/2147483647;

// ======================= ÁGUA VIVA =======================
// corpos: função (x,y)->índice do corpo d'água (ou -1). GELO congela o corpo (anda-se por cima, escorregando); FOGO derrete;
// ELÉTRICO dá choque em quem está dentro dele. Estado: A.gelo[b], A.choque[b].
// v122 (pedido dele: "água sem funcionar como água"): fluido:true liga a água como LÍQUIDO de verdade, igual ao Tide Pool —
// quem não é Água afunda e atola (o motor cuida da lentidão), Água nada e mergulha; gelo vira chão firme (frio)
// v125 (pedido dele): golpe de PEDRA/TERRA na água deixa uma passagem de pedras por 10 s; com seca:true, FOGO evapora um pedaço (oásis).
// As manchas secas ficam em L.arena.secos (vão no estado do online) e entram no frio(): a água ali vira chão, para todo mundo e para a IA.
const SECO_DUR=10,SECO_MAX=4,SEIXOS=new Map();
// seixos da passagem: posições fixas por mancha (sorteio local, só visual), em anéis dentro do raio
function seixos(d){const ch=d.x+','+d.y+','+d.t;let v=SEIXOS.get(ch);if(v)return v;if(SEIXOS.size>32)SEIXOS.clear();let h=(d.x*73856093^d.y*19349663)>>>0;const rn=()=>((h=(h*1103515245+12345)>>>0)/4294967296);v=[];
  for(const [n,rr] of [[1,0],[6,.42],[10,.8]])for(let i=0;i<n;i++){const a=i/n*6.283+rn()*.5;v.push([d.x+Math.cos(a)*d.r*rr+(rn()-.5)*8,d.y+Math.sin(a)*d.r*rr/1.15+(rn()-.5)*8,15+rn()*9])}
  SEIXOS.set(ch,v);return v}
// o estado do cenário chega do outro aparelho no online: só vale o que tem o formato certo (no máximo 4, posição dentro do mapa, raio fixo pelo tipo)
const raioSeco=d=>d.k==='p'?105:120;
const secosOk=A=>{const s=A&&Array.isArray(A.secos)?A.secos:[];const v=[];for(let i=0;i<s.length&&v.length<SECO_MAX;i++){const d=s[i];
  if(d&&(d.k==='p'||d.k==='s')&&Number.isFinite(d.x)&&Number.isFinite(d.y)&&Number.isFinite(d.t)&&Math.abs(d.x)<1e4&&Math.abs(d.y)<1e4)v.push(d)}return v};
const emSeco=(A,t,x,y)=>{for(const d of secosOk(A))if(d.t>t&&hyp(x-d.x,(y-d.y)*1.15)<raioSeco(d))return true;return false};
export function aguaViva({corpo,n,dur=12,lenta=.7,fluido=false,seca=false}){
  const b=f=>corpo(f.x,f.y);let LC=null;
  return {
    ligar(L){LC=L},
    frio(x,y){const A=LC&&LC.arena;if(!A||!A.gelo)return false;if(emSeco(A,LC.t,x,y))return true;const k=corpo(x,y);return k>=0&&A.gelo[k]>LC.t},
    iniciar(A){A.gelo=Array(n).fill(0);A.choque=Array(n).fill(0);A.secos=[]},
    // passagem de pedras (base de pedra molhada + entulho) e chão evaporado (areia rachada), na grade de pixels do cenário
    desenharSecos(c,L){const A=L.arena;if(!A||!A.secos)return;for(const d0 of secosOk(A)){const d={...d0,r:raioSeco(d0),rachas:Array.isArray(d0.rachas)?d0.rachas.slice(0,4).map(q=>Array.isArray(q)?q.slice(0,5).filter(p=>Array.isArray(p)&&Math.abs(+p[0])<200&&Math.abs(+p[1])<200):[]):[]};const r=Math.min(SECO_DUR,d.t-L.t);if(r<=0)continue;const al=Math.min(1,r/1.2)*Math.min(1,(SECO_DUR-r)*5);if(al<=0)continue;
      c.save();c.globalAlpha=al;
      if(d.k==='p'){const sx=seixos(d);   // seixos claros como os da margem do rio, com contorno escuro, na grade de 3 px
        pixelado(c,d.x-d.r-10,d.y-d.r-10,d.x+d.r+10,d.y+d.r+10,k=>{k.fillStyle='#6E6650';for(const q of sx){k.beginPath();k.ellipse(q[0],q[1]+3,q[2]+4,q[2]*.8+4,0,0,7);k.fill()}
          k.fillStyle='#B9AE84';for(const q of sx){k.beginPath();k.ellipse(q[0],q[1]+3,q[2],q[2]*.8,0,0,7);k.fill()}
          k.fillStyle='#E2D8B2';for(const q of sx){k.beginPath();k.ellipse(q[0]-2,q[1],q[2]*.82,q[2]*.62,0,0,7);k.fill()}})}
      else pixelado(c,d.x-d.r-6,d.y-d.r-6,d.x+d.r+6,d.y+d.r+6,k=>{k.fillStyle='#E0A24C';k.beginPath();k.ellipse(d.x,d.y,d.r,d.r/1.15,0,0,7);k.fill();
        k.fillStyle='#C98838';k.beginPath();k.ellipse(d.x,d.y+d.r*.12,d.r*.78,d.r*.62,0,0,7);k.fill();
        k.strokeStyle='#8A5424';k.lineWidth=6;for(const q of d.rachas||[]){k.beginPath();q.forEach(([a,bb],i)=>i?k.lineTo(d.x+a,d.y+bb):k.moveTo(d.x+a,d.y+bb));k.stroke()}},3);
      c.restore()}},
    regra:{cor:'#5AC8FF',
      vel(L,f){const k=b(f),gel=k>=0&&L.arena.gelo[k]>L.t;if(gel)return f.tipos.includes('ICE')?1.25:1;if(fluido)return 1;return f.tipos.includes('WATER')?1.25:lenta},
      aderencia(L,f){const k=b(f);return k>=0&&L.arena.gelo[k]>L.t&&!f.tipos.includes('ICE')?.15:1}},
    congelada:(L,k)=>L.arena.gelo&&L.arena.gelo[k]>L.t,
    aoGolpe(L,g,x,y,por,R,teste){const A=L.arena;const vistos=new Set();
      for(const [px,py] of [[x,y],...Array.from({length:8},(_,i)=>[x+Math.cos(i*.785)*R*.7,y+Math.sin(i*.785)*R*.7])]){
        if(teste&&!teste(px,py))continue;const k=corpo(px,py);if(k<0||vistos.has(k))continue;vistos.add(k);const gel=A.gelo[k]>L.t;
        if(g.t==='ICE'&&!gel){A.gelo[k]=L.t+dur;aviso(L,por,'FROZEN!','#BFEFFF')}
        else if(g.t==='FIRE'&&gel){A.gelo[k]=0;aviso(L,por,'MELTED','#FFB070')}
        else if((g.t==='ROCK'||g.t==='GROUND'||(seca&&g.t==='FIRE'))&&!gel&&A.secos&&!emSeco(A,L.t,px,py)){const pe=g.t!=='FIRE';
          const d={x:Math.round(px),y:Math.round(py),r:pe?105:120,t:L.t+SECO_DUR,k:pe?'p':'s'};
          if(!pe)d.rachas=Array.from({length:4},(_,i)=>{let a=i*1.57+L.rnd(),x0=0,y0=0;const l=[[0,0]];for(let j=0;j<3;j++){a+=(L.rnd()-.5)*1.2;x0+=Math.cos(a)*30;y0+=Math.sin(a)*22;l.push([Math.round(x0),Math.round(y0)])}return l});
          const v=A.secos.findIndex(q=>q.t<=L.t);if(v>=0)A.secos[v]=d;else if(A.secos.length<SECO_MAX)A.secos.push(d);else{let m=0;A.secos.forEach((q,i)=>{if(q.t<A.secos[m].t)m=i});A.secos[m]=d}
          aviso(L,por,pe?'STEPPING STONES!':'EVAPORATED!',pe?'#D8C8A8':'#FFB070')}
        else if(g.t==='ELECTRIC'&&!gel&&L.t>A.choque[k]){A.choque[k]=L.t+1.2;
          for(const f of L.f){if(!noChao(f)||f.zona!=='agua'||corpo(f.x,f.y)!==k||emSeco(A,L.t,f.x,f.y))continue;
            ferir(L,f,.08,por);aviso(L,f,'SHOCK!','#FFE14A');if(!f.cond&&L.rnd()<.3)L.condicao(f,'par',por)}}}},
  };
}

// camada lida da pintura: canvas com alfa onde a regra de cor vale (e corpo bate). Faz uma vez, na primeira vez que precisa.
const CAMADAS=new Map();
// v173: a máscara exata do líquido (hd/liq/<arena>.png) vale mais que adivinhar pela cor; a cor fica de reserva
const MLIQ=new Map();
function mascLiq(fundo,chave){if(chave.includes('-')||!fundo._src||!fundo._src.startsWith('hd/'))return 0;let m=MLIQ.get(fundo._src);if(!m){m=new Image();m.onerror=()=>{m._erro=1};m.src=fundo._src.replace('hd/','hd/liq/').replace('.webp','.png');MLIQ.set(fundo._src,m)}return m._erro?0:m.complete&&m.naturalWidth?m:null}
export function aqueceMasc(src){mascLiq({_src:src},'');const k=(src.match(/(\w+)\.webp$/)||[])[1];setTimeout(()=>ladr(TIPO[k]||'gelo'),400)}   // baixa a máscara no começo da luta: o primeiro gelo já sai pronto
// v175: gelo, crosta, gelo derretido e maré com textura de placas rachadas (ladrilho de 576x384 do mundo que emenda), em alta e com borda macia
const LT={},LW=192,LH=128,LN=2,TIPO={caldera:'crosta',glacier:'fundo','ship-areia':'raso'};
const LTIPO={gelo:{g:[9,8],p:['#a4d2f0','#b9dff6','#cdebfb'],r:'#ffffff',s:'#86bbe2',b:'#e6f7ff',q:.62},crosta:{g:[13,11],p:['#2b2226','#362b2d','#423534'],r:'#ff8a2c',s:'#c2401a',b:'#6a5650',q:.5,o:'#150f12'},
  fundo:{g:[11,10],p:['#1c5c94','#226aa4','#2c7ab4'],r:'#6fbfe8',s:'#2f86c0',b:'#2c7ab4',q:.55},raso:{g:[12,11],p:['#45b6c0','#50c0c8','#5cc9cf'],r:'#a8f0ea',s:'#6fd6d8',b:'#5cc9cf',q:.6}};
function ladr(tipo){if(LT[tipo])return LT[tipo];const D=LTIPO[tipo],[gx,gy]=D.g,cw=LW/gx,ch=LH/gy,hs=(a,b)=>{const v=Math.sin(a*127.1+b*311.7+gx*7.3)*43758.5453;return v-Math.floor(v)},rgb=v=>[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)),P=D.p.map(rgb),cor={r:rgb(D.r),s:rgb(D.s),b:rgb(D.b),o:D.o&&rgb(D.o)};
  const w=LW*LN,h=LH*LN,cv=document.createElement('canvas');cv.width=w;cv.height=h;const X=cv.getContext('2d'),im=X.createImageData(w,h),T=im.data,li=v=>v<0?0:v>1?1:v;
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const x=(xx+.5)/LN,y=(yy+.5)/LN,a=Math.floor(x/cw),b=Math.floor(y/ch);let d1=1e9,d2=1e9,i1=0,i2=0,y1=0,y2=0;
    for(let j=b-1;j<b+2;j++)for(let i=a-1;i<a+2;i++){const u=(i+gx)%gx,v=(j+gy)%gy,px=(i+.15+hs(u,v)*.7)*cw,py=(j+.15+hs(v+31,u)*.7)*ch,d=Math.hypot(px-x,(py-y)*1.25);if(d<d1){d2=d1;i2=i1;y2=y1;d1=d;i1=v*gx+u;y1=py}else if(d<d2){d2=d;i2=v*gx+u;y2=py}}
    const e=d2-d1,viva=hs(Math.min(i1,i2),Math.max(i1,i2))<D.q,t=li(hs(i1,9)+(y1-y)/ch*.3)*2,n=Math.min(1,t|0),f=t-n,c=P[n].map((v,k)=>v+(P[n+1][k]-v)*f),o=(yy*w+xx)*4,mis=(q,m)=>{if(m>0)for(let k=0;k<3;k++)c[k]+=(q[k]-c[k])*m};
    if(y2<y1&&(cor.o||viva))mis(cor.b,li((3.6-e)/1.2)*.8);if(viva)mis(cor.s,li((2.7-e)/.9));if(viva)mis(cor.r,li((1.25-e)/.6));else if(cor.o)mis(cor.o,li((1.3-e)/.6));T[o]=c[0];T[o+1]=c[1];T[o+2]=c[2];T[o+3]=255}
  X.putImageData(im,0,0);return LT[tipo]=cv}
// contorno irregular (raio médio igual ao da regra) + beira de outra cor; use dentro de pixelado()
export function mancha(k,x,y,rx,ry,beira,dentro){const s=x*.013+y*.029,cam=()=>{k.beginPath();for(let i=0;i<48;i++){const a=i/48*6.2832,q=.985+.022*Math.sin(a*3+s)+.02*Math.sin(a*7+s*2.3)+.014*Math.sin(a*13+s*4.1);k[i?'lineTo':'moveTo'](x+Math.cos(a)*rx*q,y+Math.sin(a)*ry*q)}k.closePath()};
  k.save();cam();k.clip();dentro(k);k.globalCompositeOperation='source-atop';k.strokeStyle=beira;k.lineWidth=11;cam();k.stroke();k.restore()}
export function camada(fundo,chave,W,H,regra,corpo,k){const id=chave+':'+k;if(CAMADAS.has(id))return CAMADAS.get(id);
  if(!pronta(fundo)||typeof document==='undefined')return null;const ML=mascLiq(fundo,chave);if(ML===null)return null;
  const w=Math.round(W/3),h=Math.round(H/3),cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d',{willReadFrequently:true});   // v175: só o recorte (alfa); a textura entra em alta na hora de pintar
  if(ML){x.imageSmoothingEnabled=false;x.drawImage(ML,0,0,w,h);regra=null}else x.drawImage(fundo,0,0,w,h);const d=x.getImageData(0,0,w,h),p=d.data,sx=W/w,sy=H/h;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const o=(j*w+i)*4,ok=(regra?regra(p[o],p[o+1],p[o+2]):p[o+3]>20)&&(!corpo||corpo(i*sx,j*sy)===k);
    p[o]=p[o+1]=p[o+2]=255;p[o+3]=ok?regra?255:p[o+3]:0}
  x.putImageData(d,0,0);cv._tipo=TIPO[chave]||'gelo';
  if(CAMADAS.size>7){const [a,b]=CAMADAS.entries().next().value;CAMADAS.delete(a);b.width=b.height=0}CAMADAS.set(id,cv);return cv}
// a textura da camada (gelo, crosta...) só no pedaço que aparece: ladrilho em alta recortado pela máscara, com as rachaduras por cima
let _gc=null;export function pintaCam(c,cam,W,H,rachas){if(!cam)return;const m=c.getTransform(),z=m.a||1,cw=c.canvas._w||c.canvas.width,ch=c.canvas._h||c.canvas.height,x0=Math.max(0,Math.floor(-m.e/z)-2),y0=Math.max(0,Math.floor(-m.f/z)-2),x1=Math.min(W,Math.ceil((cw-m.e)/z)+2),y1=Math.min(H,Math.ceil((ch-m.f)/z)+2),w=x1-x0,h=y1-y0;if(w<=0||h<=0)return;
  if(!_gc)_gc=document.createElement('canvas');if(_gc.width<w||_gc.height<h){_gc.width=Math.max(_gc.width,w);_gc.height=Math.max(_gc.height,h)}const x=_gc.getContext('2d'),L=ladr(cam._tipo),e=3/LN;
  x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='copy';x.globalAlpha=1;x.imageSmoothingEnabled=true;x.setTransform(e,0,0,e,-x0,-y0);x.fillStyle=L._p||(L._p=x.createPattern(L,'repeat'));x.fillRect(x0/e,y0/e,w/e,h/e);x.globalCompositeOperation='source-over';
  if(rachas&&rachas.length){x.setTransform(1,0,0,1,-x0,-y0);x.globalAlpha=.8;x.strokeStyle='#FFFFFF';x.lineWidth=2.4;x.lineJoin=x.lineCap='round';for(const r of rachas){x.beginPath();r.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.stroke()}x.globalAlpha=1}
  x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='destination-in';x.drawImage(cam,x0*cam.width/W,y0*cam.height/H,w*cam.width/W,h*cam.height/H,0,0,w,h);x.globalCompositeOperation='source-over';c.drawImage(_gc,0,0,w,h,x0,y0,w,h)}
export function desenharGelo(c,cam,W,H,alfa,rachas){if(!cam)return;c.save();c.globalAlpha=.9*alfa;c.imageSmoothingEnabled=true;pintaCam(c,cam,W,H,rachas);c.restore()}
// v175: mancha de chão (gelo, crosta, derretido, queimado) desenhada à parte, com 1 ponto por unidade do mundo e borda macia. fn(k) desenha em coordenadas do mundo.
export const PXS=1;let _pc=null;
export function pixelado(c,x0,y0,x1,y1,fn){if(typeof document==='undefined')return;
  x0=Math.floor(x0);y0=Math.floor(y0);const w=Math.ceil(x1-x0)+1,h=Math.ceil(y1-y0)+1;if(w<=1||h<=1)return;
  if(!_pc)_pc=document.createElement('canvas');_pc._w=w;_pc._h=h;if(_pc.width<w||_pc.height<h){_pc.width=Math.max(_pc.width,w);_pc.height=Math.max(_pc.height,h)}
  const k=_pc.getContext('2d');k.setTransform(1,0,0,1,0,0);k.globalAlpha=1;k.globalCompositeOperation='source-over';k.clearRect(0,0,_pc.width,_pc.height);
  k.save();k.imageSmoothingEnabled=true;k.setTransform(1,0,0,1,-x0,-y0);fn(k);k.restore();c.save();c.imageSmoothingEnabled=true;c.drawImage(_pc,0,0,w,h,x0,y0,w,h);c.restore()}
export function rachasEm(sr,pt,n){return Array.from({length:n},()=>{let p=pt(sr);if(!p)return [];const l=[[p[0],p[1]]];let a=sr()*6.283;for(let j=0;j<5;j++){a+=(sr()-.5)*1.4;p=[p[0]+Math.cos(a)*30,p[1]+Math.sin(a)*22];l.push(p)}return l})}
export function faiscas(c,pt,n=12){c.save();c.strokeStyle='#FFF27A';c.lineWidth=3;c.shadowColor='#FFE14A';c.shadowBlur=10;
  for(let i=0;i<n;i++){const q=pt();if(!q)continue;let [x,y]=q,a=Math.random()*6.28;c.beginPath();c.moveTo(x,y);for(let j=0;j<4;j++){a+=(Math.random()-.5)*1.6;x+=Math.cos(a)*18;y+=Math.sin(a)*13;c.lineTo(x,y)}c.stroke()}c.restore()}
// ponto sorteado dentro de uma máscara (para faíscas/rachaduras)
export function pontoMasc(k,rn,teste){for(let t=0;t<40;t++){const x=rn()*k.w*k.S,y=rn()*k.h*k.S;if(naMasc(k,x,y)&&(!teste||teste(x,y)))return [x,y]}return null}

// ======================= MATO VIVO =======================
// moitas: [{x,y,rx,ry}] + tufos (figuras) espalhados dentro. Parado 0,6 s some da vista; Planta cura 1%/s.
// FOGO: a moita queima 4 s (fere quem está dentro) e fica queimada 40 s (sem esconder, tufos somem). ÁGUA apaga.
const FOGO=img('anim/fire5.png');
export function matoVivo({moitas,tufos=['mato1','mato2','mato3','mato4','mato5','mato6','mato7','mato8'],larg=120,sem=7}){
  const sr=semente(sem);
  // tufos fixos dentro de cada moita (em fileiras, para cobrir a moita toda)
  const T=moitas.map(e=>{const l=[];const n=Math.max(4,Math.round(e.rx*e.ry/2600));for(let i=0;i<n*3&&l.length<n;i++){const a=sr()*6.283,k=Math.sqrt(sr())*.92,x=e.x+Math.cos(a)*e.rx*k,y=e.y+Math.sin(a)*e.ry*k;
    if(l.some(q=>hyp(q.x-x,(q.y-y)*1.6)<larg*.42))continue;l.push({x,y,s:tufos[Math.floor(sr()*tufos.length)],w:larg*(.85+sr()*.3),flip:sr()<.5})}return l});
  const CH=Array.from({length:9},(_,i)=>{const a=i*2.39996,k=Math.sqrt((i+.5)/9);return [Math.cos(a)*k,Math.sin(a)*k,sr()]}).sort((p,q)=>p[1]-q[1]);
  const CZ=Array.from({length:40},()=>{const a=sr()*6.283,k=Math.sqrt(sr());return [Math.cos(a)*k,Math.sin(a)*k,3+sr()*4]});
  const idx=(f)=>moitas.findIndex(e=>naElip(f.x,f.y,e));
  const M={moitas,
    iniciar(A){A.mato=moitas.map(()=>({q:0,ate:0}))},
    regra:{cor:'#4FBF3A',
      passo(L,f,dt){const m=L.arena.mato[idx(f)];if(!m)return;
        if(m.q>L.t){if(f.tipos.includes('FIRE'))return;f._fogoT=(f._fogoT||0)+dt;
          if(f._fogoT>=.5){f._fogoT-=.5;ferir(L,f,.015);if(!f.cond&&L.rnd()<.08)L.condicao(f,'brn',null)}return}
        if(m.ate>L.t)return;
        const mexe=hyp(f.vx,f.vy)>25||hyp(f.kx||0,f.ky||0)>25,ataca=!!(f.preparo||f.feixe||f.dash||f.salto||f.cava||f.intervalo>0);
        if(mexe||ataca||f._matoUlt==null||L.t-(f._matoVisto||-9)>.2)f._matoUlt=L.t;f._matoVisto=L.t;
        if(f.tipos.includes('GRASS')&&f.hp<f.st.hp){f.hp=Math.min(f.st.hp,f.hp+f.st.hp*.01*dt);f._matoCura=(f._matoCura||0)+dt;if(f._matoCura>=2){f._matoCura=0;aviso(L,f,'+HP','#7BE070')}}},
      // oculto roda nos dois lados da rede: só usa campos que vão pela rede (posição, zona) e o estado da arena
      oculto(L,f){const k=idx(f),m=L.arena.mato&&L.arena.mato[k];if(!m||m.ate>L.t)return false;
        if(f._matoUlt!=null&&L.t-f._matoUlt<.6)return false;if(hyp(f.vx||0,f.vy||0)>25)return false;
        const o=L.outro(f);if(!o||!o.vivo)return false;if(idx(o)===k)return false;return hyp(o.x-f.x,o.y-f.y)>110},
      evitar(L,f){const m=L.arena.mato[idx(f)];return !!(m&&m.q>L.t&&!f.tipos.includes('FIRE'))}},
    aoGolpe(L,g,x,y,por,R){const A=L.arena;moitas.forEach((e,k)=>{const m=A.mato[k];if(!toca((px,py)=>naElip(px,py,e),x,y,R))return;
      if(g.t==='FIRE'&&m.q<=L.t&&m.ate<=L.t){m.q=L.t+4;m.ate=L.t+44;aviso(L,por,'GRASS ON FIRE!','#FF8A3A')}
      else if(g.t==='WATER'&&m.q>L.t){m.q=L.t}})},
    // tufos em pé (entram na fila de profundidade com os lutadores); queimados somem
    decor(L){const A=L.arena,out=[];if(!A||!A.mato)return out;T.forEach((l,k)=>{const m=A.mato[k];if(!m)return;const queima=m.q>L.t;
      if(m.ate>L.t&&!queima){const volta=m.ate-L.t;if(volta>4)return;for(const t of l)out.push({...t,a:1-volta/4})}
      else for(const t of l)out.push({...t,a:queima?Math.max(0,(m.q-L.t)/4):1})});return out},
    desenharChao(c,L){const A=L.arena;if(!A||!A.mato)return;c.save();A.mato.forEach((m,k)=>{const e=moitas[k];if(m.ate<=L.t)return;const fogo=m.q>L.t,volta=m.ate-L.t;
      c.globalAlpha=(fogo?Math.min(1,(4-(m.q-L.t))*1.2):1)*Math.min(1,volta/6);
      const ga=c.globalAlpha;pixelado(c,e.x-e.rx,e.y-e.ry,e.x+e.rx,e.y+e.ry,k=>{k.globalAlpha=ga;
        k.save();k.translate(e.x,e.y);k.scale(1,e.ry/e.rx);const gr=k.createRadialGradient(0,0,e.rx*.2,0,0,e.rx);gr.addColorStop(0,'rgba(34,24,14,.78)');gr.addColorStop(.7,'rgba(48,34,20,.6)');gr.addColorStop(1,'rgba(48,34,20,0)');
        k.fillStyle=gr;k.beginPath();k.arc(0,0,e.rx,0,6.283);k.fill();k.restore();
        k.fillStyle='rgba(150,140,128,.9)';for(const [u,v,s] of CZ)k.fillRect(e.x+u*e.rx*.85,e.y+v*e.ry*.85,Math.max(3,s),Math.max(3,s*.7))},4)});c.restore()},
    desenharFogo(c,L){const A=L.arena;if(!A||!A.mato)return;A.mato.forEach((m,k)=>{if(m.q>L.t)fogoNaElipse(c,L,moitas[k],m.q-L.t,4,CH)})},
    desenharOculto(c,L,f){c.save();c.strokeStyle='#3FA830';c.lineWidth=3;c.lineCap='round';
      for(let i=0;i<7;i++){const bx=f.x+(i-3)*10,sw=Math.sin(L.t*5+i*1.7)*5;c.beginPath();c.moveTo(bx,f.y+6);c.quadraticCurveTo(bx+sw*.5,f.y-14,bx+sw,f.y-32-(i%3)*5);c.stroke()}c.restore()},
  };
  return M;
}
// chamas de pixel (fire5.png, quadros de 192) espalhadas numa elipse; r = tempo que resta, dur = duração total
export function fogoNaElipse(c,L,e,r,dur,CH){if(!pronta(FOGO))return;c.save();c.imageSmoothingEnabled=true;const ent=Math.min(1,(dur-r)*3),sai=Math.min(1,r*2);
  for(const [u,v,fs] of CH){const fr=1+Math.floor((L.t*10+fs*7)%6),s=(.42+fs*.22)*Math.min(ent,sai+.3);c.globalAlpha=Math.min(1,sai*1.5);
    const x=e.x+u*e.rx*.78,y=e.y+v*e.ry*.78;c.drawImage(FOGO,(fr%5)*192,Math.floor(fr/5)*192,192,192,x-96*s,y-170*s,192*s,192*s)}c.restore()}
export const espiral=(n,sr)=>Array.from({length:n},(_,i)=>{const a=i*2.39996,k=Math.sqrt((i+.5)/n);return [Math.cos(a)*k,Math.sin(a)*k,sr()]}).sort((p,q)=>p[1]-q[1]);

// ======================= ARMADILHA: FAIXA =======================
// algo atravessa o mapa numa faixa sorteada (tronco, pedra rolando, onda, rolo de capim seco). Aviso antes.
// Quem está no chão leva dano e é derrubado; pular, esquivar ou estar embaixo da terra escapa.
// estilo: 'rola' (casca corre, pontas paradas: tronco), 'gira' (figura gira: pedra, capim), 'onda' (figura balança)
export function faixa({nome,txt,cor='#E0B070',src,w,h,t0=15,ciclo=22,av=3,vel=700,frac=.1,estilo='rola',chave='tr',vertical=false}){
  const IM=img(src),NR=ROLA[src.replace(/^hd\//,'').replace(/\.webp$/,'')]||0;   // v173: NR quadros da figura girando de verdade (a luz fica parada)
  return {
    iniciar(A){A[chave+'N']=-1;A[chave]=null},
    // v126 (pedido dele): golpe VOADOR (vento) que cai perto do tronco/feno manda ele de volta. Quem soprou fica protegido dessa passada.
    soprar(L,g,x,y,por,R=40){if(!g||g.t!=='FLYING'||!por)return;const T=L.arena&&L.arena[chave];if(!T||L.t-T.t0<av||L.t<(T.sopro||0))return;
      const dx=Math.abs(x-T.x),dy=Math.abs(y-T.y),m=R+140;if(!(vertical?(dx<h/2+m&&dy<w/2+m):(dx<w/2+m&&dy<h/2+m)))return;
      T.dir=-T.dir;T.hit=[por.lado+':'+por.idx];T.sopro=L.t+.8;aviso(L,por,'BLOWN BACK!','#BFEFFF')},
    passo(L,dt,Lm){const A=L.arena;if(L.t<t0||L.fim)return;const n=Math.floor((L.t-t0)/ciclo);
      if(A[chave+'N']!==n){A[chave+'N']=n;const dir=L.rnd()<.5?1:-1;
        if(vertical)A[chave]={x:Lm.x0+180+L.rnd()*(Lm.x1-Lm.x0-360),dir,t0:L.t,y:dir>0?Lm.y0-200:Lm.y1+200,hit:[]};
        else A[chave]={y:Lm.y0+180+L.rnd()*(Lm.y1-Lm.y0-360),dir,t0:L.t,x:dir>0?Lm.x0-200:Lm.x1+200,hit:[]};
        L.emit({tipo:'evento',nome})}
      const T=A[chave];if(!T||L.t-T.t0<av)return;
      if(vertical){T.y+=T.dir*vel*dt;if(T.y<Lm.y0-400||T.y>Lm.y1+400){A[chave]=null;return}}
      else{T.x+=T.dir*vel*dt;if(T.x<Lm.x0-400||T.x>Lm.x1+400){A[chave]=null;return}}
      for(const f of L.f){const id=f.lado+':'+f.idx;if(!noChao(f)||f.iframes>0||T.hit.includes(id))continue;
        const dx=Math.abs(f.x-T.x),dy=Math.abs(f.y-T.y),ok=vertical?(dx<h/2+f.raio*.5&&dy<w/2+f.raio*.3):(dx<w/2+f.raio*.5&&dy<h/2+f.raio*.3);
        if(ok){T.hit.push(id);ferir(L,f,frac);
          if(vertical){f.ky=T.dir*650;f.kx=(f.x<T.x?-1:1)*220}else{f.kx=T.dir*650;f.ky=(f.y<T.y?-1:1)*220}
          f.caido=Math.max(f.caido||0,.5);aviso(L,f,txt,cor)}}},
    desenhar(c,L,Lm){const T=L.arena[chave];if(!T)return;c.save();const dt0=L.t-T.t0;
      if(dt0<av){const p=.35+.3*Math.sin(L.t*14);c.globalAlpha=p;c.fillStyle='rgba(255,60,60,.35)';c.setLineDash([26,18]);c.lineWidth=4;c.strokeStyle='#FFFFFF';
        c.font='900 italic 54px "Avenir Next Condensed",sans-serif';c.textAlign='center';
        if(vertical){c.fillRect(T.x-h/2,Lm.y0,h,Lm.y1-Lm.y0);c.beginPath();c.moveTo(T.x-h/2,Lm.y0);c.lineTo(T.x-h/2,Lm.y1);c.moveTo(T.x+h/2,Lm.y0);c.lineTo(T.x+h/2,Lm.y1);c.stroke();c.setLineDash([]);
          c.globalAlpha=.9;c.fillStyle='#FF3D3D';c.save();c.translate(T.x,T.dir>0?Lm.y0+90:Lm.y1-90);c.rotate(Math.PI/2);c.fillText(T.dir>0?'>>>':'<<<',0,18);c.restore()}
        else{c.fillRect(Lm.x0,T.y-h/2,Lm.x1-Lm.x0,h);c.beginPath();c.moveTo(Lm.x0,T.y-h/2);c.lineTo(Lm.x1,T.y-h/2);c.moveTo(Lm.x0,T.y+h/2);c.lineTo(Lm.x1,T.y+h/2);c.stroke();c.setLineDash([]);
          c.globalAlpha=.9;c.fillStyle='#FF3D3D';c.fillText(T.dir>0?'>>>':'<<<',T.dir>0?Lm.x0+80:Lm.x1-80,T.y+18)}}
      else if(pronta(IM)){const x=T.x,y=T.y;c.globalAlpha=1;const iw=IM.naturalWidth,ih=IM.naturalHeight;
        c.fillStyle='rgba(0,0,0,.22)';c.beginPath();c.ellipse(x+10,y+h*.3,(vertical?h:w)*.5,h*.16+8,0,0,6.283);c.fill();
        if(NR){const fw=iw/NR,q=((Math.floor(x/(fw*.46)/6.2832*NR)%NR)+NR)%NR,X=x-fw*.5,Y=y-ih*(estilo==='rola'?.5:.667);c.imageSmoothingEnabled=true;c.drawImage(IM,q*fw,0,fw,ih,X,Y,fw,ih)}
        else if(estilo==='rola'){const y0=y-h/2,e=h*.1;   // pontas paradas; o meio corre de lado, parecendo girar
          c.drawImage(IM,0,0,iw,ih*.1,x-w/2,y0,w,e);c.drawImage(IM,0,ih*.9,iw,ih*.1,x-w/2,y0+h-e,w,e);
          c.save();c.beginPath();c.rect(x-w/2,y0+e-1,w,h-2*e+2);c.clip();const off=((T.x*T.dir*.9)%w+w)%w;
          for(const k of [-1,0])c.drawImage(IM,0,ih*.1,iw,ih*.8,x-w/2+off+k*w,y0+e-1,w,h-2*e+2);
          const g=c.createLinearGradient(x-w/2,0,x+w/2,0);g.addColorStop(0,'rgba(0,0,0,.35)');g.addColorStop(.35,'rgba(0,0,0,0)');g.addColorStop(.7,'rgba(255,240,200,.12)');g.addColorStop(1,'rgba(0,0,0,.4)');c.fillStyle=g;c.fillRect(x-w/2,y0,w,h);c.restore()}
        else{const a=estilo==='gira'?(vertical?T.y:T.x)*T.dir/(w*.5):Math.sin(L.t*8)*.08,hh=w*ih/iw;c.save();c.translate(x,y-hh*.35);c.rotate(a);c.drawImage(IM,-w/2,-hh/2,w,hh);c.restore()}
        c.fillStyle='rgba(190,160,110,.35)';for(let i=0;i<5;i++){const d=-T.dir*(30+i*26+Math.random()*10),q=(Math.random()-.5)*h*.6;c.beginPath();vertical?c.arc(x+q,y+d,10+i*3,0,6.283):c.arc(x+d,y+q,10+i*3,0,6.283);c.fill()}}
      c.restore()},
  };
}

// ======================= ARMADILHA: MARCAS =======================
// círculos de aviso perto dos lutadores; depois de 'av' s cai o golpe (raio, estalactite, gás, gêiser, entulho).
// Quem está dentro leva dano (e às vezes uma condição). O golpe aparece com uma animação de golpe já existente (evento mapaFx).
export function marcas({nome,txt,cor,anim,t0=12,ciclo=18,n=3,av=1.6,R=70,frac=.1,cond=null,chCond=.25,poupa=null,chave='mk',derruba=true,aoCair=null,quebra=true}){   // v135: cond pode ser lista (sorteia uma); aoCair(L,m) depois de cada queda
  return {
    iniciar(A){A[chave+'N']=-1;A[chave]=[]},
    passo(L,dt,Lm,livre){const A=L.arena;if(L.t<t0||L.fim)return;const k=Math.floor((L.t-t0)/ciclo);
      if(A[chave+'N']!==k){A[chave+'N']=k;L.emit({tipo:'evento',nome});
        for(const f of L.f){if(!f.vivo||f.fora)continue;for(let i=0;i<n;i++){
          for(let t=0;t<12;t++){const a=L.rnd()*6.283,d=i===0?L.rnd()*40:60+L.rnd()*200,x=f.x+Math.cos(a)*d,y=f.y+Math.sin(a)*d*.75;
            if(x<Lm.x0+R||x>Lm.x1-R||y<Lm.y0+R||y>Lm.y1-R/2)continue;if(livre&&!livre(x,y))continue;if(A[chave].some(m=>hyp(m.x-x,m.y-y)<R*1.7))continue;
            A[chave].push({x,y,t:L.t+i*.35});break}}}}
      for(let i=A[chave].length-1;i>=0;i--){const m=A[chave][i];if(L.t<m.t+av)continue;A[chave].splice(i,1);L.emit({tipo:'mapaFx',anim,x:m.x,y:m.y});
        for(const f of L.f){if(!noChao(f)||f.iframes>0)continue;if(hyp(f.x-m.x,(f.y-m.y)/.6)>R+f.raio*.3)continue;if(poupa&&poupa(f))continue;
          ferir(L,f,frac);aviso(L,f,txt,cor);if(derruba){f.caido=Math.max(f.caido||0,.35);const a=Math.atan2(f.y-m.y,f.x-m.x);f.kx=Math.cos(a)*200;f.ky=Math.sin(a)*200}
          if(cond&&!f.cond&&L.rnd()<chCond)L.condicao(f,Array.isArray(cond)?cond[Math.floor(L.rnd()*cond.length)]:cond,null)}
        if(quebra)for(const p of L.pedras)if(p.estado<2&&hyp(p.x-m.x,p.y-m.y)<p.r+R*.6)L.danoPedra(p,90);if(aoCair)aoCair(L,m)}},
    desenhar(c,L){const l=L.arena[chave];if(!l||!l.length)return;c.save();for(const m of l){const u=(L.t-m.t)/av;if(u<0)continue;
      c.globalAlpha=.35+.35*Math.sin(L.t*16);c.fillStyle=cor+'55';c.strokeStyle=cor;c.lineWidth=4;c.beginPath();c.ellipse(m.x,m.y,R,R*.6,0,0,6.283);c.fill();c.stroke();
      c.globalAlpha=.85;c.beginPath();c.ellipse(m.x,m.y,R*Math.min(1,u),R*.6*Math.min(1,u),0,0,6.283);c.stroke()}c.restore()},
  };
}

// Power Plant (mapa grande, v106) — pedido dele 13/12: "arenas pequenas e sem vida, faltam obstáculos e interações".
// Mundo 3200x1800, câmera segue a luta. Fundo = piso metálico pintado (fundos/px/powerplant.png, 3840x2160);
// geradores, transformadores, barris, caixas, bobinas e consoles são figuras soltas (fundos/powerplant/*.png): quebram e deixam a sucata.
// REGRA ANTIGA (preservada): PLACA ELÉTRICA paraliza quem não é Elétrico nem Terrestre; Elétrico recarrega 20% mais rápido nela.
// SOMBRA (as duas faixas escuras dos lados): Fantasma e Sombrio ficam invisíveis parados dentro dela.
// REAÇÕES NOVAS: ÁGUA numa placa dá CURTO (a placa apaga por 9 s e choca quem está em cima; Elétrico religa);
// BARRIL explosivo: FOGO ou quebrar acende o pavio (0,4 s) e explode em área, empurrando e queimando (explosão em cadeia);
// ELÉTRICO num gerador/transformador intactos descarrega em volta (7 s de recarga).
// ARMADILHA: raios caindo (círculos de aviso e depois "Thunder").
import {marcas,pixelado,noChao,ferir,aviso,toca,hyp} from './vivo.js';

const W=3200,H=1800;
const CHANCE_PARALISIA=.05, TICK_PLACA=.5, BONUS_RECARGA=1.2, VEL_PARADO=30, DELAY_REVELA=.7;
// placas e sombras medidas sobre a pintura (mundo 3200x1800)
const PLACAS=[{x0:966,y0:184,x1:1380,y1:496},{x0:1822,y0:184,x1:2238,y1:496},{x0:966,y0:1226,x1:1380,y1:1542},{x0:1822,y0:1226,x1:2238,y1:1542}];
const SOMBRAS=[{x0:100,y0:276,x1:570,y1:1500},{x0:2630,y0:276,x1:3096,y1:1500}];
const imune=f=>f.tipos.includes('ELECTRIC')||f.tipos.includes('GROUND');
const escuro=f=>f.tipos.includes('GHOST')||f.tipos.includes('DARK');
const naPlaca=(x,y,r)=>x>=r.x0&&x<=r.x1&&y>=r.y0&&y<=r.y1;

const S='fundos/powerplant/';
// tipo de cada obstáculo: o resto do código acha os barris e as máquinas elétricas por aqui
const mk=(tipo,x,y,r,hpMax,extra={})=>({x,y,r,s:tipo,q:tipo+'_q',hpMax,tipo,...extra});
const PED=[
  mk('gerador',1600,870,72,320,{ele:1}),mk('gerador',2500,1440,72,320,{ele:1}),
  mk('transformador',1600,330,46,260,{ele:1,alto:true}),mk('transformador',780,1160,46,260,{ele:1,alto:true}),mk('transformador',2420,640,46,260,{ele:1,alto:true}),
  mk('barril',1260,700,34,120,{bar:1}),mk('barril',1950,1100,34,120,{bar:1}),mk('barril',780,760,34,120,{bar:1}),mk('barril',2430,1040,34,120,{bar:1}),
  mk('caixas',420,640,60,240),mk('caixas',2780,1160,60,240),
  mk('bobina',900,1020,52,200),mk('bobina',2300,820,52,200),
  mk('console',1000,600,56,240,{alto:true}),mk('console',2200,1300,56,240,{alto:true}),
];
const BAR=PED.map((p,i)=>p.bar?i:-1).filter(i=>i>=0);
const ELE=PED.map((p,i)=>p.ele?i:-1).filter(i=>i>=0);
const dentro=(L,x,y,m=0)=>L.pedras.some(p=>p.estado<2&&hyp(p.x-x,(p.y-y)*1.3)<p.r+m);

const RAIO=marcas({nome:'LIGHTNING STORM',txt:'STRUCK!',cor:'#FFE14A',anim:'Thunder',t0:16,ciclo:16,n:2,av:1.6,R:80,frac:.1,cond:'par',chCond:.3,poupa:f=>f.tipos.includes('ELECTRIC')});

const R_EXPLOSAO=230, PAVIO=.4, R_DESCARGA=300, RECARGA_DESC=7, CURTO=9;

function explode(L,k){const p=L.pedras[BAR[k]],A=L.arena;L.emit({tipo:'mapaFx',anim:'Egg Bomb',x:p.x,y:p.y});A.bx[k]=L.t;
  for(const f of L.f){if(!noChao(f)||f.iframes>0)continue;if(hyp(f.x-p.x,(f.y-p.y)/.75)>R_EXPLOSAO+f.raio*.3)continue;
    ferir(L,f,.13);aviso(L,f,'EXPLOSION!','#FF8A3A');f.caido=Math.max(f.caido||0,.4);const a=Math.atan2(f.y-p.y,f.x-p.x);f.kx=Math.cos(a)*520;f.ky=Math.sin(a)*520;
    if(!f.cond&&!f.tipos.includes('FIRE')&&L.rnd()<.25)L.condicao(f,'brn',null)}
  for(const q of L.pedras)if(q!==p&&q.estado<2&&hyp(q.x-p.x,q.y-p.y)<R_EXPLOSAO*.85+q.r)L.danoPedra(q,170)}
function descarrega(L,k,por){const p=L.pedras[ELE[k]],A=L.arena;A.des[k]=L.t+RECARGA_DESC;A.dv[k]=L.t;L.emit({tipo:'mapaFx',anim:'Discharge',x:p.x,y:p.y});
  for(const f of L.f){if(!noChao(f)||f.iframes>0||imune(f))continue;if(hyp(f.x-p.x,(f.y-p.y)/.75)>R_DESCARGA+f.raio*.3)continue;
    ferir(L,f,.07,por);aviso(L,f,'DISCHARGE!','#FFE14A');if(!f.cond&&L.rnd()<.35)L.condicao(f,'par',por)}}
function curto(L,k,por){const A=L.arena,r=PLACAS[k];A.curto[k]=L.t+CURTO;A.cv[k]=L.t;L.emit({tipo:'mapaFx',anim:'Spark',x:(r.x0+r.x1)/2,y:(r.y0+r.y1)/2});aviso(L,por,'SHORT CIRCUIT!','#FFE14A');
  for(const f of L.f){if(!noChao(f)||imune(f)||!naPlaca(f.x,f.y,r))continue;ferir(L,f,.08,por);aviso(L,f,'SHOCKED!','#FFE14A');if(!f.cond&&L.rnd()<.4)L.condicao(f,'par',por)}}

export const POWERPLANT = {
  nome:'Power Plant', W, H, cavavel:true, fundo:'fundos/px/powerplant.png',
  regra:'BIG MAP · LIVE PANELS PARALYZE · WATER SHORTS PANELS · EXPLOSIVE BARRELS · LIGHTNING', evento:'nenhum',
  limite:{x0:130, y0:210, x1:3070, y1:1540},
  alto:[], penhasco:[], rampas:[],
  sprites:{
    gerador:{src:S+'gerador.png',w:270,ay:.8},gerador_q:{src:S+'gerador_q.png',w:170,ay:.75},
    transformador:{src:S+'transformador.png',w:150,ay:.85,alto:true},transformador_q:{src:S+'transformador_q.png',w:220,ay:.75},
    barril:{src:S+'barril.png',w:100,ay:.85},barril_q:{src:S+'barril_q.png',w:165,ay:.7},
    caixas:{src:S+'caixas.png',w:210,ay:.8},caixas_q:{src:S+'caixas_q.png',w:225,ay:.75},
    bobina:{src:S+'bobina.png',w:160,ay:.82},bobina_q:{src:S+'bobina_q.png',w:165,ay:.75},
    console:{src:S+'console.png',w:190,ay:.85,alto:true},console_q:{src:S+'console_q.png',w:215,ay:.75},
  },
  pedras:PED,
  // a primeira zona da lista vence: placas antes das sombras
  zonas:[...PLACAS.map(r=>({tipo:'placa',ret:r})),...SOMBRAS.map(r=>({tipo:'sombra',ret:r}))],
  iniciar(L){const A=L.arena={};RAIO.iniciar(A);A.curto=[0,0,0,0];A.cv=[0,0,0,0];A.bar=BAR.map(()=>0);A.bx=BAR.map(()=>0);A.des=ELE.map(()=>0);A.dv=ELE.map(()=>0)},
  regras:{
    placa:{
      cor:'#FFE14A',
      passo(L,f,dt){
        if(imune(f)||!f.vivo)return;
        if(L.arena.curto[f.zonaI]>L.t)return;   // placa em curto: apagada
        f.ppPlacaT=(f.ppPlacaT||0)+dt;
        if(f.ppPlacaT>=TICK_PLACA){f.ppPlacaT-=TICK_PLACA;
          if(!f.cond&&L.rnd()<CHANCE_PARALISIA){L.condicao(f,'par',null);L.emit({tipo:'zonaAviso',f,txt:'SHOCKED!',cor:'#FFE14A'})}}
      },
      recarga(L,f){return f.tipos.includes('ELECTRIC')&&L.arena.curto[f.zonaI]<=L.t?BONUS_RECARGA:1},
      evitar(L,f){return !imune(f)&&L.arena.curto[f.zonaI]<=L.t},
    },
    sombra:{
      cor:'#8A7CC8',
      passo(L,f,dt){
        if(!escuro(f))return;
        const mexe=hyp(f.vx,f.vy)>VEL_PARADO||hyp(f.kx||0,f.ky||0)>VEL_PARADO;
        const ataca=!!(f.preparo||f.feixe||f.dash||f.salto||f.cava||f.intervalo>0);
        if(mexe||ataca||f.ppUlt==null)f.ppUlt=L.t;
      },
      oculto(L,f){
        if(!escuro(f)||f.ppUlt==null)return false;
        if(f.preparo||f.feixe||f.dash||f.salto)return false;
        return L.t-f.ppUlt>=DELAY_REVELA;
      },
    },
  },
  aoGolpe(L,g,x,y,por,R){const A=L.arena;if(!A||!A.curto)return;
    if(g.t==='WATER'){PLACAS.forEach((r,k)=>{if(A.curto[k]<=L.t&&toca((px,py)=>naPlaca(px,py,r),x,y,R))curto(L,k,por)})}
    else if(g.t==='ELECTRIC'){PLACAS.forEach((r,k)=>{if(A.curto[k]>L.t&&toca((px,py)=>naPlaca(px,py,r),x,y,R)){A.curto[k]=0;aviso(L,por,'POWER BACK','#FFE14A')}});
      ELE.forEach((i,k)=>{const p=L.pedras[i];if(p.estado<2&&A.des[k]<=L.t&&hyp(p.x-x,p.y-y)<p.r+R*.8+14)descarrega(L,k,por)})}
    else if(g.t==='FIRE'){BAR.forEach((i,k)=>{const p=L.pedras[i];if(p.estado<2&&hyp(p.x-x,p.y-y)<p.r+R*.8+14){L.danoPedra(p,9999)}})}},
  passo(L,dt){const A=L.arena;
    BAR.forEach((i,k)=>{const p=L.pedras[i];if(A.bar[k]===0&&p.estado===2){A.bar[k]=L.t+PAVIO}
      if(A.bar[k]>0&&L.t>=A.bar[k]){A.bar[k]=-1;explode(L,k)}});
    RAIO.passo(L,dt,POWERPLANT.limite,(x,y)=>!dentro(L,x,y,24))},
  pal:{fundo:'rgba(10,12,18,', sombra:'rgba(20,24,34,', lado:'#222934', luz:'rgba(255,226,120,', poeira:[92,100,112]},
  semMarca(x,y){return PLACAS.some(r=>x>=r.x0-6&&x<=r.x1+6&&y>=r.y0-6&&y<=r.y1+6)},

  // ---- visual (só desenho; Math.random liberado) ----
  desenharChao(c,L,dt){
    const A=L.arena;if(!A||!A.curto)return;
    const S0=POWERPLANT._sp||(POWERPLANT._sp=[]);
    // placa apagada: escurece e solta faíscas fracas; a volta é gradual
    c.save();PLACAS.forEach((r,k)=>{const rest=A.curto[k]-L.t;if(rest<=0)return;c.globalAlpha=Math.min(.7,rest*.5);c.fillStyle='#10131A';c.fillRect(r.x0,r.y0,r.x1-r.x0,r.y1-r.y0);
      if(Math.random()<dt*5)S0.push({x:r.x0+14+Math.random()*(r.x1-r.x0-28),y:r.y0+14+Math.random()*(r.y1-r.y0-28),a:Math.random()*6.28,t:0,dur:.1+Math.random()*.1})});c.restore();
    if(Math.random()<dt*14){const k=(Math.random()*4)|0;if(A.curto[k]<=L.t){const r=PLACAS[k];S0.push({x:r.x0+14+Math.random()*(r.x1-r.x0-28),y:r.y0+14+Math.random()*(r.y1-r.y0-28),a:Math.random()*6.28,t:0,dur:.09+Math.random()*.1})}}
    c.save();c.lineCap='round';
    for(let i=S0.length-1;i>=0;i--){const s=S0[i];s.t+=dt;if(s.t>=s.dur){S0.splice(i,1);continue}
      const k=1-s.t/s.dur;let x=s.x,y=s.y,a=s.a;
      c.beginPath();c.moveTo(x,y);
      for(let j=0;j<4;j++){a+=(Math.random()-.5)*1.8;x+=Math.cos(a)*(10+Math.random()*10);y+=Math.sin(a)*(10+Math.random()*10)*.8;c.lineTo(x,y)}
      c.strokeStyle='rgba(255,240,140,'+(.85*k)+')';c.lineWidth=3;c.stroke();
      c.strokeStyle='rgba(255,255,230,'+(.9*k)+')';c.lineWidth=1.2;c.stroke()}
    c.restore();
    // pavio aceso dos barris: anel vermelho piscando no raio da explosão; marca queimada no chão depois
    c.save();BAR.forEach((i,k)=>{const p=L.pedras[i],b=A.bar[k];
      if(b>L.t){const u=1-(b-L.t)/PAVIO;c.globalAlpha=.3+.3*Math.sin(L.t*40);c.strokeStyle='#FF3D3D';c.fillStyle='rgba(255,70,40,.25)';c.lineWidth=5;c.beginPath();c.ellipse(p.x,p.y,R_EXPLOSAO*(.4+.6*u),R_EXPLOSAO*.75*(.4+.6*u),0,0,6.283);c.fill();c.stroke()}
      else if(b<0){const t=L.t-A.bx[k],ga=Math.min(.45,.45*(1-t/60));if(ga>0){const rx=R_EXPLOSAO*.42,ry=R_EXPLOSAO*.3;
        pixelado(c,p.x-rx,p.y+6-ry,p.x+rx,p.y+6+ry,q=>{q.globalAlpha=ga;q.fillStyle='#07080B';q.beginPath();q.ellipse(p.x,p.y+6,rx,ry,0,0,6.283);q.fill()})}}});c.restore();
    // arcos saindo da máquina que descarregou
    c.save();c.strokeStyle='#FFF27A';c.lineWidth=3;c.shadowColor='#FFE14A';c.shadowBlur=10;c.lineCap='round';
    ELE.forEach((i,k)=>{const t=L.t-A.dv[k];if(t<0||t>.6)return;const p=L.pedras[i];c.globalAlpha=1-t/.6;
      for(let n=0;n<7;n++){let a=n*.9+Math.random()*.4,x=p.x,y=p.y;c.beginPath();c.moveTo(x,y);for(let j=0;j<7;j++){a+=(Math.random()-.5)*1.1;x+=Math.cos(a)*R_DESCARGA/7;y+=Math.sin(a)*R_DESCARGA/7*.75;c.lineTo(x,y)}c.stroke()}});c.restore();
    // máquina intacta e pronta: pontinho de luz; recarregando fica apagado
  },
  desenharFrente(c,L){if(!L.arena||!L.arena.curto)return;RAIO.desenhar(c,L)},
  desenharOculto(c,L,f){
    const t=L.t*3;c.save();c.globalAlpha=.1+.04*Math.sin(t*2);
    c.fillStyle='#9A8CD8';c.beginPath();c.ellipse(f.x,f.y,f.raio*(1+.08*Math.sin(t)),f.raio*.45,0,0,6.283);c.fill();c.restore();
  },
  inicio:[{x:1220,y:880},{x:1990,y:940}],
  entrada:[{x:1240,y:880},{x:1970,y:940}],
};

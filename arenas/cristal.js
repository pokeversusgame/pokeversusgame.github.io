// Crystal Cave (mapa grande, v135) — arena nova aprovada na maquete em 14/12. Mundo 3200x1800, câmera segue a luta.
// Fundo = chão de caverna com veios de cristal (fundos/px/crystal.png). Ametistas, quartzos, rochas com cristal, estalagmites,
// cogumelos e a vagoneta são figuras soltas (fundos/crystal/*.png): quebram e deixam os cacos no lugar.
// RICOCHETE: feixe (Flamethrower, Hyper Beam…) que bate num CRISTAL de pé quica e segue até o rival (motor.js, pedra.reflete).
// ESCURECE: os cristais e os cogumelos iluminam a caverna; cada cristal quebrado apaga uma luz e a caverna vai ficando escura
//  (só visual: quem luta continua com a própria luz em volta).
// PEDRA e TERRA: golpes desses tipos batem 20% mais forte aqui.
// ARMADILHA: estalactites caindo (círculos de aviso, depois Rock Slide), de 20 em 20 s.
import {marcas,hyp} from './vivo.js';

const W=3200,H=1800,S='fundos/crystal/',FORTE=['ROCK','GROUND'],MULT=1.2;
const mk=(s,x,y,r,hpMax,extra={})=>({x,y,r,s,q:s+'_q',hpMax,...extra});
const cr=(s,x,y,r,hp)=>mk(s,x,y,r,hp,{alto:true,reflete:1,luz:250});
const PED=[cr('ametista',620,450,46,260),cr('ametista',2580,1350,46,260),cr('quartzo',1600,400,42,240),cr('quartzo',1600,1420,42,240),
  cr('rocha_cristal',880,1250,52,300),cr('rocha_cristal',2320,560,52,300),
  mk('estalagmite',1180,620,40,240,{alto:true}),mk('estalagmite',2020,1180,40,240,{alto:true}),mk('estalagmite',2780,820,40,240,{alto:true}),mk('estalagmite',420,900,40,240,{alto:true}),
  mk('cogumelos',2750,420,34,90,{alto:false,luz:170}),mk('cogumelos',1100,1520,34,90,{alto:false,luz:170}),
  mk('vagoneta',2250,1500,46,200,{alto:false}),mk('vagoneta',430,1450,46,200,{alto:false})];
const LUZ=PED.map((p,i)=>p.luz?i:-1).filter(i=>i>=0);
const CRIST=PED.filter(p=>p.reflete).length;
const sp=(n,w,ay,alto)=>({[n]:{src:S+n+'.png',w,ay,alto}});
const MK=marcas({nome:'FALLING STALACTITES',txt:'CRUSHED!',cor:'#9FE8FF',anim:'Rock Slide',t0:15,ciclo:20,n:3,av:1.6,R:80,frac:.1});
const livre=L=>(x,y)=>!L.pedras.some(p=>p.estado<2&&hyp(p.x-x,p.y-y)<p.r+50);

// escuridão: camada pequena (1/8 do mundo) refeita a cada quadro, com buracos de luz; esticada por cima do mapa
let ESC=null;
function escuro(c,L){if(typeof document==='undefined')return;const q=8;if(!ESC){ESC=document.createElement('canvas');ESC.width=W/q;ESC.height=Math.ceil(H/q)}
  const k=ESC.getContext('2d'),quebr=L.pedras.filter(p=>p.reflete&&p.estado>=2).length,a=.14+.5*quebr/CRIST;
  k.globalCompositeOperation='source-over';k.clearRect(0,0,ESC.width,ESC.height);k.fillStyle=`rgba(6,8,26,${a.toFixed(3)})`;k.fillRect(0,0,ESC.width,ESC.height);
  k.globalCompositeOperation='destination-out';
  const furo=(x,y,r,f)=>{const g=k.createRadialGradient(x/q,y/q,0,x/q,y/q,r/q);g.addColorStop(0,`rgba(0,0,0,${f})`);g.addColorStop(1,'rgba(0,0,0,0)');k.fillStyle=g;k.beginPath();k.arc(x/q,y/q,r/q,0,6.283);k.fill()};
  for(const i of LUZ){const p=L.pedras[i];if(p.estado<2)furo(p.x,p.y-40,p.luz*(1+.06*Math.sin(L.t*2+i)),.85)}
  for(const f of L.f)if(f.vivo&&!f.fora)furo(f.x,f.y-30,400,.95);
  for(const f of L.f){const b=f.feixe;if(b&&b.len>40){furo(f.x+Math.cos(b.ang)*b.len*.5,f.y+Math.sin(b.ang)*b.len*.5,b.len*.6,.9);if(b.ref)furo(b.ref.x+Math.cos(b.ref.ang)*b.ref.len*.5,b.ref.y+Math.sin(b.ref.ang)*b.ref.len*.5,b.ref.len*.6+80,.9)}}
  for(const p of L.proj)furo(p.x,p.y,160,.8);
  c.save();c.imageSmoothingEnabled=true;c.drawImage(ESC,0,0,W,ESC.height*q);c.restore()}

export const CRISTAL = {
  nome:'Crystal Cave', W, H, fundo:'fundos/px/crystal.png',
  regra:'BIG MAP · BEAMS RICOCHET OFF CRYSTALS · BROKEN CRYSTALS DARKEN THE CAVE · ROCK & GROUND +20% · FALLING STALACTITES', evento:'nenhum',
  limite:{x0:200, y0:180, x1:3000, y1:1610},
  alto:[], penhasco:[], rampas:[],
  sprites:{...sp('ametista',231,.9,true),...sp('ametista_q',252,.75),...sp('quartzo',210,.9,true),...sp('quartzo_q',231,.75),
    ...sp('rocha_cristal',219,.82,true),...sp('rocha_cristal_q',243,.72),...sp('estalagmite',201,.9,true),...sp('estalagmite_q',219,.72),
    ...sp('cogumelos',171,.85),...sp('cogumelos_q',186,.7),...sp('vagoneta',210,.82),...sp('vagoneta_q',231,.72)},
  pedras:PED,
  multDano:(L,f,alvo,g,tg)=>FORTE.includes(tg)?MULT:1,
  iniciar(L){L.arena={};MK.iniciar(L.arena)},
  passo(L,dt){MK.passo(L,dt,CRISTAL.limite,livre(L))},
  pal:{fundo:'rgba(10,14,40,', sombra:'rgba(20,24,60,', lado:'#2A3260', luz:'rgba(170,230,255,', poeira:[110,120,170]},
  // brilho no chão em volta dos cristais e cogumelos de pé
  desenharChao(c,L){if(!L.arena)return;c.save();for(const i of LUZ){const p=L.pedras[i];if(p.estado>=2)continue;const cor=p.s==='ametista'||p.s==='rocha_cristal'?'190,120,255':'110,220,255';
      const a=.22+.06*Math.sin(L.t*2.2+i),g=c.createRadialGradient(p.x,p.y,8,p.x,p.y,p.luz*.75);g.addColorStop(0,`rgba(${cor},${a})`);g.addColorStop(1,`rgba(${cor},0)`);
      c.fillStyle=g;c.beginPath();c.ellipse(p.x,p.y,p.luz*.75,p.luz*.5,0,0,6.283);c.fill()}c.restore();MK.desenhar(c,L)},
  desenharFrente(c,L){if(!L.arena)return;escuro(c,L)},
  inicio:[{x:1200,y:900},{x:2000,y:900}],
  entrada:[{x:1230,y:900},{x:1970,y:900}],
};

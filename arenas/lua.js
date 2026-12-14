// Moon Crater (mapa grande, v135) — arena nova aprovada na maquete em 14/12. Mundo 3200x1800, câmera segue a luta.
// Fundo = cratera lunar pintada (fundos/px/moon.png). Rochas, meteoritos, o monólito, cristais lunares e a estrela caída são
// figuras soltas (fundos/moon/*.png): quebram e deixam os pedaços no lugar.
// GRAVIDADE BAIXA (motor.js, mapa.grav): pulos e arremessos sobem mais e ficam mais tempo no ar, então vão mais longe.
// METEOROS: aos 12 s e de 18 em 18 s caem meteoros perto dos lutadores (aviso antes; Draco Meteor). Cada um abre uma
//  CRATERA NOVA no chão (até 10; a 11ª troca a mais antiga). As crateras só marcam o chão: nada fica bloqueado.
// LUZ DA LUA: Psíquico e Fada andam 15% mais rápido e seus golpes batem 10% mais forte.
import {marcas,pixelado,tem,hyp} from './vivo.js';

const W=3200,H=1800,S='fundos/moon/',LUNAR=['PSYCHIC','FAIRY'],CRAT_MAX=10;
const mk=(s,x,y,r,hpMax,extra={})=>({x,y,r,s,q:s+'_q',hpMax,...extra});
const PED=[mk('rocha_lua',700,520,56,340,{alto:true}),mk('rocha_lua',2650,1300,56,340,{alto:true}),
  mk('meteorito',2500,500,50,300,{alto:true}),mk('meteorito',850,1350,50,300,{alto:true}),
  mk('monolito',1600,330,44,360,{alto:true}),
  mk('pedra_lua',1250,1250,46,220,{alto:true}),mk('pedra_lua',2150,560,46,220,{alto:true}),
  mk('rocha_cratera',1950,1250,50,260,{alto:false}),mk('rocha_cratera',480,950,50,260,{alto:false}),
  mk('estrela',2800,880,40,200,{alto:false})];
const sp=(n,w,ay,alto)=>({[n]:{src:S+n+'.png',w,ay,alto}});
const craterasOk=A=>{const s=A&&Array.isArray(A.crat)?A.crat:[];const v=[];for(let i=0;i<s.length&&v.length<CRAT_MAX;i++){const d=s[i];
  if(d&&Number.isFinite(d.x)&&Number.isFinite(d.y)&&Number.isFinite(d.r)&&Number.isFinite(d.t)&&d.x>0&&d.x<W&&d.y>0&&d.y<H)v.push({x:d.x,y:d.y,r:Math.min(110,Math.max(50,d.r)),t:d.t})}return v};
const MK=marcas({nome:'METEOR SHOWER',txt:'METEOR!',cor:'#FF9A4A',anim:'Draco Meteor',t0:12,ciclo:18,n:2,av:1.8,R:95,frac:.11,chave:'mt',
  aoCair:(L,m)=>{const A=L.arena,c=craterasOk(A),d={x:Math.round(m.x),y:Math.round(m.y),r:70+Math.round(L.rnd()*30),t:L.t};A.crat=c.length<CRAT_MAX?c.concat([d]):c.slice(1).concat([d])}});
const livre=L=>(x,y)=>!L.pedras.some(p=>p.estado<2&&hyp(p.x-x,p.y-y)<p.r+50);

export const LUA = {
  nome:'Moon Crater', W, H, cavavel:true, fundo:'fundos/px/moon.png',
  regra:'BIG MAP · LOW GRAVITY · METEOR SHOWERS OPEN NEW CRATERS · PSYCHIC & FAIRY BOOSTED', evento:'nenhum',
  grav:.55,
  limite:{x0:230, y0:170, x1:2970, y1:1600},
  alto:[], penhasco:[], rampas:[],
  sprites:{...sp('rocha_lua',240,.8,true),...sp('rocha_lua_q',264,.72),...sp('meteorito',210,.8,true),...sp('meteorito_q',231,.72),
    ...sp('monolito',189,.9,true),...sp('monolito_q',210,.75),...sp('pedra_lua',201,.85,true),...sp('pedra_lua_q',219,.72),
    ...sp('rocha_cratera',219,.8),...sp('rocha_cratera_q',243,.72),...sp('estrela',171,.85),...sp('estrela_q',186,.72)},
  pedras:PED,
  zonas:[{tipo:'lua',ret:{x0:0,y0:0,x1:W,y1:H}}],
  regras:{lua:{cor:'#D8E0FF',vel:(L,f)=>tem(f,LUNAR)?1.15:1}},
  multDano:(L,f,alvo,g,tg)=>LUNAR.includes(tg)?1.1:1,
  iniciar(L){const A=L.arena={crat:[]};MK.iniciar(A)},
  passo(L,dt){MK.passo(L,dt,LUA.limite,livre(L))},
  pal:{fundo:'rgba(30,32,44,', sombra:'rgba(60,62,80,', lado:'#6A6C80', luz:'rgba(230,235,255,', poeira:[170,170,185]},
  // crateras novas: borda clara levantada, fundo escuro, sombra do lado de cima (luz vem de baixo à direita)
  desenharChao(c,L){const A=L.arena;if(!A)return;for(const d of craterasOk(A)){const r=d.r,a=Math.min(1,(L.t-d.t)*3);c.save();c.globalAlpha=a;
      pixelado(c,d.x-r-20,d.y-r-20,d.x+r+20,d.y+r+20,k=>{
        k.fillStyle='#D9DBE4';k.beginPath();k.ellipse(d.x,d.y,r+12,(r+12)*.62,0,0,6.283);k.fill();
        k.fillStyle='#8E909C';k.beginPath();k.ellipse(d.x,d.y,r,r*.6,0,0,6.283);k.fill();
        k.fillStyle='#5E606C';k.beginPath();k.ellipse(d.x-r*.12,d.y-r*.08,r*.82,r*.46,0,0,6.283);k.fill();
        k.fillStyle='#A6A8B4';k.beginPath();k.ellipse(d.x+r*.18,d.y+r*.16,r*.5,r*.24,0,0,6.283);k.fill()});
      // brilho quente no primeiro segundo (o meteoro acabou de cair)
      const q=1-(L.t-d.t)/1.2;if(q>0){const g=c.createRadialGradient(d.x,d.y,4,d.x,d.y,r*1.3);g.addColorStop(0,`rgba(255,150,60,${(.55*q).toFixed(3)})`);g.addColorStop(1,'rgba(255,150,60,0)');c.fillStyle=g;c.beginPath();c.ellipse(d.x,d.y,r*1.3,r*.8,0,0,6.283);c.fill()}
      c.restore()}
    MK.desenhar(c,L)},
  inicio:[{x:1200,y:900},{x:2000,y:900}],
  entrada:[{x:1230,y:900},{x:1970,y:900}],
};

// Flower Meadow (mapa grande, v135) — arena nova aprovada na maquete em 14/12. Mundo 3200x1800, câmera segue a luta.
// Fundo = campo de flores pintado (hd/meadow.webp). Cerejeiras, arbustos, girassóis, colmeia, tronco e pedra são figuras
// soltas (hd/meadow/*.webp): quebram e deixam o que sobrou no lugar.
// TERRENO: três moitas de CAPIM ALTO (as da pintura): parado some da vista; Planta cura dentro. FOGO queima o capim (cinzas
// por 40 s, nada esconde); Água apaga.
// PÓLEN: de 20 em 20 s nuvens de pólen caem perto dos lutadores (aviso antes) e dão sono, paralisia ou veneno.
// Planta, Inseto e Fada não sofrem o pólen; Inseto e Fada andam 15% mais rápido no campo.
// COLMEIA: quebrada, solta um enxame por 7 s que ferroa quem não é Inseto perto dela.
import {matoVivo,marcas,ferir,aviso,noChao,tem,hyp} from './vivo.js';

const W=3200,H=1800,S='hd/meadow/',F='hd/meadow/';
const POUPA=['GRASS','BUG','FAIRY'],RAPIDO=['BUG','FAIRY'],VEL=1.15;
const MT=matoVivo({moitas:[{x:690,y:380,rx:470,ry:215},{x:2500,y:820,rx:465,ry:195},{x:1650,y:1390,rx:485,ry:215}],sem:21});
const PL=marcas({nome:'POLLEN BURST',txt:'POLLEN!',cor:'#F4E04A',anim:'Stun Spore',t0:14,ciclo:20,n:2,av:1.8,R:95,frac:.03,
  cond:['slp','par','psn'],chCond:.55,poupa:f=>tem(f,POUPA),derruba:false,quebra:false,chave:'pl'});
const ENX=7,R_ENX=260;

const mk=(s,x,y,r,hpMax,extra={})=>({x,y,r,s,q:s+'_q',hpMax,...extra});
const PED=[mk('cerejeira',1350,360,50,360,{alto:true}),mk('cerejeira',2650,1460,50,360,{alto:true}),
  mk('arbusto',2150,420,56,200),mk('arbusto',850,1150,56,200),
  mk('girassois',1850,700,46,160,{alto:true}),mk('girassois',420,1380,46,160,{alto:true}),
  mk('colmeia',2900,430,40,120,{colmeia:1}),
  mk('rocha_flor',520,800,58,280),mk('rocha_flor',2860,1110,58,280)];
// tronco caído: 3 círculos; o do meio tem a figura, os das pontas são "parte" dele (quebram juntos)
for(const [x,y] of [[1080,760],[2380,1180]]){const i=PED.length;PED.push(mk('tronco_musgo',x,y,40,220));PED.push({x:x-90,y:y+4,r:38,parte:i},{x:x+90,y:y-4,r:38,parte:i})}
const CM=PED.findIndex(p=>p.colmeia);
const sp=(n,w,ay,alto)=>({[n]:{src:S+n+'.webp',w,ay,alto}});

export const CAMPO = {
  nome:'Flower Meadow', W, H, cavavel:true, fundo:'hd/meadow.webp',
  regra:'BIG MAP · TALL GRASS HIDES · FIRE BURNS GRASS · POLLEN BURSTS · GRASS, BUG & FAIRY THRIVE · BEEHIVE', evento:'nenhum',
  limite:{x0:190, y0:170, x1:3010, y1:1640},
  alto:[], penhasco:[], rampas:[],
  sprites:{...sp('cerejeira',300,.92,true),...sp('cerejeira_q',330,.85),...sp('arbusto',231,.85),...sp('arbusto_q',252,.8),
    ...sp('girassois',201,.9,true),...sp('girassois_q',219,.8),...sp('colmeia',189,.85),...sp('colmeia_q',210,.8),
    ...sp('tronco_musgo',291,.72),...sp('tronco_musgo_q',318,.7),...sp('rocha_flor',210,.8),...sp('rocha_flor_q',231,.75),
    ...Object.fromEntries([1,2,3,4,5,6,7,8].map(i=>['mato'+i,{src:F+'mato'+i+'.webp',w:120,ay:.92}]))},
  pedras:PED,
  zonas:[...MT.moitas.map(e=>({tipo:'mato',elip:e})),{tipo:'campo',ret:{x0:0,y0:0,x1:W,y1:H}}],
  regras:{
    mato:{...MT.regra,vel:(L,f)=>tem(f,RAPIDO)?VEL:1},
    campo:{cor:'#F4E04A',vel:(L,f)=>tem(f,RAPIDO)?VEL:1},
  },
  iniciar(L){const A=L.arena={enx:0,enxF:0,cmQ:0};MT.iniciar(A);PL.iniciar(A)},
  aoGolpe(L,g,x,y,por,R){MT.aoGolpe(L,g,x,y,por,R)},
  passo(L,dt){const A=L.arena;PL.passo(L,dt,CAMPO.limite);
    // colmeia quebrada: o enxame sai uma vez
    const cm=L.pedras[CM];if(cm&&cm.estado>=2&&!A.cmQ){A.cmQ=1;A.enx=L.t+ENX;L.emit({tipo:'mapaFx',anim:'Attack Order',x:cm.x,y:cm.y});L.emit({tipo:'evento',nome:'ANGRY BEES'})}
    if(A.enx>L.t&&cm){A.enxF-=dt;if(A.enxF<=0){A.enxF=.5;
      for(const f of L.f){if(!noChao(f)||f.iframes>0||tem(f,['BUG']))continue;if(hyp(f.x-cm.x,(f.y-cm.y)*1.3)>R_ENX)continue;
        ferir(L,f,.015);aviso(L,f,'STUNG!','#FFD23A')}}}},
  decor:L=>MT.decor(L),
  pal:{fundo:'rgba(40,60,14,', sombra:'rgba(50,80,20,', lado:'#5A7A2A', luz:'rgba(255,250,210,', poeira:[150,170,90]},
  desenharChao(c,L){if(!L.arena)return;MT.desenharChao(c,L);PL.desenhar(c,L)},
  desenharFrente(c,L){const A=L.arena;if(!A)return;MT.desenharFogo(c,L);
    // enxame: pontinhos amarelos e pretos girando em volta da colmeia (só visual)
    const cm=L.pedras[CM];if(A.enx>L.t&&cm){const u=Math.min(1,(A.enx-L.t)/1.2);c.save();c.globalAlpha=u;
      for(let i=0;i<26;i++){const a=L.t*(2+i%5*.4)+i*2.4,r=60+(i*37%200),x=cm.x+Math.cos(a)*r,y=cm.y-60+Math.sin(a*1.3)*r*.55;
        c.fillStyle='rgba(255,255,255,.6)';c.beginPath();c.ellipse(x,y-4,2.4,4*(.4+.6*Math.abs(Math.sin(L.t*30+i))),0,0,7);c.fill();c.fillStyle='#1C140A';c.beginPath();c.ellipse(x,y,5,3.4,0,0,7);c.fill();c.fillStyle='#FFD23A';c.beginPath();c.ellipse(x+1,y,2,2.9,0,0,7);c.fill()}c.restore()}},
  desenharOculto:MT.desenharOculto,
  inicio:[{x:1200,y:900},{x:2000,y:960}],
  entrada:[{x:1230,y:900},{x:1970,y:960}],
};

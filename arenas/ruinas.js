// Haunted Ruins (mapa grande, v106) — pedido dele 13/12. Mundo 3200x1800, câmera segue a luta.
// Fundo = pátio de pedra pintado (fundos/px/ruins.png, 3840x2160). Colunas, gárgulas, lápides, muros, braseiros e árvores secas
// são figuras soltas (fundos/ruins/*.png): quebram e deixam o entulho no lugar.
// REGRA MANTIDA: NÉVOA (duas manchas, esquerda e direita): Fantasma e Sombrio somem da vista do rival dentro dela
//  (menos se o rival está colado ou na mesma névoa) e andam 15% mais rápido. Os outros tipos não sofrem nada.
// REAÇÃO: FOGO acende um braseiro por 25 s; a luz dele revela quem estiver escondido por perto (alcance 320).
// ARMADILHA: entulho caindo das ruínas (círculos de aviso, depois Rock Slide), de 20 em 20 s.
import {marcas,fogoNaElipse,espiral,semente,aviso,hyp} from './vivo.js';

const SOMBRA = ['GHOST','DARK'];
const tem = (f,l)=>l.some(t=>f.tipos.includes(t));
const VISAO = 220, VEL = 1.15, LUZ = 320, ACESO = 25;
const NEVOA = [{x:560,y:900,rx:480,ry:400},{x:2640,y:900,rx:480,ry:400}];
const W=3200,H=1800,S='fundos/ruins/';

const col=(x,y)=>({x,y,r:40,s:'coluna',q:'coluna_q',hpMax:240,alto:true});
const gar=(x,y)=>({x,y,r:48,s:'gargula',q:'gargula_q',hpMax:300,alto:true});
const lap=(x,y)=>({x,y,r:44,s:'lapide',q:'lapide_q',hpMax:220,alto:true});
const bra=(x,y)=>({x,y,r:36,s:'braseiro',q:'braseiro_q',hpMax:160,alto:false});
const arv=(x,y)=>({x,y,r:46,s:'arvore_seca',q:'arvore_seca_q',hpMax:340,alto:true});
const PED=[col(480,430),col(2720,430),col(1250,1510),gar(1000,520),gar(2200,1280),lap(780,1180),lap(2420,640),lap(1300,330),
  bra(560,760),bra(2640,1040),bra(1000,1360),bra(2200,470),arv(740,330),arv(2320,1430)];
// muro deitado: 3 círculos; o do meio tem a figura, os das pontas são "parte" dele (quebram juntos)
for(const [x,y] of [[1600,610],[1620,1250]]){const i=PED.length;PED.push({x,y,r:46,s:'muro',q:'muro_q',hpMax:300,alto:true});PED.push({x:x-125,y:y+4,r:44,parte:i},{x:x+125,y:y-4,r:44,parte:i})}
// índices dos braseiros em PED (o estado "aceso" fica em L.arena.br[k] = tempo em que apaga)
const BR=PED.map((p,i)=>p.s==='braseiro'?i:-1).filter(i=>i>=0);
const acesoEm=(L,k)=>L.arena.br&&L.arena.br[k]>L.t&&L.pedras[BR[k]].estado<2;
const luzEm=(L,f)=>BR.some((i,k)=>acesoEm(L,k)&&hyp(L.pedras[i].x-f.x,(L.pedras[i].y-f.y)*1.3)<LUZ);
const sr=semente(99), CH=espiral(3,sr);

const MK=marcas({nome:'FALLING RUBBLE',txt:'CRUSHED!',cor:'#B8A8F0',anim:'Rock Slide',t0:14,ciclo:20,n:3,av:1.6,R:80,frac:.1});
// entulho só cai em chão livre (fora dos obstáculos inteiros)
const livre=(L)=>(x,y)=>!L.pedras.some(p=>p.estado<2&&hyp(p.x-x,p.y-y)<p.r+50);

export const RUINAS = {
  nome:'Haunted Ruins', W, H, fundo:'fundos/px/ruins.png',
  regra:'BIG MAP · FOG HIDES GHOST & DARK · FIRE LIGHTS BRAZIERS · FALLING RUBBLE', evento:'nenhum',
  limite:{x0:220, y0:210, x1:2980, y1:1590},
  alto:[], penhasco:[], rampas:[],
  sprites:{
    coluna:{src:S+'coluna.png',w:190,ay:.9,alto:true}, coluna_q:{src:S+'coluna_q.png',w:350,ay:.8},
    gargula:{src:S+'gargula.png',w:230,ay:.9,alto:true}, gargula_q:{src:S+'gargula_q.png',w:270,ay:.85},
    lapide:{src:S+'lapide.png',w:190,ay:.9,alto:true}, lapide_q:{src:S+'lapide_q.png',w:241,ay:.85},
    muro:{src:S+'muro.png',w:400,ay:.75,alto:true}, muro_q:{src:S+'muro_q.png',w:460,ay:.7},
    braseiro:{src:S+'braseiro.png',w:150,ay:.85}, braseiro_q:{src:S+'braseiro_q.png',w:270,ay:.75},
    arvore_seca:{src:S+'arvore_seca.png',w:330,ay:.92,alto:true}, arvore_seca_q:{src:S+'arvore_seca_q.png',w:335,ay:.85},
  },
  pedras:PED,
  zonas:NEVOA.map(e=>({tipo:'nevoa', elip:e})),
  regras:{
    nevoa:{
      cor:'#9A8CD8',
      vel:(L,f)=>tem(f,SOMBRA)?VEL:1,
      oculto:(L,f)=>{if(!tem(f,SOMBRA))return false;const o=L.outro(f);if(!o||!o.vivo)return false;
        if(o.zona==='nevoa'&&o.zonaI===f.zonaI)return false;
        if(luzEm(L,f))return false;   // luz de braseiro aceso revela
        return Math.hypot(o.x-f.x,o.y-f.y)>VISAO},
    },
  },
  iniciar(L){L.arena={br:BR.map(()=>0)};MK.iniciar(L.arena)},
  // FOGO perto de um braseiro (e inteiro) acende; Água apaga
  aoGolpe(L,g,x,y,por,R){const A=L.arena;BR.forEach((i,k)=>{const p=L.pedras[i];if(p.estado>=2||hyp(p.x-x,p.y-y)>p.r+R+30)return;
    if(g.t==='FIRE'&&A.br[k]<=L.t){A.br[k]=L.t+ACESO;aviso(L,por,'BRAZIER LIT!','#FFB070')}
    else if(g.t==='WATER'&&A.br[k]>L.t){A.br[k]=0;aviso(L,por,'DOUSED','#BFEFFF')}})},
  passo(L,dt){MK.passo(L,dt,RUINAS.limite,livre(L))},
  pal:{fundo:'rgba(14,14,24,', sombra:'rgba(30,30,44,', lado:'#3A3A50', luz:'rgba(200,210,255,', poeira:[100,100,120]},
  desenharChao(c,L){const A=L.arena;if(!A)return;
    // brilho no chão em volta de cada braseiro aceso
    BR.forEach((i,k)=>{if(!acesoEm(L,k))return;const p=L.pedras[i],r=A.br[k]-L.t,a=Math.min(1,r*.5)*(.5+.08*Math.sin(L.t*9+k));
      const g=c.createRadialGradient(p.x,p.y,10,p.x,p.y,LUZ);g.addColorStop(0,'rgba(255,170,70,'+(.42*a)+')');g.addColorStop(1,'rgba(255,170,70,0)');
      c.fillStyle=g;c.beginPath();c.ellipse(p.x,p.y,LUZ,LUZ*.77,0,0,6.283);c.fill()});
    MK.desenhar(c,L)},
  // névoa que se mexe devagar por cima (só visual) + chamas dos braseiros
  desenharFrente(c,L,dt){
    const A=L.arena;
    if(A)BR.forEach((i,k)=>{if(!acesoEm(L,k))return;const p=L.pedras[i];fogoNaElipse(c,L,{x:p.x,y:p.y-118,rx:26,ry:8},A.br[k]-L.t,ACESO,CH)});
    c.save();
    for(const e of NEVOA)for(let i=0;i<7;i++){
      const a=L.t*.25+i*1.3+e.x*.01,x=e.x+Math.cos(a)*e.rx*.35,y=e.y+Math.sin(a*1.3)*e.ry*.3,r=e.rx*(.35+.08*Math.sin(a*2));
      const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(110,90,160,.22)');g.addColorStop(1,'rgba(110,90,160,0)');
      c.fillStyle=g;c.beginPath();c.ellipse(x,y,r,r*.7,0,0,6.283);c.fill()}
    c.restore();
  },
  // escondido na névoa: só um vulto fraco
  desenharOculto(c,L,f){
    c.save();c.globalAlpha=.12+.05*Math.sin(L.t*2.5);c.fillStyle='#B8A8F0';
    c.beginPath();c.ellipse(f.x,f.y-f.raio*.6,f.raio*.8,f.raio*1.1,0,0,6.283);c.fill();c.restore();
  },
  inicio:[{x:1200,y:900},{x:2000,y:900}],
  entrada:[{x:1230,y:900},{x:1970,y:900}],
};

// Sky Platform (mapa grande, v106) — pedido dele 13/12: "arenas pequenas e sem vida, faltam obstáculos e interações".
// Mundo 3200x1800, câmera segue a luta. Fundo = plataforma de mármore pintada (fundos/px/sky.png, 3840x2160).
// A borda da plataforma é parede (limite): ninguém cai. Colunas, estátuas, urnas, para-raios e o santuário são figuras soltas
// (fundos/sky/*.png) que quebram e deixam o entulho.
// REGRA ANTIGA (preservada): RAJADAS de vento aos 8 s e a cada 10 s (2,5 s de duração, esquerda ou direita, aviso 1 s antes) empurram
// quem está no chão e não é Voador; VOADOR anda 20% mais rápido. Nuvens passam por cima (só visual).
// ARMADILHA: RAIOS (a cada 16 s, aviso de 1,6 s). Com o PARA-RAIOS de pé, todos os raios caem nele: quem estiver perto leva o choque.
// Quebrado o para-raios, os raios caem soltos, perto dos lutadores.
// REAÇÃO: ELÉTRICO no para-raios o CARREGA (4 s, brilha); um segundo Elétrico, ou o fim dos 4 s, DESCARREGA em volta (raio forte).
import {noChao,ferir,aviso,toca,hyp} from './vivo.js';

const W=3200,H=1800;
const T0=8, CICLO=10, DURA=2.5, EMPURRA=150, VEL_VOA=1.2;
const RAIO_T0=16, RAIO_CICLO=16, RAIO_AV=1.6, R_PR=130, R_SOLTO=80, R_DESC=300, CARGA=4;
const S='fundos/sky/';
const mk=(s,x,y,r,hpMax,extra={})=>({x,y,r,s,q:s+'_q',hpMax,...extra});
const PED=[
  mk('coluna',520,400,40,260,{alto:true}),mk('coluna',2680,400,40,260,{alto:true}),mk('coluna',520,1380,40,260,{alto:true}),mk('coluna',2680,1380,40,260,{alto:true}),
  mk('estatua',1180,430,48,300,{alto:true}),mk('estatua',2020,1300,48,300,{alto:true}),
  mk('para_raios',1600,830,44,300,{alto:true,pr:1}),
  mk('urna',900,1050,34,100),mk('urna',2300,640,34,100),mk('urna',1600,1400,34,100),
  mk('coluna_curta',780,640,44,200),mk('coluna_curta',2420,1050,44,200),mk('coluna_curta',1450,1180,44,200),
  mk('santuario',1600,380,90,500,{alto:true}),
];
const PR=PED.findIndex(p=>p.pr);
const eletrico=f=>f.tipos.includes('ELECTRIC');
const dentro=(L,x,y,m=0)=>L.pedras.some(p=>p.estado<2&&hyp(p.x-x,(p.y-y)*1.3)<p.r+m);

// direção do vento: sorteada de novo assim que cada rajada acaba (aviso já aponta certo). Estado em L.arena (vai pela rede).
function vento(L){const A=L.arena;if(A.vd==null)A.vd=L.rnd()<.5?-1:1;
  if(L.t<T0)return;const n=Math.floor((L.t-T0)/CICLO),ph=(L.t-T0)%CICLO;
  if(ph>=DURA&&A.vf!==n){A.vf=n;A.vd=L.rnd()<.5?-1:1}}

function descarrega(L,por){const A=L.arena,p=L.pedras[PR];A.pr=0;A.prD=L.t;L.emit({tipo:'mapaFx',anim:'Thunder',x:p.x,y:p.y});
  for(const f of L.f){if(!noChao(f)||f.iframes>0||eletrico(f))continue;if(hyp(f.x-p.x,(f.y-p.y)/.75)>R_DESC+f.raio*.3)continue;
    ferir(L,f,.1,por);aviso(L,f,'DISCHARGE!','#BFE8FF');f.caido=Math.max(f.caido||0,.35);const a=Math.atan2(f.y-p.y,f.x-p.x);f.kx=Math.cos(a)*380;f.ky=Math.sin(a)*380;
    if(!f.cond&&L.rnd()<.25)L.condicao(f,'par',por)}}

// raios: com o para-raios de pé, a marca é só nele (um raio por rodada, mais um 0,5 s depois); sem ele, 2 marcas por lutador, soltas
function raios(L,dt){const A=L.arena,Lm=CEU.limite;if(L.t<RAIO_T0||L.fim)return;const k=Math.floor((L.t-RAIO_T0)/RAIO_CICLO);
  if(A.rN!==k){A.rN=k;L.emit({tipo:'evento',nome:'LIGHTNING STORM'});const pr=L.pedras[PR];
    if(pr.estado<2){A.rk.push({x:pr.x,y:pr.y,t:L.t,R:R_PR,pr:1},{x:pr.x,y:pr.y,t:L.t+.5,R:R_PR,pr:1})}
    else for(const f of L.f){if(!f.vivo||f.fora)continue;for(let i=0;i<2;i++){
      for(let t=0;t<12;t++){const a=L.rnd()*6.283,d=i===0?L.rnd()*40:60+L.rnd()*200,x=f.x+Math.cos(a)*d,y=f.y+Math.sin(a)*d*.75;
        if(x<Lm.x0+R_SOLTO||x>Lm.x1-R_SOLTO||y<Lm.y0+R_SOLTO||y>Lm.y1-R_SOLTO/2||dentro(L,x,y,24)||A.rk.some(m=>hyp(m.x-x,m.y-y)<R_SOLTO*1.7))continue;
        A.rk.push({x,y,t:L.t+i*.35,R:R_SOLTO});break}}}}
  for(let i=A.rk.length-1;i>=0;i--){const m=A.rk[i];if(L.t<m.t+RAIO_AV)continue;A.rk.splice(i,1);L.emit({tipo:'mapaFx',anim:'Thunder',x:m.x,y:m.y});
    for(const f of L.f){if(!noChao(f)||f.iframes>0||eletrico(f))continue;if(hyp(f.x-m.x,(f.y-m.y)/.6)>m.R+f.raio*.3)continue;
      ferir(L,f,m.pr?.12:.1);aviso(L,f,'STRUCK!','#FFE14A');f.caido=Math.max(f.caido||0,.35);const a=Math.atan2(f.y-m.y,f.x-m.x);f.kx=Math.cos(a)*220;f.ky=Math.sin(a)*220;
      if(!f.cond&&L.rnd()<.25)L.condicao(f,'par',null)}
    if(!m.pr)for(const p of L.pedras)if(p.estado<2&&hyp(p.x-m.x,p.y-m.y)<p.r+m.R*.6)L.danoPedra(p,90)}}   // o para-raios absorve o raio sem se machucar

export const CEU = {
  nome:'Sky Platform', W, H, cavavel:true, fundo:'fundos/px/sky.png',
  regra:'BIG MAP · WIND GUSTS PUSH · FLYING TYPES FAST · LIGHTNING HITS THE ROD', evento:'nenhum',
  limite:{x0:210, y0:150, x1:2990, y1:1590},
  alto:[], penhasco:[], rampas:[],
  sprites:{
    coluna:{src:S+'coluna.png',w:158,ay:.88,alto:true},coluna_q:{src:S+'coluna_q.png',w:300,ay:.72},
    estatua:{src:S+'estatua.png',w:250,ay:.88,alto:true},estatua_q:{src:S+'estatua_q.png',w:340,ay:.7},
    para_raios:{src:S+'para_raios.png',w:176,ay:.88,alto:true},para_raios_q:{src:S+'para_raios_q.png',w:320,ay:.7},
    urna:{src:S+'urna.png',w:130,ay:.88},urna_q:{src:S+'urna_q.png',w:150,ay:.65},
    coluna_curta:{src:S+'coluna_curta.png',w:190,ay:.82},coluna_curta_q:{src:S+'coluna_curta_q.png',w:240,ay:.72},
    santuario:{src:S+'santuario.png',w:340,ay:.82,alto:true},santuario_q:{src:S+'santuario_q.png',w:270,ay:.75},
  },
  pedras:PED,
  zonas:[{tipo:'ceu', ret:{x0:0,y0:0,x1:W,y1:H}}],
  regras:{ ceu:{ vel:(L,f)=>f.tipos.includes('FLYING')?VEL_VOA:1 } },
  iniciar(L){const A=L.arena={};A.vd=null;A.vf=-1;A.rN=-1;A.rk=[];A.pr=0;A.prD=-9},
  regrasPasso(L,f,dt){
    const A=L.arena;if(A.vd==null)vento(L);
    if(L.t<T0)return;const ph=(L.t-T0)%CICLO;
    if(ph>=DURA)return;
    if(f.tipos.includes('FLYING')||f.z>2||f.sub||f.dash||f.preso)return;
    L.mover(f,A.vd*EMPURRA*dt,0);
    if(ph<dt*1.5)L.emit({tipo:'zonaAviso',f,txt:'WIND!',cor:'#E8F4FF'});
  },
  aoGolpe(L,g,x,y,por,R){const A=L.arena;if(!A||g.t!=='ELECTRIC')return;const p=L.pedras[PR];if(p.estado>=2)return;
    if(hyp(p.x-x,p.y-y)>=p.r+R*.8+14)return;
    if(A.pr>L.t){descarrega(L,por)}else{A.pr=L.t+CARGA;aviso(L,por,'CHARGED!','#BFE8FF')}},
  passo(L,dt){const A=L.arena;vento(L);
    const p=L.pedras[PR];if(A.pr>0){if(p.estado>=2)A.pr=0;else if(L.t>=A.pr)descarrega(L,null)}
    raios(L,dt)},
  pal:{fundo:'rgba(120,130,150,', sombra:'rgba(160,170,190,', lado:'#B8C0CC', luz:'rgba(255,255,255,', poeira:[232,236,244]},
  desenharChao(c,L){const A=L.arena;if(!A||!A.rk)return;
    // círculos de aviso dos raios (no para-raios: anel grande; soltos: círculo pequeno)
    c.save();for(const m of A.rk){const u=(L.t-m.t)/RAIO_AV;if(u<0)continue;
      c.globalAlpha=.35+.35*Math.sin(L.t*16);c.fillStyle='rgba(255,225,74,.3)';c.strokeStyle='#FFE14A';c.lineWidth=4;c.beginPath();c.ellipse(m.x,m.y,m.R,m.R*.6,0,0,6.283);c.fill();c.stroke();
      c.globalAlpha=.85;c.beginPath();c.ellipse(m.x,m.y,m.R*Math.min(1,u),m.R*.6*Math.min(1,u),0,0,6.283);c.stroke()}c.restore();
    // para-raios carregado: halo azul pulsando e anel do alcance da descarga; depois da descarga, arcos curtos
    const p=L.pedras[PR];if(p.estado<2&&A.pr>L.t){c.save();const k=1-(A.pr-L.t)/CARGA;c.globalAlpha=.25+.2*Math.sin(L.t*18);c.strokeStyle='#BFE8FF';c.fillStyle='rgba(150,210,255,.25)';c.lineWidth=5;
      c.beginPath();c.ellipse(p.x,p.y,R_DESC*(.3+.7*k),R_DESC*.75*(.3+.7*k),0,0,6.283);c.fill();c.stroke();c.restore()}
    const t=L.t-(A.prD||-9);if(t>=0&&t<.6){c.save();c.globalAlpha=1-t/.6;c.strokeStyle='#E8F8FF';c.lineWidth=3;c.shadowColor='#7FD0FF';c.shadowBlur=12;c.lineCap='round';
      for(let n=0;n<7;n++){let a=n*.9+Math.random()*.4,x=p.x,y=p.y;c.beginPath();c.moveTo(x,y);for(let j=0;j<7;j++){a+=(Math.random()-.5)*1.1;x+=Math.cos(a)*R_DESC/7;y+=Math.sin(a)*R_DESC/7*.75;c.lineTo(x,y)}c.stroke()}c.restore()}},
  desenharFrente(c,L,dt){
    // faixas de vento: aparecem 1 s antes (fracas) e ficam fortes na rajada
    const S0=CEU._s||(CEU._s=[]);const tt=L.t-T0,ph=tt>=-1?((tt%CICLO)+CICLO)%CICLO:-9;
    const av=(ph>=CICLO-1)||(tt>=-1&&tt<0),forte=tt>=0&&ph<DURA,dir=(L.arena&&L.arena.vd)||1;
    if((av||forte)&&S0.length<(forte?110:30))S0.push({x:dir>0?-100:W+100,y:150+Math.random()*1440,v:(forte?1100:600)*(.7+Math.random()*.6),c:80+Math.random()*160,a:forte?.35:.15,d:dir});
    c.save();c.lineCap='round';c.lineWidth=2.5;
    for(let i=S0.length-1;i>=0;i--){const s=S0[i];s.x+=s.v*s.d*dt;if(s.x<-300||s.x>W+300){S0.splice(i,1);continue}
      c.strokeStyle='rgba(255,255,255,'+s.a+')';c.beginPath();c.moveTo(s.x,s.y);c.quadraticCurveTo(s.x-s.c*.5*s.d,s.y-6,s.x-s.c*s.d,s.y);c.stroke()}
    // nuvens que passam devagar por cima da plataforma
    for(let i=0;i<4;i++){const x=((L.t*34+i*900)%4000)-400,y=300+i*400+Math.sin(L.t*.3+i)*40;
      const g=c.createRadialGradient(x,y,0,x,y,260);g.addColorStop(0,'rgba(255,255,255,.26)');g.addColorStop(1,'rgba(255,255,255,0)');
      c.fillStyle=g;c.beginPath();c.ellipse(x,y,340,160,0,0,6.283);c.fill()}
    c.restore();
  },
  inicio:[{x:1230,y:830},{x:1970,y:830}],
  entrada:[{x:1250,y:830},{x:1950,y:830}],
};

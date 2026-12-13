// Sky Platform — sobre fundos/ceu.jpg (2048x1152 -> 1600x900). Pedido dele (13/12).
//  RAJADAS: começam aos 8 s e voltam a cada 10 s, duram 2,5 s, para a esquerda ou para a direita (sorteado igual nos dois
//  lados da rede). Empurram quem está no chão e não é Voador. Um segundo antes, as faixas de vento já aparecem (aviso).
//  VOADOR anda 20% mais rápido na plataforma inteira. Nuvens passam por cima (só visual).
// Quatro colunas de mármore quebram. A plataforma não encolhe: a borda é parede, ninguém cai.
const T0 = 8, CICLO = 10, DURA = 2.5, EMPURRA = 150, VEL_VOA = 1.2;
const fase = t=>t<T0-1?-9:((t-T0)%CICLO+CICLO)%CICLO;   // <0 aviso, 0..DURA rajada
export const CEU = {
  nome:'Sky Platform', fundo:'fundos/ceu.jpg', regra:'WIND GUSTS PUSH · FLYING TYPES FAST', evento:'nenhum',
  limite:{x0:148, y0:136, x1:1452, y1:790},
  alto:[], penhasco:[], rampas:[],
  pedras:[{x:195,y:170,r:44},{x:1405,y:170,r:44},{x:168,y:724,r:44},{x:1460,y:726,r:44}],
  zonas:[{tipo:'ceu', ret:{x0:0,y0:0,x1:1600,y1:900}}],
  regras:{ ceu:{ vel:(L,f)=>f.tipos.includes('FLYING')?VEL_VOA:1 } },
  regrasPasso(L,f,dt){
    if(L.t<T0)return;const n=Math.floor((L.t-T0)/CICLO);
    if(L._ventoN!==n){L._ventoN=n;L._ventoDir=L.rnd()<.5?-1:1}
    const ph=(L.t-T0)%CICLO;if(ph>=DURA)return;
    if(f.tipos.includes('FLYING')||f.z>2||f.sub||f.dash||f.preso)return;
    L.mover(f,L._ventoDir*EMPURRA*dt,0);
    if(ph<dt*1.5)L.emit({tipo:'zonaAviso',f,txt:'WIND!',cor:'#E8F4FF'});
  },
  pal:{fundo:'rgba(120,130,150,', sombra:'rgba(160,170,190,', lado:'#B8C0CC', luz:'rgba(255,255,255,', poeira:[232,236,244]},
  desenharFrente(c,L,dt){
    // faixas de vento: aparecem 1 s antes (fracas) e ficam fortes na rajada
    const S=CEU._s||(CEU._s=[]);const tt=L.t-T0,ph=tt>=-1?((tt%CICLO)+CICLO)%CICLO:-9;
    const aviso=(ph>=CICLO-1)||(tt>=-1&&tt<0),forte=tt>=0&&ph<DURA,dir=L._ventoDir||1;
    if((aviso||forte)&&S.length<(forte?70:20))S.push({x:dir>0?-100:1700,y:150+Math.random()*640,v:(forte?900:500)*(.7+Math.random()*.6),c:60+Math.random()*120,a:forte?.35:.15,d:dir});
    c.save();c.lineCap='round';c.lineWidth=2;
    for(let i=S.length-1;i>=0;i--){const s=S[i];s.x+=s.v*s.d*dt;if(s.x<-200||s.x>1800){S.splice(i,1);continue}
      c.strokeStyle='rgba(255,255,255,'+s.a+')';c.beginPath();c.moveTo(s.x,s.y);c.quadraticCurveTo(s.x-s.c*.5*s.d,s.y-6,s.x-s.c*s.d,s.y);c.stroke()}
    // nuvens que passam devagar por cima da plataforma
    for(let i=0;i<3;i++){const x=((L.t*28+i*620)%2200)-300,y=220+i*210+Math.sin(L.t*.3+i)*30;
      const g=c.createRadialGradient(x,y,0,x,y,150);g.addColorStop(0,'rgba(255,255,255,.28)');g.addColorStop(1,'rgba(255,255,255,0)');
      c.fillStyle=g;c.beginPath();c.ellipse(x,y,190,90,0,0,6.283);c.fill()}
    c.restore();
  },
  inicio:[{x:330,y:440},{x:1270,y:440}],
  entrada:[{x:360,y:440},{x:1240,y:440}],
};

// Desert — sobre fundos/deserto.jpg (2048x1152 -> 1600x900). Pedido dele (13/12): areia com tempestade periódica.
//  TEMPESTADE DE AREIA: começa aos 20 s e volta a cada 30 s, dura 8 s. Quem não é Pedra, Terra ou Aço perde 1,5% da vida
//  por segundo enquanto ela sopra (nunca derruba: para em 1 de vida). Aviso "SANDSTORM" no começo de cada uma.
//  AREIA: o chão inteiro; Terra anda 20% mais rápido e pode cavar (Dig).
// Quatro pilares de arenito e um pedregulho quebram. Sem evento de pedras.
const IMUNE = ['ROCK','GROUND','STEEL'];
const tem = (f,l)=>l.some(t=>f.tipos.includes(t));
const T0 = 20, CICLO = 30, DURA = 8, DANO_S = .015, VEL_TERRA = 1.2;
export const tempestade = t=>t>=T0&&((t-T0)%CICLO)<DURA;

export const DESERTO = {
  nome:'Desert', cavavel:true, fundo:'fundos/deserto.jpg', regra:'SANDSTORMS · GROUND TYPES RUN FAST', evento:'nenhum',
  limite:{x0:72, y0:88, x1:1532, y1:828},
  alto:[], penhasco:[], rampas:[],
  pedras:[{x:235,y:196,r:52},{x:1362,y:196,r:52},{x:232,y:784,r:52},{x:1366,y:784,r:52},{x:990,y:810,r:40},{x:1292,y:404,r:22}],
  zonas:[{tipo:'areia', ret:{x0:0,y0:0,x1:1600,y1:900}}],
  regras:{ areia:{ vel:(L,f)=>f.tipos.includes('GROUND')?VEL_TERRA:1 } },
  // roda a cada passo para cada lutador vivo (no chão ou no ar: a areia sobe alto)
  regrasPasso(L,f,dt){
    const n=L.t>=T0?Math.floor((L.t-T0)/CICLO):-1;
    if(tempestade(L.t)&&L._areiaN!==n){L._areiaN=n;L.emit({tipo:'evento',nome:'SANDSTORM'})}
    if(!tempestade(L.t)||tem(f,IMUNE)||f.sub){f._areiaT=0;return}
    f._areiaT=(f._areiaT||0)+dt;
    if(f._areiaT>=1){f._areiaT-=1;const d=Math.min(Math.max(1,Math.round(f.st.hp*DANO_S)),f.hp-1);
      if(d>0){f.hp-=d;L.emit({tipo:'acerto',f:null,alvo:f,dano:d,ef:1,x:f.x,y:f.y-f.raio*.7,evento:1})}}
  },
  pal:{fundo:'rgba(90,50,16,', sombra:'rgba(120,70,26,', lado:'#9A6A34', luz:'rgba(255,236,200,', poeira:[226,176,110]},
  // ---- visual (Math.random liberado) ----
  // faixas de areia correndo da esquerda para a direita durante a tempestade; somem aos poucos no fim
  desenharFrente(c,L,dt){
    const S=DESERTO._s||(DESERTO._s=[]);const on=tempestade(L.t);
    if(on&&S.length<140)for(let i=0;i<6;i++)S.push({x:-40-Math.random()*200,y:Math.random()*900,v:500+Math.random()*500,c:30+Math.random()*90,a:.12+Math.random()*.22});
    c.save();c.lineCap='round';
    for(let i=S.length-1;i>=0;i--){const s=S[i];s.x+=s.v*dt;s.y+=Math.sin((s.x+s.y)*.01)*20*dt;
      if(s.x>1700){if(on){s.x=-40-Math.random()*100;s.y=Math.random()*900}else{S.splice(i,1);continue}}
      c.strokeStyle='rgba(236,196,130,'+s.a+')';c.lineWidth=2.2;c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.x-s.c,s.y-s.c*.08);c.stroke()}
    c.restore();
  },
  inicio:[{x:300,y:450},{x:1300,y:450}],
  entrada:[{x:330,y:450},{x:1270,y:450}],
};

// Power Plant — usina com piso elétrico e duas sombras, sobre fundos/powerplant.jpg (2048x1152 -> 1600x900).
// Quatro placas elétricas amarelas (2 em cima, 2 embaixo, no meio do piso) e quatro pilares de gerador (pedras altas que quebram).
// Regra dele (11/12): PLACA ELÉTRICA paraliza quem não é Elétrico nem Terrestre; Elétrico recarrega os golpes 20% mais rápido nela.
// SOMBRA (as duas manchas escuras dos lados): Fantasma e Sombrio ficam invisíveis parados dentro dela; mexer ou atacar revela.
// Voador no ar não é afetado (a zona só existe para quem está no chão). Sem evento de arena.

// ---- números escolhidos (ajuste aqui) ----
const CHANCE_PARALISIA = .05;   // chance de paralisar a cada 0,5 s em cima da placa (lava queima 3%)
const TICK_PLACA = .5;          // intervalo do sorteio, em segundos
const BONUS_RECARGA = 1.2;      // Elétrico recarrega golpes 20% mais rápido na placa
const VEL_PARADO = 30;          // px/s: abaixo disso o lutador conta como "parado"
const DELAY_REVELA = .7;        // s que o lutador continua visível depois de andar/atacar

// placas elétricas (retângulos em pixels da tela, medidos sobre a arte)
const PLACAS = [
  {x0:488, y0:125, x1:700, y1:332}, {x0:900, y0:125, x1:1112, y1:332},
  {x0:482, y0:542, x1:700, y1:762}, {x0:900, y0:542, x1:1118, y1:762},
];
// sombra esquerda (polígono irregular traçado sobre a mancha); a direita é o espelho
const SOMBRA_E = [[112,290],[230,290],[300,305],[370,345],[430,390],[462,425],[455,475],[400,520],[340,560],[290,600],[245,630],[190,640],[112,610]];
const SOMBRA_D = SOMBRA_E.map(([x,y])=>[1604-x,y]).reverse();

const imune = f => f.tipos.includes('ELECTRIC') || f.tipos.includes('GROUND');
const escuro = f => f.tipos.includes('GHOST') || f.tipos.includes('DARK');
const hyp = Math.hypot;

export const POWERPLANT = {
  nome:'Power Plant', fundo:'fundos/powerplant.jpg', regra:'LIVE PANELS PARALYZE · SHADOWS HIDE GHOST/DARK', evento:'nenhum',
  limite:{x0:118, y0:82, x1:1482, y1:792},
  alto:[], penhasco:[], rampas:[],
  // os quatro pilares dos geradores (bobinas brilhantes): altos, bloqueiam golpes e quebram
  pedras:[{x:352,y:175,r:52},{x:1243,y:170,r:52},{x:355,y:678,r:52},{x:1250,y:690,r:52}],
  // a primeira zona da lista vence: placas antes das sombras
  zonas:[
    ...PLACAS.map(r=>({tipo:'placa', ret:r})),
    {tipo:'sombra', pol:SOMBRA_E},
    {tipo:'sombra', pol:SOMBRA_D},
  ],
  regras:{
    placa:{
      cor:'#FFE14A',
      // a cada 0,5 s em cima da placa: chance de paralisar quem não é Elétrico/Terrestre (L.condicao ignora quem já tem condição)
      passo(L,f,dt){
        if(imune(f)||!f.vivo)return;
        f.ppPlacaT=(f.ppPlacaT||0)+dt;
        if(f.ppPlacaT>=TICK_PLACA){f.ppPlacaT-=TICK_PLACA;
          if(!f.cond&&L.rnd()<CHANCE_PARALISIA){L.condicao(f,'par',null);L.emit({tipo:'zonaAviso',f,txt:'SHOCKED!',cor:'#FFE14A'})}}
      },
      // Elétrico recarrega golpes 20% mais rápido
      recarga(L,f){return f.tipos.includes('ELECTRIC')?BONUS_RECARGA:1},
      // a CPU evita pisar na placa quando é vulnerável
      evitar(L,f){return !imune(f)},
    },
    sombra:{
      cor:'#8A7CC8',
      // guarda o instante do último movimento/ataque; oculto() lê isso (passo roda todo passo em que ele está na sombra)
      passo(L,f,dt){
        if(!escuro(f))return;
        const mexe=hyp(f.vx,f.vy)>VEL_PARADO||hyp(f.kx||0,f.ky||0)>VEL_PARADO;
        const ataca=!!(f.preparo||f.feixe||f.dash||f.salto||f.cava||f.intervalo>0);
        if(mexe||ataca||f.ppUlt==null)f.ppUlt=L.t;
      },
      // invisível só Fantasma/Sombrio, parado e sem atacar há pelo menos DELAY_REVELA s
      oculto(L,f){
        if(!escuro(f)||f.ppUlt==null)return false;
        if(f.preparo||f.feixe||f.dash||f.salto)return false;
        return L.t-f.ppUlt>=DELAY_REVELA;
      },
    },
  },
  inicio:[{x:250,y:450},{x:1350,y:450}],
  entrada:[{x:285,y:450},{x:1315,y:450}],
  // chão metálico escuro: cicatrizes/poeira (mesmas chaves do PAL de terreno.js)
  pal:{fundo:'rgba(10,12,18,', sombra:'rgba(20,24,34,', lado:'#222934', luz:'rgba(255,226,120,', poeira:[92,100,112]},
  // sem cicatrizes de chão em cima das placas brilhantes
  semMarca(x,y){return PLACAS.some(r=>x>=r.x0-6&&x<=r.x1+6&&y>=r.y0-6&&y<=r.y1+6)},

  // ---- visual (só desenho; Math.random liberado) ----
  // faíscas rápidas correndo nas placas
  desenharChao(c,L,dt){
    const S=POWERPLANT._sp||(POWERPLANT._sp=[]);
    if(Math.random()<dt*14){const r=PLACAS[(Math.random()*4)|0],x=r.x0+14+Math.random()*(r.x1-r.x0-28),y=r.y0+14+Math.random()*(r.y1-r.y0-28);
      S.push({x,y,a:Math.random()*6.28,t:0,dur:.09+Math.random()*.1})}
    c.save();c.lineCap='round';
    for(let i=S.length-1;i>=0;i--){const s=S[i];s.t+=dt;if(s.t>=s.dur){S.splice(i,1);continue}
      const k=1-s.t/s.dur;let x=s.x,y=s.y,a=s.a;
      c.beginPath();c.moveTo(x,y);
      for(let j=0;j<4;j++){a+=(Math.random()-.5)*1.8;x+=Math.cos(a)*(6+Math.random()*7);y+=Math.sin(a)*(6+Math.random()*7)*.8;c.lineTo(x,y)}
      c.strokeStyle='rgba(255,240,140,'+(.85*k)+')';c.lineWidth=2;c.stroke();
      c.strokeStyle='rgba(255,255,230,'+(.9*k)+')';c.lineWidth=.8;c.stroke()}
    c.restore();
  },
  // rival escondido na sombra: só um tremor fraco no ar onde ele está
  desenharOculto(c,L,f){
    const t=L.t*3;c.save();c.globalAlpha=.1+.04*Math.sin(t*2);
    c.fillStyle='#9A8CD8';c.beginPath();c.ellipse(f.x,f.y,f.raio*(1+.08*Math.sin(t)),f.raio*.45,0,0,6.283);c.fill();c.restore();
  },
};

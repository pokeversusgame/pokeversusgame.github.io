// Forest — sobre fundos/floresta.jpg (2048x1152 -> 1600x900). Pedido dele (13/12).
//  MATO ALTO (esquerda e direita): quem fica PARADO e sem atacar ali por 0,6 s some da vista do rival (menos se ele está
//  colado ou no mesmo mato). Planta recupera 1% da vida por segundo no mato. Pode cavar (chão de terra).
// Quatro troncos de árvore quebram. Sem evento.
const VISAO = 110, PARADO = 0.6, CURA = .01, VEL_PARADO = 25;
const MATO = [{x0:66,y0:258,x1:398,y1:592},{x0:1214,y0:258,x1:1540,y1:592}];
const hyp=(a,b)=>Math.hypot(a,b);

export const FLORESTA = {
  nome:'Forest', cavavel:true, fundo:'fundos/floresta.jpg', regra:'STILL IN TALL GRASS = HIDDEN · GRASS TYPES HEAL', evento:'nenhum',
  limite:{x0:72, y0:108, x1:1528, y1:800},
  alto:[], penhasco:[], rampas:[],
  pedras:[{x:200,y:158,r:62},{x:1432,y:150,r:62},{x:180,y:736,r:62},{x:1420,y:748,r:62}],
  zonas:MATO.map(r=>({tipo:'mato', ret:r})),
  regras:{
    mato:{
      cor:'#4FBF3A',
      passo(L,f,dt){
        const mexe=hyp(f.vx,f.vy)>VEL_PARADO||hyp(f.kx||0,f.ky||0)>VEL_PARADO;
        const ataca=!!(f.preparo||f.feixe||f.dash||f.salto||f.cava||f.intervalo>0);
        if(mexe||ataca||f._matoUlt==null||L.t-(f._matoVisto||-9)>.2)f._matoUlt=L.t;f._matoVisto=L.t;
        if(f.tipos.includes('GRASS')&&f.hp<f.st.hp){f.hp=Math.min(f.st.hp,f.hp+f.st.hp*CURA*dt);
          f._matoCura=(f._matoCura||0)+dt;if(f._matoCura>=2){f._matoCura=0;L.emit({tipo:'zonaAviso',f,txt:'+HP',cor:'#7BE070'})}}
      },
      oculto(L,f){
        if(f._matoUlt==null||L.t-f._matoUlt<PARADO)return false;
        const o=L.outro(f);if(!o||!o.vivo)return false;
        if(o.zona==='mato'&&o.zonaI===f.zonaI)return false;
        return hyp(o.x-f.x,o.y-f.y)>VISAO;
      },
    },
  },
  pal:{fundo:'rgba(34,26,12,', sombra:'rgba(52,40,20,', lado:'#5A4628', luz:'rgba(240,255,210,', poeira:[128,108,70]},
  // escondido: só o capim balançando
  desenharOculto(c,L,f){
    c.save();c.strokeStyle='#3FA830';c.lineWidth=3;c.lineCap='round';
    for(let i=0;i<7;i++){const bx=f.x+(i-3)*10,sw=Math.sin(L.t*5+i*1.7)*5;
      c.beginPath();c.moveTo(bx,f.y+6);c.quadraticCurveTo(bx+sw*.5,f.y-14,bx+sw,f.y-32-(i%3)*5);c.stroke()}
    c.restore();
  },
  inicio:[{x:560,y:440},{x:1040,y:440}],
  entrada:[{x:580,y:440},{x:1020,y:440}],
};

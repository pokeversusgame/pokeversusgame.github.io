// Haunted Ruins — sobre fundos/ruinas.jpg (2048x1152 -> 1600x900). Pedido dele (13/12).
//  NÉVOA (duas manchas, esquerda e direita): Fantasma e Sombrio somem da vista do rival dentro dela
//  (menos se o rival está colado ou na mesma névoa) e andam 15% mais rápido. Os outros tipos não sofrem nada.
// Quatro estátuas e quatro lápides quebram. Sem evento.
const SOMBRA = ['GHOST','DARK'];
const tem = (f,l)=>l.some(t=>f.tipos.includes(t));
const VISAO = 110, VEL = 1.15;
const NEVOA = [{x:275,y:440,rx:240,ry:190},{x:1325,y:440,rx:240,ry:190}];

export const RUINAS = {
  nome:'Haunted Ruins', fundo:'fundos/ruinas.jpg', regra:'FOG HIDES GHOST & DARK TYPES', evento:'nenhum',
  limite:{x0:70, y0:112, x1:1530, y1:808},
  alto:[], penhasco:[], rampas:[],
  pedras:[
    {x:252,y:220,r:50},{x:1356,y:220,r:50},{x:252,y:790,r:50},{x:1360,y:790,r:50},
    {x:468,y:186,r:36},{x:1134,y:186,r:36},{x:468,y:708,r:36},{x:1134,y:708,r:36},
  ],
  zonas:NEVOA.map(e=>({tipo:'nevoa', elip:e})),
  regras:{
    nevoa:{
      cor:'#9A8CD8',
      vel:(L,f)=>tem(f,SOMBRA)?VEL:1,
      oculto:(L,f)=>{if(!tem(f,SOMBRA))return false;const o=L.outro(f);if(!o||!o.vivo)return false;
        if(o.zona==='nevoa'&&o.zonaI===f.zonaI)return false;
        return Math.hypot(o.x-f.x,o.y-f.y)>VISAO},
    },
  },
  pal:{fundo:'rgba(14,14,24,', sombra:'rgba(30,30,44,', lado:'#3A3A50', luz:'rgba(200,210,255,', poeira:[100,100,120]},
  // névoa que se mexe devagar por cima (só visual)
  desenharFrente(c,L,dt){
    c.save();
    for(const e of NEVOA)for(let i=0;i<5;i++){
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
  inicio:[{x:560,y:450},{x:1040,y:450}],
  entrada:[{x:580,y:450},{x:1020,y:450}],
};

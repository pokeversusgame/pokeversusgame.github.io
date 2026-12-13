// Swamp — sobre fundos/swamp.jpg (2048x1152 -> 1600x900, fator 0,78125). Combina três terrenos:
//  LAMA (dois lamaçais laterais): -40% de velocidade e sem pular para quem não é Terra, Água ou Veneno.
//  POÇAS TÓXICAS (cima e baixo, centro): 10% de chance de envenenar a cada 0,5 s quem não é Veneno nem Aço; Veneno anda 20% mais rápido.
//  GRAMA ALTA (4 cantos): quem está dentro some da vista do rival; Planta recupera 1% da vida por segundo.
// Voador no ar não sofre nada (a zona só vale com o pé no chão). Sem evento de arena.
const IMUNE_LAMA = ['GROUND','WATER','POISON'];
const IMUNE_TOX = ['POISON','STEEL'];
const tem = (f,lista)=>lista.some(t=>f.tipos.includes(t));
const LAMA_VEL = .6, TOX_CHANCE = .10, TOX_TICK = .5, TOX_VEL_VENENO = 1.2, CURA_GRAMA = .01, GRAMA_VISAO = 110;

const ELIP = [{x:1030*.78125,y:165*.78125,rx:195*.78125,ry:95*.78125}, {x:1050*.78125,y:1005*.78125,rx:200*.78125,ry:100*.78125}];
const sc = pts=>pts.map(([x,y])=>[Math.round(x*.78125),Math.round(y*.78125)]);
const LAMA_E = sc([[120,520],[180,400],[330,345],[520,345],[650,420],[690,560],[640,690],[520,730],[330,775],[200,740],[130,640]]);
const LAMA_D = sc([[1470,470],[1600,400],[1800,385],[1920,430],[1950,560],[1930,690],[1800,760],[1600,775],[1480,730],[1430,620]]);
const GRAMA = [
  sc([[70,110],[150,50],[300,40],[480,60],[550,130],[520,250],[400,300],[250,330],[120,320],[70,250]]),
  sc([[1510,110],[1600,50],[1760,40],[1900,60],[1975,130],[1960,250],[1880,300],[1720,330],[1560,320],[1510,250]]),
  sc([[70,800],[160,790],[330,800],[470,840],[560,930],[520,1040],[400,1085],[200,1090],[80,1070]]),
  sc([[1500,900],[1580,820],[1760,800],[1930,810],[1990,880],[1985,1040],[1900,1090],[1700,1090],[1540,1070],[1500,1000]]),
];

export const SWAMP = {
  nome:'Swamp', cavavel:true, fundo:'fundos/swamp.jpg', regra:'MUD SLOWS · TOXIC POOLS · TALL GRASS HIDES', evento:'nenhum',
  limite:{x0:66, y0:62, x1:1536, y1:845},
  alto:[], penhasco:[], rampas:[],
  // 3 pedregulhos e 2 troncos (cada tronco = 3 círculos pequenos)
  pedras:[
    {x:587,y:242,r:56},{x:801,y:434,r:60},{x:1035,y:617,r:56},
    {x:955,y:228,r:26},{x:1050,y:190,r:26},{x:1140,y:158,r:26},
    {x:410,y:640,r:25},{x:510,y:618,r:25},{x:610,y:597,r:25},
  ],
  // a primeira que casar vence: poças primeiro, depois lama, depois grama
  zonas:[
    {tipo:'toxico',elip:ELIP[0]},{tipo:'toxico',elip:ELIP[1]},
    {tipo:'lama',pol:LAMA_E},{tipo:'lama',pol:LAMA_D},
    {tipo:'grama',pol:GRAMA[0]},{tipo:'grama',pol:GRAMA[1]},{tipo:'grama',pol:GRAMA[2]},{tipo:'grama',pol:GRAMA[3]},
  ],
  regras:{
    lama:{
      vel:(L,f)=>tem(f,IMUNE_LAMA)?1:LAMA_VEL,
      podePular:(L,f)=>tem(f,IMUNE_LAMA), avisoPulo:'STUCK IN MUD', cor:'#B98A52',
      evitar:(L,f)=>!tem(f,IMUNE_LAMA),
    },
    toxico:{
      vel:(L,f)=>f.tipos.includes('POISON')?TOX_VEL_VENENO:1,
      passo:(L,f,dt)=>{
        if(tem(f,IMUNE_TOX))return;
        // se saiu e voltou, o relógio recomeça
        if(L.t-(f._toxUlt||-9)>.2)f._toxT=0;f._toxUlt=L.t;
        f._toxT+=dt;
        if(f._toxT>=TOX_TICK){f._toxT-=TOX_TICK;if(L.rnd()<TOX_CHANCE)L.condicao(f,'psn',null)}
      },
      evitar:(L,f)=>!tem(f,IMUNE_TOX),
    },
    grama:{
      // some da vista do rival, menos se ele está na mesma moita ou colado
      oculto:(L,f)=>{const o=L.outro(f);if(!o||!o.vivo)return false;
        if(o.zona==='grama'&&o.zonaI===f.zonaI)return false;
        return Math.hypot(o.x-f.x,o.y-f.y)>GRAMA_VISAO},
      passo:(L,f,dt)=>{
        if(!f.tipos.includes('GRASS')||f.hp>=f.st.hp)return;
        f.hp=Math.min(f.st.hp,f.hp+f.st.hp*CURA_GRAMA*dt);
        f._graT=(f._graT||0)+dt;if(f._graT>=2){f._graT=0;L.emit({tipo:'zonaAviso',f,txt:'+HP',cor:'#7BE070'})}
      },
    },
  },
  // marcas de chão (cicatrizes) não aparecem nos líquidos
  semMarca:(x,y)=>{const z=SWAMP_zona(x,y);return z==='toxico'||z==='lama'},
  pal:{fundo:'rgba(28,22,10,', sombra:'rgba(42,32,16,', lado:'#4A3A22', luz:'rgba(235,240,200,', poeira:[122,102,70]},
  // bolhas lentas nas poças tóxicas (só visual)
  desenharChao(c,L,dt){
    c.save();
    for(const e of ELIP)for(let i=0;i<5;i++){
      const ph=(L.t*.35+i*.2+e.x*.001)%1,a=i*2.4+e.y;
      const bx=e.x+Math.cos(a)*e.rx*.55*((i%3+1)/3),by=e.y+Math.sin(a)*e.ry*.55*((i%3+1)/3)-ph*10;
      c.globalAlpha=.55*Math.sin(Math.PI*ph);c.strokeStyle='#D7A6FF';c.lineWidth=1.5;
      c.beginPath();c.arc(bx,by,2+ph*4,0,Math.PI*2);c.stroke();
    }
    c.restore();
  },
  // rival escondido: só o capim balançando no lugar dele
  desenharOculto(c,L,f){
    c.save();c.strokeStyle='#4FBF3A';c.lineWidth=3;c.lineCap='round';
    for(let i=0;i<7;i++){
      const bx=f.x+(i-3)*10,sw=Math.sin(L.t*5+i*1.7)*5;
      c.globalAlpha=.9;c.beginPath();c.moveTo(bx,f.y+6);c.quadraticCurveTo(bx+sw*.5,f.y-14,bx+sw,f.y-32-(i%3)*5);c.stroke();
    }
    c.restore();
  },
  inicio:[{x:610,y:470},{x:1000,y:440}],
  entrada:[{x:630,y:470},{x:980,y:440}],
};
// consulta de zona local (evita importar mapa.js e criar ciclo de módulos)
function inPol(px,py,pol){let d=false;for(let i=0,j=pol.length-1;i<pol.length;j=i++){const[xi,yi]=pol[i],[xj,yj]=pol[j];
  if(((yi>py)!==(yj>py))&&(px<(xj-xi)*(py-yi)/(yj-yi)+xi))d=!d}return d}
function SWAMP_zona(x,y){
  if(ELIP.some(e=>((x-e.x)/e.rx)**2+((y-e.y)/e.ry)**2<1))return 'toxico';
  if(inPol(x,y,LAMA_E)||inPol(x,y,LAMA_D))return 'lama';
  return null;
}

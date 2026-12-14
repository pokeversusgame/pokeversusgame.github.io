// Gym (mapa grande, v106) — pedido dele 13/12: ginásio NORMAL, sem armadilha, sem terreno perigoso, sem reação de terreno.
// Mundo 3200x1800, câmera segue a luta. Fundo = quadra pintada (fundos/px/gym.png, 3840x2160): madeira amarela, linhas brancas,
// círculo central, tapete vermelho em cima e bancos nas laterais. Equipamento espalhado pela quadra (círculo central livre):
// pilares, estátuas, bonecos de treino, colchões, racks de bolas e vasos. Tudo QUEBRA (vira a figura quebrada); mais nada acontece.
const S='fundos/gym/';
const pil=(x,y)=>({x,y,r:40,s:'pilar',q:'pilar_q',hpMax:260,alto:true});
const est=(x,y)=>({x,y,r:52,s:'estatua',q:'estatua_q',hpMax:320,alto:true});
const bon=(x,y)=>({x,y,r:44,s:'boneco',q:'boneco_q',hpMax:200,alto:true});
const col=(x,y)=>({x,y,r:66,s:'colchoes',q:'colchoes_q',hpMax:220,alto:false});
const rak=(x,y)=>({x,y,r:60,s:'rack',q:'rack_q',hpMax:200,alto:false});
const vas=(x,y)=>({x,y,r:42,s:'vaso',q:'vaso_q',hpMax:120,alto:false});

export const GINASIO = {
  nome:'Gym', W:3200, H:1800, fundo:'fundos/px/gym.png',
  regra:'BIG MAP · BREAK THE GYM EQUIPMENT · NO HAZARDS', evento:'nenhum',
  limite:{x0:250, y0:240, x1:2950, y1:1620},
  alto:[], penhasco:[], rampas:[],
  sprites:{
    pilar:{src:S+'pilar.png',w:130,ay:.9,alto:true}, pilar_q:{src:S+'pilar_q.png',w:310,ay:.72},
    estatua:{src:S+'estatua.png',w:190,ay:.9,alto:true}, estatua_q:{src:S+'estatua_q.png',w:324,ay:.78},
    boneco:{src:S+'boneco.png',w:170,ay:.93,alto:true}, boneco_q:{src:S+'boneco_q.png',w:274,ay:.66},
    colchoes:{src:S+'colchoes.png',w:230,ay:.62}, colchoes_q:{src:S+'colchoes_q.png',w:270,ay:.6},
    rack:{src:S+'rack.png',w:200,ay:.72}, rack_q:{src:S+'rack_q.png',w:264,ay:.62},
    vaso:{src:S+'vaso.png',w:170,ay:.88}, vaso_q:{src:S+'vaso_q.png',w:205,ay:.62},
  },
  // espalhados pela quadra; o círculo central (1600,913, ~360x320) e os dois inícios ficam livres
  pedras:[
    pil(430,440),pil(2770,440),pil(1330,1350),
    est(1000,480),est(2200,1370),
    bon(700,1260),bon(2500,570),bon(1870,510),
    col(1600,430),col(1600,1440),
    rak(560,820),rak(2640,1040),rak(1870,1360),
    vas(1130,1390),vas(2060,470),vas(1330,510),
  ],
  pal:{fundo:'rgba(40,26,8,', sombra:'rgba(80,52,14,', lado:'#6B4A1E', luz:'rgba(255,240,200,', poeira:[170,140,90]},
  inicio:[{x:1200,y:913},{x:2000,y:913}],
  entrada:[{x:1230,y:913},{x:1970,y:913}],
};

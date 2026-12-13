// Gym — ginásio clássico e neutro (pedido dele, 13/12: "arena de ginásio normal"), sobre fundos/ginasio.jpg (2048x1152 -> 1600x900).
// Piso de ladrilho amarelo com a quadra branca e a Poké Ball no centro; quatro colunas com lampião nos cantos (quebram).
// Sem perigo no chão e sem evento: é a arena "limpa", para luta pura. O tapete vermelho no alto é só decoração (anda-se nele).
export const GINASIO = {
  nome:'Gym', fundo:'fundos/ginasio.jpg', regra:'CLASSIC GYM · NO HAZARDS', evento:'nenhum',
  limite:{x0:72, y0:78, x1:1528, y1:828},
  alto:[], penhasco:[], rampas:[],
  // colunas: centro da base, medido sobre a arte
  pedras:[{x:195,y:128,r:48},{x:1405,y:128,r:48},{x:162,y:806,r:48},{x:1446,y:806,r:48}],
  inicio:[{x:300,y:450},{x:1300,y:450}],
  entrada:[{x:330,y:450},{x:1270,y:450}],
};

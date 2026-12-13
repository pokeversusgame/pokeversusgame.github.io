// Glacier — mapa lógico sobre fundos/glacier.jpg (2048x1152 -> 1600x900, fator 0,78125).
// Regra dele (11/12): a placa de gelo do meio escorrega para quem NÃO é do tipo Gelo; Gelo patina 25% mais rápido.
// A neve em volta é chão normal. Quem voa (no ar) não é afetado: a zona só vale com o lutador no chão.

// contorno da placa de gelo, em pixels da IMAGEM (2048x1152); convertido para a tela logo abaixo
const GELO_IMG=[[640,205],[760,222],[880,215],[960,215],[1010,198],[1140,185],[1250,165],[1380,150],[1460,160],[1500,235],
  [1490,330],[1560,410],[1700,455],[1830,470],[1885,560],[1925,700],[1945,820],[1905,925],[1790,985],[1640,1000],
  [1500,985],[1440,935],[1400,870],[1250,858],[1140,900],[1085,960],[960,1005],[820,1005],[700,985],[620,930],
  [470,860],[300,800],[215,790],[165,690],[160,560],[200,460],[300,420],[430,385],[560,330],[610,260]];
const S=.78125, GELO=GELO_IMG.map(([x,y])=>[Math.round(x*S),Math.round(y*S)]);

// ---- números (ajustáveis) ----
const ADER_GELO=.1;      // aderência do não-Gelo no gelo (1 = normal). 0,1 ≈ metade de segundo para virar/parar
const VEL_GELO=1.25;     // Gelo patina 25% mais rápido
const KB_EXTRA=2;        // empurrão desliza mais no gelo: devolve KB_EXTRA*1,5 por segundo do amortecimento (7/s) do motor, só p/ não-Gelo
const gelo=f=>f.tipos.includes('ICE');

export const GLACIER = {
  nome:'Glacier', fundo:'fundos/glacier.jpg', regra:'ICE SLIDES · ICE TYPES SKATE', evento:'nenhum',
  limite:{x0:95, y0:78, x1:1505, y1:800},
  alto:[], penhasco:[], rampas:[],
  pedras:[
    // cristais azuis (altos: bloqueiam projétil)
    {x:300,y:90,r:30},{x:312,y:138,r:40},{x:322,y:212,r:46},
    {x:1318,y:182,r:38},{x:1306,y:236,r:42},
    {x:1012,y:692,r:40},{x:1010,y:746,r:42},
    // placa de gelo sólida embaixo à esquerda
    {x:290,y:668,r:36},{x:350,y:704,r:36},{x:415,y:738,r:34},{x:482,y:760,r:30},{x:535,y:768,r:24},
    // rochedo e lascas de gelo no topo
    {x:560,y:100,r:36},{x:625,y:100,r:38},{x:690,y:122,r:36},{x:735,y:132,r:26},{x:805,y:110,r:26},{x:862,y:126,r:24},
    // pedras soltas na neve
    {x:187,y:141,r:24},{x:1418,y:148,r:30},{x:1445,y:742,r:40},{x:133,y:703,r:30},{x:1160,y:102,r:12},
  ],
  zonas:[{tipo:'gelo', pol:GELO}],
  regras:{
    gelo:{
      vel:(L,f)=>gelo(f)?VEL_GELO:1,
      aderencia:(L,f)=>gelo(f)?1:ADER_GELO,
      // empurrão desliza mais longe no gelo (só não-Gelo): devolve parte do amortecimento que o motor aplica depois
      passo:(L,f,dt)=>{if(gelo(f))return;const m=Math.hypot(f.kx,f.ky);if(m>2){const g=1+dt*KB_EXTRA*1.5;f.kx*=g;f.ky*=g}},
    },
  },
  pal:{ fundo:'rgba(30,60,110,', sombra:'rgba(60,100,150,', lado:'#7FB0D8', luz:'rgba(235,248,255,', poeira:[220,236,248] },
  inicio:[{x:260,y:450},{x:1340,y:450}],
  entrada:[{x:300,y:450},{x:1300,y:450}],
};

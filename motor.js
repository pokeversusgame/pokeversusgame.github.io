// Alvorada Arena (web) — motor da luta em tempo real. Só simulação (sem DOM), passo fixo.
// Regras portadas do mod em Ruby (docs/arena/web/REGRAS_LUTA.md). Distâncias x1.5 (sprites 3x aqui, 2x lá).
import {ESPECIES,GOLPES,MEGAS,efetividade} from './dados.js';
export const ENERGIA_MAX=100,ENERGIA_FMT={1:2.1};   // v162: no 1v1 a luta dura ~20 s e a barra quase nunca enchia
import {altura,noOval,emLava,emAgua,zonaEm,zonaIdx} from './mapa.js';
import * as HB from './habil.js';
import {ferir} from './arenas/vivo.js';   // 13/12 habilidades e clima

export const K = 1.5, PASSO = 1/60, TEMPO_LUTA = 150;
// Formatos da Arena (mod/84 FORMATOS, REGRAS_LUTA §10): tempo por formato; evento de pedras por formato (§11.2)
export const TEMPO_FORMATO = {1:150, 3:360, 6:600};
const EV_FORMATO = {1:[28,34,2], 3:[40,50,3], 6:[50,60,3]};   // [primeiro, intervalo, pedras por lado]
const ERUPCAO_FORMATO = {1:[35,35,2], 3:[45,45,3], 6:[50,55,3]}; // Caldeira (§11.3)
// Troca (mod/87): 1 troca a cada 10 s por treinador (v148; antes 30); o jogador tem 6 s para escolher; o novo entra pelo ponto de entrada.
export const TROCA_CD = 10, TROCA_ESCOLHA = 6;
const SO_DANO=new Set(["King’s Shield","King's Shield",'Silk Trap','Obstruct']);   // v154: escudos que deixam passar golpes de status (como na série)
// v177 (pedido dele, 23/12: "como se o jogo estivesse muito acelerado, não sei nem qual golpe derrotou o oponente"): anda, atira e recarrega mais devagar, e a vida dura mais.
// Antes: RITMO 1.6, VEL_PROJ 1.4, REC_ARENA 1.2, INTERVALO_GOLPE .9, VIDA_ARENA 3. VEZ = respiro da CPU depois que o outro ataca (um golpe de cada vez na tela). DOT_K = veneno/queimadura por segundo.
export const RITMO = 1.35, VEL_PROJ = 1.15, REC_ARENA = 1.5, INTERVALO_GOLPE = 1.6, DANO_OBSTACULO = 1.8, VEZ = .95, DOT_K = .8;   // v119 (pedido dele): golpes menos seguidos (recarga +20%, 0,9 s entre um golpe e outro) e obstáculos quebram mais rápido // pedido 10/12: luta mais rápida e dinâmica
export const VIDA_ARENA = 3.1;   // v195 (pedido dele: "estao com muita vida"): volta ao valor de antes da v192 (4.2); 1v1 em ~28 s, uns 7 golpes certeiros
// Botão de mobilidade (igual à Arena do mod, A:83): a maioria PULA (passa pedra baixa, sobe no platô);
// Voador/Levitate VOA (1,6 s no alto); pesado (>= 200 kg) não pula, mas quebra pedra baixa andando.
const PESADOS=[95,248], LEVITA=[93];
// v128 (pedido dele: "o botão pode ser único por Pokémon"): movimento próprio no lugar do pulo/voo.
// TELEPORT: psíquicos que se teletransportam (some e aparece ~2 corpos adiante, na direção que anda, ou longe do rival se parado).
// PHASE: fantasmas que não voam ficam intangíveis por 1 s (atravessam golpes e o rival, andam mais rápido, não atacam; golpe encerra antes).
const TELEPORTA=new Set([63,64,65,150,151,280,281,282,475,385,386,720,196,177,178,122,439,96,97,517,518,605,606,677,678,574,575,576,577,578,579,856,857,858,876,655,480,481,482]);
const TELE_DIST=230, TELE_CD=2.6, FASE_DUR=1.0, FASE_CD=2.8;
export function movEspDe(dex,tipos,mob){if(TELEPORTA.has(+dex))return 'tele';if(tipos.includes('GHOST')&&mob!=='voa'&&mob!=='pesado')return 'fase';return null}
// Reação do corpo ao golpe (10/12, pedido dele: "a luta ficar cada vez mais dinamica e parecida com as do anime"):
// voa = o alvo é erguido e arremessado longe (Psychic); sobe = pulinho do chão (Earthquake); empurra = empurrão maior.
const REACAO_FIXA={'Psychic':{voa:90},'Earthquake':{sobe:26},'Rock Slide':{sobe:14},'Stone Edge':{sobe:48,empurra:.5},
  'Hydro Pump':{empurra:3.2},'Flash Cannon':{empurra:2.2},'Dragon Pulse':{empurra:2},'Psybeam':{empurra:1.6},'Flamethrower':{empurra:1.6},'Ice Beam':{empurra:.8},
  'Thunderbolt':{choque:.45,empurra:.6},'Thunder Wave':{choque:.6,empurra:0},'Close Combat':{empurra:1.7,sobe:22},'Meteor Mash':{empurra:1.6,sobe:30},
  'Megahorn':{empurra:1.8,sobe:26},'Extreme Speed':{empurra:1.5},'Waterfall':{empurra:1.4,sobe:30},'Iron Tail':{empurra:1.5,sobe:18},'Dragon Breath':{empurra:1.5},
  'Air Slash':{empurra:1.3},'Shadow Ball':{empurra:1.5},'Energy Ball':{empurra:1.4},'Sludge Bomb':{empurra:1.4},'Dark Pulse':{empurra:1.5}};
// todo golpe reage no corpo: o que não está na lista segue a forma e o poder
const natT=f=>f.tiposNat||f.tipos;   // v159: terreno (nadar, mergulhar, lava) segue o tipo da espécie/Mega, não o do Protean/Libero
function reacao(g){const r=REACAO_FIXA[g.nome];if(r)return r;if(g.cat==='S')return null;
  if(g.forma==='melee')return g.pw>=80?{empurra:1.4,sobe:14}:{empurra:1.15};
  if(g.forma==='dash')return g.pw>=90?{empurra:1.6,sobe:22}:{empurra:1.35};
  if(g.forma==='feixe')return{empurra:1.6};
  return g.pw>=80?{empurra:1.3}:null}
const ESQ=.36, ESQ_CD=6, ESQ_N=1, ESQ_IA=.2, ESQ_DIST=150*K;   // v198 (pedido dele de 31/12: o rival "pode usar, so diminua a frequencia que todos podem usar"): 1 uso, volta em 6 s, para os dois lados; ESQ_IA = chance de a máquina reagir a cada ameaça que ela consegue ver   // v197 (pedido dele de 31/12: "volte pelo menos alguma forma de esquivar, ficou dificil demais"): botão de esquiva de volta, para todos os Pokémon; .36 s sem levar golpe, 2 cargas, cada uma volta em 3 s
const PULO_VALT=300*K, GRAV=900*K, PULO_CD=2.4, PULO_ESC=.5, VOO_ESC=.9, TELE_ESC=.5, /* v192 (pedido dele 28/12): o botão de movimento também livra do golpe; pulo descansa 2,4 s (era 1,2) para não virar esquiva sem fim */  VOO_DUR=2.2, VOO_ALT=100*K, VOO_CD=3.6, VOO_ALTO=60*K, PESADO_DANO=8, MERG_DUR=1.4, MERG_CD=1.0, TOCA_DUR=1.5, TOCA_CD=1.2, VOO_SOBE=560*K; // decisão 10/12: lutas mais longas, dá tempo de o cenário quebrar
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), hyp=Math.hypot;
const angDif=(a,b)=>{let d=a-b;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d};
// ---------- golpes: forma, alcance, recarga ----------
const FEIXE={'Flamethrower':[1.0,7,7.5],'Hydro Pump':[1.1,10,8.5],'Ice Beam':[.8,5,8],'Psybeam':[.7,4.5,8],'Dragon Pulse':[.8,6,8],'Flash Cannon':[.8,6,8],'Dragon Breath':[.85,5.5,8]};   // v185: Dragon Breath é um sopro contínuo, não mais um leque curto
const DUR_JATO=1.45,LONGE=1.2;   // v185 (pedido de 26/12, vídeo): jatos duram mais (o dano total é o mesmo, dividido em mais pulsos) e os golpes de longe alcançam mais
const RAIO=['Thunderbolt'], CONE=['Rock Slide'], ONDA=['Earthquake'];
const CONTATO=['Fire Fang','Slash','Aqua Tail','Bite','Quick Attack','Iron Tail','Waterfall','Horn Attack','Megahorn','Crunch','Ice Fang',
  'Dragon Claw','Fire Punch','Aerial Ace','Bullet Punch','X-Scissor','Night Slash','Leaf Blade','Close Combat','Meteor Mash','Extreme Speed'];
// v119: a regra da zona para quem voa ou flutua: sem lentidão, sem escorregar, sem puxão/choque/veneno do chão, pode pular; mantém bônus (vel > 1, recarga, esconder)
const _VOA=new WeakMap();function regraVoa(R){let v=_VOA.get(R);if(!v){v={...R,vel:R.vel?(L,f)=>Math.max(1,R.vel(L,f)):undefined,aderencia:undefined,passo:undefined,podePular:undefined,pular:undefined,evitar:undefined};_VOA.set(R,v)}return v}
const CHAO={melee:1,dash:1,prende:1,onda:1,cone:1,pilares:1,barrigada:1,cavar:1};   // v92: golpes que não alcançam quem voa alto (proj/raio/feixe alcançam)
const REC_FORMA={sombra:1.15,rola:1.1,furia:1.25,chute:1.05,voo:1.15,feixe:1.25,raio:1.05,onda:1.1,cone:1.05,area:1.1,melee:.8,dash:1,proj:1,pilares:1.1,prende:1.25,barrigada:1.05,cavar:1.1};
// peso dos golpes (11/12): menos acertos, cada um maior; feixes dão poucos pulsos grandes em vez de fatias a cada 0,1 s
const ITEM_TIPO={silkscarf:'NORMAL',charcoal:'FIRE',mysticwater:'WATER',miracleseed:'GRASS',magnet:'ELECTRIC',nevermeltice:'ICE',blackbelt:'FIGHTING',poisonbarb:'POISON',
  softsand:'GROUND',sharpbeak:'FLYING',twistedspoon:'PSYCHIC',silverpowder:'BUG',hardstone:'ROCK',spelltag:'GHOST',dragonfang:'DRAGON',blackglasses:'DARK',metalcoat:'STEEL',fairyfeather:'FAIRY'};
const ITEM_NOME={focussash:'FOCUS SASH',sitrus:'SITRUS BERRY',lum:'LUM BERRY',rockyhelmet:'ROCKY HELMET'};
const SOLO_DUR={gelo:9,agua:10},SOLO_RMAX=120,SOLO_MAX=14,ENTULHO_MAX=6;
const DANO_K=2.1, FEIXE_PERIODO=.3, FEIXE_TOTAL=2.4, TETO_DANO=.36, TETO_CRIT=.45, JANELA_COMBO=2;
const PODER_FORMA={sombra:1.1,rola:1,furia:1,chute:1.1,voo:1.1,melee:1.05,dash:1.1,proj:1,onda:.9,cone:.85,area:.9,feixe:.8,raio:.9,pilares:.95,prende:.7,barrigada:1.1,cavar:1.05};
// golpes que mexem com o cenário, como no anime (10/12, vídeo do Onix e do Snorlax): pilares saem do chão, cauda prende,
// pulo com barrigada abre cratera, cavar e sair debaixo do alvo
const ESPECIAL={'Stone Edge':'pilares','Rock Tomb':'pilares','Wrap':'prende','Bind':'prende','Constrict':'prende',
  'Heavy Slam':'barrigada','Body Slam':'barrigada','Dig':'cavar','Fly':'voo','Bounce':'voo','Sky Attack':'voo','Dive':'cavar',
  'Phantom Force':'sombra','Shadow Force':'sombra','Rollout':'rola','Ice Ball':'rola','Steel Roller':'rola','Outrage':'furia','Thrash':'furia','Petal Dance':'furia',
  'High Jump Kick':'chute','Jump Kick':'chute'};   /* v116: cada golpe com o movimento do jogo original */
const VORTICE={'Whirlpool':1,'Fire Spin':1,'Sand Tomb':1,'Magma Storm':1,'Infestation':1};   /* v116: prende o alvo num redemoinho */   // 13/12 Fly/Bounce: sobe, some no céu, a sombra persegue e cai atacando (Dig ao contrário)
const REC_STATUS={'Hypnosis':8,'Sleep Powder':9,'Thunder Wave':8,'Will-O-Wisp':8};
// v153: suporte forte recarrega mais (cura de 50%, +2 ou mais estágios, sono)
const SONO=['Spore','Sleep Powder','Hypnosis','Lovely Kiss','Dark Void','Sing','Grass Whistle','Yawn'];
function recStatus(nome,d){if(REC_STATUS[nome])return REC_STATUS[nome];const e=d.ef||{};
  if(e.dorme)return 14;if(e.cur>=.5)return 12;if(e.cur)return 8;if(SONO.includes(nome)||e.slp)return 10;
  const up=Object.values(e.eu||{}).reduce((s,v)=>s+Math.max(0,v),0);if(up>=3)return 10;if(up>=2)return 8;return 6}
// v153 (pedido dele: Dragon Darts com 2 acertos): golpes de vários acertos; o pw guardado é a soma, o dano se divide entre os acertos
const MULTI={'Dragon Darts':2,'Dual Wingbeat':2,'Double Iron Bash':2,'Double Hit':2,'Double Kick':2,'Dual Chop':2,'Bonemerang':2,'Twineedle':2,'Gear Grind':2,
  'Triple Kick':3,'Triple Axel':3,'Triple Dive':3,'Surging Strikes':3,'Water Shuriken':3,'Bullet Seed':3,'Rock Blast':3,'Icicle Spear':3,'Pin Missile':3,
  'Arm Thrust':3,'Fury Attack':3,'Fury Swipes':3,'Comet Punch':3,'Double Slap':3,'Barrage':3,'Spike Cannon':3,'Scale Shot':3,'Tail Slap':3,'Bone Rush':3,
  'Population Bomb':5,'Beat Up':3};
const CANAL=2;   // v153: segundos parado
// v153 (aprovado por ele): formatos novos no lugar do cone curto; som vira onda em volta, área cai no alvo, tiro que persegue, tornado que anda
const NOVA_FORMA={'Blizzard':'area','Rock Slide':'area','Hyper Voice':'onda','Boomburst':'onda','Disarming Voice':'onda','Round':'onda','Overdrive':'onda','Bug Buzz':'onda',
  'Magical Leaf':'proj','Mystical Fire':'proj','Twister':'proj','Leaf Tornado':'proj'};
const SOM_ONDA=['Hyper Voice','Boomburst','Disarming Voice','Round','Overdrive','Bug Buzz'],PERSEGUE=['Magical Leaf','Mystical Fire'],TORNADO=['Twister','Leaf Tornado'];
const CLIMA_ON=(L)=>HB.clima(L);
function canaliza(g){const e=g.ef||{};return !!(e.cur||e.dorme||Object.values(e.eu||{}).some(v=>v>0))&&!e.prot}
const ZONA={proj:80,raio:85,melee:45,dash:55},ZY=.62;   // v191: zona do impacto (elipse no chão, a mesma que a tela desenha)
export function golpe(nome){
  const d=GOLPES[nome], g={nome,...d,pw:d.pw||0};const fx=FEIXE[nome]||d.feixe;
  if(d.cat==='S') g.forma=d.ef&&d.ef.eu?'si':'proj';
  else if(NOVA_FORMA[nome]) g.forma=NOVA_FORMA[nome];
  else if(ESPECIAL[nome]) g.forma=ESPECIAL[nome];
  else if(fx) g.forma='feixe';
  else if(d.forma&&d.forma!=='contato'&&d.forma!=='feixe') g.forma=d.forma;
  else if(d.forma==='contato') g.forma=g.pw>=80?'dash':'melee';
  else if(RAIO.includes(nome)) g.forma='raio';
  else if(CONE.includes(nome)) g.forma='cone';
  else if(ONDA.includes(nome)) g.forma='onda';
  else if(CONTATO.includes(nome)) g.forma=g.pw>=80?'dash':'melee';
  else g.forma='proj';
  // v153 (pedido dele, meio-termo): recarga ~ pw^1.4 (dano ~ pw^1.5); o golpe forte ainda rende um pouco mais por segundo, com metade da diferença de antes
  if(d.cat==='S') g.rec=recStatus(nome,d)*REC_ARENA;
  else g.rec=Math.round(clamp(.0111*Math.pow(Math.max(g.pw,35),1.32)*REC_FORMA[g.forma],.8,14)*REC_ARENA*20)/20;
  if(MULTI[nome])g.hits=MULTI[nome];
  const pr=d.prio?1:0;
  // v149 (pedido dele): raio 256→420 e feixe ×1.3→×2.0, alcance curto demais para a câmera afastada
  // v159 (pedido dele: "golpes de longa distância ainda com alcance curto"): projétil 256→400 (Shadow Ball, Energy Ball, Sludge Bomb…), cone 240→300
  // v191 (pedidos dele em 27/12: alcance e área curtos; depois "queria que aumentasse mais", como no pbranked): contato mais que o dobro, ondas e áreas quase o dobro; projétil, raio e contato estouram numa zona no chão (raioE)
  g.alc={melee:185+pr*60,dash:290+pr*50,proj:540*LONGE,raio:560*LONGE,cone:430*LONGE,area:520*LONGE,onda:SOM_ONDA.includes(nome)?(g.pw>=120?430:370):g.pw>=100?295:g.pw>=70?255:215,si:30,
    feixe:fx?fx[2]*32*2.6*LONGE:0,pilares:500,prende:200,barrigada:380,cavar:500,voo:560,sombra:500,rola:470,furia:300,chute:390}[g.forma]*K;
  if(g.cat!=='S'&&ZONA[g.forma])g.raioE=(ZONA[g.forma]+Math.min(g.pw,150)*.55)*K;
  if(g.forma==='feixe'){g.dur=Math.round(fx[0]*DUR_JATO*20)/20;g.larg=fx[1]*3.6*K}
  if(g.forma==='area')g.raioA=(nome==='Blizzard'?270:215)*K;if(SOM_ONDA.includes(nome))g.som=1;if(PERSEGUE.includes(nome))g.persegue=1;if(TORNADO.includes(nome))g.tornado=1;
  // aviso da IA (telegrafia)
  g.aviso=g.forma==='si'?.25:((g.forma==='melee'||g.forma==='dash'||g.forma==='prende'?.36:.5)+g.pw/320+(g.forma==='feixe'?.35:0));   // v148: sem o fator 1.35
  if(d.prio)g.aviso=.12+.2;
  return g;
}

// ---------- lutador ----------
// treino do jogador (estilo Champions, 11/12): bd = {iv:[6], ev:[6], nat:[sobe,desce]} com índices 1-5; sem bd = IV 31, EV 0, neutro
export const NATUREZAS={Hardy:[0,0],Lonely:[1,2],Adamant:[1,3],Naughty:[1,4],Brave:[1,5],Bold:[2,1],Impish:[2,3],Lax:[2,4],Relaxed:[2,5],Modest:[3,1],Mild:[3,2],Rash:[3,4],Quiet:[3,5],
  Calm:[4,1],Gentle:[4,2],Careful:[4,3],Sassy:[4,5],Timid:[5,1],Hasty:[5,2],Jolly:[5,3],Naive:[5,4]};
export function statsL50(b,bd){const iv=i=>bd&&bd.iv?bd.iv[i]:31,ev=i=>bd&&bd.ev?bd.ev[i]:0,n=bd&&NATUREZAS[bd.nat]||[0,0];
  const lv=bd&&bd.lv>0&&bd.lv<=100?bd.lv:50;   // v121: rival da Arena pode vir acima do 50; online e o seu time ficam no 50. v195 (pergunta dele): o nível não aumenta mais a VIDA, só ataque, defesa e velocidade; a VIDA só depende da espécie, igual para você e qualquer rival
  const s=b.map((v,i)=>{const x=Math.floor((2*v+iv(i)+Math.floor(ev(i)/4))*lv/100);return i===0?Math.floor((2*v+51)*.5)+60:Math.floor((x+5)*(n[0]===n[1]?1:i===n[0]?1.1:i===n[1]?.9:1))});
  if(bd&&bd.bonus){const B=bd.bonus,m=(i,k)=>{s[i]=Math.round(s[i]*Math.max(.5,Math.min(2,+B[k]||1)))};m(1,'atk');m(3,'atk');m(2,'def');m(4,'def');m(5,'vel')}   // v183: ajudas da Torre
  return {hp:s[0],atk:s[1],def:s[2],spa:s[3],spd:s[4],spe:s[5]}}
export const GMAX_T=15,GMAX_HP=1.5,GMAX_R=1.7,GMAX_DANO=1.25;
function velBase(spe){const I=spe/92;return Math.min(180,104*clamp(Math.sqrt(I),.6,1.55))*K*RITMO}

// v165 Terastal: quem não segura a própria Mega Stone vira do tipo escolhido na ficha (padrão: o primeiro tipo). Usa a mesma barra, um especial por luta
export const TERA_TIPOS=['NORMAL','FIRE','WATER','GRASS','ELECTRIC','ICE','FIGHTING','POISON','GROUND','FLYING','PSYCHIC','BUG','ROCK','GHOST','DRAGON','DARK','STEEL','FAIRY'];
class Lutador{
  constructor(dex,lado,x,y,raio,ia,bd){const e=ESPECIES[dex];const gs=bd&&bd.golpes&&bd.golpes.length===4&&bd.golpes.every(n=>GOLPES[n])?bd.golpes:e.golpes;
    Object.assign(this,{dex,lado,nome:e.nome,tipos:e.tipos,tiposNat:e.tipos,st:statsL50(e.st,bd),x,y,vx:0,vy:0,kx:0,ky:0,z:0,vz:0,alt:0,raio,ia,
      dir:lado===0?2:6,mira:lado===0?0:Math.PI,golpes:gs.map(golpe),cd:[0,0,0,0],cdTot:[1,1,1,1],intervalo:0,
      esqCargas:ESQ_N,esqRec:0,esqGap:0,esqT:0,esqVx:0,esqVy:0,esqAte:0,iframes:0,puloCd:0,trava:0,caido:0,hitstun:0,
      cond:null,condT:0,condTick:0,conf:0,acordadoImune:0,buffs:[],pose:'Idle',poseT:0,poseFixa:0,feixe:null,dash:null,preparo:null,
      golpesDados:0,danoFeito:0,kos:0,teraTipo:bd&&TERA_TIPOS.includes(bd.tera)?bd.tera:e.tipos[0],item:bd&&bd.item||null,itemGasto:false,restoT:0,_bd:bd||null})
    this.hab=HB.habInicial(dex,bd);this.st.hp=Math.round(this.st.hp*VIDA_ARENA);this.mob=e.tipos.includes('FLYING')||LEVITA.includes(dex)?'voa':PESADOS.includes(dex)?'pesado':'pula';this.movEsp=movEspDe(dex,e.tipos,this.mob);this.fase=0;this.voo=0;this.hp=this.st.hp;this.vel=velBase(this.st.spe);
  }
  get vivo(){return this.hp>0&&!this.fora}   // recolhido (troca) conta como fora de campo
  get noAr(){return this.z>0.5}
  get alto(){return this.mob==='voa'&&this.z>VOO_ALTO&&!this.arremesso}   // v92: voando lá em cima: golpes de chão não alcançam
  mult(chave){let m=1;for(const b of this.buffs)if(b[chave])m*=b[chave];return m}
}

// ---------- luta ----------
export class Luta{
  constructor({mapa,a,b,seed=1,raios=[30,30],dupla=false}){
    this.mapa=mapa;this.t=0;this.seed=seed;this.ev=[];this.proj=[];this.pend=[];this.marcas=[];this.fim=null;this.hitstop=0;this.idSeq=1;
    this.pedras=mapa.pedras.map((p,i)=>({...p,id:i,alto:p.alto??p.r>=38,hpMax:p.hpMax??(p.r>=46?320:p.r>=38?180:p.r>=22?110:70),estado:0}));
    this.clima=null;this.arena={};if(mapa.iniciar)mapa.iniciar(this);   // v106: estado vivo da arena (mato queimado, água congelada, troncos rolando); vai no estado da rede
    for(const p of this.pedras)p.hp=p.hpMax;
    const s0=mapa.inicio[0],s1=mapa.inicio[1];
    // a/b: {dex} (1x1) ou {time:[dex,...]}; raios: [r0,r1] (1x1) ou [[...],[...]] por membro
    const ta=a.time||[a.dex],tb=b.time||[b.dex],rr=(l,i)=>Array.isArray(raios[l])?raios[l][i]:raios[l];
    this.formato=Math.max(ta.length,tb.length);this.tempoMax=TEMPO_FORMATO[this.formato]||TEMPO_LUTA;
    this.times=[ta.map((d,i)=>new Lutador(d,0,s0.x,s0.y,rr(0,i),!!a.ia,a.builds&&a.builds[i])),tb.map((d,i)=>new Lutador(d,1,s1.x,s1.y,rr(1,i),b.ia!==false,b.builds&&b.builds[i]))];
    for(const t of this.times)t.forEach((f,i)=>{f.idx=i;f.campoT=0;f.alt=altura(mapa,f.x,f.y);f.iaT=0;f.iaPlano=null;f.iaLado=1;f.iaLadoT=2;f.iaPausa=1.2+this.rnd();f.iaDesvioCd=0;f.iaPreso=0});
    this.f=[this.times[0][0],this.times[1][0]];
    // v183 duplas (pedido dele 26/12/2026): os quatro no campo ao mesmo tempo, sem banco. f[0] é sempre quem o jogador controla e f[1] o rival principal; o parceiro joga sozinho
    this.dupla=!!dupla&&ta.length===2&&tb.length===2;
    if(this.dupla){this.formato=1;this.tempoMax=TEMPO_FORMATO[2]||TEMPO_LUTA;this.times[0][1].ia=true;this.f=[this.times[0][0],this.times[1][0],this.times[0][1],this.times[1][1]];
      this.f.forEach((f,i)=>{f.y+=(i<2?1:-1)*105*K;f.x+=(i<2?0:f.lado?1:-1)*20*K;const h=altura(mapa,f.x,f.y);f.alt=h>=0?h:0;if(!this.livre(f,f.x,f.y,0))this.desencalhar(f)})}
    this.trocaCd=[0,0];this.esc=[null,null];this.entrando=[null,null];this.iaTrocaT=[1.5,1.5];this.iaEsperta=[false,false];this.iaUltTroca=[-99,-99];this.iaAlvo=[null,null];
    // 13/12 especial (Mega por enquanto): barra de energia por lado; só UM item especial vale por time (o primeiro que servir no próprio Pokémon)
    this.energia=[0,0];this.espUsado=[false,false];
    for(const t of this.times)for(const f of t){const m=MEGAS[f.item];f.espOk=!!(m&&m.dex===f.dex);f.gmaxOk=!f.espOk&&!!(f._bd&&f._bd.gmax);f.teraOk=!f.espOk&&!f.gmaxOk;f.raio0=f.raio}   // v123 (pedido dele): todo Pokémon com a sua Mega Stone pode evoluir; a escolha é sua, mas continua 1 Mega por luta (espUsado)
    this.pocas=[];this.solo=[];const tab=mapa.evento==='erupcao'?ERUPCAO_FORMATO:EV_FORMATO;const ev=tab[this.formato]||tab[1];this.evProx=mapa.evento==='nenhum'?1e9:ev[0];this.evIntervalo=ev[1];this.evPedras=ev[2];this.evAtivo=null;
  }
  get escolhendo(){return this.esc[0]}   // 13/12 online: cada lado tem a sua faixa de troca; a tela local lê a do lado 0
  rnd(){this.seed=(this.seed*16807)%2147483647;return (this.seed-1)/2147483646}
  emit(e){this.ev.push(e)}
  outro(f){if(!this.dupla)return this.f[1-f.lado];const a=f._alvo;return a&&a.vivo?a:this.maisPerto(f)||a||this.f[1-f.lado]}
  get duelo(){if(this.dupla){const a=this.f.find(f=>f.lado===0&&f.feixe&&f.feixe.luta),b=a&&this.f.find(f=>f.lado===1&&f.feixe&&f.feixe.luta===a.feixe.luta);if(b)return [a,b]}return this.f}   // os dois da disputa de feixes
  // ---------- duplas: quem mira em quem ----------
  rivais(f){return this.f.filter(x=>x.lado!==f.lado&&x.vivo)}
  maisPerto(f){let m=null,n=1e9;const par=this.f.find(x=>x!==f&&x.lado===f.lado&&x.vivo);for(const x of this.rivais(f)){const d=hyp(x.x-f.x,x.y-f.y)*(f.ia&&par&&par._alvo===x?1.6:1);if(d<n){n=d;m=x}}return m}
  alvos(f,alvo){return this.dupla?[alvo,...this.rivais(f).filter(x=>x!==alvo)]:[alvo]}   // golpe de área pega os dois rivais
  trocaAlvo(f){if(!this.dupla||!f.vivo)return false;const o=this.outro(f),q=this.rivais(f).find(x=>x!==o);if(!q)return false;f._alvo=q;f._alvoT=6;this.emit({tipo:'alvo',f,alvo:q});return true}
  passoDupla(dt){for(const f of this.f){f._alvoT=(f._alvoT||0)-dt;if(!f.vivo)continue;const a=f._alvo;if(!a||!a.vivo){f._alvo=this.maisPerto(f)||a;continue}
      if(f._alvoT>0||f.feixe||f.dash||f.preparo||f.salto||f.cava||f.furia||f.prendendo||f.trava>0)continue;const n=this.maisPerto(f);
      if(n&&n!==a&&hyp(n.x-f.x,n.y-f.y)<hyp(a.x-f.x,a.y-f.y)*.72){f._alvo=n;f._alvoT=.6}}
    // o seu caiu: 1,3 s depois você assume o parceiro. No lado do rival, só a ordem muda
    for(const l of [0,1]){const a=this.f[l],b=this.f[l+2];if(a.hp<=0&&b.hp>0&&this.t-(a.koT??this.t)>1.3){this.f[l]=b;this.f[l+2]=a;if(!a.ia){b.ia=false;a.ia=true;b.preparo=null}this.emit({tipo:'assume',f:b,lado:l})}}}

  // ---------- colisão ----------
  livre(f,x,y,z=f.z){const m=this.mapa,L=m.limite,r=Math.min(f.raio,30*K)*.6;
    if(x<L.x0+r||x>L.x1-r||y<L.y0+r*.5||y>L.y1)return false;if(m.oval&&!noOval(m,x,y,r)&&noOval(m,f.x,f.y,r))return false;
    const noAr=z>0.5;
    for(const p of this.pedras){if(p.estado===2)continue;if(!p.alto&&noAr)continue;if(hyp(x-p.x,(y-p.y)*1.3)<p.r*.85+r){this.bateu=p;return false}}
    if(noAr)return true;
    if(this.andando&&m.agua&&!natT(f).includes('WATER')&&emAgua(m,x,y)&&!emAgua(m,f.x,f.y))return false;
    const h=altura(m,x,y);if(h<0)return false;const h0=altura(m,f.x,f.y);if(h0<0)return true;
    if(Math.abs(h-f.alt)>.5)return false;
    return true}
  mover(f,dx,dy){const n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/8)||1;let movido=0;this.bateu=null;
    for(let i=0;i<n;i++){const sx=dx/n,sy=dy/n;
      if(this.livre(f,f.x+sx,f.y)){f.x+=sx;movido+=Math.abs(sx)}else if(sy===0&&this.livre(f,f.x+sx,f.y+6)){f.x+=sx;f.y+=6}else if(sy===0&&this.livre(f,f.x+sx,f.y-6)){f.x+=sx;f.y-=6}
      if(this.livre(f,f.x,f.y+sy)){f.y+=sy;movido+=Math.abs(sy)}else if(sx===0&&this.livre(f,f.x+6,f.y+sy)){f.y+=sy;f.x+=6}else if(sx===0&&this.livre(f,f.x-6,f.y+sy)){f.y+=sy;f.x-=6}}
    // empurrando na diagonal contra pedra redonda os dois eixos travam: desliza pela tangente da pedra (10/12, "ficando preso no canto")
    // empurrando contra pedra/parede e quase sem sair do lugar: tenta direções vizinhas (±30°…±120°) e desliza pela primeira livre
    if(movido<hyp(dx,dy)*.35&&this.bateu&&(dx||dy)){const p=this.bateu,m=hyp(dx,dy),a0=Math.atan2(dy,dx);
      for(const o of [.52,-.52,1.05,-1.05,1.57,-1.57,2.1,-2.1]){const sx=Math.cos(a0+o)*m*.8,sy=Math.sin(a0+o)*m*.8;if(this.livre(f,f.x+sx,f.y+sy)){f.x+=sx;f.y+=sy;movido+=m*.8;break}}this.bateu=p}
    const h=altura(this.mapa,f.x,f.y);if(f.z<=0.5&&h>=0)f.alt=h;
    const pb=this.bateu;if(pb&&!pb.alto&&f.mob==='pesado'&&f.z<=.5&&(hyp(f.vx,f.vy)>20||hyp(f.kx,f.ky)>60)&&this.passoQ!==this.quadro){this.passoQ=this.quadro;this.danoPedra(pb,PESADO_DANO)}
    return movido}
  // linha de visão: só pedras altas inteiras bloqueiam
  bloqueio(x0,y0,x1,y1){for(const p of this.pedras){if(p.estado===2||!p.alto)continue;const dx=x1-x0,dy=y1-y0,L2=dx*dx+dy*dy||1;
    const u=clamp(((p.x-x0)*dx+(p.y-y0)*dy)/L2,0,1);if(hyp(x0+dx*u-p.x,y0+dy*u-p.y)<p.r*.8)return p}return null}
  danoPedra(p,v){if(p.parte!=null){const m=this.pedras[p.parte];if(m&&m!==p)return this.danoPedra(m,v)}   // v106: pedaço de um obstáculo comprido (tronco caído): o dano vai para o principal
    if(p.estado===2)return;if(v<p.hpMax*.5)v*=DANO_OBSTACULO;p.hp-=v;p._bateT=this.t;const ant=p.estado;if(p.hp<=0){p.estado=2}else if(p.hp<=p.hpMax/2)p.estado=1;
    if(p.estado!==ant)this.emit({tipo:p.estado===2?'pedraQuebra':'pedraRacha',x:p.x,y:p.y,r:p.r,alto:p.alto});
    if(p.estado===2)for(const q of this.pedras)if(q.parte===p.id&&q!==p)q.estado=2}

  // ---------- uso de golpe ----------
  saida(f,tipo){const o=this.outro(f);if(!o||!o.vivo||!f.vivo||o.alto||o.sub||o.mergulho>0)return;const d=hyp(o.x-f.x,o.y-f.y);if(d>58*K+o.raio*.6)return;   // v95: sai por baixo do rival e acerta (Dig / Dive)
    const g=golpe(tipo==='WATER'?'Dive':'Dig'),h0=o.hp;this.acertar(f,o,g,.7);if(o.hp<h0&&o.vivo&&o.mob!=='pesado'){o.vz=Math.max(o.vz,Math.sqrt(2*GRAV*80*K));o.z=Math.max(o.z,1);o.arremesso=true;o.arrVoa=false;o.caido=Math.max(o.caido,.55)}}
  podeCavar(f){return !!this.mapa.cavavel&&f.tipos.includes('GROUND')&&f.mob!=='voa'&&!f.fluido&&f.z<=.5&&!f.cava}   // v94: arena de terra (pedreira, caldeira, pântano)
  podeAgir(f){return !(f.mergulho>0)&&!(f.toca>0)&&!(f.fase>0)&&f.vivo&&!f.preso&&!f.prendendo&&!f.salto&&!f.cava&&f.trava<=0&&f.caido<=0&&f.esqT<=0&&!f.noAr&&!f.feixe&&!f.dash&&!f.preparo&&!f.furia&&!f.canal&&!(f.cond==='slp'||f.cond==='frz')}
  pedirGolpe(f,i,rapido){if(!this.podeAgir(f)||f.cd[i]>0||f.intervalo>0)return false;const g=f.golpes[i];if(f.item==='assaultvest'&&g.cat==='S')return false;
    const alvo=this.outro(f);f.mira=Math.atan2(alvo.y-f.y,alvo.x-f.x);
    if(f.ia&&g.cat!=='S'&&!rapido&&g.nome!=='Solar Beam'){const T=(g.forma==='melee'||g.forma==='dash'||g.forma==='prende'?.26:.4)+(g.pw>=110?.12:0);f.preparo={i,g,t:T,tot:T};f.intervalo=T;f.vx*=.4;f.vy*=.4;return true}   // v186 (vídeo ZSt8fYXCa): o rival mostra o golpe antes de soltar, dá tempo de esquivar ou responder
    this.disparar(f,i);return true}
  disparar(f,i){const g=f.golpes[i];
    // v153: Solar Beam carrega antes (1,2 s parado) fora do sol; no sol sai direto, como na série
    if(g.nome==='Solar Beam'&&!this._carregado&&CLIMA_ON(this)!=='sol'){f.canal={t:1.2,tot:1.2,i,carga:1};f.cd[i]=g.rec;f.cdTot[i]=g.rec;f.intervalo=INTERVALO_GOLPE;f.vx*=.3;f.vy*=.3;this.emit({tipo:'canal',f,g});return}
    if(f.conf>0&&this.rnd()<.3){const v=Math.max(1,Math.round(f.st.hp*.05));f.hp=Math.max(1,f.hp-v);f.cd[i]=g.rec*.5;f.cdTot[i]=g.rec;f.intervalo=INTERVALO_GOLPE;f.trava=Math.max(f.trava,.5);f.pose='Caido';f.poseT=0;f.poseFixa=.5;this.emit({tipo:'confAuto',f,v});return}f.reveladoAte=this.t+.8;{const rf=HB.recarga(this,f,g);f.cd[i]=g.rec*rf;f.cdTot[i]=g.rec*rf}HB.usa(this,f,g);f.intervalo=INTERVALO_GOLPE;f.golpesDados++;
    if(f.item&&f.item.startsWith('choice'))for(let j=0;j<4;j++)if(j!==i&&f.cd[j]<1.5){f.cd[j]=1.5;f.cdTot[j]=Math.max(f.cdTot[j],1.5)}
    const alvo=this.outro(f);const ang=f.mira;
    f.dir=dirDe(Math.cos(ang),Math.sin(ang));f.poseT=0;f.poseFixa=.45;
    f._alt=!f._alt;f.pose=g.forma==='si'?'Folego':g.forma==='melee'?(f._alt?'Golpe':'Golpe2'):g.forma==='dash'?'Avanco':g.forma==='prende'?'Prende':g.forma==='barrigada'?'Folego':g.forma==='cavar'?'Mergulha':g.forma==='chute'?'Folego':g.forma==='rola'?'Gira':g.forma==='furia'?'Avanco':g.forma==='sombra'?'Afunda'
      :g.cat==='E'?(g.t==='ELECTRIC'?'Choque':(g.forma==='onda'||g.forma==='cone')?'Onda':'Especial'):'Golpe';
    (this.golpeT||(this.golpeT=[-9,-9]))[f.lado]=this.t;this.emit({tipo:'golpe',f,g});
    const ca=Math.cos(ang),sa=Math.sin(ang);
    switch(g.forma){
      case 'si': if(canaliza(g)){f.canal={t:CANAL,tot:CANAL,i};f.vx*=.3;f.vy*=.3;this.emit({tipo:'canal',f,g});break}   // v153 (pedido dele): atributo e cura = parado 2 s; apanhar cancela
        f.trava=.2;this.pend.push({t:g.ef.rebate?.08:.25,fn:()=>{if(f.hp>0&&!f.fora)this.aplicarEu(f,g)}});break;
      case 'proj': f.trava=.2;this.pend.push({t:.08,fn:()=>{const v=369.9*K*VEL_PROJ*1.15*(g.prio?1.8:1)*(g.tornado?.5:1),r=2*(4+2*Math.max(1,g.pw/55))*K*(g.cat==='S'?1:1.9)*(g.tornado?1.8:1);
        // v153: Magical Leaf/Mystical Fire perseguem; Hurricane persegue na chuva e quase não corrige no sol (precisão da série)
        const c=CLIMA_ON(this),hur=g.nome==='Hurricane',hom=g.persegue||hur&&c==='chuva'?7:hur&&c==='sol'?.3:g.tornado?1.2:g.prio?.15:2;
        this.proj.push({id:this.idSeq++,dono:f,g,tipo:g.t,x:f.x+ca*(f.raio+6),y:f.y-f.raio*.6+sa*(f.raio+6),vx:ca*v,vy:sa*v,r,hom,homTudo:hom>=7?1:0,dist:0,max:g.alc,alt:f.alt});this.emit({tipo:'proj',p:this.proj[this.proj.length-1]})}});break;
      case 'raio': f.trava=.2;this.pend.push({t:.1,fn:()=>{const d=hyp(alvo.x-f.x,alvo.y-f.y),a=Math.atan2(alvo.y-f.y,alvo.x-f.x);
        const c=CLIMA_ON(this),tr=g.nome==='Thunder',abre=tr&&c==='sol'?.28:.7;   // v153: Thunder nunca erra na chuva (cai do céu no alvo) e fica difícil no sol, como na série
        const ok=d<=g.alc+alvo.raio&&(tr&&c==='chuva'||Math.abs(angDif(a,ang))<abre&&!this.bloqueio(f.x,f.y,alvo.x,alvo.y));
        if(!ok&&(alvo.esqAte||0)>this.t-.25)this.emit({tipo:'desviou',f:alvo});const fimx=ok?alvo.x:f.x+ca*g.alc,fimy=ok?alvo.y:f.y+sa*g.alc;this.emit({tipo:'raio',f,g,x0:f.x,y0:f.y-f.raio*.6,x1:fimx,y1:fimy-(ok?alvo.z:0)-alvo.raio*.5});this.chao(g,fimx,fimy,f,36);
        if(ok){this.acertar(f,alvo,g,1);this.zona(f,g,alvo.x,alvo.y,alvo)}else{const p=this.bloqueio(f.x,f.y,fimx,fimy);if(p)this.danoPedra(p,g.pw*.6)}}});break;
      case 'feixe': f.trava=g.dur+.1;f.feixe={g,t:0,tick:0,len:0,ang};f.pose='Shoot';f.poseFixa=g.dur+.1;break;
      case 'melee': f.trava=.3;if(g.prio||g.ef&&g.ef.troca)this.escapa(f,.24);f.corpoT={g,t:this.t};{const d=hyp(alvo.x-f.x,alvo.y-f.y),v=Math.min(820*K,Math.max(0,d-f.raio-alvo.raio)*10);f.kx=ca*v;f.ky=sa*v}   // 13/12 avanço maior: corpo a corpo alcança quem está perto
        this.pend.push({t:.11,fn:()=>{const a=Math.atan2(alvo.y-f.y,alvo.x-f.x);if(Math.abs(angDif(a,f.mira))<1.6)f.mira=a;const q=alvo.corpoT;if(q&&this.t-q.t<.3&&!q.usou&&f.corpoT&&!f.corpoT.usou&&hyp(alvo.x-f.x,alvo.y-f.y)<=g.alc+alvo.raio+20){this.trombada(f,alvo,g,q.g);return}
          this.rebateProj(f,g,f.x+Math.cos(f.mira)*f.raio,f.y+Math.sin(f.mira)*f.raio,g.alc+30*K);{const h=alvo.hp;this.areaFrente(f,g,g.alc,1.7);if(alvo.hp<h)this.zona(f,g,alvo.x,alvo.y,null,1)}}});break;   // mira acompanha o alvo no instante do golpe
      case 'dash': this.escapa(f,.32);f.trava=.36;f.dash={g,t:.3,vx:ca*g.alc/.3,vy:sa*g.alc/.3,acertou:false};break;
      case 'onda': f.trava=.3;this.rebateProj(f,g,f.x,f.y,g.alc);this.emit({tipo:'onda',f,g,x:f.x,y:f.y,R:g.alc});this.chao(g,f.x,f.y,f,g.alc||120);this.pend.push({t:.15,fn:()=>{for(const q of this.alvos(f,alvo)){const d=hyp(q.x-f.x,q.y-f.y);
        if(d<=g.alc+q.raio&&(q.z<=8||g.som))this.acertar(f,q,g,1)}for(const p of this.pedras)if(hyp(p.x-f.x,p.y-f.y)<=g.alc)this.danoPedra(p,g.pw*.35)}});break;
      case 'area':{f.trava=.3;const d0=Math.min(hyp(alvo.x-f.x,alvo.y-f.y),g.alc),a0=Math.atan2(alvo.y-f.y,alvo.x-f.x),R=g.raioA;   // v153: cai na região do alvo; Blizzard no granizo segue o alvo (nunca erra, como na série)
        const x=f.x+Math.cos(a0)*d0,y=f.y+Math.sin(a0)*d0,segue=g.nome==='Blizzard'&&CLIMA_ON(this)==='granizo';
        this.emit({tipo:'area',f,g,x,y,R,segue});
        this.pend.push({t:.55,fn:()=>{const cx=segue?alvo.x:x,cy=segue?alvo.y:y;this.chao(g,cx,cy,f,R*.8);for(const q of this.alvos(f,alvo))if(hyp(q.x-cx,q.y-cy)<=R+q.raio*.5&&!q.sub)this.acertar(f,q,g,1);
          for(const p of this.pedras)if(hyp(p.x-cx,p.y-cy)<=R)this.danoPedra(p,g.pw*.35)}})}break;
      case 'pilares':{f.trava=.45;const N=7,ini=f.raio+34*K,passo=(g.alc-ini)/(N-1),cast=this.idSeq++;
        for(let k=0;k<N;k++){const dd=ini+passo*k;this.pend.push({t:.1+.085*k,fn:()=>this.pilar(f,g,f.x+ca*dd,f.y+sa*dd,cast)})}}break;
      case 'prende': f.trava=.35;{const d=hyp(alvo.x-f.x,alvo.y-f.y),v=Math.min(760*K,Math.max(0,d-f.raio-alvo.raio)*9);f.kx=ca*v;f.ky=sa*v}
        this.pend.push({t:.12,fn:()=>{const d=hyp(alvo.x-f.x,alvo.y-f.y),a=Math.atan2(alvo.y-f.y,alvo.x-f.x);this.emit({tipo:'corte',f,g,ang:f.mira});
          if(f.vivo&&alvo.vivo&&!alvo.preso&&d<=g.alc+alvo.raio&&Math.abs(angDif(a,f.mira))<=1.2&&alvo.z<=12&&Math.abs(alvo.alt-f.alt)<=.5){const h0=alvo.hp;this.acertar(f,alvo,g,1);if(alvo.hp<h0&&alvo.vivo)this.prender(f,alvo,g)}}});break;
      case 'barrigada':{const d=Math.min(hyp(alvo.x+alvo.vx*.55-f.x,alvo.y+alvo.vy*.55-f.y),g.alc),a=Math.atan2(alvo.y+alvo.vy*.55-f.y,alvo.x+alvo.vx*.55-f.x);
        f.trava=.8;{const Lm=this.mapa.limite,rr=Math.min(f.raio,30*K);f.salto={g,t:0,tot:1.0,x0:f.x,y0:f.y,x1:clamp(f.x+Math.cos(a)*d,Lm.x0+rr,Lm.x1-rr),y1:clamp(f.y+Math.sin(a)*d,Lm.y0+rr*.6,Lm.y1-4),alt:150*K}}this.emit({tipo:'saltoGolpe',f})}break;
      case 'cavar':{const ag=g.nome==='Dive';f.trava=4;f.cava={g,fase:0,t:0,rT:0,agua:ag};this.emit({tipo:'cavaEntra',f,x:f.x,y:f.y,agua:ag})}break;
      case 'sombra': f.trava=4;f.cava={g,modo:'sombra',fase:0,t:0,ox:f.x,oy:f.y};f.vx=f.vy=0;this.emit({tipo:'sombraSome',f,x:f.x,y:f.y});break;
      case 'rola': f.trava=4;f.cava={g,modo:'rola',fase:0,t:0,n:0,gap:0,ang};f.vx=f.vy=0;this.emit({tipo:'rolaComeca',f,x:f.x,y:f.y});break;
      case 'furia': f.trava=.3;f.furia={g,n:0,esp:0};break;
      case 'chute':{const d=Math.min(hyp(alvo.x+alvo.vx*.3-f.x,alvo.y+alvo.vy*.3-f.y),g.alc),a=Math.atan2(alvo.y+alvo.vy*.3-f.y,alvo.x+alvo.vx*.3-f.x);
        f.trava=.8;{const Lm=this.mapa.limite,rr=Math.min(f.raio,30*K);f.salto={g,chute:1,t:0,tot:.8,x0:f.x,y0:f.y,x1:clamp(f.x+Math.cos(a)*d,Lm.x0+rr,Lm.x1-rr),y1:clamp(f.y+Math.sin(a)*d,Lm.y0+rr*.6,Lm.y1-4),alt:110*K}}this.emit({tipo:'saltoGolpe',f,chute:1})}break;
      case 'voo': f.trava=4;f.cava={g,modo:'voo',fase:0,t:0};f.vx=f.vy=0;f.voo=0;f.salto=null;this.emit({tipo:'vooSobe',f,x:f.x,y:f.y});break;
      case 'cone': f.trava=.2;this.rebateProj(f,g,f.x+ca*g.alc*.5,f.y+sa*g.alc*.5,g.alc*.55);this.emit({tipo:'cone',f,g,ang,R:g.alc});this.chao(g,f.x+Math.cos(ang)*(g.alc||120)*.6,f.y+Math.sin(ang)*(g.alc||120)*.6,f,(g.alc||120)*.45);for(const al of this.alvos(f,alvo)){const alvo=al,d=hyp(alvo.x-f.x,alvo.y-f.y),a=Math.atan2(alvo.y-f.y,alvo.x-f.x);
        this.pend.push({t:d/(g.alc*2.4)+.05,fn:()=>{const d2=hyp(alvo.x-f.x,alvo.y-f.y),a2=Math.atan2(alvo.y-f.y,alvo.x-f.x);
          if(d2<=g.alc+alvo.raio&&Math.abs(angDif(a2,ang))<=.95&&!alvo.alto&&!this.bloqueio(f.x,f.y,alvo.x,alvo.y))this.acertar(f,alvo,g,1)}})}break;
    }}
  // pilar de pedra que nasce do chão: acerta e joga para o alto quem está em cima; fica como pedra alta por 6 s e depois desmorona
  pilar(f,g,x,y,cast){if(!f.vivo)return;const R=33*K,Lm=this.mapa.limite,alvo=this.alvos(f,this.outro(f)).find(q=>q.vivo&&hyp(q.x-x,(q.y-y)*1.2)<R+q.raio*.55)||this.outro(f);   // v148: pilar maior
    if(x<Lm.x0+R||x>Lm.x1-R||y<Lm.y0+R||y>Lm.y1-8)return;
    this.emit({tipo:'pilar',x,y,r:R,t:g.t});
    if(alvo.vivo&&alvo.ultPilar!==cast&&hyp(alvo.x-x,(alvo.y-y)*1.2)<R+alvo.raio*.55&&alvo.z<=24){alvo.ultPilar=cast;const h0=alvo.hp;this.acertar(f,alvo,g,1);
      if(alvo.hp<h0&&alvo.vivo&&alvo.mob!=='pesado'){alvo.vz=Math.max(alvo.vz,Math.sqrt(2*GRAV*70*K));alvo.z=Math.max(alvo.z,1);alvo.arremesso=true;alvo.arrVoa=false;alvo.caido=Math.max(alvo.caido,.5)}}
    for(const p of this.pedras)if(p.estado<2&&hyp(p.x-x,p.y-y)<p.r+R*.6)this.danoPedra(p,g.pw*.6);
    const ocupado=this.f.some(q=>q&&q.vivo&&q!==alvo&&hyp(q.x-x,(q.y-y)*1.3)<R+q.raio*.5)||this.pedras.some(p=>p.estado<2&&hyp(p.x-x,p.y-y)<p.r+R*.7)||(this.mapa.lava&&emLava(this.mapa,x,y,this.pocas));
    if(!ocupado&&this.pedras.filter(p=>p.pilar&&p.estado<2).length<14){const q={x,y,r:R/K*1.0,id:this.pedras.length,alto:true,hpMax:110,hp:110,estado:0,pilar:true,nasce:this.t,dura:6,tipo:g.t};
      this.pedras.push(q);for(const o of this.f)if(o&&o.z<=.5&&hyp(o.x-q.x,o.y-q.y)<q.r+o.raio)this.desencalhar(o)}}
  // prender (Wrap/Bind): os dois ficam parados; quem está preso perde 3,5% da vida a cada 0,5 s; apertar teclas solta mais cedo
  prender(f,alvo,g){if(alvo.gmax){this.acertar(f,alvo,g,1);return}alvo.preso={por:f,t:2,tick:0};f.prendendo=alvo;f.trava=2.05;alvo.preparo=null;alvo.feixe=null;alvo.dash=null;alvo.kx=alvo.ky=0;f.kx=f.ky=0;
    this.emit({tipo:'prende',f,alvo})}
  soltar(alvo){const p=alvo.preso;if(!p)return;alvo.preso=null;alvo.iframes=Math.max(alvo.iframes,.45);alvo.trava=Math.min(alvo.trava,.1);
    if(p.por){p.por.prendendo=null;p.por.trava=Math.min(p.por.trava,.25)}this.emit({tipo:'solta',f:alvo,por:p.por})}
  // barrigada: quem pula cai com tudo; onda de choque derruba em volta e quebra pedra
  pancada(f,g){const R=112*K;this.emit({tipo:'barrigada',f,x:f.x,y:f.y,R});this.hitstop=Math.max(this.hitstop,.08);
    for(const alvo of this.alvos(f,this.outro(f)))if(alvo.vivo&&alvo.z<=14&&hyp(alvo.x-f.x,(alvo.y-f.y)/.62)<=R+alvo.raio*.4){const em=hyp(alvo.x-f.x,alvo.y-f.y)<f.raio+alvo.raio;this.acertar(f,alvo,g,em?1.2:1);alvo.caido=Math.max(alvo.caido,.55)}
    for(const p of this.pedras)if(p.estado<2&&hyp(p.x-f.x,(p.y-f.y)/.62)<=R)this.danoPedra(p,g.pw*.7)}
  // v116 High Jump Kick / Jump Kick: acerta quem está no ponto do pouso; errou, passa direto e cai (perde vida, como no jogo)
  chutePousa(f,g){const o=this.outro(f),d=hyp(o.x-f.x,o.y-f.y);f.pose='Golpe';f.poseT=0;f.poseFixa=.35;
    if(o.vivo&&!o.fora&&o.z<=24*K&&!o.alto&&d<=f.raio+o.raio+34*K&&!(o.iframes>0)){const a=Math.atan2(o.y-f.y,o.x-f.x)||0;this.emit({tipo:'chuteAcerta',f,x:o.x,y:o.y});const h0=o.hp;this.acertar(f,o,g,1);
      if(o.hp<h0&&o.vivo&&o.mob!=='pesado'){o.kx+=Math.cos(a)*520*K;o.ky+=Math.sin(a)*520*K;o.caido=Math.max(o.caido,.4)}return}
    f.trava=.9;f.caido=Math.max(f.caido,.8);if(f.hab!=='MAGICGUARD'){const v=Math.max(1,Math.round(f.st.hp*(g.nome==='High Jump Kick'?.18:.12)));f.hp-=v;this.emit({tipo:'chuteFalha',f,x:f.x,y:f.y,v});
      this.emit({tipo:'acerto',f:null,alvo:f,dano:v,ef:1,x:f.x,y:f.y-f.raio*.7,evento:1});if(f.hp<=0){o.kos++;this.nocaute(f,o)}}else this.emit({tipo:'chuteFalha',f,x:f.x,y:f.y,v:0})}
  // v117 Rollout e afins: vira bola, rola atrás do rival (vira devagar), até 4 batidas cada vez mais fortes
  passoRola(f,c,o,dt){c.t+=dt;f.trava=Math.max(f.trava,.1);c.gap-=dt;const Lm=this.mapa.limite;   // v117 vira uma bola: acelera, faz curva, quebra pedra e volta para mais (4 batidas; dano por uso igual ao da v116)
    const alvoA=Math.atan2(o.y-f.y,o.x-f.x),dif=angDif(alvoA,c.ang),giro=2.4*dt;c.ang+=clamp(dif,-giro,giro);const v=(300+70*Math.min(c.t,1.6)+30*c.n)*K*dt;
    const nx=f.x+Math.cos(c.ang)*v,ny=f.y+Math.sin(c.ang)*v;if(nx<Lm.x0+f.raio||nx>Lm.x1-f.raio){c.ang=Math.PI-c.ang;this.emit({tipo:'rolaBate',f,x:f.x,y:f.y,parede:1})}if(ny<Lm.y0+f.raio*.6||ny>Lm.y1-4){c.ang=-c.ang;this.emit({tipo:'rolaBate',f,x:f.x,y:f.y,parede:1})}
    this.andando=true;this.mover(f,Math.cos(c.ang)*v,Math.sin(c.ang)*v);this.andando=false;f.dir=dirDe(Math.cos(c.ang),Math.sin(c.ang));
    const pb=this.bateu;if(pb&&pb.estado<2){this.danoPedra(pb,c.g.pw*.8);const a=Math.atan2(f.y-pb.y,f.x-pb.x);c.ang=2*a-c.ang+Math.PI;this.emit({tipo:'rolaBate',f,x:f.x,y:f.y,pedra:1});if(!this.livre(f,f.x,f.y,0))this.desencalhar(f)}
    if(c.gap<=0&&o.vivo&&!o.fora&&!o.alto&&o.z<=14&&hyp(o.x-f.x,o.y-f.y)<=f.raio*1.15+o.raio+6*K){const esc=[.55,.75,.85,.9][c.n]||.9,h0=o.hp;c.n++;c.gap=.45;this.emit({tipo:'rolaBate',f,x:o.x,y:o.y,n:c.n});this.acertar(f,o,c.g,esc);
      if(o.hp<h0&&o.vivo&&o.mob!=='pesado'){o.kx+=Math.cos(c.ang)*380*K;o.ky+=Math.sin(c.ang)*380*K}c.ang+=Math.PI*.85}
    if(c.n>=4||c.t>=4||f.caido>0){f.cava=null;f.trava=.35;f.pose='Idle';this.emit({tipo:'rolaFim',f,x:f.x,y:f.y});if(!this.livre(f,f.x,f.y,0))this.desencalhar(f)}}
  // v116 Phantom Force / Shadow Force: some na sombra, fica intocável e reaparece atrás do rival (fura Protect)
  passoSombra(f,c,o,dt){c.t+=dt;f.trava=Math.max(f.trava,.1);if(!(c.fase===2&&c.t>.12))this.escapa(f,.1);const Lm=this.mapa.limite;
    const atras=()=>{let ax=o.x-c.ox,ay=o.y-c.oy,n=hyp(ax,ay);if(n<1){ax=1;ay=0;n=1}const dd=f.raio+o.raio+14*K;return{x:clamp(o.x+ax/n*dd,Lm.x0+20,Lm.x1-20),y:clamp(o.y+ay/n*dd*.7,Lm.y0+20,Lm.y1-8)}};
    if(c.fase===0){if(c.t>=.35){c.fase=1;c.t=0;f.sub=false}}
    else if(c.fase===1){const p=atras();c.dx=p.x;c.dy=p.y;if(c.t>=.6){c.fase=2;c.t=0;f.x=p.x;f.y=p.y;f.dir=dirDe(o.x-f.x,o.y-f.y);if(!this.livre(f,f.x,f.y,0))this.desencalhar(f);this.emit({tipo:'sombraVolta',f,x:f.x,y:f.y})}}
    else if(c.t>=.16){f.cava=null;f.trava=.35;f.pose='Golpe';f.poseT=0;f.poseFixa=.35;{const L0=hyp(o.x-f.x,o.y-f.y),q=Math.max(0,Math.min(64*K,L0-f.raio-o.raio));if(q>0&&L0>0){const nx=clamp(f.x+(o.x-f.x)/L0*q,Lm.x0+20,Lm.x1-20),ny=clamp(f.y+(o.y-f.y)/L0*q,Lm.y0+20,Lm.y1-8);if(this.livre(f,nx,ny,0)){f.x=nx;f.y=ny}}}const d=hyp(o.x-f.x,o.y-f.y);this.emit({tipo:'corte',f,g:c.g,ang:Math.atan2(o.y-f.y,o.x-f.x)});
      if(o.vivo&&!o.fora&&!o.alto&&o.z<=20&&d<=f.raio+o.raio+52*K){o.protegido=0;const h0=o.hp;this.acertar(f,o,c.g,1);if(o.hp<h0&&o.vivo&&o.mob!=='pesado'){const a=Math.atan2(o.y-f.y,o.x-f.x);o.kx+=Math.cos(a)*380*K;o.ky+=Math.sin(a)*380*K}}}}
  // v116 Outrage / Thrash / Petal Dance: três investidas seguidas e depois fica confuso de cansaço
  passoFuria(f,dt){const u=f.furia;f.trava=Math.max(f.trava,.1);if(f.dash)return;u.esp-=dt;if(u.esp>0)return;const o=this.outro(f);
    if(u.n>=3||!o.vivo||o.fora){f.furia=null;f.trava=.3;if(f.vivo&&!(f.conf>0)&&!HB.semConf(this,f,null)){f.conf=3;this.emit({tipo:'confuso',f})}return}
    const a=Math.atan2(o.y-f.y,o.x-f.x),dist=Math.min(u.g.alc,Math.max(60*K,hyp(o.x-f.x,o.y-f.y)+20*K));u.n++;u.esp=.16;f.mira=a;f.dir=dirDe(Math.cos(a),Math.sin(a));f.pose='Avanco';f.poseT=0;f.poseFixa=.25;
    this.escapa(f,.2);f.dash={g:u.g,t:.2,vx:Math.cos(a)*dist/.2,vy:Math.sin(a)*dist/.2,acertou:false,esc:.42};this.emit({tipo:'furiaInveste',f,n:u.n})}
  // v186: dois golpes de corpo na mesma hora se chocam e os dois voltam
  trombada(A,B,ga,gb){const a=Math.atan2(B.y-A.y,B.x-A.x),fa=this.forca(ga,A,gb),fb=this.forca(gb,B,ga),ka=300*K*(fb/(fa+fb)*2),kb=300*K*(fa/(fa+fb)*2);
    this.choque((A.x+B.x)/2,(A.y+B.y)/2-(A.raio+B.raio)*.3,ga,gb,true,{corpo:true});if(A.corpoT)A.corpoT.usou=1;if(B.corpoT)B.corpoT.usou=1;A.dash=null;B.dash=null;
    A.kx=-Math.cos(a)*ka;A.ky=-Math.sin(a)*ka;B.kx=Math.cos(a)*kb;B.ky=Math.sin(a)*kb;A.caido=Math.max(A.caido,.25);B.caido=Math.max(B.caido,.25)}
  // v186: golpe de corpo, onda ou sopro acerta o projétil que vem vindo: derruba, ou perde para ele se for bem mais fraco
  rebateProj(f,g,x,y,R){let n=0;for(const p of this.proj){if(p.morto||p.dono.lado===f.lado||p.g.cat==='S'||hyp(p.x-x,p.y+f.raio*.6-y)>R+p.r)continue;const a=this.forca(g,f,p.g),b=this.forca(p.g,p.dono,g)*(p.fr||1);
      if(a>=b*.6){p.morto=true;n++;this.choque(p.x,p.y,g,p.g,a>90,{res:a>b*1.25?'passa':'anula',gv:g.nome,lado:f.lado})}else{p.fr=(p.fr||1)*(1-a/b*.7);this.choque(p.x,p.y,g,p.g,false,{res:'passa',gv:p.g.nome,lado:p.dono.lado})}}return n}
  // zona do impacto: quem está dentro leva 75% do golpe; 'fora' já foi atingido em cheio; so=1 só desenha
  zona(f,g,x,y,fora,so,pid){if(!g.raioE)return;const R=g.raioE;this.emit({tipo:'zona',f,g,x,y,R});if(so)return;
    for(const q of this.alvos(f,this.outro(f)))if(q!==fora&&q.vivo&&!q.fora&&!q.alto&&!(q.iframes>0)&&hyp(q.x-x,(q.y-y)/ZY)<=R+q.raio*.5){if(pid)this._pid=pid;this.acertar(f,q,g,.75);if(pid)this._pid=null}}
  areaFrente(f,g,alc,arco){this.emit({tipo:'corte',f,g,ang:f.mira});
    for(const alvo of this.alvos(f,this.outro(f))){const d=hyp(alvo.x-f.x,alvo.y-f.y),a=Math.atan2(alvo.y-f.y,alvo.x-f.x);if(d<=alc+alvo.raio&&(d<alvo.raio+f.raio||Math.abs(angDif(a,f.mira))<=arco)&&Math.abs(alvo.alt-f.alt)<=.5&&!alvo.alto)this.acertar(f,alvo,g,1);else if((alvo.esqAte||0)>this.t-.2&&d<alc+alvo.raio+170*K)this.emit({tipo:'desviou',f:alvo})}
    for(const p of this.pedras){if(p.estado===2)continue;const dp=hyp(p.x-f.x,p.y-f.y);if(dp<=alc+p.r&&Math.abs(angDif(Math.atan2(p.y-f.y,p.x-f.x),f.mira))<=1.1)this.danoPedra(p,g.pw*.5)}}
  cortaCanal(f){const c=f.canal;if(!c)return;f.canal=null;const g=f.golpes[c.i];if(g&&f.cd[c.i]>g.rec*.5){f.cd[c.i]=g.rec*.5}this.emit({tipo:'interrompe',f})}
  aplicarEu(f,g){const ef=g.ef;let e=ef.eu||{};if(g.nome==='Growth'&&CLIMA_ON(this)==='sol')e={ATK:2,SPA:2};   // v153: Growth dobra no sol (série)
    // v103: cura (Recover, Roost, Rest…), escudo curto (Protect e afins: 1 s, no máximo a cada 4 s) e custo de vida (Belly Drum)
    if(ef.rebate){f.rebate={k:ef.rebate,ate:this.t+1.3,v:0};return}if(ef.transf){this.transformar(f);return}
    if(ef.prot){if(this.t-(f._protT??-99)>=2){f.protegido=this.t+1;f._protT=this.t;f._protNome=g.nome;this.emit({tipo:'buff',f,g,b:{nome:g.nome,t:1,tipo:g.t}})}return}
    if(ef.cur&&f.hp<f.st.hp){const v=Math.max(1,Math.round(f.st.hp*ef.cur));f.hp=Math.min(f.st.hp,f.hp+v);this.emit({tipo:'dreno',f,v})}
    if(ef.dorme){f.cond=null;this.condicao(f,'slp',f)}
    if(ef.custo)f.hp=Math.max(1,f.hp-Math.round(f.st.hp*ef.custo));
    if(ef.troca)this.voltaGolpe(f,this.outro(f));
    if(!Object.keys(e).length)return;
    // v153 (pedido dele: golpes de atributo inúteis): o reforço vale para todos os golpes enquanto dura (antes eram 1 a 3 acertos);
    // +1 = x1.3, +2 = x1.6; 10 s (+2: 12 s; três ou mais estágios: 14 s); Speed também acelera a recarga
    const pos=Object.values(e).reduce((s,v)=>s+Math.max(0,v),0),dois=Object.values(e).some(v=>v>=2);
    const b={nome:g.nome,t:pos>=3?19:dois?16:13,tipo:g.t},st=(v,a,c)=>v>=2?c:a;
    if(e.ATK)b.atkK=e.ATK>0?st(e.ATK,1.3,1.6):.8;
    if(e.SPA)b.spaK=e.SPA>0?st(e.SPA,1.3,1.6):.8;
    if(e.DEF)b.recebeP=e.DEF>0?st(e.DEF,.75,.6):1.2;
    if(e.SPD)b.recebeE=e.SPD>0?st(e.SPD,.75,.6):1.2;
    if(e.SPE)if(e.SPE>0){b.vel=st(e.SPE,1.3,1.6);b.recK=st(e.SPE,1.15,1.3)}else b.vel=.8;
    f.buffs=f.buffs.filter(x=>x.nome!==g.nome);f.buffs.push(b);this.capBuffs(f);
    this.emit({tipo:'buff',f,g,b,ch:e})}   // v155: ch = mudança aplicada (aviso ATTACK ROSE!)
  // v133 (revisão dos golpes de suporte, 14/12): escudos que castigam quem encosta, como no jogo
  // v153: escudo que bloqueia de verdade devolve metade da recarga (uma vez por uso)
  escudoDevolve(a){if(a._protRef===a._protT)return;a._protRef=a._protT;const i=a.golpes.findIndex(x=>x.nome===a._protNome);if(i>=0&&a.cd[i]>0)a.cd[i]*=.5}
  escudoPune(alvo,f,g){const n=alvo._protNome;if(!n||!HB.contato(g)||!f.vivo||f.hp<=0)return;
    if(n==='Spiky Shield'){if(HB.semDanoIndireto(f))return;const v=Math.max(1,Math.round(f.st.hp*.125));f.hp=Math.max(1,f.hp-v);this.emit({tipo:'recuo',f,v})}
    else if(n==='Baneful Bunker')this.condicao(f,'psn',alvo);
    else if(n==="King’s Shield"||n==="King's Shield")this.mudaStat(f,{ATK:-1},n+'↓');
    else if(n==='Silk Trap')this.mudaStat(f,{SPE:-1},n+'↓');
    else if(n==='Obstruct')this.mudaStat(f,{DEF:-2},n+'↓')}
  capBuffs(f){const meus=f.buffs.filter(b=>!b.debuff),ruins=f.buffs.filter(b=>b.debuff);if(meus.length>3)f.buffs.splice(f.buffs.indexOf(meus[0]),1);if(ruins.length>2)f.buffs.splice(f.buffs.indexOf(ruins[0]),1)}
  // 13/12 atributo que sobe/desce por efeito secundário (ex.: Psychic baixa SP. DEF, Leaf Storm baixa o SP. ATK de quem usa), por 6 s
  mudaStat(alvo,ch,nome){if(!alvo.vivo)return;ch=HB.ajustaStat(this,alvo,ch,nome);if(!ch)return;const b={nome,t:6,tipo:'NORMAL'};let neg=true;
    for(const [k,v] of Object.entries(ch)){if(!v)continue;if(v>0)neg=false;const n=Math.min(2,Math.abs(v)),up=v>0;
      if(k==='ATK')b.atkK=(b.atkK||1)*(up?(n>1?1.5:1.25):(n>1?.67:.8));else if(k==='SPA')b.spaK=(b.spaK||1)*(up?(n>1?1.5:1.25):(n>1?.67:.8));
      else if(k==='DEF')b.recebeP=(b.recebeP||1)*(up?(n>1?.65:.8):(n>1?1.4:1.2));else if(k==='SPD')b.recebeE=(b.recebeE||1)*(up?(n>1?.65:.8):(n>1?1.4:1.2));
      else if(k==='SPE'){b.vel=(b.vel||1)*(up?(n>1?1.6:1.3):(n>1?.6:.78));if(up)b.recK=(b.recK||1)*(n>1?1.3:1.15)}}
    if(neg)b.debuff=1;alvo.buffs=alvo.buffs.filter(x=>x.nome!==nome);alvo.buffs.push(b);this.capBuffs(alvo);this.emit({tipo:'stat',f:alvo,ch});HB.statMudou(this,alvo,ch,nome)}
  condicao(alvo,c,fonte){if(alvo.cond||!alvo.vivo)return;
    const imune={brn:'FIRE',par:'ELECTRIC',psn:['POISON','STEEL'],frz:'ICE'}[c];if(imune&&[].concat(imune).some(t=>alvo.tipos.includes(t))&&!(c==='psn'&&HB.furaTipoVeneno(fonte)))return;
    if(c==='slp'&&alvo.acordadoImune>0)return;
    if(HB.bloqueiaCond(this,alvo,c,fonte))return;
    if(alvo.item==='lum'&&!alvo.itemGasto){alvo.itemGasto=true;this.emit({tipo:'item',f:alvo,nome:ITEM_NOME.lum});return}
    alvo.cond=c;alvo.tox=0;alvo.condT={slp:2.5,par:8,psn:10,brn:8,frz:1.5}[c];alvo.condTick=0;this.emit({tipo:'cond',f:alvo,c});HB.condPegou(this,alvo,c,fonte)}

  // ---------- dano ----------
  // v106: golpe que toca o chão em (x,y): a arena reage (fogo queima mato, elétrico na água, gelo congela)
  chao(g,x,y,por,R=40){if(this.mapa.aoGolpe&&g&&g.t)try{this.mapa.aoGolpe(this,g,x,y,por,R)}catch(e){console.error('aoGolpe',e)}
    if(g&&g.t==='ELECTRIC'&&this.mapa.agua&&this.t>(this._raT||0)&&emAgua(this.mapa,x,y)){this._raT=this.t+.35;this.emit({tipo:'raioAgua',x,y})}
    if(g&&g.t&&g.cat!=='S')this.marcaSolo(g,x,y,por,R)}
  // v130 (pedido dele 14/12, vídeo Slowbro x Nidoking): golpe deixa marca no chão que muda a luta e some sozinha.
  // Gelo escorrega (Gelo não), poça atrasa (Água acelera) e conduz choque, fogo derrete gelo e seca poça, golpe de Pedra larga entulho que vira obstáculo.
  marcaSolo(g,x,y,por,R){if(!(g.pw>=50))return;const t=g.t,Lm=this.mapa.limite;
    const ok=(px,py)=>px>Lm.x0+24&&px<Lm.x1-24&&py>Lm.y0+24&&py<Lm.y1-14&&altura(this.mapa,px,py)>=0&&!(this.mapa.agua&&emAgua(this.mapa,px,py))&&!(this.mapa.lava&&emLava(this.mapa,px,py,this.pocas));
    if(!ok(x,y))return;
    const aqui=this.solo.filter(s=>hyp(s.x-x,(s.y-y)*1.43)<s.r+R*.5);
    if(t==='FIRE'){for(const s of aqui){if(s.k==='gelo'){s.k='agua';s.t=this.t+SOLO_DUR.agua;this.emit({tipo:'solo',ev:'derrete',x:s.x,y:s.y})}
        else if(s.t>this.t+.5){s.t=this.t+.5;this.emit({tipo:'solo',ev:'seca',x:s.x,y:s.y})}}return}
    if(t==='ELECTRIC'){for(const s of aqui){if(s.k!=='agua'||this.t<(s.choque||0))continue;s.choque=this.t+1.2;this.emit({tipo:'solo',ev:'choque',x:s.x,y:s.y,r:s.r});
        for(const f of this.f)if(f&&f.vivo&&f.soloId===s.id&&!f.tipos.includes('GROUND')){ferir(this,f,f.tipos.includes('WATER')?.07:.05,por);if(!f.cond&&this.rnd()<.25)this.condicao(f,'par',por)}}return}
    if(t==='ICE'||t==='WATER'){const k=t==='ICE'?'gelo':'agua',dur=SOLO_DUR[k],r=Math.round(Math.min(SOLO_RMAX,Math.max(40,R*.8))*(g.pw>=90?1.12:1));
      if(k==='gelo')for(const s of aqui)if(s.k==='agua'){s.k='gelo';s.t=this.t+dur;s.r=Math.min(SOLO_RMAX,Math.round(s.r*1.08));this.emit({tipo:'solo',ev:'congela',x:s.x,y:s.y})}
      const m=this.solo.find(s=>s.k===k&&hyp(s.x-x,(s.y-y)*1.43)<s.r*.75);
      if(m){m.t=Math.max(m.t,this.t+dur);m.r=Math.min(SOLO_RMAX,Math.round(Math.max(m.r,r)*1.04));return}
      if(this.solo.length>=SOLO_MAX){let v=0;this.solo.forEach((s,i)=>{if(s.t<this.solo[v].t)v=i});this.solo.splice(v,1)}
      this.solo.push({id:this.idSeq++,k,x:Math.round(x),y:Math.round(y),r,t:this.t+dur,n:this.t});this.emit({tipo:'solo',ev:'nasce',k,x,y});return}
    if(t==='ROCK'&&g.forma!=='pilares'&&g.pw>=60&&this.t-(this._entT||0)>.6){this._entT=this.t;
      const vivas=this.pedras.filter(p=>p.entulho&&p.estado<2);if(vivas.length>=ENTULHO_MAX){vivas[0].estado=2;this.emit({tipo:'pedraQuebra',x:vivas[0].x,y:vivas[0].y})}
      for(let n=0;n<10;n++){const a=this.rnd()*6.283,d=(n?30:0)+this.rnd()*40,px=x+Math.cos(a)*d,py=y+Math.sin(a)*d*.75,rr=18+Math.round(this.rnd()*6);
        if(!ok(px,py)||this.pedras.some(p=>p.estado<2&&hyp(p.x-px,p.y-py)<p.r+rr+14)||this.f.some(f=>f&&f.vivo&&hyp(f.x-px,f.y-py)<f.raio+rr+6))continue;
        this.pedras.push({x:Math.round(px),y:Math.round(py),r:rr,id:this.pedras.length,alto:false,hpMax:40,hp:40,estado:0,nova:true,entulho:true});this.emit({tipo:'entulho',x:px,y:py,r:rr});break}}}
  passoSolo(){if(this.solo.length)this.solo=this.solo.filter(s=>s.t>this.t);
    for(const f of this.f){if(!f)continue;let q=null;if(this.solo.length&&f.vivo&&!f.fora&&f.z<=2&&!f.sub&&f.mob!=='voa')for(const s of this.solo)if(hyp(f.x-s.x,(f.y-s.y)*1.43)<s.r*.9){q=s;if(s.k==='gelo')break}
      f.solo=q?q.k:null;f.soloId=q?q.id:0}}
  acertar(f,alvo,g,escala){if(!alvo.vivo)return;
    // v153 (pedido dele): golpe de vários acertos (Dragon Darts 2, Bullet Seed 3…): o dano se divide; os seguintes só saem se o primeiro pegou
    if(g&&g.hits>1&&!this._mh&&g.cat!=='S'){const n=g.hits,h0=alvo.hp,um=k=>{this._mh=1;this._mhK=k<n-1?.35:1;try{this.acertar(f,alvo,g,escala/n)}finally{this._mh=0;this._mhK=0}};
      um(0);if(alvo.hp<h0&&alvo.vivo)for(let k=1;k<n;k++)this.pend.push({t:.14*k,fn:()=>{if(!alvo.vivo||!f.vivo||alvo.hp<=0||this.t<(alvo.esqAte||0))return;const fr=alvo.iframes;alvo.iframes=0;um(k);alvo.iframes=Math.max(alvo.iframes,fr)}});
      return}
    if(g&&g.cat!=='S')this.chao(g,alvo.x,alvo.y,f,30);if(alvo.iframes>0){if(this.t<(alvo.esqAte||0))this.emit({tipo:'desviou',f:alvo});return}
    if(alvo.protegido>this.t&&g&&g.nome==='Hyperspace Hole')alvo.protegido=0;   // v154: como na série, Hyperspace Hole atravessa e desfaz o escudo
    if(alvo.protegido>this.t&&!(g&&g.cat==='S'&&SO_DANO.has(alvo._protNome))){const fe=HB.furaEscudo(f,g);if(!fe){this.emit({tipo:'desviou',f:alvo,bloq:1});this.escudoPune(alvo,f,g);this.escudoDevolve(alvo);return}escala*=fe}
    const TG=HB.tipoGolpe(this,f,g),tg=TG.t;if(HB.imune(this,f,alvo,g,tg))return;   // 13/12 habilidades: Levitate, Water Absorb, Flash Fire…   // v103: Protect/Detect e afins (escudo curto)
    if(g.cat==='S'){const e=g.ef,c=Object.keys(e).find(k=>['slp','par','brn','psn','frz'].includes(k));if(c){const tinha=alvo.cond;this.condicao(alvo,c,f);if(g.nome==='Toxic'&&!tinha&&alvo.cond==='psn'){alvo.tox=1;alvo.condT=14}}
      if(e.cnf&&alvo.hp>0&&!(alvo.conf>0)&&!HB.semConf(this,alvo,f)){alvo.conf=5;this.emit({tipo:'confuso',f:alvo})}   // v103: golpes de status que confundem ou baixam atributo
      if(e.ele&&alvo.hp>0)this.mudaStat(alvo,e.ele,g.nome+'↓');return}
    const ef=HB.efetiv(this,f,alvo,g,tg,efetividade(tg,alvo.tipos));if(ef===0){this.emit({tipo:'imune',f:alvo,g});return}
    const fis=g.nome==='Tera Blast'&&f.tera?f.st.atk>f.st.spa:g.cat==='P';let A=fis?f.st.atk:f.st.spa,D=fis?alvo.st.def:alvo.st.spd;
    let base=Math.floor(Math.floor(Math.floor(2*50/5+2)*g.pw*A/Math.max(D,1))/50)+2;
    const crit=g.forma!=='feixe'&&this.rnd()<HB.chanceCrit(this,f,alvo,g.crit?1/8:1/24);
    const nat=f.tera&&natT(f).includes(tg),stab=f.tipos.includes(tg)||nat;let m=(f.tera===tg&&nat?2:stab?1.5:1)*ef*(crit?1.5:1)*(.85+this.rnd()*.15);
    if(f.alt>=1&&alvo.alt<1)m*=1.3;if(this.mapa.multDano)m*=this.mapa.multDano(this,f,alvo,g,tg)||1;   /* v135: arena muda o dano (Crystal Cave: Pedra/Terra) */
    m*=TG.m*HB.multAtq(this,f,alvo,g,tg,ef,fis,crit,stab)*HB.multDef(this,f,alvo,g,tg,ef,fis);   // habilidades e clima
    if(f.gmax)m*=GMAX_DANO;
    m*=fis?f.mult('atkK'):f.mult('spaK');   // ATK/SP. ATK: golpes de atributo (v153) e efeito secundário
    if(fis&&f.cond==='brn'&&!HB.ignoraFolego(f))m*=.65;
    for(const b of alvo.buffs){if(fis&&b.recebeP)m*=b.recebeP;if(!fis&&b.recebeE)m*=b.recebeE;if(b.recebeMais)m*=b.recebeMais}
    if(alvo.cond==='slp')m*=1.25;
    // itens (12/12): de quem bate e de quem leva
    {const it=f.item;if(it==='lifeorb')m*=1.3;else if(it==='choiceband'&&fis||it==='choicespecs'&&!fis)m*=1.4;else if(it==='expertbelt'&&ef>1)m*=1.2;else if(it&&ITEM_TIPO[it]===tg)m*=1.2;
     const iv=alvo.item;if(iv==='assaultvest'&&!fis||iv==='eviolite'&&ESPECIES[alvo.dex].evo)m*=.67}
    const fator=.34*Math.sqrt(Math.max(g.pw,30)/45)*PODER_FORMA[g.forma];
    let dano=Math.max(1,Math.round(base*m*fator*DANO_K*escala));
    {const mx=alvo.st.hp,r0=dano/mx;if(r0>.22)dano=Math.round(mx*(.22+(r0-.22)*.55)); // acima de 22% da vida o excesso pesa só metade
      dano=Math.min(dano,Math.round(mx*(crit?TETO_CRIT:TETO_DANO)))}
    dano=Math.min(dano,alvo.hp);dano=HB.danoFinal(this,f,alvo,dano);const hpAntes=alvo.hp;
    if(dano>=alvo.hp&&alvo.item==='focussash'&&!alvo.itemGasto&&alvo.hp>1){alvo.itemGasto=true;dano=alvo.hp-1;this.emit({tipo:'item',f:alvo,nome:ITEM_NOME.focussash})}
    if(f.item==='lifeorb'&&dano>0&&f.hp>1&&!HB.semDanoIndireto(f))f.hp=Math.max(1,f.hp-Math.max(1,Math.round(dano*.2)));
    if(alvo.item==='rockyhelmet'&&HB.contato(g)&&f.hp>1&&!HB.semDanoIndireto(f))f.hp=Math.max(1,f.hp-Math.round(f.st.hp*.06));
    alvo.hp-=dano;f.danoFeito+=dano;if(alvo.canal&&!alvo.canal.carga&&dano>0)this.cortaCanal(alvo);if(alvo.hp<=0&&!alvo.koPor)alvo.koPor=f.nome;
    if(dano>0){const q=dano/alvo.st.hp;this.ganhaEnergia(f.lado,q*42);this.ganhaEnergia(alvo.lado,q*24)}   // bater enche mais que apanhar; cheia em ~25 s de troca de golpes (medido 13/12)
    const r=dano/alvo.st.hp,forte=r>=.15||(crit&&g.pw>=50);
    // empurrão, travamento, invulnerabilidade
    let forca=Math.min(.55+g.pw/70,2.4)*(ef>1?1.3:1)*(crit?1.25:1);const a=Math.atan2(alvo.y-f.y,alvo.x-f.x);
    const kk=230*forca*.68*K*clamp(.6+2.2*r,.7,1.5)*(g.forma==='feixe'?.25:1);let kv=kk;
    const R=reacao(g);if(!(R&&R.empurra>=1.4))kv*=(g.forma==='melee'?1.5:g.forma==='dash'?1.25:1)*(forte?1.45:1);   // 13/12 golpe de contato joga longe (os que já arremessam ficam como estavam)
    if(R&&R.empurra!=null){kv*=R.empurra;if(R.empurra>=1.4)this.emit({tipo:'empurra',f:alvo,forca:R.empurra})}
    if(R&&R.choque)alvo.choque=Math.max(alvo.choque||0,R.choque);
    if(R&&(R.voa||R.sobe)&&alvo.vivo&&alvo.mob!=='pesado'||R&&R.voa&&alvo.vivo){const hz=(R.voa||R.sobe)*K;alvo.vz=Math.max(alvo.vz,Math.sqrt(2*GRAV*hz));alvo.z=Math.max(alvo.z,1);alvo.voo=0;alvo.arremesso=true;alvo.arrVoa=!!R.voa;
      if(R.voa){kv=Math.max(kv,440*K);alvo.caido=Math.max(alvo.caido,.8);alvo.feixe=null;alvo.dash=null}else alvo.caido=Math.max(alvo.caido,.35)}
    if(this._mhK)kv*=this._mhK;alvo.kx=Math.cos(a)*kv;alvo.ky=Math.sin(a)*kv;
    alvo.trava=Math.max(alvo.trava,.12+.1*forca);
    if(alvo.ia)alvo.iframes=g.forma==='feixe'?.05:.08;else if(g.forma==='feixe')alvo.iframes=.05;else{alvo.iframes=forte?.5:.1;if(forte)alvo.caido=.42}
    if(alvo.ia&&forte&&alvo.preparo&&this.rnd()<.5){alvo.preparo=null;this.emit({tipo:'interrompe',f:alvo})}
    if(alvo.gmax){alvo.kx*=.1;alvo.ky*=.1;alvo.vz=0;alvo.z=Math.min(alvo.z,0);alvo.arremesso=false;alvo.arrVoa=false;alvo.caido=0;alvo.trava=Math.min(alvo.trava,.12)}   // gigante não voa longe nem cai
    if(alvo.cond==='slp'){alvo.cond=null;alvo.acordadoImune=5}
    this.hitstop=Math.max(this.hitstop,g&&g.forma==='feixe'?.04:crit||ef>1?.22:forte?.17:.08);   // v148: golpe pesa (comum .06, forte .1, crítico/super .14)
    alvo.poseT=0;alvo.poseFixa=0;   /* v134: quem apanha larga a pose do próprio golpe */
    // combo: acertos seguidos do mesmo lutador no mesmo alvo, cada um até 2 s após o anterior; levar golpe zera o combo de quem levou
    alvo.cmb=null;let cb=f.cmb;if(cb&&cb.alvo===alvo&&this.t-cb.t<=JANELA_COMBO)cb.n++;else cb=f.cmb={alvo,n:1,t:0};cb.t=this.t;
    this.emit({tipo:'acerto',f,alvo,g,dano,ef,crit,forte,pid:this._pid,x:alvo.x,y:alvo.y-alvo.raio*.7,combo:cb.n,pesado:dano>=alvo.st.hp*.15});
    // efeitos secundários
    if(g.ef){const e=g.ef,uma=g.forma!=='feixe'||alvo._efFx!==f.feixe;if(g.forma==='feixe')alvo._efFx=f.feixe;   // feixe acerta em pulsos: a chance é sorteada uma vez por disparo
      if(e.dr&&dano>0){const v=Math.max(1,Math.round(dano*e.dr));if(HB.lodo(f,alvo)){f.hp=Math.max(1,f.hp-v);HB.avisar(this,alvo)}else if(f.hp<f.st.hp){f.hp=Math.min(f.st.hp,f.hp+v);this.emit({tipo:'dreno',f,v})}}
      if(e.rc&&dano>0&&f.hp>1&&!HB.semRecuo(f)){const v=Math.max(1,Math.round(dano*e.rc));f.hp=Math.max(1,f.hp-v);this.emit({tipo:'recuo',f,v})}
      if(uma){const sc=HB.chanceSec(this,f,alvo);
      for(const c of ['brn','par','psn','frz','slp'])if(e[c]&&this.rnd()<e[c]*sc)this.condicao(alvo,c,f);
      if(e.tri&&this.rnd()<e.tri*sc)this.condicao(alvo,['brn','par','frz'][Math.floor(this.rnd()*3)],f);
      if(e.fl&&alvo.vivo&&alvo.hp>0&&this.rnd()<e.fl*sc&&!HB.semHesita(this,alvo,f)){alvo.preparo=null;alvo.buffer=null;alvo.trava=Math.max(alvo.trava,.45);this.emit({tipo:'hesita',f:alvo});HB.hesitou(this,alvo)}
      if(e.cnf&&alvo.vivo&&alvo.hp>0&&!(alvo.conf>0)&&this.rnd()<e.cnf*sc&&!HB.semConf(this,alvo,f)){alvo.conf=5;this.emit({tipo:'confuso',f:alvo})}
      if(e.ele&&alvo.hp>0&&this.rnd()<(e.elep??1)*(e.elep!=null?sc:1))this.mudaStat(alvo,e.ele,g.nome+'↓');
      if(e.eud&&this.rnd()<(e.eudp??1)*(Object.values(e.eud).some(v=>v>0)?sc:1))this.mudaStat(f,e.eud,g.nome+'↑');}
      if(uma&&g.ef.eu&&g.nome==='Close Combat'){f.buffs=f.buffs.filter(b=>b.nome!=='CC');f.buffs.push({nome:'CC',t:4,recebeMais:1.2,tipo:'FIGHTING',debuff:1})}
      if(uma&&g.ef.euc&&this.rnd()<g.ef.euc.p)this.aplicarEu(f,{nome:'Meteor Mash+',t:'STEEL',ef:{eu:{ATK:1}}})
      if(uma&&e.troca&&f.hp>0)this.voltaGolpe(f,alvo);   // 13/12 v112: U-turn, Volt Switch, Flip Turn, Parting Shot: bate e volta (no time, troca sem esperar)
      if(uma&&e.arrasta&&alvo.hp>0)this.arrastar(alvo,f)}   // Dragon Tail, Circle Throw, Roar, Whirlwind: tira o alvo de campo (1x1: arremessa longe)
    if(VORTICE[g.nome]&&dano>0&&alvo.vivo&&alvo.hp>0&&!alvo.vortice){alvo.vortice={t:3.5,tipo:g.t,lado:f.lado,tick:0};this.emit({tipo:'vortice',f:alvo,t:g.t})}
    HB.aposAcerto(this,f,alvo,g,tg,dano,crit,ef,fis,hpAntes);   // 13/12 habilidades: contato (Static, Rough Skin…), reações e nocaute (Moxie…)
    if(dano>0&&alvo.hp>0&&alvo.rebate)this.devolver(alvo,f,g,fis,dano);
    if(alvo.prendendo&&alvo.prendendo.preso)this.soltar(alvo.prendendo);
    if(alvo.hp<=0){f.kos++;this.nocaute(alvo,f)}
  }
  // a IA só terastaliza se o tipo novo não piorar a defesa e se tiver golpe que ganhe com isso
  teraVale(f,o){const pior=ts=>Math.max(...o.golpes.filter(g=>g.cat!=='S').map(g=>efetividade(g.t,ts)),0),t=f.teraTipo;
    return pior([t])<=pior(f.tipos)&&f.golpes.some(g=>g.cat!=='S'&&(g.t===t||g.nome==='Tera Blast')&&efetividade(t,o.tipos)>=1)}
  // v165 Counter / Mirror Coat: postura de 1,3 s; o dano físico (ou especial) levado nela volta em dobro para quem bateu
  devolver(a,f,g,fis,dano){const r=a.rebate;if(this.t>=r.ate||r.k!==(fis?'P':'E')||!f.vivo||f.hp<=0||efetividade(r.k==='P'?'FIGHTING':'PSYCHIC',f.tipos)===0)return;
    const v=Math.min(Math.round(dano*2),Math.round(f.st.hp*TETO_DANO)-(r.v||0));if(v<=0)return;r.v=(r.v||0)+v;if(g.forma!=='feixe')r.ate=0;
    this.pend.push({t:.05,fn:()=>{if(!f.vivo||f.hp<=0||f.fora||this.fim)return;const d=Math.min(v,f.hp),an=Math.atan2(f.y-a.y,f.x-a.x);f.hp-=d;a.danoFeito+=d;f.kx=Math.cos(an)*520*K;f.ky=Math.sin(an)*520*K;f.feixe=null;f.dash=null;f.trava=Math.max(f.trava,.35);f.caido=Math.max(f.caido,.3);
      this.hitstop=Math.max(this.hitstop,.14);this.emit({tipo:'rebate',f:a,alvo:f,k:r.k});this.emit({tipo:'acerto',f:null,alvo:f,dano:d,ef:1,x:f.x,y:f.y-f.raio*.7,evento:1});if(f.hp<=0){f.koPor=f.koPor||a.nome;a.kos++;this.nocaute(f,a)}}})}
  // v165 Transform: vira o alvo (corpo, tipos, atributos, golpes e habilidade); a vida continua a sua. Desfaz ao sair de campo
  transformar(f){const o=this.outro(f);if(!o||o.hp<=0||o.fora||f.transf||f.mega||o.transf||o.dex===f.dex)return false;const E=ESPECIES[o.dex],s=statsL50(E.st,o._bd);
    f._antes={golpes:f.golpes,st:f.st,nome:f.nome,tiposNat:f.tiposNat,hab:f.hab,mob:f.mob,movEsp:f.movEsp,raio:f.raio,vel:f.vel};s.hp=f.st.hp;
    Object.assign(f,{transf:o.dex,st:s,golpes:o.golpes.map(g=>golpe(g.nome)),cd:[0,0,0,0],nome:E.nome,tiposNat:E.tipos,hab:HB.habInicial(o.dex,o._bd),mob:o.mob,movEsp:o.movEsp,raio:o.raio,vel:velBase(s.spe),home:o.dex,forma:o.dex,iaPlano:null});
    if(!f.tera)f.tipos=E.tipos;f.iframes=Math.max(f.iframes,.9);f.trava=Math.max(f.trava,.7);if(!this.livre(f,f.x,f.y))this.desencalhar(f);this.emit({tipo:'transforma',f});return true}
  desfazer(f){const a=f._antes;if(!a)return;f._antes=null;Object.assign(f,a);f.cd=[0,0,0,0];f.transf=f.home=f.forma=undefined;f.tipos=f.tera?[f.tera]:a.tiposNat}
  // ---------- times: nocaute, troca, entrada ----------
  vivosDo(l){return this.times[l].filter(f=>f.hp>0)}
  nocaute(alvo,por){this.fimGmax(alvo);alvo.canal=null;if(alvo.preso)this.soltar(alvo);if(alvo.prendendo&&alvo.prendendo.preso)this.soltar(alvo.prendendo);if(alvo.cava&&alvo.cava.modo==='voo'){alvo.z=0;alvo.vz=0}alvo.salto=null;alvo.cava=null;alvo.furia=null;alvo.vortice=null;alvo.sub=false;alvo.toca=0;alvo.fase=0;alvo.koT=this.t;alvo.feixe=null;alvo.dash=null;alvo.preparo=null;this.emit({tipo:'ko',f:alvo,por});
    const l=alvo.lado;this.esc[l]=null;
    const resta=this.vivosDo(l);if(!resta.length){this.terminar(1-l,'ko');return}
    if(this.dupla)return;
    // 13/12 (pedido dele: troca frágil): jogador com 2+ no banco escolhe quem entra; rival e último do banco entram sozinhos
    if(!this.times[l][0].ia&&resta.length>1){this.esc[l]={lado:l,t:0,cur:this.times[l].indexOf(resta[0]),velho:alvo,ko:true};this.emit({tipo:'escolhaTroca',lado:l});return}
    this.entrando[l]={t:this.times[l][0].ia?.9:.6,f:this.melhorReserva(l,resta)}}
  melhorReserva(l,resta){const al=this.iaAlvo[l];this.iaAlvo[l]=null;if(al&&resta.includes(al))return al;   // v124: a IA esperta já escolheu quem entra
    if(!this.times[l][0].ia||!this.f[1-l])return resta[0];const o=this.f[1-l];
    let melhor=resta[0],nota=-1;for(const r of resta){const n=this.notaContra(r,o)*(.4+.6*r.hp/r.st.hp);if(n>nota){nota=n;melhor=r}}return melhor}
  notaContra(f,o){let m=0;for(const g of f.golpes)if(g.cat!=='S')m=Math.max(m,efetividade(g.t,o.tipos)*(f.tipos.includes(g.t)?1.5:1));
    let r=1;for(const g of o.golpes)if(g.cat!=='S')r=Math.max(r,efetividade(g.t,f.tipos));return (m||.5)/r}
  // jogador (ou IA) pede a troca: recolhe na hora; o jogador escolhe em até 6 s, a IA escolhe já
  // 13/12 v112 (pedido dele: "u-turn não faz um pokémon voltar"): salta para trás do alvo; com banco vivo, troca daqui a 0,3 s sem gastar a espera de troca
  voltaGolpe(f,alvo){if(f.fora||!this.f.includes(f))return;if(alvo){const a=Math.atan2(f.y-alvo.y,f.x-alvo.x);f.kx=Math.cos(a)*620*K;f.ky=Math.sin(a)*620*K}f.dash=null;f.trava=Math.max(f.trava||0,.22);this.emit({tipo:'volta',f});
    if(this.formato>=2&&this.times[f.lado].some(x=>x!==f&&x.hp>0))f.volta=.3}
  arrastar(alvo,f){if(alvo.gmax)return;if(HB.ancorado(alvo)){HB.avisar(this,alvo);return}const l=alvo.lado,banco=this.times[l].filter(x=>x!==alvo&&x.hp>0);
    if(this.formato>=2&&banco.length&&!this.entrando[l]&&!this.esc[l]){this.recolher(alvo);this.entrar(l,banco[Math.floor(this.rnd()*banco.length)],.6);this.emit({tipo:'arrastado',f:alvo});return}
    const a=Math.atan2(alvo.y-f.y,alvo.x-f.x);alvo.kx=Math.cos(a)*900*K;alvo.ky=Math.sin(a)*900*K;alvo.preparo=null;alvo.trava=Math.max(alvo.trava||0,.4);this.emit({tipo:'arrastado',f:alvo})}
  pedirTroca(l){const f=this.f[l];if(this.formato<2||this.fim||this.esc[l]||this.entrando[l])return 'nao';
    if(!f||f.hp<=0||f.noAr||f.feixe||f.dash)return 'nao';
    const banco=this.times[l].filter(x=>x!==f&&x.hp>0);if(!banco.length)return 'nao';
    if(this.trocaCd[l]>0){this.emit({tipo:'trocaEspera',f,resta:this.trocaCd[l]});return 'espera'}
    if(!f.ia){this.esc[l]={lado:l,t:0,cur:this.times[l].indexOf(banco[0]),velho:f,ko:false};this.emit({tipo:'escolhaTroca',lado:l});return 'escolhendo'}
    this.iaUltTroca[l]=this.t;this.recolher(f);this.entrar(l,this.melhorReserva(l,banco),.6);this.trocaCd[l]=TROCA_CD;return 'ok'}
  cancelarTroca(l=0){const e=this.esc[l];if(!e||e.ko)return false;this.esc[l]=null;return true}
  recolher(f){this.fimGmax(f);HB.sai(this,f);this.desfazer(f);f.rebate=null;f.canal=null;if(f.cava&&f.cava.modo==='voo'){f.z=0;f.vz=0}if(f.preso)this.soltar(f);if(f.prendendo&&f.prendendo.preso)this.soltar(f.prendendo);f.salto=null;f.cava=null;f.furia=null;f.vortice=null;f.sub=false;f.toca=0;f.fase=0;f.fora=true;f.volta=0;f.conf=0;f.preparo=null;f.feixe=null;f.dash=null;f.vx=f.vy=f.kx=f.ky=0;f.z=0;f.vz=0;f.voo=0;f.buffs=[];this.emit({tipo:'recolhe',f})}
  escolherTroca(i,l=0){const e=this.esc[l];if(!e)return false;const novo=this.times[e.lado][i];
    if(!novo||novo.hp<=0||novo===e.velho)return false;this.esc[l]=null;
    if(e.ko){this.entrar(e.lado,novo,0);return true}   // por nocaute: entra já e não conta no limite
    this.recolher(e.velho);if(!e.livre)this.trocaCd[e.lado]=TROCA_CD*(e.velho.hab==='RUNAWAY'?.5:1);this.entrando[e.lado]={t:.35,f:novo};return true}   // volta para a bola e o novo sai logo depois
  entrar(l,novo,trava){const p=(this.mapa.entrada||this.mapa.inicio)[l];
    Object.assign(novo,{fora:false,x:p.x,y:p.y,vx:0,vy:0,kx:0,ky:0,z:0,vz:0,trava:trava||0,caido:0,iframes:.6,feixe:null,dash:null,preparo:null,buffer:null,
      dir:l===0?2:6,mira:l===0?0:Math.PI,campoT:0,poseT:0,pose:'Idle',iaPlano:null,iaPausa:.8});
    novo.alt=altura(this.mapa,novo.x,novo.y);if(!this.livre(novo,novo.x,novo.y,0))this.desencalhar(novo);
    this.f[l]=novo;this.entrando[l]=null;this.emit({tipo:'entra',f:novo});HB.entra(this,novo)}
  passoTimes(dt){for(let l=0;l<2;l++){if(this.trocaCd[l]>0)this.trocaCd[l]-=dt;const f=this.f[l];if(f)f.campoT+=dt;
      if(f&&f.volta>0){f.volta-=dt;if(f.volta<=0){f.volta=0;const banco=this.times[l].filter(x=>x!==f&&x.hp>0);
        if(banco.length&&f.hp>0&&!this.fim&&!this.esc[l]&&!this.entrando[l]){if(!f.ia){this.esc[l]={lado:l,t:0,cur:this.times[l].indexOf(banco[0]),velho:f,ko:false,livre:true};this.emit({tipo:'escolhaTroca',lado:l})}
          else{this.recolher(f);this.entrar(l,this.melhorReserva(l,banco),.6)}}}}
      const e=this.entrando[l];if(e){e.t-=dt;if(e.t<=0)this.entrar(l,e.f,this.times[l][0].ia?.6:0)}}
    for(let l=0;l<2;l++){const es=this.esc[l];if(es){es.t+=dt;if(es.t>=TROCA_ESCOLHA){const ok=this.escolherTroca(es.cur,l);
      if(!ok){const r=this.times[es.lado].findIndex(x=>x.hp>0&&x!==es.velho);if(r<0||!this.escolherTroca(r,l))this.esc[l]=null}}}}
    // IA troca (mod/40 IA_CLASSE.trocas): HP < 50%, alguém no banco com o dobro da fração, 3 s em campo, olha a cada 1,5 s, 75%
    for(let l=0;l<2;l++){const f=this.f[l];if(!f||!f.ia||this.formato<2||f.hp<=0||f.fora)continue;this.iaTrocaT[l]-=dt;if(this.iaTrocaT[l]>0)continue;this.iaTrocaT[l]=1.5;
      const r=f.hp/f.st.hp;if(this.iaEsperta[l]&&(this.iaPensa(l,f)||this.t-this.iaUltTroca[l]<6))continue;if(r>=.5||f.campoT<3||this.trocaCd[l]>0||f.preparo||f.feixe||f.dash||f.noAr)continue;
      if(this.times[l].some(x=>x!==f&&x.hp>0&&x.hp/x.st.hp>=2*r)&&this.rnd()<.75)this.pedirTroca(l)}}
  // v124 (rival da Arena): barra cheia e quem está em campo não tem pedra -> troca para quem tem e faz a Mega. 8 s entre trocas.
  // Troca por confronto de tipo foi testada (96 lutas) e deixou a IA MAIS FRACA (entrar custa tempo e golpes de graça): ficou de fora.
  iaPensa(l,f){const o=this.f[1-l];if(!o||o.fora||o.hp<=0||f.campoT<4||this.trocaCd[l]>0||f.preparo||f.feixe||f.dash||f.noAr||this.esc[l]||this.entrando[l])return false;
    if(this.t-this.iaUltTroca[l]<8)return false;
    const banco=this.times[l].filter(x=>x!==f&&x.hp>0&&x.hp/x.st.hp>=.35);if(!banco.length)return false;
    if(!this.espUsado[l]&&this.energia[l]>=ENERGIA_MAX&&!f.espOk){const m=banco.find(x=>x.espOk);
      if(m&&this.notaContra(o,m)<2.5&&this.rnd()<.6){this.iaAlvo[l]=m;if(this.pedirTroca(l)==='ok')return true;this.iaAlvo[l]=null}}
    return false}
  terminar(venc,porque){if(this.fim)return;for(const f of this.f){if(!f)continue;if(f.preso)this.soltar(f);f.furia=null;f.vortice=null;if(f.sub||f.cava){if(f.cava&&f.cava.modo==='voo'){f.z=Math.min(f.z,1)}f.sub=false;f.cava=null;f.toca=0;if(!this.livre(f,f.x,f.y,0))this.desencalhar(f)}if(f.salto){f.salto=null;f.z=0}f.fase=0}this.fim={venc,porque,t:this.t};this.emit({tipo:'fim',venc,porque})}

  // ---------- passo ----------
  passo(dt,ent){this.ev.length=0;this.quadro=(this.quadro||0)+1;if(this.fim){this.t+=dt;this.animar(dt);return}
    if(this.hitstop>0){this.hitstop-=this.dupla?dt*1.7:dt;return}
    this.t+=dt;if(!this._habIni){this._habIni=1;for(const f of this.f)HB.entra(this,f)}HB.passo(this,dt);for(const f of this.f)if(f.gmax){f.gmax-=dt;if(f.gmax<=0){f.gmax=1e-6;this.fimGmax(f)}}this.passoTimes(dt);if(this.dupla)this.passoDupla(dt);this.ganhaEnergia(0,dt*.5);this.ganhaEnergia(1,dt*.5);if(this.pocas.length)this.passoPocas(dt);this.passoSolo();
    for(const p of this.pedras)if(p.pilar&&p.estado<2&&this.t-p.nasce>p.dura){p.estado=2;this.emit({tipo:'pedraQuebra',x:p.x,y:p.y,r:p.r,alto:true})}
    const E=Array.isArray(ent)?ent:null;   // 13/12 online: [comando do lado 0, comando do lado 1]
    for(const f of this.f){if(f.ia)this.ia(f,dt);else this.jogador(f,dt,E?E[f.lado]||{}:ent||{})}
    for(const f of this.f)this.fisica(f,dt);
    // v180: campo oval: quem pulou, voou ou foi jogado para fora da curva volta para a beira
    {const O=this.mapa.oval;if(O)for(const f of this.f){const q=Math.min(f.raio,30*K)*.6,rx=O.rx-q-1,ry=O.ry-q*.6-1,n=Math.sqrt(((f.x-O.x)/rx)**2+((f.y-O.y)/ry)**2);if(n>1){f.x=O.x+(f.x-O.x)/n;f.y=O.y+(f.y-O.y)/n}}}
    // separação dos corpos
    for(let i=0;i<this.f.length;i++)for(let j=i+1;j<this.f.length;j++){const A=this.f[i],B=this.f[j],d=hyp(B.x-A.x,B.y-A.y),min=(A.raio+B.raio)*.8;
    if(A.vivo&&B.vivo&&d<min&&d>0&&A.esqT<=0&&B.esqT<=0&&!A.dash&&!B.dash&&!A.sub&&!B.sub&&!(A.fase>0)&&!(B.fase>0)&&!A.preso&&!B.preso&&Math.abs(A.z-B.z)<20){const p=(min-d)/2,ux=(B.x-A.x)/d,uy=(B.y-A.y)/d;this.andando=true;this.mover(A,-ux*p,-uy*p);this.mover(B,ux*p,uy*p);this.andando=false}}
    for(let i=this.pend.length-1;i>=0;i--){const p=this.pend[i];p.t-=dt;if(p.t<=0){this.pend.splice(i,1);p.fn()}}
    // dois avanços de corpo que se encontram: trombada (os dois voltam)
    for(const [A,B] of this.dupla?[[0,1],[0,3],[2,1],[2,3]].map(q=>q.map(i=>this.f[i])):[this.f]){if(A&&B&&A.dash&&B.dash&&A.vivo&&B.vivo&&hyp(A.x-B.x,A.y-B.y)<A.raio+B.raio+14){const a=Math.atan2(B.y-A.y,B.x-A.x),fa=this.forca(A.dash.g,A,B.dash.g),fb=this.forca(B.dash.g,B,A.dash.g);
      this.choque((A.x+B.x)/2,(A.y+B.y)/2-(A.raio+B.raio)*.3,A.dash.g,B.dash.g,true,{corpo:true});A.dash=null;B.dash=null;
      const ka=300*K*(fb/(fa+fb)*2),kb=300*K*(fa/(fa+fb)*2);A.kx=-Math.cos(a)*ka;A.ky=-Math.sin(a)*ka;B.kx=Math.cos(a)*kb;B.ky=Math.sin(a)*kb;A.caido=Math.max(A.caido,.25);B.caido=Math.max(B.caido,.25)}}
    for(const f of this.f)if(f&&f.dash&&f.vivo&&!f.dash.reb&&this.proj.length&&this.rebateProj(f,f.dash.g,f.x,f.y,f.raio+16*K))f.dash.reb=1;   // v186: a investida atravessa o projétil
    this.projeteis(dt);this.feixes(dt);this.eventos(dt);if(this.mapa.passo)this.mapa.passo(this,dt);
    if(this.t>=this.tempoMax&&!this.fim){const fr=l=>{let h=0,m=0;for(const x of this.times[l]){h+=Math.max(0,x.hp);m+=x.st.hp}return h/m};const fa=fr(0),fb=fr(1);this.terminar(Math.abs(fa-fb)<.005?-1:fa>fb?0:1,'tempo')}
    this.animar(dt)}

  fimGmax(f){if(!f.gmax)return;const fr=f.hp/f.st.hp;f.gmax=0;f.st={...f.st,hp:Math.round(f.st.hp/GMAX_HP)};f.hp=f.hp>0?Math.max(1,Math.round(f.st.hp*fr)):0;f.raio=f.raio0;if(!this.livre(f,f.x,f.y))this.desencalhar(f);this.emit({tipo:'gmaxFim',f})}
  // ---------- especial (barra de energia) ----------
  ganhaEnergia(l,v){if(this.fim||this.espUsado[l])return;v*=ENERGIA_FMT[this.formato]||1;const a=this.energia[l];this.energia[l]=Math.min(ENERGIA_MAX,a+v);if(a<ENERGIA_MAX&&this.energia[l]>=ENERGIA_MAX)this.emit({tipo:'energiaCheia',lado:l})}
  podeEspecial(f){return !!(f&&(f.espOk||f.teraOk||f.gmaxOk)&&!f.mega&&!f.tera&&!f.gmax&&f.vivo&&!f.fora&&!this.fim&&!this.esc[f.lado]&&!this.entrando[f.lado]&&!this.espUsado[f.lado]&&this.energia[f.lado]>=ENERGIA_MAX&&this.podeAgir(f))}
  especial(f){if(!this.podeEspecial(f))return false;
    // v183 Gigantamax: 15 s gigante. A vida cresce 50% (e volta), bate 25% mais forte, anda mais devagar e não é empurrado
    if(f.gmaxOk){f.gmax=GMAX_T;f.st={...f.st,hp:Math.round(f.st.hp*GMAX_HP)};f.hp=Math.round(f.hp*GMAX_HP);f.raio=f.raio0*GMAX_R;f.iframes=Math.max(f.iframes,1.6);f.trava=Math.max(f.trava,1.3);f.vx=f.vy=f.kx=f.ky=0;f.pose='Folego';f.poseT=0;f.poseFixa=1.3;
      this.energia[f.lado]=0;this.espUsado[f.lado]=true;this.emit({tipo:'gmax',f});return true}
    if(f.teraOk){f.tera=f.teraTipo;f.tipos=[f.tera];f.iframes=Math.max(f.iframes,1.7);f.trava=Math.max(f.trava,1.5);f.vx=f.vy=f.kx=f.ky=0;f.pose='Folego';f.poseT=0;f.poseFixa=1.5;
      this.energia[f.lado]=0;this.espUsado[f.lado]=true;this.emit({tipo:'tera',f,t:f.tera});return true}
    const m=MEGAS[f.item];if(!m)return false;
    // Mega Evolução: atributos e tipos da forma Mega até o fim da luta (a vida mantém a mesma fração)
    const fr=f.hp/f.st.hp;f.st=statsL50(m.st,f._bd);f.st.hp=Math.round(f.st.hp*VIDA_ARENA);if(f.hpMult)f.st.hp=Math.round(f.st.hp*f.hpMult);   // chefe/raide mantém a vida multiplicada
    f.hp=Math.max(1,Math.round(f.st.hp*fr));f.vel=velBase(f.st.spe);
    f.tipos=m.tipos.slice();f.tiposNat=m.tipos.slice();f.nome=m.nome;f.forma=m.sprite;f.home=m.home;f.mega=1;const nh=HB.habMega(m.nome);if(nh){f.hab=nh;f._habOrig=null}
    f.iframes=Math.max(f.iframes,2.6);f.trava=Math.max(f.trava,2.3);f.vx=f.vy=f.kx=f.ky=0;f.pose='Folego';f.poseT=0;f.poseFixa=2.3;   // v155: transformação de 2,5 s (parado e intocável)
    this.energia[f.lado]=0;this.espUsado[f.lado]=true;this.emit({tipo:'mega',f,nome:m.nome,hab:nh||null});HB.entra(this,f);return true}
  jogador(f,dt,e){
    const es=this.esc[f.lado];
    if(es){const t=this.times[f.lado],ok=i=>t[i]&&t[i].hp>0&&t[i]!==es.velho;
      if(e.cancela){this.cancelarTroca(f.lado);return}
      const pick=e.escolha!=null?e.escolha:e.para;if(pick!=null&&ok(pick)){es.cur=pick;this.escolherTroca(pick,f.lado);return}
      if(e.cursor){for(let k=1;k<=t.length;k++){const i=(es.cur+e.cursor*k+t.length*k)%t.length;if(ok(i)){es.cur=i;break}}}
      if(e.troca)this.escolherTroca(es.cur,f.lado);return}
    if(f.preso){if(e.golpe!=null||e.esquiva||e.pulo){f.preso.t-=.14;this.emit({tipo:'forca',f})}return}
    if(e.especial)f._qEsp=.6;if(f._qEsp>0){f._qEsp-=dt;if(this.especial(f))f._qEsp=0}   // aperto guardado por 0,6 s (se cair no fim de um golpe, sai assim que puder)
    if(e.para!=null){if(this.pedirTroca(f.lado)==='escolhendo'&&!this.escolherTroca(e.para,f.lado))this.cancelarTroca(f.lado)}   // tocou no retrato do time: troca direto
    else if(e.troca){if(this.dupla)this.trocaAlvo(f);else this.pedirTroca(f.lado)}
    if(!f.vivo)return;
    if(f.feixe&&f.feixe.luta&&e.golpe!=null){f.feixe.mash++;return}   // luta de feixes: apertar golpe empurra
    let mx=e.mx||0,my=e.my||0;const n=hyp(mx,my);if(n>1){mx/=n;my/=n}
    const preso=f.trava>0||f.caido>0||f.esqT>0||!!f.canal||f.cond==='slp'||f.cond==='frz';
    let v=f.vel*1.265*this.multVel(f)*(f.feixe?.5:1)*(f.trava>0?.65:1)*(f.noAr?1.25:1);
    if(!preso||f.noAr){const k=Math.min(dt*20,1)*(f.noAr?1:this.aderencia(f));f.vx+=(mx*v-f.vx)*k;f.vy+=(my*v-f.vy)*k}else{f.vx*=.8;f.vy*=.8}
    if(n>.1&&!f.feixe&&!f.preparo)f.dir=dirDe(mx,my);else if(!preso&&!f.feixe&&!f.dash&&!f.salto&&!f.cava&&!(f.poseFixa>0)){const o=this.outro(f);if(o&&o.vivo&&!o.fora&&!this.oculto(o))f.dir=dirDe(o.x-f.x,o.y-f.y)}   // v186: parado, encara o rival
    if(e.esquiva)f._qEsq=.25;if(f._qEsq>0){f._qEsq-=dt;if(this.esquivar(f,mx,my))f._qEsq=0}   // v197: aperto guardado por um instante
    if(e.golpe!=null&&f.fase>0&&f.fase<FASE_DUR-.2)f.fase=1e-4;   // v128: golpe encerra a fase antes
    if((e.pulo||e.golpe!=null)&&(f.toca>0&&f.toca<TOCA_DUR-.25||f.mergulho>0&&f.mergulho<MERG_DUR-.25)){if(f.toca>0)f.toca=1e-4;else f.mergulho=1e-4}   // v95: sai antes para atacar
    else if(e.pulo)this.pular(f);
    if(e.golpe!=null){f.buffer={i:e.golpe,t:1}}
    if(f.buffer){f.buffer.t-=dt;const i=f.buffer.i;if(f.buffer.t<=0)f.buffer=null;else if(f.cd[i]<=.35&&this.pedirGolpe(f,i))f.buffer=null}
  }
  // terreno (Fire Ash §10): Fogo anda 10% mais rápido na lava, Água nada 25% mais rápido; os outros afundam e se arrastam a 40%,
  // e continuam lentos enquanto saem (a lentidão acompanha o quanto estão afundados)
  // ---------- ganchos de terreno (m.regras[tipo] = {passo, vel, aderencia, podePular, pular, recarga, oculto, evitar}) ----------
  regra(f){const r=this.mapa.regras,R=r&&f&&f.zona?r[f.zona]||null:null;return R&&f.mob==='voa'?regraVoa(R):R}   // v119: quem voa/flutua não sofre o terreno (só os bônus)
  aderencia(f){const R=this.regra(f);const a=R&&R.aderencia?R.aderencia(this,f):1;return f.solo==='gelo'&&!f.tipos.includes('ICE')?Math.min(a,.18):a}
  oculto(f){if(!f||!f.vivo||this.t<(f.reveladoAte||0))return false;   // atacar revela por 0,8 s
    const R=this.regra(f);if(R&&R.oculto&&R.oculto(this,f))return true;return !!(this.mapa.ocultoExtra&&this.mapa.ocultoExtra(this,f))}
  multVel(f){let m=(f.gmax?.82:1)*f.mult('vel')*HB.vel(this,f)*(f.vortice?.7:1)*(f.fase>0?1.3:1);if(f.item==='choicescarf')m*=1.35;if(f.cond==='par')m*=.6;if(f.solo)m*=f.solo==='agua'?(natT(f).includes('WATER')?1.2:.8):(f.tipos.includes('ICE')?1.2:1);{const R=this.regra(f);if(R&&R.vel)m*=R.vel(this,f)}
    if(f.fluido&&this.nativo(f,f.fluido))m*=f.fluido==='lava'?1.1:f.mergulho>0?1.25*1.25:1.25;
    else if(f.fluido)m*=.3;                                   // atolado dentro
    else if(f.afundo>.02)m*=.35+.4*(1-Math.min(1,f.afundo/.32)); // escalando a borda para sair
    return m}
  nativo(f,fl){return fl==='lava'?natT(f).includes('FIRE'):natT(f).includes('WATER')}   // v159: tipo da espécie, não o do Protean
  // v192 (pedido dele: "eles esquivam com as próprias habilidades, que movimentam mais o pokémon"): além da esquiva (que voltou na v197),
  // também escapa o deslocamento: andar, pular, e os golpes que avançam, voam, cavam ou somem não levam nada enquanto se movem.
  escapa(f,t){f.iframes=Math.max(f.iframes,t);f.esqAte=Math.max(f.esqAte||0,this.t+t)}
  // v197: salta para onde o direcional aponta; parado, sai de lado em relação ao rival. Corta o próprio golpe em preparo.
  esquivar(f,mx,my){if(f.preso||f.prendendo||f.salto||f.cava||f.toca>0||f.mergulho>0||f.fase>0||f.dash||f.esqT>0||f.esqCargas<1||f.esqGap>0||f.noAr||f.caido>0||!f.vivo||f.cond==='slp'||f.cond==='frz'||f.feixe&&f.feixe.luta)return false;
    if(hyp(mx,my)<.12){const o=this.outro(f),a=o?Math.atan2(o.y-f.y,o.x-f.x):f.mira,Q=this.mapa.limite,l=-Math.sin(a)*((Q.x0+Q.x1)/2-f.x)+Math.cos(a)*((Q.y0+Q.y1)/2-f.y)>=0?1:-1;mx=-Math.sin(a)*l-Math.cos(a)*.35;my=Math.cos(a)*l-Math.sin(a)*.35}
    const n=hyp(mx,my)||1,v0=ESQ_DIST*2.4/ESQ;f.esqCargas--;if(f.esqRec<=0)f.esqRec=ESQ_CD;f.esqGap=ESQ+.1;f.esqT=ESQ;f.esqVx=mx/n*v0;f.esqVy=my/n*v0;this.escapa(f,ESQ);f.kx=f.ky=0;for(const p of this.proj)if(p.dono.lado!==f.lado)p.hom=0;   // o tiro que já vinha perde o rastro: segue reto, não faz a volta atrás de quem esquivou
    f.trava=0;f.preparo=null;f.furia=null;f.feixe=null;if(f.canal)this.cortaCanal(f);f.pose='Hop';f.poseT=0;f.poseFixa=ESQ;this.emit({tipo:'esquiva',f});return true}
  pular(f){if(f.mergulho>0||f.toca>0||f.fase>0||f.preso||f.prendendo||f.salto||f.cava||f.puloCd>0||f.noAr||(f.afundo>.16&&!this.nativo(f,f.fluido||'lava'))||!f.vivo||f.caido>0||f.trava>0||f.feixe||f.dash||f.esqT>0||f.cond==='slp'||f.cond==='frz')return false;
    if(this.podeCavar(f)){f.toca=TOCA_DUR;f.sub=true;f.tocaR=0;this.escapa(f,TOCA_DUR);f.puloCd=TOCA_DUR+TOCA_CD;f.puloTot=f.puloCd;f.vx*=.5;f.vy*=.5;this.emit({tipo:'entraToca',f,x:f.x,y:f.y});return true}   // v94: tipo Terra cava em arena de terra
    if(f.fluido==='agua'&&natT(f).includes('WATER')){f.mergulho=MERG_DUR;this.escapa(f,MERG_DUR);f.puloCd=MERG_DUR+MERG_CD;f.puloTot=f.puloCd;this.emit({tipo:'mergulha',f,x:f.x,y:f.y});return true}
    {const R=this.regra(f);if(R&&R.pular){const r=R.pular(this,f);if(r!==undefined)return r}if(R&&R.podePular&&!R.podePular(this,f)){this.emit({tipo:'zonaAviso',f,txt:R.avisoPulo||"CAN'T JUMP HERE",cor:R.cor||'#D0D0D0'});return false}}
    if(f.movEsp==='tele')return this.teleportar(f);
    if(f.movEsp==='fase'){f.fase=FASE_DUR;this.escapa(f,FASE_DUR);f.puloCd=FASE_DUR+FASE_CD;f.puloTot=f.puloCd;this.emit({tipo:'fase',f,x:f.x,y:f.y});return true}
    if(f.mob==='pesado'){this.emit({tipo:'pesado',f});return false}
    if(f.mob==='voa'){f.voo=VOO_DUR;f.vz=260;this.escapa(f,VOO_ESC)}else{f.voo=0;f.vz=PULO_VALT;this.escapa(f,PULO_ESC)}
    f.z=1;f.pose='Hop';f.poseT=0;this.emit({tipo:'pulo',f,voa:f.mob==='voa'});return true}

  // v128 teleporte: procura o ponto livre mais longe na direção escolhida (4 distâncias); sem lugar, não gasta a recarga
  teleportar(f){const o=this.outro(f);let ax=f.vx,ay=f.vy;if(hyp(ax,ay)<30){const Q=this.mapa.limite,mx=(Q.x0+Q.x1)/2-f.x,my=(Q.y0+Q.y1)/2-f.y,b=Math.atan2(f.y-(o?o.y:f.y),f.x-(o?o.x:f.x)),l=-Math.sin(b)*mx+Math.cos(b)*my>=0?1.25:-1.25;ax=Math.cos(b+l)*99;ay=Math.sin(b+l)*99}   // v192: parado, sai de lado (para trás continuava na linha do tiro)
    if(hyp(ax,ay)<1){ax=[5,6,7].includes(f.dir)?-1:1;ay=0}
    const n=hyp(ax,ay),Lm=this.mapa.limite,alt0=f.alt;
    for(const k of [1,.75,.5,.3]){const x=f.x+ax/n*TELE_DIST*K*k,y=f.y+ay/n*TELE_DIST*K*k;if(x<Lm.x0+f.raio||x>Lm.x1-f.raio||y<Lm.y0+f.raio||y>Lm.y1-f.raio)continue;
      if(this.mapa.lava&&emLava(this.mapa,x,y,this.pocas)&&!this.nativo(f,'lava'))continue;const h=altura(this.mapa,x,y);if(h<0)continue;f.alt=h;
      if(!this.livre(f,x,y,0)){f.alt=alt0;continue}
      const x0=f.x,y0=f.y;f.x=x;f.y=y;f.vx*=.3;f.vy*=.3;f.kx=f.ky=0;this.escapa(f,TELE_ESC);for(const p of this.proj)if(p.dono.lado!==f.lado){p.hom=0;(p._e||(p._e={}))[f.lado]=1}   // v192: o tiro que já vinha perde o rastro
      f.puloCd=TELE_CD;f.puloTot=TELE_CD;f.pose='Hop';f.poseT=0;
      this.emit({tipo:'teleporte',f,x0,y0,x,y});return true}
    this.emit({tipo:'zonaAviso',f,txt:"NO ROOM TO TELEPORT",cor:'#E8B8FF'});return false}

  fisica(f,dt){if(f.fora)return;
    // caiu (arremesso, pulo) em cima de pedra, no penhasco ou fora do nível: empurra para o lugar livre mais perto
    if(f.z<=.5&&f.vivo&&!f.sub&&!this.livre(f,f.x,f.y,0))this.desencalhar(f);
    // lava (Caldeira): no chão e em cima da lava; Fogo é imune
    // afundar: no chão dentro da lava/água o corpo desce aos poucos (0,5 s) e sobe devagar ao sair
    {const no=f.z<=2&&f.vivo&&!f.sub;f.fluido=no&&this.mapa.lava&&emLava(this.mapa,f.x,f.y,this.pocas)?'lava':no&&this.mapa.agua&&emAgua(this.mapa,f.x,f.y)?'agua':null;
     if(f.fluido&&f.mob==='voa'&&!this.nativo(f,f.fluido))f.fluido=null;   // v120: voador passa por cima de água/lava que não é dele; o nativo (Gyarados, Charizard) mantém nado, mergulho e bônus
     const alvo=!f.fluido?0:this.nativo(f,f.fluido)?(f.fluido==='lava'?.18:.3):(f.fluido==='lava'?.32:.42);
     // ganchos de terreno: zona sob os pés (só no chão) e a regra dela roda a cada passo
     f.zona=(f.z<=2&&f.vivo&&!f.sub&&this.mapa.zonas)?zonaEm(this.mapa,f.x,f.y):null;f.zonaI=f.zona?zonaIdx(this.mapa,f.x,f.y):-1;
     {const R=this.regra(f);if(R&&R.passo)R.passo(this,f,dt)}if(this.mapa.regrasPasso&&f.vivo)this.mapa.regrasPasso(this,f,dt);
     if(f.toca>0){f.toca-=dt;f.iframes=Math.max(f.iframes,.1);f.tocaR=(f.tocaR||0)-dt;if(f.tocaR<=0){f.tocaR=.07;this.emit({tipo:'rastro',f,x:f.x,y:f.y})}
       if(f.toca<=0||!f.vivo){f.toca=0;f.sub=false;f.iframes=Math.min(f.iframes,.12);f.pose='Emerge';f.poseT=0;f.poseFixa=.4;if(!this.livre(f,f.x,f.y,0))this.desencalhar(f);this.emit({tipo:'cavaSai',f,x:f.x,y:f.y,toca:true});this.saida(f,'GROUND')}}
     if(f.mergulho>0){f.mergulho-=dt;if(f.fluido!=='agua'||!f.vivo)f.mergulho=0;if(f.mergulho<=0){const vivo=f.vivo;f.mergulho=0;f.iframes=Math.min(f.iframes,.1);this.emit({tipo:'emerge',f,x:f.x,y:f.y});if(vivo&&f.fluido==='agua')this.saida(f,'WATER')}}
     const a0=f.afundo||0;f.afundo=alvo>a0?Math.min(alvo,a0+dt*1.4):Math.max(alvo,a0-dt*.3);if(f.fluido&&!this.nativo(f,f.fluido)){const amort=Math.pow(.02,dt);f.kx*=amort;f.ky*=amort}if(f.fluido&&!f.dentroAntes&&!this.nativo(f,f.fluido))this.emit({tipo:'afunda',f,fl:f.fluido,x:f.x,y:f.y});f.dentroAntes=!!f.fluido}
    if(this.mapa.lava&&f.vivo){f.naLava=f.fluido==='lava';
      if(f.naLava&&!natT(f).includes('FIRE')&&!['LEVITATE','EELEVATE','MAGICGUARD'].includes(f.hab)){f.lavaT=(f.lavaT||0)+dt;if(f.lavaT>=.5){f.lavaT-=.5;const dano=Math.max(1,Math.round(f.st.hp*.03));f.hp-=dano;
        this.emit({tipo:'acerto',f:null,alvo:f,dano,ef:1,x:f.x,y:f.y-f.raio*.7,evento:1,lava:1});if(this.rnd()<.03)this.condicao(f,'brn',null);
        if(f.hp<=0){const o=this.outro(f);o.kos++;this.nocaute(f,o);return}}}else f.lavaT=0}
    // preso (Wrap): parado, apertado
    if(f.preso){const p=f.preso;p.t-=dt;p.tick+=dt;f.vx=f.vy=f.kx=f.ky=0;f.trava=Math.max(f.trava,.1);if(p.por)p.por.trava=Math.max(p.por.trava,.1),p.por.vx=p.por.vy=0;
      if(p.tick>=.5){p.tick-=.5;const d=Math.max(1,Math.round(f.st.hp*.035));f.hp-=d;if(p.por)p.por.danoFeito+=d;this.emit({tipo:'acerto',f:p.por,alvo:f,dano:d,ef:1,x:f.x,y:f.y-f.raio*.7,evento:1,aperto:1});
        if(f.hp<=0){const o=this.outro(f);o.kos++;this.nocaute(f,o);return}}
      if(p.t<=0||!p.por||!p.por.vivo||p.por.fora)this.soltar(f)}
    // relógios
    {const R=this.regra(f),rc=(R&&R.recarga?R.recarga(this,f):1)*f.mult('recK');for(let i=0;i<4;i++)f.cd[i]=Math.max(0,f.cd[i]-dt*rc)}
    if(f.fase>0){f.fase-=dt;f.iframes=Math.max(f.iframes,.1);if(f.fase<=0||!f.vivo){f.fase=0;f.iframes=Math.min(f.iframes,.1);this.emit({tipo:'faseSai',f,x:f.x,y:f.y})}}
    if(f.choque>0)f.choque-=dt;f.intervalo-=dt;f.iframes-=dt;f.trava-=dt;f.caido-=dt;if(!f.noAr)f.puloCd-=dt;f.esqGap-=dt;f.acordadoImune-=dt;f.poseFixa-=dt;
    if(f.esqCargas<ESQ_N){f.esqRec-=dt;if(f.esqRec<=0){f.esqCargas++;f.esqRec=f.esqCargas<ESQ_N?ESQ_CD:0}}
    if(f.item&&f.vivo){if(f.item==='leftovers'&&f.hp<f.st.hp){f.restoT+=dt;if(f.restoT>=1){f.restoT-=1;f.hp=Math.min(f.st.hp,f.hp+Math.max(1,Math.round(f.st.hp*.004)))}}
      if(f.item==='sitrus'&&!f.itemGasto&&f.hp<f.st.hp/2){f.itemGasto=true;f.hp=Math.min(f.st.hp,f.hp+Math.round(f.st.hp*.25));this.emit({tipo:'item',f,nome:ITEM_NOME.sitrus})}}
    if(f.conf>0)f.conf-=dt;for(const b of f.buffs)b.t-=dt;f.buffs=f.buffs.filter(b=>b.t>0&&!gasto(b));
    // condição
    if(f.cond&&f.vivo){f.condT-=dt;f.condTick+=dt;
      if(f.condTick>=1){f.condTick-=1;
        if(f.cond==='psn'&&f.hab==='POISONHEAL'){if(f.hp<f.st.hp){const v=Math.max(1,Math.round(f.st.hp*.02));f.hp=Math.min(f.st.hp,f.hp+v);this.emit({tipo:'dreno',f,v})}}
        else if((f.cond==='psn'||f.cond==='brn')&&!HB.semDanoIndireto(f)){const d=Math.max(1,Math.round(f.st.hp*DOT_K*(f.cond==='psn'?(f.tox?Math.min(.07,.012*f.tox++):.02):.015)));f.hp=Math.max(0,f.hp-d);this.emit({tipo:'dot',f,d,c:f.cond});
          if(f.hp<=0){const o=this.outro(f);o.kos++;this.nocaute(f,o)}}
        if(f.cond==='par'&&this.rnd()<.25){f.caido=.4;f.preparo=null;this.emit({tipo:'paralisou',f})}}
      if(f.condT<=0){if(f.cond==='slp')f.acordadoImune=5;f.cond=null}}
    // v116 Outrage e redemoinho (Whirlpool, Fire Spin…): o redemoinho prende, deixa lento e tira 1,2% por segundo
    if(f.furia&&f.vivo)this.passoFuria(f,dt);
    if(f.vortice){const v=f.vortice;v.t-=dt;v.tick+=dt;if(v.tick>=1&&f.vivo){v.tick-=1;if(!HB.semDanoIndireto(f)){const d=Math.max(1,Math.round(f.st.hp*.012));f.hp=Math.max(0,f.hp-d);this.emit({tipo:'dot',f,d,c:'vortice'});if(f.hp<=0){const o=this.outro(f);o.kos++;this.nocaute(f,o)}}}if(f.vortice&&(v.t<=0||!f.vivo))f.vortice=null}
    if(f.canal){const c=f.canal;c.t-=dt;f.poseFixa=Math.max(f.poseFixa,.1);if(!f.vivo||f.preso||f.cond==='slp'||f.cond==='frz')this.cortaCanal(f);else if(c.t<=0){f.canal=null;const g=f.golpes[c.i];if(g&&c.carga){this._carregado=1;try{this.disparar(f,c.i)}finally{this._carregado=0}}else if(g)this.aplicarEu(f,g)}}
    // preparo (aviso da IA)
    if(f.preparo){const p=f.preparo;p.t-=dt;const o=this.outro(f);
      if(p.t>p.tot*.15){const lead=p.g.forma==='proj'?hyp(o.x-f.x,o.y-f.y)/(369.9*K):p.g.forma==='melee'||p.g.forma==='dash'?p.t*.5+.1:p.t*.4;
        f.mira=Math.atan2(o.y+o.vy*lead*.6-f.y,o.x+o.vx*lead*.6-f.x)}
      if(p.t<=0){f.preparo=null;this.disparar(f,p.i)}}
    if(f.esqT>0){f.esqT-=dt;const u=1-Math.max(0,f.esqT)/ESQ,k=Math.pow(1-u,1.4);this.andando=true;this.mover(f,f.esqVx*k*dt,f.esqVy*k*dt);this.andando=false}
    // pulo da barrigada: sobe rápido, para no alto e despenca
    if(f.salto){const s=f.salto;s.t+=dt;const u=Math.min(1,s.t/s.tot),uh=u<.18?0:(u-.18)/.82;
      if(!s.chute&&u<.62){const o=this.outro(f),T=s.tot-s.t,Lm=this.mapa.limite,rr=Math.min(f.raio,30*K);if(o&&o.vivo&&!o.fora&&!this.oculto(o)){const dx=o.x+o.vx*T*.8-s.x1,dy=o.y+o.vy*T*.8-s.y1,n=hyp(dx,dy),v=Math.min(n,170*K*dt);if(n>1&&hyp(s.x1+dx/n*v-s.x0,s.y1+dy/n*v-s.y0)<=s.g.alc){s.x1=clamp(s.x1+dx/n*v,Lm.x0+rr,Lm.x1-rr);s.y1=clamp(s.y1+dy/n*v,Lm.y0+rr*.6,Lm.y1-4)}}}   // v162: na subida ainda corrige a queda
      f.x=s.x0+(s.x1-s.x0)*uh;f.y=s.y0+(s.y1-s.y0)*uh;f.vz=0;f.trava=Math.max(f.trava,.1);if(u>.18&&u<.9)this.escapa(f,.06);
      {const w=u<.18?0:(u-.18)/.82;f.z=s.alt*(w<.55?Math.sin(w/.55*Math.PI/2):Math.cos((w-.55)/.45*Math.PI/2))}if(u>=1){f.z=0;f.salto=null;f.trava=.3;if(!this.livre(f,f.x,f.y,0))this.desencalhar(f);if(s.chute)this.chutePousa(f,s.g);else this.pancada(f,s.g)}}
    // cavar: mergulha na terra (0,6 s), anda por baixo até o alvo (some e não leva golpe) e sai com tudo
    // 13/12 voar (Fly/Bounce): 0 sobe acelerando até sair da tela · 1 some no céu e a sombra persegue o rival · 2 a sombra para e pisca (0,35 s para fugir) · 3 cai em mergulho e acerta quem está embaixo
    else if(f.cava&&f.cava.modo==='rola')this.passoRola(f,f.cava,this.outro(f),dt);
    else if(f.cava&&f.cava.modo==='sombra')this.passoSombra(f,f.cava,this.outro(f),dt);
    else if(f.cava&&f.cava.modo==='voo'){const c=f.cava,o=this.outro(f);c.t+=dt;f.trava=Math.max(f.trava,.1);f.vz=0;this.escapa(f,c.fase===3?.05:.1);
      if(c.fase===0){const u=Math.min(1,c.t/.5);f.z=VOO_SOBE*u*u*u;if(u>=1){c.fase=1;c.t=0}}
      else if(c.fase===1){f.z=VOO_SOBE;const Lm=this.mapa.limite,ax=clamp(o.x+o.vx*.3,Lm.x0+20,Lm.x1-20),ay=clamp(o.y+o.vy*.3,Lm.y0+20,Lm.y1-8),dx=ax-f.x,dy=ay-f.y,d=hyp(dx,dy),v=440*K*dt;   // v162: mira onde o alvo vai estar
        if(d>v){f.x+=dx/d*v;f.y+=dy/d*v}else{f.x=ax;f.y=ay}if(d>2)f.dir=dirDe(dx,dy);
        if((c.t>=.6&&d<18*K)||c.t>=1.5){c.fase=2;c.t=0;this.emit({tipo:'vooMira',f,x:f.x,y:f.y})}}
      else if(c.fase===2){f.z=VOO_SOBE;{const Lm=this.mapa.limite,dx=o.x-f.x,dy=o.y-f.y,d=hyp(dx,dy),v=Math.min(d,80*K*dt);if(d>2&&!o.fora){f.x=clamp(f.x+dx/d*v,Lm.x0+20,Lm.x1-20);f.y=clamp(f.y+dy/d*v,Lm.y0+20,Lm.y1-8)}}if(c.t>=.35){c.fase=3;c.t=0;this.emit({tipo:'vooCai',f,x:f.x,y:f.y})}}
      else{const u=Math.min(1,c.t/.16);f.z=VOO_SOBE*(1-u*u);
        if(u>=1){f.z=0;f.cava=null;f.iframes=.12;f.trava=.45;f.pose='Queda';f.poseT=0;f.poseFixa=.45;f.puloCd=Math.max(f.puloCd,.4);this.emit({tipo:'vooPousa',f,x:f.x,y:f.y});
          if(o.vivo&&!o.fora&&o.z<=30*K&&hyp(o.x-f.x,o.y-f.y)<=58*K+o.raio*.5){const h0=o.hp;this.acertar(f,o,c.g,1);
            if(o.hp<h0&&o.vivo&&o.mob!=='pesado'){const a=Math.atan2(o.y-f.y,o.x-f.x)||0;o.kx+=Math.cos(a)*300*K;o.ky+=Math.sin(a)*300*K;o.vz=Math.max(o.vz,Math.sqrt(2*GRAV*60*K));o.z=Math.max(o.z,1);o.arremesso=true;o.arrVoa=false;o.caido=Math.max(o.caido,.5)}}
          for(const p of this.pedras)if(p.estado<2&&hyp(p.x-f.x,p.y-f.y)<p.r+45*K)this.danoPedra(p,c.g.pw*.5);
          const h=altura(this.mapa,f.x,f.y);if(h>=0)f.alt=h;if(!this.livre(f,f.x,f.y,0))this.desencalhar(f)}}}
    else if(f.cava){const c=f.cava,o=this.outro(f);c.t+=dt;f.trava=Math.max(f.trava,.1);
      if(c.fase===0){if(c.t>=.6){c.fase=1;c.t=0;f.sub=true}}
      else if(c.fase===1){this.escapa(f,.1);const dx=o.x-f.x,dy=o.y-f.y,d=hyp(dx,dy),v=380*K*dt,Lm=this.mapa.limite;
        if(d>v){f.x=clamp(f.x+dx/d*v,Lm.x0+20,Lm.x1-20);f.y=clamp(f.y+dy/d*v,Lm.y0+20,Lm.y1-8)}f.dir=dirDe(dx,dy);c.rT-=dt;if(c.rT<=0){c.rT=.07;this.emit({tipo:'rastro',f,x:f.x,y:f.y})}
        if(d<14*K||c.t>1.8){f.sub=false;f.cava=null;f.iframes=.15;f.trava=.5;f.pose='Emerge';f.poseT=0;f.poseFixa=.5;this.emit({tipo:'cavaSai',f,x:f.x,y:f.y,agua:c.agua});
          if(o.vivo&&o.z<=14&&hyp(o.x-f.x,o.y-f.y)<=60*K+o.raio*.5){const h0=o.hp;this.acertar(f,o,c.g,1);if(o.hp<h0&&o.vivo&&o.mob!=='pesado'){o.vz=Math.max(o.vz,Math.sqrt(2*GRAV*90*K));o.z=Math.max(o.z,1);o.arremesso=true;o.arrVoa=false;o.caido=Math.max(o.caido,.6)}}
          for(const p of this.pedras)if(p.estado<2&&hyp(p.x-f.x,p.y-f.y)<p.r+50*K)this.danoPedra(p,c.g.pw*.6);
          if(!this.livre(f,f.x,f.y,0))this.desencalhar(f)}}}
    // arrancada (dash)
    else if(f.dash){const d=f.dash;d.t-=dt;this.andando=true;this.mover(f,d.vx*dt,d.vy*dt);this.andando=false;for(const o of this.alvos(f,this.outro(f)))
      if(!d.acertou&&o.vivo&&!o.alto&&hyp(o.x-f.x,o.y-f.y)<=f.raio+o.raio+26*K&&Math.abs(o.alt-f.alt)<=.5){d.acertou=true;this.acertar(f,o,d.g,d.esc||1);this.zona(f,d.g,o.x,o.y,o)}
      if(d.t<=0){if(!d.acertou)for(const p of this.pedras){if(p.estado<2&&hyp(p.x-f.x,p.y-f.y)<p.r+f.raio+10){this.danoPedra(p,d.g.pw*.5);break}}f.dash=null}}
    else{this.andando=true;this.mover(f,f.vx*dt,f.vy*dt);this.andando=false}
    // empurrão
    if(Math.abs(f.kx)+Math.abs(f.ky)>2){this.mover(f,f.kx*dt,f.ky*dt);
      const pb=this.bateu;if(f.arremesso&&pb&&pb.alto&&hyp(f.kx,f.ky)>200){this.danoPedra(pb,70);this.emit({tipo:'bateuPedra',f,x:pb.x,y:pb.y});f.kx*=-.25;f.ky*=-.25}
      const k=Math.max(1-dt*(f.arremesso?(f.arrVoa?2.2:4.5):7),0);f.kx*=k;f.ky*=k}else{f.kx=f.ky=0}
    // pulo
    if((f.z>0||f.vz>0)&&!f.salto&&!(f.cava&&f.cava.modo==='voo')){if(f.voo>0){f.voo-=dt;if(f.caido>0)f.voo=0;if(f.voo>0)f.vz=(VOO_ALT-f.z)*5+GRAV*(this.mapa.grav||1)*dt}
      f.vz-=GRAV*(this.mapa.grav||1)*dt;   /* v135: mapa.grav (lua = gravidade baixa) */f.z+=f.vz*dt;if(f.z<=0){f.z=0;f.vz=0;f.voo=0;if(f.arremesso){f.arremesso=false;f.caido=Math.max(f.caido,.3);f.kx*=.3;f.ky*=.3;this.emit({tipo:'tombo',f})}else{f.puloCd=f.mob==='voa'?VOO_CD:PULO_CD;f.puloTot=f.puloCd}const h=altura(this.mapa,f.x,f.y);if(h>=0)f.alt=h;
      if(!this.livre(f,f.x,f.y,0))this.desencalhar(f);this.emit({tipo:'pousou',f})}}
  }
  desencalhar(f){for(let r=8;r<240;r+=8)for(let a=0;a<6.28;a+=.4){const x=f.x+Math.cos(a)*r,y=f.y+Math.sin(a)*r;const h=altura(this.mapa,x,y);
    if(h>=0){const alt=f.alt;f.alt=h;if(this.livre(f,x,y,0)){f.x=x;f.y=y;return}f.alt=alt}}}

  projeteis(dt){for(let i=this.proj.length-1;i>=0;i--){const p=this.proj[i];const ox=p.x,oy=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;p.dist+=hyp(p.vx,p.vy)*dt;
    let morre=p.dist>=p.max;const pd=this.bloqueio(ox,oy+(p.lift||0),p.x,p.y+(p.lift||0));
    if(pd){this.danoPedra(pd,p.g.pw*.6);morre=true;this.emit({tipo:'estoura',x:p.x,y:p.y,g:p.g})}
    const o=this.outro(p.dono),o0=o;
    if(p.hom&&o.vivo&&p.dist<p.max*(p.homTudo?1:.5)){const sp=hyp(p.vx,p.vy),ta=Math.atan2((o.y-o.z-o.raio*.6)-p.y,o.x-p.x),d=angDif(ta,Math.atan2(p.vy,p.vx)),m=Math.min(Math.abs(d),p.hom*dt)*Math.sign(d),a=Math.atan2(p.vy,p.vx)+m;p.vx=Math.cos(a)*sp;p.vy=Math.sin(a)*sp}   // v148: correção leve de rumo na 1a metade do voo (determinística)
    {const alvoZ=o.alto?o.z:0,lf=p.lift||0;if(alvoZ||lf){const dh=hyp(o.x-p.x,(o.y-o.raio*.6)-(p.y+lf)),nv=lf+(alvoZ-lf)*Math.min(1,hyp(p.vx,p.vy)*dt/Math.max(dh,1));p.y-=nv-lf;p.lift=nv}}   // v92: tiro sobe até quem voa (chega lá na mesma hora em que alcança)
    const pega=o=>o.vivo&&hyp(o.x-p.x,(o.y-o.z-o.raio*.6)-p.y)<(o.raio+p.r*1.35)*HB.raioTiro(this,p.dono,o);if(!morre)for(const o of this.alvos(p.dono,o0)){if(morre||!pega(o))continue;if(o.iframes>0){if(this.t<(o.esqAte||0)){this.emit({tipo:'desviou',f:o});}}else{this._pid=p.id;this.acertar(p.dono,o,p.g,1);this.zona(p.dono,p.g,o.x,o.y,o);this._pid=null;morre=true}}
    // v191: passou raspando ou chegou ao fim do alcance: estoura ali e pega quem está dentro da zona (a esquiva continua valendo; pedra protege)
    if(p.g.raioE&&!pd&&!p.morto){let perto=false;for(const q of this.alvos(p.dono,o0)){if(!q.vivo||q.alto||p._e&&p._e[q.lado])continue;if(q.iframes>0){(p._e||(p._e={}))[q.lado]=1;continue}const d=hyp(q.x-p.x,(q.y-q.raio*.6-p.y-(p.lift||0))/ZY),a=p._d&&p._d[q.lado];(p._d||(p._d={}))[q.lado]=d;if(a!==undefined&&d>a&&d<p.g.raioE*.8)perto=true}
      if(!morre&&perto||morre&&p.dist>=p.max){if(!morre||perto||this.alvos(p.dono,o0).some(q=>q.vivo&&hyp(q.x-p.x,(q.y-q.raio*.6-p.y)/ZY)<p.g.raioE))this.zona(p.dono,p.g,p.x,p.y+p.dono.raio*.6+(p.lift||0),null,0,p.id);morre=true}}
    // choque entre projéteis: parelhos se anulam; o mais forte segue, enfraquecido
    for(let j=i-1;j>=0&&!morre;j--){const q=this.proj[j];if(q.morto||q.dono.lado===p.dono.lado||hyp(q.x-p.x,q.y-p.y)>=(q.r+p.r)*1.25)continue;
      const a=this.forca(p.g,p.dono,q.g)*(p.fr||1),b=this.forca(q.g,q.dono,p.g)*(q.fr||1),mx=(p.x+q.x)/2,my=(p.y+q.y)/2;
      let res;if(Math.min(a,b)/Math.max(a,b)>.72){q.morto=true;morre=true;res={res:'anula'}}else if(a>b){q.morto=true;p.fr=(p.fr||1)*(1-b/a);res={res:'passa',gv:p.g.nome,lado:p.dono.lado}}else{morre=true;q.fr=(q.fr||1)*(1-a/b);res={res:'passa',gv:q.g.nome,lado:q.dono.lado}}
      this.choque(mx,my,p.g,q.g,Math.max(a,b)>90,res)}   // v159: o evento diz quem venceu, para a tela explicar
    // projétil contra feixe do rival: o feixe engole o projétil (salvo se for muito mais forte: corta o feixe)
    if(!morre)for(const F of this.f){const b=F.feixe;if(!b||F.lado===p.dono.lado||b.len<10)continue;const ux=Math.cos(b.ang),uy=Math.sin(b.ang),px=p.x-F.x,py=p.y-(F.y-F.raio*.6),u=px*ux+py*uy,lat=Math.abs(px*uy-py*ux);
      if(u>0&&u<b.len&&lat<b.g.larg*.8+p.r){const a=this.forca(p.g,p.dono,b.g)*(p.fr||1),fb=this.forca(b.g,F,p.g)*.8;morre=true;
        if(a>fb*1.6){F.feixe=null;F.trava=Math.min(F.trava,.2);this.choque(p.x,p.y,p.g,b.g,true,{res:'corta',gv:p.g.nome,lado:p.dono.lado})}
        else{b.len=Math.max(0,u-6);this.choque(p.x,p.y,p.g,b.g,a>60,{res:'engole',gv:b.g.nome,lado:F.lado})}}}
    if(morre||p.morto){if(p.g&&p.g.cat!=='S')this.chao(p.g,p.x,p.y,p.dono,34);this.proj.splice(i,1)}}
    this.proj=this.proj.filter(p=>!p.morto)}
  // ---------- choque entre golpes (10/12, pedido dele: "os golpes não estão se chocando") ----------
  // força = poder x atributo de quem lançou x vantagem de tipo de um golpe sobre o outro
  forca(g,dono,contra){const at=g.cat==='P'?dono.st.atk:dono.st.spa;return Math.max(g.pw,30)*(.6+at/250)*efetividade(g.t,[contra.t])*(dono.tipos.includes(g.t)?1.2:1)}
  choque(x,y,ga,gb,forte,extra){this.emit({tipo:'choque',x,y,ga,gb,forte,...extra});this.hitstop=Math.max(this.hitstop,forte?.14:.07)}
  // feixe contra feixe: a ponta de cada um para no ponto de contato, que anda para o lado mais fraco (apertar golpe empurra)
  parFeixes(){const Q=[0,2].flatMap(i=>[1,3].map(j=>[this.f[i],this.f[j]])).filter(([a,b])=>a.vivo&&b.vivo&&a.feixe&&b.feixe);return Q.find(([a,b])=>a.feixe.luta&&a.feixe.luta===b.feixe.luta)||Q.find(([a,b])=>this.outro(a)===b&&this.outro(b)===a)||[]}
  lutaFeixes(dt){const [A,B]=this.dupla?this.parFeixes():this.f;const a=A&&A.feixe,b=B&&B.feixe;
    if(!a||!b||!A.vivo||!B.vivo){if(this.dupla){for(const f of this.f)if(f.feixe)f.feixe.luta=null;return}for(const f of this.f)if(f&&f.feixe&&f.feixe.luta){const o=this.outro(f);if(!o.feixe){f.feixe.luta=null}}return}
    const D=hyp(B.x-A.x,B.y-A.y)||1,ang=Math.atan2(B.y-A.y,B.x-A.x);
    if(!a.luta){const frente=Math.abs(angDif(a.ang,ang))<.5&&Math.abs(angDif(b.ang,ang+Math.PI))<.5;
      if(!frente||a.len+b.len<D-A.raio-B.raio)return;
      const s0=clamp(a.len/(a.len+b.len),.2,.8);a.luta=b.luta={s:s0,t:0,fa:this.forca(a.g,A,b.g),fb:this.forca(b.g,B,a.g)};a.mash=b.mash=0;
      this.choque(A.x+Math.cos(ang)*D*s0,A.y+Math.sin(ang)*D*s0,a.g,b.g,true,{luta:true})}
    const L=a.luta;L.t+=dt;a.ang=ang;b.ang=ang+Math.PI;A.mira=a.ang;B.mira=b.ang;
    // 13/12 v112 (pedido dele: "a disputa está aleatória, independente de quem aperta mais rápido"): quem decide é o RITMO dos toques.
    // mash = toques recentes (cada toque soma 1 e o valor cai 80% por segundo: ~0,6 x toques por segundo). A força do golpe vira só um empurrãozinho.
    // IA aperta num ritmo fixo (5 por segundo, sem sorteio): o jogador vence apertando mais rápido que isso.
    for(const [F,bb] of [[A,a],[B,b]])if(F.ia){bb._iaT=(bb._iaT||0)+dt;if(bb._iaT>=.2){bb._iaT-=.2;bb.mash++}}
    const ma=a.mash,mb=b.mash,toque=(ma-mb)/(ma+mb+2),forca=(L.fa-L.fb)/(L.fa+L.fb)*.1;a.mash*=Math.pow(.2,dt);b.mash*=Math.pow(.2,dt);
    // disputa dura pelo menos 1,3 s (dá tempo de apertar); depois anda mais rápido
    L.s=clamp(L.s+(toque+forca)*dt*(L.t<1.3?.5:.9),L.t<1.3?.15:0,L.t<1.3?.85:1);
    // v128 (pedido dele: "os pokémons deveriam ser afastados lentamente pelo impacto"): o choque empurra os dois para trás devagar; quem está perdendo recua mais
    {const ux=Math.cos(ang),uy=Math.sin(ang),pa=(8+18*(1-L.s))*K*dt,pb=(8+18*L.s)*K*dt;this.andando=true;this.mover(A,-ux*pa,-uy*pa);this.mover(B,ux*pb,uy*pb);this.andando=false}
    a.len=Math.max(0,D*L.s);b.len=Math.max(0,D*(1-L.s));
    // a luta segura a duração dos feixes até 3 s
    a.t=Math.min(a.t,a.g.dur-.05);b.t=Math.min(b.t,b.g.dur-.05);A.trava=Math.max(A.trava,.15);B.trava=Math.max(B.trava,.15);A.poseFixa=Math.max(A.poseFixa||0,.2);B.poseFixa=Math.max(B.poseFixa||0,.2);
    const cx=A.x+Math.cos(ang)*D*L.s,cy=A.y+Math.sin(ang)*D*L.s;L.x=cx;L.y=cy;
    let venc=null;if(L.s>=.93)venc=A;else if(L.s<=.07)venc=B;else if(L.t>=3)venc=Math.abs(L.s-.5)<.08?'empate':L.s>.5?A:B;
    if(!venc)return;
    A.feixe=null;B.feixe=null;
    if(venc==='empate'){this.choque(cx,cy,a.g,b.g,true,{explode:true});this.acertar(B,A,b.g,.45);this.acertar(A,B,a.g,.45)}
    else{const perd=venc===A?B:A,gv=venc===A?a.g:b.g;this.choque(perd.x,perd.y-perd.raio*.6,gv,gv,true,{venceu:venc.lado,gv:gv.nome});this.acertar(venc,perd,gv,1.25)}}
  feixes(dt){this.lutaFeixes(dt);for(const f of this.f){const b=f.feixe;if(!b)continue;b.t+=dt;if(!b.luta)b.len=Math.min(b.g.alc,b.len+760*K*dt);
    if(b.luta){if(b.t>=b.g.dur)f.feixe=null;continue}
    const o=this.outro(f);const alvoAng=Math.atan2(o.y-f.y,o.x-f.x);b.zAlvo=(b.zAlvo||0)+((o.alto?o.z:0)-(b.zAlvo||0))*Math.min(1,dt*10);   // v92: o feixe inclina até quem voa alto (só visual)
    const d=angDif(alvoAng,b.ang);b.ang+=clamp(d,-1.5*dt,1.5*dt);f.mira=b.ang;
    // ponta para em pedra alta
    const fx=f.x+Math.cos(b.ang)*b.len,fy=f.y+Math.sin(b.ang)*b.len,pd=this.bloqueio(f.x,f.y,fx,fy);
    if(pd){b.len=Math.max(0,hyp(pd.x-f.x,pd.y-f.y)-pd.r*.6);this.danoPedra(pd,b.g.pw*.8*dt)}
    const lista=this.alvos(f,o);b.ref=null;if(pd&&pd.reflete&&pd.estado<2&&b.len>0){const a2=Math.atan2(o.y-pd.y,o.x-pd.x),rx=pd.x+Math.cos(a2)*(pd.r+10),ry=pd.y+Math.sin(a2)*(pd.r+10);   /* v135: ricochete no cristal */
      let l2=Math.min(b.g.alc*.8,hyp(o.x-rx,o.y-ry)+o.raio);const p2=this.bloqueio(rx,ry,rx+Math.cos(a2)*l2,ry+Math.sin(a2)*l2);if(p2&&p2!==pd)l2=Math.max(0,hyp(p2.x-rx,p2.y-ry)-p2.r*.6);
      b.ref={x:rx,y:ry,ang:a2,len:l2};if(!b.refAvisou){b.refAvisou=1;this.emit({tipo:'zonaAviso',f,txt:'RICOCHET!',cor:'#9FE8FF'})}}
    b.tick-=dt;if(b.tick<=0){b.tick=FEIXE_PERIODO;for(const o of lista){const ux=Math.cos(b.ang),uy=Math.sin(b.ang),px=o.x-f.x,py=o.y-f.y,u=px*ux+py*uy,lat=Math.abs(px*uy-py*ux);
      const R2=b.ref;let naRef=false;if(R2){const vx=Math.cos(R2.ang),vy=Math.sin(R2.ang),qx=o.x-R2.x,qy=o.y-R2.y,u2=qx*vx+qy*vy;naRef=u2>0&&u2<=R2.len+o.raio&&Math.abs(qx*vy-qy*vx)<=b.g.larg+o.raio}
      if(naRef||u>0&&u<=b.len+o.raio&&lat<=b.g.larg+o.raio){if(o.iframes>0&&this.t>=(o.esqAte||0))b.tick=.05; // alvo ainda invulnerável: tenta de novo logo, o pulso não se perde
        else this.acertar(f,o,b.g,FEIXE_TOTAL/Math.max(1,Math.ceil(b.g.dur/FEIXE_PERIODO)))}}}
    if(b.t>=b.g.dur){f.feixe=null}}}

  // ---------- evento da Pedreira: deslizamento de pedras ----------
  eventos(dt){
    if(!this.evAtivo&&this.t>=this.evProx&&this.t<this.tempoMax-6){this.evAtivo={t:0,marcas:[],fila:[]};this.evProx+=this.evIntervalo;this.emit({tipo:'evento',nome:this.mapa.evento==='erupcao'?'ERUPTION':'ROCKSLIDE'});
      const ordem=[];for(let k=0;k<this.evPedras;k++)for(const f of this.f)ordem.push({f,k});
      ordem.forEach((o,i)=>this.evAtivo.fila.push({quando:3+i*.3,...o}))}
    const e=this.evAtivo;if(!e)return;e.t+=dt;
    for(let i=e.fila.length-1;i>=0;i--){const q=e.fila[i];if(e.t>=q.quando){e.fila.splice(i,1);const pos=this.posMarca(q.f,q.k,e.marcas);if(pos)e.marcas.push({...pos,t:0,fica:q.k===1})}}
    for(const m of e.marcas){if(m.batida)continue;m.t+=dt;if(m.t>=1.5){m.batida=true;this.bater(m)}}
    this.marcas=e.marcas.filter(m=>!m.batida);
    if(!e.fila.length&&e.marcas.every(m=>m.batida))this.evAtivo=null}
  posMarca(f,k,marcas){const R=30*K;for(let n=0;n<14;n++){let x=f.x,y=f.y;if(k>0||n>0){const a=this.rnd()*6.28,d=(56+this.rnd()*100)*K;x+=Math.cos(a)*d;y+=Math.sin(a)*d*.75}
      const h=altura(this.mapa,x,y),L=this.mapa.limite;if(h<0||h===.5||(this.mapa.lava&&emLava(this.mapa,x,y,this.pocas))||x<L.x0+R||x>L.x1-R||y<L.y0+R||y>L.y1-R/2)continue;
      if(marcas.some(m=>hyp(m.x-x,m.y-y)<1.9*R))continue;return {x,y,R}}return null}
  bater(m){if(this.mapa.evento==='erupcao')return this.baterLava(m);this.emit({tipo:'pedraCai',x:m.x,y:m.y,R:m.R});
    for(const f of this.f){if(!f.vivo||f.iframes>0||f.z>20)continue;const d=hyp(f.x-m.x,(f.y-m.y)/.58);if(d<=m.R+f.raio*.3){
      const dano=Math.min(Math.round(f.st.hp*.12),f.hp-1);if(dano>0){f.hp-=dano;this.emit({tipo:'acerto',f:null,alvo:f,dano,ef:1,x:f.x,y:f.y-f.raio*.7,evento:1})}
      f.caido=Math.max(f.caido,.42);const a=Math.atan2(f.y-m.y,f.x-m.x);f.kx=Math.cos(a)*140*K;f.ky=Math.sin(a)*140*K}}
    for(const p of this.pedras)if(p.estado<2&&hyp(p.x-m.x,p.y-m.y)<=p.r+12)this.danoPedra(p,140);
    if(m.fica){const h=altura(this.mapa,m.x,m.y);const livre=h===0&&!this.pedras.some(p=>p.estado<2&&hyp(p.x-m.x,p.y-m.y)<p.r+26)&&this.pedras.filter(p=>p.estado<2).length<40;
      if(livre){const p={x:m.x,y:m.y,r:28,id:this.pedras.length,alto:false,hpMax:70,hp:70,estado:0,nova:true};this.pedras.push(p);
        for(const f of this.f)if(hyp(f.x-p.x,f.y-p.y)<p.r+f.raio)this.desencalhar(f)}}}

  // erupção: bomba de lava cai, machuca (Fogo não sofre) e deixa uma poça de lava por 15 s, que depois vira crosta de pedra
  baterLava(m){this.emit({tipo:'lavaCai',x:m.x,y:m.y,R:m.R});
    for(const f of this.f){if(!f.vivo||f.iframes>0||f.z>20)continue;const d=hyp(f.x-m.x,(f.y-m.y)/.58);if(d<=m.R+f.raio*.3){
      const dano=natT(f).includes('FIRE')?0:Math.min(Math.round(f.st.hp*.12),f.hp-1);if(dano>0){f.hp-=dano;this.emit({tipo:'acerto',f:null,alvo:f,dano,ef:1,x:f.x,y:f.y-f.raio*.7,evento:1})}
      f.caido=Math.max(f.caido,.42);const a=Math.atan2(f.y-m.y,f.x-m.x);f.kx=Math.cos(a)*160*K;f.ky=Math.sin(a)*160*K;if(dano>0&&this.rnd()<.2)this.condicao(f,'brn',null)}}
    for(const p of this.pedras)if(p.estado<2&&hyp(p.x-m.x,p.y-m.y)<=p.r+12)this.danoPedra(p,140);
    this.pocas.push({x:m.x,y:m.y,r:34*K,t:0,dur:15,id:this.idSeq++})}
  passoPocas(dt){for(const p of this.pocas){p.t+=dt;
      if(p.t>=p.dur&&!p.crosta){p.crosta=true;const livre=!this.pedras.some(q=>q.estado<2&&hyp(q.x-p.x,q.y-p.y)<q.r+26)&&this.pedras.filter(q=>q.estado<2).length<40;
        if(livre){const q={x:p.x,y:p.y,r:28,id:this.pedras.length,alto:false,hpMax:70,hp:70,estado:0,nova:true,crosta:true};this.pedras.push(q);for(const f of this.f)if(f&&hyp(f.x-q.x,f.y-q.y)<q.r+f.raio)this.desencalhar(f)}}}
    this.pocas=this.pocas.filter(p=>!p.crosta||p.t<p.dur+.5)}

  // ---------- caminho seco (Tide Pool) ----------
  cortaAgua(x0,y0,x1,y1){const d=hyp(x1-x0,y1-y0),n=Math.ceil(d/14);for(let i=1;i<n;i++){const u=i/n;if(emAgua(this.mapa,x0+(x1-x0)*u,y0+(y1-y0)*u))return true}return false}
  // próximo ponto do caminho: alcançável em linha seca e que encurta a volta até o rival
  rumoSeco(f,o){let best=null,nota=1e9;for(const w of this.mapa.caminho){const dw=hyp(w.x-f.x,w.y-f.y);if(dw<26*K||this.cortaAgua(f.x,f.y,w.x,w.y))continue;
      const resto=this.cortaAgua(w.x,w.y,o.x,o.y)?this.restoCaminho(w,o):hyp(o.x-w.x,o.y-w.y);const nt=dw+resto;if(nt<nota){nota=nt;best=w}}return best}
  restoCaminho(w,o){const C=this.mapa.caminho,i=C.indexOf(w);let melhor=1e9;for(const dir of [-1,1]){let tot=0,a=w;for(let j=i+dir;j>=0&&j<C.length;j+=dir){tot+=hyp(C[j].x-a.x,C[j].y-a.y);a=C[j];if(!this.cortaAgua(a.x,a.y,o.x,o.y)){melhor=Math.min(melhor,tot+hyp(o.x-a.x,o.y-a.y));break}}}return melhor}

  // ---------- IA ----------
  ia(f,dt){if(!f.vivo)return;const o=this.outro(f),nv=(f._bd&&f._bd.ia!=null?f._bd.ia:.5)-.5,esq=1+nv*.9;   // v162: nível da IA (0 a 1; .5 = como era): desvia mais, espera menos e escolhe melhor o golpe
    if(!o.vivo){f.vx*=.9;f.vy*=.9;return}const d=hyp(o.x-f.x,o.y-f.y);
    if(!(this.dupla&&f.lado===0&&!this.f[0].ia)&&this.podeEspecial(f)&&(f.espOk||!this.times[f.lado].some(x=>x.espOk&&x.hp>0)&&(f.gmaxOk?f.hp>f.st.hp*.2:this.teraVale(f,o)))&&d<520&&this.rnd()<dt*.9)this.especial(f);   // CPU usa o especial logo que a barra enche (com um respiro aleatório)
    f.iaPausa-=dt;f.iaT-=dt;f.iaLadoT-=dt;
    if(this.oculto(o)&&d>80*K){let m=f.iaVisto;if(!m||hyp(m.x-f.x,m.y-f.y)<40*K){const Lm=this.mapa.limite;m=f.iaVisto={x:Lm.x0+60+this.rnd()*(Lm.x1-Lm.x0-120),y:Lm.y0+40+this.rnd()*(Lm.y1-Lm.y0-80)}}
      const a=hyp(m.x-f.x,m.y-f.y)||1,v=f.vel*1.15*this.multVel(f)*.8,k=Math.min(dt*12,1)*this.aderencia(f);if(f.trava<=0&&f.caido<=0){f.vx+=((m.x-f.x)/a*v-f.vx)*k;f.vy+=((m.y-f.y)/a*v-f.vy)*k}if(hyp(f.vx,f.vy)>20)f.dir=dirDe(f.vx,f.vy);return}
    f.iaVisto={x:o.x,y:o.y};
    // contra-ataque de anime (v186: responde bem mais, para os golpes se chocarem): vê o golpe de longe vindo e devolve o seu; no corpo a corpo, investe junto
    f.iaContraCd=(f.iaContraCd||0)-dt;
    if(f.iaContraCd<=0&&!f.preparo&&this.podeAgir(f)){const og=o.preparo&&o.preparo.g,longe=g=>g&&g.cat!=='S'&&(g.forma==='proj'||g.forma==='feixe'),pj=this.proj.find(p=>p.dono.lado!==f.lado&&p.g.cat!=='S'&&hyp(p.x-f.x,p.y-f.y)<330*K&&p.dist<200*K),
        vem=pj||(o.feixe&&o.feixe.t<.35&&!o.feixe.luta)||(longe(og)&&o.preparo.t<.16),corpo=!vem&&((o.dash&&d<260*K)||(o.corpoT&&this.t-o.corpoT.t<.06&&d<130*K)||(og&&(og.forma==='melee'||og.forma==='dash')&&o.preparo.t<.05&&d<og.alc+60*K));
      if(vem||corpo){const T=f.golpes.map((g,i)=>i).filter(i=>f.cd[i]<=0&&f.golpes[i].cat!=='S'),ops=T.filter(i=>longe(f.golpes[i])),ops2=T.filter(i=>f.golpes[i].forma==='melee'||f.golpes[i].forma==='dash');let i=null;
        if(vem&&ops.length)i=(o.feixe||og&&og.forma==='feixe'?ops.find(i=>f.golpes[i].forma==='feixe'):null)??ops[0];else if(corpo&&ops2.length)i=ops2[0];else if(pj&&ops2.length){if(hyp(pj.x-f.x,pj.y-f.y)<150*K)i=ops2[0];else i=-1}
        if(i!==-1){f.iaContraCd=i==null?.6:1.8;if(i!=null&&this.rnd()<(corpo?.5:.8)*esq){f.intervalo=0;f.iaPlano=null;this.pedirGolpe(f,i,true)}}}}
    if(f.iaLadoT<=0){f.iaLadoT=1.3+this.rnd()*1.3;if(this.rnd()<.55)f.iaLado*=-1}
    if(f.iaPlano==null||f.iaT<=0||f.cd[f.iaPlano]>2.5){f.iaPlano=this.escolher(f,o);f.iaT=2+this.rnd()*2.5}
    const g=f.golpes[f.iaPlano];
    // distância preferida
    let pref={melee:f.raio+o.raio+18,dash:g.alc*.8,onda:g.alc*.7,cone:g.alc*.7,feixe:g.alc*.62,si:220*K,raio:235*K,proj:235*K,area:235*K}[g.forma]||152*K;   // v185: quem ataca de longe luta de longe
    if(f.cd[f.iaPlano]>.8)pref=Math.max(pref,230*K);
    if(f.toca>0||f.mergulho>0){pref=0;if(d<40*K&&(f.toca>0?f.toca<TOCA_DUR-.3:f.mergulho<MERG_DUR-.3)){if(f.toca>0)f.toca=1e-4;else f.mergulho=1e-4}}   // v95: por baixo até o rival e sai atacando
    const ux=(o.x-f.x)/(d||1),uy=(o.y-f.y)/(d||1);let mx=0,my=0;
    if(d>pref+24){mx=ux;my=uy}else if(d<pref-24){mx=-ux;my=-uy}
    // órbita + zigue-zague
    if(this.empe&&Math.abs(ux)>.5)f.iaLado=ux*(uy>=0?1:-1)>0?-1:1;   // v185: no celular em pé o rival procura ficar acima ou abaixo de você: a luta usa a altura da tela e a câmera chega mais perto
    const orb=(f.preparo?.25:.85)*(this.empe&&Math.abs(ux)>.5?2.2:1);mx+=-uy*f.iaLado*orb;my+=ux*f.iaLado*orb;
    // v186: anda em arrancadas com um respiro entre elas (antes rodeava tremendo, sem parar): na distância certa, para e encara; depois salta para outro lado
    f.iaRit=(f.iaRit||0)-dt;if(f.iaRit<=0){f.iaPara=!f.iaPara;f.iaRit=f.iaPara?.3+this.rnd()*.4:.42+this.rnd()*.4;if(!f.iaPara){f.arranca=.22;if(!f.preparo&&f.trava<=0&&f.caido<=0)this.emit({tipo:'arranca',f})}}
    f.arranca=Math.max(0,(f.arranca||0)-dt);if(f.iaPara&&d>pref-60*K&&d<pref+90*K&&!(this.empe&&Math.abs(ux)>.8))mx=my=0;
    // foge de marcas de pedra
    for(const m of this.marcas){const dm=hyp(f.x-m.x,f.y-m.y);if(dm<m.R+f.raio*.3+10*K+20&&1.5-m.t<=1.1&&((m.x*7+m.y)%10)/10<.8){mx=(f.x-m.x)/(dm||1)*2;my=(f.y-m.y)/(dm||1)*2}}
    // não recua para dentro da parede/canto: perto do limite, o recuo vira deslize para o centro (10/12: "pokémon ficando preso no canto")
    if(mx*ux+my*uy<.2){const Lm=this.mapa.limite,mg=80*K;if(f.x<Lm.x0+mg&&mx<0)mx=.5;if(f.x>Lm.x1-mg&&mx>0)mx=-.5;if(f.y<Lm.y0+mg*.6&&my<0)my=.5;if(f.y>Lm.y1-mg*.6&&my>0)my=-.5;const O=this.mapa.oval;if(O&&!noOval(this.mapa,f.x,f.y,mg)&&mx*(f.x-O.x)/O.rx+my*(f.y-O.y)/O.ry>0){const a=hyp(O.x-f.x,O.y-f.y)||1;mx=(O.x-f.x)/a+mx*.4;my=(O.y-f.y)/a+my*.4}}
    if(f.iaFuga>0){f.iaFuga-=dt;mx=Math.cos(f.iaFugaAng);my=Math.sin(f.iaFugaAng)}
    // não entra na lava (quem não é de Fogo); se estiver nela, sai pelo lado mais perto
    const liq=f.mob==='voa'?null:this.mapa.lava?(natT(f).includes('FIRE')?null:'lava'):this.mapa.agua?(natT(f).includes('WATER')?null:'agua'):null;
    if(liq==='agua'&&this.mapa.caminho&&f.z<=.5&&(mx*ux+my*uy>0||d>pref+24)&&this.cortaAgua(f.x,f.y,o.x,o.y)){const w=this.rumoSeco(f,o);if(w){const a=hyp(w.x-f.x,w.y-f.y)||1;mx=(w.x-f.x)/a;my=(w.y-f.y)/a}}
    const ruimZ=!liq&&f.mob!=='voa'&&this.mapa.zonas&&this.mapa.regras?(x,y)=>{const z=zonaEm(this.mapa,x,y),R=z&&this.mapa.regras[z];return !!(R&&R.evitar&&R.evitar(this,f))}:null;
    if(liq||ruimZ){const ruim=liq==='lava'?(x,y)=>emLava(this.mapa,x,y,this.pocas):liq==='agua'?(x,y)=>emAgua(this.mapa,x,y):ruimZ;
      if(ruim(f.x,f.y)){let best=null;for(const r of [40,80,140,220,320,450]){for(let a=0;a<6.28;a+=.3){const x=f.x+Math.cos(a)*r*K,y=f.y+Math.sin(a)*r*K,Lm=this.mapa.limite;if(x>Lm.x0+20&&x<Lm.x1-20&&y>Lm.y0+10&&y<Lm.y1-10&&!ruim(x,y)){best=a;break}}if(best!=null)break}if(best!=null){mx=Math.cos(best);my=Math.sin(best)}}
      else{const n0=hyp(mx,my)||1,L0=34*K;if(ruim(f.x+mx/n0*L0,f.y+my/n0*L0)){const op=[[-my,mx],[my,-mx],[-mx,-my]];for(const [a,b] of op)if(!ruim(f.x+a/n0*L0,f.y+b/n0*L0)){mx=a;my=b;break}}}}
    const n=Math.max(hyp(mx,my),.35);mx/=n;my/=n;
    const preso=f.trava>0||f.caido>0||f.esqT>0||!!f.canal||f.cond==='slp'||f.cond==='frz';
    const v=f.vel*1.15*this.multVel(f)*(f.feixe?.5:1)*(f.noAr?1.25:1)*(f.preparo?.35:f.arranca>0?1.55:1);
    const k=Math.min(dt*12,1)*(f.noAr?1:this.aderencia(f));if(!preso){f.vx+=(mx*v-f.vx)*k;f.vy+=(my*v-f.vy)*k}else{f.vx*=.8;f.vy*=.8}
    if(!f.preparo&&!f.feixe){const sp=hyp(f.vx,f.vy);if(sp>20&&(f.vx*ux+f.vy*uy)/sp>.35||sp>20&&d>420*K)f.dir=dirDe(f.vx,f.vy);else if(!this.oculto(o))f.dir=dirDe(ux,uy)}   // v186: de lado, para trás ou parado, encara o rival
    else if(f.preparo||f.feixe)f.dir=dirDe(Math.cos(f.mira),Math.sin(f.mira));
    // preso em quina: pula
    const vel=hyp(f.vx,f.vy);if(vel>30&&!preso){f.iaPreso=(f.iaUltX!=null&&hyp(f.x-f.iaUltX,f.y-f.iaUltY)<vel*dt*.25)?f.iaPreso+dt:0}f.iaUltX=f.x;f.iaUltY=f.y;
    if(f.iaPreso>.3){if(f.mob!=='pesado')this.pular(f);f.iaPreso=0;f.iaPresoN=(f.iaPresoN||0)+1;if(f.iaPresoN>=2){f.iaPresoN=0;
      // saída: a direção LIVRE (sem pedra/parede/lava por 70 px) mais parecida com "rumo ao centro"
      const Lm=this.mapa.limite,des=Math.atan2((Lm.y0+Lm.y1)/2-f.y,(Lm.x0+Lm.x1)/2-f.x);let best=null,nota=-9;
      for(let a=0;a<6.28;a+=Math.PI/8){let ok=true;for(const d of [20,45]){const x=f.x+Math.cos(a)*d*K,y=f.y+Math.sin(a)*d*K;if(!this.livre(f,x,y,0)||(liq==='lava'&&emLava(this.mapa,x,y,this.pocas))||(liq==='agua'&&emAgua(this.mapa,x,y))){ok=false;break}}
        if(ok){const nt=Math.cos(a-des);if(nt>nota){nota=nt;best=a}}}
      if(best!=null){f.iaFuga=.8;f.iaFugaAng=best}}}
    if((f.fluido==='agua'&&natT(f).includes('WATER')&&!(f.mergulho>0)||this.podeCavar(f)&&!(f.toca>0))&&f.puloCd<=0&&((o.preparo&&o.preparo.t<.5&&this.rnd()<dt*5)||(o.feixe&&this.rnd()<dt*6)||(o.dash&&this.rnd()<dt*6)||(d<130*K&&this.rnd()<dt*1.5)||(this.proj.some(p=>p.dono===o&&hyp(p.x-f.x,p.y-f.y)<120*K)&&this.rnd()<dt*6)))this.pular(f);   // v93: tipo Água na água mergulha para escapar
    // v198: a máquina também esquiva, com a mesma espera. Sorteia uma vez só por ameaça (tiro, investida, feixe ou preparo), para não virar esquiva o tempo todo
    if(f.esqCargas>0&&f.esqT<=0&&!f.preparo&&!f.feixe){const am=this.proj.find(p=>p.dono===o&&hyp(p.x-f.x,p.y-f.y)<125*K)||(o.dash&&d<220*K?o.dash:null)||(o.preparo&&o.preparo.t<.14&&d<(o.preparo.g.alc||200)+f.raio+60*K?o.preparo:null)||(o.feixe&&d<(o.feixe.g&&o.feixe.g.alc||300)+f.raio?o.feixe:null);
      if(am&&f._esqAm!==am){f._esqAm=am;if(this.rnd()<ESQ_IA*esq)this.esquivar(f,0,0)}}
    if(f.movEsp&&f.puloCd<=0&&!f.noAr&&!(f.fase>0)&&((o.preparo&&o.preparo.t<.45&&d<(o.golpes[o.preparo.i].alc||200)+f.raio+60*K&&this.rnd()<dt*4)||(o.feixe&&this.rnd()<dt*5)||(o.dash&&d<220*K&&this.rnd()<dt*5)||(this.proj.some(p=>p.dono===o&&hyp(p.x-f.x,p.y-f.y)<110*K)&&this.rnd()<dt*5)||(f.movEsp==='tele'&&d<70*K&&f.hp<f.st.hp*.6&&this.rnd()<dt*1.2)))this.pular(f);   // v128: teleporte/fase para escapar
    else if(f.mob==='voa'&&!f.movEsp&&f.puloCd<=0&&!f.noAr){const gp=o.preparo&&o.golpes[o.preparo.i],chao=g2=>g2&&CHAO[g2.forma];   // v92: foge para o alto de golpe de chão
      if((gp&&chao(gp)&&o.preparo.t<.5&&this.rnd()<dt*1.6)||(o.dash&&this.rnd()<dt*1.6)||(d<120*K&&chao(o.golpes[o.iaPlano||0])&&this.rnd()<dt*.5)||(f.hp<f.st.hp*.5&&this.rnd()<dt*.15))this.pular(f)}   // v192: voar agora livra do golpe, então a máquina usa bem menos
    // atacar
    // atolado em líquido que não é o seu: a IA primeiro sai, depois ataca
    if(f.iaPausa<=0&&f.cd[f.iaPlano]<=0&&this.podeAgir(f)&&!(this.golpeT&&this.t-this.golpeT[1-f.lado]<VEZ)&&(!o.preparo||g.ef&&g.ef.rebate)&&!(f.fluido&&!this.nativo(f,f.fluido))){const al=g.alc;
      const noAlc=g.forma==='si'?true:(g.forma==='melee'||g.forma==='dash'||g.forma==='prende')?d<=al+f.raio+24:g.forma==='cavar'?d<=al&&d>90*K:(g.forma==='onda'||g.forma==='cone')?d<=al+o.raio:d<=al;
      const vis=g.forma==='si'||g.forma==='onda'||!this.bloqueio(f.x,f.y,o.x,o.y);
      if(noAlc&&vis&&!(o.alto&&CHAO[g.forma])&&this.rnd()<dt*3*(1+nv)){this.pedirGolpe(f,f.iaPlano);
        f.iaPausa=({melee:1.1,dash:1.1,si:1.9,prende:1.1}[g.forma]||1.6)*.38*(1-nv*.8);f.iaPlano=null}}
  }
  escolher(f,o){let tot=0;const p=f.golpes.map((g,i)=>{if(f.cd[i]>2.5||f.item==='assaultvest'&&g.cat==='S')return 0;
      if(g.cat==='S'){const e=g.ef||{};if(g.forma==='si'){if(e.rebate){const gp=o.preparo&&o.golpes[o.preparo.i];return gp&&gp.cat===e.rebate||o.dash&&e.rebate==='P'||o.feixe&&o.feixe.g.cat===e.rebate||this.proj.some(p=>p.dono===o&&p.g.cat===e.rebate)?1.3:.03}if(e.transf)return f.transf?0:3;if(e.prot)return this.proj.some(p=>p.dono===o)||o.dash||o.preparo?.9:.04;
          if(e.cur&&!Object.keys(e.eu||{}).length)return f.hp<f.st.hp*.35?(e.dorme?1:2.4):f.hp<f.st.hp*.6?(e.dorme?.4:1.1):0.01;if(e.custo&&f.hp<f.st.hp*.6)return 0.01;return f.buffs.some(b=>b.nome===g.nome)?0.05:.5}
        if(['slp','par','brn','psn','frz'].some(k=>e[k]))return o.cond?0.02:.35;if(e.cnf&&o.conf>0)return 0.02;if(e.ele&&o.buffs.some(b=>b.nome===g.nome+'↓'))return 0.03;return .3}
      const ef=efetividade(g.t,o.tipos),stab=f.tipos.includes(g.t)?1.5:1;return (1+g.pw/100)*Math.pow(ef*stab,1.4*(1+((f._bd&&f._bd.ia!=null?f._bd.ia:.5)-.5)*1.4))});
    for(const v of p)tot+=v;let r=this.rnd()*tot;for(let i=0;i<4;i++){r-=p[i];if(r<=0)return i}return 0}

  // ---------- pose para o desenho ----------
  animar(dt){for(const f of this.f){f.poseT+=dt;let quer;
    if(!f.vivo)quer='Desmaia';else if(f.cond==='slp')quer='Sleep';else if(f.cond==='frz')quer='Hurt';
    else if(f.preso)quer='Preso';else if(f.prendendo)quer='Prende';
    else if(f.cava&&f.cava.modo==='rola')quer='Gira';
    else if(f.cava&&f.cava.modo==='sombra')quer=f.cava.fase===2?'Golpe':'Afunda';
    else if(f.salto&&f.salto.chute){const u=f.salto.t/f.salto.tot;quer=u<.18?'Folego':u<.7?'Salta':'Golpe'}
    else if(f.cava&&f.cava.modo==='voo')quer=f.cava.fase===0?'Salta':f.cava.fase===3?'Queda':'Voa';
    else if(f.cava)quer=f.cava.fase===0?'Mergulha':'Gira';
    else if(f.salto){const u=f.salto.t/f.salto.tot;quer=u<.18?'Folego':u<.6?'Salta':'Queda'}
    else if(f.feixe)quer='Shoot';else if(f.preparo||f.canal)quer='Charge';else if(f.arremesso)quer='Arremessado';
    else if(f.noAr&&f.mob==='voa')quer='Voa';else if(f.esqT>0||f.noAr)quer='Hop';
    else if(f.caido>0||(f.trava>0&&hyp(f.kx,f.ky)>40&&!(f.poseFixa>0)))quer='Caido';   /* v134: o avanço do próprio golpe não vira pose de dor */else if(f.poseFixa>0)quer=f.pose;
    else quer=hyp(f.vx,f.vy)>(f.pose==='Walk'?8:18)?'Walk':'Idle';   // histerese: não pisca entre andar e parar na freada
    if(quer!==f.pose){f.pose=quer;f.poseT=0}}}
}
const gasto=b=>(b.cargasAtk!==undefined||b.cargasSpa!==undefined)&&!(b.cargasAtk>0)&&!(b.cargasSpa>0)&&!b.vel&&!b.recebeP&&!b.recebeE&&!b.recebeMais;
export function dirDe(dx,dy){if(!dx&&!dy)return 0;const o=Math.round(Math.atan2(dy,dx)/(Math.PI/4));return [2,1,0,7,6,5,4,3][(o+8)%8]}

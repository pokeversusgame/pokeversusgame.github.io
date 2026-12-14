// treinadores.js — v132 (pedido dele 14/12: "implementemos os treinadores, com opção de editar o treinador").
// Arte: sprites de treinador do Fire Ash (jogo.nosync/Graphics/Trainers), recortados em treinadores/<id>.png.
// O seu: 16 roupas grátis (menino e menina) + 17 roupas de campeão compradas com moedas. Rival da Arena: classe pelo tipo do time dele.
export const TAM = {"c_bede":[88,152],"c_bianca":[98,142],"c_blue":[84,154],"c_brendan":[68,138],"c_calem":[98,138],"c_cheren":[76,152],"c_elio":[76,136],"c_hop":[106,138],"c_leaf":[78,136],"c_marnie":[84,142],"c_may":[76,136],"c_nate":[78,144],"c_red":[84,144],"c_rosa":[80,134],"c_selene":[82,134],"c_serena":[80,140],"c_silver":[76,142],"f0":[90,142],"f1":[90,146],"f2":[90,146],"f3":[72,148],"f4":[84,150],"f5":[90,150],"f6":[90,150],"f7":[86,142],"m0":[72,140],"m1":[72,128],"m2":[78,128],"m3":[68,128],"m4":[72,140],"m5":[74,142],"m6":[76,142],"m7":[72,140],"n_aromalady":[92,152],"n_beauty":[74,150],"n_biker":[154,158],"n_birdkeeper":[126,148],"n_blackbelt":[114,144],"n_bugcatcher":[78,98],"n_burglar":[94,138],"n_camper":[70,100],"n_chaneller":[98,148],"n_cooltrainer_f":[90,146],"n_cooltrainer_m":[54,142],"n_crushgirl":[94,132],"n_cueball":[138,146],"n_engineer":[112,150],"n_fisherman":[136,138],"n_gentleman":[82,156],"n_hiker":[124,150],"n_juggler":[116,148],"n_kimonogirl":[80,148],"n_lady":[68,144],"n_lass":[66,128],"n_picnicker":[64,106],"n_psychic_f":[104,132],"n_psychic_m":[102,154],"n_rocker":[114,156],"n_ruinmaniac":[102,122],"n_sailor":[68,146],"n_scientist":[122,154],"n_skytrainer_y":[86,134],"n_supernerd":[68,148],"n_swimmer_f":[74,138],"n_swimmer_m":[88,116],"n_tamer":[148,152],"n_teamrocket_f":[78,142],"n_teamrocket_m":[94,144],"n_youngster":[68,96]};
export const PRECO_CAMPEAO = 2500;
const LET = 'ABCDEFGH';
export const ROUPAS = [
  ...[0,1,2,3,4,5,6,7].map(i => ({id: 'm' + i, nome: 'Boy ' + LET[i], preco: 0})),
  ...[0,1,2,3,4,5,6,7].map(i => ({id: 'f' + i, nome: 'Girl ' + LET[i], preco: 0})),
  ...['red','leaf','blue','brendan','may','calem','serena','nate','rosa','elio','selene','hop','marnie','bede','bianca','cheren','silver'].map(n => ({id: 'c_' + n, nome: (n === 'silver' ? 'Silver' : n[0].toUpperCase() + n.slice(1)) + ' · Champion', preco: PRECO_CAMPEAO})),
];
export const roupaValida = id => typeof id === 'string' && ROUPAS.some(r => r.id === id);
export const src = id => 'treinadores/' + id + '.png';
// classes de treinador da Arena, pelo tipo que mais aparece no time rival
const CL = {hiker: 'HIKER', ruinmaniac: 'RUIN MANIAC', swimmer_m: 'SWIMMER', swimmer_f: 'SWIMMER', sailor: 'SAILOR', fisherman: 'FISHERMAN', bugcatcher: 'BUG CATCHER',
  blackbelt: 'BLACK BELT', crushgirl: 'BATTLE GIRL', birdkeeper: 'BIRD KEEPER', skytrainer_y: 'SKY TRAINER', psychic_m: 'PSYCHIC', psychic_f: 'PSYCHIC', chaneller: 'CHANNELER',
  engineer: 'ENGINEER', supernerd: 'SUPER NERD', scientist: 'SCIENTIST', teamrocket_m: 'ROCKET GRUNT', teamrocket_f: 'ROCKET GRUNT', burglar: 'BURGLAR', biker: 'BIKER', rocker: 'ROCKER',
  beauty: 'BEAUTY', lady: 'LADY', tamer: 'DRAGON TAMER', aromalady: 'AROMA LADY', picnicker: 'PICNICKER', youngster: 'YOUNGSTER', lass: 'LASS', gentleman: 'GENTLEMAN', camper: 'CAMPER',
  cooltrainer_m: 'ACE TRAINER', cooltrainer_f: 'ACE TRAINER', kimonogirl: 'KIMONO GIRL', cueball: 'CUE BALL', juggler: 'JUGGLER'};
const POR_TIPO = {ROCK: ['hiker', 'ruinmaniac'], GROUND: ['hiker', 'ruinmaniac', 'camper'], WATER: ['swimmer_m', 'swimmer_f', 'sailor', 'fisherman'], BUG: ['bugcatcher'],
  FIGHTING: ['blackbelt', 'crushgirl'], FLYING: ['birdkeeper', 'skytrainer_y'], PSYCHIC: ['psychic_m', 'psychic_f', 'juggler'], GHOST: ['chaneller'], ELECTRIC: ['engineer', 'supernerd', 'rocker'],
  STEEL: ['engineer', 'scientist'], POISON: ['scientist', 'teamrocket_m', 'teamrocket_f'], DARK: ['burglar', 'teamrocket_m', 'teamrocket_f', 'biker'], FIRE: ['biker', 'cueball', 'kimonogirl'],
  ICE: ['beauty', 'lady'], DRAGON: ['tamer', 'cooltrainer_m'], GRASS: ['aromalady', 'picnicker'], FAIRY: ['lady', 'beauty', 'lass'], NORMAL: ['youngster', 'lass', 'gentleman', 'camper']};
const NOMES = ['ALEX', 'BIA', 'CAIO', 'DANI', 'ENZO', 'FLORA', 'GUTO', 'HANA', 'IAGO', 'JADE', 'KAUE', 'LUNA', 'MILO', 'NINA', 'OTTO', 'PIA', 'RAFA', 'SOL', 'TITO', 'VIVI', 'ZECA', 'MAYA', 'IVAN', 'LIA'];
export function rival(tipos) {   // tipos: lista de listas de tipos do time rival
  const n = {}; for (const ts of tipos) for (const t of ts) n[t] = (n[t] || 0) + 1;
  const top = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
  const l = POR_TIPO[top] || ['cooltrainer_m', 'cooltrainer_f'], k = l[Math.floor(Math.random() * l.length)];
  return {id: 'n_' + k, classe: CL[k] || 'TRAINER', nome: NOMES[Math.floor(Math.random() * NOMES.length)]};
}

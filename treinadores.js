// treinadores.js — v132 (pedido dele 14/12: "implementemos os treinadores, com opção de editar o treinador").
// Arte: sprites de treinador do Fire Ash (jogo.nosync/Graphics/Trainers), recortados em treinadores/<id>.png.
// O seu: 16 roupas grátis (menino e menina) + 17 roupas de campeão compradas com moedas. Rival da Arena: classe pelo tipo do time dele.
export const TAM = {"l_brock":[72,156],"l_misty":[84,142],"l_surge":[90,148],"l_erika":[88,146],"l_koga":[92,108],"l_sabrina":[88,144],"l_blaine":[112,154],"l_giovanni":[76,126],"l_lorelei":[102,148],"l_bruno":[130,124],"l_agatha":[72,128],"l_lance":[142,146],"c_bede":[88,152],"c_bianca":[98,142],"c_blue":[84,154],"c_brendan":[68,138],"c_calem":[98,138],"c_cheren":[76,152],"c_elio":[76,136],"c_hop":[106,138],"c_leaf":[78,136],"c_marnie":[84,142],"c_may":[76,136],"c_nate":[78,144],"c_red":[84,144],"c_rosa":[80,134],"c_selene":[82,134],"c_serena":[80,140],"c_silver":[76,142],"f0":[90,142],"f1":[90,146],"f2":[90,146],"f3":[72,148],"f4":[84,150],"f5":[90,150],"f6":[90,150],"f7":[86,142],"m0":[72,140],"m1":[72,128],"m2":[78,128],"m3":[68,128],"m4":[72,140],"m5":[74,142],"m6":[76,142],"m7":[72,140],"n_aromalady":[92,152],"n_beauty":[74,150],"n_biker":[154,158],"n_birdkeeper":[126,148],"n_blackbelt":[114,144],"n_bugcatcher":[78,98],"n_burglar":[94,138],"n_camper":[70,100],"n_chaneller":[98,148],"n_cooltrainer_f":[90,146],"n_cooltrainer_m":[54,142],"n_crushgirl":[94,132],"n_cueball":[138,146],"n_engineer":[112,150],"n_fisherman":[136,138],"n_gentleman":[82,156],"n_hiker":[124,150],"n_juggler":[116,148],"n_kimonogirl":[80,148],"n_lady":[68,144],"n_lass":[66,128],"n_picnicker":[64,106],"n_psychic_f":[104,132],"n_psychic_m":[102,154],"n_rocker":[114,156],"n_ruinmaniac":[102,122],"n_sailor":[68,146],"n_scientist":[122,154],"n_skytrainer_y":[86,134],"n_supernerd":[68,148],"n_swimmer_f":[74,138],"n_swimmer_m":[88,116],"n_tamer":[148,152],"n_teamrocket_f":[78,142],"n_teamrocket_m":[94,144],"n_youngster":[68,96]};
export const PRECO_CAMPEAO = 2500;
const LET = 'ABCDEFGH';
export const ROUPAS = [
  ...[0,1,2,3,4,5,6,7].map(i => ({id: 'm' + i, nome: 'Boy ' + LET[i], preco: 0})),
  ...[0,1,2,3,4,5,6,7].map(i => ({id: 'f' + i, nome: 'Girl ' + LET[i], preco: 0})),
  ...['red','leaf','blue','brendan','may','calem','serena','nate','rosa','elio','selene','hop','marnie','bede','bianca','cheren','silver'].map(n => ({id: 'c_' + n, nome: (n === 'silver' ? 'Silver' : n[0].toUpperCase() + n.slice(1)) + ' · Champion', preco: PRECO_CAMPEAO})),
];
// v137 LIGA (pedido dele 14/12: "lutar contra treinadores"): 8 líderes de ginásio, a Elite dos Quatro e o campeão, em ordem.
// Cada um com time fixo de 3, a arena do tipo dele e nível que sobe a cada degrau. Vencer pela 1ª vez paga as moedas e libera a roupa dele.
export const LIGA_REVANCHE = 100;   // v157: antes 60
export const LIGA = [
  {id: 'brock', nome: 'BROCK', classe: 'GYM LEADER', roupa: 'l_brock', tipo: 'ROCK', time: [74, 95, 111], arena: 'ruins', lv: 48, ia: 0.1, q: 1.25, moedas: 250, ins: 'Boulder Badge'},
  {id: 'misty', nome: 'MISTY', classe: 'GYM LEADER', roupa: 'l_misty', tipo: 'WATER', time: [54, 120, 121], arena: 'tidepool', lv: 49, ia: 0.15, q: 1.25, moedas: 300, ins: 'Cascade Badge'},
  {id: 'surge', nome: 'LT. SURGE', classe: 'GYM LEADER', roupa: 'l_surge', tipo: 'ELECTRIC', time: [82, 125, 26], arena: 'powerplant', lv: 50, ia: 0.2, q: 0.95, moedas: 350, ins: 'Thunder Badge'},
  {id: 'erika', nome: 'ERIKA', classe: 'GYM LEADER', roupa: 'l_erika', tipo: 'GRASS', time: [114, 71, 45], arena: 'forest', lv: 51, ia: 0.25, q: 1.28, moedas: 400, ins: 'Rainbow Badge'},
  {id: 'koga', nome: 'KOGA', classe: 'GYM LEADER', roupa: 'l_koga', tipo: 'POISON', time: [109, 89, 110], arena: 'swamp', lv: 52, ia: 0.3, q: 0.95, moedas: 450, ins: 'Soul Badge'},
  {id: 'sabrina', nome: 'SABRINA', classe: 'GYM LEADER', roupa: 'l_sabrina', tipo: 'PSYCHIC', time: [64, 122, 97], arena: 'moon', lv: 53, ia: 0.35, q: 0.1, moedas: 500, ins: 'Marsh Badge'},
  {id: 'blaine', nome: 'BLAINE', classe: 'GYM LEADER', roupa: 'l_blaine', tipo: 'FIRE', time: [58, 77, 59], arena: 'caldera', lv: 54, ia: 0.4, q: 1.05, moedas: 550, ins: 'Volcano Badge'},
  {id: 'giovanni', nome: 'GIOVANNI', classe: 'GYM LEADER', roupa: 'l_giovanni', tipo: 'GROUND', time: [31, 34, 111], arena: 'quarry', lv: 55, ia: 0.3, q: 0.05, moedas: 600, ins: 'Earth Badge'},
  {id: 'lorelei', nome: 'LORELEI', classe: 'ELITE FOUR', roupa: 'l_lorelei', tipo: 'ICE', time: [87, 91, 124], arena: 'glacier', lv: 56, ia: 0.55, q: 0.65, moedas: 800, ins: 'Elite Four · Lorelei'},
  {id: 'bruno', nome: 'BRUNO', classe: 'ELITE FOUR', roupa: 'l_bruno', tipo: 'FIGHTING', time: [107, 106, 68], arena: 'gym', lv: 57, ia: 0.6, q: 1.28, moedas: 800, ins: 'Elite Four · Bruno'},
  {id: 'agatha', nome: 'AGATHA', classe: 'ELITE FOUR', roupa: 'l_agatha', tipo: 'GHOST', time: [24, 93, 94], arena: 'crystal', lv: 58, ia: 0.7, q: 0.62, moedas: 800, ins: 'Elite Four · Agatha'},
  {id: 'lance', nome: 'LANCE', classe: 'ELITE FOUR', roupa: 'l_lance', tipo: 'DRAGON', time: [148, 130, 149], arena: 'sky', lv: 59, ia: 0.8, q: 0.5, moedas: 800, ins: 'Elite Four · Lance'},
  {id: 'blue', nome: 'BLUE', classe: 'CHAMPION', roupa: 'c_blue', tipo: 'NORMAL', time: [18, 65, 9], arena: 'meadow', lv: 60, ia: 0.85, q: 0.1, moedas: 2000, ins: 'League Champion'},
  // v183 CIRCUITO MUNDIAL: abre depois do campeão; treinadores famosos de outras regiões
  {id: 'cheren', nome: 'CHEREN', classe: 'WORLD CIRCUIT', roupa: 'c_cheren', tipo: 'NORMAL', time: [508, 531, 573], arena: 'stadium', lv: 61, ia: 0.8, q: 0.55, moedas: 900, ins: 'Basic Badge'},
  {id: 'bede', nome: 'BEDE', classe: 'WORLD CIRCUIT', roupa: 'c_bede', tipo: 'FAIRY', time: [303, 282, 858], arena: 'crystal', lv: 60, ia: 0.6, q: 0, moedas: 1000, ins: 'Fairy Badge'},
  {id: 'marnie', nome: 'MARNIE', classe: 'WORLD CIRCUIT', roupa: 'c_marnie', tipo: 'DARK', time: [510, 877, 861], arena: 'powerplant', lv: 62, ia: 0.85, q: 0.6, moedas: 1100, ins: 'Dark Badge'},
  {id: 'silver', nome: 'SILVER', classe: 'WORLD CIRCUIT', roupa: 'c_silver', tipo: 'POISON', time: [169, 461, 160], arena: 'swamp', lv: 62, ia: 0.85, q: 0.4, moedas: 1200, ins: 'Rival Badge'},
  {id: 'may', nome: 'MAY', classe: 'WORLD CIRCUIT', roupa: 'c_may', tipo: 'FIRE', time: [254, 260, 257], arena: 'tidepool', lv: 61, ia: 0.9, q: 0, moedas: 1300, ins: 'Blossom Badge'},
  {id: 'hop', nome: 'HOP', classe: 'WORLD CIRCUIT', roupa: 'c_hop', tipo: 'STEEL', time: [823, 143, 812], arena: 'meadow', lv: 61, ia: 0.9, q: 0, moedas: 1400, ins: 'Shield Badge'},
  {id: 'leaf', nome: 'LEAF', classe: 'WORLD CIRCUIT', roupa: 'c_leaf', tipo: 'GRASS', time: [131, 115, 3], arena: 'forest', lv: 61, ia: 0.95, q: 0, moedas: 1500, ins: 'Leaf Badge'},
  {id: 'red', nome: 'RED', classe: 'WORLD CIRCUIT', roupa: 'c_red', tipo: 'FIRE', time: [25, 9, 6], arena: 'glacier', lv: 63, ia: 0.95, q: 0, moedas: 3000, ins: 'Legend Badge'},
];
ROUPAS.push(...LIGA.filter(x => x.roupa.startsWith('l_')).map(x => ({id: x.roupa, nome: x.nome[0] + x.nome.slice(1).toLowerCase().replace(/\. ./, m => m.toUpperCase()) + ' · ' + (x.classe === 'GYM LEADER' ? 'Gym Leader' : 'Elite Four'), preco: 0, liga: x.id})));
export const roupaValida = id => typeof id === 'string' && ROUPAS.some(r => r.id === id);
// v138 EDITOR (pedido dele 14/12: cores, título e pose de vitória). Tudo de listas fixas: nada de texto livre (vai pela rede e para o HTML).
// Cores: só a cor principal da roupa muda (tools/arena/treinadores_cores.py), nas 15 roupas grátis que têm uma cor principal.
export const CORES = ['red', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink'];
export const COR_HEX = {red: '#E0483C', yellow: '#E8C23A', green: '#3FB950', teal: '#2EC4B6', blue: '#3D7BE0', purple: '#9B5DE5', pink: '#E85D9A'};
export const COM_COR = new Set(['m0', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'f0', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6']);
export const corValida = c => c == null || CORES.includes(c);
const comCor = (id, cor) => cor && COM_COR.has(id) && CORES.includes(cor);
export const src = (id, cor) => 'hd/ret/' + (comCor(id, cor) ? id + '_' + cor : id) + '.webp';
export const srcCostas = (id, cor) => 'treinadores/costas/' + id + (comCor(id, cor) ? '_' + cor : '') + '.png';
// títulos: os primeiros são livres; os de liga abrem com o número de líderes vencidos
export const TITULOS = [{id: 'trainer', txt: 'TRAINER'}, {id: 'rookie', txt: 'ROOKIE'}, {id: 'ace', txt: 'ACE TRAINER'}, {id: 'ranger', txt: 'POKÉMON RANGER'},
  {id: 'breeder', txt: 'BREEDER'}, {id: 'explorer', txt: 'EXPLORER'}, {id: 'rival', txt: 'RIVAL'}, {id: 'collector', txt: 'BADGE COLLECTOR', liga: 4},
  {id: 'conqueror', txt: 'GYM CONQUEROR', liga: 8}, {id: 'elite', txt: 'ELITE CHALLENGER', liga: 12}, {id: 'champion', txt: 'LEAGUE CHAMPION', liga: 13}, {id: 'world', txt: 'WORLD LEGEND', liga: 21}];
export const tituloValido = id => TITULOS.some(t => t.id === id);
export const tituloTxt = id => (TITULOS.find(t => t.id === id) || TITULOS[0]).txt;
// pose de vitória: como o treinador comemora no campo quando o time dele vence
export const POSES = [{id: 'pulo', nome: 'Jump'}, {id: 'giro', nome: 'Spin'}, {id: 'arremesso', nome: 'Ball toss'}, {id: 'punho', nome: 'Fist pump'}];
export const poseValida = id => POSES.some(p => p.id === id);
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

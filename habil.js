// 13/12/2026 habilidades em tempo real + clima (chuva, sol, tempestade de areia, granizo).
// O motor chama estes ganchos; aqui ficam só regras. Sorteios sempre por L.rnd() (a luta online depende disso).
import {HAB_MEGA} from './habil_dados.js';
import {HAB_FIXA} from './habil_fixa.js';
import {ESPECIES, MEGAS, efetividade} from './dados.js';

export const habInicial = dex => HAB_FIXA[dex] || null;   // v192: uma habilidade fixa por espécie, para todo mundo
// v192: habilidades que na série dependem de aliados, itens ou formas ganharam um efeito simples aqui, para nenhum Pokémon ficar com uma habilidade sem função.
// [tipo do golpe, '*', 'P' ou 'E'], multiplicador do dano
const FORCA_HAB = {ELECTRICSURGE: [['ELECTRIC'], 1.3], PSYCHICSURGE: [['PSYCHIC'], 1.3], GRASSYSURGE: [['GRASS'], 1.3], SEEDSOWER: [['GRASS'], 1.3], MISTYSURGE: [['FAIRY'], 1.3], MAGNETPULL: [['STEEL'], 1.3], POWERSPOT: ['*', 1.1], BATTERY: ['E', 1.2],
  BEADSOFRUIN: ['E', 1.25], VICTORYSTAR: ['*', 1.1], DANCER: ['*', 1.1], HUNGERSWITCH: [['ELECTRIC', 'DARK'], 1.2], GULPMISSILE: [['WATER'], 1.3], TERASHIFT: ['*', 1.1], MAGICIAN: [['PSYCHIC'], 1.2], POISONPUPPETEER: [['POISON'], 1.3],
  MYCELIUMMIGHT: [['GRASS'], 1.2], WANDERINGSPIRIT: [['GHOST'], 1.3], FRISK: ['*', 1.1]};
const DEFESA_HAB = {SHADOWTAG: .8, FLOWERVEIL: .85, UNAWARE: .85};
export const habMega = nome => HAB_MEGA[nome] || null;

// ---------- famílias de golpes ----------
const CONTATO = new Set(['melee', 'dash', 'prende', 'barrigada', 'voo', 'sombra', 'rola', 'furia', 'chute']);
export const contato = g => !!g && CONTATO.has(g.forma);
const re = s => new RegExp(s);
const SOCO = re('Punch|Hammer Arm|Meteor Mash|Sky Uppercut|Ice Hammer|Double Iron Bash|Rage Fist|Headlong Rush|Surging Strikes|Wicked Blow');
const MORDIDA = re('Bite|Crunch|Fang|Jaw Lock|Fishious Rend');
const PULSO = re('Pulse|Aura Sphere');
const CORTE = re('Slash|Cut|Razor|Leaf Blade|Sacred Sword|Secret Sword|X-Scissor|Fury Cutter|Air Cutter|Aqua Cutter|Solar Blade|Behemoth Blade|Ceaseless Edge|Bitter Blade|Kowtow Cleave|Stone Axe|Mighty Cleave|Cross Poison|Psyblade|Aerial Ace|Night Slash|Psycho Cut|Population Bomb');
const SOM = re('Hyper Voice|Boomburst|Bug Buzz|Snarl|Echoed Voice|Round|Uproar|Disarming Voice|Sparkling Aria|Overdrive|Clanging Scales|Clangorous Soul|Chatter|Relic Song|Psychic Noise|Torch Song|Alluring Voice|Growl|Roar|Screech|Sing|Supersonic|Metal Sound|Perish Song|Grass Whistle|Noble Roar|Parting Shot|Snore');
const BOMBA = re('Bomb|Ball|Bullet Seed|Octazooka|Rock Blast|Pollen Puff|Acid Spray|Aura Sphere|Beak Blast|Barrage|Focus Blast|Zap Cannon');
const PO = re('Powder|Spore');
const VENTO = re('Gust|Hurricane|Air Cutter|Twister|Petal Blizzard|Blizzard|Heat Wave|Icy Wind|Fairy Wind|Bleakwind|Sandsear|Wildbolt|Springtide|Whirlwind');
const temSec = g => !!(g.ef && (g.ef.brn || g.ef.par || g.ef.psn || g.ef.frz || g.ef.slp || g.ef.tri || g.ef.fl || g.ef.cnf || (g.ef.ele && g.ef.elep) || (g.ef.eud && g.ef.eudp && Object.values(g.ef.eud).some(v => v > 0))));

// ---------- clima ----------
export const CLIMA_DUR = 60, CLIMA_NAT_DUR = 60;   // v153 (pedido dele): clima dura 60 s (antes 18 a 20)
const CLIMA_HAB = {DRIZZLE: 'chuva', DROUGHT: 'sol', SANDSTREAM: 'areia', SNOWWARNING: 'granizo', PRIMORDIALSEA: 'chuva', DESOLATELAND: 'sol', ORICHALCUMPULSE: 'sol', SANDSPIT: 'areia'};
const CLIMA_ARENA = {'Tide Pool': 'chuva', 'Swamp': 'chuva', 'The Caldera': 'sol', 'Desert': 'areia', 'Glacier': 'granizo'};   // clima natural da arena, de tempos em tempos
const CLIMA_BOLA = {chuva: 'WATER', sol: 'FIRE', areia: 'ROCK', granizo: 'ICE'};
export function clima(L) { const c = L.clima && L.clima.c; if (!c) return null; for (const f of L.f) if (f && f.vivo && (f.hab === 'CLOUDNINE' || f.hab === 'AIRLOCK')) return null; return c; }
export function setClima(L, c, dur, fonte) { if (L.clima && L.clima.c === c) { L.clima.t = Math.max(L.clima.t, dur); return; } L.clima = {c, t: dur}; L.emit({tipo: 'clima', c, f: fonte || null}); }

// ---------- utilidades ----------
const quebra = f => f && (f.hab === 'MOLDBREAKER' || f.hab === 'TERAVOLT' || f.hab === 'TURBOBLAZE');
const h = (f, ...ks) => !!f && ks.includes(f.hab);
const aviso = (L, f) => { if (!f || !f.hab) return; if (f._habAv && L.t - f._habAv < .8 && f._habAvK === f.hab) return; f._habAv = L.t; f._habAvK = f.hab; L.emit({tipo: 'hab', f, k: f.hab}); };
const melhor = f => { const s = f.st; let k = 'atk', v = s.atk; for (const x of ['def', 'spa', 'spd', 'spe']) if (s[x] > v) { v = s[x]; k = x; } return k; };
const STAT = {atk: 'ATK', def: 'DEF', spa: 'SPA', spd: 'SPD', spe: 'SPE'};
// Protosynthesis / Quark Drive: sol (Proto) ou os primeiros 15 s em campo (efeito de Booster Energy)
const paradoxo = (L, f) => h(f, 'PROTOSYNTHESIS', 'QUARKDRIVE') && ((f.hab === 'PROTOSYNTHESIS' && clima(L) === 'sol') || (f._habT || 0) < 15) ? melhor(f) : null;
function sobe(L, f, ch, nome) { L.mudaStat(f, ch, nome); }
function cura(L, f, frac) { if (f.hp <= 0 || f.hp >= f.st.hp) return; const v = Math.max(1, Math.round(f.st.hp * frac)); f.hp = Math.min(f.st.hp, f.hp + v); L.emit({tipo: 'dreno', f, v}); }
function fere(L, f, frac, por) { if (!f.vivo || f.hab === 'MAGICGUARD') return; const d = Math.max(1, Math.round(f.st.hp * frac)); f.hp -= d; if (por) por.danoFeito += d;
  L.emit({tipo: 'acerto', f: por || null, alvo: f, dano: d, ef: 1, x: f.x, y: f.y - f.raio * .7, evento: 1}); if (f.hp <= 0) { const o = L.outro(f); if (o) o.kos++; L.nocaute(f, o); } }

// ---------- entrada e saída de campo ----------
export function entra(L, f) {
  if (f.hab === 'IMPOSTER' && L.transformar(f)) return entra(L, f);   // v165: Ditto entra já transformado
  if (!f || !f.vivo) return; f._habT = 0; const o = L.outro(f), k = f.hab;
  if (CLIMA_HAB[k] && k !== 'SANDSPIT') { aviso(L, f); setClima(L, CLIMA_HAB[k], k === 'PRIMORDIALSEA' || k === 'DESOLATELAND' ? 120 : CLIMA_DUR, f); }
  if (k === 'TRACE' && o && o.hab && !['TRACE', 'MULTITYPE', 'STANCECHANGE', 'SCHOOLING', 'COMATOSE', 'DISGUISE', 'RKSSYSTEM', 'BATTLEBOND', 'POWERCONSTRUCT', 'ZEROTOHERO', 'COMMANDER', 'IMPOSTER'].includes(o.hab)) { f._habOrig = f._habOrig || f.hab; f.hab = o.hab; aviso(L, f); entra(L, f); return; }
  if (k === 'INTIMIDATE' && o && o.vivo) { aviso(L, f);
    if (h(o, 'INNERFOCUS', 'OBLIVIOUS', 'OWNTEMPO', 'SCRAPPY')) aviso(L, o);
    else if (o.hab === 'GUARDDOG') { aviso(L, o); sobe(L, o, {ATK: 1}, 'Guard Dog'); }
    else { L.mudaStat(o, {ATK: -1}, 'Intimidate↓'); if (o.hab === 'RATTLED') { aviso(L, o); sobe(L, o, {SPE: 1}, 'Rattled'); } } }
  if (k === 'DOWNLOAD' && o) { aviso(L, f); sobe(L, f, o.st.def < o.st.spd ? {ATK: 1} : {SPA: 1}, 'Download'); }
  if (k === 'INTREPIDSWORD') { aviso(L, f); sobe(L, f, {ATK: 1}, 'Intrepid Sword'); }
  if (k === 'DAUNTLESSSHIELD') { aviso(L, f); sobe(L, f, {DEF: 1}, 'Dauntless Shield'); }
  if (k === 'SPECIALORDER') { aviso(L, f); sobe(L, f, {SPA: 1}, 'Special Order'); }
  if (k === 'SUPERSWEETSYRUP' && o && o.vivo) { aviso(L, f); L.mudaStat(o, {SPE: -1}, 'Sweet Syrup↓'); }
  if (['PRESSURE', 'UNNERVE', 'MOLDBREAKER', 'TERAVOLT', 'TURBOBLAZE', 'AIRLOCK', 'CLOUDNINE', 'FAIRYAURA', 'DARKAURA', 'AURABREAK', 'PROTOSYNTHESIS', 'QUARKDRIVE', 'SLOWSTART'].includes(k)) aviso(L, f);
}
export function sai(L, f) {
  if (!f) return;
  if (f.hab === 'REGENERATOR' && f.hp > 0) f.hp = Math.min(f.st.hp, f.hp + Math.round(f.st.hp / 3));
  if (f.hab === 'NATURALCURE') f.cond = null;
  f._ff = false; f._sb = 0; f._carga = 0; f._sturdy = false;
  if (h(f, 'PROTEAN', 'LIBERO') && !f.tera) { const m = f.mega && MEGAS[f.item]; f.tipos = (m ? m.tipos : ESPECIES[f.dex].tipos).slice(); }
  if (f._habOrig) { f.hab = f._habOrig; f._habOrig = null; }   // Trace/Mummy voltam ao normal
}

// ---------- por passo ----------
export function passo(L, dt) {
  // clima natural da arena e duração do clima
  const nat = CLIMA_ARENA[L.mapa.nome];
  if (nat && !L.fim) { if (L.climaProx == null) L.climaProx = 25 + L.rnd() * 20; L.climaProx -= dt; if (L.climaProx <= 0) { L.climaProx = CLIMA_NAT_DUR + 30 + L.rnd() * 25; if (!L.clima) setClima(L, nat, CLIMA_NAT_DUR, null); } }
  if (L.clima) { L.clima.t -= dt; if (L.clima.t <= 0) { L.clima = null; L.emit({tipo: 'clima', c: null}); } }
  const c = clima(L);
  for (const f of L.f) { if (!f || !f.vivo) continue; f._habT = (f._habT || 0) + dt; f._habS = (f._habS || 0) + dt; if (f._habS < 1) continue; f._habS -= 1; porSegundo(L, f, c); }
}
function porSegundo(L, f, c) {
  const k = f.hab, o = L.outro(f), t = f.tipos;
  if (c === 'areia' && !t.some(x => x === 'ROCK' || x === 'GROUND' || x === 'STEEL') && !h(f, 'SANDVEIL', 'SANDRUSH', 'SANDFORCE', 'OVERCOAT')) fere(L, f, .01, null);
  if (!f.vivo) return;
  if (c === 'granizo' && !t.includes('ICE') && !h(f, 'ICEBODY', 'SNOWCLOAK', 'SLUSHRUSH', 'OVERCOAT')) fere(L, f, .01, null);
  if (!f.vivo) return;
  if (k === 'RAINDISH' && c === 'chuva') cura(L, f, .01);
  if (k === 'ICEBODY' && c === 'granizo') cura(L, f, .01);
  if (k === 'DRYSKIN') { if (c === 'chuva') cura(L, f, .015); else if (c === 'sol') fere(L, f, .015, null); }
  if (k === 'SOLARPOWER' && c === 'sol') fere(L, f, .01, null);
  if (!f.vivo) return;
  if (k === 'HYDRATION' && c === 'chuva' && f.cond) { f.cond = null; aviso(L, f); }
  if (k === 'SHEDSKIN' && f.cond && L.rnd() < .1) { f.cond = null; aviso(L, f); }
  if (k === 'BADDREAMS' && o && o.vivo && o.cond === 'slp') { aviso(L, f); fere(L, o, .015, f); }
  if (k === 'SPEEDBOOST' && (f._habT || 0) > 1 && Math.floor(f._habT) % 6 === 0 && (f._sb || 0) < 4) { f._sb = (f._sb || 0) + 1; f.buffs = f.buffs.filter(b => b.nome !== 'Speed Boost'); f.buffs.push({nome: 'Speed Boost', t: 1e9, vel: 1 + .12 * f._sb, tipo: 'NORMAL'}); aviso(L, f); L.emit({tipo: 'stat', f, ch: {SPE: 1}}); }
  if (k === 'MOODY' && Math.floor(f._habT || 0) % 8 === 0) { const ks = ['ATK', 'DEF', 'SPA', 'SPD', 'SPE'], a = ks[Math.floor(L.rnd() * 5)]; let b = ks[Math.floor(L.rnd() * 5)]; if (b === a) b = ks[(ks.indexOf(a) + 1) % 5]; aviso(L, f); L.mudaStat(f, {[a]: 2, [b]: -1}, 'Moody'); }
}

// ---------- tipo do golpe ----------
const ATE = {AERILATE: 'FLYING', PIXILATE: 'FAIRY', REFRIGERATE: 'ICE', GALVANIZE: 'ELECTRIC', DRAGONIZE: 'DRAGON'};
export function tipoGolpe(L, f, g) {
  let t = g.t, m = 1;
  if (g.nome === 'Tera Blast' && f.tera) return {t: f.tera, m};
  if (g.nome === 'Weather Ball') { const c = clima(L); if (c) { t = CLIMA_BOLA[c]; m = 2; } }
  if (f.hab === 'NORMALIZE') { t = 'NORMAL'; m *= 1.2; }
  else if (ATE[f.hab] && t === 'NORMAL') { t = ATE[f.hab]; m *= 1.2; }
  else if (f.hab === 'LIQUIDVOICE' && SOM.test(g.nome)) t = 'WATER';
  return {t, m};
}
// Protean/Libero: vira o tipo do golpe que vai usar
export function usa(L, f, g) { if (h(f, 'PROTEAN', 'LIBERO') && g.cat !== 'S' && !f.tera) { const t = tipoGolpe(L, f, g).t; if (f.tipos.length !== 1 || f.tipos[0] !== t) { f.tipos = [t]; aviso(L, f); } } }
// fator do tempo de recarga
export function recarga(L, f, g) {
  let r = 1; const o = L.outro(f);
  if (f.hab === 'PRANKSTER' && g.cat === 'S') r *= .7;
  if (f.hab === 'TRIAGE' && g.ef && (g.ef.cur || g.ef.dr)) r *= .8;
  if (f.hab === 'GALEWINGS' && g.t === 'FLYING' && f.hp >= f.st.hp) r *= .75;
  if (f.hab === 'TRUANT') r *= 1.6;
  if (f.hab === 'QUICKDRAW' && L.rnd() < .3) { r *= .5; aviso(L, f); }
  if (o && o.vivo && (o.hab === 'PRESSURE' || o.hab === 'UNNERVE')) r *= 1.1;
  return r;
}

// ---------- imunidades de habilidade (antes do dano) ----------
export function imune(L, f, alvo, g, t) {
  if (quebra(f) || !alvo.hab) return false; const k = alvo.hab;
  const absorve = (frac, stat) => { aviso(L, alvo); if (frac) cura(L, alvo, frac); if (stat) sobe(L, alvo, stat, k); L.emit({tipo: 'imune', f: alvo, g}); return true; };
  if (g.cat === 'S') { if (k === 'GOODASGOLD') return absorve(); if (k === 'OVERCOAT' && PO.test(g.nome)) return absorve(); if (k === 'SOUNDPROOF' && SOM.test(g.nome)) return absorve(); return false; }
  if (t === 'GROUND' && (k === 'LEVITATE' || k === 'EELEVATE')) return absorve();
  if (t === 'GROUND' && k === 'EARTHEATER') return absorve(.25);
  if (t === 'FIRE' && k === 'FLASHFIRE') { alvo._ff = true; return absorve(); }
  if (t === 'FIRE' && k === 'WELLBAKEDBODY') return absorve(0, {DEF: 2});
  if (t === 'WATER' && (k === 'WATERABSORB' || k === 'DRYSKIN')) return absorve(.25);
  if (t === 'WATER' && k === 'STORMDRAIN') return absorve(0, {SPA: 1});
  if (t === 'ELECTRIC' && k === 'VOLTABSORB') return absorve(.25);
  if (t === 'ELECTRIC' && k === 'LIGHTNINGROD') return absorve(0, {SPA: 1});
  if (t === 'ELECTRIC' && k === 'MOTORDRIVE') return absorve(0, {SPE: 1});
  if (t === 'GRASS' && k === 'SAPSIPPER') return absorve(0, {ATK: 1});
  if (k === 'WINDRIDER' && VENTO.test(g.nome)) return absorve(0, {ATK: 1});
  if (k === 'SOUNDPROOF' && SOM.test(g.nome)) return absorve();
  if (k === 'BULLETPROOF' && BOMBA.test(g.nome)) return absorve();
  return false;
}
// efetividade com Scrappy / Mind's Eye; Wonder Guard só deixa passar o super efetivo
export function efetiv(L, f, alvo, g, t, ef) {
  if (ef === 0 && h(f, 'SCRAPPY', 'MINDSEYE') && (t === 'NORMAL' || t === 'FIGHTING') && alvo.tipos.includes('GHOST')) ef = efetividade(t, alvo.tipos.filter(x => x !== 'GHOST'));
  if (ef > 0 && ef <= 1 && alvo.hab === 'WONDERGUARD' && !quebra(f)) { aviso(L, alvo); return 0; }
  return ef;
}
export function chanceCrit(L, f, alvo, p) {
  if (!quebra(f) && h(alvo, 'SHELLARMOR', 'BATTLEARMOR')) return 0;
  if (f.hab === 'MERCILESS' && alvo.cond === 'psn') return 1;
  if (f.hab === 'SUPERLUCK') p *= 2;
  return p;
}

// ---------- multiplicadores de dano ----------
const MULTI = /^(Pin Missile|Rock Blast|Bullet Seed|Icicle Spear|Arm Thrust|Bone Rush|Tail Slap|Spike Cannon|Fury Attack|Fury Swipes|Double Hit|Double Kick|Dual Chop|Scale Shot|Water Shuriken|Population Bomb|Triple Axel|Triple Kick|Surging Strikes|Dragon Darts|Twineedle|Comet Punch|Barrage|Double Slap|Bonemerang|Gear Grind|Dual Wingbeat|Triple Dive)$/;
export function multAtq(L, f, alvo, g, t, ef, fis, crit, stab) {
  let m = 1; const k = f.hab, hpR = f.hp / f.st.hp, c = clima(L);
  if (hpR <= 1 / 3 && ((k === 'OVERGROW' && t === 'GRASS') || (k === 'BLAZE' && t === 'FIRE') || (k === 'TORRENT' && t === 'WATER') || (k === 'SWARM' && t === 'BUG'))) m *= 1.5;
  { const x = FORCA_HAB[k]; if (x && (x[0] === '*' || x[0] === 'E' && !fis || Array.isArray(x[0]) && x[0].includes(t))) m *= x[1]; }
  if (k === 'ILLUSION' && (f._habT || 0) < 10) m *= 1.3;
  if (k === 'FORECAST' && c) m *= 1.2;
  if (k === 'GUTS' && f.cond && fis) m *= 1.5;
  if ((k === 'HUGEPOWER' || k === 'PUREPOWER') && fis) m *= 2;
  if (k === 'HUSTLE' && fis) m *= 1.5;
  if (k === 'TECHNICIAN' && g.pw <= 60) m *= 1.5;
  if (k === 'SKILLLINK' && MULTI.test(g.nome)) m *= 1.3;   // v150 Mega Heracross
  if (k === 'IRONFIST' && SOCO.test(g.nome)) m *= 1.2;
  if (k === 'STRONGJAW' && MORDIDA.test(g.nome)) m *= 1.5;
  if (k === 'MEGALAUNCHER' && PULSO.test(g.nome)) m *= 1.5;
  if (k === 'SHARPNESS' && CORTE.test(g.nome)) m *= 1.5;
  if (k === 'TOUGHCLAWS' && contato(g)) m *= 1.3;
  if (k === 'RECKLESS' && g.ef && g.ef.rc) m *= 1.2;
  if (k === 'SHEERFORCE' && temSec(g)) m *= 1.3;
  if (k === 'PUNKROCK' && SOM.test(g.nome)) m *= 1.3;
  if ((k === 'STEELWORKER' || k === 'STEELYSPIRIT') && t === 'STEEL') m *= 1.5;
  if (k === 'TRANSISTOR' && t === 'ELECTRIC') m *= 1.3;
  if (k === 'DRAGONSMAW' && t === 'DRAGON') m *= 1.5;
  if (k === 'ROCKYPAYLOAD' && t === 'ROCK') m *= 1.5;
  if (k === 'WATERBUBBLE' && t === 'WATER') m *= 2;
  if (k === 'FLAREBOOST' && f.cond === 'brn' && !fis) m *= 1.5;
  if (k === 'TOXICBOOST' && f.cond === 'psn' && fis) m *= 1.5;
  if (k === 'ADAPTABILITY' && stab) m *= 2 / 1.5;
  if (k === 'SANDFORCE' && c === 'areia' && (t === 'ROCK' || t === 'GROUND' || t === 'STEEL')) m *= 1.3;
  if (k === 'SOLARPOWER' && c === 'sol' && !fis) m *= 1.5;
  if (k === 'FLOWERGIFT' && c === 'sol' && fis) m *= 1.5;
  if (k === 'ORICHALCUMPULSE' && c === 'sol' && fis) m *= 1.33;
  if (k === 'HADRONENGINE' && !fis) m *= 1.33;
  if (k === 'DEFEATIST' && hpR < .5) m *= .5;
  if (k === 'SLOWSTART' && (f._habT || 0) < 5 && fis) m *= .5;
  if (k === 'NEUROFORCE' && ef > 1) m *= 1.25;
  if (k === 'TINTEDLENS' && ef > 0 && ef < 1) m *= 2;
  if (k === 'SNIPER' && crit) m *= 1.5;
  if (k === 'STAKEOUT' && (alvo._habT || 0) < 2) m *= 2;
  if (k === 'ANALYTIC' && alvo.trava > 0) m *= 1.3;
  if (k === 'SUPREMEOVERLORD') m *= 1 + .1 * L.times[f.lado].filter(x => x !== f && x.hp <= 0).length;
  if (f._ff && t === 'FIRE') m *= 1.5;
  if (f._carga && t === 'ELECTRIC') { m *= 2; f._carga = 0; }
  const p = paradoxo(L, f); if ((p === 'atk' && fis) || (p === 'spa' && !fis)) m *= 1.3;
  // auras valem para os dois lados; Aura Break inverte
  const aura = (ta, nome) => { if (t !== ta || !L.f.some(x => x && x.vivo && x.hab === nome)) return; m *= L.f.some(x => x && x.vivo && x.hab === 'AURABREAK') ? .75 : 1.33; };
  aura('FAIRY', 'FAIRYAURA'); aura('DARK', 'DARKAURA');
  if (c === 'chuva') { if (t === 'WATER') m *= 1.5; else if (t === 'FIRE') m *= .5; }
  if (c === 'sol') { if (t === 'FIRE') m *= 1.5; else if (t === 'WATER') m *= .5; }
  if ((g.nome === 'Solar Beam' || g.nome === 'Solar Blade') && (c === 'chuva' || c === 'areia' || c === 'granizo')) m *= .5;   // v153: série: metade do poder fora do sol e do tempo limpo
  return m;
}
export function multDef(L, f, alvo, g, t, ef, fis) {
  let m = 1; const c = clima(L);
  if (c === 'areia' && alvo.tipos.includes('ROCK') && !fis) m /= 1.5;
  if (quebra(f)) return m;
  const k = alvo.hab;
  if (DEFESA_HAB[k]) m *= DEFESA_HAB[k];
  if (k === 'ICEFACE' && fis) m *= .7;
  if (k === 'SHIELDSDOWN' && alvo.hp > alvo.st.hp / 2) m *= .75;
  if (k === 'THICKFAT' && (t === 'FIRE' || t === 'ICE')) m *= .5;
  if ((k === 'HEATPROOF' || k === 'WATERBUBBLE') && t === 'FIRE') m *= .5;
  if (k === 'PURIFYINGSALT' && t === 'GHOST') m *= .5;
  if (k === 'FLUFFY') { if (contato(g)) m *= .5; if (t === 'FIRE') m *= 2; }
  if ((k === 'FILTER' || k === 'SOLIDROCK' || k === 'PRISMARMOR') && ef > 1) m *= .75;
  if ((k === 'MULTISCALE' || k === 'SHADOWSHIELD') && alvo.hp >= alvo.st.hp) { m *= .5; aviso(L, alvo); }
  if (k === 'MARVELSCALE' && alvo.cond && fis) m *= .67;
  if (k === 'FURCOAT' && fis) m *= .5;
  if (k === 'ICESCALES' && !fis) m *= .5;
  if (k === 'PUNKROCK' && SOM.test(g.nome)) m *= .5;
  if (k === 'DRYSKIN' && t === 'FIRE') m *= 1.25;
  const p = paradoxo(L, alvo); if ((p === 'def' && fis) || (p === 'spd' && !fis)) m /= 1.3;
  return m;
}
// Sturdy e Disguise: ajustam o dano final
export function danoFinal(L, f, alvo, dano) {
  if (quebra(f)) return dano;
  if (alvo.hab === 'STURDY' && !alvo._sturdy && alvo.hp >= alvo.st.hp * .35 && dano >= alvo.hp && alvo.hp > 1) { alvo._sturdy = true; aviso(L, alvo); return alvo.hp - 1; }   // arena: um golpe tira no máximo 50%, então vale a partir de 35% da vida, 1x por entrada
  if (alvo.hab === 'DISGUISE' && !alvo._disfarce && dano > 0) { alvo._disfarce = true; aviso(L, alvo); return Math.min(dano, Math.round(alvo.st.hp * .06)); }
  return dano;
}
// chance dos efeitos secundários
export function chanceSec(L, f, alvo) { if (f.hab === 'SHEERFORCE') return 0; let s = f.hab === 'SERENEGRACE' ? 2 : 1; if (alvo.hab === 'SHIELDDUST' && !quebra(f)) s = 0; return s; }
export const semHesita = (L, alvo, f) => !quebra(f) && alvo.hab === 'INNERFOCUS';
export const semConf = (L, alvo, f) => !quebra(f) && h(alvo, 'OWNTEMPO', 'OBLIVIOUS');
export function hesitou(L, alvo) { if (alvo.hab === 'STEADFAST') { aviso(L, alvo); sobe(L, alvo, {SPE: 1}, 'Steadfast'); } }
export const semRecuo = f => h(f, 'ROCKHEAD', 'MAGICGUARD');
export const semDanoIndireto = f => f.hab === 'MAGICGUARD';
export const ancorado = f => h(f, 'SUCTIONCUPS', 'GUARDDOG');
export const furaEscudo = (f, g) => contato(g) && h(f, 'UNSEENFIST', 'PIERCINGDRILL') ? (f.hab === 'PIERCINGDRILL' ? .25 : 1) : 0;
export const ignoraFolego = f => f.hab === 'GUTS';
// raio de acerto dos tiros: Compound Eyes/Keen Eye/No Guard acertam mais fácil; Hustle e Sand Veil/Snow Cloak no clima deles erram mais
export function raioTiro(L, dono, alvo) {
  let r = 1; if (!dono) return r; const c = clima(L);
  if (dono.hab === 'COMPOUNDEYES') r *= 1.25; else if (dono.hab === 'KEENEYE') r *= 1.15; else if (dono.hab === 'HUSTLE') r *= .85;
  if (dono.hab === 'NOGUARD' || alvo.hab === 'NOGUARD') r *= 1.3;
  if (!quebra(dono) && ((alvo.hab === 'SANDVEIL' && c === 'areia') || (alvo.hab === 'SNOWCLOAK' && c === 'granizo') || (alvo.hab === 'TANGLEDFEET' && alvo.conf > 0))) r *= .8;
  return r;
}
// velocidade
export function vel(L, f) {
  let m = 1; const k = f.hab, c = clima(L);
  if ((k === 'SWIFTSWIM' && c === 'chuva') || (k === 'CHLOROPHYLL' && c === 'sol') || (k === 'SANDRUSH' && c === 'areia') || (k === 'SLUSHRUSH' && c === 'granizo')) m *= 1.5;
  if (k === 'QUICKFEET' && f.cond) m *= f.cond === 'par' ? 1.5 / .6 : 1.5;
  if (k === 'LIGHTMETAL') m *= 1.15;
  if ((k === 'WIMPOUT' || k === 'EMERGENCYEXIT') && f.hp <= f.st.hp / 2) m *= 1.4;
  if (k === 'SLOWSTART' && (f._habT || 0) < 5) m *= .5;
  if (paradoxo(L, f) === 'spe') m *= 1.3;
  return m;
}

// ---------- condições ----------
export function bloqueiaCond(L, alvo, c, fonte) {
  if (fonte && fonte !== alvo && quebra(fonte)) return false;
  const k = alvo.hab, cl = clima(L);
  const bloq = (k === 'COMATOSE' || k === 'PURIFYINGSALT') || (k === 'LEAFGUARD' && cl === 'sol') || (k === 'HYDRATION' && cl === 'chuva') ||
    (c === 'slp' && (k === 'INSOMNIA' || k === 'VITALSPIRIT' || k === 'SWEETVEIL')) || (c === 'par' && k === 'LIMBER') ||
    (c === 'psn' && (k === 'IMMUNITY' || k === 'PASTELVEIL')) || (c === 'brn' && (k === 'WATERVEIL' || k === 'WATERBUBBLE' || k === 'THERMALEXCHANGE')) || (c === 'frz' && k === 'MAGMAARMOR');
  if (bloq) aviso(L, alvo); return bloq;
}
export const furaTipoVeneno = fonte => !!fonte && fonte.hab === 'CORROSION';
export function condPegou(L, alvo, c, fonte) {
  if (c === 'slp' && alvo.hab === 'EARLYBIRD') alvo.condT *= .5;
  if (alvo.hab === 'SYNCHRONIZE' && fonte && fonte !== alvo && fonte.vivo && (c === 'brn' || c === 'par' || c === 'psn')) { aviso(L, alvo); L.condicao(fonte, c, alvo); }
}

// ---------- atributos ----------
// nome terminado em ↓ = baixado pelo adversário
export function ajustaStat(L, alvo, ch, nome) {
  const doRival = typeof nome === 'string' && nome.endsWith('↓'), k = alvo.hab;
  let o = {...ch};
  if (k === 'CONTRARY') for (const x in o) o[x] = -o[x];
  if (k === 'SIMPLE') for (const x in o) o[x] = o[x] * 2;
  if (doRival) {
    const tira = x => { if (o[x] < 0) { delete o[x]; aviso(L, alvo); } };
    if (k === 'CLEARBODY' || k === 'WHITESMOKE' || k === 'FULLMETALBODY' || k === 'MIRRORARMOR') for (const x of Object.keys(o)) tira(x);
    if (k === 'HYPERCUTTER') tira('ATK');
    if (k === 'BIGPECKS') tira('DEF');
  }
  return Object.keys(o).length ? o : null;
}
export function statMudou(L, alvo, ch, nome) {
  if (!(typeof nome === 'string' && nome.endsWith('↓')) || !Object.values(ch).some(v => v < 0) || !alvo.vivo) return;
  if (alvo.hab === 'DEFIANT') { aviso(L, alvo); L.mudaStat(alvo, {ATK: 2}, 'Defiant'); }
  if (alvo.hab === 'COMPETITIVE') { aviso(L, alvo); L.mudaStat(alvo, {SPA: 2}, 'Competitive'); }
}

// ---------- depois do acerto ----------
export function aposAcerto(L, f, alvo, g, t, dano, crit, ef, fis, hpAntes) {
  if (!(dano > 0)) return;
  const toca = contato(g), A = alvo.hab, F = f.hab, mb = quebra(f);
  // quem levou o golpe de contato devolve
  if (toca && f.vivo && f.hab !== 'LONGREACH') {
    const pega = (c, p) => { if (L.rnd() < p) { const antes = f.cond; L.condicao(f, c, alvo); if (f.cond && !antes) aviso(L, alvo); } };
    if (A === 'STATIC') pega('par', .3);
    if (A === 'FLAMEBODY') pega('brn', .3);
    if (A === 'POISONPOINT') pega('psn', .3);
    if (A === 'EFFECTSPORE' && !f.tipos.includes('GRASS') && F !== 'OVERCOAT') { const r = L.rnd(); if (r < .3) pega(r < .1 ? 'psn' : r < .2 ? 'par' : 'slp', 1); }
    if (A === 'CUTECHARM' && L.rnd() < .3 && f.hp > 0) { aviso(L, alvo); f.preparo = null; f.buffer = null; f.trava = Math.max(f.trava, .45); L.emit({tipo: 'hesita', f}); }
    if ((A === 'ROUGHSKIN' || A === 'IRONBARBS') && F !== 'MAGICGUARD') { aviso(L, alvo); fere(L, f, .06, alvo); }
    if ((A === 'GOOEY' || A === 'TANGLINGHAIR') && f.vivo) { aviso(L, alvo); L.mudaStat(f, {SPE: -1}, alvo.hab + '↓'); }
    if ((A === 'MUMMY' || A === 'LINGERINGAROMA') && F !== A && f.vivo) { if (!f._habOrig) f._habOrig = f.hab; f.hab = A; aviso(L, f); }
    if (A === 'AFTERMATH' && alvo.hp <= 0 && f.vivo) { aviso(L, alvo); fere(L, f, .15, alvo); }
    if (F === 'POISONTOUCH' && alvo.vivo && L.rnd() < .3) { L.condicao(alvo, 'psn', f); if (alvo.cond === 'psn') aviso(L, f); }
  }
  if (!f.vivo && !alvo.vivo) return;
  if (F === 'TOXICCHAIN' && alvo.vivo && L.rnd() < .3) { L.condicao(alvo, 'psn', f); if (alvo.cond === 'psn') aviso(L, f); }
  if (F === 'STENCH' && alvo.vivo && alvo.hp > 0 && !semHesita(L, alvo, f) && L.rnd() < .1) { alvo.preparo = null; alvo.buffer = null; alvo.trava = Math.max(alvo.trava, .45); L.emit({tipo: 'hesita', f: alvo}); }
  if (A === 'INNARDSOUT' && alvo.hp <= 0 && f.vivo) { aviso(L, alvo); const d = Math.min(Math.round(hpAntes), f.hp); f.hp -= d; L.emit({tipo: 'acerto', f: alvo, alvo: f, dano: d, ef: 1, x: f.x, y: f.y - f.raio * .7, evento: 1}); if (f.hp <= 0) { alvo.kos++; L.nocaute(f, alvo); return; } }
  // reações de quem levou (vivo)
  if (alvo.vivo && alvo.hp > 0 && !mb) {
    if (A === 'WEAKARMOR' && fis) { aviso(L, alvo); L.mudaStat(alvo, {DEF: -1, SPE: 2}, 'Weak Armor'); }
    if ((A === 'HEALER' || A === 'CHEEKPOUCH') && !alvo._cura1 && alvo.hp <= alvo.st.hp / 2) { alvo._cura1 = 1; aviso(L, alvo); cura(L, alvo, .25); }
    if (A === 'STAMINA') { aviso(L, alvo); L.mudaStat(alvo, {DEF: 1}, 'Stamina'); }
    if (A === 'JUSTIFIED' && t === 'DARK') { aviso(L, alvo); L.mudaStat(alvo, {ATK: 1}, 'Justified'); }
    if (A === 'RATTLED' && (t === 'BUG' || t === 'DARK' || t === 'GHOST')) { aviso(L, alvo); L.mudaStat(alvo, {SPE: 1}, 'Rattled'); }
    if (A === 'STEAMENGINE' && (t === 'FIRE' || t === 'WATER')) { aviso(L, alvo); L.mudaStat(alvo, {SPE: 2}, 'Steam Engine'); }
    if (A === 'WATERCOMPACTION' && t === 'WATER') { aviso(L, alvo); L.mudaStat(alvo, {DEF: 2}, 'Water Compaction'); }
    if (A === 'THERMALEXCHANGE' && t === 'FIRE') { aviso(L, alvo); L.mudaStat(alvo, {ATK: 1}, 'Thermal Exchange'); }
    if (A === 'ANGERPOINT' && crit) { aviso(L, alvo); L.mudaStat(alvo, {ATK: 2}, 'Anger Point'); }
    if ((A === 'BERSERK' || A === 'ANGERSHELL') && hpAntes > alvo.st.hp / 2 && alvo.hp <= alvo.st.hp / 2) { aviso(L, alvo); L.mudaStat(alvo, A === 'BERSERK' ? {SPA: 1} : {ATK: 1, SPA: 1, SPE: 1}, A); }
    if (A === 'COTTONDOWN' && f.vivo) { aviso(L, alvo); L.mudaStat(f, {SPE: -1}, 'Cotton Down↓'); }
    if (A === 'SANDSPIT') { aviso(L, alvo); setClima(L, 'areia', CLIMA_DUR, alvo); }
    if (A === 'ELECTROMORPHOSIS' || (A === 'WINDPOWER' && VENTO.test(g.nome))) { alvo._carga = 1; aviso(L, alvo); }
    if (A === 'CURSEDBODY' && f.vivo && L.rnd() < .3) { const i = f.golpes.indexOf(g); if (i >= 0) { f.cd[i] = Math.max(f.cd[i], 4); f.cdTot[i] = Math.max(f.cdTot[i], 4); aviso(L, alvo); } }
  }
  // nocaute dado
  if (alvo.hp <= 0 && f.vivo) {
    if (F === 'MOXIE' || F === 'CHILLINGNEIGH') { aviso(L, f); L.mudaStat(f, {ATK: 1}, F); }
    if (F === 'GRIMNEIGH' || F === 'SOULHEART') { aviso(L, f); L.mudaStat(f, {SPA: 1}, F); }
    if (F === 'BEASTBOOST' || F === 'EELEVATE') { aviso(L, f); L.mudaStat(f, {[STAT[melhor(f)]]: 1}, F); }
  }
}
// dreno: Liquid Ooze machuca quem drena
export const lodo = (f, alvo) => alvo.hab === 'LIQUIDOOZE' && !quebra(f);
export const avisar = aviso;

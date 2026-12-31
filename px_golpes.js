// px_golpes.js — v171: a lista dos golpes com animação nova, um por linha: "Nome|gesto figura detalhes" (o significado está em px_familia.js).
// Lotes por tipo. Um golpe que sai desta lista volta sozinho para o desenho antigo.
import { golpe } from './motor.js';
import { GOLPES } from './dados.js';
import './cenas_fogo.js';
import './cenas_agua.js';
import './cenas_gelo.js';
import './cenas_eletrico.js';
import './cenas_planta.js';
import './cenas_terra.js';
import './cenas_inseto.js';
import './cenas_veneno.js';
import './cenas_sombra.js';
import './cenas_psiquico.js';
import './cenas_dragao.js';
import './cenas_metal.js';
import './cenas_voador.js';
import './cenas_lutador.js';
import './cenas_normal.js';
import './cenas_normal2.js';
import './cenas_grandes.js';
import './cenas_receitas.js';   // v197: matéria em todos os golpes (cenas_materia.js = os 11 modelos; materia.js = as peças)
import { lote } from './px_familia.js';
import { MODELOS, ligar, nucleo, alvoDe } from './px_modelo.js';
import { CENAS, acrescenta } from './px_cena.js';
import { preparaGolpes } from './materia.js';
const ficha = n => Object.prototype.hasOwnProperty.call(GOLPES, n) ? golpe(n) : null;
export const PRONTOS = {};
const L = (t, x) => { PRONTOS[t] = lote(t, x, ficha); };

L('ELECTRIC', `
Fusion Bolt|raio bola w=16 n=2 cr
Shock Wave|raio w=9 amp=10 passo=26 ramos=0 ond
Thunder|raio ceu w=20 ramos=4 cr ch
Thunder Cage|raio gaiola w=9 ramos=1
Thunder Shock|raio w=7 amp=26 passo=30 ramos=1
Thunder Wave|tiro anel mov=aneis n=3 tr=raio pega=raiozinho j=volta ele
Eerie Impulse|tiro espiral giro s=1.2 tr=raio pega=divisa j=cai ele p=GHOST m=raio
Charge Beam|jato raiozinho giro tx=20
Discharge|onda raios an=2
Overdrive|onda nota n=12 ar an=3 f=.17 raios
Parabolic Charge|onda raiozinho n=10 vira=1.2 giro dr drp=ELECTRIC drf=raiozinho
Electro Ball|tiro bola tr=raio giro
Electroweb|tiro teia s=1.3 giro tr=faisca im=teia ims=1.2 imd=.7
Volt Switch|tiro raiozinho mov=volta n=4 tr=raio s=1.1 m=raio
Zap Cannon|tiro bola s=1.25 tr=raio f2=raiozinho cr ch
Electro Shot|tiro agulha mov=helice n=3 s=1.3 tr=raio co=luz m=raio
Rising Voltage|tiro raiozinho mov=solo n=3 empe tr=faisca co=luz m=raio
Wildbolt Storm|tiro tornado s=1.3 tr=raio p=FLYING t2=FLYING
Nuzzle|soco cabeca f=.8 so=raiozinho
Spark|corpo aura=raiozinho
Thunder Fang|boca presa via=dentro
Thunder Punch|soco punho
Plasma Fists|soco punho n=4 via=marreta cr
Wild Charge|corpo aura=raiozinho ch cr
Zing Zap|soco agulha n=3 f=1.2
Aura Wheel|soco engrenagem via=gira f=1.2 giro
Bolt Beak|soco broca f=1.15
Bolt Strike|corpo aura=bola ch co=luz
Double Shock|soco bola n=2 via=cruz ch
Supercell Slam|soco cabeca via=cima f=1.2 cr ch
Volt Tackle|corpo aura=raiozinho ch cr co=luz
Charge|sobe raiozinho n=6 ele
Magnetic Flux|orbita anel,raiozinho n=6 ele
`);
L('GRASS', `
Energy Ball|tiro bola f2=petala tr=bloco
Absorb|tiro bola s=.8 tr=bolha dr
Bullet Seed|tiro semente mov=fila n=3 s=.8 tr=bloco m=planta
Giga Drain|tiro bola mov=helice n=3 s=1.1 dr im=espiral
Grav Apple|tiro bola mov=queda s=1.1 p=ROSA co=raiz tr=folha
Leaf Storm|tiro folha mov=helice n=6 s=1.15 tr=folha tx=60 giro ch
Leaf Tornado|tiro tornado s=1.2 tr=folha
Magical Leaf|tiro folha n=3 tr=estrela5 p=AURORA
Mega Drain|tiro bola mov=helice n=2 dr
Seed Bomb|tiro semente mov=arco n=3 s=1.05 tr=fumo ch m=planta
Seed Flare|tiro sol s=1.4 giro tr=petala co=luz ch
Apple Acid|tiro gota n=3 p=CURA t2=POISON mov=arco
Frenzy Plant|tiro tora mov=solo n=4 empe s=1.25 tr=folha co=raiz cr
Grass Pledge|tiro folha mov=solo n=3 empe co=raiz,luz
Matcha Gotcha|tiro espiral s=1.2 giro tr=gota dr m=vortice
Syrup Bomb|tiro ovo mov=arco p=FIRE s=1.1 tr=gota im=teia imp=FIRE m=lodo
Sleep Powder|tiro nuvem n=3 tr=fumo pega=zz j=sobe nuv sp=FLYING
Grass Whistle|tiro nota mov=zigue n=1 tr=folha pega=nota,zz j=volta
Spore|tiro cogumelo s=1.1 tr=bolha pega=cogumelo,zz j=cai nuv
Stun Spore|tiro nuvem n=2 p=ELECTRIC tr=bloco pega=raiozinho j=fecha nuv sp=ELECTRIC ele
Cotton Spore|tiro nuvem mov=volta n=4 p=ALGODAO sp=ALGODAO tr=nao pega=nuvem j=fecha
Strength Sap|tiro raiozinho mov=helice n=2 pega=divisa j=cai p=CURA m=planta
Leaf Blade|corte lamina via=arco corte=2 len=1.7
Power Whip|soco cauda via=marreta f=1.3 corte=1 ch cr
Wood Hammer|soco martelo via=marreta f=1.35 p=TERRA cr ch
Drum Beating|soco tora via=cima n=3 co=raiz
Ivy Cudgel|soco tora via=arco f=1.25 giro so=folha
Solar Blade|corte lamina via=arco corte=1 len=2.3 f=1.5 p=LUZ rp=LUZ co=luz
Cotton Guard|escudo nuvem p=ALGODAO n=8 f=1.7
Ingrain|cura folha co=terra n=5 cr
Spiky Shield|escudo espinho n=10 f=1.3 giro
Synthesis|cura folha,sol n=6
Grass Knot|soco folha via=volta n=4 f=.9 im=corrente ch
Grassy Glide|corpo aura=folha corte=1
Horn Leech|soco chifre f=1.15 dr
Needle Arm|soco punho n=1 so=espinho via=arco garra=3
Branch Poke|soco tora f=.9
Flower Trick|soco petala via=gira f=1.1 so=estrela5,petala giro im=estrela5 p=ROSA
Leafage|corte folha n=3 corte=1
Trailblaze|corpo aura=folha ch
Trop Kick|chute pe via=arco corte=1 so=petala sop=ROSA
Petal Blizzard|onda petala n=22 vira=2.4 giro p=ROSA an=3
Razor Leaf|cone folha n=16 giro f=.17
Solar Beam|jato sol giro p=LUZ tx=12 s=1.3
Petal Dance|corte petala via=volta n=2 p=ROSA corte=1 aura
`);
L('ICE', `
Ice Beam|jato floco giro tx=18
Aurora Beam|jato anel p=AURORA tx=14 s=1.5
Ice Fang|boca presa via=dentro co=gelo
Avalanche|soco pedra n=5 via=cima p=ICE cr
Ice Punch|soco punho co=gelo
Blizzard|area floco n=20 f=20 neve giro vento=180
Freeze-Dry|tiro floco s=1.3 giro tr=fumo co=gelo im=floco m=gelo
Frost Breath|tiro nuvem mov=fila n=3 tr=fumo s=1.1
Glaciate|tiro onda s=1.3 tr=floco co=gelo cr m=gelo
Ice Shard|tiro espinho n=3 s=.95 tr=floco
Icicle Spear|tiro agulha mov=fila n=3 s=1.4 tr=floco m=gelo
Ice Hammer|soco martelo via=marreta f=1.3 co=gelo cr
Ice Spinner|soco disco via=gira f=1.3 corte=2 giro
Triple Axel|chute pe n=3 via=arco corte=1 so=floco
Icy Wind|cone nuvem n=14 arcos=3 f=.14
Powder Snow|cone floco n=20 giro f=.12
Aurora Veil|parede placa p=AURORA lp=AURORA f=1.2
Ice Ball|corpo bola co=gelo
`);
L('FIRE', `
Flamethrower|jato chama tx=22
Fire Fang|boca presa via=dentro co=chama
Fire Punch|soco punho co=chama
Flame Charge|corpo aura=chama corte=1
Flame Wheel|soco engrenagem via=gira giro f=1.2 aura=chama
Temper Flare|soco cabeca f=1.1 co=chama ch
Will-O-Wisp|tiro chama mov=helice n=4 s=.9 p=GHOST tr=chama pega=chama sp=GHOST j=volta
Blaze Kick|chute pe via=arco corte=1 co=chama
Fire Lash|soco cauda via=arco f=1.2 corte=2
Flare Blitz|corpo aura=chama ch cr co=chama
Heat Crash|soco pedra via=cima f=1.4 cr ch
Bitter Blade|corte lamina via=arco f=1.3 corte=2 len=1.8 p=GHOST dr drp=FIRE drf=chama
Raging Fury|soco punho n=5 co=chama ch
V-create|soco divisa f=1.6 giro co=chama,luz cr ch
Ember|tiro chama n=3 s=.75
Fire Blast|tiro estrela5 s=1.5 giro im=estrela5 ims=1.2 co=chama ch m=fogo5
Fire Spin|tiro tornado s=1.15 im=tornado ims=1 imd=.6
Flame Burst|tiro bola tr=chama so=chama ch
Fusion Flare|tiro sol s=1.35 giro ch co=chama
Incinerate|tiro nuvem n=2 s=1.1
Inferno|tiro chama mov=volta n=6 s=1.2 co=chama im=tornado m=fogo
Mystical Fire|tiro chama mov=helice n=3 p=PSYCHIC t2=PSYCHIC
Overheat|tiro sol s=1.5 co=chama,chama cr ch tx=60
Sacred Fire|tiro cruz s=1.2 giro p=LUZ co=luz,chama m=fogo
Shell Trap|tiro concha s=1.3 mov=arco cr ch co=chama
Armor Cannon|tiro escudo s=1.35 tr=chama giro cr ch m=fogo
Blast Burn|tiro chama mov=solo n=4 empe s=1.5 co=chama,chama cr ch
Blue Flare|tiro bola s=1.4 p=DRAGON f2=chama p2=ICE pt=DRAGON co=chama ch
Burn Up|tiro chama s=1.7 ch co=chama
Burning Jealousy|tiro mascara s=1.2 mov=zigue im=olhar imp=FIRE
Eruption|tiro pedra mov=queda n=4 s=1.35 giro co=chama cr ch m=fogo
Fiery Dance|tiro leque mov=volta n=3 s=1.1 giro
Fire Pledge|tiro chama mov=solo n=3 empe co=chama,luz
Magma Storm|tiro tornado s=1.5 tr=chama im=anel imr=6 co=terra cr
Mind Blown|tiro cabeca s=1.35 mov=arco n=1 t2=PSYCHIC ch cr
Pyro Ball|tiro bola s=1.35 mov=arco giro tr=chama f2=estrela5 cr
Searing Shot|tiro bola mov=tres n=3 s=1.05 ch co=chama
Torch Song|tiro nota n=3 s=1.05 so=nota
Heat Wave|cone chama n=18 abre=1.1 f=.18 arcos=2
Lava Plume|onda chama n=16 pula f=.24 cr torre=chama
`);
L('WATER', `
Water Pulse|tiro anel mov=aneis n=4 s=1.1 im=anel
Brine|tiro gota mov=arco n=4 s=.95 co=agua
Whirlpool|tiro espiral s=1.4 giro im=espiral ims=1.3 imr=8 imd=.6
Chilling Water|tiro gota mov=queda n=3 p=ICE t2=ICE
Hydro Cannon|tiro bola s=1.6 tx=70 co=agua cr ch
Hydro Steam|tiro nuvem s=1.3 n=2 p=ICE tr=fumo co=agua so=nuvem sop=ALGODAO
Octazooka|tiro bola s=1.15 p=DARK im=mascara imp=DARK m=lodo
Snipe Shot|tiro agulha s=1.6 tr=gota corte=0 m=agua
Sparkling Aria|tiro bolha mov=helice n=5 s=1.05 so=nota,estrela5 tr=bolha
Steam Eruption|tiro nuvem mov=solo n=3 s=1.4 p=ALGODAO tr=fumo co=agua,agua ch
Water Pledge|tiro gota mov=solo n=3 empe co=agua,luz
Water Shuriken|tiro estrela5 mov=fila n=3 giro s=.9 p=ICE tr=gota m=estrela
Water Spout|tiro gota mov=queda n=5 s=1.45 co=agua,agua ch
Aqua Tail|soco cauda via=arco f=1.3 corte=1 co=agua
Waterfall|corpo aura=gota co=agua ch
Crabhammer|soco pinca via=marreta f=1.3 cr co=agua
Liquidation|soco cabeca f=1.25 co=agua corte=1
Wave Crash|soco onda via=passa f=1.7 co=agua ch
Aqua Step|chute pe n=3 via=arco so=gota corte=1
Fishious Rend|boca presa via=dentro f=1.2 garra=3
Triple Dive|soco gota n=3 via=cima f=1.3 co=agua
Withdraw|escudo concha n=4 f=2 
Aqua Ring|cura gota n=8 lp=WATER j=orbita vz=5
Life Dew|cura lagrima n=6 lp=CURA im=coracao imp=CURA
Hydro Pump|jato gota tx=26 s=1.4
Bubble|jato bolha tx=16 s=1
Bubble Beam|jato bolha tx=28 s=1.3
Scald|jato nuvem tx=18 p=ALGODAO so=nuvem sop=ALGODAO
Water Gun|jato gota tx=14
Aqua Jet|corpo aura=gota corte=0
Razor Shell|corte concha via=arco corte=2 len=1.6
Aqua Cutter|corte lamina via=arco corte=3 len=1.4
Clamp|boca concha n=2 via=cruz f=1.3 im=concha
Flip Turn|soco cauda via=volta corte=1 so=gota
Jet Punch|soco punho aura=gota f=1.1 co=agua
Dive|corpo co=agua ch
Muddy Water|onda onda n=9 f=.42 p=LAMA pt=LAMA empe an=3
Origin Pulse|onda bola n=10 f=.22 pula torre=luz an=3 
Surf|onda onda n=9 f=.5 an=3 torre=agua
`);
L('ROCK', `
Rock Slide|area pedra n=16 f=30 giro
Rock Polish|orbita estrela5,pedra n=6 p=ROCK
Stone Edge|pilares n=8
Rock Tomb|pilares n=5 im=tijolo
Ancient Power|tiro pedra mov=volta n=5 s=1.1 giro p=PSYCHIC
Diamond Storm|tiro gelo n=5 s=1.05 giro p=FAIRY tr=estrela5 im=estrela5 imp=FAIRY
Power Gem|tiro gelo mov=fila n=3 s=1 p=ROSA tr=estrela5
Rock Blast|tiro pedra mov=fila n=3 s=.95 giro
Rock Wrecker|tiro pedra s=1.8 giro cr ch co=pedra tx=60
Smack Down|tiro pedra mov=queda s=1.2 giro cr
Accelerock|tiro pedra n=3 s=.85 giro tx=60
Rock Throw|tiro pedra mov=arco s=1.15 giro
Stone Axe|tiro machado s=1.3 giro co=pedra im=machado
Head Smash|soco cabeca f=1.5 cr ch co=pedra
Meteor Beam|jato pedra giro tx=18 s=1.4 t2=PSYCHIC
Rollout|corpo co=pedra
Salt Cure|soco tijolo n=4 f=.8 p=ALGODAO so=tijolo,estrela5 sop=ALGODAO
`);
L('GROUND', `
Earthquake|onda pedra n=14 f=.17 pula giro cr an=3
Bulldoze|onda fumo n=12 f=.2 cr an=2
Land's Wrath|onda tri n=12 f=.22 cr torre=luz p=CURA esp2
Magnitude|onda tijolo n=10 f=.15 pula giro an=4
Precipice Blades|onda lamina n=10 f=.4 cr esp2 p=ROCK empe torre=terra
Bone Rush|tiro osso mov=fila n=3 giro s=1 p=OSSO
Bonemerang|tiro osso s=1.35 giro p=OSSO im=osso imp=OSSO imr=14
Earth Power|tiro pedra mov=solo n=3 giro co=terra,luz cr
Mud Bomb|tiro bola p=LAMA pt=LAMA mov=arco s=1.15 tr=gota so=gota
Mud Shot|tiro bola mov=fila n=4 s=.75 p=LAMA pt=LAMA tr=gota
Mud-Slap|tiro mao s=1.05 p=LAMA pt=LAMA tr=gota im=mascara imp=LAMA
Sand Tomb|tiro tornado s=1.1 im=espiral ims=1.2 imr=7 imd=.6 co=terra
Bone Club|tiro osso s=1.2 giro mov=arco p=OSSO
Sandsear Storm|tiro tornado s=1.55 t2=FIRE tr=chama
Scorching Sands|tiro nuvem n=3 s=1.1 t2=FIRE tr=chama
Thousand Arrows|tiro seta mov=queda n=6 s=1.05 p=CURA co=luz
Thousand Waves|tiro onda mov=solo n=3 s=1.25 p=CURA ch cr
Dig|corpo co=terra cr
Drill Run|soco broca f=1.25 co=terra
High Horsepower|chute pe n=2 via=cima f=1.3 cr ch
Headlong Rush|soco cabeca f=1.5 cr ch co=terra
Stomping Tantrum|chute pe n=4 via=cima cr f=1.1
Shore Up|cura tijolo,fumo n=7 co=terra lp=GROUND
`);
L('STEEL', `
Flash Cannon|jato estrela5 giro p=LUZ tx=16
Steel Beam|jato espinho tx=26 s=1.5 ch
Iron Defense|escudo escudo n=4 f=1.7
Autotomize|orbita engrenagem,tijolo n=6 giro f=1.1 vz=10
Shift Gear|grande engrenagem f=1.1 giro tras im=divisa imr=0
Gear Up|orbita engrenagem n=4 giro f=1.6 ele
King’s Shield|escudo lamina n=5 f=1.7 reto im=escudo p=LUZ
Iron Tail|soco cauda via=marreta f=1.35 cr corte=1
Meteor Mash|soco punho f=1.4 so=estrela5 sop=ELECTRIC corte=0 ch im=estrela5 imp=ELECTRIC
Iron Head|soco cabeca f=1.3
Double Iron Bash|soco punho n=2 via=cruz f=1.7 im=engrenagem imr=8 ch
Gear Grind|soco engrenagem n=2 via=cruz giro f=1.7
Gigaton Hammer|soco martelo via=marreta f=1.8 cr ch co=pedra
Spin Out|soco disco via=volta f=1.3 giro corte=2 cr
Sunsteel Strike|soco sol via=cima f=1.5 p=FIRE co=luz t2=FIRE ch
Bullet Punch|soco punho n=5 f=.9
Gyro Ball|soco disco via=gira f=1.5 giro
Metal Claw|garra mao garra=3 f=1.1
Steel Wing|soco asa via=arco f=1.35 corte=1
Hard Press|soco tijolo n=2 via=cruz f=1.8
Smart Strike|soco chifre f=1.35 im=cruz
Heavy Slam|corpo cr ch
Mirror Shot|tiro placa s=1.2 giro p=ICE tr=estrela5
Anchor Shot|tiro ancora s=1.45 im=corrente ims=1.2
Magnet Bomb|tiro bola n=3 s=.8 mov=helice im=raiozinho imp=ELECTRIC so=raiozinho
Make It Rain|tiro moeda mov=queda n=6 s=1.05 giro p=ELECTRIC so=moeda sop=ELECTRIC
Metal Sound|tiro anel mov=aneis n=4 tr=nao pega=divisa j=cai
Steel Roller|corpo cr ch im=engrenagem imr=9
`);
L('PSYCHIC', `
Psychic|tiro espiral s=1.4 giro im=olho ims=.8 m=psi
Confusion|tiro anel mov=aneis n=3 s=.95 so=estrela5
Extrasensory|tiro olho s=1.2 im=olho f2=estrela5 m=psi
Luster Purge|tiro sol s=1.3 giro p=LUZ co=luz tr=estrela5
Mist Ball|tiro nuvem s=1.2 n=3 p=FAIRY tr=pena so=pena sop=FLYING
Psycho Cut|corte lua s=1.35 n=2 giro corte=2 im=lua
Psyshock|tiro bolinha mov=volta n=6 s=1 tr=bloco m=psi
Psywave|tiro anel mov=zigue s=1.05 tr=anel
Stored Power|tiro estrela5 mov=volta n=3 giro s=1.2
Dream Eater|tiro lua s=1.25 tr=nuvem dr drp=PSYCHIC drf=nuvem im=zz imp=GHOST ims=.6 m=sombra
Expanding Force|tiro anel mov=solo n=3 s=1.3 ch co=luz
Hyperspace Hole|tiro portal s=1.25 im=portal ims=1.2 imr=6
Mystical Power|tiro estrela5 mov=helice n=3 s=1 p=AURORA giro
Prismatic Laser|tiro gelo mov=fila n=5 s=1.35 p=AURORA co=luz,luz ch
Psychic Noise|tiro nota mov=zigue n=1 s=1.2 so=nota tr=anel
Psycho Boost|tiro bola s=1.6 f2=espiral p2=GHOST ch cr im=espiral imr=8 m=psi
Psystrike|tiro espinho mov=volta n=7 s=1.2 im=cruz ch m=psi
Synchronoise|tiro anel mov=aneis n=5 s=1.3 p=ROSA ch
Psybeam|jato anel tx=16 s=1.5
Photon Geyser|jato estrela5 giro tx=26 s=1.3 p=LUZ
Twin Beam|jato olho tx=16 lado=1.1
Calm Mind|orbita bola n=4 f=.9 im=lua vz=4
Agility|orbita divisa n=6 reto f=1.1 vz=12
Amnesia|grande nuvem f=.9 im=exclama 
Barrier|parede placa f=1.2
Cosmic Power|orbita estrela5,lua n=8 co=luz p=GHOST
Mirror Coat|parede placa f=1.2 p=ICE im=estrela5
Light Screen|parede placa f=1.3 p=LUZ
Meditate|sobe anel,bolinha n=5 f=1.2
Reflect|parede placa f=1.3 p=WATER
Rest|cura zz n=4 f=1.4 lp=GHOST p=GHOST
Hypnosis|tiro espiral mov=reto s=1.2 giro tr=anel pega=olho,zz j=fecha im=espiral
Psychic Fangs|boca presa via=dentro f=1.1 im=olho
Zen Headbutt|soco cabeca f=1.25 im=anel so=estrela5
Psyblade|corte lamina via=arco f=1.35 corte=2 len=1.8 p=PSYCHIC
Heart Stamp|soco coracao via=cima f=1.35 so=coracao sop=ROSA
Psyshield Bash|soco escudo f=1.35 im=anel
`);
L('GHOST', `
Shadow Ball|tiro bola s=1.25 f2=espiral p2=DARK tr=fumo
Hex|tiro caveira s=1.1 tr=chama im=caveira
Night Shade|tiro olhar s=1.3 im=olhar ims=1.1 p=DARK
Ominous Wind|tiro tornado s=1.15 tr=chama
Astonish|soco mascara f=1.35 im=exclama
Lick|soco cauda via=baixo f=1.1 p=ROSA so=gota
Shadow Claw|garra mao garra=3 garra2 f=1.1 p=DARK rp=GHOST
Shadow Sneak|soco mao via=baixo n=3 f=1.1 p=DARK
Last Respects|soco caveira n=3 f=1.1 so=chama
Rage Fist|soco punho n=4 so=chama
Shadow Punch|soco punho f=1.3 p=DARK tr=fumo
Phantom Force|corpo garra=3 im=portal
Shadow Force|corpo garra=3 garra2 im=portal co=luz ch
Spectral Thief|soco mao n=2 via=cruz f=1.6 dr drp=GHOST drf=seta
Poltergeist|soco presente n=4 via=volta giro f=1.1 im=mascara
Spirit Shackle|soco seta f=1.3 im=corrente ims=1.2
Confuse Ray|tiro bola mov=zigue s=1 p=ELECTRIC tr=estrela5 pega=espiral,estrela5 j=volta m=luz
Curse|orbita chama,agulha n=6 im=caveira reto
Moongeist Beam|jato lua giro tx=16 s=1.6
`);
L('DARK', `
Bite|boca presa via=dentro p=ALGODAO
Night Slash|corte lua corte=2 len=1.7 f=.9
Assurance|soco palma via=arco f=1.2 corte=1
Feint Attack|soco punho via=volta f=1.1 p=GHOST
Knock Off|soco palma via=arco f=1.3 so=presente
Payback|soco punho f=1.15 im=exclama imp=SANGUE
Punishment|soco martelo via=marreta f=1.05 im=cruz imp=SANGUE
Sucker Punch|soco punho via=baixo f=1.2 im=estrela5
Beat Up|soco punho n=6 f=.95 p=FIGHTING
Brutal Swing|soco cauda via=volta f=1.3 corte=2 ch
Comeuppance|soco punho n=2 via=cruz f=1.6 p=SANGUE im=olhar
Fling|soco presente via=reto giro f=1 p=TERRA
Lash Out|garra mao garra=4 garra2 p=SANGUE
Power Trip|soco punho n=3 so=seta sop=SANGUE
Pursuit|soco pe n=2 f=1 corte=1
Thief|soco mao f=1.25 dr drp=ELECTRIC drf=moeda
Wicked Blow|soco punho f=1.6 p=SANGUE rp=SANGUE corte=1 ch
Dark Pulse|tiro anel mov=aneis n=5 s=1.15 im=anel
Night Daze|tiro lua s=1.3 giro p=SANGUE ch im=portal m=portal
Snarl|tiro anel mov=aneis n=3 s=1 im=presa
Nasty Plot|grande mascara f=.9 im=exclama so=chama
Hone Claws|orbita lamina n=4 f=1.2 giro im=estrela5
Obstruct|escudo tijolo n=6 f=1.2 giro
Crunch|boca presa via=dentro f=1.3 p=ALGODAO cr
Foul Play|soco mao via=volta f=1.4 im=mascara
Jaw Lock|boca presa via=dentro f=1.3 im=corrente
Throat Chop|soco palma f=1.3 corte=1 im=nota imr=0
Darkest Lariat|soco punho n=3 via=volta f=1.5 corte=3
False Surrender|soco agulha n=5 f=1.4 via=baixo
Kowtow Cleave|corte lamina via=marreta f=1.5 corte=1 len=2.2 cr
Dark Void|tiro portal s=1.4 tr=fumo pega=zz j=fecha im=portal
Fake Tears|tiro lagrima n=3 mov=arco p=WATER tr=gota pega=lagrima,divisa j=cai sp=WATER
Flatter|tiro coracao n=2 mov=helice p=ROSA tr=nao pega=seta,espiral j=sobe sp=ROSA
Parting Shot|tiro mascara mov=zigue s=1 pega=divisa j=cai im=mascara
`);
L('FAIRY', `
Dazzling Gleam|onda estrela5 n=16 f=.18 giro ar an=3 torre=luz
Disarming Voice|onda coracao n=10 f=.17 ar empe p=ROSA an=3
Draining Kiss|soco coracao f=1.2 p=ROSA dr drp=ROSA drf=coracao
Spirit Break|soco chifre f=1.35 im=estrela5 ch
Fairy Wind|tiro tornado s=1 tr=estrela5
Fleur Cannon|tiro petala mov=volta n=6 s=1.5 f2=bola ch co=luz tr=petala
Moonblast|tiro lua s=1.5 giro co=luz im=lua tr=estrela5 m=lua
Alluring Voice|tiro nota mov=helice n=3 so=coracao p=ROSA
Springtide Storm|tiro tornado s=1.5 tr=coracao so=coracao sop=ROSA t2=FLYING
Geomancy|orbita estrela5,folha n=8 co=luz p=AURORA cr
Moonlight|cura lua,estrela5 n=5 lp=LUZ
Play Rough|soco punho n=5 so=estrela5,coracao im=nuvem ims=1.3
Baby-Doll Eyes|tiro olho n=2 s=.9 tr=estrela5 pega=estrela5,divisa j=cai
Charm|tiro coracao mov=zigue s=1.1 p=ROSA tr=coracao pega=coracao j=volta sp=ROSA
Sweet Kiss|tiro coracao mov=helice n=3 s=.9 p=ROSA tr=estrela5 pega=coracao,espiral j=fecha sp=ROSA
`);
L('FIGHTING', `
Close Combat|soco punho n=7 ch
Body Press|soco palma n=2 via=cima f=1.7 cr ch
Cross Chop|soco palma n=2 via=cruz f=1.7 corte=2 ang=.8
Dynamic Punch|soco punho f=1.5 im=estrela5 so=espiral cr ch
Hammer Arm|soco punho via=marreta f=1.5 cr
Sacred Sword|corte lamina via=arco f=1.4 corte=3 len=1.8 p=LUZ rp=LUZ
Sky Uppercut|soco punho via=baixo f=1.45 co=luz
Submission|soco mao via=volta n=3 f=1.4 cr
Superpower|soco punho n=2 via=cruz f=1.8 cr ch aura=chama
Axe Kick|chute pe via=marreta f=1.5 corte=1 cr
Collision Course|corpo aura=bola cr ch co=chama im=dragao
Flying Press|soco asa via=cima f=1.6 t2=FLYING ch
Focus Punch|soco punho f=1.8 co=luz ch cr
Aura Sphere|tiro bola s=1.3 p=DRAGON tr=bloco f2=espiral p2=ICE im=anel imp=DRAGON
Vacuum Wave|tiro anel mov=aneis n=3 s=1 p=FLYING
Circle Throw|tiro mao s=1.1 giro im=espiral imr=9
Focus Blast|tiro bola s=1.45 tx=60 cr ch
Meteor Assault|tiro estrela5 mov=fila n=4 giro s=1.4 cr ch
Secret Sword|tiro lamina s=1.45 p=DRAGON im=lamina
Storm Throw|tiro mao n=2 s=1.05 mov=volta ch
Brick Break|soco palma via=cima f=1.3 so=tijolo sop=FIRE im=tijolo
Double Kick|chute pe n=2 f=1.4
Drain Punch|soco punho f=1.2 dr
Low Kick|chute pe via=baixo f=1.2
Revenge|soco punho n=2 f=1.4 im=exclama imp=SANGUE
Reversal|soco mao via=volta f=1.3 im=espiral imr=8
Rock Smash|soco punho via=cima f=1.1 so=pedra sop=ROCK
Seismic Toss|soco mao via=cima f=1.4 cr co=terra
Triple Kick|chute pe n=3 f=1.4
Vital Throw|soco mao via=arco f=1.35 cr
Wake-Up Slap|soco palma via=arco f=1.4 im=exclama
Arm Thrust|soco palma n=4 f=1.3
Force Palm|soco palma f=1.35 im=anel
Karate Chop|soco palma via=cima f=1.25 corte=1
Low Sweep|chute pe via=volta f=1.2 corte=1
Mach Punch|soco punho f=1.05 aura=bolinha
Power-Up Punch|soco punho f=1.1 so=seta
Rolling Kick|chute pe via=volta f=1.4 corte=2
Upper Hand|soco palma via=baixo f=1.35 im=exclama
Bulk Up|sobe punho,seta n=6 f=1.4 p=FIGHTING cr
Counter|parede placa f=1.1 im=punho
Coaching|sobe exclama,seta n=6 f=1.2 im=estrela5
Detect|escudo olho n=3 f=1.4 im=olho p=LUZ
High Jump Kick|chute pe via=cima f=1.6 cr ch
Jump Kick|chute pe via=reto f=1.5 ch
`);
L('FLYING', `
Air Slash|tiro lua n=3 s=1.15 giro corte=2
Aeroblast|tiro tornado s=1.45 mov=reto ch im=espiral imr=9 m=vento
Beak Blast|tiro broca s=1.4 t2=FIRE tr=chama
Gust|tiro tornado s=.95
Hurricane|tiro tornado s=1.5 co=agua im=tornado ims=1.3 imd=.6
Oblivion Wing|tiro asa n=2 s=1.3 p=SANGUE dr drp=SANGUE
Bleakwind Storm|tiro tornado s=1.4 t2=ICE tr=floco
Chatter|tiro nota n=3 mov=tres s=.95 tr=pena so=nota
Aerial Ace|corte asa via=passa corte=2 len=1.9 f=1.1
Acrobatics|soco asa n=3 via=volta f=1.3
Peck|soco broca f=.8
Pluck|soco broca n=2 f=1.2 so=semente sop=ROSA
Wing Attack|soco asa n=2 via=cruz f=1.8
Sky Drop|soco mao via=cima f=1.3 cr ch
Air Cutter|cone lua n=9 giro f=.24
Bounce|corpo cr ch im=estrela5
Fly|corpo corte=2 ch
Sky Attack|corpo corte=3 len=2 ch co=luz im=passaro
Brave Bird|soco passaro via=passa f=1.7 ch
Drill Peck|soco broca f=1.3 giro im=espiral imr=10
Dragon Ascent|soco passaro via=cima f=1.8 t2=DRAGON co=luz ch cr
Dual Wingbeat|soco asa n=2 via=arco f=1.8 corte=2
Feather Dance|tiro pena mov=volta n=6 s=1.1 pega=pena j=cai tr=pena
Roost|cura pena n=7
Tailwind|orbita pena,divisa n=8 vz=11 reto im=tornado
`);
L('DRAGON', `
Dragon Breath|cone chama n=18 f=.19
Dragon Pulse|jato dragao tx=9 s=1.7
Eternabeam|jato estrela5 giro tx=28 s=1.6 p=PSYCHIC ch
Fickle Beam|jato dragao tx=14 s=1.3 lado=1
Dragon Dance|orbita chama,dragao n=6 f=1.3 vz=9
Clangorous Soul|sobe escama,nota n=8 f=1.2 cr im=dragao
Dragon Claw|garra mao garra=3 garra2 f=1.25
Dragon Hammer|soco martelo via=marreta f=1.4 cr
Dragon Rush|soco dragao via=passa f=1.7 ch
Dual Chop|soco palma n=2 via=cruz f=1.7 corte=2
Glaive Rush|soco lamina f=1.7 via=passa corte=1 len=2 ch
Order Up|soco disco f=1.3 giro so=estrela5
Breaking Swipe|soco cauda via=volta f=1.3 corte=1 ch
Dragon Tail|soco cauda via=arco f=1.4
Roar of Time|tiro anel mov=aneis n=6 s=1.6 f2=estrela5 im=sol imr=-6 ch cr
Spacial Rend|tiro lua s=1.7 giro p=FAIRY im=portal corte=1 ch
Twister|tiro tornado s=1.05
Clanging Scales|tiro escama mov=volta n=7 s=1.3 tr=anel ch
Core Enforcer|tiro tri s=1.5 giro p=CURA im=zz imp=CURA ch m=luz
Draco Meteor|tiro pedra mov=queda n=5 s=1.5 giro co=chama cr ch m=fogo
Dragon Darts|tiro dragao n=2 s=1.4
Dragon Energy|tiro dragao s=1.8 tx=70 ch co=luz m=fogo
Dragon Rage|tiro chama s=1.3 im=dragao m=fogo
Dynamax Cannon|tiro bola s=1.5 f2=raiozinho p2=ROSA p=PSYCHIC ch co=luz
Scale Shot|tiro escama mov=fila n=4 s=.95 giro
Outrage|soco dragao n=2 f=1.5 aura=chama
`);
L('BUG', `
Megahorn|soco chifre f=1.7 ch
X-Scissor|corte lamina n=2 via=cruz f=1.5 corte=2 ang=.8 len=1.9
Leech Life|boca presa via=dentro f=.9 dr drp=SANGUE
Lunge|corpo aura=bolinha corte=1
First Impression|soco pinca f=1.6 im=exclama ch
Attack Order|tiro abelha mov=volta n=6 s=1.2
Pin Missile|tiro agulha n=4 s=1.1
Pollen Puff|tiro nuvem mov=arco s=1.15 p=ELECTRIC so=petala tr=bloco m=planta
Bug Bite|boca presa via=dentro f=.95
Fell Stinger|soco agulha f=1.5 so=seta
Infestation|soco abelha n=6 f=1 
Skitter Smack|soco cauda via=baixo f=1.2 corte=1
Steamroller|soco bola via=gira f=1.5 giro cr
U-turn|soco passaro via=volta f=1.2 corte=1
Fury Cutter|corte lamina corte=3 len=1.3 f=.9 via=arco
Pounce|soco pe via=cima n=2 f=1.4
Twineedle|soco agulha n=2 f=2
Bug Buzz|onda nota n=12 ar an=4 f=.15 empe
Quiver Dance|orbita asa,petala n=8 f=1.2 vz=9 p=FAIRY
Defend Order|escudo abelha n=8 f=1.2
Heal Order|cura abelha n=7 f=1.1
Silk Trap|escudo teia n=4 f=1.7 p=ALGODAO im=teia
Tail Glow|grande sol f=.8 giro p=LUZ co=luz
Signal Beam|jato raiozinho giro tx=20 p=PSYCHIC s=1.2
Silver Wind|cone pena n=18 f=.16 p=STEEL arcos=2
Struggle Bug|cone abelha n=12 f=.13
String Shot|tiro teia s=1 p=ALGODAO tr=bloco pega=teia j=fecha sp=ALGODAO im=teia
`);
L('POISON', `
Sludge Bomb|tiro bola s=1.25 mov=arco tr=gota so=bolha ch
Acid|tiro gota n=3 s=.9
Acid Spray|tiro gota mov=tres n=5 s=.8 p=CURA
Barb Barrage|tiro espinho n=5 s=.95
Gunk Shot|tiro bola mov=fila n=3 s=1.35 giro tr=gota im=caveira ch
Poison Sting|tiro agulha s=1
Sludge|tiro bola s=1.1 tr=gota
Smog|tiro nuvem s=1 p=DARK tr=fumo so=nuvem
Venoshock|tiro caveira s=1.1 im=caveira co=agua
Belch|tiro nuvem mov=fila n=3 s=1.4 p=BUG tr=bolha ch
Clear Smog|tiro nuvem n=2 s=1 p=ALGODAO tr=fumo
Malignant Chain|tiro corrente s=1.5 im=corrente ims=1.3 
Acid Armor|orbita gota n=8 fecha im=escudo
Coil|orbita anel,cauda n=5 f=1.4 fecha
Baneful Bunker|escudo espinho n=9 f=1.3 giro
Cross Poison|corte lua corte=2 ang=.8 len=1.8 so=bolha
Poison Fang|boca presa via=dentro so=gota
Mortal Spin|soco disco via=gira giro f=1.4 corte=2
Poison Tail|soco cauda via=arco f=1.25 corte=1
Poison Jab|soco punho n=3 f=1.1 so=bolha
Dire Claw|garra mao garra=4 f=1.2 im=caveira
Poison Powder|tiro nuvem n=3 s=1 tr=bloco pega=bolha j=sobe nuv
Toxic|tiro gota mov=queda n=3 s=1.1 pega=caveira,bolha j=sobe im=caveira
Poison Gas|tiro nuvem mov=volta n=4 s=1 tr=fumo pega=nuvem j=volta nuv
Toxic Thread|tiro teia s=1 tr=gota pega=teia,gota j=fecha
Venom Drench|tiro gota mov=arco n=5 s=1 pega=gota,divisa j=cai
Sludge Wave|onda onda n=9 f=.45 an=3 torre=agua
`);
L('NORMAL', `
Growth|sobe folha,seta n=6 f=1.2 p=GRASS
Swords Dance|orbita lamina n=6 f=1.7 reto vz=9 p=STEEL
Defense Curl|orbita anel n=4 f=1.5 fecha im=escudo
Harden|escudo gelo n=6 f=1.1
Howl|sobe nota,seta n=6 im=presa imr=0
Shell Smash|orbita concha n=6 f=1.3 giro cr jorra p=OSSO im=estrela5
Stuff Cheeks|cura semente n=5 p=TERRA im=coracao imp=ROSA
Work Up|sobe chama,exclama n=6 p=FIRE
Transform|orbita bolha n=9 fecha p=FAIRY im=espiral imr=8
Belly Drum|grande bola f=.8 p=FIGHTING ch cr im=punho imp=FIGHTING
Fillet Away|orbita lamina,seta n=6 giro p=SANGUE f=1.2
Milk Drink|cura gota,coracao n=6 p=ALGODAO
Morning Sun|cura sol n=4 f=1.6 giro p=LUZ lp=LUZ
Protect|escudo escudo n=3 f=1.6 p=CURA
Recover|cura cruz n=6 p=CURA
Sharpen|orbita tri n=5 f=1.3 giro im=lamina imp=STEEL
Slack Off|cura zz,cruz n=5 lp=WATER p=CURA
Soft-Boiled|cura ovo n=4 f=1.6 im=ovo
Stockpile|orbita bolha n=6 fecha f=1.4 p=WATER
Swallow|cura bolha n=6 fecha lp=WATER p=WATER
Tidy Up|orbita estrela5,leque n=6 f=1.2 vz=9
Wish|cura estrela5 n=4 f=1.4 giro p=LUZ lp=LUZ im=estrela5
Slash|garra mao garra=3 f=1.05
Quick Attack|corpo aura=bolinha
Horn Attack|soco chifre f=1.2 p=OSSO
Chip Away|soco punho n=3 f=1 cr
Covet|soco mao f=1.1 dr drp=ROSA drf=coracao
Crush Claw|garra mao garra=3 garra2 f=1.2 cr
Dizzy Punch|soco punho f=1.2 so=passaro,estrela5 im=espiral imr=8
Double Hit|soco cauda n=2 via=cruz f=1.4
Double Slap|soco palma n=2 via=arco f=1.4
Endeavor|soco cabeca f=1.1 n=2 im=exclama
Facade|soco punho n=2 f=1.4 im=exclama imp=SANGUE
Flail|soco cauda n=4 via=volta f=1.2
Fury Attack|soco chifre n=4 f=1.2 p=OSSO
Fury Swipes|garra mao garra=2 garra2 f=.9
Headbutt|soco cabeca f=1.15 so=estrela5 sop=ELECTRIC
Pound|soco palma via=cima f=1.1
Rapid Spin|soco disco via=gira f=1.3 giro
Retaliate|soco punho f=1.3 im=cruz imp=SANGUE
Scratch|garra mao garra=3 f=.8
Stomp|chute pe via=cima f=1.4 cr
Super Fang|boca presa via=dentro f=1 p=OSSO cr
Tackle|corpo
Tail Slap|soco cauda n=3 via=arco f=1.4
Trump Card|soco placa n=4 giro f=1 so=estrela5
Comet Punch|soco punho n=4 f=1.1 so=estrela5 sop=ELECTRIC
Cut|corte corte=1 len=1.6
Fake Out|soco palma n=2 via=cruz f=1.5 im=exclama
False Swipe|corte lamina via=arco corte=1 len=1.3 f=.9 p=STEEL
Natural Gift|soco semente via=arco f=1.1 so=semente,folha sop=GRASS p=ROSA
Pay Day|soco mao f=1 so=moeda,moeda sop=ELECTRIC im=moeda imp=ELECTRIC
Rage|soco punho f=1 im=olhar imp=SANGUE p=FIGHTING
Smelling Salts|soco palma via=arco f=1.2 so=nuvem im=exclama
Vise Grip|soco pinca f=1.35 p=STEEL
Extreme Speed|corpo aura=raiozinho corte=3 len=1.9 ang=.25
Double-Edge|corpo aura=estrela5 ch cr
Giga Impact|corpo aura=bola ch cr co=luz im=espiral imr=10 p=PSYCHIC
Hyper Fang|boca presa via=dentro f=1.35 p=OSSO
Mega Kick|chute pe f=1.7 cr ch
Mega Punch|soco punho f=1.55 ch
Rock Climb|soco mao n=3 via=baixo f=1.3 so=pedra sop=ROCK
Skull Bash|soco cabeca f=1.6 cr ch
Slam|soco cauda via=marreta f=1.3 cr
Strength|soco punho via=marreta f=1.35 so=pedra sop=ROCK
Take Down|soco cabeca f=1.3 aura=bolinha
Wring Out|soco mao n=2 via=cruz f=1.7 im=espiral imr=9
Crush Grip|soco mao n=2 via=cruz f=1.8 cr ch
Frustration|soco punho n=5 f=1.2 im=nuvem imp=DARK
Hyper Drill|soco broca f=1.7 ch
Last Resort|corpo aura=estrela5 ch cr im=estrela5 co=luz
Multi-Attack|garra mao garra=3 garra2 f=1.3 p=AURORA rp=AURORA im=cruz
Raging Bull|soco chifre n=2 f=1.8 p=SANGUE cr
Return|soco coracao f=1.4 p=ROSA so=coracao sop=ROSA
Body Slam|corpo cr ch
Boomburst|onda anel n=0 ar an=6 cr
Hyper Voice|onda nota n=10 ar an=4 f=.18 empe
Round|onda nota n=8 ar an=2 f=.2 vira=2 empe p=FAIRY
Egg Bomb|tiro ovo mov=arco s=1.35 giro ch cr so=ovo
Feint|tiro punho s=1 tr=bloco im=exclama
Hidden Power|tiro bola mov=volta n=6 s=1 p=AURORA m=luz
Present|tiro presente mov=arco s=1.15 giro p=ROSA so=estrela5
Revelation Dance|tiro leque mov=helice n=3 s=1.2 giro p=FAIRY so=petala
Secret Power|tiro portal s=1 p=AURORA im=estrela5 m=luz
Spike Cannon|tiro espinho mov=fila n=3 s=1 p=OSSO
Swift|tiro estrela5 n=5 s=.95 giro p=ELECTRIC tr=estrela5
Tri Attack|tiro tri mov=volta n=3 s=1.35 giro p=AURORA im=tri imp=AURORA t2=ELECTRIC
Weather Ball|tiro bola s=1.05 f2=sol p2=LUZ tr=nuvem m=luz
Barrage|tiro ovo mov=arco n=3 s=.9
Echoed Voice|tiro anel mov=aneis n=5 s=.9 so=nota
Judgment|tiro sol mov=queda n=4 s=1.35 p=LUZ co=luz,luz ch
Population Bomb|tiro cabeca n=6 s=.95 p=TERRA im=presa
Relic Song|tiro nota mov=helice n=4 s=1.05 p=AURORA so=nota m=luz
Snore|tiro zz mov=fila n=3 s=1.05 p=GHOST so=zz
Sonic Boom|tiro lua s=1.1 tr=anel
Techno Blast|tiro engrenagem s=1.45 giro p=AURORA ch co=luz m=raio
Tera Blast|tiro gelo mov=volta n=5 s=1.25 p=AURORA tr=estrela5 im=estrela5 m=luz
Tera Starstorm|tiro estrela5 mov=queda n=6 s=1.35 giro p=AURORA co=luz ch
Terrain Pulse|tiro anel mov=solo n=4 s=1.05 p=CURA co=luz
Uproar|tiro anel mov=aneis n=4 s=1.15 im=nota so=nota
Glare|tiro olhar s=1.3 p=ELECTRIC tr=nao pega=olhar j=grande sp=ELECTRIC ele
Sing|tiro nota mov=zigue n=1 s=1.1 p=FAIRY tr=estrela5 pega=nota,zz j=volta sp=FAIRY
Captivate|tiro coracao n=2 p=ROSA tr=estrela5 pega=coracao,divisa j=cai sp=ROSA
Confide|tiro nuvem s=1 tr=nota pega=divisa j=cai im=nuvem
Growl|tiro anel mov=aneis n=3 s=.9 tr=nao pega=divisa j=cai
Leer|tiro olhar s=1.1 tr=nao pega=divisa j=cai im=olhar p=SANGUE
Lovely Kiss|tiro coracao s=1.3 p=SANGUE pega=zz,coracao j=sobe tr=nao
Noble Roar|tiro anel mov=aneis n=5 s=1.1 tr=nao pega=divisa,exclama j=cai
Play Nice|tiro mao s=1 p=FAIRY tr=estrela5 pega=divisa,estrela5 j=cai
Scary Face|tiro mascara s=1.3 p=DARK tr=fumo pega=divisa j=cai im=mascara imp=DARK
Screech|tiro anel mov=zigue s=1.15 tr=anel pega=divisa,raiozinho j=cai
Supersonic|tiro anel mov=aneis n=4 s=1 p=PSYCHIC tr=nao pega=espiral,estrela5 j=volta
Swagger|tiro exclama n=2 p=FIGHTING pega=seta,espiral j=sobe sp=FIGHTING
Tail Whip|tiro cauda mov=zigue s=1 pega=divisa j=cai tr=nuvem
Tearful Look|tiro lagrima n=2 s=1 p=WATER tr=gota pega=lagrima,divisa j=cai sp=WATER
Teeter Dance|tiro nota mov=volta n=4 pega=espiral,nota j=volta p=FAIRY sp=FAIRY
Tickle|tiro pena n=3 mov=zigue pega=pena,divisa j=cai p=FLYING tr=nao
Hyper Beam|jato estrela5 tx=26 s=1.4 giro p=PSYCHIC
Razor Wind|cone lua n=8 giro f=.28 arcos=2
Wrap|corpo im=espiral imr=6 ims=1.1
Bind|corpo im=corrente ims=1.2
Constrict|corpo im=cauda ims=1
Thrash|soco punho n=3 f=1.2 aura=estrela5
`);

// v197: os três modelos de 21/12 ganham a matéria em volta do impacto deles; e a luta já abre pedindo as folhas dos golpes que estão em jogo
for (const n of ['Thunderbolt', 'Vine Whip', 'Icicle Crash']) if (MODELOS[n] && CENAS[n]) acrescenta(MODELOS[n], CENAS[n], { ...nucleo, alvoDe });
ligar({ materia: preparaGolpes });

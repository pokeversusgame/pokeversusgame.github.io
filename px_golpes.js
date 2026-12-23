// px_golpes.js — v171: a lista dos golpes com animação nova, um por linha: "Nome|gesto figura detalhes" (o significado está em px_familia.js).
// Lotes por tipo. Um golpe que sai desta lista volta sozinho para o desenho antigo.
import { golpe } from './motor.js';
import { GOLPES } from './dados.js';
import { lote } from './px_familia.js';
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
Eerie Impulse|tiro espiral giro s=1.2 tr=raio pega=divisa j=cai ele p=GHOST
Charge Beam|jato raiozinho giro tx=20
Discharge|onda raios an=2
Overdrive|onda nota n=12 ar an=3 f=.17 raios
Parabolic Charge|onda raiozinho n=10 vira=1.2 giro dr drp=ELECTRIC drf=raiozinho
Electro Ball|tiro bola tr=raio giro
Electroweb|tiro teia s=1.3 giro tr=faisca im=teia ims=1.2 imd=.7
Volt Switch|tiro raiozinho mov=volta n=4 tr=raio s=1.1
Zap Cannon|tiro bola s=1.25 tr=raio f2=raiozinho cr ch
Electro Shot|tiro agulha mov=helice n=3 s=1.3 tr=raio co=luz
Rising Voltage|tiro raiozinho mov=solo n=3 empe tr=faisca co=luz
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
Bullet Seed|tiro semente mov=fila n=3 s=.8 tr=bloco
Giga Drain|tiro bola mov=helice n=3 s=1.1 dr im=espiral
Grav Apple|tiro bola mov=queda s=1.1 p=ROSA co=raiz tr=folha
Leaf Storm|tiro folha mov=helice n=6 s=1.15 tr=folha tx=60 giro ch
Leaf Tornado|tiro tornado s=1.2 tr=folha
Magical Leaf|tiro folha n=3 tr=estrela5 p=AURORA
Mega Drain|tiro bola mov=helice n=2 dr
Seed Bomb|tiro semente mov=arco n=3 s=1.05 tr=fumo ch
Seed Flare|tiro sol s=1.4 giro tr=petala co=luz ch
Apple Acid|tiro gota n=3 p=CURA t2=POISON mov=arco
Frenzy Plant|tiro tora mov=solo n=4 empe s=1.25 tr=folha co=raiz cr
Grass Pledge|tiro folha mov=solo n=3 empe co=raiz,luz
Matcha Gotcha|tiro espiral s=1.2 giro tr=gota dr
Syrup Bomb|tiro ovo mov=arco p=FIRE s=1.1 tr=gota im=teia imp=FIRE
Sleep Powder|tiro nuvem n=3 tr=fumo pega=zz j=sobe nuv sp=FLYING
Grass Whistle|tiro nota mov=zigue n=1 tr=folha pega=nota,zz j=volta
Spore|tiro cogumelo s=1.1 tr=bolha pega=cogumelo,zz j=cai nuv
Stun Spore|tiro nuvem n=2 p=ELECTRIC tr=bloco pega=raiozinho j=fecha nuv sp=ELECTRIC ele
Cotton Spore|tiro nuvem mov=volta n=4 p=ALGODAO sp=ALGODAO tr=nao pega=nuvem j=fecha
Strength Sap|tiro raiozinho mov=helice n=2 pega=divisa j=cai p=CURA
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
Flower Trick|soco petala via=gira f=1.1 so=estrela5,petala giro im=estrela5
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
Freeze-Dry|tiro floco s=1.3 giro tr=fumo co=gelo im=floco
Frost Breath|tiro nuvem mov=fila n=3 tr=fumo s=1.1
Glaciate|tiro onda s=1.3 tr=floco co=gelo cr
Ice Shard|tiro espinho n=3 s=.95 tr=floco
Icicle Spear|tiro agulha mov=fila n=3 s=1.4 tr=floco
Ice Hammer|soco martelo via=marreta f=1.3 co=gelo cr
Ice Spinner|soco disco via=gira f=1.3 corte=2 giro
Triple Axel|chute pe n=3 via=arco corte=1 so=floco
Icy Wind|cone nuvem n=14 arcos=3 f=.14
Powder Snow|cone floco n=20 giro f=.12
Aurora Veil|parede placa p=AURORA lp=AURORA f=1.2
Ice Ball|corpo bola co=gelo
`);

// cenas_receitas.js — v197: a receita de matéria de cada golpe (o significado das peças está em materia.js). Estilo do bloco; "=outro" troca o estilo do golpe e "@outro" o de uma peça.
// Os 11 golpes modelo aprovados em 30/12/2026 ficam em cenas_materia.js. Aqui cada linha é uma combinação própria: não repetir.
import { golpe } from './motor.js';
import { GOLPES } from './dados.js';
import './cenas_materia.js';
import { receitas } from './materia.js';
const ficha = n => Object.prototype.hasOwnProperty.call(GOLPES, n) ? golpe(n) : null, R = (e, t) => receitas(e, t, ficha);

R('folha', `
Energy Ball|vo:co es:um li:an re
Absorb|vo:re ri:12 ch
Bullet Seed|vo:re es:pq re:10
Giga Drain|vo:he ri:26 ch li:lq,.7
Grass Knot|li:du es:fl,.7 rs:14
Grassy Glide|ar:bx ch rr:14
Grav Apple|cm:ca ra:7@pedra re es:pq
Horn Leech|vu:chifre,vem ri:18 ch
Leaf Storm|vo:re,1.3 cc li:ci rr:30
Leaf Tornado|vo:re li:ci,.8 rr:20
Magical Leaf|=aurora vo:ar ar:lq re
Mega Drain|vo:he ri:18 cm:en,.8
Needle Arm|es:pq li:ra,.9 re:12
Petal Blizzard|=fada on:ar rr:26 ch
Power Whip|ar:dn,1.1 ra:9@terra li:fi re
Razor Leaf|cn:re ar:m3,.8 re:14
Seed Bomb|vo:co,.8 es:tr li:an,.8 ch re
Seed Flare|=luz vo:an li:co@folha es:um re@folha
Solar Beam|=luz ja:he es:um,1.1 cc li:mu@folha re:16
Wood Hammer|vu:martelo,desce ra:10@terra es:fl re
Apple Acid|=veneno vo:re po es:pq rc:14
Branch Poke|ar:um,.8 re:8
Drum Beating|es:an li:mu,.8 ra:7@terra
Flower Trick|=fada vu:petala,gira es:ro re
Frenzy Plant|li:co,1.1 li:an ra:12@terra re
Grass Pledge|li:co,.8 ch rs:18
Ivy Cudgel|vu:tora,desce ar:vt re
Leafage|ar:g2,.9 re:10
Matcha Gotcha|vo:an es:um,.9@agua ri:14 po
Petal Dance|=fada vu:petala,roda ar:es rr:20
Solar Blade|=luz ar:dn,1.25 cc li:fi@folha re
Syrup Bomb|=fada vo:co po rc:16 es:um,.8
Trailblaze|cm:at,.8 ch re:12
Trop Kick|vu:pe,vem ar:up re@fada li:lq,.7
Vine Whip|ar:dn,.9 re:12 ch
Sleep Powder|rc:12 ch:.7
Cotton Guard|=vento li:an,.8 rs:12
Grass Whistle|=som rr:8@folha
Spore|rs:12 li:an,.6
Stun Spore|=luz rc:12
Cotton Spore|=vento rr:12
Ingrain|li:du,.7 ra:7@terra
Spiky Shield|li:ra,.7 ch
Strength Sap|=fada ri:14 ch:.7
Synthesis|=luz li:lq,.7@folha rs:12
`);
R('veneno', `
Sludge Bomb|vo:re es:um po li:an,.8 re
Acid|vo:re po:.8 rc:12
Acid Spray|vo:li,.7 es:fl,.7 re:12
Barb Barrage|vo:ar,.7 li:ra cm:ch,.8 re:10
Gunk Shot|vo:co,1.2 vu:caveira,cresce es:du po
Poison Fang|li:bo,.9 po:.8 re:10
Poison Jab|vu:punho,vem es:fi,.8 re
Poison Sting|vo:ar,.5 es:pq,.7
Sludge|vo:co es:pq po rc:12
Sludge Wave|on:li po li:mu re:16
Smog|vo:an,.8 li:ci,.7 ch
Venoshock|vo:he vu:caveira,sobe es:um,.8
Belch|vo:an li:lq es:um re@inseto
Clear Smog|=vento vo:an li:ci,.7 rr:12
Dire Claw|ar:g4 vu:mao,desce re:14
Malignant Chain|vu:corrente,treme cm:gi po
Mortal Spin|ar:vt li:ci,.6 re:12
Poison Tail|ar:um,1.05 po:.9 rc:12
Acid Armor|po li:an,.8
Coil|ar:es,.8 ch
Poison Powder|rc:14 po:.7
Toxic|vu:caveira,sobe po rs:10
Baneful Bunker|li:ra,.8 po
Poison Gas|li:ci,.7
Toxic Thread|vu:teia,fica,.9 po:.6
Venom Drench|rc:16 li:an,.6
`);
R('normal', `
Slash|ar:g3 ch re:16
Quick Attack|cm:at,.8@vento es:pq re:8
Horn Attack|vu:chifre,vem,.9 es:pq re:10
Extreme Speed|cm:ch@vento ar:m3 re:14
Body Slam|ra:9@terra es:fl li:an,.7@terra re
Boomburst|=som on:fl cc es:du li:ra
Chip Away|es:fi,.8 ra:5@pedra re:10
Covet|=fada vu:mao,vem ri:12
Crush Claw|vu:mao,desce ar:g4 re
Dizzy Punch|es:um,.8 cm:gi@luz re:10
Double Hit|ar:v es:pq re:12
Double Slap|vu:palma,dois ar:fr,.7
Double-Edge|cm:at es:du ra:9@terra re
Egg Bomb|=fogo vo:co,.8 es:tr ch re@normal
Endeavor|es:su,.8 vu:cabeca,vem,.8 re:10
Facade|=luta vu:punho,fila es:pq ch
Feint|vo:co,.7 es:pq ar:um,.6
Flail|ar:ch re:16 ch
Fury Attack|cm:ch,.8 es:pq,.8 re:8
Fury Swipes|ar:g2 ar:ch,.7 re:8
Giga Impact|=mente cm:at,1.2 cc ra:12@terra es:um,1.2 li:ci,.9
Headbutt|es:um,.9 cm:gi,.7@luz ch
Hidden Power|=aurora vo:he cm:en es:um,.9
Hyper Beam|=fogo ja:an cc es:um,1.25 ra:12 re
Hyper Fang|li:bo,1.1 es:pq ra:6@terra
Hyper Voice|=som on:es es:um,.9 li:mu,.7
Mega Kick|vu:pe,vem es:um,1.15 ra:11@terra li:lq,.8
Mega Punch|vu:punho,vem es:du ch li:an,.8
Pound|es:pq ch:.8
Present|=fada vo:re es:um,.9@fogo rc:12
Rapid Spin|=vento ar:vt,.9 rr:10
Razor Wind|=vento cn:ar ar:lq re:14
Retaliate|=treva ar:cz es:um,.8 re:12
Revelation Dance|=fada vo:he li:lq cm:gi rr:14
Rock Climb|=terra li:fi@pedra ar:g2 ra:8 rc:12@pedra
Round|=som on:ar rr:10
Scratch|ar:g3,.8 re:6
Secret Power|=aurora vo:an li:co,.7 rs:12
Skull Bash|vu:cabeca,vem ra:10 es:um cm:at@terra
Slam|ar:dn ra:8@terra es:fl,.8
Spike Cannon|vo:co,.6 cm:ch li:ra,.8
Stomp|vu:pe,desce ra:8@terra es:fl,.8
Strength|=luta li:fi@terra es:um,.9 rc:12@pedra
Super Fang|li:bo es:pq ch
Swift|=luz vo:re cm:en,.8 es:ro,.8
Tackle|es:pq,.9 re:8@terra
Tail Slap|ar:lq es:pq
Take Down|cm:at,.9 ra:7@terra es:um,.9
Tri Attack|=aurora vo:he li:an,.8@fogo es:um,.8@raio re:12@gelo
Trump Card|=treva vu:placa,roda ar:x,.8 re:12
Weather Ball|=aurora vo:co,.8 es:um,.8 rc:12
Wrap|li:ci,.7 ar:es,.8
Wring Out|vu:mao,dois es:pq ar:es,.7
Barrage|vo:re,.8 es:tr,.7
Bind|ar:es,.9 ch
Comet Punch|es:ro vu:punho,fila,.9
Constrict|ar:es,.7 rr:8
Crush Grip|vu:mao,dois,1.15 es:um ra:10@terra
Cut|ar:dn,.9 re:8
Echoed Voice|=som vo:an,.8 es:du,.8
Fake Out|vu:palma,dois,.9 es:pq,1.2
False Swipe|=metal ar:um,.9 re:6
Frustration|=treva cm:at,.9 vu:nuvem,cresce es:ro
Hyper Drill|=metal cm:at es:fi li:ci,.7 ra:9@pedra
Judgment|=luz li:co,1.1 cm:ca cc rc:20
Last Resort|=luz cm:at,1.1 vu:sol,cresce es:um,1.1 ch re
Multi-Attack|=aurora ar:g4 ar:x,.9 vu:cruz,fica re
Natural Gift|=folha es:um,.8 li:lq,.8 rc:12@fada
Pay Day|=luz es:pq rc:16 ch:.8
Population Bomb|vo:re es:tr vu:cabeca,fila rr:14
Rage|=luta es:pq li:an,.7 vu:olhar,treme,.8
Raging Bull|=luta vu:chifre,vem ra:9@terra li:fi es:um,.9
Relic Song|=som vo:he cm:gi rr:16
Return|=fada cm:at,.9 es:um vu:coracao,cresce re:14
Smelling Salts|=vento ar:um,.9 es:pq li:lq,.6
Snore|=som vo:an,.7 li:lq,.6 rs:8
Sonic Boom|=som vo:ar ar:um,.7
Techno Blast|=metal vo:co cm:sa es:du cc re
Tera Blast|=aurora vo:an,.9 li:ra es:pq re:16@gelo
Tera Starstorm|=luz vo:re cm:ca,1.1 es:ca cc re@aurora
Terrain Pulse|=aurora vo:an,.9 cc li:an,.8
Thrash|ar:ch es:ro ra:8@terra re
Uproar|=som vo:an es:um,.9 li:ra,.8 ch
Vise Grip|=metal ar:te vu:pinca,fica,.8
Growth|=folha li:co,.6 rs:12
Swords Dance|=metal cm:he,.9 ch li:an,.6
Defense Curl|ar:es,.7
Glare|=luz vu:olhar,treme
Harden|=metal li:an,.6
Howl|=som li:lq,.7
Shell Smash|cm:sa,.8 re:14
Sing|=som rr:12
Stuff Cheeks|rs:8
Work Up|=luta li:an,.9
Transform|=fada li:ci,.6
Belly Drum|=som es:du,.7 li:lq,.6
Captivate|=fada vu:coracao,sobe,.8
Confide|=som vu:nuvem,sobe,.7
Fillet Away|=treva ar:ch,.7
Growl|=som es:pq
Leer|=treva vu:olhar,fica,.9
Lovely Kiss|=fada vu:coracao,treme,.8 rs:8
Milk Drink|=vento rs:10
Morning Sun|=luz li:mu,.7
Noble Roar|=som es:du,.8 ch
Play Nice|=fada rs:10 rr:6
Protect|=aurora li:an,.6 ch
Recover|=luz rs:14 ch
Scary Face|=treva vu:mascara,cresce
Screech|=som ar:fr,.8 es:pq
Sharpen|=metal ar:cz,.7
Slack Off|=vento rs:8 ch:.7
Soft-Boiled|=luz rs:8
Stockpile|=agua ri:12
Supersonic|=som es:tr,.7
Swagger|=luta li:lq,.6
Swallow|=agua li:an,.5 ri:8
Tail Whip|ar:um,.6
Tearful Look|=agua rc:10
Teeter Dance|=som rr:10 cm:gi,.6
Tickle|=vento rr:8 rs:6
Tidy Up|=vento li:ci,.6 rr:8
Wish|=luz rc:10 cm:ca,.5
`);
R('fogo', `
Flamethrower|es:um,.9 li:an cc re
Fire Fang|li:bo es:pq re:12
Fire Punch|vu:punho,vem li:an,.8 es:um,.8
Blaze Kick|vu:pe,vem ar:um es:pq li:lq,.8
Ember|vo:co,.7 es:pq re:8
Fire Blast|vo:co vu:sol,cresce,1.1 li:ra cc re
Fire Lash|ar:up ar:um,.8 ch li:fi
Fire Spin|vo:li,.8 li:ci cm:gi,.8
Flame Burst|vo:co cm:sa es:um,.9 ch
Flame Charge|cm:at,.9 li:an,.7 ch
Fusion Flare|vo:co,1.2 es:um,1.1 cc li:mu re
Heat Crash|cm:ca ra:9@terra es:fl li:du
Heat Wave|cn:li li:mu,.8 rs:16
Incinerate|vo:li es:um,.8 li:lq,.8
Inferno|vo:he li:co li:an,.9 rs:18
Lava Plume|on:li cc li:co,.8 re@pedra
Mystical Fire|=mente vo:he li:ci,.8@fogo vu:olho,fica,.8 re
Overheat|vo:co,1.2 es:du li:ra cc re:28
Sacred Fire|=luz vo:li vu:cruz,cresce li:co@fogo ch re@fogo
Shell Trap|vo:co,.9 es:tr ra:10 cm:sa re@terra
Armor Cannon|vo:co,1.1 cm:sa re:20@metal es:um cc
Bitter Blade|=azul ar:dn li:fi ri:14
Blast Burn|li:co,1.15 ra:12 es:um,1.1 cm:sa cc
Blue Flare|=azul vo:co,1.2 li:du es:um cc re
Burn Up|vo:li,1.2 li:an,1.1 li:lq es:um ch
Burning Jealousy|vo:an,.9 vu:olhar,treme li:an,.9 ch
Eruption|ra:12 cm:ca,1.1 li:co es:an
Fiery Dance|vo:he ar:vt cm:he rr:14
Fire Pledge|li:co,.9 ch cm:he
Flame Wheel|cm:gi ar:vt,.8 li:an,.7
Magma Storm|li:ci,1.15 ra:10 rr:18@pedra po
Mind Blown|=mente vo:co es:ro es:um,1.1@fogo cc re@fogo
Pyro Ball|vo:co,1.1 es:um cm:he ch re
Raging Fury|es:ro li:an ra:9 vu:punho,fila
Searing Shot|vo:co,.9 es:tr li:du cc
Temper Flare|vu:cabeca,vem,.9 li:lq es:um,.8
Torch Song|vo:li,.9 cm:he li:an,.8 rs:12@som
V-create|vu:divisa,vem,1.2 ar:v,1.2 li:mu cc ra:10
Will-O-Wisp|=azul li:an,.8 cm:gi,.6
`);
R('dragao', `
Dragon Breath|ja:li es:um,.8 li:an,.8
Dragon Pulse|ja:co vu:dragao,vem es:um,.9 ch
Breaking Swipe|ar:bx ar:um,.9 ra:6@terra
Dragon Hammer|vu:martelo,desce ra:9 es:fl li:an,.8
Dragon Rush|cm:at,1.2 vu:dragao,vem,1.1 es:um cc
Dragon Tail|ar:um,1.05 li:fi,.8 re:12
Dual Chop|ar:x es:pq re:12
Roar of Time|vo:an,1.2 cm:en cc es:um,1.15 li:ra
Spacial Rend|=fada vo:ar,1.2 ar:x,1.1 vu:portal,cresce cc re
Twister|vo:re,.8 li:ci,.9 rr:14
Clanging Scales|vo:re cm:ch es:um rr:18 ch
Core Enforcer|=aurora vo:an vu:tri,cresce cm:gi es:du
Draco Meteor|cm:ca,1.2 ra:12 es:ca li:an@fogo cc
Dragon Darts|vo:co,.8 vu:dragao,dois es:pq
Dragon Energy|vo:co,1.3 vu:dragao,cresce,1.2 cc es:um,1.1
Dragon Rage|vo:li vu:dragao,sobe li:an,.8@azul
Dynamax Cannon|=treva vo:co,1.2 li:co cc es:du cm:en
Eternabeam|=treva ja:he es:um,1.25 li:mu cc ra:12
Fickle Beam|ja:li,.9 vu:dragao,roda es:pq
Glaive Rush|ar:dn,1.2 cm:at li:fi re
Order Up|vu:disco,gira es:um,.9 cm:he
Outrage|vu:dragao,treme ar:ch li:an es:ro
Scale Shot|vo:re cm:ch,.9 es:pq rr:12
Dragon Dance|li:ci,.9 vu:dragao,sobe ch
Clangorous Soul|cm:sa,.8 li:an rr:14
`);
R('vento', `
Air Slash|vo:ar ar:m3 rr:12
Aerial Ace|ar:um ar:fr,.8 cm:at,.7
Acrobatics|ar:vt,.9 cm:he re:10
Aeroblast|vo:he li:ci,1.1 cc es:um re
Air Cutter|cn:ar ar:ch,.8 re:10
Beak Blast|=fogo vo:co,1.1 vu:broca,vem es:um li:an,.8 re@vento
Bounce|es:fl li:an,.8@terra ra:7@terra re:14
Brave Bird|=azul vu:passaro,vem,1.1 cm:at cc ar:fr re@vento
Drill Peck|cm:at,.8 es:fi ar:es,.8 re:12
Fly|vu:passaro,desce ar:dn ch re
Gust|vo:re,.8 li:ci,.7
Hurricane|vo:re,1.2 li:ci,1.15 rr:26 cc cm:gi
Oblivion Wing|=treva vo:he vu:asa,dois ri:18 ch
Peck|es:pq,.8 re:6
Pluck|es:fi,.7 re:12 ri:6@folha
Sky Attack|=luz vu:passaro,desce,1.15 es:um,1.1 cc li:ra@vento re@vento
Wing Attack|vu:asa,dois ar:v re:12
Bleakwind Storm|=gelo vo:re li:ci,1.1@vento rr:24 ch cm:gi
Chatter|=som vo:an,.8 rr:10@vento es:pq
Dragon Ascent|=folha vu:passaro,desce,1.1 cm:ca,.9 cc ar:x re@dragao
Dual Wingbeat|vu:asa,dois,1.1 ar:te re:12
Sky Drop|vu:mao,desce es:fl ra:8@terra
Feather Dance|rc:20
Roost|rc:10 li:lq,.6
Tailwind|cm:ch,.7 rr:12
`);
R('agua', `
Water Pulse|vo:an es:du,.8 ch
Hydro Pump|es:um,1.15 li:mu cc re:26
Waterfall|li:co cm:at,.8 ch rc:18
Aqua Jet|cm:at,.9 es:pq re:10
Brine|vo:re li:an,.7 rc:14
Bubble|ja:re re:8
Bubble Beam|ja:re,1.1 es:ro,.7 ch:.8
Crabhammer|vu:pinca,desce es:um ra:8@pedra li:an,.9
Dive|li:co,.9 po es:fl
Liquidation|ar:up es:um,.9 li:an,.9 re:14
Muddy Water|=lama on:li li:mu po re
Origin Pulse|on:es li:ra cc cm:en
Razor Shell|vu:concha,gira,.8 ar:x,.9 re:12
Scald|ja:li es:um,.8 li:lq,.7@vento po:.8
Surf|on:li,1.2 li:mu,1.1 cc re
Water Gun|ja:co,.8 es:pq re:8
Wave Crash|vu:onda,vem,1.2 cm:at cc li:du re
Whirlpool|li:ci po cm:gi,.8
Aqua Cutter|ar:lq re:12 ch:.8
Aqua Step|ar:vt,.9 cm:he es:pq
Chilling Water|=gelo vo:re,.8@agua rc:14 ch
Clamp|vu:concha,dois es:pq li:bo,.8
Fishious Rend|li:bo,1.1 vu:presa,desce,.9 re:16 ch
Flip Turn|ar:um,.9 cm:he,.9 re:10
Hydro Cannon|vo:co,1.3 es:du cc li:ra ra:10@lama
Hydro Steam|=vento vo:an li:lq es:um,.8@agua rs:14
Jet Punch|vu:punho,vem,.9 cm:at,.8 re:8
Octazooka|=treva vo:co po es:um,.8 rc:10
Snipe Shot|vo:co,.8 cm:ch,.8 es:pq,1.2 ar:um,.7
Sparkling Aria|vo:re cm:gi es:ro rs:16@som
Steam Eruption|=vento vo:li li:co cc ra:9@terra es:um@agua
Triple Dive|cm:ca es:fl li:an,.9 po
Water Pledge|li:co,.85 cm:he ch
Water Shuriken|vo:ar,.8 ar:x,.6 es:pq,.8
Water Spout|cm:ca,1.1 li:co,1.1 cc rc:24
Withdraw|vu:concha,fica,.8 li:an,.5
Aqua Ring|cm:gi,.8 ch
Life Dew|rc:14 po:.7
`);
R('treva', `
Bite|li:bo,.9 es:pq
Dark Pulse|vo:an es:du li:ra,.8 ch
Crunch|li:bo,1.15 ra:8 es:um,.8 re
Night Slash|ar:fr ch re:14
Assurance|ar:um,.9 vu:palma,vem,.8 re:8
Feint Attack|=sombra cm:at,.8 es:pq vu:punho,vem,.7
Foul Play|vu:mascara,cresce ar:es es:um,.9
Jaw Lock|li:bo,1.1 vu:corrente,treme,.9 ch
Knock Off|ar:up vu:palma,vem es:pq re:12@normal
Night Daze|vo:co vu:portal,cresce li:an cc re
Payback|es:um,.8 vu:punho,treme,.8 ch
Punishment|vu:martelo,desce,.9 ar:cz,.8 ra:6
Sucker Punch|vu:punho,vem ch es:pq ar:bx,.7
Throat Chop|ar:te,.9 es:um,.8 re:12
Beat Up|vu:punho,roda es:ro ch
Brutal Swing|ar:vt ar:bx re:12
Comeuppance|vu:olhar,treme es:du li:ra,.8
Darkest Lariat|li:ci,.9 ar:vt,1.1 ra:8 re
False Surrender|cm:ch,.9 ar:up,.9 re:14
Fling|=normal cm:at,.7 es:pq rc:10
Kowtow Cleave|ar:dn,1.15 ra:9 li:fi,.9
Lash Out|ar:g4 li:an,.8 re
Power Trip|es:fi,.7 li:lq,.7
Pursuit|=sombra ar:m3,.7 vu:pe,vem,.7
Snarl|vo:an,.8 li:bo,.7 es:pq
Thief|vu:mao,vem ri:12@luz ar:um,.8
Wicked Blow|vu:punho,vem,1.15 ar:um,1.1 es:um cc ra:8
Nasty Plot|vu:mascara,sobe li:an,.7
Hone Claws|=metal ar:g3,.7
Dark Void|vu:portal,cresce,1.1 ch ri:12
Fake Tears|=agua rc:8 po:.6
Flatter|=fada rs:10
Obstruct|li:mu,.7 ch
Parting Shot|vu:mascara,treme,.8
`);
R('gelo', `
Ice Beam|es:um,.9 li:du cc re:18
Ice Fang|li:bo es:pq li:an,.6
Aurora Beam|=aurora ja:an es:um,.8 li:an,.7 re:12
Avalanche|rc:26 es:ca li:an,.8 ch
Blizzard|aa rr:30 cm:ch li:mu,.9
Freeze-Dry|vo:an li:ra es:pq re:14
Frost Breath|vo:li li:lq ch
Glaciate|vo:re,1.2 li:mu es:fl cc
Ice Hammer|vu:martelo,desce li:du es:um ra:9
Ice Shard|vo:co,.7 es:pq cm:ch,.6
Icy Wind|cn:re li:ci,.7 rr:12
Powder Snow|cn:re,.8 rc:12 ch:.7
Icicle Crash|li:te es:um,.9 cc re
Ice Ball|cm:at,.7 es:pq ch:.7
Ice Spinner|ar:vt li:an,.9 cm:gi,.8 re:14
Icicle Spear|vo:ar,.6 li:te,.8 cm:ch,.8
Triple Axel|ar:es li:an,.8 vu:pe,gira,.8 re:16
Aurora Veil|=aurora li:mu,.9 rc:10
`);
R('metal', `
Flash Cannon|ja:an es:um,.9 cc re:16
Iron Tail|ar:dn,1.1 ra:9@pedra es:um,.9 re
Bullet Punch|vu:punho,fila,.8 cm:ch,.6
Meteor Mash|vu:punho,desce cm:ca@luz es:um ra:9
Gyro Ball|ar:vt,1.1 cm:gi re:14
Heavy Slam|es:fl ra:11@terra li:an,.9@terra es:pq
Iron Head|vu:cabeca,vem es:um,.9 cm:sa,.8
Metal Claw|ar:g3,.95 es:pq re:8
Mirror Shot|vo:re vu:placa,gira es:um,.8 re:14
Steel Wing|vu:asa,dois ar:um re:12
Anchor Shot|vu:ancora,desce vu:corrente,treme,.8 ra:7@agua es:pq
Double Iron Bash|vu:punho,dois,1.1 es:du ra:10 cc
Gear Grind|vu:engrenagem,dois es:ro,.9 re:16
Gigaton Hammer|vu:martelo,desce,1.3 ra:13@pedra es:fl,1.1 cc li:du@pedra
Hard Press|vu:tijolo,dois es:um,.9 ra:7
Magnet Bomb|vo:he cm:en es:tr,.8@raio
Make It Rain|=luz vo:re rc:30 cm:ca es:um cc
Smart Strike|vu:chifre,vem ar:cz,.9 es:pq
Spin Out|ar:vt ar:bx,1.1 cm:gi,.9 ra:8@terra
Steel Beam|ja:co,1.1 es:um,1.2 li:ra cc ra:11
Steel Roller|cm:at es:fl ra:10 vu:engrenagem,gira
Sunsteel Strike|=fogo vu:sol,desce,1.1 cm:at@luz es:um cc re@metal
Iron Defense|vu:escudo,cresce,.9 ch
Autotomize|cm:sa,.6 rr:12
Shift Gear|vu:engrenagem,gira,.9
Gear Up|vu:engrenagem,roda,.8
King’s Shield|=luz vu:escudo,fica li:ra,.6
Metal Sound|ar:fr,.8 es:pq
`);
R('raio', `
Thunderbolt|es:um,.95 ch ra:8 re:16
Charge Beam|ja:he,.8 es:pq cm:en,.7
Discharge|on:es es:um,.9 cm:sa
Electro Ball|vo:co es:um,.9 cm:gi,.8
Electroweb|vu:teia,cresce es:pq ch re:10
Fusion Bolt|es:du ra:11 cm:sa cc
Nuzzle|es:pq,.8 ch:.7
Overdrive|on:ar li:ra es:um,.8
Parabolic Charge|on:cm ri:16 ch
Plasma Fists|vu:punho,desce es:um,1.1 ra:11 li:co,.9
Shock Wave|es:du,.8 ar:fr,.7
Spark|cm:at,.8 es:um,.8 ch
Thunder|li:co,1.2 es:um,1.1 ra:11 cc
Thunder Cage|li:mu li:an es:ro,.8 ch
Thunder Fang|li:bo es:pq,1.1 ra:6
Thunder Punch|vu:punho,vem es:um,.9 ra:7
Thunder Shock|es:pq cm:sa,.6
Volt Switch|vo:he,.9 cm:he es:pq
Zap Cannon|vo:co,1.3 es:du cc cm:sa re
Zing Zap|cm:ch es:um,.8 li:ra,.7
Aura Wheel|vu:engrenagem,gira es:um ar:vt ch
Bolt Beak|vu:broca,vem es:fi ra:8
Bolt Strike|cm:at,1.25 li:ra es:um,1.15 cc ra:12
Double Shock|es:tr cm:gi ch re
Electro Shot|vo:co,1.1 cm:ch es:um,1.1 cc ra:9
Rising Voltage|vo:li li:co es:an ch
Supercell Slam|cm:ca,.9 es:fl ra:10 li:an,.9
Volt Tackle|cm:at,1.2 es:du ra:11 cc li:lq
Wildbolt Storm|vo:re li:ci,1.1@vento es:ro cc cm:he
Thunder Wave|es:pq ch:.8
Charge|cm:en,.8 li:an,.7
Eerie Impulse|es:du,.6
Magnetic Flux|cm:gi,.8 ch
`);
R('mente', `
Psychic|vo:an vu:olho,cresce es:um,.9 li:ci,.8 rr:14
Psybeam|ja:an es:du,.8 ch
Confusion|vo:an,.8 cm:gi,.7 es:pq
Extrasensory|vo:ar vu:olho,treme es:um,.8 re:12
Luster Purge|=luz vo:co,1.1 es:um cm:sa ch re@mente
Mist Ball|=fada vo:re li:ci es:um,.9 rr:16@vento
Photon Geyser|=luz ja:he,1.1 li:co,1.1 cc es:um@mente
Psychic Fangs|li:bo vu:olho,sobe es:pq re:14
Psyshock|vo:re cm:en es:ro,.8 ch
Psywave|vo:ar,.8 ar:es,.8
Stored Power|vo:he,.7 cm:gi,.6 es:pq
Zen Headbutt|vu:cabeca,vem vu:olho,sobe,.7 es:um,.9 ch
Dream Eater|=sombra vo:re vu:lua,cresce ri:24 cc
Expanding Force|vo:an,1.1 cc es:an li:an,.9
Heart Stamp|=fada vu:coracao,desce es:fl,.8 re:12
Hyperspace Hole|vo:an,.9 vu:portal,cresce cm:en,.9 ar:es ch
Mystical Power|=aurora vo:he li:an,.8 cm:he es:pq
Prismatic Laser|=aurora vo:co,1.2 ar:lq li:ra cc es:du
Psyblade|ar:dn ar:um,.8 ch re:14
Psychic Noise|=som vo:an,.9 es:tr ar:fr,.8
Psycho Boost|vo:co,1.3 es:du cc li:ci cm:gi
Psyshield Bash|vu:escudo,vem es:um,.8 ch
Psystrike|vo:co cm:ch,1.1 li:te es:um ra:9
Synchronoise|=som vo:an,1.1 es:du cc li:mu,.8
Twin Beam|ja:he,.9 vu:olhar,fica es:pq
Calm Mind|cc cm:gi,.6
Hypnosis|vu:olho,cresce,.8
Agility|cm:ch,.7 ar:m3,.6
Amnesia|rs:8
Barrier|=aurora li:mu,.7
Cosmic Power|=sombra cm:he,.8 rs:14
Mirror Coat|=aurora cm:sa,.6 ch
Light Screen|=luz li:mu,.7 ch:.8
Meditate|li:an,.6 rs:8
Reflect|=azul li:mu,.6
Rest|=sombra rs:8
`);
R('sombra', `
Shadow Ball|vo:co es:um,.95 li:an ch re
Astonish|vu:mascara,cresce,1.1 es:pq
Hex|vo:li vu:caveira,sobe li:an,.9 rs:12
Lick|ar:up,.9 po:.7
Night Shade|vo:an,.9 vu:olhar,treme ch
Ominous Wind|vo:re li:ci,.9 rr:16
Phantom Force|vu:portal,cresce vu:mao,desce ar:g3 ch
Shadow Force|vu:portal,cresce,1.2 ar:x,1.1 li:co cc re
Shadow Sneak|ch ar:bx,.9 li:fi,.8
Spectral Thief|vu:mao,dois ri:20 ar:es,.9 ch
Last Respects|vu:caveira,roda li:an,.8 es:pq
Moongeist Beam|ja:co,1.1 vu:lua,cresce,1.1 es:um cc li:ra
Poltergeist|vu:mascara,treme rr:20 es:tr li:du
Rage Fist|vu:punho,fila es:ro,.8 ch
Shadow Punch|vu:punho,vem es:um,.8 li:an,.7
Spirit Shackle|vu:corrente,treme cm:at,.8 es:pq ch
Confuse Ray|=luz cm:gi,.7
Curse|vu:caveira,sobe li:an,.9 ra:7
`);
R('pedra', `
Rock Slide|aa cm:ca ra:9 rc:20
Stone Edge|pi:3.4 ra:9 es:um,.9 re
Ancient Power|vo:re cm:gi@mente es:pq re:14
Diamond Storm|=aurora vo:re cm:ch rr:22 es:um,.9 ch
Power Gem|=fada vo:co,.9 es:um,.8 li:an,.6@gelo re:14
Rock Blast|vo:re,.8 es:pq re:12
Rock Tomb|pi:2.2 es:fl,.8 rc:12
Rock Wrecker|vo:co,1.3 es:um,1.15 ra:13 cc re:28
Smack Down|vo:co,.8 cm:ca,.7 es:fl,.8 ra:6
Accelerock|cm:at,.8 es:pq re:12
Meteor Beam|ja:re,1.3 cm:ca,1.1 es:um,1.1 cc ra:11
Rock Throw|vo:re,.9 es:um,.7
Rollout|cm:at,.7 es:fl,.7 re:8
Salt Cure|=gelo es:pq rc:14 li:an,.6
Stone Axe|vo:ar vu:machado,desce li:an,.8 re:12
Rock Polish|=metal rr:12 ch
`);
R('terra', `
Earthquake|on:ra li:du ra:5,.8 re cc
Bone Rush|=normal vo:ar,.8 es:pq re:8
Bonemerang|=normal vo:ar,1.1 ar:fr es:um,.7
Bulldoze|on:fl li:mu,.7 ra:7
Dig|li:co,.9 ra:9 rc:16 es:fl,.8
Drill Run|cm:at,.9 li:ci,.8 es:fi ra:7
Earth Power|vo:re li:co@fogo ra:9@fogo re
High Horsepower|vu:pe,desce es:um ra:10 li:an,.8
Land's Wrath|on:li ra:11@folha li:co,.9@folha
Magnitude|on:ra li:an,.8 es:tr,.8
Mud Bomb|=lama vo:co es:um,.9 po re
Mud Shot|=lama vo:re es:pq po:.7
Mud-Slap|=lama vo:li,.7 es:pq,.8
Precipice Blades|=pedra on:li,1.3 li:co,1.15 ra:13@fogo cc
Sand Tomb|vo:an,.8 li:ci,.8 po rr:12
Stomping Tantrum|vu:pe,fila es:fl ra:9
Bone Club|=normal vo:co,.7 vu:osso,desce es:pq
Headlong Rush|cm:at,1.2 vu:cabeca,vem ra:12 es:um cc
Sandsear Storm|vo:re,1.1 li:ci,1.15 li:an,.8@fogo rr:24 cc
Scorching Sands|vo:re li:mu,.8 li:an,.6@fogo ch
Thousand Arrows|=aurora vo:ar,.8 cm:ca rc:22 ch@terra
Thousand Waves|vo:li cc li:mu es:fl
Shore Up|rs:16 li:an,.7
`);
R('inseto', `
Megahorn|vu:chifre,vem,1.2 es:um,1.1 cc li:fi
X-Scissor|ar:te,1.1 ar:x,.8 re:16
Attack Order|vo:re vu:abelha,roda cm:en es:ro,.8
Bug Bite|li:bo,.85 re:12
Bug Buzz|on:ar li:ra es:du,.8 rr:14
Fell Stinger|vu:agulha,vem cm:at,.7 es:pq
Infestation|vu:abelha,fila rr:12
Leech Life|=treva li:bo,.9 ri:20 ch@inseto
Lunge|cm:at es:um,.8 ra:6@terra
Pin Missile|vo:co,.6 cm:ch li:ra,.7
Signal Beam|=aurora ja:an,.9 es:ro,.8 cm:gi,.7
Silver Wind|=metal cn:re rr:18 ar:lq,.8
Skitter Smack|ar:bx,.95 ch li:fi,.7
Steamroller|cm:at,.9 es:fl ra:8@terra
Struggle Bug|cn:re,.9 es:pq rr:8
U-turn|ar:um,.95 cm:he,.9 re:10
First Impression|cm:at,1.1 vu:pinca,vem es:um,.9 ar:cz,.8
Fury Cutter|ar:g2,.9 ar:um,.6
Pollen Puff|=luz vo:re es:um li:lq,.8 rs:16
Pounce|vu:pe,desce,.8 es:pq re:10
Twineedle|vu:agulha,dois es:pq
Quiver Dance|=fada rr:16 cm:he,.8
Defend Order|vu:abelha,roda ch
Heal Order|=luz vu:abelha,roda,.8 rs:8
Silk Trap|=vento vu:teia,cresce,.9
String Shot|=vento ar:es,.7
Tail Glow|=luz li:lq,.8 cm:en,.6
`);
R('luta', `
Aura Sphere|=azul vo:co,1.05 es:um,.95 cm:gi,.9 ch
Body Press|es:fl ra:9@terra li:an,.8@terra es:pq
Brick Break|ar:dn,.95 ra:7 rc:14@terra es:pq
Cross Chop|ar:x,1.1 es:um ch re
Double Kick|vu:pe,fila es:pq
Drain Punch|=folha vu:punho,vem ri:20 es:um,.8
Dynamic Punch|vu:punho,vem,1.2 es:du cc cm:sa
Hammer Arm|vu:punho,desce es:fl ra:10 li:an,.8@terra
High Jump Kick|vu:pe,desce,1.15 ar:dn,1.1 es:um ra:10
Jump Kick|vu:pe,vem,1.1 cm:at es:um,.9
Low Kick|ar:bx es:pq ch
Revenge|=treva vu:punho,treme es:du,.8 li:an,.7
Reversal|ar:es es:um,.8 re:12
Rock Smash|=pedra vu:punho,desce,.8 ra:7 re:12
Sacred Sword|=luz ar:cz,1.1 li:fi cc re
Seismic Toss|=terra cm:ca,.7 es:fl ra:9 li:an,.8
Sky Uppercut|ar:up,1.15 es:su vu:punho,sobe
Submission|li:ci,.7 es:ro,.8 ra:7@terra
Superpower|vu:punho,dois,1.15 es:um,1.1 ra:12 li:mu,.8 cc
Triple Kick|ar:m3,.9 es:fi,.7
Vacuum Wave|=vento vo:an,.9 es:pq ar:es,.6
Vital Throw|ar:vt,.9 es:fl,.8 ch
Wake-Up Slap|vu:palma,vem ar:um,.8 cm:gi,.6@luz
Arm Thrust|vu:palma,fila es:pq
Axe Kick|ar:dn,1.2 vu:pe,desce ra:10 es:fl
Circle Throw|vo:ar,.8 ar:vt es:pq
Collision Course|=fogo cm:at,1.1 vu:dragao,vem es:um li:du cc
Flying Press|vu:asa,dois@vento es:fl,1.05 ra:8 re@vento
Focus Blast|vo:co,1.25 es:du,1.1 cc li:ra
Focus Punch|vu:punho,vem,1.3 es:um,1.25 cc ra:13 cm:en
Force Palm|vu:palma,vem es:du,.8 cm:sa,.6
Karate Chop|ar:dn,.85 es:pq
Low Sweep|ar:bx,1.05 li:fi,.6@terra re:8
Mach Punch|cm:at,.8 vu:punho,vem,.8 es:pq
Meteor Assault|=luz vo:co cm:ca es:um,1.15 ra:12 cc
Power-Up Punch|vu:punho,sobe es:pq li:lq,.6
Rolling Kick|ar:vt,.9 ar:up,.7
Secret Sword|=aurora vo:ar,1.1 ar:um,1.1 li:fi,.9 ch
Storm Throw|vo:he ar:es es:fl,.8 rr:10@vento
Upper Hand|vu:palma,sobe es:pq,1.1 ar:up,.7
Bulk Up|li:an vu:punho,sobe,.9 ch
Counter|vu:palma,cresce,.8
Coaching|=luz rs:10 li:an,.5
Detect|=luz vu:olho,fica,.8
`);
R('fada', `
Dazzling Gleam|on:es,.9@luz li:ra es:um,.9 rs:14
Disarming Voice|on:ar,.9 rs:10
Draining Kiss|vu:coracao,cresce,.9 ri:16
Fairy Wind|vo:re,.8 li:ci,.7 rr:12
Fleur Cannon|vo:co,1.2 vu:petala,gira,1.2 es:du cc li:ra
Moonblast|vo:co vu:lua,cresce,1.1 es:um cc re
Play Rough|es:ro ar:ch,.9 vu:punho,fila re
Alluring Voice|vo:an,.9@som vu:coracao,treme es:um,.8
Spirit Break|vu:chifre,vem es:um,.9 cm:at,.9 ch
Springtide Storm|vo:re li:ci,1.1 cm:gi rr:24 cc
Geomancy|=aurora li:co,.9 cc rs:16
Baby-Doll Eyes|vu:olho,fica,.8
Charm|vu:coracao,fila
Moonlight|=luz vu:lua,fica,.9 rc:10
Sweet Kiss|vu:coracao,sobe,.7 rs:8
`);

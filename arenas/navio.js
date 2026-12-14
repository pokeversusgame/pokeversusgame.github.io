// Shipwreck Cove (mapa grande, v135) — arena nova aprovada na maquete em 14/12. Mundo 3200x1800, câmera segue a luta.
// Fundo = convés de um navio naufragado no meio da enseada (fundos/px/ship.png). Mastro, barris, canhões, baú, âncoras e pedras
// com alga são figuras soltas (fundos/ship/*.png): quebram e deixam os destroços no lugar.
// ÁGUA (lida da pintura): líquido de verdade — quem não é Água atola, Água nada e mergulha; Gelo congela, Elétrico dá choque,
//  Pedra/Terra fazem uma passagem de pedras (vivo.js, aguaViva).
// MARÉ: aos 20 s e de 30 em 30 s a maré sobe por 10 s e cobre as duas praias de areia (vira água rasa, igual à do mar).
// CONVÉS QUEBRA: golpe forte (POW 80+) de Lutador, Terra, Pedra ou Aço no convés abre um buraco que vira água (até 4; o 5º
//  troca o mais antigo). Nunca fecha caminho: o convés é largo e a água se atravessa.
// MASTRO: quebrado, cai para o sul por cima da água e vira uma ponte seca (o mastro deitado, mastro_ponte.png).
// FANTASMA anda 15% mais rápido no navio.
import {mascara,naMasc} from '../mapa.js';
import {aguaViva,camada,desenharGelo,rachasEm,faiscas,pontoMasc,semente,img,pixelado,aviso,tem,hyp} from './vivo.js';

const AGUA=mascara('AAAAAAAAnPH/////////////5wEAAAAAAAAAAAAAwP/5/////////////58BAAAAAAAAAAAAAMD////////////////vAQAAAAAAAAAAAADA////////////////7zMAAAAAAAAAAAAA4P////////////////9n8AYAAAAAAABg3vT/////////////////H/g/AAAAAAAA0H/4/////////////////1///wAAAAAAAPr///////////////////////8DAAAAAAD8////////////////////////AwAAAACA/////////////////////////wcAAAAAAPz///////////////////////8PAAAAAMD+////////////////////////HwAAAADg/////////////////////////z8AAAAAAP////8/AP7//wEAAPD///////8/AAAAAAD+////AwD8//8BAADQ////////fwAAAAAA/f//fwAAwP//AwAAAP7//////38AAAAAAPD//z8AAAAAAAAAAACcH/7/////AAAAAADw//8/AAAAAKEAAAAAAAD8/////wEAAABA4f//HQAAAABwAAAAAAAA/P////8BAABwB+D/PxwAAAAAAAAAAAAAAPL/////MAAAcAfw/x8OAAAAAAAAAAAAAACA/////2kAAODv9P8HDAAAAAAAAAAAAAAAGP//////AAD0////AwAAAAAAAAAAAAAAACD7////nwAA+P///xAAAAAAAAAAAAAAAACA8P///z8BAPj//z8AAAAAAAAAAAAAAAAAAMD///93AAD4//8/AAAAAAAAAAAAAAAAAADg////PwAA+P///wAAAAAAAAAAAAAAAAAAQP///z8AAPD///8BAAAAAAAAAAAAAAAAACD8//9/AADw////AAAAAAAAAAAAAAAAAAAA+P//fwAA8P//BwAAAAAAAAAAAAAAAAAAAPD//wcAAID/fwYAAAAAAAAAAAAAAAAAAADg/f8PAACA/T8CAAAAAAAAAAAAAAAAAAAA4P//AwAAAPw/AAAAAAAAAAAAAAAAAAAAAOD/3wEAAAD8HwAAAAAAAAAAAAAAAAAAAADgf58AAAAA0I8AAAAAAAAAAAAAAAAAAAAAwP83AAAAAMAHAAAAAAAAAAAAAAAAAAAAAMC9MAAAAACAAAAAAAAAAAAAAAAAAAAAAAAAQAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAwAAAAAAAAAAAAAAAAAAAAAAgAAAAAAA9A8AAAAAAAAAAAAAAAAAAAAAAAAFAAAAAPgfAAAAAAAAAAAAAAAAAAAAAGDADwAAAAD9PwAAAAAAAAAAAAAAAAAAAAAAwI8AAAAA/n8FAAAAAAAAAAAAAAAAAAAA4OBfAAAAwP//DwAAAAAAAAAAAAAAAAAAAAD4/wAAAMD//xcAAAAAAAAAAAAAAAAAAAAA/P8DAADw//8fAAAAAAAAAAAAAAAAAAAAAPz/BwAA+P//PwAAAAAAAAAAAAAAAAAAAAD8/w8AAPD//z8AAAAAAAAAAAAAAAAAAAAA/P8PAAD4//8fAAAAAAAAAAAAAAAAAAAAQP7/PwAA/v//fwAAAAAAAAAAAAAAAAAAAID//38AAPz///8AAAAAAAAAAAAAAAAAAAAA/v+fAAD/////AwAAAAAAAAAAAAAAAAAACP//fwCA/////wcAAAAAAAAAAAAAAAAA4P7//38AAP////9fFgAAAAAAAAAAAAAA4Pj///9/AAD/////fwIAAAAAAAAAAAAAAHD8////fwAA/v////8cAAAAAAAAAAAAAAA8/////38AAND/////bwAAAAAAAAAAAAAA/P////+/AADC/////w8AAAAAAAAAAAAAAPD/////vwAAgP////8fAAAAAAAAAAAAAADw/////+8AAAD+////PwAAAAAAAAAAAAAA+P////8fAACA//////8DAAAAAAAAAAAAAP7/////BwAAAP7/////gwcAwP8PAAAAAID//////x8AAAD//////x//A4D/f4APAADg//////8LAAAA/v///////wvA/3+DfwAA/v//////CwAAAP7///////////////+t5f///////wEAAAD///////////////////////////8DAAAA/f/////////////////////h////AQAAAP7/////////////////////gf//PwAAAAD8/////////////////////wH//wcAAAAA+P/////////////////////h//8DAAAAAPD/L///////////////////v///AAAAAADA/x///////////////////wf5HwAAAAAAwP8g+v////////////////8A9AMAAAAAAMAPAPj/////////////////BbwAAAAAAAAAAAD4///3////////////fwMAAAAAAAAAAAAA8P//4///////////v2EAAAAAAAAAAAAAAPB//7f//////////78gAAAAAAAAAAAAAADgf3j///////////81AgAAAAAAAAAAAAAAgL9K+P3////////XLgAAAAAAAAAAAAAAAMC/BwD//////////wMAAAAAAAAAAAAAAADA/ycA/v////////8eAwAAAAAAAAAAAAAAIP9/APz/////////hgMAAAAAgAA=',200,113,16);
const AREIA=mascara('AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAQIGAAIAAAAAAAAAAAAAAAAAAAAAABAAAAEHBFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQQQGAMAAAAAAAAAAAAAAAAAAAAAAAAAAAHGMDACAAAAAAAAAAAAAAAAAAAAAAAEADAFwjg5QcAAAAAAAAAAAAAAAAAAAAAAAEA4I/t/B8/AQAAAAAAAAAAAAAAAAAAAAAAAObPf/Q//AMAAAAAAAAAAAAAAAAAAAAAACD+/d/wf3gAAAAAAAAAAAAAAAAAAAAAAAdAeP//+P8AAAAAAAAAAAAAAAAAAAAAAAAA4L////z//xMAAAAAAAAAAAAAAAAAAAAAAED2/7/2//8RAAAAAAAAAAAAAAAAAAAAAADg////xv///QAAAAAAAAAAAAAAAAAAAAAA8P////7//38AAAAAAAAAAAAAAAAAAAAAAOD////f////AAAAAAAAAAAAAAAAAAAAAIDg////////PxcAAAAAAAAAAAAAAAAAAADA7/////7///8FAAAAAAAAAAAAAAAAAAAA8P//////////AwAAAAAAAAAAAAAAAAAAAPj//////////ysAAAAAAAAAAAAAAAAAAADs+P////////8HAAAAAAAAAAAAAAAAAAAAAP//////////DwAAAAAAAAAAAAAAAAAAAAD+/////////wAAAAAAAAAAAAAAAAAAAADg//////////8AAAAAAAAAAAAAAAAAAAAAwP//////////AQAAAAAAAAAAAAAAAAAAAID//////////wMAAAAAAAAAAAAAAAAAAACI//////////8BAAAAAAAAAAAAAAAAAAAAAP////////8/AAAAAAAAAAAAAAAAAAAAAID/////////HwAAAAAAAAAAAAAAAAAAAACA/////////w8AAAAAAAAAAAAAAAAAAAAAwP3//////38AAAAAAAAAAAAAAAAAAAAAAICC//////95AAAAAAAAAAAAAAAAAAAAAAAAzl///88vPgAAAAAAAAAAAAAAAAAAAAAAAoD//v/mv38AAAAAAAAAAAAAAAAAAAAAAAAA/Pn/xd8PAAAAAAAAAAAAAAAAAAAAAAAAAPj/f+TvAwAAAAAAAAAAAAAAAAAAAAAAAADg73/g/wEAAAAAAAAAAAAAAAAAAAAAAAgAwN9/2H8AAAEAAAAAAAAAAAAAAAAAAAAEAMC/P8g5AAAAAAAAAAAAAAAAAAAAAAAAAAAAvx8IHwAgAAAAAAAAAAAAAAAAAAAAAAAAAPwfAB4AAAAAAAAAAAAAAAAAAAAAAAAAAADgDDACAAAgAAAAAAAAAAAAAAAAAAAAAAAAgANQAAAAQAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',200,113,16);
const W=3200,H=1800,S='fundos/ship/',FUNDO=img('fundos/px/ship.png'),PONTE=img(S+'mastro_ponte.png');
const corpo=(x,y)=>naMasc(AGUA,x,y)?(y<900?0:1):-1;   // 0 = mar de cima, 1 = mar de baixo
const regraAgua=(r,g,b)=>g-r>35&&b-r>25, regraAreia=(r,g,b)=>r>170&&g>140&&b<175&&r-b>35;
const AG=aguaViva({corpo,n:2,fluido:true});
const sr=semente(5151);
const RACHAS=[0,1].map(k=>rachasEm(sr,rn=>pontoMasc(AGUA,rn,(x,y)=>corpo(x,y)===k),k?24:16));
const pronta=i=>{if(!i||typeof document==='undefined')return false;if(i._src&&!i.getAttribute('src'))i.src=i._src;return i.complete&&i.naturalWidth};

// ---- maré (pelo relógio da luta: igual nos dois aparelhos) ----
const T0=20,CICLO=30,ALTA=10,SOBE=1.5;
const fase=L=>L.t<T0?-1:(L.t-T0)%CICLO;
const nivel=L=>{const p=fase(L);if(p<0||p>=ALTA)return 0;return Math.min(1,p/SOBE,(ALTA-p)/SOBE)};
// ---- buracos no convés (estado em L.arena.furos: vai pela rede, conferido aqui) ----
const FURO_R=64,FURO_MAX=4,QUEBRA=['FIGHTING','GROUND','ROCK','STEEL'];
const furosOk=A=>{const s=A&&Array.isArray(A.furos)?A.furos:[];const v=[];for(let i=0;i<s.length&&v.length<FURO_MAX;i++){const d=s[i];
  if(d&&Number.isFinite(d.x)&&Number.isFinite(d.y)&&Number.isFinite(d.t)&&d.x>0&&d.x<W&&d.y>0&&d.y<H)v.push(d)}return v};
const noConves=(x,y)=>x>480&&x<2720&&y>260&&y<1460&&!naMasc(AGUA,x,y)&&!naMasc(AREIA,x,y);
// ---- mastro: de pé no convés; quebrado, deita para o sul e vira píer ----
const MX=1600,MY=1400,PIER={x0:MX-62,x1:MX+62,y0:MY+20,y1:H};
let LC=null;
const mastroCaido=L=>{const p=L&&L.pedras&&L.pedras.find(q=>q.mastro);return !!(p&&p.estado>=2)};
const noPier=(x,y)=>x>=PIER.x0&&x<=PIER.x1&&y>=PIER.y0&&y<=PIER.y1&&mastroCaido(LC);
const extra=(x,y)=>{if(!LC||!LC.arena)return false;if(nivel(LC)>.5&&naMasc(AREIA,x,y))return true;
  for(const d of furosOk(LC.arena))if(hyp(x-d.x,(y-d.y)*1.25)<FURO_R)return true;return false};

const mk=(s,x,y,r,hpMax,extra={})=>({x,y,r,s,q:s+'_q',hpMax,...extra});
const PED=[mk('mastro',MX,MY,44,320,{alto:true,mastro:1}),
  mk('barris',900,700,44,180),mk('barris',2300,1150,44,180),mk('canhao',2250,620,46,280),mk('canhao',950,1180,46,280),
  mk('bau',1600,600,34,140,{alto:false}),mk('ancora',1350,1250,36,260,{alto:false}),mk('ancora',2620,860,36,260,{alto:false}),
  mk('rocha_alga',2860,300,52,340,{alto:true}),mk('rocha_alga',380,1560,52,340,{alto:true})];
const sp=(n,w,ay,alto)=>({[n]:{src:S+n+'.png',w,ay,alto}});

export const NAVIO = {
  nome:'Shipwreck Cove', W, H, fundo:'fundos/px/ship.png',
  regra:'BIG MAP · ONLY WATER TYPES SWIM · THE TIDE FLOODS THE BEACHES · HEAVY HITS SMASH THE DECK · THE MAST FALLS INTO A PIER · GHOSTS FAST', evento:'nenhum',
  limite:{x0:170, y0:110, x1:3030, y1:1700},
  alto:[], penhasco:[], rampas:[],
  agua:{masc:AGUA, frio:(x,y)=>!!(AG.frio&&AG.frio(x,y))||noPier(x,y), extra},
  sprites:{...sp('mastro',240,.92,true),...sp('mastro_q',264,.75),...sp('barris',189,.82),...sp('barris_q',210,.72),
    ...sp('canhao',219,.8),...sp('canhao_q',243,.72),...sp('bau',150,.82),...sp('bau_q',165,.72),
    ...sp('ancora',171,.85),...sp('ancora_q',186,.72),...sp('rocha_alga',231,.8,true),...sp('rocha_alga_q',252,.72)},
  pedras:PED,
  zonas:[{tipo:'agua',fn:(x,y)=>naMasc(AGUA,x,y)&&!noPier(x,y)||extra(x,y)},{tipo:'navio',ret:{x0:0,y0:0,x1:W,y1:H}}],
  regras:{agua:AG.regra, navio:{cor:'#7FE0D0',vel:(L,f)=>tem(f,['GHOST'])?1.15:1}},
  iniciar(L){LC=L;if(AG.ligar)AG.ligar(L);const A=L.arena={furos:[],mN:-1};AG.iniciar(A)},
  aoGolpe(L,g,x,y,por,R){LC=L;AG.aoGolpe(L,g,x,y,por,R);const A=L.arena;
    if(!(g.pw>=80&&QUEBRA.includes(g.t))||!noConves(x,y))return;const fs=furosOk(A);
    if(fs.some(d=>hyp(d.x-x,d.y-y)<FURO_R*2.2)||hyp(x-MX,y-MY)<120)return;
    const d={x:Math.round(x),y:Math.round(y),t:L.t};if(fs.length<FURO_MAX)A.furos=fs.concat([d]);else A.furos=fs.slice(1).concat([d]);
    aviso(L,por,'DECK SMASHED!','#E0B070')},
  passo(L,dt){LC=L;if(AG.ligar)AG.ligar(L);const A=L.arena,p=fase(L);
    if(p>=0&&p<ALTA){const n=Math.floor((L.t-T0)/CICLO);if(A.mN!==n){A.mN=n;L.emit({tipo:'evento',nome:'HIGH TIDE'})}}},
  semMarca(x,y){return naMasc(AGUA,x,y)||extra(x,y)},
  pal:{fundo:'rgba(10,30,34,', sombra:'rgba(30,40,30,', lado:'#5A4A30', luz:'rgba(210,255,250,', poeira:[150,120,80]},
  desenharChao(c,L){const A=L.arena;if(!A)return;LC=L;
    // maré: água rasa por cima das praias
    const u=nivel(L);if(u>0){const cam=camada(FUNDO,'ship-areia',W,H,regraAreia,(x,y)=>naMasc(AREIA,x,y)?0:-1,0,[64,178,190]);
      if(cam){c.save();c.globalAlpha=.7*u;c.imageSmoothingEnabled=false;c.drawImage(cam,0,0,W,H);c.restore()}}
    // buracos no convés
    for(const d of furosOk(A)){const r=FURO_R,a=Math.min(1,(L.t-d.t)*4);c.save();c.globalAlpha=a;
      pixelado(c,d.x-r-24,d.y-r-24,d.x+r+24,d.y+r+24,k=>{
        k.fillStyle='#3A2614';for(let i=0;i<14;i++){const an=i/14*6.283,rr=r+8+((i*7)%5)*4;k.beginPath();k.ellipse(d.x+Math.cos(an)*rr*.82,d.y+Math.sin(an)*rr*.66,14,9,an,0,6.283);k.fill()}
        k.fillStyle='#1E5C62';k.beginPath();k.ellipse(d.x,d.y,r,r*.8,0,0,6.283);k.fill();
        k.fillStyle='#2F8E92';k.beginPath();k.ellipse(d.x-6,d.y+8,r*.78,r*.56,0,0,6.283);k.fill();
        k.fillStyle='#8FE6E0';const o=Math.sin(L.t*2+d.x)*6;k.fillRect(d.x-26+o,d.y-6,30,4);k.fillRect(d.x+4-o,d.y+16,22,4)});c.restore()}
    // mastro caído: o mesmo mastro, deitado para o sul por cima da água
    if(mastroCaido(L)&&pronta(PONTE)){const w=420,h=w*PONTE.naturalHeight/PONTE.naturalWidth;c.save();c.imageSmoothingEnabled=false;
      c.fillStyle='rgba(0,20,24,.35)';c.fillRect(MX-50,MY+40,100,w-10);c.translate(MX,MY+10);c.rotate(Math.PI/2);c.drawImage(PONTE,0,-h/2,w,h);c.restore()}
    // gelo e choque (como na Forest)
    A.gelo&&A.gelo.forEach((t,k)=>{const r=t-L.t;if(r<=0)return;desenharGelo(c,camada(FUNDO,'navio',W,H,regraAgua,corpo,k),W,H,Math.min(1,r/1.5)*Math.min(1,(12-r)*4),RACHAS[k])});
    A.choque&&A.choque.forEach((t,k)=>{const r=t-L.t;if(r<.6)return;c.save();c.globalAlpha=Math.min(1,(r-.6)*2);faiscas(c,()=>pontoMasc(AGUA,Math.random,(x,y)=>corpo(x,y)===k));c.restore()});
    if(AG.desenharSecos)AG.desenharSecos(c,L)},
  inicio:[{x:1200,y:900},{x:2000,y:900}],
  entrada:[{x:1230,y:900},{x:1970,y:900}],
};

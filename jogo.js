// Alvorada Arena (web) — telas, desenho e controles. O motor fica em motor.js.
import {ESPECIES,COR_TIPO,MEGAS,efetividade} from './dados.js';
import {PEDREIRA,ARENAS,altura,emLava,emAgua} from './mapa.js';
import {Terreno} from './terreno.js';
import {Luta,PASSO,TEMPO_LUTA,TEMPO_FORMATO,TROCA_ESCOLHA,golpe as golpeDe} from './motor.js';
import * as SPRm from './sprites.js';
import * as CN from './cenario.js';
import {carregarSprite,anim,desenhar,duracao} from './sprites.js';
import * as FX from './fx.js';
import {carregarAnims,AnimGolpes} from './animgolpes.js';
import {Efeitos} from './efeitos.js';
import {Anime} from './anime.js';
// v159 (pedido dele: no PWA do celular a tela "solta" e escorrega para o lado ao arrastar sem querer): arraste mais horizontal que vertical
// só passa onde há rolagem lateral de verdade (fileira de ofertas, etc.); pinça nunca. A luta usa ponteiro (touch-action:none) e não é afetada.
// v186: a decisão é tomada uma vez por toque (antes media a tela a cada movimento do dedo, e a rolagem esperava por isso)
{let x0=0,y0=0,dec=0,dedo=null;const livre=(dx,dy)=>{if(dedo&&dedo.closest&&dedo.closest('input,textarea,select,#luta,[id^="tq"],#pausa'))return true;
   for(let el=dedo;el&&el.nodeType===1&&el!==document.body;el=el.parentElement){const x=dx>dy&&el.scrollWidth>el.clientWidth+1,y=dy>=dx&&el.scrollHeight>el.clientHeight+1;if(!x&&!y)continue;const cs=getComputedStyle(el);
     if(/auto|scroll/.test(x?cs.overflowX:cs.overflowY))return true}
   return false};
 addEventListener('touchstart',e=>{const t=e.touches[0];if(t&&e.touches.length===1){x0=t.clientX;y0=t.clientY;dec=0;dedo=e.target}},{passive:true});
 addEventListener('touchmove',e=>{if(!e.cancelable)return;if(e.touches.length>1){if(!(dedo&&dedo.closest&&dedo.closest('#luta')))e.preventDefault();return}
   if(!dec){const t=e.touches[0],dx=Math.abs(t.clientX-x0),dy=Math.abs(t.clientY-y0);if(dx+dy<6)return;dec=livre(dx,dy)?1:2}
   if(dec===2)e.preventDefault()},{passive:false})}
import {LEVE,ponto,MOVEL,nota,passo as marcaFim} from './leve.js';import {esvazia} from './liso.js';import * as PX from './pxreg.js';import * as MOD from './px_modelo.js';import {OPC} from './pxopc.js';import * as VO from './voo.js';import * as PA from './pancada.js';import * as AMB from './ambiente.js';import './vida.js';import * as CEN from './cenas.js';import './tera.js';import * as GG from './gigante.js';import './px_golpes.js';import './px_proj.js';import './px_contato.js';import './px_area.js';   // v148: camadas novas de efeito por família
// 13/12 nomes das habilidades (para o aviso na luta)
let HABN={};Promise.all([import('./habilidades.js'),import('./habil_dados.js')]).then(([a,b])=>{HABN={...a.HABS,...b.HABS_NOVAS}}).catch(()=>{});
const nomeHabL=k=>((HABN[k]||[])[0]||k||'').toUpperCase();
const CLIMA_TXT={chuva:'IT STARTED TO RAIN',sol:'THE SUNLIGHT TURNED HARSH',areia:'A SANDSTORM KICKED UP',granizo:'IT STARTED TO HAIL'},CLIMA_HUD={chuva:'RAIN',sol:'HARSH SUNLIGHT',areia:'SANDSTORM',granizo:'HAIL'};
import * as P from './progresso.js';
import * as T from './telas.js';
import {joy,ligarToque,ligarGolpes} from './toque.js';
import * as CO from './corpo.js';import * as AR from './arremesso.js';import * as LZ from './luz.js';import * as IMP from './impacto.js';
import * as RD from './rede.js';
import * as TRN from './treinadores.js';import * as TO from './torre.js';import {insignia} from './insignias.js';
import {abrirAchou} from './achou.js';

const $=id=>document.getElementById(id), S=3, TR=new Terreno();
const pad=n=>String(n).padStart(3,'0');
// ---------- palco escalado ----------
// 13/12 celular em pé durante a luta: body.retrato troca o palco para 900x1600 (arena em cima, controles embaixo). Menus seguem deitados.
// 13/12 v110: menus em pé também (body.empe): palco 900 de largura e altura da tela; menus numa caixa 600 x (altura/1.5) com zoom 1.5.
let _ep=null,_mp=null,_iw=0,_ih=0,_tq=null;const medida=()=>{let w=innerWidth,h=innerHeight;const v=window.visualViewport,m=Math.max(screen.width,screen.height);if(v&&v.scale<.98&&w>m+2){w=Math.round(w*v.scale);h=Math.round(h*v.scale)}return [w,h]};   // v181: o iPhone às vezes encolhe a página e informa uma tela maior que a de verdade
function ajustar(){const [IW,IH]=medida();const B=document.body,tq=B.classList.contains('toque'),pe=B.classList.contains('toque')&&IH>IW,naLuta=!!document.querySelector('#luta.on'),ep=pe&&naLuta,mp=pe&&!naLuta;
  if(tq===_tq&&ep===_ep&&mp===_mp&&_iw===IW&&_ih===IH&&_dy===_dyF)return;_tq=tq;_ep=ep;_mp=mp;_iw=IW;_ih=IH;_dyF=_dy;B.classList.toggle('retrato',ep);B.classList.toggle('empe',mp);
  const vt=ep||mp,lg=!vt&&B.classList.contains('toque'),W=vt?900:lg?Math.max(1600,Math.min(2000,Math.round(900*IW/IH))):1600,H=vt?Math.max(ep?1600:1300,Math.min(2100,Math.round(900*IH/IW))):900,k=Math.min(IW/W,IH/H);   // em pé, o palco cresce com a tela: a arena ganha a altura que sobra
  const pl=$('palco');pl.style.width=lg?W+'px':'';PALCO_W=W;pl.style.height=vt?H+'px':'';pl.style.setProperty('--mh',Math.floor(H/1.5)+'px');pl.style.visibility='visible';pl.style.transform=`translate(-50%,calc(-50% + ${_dy}px)) scale(${k})`;PALCO_H=H;
  // iPhone com viewport-fit=cover: ilha dinâmica em cima e barra de início embaixo ficam fora dos placares e dos botões
  let si=document.getElementById('safeProbe');if(!si){si=document.createElement('div');si.id='safeProbe';si.style.cssText='position:fixed;left:0;top:0;width:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';B.appendChild(si)}
  const cs=getComputedStyle(si);PALCO_T=vt?Math.round((parseFloat(cs.paddingTop)||0)/k):0;PALCO_B=vt?Math.round((parseFloat(cs.paddingBottom)||0)/k):0;pl.style.setProperty('--st',PALCO_T+'px');pl.style.setProperty('--sb',PALCO_B+'px');
  // v163: celular deitado usa a tela toda (sem barras pretas); --sl/--sr = recorte da câmera, --dx = quanto os controles da direita andam
  const fo=W>1600?1:0,sl=fo?Math.round((parseFloat(cs.paddingLeft)||0)/k):0,sr=fo?Math.round((parseFloat(cs.paddingRight)||0)/k):0;PALCO_L=sl;PALCO_R=sr;for(const [n,v] of [['--pw',W],['--mw',Math.floor(W/1.5)],['--sl',sl],['--sr',sr],['--dx',lg?W-1600-sr:0]])pl.style.setProperty(n,v+'px')}let PALCO_W=1600,PALCO_L=0,PALCO_R=0,PALCO_H=900,PALCO_T=0,PALCO_B=0,_dy=0,_dyF=0;
// v108 (relato dele: o teclado do iPhone cobre a tela quase toda e esconde o campo): com um campo focado, o palco sobe
// até o campo ficar na faixa que o teclado deixa à mostra; ao sair do campo, volta ao centro.
function ergue(){const el=document.activeElement,vv=window.visualViewport;
  const campo=el&&/^(INPUT|TEXTAREA)$/.test(el.tagName)&&document.body.classList.contains('toque')&&vv&&vv.height<innerHeight*.85;
  let dy=0;if(campo){const r=el.getBoundingClientRect(),t=r.top-_dy,b=r.bottom-_dy,v0=vv.offsetTop,v1=v0+vv.height;   // posição sem a subida atual
    if(b>v1-8||t<v0)dy=Math.min(0,Math.round(v0+vv.height*.62-(t+b)/2))}   // campo escondido: centro dele a 62% da faixa visível (o título cabe em cima)
  if(dy!==_dy){_dy=dy;ajustar()}}
addEventListener('resize',ajustar);ajustar();setInterval(ajustar,300);   // telas.js troca de tela sem passar por tela(): confere sempre
addEventListener('focusin',()=>setTimeout(ergue,60));addEventListener('focusout',()=>setTimeout(ergue,60));
if(window.visualViewport){visualViewport.addEventListener('resize',ergue);visualViewport.addEventListener('scroll',ergue)}
// 12/12 (relato dele: no app instalado a tela às vezes sobe e some o menu): no iPhone, focar um campo (busca, apelido, e-mail)
// rola até caixas com overflow:hidden e a página, e o deslocamento fica depois que o teclado fecha. Aqui o palco nunca rola.
{const fixos=()=>[document.scrollingElement,document.documentElement,document.body,$('palco'),...document.querySelectorAll('.tela')];
 const zerar=()=>{if(scrollX||scrollY)scrollTo(0,0);for(const el of fixos())if(el&&(el.scrollTop||el.scrollLeft)){el.scrollTop=0;el.scrollLeft=0}};
 for(const el of [$('palco'),...document.querySelectorAll('.tela')])el.addEventListener('scroll',zerar,{passive:true});
 addEventListener('scroll',zerar,{passive:true});
 const depois=()=>{zerar();ajustar();setTimeout(()=>{zerar();ajustar()},350)};
 addEventListener('touchend',()=>{if(!/^(INPUT|TEXTAREA)$/.test((document.activeElement||{}).tagName||''))zerar()},{passive:true});   // v186
 addEventListener('focusout',depois);addEventListener('orientationchange',depois);addEventListener('pageshow',depois);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)depois()});
 if(window.visualViewport)visualViewport.addEventListener('resize',()=>{if(visualViewport.height>=innerHeight*.9)depois()})}
function tela(id){ponto(id);for(const s of document.querySelectorAll('.tela'))s.classList.toggle('on',s.id===id);ajustar()}

// ---------- progresso (só neste aparelho por enquanto) ----------
const {prog,salvar}=P;   // progresso.js (11/12): coleção, treino por TP, evolução, Centro, missões

// ---------- som ----------
// som (12/12): Web Audio. Cada arquivo é baixado e decodificado uma vez e tocado como buffer: criar <audio> a cada golpe travava o iPhone.
// Sem Web Audio, ou arquivo que o aparelho não decodifica, cai no <audio> antigo.
const sons={},AC=window.AudioContext||window.webkitAudioContext;let actx=null;
function ctxSom(){if(!AC)return null;if(!actx){try{actx=new AC();actx._g=actx.createGain();actx._g.connect(actx.destination)}catch(e){actx=null}}return actx}
{const destravar=()=>{const a=ctxSom();if(a&&a.state!=='running')a.resume().catch(()=>{})};for(const ev of ['pointerdown','touchend','keydown'])addEventListener(ev,destravar,{capture:true,passive:true})}
function somVelho(n,vol,rate){try{const a=new Audio(n);a.volume=Math.min(1,vol);if(rate!==1){a.preservesPitch=false;a.playbackRate=rate}a.play().catch(()=>{})}catch(e){}}
let mudo=false;const semExt=n=>n.endsWith('/Overheat1.ogg')?n.replace('Overheat1.ogg','PRSFX- Overheat1.wav'):/\.(wav|ogg|mp3)$/.test(n)?n:n+(n.includes('Autotomize1')?'.mp3':/PRSFX|GEN8|RockFall1/.test(n)?'.wav':'.ogg');   // v171: 30 nomes vinham sem a terminação do arquivo e ficavam mudos
// v187: no celular ficam prontos só os sons usados há pouco (até 16 MB); antes todos os já tocados ficavam na memória
function somLimpa(){const T=e=>e.buf?e.buf.length*e.buf.numberOfChannels*4:0;let t=0;for(const k in sons)t+=T(sons[k]);if(t<16e6)return;const g=performance.now();for(const k of Object.keys(sons).filter(k=>sons[k].buf&&g-(sons[k].uso||0)>3000).sort((a,b)=>sons[a].uso-sons[b].uso)){t-=T(sons[k]);delete sons[k];if(t<11e6)break}}
function som(n,vol=.6,rate=1,ini=0){if(mudo)return;n=semExt(n);const a=ctxSom();if(!a)return somVelho(n,vol,rate);
  let e=sons[n];if(!e){e=sons[n]={buf:null,falhou:false};e.p=fetch(n).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((ok,er)=>{const p=a.decodeAudioData(b,ok,er);if(p&&p.catch)p.catch(()=>{})})).then(b=>{e.buf=b;if(MOVEL)somLimpa()}).catch(()=>{e.falhou=true})}e.uso=performance.now();
  if(e.falhou)return somVelho(n,vol,rate);
  const tocar=()=>{if(!e.buf||a.state!=='running')return;const s=a.createBufferSource(),g=a.createGain();s.buffer=e.buf;s.playbackRate.value=rate;g.gain.value=Math.min(1,vol);s.connect(g);g.connect(a._g);s.start(0,ini)};
  if(e.buf)tocar();else{const t0=performance.now();e.p.then(()=>{if(e.falhou)somVelho(n,vol,rate);else if(performance.now()-t0<250)tocar()})}}
// ---------- animações dos golpes (as autorais do Fire Ash, mod/34) ----------
const animOk=carregarAnims('anim/').catch(e=>console.warn('anims',e));
const AG=new AnimGolpes({escala:1.5,aoSom:(n,vol,pit)=>som('anim/se/'+n,vol/100*.55,(pit||100)/100)});
// camada de efeitos do Fire Ash (mod/13,14,25,34b,34e,34f): receitas próprias + impacto, rastros, auras, poeira
const EF=new Efeitos({escala:1.5,altura:f=>SP(f).meta.Idle.ay*S*.95,
  desenharCorpo:(c2,f,o)=>desenhar(c2,SP(f),anim(SP(f),f.pose),f.dir,f.poseT,o.x,o.y,S,true,o.alfa??1,o.tinta)});
const AN=new Anime({terreno:TR,proibido:(x,y)=>TR.proibido(x,y),geo:f=>EF.geoFeixe(f)});   // camada anime comum a AG e EF (anime.js)
MOD.ligar({som:(n,vol,pit,ini)=>som('anim/se/'+n,vol/100*.47,pit/100,ini),sons:n=>AG.sonsDe(n),soSom:n=>AG.soSom(n)});   // v168: som do impacto sai junto do acerto, não por cronômetro
const autoral=n=>!EF.temReceita(n);   // o mod desligava a animação autoral desses golpes
const semAnim=new Set(),projSimples=new Set();   // projSimples: animação sem desenho de viagem (o Ruby também desenhava a cabeça à parte)   // projéteis/jatos sem animação própria: ficam com o desenho simples
const pontoL=f=>()=>({x:f.x,y:f.y-f.z,h:SP(f).meta.Idle.ay*S});
// cópias do lutador (padrões -1/-2: Psychic, Agility...) e tremidas das células 0/1
function opL(f,o,extra){return{u:pontoL(f),t:pontoL(o),...extra,
  copia:(ctx,lado,m)=>{const q=lado==='u'?f:o,sp=SP(q),nome=anim(sp,q.pose),k=Math.max(.2,m.zx||1),h=sp.meta.Idle.ay*S*k;
    const tinta=m.cor&&m.cor[3]>0?`rgba(${m.cor[0]|0},${m.cor[1]|0},${m.cor[2]|0},${Math.min(1,m.cor[3]/255)})`:null;
    ctx.save();if(m.bl===1)ctx.globalCompositeOperation='lighter';desenhar(ctx,sp,nome,q.dir,q.poseT,m.x,m.y+h*.5,S*k,true,Math.max(0,Math.min(1,m.opac/255)),tinta);ctx.restore()},
  deslocar:(lado,ox,oy)=>{const q=lado==='u'?f:o;q._ax=ox;q._ay=oy}}}
function feixeDe(f){let ult=null;return()=>{const b=f.feixe;if(!b||!f.vivo)return ult?{...ult,ativo:false}:{x0:f.x,y0:f.y,x1:f.x,y1:f.y,ativo:false};
  const ca=Math.cos(b.ang),sa=Math.sin(b.ang);ult={x0:f.x+ca*f.raio*.6,y0:f.y-f.raio*.7-f.z+sa*f.raio*.6,x1:f.x+ca*b.len,y1:f.y-f.raio*.5-f.z+sa*b.len,ativo:true};return ult}}
function animGolpe(e){const f=e.f,g=e.g,o=L.outro(f);let r=null;if(MOD.tem(g))return null;if(PX.cobre(g)){AG.soSom(g.nome);return null}if(!autoral(g.nome)){AG.soSom(g.nome);return null}
  try{if(g.forma==='feixe'){AG.soSom(g.nome);r=null}   // v91: feixe é desenhado só pelo jatos.js (via AN)

    else if(g.forma==='si'){r=AG.tocar(g.nome,opL(f,f));if(r)f._animSi=L.t}
    else if(g.forma==='onda')r=AG.tocar(g.nome,opL(f,f));
    else if(g.forma==='cone'){const a=f.mira,d=Math.min(g.alc,Math.hypot(o.x-f.x,o.y-f.y)),h=SP(o).meta.Idle.ay*S,px=f.x+Math.cos(a)*d,py=f.y+Math.sin(a)*d;
      r=AG.tocar(g.nome,{u:pontoL(f),t:()=>({x:px,y:py,h})})}}catch(err){console.warn(err)}
  return r}
const grito=dex=>som(`cries/${pad(dex)}Cry.mp3`,.5);
// música de batalha (v161): uma faixa sorteada por luta (musica/b01..b47.mp3, temas de batalha do Fire Ash), repetida até o fim;
// some no fim da luta, abaixa na pausa. Liga/desliga no menu de pausa (localStorage pvMusica). Só uma faixa decodificada por vez (memória do iPhone).
const MUS_N=47,MUS_VOL=.3;let musOn=localStorage.getItem('pvMusica')!=='0',musL=null,musFonte=null,musGanho=null,musUlt=0;
function musParar(rapido){if(!musFonte)return;const s=musFonte,g=musGanho,t=actx.currentTime,d=rapido?.15:1.2;musFonte=null;musGanho=null;
  try{g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+d);s.onended=()=>{try{s.disconnect();g.disconnect();s.buffer=null}catch(e){}};s.stop(t+d+.05)}catch(e){}}
function musTocar(meu){const a=ctxSom();if(!a)return;let i;do i=1+Math.floor(Math.random()*MUS_N);while(i===musUlt);musUlt=i;
  fetch(`musica/b${String(i).padStart(2,'0')}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((ok,er)=>a.decodeAudioData(b,ok,er))).then(buf=>{
    if(musL!==meu||!musOn||musFonte)return;const s=a.createBufferSource(),g=a.createGain();s.buffer=buf;s.loop=true;
    g.gain.setValueAtTime(0,a.currentTime);g.gain.linearRampToValueAtTime(pausado?MUS_VOL*.35:MUS_VOL,a.currentTime+.8);s.connect(g);g.connect(a._g);s.start();musFonte=s;musGanho=g}).catch(()=>{})}
setInterval(()=>{const quer=musOn&&!!L&&!L.fim&&!!AC&&$('luta').classList.contains('on');
  if(!quer){if(musFonte)musParar(false);musL=null;return}
  if(musL!==L){musParar(true);musL=L;musTocar(L);return}
  if(musGanho){const t=actx.currentTime;musGanho.gain.setTargetAtTime(pausado?MUS_VOL*.35:MUS_VOL,t,.15)}},250);
globalThis.__musica=()=>({on:musOn,toca:!!musFonte,faixa:musUlt});
function rotuloMusica(){const b=document.querySelector('#pausa .op[data-p="1"]');if(b)b.textContent='Music: '+(musOn?'On':'Off')}
function alternarMusica(){musOn=!musOn;localStorage.setItem('pvMusica',musOn?'1':'0');if(!musOn){musParar(true);musL=null}rotuloMusica()}
function rotuloEfeitos(){const q=(i,t)=>{const b=document.querySelector(`#pausa .op[data-p="${i}"]`);if(b)b.textContent=t};q(2,'Flashes & shaking: '+(OPC.calmo?'Reduced':'Full'));q(3,'Move effects: '+(OPC.curto?'Short':'Full'));q(4,'Camera: '+(OPC.perto?'Close':'Far'))}   // v168

// ---------- ESCOLHA ----------
let escolha=null;
const grad=t=>{const c=COR_TIPO[t];return `linear-gradient(160deg,${c},${c}55 70%,#141922)`};
const chips=ts=>ts.map(t=>`<span class="chip" style="background:${COR_TIPO[t]}">${t}</span>`).join('');
// formato da luta (mod/84: 1V1 DUEL, 3V3 SKIRMISH, 6V6 FULL BATTLE) e o time montado na ordem dos cliques
let formato=+(localStorage.getItem('alvArenaFormato')||1),timeSel=[];
// v137 LIGA: desafio = líder escolhido na tela da liga; a escolha do time vira 'monte seu time contra ele' (arena e formato dele, sem trocar)
let desafio=null;const fmtArena=()=>+(localStorage.getItem('alvArenaFormato')||1);
function irLiga(id){const x=TRN.LIGA.find(y=>y.id===id);const i=TRN.LIGA.indexOf(x);if(!x||!P.ligaAberta(i))return;pausar(false);for(const t of trT)clearTimeout(t);if($('trIntro'))$('trIntro').innerHTML='';L=null;rodando=false;
  desafio=x;const ok=d=>P.tem(d)&&!P.descansa(d),tm=JSON.parse(localStorage.getItem(P.K_TIME)||'[]').filter(ok);formato=Math.max(1,Math.min(3,P.donos().filter(ok).length));
  timeSel=[...tm,...P.donos().filter(d=>ok(d)&&!tm.includes(d))].slice(0,formato);montarEscolha();tela('escolha')}
// v183 Torre: escolhe o time uma vez; daí em diante cada andar já tem rival, arena e nível
function limpaLuta(){pausar(false);for(const t of trT)clearTimeout(t);if($('trIntro'))$('trIntro').innerHTML='';L=null;rodando=false}
function irTorre(){const ok=P.donos().filter(d=>P.tem(d));if(ok.length<TO.TN)return T.aviso('YOU NEED 3 POKÉMON');limpaLuta();const tm=JSON.parse(localStorage.getItem(P.K_TIME)||'[]').filter(P.tem);
  desafio={torre:1,classe:'BATTLE',nome:'TOWER',arena:'sky',time:[0,0,0],lv:TO.nivelDe(1)};formato=TO.TN;timeSel=[...tm,...ok.filter(d=>!tm.includes(d))].slice(0,formato);montarEscolha();tela('escolha')}
function lutarTorre(){const r=TO.run();if(!r||r.cartas)return T.abrir('torre');const v=TO.vivos(r),x=r.prox;limpaLuta();if(desafio)sairDesafio();iniciar(v.map(y=>y.d),x.time,{torre:{...x,vidas:v.map(y=>y.hp)}})}
function sairDesafio(){if(!desafio)return;desafio=null;formato=fmtArena();timeSel=timeSel.slice(0,formato)}
// arena escolhida (Pedreira ou Caldeira); MAPA vale para a luta inteira
// v104: arenaPref pode ser 'random' (sorteia a cada luta); arenaSel é sempre a arena de verdade da luta
let arenaPref=localStorage.getItem('alvArenaMapa')||'quarry';if(arenaPref!=='random'&&!ARENAS[arenaPref])arenaPref='quarry';
let arenaSel=arenaPref==='random'?'quarry':arenaPref;let MAPA=ARENAS[arenaSel];
// v121 (pedido dele: "o random não está caindo todos os cenários"): saco embaralhado guardado no aparelho — passa por todos os cenários antes de repetir
const sortearArena=()=>{let s=[];try{s=JSON.parse(localStorage.getItem('alvArenaSaco')||'[]').filter(a=>ARENAS[a])}catch(e){}
  if(!s.length){s=Object.keys(ARENAS);for(let i=s.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[s[i],s[j]]=[s[j],s[i]]}if(s[0]===arenaSel&&s.length>1)s.push(s.shift())}
  const a=s.shift();localStorage.setItem('alvArenaSaco',JSON.stringify(s));return a};
const NOME_FMT={1:'1V1 DUEL',2:'2V2 DOUBLES',3:'3V3 SKIRMISH',6:'6V6 FULL BATTLE'};
function montarFormatos(){if(desafio){const x=desafio,vt=x.torre?'torre':'liga';$('formatos').innerHTML=`<div class="on">${x.torre?'':'VS '}${x.classe} ${x.nome}</div><div data-volta="1">BACK TO ${x.torre?'TOWER':'LEAGUE'}</div>`;$('formatos').querySelector('[data-volta]').onclick=()=>{sairDesafio();T.abrir(vt)};
    $('escSub').textContent=x.torre?'THESE 3 CLIMB TOGETHER · HP CARRIES OVER':`${ARENAS[x.arena].nome.toUpperCase()} · ${x.time.length} POKÉMON · LV ${x.lv}`;$('escTitulo').textContent=formato===1?'Choose your fighter':`Build your team of ${formato}`;$('dicaTroca').style.display=formato>1?'':'none';return}
  $('formatos').innerHTML=[1,2,3,6].map(n=>`<div class="${n===formato?'on':''}" data-n="${n}">${n}V${n}</div>`).join('');
  const ks=Object.keys(ARENAS);$('formatos').innerHTML+='<div class="arG">'+`<div class="arM ale ${arenaPref==='random'?'on':''}" data-a="random" style="--f:${['gym','caldera','glacier','forest'].map(k=>`url(hd/mini/${k}.webp?2)`).join()}"><b>Random</b></div>`+ks.map(k=>`<div class="arM ${k===arenaPref?'on':''}" data-a="${k}" style="--f:url(hd/mini/${k}.webp?2)"><b>${ARENAS[k].nome.replace('The ','')}</b></div>`).join('')+'</div>';
  for(const d of $('formatos').querySelectorAll('[data-a]'))d.onclick=()=>{arenaPref=d.dataset.a;if(arenaPref!=='random')arenaSel=arenaPref;localStorage.setItem('alvArenaMapa',arenaPref);const y=$('formatos').scrollLeft;montarFormatos();$('formatos').scrollLeft=y};
  $('escSub').textContent=(arenaPref==='random'?'RANDOM ARENA':ARENAS[arenaPref].nome.toUpperCase())+' · RIVALS LV '+P.NIVEL_RIVAL[P.faixaDe(P.prog.pontos).i];
  for(const d of $('formatos').querySelectorAll('[data-n]'))d.onclick=()=>{formato=+d.dataset.n;localStorage.setItem('alvArenaFormato',formato);timeSel=timeSel.slice(0,formato);montarFormatos();marcarTime()};
  $('escTitulo').textContent=formato===1?'Choose your fighter':formato===2?'Pick your pair':`Build your team of ${formato}`;$('dicaTroca').style.display=formato>2?'':'none';if(formato===2)$('escSub').textContent='YOU PLAY THE 1ST · THE 2ND FIGHTS BY YOUR SIDE'}
function marcarTime(){for(const c of document.querySelectorAll('.carta')){const i=timeSel.indexOf(+c.dataset.dex);c.classList.toggle('sel',i>=0);
    let o=c.querySelector('.ord');if(formato>1&&i>=0){if(!o){o=document.createElement('div');o.className='ord';c.appendChild(o)}o.textContent=i+1}else if(o)o.remove()}
  $('slots').innerHTML=formato===1?'':Array.from({length:formato},(_,i)=>timeSel[i]?`<div class="sl ch" data-tira="${timeSel[i]}" title="Remove"><img src="hd/home/${timeSel[i]}.webp"><b>${i+1}</b><i>×</i></div>`:`<div class="sl"><b>${i+1}</b></div>`).join('');
  for(const s of $('slots').querySelectorAll('[data-tira]'))s.onclick=()=>{const d=+s.dataset.tira;timeSel=timeSel.filter(x=>x!==d);marcarTime()};   // v143: tocar no ícone de baixo tira do time
  $('lutar').classList.toggle('desl',timeSel.length!==formato);localStorage.setItem(P.K_TIME,JSON.stringify(timeSel))}
let resto=()=>{};
function montarEscolha(pre){$('escTopo').innerHTML=T.topo('arena');T.ligarTopo($('escTopo'));T.ligarConta($('escTopo'));montarFormatos();
  const cartas=P.donos().sort((a,b)=>(P.fav(b)-P.fav(a))||a-b).map(d=>[d,ESPECIES[d]]).map(([d,e])=>`<div class="carta${P.descansa(d)?' resta':''}" data-dex="${d}" style="--g:${grad(e.tipos[0])}">${P.fav(d)?'<b class="fav on mini">★</b>':''}
   ${P.descansa(d)?'<span class="lv">RESTING</span>':''}<img src="hd/home/${d}.webp" draggable="false" loading="lazy"><div class="nm">${e.nome}</div><div class="tp">${chips(e.tipos)}</div></div>`);
  // v169: monta na hora só o que cabe na tela; o resto entra logo depois da transição, sem travar a abertura
  const G=$('grade');G.innerHTML=cartas.slice(0,40).join('');G.scrollTop=0;clearTimeout(resto.t);resto=()=>{clearTimeout(resto.t);resto=()=>{};if(cartas.length>40){G.insertAdjacentHTML('beforeend',cartas.slice(40).join(''));marcarTime()}};resto.t=setTimeout(resto,220);
  G.onclick=ev=>{const c=ev.target.closest('.carta');if(c)selecionar(+c.dataset.dex)};
  $('busca').oninput=()=>{resto();const q=$('busca').value.trim().toUpperCase();for(const c of document.querySelectorAll('.carta')){const e=ESPECIES[c.dataset.dex];
    c.style.display=!q||e.nome.toUpperCase().includes(q)||e.tipos.some(t=>t.startsWith(q))||c.dataset.dex===q?'':'none'}};
  const ok=d=>P.tem(d)&&!P.descansa(d);timeSel=timeSel.filter(ok);
  if(!timeSel.length)timeSel=JSON.parse(localStorage.getItem(P.K_TIME)||'[]').filter(ok).slice(0,formato);
  if(pre&&ok(pre))timeSel=formato===1?[pre]:[pre,...timeSel.filter(d=>d!==pre)].slice(0,formato);
  if(!timeSel.length){const l=P.donos().filter(ok);if(l.length)timeSel=[l[0]]}
  escolha=null;if(timeSel.length)selecionar(timeSel[0],true);else marcarTime()}
function selecionar(d,soMostrar){const e=ESPECIES[d];if(!soMostrar&&P.descansa(d)){T.aviso(e.nome.toUpperCase()+' IS RESTING AT THE POKÉ CENTER');return}
  // v143 (pedido dele 14/12): um toque põe, outro toque tira; time cheio avisa em vez de ignorar
  if(!soMostrar){if(formato===1)timeSel=[d];else{const i=timeSel.indexOf(d);if(i>=0)timeSel.splice(i,1);else if(timeSel.length<formato)timeSel.push(d);else T.aviso('TEAM IS FULL · TAP ONE BELOW TO REMOVE IT')}}
  escolha=d;marcarTime();
  $('escolhido').innerHTML=`<img src="hd/home/${d}.webp">`;$('escNome').textContent=e.nome;
  const ev=P.temEvo(d)?' · '+P.resumoEvo(d).txt:'';
  $('escInfo').textContent=P.golpesDe(d).join(' · ')+ev}
$('lutar').onclick=()=>{if(timeSel.length!==formato)return;if(desafio&&desafio.torre){TO.comecar([...timeSel]);return lutarTorre()}if(desafio)return iniciar([...timeSel],desafio.time,{liga:desafio.id});iniciar([...timeSel],null,{dupla:formato===2})};
addEventListener('keydown',e=>{if($('escolha').classList.contains('on')&&e.key==='Enter'&&timeSel.length===formato)$('lutar').onclick()});

// ---------- LUTA ----------
const SP=f=>L&&L.dupla&&sprTimes[f.lado][f.idx]||spr[f.lado];   // v183: nas duplas cada lutador tem o seu desenho
const hudF=()=>L.dupla?[L.f[0],L.outro(L.f[0])]:L.f;   // nas duplas o cartão da direita mostra quem você está mirando
let sprForma={};let L=null,spr=[],sprTimes=[[],[]],vis=null,teclas=new Set(),toques={golpe:null,esquiva:false,pulo:false},rodando=false,acum=0,tAnt=0;
const MAPA_TECLA={'1':0,'2':1,'3':2,'4':3,'h':0,'j':1,'k':2,'l':3};
// Shift = esquiva (10/12, pedido dele); dígitos lidos pelo código físico para 1-4 funcionarem com Shift apertado
const tecla=e=>/^Digit\d$/.test(e.code)?e.code.slice(5):e.key.toLowerCase();
addEventListener('keydown',e=>{if(!L||L.previa)return;const k=tecla(e);if([' ','tab','shift','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();
  // Esc: menu de pausa (sair da partida). Com a luta já decidida, Esc continua voltando ao saguão.
  if(escolhaAberta()&&!pausado){if(e.repeat)return;if(/^[1-6]$/.test(k))toques.escolha=+k-1;else if(k==='arrowleft'||k==='a')toques.cursor=-1;else if(k==='arrowright'||k==='d')toques.cursor=1;
    else if(k==='enter'||k===' ')toques.troca=true;else if(k==='escape'||k==='tab'||k==='backspace')toques.cancela=true;return}
  if(k==='escape'&&!e.repeat){if(L.fim&&!L.rede)voltar();else if(!L.fim)pausar(!pausado);return}
  if(pausado){if(k==='arrowup'||k==='w'||k==='arrowdown'||k==='s'){pausaSel=(pausaSel+(k==='arrowup'||k==='w'?-1:1)+N_PAUSA)%N_PAUSA;marcarPausa()}else if(k==='enter'||k===' ')escolherPausa(pausaSel);return}
  if(teclas.has(k))return;teclas.add(k);
  // troca (mod/87: botão de troca no Tab; com a faixa aberta 1-6 escolhem a vaga, setas andam, Tab/Enter confirmam)
  if(L.escolhendo)return;
  if(k==='tab')toques.troca=true;if(k==='e')toques.especial=true;
  if(k in MAPA_TECLA)toques.golpe=MAPA_TECLA[k];if(k==='shift')toques.esquiva=true;if(k===' ')toques.pulo=true;
});
addEventListener('keyup',e=>{teclas.delete(tecla(e));if(e.key==='Shift')teclas.delete('shift')});
addEventListener('blur',()=>teclas.clear());

async function iniciar(meu,rivalFixo,opts={}){
  const time=Array.isArray(meu)?meu:[meu],n=time.length;
  let rivais=rivalFixo?[].concat(rivalFixo):[];const pool=opts.online||opts.treino||rivalFixo?Object.keys(ESPECIES).map(Number).filter(d=>!time.includes(d)&&!rivais.includes(d)):P.poolRival(time,[...time,...rivais]);   // v121: rival do porte do seu time
  while(!opts.torre&&rivais.length<n&&pool.length)rivais.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
  sprTimes=await Promise.all([time,rivais].map(t=>Promise.all(t.map(carregarSprite))));spr=[sprTimes[0][0],sprTimes[1][0]];
  const raio=sp=>Math.max(18,Math.min(46,sp.meta.Idle.fw*S*.32));
  const LG=opts.liga?TRN.LIGA.find(x=>x.id===opts.liga):null,TW=opts.torre||null;
  if(opts.online&&ARENAS[opts.online.arena])arenaSel=opts.online.arena;else if((LG||TW)&&ARENAS[(LG||TW).arena])arenaSel=(LG||TW).arena;else if(opts.previa)arenaSel='meadow';else if(!opts.online)arenaSel=arenaPref==='random'?sortearArena():arenaPref;
  MAPA=ARENAS[arenaSel];if(fundoImg.src.indexOf(MAPA.fundo)<0){fundoImg.src=MAPA.fundo}
  const on=opts.online;
  L=new Luta({mapa:MAPA,a:{time,ia:false,builds:on?on.minhas:time.map(TW?TO.build:P.build)},b:{time:rivais,ia:on?false:!opts.treino,builds:on?on.dele:opts.treino?undefined:LG||TW?rivais.map(d=>P.buildLiga(d,(LG||TW).lv,(LG||TW).ia,(LG||TW).q)):rivais.map(d=>P.buildRival(d,opts.chefe))},seed:on?on.seed:(Math.random()*1e9)|0,raios:sprTimes.map(t=>t.map(raio)),dupla:!!opts.dupla});L.empe=!on&&VW<1000;
  if(TW)L.times[0].forEach((f,i)=>{f.hp=Math.max(1,Math.round(f.st.hp*TW.vidas[i]))});L.torre=TW;   // v183: a vida vem do andar anterior
  for(const f of L.f)f.entrou=true;L.f.forEach((f,i)=>f._ent={t:AR.ENT0[f.lado]-(i>1?.22:0),d:AR.ENT_D});   // v119: o seu entra primeiro, depois o rival (a câmera vai em cada um)
  // 13/12 Mega: o sprite da forma já vem carregado no começo da luta (nos dois aparelhos), para a troca ser instantânea
  for(const t of L.times)for(const f of t)if(f.espOk){const m=MEGAS[f.item];if(m&&sprForma[m.sprite]===undefined){sprForma[m.sprite]=null;carregarSprite(m.sprite).then(sp=>{sprForma[m.sprite]=sp}).catch(()=>{})}}const dex=time[0],rival=rivais[0];
  CEN.fecharCena();CEN.limparReplay();L.previa=!!opts.previa;
  L.modo=on?'online':opts.treino?'treino':opts.chefe?'chefe':LG?'liga':TW?'torre':null;L.liga=LG;if(!L.modo||LG||TW)L.iaEsperta=[false,true];   // v124: só o rival da Arena troca por tipo e guarda a Mega
  if(on){L.rede=on.R;on.R.L=L}L.chefe=opts.chefe||null;L.raid=!!opts.raid;
  if(opts.treino){L.tempoMax=1e9;L.evProx=1e9}
  if(opts.chefe){const mh=opts.raid?P.RAID_HP:P.CHEFE_HP;for(const f of L.times[1]){f.hp=Math.round(f.hp*mh);f.st.hp=Math.round(f.st.hp*mh);f.hpMult=mh}}
  CO.limpar();limpaChao(fundoImg);LZ.limpar(arenaSel,MW(),MH());IMP.limpar(TR);VO.limpar();PA.limpar(TR);
  vis={fx:[],nums:[],marcasChao:[],tremor:0,quadro:null,inicio:3.2,aq:3,banner:null,fimT:0,combo:[null,null],placa:[null,null],golpeBig:null,ko:null,golpeT:[-9,-9],mega:null};camReset();
  $('lutaBg').style.backgroundImage=`url(${MAPA.fundo})`;{const b=$('lutaBg').style;b.inset='auto';b.left='0';b.top='0';b.width=MW()+'px';b.height=MH()+'px';b.backgroundSize='100% 100%'}FK=fundoImg.complete&&fundoImg.naturalWidth?fundoImg.naturalWidth/MW():2048/1600;$('arNome').textContent=MAPA.nome;$('arRegra').textContent='';
  for(const k in remendos)delete remendos[k];$('quadroStatus').style.display='none';$('aviso').style.opacity=0;acum=0;
  $('relRot').textContent=L.modo==='online'?nomeModo(on.R.con)+' · '+(NOME_FMT[L.formato]||'1V1'):L.modo==='treino'?'TRAINING':L.modo==='chefe'?(L.raid?'LEGENDARY RAID':'CAPTURE CHALLENGE'):TW?`TOWER · FLOOR ${TW.a}`:LG?`${LG.classe} ${LG.nome} · `+(NOME_FMT[L.formato]||'1V1 DUEL'):'ARENA '+(NOME_FMT[L.dupla?2:L.formato]||'1V1 DUEL');$('banco0')._k=$('banco1')._k=null;
  const pt=prog.treinador,rv=on&&on.R.rival||{};   // v138: cor, título e pose (de listas fixas; o do rival online é conferido ao chegar)
  L.trn=[{id:pt.roupa,cor:pt.cor,pose:pt.pose,nome:((globalThis.DC&&DC.logado&&DC.nick)||'YOU').toUpperCase(),classe:TRN.tituloTxt(pt.titulo)},
    on?{id:TRN.roupaValida(rv.tr)?rv.tr:'m0',cor:TRN.corValida(rv.cor)?rv.cor:null,pose:TRN.poseValida(rv.pose)?rv.pose:'pulo',nome:(nickSeguro(rv.nick)||'RIVAL').toUpperCase(),classe:TRN.tituloValido(rv.tit)?TRN.tituloTxt(rv.tit):'ONLINE RIVAL'}:TW?TW.tr:LG?{id:LG.roupa,nome:LG.nome,classe:LG.classe}:L.modo?null:TRN.rival(L.times[1].map(f=>f.tipos))];
  if(!opts.previa)AR.novo(L,arenaSel,MAPA);else AR.novo({},arenaSel,MAPA);montarHud();if(!opts.previa){tela('luta');if(!on&&L.trn[0]&&L.trn[1]){vis.inicio+=VS_T;L.f.forEach(f=>f._ent.t-=VS_T)}}   // v174: antes da primeira bola, os dois treinadores frente a frente (VS)
  AG.limpar();EF.limpar();AN.limpar();PX.limpar();semAnim.clear();projSimples.clear();await Promise.race([Promise.all([animOk,AR.carrega(),MAPA.carrega&&MAPA.carrega(L)]),new Promise(r=>setTimeout(r,6000))]);if(!L)return;{const LL=L;TR.aquece();CN.aquece(LL.pedras,figura,()=>L===LL)}if(!on&&!opts.previa)introTreinadores();MOD.aquece(L.f.flatMap(f=>f.golpes));AG.precarregar(L.times.flat().flatMap(f=>f.golpes.map(g=>g.nome))).catch(()=>{});
  if(!rodando){rodando=true;_ultQ=tAnt=performance.now();cancelAnimationFrame(_raf);_raf=requestAnimationFrame(quadro)}
}
// v174: abertura. Os dois treinadores frente a frente (VS, só fora do online: lá a tela de adversário encontrado já faz isso) e, em seguida,
// cada um arremessa a Pokébola do próprio lado do campo. Os treinadores no campo e a bola estão em arremesso.js.
let trT=[];const VS_T=.95;
function introTreinadores(){for(const t of trT)clearTimeout(t);trT=[];let el=$('trIntro');if(!el){el=document.createElement('div');el.id='trIntro';$('luta').appendChild(el)}
  el.innerHTML='';el.className='';if(!L||!L.trn||!L.trn[0]||!L.trn[1])return;
  const lado=(t,k)=>{const [w,h]=TRN.TAM[t.id]||[80,140],z=Math.max(2,Math.min(6,Math.round(880/h)/2));return `<div class="vL ${k}"><i></i><img src="${TRN.src(t.id,t.cor)}" style="--w:${w*z}px;--h:${h*z}px" alt=""><div class="tx"><small>${t.classe||''}</small><b>${t.nome.replace(/[<>&"]/g,'')}</b></div></div>`};
  el.innerHTML=lado(L.trn[0],'e')+lado(L.trn[1],'d')+'<div class="vs">VS</div>';void el.offsetWidth}
// a tela VS anda pelo relógio da luta (não por temporizador): se o primeiro quadro demorar a pintar, ela espera em vez de passar sem ser vista
function telaVS(){const el=$('trIntro');if(!el||!el.firstChild)return;const T=3.2+VS_T-vis.inicio;if(T>1.32){el.innerHTML='';el.className='';return}const k=T>.76?'on sai':T>.03?'on':'';if(el.className!==k)el.className=k}
function voltar(){pausar(false);for(const t of trT)clearTimeout(t);if($('trIntro'))$('trIntro').innerHTML='';const m=L&&L.modo;L=null;rodando=false;if(m==='treino')return T.abrir('treino');if(m==='torre')return prog.fila.length?T.seguirFila():T.abrir('torre');if(m==='liga'){sairDesafio();if(prog.fila.length)return T.seguirFila();return T.abrir('liga')}if(prog.fila.length)return T.seguirFila();montarEscolha();tela('escolha')}
function irArena(pre){sairDesafio();pausar(false);for(const t of trT)clearTimeout(t);if($('trIntro'))$('trIntro').innerHTML='';L=null;rodando=false;if(prog.escolher)return T.abrir('inicio');montarEscolha(pre);tela('escolha')}
T.ligar({iniciar,irArena,irLiga,irTorre,lutarTorre});
const TQ=()=>document.body.classList.contains('toque');
const apertaToque=(k,v)=>{toques[k]=v};
ligarToque({aperta:apertaToque,pausar:on=>{if(L&&!L.fim)pausar(on)},emLuta:()=>!!L&&!pausado&&$('luta').classList.contains('on')});ajustar();   // v181: já na medida certa, sem esperar
// ---------- pausa ----------
let pausado=false,pausaSel=0;const N_PAUSA=document.querySelectorAll('#pausa .op').length;
function marcarPausa(){document.querySelectorAll('#pausa .op').forEach((b,i)=>b.classList.toggle('sel',i===pausaSel))}
function pausar(on){pausado=!!on&&!!L;$('pausa').classList.toggle('on',pausado);teclas.clear();toques={golpe:null,esquiva:false,pulo:false};pausaSel=0;marcarPausa();tAnt=performance.now()}
// sair no meio: volta ao saguão sem resultado (não grava vitória, derrota nem pontos)
function escolherPausa(i){if(i===0)pausar(false);else if(i===1)alternarMusica();else if(i>=2&&i<=4){OPC.alternar(['calmo','curto','perto'][i-2]);rotuloEfeitos()}else if(L&&L.rede){pausar(false);sairOnline()}else{AG.limpar();EF.limpar();voltar()}}
document.querySelectorAll('#pausa .op').forEach(b=>{b.onclick=()=>escolherPausa(+b.dataset.p);b.onmouseenter=()=>{pausaSel=+b.dataset.p;marcarPausa()}});rotuloMusica();rotuloEfeitos();
addEventListener('blur',()=>{if(L&&!L.rede&&!L.fim&&vis&&vis.inicio<=0&&!pausado)pausar(true)});

function entradas(){let mx=0,my=0;const t=teclas;
  if(t.has('a')||t.has('arrowleft'))mx-=1;if(t.has('d')||t.has('arrowright'))mx+=1;if(t.has('w')||t.has('arrowup'))my-=1;if(t.has('s')||t.has('arrowdown'))my+=1;
  if(!mx&&!my){mx=joy.x;my=joy.y}   // direcional de toque (celular)
  const e={mx,my,golpe:toques.golpe,esquiva:toques.esquiva,pulo:toques.pulo,troca:toques.troca,escolha:toques.escolha,cursor:toques.cursor,cancela:toques.cancela,para:toques.para,especial:toques.especial};toques={golpe:null,esquiva:false,pulo:false};return e}

let _nq=0;function quadro(agora){if(!rodando)return;_raf=requestAnimationFrame(quadro);_ultQ=performance.now();if(++_nq%60===1&&L)ponto('luta '+arenaSel+' '+Math.floor(L.t/10)*10+'s'+(VW<1000?' em pe':' deitado'));
  try{quadroCorpo(agora);_falhas=0}catch(e){falhou(e)}}
// v187: um erro no desenho não para mais a luta: solta a memória dos desenhos guardados e tenta de novo; se não voltar em uns 2 s, fecha a luta e volta ao menu
let _raf=0,_ultQ=0,_falhas=0;function falhou(e){if(!L)return;if(++_falhas===1){console.error('quadro',e);nota('luta: '+(e&&e.message||e)+' '+String(e&&e.stack||'').split('\n').slice(0,2).join(' ').replace(/https?:\/\/[^/]+\//g,''));try{esvazia()}catch(_){}}
  if(_falhas>120){_falhas=0;socorro()}}
function socorro(){const R=L&&L.rede;try{if(R){R.morto=true;clearInterval(R.vivoT);clearInterval(R.envT);try{R.canal.fechar()}catch(e){}if(R.net)R.net.cancelar()}CEN.fecharCena();pausar(false)}catch(e){}L=null;rodando=false;try{T.abrir(R?'online':'casa')}catch(e){location.reload()}}
// v187: o navegador às vezes para de pedir quadros (volta de outro aplicativo): religa
let _semQ=0;setInterval(()=>{const g=performance.now();if(!rodando||document.hidden||window.__lento===0||g-_ultQ<1500){_semQ=0;return}if(++_semQ<2)return;nota('tela parada '+Math.round((g-_ultQ)/1000)+'s');cancelAnimationFrame(_raf);quadro(g)},700);
$('cv').addEventListener('contextlost',()=>{nota('desenho perdido');esvazia()});
function quadroCorpo(agora){ajustar();
  if(vis&&!(vis.inicio>0))resVigia((agora-tAnt)/1000);let dt=Math.min(.1,(agora-tAnt)/1000)*(window.__lento??1);tAnt=agora;   /* v148: window.__lento (teste) — 0 congela tudo, .25 câmera lenta */
  if(pausado&&!L.rede){desenharTudo(0);return}
  if(L.rede&&L.rede.vigiar())return;
  if(L.rede&&L.rede.espera){const a=$('aviso');a.style.opacity=1;a.style.color='#fff';a.textContent='WAITING FOR OPPONENT';camera(dt);desenharTudo(dt);return}
  if(vis.inicio>0&&vis.aq>0){vis.aq--;camera(0);desenharTudo(0);return}   // v174: os primeiros quadros só pintam (é quando o aparelho engasga); a abertura começa depois deles
  if(vis.inicio>0){vis.inicio-=dt;contagem();camera(dt);desenharTudo(dt);return}
  if(!L.rede&&escolhaAberta()){L.ev.length=0;escolhaParada();tratarEventos();desenharTudo(0);atualizarHud();return}   // 13/12: a escolha emite 'entra' aqui fora do passo; sem tratar, o sprite do nocauteado ficava na tela   // 13/12: escolher quem entra pausa a luta (só fora do online)
  if(L.rede)L.rede.papel==='host'?redeHost(dt):redeGuest(dt);else{
  acum+=dt*slowK();while(acum>=PASSO){const e=L.hitstop>0&&!L.fim?{}:entradas();guardaAnt();L.passo(PASSO,e);if(!L.fim)for(const f of L.f)f.tCampo=(f.tCampo||0)+PASSO;if(L.modo==='treino')for(const f of L.times[1])f.hp=f.st.hp;tratarEventos();camera(PASSO);acum-=PASSO}}
  if(L.modo==='treino'){const d=L.times[0].reduce((a,f)=>a+f.danoFeito,0),tt=Math.max(1,L.t);$('arRegra').textContent=`DAMAGE ${d} · ${Math.round(d/tt)} PER SEC · ESC TO LEAVE`}
  if(L.fim){if(!vis.fimT)marcaFim('fim da luta '+(L.fim.venc===0?'ganhou':'perdeu'));else if(vis.fimT<2&&vis.fimT+dt>=2)marcaFim('comemoracao');vis.fimT+=dt;if(vis.fimT>.8)for(const f of L.f)if(f.feixe&&f.hp>0){f.feixe=null;f.pose='Idle';f.poseT=0}   /* v174: a luta acabou: o jato que ainda saía da boca se apaga antes da comemoração */if(vis.fimT>3.9&&!vis.mostrouFim){vis.mostrouFim=true;fecharLuta();if(!L)return}}
  desenharTudo(dt);atualizarHud();if(L&&L.previa)quadroPrevia(dt)}
function contagem(){telaVS();$('aviso').style.opacity=0}   // v162: sem a faixa FIGHT! (pedido antigo dele: nada de letreiro); as entradas abrem a luta

// ---------- eventos do motor -> efeitos ----------
function tratarEventos(){const erg=VO.ergue(L)||[];for(const e of L.ev)if(e.tipo==='acerto'&&e.alvo&&e.alvo._pl>.2){erg.push([e,'y',e.y]);e.y-=e.alvo._pl}   // v190: a pancada sai na altura de quem está voando (e.y volta depois: o online usa o valor do motor)
  try{eventos()}finally{VO.volta(erg)}}
function eventos(){for(const e of L.ev){try{AR.evento(e);LZ.evento(e);IMP.evento(e,L);PA.evento(e,L)}catch(err){console.warn('AR',err)}try{const gx=e.g||(e.p&&e.p.g);if(!(gx&&PX.cobre(gx)))EF.evento(e,L)}catch(err){console.warn('EF',err)}PX.evento(e,L);try{AN.evento(e,L)}catch(err){console.warn('AN',err)}switch(e.tipo){
  case 'acerto':{const forte=e.forte||e.dano>=e.alvo.st.hp*.12,niv=(e.crit||e.pesado||e.alvo.hp<=0)?2:e.ef>1?(e.dano>=e.alvo.st.hp*.06?2:1):forte?1:0;   // v148: nível do impacto (o mesmo do anime.js)
    if(!e.g||!autoral(e.g.nome)||PX.cobre(e.g)){}
    else if(e.pid!=null&&e.f&&!semAnim.has(e.pid))AG.impacto(e.g.nome,opL(e.f,e.alvo,{id:e.pid}));
    // 13/12: golpe de contato não toca mais o desenho inteiro em cima do alvo (estrela grande); o golpe aparece no próprio sprite e no empurrão
    {const pes=!!e.pesado||(e.pesado==null&&e.dano>=e.alvo.st.hp*.15),cr=!!e.crit,se=e.ef>1;   // tamanho do número: normal < golpe forte < super eficaz < pesado < crítico
     const tam=cr?80:niv===2?72:niv===1?52:34,cor=cr?'#FFA21E':e.alvo.lado===0?'#FF6A8A':'#FFD98A';
     const chS=e.g&&!e.evento?e.g.nome:'',som1=chS&&vis.nums.find(o=>o.soma===chS&&o.alvo===e.alvo&&o.t<(o.d||.8)*.8);
     if(som1){som1.txt+=e.dano;som1.t=Math.min(som1.t,.06);som1._w=null;som1._s0=som1._s;if(cr){som1.cor=cor;som1.tam=Math.max(som1.tam,tam);som1.treme=true}}else{
     for(const o of vis.nums)if(!o.peq&&typeof o.txt==='number'&&Math.abs(o.x-e.x)<110&&Math.abs(o.y-(e.y-30))<90&&o.t<(o.d||.8)*.7)o.t=(o.d||.8)*.7;   // número anterior no mesmo ponto já some: nunca um por cima do outro
     vis.nums.push({x:e.x+(e.alvo&&e.f&&e.alvo.x<e.f.x?-1:1)*((e.alvo&&e.alvo._hS||80)*.52+8),y:e.alvo?e.alvo.y-(e.alvo.z||0)-(e.alvo._hS||80)*.86:e.y-30,t:0,txt:e.dano,cor,tam,d:cr||pes?1.25:1,brilho:cr||pes,treme:cr,soma:chS,alvo:e.alvo,
       tag:e.ef>0&&e.ef!==1?{txt:'x'+(+e.ef.toFixed(2)),cor:e.ef>1?'#FFC83D':'#8A94A6'}:null})}
     if(e.alvo&&(e.lava||e.aperto))e.alvo._dot={c:e.lava?'LAVA':'SQUEEZE',cor:e.lava?'#FF8A1E':'#FFC83D',t:L.t};
     if(e.alvo&&!e.evento){const u=e.alvo._fat;e.alvo._fat=u&&u.g===chS&&u.por===e.f&&L.t-u.t<1.5?{...u,d:u.d+e.dano,t:L.t}:{g:chS,tp:e.g&&e.g.t,por:e.f,d:e.dano,t:L.t}}
     if(niv===2)camPunch(cr&&pes?.2:.15,.12);else if(niv===1)camPunch(.08,.08);
     }
    const chEf=e.g?e.g.nome:'',repete=!e.evento&&e.alvo._efG===chEf&&L.t-e.alvo._efT<.7;if(!e.evento){e.alvo._efT=L.t;e.alvo._efG=chEf}   // feixe acerta várias vezes: o aviso de efetividade sai uma vez só
    if(repete){}else if(e.ef>1)vis.nums.push({x:e.x,y:e.y-70,t:0,txt:'SUPER EFFECTIVE',cor:'#FFC83D',peq:1});else if(e.ef<1&&e.ef>0)vis.nums.push({x:e.x,y:e.y-70,t:0,txt:'NOT VERY EFFECTIVE',cor:'#8A94A6',peq:1});
    if(e.crit)vis.nums.push({x:e.x,y:e.y-96,t:0,txt:'CRITICAL',cor:'#FF8A6E',peq:1});
    if(!e.evento&&e.alvo){const k=niv+1,fa=e.f||null,a=fa?Math.atan2(e.alvo.y-fa.y,e.alvo.x-fa.x):(e.alvo.lado===0?Math.PI:0);   /* v134 */
      if(!repete||!e.alvo._imp)e.alvo._imp={t:0,d:.14+.06*k,a,k};
      if(fa&&e.g&&(e.g.forma==='melee'||e.g.forma==='furia')){const gap=Math.hypot(e.alvo.x-fa.x,e.alvo.y-fa.y)-fa.raio-e.alvo.raio-6;if(gap>4)fa._lunge={dx:Math.cos(a)*gap,dy:Math.sin(a)*gap,t:0,d:.2}}}
    vis.tremor=Math.max(vis.tremor,[.1,.3,.55][niv]);
    if(e.f&&!e.evento){let n=e.combo;if(n==null){const cb=e.f._combo||(e.f._combo={n:0,t:-9,a:null});cb.n=(cb.a===e.alvo&&L.t-cb.t<2)?cb.n+1:1;cb.t=L.t;cb.a=e.alvo;n=cb.n}   // combo do motor; sem ele, calcula aqui
      vis.combo[e.f.lado]=n>=3?{n,t:0,f:e.f,alvo:e.alvo}:null;vis.combo[e.alvo.lado]=null}   // levar golpe quebra o combo de quem levou
    break}
  case 'comboChk':break;
  case 'imune':vis.nums.push({x:e.f.x,y:e.f.y-e.f.raio*2,t:0,txt:'NO EFFECT',cor:'#8A94A6',peq:1});break;
  case 'arranca':e.f._arr=L.t;TR.poeira(e.f.x,e.f.y,e.f.raio*.7,2,.7);break;   // v186: arrancada curta com um pulinho e poeira
  case 'esquiva':TR.poeira(e.f.x,e.f.y,e.f.raio,5,1.1);break;   /* v148: o PERFECT DODGE sai no 'desviou' (a esquiva só conta se evitou um golpe de verdade) */
  case 'pesado':if(!e.f._pz||L.t-e.f._pz>1){e.f._pz=L.t;vis.nums.push({x:e.f.x,y:e.f.y-e.f.raio*2.4,t:0,txt:'TOO HEAVY TO JUMP',cor:'#D0D0D0',peq:1})}break;
  case 'mega':{const f=e.f;f._mega={t:0,d:MEGA_D,trocou:false};vis.mega={f,t:0,nome:(e.nome||f.nome),hab:e.hab||null,seed:Math.random()*99};som('anim/se/PRSFX- Thunder.wav',.4);setTimeout(()=>som('anim/se/PRSFX- Cosmic Power.wav',.45),450);break}   // v155: transformação de 2,5 s (escurece, raio, esfera, clarão, faixa)
  case 'assume':montarHud();if(e.lado===0){vis.nums.push({x:e.f.x,y:e.f.y-e.f.raio*3,t:0,d:1.8,txt:'NOW YOU ARE '+e.f.nome.toUpperCase(),cor:'#5BE3FF',tam:30});som('anim/se/PRSFX- Light Screen.wav',.3,1.2)}break;
  case 'alvo':if(e.f===L.f[0])vis.nums.push({x:e.alvo.x,y:e.alvo.y-e.alvo.raio*2.8,t:0,d:.8,txt:'TARGET',cor:'#FFD23F',peq:1});break;
  case 'gmax':{const f=e.f;vis.tremor=Math.max(vis.tremor,.5);camPunch(.12,.3);som('anim/se/PRSFX- Cosmic Power.wav',.5);setTimeout(()=>som('anim/se/PRSFX- Earthquake1.wav',.45),650);vis.nums.push({x:f.x,y:f.y-f.raio*3,t:-1,d:1.6,txt:'GIGANTAMAX',cor:'#FF5A78',tam:34});montarHud();break}
  case 'gmaxFim':som('anim/se/PRSFX- Shell Smash1.wav',.35);montarHud();break;
  case 'tera':{const f=e.f;if(!f)break;f._teraT=L.t;som('anim/se/PRSFX- Shell Smash1.wav',.45);setTimeout(()=>som('anim/se/PRSFX- Power Gem1.wav',.5),900);vis.nums.push({x:f.x,y:f.y-f.raio*3,t:-1,d:1.6,txt:'TERA '+f.tera,cor:COR_TIPO[f.tera]||'#fff',tam:30});break}
  case 'rebate':if(e.alvo)e.alvo._fat={g:e.k==='P'?'Counter':'Mirror Coat',tp:e.k==='P'?'FIGHTING':'PSYCHIC',por:e.f,d:0,t:L.t};som('anim/se/PRSFX- Power Gem1.wav',.45);vis.tremor=Math.max(vis.tremor,.4);vis.nums.push({x:e.f.x,y:e.f.y-e.f.raio*2.6,t:0,txt:e.k==='P'?'COUNTER!':'MIRROR COAT!',cor:e.k==='P'?'#FF8A5C':'#FF9BE0',peq:1});break;
  case 'transforma':som('anim/se/PRSFX- Cosmic Power.wav',.35);if(e.f){const o=L.times[1-e.f.lado].find(x=>x.dex===e.f.transf);if(o&&!o.forma&&sprTimes[o.lado][o.idx])sprForma[e.f.transf]=sprTimes[o.lado][o.idx];e.f._tinta={t:.5,d:.5,r:255,g:200,b:255,a:.95}}break;
  case 'energiaCheia':{if(e.lado!==0)break;const d=L.f[0];if(d)vis.nums.push({x:L.f[0].x,y:L.f[0].y-L.f[0].raio*2.4,t:0,txt:rotEsp(0)+' READY',cor:'#FFD23F',peq:1});break}
  case 'hab':vis.nums.push({x:e.f.x,y:e.f.y-e.f.raio*2.5,t:0,d:.9,txt:nomeHabL(e.k),cor:e.f.lado===0?'#8FE3FF':'#FF9DB5',peq:1});break;   // 13/12 habilidade agiu
  case 'clima':{const f0=L.f[0];vis.nums.push({x:f0?f0.x:0,y:f0?f0.y-f0.raio*3.2:0,t:0,d:1.4,txt:e.c?CLIMA_TXT[e.c]:'THE WEATHER CLEARED',cor:{chuva:'#7FB8FF',sol:'#FFC24A',areia:'#E0B878',granizo:'#D8F0FF'}[e.c]||'#D0D0D0'});break}
  case 'item':vis.nums.push({x:e.f.x,y:e.f.y-e.f.raio*2.2,t:0,txt:e.nome,cor:'#C8FF2E',peq:1});break;
  case 'desviou':if(!e.f._dvAv||L.t-e.f._dvAv>.5){e.f._dvAv=L.t;vis.nums.push({x:e.f.x,y:e.f.y-e.f.raio*2,t:0,txt:e.bloq?'BLOCKED!':'DODGED!',cor:e.bloq?'#7CFFB2':'#FFFFFF',tam:44,d:1})}break;
  case 'corte':break;
  case 'pilar':TR.racha(e.x,e.y+4,e.r*2.4);TR.placas(e.x,e.y+4,e.r*1.7,5,.8);TR.lascas(e.x,e.y,7,1);TR.poeira(e.x,e.y,e.r*1.5,6,1.3);vis.tremor=Math.max(vis.tremor,.3);som('anim/se/PRSFX- Rock Blast.wav',.35);break;
  case 'prende':vis.nums.push({x:e.alvo.x,y:e.alvo.y-e.alvo.raio*2.4,t:0,txt:'WRAPPED!',cor:'#FFC83D',peq:1});if(e.alvo.lado===0)vis.nums.push({x:e.alvo.x,y:e.alvo.y-e.alvo.raio*2.4-26,t:-.3,txt:'MASH 1-4 TO BREAK FREE!',cor:'#C8FF2E',peq:1});som('anim/se/PRSFX- Rock Climb.wav',.4);break;
  case 'forca':e.f._sacode=.12;break;
  case 'solta':{const pr=e.por||null;if(pr&&(pr.tipos.includes('ROCK')||pr.tipos.includes('STEEL')))TR.lascas(e.f.x,e.f.y,4,.5,20);TR.poeira(e.f.x,e.f.y,40,3,.9);break}
  case 'saltoGolpe':som(e.chute?'anim/se/PRSFX- Hi Jump Kick1.wav':'anim/se/PRSFX- Body Slam1.wav',.35);break;
  case 'pousou':{const f=e.f;if(f&&!f.sub)amassa(f,f.mob==='pesado'?9:6,f.mob==='pesado'?.26:.17);if(f&&!f.sub&&!TR.proibido(f.x,f.y)){CNT.pouso++;const pes=f.mob==='pesado';TR.poeira(f.x,f.y,f.raio*(pes?1.1:.8),pes?12:8,1.1);TR.lascas(f.x,f.y,pes?4:2,pes?.8:.5);if(pes)vis.tremor=Math.max(vis.tremor,.45)}break}
  case 'barrigada':vis.tremor=.9;e.f._pousaT=L.t;e.f._pousaX=e.x;e.f._pousaY=e.y;TR.buraco(e.x,e.y+6,e.R*.5,undefined,.6);TR.racha(e.x,e.y+6,e.R*1.35);TR.placas(e.x,e.y+6,e.R*.95,8,1.15);TR.lascas(e.x,e.y,10,1.2);TR.poeira(e.x+e.R*.3,e.y+10,e.R*1.1,9,1.5);som('anim/se/PRSFX- Heavy Slam2.wav',.55);vis.nums.push({x:e.x,y:e.y-120,t:0,txt:'SLAM!',cor:'#FFFFFF'});break;
  case 'sombraSome':fumaca(e.x,e.y,e.f.raio,'#2A1640');som('anim/se/PRSFX- Phantom Force2.wav',.5);break;   /* v116 golpes com movimento próprio */
  case 'sombraVolta':fumaca(e.x,e.y,e.f.raio,'#3A1F5C');som('anim/se/PRSFX- Shadow Force2.wav',.45);break;
  case 'rolaComeca':TR.poeira(e.x,e.y,e.f.raio*1.2,8,1.2);if(!TR.proibido(e.x,e.y))TR.lascas(e.x,e.y,3,.7);(vis.ventos||(vis.ventos=[])).push({x:e.x,y:e.y,t:0,r:e.f.raio});e.f._bolaHop=.32;e.f._bolaPx=e.f.x;e.f._bolaPy=e.f.y;som('anim/se/PRSFX- Rollout1.wav',.45);break;
  case 'rolaBate':{const f=e.f,rocha=!!(f.cava&&f.cava.g&&f.cava.g.nome==='Rollout');f._bolaHop=.32;   // v117: parede, pedra quebrada ou o rival (cada batida mais forte)
    if(e.n){vis.tremor=Math.max(vis.tremor,.3+.1*e.n);TR.poeira(e.x,e.y,f.raio*1.3,9,1.4);if(rocha)TR.lascas(e.x,e.y,5+e.n,1.1,10);(vis.ventos||(vis.ventos=[])).push({x:e.x,y:e.y,t:0,r:f.raio*1.1,forte:1,cor:e.n>=3?'#FFE9A8':undefined});camPunch(.04+.02*e.n,.1);som('anim/se/PRSFX- Rollout2.wav',.5)}
    else if(e.pedra){vis.tremor=Math.max(vis.tremor,.35);TR.poeira(e.x,e.y,f.raio*1.2,8,1.3);TR.lascas(e.x,e.y,8,1.2,8);som('anim/se/PRSFX- Rock Smash.wav',.4)}
    else{vis.tremor=Math.max(vis.tremor,.15);TR.poeira(e.x,e.y,f.raio,5,1);if(rocha)TR.lascas(e.x,e.y,3,.8)}break}
  case 'rolaFim':TR.poeira(e.x,e.y,e.f.raio*1.1,7,1.1);if(!TR.proibido(e.x,e.y)&&e.f.tipos&&(e.f.tipos.includes('ROCK')||e.f.tipos.includes('GROUND')))TR.lascas(e.x,e.y,3,.6);break;
  case 'furiaInveste':if(e.n===1)som(`anim/se/PRSFX- ${e.f.golpes.some(g=>g.nome==='Thrash')&&!e.f.golpes.some(g=>g.nome==='Outrage')?'Thrash2':'Outrage1'}.wav`,.5);TR.poeira(e.f.x,e.f.y,30,4,.9);break;
  case 'chuteAcerta':vis.tremor=Math.max(vis.tremor,.45);(vis.ventos||(vis.ventos=[])).push({x:e.x,y:e.y,t:0,r:30,forte:1});som('anim/se/PRSFX- Hi Jump Kick2.wav',.55);break;
  case 'chuteFalha':if(e.v>0)e.f._dot={c:'CRASHED',cor:'#FFB0A0',t:L.t};vis.tremor=Math.max(vis.tremor,.35);TR.poeira(e.x,e.y,50,8,1.3);TR.lascas(e.x,e.y,5,.8);vis.nums.push({x:e.f.x,y:e.f.y-e.f.raio*2.4,t:0,d:1.1,txt:'KEPT GOING AND CRASHED',cor:'#FFB0A0',peq:1});som('anim/se/PRSFX- Jump Kick2.wav',.45);break;
  case 'vortice':som(`anim/se/PRSFX- ${e.t==='FIRE'?'Fire Spin':'Whirlpool'}.wav`,.45);break;
  case 'vooSobe':TR.poeira(e.x,e.y,e.f.raio*1.3,10,1.3);TR.lascas(e.x,e.y,3,.6);vis.tremor=Math.max(vis.tremor,.15);(vis.ventos||(vis.ventos=[])).push({x:e.x,y:e.y,t:0,r:e.f.raio});som('anim/se/PRSFX- Fly2.wav',.5);break;   // 13/12 Fly: rajada no chão ao decolar
  case 'vooMira':som('anim/se/PRSFX- Aerial Ace.wav',.3,1.3);break;
  case 'vooCai':som('anim/se/PRSFX- Brutal Swing2.wav',.45);break;
  case 'vooPousa':vis.tremor=Math.max(vis.tremor,.65);e.f._pousaT=L.t;e.f._pousaX=e.x;e.f._pousaY=e.y;if(!TR.proibido(e.x,e.y)){TR.racha(e.x,e.y+2,e.f.raio*2.2);TR.placas(e.x,e.y+2,e.f.raio*1.8,6,1.1);TR.lascas(e.x,e.y,9,1.2,8)}TR.poeira(e.x,e.y,e.f.raio*2.2,14,1.7);(vis.ventos||(vis.ventos=[])).push({x:e.x,y:e.y,t:0,r:e.f.raio*1.4,forte:1});som('anim/se/PRSFX- Flying Press2.wav',.55);break;
  case 'cavaEntra':if(e.agua){respingo(e.x,e.y,e.f.raio,1);som('anim/se/PRSFX- Dive2.wav',.5);break}(vis.ultRastro||(vis.ultRastro={}))[e.f.lado]={x:e.x,y:e.y};TR.buraco(e.x,e.y+2,e.f.raio*.9);TR.placas(e.x,e.y+2,e.f.raio*1.5,5,.7);TR.lascas(e.x,e.y,5,.7);TR.poeira(e.x,e.y,50,5,1.2);vis.tremor=Math.max(vis.tremor,.2);som('anim/se/PRSFX- Dig2.wav',.45);break;
  case 'rastro':{const U=vis.ultRastro||(vis.ultRastro={}),q=U[e.f.lado];if(q)TR.sulco(q.x,q.y,e.x,e.y,e.f.raio*.42);U[e.f.lado]={x:e.x,y:e.y};if(Math.random()<.5)TR.lascas(e.x,e.y,1,.45);if(Math.random()<.35)TR.poeira(e.x,e.y,26,1,.9);break}
  case 'entraToca':TR.buraco(e.x,e.y+2,e.f.raio*.9);TR.lascas(e.x,e.y,6,1,8);TR.poeira(e.x,e.y,50,8,1.3);som('anim/se/PRSFX- Dig2.wav',.4);break;   // v94: tipo Terra entra no chão
  case 'cavaSai':if(e.agua){vis.tremor=.5;e.f._saiT=L.t;respingo(e.x,e.y,e.f.raio,2.2);som('anim/se/PRSFX- Dive3.wav',.55);break}vis.tremor=e.toca?.3:.7;e.f._saiT=L.t;{const U=vis.ultRastro;if(U&&U[e.f.lado])TR.sulco(U[e.f.lado].x,U[e.f.lado].y,e.x,e.y,e.f.raio*.42);if(U)delete U[e.f.lado]}TR.buraco(e.x,e.y+2,e.f.raio*1.05);TR.racha(e.x,e.y+2,e.f.raio*2.8);TR.placas(e.x,e.y+2,e.f.raio*2.1,8,1.35);TR.lascas(e.x,e.y,12,1.3,10);TR.poeira(e.x,e.y,90,12,1.8);som('anim/se/PRSFX- Earthquake1.wav',.45);break;
  case 'proj':{const p=e.p;if(MOD.tem(p.g))break;if(PX.cobre(p.g)){AG.soSom(p.g.nome);break}if(EF.estiloStatus(p.g.nome)){semAnim.add(p.id);AG.soSom(p.g.nome)}else if(!autoral(p.g.nome))semAnim.add(p.id);else if(!AG.tocar(p.g.nome,{...opL(p.dono,L.outro(p.dono)),id:p.id,proj:()=>({x:p.x,y:p.y,vivo:!p.morto&&L.proj.includes(p)})}))semAnim.add(p.id);else if(!(AG.info(p.g.nome)||{}).viagem)projSimples.add(p.id);break}
  case 'onda':vis.tremor=.35;break;
  case 'area':vis.tremor=Math.max(vis.tremor,e.g&&e.g.t==='ROCK'?.4:.2);break;
  case 'cone':break;
  case 'raio':{const al=L.outro(e.f),h=SP(al).meta.Idle.ay*S;if(autoral(e.g.nome)&&!PX.cobre(e.g)&&!MOD.tem(e.g))AG.tocar(e.g.nome,{u:pontoL(e.f),t:()=>({x:e.x1,y:e.y1+h*.5,h})});break}
  case 'buff':if(e.b.nome!=='CC')vis.quadro={f:e.f,b:e.b,t:0,g:e.g};if(e.ch)statTxt(e.f,e.ch);break;
  case 'golpe':{const a=animGolpe(e);if(e.f&&e.g&&(e.g.cat!=='P'||e.g.forma==='pilares'))CO.conjura(e.f,COR_TIPO[e.g.t]||'#fff');if(e.g&&(e.g.pw>=120||e.f&&e.f.gmax&&e.g.cat!=='S')&&!koAtivo())vis.golpeBig={txt:GG.nomeMax(e.f,e.g).toUpperCase(),cor:(COR_TIPO[e.g.t]||'#C8FF2E'),lado:e.f.lado,t:0,d:.9};   /* v148: golpe muito forte anuncia o nome grande */if(e.g.forma==='feixe')e.f._feixeSimples=!a;
    if(a)for(const x of L.ev)if(x!==e&&x.f===e.f&&x.g===e.g&&(x.tipo==='onda'||x.tipo==='cone'||x.tipo==='buff'))x.anim=1}
    if(e.g.forma!=='si'){const forteG=e.g.cat!=='S'&&(e.g.pw||0)>=80;
      if(forteG&&L.t-vis.golpeT[e.f.lado]>.5){vis.golpeT[e.f.lado]=L.t;camPunch(e.g.pw>=120?.1:.06,.12)}
      }
    // v177 (pedido dele: "não sei nem qual golpe derrotou o oponente"): etiqueta com o nome do golpe, na cor do tipo, que acompanha quem atacou por 1,7 s; uma só por Pokémon
    vis.placa[e.f.lado]={txt:GG.nomeMax(e.f,e.g).toUpperCase(),ct:COR_TIPO[e.g.t]||'#fff',t:0,d:Math.max(1.8,(e.g.dur||0)+1),f:e.f,g:e.g};if(!L.dupla)break;   // v186 (vídeo ZSt8fYXCa): um lugar fixo de cada lado, em vez da etiqueta que andava e cobria a luta
    for(const o of vis.nums)if(o.gp&&o.seg===e.f)o.t=99;
    vis.nums.push({x:e.f.x,y:e.f.y-e.f.raio*2.6,t:0,d:1.7,txt:GG.nomeMax(e.f,e.g).toUpperCase(),cor:'#fff',peq:1,caixa:e.f.lado,disc:1,gp:1,seg:e.f,ct:COR_TIPO[e.g.t]||'#fff'});break;   // pedido 11/12: nome do golpe bem discreto (sem faixa grande)
  case 'estoura':break;
  case 'pedraRacha':{const p=pedraEm(e);if(p)CN.racha(p,figura)}vis.fx.push({k:'quebra',x:e.x,y:e.y,r:e.r*.6,t:0,d:.6});vis.tremor=.15;break;
  case 'pedraQuebra':{const p=pedraEm(e);if(p)CN.quebra(p,figura)}vis.fx.push({k:'quebra',x:e.x,y:e.y,r:e.r,t:0,d:.9});TR.lascas(e.x,e.y,e.alto?14:7,1.1,e.alto?50:12);TR.poeira(e.x,e.y,e.r*1.6,8,1.6);vis.tremor=e.alto?.45:.25;break;
  case 'evento':vis.banner={txt:e.nome,t:0};break;
  case 'teleporte':{const f=e.f;for(const [x,y] of [[e.x0,e.y0],[e.x,e.y]])vis.fx.push({k:'choque',x,y:y-f.raio*.6,ta:'PSYCHIC',tb:'PSYCHIC',forte:false,t:0,d:.35,seed:Math.random()*1e4});
    const R=f._rastro||(f._rastro=[]);R.length=0;R.push({x:e.x0,y:e.y0-f.z,t:L.t-.02},{x:(e.x0*2+e.x)/3,y:(e.y0*2+e.y)/3-f.z,t:L.t-.01},{x:(e.x0+e.x*2)/3,y:(e.y0+e.y*2)/3-f.z,t:L.t});som('anim/se/PRSFX- Psycho Cut.wav',.35,1.5);break}   /* v128 teleporte */
  case 'fase':fumaca(e.x,e.y,e.f.raio,'#2A1640');som('anim/se/PRSFX- Phantom Force2.wav',.4,1.2);if(!e.f.lado)vis.nums.push({x:e.x,y:e.y-60,t:0,txt:'PHASE!',cor:'#C9A8FF',peq:1});break;
  case 'faseSai':fumaca(e.x,e.y,e.f.raio*.7,'#2A1640');break;
  case 'mergulha':case 'emerge':vis.fx.push({k:'choque',x:e.x,y:e.y-6,ta:'WATER',tb:'WATER',forte:false,t:0,d:.4,seed:Math.random()*1e4});som('anim/se/PRSFX- Muddy Water.wav',.3);if(e.tipo==='mergulha')vis.nums.push({x:e.x,y:e.y-60,t:0,txt:'DIVE!',cor:'#7FD6FF',peq:1});break;
  case 'solo':{const T={derrete:['MELTED','#FFB070','PRSFX- Bubble.wav'],seca:['EVAPORATED','#FFD0A0','PRSFX- Bubble.wav'],congela:['FROZEN!','#BFEFFF','PRSFX- Ice Shard.wav'],choque:['SHOCK!','#FFE14A','PRSFX- Spark1.wav']}[e.ev];
    if(e.ev==='nasce'){if(L.ev.some(x=>MOD.tem(x.g)))break;const t=e.k==='gelo'?'ICE':'WATER';vis.fx.push({k:'choque',x:e.x,y:e.y,ta:t,tb:t,forte:false,t:0,d:.3,seed:Math.random()*1e4})}
    else if(T){vis.nums.push({x:e.x,y:e.y-34,t:0,txt:T[0],cor:T[1],peq:1});som('anim/se/'+T[2],.3);if(e.ev==='choque')vis.fx.push({k:'choque',x:e.x,y:e.y,ta:'ELECTRIC',tb:'ELECTRIC',forte:true,t:0,d:.45,seed:Math.random()*1e4})}break}
  case 'entulho':TR.lascas(e.x,e.y,6,.9);TR.poeira(e.x,e.y,e.r*1.4,5,1.1);som('anim/se/PRSFX- Rock Blast.wav',.22);break;
  case 'pedraQuebra':TR.lascas(e.x,e.y,7,1);TR.poeira(e.x,e.y,30,5,1.2);break;
  case 'zonaAviso':if(!e.f._za||L.t-e.f._za>1){e.f._za=L.t;vis.nums.push({x:e.f.x,y:e.f.y-e.f.raio*2.4,t:0,txt:e.txt,cor:e.cor||'#D0D0D0',peq:1})}break;
  case 'afunda':{const lv=e.fl==='lava';vis.fx.push({k:'choque',x:e.x,y:e.y-6,ta:lv?'FIRE':'WATER',tb:lv?'FIRE':'WATER',forte:false,t:0,d:.45,seed:Math.random()*1e4});som(lv?'anim/se/PRSFX- Bubble.wav':'anim/se/PRSFX- Muddy Water.wav',.35);vis.nums.push({x:e.x,y:e.y-60,t:0,txt:lv?'SINKING!':'SPLASH!',cor:lv?'#FF8A1E':'#7FD6FF',peq:1});break}
  case 'lavaCai':vis.fx.push({k:'quebra',x:e.x,y:e.y,r:e.R,t:0,d:.8});TR.racha(e.x,e.y,e.R*1.4);TR.poeira(e.x,e.y,e.R,5,1.4);vis.fx.push({k:'choque',x:e.x,y:e.y-10,ta:'FIRE',tb:'FIRE',forte:true,t:0,d:.7,seed:Math.random()*1e4});vis.tremor=.45;som('anim/se/PRSFX- Heat Crash.wav',.5);break;
  case 'mapaFx':try{const q=()=>({x:e.x,y:e.y,h:0});AG.tocar(e.anim,{u:()=>({x:e.x,y:e.y-260,h:0}),t:q,centro:q})}catch(err){}TR.poeira(e.x,e.y,50,5,1.2);vis.tremor=Math.max(vis.tremor||0,.2);break;
  case 'pedraCai':vis.fx.push({k:'quebra',x:e.x,y:e.y,r:e.R,t:0,d:.8});vis.tremor=.4;TR.racha(e.x,e.y,e.R*1.6);TR.placas(e.x,e.y,e.R*1.2,6,1);TR.lascas(e.x,e.y,9,1.1);TR.poeira(e.x,e.y,e.R,7,1.5);break;
  case 'hesita':vis.nums.push({x:e.f.x,y:e.f.y-e.f.raio*2.2,t:0,txt:'FLINCHED',cor:'#FFD23F'});break;
  case 'confuso':vis.nums.push({x:e.f.x,y:e.f.y-e.f.raio*2.2,t:0,txt:'CONFUSED',cor:'#E070C0'});break;
  case 'confAuto':vis.nums.push({x:e.f.x,y:e.f.y-e.f.raio*2.2,t:0,txt:'HURT ITSELF',cor:'#E070C0',peq:1});break;
  case 'dreno':if(+e.v>0)vis.nums.push({x:e.f.x,y:e.f.y-e.f.raio*2.2,t:0,txt:'+'+Math.round(+e.v),cor:'#5FE08A',peq:1});break;
  case 'recuo':vis.nums.push({x:e.f.x,y:e.f.y-e.f.raio*2.2,t:0,txt:'RECOIL',cor:'#FF8A5C',peq:1});break;
  case 'stat':statTxt(e.f,e.ch);break;
  case 'cond':vis.nums.push({x:e.f.x,y:e.f.y-e.f.raio*2.2,t:0,txt:{slp:'ASLEEP',par:'PARALYZED',psn:'POISONED',brn:'BURNED',frz:'FROZEN'}[e.c],cor:{slp:'#9AA4C8',par:'#F8D030',psn:'#C060E0',brn:'#F08030',frz:'#98D8D8'}[e.c]||'#C060E0'});break;   // 13/12 v112: maior e na cor do estado (ele não via a paralisia)
  case 'pulo':if(e.f&&!e.voa)e.f._puT=L.t;break;   // v170
  case 'tombo':vis.tremor=Math.max(vis.tremor,.3);if(e.f)amassa(e.f,6,.2);break;
  case 'bateuPedra':vis.tremor=Math.max(vis.tremor,.4);break;
  case 'ko':{const o=e.por&&e.por!==e.f?e.por:L.outro(e.f),a=o?Math.atan2(e.f.y-o.y,e.f.x-o.x):0;e.f._ko={dx:Math.cos(a),dy:Math.sin(a)*.5,k:Math.hypot(e.f.kx||0,e.f.ky||0)>150?.3:1,caiu:false}}grito(e.f.dex);vis.tremor=.5;{const u=e.f._fat,q=e.f._dot;vis.ko={f:e.f,por:e.por,t:0,d:KO_D,g:q&&(!u||q.t>=u.t)?{nome:q.c,cor:q.cor}:u&&u.g?{nome:u.g,cor:COR_TIPO[u.tp]||'#fff',d:u.d||null}:null};vis.ultKo=vis.ko}vis.golpeBig=null;vis.combo=[null,null];camPunch(.16,.2);break;
  case 'choque':{const y=e.y-(e.corpo?0:30);vis.fx.push({k:'choque',x:e.x,y,ta:e.ga.t,tb:e.gb.t,forte:e.forte||e.luta,t:0,d:e.explode?1.1:e.forte?.8:.55,seed:Math.random()*1e4,grande:!!(e.explode||e.venceu!=null)});
    vis.tremor=Math.max(vis.tremor,e.explode||e.venceu!=null?.7:e.forte?.45:.25);if(e.forte){vis.vel=Math.max(vis.vel||0,.3);vis.velX=e.x;vis.velY=y}vis.flash=Math.max(vis.flash||0,e.explode||e.venceu!=null?.3:e.forte?.16:.07);vis.flashP={x:e.x,y};
    som('anim/se/'+(e.corpo?'PRSFX- Double Hit.wav':e.forte?'PRSFX- Heat Crash.wav':'Blow6.ogg'),e.forte?.75:.5,e.luta?.8:1);
    // v159 (pedido dele: "quem leva vitória?"): o texto diz o resultado do choque
    const NM=s=>String(s||'').toUpperCase();
    const txt=e.luta?'BEAM CLASH!':e.explode?'STALEMATE! BOTH HIT':e.venceu!=null?NM(e.gv)+' WINS THE CLASH!':e.res==='anula'?'CANCELLED OUT!':e.res==='passa'?NM(e.gv)+' BREAKS THROUGH!':e.res==='engole'?NM(e.gv)+' ABSORBS IT!':e.res==='corta'?NM(e.gv)+' CUTS THE BEAM!':'CLASH!';
    const ld=e.venceu!=null?e.venceu:e.lado;for(const o of vis.nums)if(o.clash)o.t=99;if(!e.luta&&e.venceu==null&&!e.explode){vis.nums.push({x:e.x,y:y-40,t:0,txt:'CLASH!',cor:'#FFC83D',tam:76,d:1.15,clash:1,treme:1});if(txt!=='CLASH!'&&txt!=='CANCELLED OUT!')vis.nums.push({x:e.x,y:y+12,t:0,txt,cor:ld===0?'#19D3FF':'#FF6E92',tam:30,d:1.15,clash:1})}
    else vis.nums.push({x:e.x,y:y-40,t:0,txt,cor:ld===0?'#19D3FF':ld===1?'#FF3D6E':'#FFC83D',tam:e.luta?64:44,d:1.2,clash:1});if(e.forte&&!e.luta)camPunch(.1,.16);
    if(e.luta)for(const o of vis.nums)if(o.gp)o.t=99;   // v178: na luta de jatos a etiqueta do golpe cobria o aviso
    if(e.luta&&(L.duelo[0].feixe||{}).luta)vis.nums.push({x:e.x,y:y-90,t:-.4,txt:TQ()?'TAP YOUR MOVES FAST TO PUSH!':'MASH 1-4 TO PUSH!',cor:'#C8FF2E',peq:1});break}
  case 'recolhe':if(SP(e.f))(vis.recolhe||(vis.recolhe=[])).push({sp:SP(e.f),dir:e.f.dir,x:e.f.x,y:e.f.y,lado:e.f.lado,raio:e.f.raio,t:0,d:.3});if(!(e.f.lado===0&&AR.tem(0))&&!AR.visivel(e.f.lado,VIS))vis.nums.push({x:e.f.x,y:e.f.y-e.f.raio*2.6,t:0,txt:e.f.nome.toUpperCase()+', COME BACK!',cor:'#fff',peq:1,caixa:e.f.lado});break;
  case 'entra':{const f=e.f;f.entrou=true;f._ent={t:0,d:.95};spr[f.lado]=sprTimes[f.lado][f.idx];montarHud();grito(f.dex);
    if(!(f.lado===0&&AR.tem(0))&&!AR.visivel(f.lado,VIS))vis.nums.push({x:f.x,y:f.y-f.raio*2.8,t:0,txt:(f.lado===0?'GO! ':'')+f.nome.toUpperCase()+'!',cor:f.lado===0?'#19D3FF':'#FF3D6E',peq:1});break}
  case 'trocaEspera':if(!vis._te||L.t-vis._te>.8){vis._te=L.t;vis.nums.push({x:e.f.x,y:e.f.y-e.f.raio*2.6,t:0,txt:`SWITCH READY IN ${Math.ceil(e.resta)}s`,cor:'#D0D0D0',peq:1})}break;
  case 'dot':{const T={psn:['POISON','#C060E0'],brn:['BURN','#F08030'],vortice:['VORTEX','#7FB8FF'],lava:['LAVA','#FF8A1E']}[e.c]||['DAMAGE OVER TIME','#D0D0D0'];e.f._dot={c:T[0],cor:T[1],t:L.t};break}
  case 'fim':break;
}}}
function marcaChao(x,y,g){if(g.t==='ICE'||g.t==='WATER')return;   // v130: gelo e água agora deixam marca de verdade (L.solo)
  const tipo=['ROCK','GROUND','FIGHTING','STEEL'].includes(g.t)?'cratera':g.t==='FIRE'?'queimado':g.t==='WATER'?'molhado':g.t==='ELECTRIC'?'chamuscado':g.t==='ICE'?'gelo':g.t==='POISON'?'veneno':'racha';
  if(vis.marcasChao.some(m=>Math.hypot(m.x-x,m.y-y)<40*1.5))return;vis.marcasChao.push({x,y,tipo,r:(g.pw>=80?26:18)*1.5,seed:Math.random()*1e4,t:0});if(vis.marcasChao.length>60)vis.marcasChao.shift()}

// ---------- desenho ----------
const fundoImg=new Image();fundoImg.src=PEDREIRA.fundo;fundoImg.onload=()=>{for(const k in remendos)delete remendos[k];FK=fundoImg.naturalWidth/MW()};let FK=2048/1600;const remendos={};const MW=()=>MAPA.W||1600,MH=()=>MAPA.H||900;   // v106: tamanho do mundo vem da arena
function remendo(p){if(remendos[p.id])return remendos[p.id];if(!fundoImg.complete)return null;
  const R=p.r*1.5,D=Math.ceil(R*2),cv2=document.createElement('canvas');cv2.width=cv2.height=D;const k=cv2.getContext('2d');
  // procura um pedaço de chão limpo por perto, no mesmo nível
  let melhor=null;for(let d=2.4;d<6&&!melhor;d+=.6)for(let a=0;a<6.28;a+=.5){const x=p.x+Math.cos(a)*p.r*d,y=p.y+Math.sin(a)*p.r*d;
    if(altura(MAPA,x,y)!==altura(MAPA,p.x,p.y))continue;if(L.pedras.some(q=>q.estado<2&&Math.hypot(q.x-x,q.y-y)<q.r+R))continue;melhor={x,y};break}
  if(!melhor)melhor={x:p.x,y:p.y+p.r*2.5};
  k.drawImage(fundoImg,(melhor.x-R)*FK,(melhor.y-R)*FK,D*FK,D*FK,0,0,D,D);
  k.globalCompositeOperation='destination-in';const g=k.createRadialGradient(R,R,R*.55,R,R,R);g.addColorStop(0,'#000');g.addColorStop(1,'rgba(0,0,0,0)');k.fillStyle=g;k.fillRect(0,0,D,D);
  k.globalCompositeOperation='source-over';
  // cascalho com luz de cima-esquerda
  let sd=p.id*977+13;const rn=()=>{sd=(sd*9301+49297)%233280;return sd/233280};
  for(let i=0;i<16;i++){const a=rn()*6.28,d=rn()*p.r*.95,x=R+Math.cos(a)*d,y=R+Math.sin(a)*d*.7,s=p.r*(.12+rn()*.16);
    k.fillStyle='rgba(60,28,16,.35)';k.beginPath();k.ellipse(x+2,y+s*.5,s,s*.45,0,0,7);k.fill();
    pedraForma(k,x,y,s,sd+i,.9)}
  return remendos[p.id]=cv2}
function pedraForma(k,x,y,r,seed,al=1){let sd=seed|0;const rn=()=>{sd=(sd*9301+49297)%233280;return sd/233280};
  const n=7+Math.floor(rn()*3),pts=[];for(let i=0;i<n;i++){const a=i/n*6.28+rn()*.3,rr=r*(.78+rn()*.3);pts.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr*.78])}
  const g=k.createLinearGradient(x-r*.7,y-r*.8,x+r*.6,y+r*.7);const vul=L&&L.mapa&&L.mapa.lava;g.addColorStop(0,vul?'#6E5A52':'#F0C29C');g.addColorStop(.45,vul?'#3A2C28':'#C27E5C');g.addColorStop(1,vul?'#140D0B':'#6A3624');
  k.save();k.globalAlpha=al;k.fillStyle=g;k.beginPath();pts.forEach(([a,b],i)=>i?k.lineTo(a,b):k.moveTo(a,b));k.closePath();k.fill();
  k.strokeStyle='rgba(58,24,12,.85)';k.lineWidth=Math.max(1,r*.07);k.stroke();
  if(r>10){k.strokeStyle=vul?'rgba(255,120,30,.75)':'rgba(255,226,196,.45)';k.lineWidth=Math.max(1,r*.05);k.beginPath();k.moveTo(pts[n-2][0]*.55+x*.45,pts[n-2][1]*.55+y*.45);k.lineTo(x-r*.1,y-r*.05);k.lineTo(pts[1][0]*.55+x*.45,pts[1][1]*.55+y*.45);k.stroke()}
  k.restore()}

const FN='"Avenir Next Condensed",PVc,"Barlow Condensed","sans-serif-condensed","Roboto Condensed","Arial Narrow",sans-serif';   // v176: a mesma letra dos menus (no Windows e no Android os números saíam em Arial)
const cv=$('cv'),c=cv.getContext('2d');
// v175: a tela é desenhada na resolução de verdade do aparelho (antes eram sempre 1600x900 esticados, tudo ficava serrilhado). O jogo continua pensando em 1600x900:
// só estas duas funções sabem do RES. Se o aparelho não acompanhar, RES desce sozinho.
let RES=1,resTeto=LEVE?1:2;{const st=c.setTransform.bind(c),gt=c.getTransform.bind(c);c.setTransform=(a,b,d,e,x,y)=>{if(a&&typeof a==='object'){({a,b,c:d,d:e,e:x,f:y}=a)}st(a*RES,b*RES,d*RES,e*RES,x*RES,y*RES)};c.getTransform=()=>{const m=gt();return new DOMMatrix([m.a/RES,m.b/RES,m.c/RES,m.d/RES,m.e/RES,m.f/RES])}}
function resIdeal(w,h){const r=$('palco').getBoundingClientRect().width/($('palco').offsetWidth||1600)*(window.devicePixelRatio||1),mx=document.body.classList.contains('toque')?1.9e6:3.7e6;return Math.max(1,Math.min(resTeto,Math.ceil(Math.min(r,Math.sqrt(mx/(w*h)))*8)/8))}
let _lento=0,_lentoT=0;function resVigia(dt){if(RES<=1||document.hidden)return;_lentoT+=dt;if(dt>.024)_lento+=dt;if(_lentoT>3){if(_lento>1.6){resTeto=Math.max(1,RES-.25);_vw=0}_lento=_lentoT=0}}let _vw=0,_vz=0;   // metade do tempo abaixo de 42 quadros por segundo: menos pontos
// ---------- câmera ----------
// Degraus em que S×zoom é inteiro (3, 4, 5 e 6 px por pixel do sprite): parado, o pixel art fica nítido; só a transição é contínua.
// Câmera de luta: enquadra os dois bem de perto (até 2x), soquinho de zoom nos golpes pesados/críticos/grandes e close no nocaute.
const FAIXA_DEITADO={x0:170,x1:1430,y0:95,y1:760},FAIXA_EMPE={x0:24,x1:876,y0:30,y1:870};let CAM_FAIXA=FAIXA_DEITADO;
// 13/12 celular em pé: o canvas vira 900x900 (área de cima) e os controles ficam embaixo; VW/VH = tamanho do canvas em uso
let VW=1600,VH=900,OY=0;function modoTela(){const ep=document.body.classList.contains('retrato'),w=ep?900:PALCO_W,h=ep?PALCO_H:900;   // 13/12 v90: em pé o canvas cobre o palco inteiro (placar e controles por cima); fora da arena, arquibancada
  CAM_FAIXA=ep?{x0:24,x1:876,y0:PALCO_T+226,y1:h-PALCO_B-420}:(FAIXA_DEITADO.x0=170+Math.round(PALCO_L*.6),FAIXA_DEITADO.x1=w-170-Math.round(PALCO_R*.6),FAIXA_DEITADO);OY=ep?196+PALCO_T:0;   // faixa livre entre o placar e os controles: é nela que a câmera enquadra a luta
  if(w!==VW||h!==VH||_vw!==innerWidth*innerHeight){_vw=innerWidth*innerHeight;const q=resIdeal(w,h);if(w!==VW||h!==VH||q!==RES||cv.width!==Math.round(w*q)){VW=w;VH=h;RES=q;cv.width=Math.round(w*q);cv.height=Math.round(h*q);cv.style.width=w+'px';cv.style.height=h+'px';cv._w=w;cv._h=h}c.imageSmoothingQuality='medium'}c.imageSmoothingEnabled=true}
const camToque=()=>{CAM_FAIXA.y0=150;CAM_FAIXA.y1=820};addEventListener('toqueLigado',camToque);if(document.body.classList.contains('toque'))camToque();   // celular: HUD vai para o topo, controles nos cantos de baixo
const CAM_INI={z:1,zE:1,zA:1,tx:0,ty:0,cx:800,cy:450,alvoX:800,alvoY:450,zFit:1,nivel:0,sobe:0,punch:0,pk:0,pkT:0,vz:0,vx:0,vy:0,lx:0,ly:0,abriu:0,zs:0,zv:false};
const CAM={...CAM_INI};window.__cam=CAM;
// v180 (vídeo de referência dele, 24/12): câmera mais aberta e zoom contínuo, sem degraus. Far = do meio-campo inteiro ao meio perto; Close = a distância de antes
const camMax=()=>OPC.perto?5/3:VW<1000?1.55:1.28,camMin=()=>(VW<1000?(OPC.perto?.75:.66):OPC.perto?1:.7)*(L&&L.dupla?.84:1);   // v183: nas duplas são quatro para enquadrar
function camReset(){Object.assign(CAM,CAM_INI,{cx:MW()/2,cy:MH()/2,alvoX:MW()/2,alvoY:MH()/2})}
function camPunch(k,hold=.1){k*=OPC.treme;CAM.pk=Math.max(CAM.pk,k);CAM.pkT=Math.max(CAM.pkT,hold)}   // k = fração extra de zoom; segura 'hold' s e volta
function slowK(){const k=vis.ko;if(!k)return GG.lenta(L);const t=k.t;return t<1.1?.3:t<1.7?.3+.7*(t-1.1)/.6:1}   // câmera lenta curta no nocaute (só o ritmo visual do quadro)
const KO_D=2.6;   // v177: o aviso do nocaute fica tempo de ler
const koAtivo=()=>!!(vis.ko&&vis.ko.t<vis.ko.d);
// camera(): decide ONDE e QUANTO (alvo); camFinal(): suaviza com o tempo real e aplica o soquinho
const limpaChao=im=>TR.limpar(arenaSel,(x,y)=>!!L&&(emLava(L.mapa,x,y,L.pocas)||emAgua(L.mapa,x,y)||altura(L.mapa,x,y)%1!==0||altura(L.mapa,x,y)<0||(MAPA.semMarca&&MAPA.semMarca(x,y))||L.pedras.some(p=>!p.pilar&&p.estado<2&&Math.hypot(p.x-x,(p.y-y)*1.4)<p.r*1.1)),im,MAPA.pal,MW(),MH());   // v180: também quando o campo do estádio troca
function camera(dt){if(!L)return;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;const inc=(x,y)=>{if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y};
  for(const f of L.f){if(f.fora)continue;if(f.hp<=0&&L.t-(f.koT??L.t)>1.2)continue;const h=f._gig>0?(f._hS||90)*1.12:SP(f).meta.Idle.ay*S;
    inc(f.x-f.raio*1.1,f.y+8);inc(f.x+f.raio*1.1,f.y-(f.cava&&f.cava.modo==='voo'?Math.min(f.z,60):(f.z||0))-h-18);   // Fly: a câmera não sobe atrás dele (ele sai da tela)
if(f.salto)inc(f.salto.x1,f.salto.y1);
    // v185: o jato passa do rival, a câmera não abre por causa da sobra
    if(f.feixe&&f.feixe.g){try{const G=EF.geoFeixe(f);if(G){const o=L.outro(f),q=o&&!o.fora?Math.min(1,(Math.hypot(o.x-f.x,o.y-f.y)+60)/Math.max(1,G.len)):1;inc(G.x0+(G.x1-G.x0)*q,G.y0+(G.y1-G.y0)*q)}}catch(e){}}}
  for(const q of vis.recolhe||[])if(q.t<q.d*.8){inc(q.x-q.raio,q.y+8);inc(q.x+q.raio,q.y-q.raio*3)}   // v119: a câmera espera quem está voltando para a bola
  const trA=AR.trocando(0,L),trB=AR.trocando(1,L);let gA=null;   // v174: na troca o treinador entra no quadro (o seu sempre; o do rival, se couber)
  if(trA){gA={x0:trA.x-70,x1:trA.x+70,y0:trA.y-150,y1:trA.y+20};const a=L.f[0],R0=(vis.recolhe||[]).find(q=>q.lado===0);for(const q of [R0,a&&!a.fora?a:null])if(q){gA.x0=Math.min(gA.x0,q.x-q.raio*1.4);gA.x1=Math.max(gA.x1,q.x+q.raio*1.4);gA.y0=Math.min(gA.y0,q.y-q.raio*3);gA.y1=Math.max(gA.y1,q.y+12)}inc(gA.x0,gA.y0);inc(gA.x1,gA.y1)}
  if(trB){inc(trB.x-60,trB.y-140);inc(trB.x+60,trB.y+16)}
  let cx=MW()/2,cy=MH()/2,zFit=1;
  if(x0<=x1){cx=(x0+x1)/2;cy=(y0+y1)/2;zFit=Math.min((CAM_FAIXA.x1-CAM_FAIXA.x0)/Math.max(1,x1-x0),(CAM_FAIXA.y1-CAM_FAIXA.y0)/Math.max(1,y1-y0))}
  CAM.zFit=zFit;
  // zoom contínuo: abre logo quando os dois se afastam e fecha devagar quando se juntam; mudança pequena não mexe na câmera
  {const q=Math.max(camMin(),Math.min(camMax(),zFit*(VW<1000?.92:.84))),z0=CAM.zs||q,d=q/z0-1;if(!CAM.zs)CAM.zs=q;else if(d<-.03||d>.07||CAM.zv){CAM.zv=Math.abs(d)>.012;CAM.zs+=(q-CAM.zs)*Math.min(1,dt*(d<0?5:1.3))}}
  let zA=CAM.zs;
  if(zFit<zA-1e-6&&!koAtivo()){   // os dois não cabem: centro puxado para o rival, mas o seu Pokémon nunca sai da faixa (rival fora da tela ganha seta na borda)
    const p=L.f[0];if(p&&!p.fora){const W=(CAM_FAIXA.x1-CAM_FAIXA.x0)/2/zA,H=(CAM_FAIXA.y1-CAM_FAIXA.y0)/2/zA,py=p.y-(p.z||0)-p.raio;
      cx=Math.max(p.x-.56*W,Math.min(p.x+.56*W,cx));cy=Math.max(py-.48*H,Math.min(py+.48*H,cy))}}
  if(!koAtivo()){   // v170: a câmera olha um pouco para a frente de quem você controla, sem tirar ninguém da tela
    const p=L.f[0],anda=p&&!p.fora&&p.vivo&&!p.dash&&!p.cava,k=Math.min(1,dt*2.6);CAM.lx+=((anda?Math.max(-80,Math.min(80,p.vx*.36)):0)-CAM.lx)*k;CAM.ly+=((anda?Math.max(-46,Math.min(46,p.vy*.26)):0)-CAM.ly)*k;
    const W=(CAM_FAIXA.x1-CAM_FAIXA.x0)/zA,H=(CAM_FAIXA.y1-CAM_FAIXA.y0)/zA,cabe=zFit>=zA-1e-6&&x0<=x1,fx=cabe?Math.max(0,(W-(x1-x0))/2):W*.1,fy=cabe?Math.max(0,(H-(y1-y0))/2):H*.08;
    cx+=Math.max(-fx,Math.min(fx,CAM.lx));cy+=Math.max(-fy,Math.min(fy,CAM.ly))}
  if(gA&&!koAtivo()){const W=(CAM_FAIXA.x1-CAM_FAIXA.x0)/2/zA,H=(CAM_FAIXA.y1-CAM_FAIXA.y0)/2/zA,pr=(v,a,b)=>a>b?(a+b)/2:Math.max(a,Math.min(b,v));cx=pr(cx,gA.x1-W,gA.x0+W);cy=pr(cy,gA.y1-H,gA.y0+H)}
  if(koAtivo()){   // close no nocaute: no caído (com um pouco do outro, se perto), parte baixa da faixa p/ sobrar espaço ao letreiro
    const f=vis.ko.f,o=L.outro(f),perto=o&&!o.fora&&o.hp>0&&Math.hypot(o.x-f.x,o.y-f.y)<420;
    zA=OPC.perto?5/3:1.25;CAM.zs=Math.min(camMax(),zA);
    const px=perto?f.x*.8+o.x*.2:f.x,py=(perto?f.y*.8+o.y*.2:f.y)-f.raio;cx=px;cy=py-((VW<1000?(CAM_FAIXA.y0+CAM_FAIXA.y1)/2+.12*(CAM_FAIXA.y1-CAM_FAIXA.y0):520)-(CAM_FAIXA.y0+CAM_FAIXA.y1)/2)/zA}
  {const fo=focoIntro()||!koAtivo()&&!L.rede&&GG.foco(L,CAM_FAIXA,VW<1000);if(fo){zA=fo.z;cx=fo.x;cy=fo.y;if(fo.snap){CAM.z=zA;CAM.cx=cx;CAM.cy=cy;CAM.vx=CAM.vy=CAM.vz=0}}}   // v119: abertura com a câmera em cada Pokémon
  CAM.zA=zA;CAM.alvoX=cx;CAM.alvoY=cy}
// v174: a abertura mostra cada treinador arremessando; no fim da luta a câmera vai ao vencedor, com o Pokémon dele
function focoIntro(){if(!L||(L.rede&&L.rede.espera))return null;const larg=CAM_FAIXA.x1-CAM_FAIXA.x0;if(L.fim)return koAtivo()||vis.fimT<.25?null:AR.focoFim(L,larg,CAM_FAIXA.y1-CAM_FAIXA.y0);if(!(vis.inicio>0)||L.t>.01)return null;const fo=AR.foco(L,3.2-vis.inicio,larg,CAM_FAIXA.y1-CAM_FAIXA.y0);if(fo&&!CAM.abriu){CAM.abriu=1;fo.snap=true}return fo}
// v170: mola sem balanço (sai e chega devagar, sem tranco; igual a 60 ou 120 quadros por segundo)
function mola(q,k,v,alvo,T,dt){const w=2/T,x=w*dt,e=1/(1+x+.48*x*x+.235*x*x*x),d=q[k]-alvo,m=(q[v]+w*d)*dt;q[v]=(q[v]-w*m)*e;q[k]=alvo+(d+m)*e}
function camFinal(dt){const ko=koAtivo(),zA=CAM.zA;if(dt>0){
  mola(CAM,'z','vz',zA,zA<CAM.z?.2:ko?.24:.42,dt);if(Math.abs(CAM.z-zA)<.002&&Math.abs(CAM.vz)<.02){CAM.z=zA;CAM.vz=0}
  const T=ko?.2:.21;mola(CAM,'cx','vx',CAM.alvoX,T,dt);mola(CAM,'cy','vy',CAM.alvoY,T,dt)}
  if(CAM.pkT>0)CAM.pkT-=dt;else{CAM.pk*=Math.exp(-dt*5);if(CAM.pk<.003)CAM.pk=0}
  CAM.punch+=(CAM.pk-CAM.punch)*Math.min(1,dt*28);if(CAM.punch<.002&&!CAM.pk)CAM.punch=0;
  // o soquinho nunca esconde ninguém: passa do degrau só até o que ainda enquadra os dois (no nocaute, sem esse limite)
  let zE=CAM.z*(1+CAM.punch);if(!ko)zE=Math.min(zE,Math.min(2.3,Math.max(CAM.z*1.04,CAM.zFit)));CAM.zE=Math.max(CAM.z,zE);
  const z=CAM.zE,sx=(CAM_FAIXA.x0+CAM_FAIXA.x1)/2,sy=(CAM_FAIXA.y0+CAM_FAIXA.y1)/2;
  CAM.tx=MW()*z<VW?(VW-MW()*z)/2:Math.max(VW-MW()*z,Math.min(0,sx-z*CAM.cx));if(VW<1000){const y0=CAM_FAIXA.y0,y1=CAM_FAIXA.y1,Hw=MH()*z;CAM.ty=Hw<=y1-y0?(y0+y1-Hw)/2:Math.max(y1-Hw,Math.min(y0,sy-z*CAM.cy))}else CAM.ty=Math.max(VH-MH()*z,Math.min(0,sy-z*CAM.cy))}
// 13/12 fluidez (pedido dele): a luta anda em passos fixos de 1/60 s e o quadro do monitor quase nunca cai junto (0, 1 ou 2 passos por quadro,
// e 2 quadros por passo nas telas de 120 Hz). Desenha os lutadores e projéteis no ponto certo ENTRE os dois últimos passos: movimento liso, sem tranco.
function guardaAnt(){if(!L)return;for(const t of L.times)for(const f of t){f._ix=f.x;f._iy=f.y;f._iz=f.z||0}for(const p of L.proj){p._ix=p.x;p._iy=p.y}}   // _ix/_iy: posição do passo anterior (_ax/_ay é o deslocamento das animações de golpe)
function desenharTudo(dt){const a=(!L||pausado||(L.rede&&L.rede.papel==='guest'))?1:Math.max(0,Math.min(1,acum/PASSO)),mex=[];
  if(a<1){const mexe=(o,z)=>{if(o._ix==null)return;const dx=o.x-o._ix,dy=o.y-o._iy;if(dx*dx+dy*dy>90*90)return;   // teleporte (entrada, Dig) não desliza
      mex.push([o,o.x,o.y,o.z]);o.x=o._ix+dx*a;o.y=o._iy+dy*a;if(z&&o.z!=null)o.z=o._iz+(o.z-o._iz)*a};
    for(const t of L.times)for(const f of t)mexe(f,true);for(const p of L.proj)mexe(p,false)}
  const erg=VO.ergue(L);try{desenharQuadro(dt);gravaReplay(dt);if(!L.previa)setaRival()}finally{VO.volta(erg);for(const [o,x,y,z] of mex){o.x=x;o.y=y;if(z!==undefined)o.z=z}}}
// 13/12 animação dos golpes: o quadro de impacto do sprite cai junto do dano (antes o dano saía em 0,09 s e o sprite só batia depois).
// A preparação é tocada acelerada até o instante do dano; dali em diante o resto da animação segue no ritmo normal.
const IMPACTO={Golpe:.09,Golpe2:.09,Especial:.08,Onda:.08,Choque:.08,Shoot:.08,Folego:.25};
function tempoGolpe(sp,nome,f){const t=f.poseT*(f.pose==='Prende'?.5:1),ti=IMPACTO[f.pose],m=sp.meta[nome];
  if(ti==null||!m||!(m.hit>0)||t>1.5)return t;let h=0;for(let i=0;i<m.hit&&i<m.dur.length;i++)h+=m.dur[i];h/=60;if(h<=ti)return t;
  return t<ti?t/ti*h:h+(t-ti)}
function setaRival(){if(!L||L.fim||vis.inicio>0||koAtivo())return;const o=L.f[1];if(!o||o.fora||o.hp<=0)return;const z=CAM.zE,tx=CAM.tx,ty=CAM.ty;
  const sx=z*o.x+tx,sy=z*(o.y-(o.z||0)-o.raio)+ty,m=34,pd=VW<1000?0:120,X0=CAM_FAIXA.x0-pd+m,X1=CAM_FAIXA.x1+pd-m,Y0=CAM_FAIXA.y0+m,Y1=CAM_FAIXA.y1-m;
  if(sx>=CAM_FAIXA.x0-(VW<1000?0:90)&&sx<=CAM_FAIXA.x1+(VW<1000?0:90)&&sy>=CAM_FAIXA.y0-10&&sy<=CAM_FAIXA.y1+30)return;const ax=Math.max(X0,Math.min(X1,sx)),ay=Math.max(Y0,Math.min(Y1,sy)),ang=Math.atan2(sy-ay,sx-ax);
  c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=.9;c.fillStyle='rgba(14,18,28,.82)';c.beginPath();c.arc(ax,ay,27,0,7);c.fill();c.strokeStyle='#FF3D6E';c.lineWidth=3;c.stroke();
  c.translate(ax,ay);c.rotate(ang);c.fillStyle='#FF3D6E';c.beginPath();c.moveTo(41,0);c.lineTo(27,-10);c.lineTo(27,10);c.closePath();c.fill();c.rotate(-ang);
  const sp=spr[1];if(sp){try{desenhar(c,sp,"Idle",0,L.t,0,16,.95,true,1)}catch(e){}}c.restore()}
const VIS={x:0,y:0,w:0,h:0},TRS=[{_tr:0},{_tr:1}];   // pedaço do mundo que aparece na tela; os dois treinadores na fila por profundidade
function desenharQuadro(dt){modoTela();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,VW,VH);
  let ox=0,oy=0;if(vis.tremor>0){vis.tremor=Math.max(0,vis.tremor-dt*1.6);const k=Math.min(1,vis.tremor),a=7*k*k*OPC.treme,tt=(L?L.t:0);ox=Math.sin(tt*31)*a*.35;oy=Math.sin(tt*23+1.3)*a}
  {const tr=!pausado&&EF.tremor&&EF.tremor();if(tr){ox+=(tr.x||0)*.35*OPC.treme;oy+=(tr.y||0)*.35*OPC.treme}}
  {const e=PA.empurra();ox+=e[0]*OPC.treme;oy+=e[1]*OPC.treme}   // v190: a câmera é empurrada na direção da pancada
  // câmera que acompanha a luta: enquadra os dois e aproxima em degraus de pixel inteiro (camera() roda no passo fixo)
  camFinal(dt);
  {const z=CAM.zE,tx=Math.round(CAM.tx+ox),ty=Math.round(CAM.ty+oy);c.setTransform(z,0,0,z,tx,ty);desenhar.cam={z,tx,ty};VIS.x=-tx/z;VIS.y=-ty/z;VIS.w=VW/z;VIS.h=VH/z;if(FX.Pix.vista)FX.Pix.vista(-tx/z,-ty/z,VW/z,VH/z);
   hudSt('lutaBg','transformOrigin','0 0');hudSt('lutaBg','transform',z>1.0005||tx||ty?`translate(${tx}px,${ty}px) scale(${z})`:'')}
  hudSt('lutaBg','visibility',LZ.fundo(c,MAPA.imagem&&MAPA.imagem()||fundoImg,MW(),MH(),VIS)?'hidden':'');   // v176: o chão entra na tela da luta (a luz precisa dele); a imagem de trás só aparece enquanto ele carrega
  {const dq=L.hitstop>0?dt*.35:dt,geo=f=>EF.geoFeixe(f);IMP.anda(dq,L,geo);LZ.anda(dq,L,geo)}
  if(MAPA.foraProprio){c.fillStyle='#17121F';for(const [x,y,w,h] of [[-1200,-1200,MW()+2400,1200],[-1200,MH(),MW()+2400,1200],[-1200,0,1200,MH()],[MW(),0,1200,MH()]])c.fillRect(x,y,w,h)}   // v172: o estádio já tem a própria arquibancada
  else if(VW<1000)arquibancada();else if(VW>MW()*CAM.zE+1)arqLados();
  for(const m of vis.marcasChao)marca(m);
  CN.chao(c,arenaSel,L,L.hitstop>0?0:dt);
  if(MAPA.desenharChao)MAPA.desenharChao(c,L,dt);if(MAPA.trocou&&MAPA.trocou())limpaChao(MAPA.imagem()||fundoImg);
  TR.desenharChao(c);
  soloDesenho();LZ.chao(c,VIS,VW,VH,desenhar.cam);IMP.chao(c);VO.chao(c,L);PA.chao(c);
  pedras();AR.anda(L.hitstop>0&&!L.fim?0:dt,L);AR.sombra(c,VIS);
  for(const m of L.marcas)marcaPedra(m);
  if(L.pocas)for(const p of L.pocas)pocaLava(p);
  avisos();rastroRola(L.hitstop>0?0:dt);
  AN.desenharChao(c,L,f=>EF.geoFeixe(f));
  // lutadores por profundidade
  const dtv=L.hitstop>0?0:dt;VO.anda(dtv,L,SP,TR);PA.anda(L.fim||vis.ko?dt:L.hitstop>0?dt*.35:dt,L,dt);for(const f of L.f){f._ax=0;f._ay=0}AG.update(dtv);EF.update(dtv,L);PX.update(dtv,L,dt);
  EF.desenhar(c,'chao');PX.desenhar(c,'chao');   // v91: feixes (inclusive na luta de feixes) saem só do AN/jatos.js
  AG.desenhar(c,'atras');EF.desenhar(c,'atras');PX.desenhar(c,'atras');TR.update(dtv);AN.update(dt,L,dtv);   // AN anda no hitstop: o impacto estoura no quadro congelado
  // Wrap: quem prende vai para cima do alvo e o cobre com o próprio corpo (sprite real, nada desenhado à parte)
  const ky=f=>f.prendendo&&f.prendendo.preso?f.prendendo.y+1:f.y;
  const fs=L.f.filter(f=>!f.fora&&(f.hp>0||L.t-(f.koT??L.t)<1.25));
  const objs=MAPA.sprites?L.pedras.filter(p=>p.s&&p.estado<2).concat(MAPA.decor?MAPA.decor(L):[]):[];
  CN.anda(dtv);CN.sombras(c,objs,figura);
  const fila=fs.map(f=>[ky(f),f]).concat(objs.map(p=>[p.y,p]),CN.pecas().map(q=>[q.y,q]),TRS.filter(q=>AR.tem(q._tr)).map(q=>[AR.y(q._tr),q])).sort((a,b)=>a[0]-b[0]);
  for(const [,f] of fila){if(f._tr!=null){AR.desenha(c,f._tr,VIS);continue}if(f._caco){CN.caco(c,f);continue}if(f.s){objDesenho(f);continue}const al=f.prendendo&&f.prendendo.preso?f.prendendo:null;
    if(al){const x0=f.x,y0=f.y,k=Math.min(1,(L.t-(f._prT??(f._prT=L.t)))/.25)*(.85+.04*Math.sin(L.t*9));f.x+=(al.x-f.x)*k;f.y+=(al.y-f.y)*k+4;lutador(f,dt);f.x=x0;f.y=y0}
    else{f._prT=null;if(f.hp<=0&&f._ko){const x0=f.x,y0=f.y,z0=f.z,q=quedaMov(f);f.x+=q.dx;f.y+=q.dy;f.z=(f.z||0)+q.z;lutador(f,dt);f.x=x0;f.y=y0;f.z=z0}else{if(f._ko)f._ko=null;lutador(f,dt)}}}
  recolhidos(dt);AR.frente(c,VIS);LZ.escuro(c,VIS,VW,VH,desenhar.cam);LZ.feixes(c,VIS);LZ.frente(c,VIS);
  for(const p of L.proj)if(semAnim.has(p.id)||projSimples.has(p.id))EF.desenharProjetil(c,p,L.t);
  CN.frente(c);CN.arVivo(c,arenaSel,L,dtv);
  if(MAPA.desenharFrente)MAPA.desenharFrente(c,L,dt);IMP.frente(c);PA.frente(c,VIS);
  TR.desenharParticulas(c);AG.desenhar(c,'frente');EF.desenhar(c,'frente');PX.desenhar(c,'frente');AN.desenhar(c);try{MOD.camada.desenhar(c,'topo')}catch(err){console.warn('PX',err)}   // v171: 'topo' = o impacto dos jatos, por cima da bola do jato
 
  for(const f of fs){const q=f._fant;if(q&&!f.sub&&f.hp>0)desenhar(c,...q,.42);f._fant=null}   // v162: o corpo volta por cima do efeito, meio transparente: o golpe não esconde mais quem está lutando
  for(const f of L.f)if(false){const b=f.feixe,y0=f.y-f.raio*.7-f.z;FX.raio(c,f.x+Math.cos(b.ang)*f.raio*.6,y0+Math.sin(b.ang)*f.raio*.6,f.x+Math.cos(b.ang)*b.len,f.y-f.raio*.5+Math.sin(b.ang)*b.len,b.g.larg*1.6,1,b.g.t,L.t)}
  for(let i=vis.fx.length-1;i>=0;i--){const e=vis.fx[i];e.t+=dt;const p=Math.min(1,e.t/e.d);efeito(e,p);if(e.t>=e.d)vis.fx.splice(i,1)}
  for(const m of L.marcas)if(m.t>1.05)pedraCaindo(m);
  lutaFx();linhasVel(dt);
  if(L.f.every(f=>!f._ent)&&CO.quadroKO(c,vis.ko||IMP.quadro(),fs,f=>{const q=f._ult;if(q&&!f.sub&&!f.fora)desenhar(c,...q,1,f.hp<=0?'rgba(255,255,255,1)':'rgba(150,160,190,1)')},CAM,VW,VH)){}
  if(window.__hb)hbDebug(c);   // v134: só para teste (window.__hb=1): desenha as áreas de acerto reais
  if(vis.flash>0){vis.flash-=dt;const P=vis.flashP;if(P&&!OPC.calmo){c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(P.x,P.y,0,P.x,P.y,230);const a=Math.min(.55,vis.flash*2.6);g.addColorStop(0,`rgba(255,255,255,${a})`);g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(P.x-230,P.y-230,460,460);c.restore()}}   // só luz local, nunca a tela inteira
  if(vis.luz){const q=vis.luz;q.t+=dt;if(q.t>=q.d)vis.luz=null;else{const u=q.t/q.d,R=150+90*u;c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(q.x,q.y,0,q.x,q.y,R);g.addColorStop(0,`rgba(${q.cor},${.6*(1-u)})`);g.addColorStop(1,`rgba(${q.cor},0)`);c.fillStyle=g;c.fillRect(q.x-R,q.y-R,2*R,2*R);c.restore()}}
  ventos(dt);climaTela(dt);setaDupla();AR.falas(c,VIS,'"Avenir Next Condensed",PVc,"Barlow Condensed","Arial Narrow",sans-serif',L);numeros(dt);c.setTransform(1,0,0,1,0,0);GG.teto(c,VW,VH,CAM_FAIXA);megaTela(dt);banner(dt);placas(dt);golpeBig(dt);combos(dt);koTexto(dt);desenhar.cam=null}
// 13/12 Fly: lá em cima o Pokémon não aparece; só a sombra no chão, que cresce e, ao travar a mira, pisca com um anel da cor do lado
function vooMarca(f){const v=f.cava,cor=f.lado===0?'25,211,255':'255,61,110',vt=Math.max(0,v.t);const u=v.fase===1?Math.min(1,vt/1.2):1,r=f.raio*(.7+.6*u);
  const pis=v.fase===2?.5+.5*Math.sin(L.t*38):0;
  c.save();c.globalAlpha=.2+.25*u+.15*pis;c.fillStyle='#000';c.beginPath();c.ellipse(f.x,f.y,r,r*.34,0,0,7);c.fill();
  c.globalAlpha=v.fase===2?.65+.35*pis:.45*u+.2;c.strokeStyle=`rgb(${cor})`;c.lineWidth=v.fase===2?5:3;const rr=v.fase===2?f.raio*(2.8-1.6*Math.min(1,vt/.35)):r*1.2;
  c.beginPath();c.ellipse(f.x,f.y,rr,rr*.34,0,0,7);c.stroke();
  if(v.fase===2){c.lineWidth=3;for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/4,x=f.x+Math.cos(a)*rr*1.15,y=f.y+Math.sin(a)*rr*.34*1.15;c.beginPath();c.moveTo(x,y);c.lineTo(x-Math.cos(a)*10,y-Math.sin(a)*4);c.stroke()}}   // mira travada: anel encolhendo + marcas
  c.restore()}
// v116 desenhos dos golpes novos
function respingo(x,y,r,forca){(vis.ventos||(vis.ventos=[])).push({x,y,t:0,r:r*.9,cor:'#BFF1FF',forte:forca>1?1:0});(vis.gotas||(vis.gotas=[])).push(...Array.from({length:Math.round(10*forca)},(_,i)=>{const a=Math.random()*6.28,v=60+Math.random()*120*forca;return{x,y,z:0,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.4,vz:160+Math.random()*200*forca,t:0}}))}
function poca(f){const t=L.t,r=f.raio;c.save();for(let i=0;i<2;i++){const ph=(t*1.5+i*.5)%1;c.globalAlpha=(1-ph)*.7;c.strokeStyle='#BFF1FF';c.lineWidth=2;c.beginPath();c.ellipse(f.x,f.y,r*(.6+ph*.8),r*.3*(.6+ph*.8),0,0,7);c.stroke()}
  c.globalAlpha=.5;c.strokeStyle=f.lado===0?'#19D3FF':'#FF3D6E';c.lineWidth=3;c.setLineDash([8,6]);c.beginPath();c.ellipse(f.x,f.y+2,r*1.1,r*.4,0,0,7);c.stroke();c.restore()}
function fumaca(x,y,r,cor){const F=vis.fumacas||(vis.fumacas=[]);for(let i=0;i<9;i++){const a=i/9*6.28;F.push({x:x+Math.cos(a)*r*.4,y:y-r*.5+Math.sin(a)*r*.3,vx:Math.cos(a)*30,vy:-20-Math.random()*30,r:r*(.35+Math.random()*.3),t:0,cor})}}
// v117 Rollout: o Pokémon vira uma bola de pedra (v175: lisa, contorno escuro) que gira pela distância rodada e deixa rastro de poeira
const BOLA_PAL={Rollout:{t:['#4a3826','#7d6143','#ad8a5e','#d6b783','#f3dcab'],m:'#6b5136',o:'#22180f',p:['#efd9ab','#c9a571']},
  'Ice Ball':{t:['#24506b','#4a88ad','#80bddb','#bfe6f5','#f2fdff'],m:'#3d779b',o:'#122a3b',p:['#eaf8ff','#a9d3e8']},
  'Steel Roller':{t:['#23272e','#3d444e','#5f6875','#8d97a4','#dfe6ee'],m:'#2f353d',o:'#0f1114',p:['#c9c9c2','#8f8f88']}};
const BOLA_MANCHAS=Array.from({length:30},(_,i)=>{const y=1-2*(i+.5)/30,r=Math.sqrt(1-y*y),a=i*2.39996;return[Math.cos(a)*r,y,Math.sin(a)*r,[.975,.962,.985,.97][i%4]]});
let bolaCv=null;
function bolaPx(f,R){const v=f.cava,pal=BOLA_PAL[v.g&&v.g.nome]||BOLA_PAL.Rollout,n=Math.max(14,Math.round(R/1.5)),N=2*n+7;
  if(!bolaCv)bolaCv=document.createElement('canvas');if(bolaCv.width!==N){bolaCv.width=N;bolaCv.height=N}const o=bolaCv.getContext('2d'),im=o.createImageData(N,N),D=im.data;
  const ang=v.ang||0,ax=-Math.sin(ang),ay=Math.cos(ang),th=(f._bolaGiro||0),cs=Math.cos(th),sn=Math.sin(th);   // eixo de giro deitado, perpendicular ao rumo
  const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)],T=pal.t.map(hex),MC=hex(pal.m),OC=hex(pal.o),Lx=-.5,Ly=-.62,Lz=.6;
  const rot=(x,y,z)=>{const k=ax*x+ay*y;return[x*cs+(ay*z)*sn+ax*k*(1-cs),y*cs+(-ax*z)*sn+ay*k*(1-cs),z*cs+(ax*y-ay*x)*sn]};   /* gira as crateras (Rodrigues) pela distância rodada */
  const SC=BOLA_MANCHAS.map(m=>{const r=rot(m[0],m[1],m[2]);return[r[0],r[1],r[2],m[3]]}).filter(m=>m[2]>-.3);
  const c0=N/2,aa=1/n,mx=(a,b,u)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u],lim=1+3/R;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i-c0+.5)/n,y=(j-c0+.5)/n,d=Math.hypot(x,y),al=Math.max(0,Math.min(1,(lim-d)/aa+.5));if(!al)continue;let col=OC;const de=Math.max(0,Math.min(1,(1-d)/aa+.5));
    if(de>0){const e=Math.min(1,.999/Math.max(d,.001)),X=d>.999?x*e:x,Y=d>.999?y*e:y,z=Math.sqrt(Math.max(0,1-X*X-Y*Y)),l=X*Lx+Y*Ly+z*Lz;let v=Math.max(0,Math.min(3.999,(l*.5+.5)*4.6-.25)),k=Math.floor(v),q=v-k;q=q<.3?0:q>.7?1:(q-.3)/.4;let s=mx(T[k],T[k+1],q);   /* tons com degrau macio */
      for(const m of SC){const dd=X*m[0]+Y*m[1]+z*m[2],r=(1-dd)/(1-m[3]);if(r>=1.25)continue;const lado=((X-m[0])*Lx+(Y-m[1])*Ly)*6,f=Math.max(0,Math.min(1,(1.05-r)*5));s=mx(s,lado>0?mx(MC,T[0],Math.min(1,lado*.5)):T[Math.min(4,k+1)],f*(lado>0?.75:.6));break}
      if(d>.86)s=mx(s,T[0],Math.max(0,(d-.86)/.14)*(l<.3?.6:.15));col=mx(OC,s,de)}
    const p=(j*N+i)*4;D[p]=col[0];D[p+1]=col[1];D[p+2]=col[2];D[p+3]=al*255}
  o.putImageData(im,0,0);return{cv:bolaCv,N}}
function bolaDesenha(f,alfa,dt){const R=f.raio*1.18,hop=(f._bolaHop>0?Math.sin(Math.PI*(1-f._bolaHop/.32))*R*.35:0)+Math.abs(Math.sin((f._bolaGiro||0)*1.3))*2;
  const {cv,N}=bolaPx(f,R),S=N*R/Math.max(14,Math.round(R/1.5)),cx=f.x,cy=f.y-R*.92-hop;
  c.save();c.globalAlpha=alfa;c.imageSmoothingEnabled=true;c.drawImage(cv,cx-S/2,cy-S/2,S,S);c.restore();return cy-S/2}
function bolaPasso(f,dt){if(!dt)return;const px=f._bolaPx??f.x,py=f._bolaPy??f.y,d=Math.hypot(f.x-px,f.y-py);f._bolaPx=f.x;f._bolaPy=f.y;if(d>80)return;
  f._bolaGiro=(f._bolaGiro||0)+d/(f.raio*1.18);if(f._bolaHop>0)f._bolaHop=Math.max(0,f._bolaHop-dt);
  const nomeG=f.cava.g&&f.cava.g.nome,P=vis.rastroRola||(vis.rastroRola=[]),pal=BOLA_PAL[nomeG]||BOLA_PAL.Rollout,agua=TR.proibido(f.x,f.y);f._bolaAcc=(f._bolaAcc||0)+d;
  while(f._bolaAcc>=9){f._bolaAcc-=9;const a=(f.cava.ang||0)+Math.PI+(Math.random()-.5)*.9;P.push({x:f.x+Math.cos(a)*f.raio*.5+(Math.random()-.5)*8,y:f.y+(Math.random()-.5)*6,t:0,d:1.1+Math.random()*.5,r:f.raio*(.32+Math.random()*.18),vx:Math.cos(a)*25,vy:Math.sin(a)*12,c:agua?['#E4F7FF','#9FD3EA']:pal.p})}   // sobre água/lava: névoa clara em vez de poeira
  if(nomeG==='Rollout'&&Math.random()<dt*7&&!agua)TR.lascas(f.x,f.y,1,.55)}
function rastroRola(dt){const P=vis.rastroRola;if(!P||!P.length)return;for(let i=0;i<P.length;i++){const q=P[i];q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=.96;q.vy*=.96}
  for(let i=P.length-1;i>=0;i--)if(P[i].t>=P[i].d)P.splice(i,1);if(!P.length)return;
  c.save();for(const pass of [1,0])for(const q of P){const u=q.t/q.d,r=q.r*(1+u*.9)*(pass?1:.86),al=(u<.12?u/.12:1-(u-.12)/.88)*.7;if(r<3)continue;   /* nuvens redondas: barriga escura e topo claro */
    const y=q.y-q.r*(1+u*.9)*.55-u*10+(pass?3:-1);c.globalAlpha=al;c.fillStyle=q.c[pass];c.beginPath();c.arc(q.x,y,r,0,7);c.arc(q.x+r*.8,y+r*.28,r*.62,0,7);c.arc(q.x-r*.78,y+r*.3,r*.56,0,7);c.fill()}
  c.restore()}
function sombraMarca(f){const v=f.cava,u=Math.min(1,(v.t-.2)/.4),r=f.raio*(.6+.7*u),t=L.t;c.save();c.globalAlpha=.55+.3*u;c.fillStyle='#12061F';c.beginPath();c.ellipse(v.dx,v.dy,r,r*.36,0,0,7);c.fill();
  c.globalAlpha=.9*u;c.strokeStyle='#B48CFF';c.lineWidth=3;c.beginPath();c.ellipse(v.dx,v.dy,r*1.15,r*.42,0,0,7);c.stroke();
  c.fillStyle='#7A4FD0';for(let k=0;k<5;k++){const ph=(t*1.3+k/5)%1,a=k*1.26;c.globalAlpha=(1-ph)*.8*u;c.beginPath();c.arc(v.dx+Math.cos(a)*r*.7,v.dy+Math.sin(a)*r*.22-ph*r*1.1,3+ph*4,0,7);c.fill()}c.restore()}
function redemoinho(f){const cor=COR_TIPO[f.vortice.tipo]||'#8FD3FF',t=performance.now()/1000,r=f.raio*1.25,fa=Math.min(1,f.vortice.t/.4);c.save();c.lineCap='round';   /* redemoinho: 4 anéis girando de baixo para cima */
  for(let k=0;k<4;k++){const ph=(t*.9+k/4)%1,yy=f.y-f.raio*(.05+ph*1.7),rr=r*(1-.3*ph),al=(.35+.6*Math.sin(ph*Math.PI))*fa,a0=t*8+k*1.6;
    c.globalAlpha=al;c.strokeStyle=cor;c.lineWidth=7;c.beginPath();c.ellipse(f.x,yy,rr,rr*.32,0,a0,a0+Math.PI*1.25);c.stroke();
    c.globalAlpha=al*.9;c.strokeStyle='#FFFFFF';c.lineWidth=2.5;c.beginPath();c.ellipse(f.x,yy,rr,rr*.32,0,a0+.2,a0+Math.PI*1.05);c.stroke()}
  c.globalAlpha=.35*fa;c.fillStyle=cor;c.beginPath();c.ellipse(f.x,f.y,r*1.05,r*.36,0,0,7);c.fill();c.restore()}
function particulasV116(dt){const G=vis.gotas;if(G&&G.length){c.save();c.fillStyle='#E6FAFF';for(let i=G.length-1;i>=0;i--){const g=G[i];g.t+=dt;g.x+=g.vx*dt;g.y+=g.vy*dt;g.vz-=900*dt;g.z+=g.vz*dt;if(g.z<0||g.t>1.2){G.splice(i,1);continue}c.globalAlpha=.9;c.beginPath();c.ellipse(g.x,g.y-g.z,2,2.8,0,0,7);c.fill()}c.restore()}
  const F=vis.fumacas;if(F&&F.length){c.save();for(let i=F.length-1;i>=0;i--){const q=F[i];q.t+=dt;if(q.t>.7){F.splice(i,1);continue}q.x+=q.vx*dt;q.y+=q.vy*dt;c.globalAlpha=(1-q.t/.7)*.6;c.fillStyle=q.cor;c.beginPath();c.arc(q.x,q.y,q.r*(1+q.t),0,7);c.fill()}c.restore()}}
function ventos(dt){particulasV116(dt);for(const f of L.f){if(!f||f.fora)continue;if(f.cava&&f.cava.modo==='voo'&&(f.cava.fase===1||f.cava.fase===2))vooMarca(f);if(f.cava&&f.cava.modo==='sombra'&&f.cava.fase===1&&f.cava.t>.2&&f.cava.dx!=null)sombraMarca(f);if(f.vortice&&f.vivo)redemoinho(f);}const V=vis.ventos;if(!V||!V.length)return;c.save();for(let i=V.length-1;i>=0;i--){const v=V[i];v.t+=dt;const d=v.forte?.45:.35,p=v.t/d;if(p>=1){V.splice(i,1);continue}
  const R=v.r*(1+p*(v.forte?2.6:2));c.globalAlpha=(1-p)*.55;c.strokeStyle=v.cor||'#F4F1E6';c.lineWidth=(v.forte?5:3)*(1-p)+1;c.beginPath();c.ellipse(v.x,v.y,R,R*.34,0,0,7);c.stroke()}c.restore()}
// v156 Megas sem sprite próprio (Legends Z-A): aura pulsando, partículas do tipo subindo e contorno de 1 pixel na cor do tipo.
// Só desenho; nada disso vai pela rede. Cores: [escura, média, clara (contorno), brilho]
const MEGA_COR={NORMAL:['#8a8a6a','#c8c8a0','#f4f0c8','#ffffff'],FIRE:['#b8300c','#ff7a1a','#ffc83a','#fff3b0'],WATER:['#1446a8','#3a8cff','#8fd0ff','#e6f6ff'],
  ELECTRIC:['#b88a00','#ffd21a','#fff06a','#ffffff'],GRASS:['#1f7a2a','#4ccf4a','#a6ff8a','#effff0'],ICE:['#3a8ab8','#7fe0ff','#d4f8ff','#ffffff'],
  FIGHTING:['#8a1c14','#e0502a','#ffa070','#fff0e0'],POISON:['#5a1a7a','#b04ee0','#e0a0ff','#fbefff'],GROUND:['#7a5418','#d8a040','#f8dc8a','#fff8e0'],
  FLYING:['#4a5ab8','#8fa8ff','#d0dcff','#ffffff'],PSYCHIC:['#a8144e','#ff4f8f','#ffaccc','#fff0f6'],BUG:['#5a7a10','#a8d020','#e0ff6a','#fbffe0'],
  ROCK:['#6a5a2a','#b8a050','#e8d898','#fffbe8'],GHOST:['#3a2a7a','#7a5ae0','#c0a8ff','#f4efff'],DRAGON:['#3a1aa8','#7a4aff','#b8a0ff','#f0ebff'],
  DARK:['#2a1a2a','#6a4a6a','#b898c0','#f0e0f0'],STEEL:['#4a5a6a','#9ab0c4','#dceaf4','#ffffff'],FAIRY:['#b83a8a','#ff8ad0','#ffc8ec','#fff4fb']};
function megaSemSpr(f){const m=f.mega&&MEGAS[f.item];if(!m||!m.semSpr||!f.vivo||(f._mega&&!f._mega.trocou))return null;return m}
function megaAura(f,m,MY,hS,alfa){const k=MEGA_COR[m.tipos[0]]||MEGA_COR.NORMAL,k2=MEGA_COR[m.tipos[1]]||k,cy=MY-hS*.45,R=Math.max(f.raio*1.5,hS*.75),pu=.5+.5*Math.sin(L.t*4+f.lado);
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=alfa*(.32+.18*pu);const g=c.createRadialGradient(f.x,cy,R*.15,f.x,cy,R*(1.05+.1*pu));g.addColorStop(0,k[1]);g.addColorStop(.6,k2[0]+'88');g.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle=g;c.beginPath();c.ellipse(f.x,cy,R*(1.05+.1*pu),R*(1.2+.1*pu),0,0,7);c.fill();
  c.globalAlpha=alfa*(.45+.3*pu);c.fillStyle=k[1];const rx=f.raio*(1.15+.12*pu),ry=rx*.36;   // anel no chão, em pixels de 3
  for(let i=0;i<28;i++){const a=i/28*6.283+L.t*.8;c.beginPath();c.ellipse(f.x+Math.cos(a)*rx,MY+Math.sin(a)*ry-2,2.2,1.4,0,0,7);c.fill()}c.restore()}
const FORMA_TIPO={FIRE:'chama',WATER:'gota',ICE:'neve',ELECTRIC:'raio',GRASS:'folha',BUG:'folha',GHOST:'chama',POISON:'gota',PSYCHIC:'brilho',FAIRY:'brilho',DRAGON:'brilho',FLYING:'pena',STEEL:'brilho'};
function megaParticulas(f,m,MY,hS,alfa){const k=MEGA_COR[m.tipos[0]]||MEGA_COR.NORMAL,k2=MEGA_COR[m.tipos[1]]||k,fm=FORMA_TIPO[m.tipos[0]]||'q',W=Math.max(f.raio*1.3,hS*.6),H=hS*1.5;
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<14;i++){const sd=Math.sin(i*12.9898+f.lado*7)*43758.5453,r1=sd-Math.floor(sd),vel=.45+r1*.4,u=(L.t*vel+i/14)%1,a=(u<.15?u/.15:1-(u-.15)/.85)*alfa;if(a<.03)continue;
    const cor=(i%3===0?k2:k)[u<.4?3:u<.7?2:1],x=f.x+(r1-.5)*2*W+Math.sin(L.t*2.2+i)*(fm==='folha'||fm==='pena'?9:4),y=MY-hS*.1-u*H,t=u<.5?6:3;c.globalAlpha=a;c.fillStyle=cor;
    c.save();c.translate(x,y);c.beginPath();const e=t/6+.35;
    if(fm==='chama'){c.moveTo(-3.6*e,0);c.bezierCurveTo(-4.6*e,-5*e,-.5*e,-6*e,Math.sin(L.t*8+i)*2,-11*e);c.bezierCurveTo(2.6*e,-6*e,4.8*e,-4*e,3.6*e,0);c.quadraticCurveTo(0,4*e,-3.6*e,0)}
    else if(fm==='gota'){c.moveTo(0,-7*e);c.quadraticCurveTo(5*e,0,0,3.4*e);c.quadraticCurveTo(-5*e,0,0,-7*e)}
    else if(fm==='neve'){c.lineWidth=1.6;c.lineCap='round';c.strokeStyle=cor;for(let q=0;q<3;q++){const a=q*1.047+L.t+i,l=5.4*e;c.moveTo(-Math.cos(a)*l,-Math.sin(a)*l);c.lineTo(Math.cos(a)*l,Math.sin(a)*l)}c.stroke();c.beginPath()}
    else if(fm==='raio'){c.moveTo(3*e,-9*e);c.lineTo(-4*e,1*e);c.lineTo(-.4*e,1*e);c.lineTo(-3*e,9*e);c.lineTo(4*e,-1.6*e);c.lineTo(.4*e,-1.6*e);c.closePath()}
    else if(fm==='folha'||fm==='pena'){c.rotate(Math.sin(L.t*2.2+i)*.9);c.moveTo(-6*e,0);c.quadraticCurveTo(0,-4.4*e,6*e,0);c.quadraticCurveTo(0,4.4*e,-6*e,0)}
    else if(fm==='brilho'){for(let q=0;q<8;q++){const a=q*.7854,l=(q%2?1.4:6.4)*e;c.lineTo(Math.cos(a)*l,Math.sin(a)*l)}c.closePath()}
    else c.arc(0,0,3*e,0,7);
    c.fill();c.restore()}
  c.restore()}
// v183 duplas: mira amarela no pé de quem você vai atacar e uma seta sobre o seu Pokémon
function marcaDupla(f,alfa){const eu=L.f[0];if(!f.vivo||L.fim||!eu.vivo)return;c.save();c.globalAlpha=alfa;
  if(f===L.outro(eu)){const rx=f.raio*1.45,ry=f.raio*.56,g=Math.sin(L.t*4)*3;c.lineCap='round';for(const [w,h] of [[9,'#1A1206'],[4.5,'#FFD23F']]){c.lineWidth=w;c.strokeStyle=h;for(const [a,b] of [[.35,.95],[2.19,2.79],[3.49,4.09],[5.33,5.93]]){c.beginPath();c.ellipse(f.x,f.y,rx+g,ry+g*.4,0,a,b);c.stroke()}}}
  c.restore()}
function setaDupla(){if(!L||!L.dupla||L.fim)return;const f=L.f[0];if(!f.vivo||f._ent||f.sub)return;const y=f.y-(f.z||0)-(f._hS||90)-34+Math.sin(L.t*4)*4,x=f.x;c.save();c.lineJoin='round';c.beginPath();c.moveTo(x-13,y-13);c.lineTo(x+13,y-13);c.lineTo(x,y+4);c.closePath();c.lineWidth=7;c.strokeStyle='#0B0E14';c.stroke();c.fillStyle='#19D3FF';c.fill();c.restore()}
function lutador(f,dt){if(f.sub){montinho(f);return}const S=f.mega&&!(f._mega&&!f._mega.trocou)?4:GG.tamanho(f,CO.escala(f),SP(f));   // v155: a Mega é desenhada 33% maior (só a imagem; a área de acerto não muda)
  if(f.cava&&((f.cava.modo==='voo'&&(f.cava.fase===1||f.cava.fase===2))||(f.cava.modo==='sombra'&&f.cava.fase===1)))return;   // lá em cima: só a marca no chão (desenhada por cima de todos, em ventos)
  if(f.mergulho>0){submerso(f);return}const sp=SP(f),nome0=anim(sp,f.pose==='Caido'&&!(f.caido>0)&&sp.tem('Hurt')?'Hurt':f.pose==='Choque'&&OPC.calmo?'ChoqueCalmo':f.pose);   /* v170: com Reduced, sem a folha em que o corpo fica todo branco */   /* v134: golpe leve = recuo (Hurt); Caido só quando cai de verdade */
  const kq=f.hp<=0&&f._ko?queda(f,sp,nome0):null,nome=kq?kq.nome:VO.pose(f,sp,nome0),loop=['Idle','Walk','Charge','Sleep','Pain','Cringe','Pull','Withdraw','Rotate','Twirl','Float','Hover'].includes(nome);
  let alfa=1;if(f.hp<=0)alfa=Math.max(0,Math.min(1,(1.22-(L.t-(f.koT??L.t)))/.26));   // v170: cai, fica no chão e só então some
  const ent=f._ent?entrada(f,dt):null;if(ent&&ent.oculto)return;if(ent)alfa*=ent.alfa;   // entrada: Pokébola, silhueta que vira o Pokémon
  // escondido (grama alta, sombra…): o rival some da tela; o seu fica meio transparente
  if(L.oculto(f)){if(f.lado===1){if(MAPA.desenharOculto)MAPA.desenharOculto(c,L,f);return}alfa*=.45}
  if(f.cava&&f.cava.modo==='sombra'){const v=f.cava;alfa*=v.fase===0?Math.max(0,1-v.t/.35):Math.min(1,v.t/.15)}   /* some e volta da sombra */
  const vooF=f.cava&&f.cava.modo==='voo'?f.cava.fase:-1;if(vooF===0)alfa*=Math.max(0,Math.min(1,1-(f.z-160)/280));   // decolando: some no alto
  if(f.iframes>0&&f.esqT<=0&&Math.floor(L.t*20)%2&&f.vivo&&vooF<0)alfa*=.55;
  if(vooF===0||vooF===3){c.save();c.globalAlpha=alfa*(vooF===3?.7:.45);c.strokeStyle='#F4F1E6';c.lineWidth=2;c.beginPath();for(let i=0;i<5;i++){const ox=(i-2)*f.raio*.35,y0=f.y-f.z+(vooF===3?-f.raio*2.2:f.raio*.3);c.moveTo(f.x+ox,y0);c.lineTo(f.x+ox,y0+(vooF===3?-1:1)*(40+f.raio*.8)*(.6+.4*Math.sin(i*2.1)))}c.stroke();c.restore()}   // linhas de velocidade na subida e no mergulho
  // corpo entrando/saindo do chão (Dig), pulo da barrigada e o baque da queda: pose com antecipação, peso e assentamento
  const mv=corpoMov(f);peso(f,L.hitstop>0?0:dt,nome);
  if(f.salto){const s=f.salto,u=Math.min(1,s.t/s.tot);c.save();c.globalAlpha=(.12+.3*u)*alfa;c.fillStyle='#000';c.beginPath();c.ellipse(s.x1,s.y1,f.raio*(.45+.6*u),f.raio*(.16+.2*u),0,0,7);c.fill();c.restore()}
  // sombra
  const af=f.afundo||0;if(af<.05&&mv.terra<.3){
  CO.elipse(c,f.x,f.y,f.raio*1.02,f.raio*.36,'#05040A',.42*alfa*Math.max(.4,1-f.z/120));   // v172: sombra e anel em pixel art
  // anel do lado
  CO.elipse(c,f.x,f.y,f.raio*1.08,f.raio*.4,f.lado===0?L.dupla&&f!==L.f[0]?'#5BF0A0':'#19D3FF':'#FF3D6E',.8*alfa,true);if(L.dupla)marcaDupla(f,alfa);CO.circulo(c,f,L.hitstop>0?0:dt)}
  let tinta=null;if(f.trava>0&&f.poseT<.08&&(f.pose==='Caido'||f.pose==='Arremessado'||f.pose==='Hurt'))tinta='rgba(255,255,255,.85)';
  let jx=0,jy=0;if(f._sacode>0){f._sacode-=dt;jx=Math.sin(L.t*55)*4}
  {const im=f._imp;if(im){im.t+=dt;const u=im.t/im.d;if(u>=1)f._imp=null;else{   /* v134: impacto sofrido (só desenho) */
     const s=Math.sin(im.t*95)*[0,2.5,4.5,7][im.k]*(1-u),pop=Math.sin(Math.min(1,u*2.2)*Math.PI)*[0,2,4,7][im.k];jx+=Math.cos(im.a)*(s+pop);jy+=Math.sin(im.a)*(s+pop)*.5;
     if(!tinta||tinta.startsWith('rgba(255,255,255'))tinta=u<[.25,.35,.5][im.k-1]?'rgba(255,255,255,.95)':`rgba(255,60,60,${(.5*(1-(u-.3)/.7)).toFixed(3)})`}}
   const lg=f._lunge;if(lg){if(L.hitstop<=0)lg.t+=dt;const u=Math.min(1,lg.t/lg.d),w=1-u*u*(3-2*u);jx+=lg.dx*w;jy+=lg.dy*w;if(u>=1)f._lunge=null}}   /* v134: corpo a corpo encosta no alvo no instante do acerto */if(f.hp<=0){const a=f.choque>0&&vis.ko&&vis.ko.f===f?.45*(1-vis.ko.t/.6):0;if(a>.02)tinta=`rgba(255,240,90,${a.toFixed(3)})`}   /* v170: nocauteado por choque: um amarelo só, que some; não pisca */
   else if(f.choque>0){jx=Math.sin(L.t*47)*4;jy=Math.sin(L.t*61+1)*2.5;if(OPC.calmo){jx*=.3;jy*=.3;tinta='rgba(255,240,90,.35)'}else if(Math.floor(L.t*24)%2)tinta='rgba(255,240,90,.7)'}
  if(f._tinta&&f._tinta.t>0){const q=f._tinta;q.t-=dt;const u=Math.max(0,q.t/q.d),a=q.a*(u>.7?(1-u)/.3:u/.7);if(!tinta&&a>.02)tinta=`rgba(${q.r},${q.g},${q.b},${a.toFixed(3)})`}
  if(vis.ko&&vis.ko.f===f&&!OPC.calmo){const a=1-vis.ko.t/.16;if(a>.02)tinta=`rgba(255,255,255,${(a*.8).toFixed(3)})`}   // v170: só um lampejo no golpe final; o corpo cai com as cores dele
  if(f._mega){const m=f._mega;m.t+=dt;const p=m.t/m.d;if(p>=MEGA_TROCA&&!m.trocou){m.trocou=true;trocaForma(f);vis.tremor=Math.max(vis.tremor,.3);camPunch(.12,.18)}   // v155: fica branco dentro da esfera, troca a forma no clarão e a cor volta
    if(p>=1)f._mega=null;else{const a=p<.15?0:p<MEGA_TROCA?(p-.15)/(MEGA_TROCA-.15):p<MEGA_TROCA+.04?1:Math.max(0,1-(p-MEGA_TROCA-.04)/.2);if(a>.02){tinta=`rgba(255,255,255,${a.toFixed(3)})`;if(p<MEGA_TROCA&&p>.15&&Math.floor(L.t*30)%2)jx+=Math.sin(L.t*70)*2}}}
  {const mg=f.mega&&MEGAS[f.item];if(mg&&mg.semSpr&&!tinta){const h=COR_TIPO[mg.tipos[0]]||'#ffffff',r=parseInt(h.slice(1,3),16),g2=parseInt(h.slice(3,5),16),b=parseInt(h.slice(5,7),16);tinta=`rgba(${r},${g2},${b},${(.14+.06*Math.sin(L.t*5)).toFixed(3)})`}}   /* v150: Mega sem sprite próprio brilha na cor do tipo (v156: mais leve, o contorno e a aura fazem o resto) */
  if(f.tera&&!tinta){const dt0=L.t-(f._teraT??-9),h=COR_TIPO[f.tera]||'#ffffff',k=dt0<1?.75*Math.min(1,dt0/.5):.17+.06*Math.sin(L.t*4);tinta=dt0>=1&&dt0<1.25?`rgba(255,255,255,${(.95*(1-(dt0-1)/.25)).toFixed(3)})`:`rgba(${parseInt(h.slice(1,3),16)},${parseInt(h.slice(3,5),16)},${parseInt(h.slice(5,7),16)},${k.toFixed(3)})`}   /* v164 Terastal: corpo com a cor do cristal */
  if(f.fase>0){alfa*=.42;tinta='rgba(60,20,100,.55)'}   /* v128 fase: fantasma intangível */
  if(f.cava&&f.cava.modo==='sombra')tinta=`rgba(40,10,70,${(f.cava.fase===0?Math.min(1,f.cava.t/.2):Math.max(0,1-f.cava.t/.2))*.85})`;
  if(f.furia&&!tinta)tinta=`rgba(255,40,40,${(.25+.2*Math.sin(L.t*18)).toFixed(3)})`;   /* fúria: pulsa vermelho */
  if(f.cond==='frz')tinta='rgba(150,230,255,.55)';else if(f.cond==='par'&&f.hp>0&&Math.floor(L.t*8)%3===0)tinta='rgba(255,230,60,.45)';
  // rastro (afterimages) no avanço, na esquiva e quando é arremessado — como no anime
  {const rapido=f.dash||f.esqT>0||(f.arremesso&&Math.hypot(f.kx,f.ky)>200)||Math.hypot(f.kx,f.ky)>420;const R=f._rastro||(f._rastro=[]);
   if(rapido&&dt>0&&(!R.length||L.t-R[R.length-1].t>=.045))R.push({x:f.x,y:f.y-f.z,t:L.t});while(R.length&&L.t-R[0].t>.14)R.shift();if(R.length>3)R.shift();   // 13/12 só 3 cópias espaçadas (antes 8 grudadas, borrava)
   if(!(f.cava&&f.cava.modo==='rola'))R.forEach((q,i)=>desenhar(c,sp,nome,f.dir,f.poseT,q.x,q.y,S,loop,alfa*(.1+.2*i/R.length),f.lado===0?'rgba(25,211,255,.75)':'rgba(255,61,110,.75)'))}
  if(ent&&ent.tinta)tinta=ent.tinta;
  const hS=(SPRm.altCorpo?SPRm.altCorpo(sp,nome):sp.meta[nome].ay)*S,desce=af*hS*.55+mv.terra*hS*1.05+mv.senta,_h=f._hS=hS,_arr=(CO.arranca(f,L.hitstop>0?0:dt,TR,hS),CO.riscos(c,f,alfa),VO.fitas(c,f)),corta=af>.02||mv.terra>0||mv.senta>0;
  if(corta){c.save();c.beginPath();c.rect(f.x-400,f.y-f.z-900,800,900+(af>.02?af*hS*.08:3)-Math.min(0,mv.hop));c.clip()}
  if(mv.terra>0&&dt>0&&Math.random()<.35&&!(f.cava&&f.cava.agua))TR.lascas(f.x+(Math.random()-.5)*f.raio,f.y,1,.5);
  const pesoT=false; // sem esticar/achatar: deforma o pixel artif(pesoT){c.save();const fy=f.y-f.z+desce;c.translate(f.x,fy);c.scale(mv.sx,mv.sy);c.translate(-f.x,-fy)}
  if(OPC.calmo&&tinta&&tinta.startsWith('rgba(255,255,255,')&&!f._mega)tinta=`rgba(255,255,255,${Math.min(.28,parseFloat(tinta.slice(17))).toFixed(3)})`;   // v170: Reduced também vale para o corpo que acende
  if(f._gx||f._gy){jx+=Math.round(f._gx/3)*3;jy+=Math.round(f._gy/3)*3}
  let topoBola=null;if(f.cava&&f.cava.modo==='rola'){bolaPasso(f,L.hitstop>0?0:dt);topoBola=bolaDesenha(f,alfa,dt)}else{const dz=EF.deslocamento(f);if(dz){c.save();const fy=f.y-f.z;c.translate(f.x+(dz.dx||0),fy+(dz.dy||0));c.scale(dz.sx||1,dz.sy||1);c.translate(-f.x,-fy);if(dz.alfa!=null)alfa*=dz.alfa}
  if(ent&&ent.rev!=null){c.save();c.beginPath();const top=f.y-f.z-hS*1.3*ent.rev-2;c.rect(f.x-400,top,800,f.y-f.z+60-top);c.clip()}   // v119: a silhueta se forma de baixo para cima
  {const MX=f.x+(f._ax||0)+jx,MY=f.y-f.z-mv.hop+(f._ay||0)+jy+desce+(ent&&ent.dy||0)+(f.voo>0&&f.z>8?Math.sin(L.t*7+f.lado*2)*4:0),MD=f._dv??f.dir,MT=kq?kq.t:nome==='Walk'?(f._wf||0):tempoGolpe(sp,nome,f);   // v92: balança de leve no ar
   const mgS=megaSemSpr(f);if(mgS){megaAura(f,mgS,MY,hS,alfa);const k=MEGA_COR[mgS.tipos[0]]||MEGA_COR.NORMAL,pu=.55+.3*Math.sin(L.t*6);for(const [ox,oy] of [[-1,0],[1,0],[0,-1],[0,1]])desenhar(c,sp,nome,MD,MT,MX+ox*S,MY+oy*S,S,loop,alfa*pu,k[2])}   // v156: contorno na cor do tipo
   if(f._gig>0){GG.aro(c,f,sp,nome,MD,MT,MX,MY,S,loop,alfa);const b=GG.brilhoCorpo(f);if(b)tinta=b}CO.contorno(c,sp,nome,MD,MT,MX,MY,S,loop,alfa);desenhar(c,sp,nome,MD,MT,MX,MY,S,loop,alfa,tinta);f._ult=[sp,nome,MD,MT,MX,MY,S,loop];f._fant=alfa>.95&&!corta&&!dz&&!tinta?[sp,nome,MD,MT,MX,MY,S,loop]:null;
   if(mgS)megaParticulas(f,mgS,MY,hS,alfa)}
  if(ent&&ent.rev!=null){c.restore();if(ent.rev<1){c.save();c.globalCompositeOperation='lighter';c.fillStyle='#fff';c.beginPath();c.ellipse(f.x,f.y-f.z-hS*1.3*ent.rev,f.raio*1.2,2.2,0,0,7);c.fill();c.restore()}}
  if(dz)c.restore()}
  if(pesoT)c.restore();
  if(corta){c.restore();if(af>.02)superficie(f,af,alfa)}
  if(mv.terra>0)bordaBuraco(f,mv.terra);
  if(ent&&(ent.rev!=null||ent.tinta||ent.cai))return;   // v174: a barra só aparece com o Pokémon formado
  // barrinha de vida e reforços
  let by=f.y-f.z-sp.meta[nome].ay*S-14+af*hS;if(topoBola!=null)by=Math.min(by,topoBola-14);if(f._gig>.5)by-=GG.sobe(f);const w=90;
  c.fillStyle='rgba(9,12,24,.82)';c.beginPath();c.roundRect(f.x-w/2-2.5,by-2.5,w+5,12,6);c.fill();
  const fr=Math.max(0,f.hp/f.st.hp);if(fr>0){const lw=Math.max(7,w*fr),g=c.createLinearGradient(0,by,0,by+7);g.addColorStop(0,f.lado===0?'#7BEBFF':'#FF86A6');g.addColorStop(.45,f.lado===0?'#19D3FF':'#FF3D6E');g.addColorStop(1,f.lado===0?'#0E9FD0':'#CC2450');c.fillStyle=g;c.beginPath();c.roundRect(f.x-w/2,by,lw,7,3.5);c.fill()}
  let bx=f.x-w/2;for(const b of f.buffs){if(b.debuff)continue;c.fillStyle=COR_TIPO[b.tipo]||'#fff';c.beginPath();c.moveTo(bx+6,by-16);c.lineTo(bx+12,by-6);c.lineTo(bx,by-6);c.fill();bx+=15}
  for(const b of f.buffs){if(!b.debuff)continue;c.fillStyle='#FF5A5A';c.beginPath();c.moveTo(bx,by-16);c.lineTo(bx+12,by-16);c.lineTo(bx+6,by-6);c.fill();bx+=15}   // 13/12 atributo baixado: seta vermelha para baixo
  if(f.cond){c.font=`800 italic 15px ${FN}`;c.fillStyle={slp:'#9AA4B8',par:'#E9C21A',psn:'#C060E0',brn:'#EE8130',frz:'#76CFCB'}[f.cond];
    c.fillText({slp:'SLP',par:'PAR',psn:'PSN',brn:'BRN',frz:'FRZ'}[f.cond],f.x+w/2+6,by+9)}
  if(f.cond==='slp'){c.font=`800 italic 22px ${FN}`;c.fillStyle='rgba(255,255,255,.8)';c.fillText('z',f.x+20,by-20-Math.sin(L.t*3)*6);c.fillText('Z',f.x+34,by-38-Math.sin(L.t*3+1)*6)}
  if(f.cond==='brn')FX.chama(c,f.x,f.y-f.z-10,.3+.3*Math.sin(L.t*4)**2,L.t)}
// movimento do corpo com peso: antecipação antes de mergulhar no Dig, corpo entrando/saindo do buraco,
// escala no alto do pulo (mais perto da câmera) e o baque com mola quando a barrigada cai e assenta na cratera
const suave=q=>q*q*(3-2*q);
// peso no movimento (só desenho; sem esticar, achatar nem girar o sprite): passo com fase própria, virada com histerese,
// poeira nos passos, na freada, na derrapagem da virada e no pouso. Pesados levantam mais pó e fazem o chão tremer.
const CNT=window.__cnt={passo:0,freada:0,virada:0,pouso:0};
function peso(f,dt,nome){if(!dt||!f.vivo||f.sub||f.fora)return;const v=Math.hypot(f.vx,f.vy),ref=Math.max(60,f.vel||150),chao=(f.z||0)<2&&!f.salto&&!f.dash,pes=f.mob==='pesado',r=f.raio;
  const pode=(x,y)=>!TR.proibido(x,y);
  // ciclo do passo: avança com a distância percorrida, nunca salta de quadro quando a velocidade muda
  if(nome==='Walk')f._wf=(f._wf||0)+dt*Math.min(1.6,v/(ref*.9)+(f._pl>5?.85:.4));
  // virada: o rival só aceita a direção nova se ela durar um instante (evita piscar entre duas direções)
  if(f._da==null||!f.ia||f.dir===f._da){f._da=f.dir;f._dvT=0}else{f._dvT=(f._dvT||0)+dt;if(f._dvT>.07){f._da=f.dir;f._dvT=0}}
  // v170: e o corpo passa pelos desenhos do meio do caminho (meia-volta em 0,08 s), em vez de trocar de lado num quadro só. Golpe vira na hora.
  if(f._dv==null||nome!=='Walk'&&nome!=='Idle'){f._dv=f._da=f.dir;f._gt=0}else if(f._da!==f._dv){f._gt=(f._gt??.027)+dt;while(f._gt>=.027&&f._da!==f._dv){f._gt-=.027;const g=((f._da-f._dv+12)%8)-4;f._dv=(f._dv+(g>0?1:-1)+8)%8}}else f._gt=.027;
  // v170: arranque e freada: o corpo demora um tico a acompanhar os pés (só o desenho; sombra e área de acerto ficam no lugar)
  {const k=Math.min(1,dt*9);f._sv=f._sv||{x:f.vx,y:f.vy};f._sv.x+=(f.vx-f._sv.x)*k;f._sv.y+=(f.vy-f._sv.y)*k;const lim=q=>Math.max(-7,Math.min(7,q));f._gx=chao?lim((f._sv.x-f.vx)*.04):0;f._gy=chao?lim((f._sv.y-f.vy)*.022):0}
  if(chao&&nome==='Walk'&&f._anda===false&&v>ref*.3)amassa(f,3,.08);if(v<ref*.08)f._anda=false;else if(v>ref*.3)f._anda=true;
  if(!chao||f.mob==='voa'&&(f.z||0)>0){f._vP=v;return}
  // passos
  if(v>ref*.25){f._pd=(f._pd||0)+v*dt;const passo=r*(pes?1.9:1.5);if(f._pd>passo){f._pd-=passo;f._pe=!f._pe;const ox=-f.vy/v*r*.28*(f._pe?1:-1),oy=f.vx/v*r*.12*(f._pe?1:-1);
    if(pode(f.x+ox,f.y+oy)){TR.poeira(f.x+ox-f.vx/v*r*.3,f.y+oy,r*(pes?1.5:1.05),pes?4:2,pes?1:.75);CNT.passo++;if(pes)TR.lascas(f.x+ox,f.y+oy,1,.4)}}}
  // freada: vinha rápido e parou
  f._pk=Math.max(v,(f._pk||0)-ref*dt*2.4);const vP=f._pk;if(vP>ref*.6&&v<ref*.25&&f._ux!=null&&pode(f.x,f.y)){f._pk=0;CNT.freada++;amassa(f,3,.12);TR.poeira(f.x+f._ux*r*.55,f.y+f._uy*r*.2,r*(pes?.8:.55),pes?7:5,.9)}
  // derrapagem na virada brusca
  if(v>ref*.45){const ux=f.vx/v,uy=f.vy/v;if(f._ux!=null&&ux*f._ux+uy*f._uy<-.2&&L.t-(f._skT||-9)>.3&&pode(f.x,f.y)){f._skT=L.t;CNT.virada++;TR.poeira(f.x-ux*r*.4,f.y,r*.6,6,.9);TR.lascas(f.x,f.y,2,.5)}
    const k=Math.min(1,dt*8);f._ux=(f._ux??ux)+(ux-(f._ux??ux))*k;f._uy=(f._uy??uy)+(uy-(f._uy??uy))*k;const n=Math.hypot(f._ux,f._uy)||1;f._ux/=n;f._uy/=n}
  f._vP=v}
EF.hPoeira=(x,y,n,o)=>{const Q=TR.poeiras,i=Q.length;if(i>120)return;TR.poeira(x,y,(o.size||7)*4,Math.min(6,Math.ceil(n*.7)),.9);if(o.dir!=null)for(let k=i;k<Q.length;k++){const v=(o.speed||36)*(1.2+Math.random());Q[k].vx=Math.cos(o.dir)*v+(Math.random()-.5)*20;Q[k].vy=Math.sin(o.dir)*v*.5}};   // v170
// v170: 'amassa' = o corpo desce 1 a 3 pixels do desenho e volta (nada de esticar o sprite)
function amassa(f,px,d){f._am={px,d,t0:L.t}}
// v170: queda do nocaute: é jogado para trás num arco curto, bate no chão e fica caído. Quem tem o desenho Faint usa; os outros caem com o Hurt e deitam com o Sleep.
const QUEDA=.36;
function queda(f,sp,nome){const t=Math.max(0,L.t-(f.koT??L.t));if(sp.tem('Faint')){const tot=sp.meta.Faint.total/60;return{nome:'Faint',t:Math.min(tot-.001,t*Math.max(1,tot/.62))}}
  return t<QUEDA||!sp.tem('Sleep')?{nome,t}:{nome:'Sleep',t:0}}
function quedaMov(f){const q=f._ko,t=Math.max(0,L.t-(f.koT??L.t)),u=Math.min(1,t/QUEDA),d=34*q.k*(1-(1-u)*(1-u))+(t>QUEDA?6*q.k*Math.min(1,(t-QUEDA)/.12):0);
  if(u>=1&&!q.caiu){q.caiu=true;amassa(f,6,.16);if(!TR.proibido(f.x,f.y)){const r=f.raio;TR.poeira(f.x+q.dx*d,f.y+q.dy*d,r*1.2,f.mob==='pesado'?12:8,1.1);TR.lascas(f.x+q.dx*d,f.y,3,.6);IMP.queda(f.x+q.dx*d,f.y+q.dy*d+2,r)}vis.tremor=Math.max(vis.tremor,f.mob==='pesado'?.4:.22)}
  return{dx:q.dx*d,dy:q.dy*d,z:(f.z||0)>2?0:26*Math.sin(u*Math.PI)}}
function corpoMov(f){let terra=0,hop=0,sx=1,sy=1,senta=0;
  {const m=f._am;if(m){const u=(L.t-m.t0)/m.d;if(u>=1||u<0)f._am=null;else senta=Math.ceil(m.px*(1-u)/3)*3}}
  if(f.pose==='Hop'&&f._puT!=null&&f.z>0&&!(f._pl>8)){const p=L.t-f._puT;if(p>=0&&p<.05){hop=-f.z;senta=6}else if(p<.12){hop=-f.z*(1-(p-.05)/.07)}}   // v170: agacha antes de sair do chão

  if(f.esqT>0&&!(f.z>0)){const u=1-f.esqT/.28;hop=Math.max(hop,Math.sin(Math.PI*Math.min(1,Math.max(0,u)))*46);f._esqV=1}else if(f._esqV){f._esqV=0;f._am={t0:L.t,d:.16,px:7};TR.poeira(f.x,f.y,f.raio*.9,4,1)}   // v186: a esquiva é um salto de verdade, com queda e poeira
  if(f._arr!=null){const u=(L.t-f._arr)/.24;if(u>=0&&u<1&&!(f.z>0)&&!(f.esqT>0))hop=Math.max(hop,Math.sin(Math.PI*u)*15);else if(u>=1)f._arr=null}
  if(f.cava&&!f.cava.modo&&f.cava.fase===0){const u=Math.min(1,f.cava.t/.6);
    if(u<.3){const q=u/.3,b=Math.sin(q*Math.PI);hop=b*18;sy=1-.14*Math.sin(q*Math.PI*.5)+.18*b*(q>.5?1:0);sx=2-sy}
    else{const q=(u-.3)/.7;terra=suave(q);sx=1-.12*terra;sy=1+.08*terra}}
  const sp=f._saiT!=null?(L.t-f._saiT)/.5:9;if(sp<1){const q=1-Math.pow(1-sp,3);terra=Math.max(terra,1-q);hop=Math.sin(Math.min(1,sp*1.4)*Math.PI)*14;sy=1+.12*Math.sin(sp*Math.PI);sx=1-.08*Math.sin(sp*Math.PI)}
  if(f.salto){const k=1+f.z/650;sx*=k;sy*=k;const u=f.salto.t/f.salto.tot;if(u<.18){const q=Math.sin(u/.18*Math.PI*.5);sy*=1-.2*q;sx*=1+.14*q}else if(u<.3){const q=(u-.18)/.12;sy*=1+.16*Math.sin(q*Math.PI);sx*=1-.1*Math.sin(q*Math.PI)}if(u>.8){sy*=1+.12*(u-.8)/.2;sx*=1-.08*(u-.8)/.2}}
  const pz=f._pousaT!=null?L.t-f._pousaT:9;if(pz<.8){const s=Math.exp(-pz*6)*Math.cos(pz*20);sy*=1-.3*s;sx*=1+.24*s}if(pz<1.3&&f.z<=0&&f._pousaX!=null&&Math.hypot(f.x-f._pousaX,f.y-f._pousaY)<10)senta=12*Math.min(1,(1.3-pz)/.45);
  return {terra,hop,sx,sy,senta}}
// beira do buraco desenhada por cima do corpo que está entrando/saindo (a parte da frente do buraco cobre o corpo)
function bordaBuraco(f,k){const r=f.raio*.95,vul=L.mapa.lava;c.save();c.lineCap='round';
  c.strokeStyle='rgba(20,10,6,.65)';c.lineWidth=9;c.beginPath();c.ellipse(f.x,f.y+2,r,r*.48,0,.1,Math.PI-.1);c.stroke();
  c.strokeStyle=vul?'#4A3C36':'#B97E52';c.lineWidth=6;c.beginPath();c.ellipse(f.x,f.y,r,r*.46,0,.15,Math.PI-.15);c.stroke();
  c.strokeStyle=vul?'#6E5E58':'#E6B488';c.lineWidth=2;c.beginPath();c.ellipse(f.x,f.y-2,r*.96,r*.42,0,.4,Math.PI-.4);c.stroke();c.restore()}
// borda do líquido em volta de quem afundou: anel que ondula + bolhas (lava) ou respingos (água)
function superficie(f,af,alfa){const lava=f.fluido==='lava'||(!f.fluido&&L.mapa.lava),k=Math.min(1,af/.3),rx=f.raio*(.8+.25*k),t=L.t;c.save();c.globalAlpha=alfa;
  for(let i=0;i<2;i++){const ph=(t*1.4+i*.5)%1;c.globalAlpha=alfa*(1-ph)*.8*k;c.strokeStyle=lava?'#FFB347':'#BFF1FF';c.lineWidth=2;c.beginPath();c.ellipse(f.x,f.y,rx*(1+ph*.7),rx*.34*(1+ph*.7),0,0,7);c.stroke()}
  c.globalAlpha=alfa*.9*k;const g=c.createRadialGradient(f.x,f.y,1,f.x,f.y,rx);g.addColorStop(0,lava?'rgba(255,220,120,.9)':'rgba(200,245,255,.75)');g.addColorStop(1,lava?'rgba(255,90,10,0)':'rgba(40,150,230,0)');
  c.fillStyle=g;c.beginPath();c.ellipse(f.x,f.y,rx,rx*.34,0,0,7);c.fill();
  for(let b=0;b<4;b++){const ph=(t*(lava?1.1:1.6)+b*.25+f.lado*.13)%1,a=b*1.7+f.lado;c.globalAlpha=alfa*(1-ph)*k;c.fillStyle=lava?'#FFD27A':'#E6FAFF';
    c.beginPath();c.arc(f.x+Math.cos(a)*rx*.8,f.y+Math.sin(a)*rx*.25-ph*(lava?10:16),lava?2+ph*3:1.5+ph*2,0,7);c.fill()}
  c.restore()}
// terra levantada por quem cava: montinhos que somem em 1,6 s
function rastrosTerra(){const R=vis.rastros;if(!R)return;while(R.length&&L.t-R[0].t>1.6)R.shift();const vul=L.mapa.lava;
  c.save();for(const q of R){const a=1-(L.t-q.t)/1.6;for(let n=0;n<3;n++){const s=(q.s*7+n*.37)%1,ox=(s-.5)*18,oy=((s*5)%1-.5)*8,rr=5+s*6;
      c.globalAlpha=a*.9;c.fillStyle='rgba(35,18,8,.85)';c.beginPath();c.ellipse(q.x+ox,q.y+oy+2,rr+2,rr*.55+1,0,0,7);c.fill();
      c.fillStyle=vul?(n?'#4A3832':'#33241F'):(n?'#9C7448':'#6E4C2C');c.beginPath();c.ellipse(q.x+ox,q.y+oy-1,rr,rr*.55,0,0,7);c.fill()}}c.restore()}
// 13/12 v90 celular em pé: a arena (1600x900) não enche a tela alta; acima e abaixo dela fica uma arquibancada de estádio
// (desenhada uma vez num canvas de 1600x600 e ampliada 1,5 vez). Deitado ela nunca aparece.
let _arq=null;function arqCanvas(){const Q=1.5,W=2400,H=900,cv=document.createElement('canvas');cv.width=W/Q;cv.height=H/Q;const k=cv.getContext('2d');k.scale(1/Q,1/Q);let sd=917;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const ROUPA=['#E8423A','#2F7FE8','#F2C230','#3CB55A','#F08A2A','#B455D8','#EDEDED','#39415A','#E85AA8','#48C8D8'],PELE=['#F3C9A0','#D9A274','#A86E44','#6E4428','#F5D6B8'],CABELO=['#2A1C18','#5A3420','#1A1A22','#C89A4A','#8A3A24','#E8E0D0'];
  k.fillStyle='#1C2230';k.fillRect(0,0,W,H);const base=H-48;
  // degraus: espelho escuro, piso claro e a fileira de gente; de trás para a frente
  const n=Math.ceil((base+40)/38);for(let i=n;i>=0;i--){const y=base-i*38;k.fillStyle='#262D3D';k.fillRect(0,y-38,W,38);k.fillStyle='#3B4560';k.fillRect(0,y-15,W,15);k.fillStyle='#55628A';k.fillRect(0,y-15,W,3);
    for(let x=(i%2)*9+6;x<W;x+=18){if(r()>.7)continue;const cx=x+(r()-.5)*4,cy=y-24+(r()-.5)*3,ro=ROUPA[(r()*ROUPA.length)|0],pe=PELE[(r()*PELE.length)|0],ca=CABELO[(r()*CABELO.length)|0],br=r()<.12;
      k.fillStyle=ro;if(br){k.strokeStyle=ro;k.lineWidth=4;k.lineCap='round';k.beginPath();k.moveTo(cx-5,cy+8);k.lineTo(cx-9,cy-7);k.moveTo(cx+5,cy+8);k.lineTo(cx+9,cy-7);k.stroke()}
      k.beginPath();k.roundRect(cx-7,cy+4,14,17,6);k.fill();k.fillStyle=ca;k.beginPath();k.arc(cx,cy-2.4,6.6,0,7);k.fill();k.fillStyle=pe;k.beginPath();k.ellipse(cx,cy,5,5.2,0,0,7);k.fill();k.fillStyle=ca;k.beginPath();k.ellipse(cx,cy-4.6,5.6,2.8,0,0,7);k.fill()}}
  // escadas
  for(let x=240;x<W;x+=480){k.fillStyle='#4A5474';k.fillRect(x,0,34,base);k.fillStyle='#6B789A';for(let y=base-6;y>0;y-=12.7)k.fillRect(x,y,34,4);k.fillStyle='rgba(8,10,18,.45)';k.fillRect(x-3,0,3,base);k.fillRect(x+34,0,3,base)}
  // sombra da distância (longe = mais escuro)
  const gr=k.createLinearGradient(0,0,0,base);gr.addColorStop(0,'rgba(6,8,14,.9)');gr.addColorStop(.6,'rgba(6,8,14,.6)');gr.addColorStop(1,'rgba(6,8,14,.25)');k.fillStyle=gr;k.fillRect(0,0,W,base);
  // mureta, corrimão azul, luminárias e faixas vermelhas com a pokébola
  const mu=k.createLinearGradient(0,base,0,H);mu.addColorStop(0,'#D3D9E4');mu.addColorStop(.2,'#A5AEC0');mu.addColorStop(1,'#5E677A');k.fillStyle=mu;k.fillRect(0,base,W,48);k.fillStyle='#2A3142';k.fillRect(0,base-1.5,W,3);
  k.lineCap='round';k.strokeStyle='#1E4FC0';k.lineWidth=4;for(let x=10;x<W;x+=40){k.beginPath();k.moveTo(x,base-22);k.lineTo(x,base-2);k.stroke()}k.lineWidth=8;k.beginPath();k.moveTo(0,base-22);k.lineTo(W,base-22);k.stroke();k.strokeStyle='#5C93FF';k.lineWidth=3;k.beginPath();k.moveTo(0,base-24);k.lineTo(W,base-24);k.stroke();
  for(let x=132;x<W;x+=300){const g=k.createRadialGradient(x,base+24,2,x,base+24,42);g.addColorStop(0,'rgba(255,232,160,.8)');g.addColorStop(1,'rgba(255,224,138,0)');k.fillStyle=g;k.fillRect(x-42,base,84,48);k.fillStyle='#FFF1C4';k.beginPath();k.roundRect(x-13,base+16,26,15,6);k.fill()}
  for(let x=272;x<W;x+=600){k.fillStyle='#7E1220';k.beginPath();k.moveTo(x,base-106);k.lineTo(x+68,base-106);k.lineTo(x+68,base-2);k.lineTo(x+34,base-18);k.lineTo(x,base-2);k.closePath();k.fill();k.fillStyle='#D42C38';k.beginPath();k.moveTo(x+4,base-102);k.lineTo(x+64,base-102);k.lineTo(x+64,base-9);k.lineTo(x+34,base-23);k.lineTo(x+4,base-9);k.closePath();k.fill();
    const cx=x+34,cy=base-62;k.fillStyle='#fff';k.beginPath();k.arc(cx,cy,19,0,7);k.fill();k.fillStyle='#A81824';k.beginPath();k.arc(cx,cy,16,Math.PI,0);k.fill();k.fillStyle='#2A2F3A';k.fillRect(cx-16,cy-2,32,4);k.beginPath();k.arc(cx,cy,6.5,0,7);k.fill();k.fillStyle='#fff';k.beginPath();k.arc(cx,cy,3.6,0,7);k.fill()}
  return cv}
// v163: tela larga do celular deitado mostra mais que a arena: arquibancada também nas laterais
function arqLados(){if(!_arq)_arq=arqCanvas();const s=c.imageSmoothingEnabled;c.imageSmoothingEnabled=true;
  for(const l of [0,1]){c.save();if(l)c.translate(MW(),0);else{c.translate(0,MH());c.rotate(Math.PI)}c.rotate(Math.PI/2);c.drawImage(_arq,-400,-900,MH()+800,900);c.restore()}c.imageSmoothingEnabled=s}
function arquibancada(){if(!_arq)_arq=arqCanvas();const s=c.imageSmoothingEnabled;c.imageSmoothingEnabled=true;
  c.drawImage(_arq,-400,-900,MW()+800,900);   // em cima: a mureta encosta na borda de cima da arena
  c.save();c.translate(0,MH());c.scale(1,-1);c.drawImage(_arq,-400,-900,MW()+800,900);c.restore();   // embaixo: espelhada (mureta na borda de baixo)
  c.imageSmoothingEnabled=s}
// quem mergulhou (tipo Água na Tide Pool): sombra escura que anda sob a água + ondas e bolhas na superfície
function submerso(f){const t=L.t,r=f.raio;c.save();c.globalAlpha=.42;c.fillStyle='#06263A';c.beginPath();c.ellipse(f.x,f.y,r*.95,r*.42,0,0,7);c.fill();
  for(let i=0;i<2;i++){const ph=(t*1.2+i*.5)%1;c.globalAlpha=(1-ph)*.7;c.strokeStyle='#BFF1FF';c.lineWidth=2;c.beginPath();c.ellipse(f.x,f.y,r*(.7+ph*.8),r*.3*(1+ph*.8),0,0,7);c.stroke()}
  for(let b=0;b<3;b++){const ph=(t*1.7+b*.33+f.lado*.2)%1,a=b*2.1+t;c.globalAlpha=(1-ph)*.9;c.fillStyle='#E6FAFF';c.beginPath();c.arc(f.x+Math.cos(a)*r*.5,f.y+Math.sin(a)*r*.18-ph*12,1.5+ph*2,0,7);c.fill()}
  c.globalAlpha=.85;c.strokeStyle=f.lado===0?'#19D3FF':'#FF3D6E';c.lineWidth=2;c.setLineDash([6,6]);c.beginPath();c.ellipse(f.x,f.y,r*1.05,r*.4,0,0,7);c.stroke();c.restore()}
// quem está embaixo da terra: um morro que anda e solta terra
function montinho(f){if(f.cava&&f.cava.agua){poca(f);return}TR.bojo(c,f.x,f.y,f.raio*.95,L.t);c.save();c.globalAlpha=.55;c.strokeStyle=f.lado===0?'#19D3FF':'#FF3D6E';c.lineWidth=3;c.setLineDash([8,6]);c.beginPath();c.ellipse(f.x,f.y+4,f.raio*1.1,f.raio*.4,0,0,7);c.stroke();c.restore();   // v94: anel tracejado mostra de quem é o monte
const t=L.t,vul=L.mapa.lava;c.save();for(let k=0;k<5;k++){const ph=(t*3+k*.2)%1,a=k*1.3;c.globalAlpha=1-ph;c.fillStyle=TR._cor(f.x,f.y,-.1);c.beginPath();c.arc(f.x+Math.cos(a)*f.raio*.6*ph,f.y-6-ph*24+ph*ph*20,3,0,7);c.fill()}c.restore()}
// Wrap: anéis do corpo de quem prende enrolados no alvo, apertando
function enrolado(f){const por=f.preso&&f.preso.por;if(!por)return;const t=L.t,sq=1-.08*Math.abs(Math.sin(t*10)),rr=f.raio*1.05*sq,cy=f.y-f.z-f.raio*.55,base=COR_TIPO[por.tipos[0]]||'#999';
  const pedra=por.tipos.includes('ROCK')||por.tipos.includes('STEEL');const cor=pedra?'#9097A0':base;

  for(let volta=0;volta<2;volta++)for(let k=0;k<7;k++){const a=k/7*6.28+t*1.6+volta*.45,x=f.x+Math.cos(a)*rr,y=cy+volta*f.raio*.5-f.raio*.25+Math.sin(a)*rr*.32;if(Math.sin(a)<0&&volta===0)continue;
    c.save();c.fillStyle=cor;c.strokeStyle='rgba(20,20,26,.85)';c.lineWidth=2;c.beginPath();c.ellipse(x,y,f.raio*.3,f.raio*.22,a,0,7);c.fill();c.stroke();
    c.fillStyle='rgba(255,255,255,.35)';c.beginPath();c.ellipse(x-3,y-3,f.raio*.12,f.raio*.07,a,0,7);c.fill();c.restore()}}
// pilar que nasceu do chão (Stone Edge/Rock Tomb): sobe em 0,18 s com rachaduras na base
function pilarDesenho(p){const tt=L.t-p.nasce,u=Math.min(1,tt/.34),b=1.6,os=1+(b+1)*Math.pow(u-1,3)+b*Math.pow(u-1,2),resta=p.dura-tt,afunda=resta<.5?Math.max(0,resta/.5):1,
    H=(90+(p.id*37)%50)*Math.max(0,os)*afunda,r=p.r*(1.0+((p.id*13)%30)/100),incl=(((p.id*17)%11)-5)/40,vul=L.mapa.lava;
  let sd=(p.id*7919+13)%233280;const rn=()=>{sd=(sd*9301+49297)%233280;return sd/233280};c.save();
  // sombra e rachaduras da base ficam fora do recorte
  c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(p.x+8,p.y+3,r*1.3,r*.5,0,0,7);c.fill();
  if(u<1||afunda<1){c.beginPath();c.rect(p.x-r*3,p.y-400,r*6,400+r*.3);c.clip()}
  c.translate(p.x,p.y);c.transform(1,0,incl,1,0,0);c.translate(-p.x,-p.y);
  // silhueta de rocha lascada: bordas irregulares e ponta quebrada (cada pilar diferente)
  const L1=[],R1=[],n=5;for(let i=0;i<=n;i++){const v=i/n,w=r*(1-v*.45)*(.85+rn()*.3);L1.push([p.x-w+(rn()-.5)*6,p.y-H*v]);R1.push([p.x+w*(.9+rn()*.2)+(rn()-.5)*6,p.y-H*v])}
  const pico=[p.x+(rn()-.5)*r*.7,p.y-H-8-rn()*22],ombro=[p.x+(rn()-.2)*r*.5,p.y-H+4+rn()*8];
  const pal=vul?['#7A665E','#4A3A34','#1E1512']:['#F0C29C','#C27E5C','#6A3624'];
  c.beginPath();c.moveTo(L1[0][0],L1[0][1]);for(const q of L1)c.lineTo(q[0],q[1]);c.lineTo(pico[0],pico[1]);c.lineTo(ombro[0],ombro[1]);for(let i=n;i>=0;i--)c.lineTo(R1[i][0],R1[i][1]);c.closePath();
  c.fillStyle=pal[1];c.fill();c.strokeStyle='rgba(45,20,10,.9)';c.lineWidth=2.5;c.stroke();
  // face iluminada (esquerda) e face na sombra (direita), separadas por uma aresta torta
  const ar=[];for(let i=0;i<=n;i++)ar.push([p.x+(rn()-.6)*r*.35,p.y-H*i/n]);
  c.save();c.clip();c.fillStyle=pal[0];c.beginPath();c.moveTo(L1[0][0]-4,L1[0][1]);for(const q of L1)c.lineTo(q[0]-4,q[1]);c.lineTo(pico[0],pico[1]);for(let i=n;i>=0;i--)c.lineTo(ar[i][0],ar[i][1]);c.closePath();c.fill();
  c.fillStyle=pal[2];c.globalAlpha=.55;c.beginPath();c.moveTo(ombro[0],ombro[1]);for(let i=n;i>=0;i--)c.lineTo(R1[i][0]+4,R1[i][1]);for(let i=0;i<=n;i++)c.lineTo(ar[i][0]+r*.25,ar[i][1]);c.closePath();c.fill();c.globalAlpha=1;
  c.strokeStyle='rgba(60,26,12,.55)';c.lineWidth=1.5;c.beginPath();c.moveTo(ar[0][0],ar[0][1]);for(const q of ar)c.lineTo(q[0],q[1]);c.lineTo(pico[0],pico[1]);c.stroke();
  // estrias e lascas
  c.strokeStyle=vul?'rgba(255,120,40,.35)':'rgba(255,236,210,.4)';c.lineWidth=1.2;c.beginPath();for(let k=0;k<3;k++){const y=p.y-H*(.2+rn()*.6),x=p.x-r*(.3+rn()*.4);c.moveTo(x,y);c.lineTo(x+r*.25,y-6-rn()*8)}c.stroke();
  // base enterrada: terra empurrada na frente do pé
  c.fillStyle=vul?'#3A2C28':'#9C6A44';c.beginPath();c.ellipse(p.x,p.y+1,r*1.05,r*.32,0,0,Math.PI);c.fill();c.restore();
  if(p.estado===1){c.strokeStyle='rgba(20,10,6,.95)';c.lineWidth=2.5;c.beginPath();c.moveTo(p.x-r*.6,p.y-H*.8);c.lineTo(p.x+r*.1,p.y-H*.45);c.lineTo(p.x-r*.2,p.y-H*.1);c.stroke()}
  c.restore()}
// v106: obstáculo como figura separada (p.s = nome em MAPA.sprites): fica em pé por profundidade junto dos lutadores;
// quebrado some e deixa o resto (p.q) no chão. O fundo embaixo é chão limpo, então não precisa de remendo.
const SPR={};function figura(nome,ex){let d=MAPA.sprites&&MAPA.sprites[nome];if(!d)return null;if(ex)d=d[ex]||(d[ex]={...d,src:d.src.replace('.webp',ex+'.webp'),_m:undefined});d=CN.medidas(d)||(ex?null:d);if(!d)return null;   // v173: medidas e estado rachado (_r) vêm de figuras.js
  let im=SPR[d.src];if(!im){im=SPR[d.src]=new Image();im.src=d.src}
  return im.complete&&im.naturalWidth?{im,d}:null}
const pedraEm=e=>L.pedras.find(p=>p.s&&Math.abs(p.x-e.x)<2&&Math.abs(p.y-e.y)<2);
function objDesenho(p){const F=figura(p.s);if(!F)return;if(F.d.px){CN.objeto(c,p,F,L,figura);return}const {im,d}=F,w=(p.w||d.w),h=w*im.naturalHeight/im.naturalWidth,ax=d.ax??.5,ay=d.ay??.9;
  const tr=p._bateT&&L.t-p._bateT<.25?Math.sin((L.t-p._bateT)*70)*4*(1-(L.t-p._bateT)/.25):0;
  // copa/objeto alto: fica meio transparente quando alguém está atrás dele
  let al=p.a??1;if(d.alto&&L.f.some(f=>!f.fora&&f.y<p.y-4&&f.y>p.y-h*ay*.95&&Math.abs(f.x-p.x)<w*.42))al*=.5;
  if(!d.semSombra){c.fillStyle='rgba(20,14,6,.26)';c.beginPath();c.ellipse(p.x+w*.04,p.y+2,w*(d.alto?.22:.4),w*(d.alto?.07:.1),0,0,6.283);c.fill()}
  c.globalAlpha=al;if(p.flip){c.save();c.translate(p.x+tr,0);c.scale(-1,1);c.drawImage(im,-w*ax,p.y-h*ay,w,h);c.restore()}else c.drawImage(im,p.x-w*ax+tr,p.y-h*ay,w,h);c.globalAlpha=1;
  if(p.estado===1){c.save();c.strokeStyle='rgba(30,16,8,.8)';c.lineWidth=3;c.beginPath();let x=p.x-w*.18,y=p.y-h*ay*.7;c.moveTo(x,y);for(let i=0;i<4;i++){x+=w*.1;y+=((i%2)?-1:1)*h*.06+h*.05;c.lineTo(x,y)}c.stroke();c.restore()}}
function pedras(){for(const p of L.pedras){
  if(p.parte!=null)continue;if(p.s){if(p.estado===2&&p.q){const F=figura(p.q);if(F&&F.d.px)CN.restos(c,p,F);else if(F){const {im,d}=F,w=d.w,h=w*im.naturalHeight/im.naturalWidth;c.drawImage(im,p.x-w*(d.ax??.5),p.y-h*(d.ay??.75),w,h)}}continue}
  if(p.pilar){if(p.estado<2&&!PX.cobre({forma:'pilares'}))pilarDesenho(p);continue}
  if(p.nova&&p.estado<2){c.fillStyle='rgba(40,16,8,.35)';c.beginPath();c.ellipse(p.x+5,p.y+p.r*.35,p.r*1.15,p.r*.45,0,0,7);c.fill();pedraForma(c,p.x,p.y-p.r*.25,p.r*1.1,p.id*131+7)}
  if(p.estado===1){c.save();c.strokeStyle='rgba(40,18,10,.85)';c.lineWidth=2.5;c.beginPath();let x=p.x-p.r*.5,y=p.y-p.r*.6;c.moveTo(x,y);
    for(let i=0;i<4;i++){x+=p.r*.28;y+=((i%2)?-1:1)*p.r*.25+p.r*.12;c.lineTo(x,y)}c.moveTo(p.x,p.y-p.r*.3);c.lineTo(p.x-p.r*.3,p.y+p.r*.3);c.stroke();c.restore()}
  if(p.estado===2&&!p.nova){const im=remendo(p);if(im)c.drawImage(im,p.x-im.width/2,p.y-im.height/2)}}}
// v130: marcas de golpe no chão (L.solo) com contorno, cada uma desenhada uma vez e guardada (v175: em curvas)
const SOLO_PAL={gelo:{o:[43,95,134],b:[168,221,245],l:[216,244,255],w:[255,255,255],d:[111,174,214]},agua:{o:[24,66,104],b:[52,132,196],l:[112,184,236],w:[214,240,255],d:[36,100,160]}};
const SOLO_IMG=new Map();
function soloImg(s,q){const key=s.id+s.k+s.r+':'+q;let cv=SOLO_IMG.get(key);if(cv)return cv;if(SOLO_IMG.size>40)SOLO_IMG.clear();
  const r=s.r,E=.7,w=Math.ceil(r*2.6+24),h=Math.ceil(r*2.6*E+24),cx=w/2,cy=h/2,pal=SOLO_PAL[s.k]||SOLO_PAL.agua,gelo=s.k==='gelo',cor=(a,o=1)=>'rgba('+a.join()+','+o+')';
  let sd=(s.id*7919+13)%233280;const rn=()=>(sd=(sd*9301+49297)%233280)/233280;
  const bl=[[0,0,.82]];for(let i=0;i<8;i++){const a=i*.785+rn()*.6,d=r*(.38+rn()*.3);bl.push([Math.cos(a)*d,Math.sin(a)*d*E,.3+rn()*.22])}
  cv=document.createElement('canvas');cv.width=w;cv.height=h;const k=cv.getContext('2d'),forma=(m,dy=0)=>{k.beginPath();for(const [bx,by,br] of bl){const a=Math.max(2,r*br+m);k.moveTo(cx+bx+a,cy+by+dy);k.ellipse(cx+bx,cy+by+dy,a,a*E,0,0,6.2832)}k.fill()};
  k.fillStyle=cor(pal.o);forma(3);k.fillStyle=cor(gelo?pal.w:pal.l);forma(0);k.fillStyle=cor(pal.b);forma(-3.5,gelo?1.5:0);k.globalCompositeOperation='source-atop';
  if(gelo){const g=k.createLinearGradient(cx-r*.7,cy-r*.6,cx+r*.6,cy+r*.6);g.addColorStop(0,cor(pal.l,.95));g.addColorStop(.45,cor(pal.l,0));g.addColorStop(1,cor(pal.d,.5));k.fillStyle=g;forma(-3.5,1.5);
    k.lineCap='round';k.strokeStyle=cor(pal.d,.9);k.lineWidth=2;for(let n=0;n<6;n++){let a=n*1.047+rn()*.7,x=cx+(rn()-.5)*r*.3,y=cy+(rn()-.5)*r*.2;k.beginPath();k.moveTo(x,y);for(let j=0;j<4;j++){a+=(rn()-.5)*.9;x+=Math.cos(a)*r*.17;y+=Math.sin(a)*r*.17*E;k.lineTo(x,y)}k.stroke()}
    k.strokeStyle=cor(pal.w,.95);k.lineWidth=3.5;for(let n=0;n<5;n++){const x=cx+(rn()-.55)*r*1.1,y=cy+(rn()-.55)*r*E,z=5+rn()*6;k.beginPath();k.moveTo(x,y);k.lineTo(x+z,y-z*.8);k.stroke()}}
  else{const g=k.createRadialGradient(0,0,1,0,0,r*.85);g.addColorStop(0,cor(pal.d,1));g.addColorStop(1,cor(pal.d,0));k.save();k.translate(cx,cy);k.scale(1,E);k.fillStyle=g;k.beginPath();k.arc(0,0,r*.85,0,7);k.fill();k.restore();
    k.lineCap='round';k.strokeStyle=cor(pal.l,.75);k.lineWidth=2.2;for(const R of [q?.62:.48,q?.9:.76])for(let i=0;i<4;i++){const a=i*1.57+rn()*.5;k.beginPath();k.ellipse(cx,cy,r*R,r*R*E,0,a,a+.9+rn()*.35);k.stroke()}
    k.strokeStyle=cor(pal.w,.9);k.lineWidth=3;for(let n=0;n<4;n++){const x=cx+(rn()-.5)*r*1.1+(q?3:-3),y=cy+(rn()-.5)*r*E*.9;k.beginPath();k.moveTo(x,y);k.lineTo(x+4+rn()*6,y);k.stroke()}}
  SOLO_IMG.set(key,cv);return cv}
function soloDesenho(){if(!L.solo||!L.solo.length)return;c.save();c.imageSmoothingEnabled=true;
  for(const s of L.solo){const al=Math.min(1,(L.t-s.n)/.25,(s.t-L.t)/.8);if(al<=0)continue;const cv=soloImg(s,s.k==='agua'?Math.floor(L.t*2.5)%2:0);
    c.globalAlpha=al*(s.k==='agua'?.92:.94);c.drawImage(cv,s.x-cv.width/2,s.y-cv.height/2)}
  c.restore()}
function marca(m){c.save();c.globalAlpha=.75;let s=m.seed;const r=()=>{s=(s*9301+49297)%233280;return s/233280};
  if(m.tipo==='cratera'){const g=c.createRadialGradient(m.x,m.y,2,m.x,m.y,m.r);g.addColorStop(0,'rgba(60,24,14,.7)');g.addColorStop(1,'rgba(60,24,14,0)');c.fillStyle=g;c.beginPath();c.ellipse(m.x,m.y,m.r,m.r*.55,0,0,7);c.fill()}
  else if(m.tipo==='queimado'){const g=c.createRadialGradient(m.x,m.y,2,m.x,m.y,m.r);g.addColorStop(0,'rgba(30,10,5,.6)');g.addColorStop(1,'rgba(30,10,5,0)');c.fillStyle=g;c.beginPath();c.ellipse(m.x,m.y,m.r,m.r*.5,0,0,7);c.fill()}
  else if(m.tipo==='veneno'){const rr=m.r*1.25;const g=c.createRadialGradient(m.x,m.y,2,m.x,m.y,rr);g.addColorStop(0,'rgba(150,60,190,.55)');g.addColorStop(.75,'rgba(110,40,150,.35)');g.addColorStop(1,'rgba(110,40,150,0)');
    c.fillStyle=g;c.beginPath();c.ellipse(m.x,m.y,rr,rr*.5,0,0,7);c.fill();c.globalAlpha=.6;c.fillStyle='rgba(220,150,255,.8)';
    for(let k=0;k<4;k++){const ph=(L.t*.9+k*.25+m.seed)%1,bx=m.x+(r()-.5)*rr*1.2,by=m.y+(r()-.5)*rr*.45;c.beginPath();c.arc(bx,by-ph*6,2+ph*3,0,7);c.fill()}}
  else if(m.tipo==='molhado'){c.fillStyle='rgba(60,40,40,.28)';c.beginPath();c.ellipse(m.x,m.y,m.r,m.r*.5,0,0,7);c.fill()}
  else if(m.tipo==='gelo'){c.fillStyle='rgba(200,240,255,.4)';c.beginPath();c.ellipse(m.x,m.y,m.r,m.r*.5,0,0,7);c.fill()}
  c.strokeStyle='rgba(50,20,10,.6)';c.lineWidth=2;for(let i=0;i<5;i++){const a=r()*6.28;c.beginPath();c.moveTo(m.x,m.y);c.lineTo(m.x+Math.cos(a)*m.r*1.1,m.y+Math.sin(a)*m.r*.6);c.stroke()}
  c.restore()}
function marcaPedra(m){const p=Math.min(1,m.t/1.5),lav=L.mapa.evento==='erupcao';c.save();c.globalAlpha=.9;c.strokeStyle=lav?'#FF8A1E':'#FF3D6E';c.lineWidth=3;
  if(p>.7&&Math.floor(L.t*12)%2)c.globalAlpha=.4;c.beginPath();c.ellipse(m.x,m.y,m.R,m.R*.58,0,0,7);c.stroke();
  c.fillStyle=lav?'rgba(255,120,30,.35)':'rgba(255,61,110,.35)';c.beginPath();c.ellipse(m.x,m.y,m.R*(.15+.85*p),m.R*.58*(.15+.85*p),0,0,7);c.fill();c.restore()}
function pocaLava(p){const al=p.t<.3?p.t/.3:p.t>p.dur-3?Math.max(0,(p.dur-p.t)/3):1;if(al<=0)return;const r=p.r*1.35;c.save();
  // borda escura de crosta que cresce no fim, miolo laranja que pulsa, bolhas
  c.globalAlpha=Math.min(1,al*1.4)*.85;c.fillStyle='#2a120a';c.beginPath();c.ellipse(p.x,p.y,r*1.12,r*.62,0,0,7);c.fill();
  c.globalAlpha=al;c.fillStyle='#B8340A';c.beginPath();c.ellipse(p.x,p.y,r*.92,r*.5,0,0,7);c.fill();const g=c.createRadialGradient(p.x,p.y,2,p.x,p.y,r*.8);const pu=.85+.15*Math.sin(L.t*5+p.id);
  g.addColorStop(0,`rgba(255,200,90,${.85*pu})`);g.addColorStop(.5,'rgba(240,96,16,.8)');g.addColorStop(1,'rgba(150,30,0,0)');c.fillStyle=g;c.beginPath();c.ellipse(p.x,p.y,r*.85,r*.46,0,0,7);c.fill();
  c.strokeStyle='rgba(60,16,4,.55)';c.lineWidth=2;for(let k=0;k<4;k++){const a=k*1.6+p.id;c.beginPath();c.moveTo(p.x+Math.cos(a)*r*.2,p.y+Math.sin(a)*r*.1);c.quadraticCurveTo(p.x+Math.cos(a+.4)*r*.5,p.y+Math.sin(a+.4)*r*.28,p.x+Math.cos(a)*r*.75,p.y+Math.sin(a)*r*.4);c.stroke()}
  for(let k=0;k<5;k++){const ph=(L.t*.8+k*.2+p.id*.13)%1,a=k*1.3+p.id,bx=p.x+Math.cos(a)*r*.5,by=p.y+Math.sin(a)*r*.25;c.globalAlpha=al*(1-ph);c.fillStyle='#FFD27A';c.beginPath();c.arc(bx,by-ph*8,2+ph*4,0,7);c.fill()}
  c.restore()}
function pedraCaindo(m){if(L.mapa.evento==='erupcao'){bombaLava(m);return}const u=Math.min(1,(m.t-1.05)/.45),y=m.y-375*(1-u)*(1-u);
  c.fillStyle=`rgba(40,16,8,${.15+.3*u})`;c.beginPath();c.ellipse(m.x,m.y,m.R*(.4+.6*u),m.R*.5*(.4+.6*u),0,0,7);c.fill();
  pedraForma(c,m.x,y-m.R*.5,m.R*.9,Math.round(m.x*3+m.y))}
function bombaLava(m){const u=Math.min(1,(m.t-1.05)/.45),y=m.y-375*(1-u)*(1-u),R=m.R*.6;
  c.fillStyle=`rgba(40,10,0,${.15+.3*u})`;c.beginPath();c.ellipse(m.x,m.y,m.R*(.4+.6*u),m.R*.5*(.4+.6*u),0,0,7);c.fill();
  c.save();c.globalCompositeOperation='lighter';for(let k=6;k>=0;k--){const yy=y-R-k*14*(1-u*.5);c.globalAlpha=.12+.1*(6-k)/6;c.fillStyle=k>3?'#FF5A10':'#FFB040';c.beginPath();c.arc(m.x+(Math.random()-.5)*6,yy-k*6,R*(1-k*.08),0,7);c.fill()}
  const g=c.createRadialGradient(m.x,y-R,1,m.x,y-R,R*1.3);g.addColorStop(0,'#FFF2B0');g.addColorStop(.5,'#FF8A1E');g.addColorStop(1,'rgba(200,40,0,0)');c.globalAlpha=1;c.fillStyle=g;c.beginPath();c.arc(m.x,y-R,R*1.3,0,7);c.fill();c.restore()}
function avisos(){for(const f of L.f){const p=f.preparo;if(!p)continue;const g=p.g,u=1-p.t/p.tot,cor=g.cat==='S'?'255,200,60':'255,61,110';
  c.save();c.globalAlpha=.25+.35*u;c.fillStyle=`rgba(${cor},.35)`;c.strokeStyle=`rgba(${cor},.9)`;c.lineWidth=2;const a=f.mira;
  if(g.forma==='onda'||g.forma==='si'){c.beginPath();c.ellipse(f.x,f.y,g.alc*u,g.alc*.5*u,0,0,7);c.fill();c.beginPath();c.ellipse(f.x,f.y,g.alc,g.alc*.5,0,0,7);c.stroke()}
  else if(g.forma==='cone'){c.beginPath();c.moveTo(f.x,f.y);c.arc(f.x,f.y,g.alc,a-.75,a+.75);c.closePath();c.fill();c.stroke()}
  else if(g.forma==='area'){const o=L.outro(f),d=Math.min(Math.hypot(o.x-f.x,o.y-f.y),g.alc),x=f.x+Math.cos(a)*d,y=f.y+Math.sin(a)*d,R=g.raioA||120;c.beginPath();c.ellipse(x,y,R*u,R*.8*u,0,0,7);c.fill();c.beginPath();c.ellipse(x,y,R,R*.8,0,0,7);c.stroke()}
  else{const L2=g.forma==='melee'?g.alc*.9:g.forma==='dash'?g.alc:g.forma==='feixe'?g.alc:g.alc*.7,w=g.forma==='feixe'?g.larg*2:g.forma==='melee'?50:36;
    c.translate(f.x,f.y);c.rotate(a);c.beginPath();c.roundRect(0,-w/2,L2,w,w/2);c.stroke();c.beginPath();c.roundRect(0,-w/2,L2*u,w,w/2);c.fill()}
  c.restore()}}
// choque de golpes (10/12): clarão branco, anel nas cores dos dois tipos, raios de luz e faíscas lançadas
function choqueFx(e,p){const A=FX.pal(e.ta),B=FX.pal(e.tb),R0=e.grande?150:e.forte?100:62,R=R0*(.35+.65*Math.sqrt(p));   // v164: tudo em blocos de pixel (ambiente.js)
  if(p<.34)AMB.bolaChoque(c,e.x,e.y,R0*(.3+p*1.5),A,B,e.seed%6.28,e.t,1);
  if(p>.1)AMB.anelChoque(c,e.x,e.y,R*1.15,p<.5?3:2,A,B,p<.6?1:1-(p-.6)/.4)}
// luta de feixes: bola em blocos no ponto de contato, metade da cor de cada um, que cresce com o tempo da disputa
function lutaFx(){const [A,B]=L.duelo;const l=A&&A.feixe&&A.feixe.luta;if(!l||!B||!B.feixe)return;const x=l.x,y=l.y-(A.raio+B.raio)*.3,t=L.t,lt=Math.max(0,Math.min(6,+l.t||0)),ang=Math.atan2(B.y-A.y,B.x-A.x);
  AMB.bolaChoque(c,x,y,50+Math.sin(t*30)*7+lt*11,FX.pal(A.feixe.g.t),FX.pal(B.feixe.g.t),ang,t);
  const u=(t*2.2)%1;AMB.anelChoque(c,x,y,60+u*90+lt*10,1,FX.pal(A.feixe.g.t),FX.pal(B.feixe.g.t),1-u);vis.tremor=Math.max(vis.tremor,.18)}
// linhas de velocidade radiais na tela toda durante choques (vistas no Real Time Arena)
function linhasVel(dt){const l=L.duelo[0]&&L.duelo[0].feixe&&L.duelo[0].feixe.luta;vis.vel=Math.max(0,(vis.vel||0)-dt);if(l)vis.vel=Math.max(vis.vel,.15);if(vis.vel<=0)return;
  const wx=l?l.x:(vis.velX||800),wy=l?l.y-60:(vis.velY||450),cx=wx*CAM.zE+CAM.tx,cy=wy*CAM.zE+CAM.ty;c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=Math.min(1,vis.vel*4)*.55;c.strokeStyle='#fff';
  for(let k=0;k<34;k++){const a=Math.random()*6.28,r0=260+Math.random()*260,r1=r0+120+Math.random()*420;c.lineWidth=1+Math.random()*2.5;c.beginPath();c.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);c.lineTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);c.stroke()}c.restore()}
// Mega: troca o sprite do lutador pela forma (o convidado também chama isto pelo estado, se perder o evento)
function trocaForma(f){const sp=f.forma&&sprForma[f.forma];if(!sp||!sprTimes[f.lado])return;f._spr0??=sprTimes[f.lado][f.idx];sprTimes[f.lado][f.idx]=sp;if(L.f[f.lado]===f)spr[f.lado]=sp;montarHud()}
const temEsp=l=>!!(L&&L.times[l]&&L.times[l].some(f=>f.espOk||f.teraOk||f.gmaxOk));
// v164: MEGA ou TERA, conforme quem está em campo (ou o que já foi usado)
const rotEsp=l=>L.espUsado[l]?(L.times[l].some(f=>f.mega)?'MEGA':L.times[l].some(f=>f.tera)?'TERA':'GIGA'):L.f[l]&&L.f[l].espOk?'MEGA':L.f[l]&&L.f[l].gmaxOk?'GIGA':'TERA';
function efeito(e,p){switch(e.k){
  case 'mega':{const f=e.f,x=f.x,y=f.y-(f.z||0)-f.raio*.9,R0=f.raio,cores=['#FF5BD0','#FFD23F','#4FE3FF','#9B7BFF'];c.save();c.globalCompositeOperation='lighter';   // 13/12 v113: raios fecham, clarão só em volta, anéis e faíscas abrem (sem flash de tela)
    if(p<.42){const q=p/.42;for(let k=0;k<10;k++){const ang=k/10*6.283+q*2.4,r1=R0*(3.4-q*2.4),r2=R0*(4.4-q*2.6);c.globalAlpha=.25+.6*q;c.strokeStyle=cores[k%4];c.lineWidth=3+q*3;
        c.beginPath();c.moveTo(x+Math.cos(ang)*r1,y+Math.sin(ang)*r1*.7);c.lineTo(x+Math.cos(ang)*r2,y+Math.sin(ang)*r2*.7);c.stroke()}
      const Rg=R0*(2.4-q*1.1),rg=c.createRadialGradient(x,y,0,x,y,Rg);rg.addColorStop(0,`rgba(255,250,235,${.25+.55*q})`);rg.addColorStop(1,'rgba(255,250,235,0)');c.globalAlpha=1;c.fillStyle=rg;c.beginPath();c.arc(x,y,Rg,0,7);c.fill()}
    if(p>=.38&&p<.7){const q=(p-.38)/.32,R=R0*(1.6+q*2.2),rg=c.createRadialGradient(x,y,0,x,y,R);rg.addColorStop(0,`rgba(255,255,255,${(1-q)*.7})`);rg.addColorStop(.5,`rgba(255,236,190,${(1-q)*.35})`);rg.addColorStop(1,'rgba(255,236,190,0)');c.globalAlpha=1;c.fillStyle=rg;c.beginPath();c.arc(x,y,R,0,7);c.fill()}
    for(let k=0;k<3;k++){const q=(p-.4)*1.9-k*.16;if(q<=0||q>=1)continue;const r=R0*(.8+q*3);c.globalAlpha=(1-q)*.9;c.lineWidth=7*(1-q)+2;
      const g=c.createLinearGradient(x-r,y-r,x+r,y+r);g.addColorStop(0,'#FF5BD0');g.addColorStop(.5,'#FFD23F');g.addColorStop(1,'#4FE3FF');c.strokeStyle=g;c.beginPath();c.ellipse(x,y,r,r*.62,0,0,7);c.stroke()}
    if(p>=.4){const q=(p-.4)/.6;for(let k=0;k<12;k++){const ang=k/12*6.283+.3,d=R0*(1+q*3.6),s=(1-q)*7+1;c.globalAlpha=1-q;c.fillStyle=cores[k%4];const px=x+Math.cos(ang)*d,py=y+Math.sin(ang)*d*.7;
        c.beginPath();c.moveTo(px,py-s);c.lineTo(px+s*.6,py);c.lineTo(px,py+s);c.lineTo(px-s*.6,py);c.fill()}}
    c.restore();break}
  case 'choque':choqueFx(e,p);break;
  case 'impacto':FX.impacto(c,e.x,e.y,p,e.tipo,e.forte);break;
  case 'corte':{const f=e.f;FX.corte(c,f.x+Math.cos(e.ang)*f.raio*.8,f.y-f.raio*.6+Math.sin(e.ang)*f.raio*.5,e.ang,f.raio*1.3,p,e.tipo);break}
  case 'onda':FX.onda(c,e.x,e.y,e.R,p,e.tipo);break;
  case 'aura':FX.aura(c,e.f.x,e.f.y,p,e.tipo);break;
  case 'quebra':FX.quebra(c,e.x,e.y,e.r,p);break;
  case 'cone':{const f=e.f,P=FX.pal(e.tipo);c.save();c.globalCompositeOperation='lighter';for(let k=0;k<26;k++){const u=((k*37)%100)/100*p,a=e.ang+(((k*53)%100)/100-.5)*1.1;
    const g=c.createRadialGradient(0,0,0,0,0,10+u*40);const x=f.x+Math.cos(a)*e.R*u,y=f.y-f.raio*.5+Math.sin(a)*e.R*u;c.globalAlpha=(1-p)*.5;
    c.fillStyle=P[1];c.beginPath();c.arc(x,y,8+u*28,0,7);c.fill()}c.restore();break}
  case 'relampago':{c.save();c.globalCompositeOperation='lighter';c.strokeStyle='#FFF7A0';c.shadowColor='#FFE84A';c.shadowBlur=18;
    for(const [w,a] of [[7,.5],[3,1]]){c.globalAlpha=a*(1-p);c.lineWidth=w;c.beginPath();c.moveTo(e.x0,e.y0);const n=9;
      for(let i=1;i<=n;i++){const u=i/n;c.lineTo(e.x0+(e.x1-e.x0)*u+(i<n?(Math.random()-.5)*26:0),e.y0+(e.y1-e.y0)*u+(i<n?(Math.random()-.5)*26:0))}c.stroke()}
    c.restore();break}}}
// 13/12 clima na tela: véu leve da cor do clima + partículas (chuva, areia, granizo) ou raios de sol; entra e sai devagar (sem clarão)
function climaTela(dt){const cl=L&&L.clima&&L.clima.c;vis.climaA=Math.max(0,Math.min(1,(vis.climaA||0)+(cl?dt:-dt)*1.2));if(cl)vis.climaC=cl;const A=vis.climaA,k=vis.climaC;if(A<=0||!k)return;
  c.save();c.setTransform(1,0,0,1,0,0);const t=L.t,W=VW,H=VH;
  c.fillStyle={chuva:`rgba(25,45,95,${.24*A})`,sol:`rgba(255,180,70,${.09*A})`,areia:`rgba(190,150,80,${.26*A})`,granizo:`rgba(200,225,255,${.12*A})`}[k];c.fillRect(0,0,W,H);
  const hs=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
  if(k==='chuva'){c.strokeStyle=`rgba(205,225,255,${.8*A})`;c.lineWidth=2;c.beginPath();for(let i=0;i<200;i++){const v=900+hs(i+7)*500,x=((hs(i)*W*1.3+t*v*.25)%(W*1.3))-W*.15,y=(hs(i+3)*H+t*v)%(H+40)-20;c.moveTo(x,y);c.lineTo(x-9,y+30)}c.stroke()}
  else if(k==='granizo'){c.fillStyle=`rgba(245,252,255,${.95*A})`;for(let i=0;i<130;i++){const v=380+hs(i+5)*260,x=((hs(i)*W*1.2+t*60)%(W*1.2))-W*.1,y=(hs(i+9)*H+t*v)%(H+20)-10,r=1.4+hs(i+2)*1.6;c.beginPath();c.arc(x,y,r,0,7);c.fill()}}
  else if(k==='areia'){c.fillStyle=`rgba(235,200,130,${.85*A})`;for(let i=0;i<220;i++){const v=700+hs(i+1)*600,x=(hs(i)*W*1.2+t*v)%(W*1.2)-W*.1,y=(hs(i+4)*H+Math.sin(t*2+i)*14)%H,r=1+hs(i+6)*2.5;c.beginPath();c.ellipse(x,y,r*1.5,r*.42,.05,0,7);c.fill()}}
  else if(k==='sol'){c.globalCompositeOperation='lighter';const g=c.createRadialGradient(W*.12,-H*.1,0,W*.12,-H*.1,Math.max(W,H)*.9);g.addColorStop(0,`rgba(255,215,130,${.32*A})`);g.addColorStop(1,'rgba(255,200,120,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
    c.fillStyle=`rgba(255,235,180,${.08*A})`;for(let i=0;i<5;i++){const a=.55+i*.12+Math.sin(t*.4+i)*.02;c.beginPath();c.moveTo(W*.12,-H*.1);c.lineTo(W*.12+Math.cos(a-.03)*W*2,-H*.1+Math.sin(a-.03)*W*2);c.lineTo(W*.12+Math.cos(a+.03)*W*2,-H*.1+Math.sin(a+.03)*W*2);c.closePath();c.fill()}}
  c.restore()}
function numeros(dt){c.save();c.setTransform(1,0,0,1,0,0);   // textos em coordenadas de TELA: tamanho fixo e presos à faixa útil, com qualquer zoom
  // v176: cada texto novo procura um lugar livre acima dos que já estão na tela (antes o dano, o nome da habilidade e o estado saíam um por cima do outro)
  c.textAlign='center';c.lineJoin='round';const N=vis.nums;for(let i=N.length-1;i>=0;i--){const n=N[i];n.t+=dt;if(n.t>(n.d||(n.peq?.9:.8)))N.splice(i,1)}
  const fonte=n=>n.gp?`800 italic 27px ${FN}`:n.disc?`700 italic 15px ${FN}`:n.caixa!=null?`800 italic 22px ${FN}`:n.peq?`800 italic 23px ${FN}`:`800 italic ${n.tam||(n.grande?54:40)}px ${FN}`,postos=[];
  for(const n of N){if(n.t<0)continue;if(n.seg&&!n.seg.fora){n.x=n.seg.x;n.y=n.seg.y-(n.seg.z||0)-(n.gp?Math.max(n.seg.raio*2.6,n.seg._hS||0)+62:n.seg.raio*2.6)}const X=Math.max(CAM_FAIXA.x0+60,Math.min(CAM_FAIXA.x1-60,n.x*CAM.zE+CAM.tx)),y=Math.max(CAM_FAIXA.y0+25,Math.min(CAM_FAIXA.y1,(n.y-(n.gp?0:Math.min(30,n.t*36)))*CAM.zE+CAM.ty))+(n.dy||0);
    if(n._w==null){c.font=fonte(n);n._w=c.measureText(n.txt).width+(n.tag?40:0);n._h=(n.gp?38:n.disc?19:n.caixa!=null?32:n.peq?22:(n.tam||(n.grande?54:40))*.8)+3;n._s=0;for(let k=0;k<8;k++){const o=postos.find(p=>Math.abs(p.X-X)<(p.w+n._w)/2+4&&y-n._s>p.y-p.h&&y-n._s-n._h<p.y);if(!o)break;n._s=y-(o.y-o.h)+2}}
    n._X=X;n._Y=y-n._s;postos.push({X,y:n._Y,w:n._w,h:n._h})}
  for(const n of [...N].sort((a,b)=>(a.peq||a.caixa!=null?1:0)-(b.peq||b.caixa!=null?1:0))){if(n.t<0||n._X==null)continue;const d=n.d||(n.peq?.9:.8),u=n.t/d,X=n._X,y=n._Y,al=u<.7?1:(1-u)/.3;c.globalAlpha=al;
  const zz=n.disc?1:n.t<.16?1+(1-n.t/.16)**2*(n.tam>60?1.3:n.grande?.9:.6):1;const sx=n.treme&&n.t<.5?Math.sin(n.t*90)*5*(1-n.t*2):0;if(zz!==1){c.save();c.translate(X,y);c.scale(zz,zz);c.translate(-X,-y)}
  c.font=fonte(n);
  if(n.gp){const w=n._w+40,x0=X-w/2,q0=y-29;c.fillStyle='rgba(13,12,22,.88)';c.beginPath();c.roundRect(x0,q0,w,38,11);c.fill();c.lineWidth=2.5;c.strokeStyle=n.ct;c.stroke();c.fillStyle=n.ct;c.beginPath();c.roundRect(x0,q0,10,38,[11,0,0,11]);c.fill();c.fillStyle='#fff';c.fillText(n.txt,X+4,y);if(zz!==1)c.restore();continue}
  if(n.caixa!=null&&n.disc){c.globalAlpha=al*.85;const w=n._w+16;c.fillStyle='rgba(16,14,26,.72)';
    c.beginPath();c.roundRect(X-w/2,y-15,w,20,6);c.fill();c.fillStyle=n.caixa===0?'#19D3FF':'#FF3D6E';c.beginPath();c.roundRect(X-w/2,y-15,4,20,[6,0,0,6]);c.fill();c.fillStyle='#fff';c.fillText(n.txt,X+1,y);if(zz!==1)c.restore();continue}
  if(n.caixa!=null){const w=n._w+30;c.fillStyle='rgba(16,14,26,.86)';
    c.beginPath();c.roundRect(X-w/2,y-24,w,34,10);c.fill();c.fillStyle=n.caixa===0?'#19D3FF':'#FF3D6E';c.beginPath();c.roundRect(X-w/2,y-24,5,34,[10,0,0,10]);c.fill();c.fillStyle='#fff';c.fillText(n.txt,X,y);if(zz!==1)c.restore();continue}
  const tam=n.tam||(n.peq?23:n.grande?54:40),Xs=X+sx;c.lineWidth=n.peq?5:tam>60?12:8;c.strokeStyle='#140E1C';
  c.globalAlpha=al*.45;c.strokeText(n.txt,Xs+1,y+(tam>40?5:3));c.globalAlpha=al;c.strokeText(n.txt,Xs,y);
  if(n.peq)c.fillStyle=n.cor;else{const g=c.createLinearGradient(0,y-tam*.72,0,y);g.addColorStop(0,'#FFFFFF');g.addColorStop(.42,'#FFFFFF');g.addColorStop(1,n.cor);c.fillStyle=g}c.fillText(n.txt,Xs,y);
  if(n.tag){const w=c.measureText(n.txt).width,ts=Math.round(tam*.5);c.font=`800 italic ${ts}px ${FN}`;c.textAlign='left';c.lineWidth=6;c.strokeText(n.tag.txt,Xs+w/2+6,y-tam*.26);c.fillStyle=n.tag.cor;c.fillText(n.tag.txt,Xs+w/2+6,y-tam*.26);c.textAlign='center'}
  if(zz!==1)c.restore()}c.restore()}
function banner(dt){const b=vis.banner;if(!b)return;b.t+=dt;if(b.t>3.4){vis.banner=null;return}const al=b.t<.2?b.t/.2:b.t>3?(3.4-b.t)/.4:1;
  c.save();c.globalAlpha=al;c.textAlign='center';c.fillStyle='rgba(11,14,20,.85)';c.beginPath();c.roundRect(VW/2-240,118+OY,480,64,16);c.fill();c.fillStyle='#FF3D6E';c.fillRect(VW/2-240,118+OY,6,64);
  c.font=`800 italic 36px ${FN}`;c.fillStyle='#fff';c.fillText(`${b.txt}  0:0${Math.max(0,Math.ceil(3-b.t))}`,VW/2,162+OY);c.restore()}


// ---------- apresentação: entrada, nome do golpe, combo, nocaute ----------
const FONTE=FN;
const px3=v=>Math.round(v/3)*3;
// v174: Pokébola arremessada pelo treinador, abertura e recolhida: desenho em arremesso.js
function entrada(f,dt){const en=f._ent,esp=L.rede&&L.rede.espera;if(!esp)en.t+=dt;if(en.t>=en.d){f._ent=null;return null}
  if(!esp&&!en.jogou&&en.t>-AR.SOLTA&&en.d>=1){en.jogou=1;AR.acao(f.lado,'joga','GO, '+f.nome.toUpperCase()+'!')}
  const r=AR.entrada(c,f,en,som,VIS);if((en.abriu||en.bateu)&&en.d>=1&&!en.gritou){en.gritou=1;if(!L.previa)grito(f.dex)}return r}
function recolhidos(dt){const V=vis.recolhe;if(!V||!V.length)return;for(let i=V.length-1;i>=0;i--){const q=V[i];q.t+=dt;if(q.t>=q.d){V.splice(i,1);continue}AR.recolher(c,q,tinta=>desenhar(c,q.sp,'Idle',q.dir,0,q.x,q.y,S,true,1,tinta),q.sp.meta.Idle.ay*S,L.t+q.t)}}
function hexA(h,a){const n=parseInt(h.slice(1),16);return `rgba(${n>>16},${(n>>8)&255},${n&255},${Math.max(0,a).toFixed(3)})`}
// nome do golpe forte atravessando a tela (~1 s), vindo do lado de quem atacou
// v186: placa com o nome do golpe, sempre no mesmo lugar: a sua à esquerda, a do rival à direita. Enquanto o rival prepara, a placa dele enche
function placas(dt){if(!L||L.previa||L.dupla||koAtivo())return;const ep=VW<1000,eq=L.times.some(t=>t.length>1),Y=ep?PALCO_T+(eq?282:146):TQ()?(eq?242:150):(eq?578:654);   // com time, abaixo (no PC, acima) dos ícones da equipe
 
  for(const f of L.f){const p=f.preparo;if(p&&p.g)vis.placa[f.lado]={txt:GG.nomeMax(f,p.g).toUpperCase(),ct:COR_TIPO[p.g.t]||'#fff',t:.12,d:1.8,f,g:p.g,enche:1-p.t/p.tot}}
  for(let l=0;l<2;l++){const b=vis.placa[l];if(!b)continue;b.t+=dt;if(b.f.fora||b.f.hp<=0||b.t>b.d){vis.placa[l]=null;continue}
    const ent=Math.min(1,b.t/.12),al=b.t>b.d-.3?(b.d-b.t)/.3:1,H=ep?50:54,dir=l?1:-1;c.save();c.globalAlpha=al;c.textAlign='left';let fs=ep?32:34;c.font=`800 italic ${fs}px ${FN}`;let w=c.measureText(b.txt).width;const mx=ep?350:430;if(w>mx){fs=Math.floor(fs*mx/w);c.font=`800 italic ${fs}px ${FN}`;w=c.measureText(b.txt).width}
    const W=w+52,x=(l?VW-(ep?18:26+PALCO_R)-W:(ep?18:26+PALCO_L))+(1-ent)*dir*70;c.fillStyle='rgba(13,12,22,.9)';c.beginPath();c.roundRect(x,Y,W,H,13);c.fill();
    if(b.enche!=null&&b.t<.2){c.save();c.clip();c.globalAlpha=al*.55;c.fillStyle=b.ct;c.fillRect(l?x+W*(1-b.enche):x,Y,W*b.enche,H);c.restore()}
    c.lineWidth=3;c.strokeStyle=b.ct;c.beginPath();c.roundRect(x,Y,W,H,13);c.stroke();c.fillStyle=b.ct;c.beginPath();c.roundRect(l?x+W-12:x,Y,12,H,l?[0,13,13,0]:[13,0,0,13]);c.fill();c.fillStyle='#fff';c.fillText(b.txt,x+(l?20:30),Y+H/2+fs*.35);c.restore()}}
function golpeBig(dt){const b=vis.golpeBig;if(!b)return;b.t+=dt;if(b.t>=b.d){vis.golpeBig=null;return}if(koAtivo())return;
  const t=b.t,ent=Math.min(1,t/.13),sai=b.d-t<.22?(b.d-t)/.22:1,al=Math.min(1,t/.05)*sai,dir=b.lado===0?-1:1,off=Math.pow(1-ent,2)*dir*420,cy=206+OY,H=b.ult?132:112;
  let fs=b.ult?112:92;c.save();c.font=`800 italic ${fs}px ${FONTE}`;let w=c.measureText(b.txt).width;if(w>VW-420){fs=Math.floor(fs*(VW-420)/w);c.font=`800 italic ${fs}px ${FONTE}`;w=c.measureText(b.txt).width}
  c.globalAlpha=al;c.translate(off+(dir*-1)*(1-sai)*60,0);c.textAlign='center';c.lineJoin='round';const L0=VW/2-w/2-70,R0=VW/2+w/2+70,k=26;
  c.beginPath();c.moveTo(L0+k,cy-H/2);c.lineTo(R0+k,cy-H/2);c.lineTo(R0-k,cy+H/2);c.lineTo(L0-k,cy+H/2);c.closePath();c.fillStyle='rgba(11,14,20,.84)';c.fill();
  c.fillStyle=b.cor;c.beginPath();c.moveTo(L0+k,cy-H/2);c.lineTo(R0+k,cy-H/2);c.lineTo(R0+k-3,cy-H/2+7);c.lineTo(L0+k-3,cy-H/2+7);c.fill();c.beginPath();c.moveTo(L0-k,cy+H/2);c.lineTo(R0-k,cy+H/2);c.lineTo(R0-k+3,cy+H/2-7);c.lineTo(L0-k+3,cy+H/2-7);c.fill();
  const ty=cy+fs*.34;c.fillStyle=b.cor;c.fillText(b.txt,VW/2+6,ty+6);c.lineWidth=9;c.strokeStyle='#0B0E14';c.strokeText(b.txt,VW/2,ty);c.fillStyle='#fff';c.fillText(b.txt,VW/2,ty);
  if(b.ult){c.font=`800 italic 24px ${FONTE}`;c.fillStyle=b.cor;c.textAlign='left';c.fillText('ULTIMATE',L0+k+10,cy-H/2+34)}c.restore()}
// contador de combo do lado de quem bate (some 1,6 s depois do último acerto)
function combos(dt){if(L&&L.previa)return;for(let l=0;l<2;l++){const b=vis.combo[l];if(!b)continue;b.t+=dt;if(b.t>1.6||b.f.hp<=0||!b.f.vivo&&b.f.fora){vis.combo[l]=null;continue}if(koAtivo())continue;
  const f=b.f,al=b.t>1.25?(1.6-b.t)/.35:1,pop=b.t<.16?1+(1-b.t/.16)*.7:1,lado=f.x<b.alvo.x?-1:1;
  const X=VW<1000?(l===0?120:VW-120):(l===0?215+PALCO_L:TQ()?VW-480-PALCO_R:VW-215-PALCO_R),tela=q=>{const z=CAM.zE||1;return{x:q.x*z+CAM.tx,y:(q.y-(q.z||0)-(q.raio||30))*z+CAM.ty}},perto=(y,m)=>L.f.some(q=>{if(!q||q.fora||!q.vivo)return false;const s=tela(q);return Math.abs(s.x-X)<150+m&&Math.abs(s.y-y)<120+m});
  if(VW<1000&&(b._y==null||perto(b._y,0)&&b.t<.05)){const op=[620,440,790].map(y=>y+OY);b._y=op.find(y=>!perto(y,40))??op.find(y=>!perto(y,0))??op[0]}   // v170: em pé, escolhe a altura livre
  const Y=VW<1000?b._y:TQ()&&l?355:430,tapa=perto(Y,-20);b._a=(b._a??1)+((tapa?.3:1)-(b._a??1))*Math.min(1,dt*10);   // posição fixa na lateral do lado de quem bate: nunca cobre o lutador no meio da luta
  const cor=b.n>=6?'#FF3D6E':b.n>=4?'#C8FF2E':'#FFFFFF',lc=l===0?'#19D3FF':'#FF3D6E',tam=Math.min(150,96+b.n*7);
  c.save();c.globalAlpha=al*b._a;c.translate(X,Y);c.scale(pop,pop);c.textAlign='center';c.lineJoin='round';c.rotate(-.05);
  c.fillStyle='rgba(11,14,20,.78)';c.beginPath();c.moveTo(-96,-tam*.78);c.lineTo(104,-tam*.78);c.lineTo(88,tam*.52);c.lineTo(-112,tam*.52);c.closePath();c.fill();c.fillStyle=lc;c.fillRect(-100,-tam*.78,6,tam*1.3);
  c.font=`800 italic ${tam}px ${FONTE}`;c.lineWidth=9;c.strokeStyle='#0B0E14';c.strokeText(b.n,0,tam*.1);c.fillStyle=cor;c.fillText(b.n,0,tam*.1);
  c.font=`800 italic 44px ${FONTE}`;const tx=b.n>=4?'COMBO!':'COMBO';c.lineWidth=6;c.strokeText(tx,0,tam*.1+46);c.fillStyle='#fff';c.fillText(tx,0,tam*.1+46);c.restore()}}
// nocaute: luz local no caído + K.O. gigante no estilo do HUD (faixa inclinada, número do lado vencedor)
// v155 Mega Evolução em 2,5 s, em coordenadas de tela: a arena escurece, um raio cai do alto, uma esfera de arco-íris envolve o Pokémon,
// clarão branco (a forma troca aqui) e uma faixa grande com o nome da Mega e a habilidade nova
const MEGA_D=2.5,MEGA_TROCA=.6;
// v155 avisos de atributo como na série, um por linha e em sequência: ATTACK ROSE! / SPEED ROSE SHARPLY! / DEFENSE FELL!
const ST_NOME={ATK:'ATTACK',DEF:'DEFENSE',SPA:'SP. ATK',SPD:'SP. DEF',SPE:'SPEED'},ST_COR={ATK:'#FF7A45',DEF:'#FFC93D',SPA:'#D08BFF',SPD:'#7CFFB2',SPE:'#4FC3FF'};
function statTxt(f,ch){if(!f||!ch)return;const ks=Object.keys(ST_NOME).filter(k=>+ch[k]);ks.forEach((k,i)=>{const v=+ch[k],tx=ST_NOME[k]+(v>=3?' ROSE DRASTICALLY!':v>=2?' ROSE SHARPLY!':v>0?' ROSE!':v<=-2?' HARSHLY FELL!':' FELL!');
  vis.nums.push({x:f.x,y:f.y-f.raio*2.6,dy:i*30,t:-i*.14,d:1.25,txt:tx,cor:v>0?ST_COR[k]:'#FF6B6B',tam:26})})}
function megaTela(dt){const m=vis.mega;if(!m)return;m.t+=dt;const T=m.t,p=T/MEGA_D;if(p>=1.25){vis.mega=null;return}const f=m.f,z=CAM.zE||1;
  const x=f.x*z+CAM.tx,y=(f.y-(f.z||0)-f.raio*.9)*z+CAM.ty,R0=Math.max(34,f.raio*z*1.05),ez=u=>1-Math.pow(1-Math.min(1,Math.max(0,u)),3);
  c.save();
  const esc=p<.12?p/.12*.5:p<MEGA_TROCA?.5:p<.8?.5*(1-(p-MEGA_TROCA)/.2):0;if(esc>0){c.fillStyle=`rgba(6,8,18,${esc.toFixed(3)})`;c.fillRect(0,0,VW,VH)}
  c.globalCompositeOperation='lighter';
  // raio: cai duas vezes do alto da tela
  if(p<.08||(p>.11&&p<.19)){let r=(m.seed*977+Math.floor(T*24))%1e4;const rd=()=>{r=(r*9301+49297)%233280;return r/233280};const y0=-20,n=12;let px=x+(rd()-.5)*60,py=y0;
    const pts=[[px,py]];for(let i=1;i<=n;i++){const u=i/n;pts.push([x+(rd()-.5)*90*(1-u),y0+(y-y0)*u])}
    for(const [w,cor] of [[26,'rgba(170,120,255,.35)'],[12,'rgba(120,220,255,.7)'],[4,'#ffffff']]){c.strokeStyle=cor;c.lineWidth=w;c.lineJoin='round';c.beginPath();pts.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.stroke()}
    const g=c.createRadialGradient(x,y,0,x,y,R0*2.4);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(160,200,255,0)');c.fillStyle=g;c.fillRect(x-R0*2.4,y-R0*2.4,R0*4.8,R0*4.8)}
  // esfera de arco-íris
  if(p>.1&&p<MEGA_TROCA+.06){const q=ez((p-.1)/.3),R=R0*(.6+1.1*q)*(1+.03*Math.sin(T*18)),a=p>MEGA_TROCA?1-(p-MEGA_TROCA)/.06:1;
    const g=c.createRadialGradient(x,y,R*.1,x,y,R);g.addColorStop(0,`rgba(255,255,255,${(.18+.5*Math.min(1,(p-.1)/.5))*a})`);g.addColorStop(.75,`rgba(200,230,255,${.18*a})`);g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,R,0,7);c.fill();
    const cg=c.createConicGradient?c.createConicGradient(T*3,x,y):null;if(cg){['#FF5BD0','#FFD23F','#7CFFB2','#4FE3FF','#9B7BFF','#FF5BD0'].forEach((k,i)=>cg.addColorStop(i/5,k))}
    c.globalAlpha=a;c.strokeStyle=cg||'#FFD23F';c.lineWidth=5;c.beginPath();c.arc(x,y,R,0,7);c.stroke();c.lineWidth=2;c.beginPath();c.arc(x,y,R*.82,0,7);c.stroke();
    for(let k=0;k<8;k++){const an=T*2.6+k*.785,rr=R*(1.05+.08*Math.sin(T*7+k));c.fillStyle=['#FF5BD0','#FFD23F','#4FE3FF','#ffffff'][k%4];c.fillRect(x+Math.cos(an)*rr-3,y+Math.sin(an)*rr-3,6,6)}c.globalAlpha=1}
  // clarão (a forma troca aqui)
  if(p>=MEGA_TROCA-.02&&p<MEGA_TROCA+.2){const q=(p-MEGA_TROCA+.02)/.22,R=R0*(2+q*7);const g=c.createRadialGradient(x,y,0,x,y,R);g.addColorStop(0,`rgba(255,255,255,${1-q})`);g.addColorStop(.4,`rgba(255,240,210,${.6*(1-q)})`);g.addColorStop(1,'rgba(255,240,210,0)');c.fillStyle=g;c.fillRect(x-R,y-R,2*R,2*R);
    c.globalCompositeOperation='source-over';c.fillStyle=`rgba(255,255,255,${(.55*(1-q)).toFixed(3)})`;c.fillRect(0,0,VW,VH);c.globalCompositeOperation='lighter'}
  // anéis e faíscas abrindo
  if(p>=MEGA_TROCA){const q=(p-MEGA_TROCA)/.4;for(let k=0;k<3;k++){const u=q*1.4-k*.18;if(u<=0||u>=1)continue;const r=R0*(1+u*3.4);c.globalAlpha=(1-u)*.9;c.lineWidth=8*(1-u)+2;
      const g=c.createLinearGradient(x-r,y-r,x+r,y+r);g.addColorStop(0,'#FF5BD0');g.addColorStop(.5,'#FFD23F');g.addColorStop(1,'#4FE3FF');c.strokeStyle=g;c.beginPath();c.ellipse(x,y,r,r*.62,0,0,7);c.stroke()}
    for(let k=0;k<14;k++){const u=Math.min(1,q*1.2),an=k/14*6.283+.3,d=R0*(1+u*4),s=(1-u)*9+1;c.globalAlpha=1-u;c.fillStyle=['#FF5BD0','#FFD23F','#4FE3FF','#9B7BFF'][k%4];const px=x+Math.cos(an)*d,py=y+Math.sin(an)*d*.7;
      c.beginPath();c.moveTo(px,py-s);c.lineTo(px+s*.6,py);c.lineTo(px,py+s);c.lineTo(px-s*.6,py);c.fill()}c.globalAlpha=1}
  c.restore();
  // faixa com o nome e a habilidade
  const t0=MEGA_D*MEGA_TROCA,tb=T-t0,D=1.45;if(tb>0&&tb<D){const ent=ez(tb/.22),sai=tb>D-.25?ez((tb-D+.25)/.25):0,dx=(1-ent)*-VW*.9+sai*VW*.9,cy=200+OY,vc=f.lado===0?'#19D3FF':'#FF3D6E',sc=VW<1000?.62:1;
    c.save();c.translate(VW/2+dx,cy);c.scale(sc,sc);c.rotate(-.05);c.textAlign='center';c.lineJoin='round';
    c.fillStyle='rgba(11,14,20,.88)';c.beginPath();c.moveTo(-900,-70);c.lineTo(900,-70);c.lineTo(860,70);c.lineTo(-940,70);c.closePath();c.fill();
    const g=c.createLinearGradient(-900,0,900,0);g.addColorStop(0,'#FF5BD0');g.addColorStop(.5,'#FFD23F');g.addColorStop(1,'#4FE3FF');c.fillStyle=g;c.fillRect(-900,-70,1800,6);c.fillRect(-920,64,1780,6);
    const txt=m.nome.toUpperCase()+'!';c.font=`800 italic 92px ${FONTE}`;c.lineWidth=12;c.strokeStyle='#0B0E14';c.fillStyle=vc;c.fillText(txt,6,26);c.strokeText(txt,0,22);c.fillStyle='#fff';c.fillText(txt,0,22);
    const hb=m.hab?nomeHabL(m.hab):'';if(hb){c.font=`800 italic 30px ${FONTE}`;c.lineWidth=6;c.strokeText(hb,0,58);c.fillStyle='#FFD23F';c.fillText(hb,0,58)}c.restore()}}

function koTexto(dt){const k=vis.ko;if(!k)return;k.t+=dt;if(k.t>=k.d+.1){vis.ko=null;return}const f=k.f,t=k.t,D=KO_D-.25;
  const px=f.x*CAM.zE+CAM.tx,py=(f.y-f.raio)*CAM.zE+CAM.ty;
  c.save();c.globalCompositeOperation='lighter';const R=300*Math.min(1.4,CAM.zE),u=Math.min(1,t/.5),g=c.createRadialGradient(px,py,0,px,py,R);const a=(OPC.calmo?.2:.5)*(1-u*.7)*(t<D?1:Math.max(0,1-(t-D)*4));
  g.addColorStop(0,`rgba(255,240,200,${a})`);g.addColorStop(1,'rgba(255,240,200,0)');c.fillStyle=g;c.fillRect(px-R,py-R,2*R,2*R);c.restore();
  if(t>D)return;const al=t<.06?t/.06:t>D-.25?(D-t)/.25:1,es=t<.2?1+Math.pow(1-t/.2,2)*1.6:1,vc=k.por&&k.por.lado===1?"#FF3D6E":"#19D3FF",cy=(VW<1000?186:216)+OY;
  // v177: K.O. menor, com o golpe que derrubou bem grande na cor do tipo
  const ep=VW<1000,gf=k.g,por=k.por&&k.por!==f?k.por:L.outro(f),q=ep?.86:1;c.save();c.globalAlpha=al;c.translate(VW/2,cy);c.scale(es*q,es*q);c.lineJoin='round';c.textAlign='center';const LB=ep?760:830;
  c.fillStyle='rgba(11,14,20,.88)';c.beginPath();c.moveTo(-LB,-104);c.lineTo(LB,-104);c.lineTo(LB-40,104);c.lineTo(-LB-40,104);c.closePath();c.fill();c.fillStyle=vc;c.fillRect(-LB,-104,LB*2,6);c.fillRect(-LB-20,98,LB*2,6);
  const esc=(txt,y,tam,cor,max,borda)=>{c.font=`800 italic ${tam}px ${FONTE}`;const w=c.measureText(txt).width;if(w>max){tam=Math.floor(tam*max/w);c.font=`800 italic ${tam}px ${FONTE}`}c.lineWidth=Math.max(6,tam*.11);if(borda){c.lineWidth*=1.5;c.strokeStyle=borda;c.strokeText(txt,0,y);c.lineWidth*=.5}c.strokeStyle='#0B0E14';c.strokeText(txt,0,y);c.fillStyle=cor;c.fillText(txt,0,y)};
  if(gf){esc('K.O.',-44,62,vc,900);esc(gf.nome.toUpperCase(),44,96,'#FFFFFF',ep?960:1200,gf.cor);esc((por&&gf.d!=null?por.nome.toUpperCase()+' DEFEATED ':'')+f.nome.toUpperCase()+(gf.d!=null?'':' FAINTED'),84,30,'#FFFFFF',ep?960:1200)}
  else{esc('K.O.',34,150,'#FFFFFF',900);esc(f.nome.toUpperCase()+' FAINTED',84,34,vc,1200)}c.restore()}

// ---------- HUD ----------
const itHud=f=>f.item&&P.SEGURA[f.item]?`<img class="itHud" src="hd/it/${P.SEGURA[f.item].img}.webp" title="${P.SEGURA[f.item].nome}">`:'';
function corTexto(hex){const n=parseInt(hex.slice(1),16),c=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)},L=.2126*c(n>>16&255)+.7152*c(n>>8&255)+.0722*c(n&255);return L>.3?'#0E1530':'#fff'}   // v149: texto escuro nos cartões de golpe de cor clara (elétrico, normal...)
function montarHud(){L._hudA=L.dupla?L.outro(L.f[0]):null;for(const f of hudF()){const e=ESPECIES[f.dex];
  $(f.lado===0?'hudEu':'hudRival').innerHTML=`<div class="face" style="background:linear-gradient(160deg,${COR_TIPO[f.tipos[0]]},#2a3a66)"><img src="hd/home/${f.home||f.dex}.webp"><div class="fcTp">${chips(f.tipos)}</div></div>
   <div style="flex:1;min-width:0;${f.lado?'text-align:right':''}"><div style="display:flex;align-items:center;gap:8px;${f.lado?'justify-content:flex-end':''}">${f.lado?itHud(f)+`${f._bd&&f._bd.lv>50?`<span class="h" style="font-size:20px;opacity:.8;white-space:nowrap;flex:none">LV ${f._bd.lv}</span>`:''}<span class="h" style="font-size:${f.nome.length>12?24:32}px;white-space:nowrap">${f.nome}</span>`:`<span class="h" style="font-size:${f.nome.length>12?24:32}px;white-space:nowrap">${f.nome}</span>`+itHud(f)}</div>
   <div class="hpbar"><i id="hp${f.lado}" style="width:100%;${f.lado?'margin-left:auto;':''}"></i></div>
   ${temEsp(f.lado)?`<div class="enrow ${f.lado?'r':''}"><div class="enbar"><i id="en${f.lado}"></i></div>${f.lado?'':'<span class="espTx" id="esp0"></span>'}</div>`:''}
   <div class="hrow" style="display:flex;flex-wrap:wrap;gap:0 12px;font-size:16px;font-weight:800;${f.lado?'justify-content:flex-end':''}"><span id="hpt${f.lado}"></span><span id="st${f.lado}" style="color:#B93815"></span>
   ${f.lado?'':'<span style="margin-left:auto;color:var(--cyan)" id="esq0">DODGE ●●</span><span style="color:var(--volt)" id="pulo0">'+rotuloMov(f)+' · SPACE</span>'}</div></div>`}
  _hud.clear();const eu=L.f[0];$('golpesEu').innerHTML=eu.golpes.map((g,i)=>{const cor=COR_TIPO[g.t]||'#888';return `<div class="gbt" id="g${i}" style="--c:${cor};--t:${corTexto(cor)}"><span class="k">${i+1}</span><span class="gn"><b${g.nome.length>11?' class="lg"':''}>${g.nome}</b><em>${g.t} · ${g.cat==='P'?'PHYSICAL':g.cat==='E'?'SPECIAL':'STATUS'}</em></span><small id="gc${i}"></small><div class="cd" id="gcd${i}"></div></div>`}).join('');ligarGolpes(apertaToque);$('tqTroca').style.visibility=L.formato>=2||L.dupla?'visible':'hidden';$('tqTroca').textContent=L.dupla?'TARGET':'SWITCH'}
// HUD (12/12): só escreve no DOM o que mudou. Reescrever texto/estilo a cada quadro custava recálculo de layout no iPhone.
const _hud=new Map();function hudTx(id,v){const k='t'+id;if(_hud.get(k)===v)return;_hud.set(k,v);const el=$(id);if(el)el.textContent=v}
function hudSt(id,prop,v){const k=id+'.'+prop;if(_hud.get(k)===v)return;_hud.set(k,v);const el=$(id);if(el)el.style[prop]=v}
function hudCl(id,cl,on){const k=id+'#'+cl;if(_hud.get(k)===on)return;_hud.set(k,on);const el=$(id);if(el)el.classList.toggle(cl,on)}
function atualizarHud(){if(L&&sprTimes[0])for(let l=0;l<2;l++){const f=L.f[l],a=f&&sprTimes[l][f.idx];if(a&&spr[l]!==a&&!L.entrando[l]){spr[l]=a;montarHud()}}if(L.dupla&&L._hudA!==L.outro(L.f[0]))montarHud();for(const f of hudF()){const fr=Math.max(0,f.hp/f.st.hp);hudSt('hp'+f.lado,'width',(Math.round(fr*1000)/10)+'%');
    hudSt('hp'+f.lado,'background',fr>.5?'linear-gradient(90deg,#2EC973,#5BF0A0)':fr>.2?'linear-gradient(90deg,#FFB020,#FFD060)':'linear-gradient(90deg,#FF3D3D,#FF7A6A)');
    hudTx('hpt'+f.lado,`${Math.max(0,Math.ceil(f.hp))} / ${f.st.hp}`);   /* v135: cura fracionada (capim, Leftovers) não mostra 338.00749 */hudTx('st'+f.lado,f.buffs.filter(b=>!b.debuff).map(b=>b.nome.toUpperCase()).join(' · '))}
  if(L.modo!=='treino'){const cl=L.clima&&L.clima.c;hudTx('arRegra',cl?`${CLIMA_HUD[cl]} · ${Math.max(0,Math.ceil(L.clima.t))}s`:'')}   // 13/12 clima no lugar da regra da arena enquanto dura
  const eu=L.f[0],luta=!!(eu.feixe&&eu.feixe.luta);eu.golpes.forEach((g,i)=>{const cd=eu.cd[i];hudSt('gcd'+i,'height',(cd>0&&!luta?Math.round(cd/eu.cdTot[i]*100):0)+'%');
    const bloq=eu.item==='assaultvest'&&g.cat==='S';hudTx('gc'+i,luta?'TAP!':bloq?'VEST':cd>0?cd.toFixed(1)+'s':g.cat==='S'?'STATUS':'POW '+g.pw);hudCl('g'+i,'pronto',cd<=0&&!bloq);hudCl('g'+i,'mash',luta)});
  hudCl('golpesEu','mash',luta);
  hudTx('esq0',(TQ()?'DODGE ':'SHIFT DODGE ')+'●'.repeat(eu.esqCargas)+'○'.repeat(2-eu.esqCargas));{const dg=L.podeCavar&&L.podeCavar(eu),dv=dg||eu.fluido==='agua'&&eu.tipos.includes('WATER'),tx=(dg?'DIG':dv?'DIVE':rotuloMov(eu))+(TQ()?'':' · SPACE');hudTx('pulo0',tx);hudTx('tqPulo',dg?'DIG':dv?'DIVE':rotuloMov(eu));hudCl('tqPulo','lg',!dg&&!dv&&eu.movEsp==='tele');   // v93: o botão de toque diz o que faz (FLY/DIVE)
hudSt('pulo0','opacity',String(eu.puloCd>0||eu.noAr||eu.mergulho>0||eu.toca>0||eu.fase>0||(eu.mob==='pesado'&&!dv)?.4:1))}
  for(const t of L.times)for(const f of t)if(f.forma){if(sprForma[f.forma]===undefined){sprForma[f.forma]=null;carregarSprite(f.forma).then(sp=>{sprForma[f.forma]=sp}).catch(()=>{})}   // forma que não estava pré-carregada
    else if(sprForma[f.forma]&&sprTimes[f.lado][f.idx]!==sprForma[f.forma])trocaForma(f)}
    else if(f._spr0){sprTimes[f.lado][f.idx]=f._spr0;if(L.f[f.lado]===f)spr[f.lado]=f._spr0;f._spr0=null;montarHud()}   // v164: Transform desfeito
  for(const f of L.f){const k=(f.tera||'')+(f.transf||'');if((f._idHud||'')!==k){f._idHud=k;montarHud()}}
  for(const l of [0,1]){const u=L.espUsado[l],v=L.energia[l];hudSt('en'+l,'width',(u?100:Math.round(v))+'%');hudCl('en'+l,'cheia',!u&&v>=100);hudCl('en'+l,'usado',u)}
  {const pode=L.podeEspecial(L.f[0]);hudSt('tqMega','visibility',temEsp(0)&&!L.espUsado[0]?'visible':'hidden');hudCl('tqMega','pronto',pode);
   hudTx('esp0',!temEsp(0)?'':L.espUsado[0]?rotEsp(0):L.energia[0]>=100?rotEsp(0)+(pode?(TQ()?'!':' · E'):' READY'):'');hudTx('tqMega',rotEsp(0));hudCl('esp0','pronto',pode)}
  banco();faixaTroca();
  if(TQ()){const z=CAM.zE||1,sob=L.f.some(f=>f&&f.hp>0&&Math.abs(f.x*z+CAM.tx-VW/2-40)<230&&(f.y-(f.z||0)-f.raio*3)*z+CAM.ty<(VW<1000?210:110)+PALCO_T);hudCl('relogioCx','sob',sob);hudCl('tqPausa','sob',sob&&VW>1000)}   // v169: relógio e pausa ficam transparentes quando alguém passa por baixo
  const r=L.modo==='treino'?L.t:Math.max(0,(L.tempoMax||TEMPO_LUTA)-L.t);hudTx('relogio',`${Math.floor(r/60)}:${String(Math.floor(r%60)).padStart(2,'0')}`);
  const q=vis.quadro;const Q=$('quadroStatus');
  if(q){q.t+=1/60;const b=q.b;if(q.t>3.2){vis.quadro=null;Q.style.display='none'}else{Q.style.display='block';Q.style.borderLeftColor=q.f.lado===0?'#19D3FF':'#FF3D6E';
    const desc=[b.atkK&&`ATTACK x${b.atkK}`,b.spaK&&`SP. ATK x${b.spaK}`,b.recebeP&&`DAMAGE TAKEN x${b.recebeP}`,b.recebeE&&`SP. DAMAGE TAKEN x${b.recebeE}`,b.vel&&`SPEED x${b.vel}`,b.recK&&`RECHARGE x${b.recK}`].filter(Boolean).join('<br>');
    Q.innerHTML=`<div style="display:flex;justify-content:space-between"><span class="mut" style="font-size:13px;font-weight:700">${q.f.nome.toUpperCase()} USED</span><span style="color:var(--volt);font-weight:800">${Math.ceil(b.t)}s</span></div>
     <div class="h" style="font-size:34px">${b.nome}</div><div class="h" style="font-size:20px;color:#FF8A6E">${desc}</div>`}}}

// banco do time (3v3/6v6): bolinhas com a vida de cada membro e o tempo até poder trocar de novo
function banco(){for(let l=0;l<2;l++){const B=$('banco'+l);if(L.formato<2&&!L.dupla){if(B.innerHTML)B.innerHTML='';continue}
  const chave=L.times[l].map(f=>`${f.home||f.dex}:${Math.ceil(Math.max(0,f.hp)/f.st.hp*20)}:${f===L.f[l]?1:0}:${f.espOk?1:0}${f.mega?1:0}${L.dupla&&f===L.outro(L.f[0])?'x':''}`).join()+'|'+(l===0?Math.ceil(L.trocaCd[0])+':'+L.espUsado[0]:'');
  if(B._k===chave)continue;B._k=chave;
  B.innerHTML=L.times[l].map((f,i)=>{const fr=Math.max(0,f.hp)/f.st.hp;return `<div class="bk ${(L.dupla&&l?f===L.outro(L.f[0]):f===L.f[l])?'at':''} ${f.hp<=0?'ko':''} ${l===0&&L.trocaCd[0]>0?'cd':''}" data-i="${i}"><img src="hd/home/${f.home||f.dex}.webp"><i style="width:${fr*40}px;background:${fr>.5?'#2EC973':fr>.2?'#FFB020':'#FF3D3D'}"></i>${l===0&&f.espOk&&(f.mega||!L.espUsado[0])?`<b class="mg${f.mega?' on':''}">M</b>`:''}</div>`}).join('')
   +(L.dupla?(l===0?`<span class="tr">${TQ()?'TAP A RIVAL TO TARGET':'TAB · TARGET'}</span>`:''):l===0?`<span class="tr" style="${L.trocaCd[0]>0?'color:var(--mut)':''}">${L.trocaCd[0]>0?'SWITCH '+Math.ceil(L.trocaCd[0])+'s':(TQ()?'SWITCH READY':'TAB · SWITCH')}</span>`:'')}}
// escolha da troca (13/12, pedido dele: "frágil e difícil de apertar o pokemon certo"; referência: cartas grandes do Real Time Arena)
// montada uma vez por abertura (nada de redesenhar no meio de um toque); toque responde no pointerdown; fora do online a luta pausa
const escolhaAberta=()=>{const e=L&&L.escolhendo;return !!(e&&e.lado===0&&!L.fim&&!(e.ko&&e.t<.7))};   // depois de um nocaute, deixa o K.O. aparecer antes
function escolhaParada(){const e=L.escolhendo,t=toques,tm=L.times[0],ok=i=>tm[i]&&tm[i].hp>0&&tm[i]!==e.velho;toques={golpe:null,esquiva:false,pulo:false};acum=0;
  if(t.cancela){L.cancelarTroca(0);return}
  const pick=t.escolha!=null?t.escolha:t.para;if(pick!=null&&ok(pick)){e.cur=pick;L.escolherTroca(pick,0);return}
  if(t.cursor){for(let k=1;k<=tm.length;k++){const i=((e.cur+t.cursor*k)%tm.length+tm.length)%tm.length;if(ok(i)){e.cur=i;break}}}
  if(t.troca)L.escolherTroca(e.cur,0)}
function faixaTroca(){const F=$('faixaTroca'),e=L.escolhendo;
  if(!escolhaAberta()){if(F._e){F.classList.remove('on');F._e=null}return}
  if(F._e!==e){F._e=e;F._cur=-1;F.classList.add('on');
    F.innerHTML=`<div class="ftCx"><div class="ftTopo"><div class="h ftTit">${e.ko?'WHO GOES IN NEXT?':'CHOOSE YOUR POKÉMON'}</div><div class="ftT"></div></div><div class="op">`+
     L.times[0].map((f,i)=>{const fr=Math.max(0,f.hp)/f.st.hp,fora=f.hp<=0||f===e.velho,c=COR_TIPO[f.tipos[0]]||'#888';
       return `<div class="vg ${fora?'off':''}" data-i="${i}" style="--c:${c}"><span class="k">${i+1}</span><img src="hd/home/${f.home||f.dex}.webp" draggable="false">${f.espOk&&!f.mega&&!L.espUsado[0]&&f.hp>0?'<b class="mgv">MEGA</b>':''}<div class="n">${f.nome}</div>`+
        `<div class="tps">${f.tipos.map(t=>`<b style="background:${COR_TIPO[t]}">${t}</b>`).join('')}</div>`+
        `<div class="hp"><i style="width:${Math.round(fr*100)}%;background:${fr>.5?'#2EC973':fr>.2?'#FFB020':'#FF3D3D'}"></i></div><div class="hpn">${f.hp<=0?'FAINTED':f===e.velho?'IN BATTLE':Math.max(0,Math.ceil(f.hp))+' / '+f.st.hp}</div></div>`}).join('')+
     `</div><div class="ftPe">${e.ko?'':'<div class="btn vid ftVolta">Back</div>'}<span class="mut">${TQ()?'TAP A CARD':'CLICK A CARD · 1-'+L.times[0].length+' · ←/→ + ENTER'+(e.ko?'':' · ESC BACK')}</span></div></div>`}
  if(F._cur!==e.cur){F._cur=e.cur;for(const v of F.querySelectorAll('.vg'))v.classList.toggle('cur',+v.dataset.i===e.cur)}
  const T=F.querySelector('.ftT');if(T){const txt=L.rede?Math.max(0,Math.ceil(TROCA_ESCOLHA-e.t))+'s':'';if(T.textContent!==txt)T.textContent=txt}}
// toque/clique: no pointerdown (responde na hora, não depende de soltar no mesmo lugar)
$('faixaTroca').addEventListener('pointerdown',ev=>{if(!L||!escolhaAberta())return;ev.preventDefault();ev.stopPropagation();
  if(ev.target.closest('.ftVolta')){toques.cancela=true;return}const v=ev.target.closest('.vg');if(v&&!v.classList.contains('off'))toques.escolha=+v.dataset.i});
// retrato do time: troca num TOQUE (encostar e soltar no mesmo retrato, sem arrastar), para o polegar que escorrega do direcional não trocar sem querer
{let bq=null;const B0=$('banco0');
 $('banco1').addEventListener('pointerdown',ev=>{const v=ev.target.closest('.bk');if(!v||!L||!L.dupla||L.fim)return;ev.preventDefault();ev.stopPropagation();const q=L.times[1][+v.dataset.i];if(q&&q.vivo&&q!==L.outro(L.f[0]))L.trocaAlvo(L.f[0])});   // duplas: tocar no rival escolhe o alvo
 B0.addEventListener('pointerdown',ev=>{const v=ev.target.closest('.bk');if(!v||!L||L.fim||L.escolhendo)return;ev.preventDefault();ev.stopPropagation();bq={i:+v.dataset.i,x:ev.clientX,y:ev.clientY,t:performance.now(),id:ev.pointerId}});
 addEventListener('pointerup',ev=>{if(!bq||ev.pointerId!==bq.id)return;const q=bq;bq=null;const v=document.elementFromPoint(ev.clientX,ev.clientY);const k=v&&v.closest&&v.closest('#banco0 .bk');
   if(k&&+k.dataset.i===q.i&&Math.hypot(ev.clientX-q.x,ev.clientY-q.y)<14&&performance.now()-q.t<450&&L&&!L.fim&&!L.escolhendo)toques.para=q.i});
 addEventListener('pointercancel',()=>bq=null)}

// ---------- RESULTADO ----------
const PTS_FMT={2:[21,-16],1:[18,-14],3:[24,-18],6:[32,-24]};
const MOEDAS_LUTA={v:200,e:70,d:50};   // v157 (pedido dele 15/12: progressão difícil): antes 120/40/30
// v164: grava só o trecho que pode virar o nocaute decisivo (último de um time com menos de metade da vida, ou já caído)
function gravaReplay(dt){if(!L||L.previa||L.modo==='treino'||dt<=0||vis.inicio>0||(L.fim&&vis.fimT>.95))return;const [a,b]=L.f;if(!a||!b)return;
  const fr=f=>f.hp/f.st.hp,fimPerto=l=>L.times[l].filter(f=>f.hp>0).length<=1&&fr(L.f[l])<.5;if(!L.fim&&!fimPerto(0)&&!fimPerto(1))return;
  const pa=fr(a)<=fr(b)?.65:.35;CEN.gravar(dt,$('cv'),{z:CAM.zE,tx:CAM.tx,ty:CAM.ty},{x:a.x*pa+b.x*(1-pa),y:a.y*pa+b.y*(1-pa)},!!L.fim&&L.fim.porque!=='tempo'&&L.fim.porque!=='abandono')}
// o resultado é registrado primeiro; o replay e a captura passam por cima dele
function fecharLuta(){marcaFim('resultado');const F=L,sp=spr[1],mw=MW(),mh=MH(),alvo=F.chefe&&F.fim.venc===0?F.f[1]:null,rep=F.modo!=='treino'&&CEN.temReplay(),ep=document.body.classList.contains('toque')&&innerHeight>innerWidth;
  try{resultado()}catch(e){console.error('resultado',e);nota('resultado: '+(e&&e.message||e));return socorro()}   // v187: nunca fica preso na luta que já acabou
  const cap=()=>{if(alvo&&sp&&F._pego)CEN.capturar({sp,dex:alvo.dex,dir:alvo.dir,fundo:fundoImg,mw,mh,x:alvo.x,y:alvo.y,som,golpes:alvo.golpes,retrato:ep,W:ep?900:PALCO_W,H:ep?PALCO_H:900},()=>{})};
  if(rep)CEN.tocarReplay(fundoImg,mw,mh,()=>{cap();if(!alvo)marcaFim('cartao do resultado')});else{cap();if(!alvo)marcaFim('cartao do resultado')}}
function resultado(){if(L.modo==='treino'){setTimeout(voltar,0);return}if(L.rede)return resultadoOnline();   // treino nunca registra nada
  const [eu,rv]=L.f,venceu=L.fim.venc===0,empate=L.fim.venc===-1,pf=PTS_FMT[L.dupla?2:L.formato]||PTS_FMT[1];
  const TW=L.torre?TO.resultado(venceu,Object.fromEntries(L.times[0].map(f=>[f.dex,f.hp/f.st.hp]))):null;
  const LG=L.liga,pts=L.chefe||LG||L.torre?0:venceu?pf[0]:empate?0:pf[1],moedas=L.torre?(TW&&TW.moedas||0):LG?(venceu?0:50):venceu?MOEDAS_LUTA.v:empate?MOEDAS_LUTA.e:MOEDAS_LUTA.d;prog.pontos+=pts;if(!L.torre)prog.moedas+=moedas;
  const RL=LG&&venceu?P.venceuLiga(LG.id):null;   // v137: prêmio da liga (1ª vitória: moedas do líder e a roupa dele; revanche: pouco)
  if(venceu)prog.vitorias++;else if(!empate)prog.derrotas++;prog.nl=(prog.nl|0)+1;   // v162: a contagem estava engolida pelo comentário acima desde a v137
  for(const f of L.times[0])prog.batalhas[f.dex]=(prog.batalhas[f.dex]||0)+1;
  if(!L.chefe&&!LG&&!L.torre)P.registrarArena({fx:P.faixaDe(prog.pontos-pts).i,lv:(L.times[1][0]._bd&&L.times[1][0]._bd.lv)||50,fmt:L.dupla?2:L.formato,ar:arenaSel,eu:L.times[0].map(f=>f.dex),rv:L.times[1].map(f=>f.dex),r:venceu?1:empate?0:-1,vivos:L.times[0].filter(f=>f.hp>0).length,kos:L.times[0].reduce((a,f)=>a+(f.kos||0),0),t:Math.round(L.fim.t)});   // v124: histórico da Arena
  if(!L.chefe&&!LG&&!L.torre)verTemporada();
  salvar();   // v119 (pedido dele): quem ficou no banco também conta a batalha para evoluir
  const lut=L.times[0].map(f=>({dex:f.dex,entrou:f.entrou,hp:f.hp,kos:f.kos||0,golpes:f.golpesDados||0,dano:f.danoFeito||0,t:f.tCampo||0,koPor:f.koPor}));
  const R=P.registrarLuta({venceu,empate,formato:L.dupla?2:L.formato,lutadores:lut,golpes:lut.reduce((a,f)=>a+f.golpes,0),dano:lut.reduce((a,f)=>a+f.dano,0),kos:lut.reduce((a,f)=>a+f.kos,0),chefe:L.chefe,raid:L.raid,arena:arenaSel,online:L.modo==='online'});
  L._pego=R.pego;const e=ESPECIES[eu.dex],evo=P.temEvo(eu.dex),rz=P.resumoEvo(eu.dex);
  const tempo=`${Math.floor(L.fim.t/60)}:${String(Math.floor(L.fim.t%60)).padStart(2,'0')}`;
  const selo=venceu&&eu.hp/eu.st.hp<.15?'EPIC COMEBACK':venceu&&eu.hp===eu.st.hp?'FLAWLESS':venceu&&L.fim.t<25?'SPEEDRUN':null;
  $('resEsq').innerHTML=`<div class="mut" style="font-weight:700;letter-spacing:.08em;font-size:15px">${NOME_FMT[L.dupla?2:L.formato]||'1V1 DUEL'} · ${MAPA.nome.toUpperCase()}${L.fim.porque==='tempo'?' · TIME UP':''}</div>
   <h1 class="rT ${venceu?'v':empate?'e':'d'}">${TW?venceu?'Floor '+TW.andar+' cleared':'Climb over':venceu?'Victory':empate?'Draw':'Defeat'}</h1>
   ${TW?`<div class="ligaRes"><img src="${TRN.src(L.torre.tr.id)}" alt=""><div><div class="sub">BATTLE TOWER</div><b>${venceu?TW.novo?'NEW BEST FLOOR':'KEEP CLIMBING':`${TW.subiu} FLOOR${TW.subiu===1?'':'S'} CLEARED`}</b><small>${venceu?'CHOOSE AN AID NEXT':`BEST FLOOR ${TW.rec} · ${TW.ganhou.toLocaleString('en')} COINS IN THIS CLIMB`}</small></div></div>${TW.item?`<div class="itGanho"><img src="hd/it/${P.SEGURA[TW.item].img}.webp">NEW HELD ITEM · ${P.SEGURA[TW.item].nome.toUpperCase()}</div>`:''}`:''}
   ${LG?`<div class="ligaRes">${RL&&RL.prim?insignia(LG.id):''}<img src="${TRN.src(LG.roupa)}" alt=""><div><div class="sub">${LG.classe} ${LG.nome}</div><b>${RL?(RL.prim?LG.ins.toUpperCase()+' EARNED':'REMATCH WON'):venceu?'':'TRY AGAIN'}</b><small>${RL?`+${RL.moedas.toLocaleString('en')} COINS${RL.roupa?' · NEW OUTFIT UNLOCKED':''}`:''}</small></div></div>`:''}
   ${selo?`<div class="rSelo">${selo}</div>`:''}${golpeFinalHtml()}
   <div class="rSt">
    <div><div class="h">${tempo}</div><div class="mut">TIME</div></div>
    <div><div class="h">${eu.golpesDados}</div><div class="mut">MOVES USED</div></div>
    <div><div class="h">${eu.danoFeito}</div><div class="mut">DAMAGE</div></div>
    <div><div class="h">${Math.round(eu.hp/eu.st.hp*100)}%</div><div class="mut">HP LEFT</div></div></div>
   ${LG||L.chefe||L.torre?'':`<div style="display:flex;align-items:baseline;gap:16px;margin-top:28px"><span class="h rPt ${pts>=0?'v':'d'}">${pts>=0?'+':''}${pts} PTS</span><span class="mut" style="font-weight:700">${prog.pontos.toLocaleString('en')} PTS · ${prog.vitorias}W ${prog.derrotas}L</span></div>`}
   <div style="display:flex;gap:26px;margin-top:14px;align-items:center"><span class="moeda" style="margin:0"><i></i>+${moedas+(RL?RL.moedas:0)}</span><span class="tpv" style="margin:0"><i></i>+${R.tp} TP</span></div>
   ${R.pego?`<div style="margin-top:14px;font-family:var(--h);font-weight:800;font-style:italic;font-size:30px;color:var(--voltT)">${ESPECIES[R.pego].nome.toUpperCase()} WAS CAUGHT!</div>`:''}${R.item?`<div class="itGanho"><img src="hd/it/${P.SEGURA[R.item].img}.webp">NEW HELD ITEM · ${P.SEGURA[R.item].nome.toUpperCase()}</div>`:''}
   ${R.feitas.map(t=>`<div style="margin-top:8px;font-weight:800;color:var(--cyan)">MISSION COMPLETE · ${t.toUpperCase()}</div>`).join('')}
   <div style="display:flex;gap:12px;margin-top:34px"><div class="btn vid" id="bRev"${L.torre?' style="display:none"':''}>Rematch</div><div class="btn volt" style="flex:1" id="bCont">Continue</div></div>`;
  cenaRes(evo?`<div class="rEvo"><b>${e.nome}</b>${rz.pct!=null?`<div class="bar"><i style="width:${Math.min(100,rz.pct*100)}%"></i></div>`:''}<small class="${rz.pronto?'ok':''}">${rz.txt}</small></div>`:'');
  const meus=L.times[0].map(f=>f.dex),ch=L.chefe&&!R.pego?L.chefe:null;if(meus.some(P.descansa))$('bRev').classList.add('desl');
  const rd=L.raid;if(rd&&ch){const x=P.raidSemana();if(!P.raidAberto()||x.tent>=P.RAID_TENTATIVAS)$('bRev').classList.add('desl')}
  $('bRev').onclick=()=>{if(rd&&ch&&!P.usarTentativaRaid())return;if(L&&L.liga){const lg=L.liga;desafio=lg;return iniciar(meus,lg.time,{liga:lg.id})}iniciar(meus,ch||undefined,ch?{chefe:ch,raid:rd}:{})};$('bCont').onclick=voltar;tela('resultado');rodando=false}

// v163: o lado direito do resultado mostra a arena da luta, os dois destaques e os times (dano de cada um)
function golpeFinalHtml(){const p=vis&&vis.ultKo;if(!p||!p.g||L.fim.porque!=='ko')return '';return `<div style="margin-top:14px;font-weight:800;font-size:19px;letter-spacing:.04em"><span class="mut">FINISHING MOVE · </span><span style="display:inline-block;padding:2px 12px;border-radius:8px;background:${p.g.cor};color:${corTexto(p.g.cor)}">${p.g.nome.toUpperCase()}</span></div>`}
function cenaRes(extra){const mel=l=>[...l].sort((a,b)=>(b.kos||0)-(a.kos||0)||(b.danoFeito||0)-(a.danoFeito||0))[0],[A,B]=L.times,a=mel(A),b=mel(B),v=L.fim.venc,im=f=>`hd/home/${f.home||f.dex}.webp`,
  lin=(l,c)=>`<div class="rTm ${c}">${l.map(f=>`<div class="rPk ${f.hp<=0?'ko':''}" title="${f.nome}"><img src="${im(f)}" alt=""><b>${Math.round(+f.danoFeito||0).toLocaleString('en')}</b></div>`).join('')}</div>`;
  $('resultado').style.setProperty('--ar',`url(${MAPA.fundo})`);
  $('resDir').innerHTML=`<div class="rHer v${v}"><img class="a" src="${im(a)}" alt=""><img class="b" src="${im(b)}" alt=""></div><div class="glass rPl"><div class="rCab"><span>YOUR DAMAGE</span><span>RIVAL</span></div><div class="rTs">${lin(A,'eu')}${lin(B,'rv')}</div>${extra||''}</div>`}

// ---------- ONLINE AO VIVO (13/12) ----------
// o apelido vem do outro jogador: só letras, números, espaço, _ . - e no máximo 14 (nunca vira HTML)
const nickSeguro=n=>String(n||'').replace(/[^\p{L}\p{N} _.\-]/gu,'').trim().slice(0,14);
// con = {papel:'host'|'guest', canal, partida, rival:{uid,nick}, net (rede.online() ou null no teste local), time:[dex], builds:[...]}
const nomeModo=c=>c.modo==='casual'?'CASUAL':c.modo==='sala'?'PRIVATE ROOM':c.amistosa?'FRIENDLY':'ONLINE RANKED';
function lutaOnline(con){
  const {papel,canal,net}=con,rk=net&&!con.amistosa,R={con,papel,canal,net,partida:con.partida,rival:con.rival,espera:true,ultima:performance.now(),atraso:0,filaLocal:[],
    eixo:{mx:0,my:0},golpesFila:[],buf:[],lote:[],q:0,tocando:false,envT:0,ultEnv:'',caiu:false,saiu:false,res:null};
  let dele=null,cfg=null,pronto=[false,false],ok=[false,false],AC=null;const confirma=!!con.confirma&&!con.revanche;const n=con.time.length;
  const ola={k:'ola',v:RD.VERSAO_REDE,nick:(globalThis.DC&&DC.nick)||'Trainer',tr:prog.treinador.roupa,cor:prog.treinador.cor,tit:prog.treinador.titulo,pose:prog.treinador.pose,time:con.time,builds:con.builds};
  const fecharCom=txt=>{if(R.morto)return;R.morto=true;if(R.cobra)txt=txt.replace(' · NO POINTS CHANGED','');if(AC)AC.fechar();clearInterval(R.vivoT);clearInterval(R.envT);T.aviso(txt);try{canal.fechar()}catch(e){}if(net)net.cancelar();L=null;rodando=false;T.abrir('online')};
  R.vigiar=()=>{if(!L||L.fim||R.caiu)return false;
    if(canal.fechado||performance.now()-R.ultima>(R.espera?20000:6000)){R.caiu=true;$('aviso').style.opacity=1;$('aviso').textContent=R.saiu?'OPPONENT LEFT':'CONNECTION LOST';
      if(R.espera){fecharCom('CONNECTION LOST · NO POINTS CHANGED');return true}
      if(papel==='host')L.terminar(0,'abandono');else L.fim={venc:0,porque:'abandono',t:L.t}}
    return false};
  canal.aoReceber(m=>{if(R.morto)return;R.ultima=performance.now();switch(m.k){
    case 'ola':if(m.v!==RD.VERSAO_REDE){canal.enviar({k:'erro',txt:'versao'});return fecharCom('YOUR OPPONENT HAS ANOTHER GAME VERSION · RELOAD THE PAGE')}
      if(!RD.timeValido(m.time,m.builds,n)){canal.enviar({k:'erro',txt:'time'});return fecharCom('INVALID TEAM FROM OPPONENT')}
      if(!m.eco)canal.enviar({...ola,eco:true});   // o outro pode ter aberto depois do meu primeiro olá
      if(dele)return;dele=m;R.rival={...R.rival,tr:TRN.roupaValida(m.tr)?m.tr:'m0',cor:TRN.corValida(m.cor)?m.cor:null,tit:TRN.tituloValido(m.tit)?m.tit:null,pose:TRN.poseValida(m.pose)?m.pose:'pulo',nick:R.rival.uid!=='teste'?nickSeguro(R.rival.nick):(nickSeguro(m.nick)||'TEST')};mostraAchou();if(papel==='host'&&!cfg){cfg={k:'cfg',seed:(Math.random()*1e9)|0,arena:(k=>k[Math.floor(Math.random()*k.length)])(Object.keys(ARENAS))};canal.enviar(cfg);montar()}break;
    case 'cfg':cfg=m;if(dele)montar();break;
    case 'pronto':pronto[1]=true;tentarComecar();break;
    case 'ok':ok[1]=true;if(AC)AC.eleOk();tentarComecar();break;
    case 'go':comecarGuest();break;
    case 'ping':canal.enviar({k:'pong',t:m.t});break;
    case 'pong':{const rtt=performance.now()-m.t;R.rtt=rtt;R.atraso=Math.max(0,Math.min(6,Math.round(rtt/2/(PASSO*1000))));break}
    case 'i':R.eixo={mx:+m.mx||0,my:+m.my||0};if(m.o)R.golpesFila.push(m.o);break;
    case 'b':for(const t of m.t)R.buf.push(t);break;
    case 'sai':if(R.espera)return fecharCom('YOUR OPPONENT LEFT · NO POINTS CHANGED');R.saiu=true;R.ultima=0;break;
    case 'erro':fecharCom(m.txt==='versao'?'YOUR OPPONENT HAS ANOTHER GAME VERSION':'MATCH CANCELLED');break}});
  canal.enviar(ola);
  R.vivoT=setInterval(()=>canal.enviar(papel==='host'?{k:'ping',t:performance.now()}:{k:'oi'}),1000);   // mantém a conexão viva enquanto o outro carrega
  // v164: os dois treinadores frente a frente; na fila e na sala cada um confirma, no convite de amigo e na revanche já confirmaram
  function mostraAchou(){if(con.revanche)return;const m=T.meuCartao(),rv=R.rival,base={nick:rv.nick,roupa:rv.tr,cor:rv.cor,titulo:rv.tit};
    AC=abrirAchou({titulo:nomeModo(con)+' · '+n+'V'+n,confirma,eu:m,ele:base,aoPronto(){ok[0]=true;canal.enviar({k:'ok'});tentarComecar()},aoSair(t){canal.enviar({k:'sai'});fecharCom(t)},
      caiu(){if(R.morto)return true;if(canal.fechado||performance.now()-R.ultima>20000){fecharCom('CONNECTION LOST · NO POINTS CHANGED');return true}return false}});
    if(ok[1])AC.eleOk();som('anim/se/PRSFX- Shell Smash1.wav',.4);
    if(net&&net.perfilDe)net.perfilDe(rv.uid).then(p=>{if(p&&AC)AC.dele({...base,pontos:p.pontos,v:p.vitorias,d:p.derrotas})}).catch(()=>{})}
  function comecaJa(){globalThis.DC&&DC.presenca&&DC.presenca();if(AC)AC.fechar();R.espera=false;$('aviso').style.opacity=0;vis.inicio=3.2;CAM.abriu=0;L.f.forEach((f,i)=>f._ent={t:AR.ENT0[f.lado]-(i>1?.22:0),d:AR.ENT_D});tAnt=performance.now();
    }
  async function montar(){if(R.L||!dele||!cfg)return;R.L=true;
    await iniciar(con.time,dele.time,{online:{R,seed:cfg.seed,arena:cfg.arena,minhas:con.builds,dele:dele.builds}}).catch(e=>{if(!R.morto)throw e});
    if(R.morto){if(!L||L.rede===R){L=null;rodando=false;T.abrir('online')}return}   // saiu enquanto carregava
    $('arNome').textContent=MAPA.nome+' · VS '+(nickSeguro(R.rival.nick).toUpperCase()||'RIVAL');
    if(papel==='host'){R.em=RD.emissor(L);pronto[0]=true;tentarComecar()}
    else{R.rc=RD.receptor(L);canal.enviar({k:'pronto'});R.envT=setInterval(()=>{if(R.L&&L&&L.rede===R)enviarEntrada(true)},100)}}
  async function tentarComecar(){if(papel!=='host'||!pronto[0]||!pronto[1]||confirma&&!(ok[0]&&ok[1])||R.comecou||R.morto)return;R.comecou=true;
    try{if(rk){R.cobra=true;await net.comecar(R.partida,'host',L.tempoMax,()=>!R.morto)}}catch(e){R.cobra=false;if(R.morto)return T.aviso('MATCH CANCELLED · NO POINTS CHANGED');console.warn('[online] comecar',e);return fecharCom(e&&e.code==='permission-denied'?'SERVER REFUSED THE MATCH · NO POINTS CHANGED':'COULD NOT START THE MATCH · NO POINTS CHANGED')}
    if(R.morto)return acertar();R.cobra=false;canal.enviar({k:'go'});comecaJa()}
  async function comecarGuest(){if(R.comecou)return;R.comecou=true;try{if(rk){R.cobra=true;await net.comecar(R.partida,'guest',0,()=>!R.morto)}}catch(e){R.cobra=false;if(R.morto)return T.aviso('MATCH CANCELLED · NO POINTS CHANGED');console.warn('[online] comecar',e);return fecharCom(e&&e.code==='permission-denied'?'SERVER REFUSED THE MATCH · NO POINTS CHANGED':'COULD NOT START THE MATCH · NO POINTS CHANGED')}
    if(R.morto)return acertar();R.cobra=false;comecaJa()}
  // v165: a partida caiu no instante da cobrança. Quem ficou recebe como abandono do outro; quem saiu por conta própria fica com a derrota
  function acertar(){if(!rk)return;R.cobra=false;
    net.terminar(R.partida,papel,R.euSai?R.rival.uid:net.uid,!R.euSai).then(r=>{if(!r||!r.pendente)return;T.aviso('OPPONENT LEFT · RATING CONFIRMING');
      setTimeout(()=>r.confirmar().then(d=>T.aviso(d>0?'+'+d+' RATING CONFIRMED':'RATING NOT CONFIRMED')),r.espera)}).catch(()=>{})}
  function enviarEntrada(forca,e){const o=e&&(e.golpe!=null||e.esquiva||e.pulo||e.troca||e.escolha!=null||e.cursor||e.cancela||e.para!=null||e.especial)?{golpe:e.golpe,esquiva:e.esquiva,pulo:e.pulo,troca:e.troca,escolha:e.escolha,cursor:e.cursor,cancela:e.cancela,para:e.para,especial:e.especial}:null;
    const mx=e?Math.round(e.mx*100)/100:R.eixo.mx,my=e?Math.round(e.my*100)/100:R.eixo.my,ch=mx+','+my;if(e)R.eixo={mx,my};
    if(o||forca||ch!==R.ultEnv){R.ultEnv=ch;canal.enviar({k:'i',mx,my,o})}}
  R.enviarEntrada=enviarEntrada;
}
function redeHost(dt){const R=L.rede;acum+=dt*slowK();
  while(acum>=PASSO){R.filaLocal.push(entradas());let e0={};while(R.filaLocal.length>R.atraso){const x=R.filaLocal.shift();e0={...x,golpe:x.golpe??e0.golpe,esquiva:x.esquiva||e0.esquiva,pulo:x.pulo||e0.pulo,troca:x.troca||e0.troca,escolha:x.escolha??e0.escolha,cursor:x.cursor||e0.cursor,cancela:x.cancela||e0.cancela,para:x.para??e0.para,especial:x.especial||e0.especial}}
    const parado=L.hitstop>0&&!L.fim,e1=parado?{}:{...R.eixo,...(R.golpesFila.shift()||{})};
    guardaAnt();L.passo(PASSO,[parado?{}:e0,e1]);if(!L.fim)for(const f of L.f)f.tCampo=(f.tCampo||0)+PASSO;
    const tk={ev:R.em.eventos(L.ev)};R.q++;if((R.q%2===0||L.ev.length)&&!R.canal.ocupado())tk.s=R.em.estado();R.lote.push(tk);   // estado junto de todo evento: o convidado vê troca/nocaute já com o lutador certo
    if(R.q%2===0){R.canal.enviar({k:'b',t:R.lote});R.lote=[]}
    tratarEventos();camera(PASSO);acum-=PASSO}}
function redeGuest(dt){const R=L.rede;R.enviarEntrada(false,entradas());
  if(!R.tocando){if(R.buf.length>=4)R.tocando=true;else return}
  acum+=dt*slowK();let extra=R.buf.length>10?R.buf.length-5:0;
  while((acum>=PASSO||extra>0)&&R.buf.length){if(acum>=PASSO)acum-=PASSO;else extra--;
    const t=R.buf.shift();if(t.s)R.rc.aplicar(t.s);else if(R.buf[0]&&R.buf[0].s)R.rc.meio(R.buf[0].s);
    L.ev=R.rc.eventos(t.ev||[]);tratarEventos();camera(PASSO)}
  if(!R.buf.length)acum=Math.min(acum,PASSO)}
function sairOnline(){const R=L&&L.rede;if(!R)return voltar();if(R.espera)R.morto=R.euSai=true;clearInterval(R.vivoT);clearInterval(R.envT);
  if(R.net&&!R.con.amistosa&&!R.espera)R.net.terminar(R.partida,R.papel,R.rival.uid,false).catch(()=>{});
  try{R.canal.fechar()}catch(e){}if(R.net)R.net.cancelar();AG.limpar();EF.limpar();pausar(false);L=null;rodando=false;T.abrir('online');globalThis.DC&&DC.presenca&&DC.presenca()}
function resultadoOnline(){const R=L.rede;clearInterval(R.vivoT);clearInterval(R.envT);R.morto=true;setTimeout(()=>globalThis.DC&&DC.presenca&&DC.presenca(),0);
  const ami=!!R.con.amistosa,[eu,rv]=L.f,venceu=L.fim.venc===0,empate=L.fim.venc===-1,ab=L.fim.porque==='abandono';
  const tempo=`${Math.floor(L.fim.t/60)}:${String(Math.floor(L.fim.t%60)).padStart(2,'0')}`;
  $('resEsq').innerHTML=`<div class="mut" style="font-weight:700;letter-spacing:.08em;font-size:15px">${nomeModo(R.con)} · VS ${nickSeguro(R.rival.nick).toUpperCase()||'RIVAL'} · ${MAPA.nome.toUpperCase()}${L.fim.porque==='tempo'?' · TIME UP':ab?' · OPPONENT LEFT':''}</div>
   <h1 class="rT ${venceu?'v':empate?'e':'d'}">${venceu?'Victory':empate?'Draw':'Defeat'}</h1>
   <div class="rSt">
    <div><div class="h">${tempo}</div><div class="mut">TIME</div></div>
    <div><div class="h">${L.times[0].reduce((a,f)=>a+(f.kos||0),0)}</div><div class="mut">KOS</div></div>
    <div><div class="h">${L.times[0].reduce((a,f)=>a+(f.danoFeito||0),0)}</div><div class="mut">DAMAGE</div></div></div>
   <div id="resPts" class="h rPt">${ami?nomeModo(R.con)+' · NO RATING':R.net?'UPDATING RATING…':'TEST MATCH · NO RATING'}</div>
   <div style="display:flex;gap:12px;margin-top:34px"><div class="btn vid" id="bRev">Home</div><div class="btn vid desl" id="bRevanche">Rematch</div><div class="btn volt" style="flex:1" id="bCont">${ami&&R.con.modo!=='casual'?'Back to online':'Find another match'}</div></div>
   <div class="mut" id="resRev" style="margin-top:12px;font-weight:700;font-size:13px;letter-spacing:.06em;min-height:18px"></div>`;
  cenaRes('');
  // v126: revanche pela mesma conexão (2 min para os dois pedirem). Só depois que os pontos desta luta fecharam (o servidor exige) e nunca após abandono.
  const nomeR=nickSeguro(R.rival.nick).toUpperCase()||'YOUR OPPONENT',RV={eu:false,ele:false,lib:!R.net||ami,fim:ab||R.canal.fechado,saiu:ab,morto:false,indo:false};
  const pintaRev=()=>{const b=$('bRevanche'),m=$('resRev');if(!b||!m||RV.morto)return;const ok=!RV.fim&&RV.lib&&!RV.eu;b.className='btn '+(ok?'volt':'vid desl');
    b.textContent=RV.ele&&!RV.eu&&!RV.fim?'Accept rematch':'Rematch';
    m.textContent=RV.fim?(RV.saiu?'OPPONENT LEFT · NO REMATCH':''):!RV.lib?'REMATCH OPENS WHEN THE RATING IS SAVED':RV.indo?'STARTING REMATCH…':RV.eu&&!RV.ele?'WAITING FOR '+nomeR+'…':RV.ele&&!RV.eu?nomeR+' WANTS A REMATCH':'';m.style.color=RV.ele&&!RV.eu&&!RV.fim?'var(--voltT)':''};
  const encerraRev=saiu=>{if(RV.fim&&!saiu)return;RV.fim=true;RV.saiu=RV.saiu||!!saiu;clearTimeout(RV.t);if(!saiu)try{R.canal.fechar()}catch(e){}pintaRev()};
  const comecaRev=id=>{if(RV.fim||RV.morto)return;if(!id)return encerraRev(false);RV.morto=true;clearTimeout(RV.t);T.aviso('REMATCH');lutaOnline({...R.con,revanche:true,partida:id,rival:R.rival})};
  const juntaRev=async()=>{if(!RV.eu||!RV.ele||RV.fim||RV.indo||R.papel!=='guest')return;RV.indo=true;pintaRev();let id='teste';
    if(R.net&&!ami){try{id=await R.net.revanche(R.rival.uid,R.rival.nick,(globalThis.DC&&DC.nick)||'Trainer',R.con.time.length)}catch(e){console.warn('[online] revanche',e);T.aviso('COULD NOT START THE REMATCH');return encerraRev(false)}}
    if(RV.fim)return;R.canal.enviar({k:'revId',id});comecaRev(id)};
  RV.t=setTimeout(()=>encerraRev(false),120000);
  R.canal.aoReceber(m=>{if(RV.morto)return;if(m.k==='sai')encerraRev(true);else if(m.k==='rev'){RV.ele=true;pintaRev();juntaRev()}
    else if(m.k==='revId'&&R.papel==='host'&&RV.eu&&RV.ele)comecaRev(typeof m.id==='string'&&/^[A-Za-z0-9]{1,40}$/.test(m.id)?m.id:'')});
  R.canal.aoFechar(()=>{if(!RV.morto)encerraRev(true)});
  $('bRevanche').onclick=()=>{if(RV.fim||!RV.lib||RV.eu)return;RV.eu=true;R.canal.enviar({k:'rev'});pintaRev();juntaRev()};
  $('bRev').onclick=()=>{encerraRev(false);RV.morto=true;L=null;T.abrir('casa')};$('bCont').onclick=()=>{encerraRev(false);RV.morto=true;L=null;T.abrir('online')};tela('resultado');rodando=false;
  pintaRev();
  if(R.net&&!ami){P.contarOnline(L.times[0].map(f=>f.dex),venceu);prog.nl=(prog.nl|0)+1;salvar()}   // v119: luta online também conta para evoluir (e a troca 'vença online')
  if(!R.net||ami)return;const venc=empate?'empate':venceu?R.net.uid:R.rival.uid;
  const mostra=(d,txt)=>{const el=$('resPts');if(!el)return;el.style.color=d>0?'var(--voltT)':d<0?'var(--coral)':'var(--navy)';el.textContent=txt||((d>0?'+':'')+d+' RATING')};
  R.net.terminar(R.partida,R.papel,venc,ab).then(r=>{if(r&&r.pendente){mostra(0,'+'+RD.PTS_GANHA+' RATING · CONFIRMING');const el=$('resPts');if(el)el.style.color='var(--volt)';encerraRev(false);
      setTimeout(()=>r.confirmar().then(d=>{mostra(d);T.aviso(d>0?'+'+d+' RATING CONFIRMED':'RATING NOT CONFIRMED')}),r.espera)}else{mostra(r);RV.lib=true;pintaRev()}}).catch(()=>{mostra(0,'RATING NOT UPDATED');encerraRev(false)})}

// v102: abre na tela de abertura; o jogo só começa depois do login e do nome de treinador
function rotuloMov(f){return f.movEsp==='tele'?'TELEPORT':f.movEsp==='fase'?'PHASE':{voa:'FLY',pula:'JUMP',pesado:'HEAVY'}[f.mob]}   // v128 movimento próprio
function comecar(){if(prog.escolher)T.abrir('inicio');else{montarEscolha();T.abrir('casa');(globalThis.DC&&DC.conferido?DC.conferido:Promise.resolve()).then(()=>setTimeout(verTemporada,1200))}}   // v128: só depois da conferência da nuvem
// v126: virada do mês paga o prêmio da temporada (maior faixa da Arena no mês)
function verTemporada(){const r=P.temporada();if(r){salvar();T.aviso(`SEASON ${r.mes} ENDED · ${r.faixa} · +${r.moedas} COINS`,true)}}
// v119 (pedido dele: "na minha conta coloque um Mewtwo"): presente por link ?presente=CÓDIGO. Aqui só fica o hash do código; vale uma vez por conta logada.
const PRESENTES={'3889e04f87970ba4327266df9929aaf31235bd3d155623ca8e40a3b29e35b3c4':{dex:[150],txt:'MEWTWO JOINED YOUR COLLECTION'}};
// v128 (pedido dele: o link não chegava ao app instalado): presente ligado à conta, entregue sozinho na primeira abertura com ela, uma vez. Só a impressão do e-mail fica aqui.
// presentes por conta (só a conta dele): cada um entra uma vez, marcado em prog.presentes. v131: 10 mil moedas e 10 mil TP a pedido dele (14/12)
const PRESENTES_CONTA={};   /* v135: presente da v131 entregue (confirmado 14/12); a lista fica vazia para o próximo */
function presenteConta(){const l=globalThis.DC&&DC.logado&&PRESENTES_CONTA[DC.contaHash];if(!l)return;prog.presentes=prog.presentes||[];let novo=0;
  for(const g of l){if(prog.presentes.includes(g.id))continue;for(const d of g.dex||[])P.ganhar(d);if(g.moedas)prog.moedas+=g.moedas;if(g.tp)prog.tp+=g.tp;prog.presentes.push(g.id);novo++;T.aviso(g.txt)}
  if(!novo)return;salvar();const m=document.getElementById('meta');if(m&&m.classList.contains('on'))T.abrir('casa')}
if(globalThis.DC&&DC.conferido)DC.conferido.then(()=>setTimeout(()=>{try{presenteConta()}catch(e){console.warn('[presente]',e)}},800));
{const cod=new URLSearchParams(location.search).get('presente');if(cod&&globalThis.DC)DC.conferido.then(async()=>{try{
  const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(cod.trim().toUpperCase())))].map(b=>b.toString(16).padStart(2,'0')).join(''),g=PRESENTES[h],id=h.slice(0,12);
  if(!g){T.aviso('INVALID GIFT CODE');return}if(!DC.logado){T.aviso('SIGN IN, THEN OPEN THE GIFT LINK AGAIN');return}
  prog.presentes=prog.presentes||[];if(prog.presentes.includes(id)){T.aviso('GIFT ALREADY CLAIMED');history.replaceState(null,'',location.pathname);return}
  for(const d of g.dex)P.ganhar(d);prog.presentes.push(id);salvar();history.replaceState(null,'',location.pathname);T.aviso(g.txt);
  const m=document.getElementById('meta');if(m&&m.classList.contains('on'))T.abrir('casa')}catch(e){console.warn('[presente]',e)}})}
T.ligar({comecar});
T.abertura();
// para testes automáticos
// v148: atalho de teste dos efeitos — __arena.demo('Flamethrower',{a:6,b:9,d:320}) abre um treino, põe os dois parados e dispara o golpe
async function demoGolpe(nome,o={}){await iniciar([o.a||6],[o.b||9],{treino:true});vis.inicio=0;for(const t of trT)clearTimeout(t);if($('trIntro'))$('trIntro').innerHTML='';const A=L.f[0],B=L.f[1];B.ia=false;for(const f of L.f)f._ent=null;
  const g=golpeDe(nome);A.golpes=[g,g,g,g];A.cd=[0,0,0,0];try{montarHud()}catch(e){}const Lm=L.mapa.limite,cx=(Lm.x0+Lm.x1)/2,cy=(Lm.y0+Lm.y1)/2,d=o.d||(g.forma==='melee'||g.forma==='dash'?150:g.forma==='feixe'?380:330);
  for(const p of L.pedras)p.estado=2;A.x=cx-d/2;A.y=cy;B.x=cx+d/2;B.y=cy;A.vx=A.vy=B.vx=B.vy=0;A.mira=0;A.dir=2;B.dir=6;A.trava=0;A.intervalo=0;
  await new Promise(r=>setTimeout(r,o.espera??400));A.cd=[0,0,0,0];A.trava=0;A.intervalo=0;L.ev.length=0;const ok=L.pedirGolpe(A,0);tratarEventos();return ok}   // fora do passo: trata os eventos aqui senão o próximo passo os apaga
// v164 prévia do golpe: a luta de verdade roda escondida (treino, sem música) e o recorte dos dois vai para o quadro da ficha
let PREV=null;
async function previaGolpe(d,nome,cv){if(!nome){if(PREV){PREV.morta=true;PREV=null;mudo=false;if(L&&L.previa){L=null;rodando=false;AG.limpar();EF.limpar();PX.limpar()}}return}
  if(L&&!L.previa&&rodando)return;const eu={d,nome,cv,t:0,n:0};if(PREV)PREV.morta=true;PREV=eu;mudo=false;
  if(!L||!L.previa||L.f[0].dex!==+d){const fx=ESPECIES[d].tipos,alvo=[143,9,6,3].find(x=>x!==+d&&!(x===6&&fx.includes('GROUND')))||143;await iniciar([+d],[alvo],{treino:true,previa:true});vis.inicio=0;for(const f of L.f)f._ent=null;L.f[1].ia=false}
  if(PREV!==eu)return;golpePrevia(eu)}
function golpePrevia(q){if(!L||!L.previa)return;const [A,B]=L.f,g=golpeDe(q.nome),Lm=L.mapa.limite,cx=(Lm.x0+Lm.x1)/2,cy=(Lm.y0+Lm.y1)/2,perto=g.forma==='melee'||g.forma==='dash'||g.ef&&g.ef.rebate==='P',d=perto?170:300;
  AG.limpar();EF.limpar();AN.limpar();PX.limpar();vis.fx=[];vis.nums=[];L.proj.length=0;L.marcas.length=0;for(const p of L.pedras)p.estado=2;
  for(const f of L.f){f.vx=f.vy=f.z=0;f.trava=f.intervalo=0;f.feixe=f.dash=f.cava=f.preparo=null;f.cd=[0,0,0,0];f.hp=f.st.hp;f.fora=false;f.status=null}
  L.desfazer(A);for(const f of [A,B]){f.rebate=null;f.tera=undefined}L.pend.length=0;const rb=g.ef&&g.ef.rebate;q.troco=rb?.45:null;if(rb){const h=golpeDe(rb==='P'?'Body Slam':'Flamethrower');B.golpes=[h,h,h,h]}
  A.golpes=[g,g,g,g];A.x=cx-d/2;A.y=B.y=cy;B.x=cx+d/2;A.mira=0;A.dir=2;B.dir=6;Object.assign(q,{cx,cy,t:0,n:q.n+1,solto:false});mudo=q.n>1}
function quadroPrevia(dt){const q=PREV;if(!q||!L||!L.previa||!q.cx)return;q.t+=dt;if(q.t>.35&&!q.solto){q.solto=true;L.f[0].cd=[0,0,0,0];if(MOD.tem(L.f[0].golpes[0])){L.ev.length=0;L.pedirGolpe(L.f[0],0);tratarEventos()}else L.pedirGolpe(L.f[0],0)}   // v168: o aviso do golpe sai fora do passo e se perdia: sem ele o cipó não nascia na ficha
  if(q.troco!=null&&q.t>q.troco){q.troco=null;L.f[1].mira=Math.PI;L.pedirGolpe(L.f[1],0)}if(q.t>3.4)golpePrevia(q);
  const k=q.cv.getContext('2d'),w=q.cv.width,h=q.cv.height,LW=600,z=CAM.zE,e=w/LW,sw=LW*z,sh=h/e*z,sx=(q.cx-LW/2)*z+CAM.tx,sy=(q.cy-h/e*.64)*z+CAM.ty;k.imageSmoothingEnabled=true;k.imageSmoothingQuality='high';
  if(fundoImg.complete)k.drawImage(fundoImg,-(q.cx-LW/2)*e,-(q.cy-h/e*.64)*e,MW()*e,MH()*e);k.drawImage($('cv'),sx*RES,sy*RES,sw*RES,sh*RES,0,0,w,h)}
T.ligar({previaGolpe});
// v148: __arena.avancar(0.3) anda 0,3 s de luta quadro a quadro (60/s) e deixa congelado (window.__lento=0): serve em aba de fundo
function avancarTeste(seg){if(!L)return;window.__lento=1;const t0=tAnt,n=Math.max(1,Math.round(seg*60));for(let i=0;i<n;i++)quadroCorpo(tAnt+1000/60);tAnt=t0;window.__lento=0;return L.t}
window.__arena={trata:()=>tratarEventos(),demo:demoGolpe,avancar:avancarTeste,get luta(){return L},get vis(){return vis},iniciar,voltar,irArena,tela,lutaOnline,camadas:{AG,EF,AN},P,T,RD,presenteConta};
T.ligar({lutaOnline});
// teste local do online: duas abas com ?teste=host / ?teste=guest e a mesma ?sala= (sem fila nem pontos)
{const q=new URLSearchParams(location.search),pp=q.get('teste');if(pp==='host'||pp==='guest'){const time=T.timeOnline();
  setTimeout(()=>lutaOnline({papel:pp,canal:RD.canalLocal(q.get('sala')||'x',pp,+q.get('atraso')||0),partida:'teste',amistosa:q.has('amigo')||q.has('modo'),modo:q.get('modo')||undefined,confirma:q.has('confirma'),rival:{uid:'teste',nick:'TEST'},net:null,time,builds:time.map(P.build)}),+q.get('espera')||300)}}
// v134: depuração das áreas de acerto (window.__hb=1 no console). Não muda nada no jogo.
function hbDebug(c){c.save();c.lineWidth=2;
  for(const f of L.f){if(f.fora||f.hp<=0)continue;
    c.strokeStyle='rgba(0,255,120,.9)';c.beginPath();c.arc(f.x,f.y,f.raio,0,Math.PI*2);c.stroke();   // corpo (contato de melee/dash)
    c.strokeStyle='rgba(255,220,0,.9)';c.beginPath();c.arc(f.x,f.y-f.z-f.raio*.6,f.raio,0,Math.PI*2);c.stroke();   // alvo de projétil (sem o raio do tiro)
    const g=f.golpes&&f.golpes[0];if(g&&(g.forma==='melee')){c.strokeStyle='rgba(255,60,60,.7)';c.beginPath();c.arc(f.x,f.y,g.alc,0,Math.PI*2);c.stroke()}}
  for(const p of L.proj){c.strokeStyle='rgba(0,200,255,.9)';c.beginPath();c.arc(p.x,p.y,p.r,0,Math.PI*2);c.stroke()}
  c.restore()}
// v168: tela de teste dos golpes (endereço com ?golpes)
if(new URLSearchParams(location.search).has('golpes'))import('./teste_golpes.js').then(m=>m.abrir(window.__arena)).catch(e=>console.warn('teste',e));

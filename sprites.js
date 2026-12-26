// Sprites animados (PMD) do Fire Ash: meta.txt = "Nome fw fh dirs dur1,dur2,... ax ay ..."
// linhas de direção: 0 baixo, 1 baixo-dir, 2 dir, 3 cima-dir, 4 cima, 5 cima-esq, 6 esq, 7 baixo-esq. Duração em quadros de 60 Hz.
import {peca,adianta} from './liso.js';import {MOVEL} from './leve.js';
const cache = new Map();   // folhas dos Pokémon, da mais antiga para a mais recente
const PRONTAS = new Set(['Idle', 'Walk', 'Hurt', 'Attack']);   // v172: decodificadas antes da luta (no Safari o primeiro golpe engasgava); as outras só quando usadas, por causa da memória
function lerMeta(txt){const m={};for(const l of txt.split('\n')){const a=l.trim().split(/\s+/);if(a.length>6)
  m[a[0]]={fw:+a[1],fh:+a[2],dirs:+a[3],dur:a[4].split(',').map(Number),ax:+a[5],ay:+a[6],hit:+a[7]}}
  for(const k in m)m[k].total=m[k].dur.reduce((x,y)=>x+y,0);return m}

export async function carregarSprite(dex){
  const d=String(dex).padStart(4,'0');if(cache.has(d)){const s=cache.get(d);cache.delete(d);cache.set(d,s);return s}
  for(const k of cache.keys()){if(cache.size<(MOVEL?8:16))break;cache.delete(k)}   // v172: guarda só os últimos; antes cada luta somava mais folhas na memória até a página cair
  const meta=lerMeta(await (await fetch(`sprites/${d}/meta.txt`)).text());const im={};
  await Promise.all(Object.keys(meta).map(a=>new Promise(ok=>{const i=new Image();i.onload=()=>{im[a]=i;i.decode&&PRONTAS.has(a)?Promise.race([i.decode().catch(()=>{}),new Promise(r=>setTimeout(r,1500))]).then(ok):ok()};i.onerror=ok;i.src=`sprites/${d}/${a}.png`})));
  const sp={meta,im,tem:a=>!!(meta[a]&&im[a])};cache.set(d,sp);return sp;
}
// animação disponível mais próxima
// poses do motor -> animação do sprite (as extras vêm do PMD SpriteCollab; quem não tem cai na básica)
const ALT={Shoot:['Shoot','Attack','Charge'],Attack:['Attack','Shoot'],Charge:['Charge','Attack'],Hop:['Hop','Walk'],Hurt:['Hurt','Idle'],Sleep:['Sleep','Idle'],
  Golpe:['Strike','QuickStrike','MultiStrike','Punch','Scratch','Attack'],Golpe2:['Double','Swing','Slice','Chop','Attack'],Avanco:['QuickStrike','Strike','Attack'],
  Especial:['SpAttack','Emit','Shoot','Charge'],Onda:['Emit','Swing','Shoot'],Choque:['Shock','Emit','Shoot'],ChoqueCalmo:['Emit','Shoot','Charge','Attack'],Folego:['DeepBreath','Charge'],
  Arremessado:['TumbleBack','Tumble','Hurt'],Caido:['Pain','Cringe','LostBalance','Hurt'],Preso:['Pain','Cringe','Hurt'],Prende:['Pull','Withdraw','Rotate','Charge'],
  Desmaia:['Faint','Hurt'],Afunda:['Sink','Withdraw','Hurt'],Mergulha:['Rotate','Hop'],Salta:['LeapForth','RearUp','Hop'],Queda:['Slam','Stomp','HitGround','Double','Attack'],
  Emerge:['RearUp','Double','Attack'],Voa:['Hover','Float','Idle'],Gira:['Rotate','Twirl','Hop']};
export function anim(sp,quero){const alt=ALT[quero]||[quero,'Idle'];
  return alt.find(a=>sp.tem(a))||'Idle'}
// direção 0..7 a partir de um vetor
export function direcao(dx,dy){if(!dx&&!dy)return 0;const a=Math.atan2(dy,dx);// 0 = direita
  const o=Math.round(a/(Math.PI/4));return [2,1,0,7,6,5,4,3][(o+8)%8]}
export function quadro(sp,nome,t,loop=true){const a=sp.meta[nome];let k=Math.floor(t*60);k=loop?k%a.total:Math.min(k,a.total-1);
  let f=0;for(;f<a.dur.length;f++){if(k<a.dur[f])break;k-=a.dur[f]}return Math.min(f,a.dur.length-1)}
export function duracao(sp,nome){return sp.meta[nome].total/60}
// a última pose pronta deste Pokémon (mesmo lugar, há menos de 0,15 s): fica no lugar da que a oficina ainda está alisando, para nada piscar
export function ultima(sp,ch,x,y,novo){const L=sp[ch]||(sp[ch]=[]),g=performance.now();let u=L.find(q=>Math.abs(q.x-x)+Math.abs(q.y-y)<90);if(novo){if(!u){if(L.length>5)L.shift();L.push(u={})}Object.assign(u,novo);u.x=x;u.y=y;u.g=g;return u}return u&&g-u.g<150?u:null}
export function desenhar(c,sp,nome,dir,t,x,y,S,loop=true,alfa=1,tinta=null){
  let a=sp.meta[nome];const f=quadro(sp,nome,t,loop),row=Math.min(dir,a.dirs-1);
  c.save();c.globalAlpha=alfa;c.imageSmoothingEnabled=true;const im=sp.im[nome],K=S>6?8:4;let q=peca(im,f*a.fw,row*a.fh,a.fw,a.fh,K),qx=0,qy=0,qw=a.fw*K,qh=a.fh*K;
  const n0=a.dur.length,y0=row*a.fh,w0=a.fw,h0=a.fh;if(q)ultima(sp,'_u'+K,x,y,{q,a});else{const u=ultima(sp,'_u'+K,x,y);if(u){q=u.q;a=u.a;qw=a.fw*K;qh=a.fh*K}else{q=im;qx=f*a.fw;qy=row*a.fh;qw=a.fw;qh=a.fh}}const vez=nome+row+'@'+K;if(sp._vez!==vez){sp._vez=vez;adianta(im,y0,w0,h0,n0,K)}   // v175: quadro alisado (liso.js); por isso anda em fração de pixel, sem tranco
  const dx=x-a.ax*S,dy=y-a.ay*S;
  if(!tinta)c.drawImage(q,qx,qy,qw,qh,dx,dy,a.fw*S,a.fh*S);
  else{const o=desenhar.off||(desenhar.off=document.createElement('canvas'));o.width=qw;o.height=qh;const oc=o.getContext('2d');
    oc.drawImage(q,qx,qy,qw,qh,0,0,qw,qh);oc.globalCompositeOperation='source-atop';oc.fillStyle=tinta;oc.fillRect(0,0,o.width,o.height);c.drawImage(o,dx,dy,a.fw*S,a.fh*S)}
  c.restore();
}
// 13/12 v109: altura real do corpo acima dos pés (em pixels do sprite). O quadro do PMD tem muito espaço vazio em cima,
// então afundar/cavar medindo pelo âncora (ay) escondia quase o Pokémon inteiro (Pikachu na água só com as orelhas).
// Mede a primeira linha com pixel opaco na fileira de direção 0, em todos os quadros; guarda por animação.
export function altCorpo(sp,nome){const a=sp.meta[nome];if(!a)return 0;const C=sp.corpo||(sp.corpo={});if(C[nome]!=null)return C[nome];
  let topo=a.ay;try{const im=sp.im[nome],n=a.dur.length,o=document.createElement('canvas');o.width=a.fw*n;o.height=a.fh;const oc=o.getContext('2d',{willReadFrequently:true});
    oc.drawImage(im,0,0,a.fw*n,a.fh,0,0,a.fw*n,a.fh);const d=oc.getImageData(0,0,a.fw*n,a.fh).data;
    achou:for(let y=0;y<a.fh;y++)for(let x=0;x<a.fw*n;x++)if(d[(y*a.fw*n+x)*4+3]>40){topo=y;break achou}}catch(e){topo=0}
  return C[nome]=Math.max(4,Math.min(a.ay,a.ay-topo))}

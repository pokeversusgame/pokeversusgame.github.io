// Efeitos visuais lisos (canvas), por comportamento e tipo do golpe. Escala dos sprites 3x.
import {COR_TIPO} from './dados.js';
const PALETA={
  FIRE:['#FFF6D8','#FFB03A','#E8421A'],WATER:['#E8FBFF','#5FB8FF','#1E5FD0'],GRASS:['#F2FFD8','#8BE04A','#2E8A2A'],
  ELECTRIC:['#FFFFF0','#FFE84A','#E0A800'],POISON:['#F6D8FF','#C060E0','#6A1E8A'],GHOST:['#EADCFF','#9A70E0','#3A2470'],
  DRAGON:['#E8E0FF','#8A60FF','#3A1AA8'],FLYING:['#FFFFFF','#C8D8FF','#7A8AE8'],FIGHTING:['#FFE8E0','#FF7A50','#A82018'],
  STEEL:['#FFFFFF','#D8E0F0','#7A88A8'],ROCK:['#FFF0D0','#D0B060','#6E5A20'],GROUND:['#FFF0D0','#E0B860','#8A6020'],
  PSYCHIC:['#FFE8F2','#FF70A8','#B02060'],DARK:['#E0D0C8','#8A6A5A','#2A1A14'],BUG:['#F6FFD0','#B8D030','#5A7010'],
  NORMAL:['#FFFFFF','#E8E4D0','#A09C80'],ICE:['#FFFFFF','#B8F4F8','#50B8C8'],FAIRY:['#FFF0F8','#FFA8D0','#C05890']};
export const pal=t=>PALETA[t]||PALETA.NORMAL;
function bola(c,x,y,R,a,cores){if(R<=0)return;const g=c.createRadialGradient(x,y,0,x,y,R);g.addColorStop(0,cores[0]);g.addColorStop(.45,cores[1]+'E6');g.addColorStop(1,cores[2]+'00');
  c.globalAlpha=a;c.fillStyle=g;c.beginPath();c.arc(x,y,R,0,7);c.fill()}
let sem=1;const rnd=()=>{sem=(sem*9301+49297)%233280;return sem/233280};

// projétil: bola brilhante com rastro
export function projetil(c,p,t){const P=pal(p.tipo);c.save();c.globalCompositeOperation='lighter';
  for(let k=6;k>=1;k--){bola(c,p.x-p.vx*k*.012,p.y-p.vy*k*.012,p.r*(1-k*.1),.18,P)}
  bola(c,p.x,p.y,p.r*1.8,.35,P);bola(c,p.x,p.y,p.r,.9,P);
  sem=Math.floor(t*30)+p.id*7;for(let k=0;k<5;k++)bola(c,p.x-p.vx*.03*rnd()+(rnd()-.5)*p.r,p.y-p.vy*.03*rnd()+(rnd()-.5)*p.r,2+rnd()*2,.8,P);
  c.restore()}
// raio contínuo de A até B (lança-chamas, hidro bomba, raio de gelo...)
export function raio(c,x0,y0,x1,y1,larg,prog,tipo,t){const P=pal(tipo);c.save();c.globalCompositeOperation='lighter';sem=Math.floor(t*24);
  const n=46;for(let k=0;k<n;k++){const u=k/(n-1);if(u>prog)break;const x=x0+(x1-x0)*u+(rnd()-.5)*10*u,y=y0+(y1-y0)*u+(rnd()-.5)*10*u,R=larg*(.25+u*.75);
    bola(c,x,y,R*1.5,.16,P);bola(c,x,y,R,.3,P)}
  if(prog>=1)bola(c,x1,y1,larg*1.4,.5,P);
  for(let k=0;k<30;k++){const u=rnd()*prog;bola(c,x0+(x1-x0)*u+(rnd()-.5)*50*u,y0+(y1-y0)*u+(rnd()-.5)*40*u,1.5+rnd()*2,.9,P)}
  c.restore()}
// corte/golpe de perto: arco na frente do atacante
export function corte(c,x,y,ang,raioA,prog,tipo){const P=pal(tipo);c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
  const a0=ang-1.1,a1=a0+2.2*Math.min(1,prog*1.4),fade=prog>.7?(1-prog)/.3:1;
  for(const [w,cor,al] of [[18,P[2],.35],[10,P[1],.7],[4,P[0],1]]){c.globalAlpha=al*fade;c.strokeStyle=cor;c.lineWidth=w;c.beginPath();c.arc(x,y,raioA,a0,a1);c.stroke()}
  c.restore()}
// onda de choque no chão (terremoto, área)
export function onda(c,x,y,R,prog,tipo){const P=pal(tipo);c.save();const r=R*prog,fade=1-prog;
  c.globalAlpha=.35*fade;c.fillStyle=P[2];c.beginPath();c.ellipse(x,y,r,r*.45,0,0,7);c.fill();
  c.globalAlpha=.9*fade;c.strokeStyle=P[1];c.lineWidth=6;c.beginPath();c.ellipse(x,y,r,r*.45,0,0,7);c.stroke();
  sem=Math.floor(prog*20)+3;for(let k=0;k<14;k++){const a=rnd()*7,d=r*(.6+rnd()*.4);c.fillStyle=P[2];c.globalAlpha=fade;c.fillRect(x+Math.cos(a)*d,y+Math.sin(a)*d*.45-rnd()*14*fade,5,5)}
  c.restore()}
// aura de reforço (Swords Dance, Dragon Dance...): anéis subindo
export function aura(c,x,y,prog,tipo){const P=pal(tipo);c.save();c.globalCompositeOperation='lighter';
  for(let k=0;k<3;k++){const u=(prog+k/3)%1;c.globalAlpha=(1-u)*.8;c.strokeStyle=P[1];c.lineWidth=4;c.beginPath();c.ellipse(x,y-u*90,46*(1-u*.4),14*(1-u*.4),0,0,7);c.stroke()}
  bola(c,x,y-40,60,.25*(1-prog),P);c.restore()}
// faíscas de acerto
export function impacto(c,x,y,prog,tipo,forte){const P=pal(tipo);c.save();c.globalCompositeOperation='lighter';
  bola(c,x,y,(forte?70:46)*(.5+prog),.7*(1-prog),P);sem=7;
  for(let k=0;k<10;k++){const a=rnd()*7,d=(20+rnd()*50)*prog;c.globalAlpha=1-prog;c.strokeStyle=P[0];c.lineWidth=3;c.beginPath();
    c.moveTo(x+Math.cos(a)*d*.4,y+Math.sin(a)*d*.4);c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d);c.stroke()}
  c.restore()}
// pedra quebrando: lascas voando
export function quebra(c,x,y,r,prog){c.save();sem=Math.floor(x+y);for(let k=0;k<14;k++){const a=rnd()*7,v=40+rnd()*90,d=v*prog;
  c.globalAlpha=1-prog;c.fillStyle=['#B87050','#8A5038','#D8A080'][k%3];const s=4+rnd()*8;c.fillRect(x+Math.cos(a)*d,y+Math.sin(a)*d*.6-60*prog*(1-prog)*2,s,s)}
  c.globalAlpha=.5*(1-prog);c.fillStyle='#D8B090';c.beginPath();c.ellipse(x,y,r*1.4*(.5+prog),r*.6*(.5+prog),0,0,7);c.fill();c.restore()}
// chão em chamas / poça (marcas que ficam um tempo)
export function chama(c,x,y,a,t){c.save();c.globalCompositeOperation='lighter';sem=Math.floor(t*12)+Math.floor(x);
  for(let k=0;k<5;k++){const xx=x+(rnd()-.5)*40,yy=y+(rnd()-.5)*16,h=(14+rnd()*14)*a;const g=c.createLinearGradient(xx,yy,xx,yy-h);
    g.addColorStop(0,'rgba(255,90,20,.8)');g.addColorStop(.6,'rgba(255,170,50,.6)');g.addColorStop(1,'rgba(255,230,140,0)');c.fillStyle=g;c.globalAlpha=1;
    c.beginPath();c.moveTo(xx-6,yy);c.quadraticCurveTo(xx-4,yy-h*.6,xx+(rnd()-.5)*6,yy-h);c.quadraticCurveTo(xx+4,yy-h*.5,xx+6,yy);c.fill()}c.restore()}
export {COR_TIPO};

// ---------------------------------------------------------------------------------------------
// Pix: camada de pixel art para os efeitos de golpe (revisão de 11/12).
// Os efeitos (AG, EF, AN) desenham, em coordenadas do mundo, num canvas pequeno (1 pixel = N px do mundo, N=4),
// que passa por um filtro de cor (poucas cores, bordas duras, sem gradiente liso) e sobe para a tela sem suavizar.
// A grade é do MUNDO (acompanha o zoom da câmera, como os pixels dos sprites). Nunca toca nos sprites dos Pokémon.
// Uso: const k = Pix.abrir(c); ...desenha em k (mesmas coordenadas de c)...; Pix.fechar(c);
// window.__semPix = true desliga (comparação antes/depois).
// ---------------------------------------------------------------------------------------------
export const Pix = {
  liso: true, N: 4, W: 400, H: 225, ox: 0, oy: 0, off: null, k: null, off2: null, k2: null, ok: false, filtro: false, sujo: false,
  _init() {
    if (this.k) return;
    const mk = () => { const c = document.createElement('canvas'); c.width = this.W; c.height = this.H; return c; };
    this.off = mk(); this.k = this.off.getContext('2d'); this.off2 = mk(); this.k2 = this.off2.getContext('2d');
    try {
      if (!document.getElementById('pixq')) {
        const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('width', '0'); s.setAttribute('height', '0'); s.setAttribute('aria-hidden', 'true'); s.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none';
        const rgb = '0.06 0.28 0.5 0.74 1';
        s.innerHTML = '<filter id="pixq" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feComponentTransfer>'
          + `<feFuncR type="discrete" tableValues="${rgb}"/><feFuncG type="discrete" tableValues="${rgb}"/><feFuncB type="discrete" tableValues="${rgb}"/>`
          + '<feFuncA type="discrete" tableValues="0 0 0.55 0.85 1"/></feComponentTransfer></filter>';
        document.body.appendChild(s);
      }
      this.k2.filter = 'url(#pixq)'; this.filtro = this.k2.filter === 'url(#pixq)';
    } catch (e) { this.filtro = false; }
    this.ok = true;
  },
  // 13/12 v109: a camada cobre só a parte do mundo que a câmera mostra (antes fixa em 0..1600 x 0..900: nos mapas
  // grandes 3200x1800 cortava feixes e efeitos fora desse canto). Origem presa à grade de N px do mundo.
  vista(x0, y0, w, h) {
    const N = this.N, ox = Math.floor(x0 / N) * N, oy = Math.floor(y0 / N) * N, W = Math.ceil((x0 + w - ox) / N) + 1, H = Math.ceil((y0 + h - oy) / N) + 1;
    this.ox = ox; this.oy = oy;
    if (W !== this.W || H !== this.H) { this.W = W; this.H = H; if (this.off) { this.off.width = this.off2.width = W; this.off.height = this.off2.height = H; if (this.filtro) this.k2.filter = 'url(#pixq)'; } }
  },
  // abre o canvas pequeno com as coordenadas do mundo; devolve o contexto onde desenhar (ou o próprio c se desligado)
  abrir(c) {
    if (this.liso) return c;   // v175: os golpes são desenhados direto na tela, na resolução dela, sem virar bloco
    this._init(); const k = this.k;
    k.setTransform(1, 0, 0, 1, 0, 0); k.globalAlpha = 1; k.globalCompositeOperation = 'source-over'; k.filter = 'none'; k.clearRect(0, 0, this.W, this.H);
    k.imageSmoothingEnabled = true; k.setTransform(1 / this.N, 0, 0, 1 / this.N, -this.ox / this.N, -this.oy / this.N); k._pix = true; return k;
  },
  fechar(c, k) {
    if (k === c || !k || !k._pix) return;
    const k2 = this.k2; k2.setTransform(1, 0, 0, 1, 0, 0); k2.clearRect(0, 0, this.W, this.H); k2.globalAlpha = 1; k2.globalCompositeOperation = 'source-over';
    k2.imageSmoothingEnabled = false; k2.drawImage(this.off, 0, 0);
    c.save(); c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.drawImage(this.filtro ? this.off2 : this.off, this.ox, this.oy, this.W * this.N, this.H * this.N); c.restore();
  },
  // atalho: roda fn(k) dentro do canvas de pixels
  com(c, fn) { const k = this.abrir(c); try { fn(k); } finally { this.fechar(c, k); } },
};

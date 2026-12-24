export function dentroPoligono(px,py,pol){let d=false;for(let i=0,j=pol.length-1;i<pol.length;j=i++){const[xi,yi]=pol[i],[xj,yj]=pol[j];
  if(((yi>py)!==(yj>py))&&(px<(xj-xi)*(py-yi)/(yj-yi)+xi))d=!d}return d}
export function naRampa(m,x,y){return m.rampas.some(r=>x>=r.x0&&x<=r.x1&&y>=r.y0&&y<=r.y1)}
// altura: 0 chão · 0.5 rampa · 1 platô · -1 penhasco (bloqueado)
// fora do campo oval (v180) também é bloqueado
export const noOval=(m,x,y,q=0)=>{const o=m.oval;return !o||((x-o.x)/(o.rx-q))**2+((y-o.y)/(o.ry-q*.6))**2<=1};
export function altura(m,x,y){if(m.oval&&!noOval(m,x,y))return -1;if(dentroPoligono(x,y,m.alto))return 1;if(dentroPoligono(x,y,m.penhasco))return -1;if(naRampa(m,x,y))return .5;return 0}

import {PEDREIRA} from './arenas/pedreira.js';
import {CALDEIRA} from './arenas/caldeira.js';
import {PISCINA} from './arenas/piscina.js';
export {PEDREIRA,CALDEIRA,PISCINA};
import {GLACIER} from './arenas/glacier.js';
import {SWAMP} from './arenas/swamp.js';
import {POWERPLANT} from './arenas/powerplant.js';
import {GINASIO} from './arenas/ginasio.js';
import {DESERTO} from './arenas/deserto.js';
import {RUINAS} from './arenas/ruinas.js';
import {CEU} from './arenas/ceu.js';
import {FLORESTA} from './arenas/floresta.js';
import {CAMPO} from './arenas/campo.js';
import {CRISTAL} from './arenas/cristal.js';
import {LUA} from './arenas/lua.js';
import {NAVIO} from './arenas/navio.js';
import {ESTADIO} from './arenas/estadio.js';
export const ARENAS = {stadium:ESTADIO, quarry:PEDREIRA, caldera:CALDEIRA, tidepool:PISCINA, glacier:GLACIER, swamp:SWAMP, powerplant:POWERPLANT, gym:GINASIO, desert:DESERTO, ruins:RUINAS, sky:CEU, forest:FLORESTA, meadow:CAMPO, crystal:CRISTAL, moon:LUA, ship:NAVIO};
// ZONAS DE TERRENO (gelo, lama, tóxico, grama, elétrico, sombra…): m.zonas = [{tipo, pol:[[x,y]…]} | {tipo, circ:{x,y,r}} | {tipo, elip:{x,y,rx,ry}} | {tipo, ret:{x0,y0,x1,y1}}]
// em pixels da tela 1600x900; a primeira zona da lista que contém o ponto vence. As regras de cada tipo ficam em m.regras[tipo] (ver motor.js, "ganchos de terreno").
// v106: máscara lida da pintura (água, lava, gelo...): grade de S px, bits em base64, linha por linha
export function mascara(b64,w,h,S){const raw=typeof atob==='function'?atob(b64):Buffer.from(b64,'base64').toString('binary');const b=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)b[i]=raw.charCodeAt(i);return {w,h,S,b}}
export function naMasc(k,x,y){if(!k)return false;const cx=Math.floor(x/k.S),cy=Math.floor(y/k.S);if(cx<0||cy<0||cx>=k.w||cy>=k.h)return false;const i=cy*k.w+cx;return !!(k.b[i>>3]&(1<<(i&7)))}
export function zonaEm(m,x,y){const Z=m.zonas;if(!Z)return null;for(const z of Z){
  if(z.masc&&naMasc(z.masc,x,y))return z.tipo;
  if(z.fn&&z.fn(x,y))return z.tipo;   // v135: zona que muda na luta
  if(z.pol&&dentroPoligono(x,y,z.pol))return z.tipo;
  if(z.circ&&Math.hypot(x-z.circ.x,y-z.circ.y)<z.circ.r)return z.tipo;
  if(z.elip&&((x-z.elip.x)/z.elip.rx)**2+((y-z.elip.y)/z.elip.ry)**2<1)return z.tipo;
  if(z.ret&&x>=z.ret.x0&&x<=z.ret.x1&&y>=z.ret.y0&&y<=z.ret.y1)return z.tipo}return null}
// índice da zona (para saber se dois lutadores estão na MESMA moita, por exemplo)
export function zonaIdx(m,x,y){const Z=m.zonas;if(!Z)return -1;for(let i=0;i<Z.length;i++){const z=Z[i];
  if((z.masc&&naMasc(z.masc,x,y))||(z.pol&&dentroPoligono(x,y,z.pol))||(z.circ&&Math.hypot(x-z.circ.x,y-z.circ.y)<z.circ.r)||(z.elip&&((x-z.elip.x)/z.elip.rx)**2+((y-z.elip.y)/z.elip.ry)**2<1)||(z.ret&&x>=z.ret.x0&&x<=z.ret.x1&&y>=z.ret.y0&&y<=z.ret.y1))return i}return -1}
export function emLava(m,x,y,pocas){const l=m.lava;if(!l)return false;
  if(l.frio&&l.frio(x,y))return false;   // v106: lava resfriada por Água/Gelo vira pedra por um tempo
  if(naMasc(l.masc,x,y))return true;
  if((l.circ||[]).some(c=>Math.hypot(x-c.x,(y-c.y)*1.25)<c.r))return true;
  if((l.pol||[]).some(p=>dentroPoligono(x,y,p)))return true;
  return !!(pocas&&pocas.some(p=>p.t<p.dur&&Math.hypot(x-p.x,(y-p.y)*1.6)<p.r))}
// água (Tide Pool do mod, §10): mesma consulta da lava; arena de água usa m.agua = {pol:[...], circ:[...]}
export function emAgua(m,x,y){const l=m.agua;if(!l)return false;
  if(l.frio&&l.frio(x,y))return false;   // v106: água congelada por Gelo vira chão por um tempo
  const s=l.seco;if(s&&((s.elip||[]).some(e=>((x-e.x)/e.rx)**2+((y-e.y)/e.ry)**2<1)||(s.ret||[]).some(r=>x>=r.x0&&x<=r.x1&&y>=r.y0&&y<=r.y1)))return false;
  if(l.extra&&l.extra(x,y))return true;   // v135: água que aparece na luta (maré, buraco no convés)
  return naMasc(l.masc,x,y)||(l.circ||[]).some(c=>Math.hypot(x-c.x,(y-c.y)*1.25)<c.r)||(l.pol||[]).some(p=>dentroPoligono(x,y,p))}

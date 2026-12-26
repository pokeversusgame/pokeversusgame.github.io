// v183 insígnias da Liga, desenhadas por código (SVG): uma forma para cada líder
import {LIGA} from './treinadores.js';
let n = 0;
const pol = (k, r1, r2 = r1, g0 = -90) => Array.from({length: k}, (_, i) => { const a = (g0 + i * 360 / k) * Math.PI / 180, r = i % 2 ? r2 : r1; return (32 + Math.cos(a) * r).toFixed(1) + ',' + (32 + Math.sin(a) * r).toFixed(1); }).join(' ');
const P = (k, r1, r2, g) => f => `<polygon points="${pol(k, r1, r2, g)}" ${f}/>`, C = (r, x = 32, y = 32) => f => `<circle cx="${x}" cy="${y}" r="${r}" ${f}/>`, D = d => f => `<path d="${d}" ${f}/>`;
const fita = 'M20 38 L12 60 L22 55 L28 62 L32 46 L36 62 L42 55 L52 60 L44 38Z';
const petalas = (cs, r = 11, d = 14) => cs.map((c, i) => { const a = i / cs.length * 6.283 - 1.57; return `<circle cx="${(32 + Math.cos(a) * d).toFixed(1)}" cy="${(32 + Math.sin(a) * d).toFixed(1)}" r="${r}" fill="${c}" stroke="#10182c" stroke-width="2.5"/>`; }).join('');
// forma, cor clara, cor escura, desenho de dentro
const G = 'M32 6 C44 20 52 30 52 41 A20 20 0 0 1 12 41 C12 30 20 20 32 6Z', CO = 'M32 57 C8 40 6 27 9 19 C13 8 27 8 32 19 C37 8 51 8 55 19 C58 27 56 40 32 57Z', FO = 'M34 4 C36 16 52 22 50 40 C49 53 40 60 32 60 C22 60 13 52 14 39 C15 30 22 28 21 17 C27 20 29 25 29 30 C34 24 36 14 34 4Z', FL = 'M32 5 C50 14 57 32 47 47 C42 54 36 56 34 60 L30 60 C28 56 22 54 17 47 C7 32 14 14 32 5Z', CR = 'M8 50 L5 20 L19 32 L32 10 L45 32 L59 20 L56 50Z', LUA = 'M43 7 A26 26 0 1 0 57 45 A21 21 0 0 1 43 7Z';
const INS = {
  brock: [P(8, 27, 27, -67.5), '#C9CED8', '#6F7787', P(8, 15, 15, -67.5)('fill="#fff" opacity=".28"')],
  misty: [D(G), '#8FE0FF', '#1E7FD6', '<path d="M22 40 A11 11 0 0 0 32 51" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/>'],
  surge: [P(16, 28, 17), '#FFE46A', '#F0901E', C(10)('fill="#FFF3B0" stroke="#10182c" stroke-width="2.5"')],
  erika: [C(9), '#FFF6B8', '#F2C53A', '', petalas(['#FF5D6C', '#FF9A3D', '#FFD83D', '#5DCB5A', '#3DB8F0', '#4B6BE0', '#A05BE0', '#F070C0'], 9.5, 18)],
  koga: [D(CO), '#FF9CCB', '#D83A86', D('M20 20 C16 24 17 30 20 34')('fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"')],
  sabrina: [C(27), '#FFE08A', '#C98A1E', C(15)('fill="none" stroke="#10182c" stroke-width="2.5"') + C(9)('fill="#FFF6CE" stroke="#10182c" stroke-width="2"')],
  blaine: [D(FO), '#FFB347', '#D9261E', D('M32 56 C24 54 23 45 29 38 C31 43 35 41 35 35 C42 43 41 54 32 56Z')('fill="#FFE98A"')],
  giovanni: [D(FL), '#8EE08A', '#1F8A4C', '<path d="M32 13 V56 M32 28 L21 20 M32 28 L43 20 M32 41 L20 33 M32 41 L44 33" fill="none" stroke="#0F5A30" stroke-width="3" stroke-linecap="round"/>'],
  lorelei: [P(6, 26, 26, -90), '#D8F6FF', '#58B8E8', P(12, 17, 6, -90)('fill="#fff"'), D(fita)('fill="#2E5FA8" stroke="#10182c" stroke-width="2.5"')],
  bruno: [P(4, 28, 28, -90), '#FFB08A', '#B8482A', '<path d="M22 30 h20 v9 a7 7 0 0 1 -7 7 h-8 a5 5 0 0 1 -5 -5Z M22 30 v-5 h5 v5 M27 30 v-7 h5 v7 M32 30 v-7 h5 v7 M37 30 v-5 h5 v5" fill="#FFE3CF" stroke="#10182c" stroke-width="2"/>', D(fita)('fill="#7A2A1A" stroke="#10182c" stroke-width="2.5"')],
  agatha: [D('M32 7 C47 7 53 18 53 32 V55 L46 49 L39 56 L32 49 L25 56 L18 49 L11 55 V32 C11 18 17 7 32 7Z'), '#C9A6FF', '#5A2FA0', C(4.5, 24, 28)('fill="#fff"') + C(4.5, 40, 28)('fill="#fff"') + D('M23 37 Q32 45 41 37')('fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"')],
  lance: [D('M32 4 L42 18 L59 14 L50 31 L57 47 L41 46 L32 61 L23 46 L7 47 L14 31 L5 14 L22 18Z'), '#FF9A6A', '#4A3AB8', P(4, 11, 11, -90)('fill="#FFE08A" stroke="#10182c" stroke-width="2.5"')],
  blue: [D(CR), '#FFF0A0', '#E8A21E', C(5, 32, 38)('fill="#E0483C" stroke="#10182c" stroke-width="2"') + C(4, 18, 40)('fill="#3D7BE0" stroke="#10182c" stroke-width="2"') + C(4, 46, 40)('fill="#3D7BE0" stroke="#10182c" stroke-width="2"')],
  cheren: [P(4, 28, 28, -45), '#F2E6CF', '#A48A5C', '<path d="M18 24 H46 M18 32 H46 M18 40 H46" stroke="#6E5630" stroke-width="4" stroke-linecap="round"/>'],
  bede: [P(10, 28, 20), '#FFD6EC', '#E86AAE', P(10, 12, 5)('fill="#fff" stroke="#10182c" stroke-width="2"')],
  marnie: [D(LUA), '#C06AD8', '#2A1C48', P(10, 9, 4)('fill="#FF6FA8" stroke="#10182c" stroke-width="2" transform="translate(12 -8)"')],
  silver: [P(6, 27, 27, 0), '#F0F4FA', '#8A94A8', D('M22 44 L42 20 M22 32 L34 18 M30 46 L44 32')('fill="none" stroke="#C0263A" stroke-width="4.5" stroke-linecap="round"')],
  may: [D(G), '#FFC27A', '#E0482A', petalas(['#FFE9A8', '#FFE9A8', '#FFE9A8', '#FFE9A8', '#FFE9A8'], 5, 8)],
  hop: [D('M32 5 L55 13 V32 C55 46 45 55 32 60 C19 55 9 46 9 32 V13Z'), '#A8D4F2', '#3A5C9A', D('M32 16 V48 M22 26 H42')('stroke="#fff" stroke-width="6" stroke-linecap="round"')],
  leaf: [D('M8 56 C4 24 24 6 58 7 C60 40 42 60 8 56Z'), '#B6F08A', '#2E9A4A', D('M12 53 L46 19 M24 41 V27 M24 41 H38 M34 31 V20')('fill="none" stroke="#14602C" stroke-width="3" stroke-linecap="round"')],
  red: [C(28), '#FF6A5A', '#B8101E', '<path d="M4 32 A28 28 0 0 0 60 32Z" fill="#fff" stroke="#10182c" stroke-width="3"/>' + C(9)('fill="#FFE46A" stroke="#10182c" stroke-width="3"') + P(10, 6, 2.6)('fill="#E8A21E"')],
};
export function insignia(id, tem = true) {
  const m = INS[id]; if (!m) return ''; const g = 'ins' + (++n), [f, a, b, dentro = '', tras = ''] = m;
  return `<svg class="insig ${tem ? '' : 'falta'}" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${g}" x1=".2" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${tras}${f(`fill="url(#${g})" stroke="#10182c" stroke-width="3.2" stroke-linejoin="round"`)}${dentro}<path d="M15 17 Q24 8 36 9" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".55"/></svg>`;
}
// estojo com todas as insígnias; as que faltam aparecem apagadas
export const estojo = venc => `<div class="estojo">${LIGA.map(x => `<div class="esI" data-l="${x.id}" title="${x.ins}">${insignia(x.id, venc.includes(x.id))}</div>`).join('')}</div>`;

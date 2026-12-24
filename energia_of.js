// energia_of.js — v178: oficina da energia.js. Calcula os quadros dos golpes em segundo plano, para a luta não engasgar.
// Fila por folha: a que a luta está pedindo agora (urge) passa na frente; os quadros saem salteados, para logo haver um parecido com cada momento.
import { quadro } from './energia.js';
let fila = [], anda = false; const ORD = n => { const o = []; for (const p of [4, 2, 1]) for (let i = p === 4 ? 1 : 0; i < n; i += p) if (!o.includes(i)) o.push(i); return o; };
function passo() { const q = fila[0]; if (!q) { anda = false; return; } const i = q.o.shift(); if (!q.o.length) fila.shift(); try { const f = quadro(q.tipo, q.mat, q.P, i); postMessage({ k: q.k, i, w: f.w, h: f.h, px: f.px }, [f.px.buffer]); } catch (err) { postMessage({ erro: String(err) }); } setTimeout(passo, 0); }
onmessage = e => { const m = e.data; if (m.urge) { const j = fila.findIndex(q => q.k === m.urge); if (j > 0) fila.unshift(...fila.splice(j, 1)); return; } fila.push({ ...m, o: ORD(m.n) }); if (!anda) { anda = true; setTimeout(passo, 0); } };

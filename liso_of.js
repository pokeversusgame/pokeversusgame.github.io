// liso_of.js — v175: oficina do liso.js. Alisa as poses dos Pokémon em segundo plano, para a luta não engasgar.
// Recebe uma vez cada folha de poses (i, bmp) e depois os pedidos (ch, i, x, y, w, h, k); devolve cada pose pronta (ch, bmp).
import { ampliar } from './liso.js';
const FO = new Map(), fila = new Map();
async function faz({ ch, i, x, y, w, h, k }) {
  const f = FO.get(i); FO.delete(i); FO.set(i, f); const d = new Uint8ClampedArray(w * h * 4);
  for (let b = 0; b < h; b++) { const o = ((y + b) * f.w + x) * 4; if (y + b < f.h) d.set(f.d.subarray(o, o + w * 4), b * w * 4); }
  const bmp = await createImageBitmap(new ImageData(ampliar(d, w, h, k), w * k, h * k)); postMessage({ ch, bmp }, [bmp]);
}
onmessage = async e => {
  const m = e.data; try {
    if (m.bmp) { const w = m.bmp.width, h = m.bmp.height, c = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }); c.drawImage(m.bmp, 0, 0); m.bmp.close(); FO.set(m.i, { w, h, d: c.getImageData(0, 0, w, h).data });
      if (FO.size > 40) { const v = FO.keys().next().value; FO.delete(v); postMessage({ caiu: v }); }
      const l = fila.get(m.i) || []; fila.delete(m.i); for (const p of l) await faz(p); return; }
    if (FO.has(m.i)) return await faz(m); if (m.nova) { fila.has(m.i) ? fila.get(m.i).push(m) : fila.set(m.i, [m]); } else postMessage({ falta: m.ch, i: m.i });
  } catch (err) { postMessage({ erro: String(err) }); }
};

// rastro_of.js — v197: ajudante que calcula as folhas da matéria fora da tela. Recebe um pedido e devolve os pontos prontos.
import { quadro, figQuadro, distancia } from './rastro_conta.js';
const SI = new Map();
onmessage = e => { const m = e.data; try {
  if (m.sil) { SI.set(m.nome, distancia(m.sil)); return; }
  const r = m.tp === 'fig' ? figQuadro(m.est, SI.get(m.nome), m.i) : quadro(m.tp, m.est, m.i); postMessage({ id: m.id, p: r.p.buffer, w: r.w, h: r.h }, [r.p.buffer]);
} catch (x) { postMessage({ id: m.id, erro: String(x) }); } };

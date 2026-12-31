// PokeVersus (ex-Dawnclash) (web) — controles de toque para celular/tablet (11/12, pedido dele: jogar como app no celular).
// Direcional flutuante: nasce onde o polegar esquerdo encosta (metade esquerda da arena) e é analógico.
// Lado direito: os 4 golpes (os próprios botões do HUD, maiores), pulo/voo e troca. Botão de pausa no topo.
// Liga sozinho em tela de toque (pointer:coarse) ou no primeiro toque; com teclado nada muda.

export const joy = {x: 0, y: 0};
let ativo = false, pid = null, ox = 0, oy = 0;
const RAIO = 110;   // em px do palco (1600x900): curso máximo do direcional

export function ligarToque({aperta, pausar, emLuta}) {   // aperta(campo, valor): grava no objeto de toques do jogo (que é trocado a cada quadro)
  const $ = id => document.getElementById(id), corpo = document.body;
  const liga = () => {if (ativo) return; ativo = true; corpo.classList.add('toque', 'tqC'); window.dispatchEvent(new Event('toqueLigado'))};   // tqC = disposição em coluna, escolhida por ele em 12/12
  if (matchMedia('(pointer:coarse)').matches) liga();
  addEventListener('touchstart', liga, {passive: true, once: true});

  // converte coordenada da tela para px do palco escalado
  const LW = () => $('palco').offsetWidth || 1600;   // 1600 deitado, 900 com o celular em pé (body.retrato)
  const palco = () => $('palco').getBoundingClientRect(), k = () => palco().width / LW();
  const emPalco = e => {const r = palco(), s = r.width / LW(); return {x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s}};

  const zona = $('tqZona'), stick = $('tqStick'), bola = stick.firstElementChild;
  const solta = () => {pid = null; joy.x = joy.y = 0; stick.classList.remove('on')};
  zona.addEventListener('pointerdown', e => {if (pid !== null || !emLuta()) return; e.preventDefault(); pid = e.pointerId; zona.setPointerCapture(pid);
    const p = emPalco(e); ox = p.x; oy = p.y; stick.style.left = ox + 'px'; stick.style.top = oy + 'px'; bola.style.transform = 'translate(-50%,-50%)'; stick.classList.add('on')});
  zona.addEventListener('pointermove', e => {if (e.pointerId !== pid) return; e.preventDefault(); const p = emPalco(e);
    let dx = p.x - ox, dy = p.y - oy; const d = Math.hypot(dx, dy);
    if (d > RAIO) {dx *= RAIO / d; dy *= RAIO / d}
    bola.style.transform = `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`;
    // zona morta de 12%; acima de 60% do curso já é velocidade cheia
    const m = Math.min(1, Math.hypot(dx, dy) / RAIO), f = m < .12 ? 0 : Math.min(1, (m - .12) / .48) / (m || 1);
    joy.x = dx / RAIO * f; joy.y = dy / RAIO * f});
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) zona.addEventListener(ev, e => {if (e.pointerId === pid) solta()});

  const botao = (id, fn) => $(id).addEventListener('pointerdown', e => {e.preventDefault(); e.stopPropagation(); if (emLuta()) fn()});
  botao('tqEsq', () => aperta('esquiva', true));   // v197: a esquiva voltou
  botao('tqPulo', () => aperta('pulo', true));
  botao('tqTroca', () => aperta('troca', true));
  botao('tqMega', () => aperta('especial', true));
  $('tqPausa').addEventListener('pointerdown', e => {e.preventDefault(); if (emLuta()) pausar(true)});
  addEventListener('blur', solta);
  return {solta};
}

// os botões de golpe são montados a cada luta (montarHud): liga o toque neles
export function ligarGolpes(aperta) {
  for (let i = 0; i < 4; i++) {const b = document.getElementById('g' + i); if (!b) continue;
    b.addEventListener('pointerdown', e => {e.preventDefault(); aperta('golpe', i); b.classList.add('apertado')});
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => b.classList.remove('apertado'))}
}

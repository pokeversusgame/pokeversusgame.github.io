// teste_golpes.js — v168: tela de teste dos golpes. Só abre com ?golpes no endereço. Não grava nada: usa uma luta de treino com os dois parados.
import { ESPECIES, GOLPES } from './dados.js';
import { golpe, dirDe } from './motor.js';
import { MODELOS } from './px_modelo.js';
import { OPC } from './pxopc.js';
const LUG = { reto: [1, 0], vertical: [0, 1], diagonal: [.8, .6] };
export function abrir(A) {
  const st = { nome: 'Thunderbolt', a: 25, b: 143, quem: 0, lug: 'reto', res: 'auto', lento: 1, d: 0, repete: false }; let par = '', vez = 0, timer = 0;
  const nomes = Object.keys(GOLPES).filter(n => GOLPES[n].cat !== 'S' || GOLPES[n].ef).sort(), poke = Object.keys(ESPECIES).map(Number), novos = Object.keys(MODELOS);
  const op = (l, v) => l.map(([x, t]) => `<option value="${x}"${String(x) === String(v) ? ' selected' : ''}>${t}</option>`).join('');
  const el = document.createElement('div'); el.id = 'tgPainel';
  el.innerHTML = `<style>#tgPainel{position:fixed;left:50%;bottom:8px;transform:translateX(-50%);z-index:90;max-width:calc(100vw - 16px);box-sizing:border-box;background:rgba(12,18,34,.94);color:#fff;border-radius:12px;padding:8px 10px;font:600 13px system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center}
#tgPainel select,#tgPainel button{font:inherit;min-height:32px;border-radius:8px;border:1px solid #5b6a8f;background:#1d2a4a;color:#fff;padding:3px 8px;max-width:170px}#tgPainel button{cursor:pointer}#tgPainel button.on{background:#c8ff2e;color:#0b0e14}#tgPainel.min>:not(#tgMin):not(#tgVai){display:none}</style>
<button id="tgMin" aria-label="Esconder ou mostrar as opções">▾</button>
<select data-k="nome" aria-label="Golpe"><optgroup label="Animação nova">${op(novos.map(n => [n, n]), st.nome)}</optgroup><optgroup label="Todos">${op(nomes.filter(n => !novos.includes(n)).map(n => [n, n]), '')}</optgroup></select>
<select data-k="a" aria-label="Pokémon da esquerda">${op(poke.map(d => [d, ESPECIES[d].nome]), st.a)}</select><select data-k="b" aria-label="Pokémon da direita">${op(poke.map(d => [d, ESPECIES[d].nome]), st.b)}</select>
<select data-k="quem" aria-label="Quem ataca">${op([[0, 'Ataca: o primeiro'], [1, 'Ataca: o segundo']], 0)}</select>
<select data-k="lug" aria-label="Direção">${op([['reto', 'Lado a lado'], ['vertical', 'Na vertical'], ['diagonal', 'Na diagonal']], 'reto')}</select>
<select data-k="res" aria-label="Resultado">${op([['auto', 'Resultado real'], ['normal', 'Normal'], ['critico', 'Crítico'], ['super', 'Supereficaz'], ['fraco', 'Pouco eficaz'], ['imune', 'Sem efeito'], ['erra', 'Errou']], 'auto')}</select>
<select data-k="lento" aria-label="Velocidade">${op([[1, 'Velocidade normal'], [.25, 'Câmera lenta']], 1)}</select>
<button data-o="calmo">Menos clarões</button><button data-o="curto">Efeitos curtos</button><button id="tgRep">Repetir</button><button id="tgVai" class="on">▶ Usar golpe</button>`;
  document.body.appendChild(el); const peq = innerHeight < 520; if (peq) el.classList.add('min');   // no celular o painel começa fechado, para não tapar a luta
  const pinta = () => { for (const b of el.querySelectorAll('[data-o]')) b.classList.toggle('on', OPC[b.dataset.o]); el.querySelector('#tgRep').classList.toggle('on', st.repete); };
  function emitir(L) {   // o resultado escolhido muda só o aviso que chega ao desenho; a conta do dano continua a do motor
    if (L._tg) return; L._tg = 1; const o = L.emit.bind(L);
    L.emit = e => { if (e.tipo === 'acerto' && e.g && e.g.nome === st.nome && st.res !== 'auto') { if (st.res === 'imune') return o({ tipo: 'imune', f: e.alvo, g: e.g }); e.crit = st.res === 'critico'; e.ef = st.res === 'super' ? 2 : st.res === 'fraco' ? .5 : 1; e.pesado = false; if (e.crit || e.ef > 1) L.hitstop = .14; } return o(e); };
  }
  async function usar() {
    const eu = ++vez; clearTimeout(timer); window.__lento = 1; if (par !== st.a + '|' + st.b || !A.luta || A.luta.modo !== 'treino') { par = st.a + '|' + st.b; await A.iniciar([+st.a], [+st.b], { treino: true }); const t = document.getElementById('trIntro'); if (t) t.innerHTML = ''; }
    if (eu !== vez) return; const L = A.luta, V = A.vis; if (!L) return; V.inicio = 0; emitir(L); L.proj.length = 0; L.pend.length = 0; for (const p of L.pedras) p.estado = 2;
    const g = golpe(st.nome), F = L.f, X = F[+st.quem], Y = F[1 - st.quem], m = L.mapa.limite, cx = (m.x0 + m.x1) / 2, cy = (m.y0 + m.y1) / 2, d = +st.d || ({ melee: 130, dash: 150, prende: 120 }[g.forma] || 330), [ux, uy] = LUG[st.lug], s = +st.quem ? -1 : 1;
    for (const f of F) { f._ent = null; f.ia = false; f.vx = f.vy = f.kx = f.ky = f.z = 0; f.trava = f.intervalo = f.caido = f.iframes = f.esqAte = 0; f.feixe = f.dash = f.cava = f.preparo = f.canal = f.salto = f.cond = f.preso = f.prendendo = null; f.hp = f.st.hp; f.cd = [0, 0, 0, 0]; f.buffs.length = 0; }
    F[0].x = cx - ux * d / 2; F[0].y = cy - uy * d / 2; F[1].x = cx + ux * d / 2; F[1].y = cy + uy * d / 2; X.golpes = [g, g, g, g]; X.mira = Math.atan2(uy * s, ux * s); X.dir = dirDe(ux * s, uy * s); Y.dir = dirDe(-ux * s, -uy * s); Y.mira = X.mira + Math.PI;
    const espera = ms => new Promise(r => setTimeout(r, ms)); await espera(350); if (eu !== vez || A.luta !== L) return; window.__lento = +st.lento; if (st.res === 'erra') { Y.iframes = 1.2; Y.esqAte = L.t + 1.2; } X.cd = [0, 0, 0, 0]; X.trava = X.intervalo = 0; fila(L, X); if (st.repete) timer = setTimeout(usar, 2600 / st.lento);
  }
  const fila = (L, f) => { const p = L.passo.bind(L); L.passo = (dt, e) => { delete L.passo; const r = L.pedirGolpe(f, 0), ev = L.ev.slice(); p(dt, e); L.ev.unshift(...ev.filter(x => !L.ev.includes(x))); return r; }; };   // o golpe sai dentro do passo, para os avisos não se perderem
  el.onchange = e => { const k = e.target.dataset.k; if (k) { st[k] = e.target.value; e.target.blur(); usar(); } };
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; b.blur(); if (b.dataset.o) OPC.alternar(b.dataset.o); else if (b.id === 'tgRep') { st.repete = !st.repete; clearTimeout(timer); } else if (b.id === 'tgMin') return void el.classList.toggle('min'); else if (b.id === 'tgVai' && peq) el.classList.add('min'); pinta(); usar(); };
  el.addEventListener('pointerdown', e => e.stopPropagation()); pinta(); usar(); globalThis.__golpes = { st, usar };
}

// v164 "partida encontrada": os dois treinadores frente a frente antes da luta online, cada um com o seu "pronto".
// Só mostra o treinador (nunca os Pokémon: o time do rival continua escondido até a luta).
import * as TRN from './treinadores.js';
import * as P from './progresso.js';
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const num = v => Number.isFinite(+v) && v !== null ? Math.max(0, Math.min(1e6, Math.floor(+v))) : null;
const PRAZO = 40;
function lado(x, k) {
  const roupa = TRN.roupaValida(x.roupa) ? x.roupa : 'm0', cor = TRN.corValida(x.cor) ? x.cor : null, pts = num(x.pontos), v = num(x.v), d = num(x.d), fx = pts === null ? null : P.faixaDe(pts);
  return `<div class="acL ${k}"><img class="acTr" src="${TRN.src(roupa, cor)}" alt="" draggable="false"><div class="acTx"><div class="h acNm">${esc(x.nick || 'Trainer')}</div>
    <div class="acTit">${TRN.tituloTxt(TRN.tituloValido(x.titulo) ? x.titulo : 'trainer')}</div>
    <div class="acInfo">${fx ? `<b style="background:${fx.cor}">${fx.n}</b>` : ''}${v !== null && d !== null && v + d ? `<span>${v} WINS · ${Math.round(v / (v + d) * 100)}%</span>` : ''}</div><div class="acOk"></div></div></div>`;
}
// {eu, ele, titulo, confirma, aoPronto(), aoSair(motivo), caiu()} → {dele(x), eleOk(), fechar()}
export function abrirAchou(o) {
  document.getElementById('achou')?.remove();
  const el = document.createElement('div'); el.id = 'achou';
  el.innerHTML = `<div class="acTopo"><span class="h">MATCH FOUND</span><b>${esc(o.titulo)}</b></div><div class="acPar">${lado(o.eu, 'eu')}<div class="acVs h">VS</div>${lado(o.ele, 'ele')}</div>
    <div class="acPe">${o.confirma ? '<div class="btn volt" id="btPronto">Ready</div><div class="btn vid" id="btSairAchou">Leave</div>' : '<div class="acEsp">STARTING…</div>'}</div>`;
  document.getElementById('palco').appendChild(el);
  let eu = !o.confirma, ele = !o.confirma, fim = Date.now() + PRAZO * 1000, fechado = false;
  const q = s => el.querySelector(s);
  const pinta = () => { if (fechado) return; if (o.confirma) { const s = Math.max(0, Math.ceil((fim - Date.now()) / 1000));
      q('.eu .acOk').textContent = eu ? 'READY' : 'NOT READY'; q('.ele .acOk').textContent = ele ? 'READY' : 'NOT READY'; q('.eu .acOk').classList.toggle('on', eu); q('.ele .acOk').classList.toggle('on', ele);
      const b = q('#btPronto'); b.textContent = eu ? ele ? 'Starting…' : `Waiting · ${s}` : `Ready · ${s}`; b.classList.toggle('desl', eu); q('#btSairAchou').style.display = eu && ele ? 'none' : ''; } };
  const t = setInterval(() => { if (o.caiu()) return; pinta(); if (o.confirma && !(eu && ele) && Date.now() > fim + (eu ? 3000 : 0)) o.aoSair(eu ? 'OPPONENT DID NOT CONFIRM · NO POINTS CHANGED' : 'YOU DID NOT CONFIRM · NO POINTS CHANGED'); }, 250);
  if (o.confirma) { q('#btPronto').onclick = () => { if (eu) return; eu = true; pinta(); o.aoPronto(); }; q('#btSairAchou').onclick = () => { if (!(eu && ele)) o.aoSair('YOU LEFT · NO POINTS CHANGED'); }; }
  pinta();
  return {dele(x) { if (fechado) return; const v = q('.ele'); v.outerHTML = lado(x, 'ele'); pinta(); }, eleOk() { ele = true; pinta(); },
    fechar() { if (fechado) return; fechado = true; clearInterval(t); el.classList.add('sai'); setTimeout(() => el.remove(), 260); }};
}

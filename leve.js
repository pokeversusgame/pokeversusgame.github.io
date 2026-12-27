// leve.js — v181: modo leve e anotação de fechamento. Se a página cair (o navegador do celular fecha e abre de novo sozinho), a próxima abertura
// percebe, liga o modo leve neste aparelho e guarda em que ponto parou. Tudo fica só no aparelho; nada é enviado.
const K = 'pvVida', KL = 'pvLeve', KC = 'pvQueda', VERSAO = 191;
const le = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, poe = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const toque = typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches, antes = le(K);
// vivo = a página anterior não se despediu: ela caiu (só conta em aparelho de toque e se foi há pouco)
// v182: quedas de versões anteriores não contam (a causa era a oficina que se multiplicava, já corrigida): o aparelho volta ao modo normal
if (toque && (le(KC) || {v: VERSAO}).v < 182) desliga();
export const caiu = !!(toque && antes && antes.vivo && antes.v >= 182 && Date.now() - antes.t < 90000);
if (toque && /[?&]normal/.test(location.search)) desliga();   // ?normal no endereço desliga o modo leve
if (caiu) { const c = le(KC) || {n: 0}; poe(KC, {n: c.n + 1, ponto: antes.p, tela: antes.tela, seg: antes.s, v: antes.v}); poe(KL, 1); }
export const LEVE = !!(toque && le(KL));
let p = 'load', t0 = Date.now(), fora = false;
const grava = vivo => poe(K, {vivo, t: Date.now(), p, s: Math.round((Date.now() - t0) / 1000), tela: innerWidth + 'x' + innerHeight, v: VERSAO});
// v188: rastro do fim da luta. Fica anotado o passo em que ela está; chegar a um menu ou a outra luta apaga. Se sobrou na abertura, foi ali que parou
const KF = 'pvFim', fimAntes = le(KF); try { localStorage.removeItem(KF); } catch (e) {}
let temFim = false; export const passo = n => { if (toque) { temFim = true; p = n; poe(KF, {n, t: Date.now(), v: VERSAO}); } };
export const parouEm = () => fimAntes && Date.now() - fimAntes.t < (antes && antes.vivo ? 864e5 : 6e5) ? fimAntes : null;
export const ponto = n => { if (p === n) return; p = n; if (temFim && /^(menu|escolha$|luta$)/.test(n)) { temFim = false; try { localStorage.removeItem(KF); } catch (e) {} } if (toque && !fora) grava(true); };
export const MOVEL = toque;
// v187: devolve na hora a memória de um desenho que não serve mais (no iPhone ela só voltava bem depois, e ia somando a cada batalha)
export const solta = v => { try { if (!v) return; if (v.close) v.close(); else v.width = v.height = 0; } catch (e) {} };
// v187: o que deu errado por último, para a tela inicial contar. Fica só no aparelho
export const nota = m => { poe('pvErro', {m: String(m).slice(0, 160), p, v: VERSAO, t: Date.now()}); };
export const ultErro = () => { const e = le('pvErro'); return e && Date.now() - e.t < 864e5 ? e : null; };
export const queda = () => le(KC);
export function desliga() { try { localStorage.removeItem(KL); localStorage.removeItem(KC); } catch (e) {} }
if (toque) { grava(true); setInterval(() => { if (!fora) grava(true); }, 1000);
  addEventListener('pagehide', () => { fora = true; grava(false); }); addEventListener('pageshow', () => { fora = false; grava(true); });
  document.addEventListener('visibilitychange', () => { fora = document.hidden; grava(!fora); });
  addEventListener('resize', () => { if (!fora) grava(true); }); }

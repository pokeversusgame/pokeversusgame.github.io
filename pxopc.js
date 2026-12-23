// pxopc.js — v168: opções de efeitos (menu de pausa), guardadas no aparelho. calmo = menos clarões e tremores; curto = efeitos mais curtos.
const le = k => { try { return localStorage.getItem(k) === '1'; } catch (e) { return false; } };
export const OPC = {
  calmo: le('pvCalmo'), curto: le('pvCurto'),
  alternar(k) { this[k] = !this[k]; try { localStorage.setItem(k === 'calmo' ? 'pvCalmo' : 'pvCurto', this[k] ? '1' : '0'); } catch (e) {} return this[k]; },
  get treme() { return this.calmo ? .15 : 1; },   // quanto da sacudida da câmera sobra
};

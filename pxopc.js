// pxopc.js — v168: opções de efeitos (menu de pausa), guardadas no aparelho. calmo = menos clarões e tremores; curto = efeitos mais curtos.
const le = k => { try { return localStorage.getItem(k) === '1'; } catch (e) { return false; } };
export const OPC = {
  calmo: le('pvCalmo'), curto: le('pvCurto'), perto: le('pvPerto'),   // v172: perto = câmera mais fechada nos Pokémon
  alternar(k) { this[k] = !this[k]; try { localStorage.setItem({calmo: 'pvCalmo', curto: 'pvCurto', perto: 'pvPerto'}[k], this[k] ? '1' : '0'); } catch (e) {} return this[k]; },
  get treme() { return this.calmo ? .15 : 1; },   // quanto da sacudida da câmera sobra
};

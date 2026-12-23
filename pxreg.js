// pxreg.js — v148: registro das camadas novas de efeito de golpe (pixel art grande, uma por família de golpe).
// Cada camada é um objeto com:
//   cobre(g)            -> true se ESTA camada desenha o golpe g (aí o jogo não toca a animação antiga do Fire Ash nem a do efeitos.js)
//   evento(e, L)        -> recebe todos os eventos do motor (golpe, proj, acerto, raio, onda, cone, pilar, esquiva...)
//   update(dt, L, dtr)  -> dt em segundos (0 no hitstop); dtr = relógio real (v168, não para no hitstop)
//   desenhar(c, camada) -> camada = 'chao' | 'atras' | 'frente'; c já está nas coordenadas do mundo (câmera aplicada)
//   limpar()
export const CAMADAS = [];
export function registrar(c) { if (!CAMADAS.includes(c)) CAMADAS.push(c); return c; }
export function cobre(g) { if (!g) return false; for (const c of CAMADAS) { try { if (c.cobre(g)) return true; } catch (e) {} } return false; }
export function evento(e, L) { for (const c of CAMADAS) { try { c.evento(e, L); } catch (err) { console.warn('PX', err); } } }
export function update(dt, L, dtr = dt) { for (const c of CAMADAS) { try { c.update(dt, L, dtr); } catch (err) { console.warn('PX', err); } } }
export function desenhar(ctx, camada) { for (const c of CAMADAS) { try { c.desenhar(ctx, camada); } catch (err) { console.warn('PX', err); } } }
export function limpar() { for (const c of CAMADAS) { try { c.limpar(); } catch (e) {} } }

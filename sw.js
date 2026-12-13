// PokeVersus (ex-Dawnclash) — service worker (11/12): deixa instalar como app e jogar sem internet.
// Código (html/js/css/manifest): rede primeiro, cópia guardada só se cair a internet -> atualização chega sem reinstalar.
// Imagens, sons e sprites (178 MB no total): guarda conforme o jogo usa (cache primeiro), nunca baixa tudo de uma vez.
const VERSAO = 'dawnclash-v1', CODIGO = 'dawnclash-codigo-v1';
const BASE = ['./', './index.html', './estilo.css', './manifest.webmanifest', './icones/icone-192.png'];
self.addEventListener('install', e => {e.waitUntil(caches.open(CODIGO).then(c => c.addAll(BASE)).then(() => self.skipWaiting()))});
self.addEventListener('activate', e => {e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO && k !== CODIGO).map(k => caches.delete(k)))).then(() => self.clients.claim()))});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return;
  const codigo = /\.(html|js|mjs|css|webmanifest)$/.test(u.pathname) || u.pathname.endsWith('/');
  if (codigo) {
    e.respondWith(fetch(r).then(resp => {if (resp.ok) {const cp = resp.clone(); caches.open(CODIGO).then(c => c.put(r, cp))} return resp})
      .catch(() => caches.match(r, {ignoreSearch: true})));
    return;
  }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(resp => {
    if (resp.ok && resp.status === 200) {const cp = resp.clone(); caches.open(VERSAO).then(c => c.put(r, cp))} return resp})));
});

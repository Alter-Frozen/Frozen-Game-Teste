// Projeto Frozen — guarda o jogo no aparelho (funciona sem internet) e pega a versão nova sempre que tiver internet
const V = 'frozen-20261222-080138';
const BASE = ['./', './index.html', './manifest.webmanifest', './icone_192.png', './icone_512.png'];
const ESPERA = 7000;   // internet muito ruim: depois disso abre a versão guardada (a nova termina de baixar por trás e entra na próxima vez)
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(BASE.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const rede = (async () => {   // só vale quando baixou inteiro e certo
    const r = await fetch(e.request, {cache: 'no-store'}); if (!r.ok) throw r;
    const c = await caches.open(V); await c.put(e.request, r.clone()).catch(er => { if (er.name !== 'QuotaExceededError') throw er; }); return r; })();   // (celular sem espaço: joga mesmo assim)
  e.waitUntil(rede.catch(() => {}));
  e.respondWith((async () => {
    const c0 = await caches.open(V), guardada = (await c0.match(e.request, {ignoreSearch: true})) || (e.request.mode === 'navigate' ? await c0.match('./index.html') : undefined);
    if (!guardada) return rede.catch(r => r instanceof Response ? r : Response.error());
    return Promise.race([rede.catch(() => guardada), new Promise(ok => setTimeout(() => ok(guardada), ESPERA))]);
  })());
});

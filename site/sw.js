// Projeto Frozen — guarda o jogo no aparelho (funciona sem internet) e pega a versão nova assim que ela sai
// (24/12) O jogo cresceu. Antes ele era baixado inteiro toda vez que abria; agora só pergunta o número da versão (versao.txt): se não mudou, abre na hora o que já está guardado.
const VERSAO = '20261224-201008', V = 'frozen-' + VERSAO, PAGINA = './index.html', RESTO = ['./manifest.webmanifest', './icone_192.png', './icone_512.png'];
const CONFERE = 3000;    // quanto espera a resposta de "tem versão nova?" antes de abrir a guardada
const ESPERA = 12000;    // saiu versão nova e a internet está ruim: depois disso abre a guardada (a nova termina de baixar por trás e entra na próxima vez)
async function pega(v) {   // a página da versão v: a que já está guardada, ou baixa inteira, confere se é ela mesmo e guarda
  const c = await caches.open('frozen-' + v), g = await c.match(PAGINA); if (g) return g;
  const r = await fetch(PAGINA, {cache: 'no-store'}); if (!r.ok) throw new Error('página ' + r.status);
  const t = await r.text(); if (!t.slice(0, 4000).includes('name="versao" content="' + v + '"')) throw new Error('o servidor ainda está entregando outra versão');
  const p = new Response(t, {headers: {'Content-Type': 'text/html; charset=utf-8'}});
  await c.put(PAGINA, p.clone()).catch(er => { if (er.name !== 'QuotaExceededError') throw er; }); return p;   // (celular sem espaço: joga mesmo assim)
}
async function versaoNoAr() {   // só o número; sem internet ou demorando, devolve nada
  try { const r = await Promise.race([fetch('./versao.txt', {cache: 'no-store'}), new Promise((_, no) => setTimeout(() => no(new Error('demorou')), CONFERE))]); const v = r.ok ? (await r.text()).trim() : ''; return /^\d{8}-\d{6}$/.test(v) ? v : ''; } catch (e) { return ''; }
}
async function abre(e) {
  const guardada = await (await caches.open(V)).match(PAGINA), v = await versaoNoAr();
  if (guardada && (!v || v === VERSAO)) return guardada;
  if (!guardada) return v ? pega(v).catch(() => fetch(e.request)) : fetch(e.request);
  const nova = pega(v); e.waitUntil(nova.then(() => {}, () => {}));
  return Promise.race([nova.catch(() => guardada), new Promise(ok => setTimeout(() => ok(guardada), ESPERA))]);
}
self.addEventListener('install', e => e.waitUntil((async () => { await pega(VERSAO); const c = await caches.open(V); await c.addAll(RESTO.map(u => new Request(u, {cache: 'reload'}))); await self.skipWaiting(); })()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /versao\.txt$/.test(u.pathname)) return;
  if (e.request.mode === 'navigate') { e.respondWith(abre(e)); return; }
  e.respondWith((async () => { try { const r = await fetch(e.request, {cache: 'no-cache'}); if (r.ok) return r; throw r; } catch (r) { return (await caches.match(e.request, {ignoreSearch: true})) || (r instanceof Response ? r : Response.error()); } })());   // ícones e manifesto
});

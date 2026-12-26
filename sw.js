// guarda o jogo no aparelho: o que ja foi baixado abre sem gastar internet de novo.
// A pagina e os indices (.json) vem sempre da internet primeiro, para a versao nova chegar; sem internet, vale o que esta guardado.
const CAIXA = 'ouvinte-arquivos-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range')) return;
  if (r.mode === 'navigate' || /(\.json|\.html)$/.test(u.pathname)) e.respondWith(daRede(e, r, u));
  else if (u.pathname.includes('/assets/')) e.respondWith(doAparelho(e, r, u));
});
const chave = u => u.origin + u.pathname;
const guarda = (e, k, res) => { if (res.status === 200) { const c = res.clone(); e.waitUntil(caches.open(CAIXA).then(x => x.put(k, c)).catch(() => {})); } return res; }; // (sem espaco no aparelho: so nao guarda)
async function daRede(e, r, u) {
  const rede = fetch(r).then(res => guarda(e, chave(u), res));
  // internet ruim: se ja ha uma copia guardada, ela entra depois de 6 segundos de espera
  const depois = new Promise(ok => setTimeout(async () => ok(await caches.match(chave(u))), 6000)).then(g => g || rede);
  try { return await Promise.race([rede, depois]); } catch (x) { const g = await caches.match(chave(u)); if (g) return g; throw x; }
}
async function doAparelho(e, r, u) {
  const g = await caches.match(chave(u)).catch(() => null); if (g) return g;
  return guarda(e, chave(u), await fetch(r));
}

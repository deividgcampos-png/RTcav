// RTcav — mantém o app disponível sem sinal (dentro da cavidade)
const CACHE = 'rtcav-v3';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png',
  './js/core.js', './js/ar.js', './js/planta.js', './js/recursos.js', './js/coleta.js', './js/clima.js',
  './js/relev.js', './js/fichas.js', './js/views.js', './js/app.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

const fromCache = req => caches.match(req, { ignoreSearch: true })
  .then(hit => hit || (req.mode === 'navigate' ? caches.match('./index.html') : undefined));

// Arquivos do app: rede primeiro (versão nova assim que publicada); sem sinal, o que está guardado.
function networkFirst(req) {
  return new Promise(resolve => {
    let done = false;
    const finish = r => { if (!done && r) { done = true; resolve(r); } };
    const timer = setTimeout(() => fromCache(req).then(finish), 4000);
    fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      clearTimeout(timer); finish(res);
    }).catch(() => {
      clearTimeout(timer);
      fromCache(req).then(hit => { if (!done) { done = true; resolve(hit || Response.error()); } });
    });
  });
}

// Fontes e outros arquivos de fora: o que está guardado primeiro.
function cacheFirst(req) {
  return caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith(new URL(req.url).origin === self.location.origin ? networkFirst(req) : cacheFirst(req));
});

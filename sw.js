// Офлайн-режим сайта. Страница всегда берётся из сети, если она доступна,
// поэтому обновления видны сразу; без сети открывается сохранённая копия.
// Автор: zyrvane · Сделано с помощью Claude AI
const CACHE = 'portfolio-v13';
const CORE = ['/', '/assets/site.css?v=13', '/assets/glitch-worker.js?v=13', '/assets/icon.svg',
  '/assets/cover-aurel.svg', '/assets/cover-printshare.svg', '/assets/app-aurel.svg', '/assets/app-printshare.svg', '/manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // только свой сайт; страницы проектов (например /Aurel/) и чужие адреса не трогаем
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname !== '/' && !url.pathname.startsWith('/assets/') && url.pathname !== '/index.html' && url.pathname !== '/manifest.webmanifest') return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('/')))
  );
});

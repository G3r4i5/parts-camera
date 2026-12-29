/* Keeps the app on the phone so it opens with no signal.
   Bump VERSION on every release so phones pick up the new files. */
const VERSION = 'farm-maint-v2';
const SHELL = [
  './', './index.html', './app.js', './app.css', './manifest.webmanifest', './icon-192.png', './icon-512.png',
  '../jszip.min.js', '../barlow-400.woff2', '../barlow-600.woff2', '../barlow-700.woff2',
  '../barlow-semi-condensed-700.woff2', '../ibm-plex-mono-500.woff2'
];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('farm-maint-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;           // Google sign-in and Drive go straight to the network
  if (/farm-starter\.json$|support\.html$|dm-data\.js$/.test(url.pathname)) return;  // optional private files
  if (req.mode === 'navigate') {
    e.respondWith(caches.match('./index.html').then(hit => {
      const net = fetch(req).then(res => { if (res.ok) { const c = res.clone(); caches.open(VERSION).then(x => x.put('./index.html', c)); } return res; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => {
    const net = fetch(req).then(res => { if (res.ok) { const c = res.clone(); caches.open(VERSION).then(x => x.put(req, c)); } return res; }).catch(() => hit);
    return hit || net;
  }));
});

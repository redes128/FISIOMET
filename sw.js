// Fisiomet · Service Worker: funciona sin conexión (interfaz) y muestra notificaciones
const VERSION = 'fisiomet-v1';
const BASE = ['./', 'index.html', 'app.html', 'manifest.webmanifest', 'assets/css/base.css', 'assets/css/app.css', 'assets/css/landing.css',
  'assets/js/config.js', 'assets/js/db.js', 'assets/js/demo-data.js', 'assets/js/icons.js', 'assets/js/ui.js', 'assets/js/defs.js', 'assets/js/ctx.js',
  'assets/js/app.js', 'assets/js/v-clinica.js', 'assets/js/v-finanzas.js', 'assets/js/v-admin.js', 'assets/js/v-portales.js',
  'assets/js/landing.js', 'assets/js/i18n.js', 'assets/js/chatbot.js',
  'assets/img/logo.png', 'assets/img/logo-mark.png', 'assets/img/icon-192.png', 'assets/img/icon-512.png', 'assets/img/badge-96.png', 'assets/img/favicon-64.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.allSettled(BASE.map(u => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (/supabase\.co$/.test(u.hostname)) return; // datos: siempre en vivo
  const propio = u.origin === location.origin;
  const cdn = /fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/.test(u.hostname);
  if (!propio && !cdn) return;
  // red primero (para ver siempre la última versión), caché si no hay internet
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok && (propio || cdn)) { const copia = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request).then(r => r || (e.request.mode === 'navigate' ? caches.match('app.html') : undefined))));
});

// Web Push (cuando la función enviar-push está configurada)
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch { d = { title: 'Fisiomet', body: e.data?.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Fisiomet', {
    body: d.body || '', icon: 'assets/img/icon-192.png', badge: 'assets/img/badge-96.png', data: { url: d.url || 'app.html' }, vibrate: [80, 40, 80],
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || 'app.html', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if (c.url.includes('app.html')) { c.navigate(url); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});

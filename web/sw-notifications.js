// Service worker de SentiqS, pour les notifications seulement — 19/12/2026.
//
// YORO : « Les pop-up doivent laisser un aperçu sur l'écran de verrouillage
// également. » Sur Android, Chrome refuse `new Notification()` dans une page :
// une notification système (barre d'état, écran de verrouillage, montre)
// passe obligatoirement par un service worker (registration.showNotification).
// Celui-ci ne fait QUE cela : aucun gestionnaire `fetch`, donc il ne met rien
// en cache et ne touche à aucune requête de la page.
'use strict';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (ev) => ev.waitUntil(self.clients.claim()));

// Un toucher sur la notification ramène SentiqS au premier plan et ouvre
// l'actu ; si l'appli est fermée, il l'ouvre.
self.addEventListener('notificationclick', (ev) => {
  ev.notification.close();
  const d = ev.notification.data || {};
  ev.waitUntil((async () => {
    const fenetres = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const page = fenetres.find((c) => /SentiqS_Web\.html|\/$/.test(new URL(c.url).pathname)) || fenetres[0];
    if (page) {
      try { await page.focus(); } catch (_) { /* focus refusé : la page reçoit quand même le message */ }
      page.postMessage({ type: 'sentiqs-notif', id: d.id || null, vue: d.vue || null });
      return;
    }
    const url = new URL('SentiqS_Web.html', self.registration.scope);
    if (d.id) url.searchParams.set('actu', d.id);
    if (d.vue) url.searchParams.set('vue', d.vue);
    await self.clients.openWindow(url.href);
  })());
});

// Alertes appli fermée (20/12/2026, audit face aux grands outils). Le job de
// collecte pousse chaque nouveau FLASH ou ALERTE par Firebase Cloud Messaging
// (scripts/lib/alertes-push.js), en message de DONNÉES : c'est ici qu'on
// construit la notification. Même tag que celles de la page ouverte
// (« sentiqs-<id> ») : la même actu n'apparaît jamais deux fois. Si SentiqS
// est à l'écran, la page affiche déjà sa propre fenêtre : rien de plus ici.
self.addEventListener('push', (ev) => {
  let p = {};
  try { p = ev.data ? ev.data.json() : {}; } catch (_) { p = {}; }
  const d = (p && p.data) || p || {};
  if (!d.titre) return;
  ev.waitUntil((async () => {
    const fenetres = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (fenetres.some((c) => c.visibilityState === 'visible')) return;
    const crit = d.crit === '1';
    await self.registration.showNotification(String(d.titre), {
      body: String(d.corps || ''),
      tag: String(d.tag || ('sentiqs-' + (d.id || 'alerte'))),
      icon: 'icons/icone-192.png',
      badge: 'icons/icone-192.png',
      renotify: true,
      requireInteraction: crit,
      vibrate: crit ? [200, 100, 200, 100, 200] : [150, 80, 150],
      timestamp: Date.now(),
      data: { id: d.id || null, vue: d.vue || null },
    });
  })());
});

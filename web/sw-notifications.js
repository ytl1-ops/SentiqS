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

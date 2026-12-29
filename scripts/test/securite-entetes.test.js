'use strict';
// En-têtes de sécurité de Firebase Hosting (firebase.json, 19/12/2026).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const regles = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'firebase.json'), 'utf8')).hosting.headers;
const regle = regles.find((r) => r.regex && r.headers.some((h) => h.key === 'X-Content-Type-Options'));

test('les en-têtes de sécurité sont posés sur tout le site', () => {
  assert.ok(regle, 'règle des en-têtes de sécurité absente');
  const v = (k) => (regle.headers.find((h) => h.key === k) || {}).value;
  assert.strictEqual(v('X-Content-Type-Options'), 'nosniff');
  assert.strictEqual(v('Referrer-Policy'), 'strict-origin-when-cross-origin');
  assert.strictEqual(v('X-Frame-Options'), 'SAMEORIGIN');
  assert.strictEqual(v('Content-Security-Policy'), "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; upgrade-insecure-requests");
  // La fenêtre de connexion Google doit pouvoir répondre à la page.
  // Retiré le 29/12 : connexion Google bloquée après la mise en ligne, on revient à l'état d'avant.
  assert.ok(!v('Cross-Origin-Opener-Policy'));
  assert.match(v('Permissions-Policy'), /camera=\(\)/);
  // « Ma matinée » peut afficher la ville, à la demande : la page seule, jamais un cadre tiers.
  assert.match(v('Permissions-Policy'), /geolocation=\(self\)/);
  // Google Pay s'ouvre dans un cadre : la permission « payment » ne doit pas être retirée.
  assert.doesNotMatch(v('Permissions-Policy'), /payment/);
});

test('les pages internes de Firebase Auth (/__/) ne reçoivent pas l\'interdiction de cadre', () => {
  // La connexion Google charge /__/auth/iframe dans un cadre, parfois depuis
  // un autre domaine (firebaseapp.com dans web.app) : l'interdire casserait la connexion.
  const re = new RegExp(regle.regex);
  for (const p of ['/', '/index.html', '/SentiqS_Web.html', '/pays/mali.html', '/agenda/flux/x.ics', '/_a']) {
    assert.ok(re.test(p), p);
  }
  for (const p of ['/__/auth/iframe', '/__/auth/handler', '/__/firebase/init.json']) {
    assert.ok(!re.test(p), p);
  }
});

test('un bulletin indexable porte ses données structurées et son fil d\'Ariane', () => {
  const { teteSeo } = require(path.join(__dirname, '..', 'lib', 'bulletin.js'));
  const t = teteSeo({ titre: 'Mali </script> — bulletin', description: 'd', chemin: 'bulletins/ML/dernier.html', indexable: true, pays: 'Mali' });
  const m = t.match(/<script type="application\/ld\+json">(.*?)<\/script>/);
  assert.ok(m, 'bloc absent');
  const g = JSON.parse(m[1])['@graph'];
  assert.strictEqual(g[0]['@type'], 'WebPage');
  assert.strictEqual(g[1].itemListElement.length, 3);
  assert.strictEqual(g[1].itemListElement[2].name, 'Mali');
  // Un bulletin daté reste hors index : pas de données structurées.
  assert.doesNotMatch(teteSeo({ titre: 'x', description: 'y', chemin: 'bulletins/ML/2026-12-19.html', indexable: false }), /ld\+json/);
});

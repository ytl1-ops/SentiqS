'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const r = require('../reseau-entreprise');
const lire = (f) => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');

test('aucun relais public dans la politique de sécurité servie', () => {
  const t = r.sansRelais(lire('web/SentiqS_Web.html'));
  const csp = t.match(/<meta http-equiv="Content-Security-Policy"[^>]*>/)[0];
  r.RELAIS.forEach((h) => assert.ok(!csp.includes(h), h));
  assert.ok(csp.includes('https://*.googleapis.com'));
});

test('la collecte ouvre la page publiée sans être bloquée par cette politique', () => {
  assert.match(lire('scripts/collecte-planifiee.js'), /bypassCSP:\s*true/);
});

test('les bibliothèques sont reconnues et les deux publications les hébergent', () => {
  const urls = lire('web/SentiqS_Web.html').match(r.URL_SCRIPT);
  assert.ok(urls.length >= 4);
  assert.equal(r.cheminLocal(urls[0]).startsWith('lib/'), true);
  ['.github/workflows/gh-pages-deploy.yml', '.github/workflows/apercu-branche.yml']
    .forEach((f) => assert.match(lire(f), /node scripts\/reseau-entreprise\.js/));
});

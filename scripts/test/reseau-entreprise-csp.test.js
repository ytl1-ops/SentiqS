'use strict';
// Réseaux d'entreprise : une fois tout hébergé, les CDN sortent de la politique
// servie ; security.txt dit où signaler une faille et n'est pas périmé.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { sansCdn, sansPreconnexion } = require('../reseau-entreprise');

const WEB = path.join(__dirname, '..', '..', 'web');

test('les CDN sortent des directives de chargement, pas de connect-src', () => {
  const t = sansCdn(fs.readFileSync(path.join(WEB, 'SentiqS_Web.html'), 'utf8'));
  const csp = t.match(/<meta[^>]+Content-Security-Policy[^>]*>/)[0];
  for (const d of ['script-src', 'style-src', 'font-src']) {
    const v = csp.match(new RegExp(d + '([^;"]*)'))[1];
    assert.doesNotMatch(v, /jsdelivr|sheetjs|fonts\.g/, d);
    assert.match(v, /'self'/, d);
  }
  assert.match(csp, /connect-src[^;]*cdn\.jsdelivr\.net/);
  assert.match(csp, /script-src[^;]*apis\.google\.com/);
  assert.doesNotMatch(sansPreconnexion(t), /rel="preconnect" href="https:\/\/cdn\.jsdelivr/);
});

test('security.txt est présent, avec un contact et une date à venir', () => {
  const t = fs.readFileSync(path.join(WEB, '.well-known', 'security.txt'), 'utf8');
  assert.match(t, /^Contact: https:\/\/sentiqs\.com\//m);
  assert.ok(Date.parse(t.match(/^Expires: (.+)$/m)[1]) > Date.now(), 'security.txt périmé : repousser « Expires »');
});

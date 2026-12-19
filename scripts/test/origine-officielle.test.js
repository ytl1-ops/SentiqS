'use strict';
// Bandeau « copie non officielle » (web/js/origine-officielle.js, 19/12/2026).
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { hoteOfficiel } = require(path.join(__dirname, '..', '..', 'web', 'js', 'origine-officielle.js'));

test('les adresses officielles ne déclenchent pas le bandeau', () => {
  for (const h of ['sentiqs-235ce.web.app', 'SENTIQS-235CE.WEB.APP', 'sentiqs-235ce.firebaseapp.com',
    'sentiqs-235ce--apercu-l0yqdwdv.web.app', 'ytl1-ops.github.io', 'localhost', '127.0.0.1', '',
    'sentiqs.com', 'www.sentiqs.com', 'sentiqs--235ce-web-app.translate.goog']) {
    assert.strictEqual(hoteOfficiel(h), true, h);
  }
});

test('une copie hébergée ailleurs déclenche le bandeau', () => {
  for (const h of ['sentiqs-235ce.web.app.evil.com', 'copie.github.io', 'autre-235ce.web.app',
    'sentiqs-235ce--x.web.app.exemple.org', 'faux-sentiqs.com', 'sentiqs.netlify.app', 'exemple.com']) {
    assert.strictEqual(hoteOfficiel(h), false, h);
  }
});

'use strict';
// 02/01/2027 : connexion Google bloquée. La page sert la fenêtre de connexion
// depuis son propre domaine (DOMAINE_AUTH_HOSTING) : frame-src doit l'admettre.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const lire = (f) => fs.readFileSync(path.join(__dirname, '..', '..', 'web', f), 'utf8');

test('frame-src admet le domaine de la page quand la connexion passe par lui', () => {
  if (!/var DOMAINE_AUTH_HOSTING = true;/.test(lire('js/firebase-config.js'))) return;
  const csp = lire('SentiqS_Web.html').match(/frame-src[^;"]*/)[0];
  assert.match(csp, /'self'/);
});

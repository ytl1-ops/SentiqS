'use strict';
// 02/01/2027 (« travaille sur ce que tu ne peux pas garantir ») : un seul
// chemin pour les e-mails, et chaque fichier partagé part avec le nom.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const lire = (f) => fs.readFileSync(path.join(__dirname, '..', '..', 'web', f), 'utf8');
const HTML = lire('SentiqS_Web.html');

test('aucun e-mail ne contourne la construction commune (longueur, CRLF)', () => {
  assert.doesNotMatch(HTML + lire('js/envoi-equipe.js'), /location\.href = 'mailto:/);
});
test('un fichier partagé porte le nom dans son message', () => {
  const sans = (HTML.match(/navigator\.share\(\{[^\n]*files: \[(?:file|fichier)\][^\n]*/g) || []).filter((l) => !/signatureEnvoiActuelle|texteAlt/.test(l));
  assert.deepStrictEqual(sans, []);
});

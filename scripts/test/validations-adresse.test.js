// L'adresse e-mail de l'analyste ne doit être lisible par aucun client (19/12/2026).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const regles = fs.readFileSync(path.join(__dirname, '..', '..', 'firebase', 'firestore.rules'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'SentiqS_Web.html'), 'utf8');
const E = require('../lib/exporter-statiques');

test('les validations Firestore (qui portent l\'adresse) ne sont lues que par l\'administrateur', () => {
  const bloc = regles.slice(regles.indexOf('match /validations/{cle}'), regles.indexOf('match /journal_validations'));
  assert.match(bloc, /allow read: if estAdmin\(\);/);
  assert.ok(!/allow read: if connecte\(\)/.test(bloc));
});

test('la page ne lit Firestore que pour l\'analyste ; l\'export public ne porte pas d\'adresse', () => {
  const f = html.slice(html.indexOf('async function chargerValidations()'), html.indexOf('// Proposition de note'));
  assert.match(f, /if \(estAdmin\(/);
  assert.ok(!/data === null \|\|/.test(f));
  const pub = E.validationsPubliques([{ cle: 'k', decision: 'confirme', source: 'C', info: '2', par: 'analyste@exemple.org', parUid: 'u', le: '2026-12-03T12:00:00Z', note: '' }]);
  assert.ok(!JSON.stringify(pub).includes('@'));
});

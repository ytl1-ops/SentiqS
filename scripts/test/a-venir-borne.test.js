'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { aVenirBorne } = require('../lib/a-venir-borne');

test('« À venir » : un appel qui ne répond jamais ne bloque pas le bulletin', async () => {
  const lire = aVenirBorne({ delaiMs: 20, budgetMs: 1000, avertir: () => {} });
  assert.deepStrictEqual(await lire('CV', () => new Promise(() => {})), []);
  assert.deepStrictEqual(await lire('DJ', async () => [{ titre: 'x' }]), [{ titre: 'x' }]);
});

test('« À venir » : budget du passage épuisé, plus aucun appel', async () => {
  const lire = aVenirBorne({ delaiMs: 20, budgetMs: 30, avertir: () => {} });
  await lire('A', () => new Promise(() => {}));
  await lire('B', () => new Promise(() => {}));
  let appels = 0;
  assert.deepStrictEqual(await lire('C', async () => { appels++; return [1]; }), []);
  assert.strictEqual(appels, 0);
});

test('la collecte passe par le délai borné', () => {
  const s = fs.readFileSync(path.join(__dirname, '..', 'collecte-planifiee.js'), 'utf8');
  assert.match(s, /lireAVenir\(cy, \(\) => page\.evaluate/);
  assert.doesNotMatch(s, /d\.aVenir = typeof SentiqV3/);
});

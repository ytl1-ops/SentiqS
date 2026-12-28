'use strict';
const test = require('node:test');
const assert = require('node:assert');
const v = require('../lib/veille-fraicheur.js');
const { signaler } = require('../lib/incidents-verifies.js');
const NOW = Date.parse('2026-12-27T12:00:00Z');

test('seuils de veille : avis périmés et pays muets, signalés une fois', () => {
  const pays = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
  const m = v.mesurer({ avisLu: '2026-12-20T00:00:00Z', faitsParPays: { A: [{ publieMs: NOW }] }, pays, maintenant: NOW });
  assert.deepStrictEqual(m.manques.map((x) => x.cle), ['avis', 'muets']);
  assert.ok(v.construireMessage(m, null));
  assert.strictEqual(v.construireMessage(m, { cle: 'avis,muets' }), null);
  const ok = v.mesurer({ avisLu: '2026-12-27T06:00:00Z', faitsParPays: {}, pays: ['A'], maintenant: NOW });
  assert.strictEqual(v.construireMessage(ok, null), null);
});

test('signalement à source unique : récent, et absent si un incident vérifié existe', () => {
  const f = { titre: 'Kenya : trois personnes tuées dans une attaque armée', langue: 'fr', source: 'X', niveau: 'crit', cat: 'securite', cotation: 'probable', publieMs: NOW - 86400000 };
  const opt = { maintenant: NOW, paysDe: () => 'KE' };
  assert.strictEqual(signaler({ KE: [f] }, {}, opt).KE.length, 1);
  assert.deepStrictEqual(signaler({ KE: [f] }, { KE: [{ date: '26/12/2026' }] }, opt), {});
});

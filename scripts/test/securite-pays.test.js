'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { URGENCES_PAYS, messageSecurite, htmlSecuritePays } = require('../../web/js/securite-pays.js');

test('la Côte d’Ivoire affiche des numéros sourcés et appelables', () => {
  const h = htmlSecuritePays('CI', 'Côte d\'Ivoire', false);
  assert.match(h, /href="tel:185"/);
  assert.match(h, /href="tel:\+2252722483131"/);
  assert.ok(URGENCES_PAYS.CI.sources.length > 0);
});
test('un pays sans source n’invente aucun numéro', () => {
  const h = htmlSecuritePays('ML', 'Mali', false);
  assert.doesNotMatch(h, /href="tel:/);
  assert.match(h, /Je suis en sécurité/);
});
test('le message porte le pays et l’heure UTC, sans position', () => {
  const m = messageSecurite('Mali', new Date('2026-12-23T16:05:00Z'), false);
  assert.strictEqual(m, 'Je suis en sécurité.\nMali — 23/12/2026 16:05 UTC\nSentiqS');
});

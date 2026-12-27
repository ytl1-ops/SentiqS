'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const n = require('../../web/js/noyau.js');
const NOW = Date.parse('2026-12-27T12:00:00Z');
const LU = '2026-12-27T06:00:00Z';
const avis = (statuts, ...d) => ({ statuts, temoins: d.map((degre, i) => ({ source: ['Canada', 'États-Unis'][i], degre })) });

test('la base est la médiane des avis en vigueur', () => {
  const r = n.socleAvisOfficiels(avis(['avoid_all_travel_to_parts'], 'aabe_total', 'prudence'), LU, NOW);
  assert.strictEqual(r.points, 6);
  assert.strictEqual(n.socleAvisOfficiels(avis([], 'prudence', 'prudence'), LU, NOW).points, 2);
});

test('relevé périmé ou avis unique : ancien calcul', () => {
  assert.strictEqual(n.socleAvisOfficiels(avis([], 'prudence'), '2026-12-01T00:00:00Z', NOW), null);
  assert.strictEqual(n.socleAvisOfficiels({ statuts: [] }, LU, NOW), null);
  assert.strictEqual(n.socleAvisOfficiels(null, LU, NOW), null);
});

test('un incident saisi de plus de 90 jours ne compte plus', () => {
  assert.strictEqual(n.incidentEncoreCompte({ date: '29/06/2026' }, NOW), false);
  assert.strictEqual(n.incidentEncoreCompte({ date: '01/12/2026' }, NOW), true);
  assert.strictEqual(n.incidentEncoreCompte({ date: '2025-2026' }, NOW), false);
  assert.strictEqual(n.incidentEncoreCompte({ date: '01/01/2026', auto: true }, NOW), true);
});

test('la page branche la base officielle sur le calcul du niveau', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'SentiqS_Web.html'), 'utf8');
  assert.match(html, /socleAvisOfficiels\(\(AVIS_OFFICIELS\.pays/);
  assert.match(html, /incidentEncoreCompte\(e, Date\.now\(\)\)/);
});

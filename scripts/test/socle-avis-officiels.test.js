'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const n = require('../../web/js/noyau.js');
const NOW = Date.parse('2026-12-27T12:00:00Z');
const LU = '2026-12-27T06:00:00Z';
const avis = (statuts, ...d) => ({ statuts, temoins: d.map((degre, i) => ({ source: ['Canada', 'États-Unis'][i], degre })) });

test('la base est la moyenne des avis en vigueur', () => {
  const r = n.socleAvisOfficiels(avis(['avoid_all_travel_to_parts'], 'aabe_total', 'prudence'), LU, NOW);
  assert.strictEqual(r.points, 5.3);
  assert.strictEqual(n.socleAvisOfficiels(avis([], 'prudence', 'prudence'), LU, NOW).points, 1.3);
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

test('le rouge exige l’actualité ET l’évaluation internationale', () => {
  const haut = { points: 10, sources: ['FCDO', 'Canada'] };
  const bas = { points: 2, sources: ['FCDO', 'Canada'] };
  const calme = { score: 0, evenements: 0, confirmes: 0 };
  const violent = { score: 30, evenements: 40, confirmes: 12 };
  const g = (a, i) => n.grilleNiveau(a, '2026-12-27', i, NOW).key;
  assert.strictEqual(g(violent, haut), 'rouge');
  assert.strictEqual(g(calme, haut), 'orange');
  assert.strictEqual(g(violent, bas), 'orange');
  // Du volume sans recoupement ne suffit pas.
  assert.notStrictEqual(g({ score: 30, evenements: 40, confirmes: 0 }, haut), 'rouge');
  assert.strictEqual(n.grilleNiveau(violent, '2026-12-01', haut, NOW), null);
});

test('des civils tués comptent, un naufrage non', () => {
  const { compteDansNiveau } = require('../../web/js/reperes-surete.js');
  assert.ok(compteDansNiveau({ titre: 'Burkina Faso : au moins 30 civils, dont des femmes, tués à Madéni' }));
  assert.ok(compteDansNiveau({ titre: 'Burkina Faso: des dizaines de civils tués dans des villages du sud-est' }));
  assert.ok(!compteDansNiveau({ titre: 'Naufrage sur le fleuve : 20 habitants tués' }));
});

test('activité terroriste soutenue : rouge, mais jamais sans l’international', () => {
  const a = { score: 3, evenements: 4, confirmes: 1, terroristes: 3, terroristesConfirmes: 1 };
  const g = (act, points) => n.grilleNiveau(act, '2026-12-27', { points, sources: ['FCDO', 'Canada'] }, NOW).key;
  assert.strictEqual(g(a, 4), 'rouge');
  assert.notStrictEqual(g(a, 2), 'rouge');
  assert.notStrictEqual(g({ ...a, terroristesConfirmes: 0 }, 10), 'rouge');
  assert.notStrictEqual(g({ ...a, terroristes: 1 }, 10), 'rouge');
});

test('les zones ne viennent que des lieux écrits', () => {
  const { situer } = require('../lib/incidents-verifies.js');
  const f = (titre) => ({ titre, langue: 'fr', source: 'X', niveau: 'crit', cat: 'securite', cotation: 'probable', publieMs: NOW - 86400000 });
  const z = situer({ BF: [f('Burkina : des civils tués dans une attaque armée à Djibo'), f('Attaque armée : trois villageois tués')] }, ['BF'], { maintenant: NOW, paysDe: () => 'BF' });
  assert.deepStrictEqual(z.BF.map((x) => [x.lieu, x.attaques, x.terroristes]), [['Djibo', 1, 0]]);
});

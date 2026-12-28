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

test('la carte : lieux écrits seulement, comptes par type, 10 derniers', () => {
  const { recenser } = require('../lib/incidents-verifies.js');
  const f = (titre, j) => ({ titre, langue: 'fr', source: 'X', niveau: 'crit', cat: 'securite', cotation: 'probable', publieMs: NOW - j * 86400000 });
  const r = recenser({ BF: [f('Burkina : des civils tués dans une attaque de jihadistes à Djibo', 1), f('Attaque armée : trois villageois tués', 40)] }, ['BF'], { maintenant: NOW, paysDe: () => 'BF' }).BF;
  assert.deepStrictEqual(r.lieux.map((l) => l.slice(0, 3)), [['Djibo', 1, 1]]);
  assert.strictEqual(r.lieux[0][3][0][2], 'X');
  assert.deepStrictEqual(r.stats.Terrorisme, [1, 1, 0]);
  assert.strictEqual(r.derniers.length, 2);
  assert.strictEqual(r.derniers[1].lieu, '');
});

test('la fiche pays dessine sa carte à l’ouverture', () => {
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', '..', 'web', 'SentiqS_Web.html'), 'utf8');
  assert.match(html, /carteSurete\(cy, document\.getElementById\('carteFiche-' \+ cy\)\);/);
});

test('importance : la grille des Dépêches, pour l’écran comme pour les bulletins', () => {
  const { importance } = require('../../web/js/importance.js');
  assert.strictEqual(importance({ titre: 'Attaque : 12 civils tués', niveau: 'crit', famille: 'attaque' }), 'majeur');
  assert.strictEqual(importance({ titre: 'Attaque à Gao', niveau: 'crit', famille: 'attaque' }), 'important');
  assert.strictEqual(importance({ titre: 'Manifestation à Dakar', niveau: 'high', famille: 'manifestation' }), 'notable');
  assert.strictEqual(importance({ titre: 'Tribune : la sécurité', niveau: 'crit', famille: 'attaque' }), 'information');
});

test('Côte d’Ivoire : partenariat, analyse et démenti ne sont pas du terrorisme', () => {
  const { recenser } = require('../lib/incidents-verifies.js');
  const f = (titre) => ({ titre, langue: 'fr', source: 'X', niveau: 'high', cat: 'securite', cotation: 'probable', publieMs: NOW - 86400000 });
  const r = recenser({ CI: [f('Terrorisme : Abidjan et Bruxelles bétonnent leur partenariat'), f('La Côte d’Ivoire exposée à un nouveau corridor djihadiste'), f('Non, aucun affrontement entre le Ghana et la Côte d’Ivoire à Abuja n’est attesté'), f('Abidjan : des hommes armés braquent une banque')] }, ['CI'], { maintenant: NOW, paysDe: () => 'CI' }).CI;
  assert.ok(!r || !r.stats.Terrorisme);
  assert.ok(!r || r.derniers.length <= 1);
});

test('« mes pays » suit le compte, pas seulement le navigateur', () => {
  const lire = (p) => require('node:fs').readFileSync(require('node:path').join(__dirname, '..', '..', p), 'utf8');
  assert.match(lire('web/SentiqS_Web.html'), /function _clesPerso\(\) \{[^}]*'sentiqs_mes_pays'/);
  assert.match(lire('web/js/v3.js'), /_persoModifie\(CLE_PAYS\)/);
});

test('accidents comptés à part, sans la prévention ni les procès', () => {
  const { recenser } = require('../lib/incidents-verifies.js');
  const NOW = Date.parse('2026-12-28T12:00:00Z');
  const f = (titre, j) => ({ titre, titreFr: titre, langue: 'fr', source: 'Média (CI)', publieMs: NOW - j * 86400000, niveau: 'mod', cat: 'divers' });
  const r = recenser({ CI: [f('Accident de la route à Bouaké : cinq morts', 1), f('Incendie au grand marché de Korhogo', 45),
    f('Campagne de prévention des accidents de la route à Abidjan', 2), f('Procès de l’incendie du marché d’Adjamé', 3)] }, ['CI'], { maintenant: NOW, paysDe: () => 'CI' }).CI;
  assert.deepStrictEqual(r.accidents, { 'Accidents de la route': [1, 1, 0], 'Incendies et explosions accidentelles': [0, 1, 1] });
  assert.deepStrictEqual(r.stats, {});
});

// Incidents vérifiés automatiquement (27/12/2026) : le dossier saisi à la main
// s'arrêtait à juin ; la collecte en tire désormais les incidents recoupés.
const test = require('node:test');
const assert = require('node:assert');
const { construire } = require('../lib/incidents-verifies.js');
const auto = require('../../web/js/incidents-auto.js');
const { poidsVerifie } = require('../../web/js/noyau.js');

const MAINTENANT = Date.UTC(2026, 11, 27, 12);
const fait = (titre, source, o = {}) => Object.assign({ titre, source, niveau: 'crit', cat: 'securite',
  publieMs: MAINTENANT - 2 * 86400000, langue: 'fr', cotation: 'probable', url: 'https://exemple.org/a' }, o);
const bati = (faits, cy = 'ML') => construire({ [cy]: faits }, { maintenant: MAINTENANT, paysDe: (f, c) => c })[cy] || [];

test('deux médias distincts : un incident, avec ses sources et sa date', () => {
  const l = bati([fait('Attaque contre des forains à Gao', 'Bamada'), fait('Attaque contre des forains à Gao', 'Studio Tamani')]);
  assert.strictEqual(l.length, 1);
  assert.strictEqual(l[0].date, '25/12/2026');
  assert.match(l[0].src, /Bamada · Studio Tamani/);
});

test('une seule source non confirmée, ou deux rubriques d’un même média : rien', () => {
  assert.strictEqual(bati([fait('Attaque contre des forains à Gao', 'Bamada')]).length, 0);
  assert.strictEqual(bati([fait('Attaque contre des forains à Gao', 'AllAfrica (ML)'), fait('Attaque contre des forains à Gao', 'AllAfrica francais')]).length, 0);
});

test('figure de style, spectacle, procès, accident : écartés', () => {
  for (const t of ['Samuel Eto’o attaque sévèrement Christophe Dugarry', 'Spectacle de Noël : « J’ai raté l’enlèvement »',
    'Massacre de Shakahola : le gourou reconnu coupable de 123 homicides', 'Accident de la route : dix morts à Mbour']) {
    assert.strictEqual(bati([fait(t, 'A', { cotation: 'confirme' })]).length, 0, t);
  }
});

test('le fait ne reste pas dans la rubrique du voisin', () => {
  assert.strictEqual(bati([fait('L’attaque de Boko Haram tue 56 soldats tchadiens', 'A', { cotation: 'confirme' })], 'NG').length, 0);
  assert.strictEqual(bati([fait('Gabon : un commerçant sénégalais abattu lors d’un braquage', 'A', { cotation: 'confirme' })], 'SN').length, 0);
});

test('le poids automatique est plafonné et décroît avec l’âge', () => {
  const i = (date) => ({ date, weight: 2 });
  assert.strictEqual(auto.poidsIncidentsAuto([i('25/12/2026'), i('24/12/2026'), i('23/12/2026'), i('22/12/2026')], poidsVerifie, MAINTENANT), auto.POIDS_AUTO_MAX);
  assert.strictEqual(auto.poidsIncidentsAuto([i('01/06/2026')], poidsVerifie, MAINTENANT), 0);
});

test('la fusion remplace les anciens incidents automatiques sans toucher au dossier saisi', () => {
  const liste = [{ cy: 'ML', title: 'saisi' }, { cy: 'ML', title: 'vieux', auto: true }];
  auto.fusionnerIncidentsAuto(liste, { pays: { ML: [{ cy: 'ML', title: 'neuf' }] } });
  assert.deepStrictEqual(liste.map((e) => e.title), ['saisi', 'neuf']);
});

test('le job de collecte lit les incidents automatiques (il ne passe pas par init)', () => {
  const job = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'collecte-planifiee.js'), 'utf8');
  assert.match(job, /page\.evaluate\(\(\) => \(typeof chargerIncidentsAuto === 'function'/);
});

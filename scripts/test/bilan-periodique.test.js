// Bilan de sûreté 3, 6, 9 et 12 mois en PowerPoint (27/12/2026). YORO : « insère
// cette présentation spécifiquement pour les rapports de 3, 6, 9 et 12 mois ».
const test = require('node:test');
const assert = require('node:assert');
const B = require('../../web/js/bilan-periodique.js');
const { HTML } = require('./_bac');

const J = 86400000, FIN = Date.parse('2026-12-27T23:59:59Z');
const fait = (i, titre, x) => Object.assign({ titre, ts: FIN - i * J, ville: 'Abidjan', niveau: 'high', cat: 'securite', famille: 'criminalite', media: 'AIP', sources: 1, implique: 'Rester vigilant.', surveiller: 'Suites.' }, x);
const donnees = (x) => Object.assign({ duree: 12, fin: FIN, debutDemande: FIN - 365 * J, mode: 'pays', libelle: "Côte d'Ivoire", emetteur: 'SentiqS', incidents: [], agenda: [], mesures: {}, niveauRecommande: 'jaune', pays: [{ cy: 'CI', nom: "Côte d'Ivoire", niveau: 'jaune', niveauDebut: null, faits: [] }] }, x);

test('bilan : démentis, drames intimes, sport et chiffres mondiaux écartés', () => {
  ['Non, aucun affrontement à Abuja n’est attesté', 'Un élève se donne la mort à Bouaké', 'Football : bagarre au stade', 'Mariages forcés : l’ONU alerte sur 650 millions de femmes']
    .forEach((t) => assert.ok(!B.pertinent(fait(1, t)), t));
  assert.ok(B.pertinent(fait(1, 'Un commerçant tué par balle à Yopougon')));
});

test('bilan : période réellement couverte affichée et préfixe d’agence retiré', () => {
  const m = B.construire(donnees({ pays: [{ cy: 'CI', nom: "Côte d'Ivoire", niveau: 'jaune', faits: [fait(60, "Côte d'Ivoire-AIP/ Un mort dans une collision à Niakara", { famille: 'accident' })] }] }));
  assert.ok(!/AIP/.test(m.faits[0].titre), m.faits[0].titre);
  assert.ok(m.couverteIncomplete);
  assert.match(B.periodeTexte(m).join(' '), /Période demandée : 12 mois.*Actus collectées à partir du/);
});

test('bilan : la tendance compare des parts, pas des volumes', () => {
  const tous = Array.from({ length: 30 }, (_, i) => ({ ts: FIN - 50 * J + (i % 10) })).concat(Array.from({ length: 90 }, (_, i) => ({ ts: FIN - 5 * J + (i % 10) })));
  const sujet = tous.filter((_, i) => i % 3 === 0);
  assert.strictEqual(B.tendance(sujet, tous, FIN - 60 * J, FIN).nom, 'Part stable');
});

test('bilan : 3, 6, 9 et 12 mois proposés, en PowerPoint seulement', () => {
  ['3m', '6m', '9m', '12m'].forEach((v) => assert.ok(HTML.includes("opt('" + v + "'"), v));
  assert.ok(HTML.includes('Les bilans de 3 à 12 mois sont en PowerPoint.'));
});

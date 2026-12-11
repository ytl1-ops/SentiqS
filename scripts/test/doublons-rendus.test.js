// Doublons et actus reprises dans les rendus des rapports — audit du 09/12/2026.
// YORO : « Audit les rendus des rapports, il y a des doublons et des actus qui
// sont reprises ». Mesuré sur les faits réels de décembre (180 actus
// exportables, Word / PDF / PowerPoint générés par la vraie page) :
// - le résumé d'une actu recopiait son titre (en-tête de site, pied WordPress,
//   lecteur audio) : 21 actus imprimées deux fois de suite dans le Flux ;
// - « Corrélations entre pays » réimprimait la même actu sous plusieurs mots
//   vides (#après, #deux, #état) et sous « mort » ET « morts » ;
// - Présentation 1 : 328 fiches sur 4 715 citaient un extrait qui redisait le
//   titre, 136 gardaient « L'article … est apparu en premier sur … ».
const test = require('node:test');
const assert = require('node:assert');
const { HTML, tranche, bac, exposer } = require('./_bac');
const R = require('../../web/js/resume-propre.js');
const redaction = require('../lib/redaction-grsci.js');

test('un résumé qui recopie le titre derrière un en-tête de site perd l\'en-tête et le titre', () => {
  const titre = 'Zambie : Évasion spectaculaire de 29 détenus près de Lusaka, un policier mis aux arrêts';
  const r = R.resumeSansTitre('Mali Actu - maliactu.net - Mali Actualités, Les Actus et Informations sur le Mali Mali Actu ' + titre + ' Une évasion massive a eu lieu dimanche.', titre);
  assert.strictEqual(r, 'Une évasion massive a eu lieu dimanche.');
});

test('le pied WordPress, en français comme en anglais, est retiré', () => {
  const titre = 'ACTION HUMANITAIRE AU MALI : L’AIDE DE L’ÉGLISE NORVÉGIENNE CAPITALISE SES ACQUIS';
  const r = R.resumeSansTitre('Évaluer les réalisations et préparer des interventions efficaces. L’article ' + titre + ' est apparu en premier sur Mali Actu.', titre);
  assert.strictEqual(r, 'Évaluer les réalisations et préparer des interventions efficaces.');
  assert.strictEqual(R.sansMentionsDeFlux('Un texte utile. The post Titre appeared first on Site.'), 'Un texte utile.');
  // Un « L'article 7 de la Constitution » cité plus haut reste en place.
  const c = 'Selon l’article 7 de la Constitution, le président est élu au suffrage universel direct.';
  assert.strictEqual(R.resumeSansTitre(c, 'Le Parlement adopte la révision constitutionnelle'), c);
});

test('le lecteur audio qui recopie le titre est retiré', () => {
  const titre = 'Agriculture et élevage : l’importance des dates d’ouverture et de fermeture des champs au Niger';
  const r = R.resumeSansTitre('Listen to « ' + titre + '(Magazine) » on Spreaker. Au Niger, l’ouverture des champs est fixée par arrêté.', titre);
  assert.ok(!R.cleTexte(r).includes(R.cleTexte(titre)), r);
  assert.match(r, /Au Niger, l’ouverture des champs/);
});

test('ce qui n\'est pas un recopiage reste : chapô court, citation entre guillemets, reprise partielle', () => {
  assert.strictEqual(R.resumeSansTitre('Un gendarme blessé.', 'Attaque contre un poste de gendarmerie près de Tougbo'), 'Un gendarme blessé.');
  const cite = 'Chapô détaillé de « Attaque contre un poste de gendarmerie près de Tougbo », publié par le média.';
  assert.strictEqual(R.resumeSansTitre(cite, 'Attaque contre un poste de gendarmerie près de Tougbo'), cite);
  const partiel = 'À l’occasion de la Journée internationale de la fin de l’impunité, l’OJPCI a réclamé justice.';
  assert.strictEqual(R.resumeSansTitre(partiel, 'Journée internationale de la fin de l’impunité : l’OJPCI réclame justice pour les journalistes'), partiel);
  // Un résumé identique au titre (la seule garde d'avant) disparaît toujours.
  assert.strictEqual(R.resumeSansTitre('Thiès : incendie d’un grand atelier de vulcanisation', 'Thiès : incendie d’un grand atelier de vulcanisation'), '');
});

test('les rapports de la page lisent la règle partagée', () => {
  assert.match(HTML, /<script src="js\/resume-propre\.js"><\/script>/);
  const d = tranche('function detailRapportActu(a)', '\n}\n');
  assert.match(d, /SentiqResume\.resumeSansTitre\(resume, \[titre, a\.title\]\)/);
});

test('Présentation 1 : un extrait qui recopie le titre n\'est plus cité tel quel', () => {
  const titre = 'Côte d’Ivoire / Allemagne : la visite de Frank-Walter Steinmeier scelle un partenariat';
  const f = { titre, niveau: 'high', cat: 'politique', source: 'Mali Actu', publieMs: Date.parse('2026-12-08T10:00:00Z'),
    resume: 'Mali Actu - maliactu.net - Mali Actualités Mali Actu ' + titre + ' Le président allemand a été reçu à Abidjan.' };
  const t = redaction.rediger(f, "Côte d'Ivoire");
  assert.strictEqual(t.extraits.length, 1);
  assert.strictEqual(t.extraits[0].texte, 'Le président allemand a été reçu à Abidjan.');
  const wp = redaction.rediger(Object.assign({}, f, { resume: 'Le président allemand a été reçu. L’article ' + titre + ' est apparu en premier sur Mali Actu.' }), "Côte d'Ivoire");
  assert.ok(!/apparu en premier/.test(wp.extraits[0].texte), wp.extraits[0].texte);
});

// Corrélations entre pays : une actu n'est rangée que sous un thème.
const ctx = exposer(bac(
  tranche('const SOC_STOPWORDS', '\n\n'),
  tranche('const CORR_MOTS_GENERIQUES', '\n\n\n// ── Registre des plateformes sociales'),
), 'SOC_STOPWORDS', '_corrBuildSignaux');

test('corrélations : chaque actu une seule fois, ni mot vide accentué ni pluriel en double', () => {
  const A = (id, cy, title) => ({ id, cy, title });
  const arts = [
    A(1, 'NG', 'Nigeria : 98 morts et des milliers de déplacés après des attaques dans le centre'),
    A(2, 'CI', '« Une femme menacée de mort n’est prise au sérieux qu’après sa mort »'),
    A(3, 'SN', 'Mbour : deux morts après une rixe entre pêcheurs'),
    A(4, 'TN', 'Violences faites aux femmes : l’ATFD décrète un état d’urgence sociale'),
    A(5, 'NG', 'Nigeria : le bilan des violences dans l’État du Plateau passe à 80 morts'),
    A(6, 'GN', 'Bangoueta : le président du district dénonce des violences'),
  ];
  const s = ctx._corrBuildSignaux(arts);
  const termes = s.map((x) => x.terme);
  for (const vide of ['après', 'apres', 'deux', 'état', 'président']) assert.ok(!termes.includes(vide), 'thème vide : ' + vide);
  const vus = new Map();
  s.forEach((x) => x.articles.forEach((a) => vus.set(a.id, (vus.get(a.id) || 0) + 1)));
  for (const [id, n] of vus) assert.strictEqual(n, 1, 'actu ' + id + ' listée ' + n + ' fois');
  // « mort » et « morts » forment un seul thème.
  assert.strictEqual(termes.filter((t) => /^morts?$/.test(t)).length, 1, termes.join(', '));
  s.forEach((x) => assert.ok(new Set(x.articles.map((a) => a.cy)).size >= 2, 'un thème garde deux pays : ' + x.terme));
});

// Audit de la recherche, 26/12/2026 (YORO : « améliorer le niveau et la vitesse
// de recherche »). Mesuré ce jour-là : la recherche web ne rendait rien (GDELT
// et ReliefWeb fermés) et, dans l'appli, « inondations au Niger » montrait des
// expulsions, « piraterie » un Noël à Kaduna, « JNIM » rien à côté de « GSIM ».
const test = require('node:test');
const assert = require('node:assert');
const A = require('../../web/js/assistant.js');
const R = require('../lib/agent-recherche.js');

const PAYS = [{ cy: 'NE', noms: ['Niger'] }, { cy: 'BF', noms: ['Burkina Faso'] }, { cy: 'ML', noms: ['Mali'] }, { cy: 'CI', noms: ["Côte d'Ivoire"] }];
const T = Date.parse('2026-12-26T10:00:00Z');
const ctx = { maintenant: T, pays: PAYS, fenetreMs: 36 * 3600000 };
const q = (t) => A.interpreterQuestion(t, ctx);
const fait = (id, titre, cy, extra) => Object.assign({ id, titre, cy, niveau: 'high', publieMs: T - 3600000, source: 'X', url: 'https://x/' + id, cotation: 'probable' }, extra);
const repondre = (question, cy, faits) => {
  const d = { pays: { [cy]: { nom: cy, niveau: 'orange', angleMort: {} } }, classement: [{ cy, nom: cy, niveau: 'orange', total100: 40 }], faits, couverture: { fenetreH: 36 } };
  const r = A.composerReponse(q(question), d, 'fr');
  return { titres: r.blocs.filter((b) => b.t === 'faits').flatMap((b) => b.faits.map((f) => f.titre)), texte: r.blocs.map((b) => b.texte || b.titre || '').join(' | ') };
};

test('un sujet précis filtre sur ses synonymes, pas sur le thème large', () => {
  assert.deepStrictEqual(q('Inondations au Niger').sujets.map((s) => s.cle), ['inondation']);
  assert.strictEqual(q('Inondations au Niger').theme, null);
  const r = repondre('Inondations au Niger', 'NE', [fait('a', 'Niger : crues à Niamey, des quartiers évacués', 'NE'), fait('b', 'Niger : des réfugiés arrivent à Diffa', 'NE', { cat: 'humanitaire' })]);
  assert.deepStrictEqual(r.titres, ['Niger : crues à Niamey, des quartiers évacués']);
});

test('« JNIM » trouve « GSIM » ; sans aucune mention, les attaques du pays, annoncées', () => {
  const r = repondre('JNIM Mali', 'ML', [fait('a', 'Mali : le GSIM revendique une embuscade', 'ML')]);
  assert.deepStrictEqual(r.titres, ['Mali : le GSIM revendique une embuscade']);
  const s = repondre('JNIM Burkina', 'BF', [fait('b', 'Burkina : une attaque contre un convoi', 'BF'), fait('c', 'Burkina : foire agricole', 'BF')]);
  assert.match(s.texte, /Rien dans la base ne mentionne « JNIM »/);
  assert.deepStrictEqual(s.titres, ['Burkina : une attaque contre un convoi']);
});

test('« attaques » ne montre plus un incendie ni une dette entre collègues', () => {
  const r = repondre('Attaques au Mali', 'ML', [fait('a', 'Mali : 18 morts dans l’incendie d’un bus', 'ML'), fait('b', 'Kayes : il tue son collègue pour une dette', 'ML'),
    fait('c', 'Armée de l’Air : les retraités honorés', 'ML'), fait('d', 'Mali : des hommes armés attaquent un village', 'ML')]);
  assert.deepStrictEqual(r.titres, ['Mali : des hommes armés attaquent un village']);
});

test('le titre passe devant le corps', () => {
  const r = repondre('Enlèvements au Mali', 'ML', [fait('a', 'Mali : Noël célébré dans le calme', 'ML', { niveau: 'crit', texte: 'après les enlèvements' }), fait('b', 'Mali : trois enseignants enlevés', 'ML')]);
  assert.strictEqual(r.titres[0], 'Mali : trois enseignants enlevés');
});

test('recherche chez les médias : flux de recherche publié, filtré sur les mots', () => {
  assert.strictEqual(R.racineRecherche('https://lefaso.net/fr/feed/'), 'https://lefaso.net/fr/');
  assert.strictEqual(R.racineRecherche('https://x.info/?feed=rss2'), 'https://x.info/');
  assert.strictEqual(R.racineRecherche('https://x.info/rss.xml'), null);
  const medias = [{ cy: 'BF', score: 80, rss: 'https://a.bf/feed/' }, { cy: 'BF', score: 90, rss: 'https://b.bf/feed' }, { cy: 'ML', score: 90, rss: 'https://c.ml/feed/' }];
  const req = R.requetesMedias({ q: 'JNIM Burkina', pays: ['BF'] }, { BF: { fr: 'Burkina Faso', en: 'Burkina Faso' } }, medias);
  assert.deepStrictEqual(req.map((r) => r.url), ['https://b.bf/?s=jnim&feed=rss2&orderby=date&order=desc', 'https://a.bf/?s=jnim&feed=rss2&orderby=date&order=desc']);
  assert.deepStrictEqual(R.requetesMedias({ q: 'Burkina', pays: ['BF'] }, { BF: { fr: 'Burkina Faso' } }, medias), []);
  const item = (t) => '<item><title>' + t + '</title><link>https://a.bf/' + encodeURIComponent(t) + '</link><pubDate>Fri, 25 Dec 2026 10:00:00 GMT</pubDate></item>';
  const lus = R.parserMedias(item('Le JNIM attaque Djibo') + item('Foire de Bobo'), ['jnim']);
  assert.deepStrictEqual(lus.map((c) => c.titre), ['Le JNIM attaque Djibo']);
});

test('deux sujets de même nature s’ajoutent, ils ne s’annulent pas', () => {
  const r = repondre('Inondations et incendies au Niger', 'NE', [fait('a', 'Niger : crue du fleuve à Niamey', 'NE'), fait('b', 'Niger : un incendie au marché de Maradi', 'NE')]);
  assert.strictEqual(r.titres.length, 2);
  assert.deepStrictEqual(q('Grèves et manifestations au Niger').sujets, []);
});

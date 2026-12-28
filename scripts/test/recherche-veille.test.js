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
  const url = (h, t) => 'https://' + h + '/?s=' + t + '&feed=rss2&orderby=date&order=desc';
  assert.deepStrictEqual(req.map((r) => r.url), [url('b.bf', 'JNIM'), url('a.bf', 'JNIM'), url('b.bf', 'GSIM'), url('a.bf', 'GSIM')]);
  // Question sans autre mot que le pays : la sûreté par défaut.
  assert.ok(R.requetesMedias({ q: 'Burkina', pays: ['BF'] }, { BF: { fr: 'Burkina Faso' } }, medias).some((r) => r.url === url('b.bf', 'attaque')));
  // Un groupe armé sans pays se cherche chez les médias de son théâtre.
  assert.ok(R.requetesMedias({ q: 'JNIM', pays: [] }, {}, medias).some((r) => r.url === url('c.ml', 'JNIM')));
  const item = (t) => '<item><title>' + t + '</title><link>https://a.bf/' + encodeURIComponent(t) + '</link><pubDate>Fri, 25 Dec 2026 10:00:00 GMT</pubDate></item>';
  const lus = R.parserMedias(item('Le JNIM attaque Djibo') + item('Foire de Bobo'), ['jnim']);
  assert.deepStrictEqual(lus.map((c) => c.titre), ['Le JNIM attaque Djibo']);
});

test('deux sujets de même nature s’ajoutent, ils ne s’annulent pas', () => {
  const r = repondre('Inondations et incendies au Niger', 'NE', [fait('a', 'Niger : crue du fleuve à Niamey', 'NE'), fait('b', 'Niger : un incendie au marché de Maradi', 'NE')]);
  assert.strictEqual(r.titres.length, 2);
  assert.deepStrictEqual(q('Grèves et manifestations au Niger').sujets, []);
});

test('rien sur 7 jours : la recherche remonte à 30, le dit, et ne verse rien à la base', async () => {
  const maintenant = Date.parse('2026-12-26T10:00:00Z');
  const xml = '<item><title>Inondations au Niger : un pont emporté</title><link>https://a.ne/1</link><pubDate>Sat, 05 Dec 2026 10:00:00 GMT</pubDate></item>';
  const ctx2 = {
    maintenant, noms: { NE: { fr: 'Niger', en: 'Niger' } }, medias: [{ cy: 'NE', score: 80, rss: 'https://a.ne/feed/' }],
    blanche: R.listeBlanche([{ id: 'a', n: 'A', score: 80, rss: 'https://a.ne/feed/' }]), existants: [],
    chercher: async (u) => (u.includes('a.ne') ? { ok: true, texte: xml } : { ok: false }),
    analyser: async (l) => l.map(() => ({ cy: 'NE', level: 'high', cat: 'securite', article: { title: 'x' } })),
  };
  const r = await R.servirDemande({ q: 'inondations Niger', pays: ['NE'], jours: 7, elargir: true }, ctx2);
  assert.deepStrictEqual(r.resultat.elargi, { jours: 30, mots: false, demandes: 7 });
  assert.strictEqual(r.resultat.faits[0].statut, 'ancien');
  assert.strictEqual(r.insertions.length + r.quarantaines.length, 0);
  // Les passages internes (veille, recoupement) n'élargissent pas.
  const s = await R.servirDemande({ q: 'inondations Niger', pays: ['NE'], jours: 7 }, ctx2);
  assert.strictEqual(s.resultat.faits.length, 0);
});

test('la réponse de la base dit quand elle n’a rien, pour lancer le web', () => {
  const vide = (question, cy, faits) => A.composerReponse(q(question), { pays: { [cy]: { nom: cy, niveau: 'jaune', angleMort: {} } }, classement: [], faits, couverture: {} }, 'fr').rien;
  assert.strictEqual(vide('Inondations au Niger', 'NE', []), true);
  assert.strictEqual(vide('JNIM Burkina', 'BF', [fait('b', 'Burkina : une attaque contre un convoi', 'BF')]), true);
  assert.strictEqual(vide('Attaques au Mali', 'ML', [fait('d', 'Mali : des hommes armés attaquent un village', 'ML')]), false);
  assert.ok(!vide('Bonjour', 'ML', []));
});

test('« Guinée-Bissau » est un seul pays', () => {
  const c = { maintenant: T, pays: [{ cy: 'GN', noms: ['Guinée', 'Guinea'] }, { cy: 'GW', noms: ['Guinée-Bissau', 'Guinea-Bissau'] }] };
  assert.deepStrictEqual(A.interpreterQuestion('Situation en Guinée-Bissau', c).pays, ['GW']);
  assert.deepStrictEqual(A.interpreterQuestion('Que se passe-t-il à Bissau ?', c).pays, ['GW']);
});

test('créole écarté, anglais et français gardés', () => {
  const { estCreole } = require('../../web/js/noyau.js');
  assert.ok(estCreole('Mesaz Prezidan Larepiblik Dokter Patrick Herminie Alokazyon Lafet Nwel'));
  assert.ok(estCreole('Plis ki en santenn zanfan sorti dan bann distrik in ganny kado'));
  assert.ok(!estCreole('Fourteen New Soldiers Join Seychelles Defence Forces'));
  assert.ok(!estCreole('Les forces de défense des Seychelles accueillent de nouveaux soldats'));
});

test('un titre sur un autre pays n\'est pas un résultat du pays demandé', () => {
  const { titreAilleurs } = require('../../web/js/assistant.js');
  const pays = [{ cy: 'CV', noms: ['Cap-Vert', 'Cabo Verde'] }, { cy: 'TD', noms: ['Tchad', 'Chad'] }, { cy: 'EG', noms: ['Égypte', 'Egypt'] }];
  assert.ok(titreAilleurs('Chad army says several soldiers killed', ['CV'], pays));
  assert.ok(titreAilleurs('Exército do Chade: 56 militares mortos em ataque do Boko Haram', ['CV'], pays));
  assert.ok(titreAilleurs('El Consejo de Seguridad recomienda a Catherine Pollard', ['CV'], pays));
  assert.ok(titreAilleurs('Attack in Syria kills five', ['EG'], pays));
  assert.ok(!titreAilleurs('Egypt condemns attack in Syria', ['EG'], pays));
  assert.ok(!titreAilleurs('Police arrest three suspects', ['CV'], pays));
  assert.ok(!titreAilleurs('Trois Tchadiens interpellés avec des armes', ['CV'], pays));
});

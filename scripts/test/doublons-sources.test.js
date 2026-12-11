// Le même fait, deux médias, d'autres mots (09/12/2026).
// Suite de l'audit des rendus : des paires de médias différents restaient en
// double faute d'un mot IDENTIQUE de plus (« attaque » / « attaquent »), et une
// republication de la même source comptait comme un recoupement.
const test = require('node:test');
const assert = require('node:assert');
const { noyau, tranche, bac, exposer } = require('./_bac.js');
const { articlesSontDoublons, memeFaitParRacines, estRecoupe, cotationArticle } = noyau;
const d = (x, y) => articlesSontDoublons({ title: x }, { title: y });

test('mots accordés ou conjugués : le même fait est reconnu', () => {
  assert.ok(d('Mali : le JNIM attaque l’armée et ses supplétifs russes dans la région de Ségou',
    'Mali: des jihadistes du JNIM attaquent l’armée et ses supplétifs dans la région de Ségou'));
  assert.ok(d('Cinq personnes condamnées à mort pour le meurtre d’une fillette albinos de 2 ans et demi',
    'Tanzanie : cinq hommes condamnés à mort pour le meurtre d\'une fillette albinos de deux ans'));
  assert.ok(d('Nouvelle attaque dans la région de Dosso, dans le sud-ouest du Niger',
    'Nouvelle attaque dans la région de Dosso, dans le sud-ouest'));
});

test('deux bilans chiffrés différents ne sont pas rapprochés par les racines', () => {
  const a = { title: 'Mali : un camion saute sur un engin explosif, 10 personnes tuées près de Sévaré, explosif artisanal' };
  const b = { title: 'Mali : 8 personnes tuées par un engin explosif artisanal près de Sévaré' };
  assert.strictEqual(memeFaitParRacines(a, b), false);
});

test('un thème commun ne suffit pas : titres voisins, faits distincts', () => {
  assert.ok(!d('Nigeria : le bilan des violences dans l’État du Plateau passe à 80 morts',
    'Nigeria : une nouvelle vague de violences meurtrières endeuille l\'État du Plateau'));
  assert.ok(!d('Mali-USA : Vers un renforcement de la coopération sécuritaire avec AFRICOM',
    'Mali et Turquie renforcent leur coopération militaire et sécuritaire à Bamako'));
  assert.ok(!d('Attaque à Djibo', 'Attaque à Kaya'), 'un titre court ne suffit jamais');
});

test('une republication de la même source n’est pas un recoupement', () => {
  const a = { primary: 's1', _fusionnes: [{ id: 'b', primary: 's1', title: 'x' }] };
  assert.strictEqual(estRecoupe(a), false);
  assert.strictEqual(cotationArticle(a).cle !== 'confirme', true);
  assert.strictEqual(estRecoupe({ primary: 's1', _fusionnes: [{ id: 'b', primary: 's2' }] }), true);
  assert.strictEqual(estRecoupe({ primary: 's1', verified: true }), true);
  assert.strictEqual(estRecoupe({ primary: 's1', _fusionnes: [{ id: 'b' }] }), true, 'trace d’un ancien cache sans source : comme avant');
});

const { dedupliquerArticles } = exposer(bac(tranche('function dedupliquerArticles', '\nfunction attachConfidenceScores')), 'dedupliquerArticles');
const art = (id, title, primary, score = 80) => ({ id, title, primary, score, cy: 'SN', srcs: [primary], crosses: [primary], url: 'https://' + primary + '/' + id });

test('une même source qui reformule son titre garde ses deux articles (règle du 26/11/2026)', () => {
  const out = dedupliquerArticles([
    art('a', 'Crise énergétique: le Ghana suspend ses exportations d’électricité vers le Burkina Faso, le Bénin et le Togo', 'wakatsera'),
    art('b', 'Crise énergétique: le Ghana suspend son électricité vers le Burkina, le Bénin et le Togo', 'wakatsera'),
  ]);
  assert.strictEqual(out.length, 2);
});

test('un recoupement survit au repli sous une republication mieux notée de la même source', () => {
  const t = 'Kédougou : deux militaires du 34e bataillon d’infanterie retrouvés morts dans la Falémé';
  for (const ordre of [['a', 'w', 'b'], ['w', 'a', 'b'], ['a', 'b', 'w'], ['b', 'w', 'a']]) {
    const par = { a: art('a', t, 'seneweb', 70), b: art('b', t, 'seneweb', 90), w: art('w', 'Sénégal : deux militaires du 34e bataillon retrouvés morts dans la Falémé à Kédougou', 'rfi', 80) };
    const out = dedupliquerArticles(ordre.map((k) => par[k]));
    assert.strictEqual(out.length, 1, 'ordre ' + ordre.join(','));
    assert.ok(estRecoupe(out[0]), 'ordre ' + ordre.join(',') + ' : le fait reste recoupé par le second média');
    assert.ok((out[0]._fusionnes || []).some((f) => f.primary === 'rfi'), 'la trace de l’autre média est gardée');
  }
});

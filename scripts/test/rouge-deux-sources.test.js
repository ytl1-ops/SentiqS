// Décision du 11/12/2026 : un recoupement n'ouvre le rouge que s'il réunit
// deux sources capables d'alerter. Cas mesuré sur la PR #229 : le Niger
// passait au rouge sur Libya Herald (72) + Libya Review (68).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const noyau = require('../../web/js/noyau.js');
const { recoupeParSourcesAlerte, sourcesAlertantesDuFait, borneRougeRecoupe } = noyau;

const SRC = { lh: { id: 'lh', score: 72 }, lr: { id: 'lr', score: 68 }, ap: { id: 'ap', score: 80 },
  gn: { id: 'gn', score: 90, rss_method: 'google_news', url: 'https://news.google.com/rss/search?q=x' } };
const de = (id) => SRC[id];

test('72 + 68 : recoupé, mais pas par deux sources capables d\'alerter', () => {
  const a = { primary: 'lh', _fusionnes: [{ primary: 'lr' }] };
  assert.strictEqual(noyau.estRecoupe(a), true, 'la cotation reste « Confirmé »');
  assert.strictEqual(sourcesAlertantesDuFait(a, de, 70), 1);
  assert.strictEqual(recoupeParSourcesAlerte(a, de, 70), false);
});

test('72 + 80 : deux sources capables d\'alerter', () => {
  assert.strictEqual(recoupeParSourcesAlerte({ primary: 'lh', _fusionnes: [{ primary: 'ap' }] }, de, 70), true);
});

test('une republication de la même source ne compte qu\'une fois', () => {
  assert.strictEqual(recoupeParSourcesAlerte({ primary: 'ap', _fusionnes: [{ primary: 'ap' }] }, de, 70), false);
});

test('borneRougeRecoupe suit ouvreRouge quand le signal le porte', () => {
  assert.strictEqual(borneRougeRecoupe('rouge', 'marron', [{ recoupe: true, niveauArticle: 'high', ouvreRouge: false }]), 'marron');
  assert.strictEqual(borneRougeRecoupe('rouge', 'marron', [{ recoupe: true, niveauArticle: 'high', ouvreRouge: true }]), 'rouge');
  assert.strictEqual(borneRougeRecoupe('rouge', 'marron', [{ recoupe: true }]), 'rouge', 'signal sans ouvreRouge : règle du 07/09');
  assert.strictEqual(borneRougeRecoupe('rouge', 'rouge', [{ ouvreRouge: false }]), 'rouge', 'socle déjà rouge');
});

test('getLiveAlertEvents pose ouvreRouge sur chaque signal', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'SentiqS_Web.html'), 'utf8');
  const i = html.indexOf('function getLiveAlertEvents(');
  const bloc = html.slice(i, html.indexOf('\nconst NIV = {', i));
  assert.match(bloc, /ouvreRouge: ouvreRouge\(a\)/);
  assert.match(bloc, /recoupeParSourcesAlerte\(a, sourceDe, SEUIL_SOURCE_ALERTE\)/);
});

test('le motif affiché dit la règle des deux sources (FR et EN)', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'SentiqS_Web.html'), 'utf8');
  const dico = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'js', 'dico-en.js'), 'utf8');
  assert.doesNotMatch(html, /vient d\\'un article seul, ni recoupe/);
  assert.match(html, /ni rapporte par deux sources capables d\\'alerter/);
  assert.match(dico, /neither reported by two alert-capable sources/);
});

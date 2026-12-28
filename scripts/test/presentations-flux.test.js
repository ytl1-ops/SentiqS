// Présentations du Flux (09/12/2026) : trois mises en forme au choix, même carte.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const HTML = fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');
const CSS = HTML.slice(HTML.indexOf('/* ═══ PRÉSENTATIONS DU FLUX'), HTML.indexOf('/* ═══ GLYPHE DE NIVEAU'));

test('le bloc existe et ne définit aucune couleur de gravité en dur', () => {
  assert.ok(CSS.length > 500);
  for (const v of ['#B91C1C', '#CA8A04', '#D9A85C']) assert.ok(!CSS.includes(v), v);
  assert.match(CSS, /--vact-niv:var\(--r\)/);
});
test('le réglage propose les présentations, « Dépêches » par défaut (28/12/2026)', () => {
  assert.match(HTML, /valeurs: \['depeches', 'editorial', 'veille', 'grille', 'compacte', 'magazine'\], defaut: 'depeches'/);
  for (const v of ['depeches', 'editorial', 'veille', 'grille']) assert.ok(HTML.includes('data-aff-presentation="' + v + '"'), v);
});
test('niveau et cotation sont dans chaque carte, masqués hors de ces présentations', () => {
  assert.match(HTML, /class="rpill var-niv /);
  assert.match(HTML, /class="var-cot une-cot une-cot-/);
  assert.match(CSS, /\.var-niv,\.var-cot\{display:none\}/);
});
test('les règles mobiles sont écrites deux fois (écran étroit et force-mobile)', () => {
  for (const c of ['editorial', 'grille']) {
    assert.match(CSS, new RegExp('html\\.actus-' + c + ':not\\(\\.force-web\\)'));
    assert.match(CSS, new RegExp('html\\.force-mobile\\.actus-' + c));
  }
});
test('la liste du Flux porte une classe, pour la grille', () => {
  assert.ok(!HTML.includes("'<div style=\"display:flex;flex-direction:column\">'"));
  assert.match(HTML, /\.flux-liste\{display:flex;flex-direction:column\}/);
});

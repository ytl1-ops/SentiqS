const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const html = fs.readFileSync(require('path').join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');

const debut = html.indexOf('async function renderAlertCard');
const carte = html.slice(debut, html.indexOf('TRI DU TABLEAU DES ALERTES', debut));

test('la fiche d\'alerte met le score en grand et ne le répète plus dans l\'en-tête', () => {
  assert.ok(debut > 0 && carte.length > 500, 'tranche vide');
  assert.match(carte, /class="al-score"/);
  assert.doesNotMatch(carte, /Score : \$\{score\.total100\}\/100<\/div>/);
});

test('le badge de niveau porte le glyphe et « Niveau N/5 » reste lu', () => {
  assert.match(carte, /class="al-badge"[^>]*>\$\{glypheNiveau\(n\)\}\$\{n\.label\}/);
  assert.match(carte, /rangAlertePays\(n\)/);
});

test('le bloc CSS du lot 2 n\'a aucune couleur en dur et double ses règles mobiles', () => {
  const i = html.indexOf('REFONTE LOT 2');
  const bloc = html.slice(i, html.indexOf('RÉSUMÉ DU TABLEAU DE BORD', i));
  assert.doesNotMatch(bloc, /#[0-9a-fA-F]{3,6}\b/);
  assert.match(bloc, /html:not\(\.force-web\) \.al-score/);
  assert.match(bloc, /html\.force-mobile \.al-score/);
});

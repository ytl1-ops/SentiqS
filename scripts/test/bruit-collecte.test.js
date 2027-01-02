'use strict';
// 02/01/2027 : le bruit ne va plus à l'écran, sans jamais retirer un incident.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../../web/js/hors-surete.js');
const HTML = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'SentiqS_Web.html'), 'utf8');
const bruit = (titre) => H.estBruit({ titre }, 'CI');

test('le bruit est reconnu', () => {
  assert.ok(bruit('Des habitants de Korhogo saluent les réformes engagées en 2026'));
  assert.ok(bruit('Les populations d’Alépé exposent leurs priorités au nouveau préfet'));
  assert.ok(bruit('Coupe de France : le PSG à Concarneau en 16es de finale'));
});
test('une atteinte reste, même sur un thème écarté', () => {
  assert.ok(!bruit('Noël : une attaque fait 3 morts à Bouaké'));
  assert.ok(!bruit('Les habitants saluent l’arrestation des braqueurs à Korhogo'));
  assert.ok(!bruit('Grève des transporteurs à Abidjan lundi'));
});
test('l\'appli applique la règle et protège les faits qui comptent dans un niveau', () => {
  assert.match(HTML, /<script src="js\/hors-surete\.js">/);
  assert.match(HTML, /H\.estBruit\([^\n]*\) && !actuFaitLeNiveau\(a\)/);
  assert.match(HTML, /!estBruitSurete\(a\);/);
});

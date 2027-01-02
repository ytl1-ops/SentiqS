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
test('sans impact sûreté possible, l\'actu n\'est pas prise en compte', () => {
  assert.ok(bruit('Classement FIFA : la Côte d’Ivoire signe la plus forte progression'));
  assert.ok(bruit('La société Sicable annonce une baisse de son résultat net au 3ème trimestre'));
  assert.ok(bruit('Taxis électriques à Abidjan : 300 chauffeurs présélectionnés'));
  assert.ok(bruit('Dominique Ouattara présente ses condoléances aux familles endeuillées'));
});
test('ce qui peut toucher la sûreté reste', () => {
  for (const t of ['Uvira : des tirs opposent les FARDC aux Wazalendo', 'Regain d’insécurité à Bunia avant les fêtes',
    'La famine va frapper le Soudan du Sud', 'Ebola : le Ghana renforce le contrôle des voyageurs',
    'Concert à Abidjan : bousculade et évanouissements dans la foule', 'Crise judiciaire au PDCI',
    'Adzopé : 72 heures sans électricité, les abonnés excédés', 'Police probe deadly mall shooting'])
    assert.ok(!bruit(t), t);
});
test('l\'appli applique la règle et protège les faits qui comptent dans un niveau', () => {
  assert.match(HTML, /<script src="js\/hors-surete\.js">/);
  assert.match(HTML, /H\.estBruit\([^\n]*\) && !actuFaitLeNiveau\(a\)/);
  assert.match(HTML, /!estBruitSurete\(a\);/);
});

test('la Présentation 1 construite pour le navigateur applique la règle sans planter', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'js', 'presentation-1.js'), 'utf8');
  const racine = {};
  new Function('self', src)(racine);
  assert.strictEqual(racine.SentiqPresentation1.horsSurete.aImpactSurete({ titre: 'La société annonce son résultat net' }), false);
});

'use strict';
// 02/01/2027 (capture de YORO) : une actu partagée en image était signée
// « Direction de la Sûreté », identité pré-remplie jamais choisie.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const HTML = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'SentiqS_Web.html'), 'utf8');
const bloc = HTML.slice(HTML.indexOf('const IDENTITES_PREREMPLIES'), HTML.indexOf('function getMarquePerso('));
const net = new Function(bloc + '; return sansIdentitesPreremplies;')();

test('les identités pré-remplies jamais modifiées ne signent plus', () => {
  const m = net({ identite1: 'Direction de la Sûreté', identite2: 'Cellule de Veille Sécuritaire', identite3: 'Service de Renseignement', nom: 'X' });
  assert.deepStrictEqual([m.identite1, m.identite2, m.identite3, m.nom], ['', '', '', 'X']);
});
test('une identité saisie par l\'utilisateur reste', () => {
  assert.strictEqual(net({ identite1: 'Direction de la Sûreté', identite2: '', identite3: '' }).identite1, 'Direction de la Sûreté');
  assert.strictEqual(net({ identite1: 'Cabinet Yoro', identite2: 'Cellule de Veille Sécuritaire', identite3: 'Service de Renseignement' }).identite1, 'Cabinet Yoro');
});
test('l\'image porte « Envoyé par » en tête', () => {
  assert.match(HTML, /const emetteurImg = emetteurRapport\(\);/);
});
test('le tableur porte aussi « Envoyé par »', () => {
  assert.match(HTML, /'Sent by':'Envoyé par'\),emetteurRapport\(type\)/);
});

'use strict';
// Fenêtre « Diagnostic des services de collecte » (signalement du 16/12/2026,
// capture mobile, thème sombre) : noms de service en #0F1923 sur bleu nuit,
// « Test en cours… » jamais remplacé, verdict coupé sous la barre système,
// textes sans accents.
const test = require('node:test');
const assert = require('node:assert');
const { HTML: html } = require('./_bac');

const debut = html.indexOf('async function runDiagnostic()');
const fin = html.indexOf('// ── NOTIFICATIONS NAVIGATEUR', debut);
const bloc = html.slice(debut, fin);

test('la tranche contient bien le diagnostic', () => {
  assert.ok(debut > 0 && fin > debut);
  assert.match(bloc, /diagRows/);
  assert.match(bloc, /verdict/);
});

test('aucune couleur de texte en dur pour les lignes et le verdict', () => {
  for (const c of ['#0F1923', '#15803D', '#B91C1C', '#F0FDF4', '#FEF2F2', '#4A5568', '#9CA3AF', '#eef1f4']) {
    assert.ok(!bloc.includes(c), 'couleur en dur : ' + c);
  }
  assert.match(bloc, /color:var\(--t\)/);
});

test('la ligne « Test en cours » est remplacée à la fin', () => {
  assert.match(bloc, /id="diagEtat"/);
  assert.match(bloc, /Test terminé sur un flux réel/);
});

test('textes accentués', () => {
  for (const faux of ['delai depasse', 'bloque ou hors', 'flux reel', 'recuperer', 'Votre reseau', 'reponse vide', 'flux XML recu']) {
    assert.ok(!bloc.includes(faux), 'sans accent : ' + faux);
  }
});

test('marge basse du diagnostic sur mobile, écrite deux fois', () => {
  const r = /#diagOverlay>div\{padding-bottom:calc\(56px \+ env\(safe-area-inset-bottom,0px\)\) !important\}/g;
  assert.strictEqual((html.match(r) || []).length, 2);
});

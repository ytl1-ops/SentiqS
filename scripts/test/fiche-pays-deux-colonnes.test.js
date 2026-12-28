'use strict';
// Fiche pays en deux colonnes (15/12/2026) : inspirée de la fiche pays d'une
// plateforme de supervision (capture de YORO). Rien n'est recalculé.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const HTML = (fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'js/exports-documents.js'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'SentiqS_Web.html'), 'utf8'));

const tranche = (debut, fin) => {
  const i = HTML.indexOf(debut);
  assert.ok(i >= 0, 'marqueur absent : ' + debut);
  const j = HTML.indexOf(fin, i);
  assert.ok(j > i, 'fin absente : ' + fin);
  return HTML.slice(i, j);
};
const BLOC = tranche('// ═══ FICHE PAYS EN DEUX COLONNES — 15/12/2026 ═══', '// FIN FICHE PAYS EN DEUX COLONNES');
const VUE = tranche('async function ouvrirVuePays(cy) {', '\nfunction goToAlerteIncident');
const CSS = tranche('/* ═══ FICHE PAYS EN DEUX COLONNES — 15/12/2026', '/* ═══ INDIGO ENCRE ET LUEUR');

test('la tranche contient bien les fonctions visées', () => {
  ['function themesActifsPays', 'function echelleNiveauPays', 'function actuPaysHtml', 'function allerSectionPays'].forEach(f => assert.ok(BLOC.includes(f), f));
});

test('les thèmes comptent les actus et donnent l\'importance la plus haute, jamais un niveau', () => {
  const ctx = { CATS_FILTRABLES: ['securite', 'humanitaire', 'politique', 'economique', 'divers'], LANG: 'fr' };
  vm.createContext(ctx);
  vm.runInContext(BLOC, ctx);
  const r = JSON.parse(JSON.stringify(vm.runInContext('themesActifsPays', ctx)([
    { cat: 'securite', level: 'mod' }, { cat: 'securite', level: 'crit' }, { cat: 'politique', level: 'ok' },
    { cat: 'securite', level: 'crit', flagged: true }, { cat: 'humanitaire', level: 'high', flagged: true },
  ])));
  assert.deepStrictEqual(r, [
    { cat: 'securite', n: 2, max: 'crit' }, { cat: 'humanitaire', n: 0, max: null },
    { cat: 'politique', n: 1, max: 'ok' }, { cat: 'economique', n: 0, max: null }, { cat: 'divers', n: 0, max: null },
  ]);
  assert.ok(!/calcAlertScore|getLiveAlertEvents|borneRouge/.test(BLOC), 'aucun calcul de niveau dans le bloc');
});

test('la fiche lit les actus par la règle commune et l\'agenda à venir', () => {
  assert.match(VUE, /actusModules\(ALL\)/);
  assert.ok(!/\(typeof ALL !== 'undefined' \? ALL : \[\]\)\s*\.filter\(a => a\.cy === cy\)\s*\.sort/.test(VUE), 'plus de lecture brute de ALL pour les actus');
  assert.match(VUE, /await agendaComplet\(\)/);
  assert.match(VUE, /e\.status !== 'acheve'/);
});

test('le sommaire n\'écrit pas dans l\'adresse (#contact, #collecteur… sont des routes)', () => {
  assert.ok(!/href="#vp-/.test(VUE));
  assert.match(VUE, /onclick="return allerSectionPays\('vp-chrono-\$\{cy\}'\)"/);
});

test('niveau du pays dit « Niveau N/5 », sections repliables, actus dépliables', () => {
  assert.match(VUE, /rangAlertePays\(niv\)/);
  assert.match(VUE, /echelleNiveauPays\(niv\)/);
  assert.match(VUE, /<details class="vp-sec" open/);
  assert.match(BLOC, /<details class="vp-actu dep-/);
  assert.match(VUE, /<aside class="vp-col"/);
});

test('CSS : aucune couleur écrite en dur, règles mobiles écrites deux fois', () => {
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(CSS), 'pas de couleur en dur');
  const mobile = [...CSS.matchAll(/html:not\(\.force-web\) (\.vp-[^{]+)\{/g)].map(m => m[1].trim());
  assert.ok(mobile.length >= 4);
  mobile.forEach(sel => assert.ok(CSS.includes('html.force-mobile ' + sel + '{'), 'parité mobile : ' + sel));
});

// Passe « skills de design » (21/12/2026) : YORO n'était « pas satisfait du
// design » et a demandé d'appliquer anti-ui-slop, Hallmark et
// web-design-guidelines. Écran seulement : niveaux, couleurs de gravité,
// chiffres et exports inchangés.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');
const icones = fs.readFileSync(path.join(__dirname, '../../web/css/icones.css'), 'utf8');
const debut = html.indexOf('/* ═══ PASSE « SKILLS DE DESIGN »');
const bloc = html.slice(debut, html.indexOf("/* ═══ MOBILE : LE CONTENU D'ABORD"));
const feuille = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));

test('le bloc existe, avant le bloc mobile, et ne touche à aucune couleur de gravité', () => {
  assert.ok(debut > 0 && bloc.length > 500, 'bloc absent ou mal placé');
  for (const v of ['--r)', '--a)', '--m)', '--g)', '--j)', '#8B1A1A', '#CA8A04', '#7C4A00'])
    assert.ok(!bloc.includes(v), 'couleur de gravité dans le bloc : ' + v);
});
test('plus de capitales espacées, de sur-titre ni de verre dépoli à l\'écran', () => {
  assert.match(bloc, /body \*:not\(#_\):not\(#_\)\{text-transform:none!important;letter-spacing:normal!important\}/);
  assert.match(bloc, /\.une-bande \.sur-titre\{display:none!important\}/);
  assert.match(bloc, /backdrop-filter:none!important/);
});
test('aucune transition:all dans la feuille de l\'écran', () => {
  assert.ok(!/transition:\s*all\b/.test(feuille), 'transition:all restante');
});
test('sous-titre et pied de page sans points médians ni jargon', () => {
  assert.doesNotMatch(html, /logo_sub:"[^"]*·/);
  assert.doesNotMatch(html, /RSS live · Sans API/);
  assert.match(html, /live_pret:'Collecte…'/);
});
test('chaque icône affichée existe dans le sous-ensemble de police', () => {
  const ont = new Set((icones.match(/\.ti-[a-z0-9-]+:before/g) || []).map((x) => x.slice(4, -7)));
  const manquantes = [...new Set((html.match(/\bti ti-[a-z0-9]+(?:-[a-z0-9]+)*(?=["' ])/g) || []).map((x) => x.slice(6)))]
    .filter((n) => !ont.has(n));
  assert.deepStrictEqual(manquantes, []);
});

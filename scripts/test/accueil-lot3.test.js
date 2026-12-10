const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const html = fs.readFileSync(require('path').join(__dirname, '../../web/index.html'), 'utf8');
const i = html.indexOf('REFONTE LOT 3');
const bloc = i < 0 ? '' : html.slice(i, html.indexOf('</style>', i));

test('Fiabilité et Diffusion passent en titre à gauche et liste à filets', () => {
  assert.ok(bloc.length > 200, 'bloc absent');
  assert.match(bloc, /#fiabilite \.step,#diffusion \.step\{[^}]*border-radius:0/);
  assert.match(bloc, /#fiabilite \.wrap,#diffusion \.wrap\{display:grid/);
});

test('le bloc se replie en une colonne sur mobile et n\'ajoute aucune couleur en dur', () => {
  assert.match(bloc, /@media \(max-width:860px\)[\s\S]*grid-template-columns:1fr/);
  assert.doesNotMatch(bloc, /#[0-9a-fA-F]{3,6}\b/);
});

test('aucun texte n\'a changé : les deux sections gardent leurs titres', () => {
  assert.ok(html.includes("Vous savez ce qui est sûr, et ce qui ne l'est pas encore."));
  assert.ok(html.includes("L'information vient à vous, à l'heure que vous choisissez."));
});

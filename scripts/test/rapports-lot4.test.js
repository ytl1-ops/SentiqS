const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const html = (fs.readFileSync(require('path').join(__dirname, '../../web/js/exports-documents.js'), 'utf8') + '\n' + fs.readFileSync(require('path').join(__dirname, '../../web/SentiqS_Web.html'), 'utf8'));
const i = html.indexOf('REFONTE LOT 4');
const bloc = i < 0 ? '' : html.slice(i, html.indexOf('REFONTE LOT 2', i));

test('la grille des documents porte la classe et le bloc CSS du lot 4', () => {
  assert.ok(html.includes('class="rp-grille"'));
  assert.ok(bloc.length > 200, 'bloc absent');
});
test('aucune couleur en dur, mobile doublé, une colonne', () => {
  assert.doesNotMatch(bloc, /#[0-9a-fA-F]{3,6}\b/);
  assert.match(bloc, /html:not\(\.force-web\) \.rp-grille/);
  assert.match(bloc, /html\.force-mobile \.rp-grille/);
});
test('aucune carte de document retirée', () => {
  for (const t of ['Rapport complet', 'Flux opérationnel', 'Synthèse analytique', 'Agenda sûreté', 'Alertes pays'])
    assert.ok(html.includes(t), t);
});

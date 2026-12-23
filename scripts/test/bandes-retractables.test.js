// Bandes d'outils rétractables — 15/12/2026 (voir CLAUDE.md).
// Demande de YORO : agrandir la vue des actus, bande horizontale rétractable,
// « pareil pour tout module ».
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const HTML = (fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'js/exports-documents.js'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'SentiqS_Web.html'), 'utf8'));
const bloc = HTML.slice(HTML.indexOf("// ═══ BANDES D'OUTILS RÉTRACTABLES"), HTML.indexOf('// initMobileCollapsibles() : les blocs'));

test('chaque module à bande d\'outils a son entrée, le même bouton partout', () => {
  assert.ok(bloc.length > 500, 'bloc des bandes introuvable');
  for (const v of ['flux', 'recherche', 'analyse', 'agenda', 'rapports', 'alertes', 'dashboard']) {
    assert.match(bloc, new RegExp('\\b' + v + ': \\['), 'module sans bande : ' + v);
  }
  assert.match(bloc, /class="bande-btn" data-vue="' \+ vue \+ '" aria-label="Filtres et outils" onclick="basculerBandes\(\)"/);
});

test('replié par défaut, choix retenu, et une seule règle CSS qui replie', () => {
  assert.match(bloc, /localStorage\.getItem\('sentinel_bandes'\)/);
  assert.match(bloc, /if \(v === 'deplie'\) return false;\s*return true;/);
  assert.match(HTML, /html\.bandes-repliees \[data-bande\]\{display:none !important\}/);
});

test('le rappel des filtres du Flux et les alertes en cours ne se replient jamais', () => {
  // Un Flux filtré qui paraît calme ne doit pas se lire comme un continent calme.
  assert.doesNotMatch(bloc, /fluxRecap/);
  assert.doesNotMatch(bloc, /flashinfo|cbar/i);
  // Le bouton compte les filtres actifs, pour la même raison.
  assert.match(bloc, /filtresFluxActifs\(\)\.length/);
});

test('ni niveau, ni export, ni indice de confiance', () => {
  assert.doesNotMatch(bloc, /calcAlertScore|export(Word|PDF|PPTX|Excel)\(|indiceConfiance|marqueConfiance/);
});

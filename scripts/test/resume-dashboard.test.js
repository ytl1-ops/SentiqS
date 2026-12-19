'use strict';
// Lot 1 de la refonte (09/12/2026) : un résumé en tête du tableau de bord.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const HTML = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'SentiqS_Web.html'), 'utf8');

test('le résumé précède les indicateurs et les graphiques', () => {
  const i = HTML.indexOf('${resumeDashboard(scores');
  assert.ok(i > 0, 'appel absent');
  assert.ok(i < HTML.indexOf('<!-- KPI globaux -->', i - 10) + 1);
  assert.ok(HTML.indexOf('<!-- KPI globaux -->', i) - i < 300, 'le résumé doit être juste avant les indicateurs');
});

test('le résumé dit le niveau du pays en « Niveau N/5 » et garde les mots d\'actu pour les actus', () => {
  const a = HTML.indexOf('function resumeDashboard(');
  const f = HTML.slice(a, HTML.indexOf('\n}\n', a));
  assert.match(f, /rangAlertePays\(s\.niv\)/);
  assert.match(f, /glyphe(Niveau|Couleur)\(/);
  assert.match(f, /data-filtre="niveau:crit"/);
  assert.doesNotMatch(f, /calcAlertScore/, 'le résumé ne calcule aucun niveau');
});

test('aucune couleur de gravité écrite dans le CSS du résumé, règles mobiles doublées', () => {
  const a = HTML.indexOf('/* ═══ RÉSUMÉ DU TABLEAU DE BORD');
  const css = HTML.slice(a, HTML.indexOf('/* ═══', a + 10));
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,6}\b/);
  assert.match(css, /html:not\(\.force-web\) \.dash-resume/);
  assert.match(css, /html\.force-mobile \.dash-resume/);
});

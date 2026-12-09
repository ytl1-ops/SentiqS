'use strict';
// Le niveau d'alerte d'un PAYS et l'importance d'une ACTU ne partagent plus
// leurs mots à l'écran (09/12/2026) : le pays se dit « Niveau N/5 », l'actu
// garde CRITIQUE / ÉLEVÉ / MODÉRÉ. Les exports lisent NIV[k].sous : inchangé.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const HTML = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'SentiqS_Web.html'), 'utf8');

test('rangAlertePays donne un rang de 1 à 5', () => {
  assert.match(HTML, /function rangAlertePays\(n\)/);
  assert.match(HTML, /Math\.round\(n\.f \/ 25\) \+ 1/);
});
test('les écrans de niveau pays écrivent le rang, pas le mot', () => {
  assert.match(HTML, /\$\{glypheNiveau\(NIV\[s\.key\]\)\}\$\{rangAlertePays\(NIV\[s\.key\]\)\}/);
  assert.match(HTML, /\$\{n\.label\} — \$\{rangAlertePays\(n\)\}/);
  assert.match(HTML, /margin-top:3px;font-weight:600;">\$\{rangAlertePays\(n\)\}/);
  assert.match(HTML, /n\.label \+ ' — ' \+ rangAlertePays\(n\)/);
});
test('la pastille pays dit « Pays » et la pastille actu dit son importance', () => {
  assert.match(HTML, /'Country ':'Pays '\)\+npy\.label/);
  assert.match(HTML, /Importance de cette actu/);
});
test('les exports gardent NIV.sous', () => {
  assert.match(HTML, /sous: NIV\[sc\.key\]\.sous/);
});

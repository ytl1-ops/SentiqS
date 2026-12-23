// 23/12/2026 (YORO) : pop-up en bas à droite, seulement pour les actus ; les
// bilans chiffrés vont dans la cloche.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');

test('les bilans vont dans la cloche, l\'actu la plus grave garde sa fenêtre', () => {
  const i = html.indexOf('function pushToast(carte)');
  const f = html.slice(i, html.indexOf('if (_alertesSuspendues()) return;', i));
  assert.match(f, /\['synthese', 'resume', 'infos', 'niveau'\]/);
  assert.match(f, /ajouterCloche\(carte\)/);
  assert.match(f, /pushToast\(\{ type: a\.level === 'crit' \? 'flash' : 'alerte', article: a \}\)/);
  assert.match(html, /id="tbCloche"/);
});

test('les fenêtres sont ancrées en bas à droite, sur téléphone aussi', () => {
  assert.match(html, /#toastContainer\{top:auto !important;left:auto !important;right:14px;bottom:/);
  assert.match(html, /html\.appli-tel #toastContainer\{right:8px !important;bottom:/);
  assert.ok(!/#toastContainer\{top:calc/.test(html), 'aucune règle ne la remonte en haut');
});

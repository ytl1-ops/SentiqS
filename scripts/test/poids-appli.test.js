'use strict';
// 02/01/2027, YORO : « maintenir ou réduire encore le poids en continu ».
// Cliquet : ces plafonds ne font que descendre. Les relever demande son accord.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const WEB = path.join(__dirname, '..', '..', 'web');
const HTML = fs.readFileSync(path.join(WEB, 'SentiqS_Web.html'), 'utf8');
const gz = (f) => zlib.gzipSync(fs.readFileSync(path.join(WEB, f)), { level: 9 }).length / 1024;

const PLAFOND_PAGE_KO = 731;
const PLAFOND_SCRIPTS_KO = 190;   // chargés dès l'ouverture ; sinon chargerScriptLocal

test('la page de l’application ne grossit pas', () => {
  assert.ok(gz('SentiqS_Web.html') <= PLAFOND_PAGE_KO, Math.round(gz('SentiqS_Web.html')) + ' Ko > ' + PLAFOND_PAGE_KO);
});
test('les scripts chargés à l’ouverture ne grossissent pas', () => {
  const total = [...HTML.matchAll(/<script[^>]+src="((?!http)[^"]+\.js)"/g)].reduce((s, m) => s + gz(m[1]), 0);
  assert.ok(total <= PLAFOND_SCRIPTS_KO, Math.round(total) + ' Ko > ' + PLAFOND_SCRIPTS_KO);
});
test('aucun rendu n’est stocké dans l’appli', () => {
  const dates = fs.readdirSync(path.join(WEB, 'bulletins'), { recursive: true }).filter((f) => /20\d\d-\d\d-\d\d\.html$/.test(String(f)));
  assert.deepStrictEqual(dates, []);
});
test('les modules rarement ouverts sont chargés à la demande, et le fichier hors ligne les garde', () => {
  const H = require(path.join(WEB, 'js', 'hors-ligne.js'));
  const modules = ['veille-active-savoir', 'assistant', 'contact', 'google-pay', 'bulletin-message', 'identifiants-envoi', 'partage-agenda'];
  const scripts = { 'js/hors-ligne.js': '//' };
  for (const m of modules) {
    assert.ok(!HTML.includes('<script src="js/' + m + '.js"></script>'), m + ' relu à l’ouverture');
    assert.ok(HTML.includes("'js/" + m + ".js'"), m + ' introuvable à la demande');
    scripts['js/' + m + '.js'] = 'window.__' + m.replace(/-/g, '_') + '=1;';
  }
  const page = '<html><head><meta charset="utf-8"></head><body></body></html>';
  const fichier = H.construire(page, scripts, { fichiers: {} });
  for (const m of modules) assert.ok(fichier.includes('data-src="js/' + m + '.js"'), m + ' absent du fichier hors ligne');
});

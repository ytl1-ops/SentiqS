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

const PLAFOND_PAGE_KO = 733;
const PLAFOND_SCRIPTS_KO = 262;   // chargés dès l'ouverture ; sinon chargerScriptLocal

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

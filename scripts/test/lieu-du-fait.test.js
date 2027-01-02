'use strict';
// 02/01/2027, YORO : distinguer le pays du média du pays concerné par l'actu.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const H = fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');

test('le lieu en tête de titre et le pays nommé seul au titre priment sur le média', () => {
  assert.match(H, /const tete = lieuEnTete\(titre, srcCy\);\s*\n\s*if \(tete\) return \{ cy: tete/);
  assert.match(H, /auTitre\.length === 1 && auTitre\[0\] !== srcCy && !villeSource/);
});

'use strict';
// 02/01/2027, YORO : « Ville introuvable, corrige définitivement ».
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const V3 = fs.readFileSync(path.join(__dirname, '../../web/js/v3.js'), 'utf8');

test('plus d’impasse : dernier lieu gardé, sinon choix du pays', () => {
  assert.ok(!V3.includes("L('Ville introuvable")); assert.ok(!V3.includes("? 'Ville introuvable"));
  assert.match(V3, /localStorage\.getItem\(CLE_DERNIER/);
  assert.match(V3, /SentiqV3\.choisirLieuPays\(this\.value\)/);
  assert.match(V3, /principalSubdivision \|\| d\.countryName/);
});

'use strict';
// 02/01/2027 : les rendus n'alourdissent pas l'appli.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const R = require('../publier-rapport-release.js');

test('un bulletin par pays, sans copie datée', () => {
  const racine = path.join(__dirname, '..', '..', 'web', 'bulletins');
  const dates = fs.readdirSync(racine, { recursive: true }).filter((f) => /20\d\d-\d\d-\d\d\.html$/.test(String(f)));
  assert.deepStrictEqual(dates, []);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'lib', 'bulletin.js'), 'utf8'), /path\.join\(racine, cy, 'dernier\.html'\)/);
});
test('tout mois présent dans l’arbre part dans sa release, clos ou non', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mois-'));
  for (const f of ['2026-11.pptx', '2026-11.pdf', '2027-01.docx', 'faits-2026-12.json', 'index.json']) fs.writeFileSync(path.join(d, f), 'x');
  assert.deepStrictEqual(R.moisLocaux(d), ['2026-11', '2027-01']);
});

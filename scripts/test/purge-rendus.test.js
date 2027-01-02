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

test('la chronologie d’un pays a son fichier léger, sans extraits ni faits mineurs', () => {
  const F = require('../lib/faits-grsci.js');
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'chrono-'));
  F.ecrireCumul(d, { mois: '2027-01', pays: { CI: [
    { titre: 'Attaque à Bouna', niveau: 'crit', resume: 'long extrait', url: 'https://a.example/1', publieMs: 1 },
    { titre: 'Marché rénové', niveau: 'mod', url: 'https://a.example/2', publieMs: 2 }] } });
  const c = JSON.parse(fs.readFileSync(path.join(d, 'chrono-2027-01.json'), 'utf8'));
  assert.deepStrictEqual(c.pays.CI.map((f) => f.titre), ['Attaque à Bouna']);
  assert.strictEqual(c.pays.CI[0].resume, undefined);
});

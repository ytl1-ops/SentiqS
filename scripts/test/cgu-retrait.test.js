// CGU, 20/12/2026 (YORO) : SentiqS décrit comme un annuaire de liens, et une
// procédure de retrait rapide quand un éditeur ne veut plus être référencé.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../web/legal', f), 'utf8');

test('les CGU décrivent SentiqS comme un annuaire de liens', () => {
  const cgu = lire('cgu.html');
  assert.match(cgu, /fonctionne comme un annuaire de liens/);
  assert.match(cgu, /titre, lien, nom du média et date/);
});

test('les CGU ont un article de retrait à la demande d\'un éditeur, avec délai et preuve', () => {
  const cgu = lire('cgu.html');
  assert.match(cgu, /<h2>6\. Retrait à la demande d'un éditeur<\/h2>/);
  assert.match(cgu, /sous trois jours ouvrés après la demande vérifiée/);
  assert.match(cgu, /#contact=retrait_source/);
  // Numérotation continue de 1 à 12.
  const nums = [...cgu.matchAll(/<h2>(\d+)\. /g)].map((m) => Number(m[1]));
  assert.deepStrictEqual(nums, Array.from({ length: 12 }, (_, i) => i + 1));
});

test('les mentions légales renvoient à la procédure des CGU', () => {
  const ml = lire('mentions-legales.html');
  assert.match(ml, /article 6 des <a href="cgu\.html">conditions générales d'utilisation<\/a>/);
  assert.match(ml, /annuaire de liens/);
});

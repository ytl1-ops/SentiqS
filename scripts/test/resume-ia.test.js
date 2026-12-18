'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { validerResume, lireReponse, resumerLot, aResumeAJour } = require('../lib/resume-ia');
const { aResumer, reporter } = require('../resumer-cache');

const a = { id: 'x1', level: 'high', title: 'Côte d\'Ivoire : 3 policiers blessés à Abobo',
  analysis: 'Trois policiers ont été blessés mardi à Abobo lors d\'une opération contre des braqueurs, selon la police nationale. Deux suspects ont été arrêtés.' };

test('garde un résumé fidèle', () => {
  const r = 'Trois policiers ont été blessés mardi à Abobo lors d\'une opération contre des braqueurs. Deux suspects ont été arrêtés.';
  assert.strictEqual(validerResume(r, a), r);
});
test('rejette un chiffre inventé', () => {
  assert.strictEqual(validerResume('Cinq policiers blessés, 12 suspects arrêtés à Abobo lors d\'une opération.', a), '');
});
test('rejette un nom propre absent de la source', () => {
  assert.strictEqual(validerResume('Trois policiers ont été blessés à Yopougon lors d\'une opération contre des braqueurs.', a), '');
});
test('rejette plus de deux phrases, une adresse web, un texte trop court', () => {
  assert.strictEqual(validerResume('Une. Deux phrases ici. Trois phrases en tout, trop long pour la carte.', a), '');
  assert.strictEqual(validerResume('Trois policiers blessés à Abobo, voir https://exemple.org pour la suite.', a), '');
  assert.strictEqual(validerResume('Policiers blessés.', a), '');
});
test('lit une réponse Gemini et ignore une réponse illisible', () => {
  const j = { candidates: [{ content: { parts: [{ text: '[{"id":"x1","fr":"a","en":"b"}]' }] } }] };
  assert.deepStrictEqual(lireReponse(j), [{ id: 'x1', fr: 'a', en: 'b' }]);
  assert.deepStrictEqual(lireReponse({ candidates: [{ content: { parts: [{ text: 'pas du json' }] } }] }), []);
});
test('resumerLot n\'envoie que titre et chapô, et valide la réponse', async () => {
  let envoye;
  const fetchFn = async (url, init) => { envoye = JSON.parse(init.body); assert.ok(init.headers['x-goog-api-key']);
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify([
      { id: 'x1', fr: 'Trois policiers ont été blessés mardi à Abobo lors d\'une opération contre des braqueurs.', en: 'Twelve officers died.' }]) }] } }] }) }; };
  const r = await resumerLot([a], { cle: 'k', fetchFn });
  assert.deepStrictEqual(Object.keys(JSON.parse(envoye.contents[0].parts[0].text)[0]), ['id', 'titre', 'texte']);
  assert.ok(r.get('x1').fr);
  assert.strictEqual(r.get('x1').en, '');
});
test('un résumé n\'est repris que pour le même chapô', () => {
  assert.ok(aResumeAJour({ analysis: 's', ria: { fr: 'r', s: 's' } }));
  assert.ok(!aResumeAJour({ analysis: 'autre', ria: { fr: 'r', s: 's' } }));
  const liste = aResumer([a, { id: 'y', level: 'crit', analysis: 'x'.repeat(100) }, { id: 'z', analysis: 'court' }]);
  assert.deepStrictEqual(liste.map((x) => x.id), ['y', 'x1']);
  const cible = [{ id: 'x1', analysis: a.analysis }];
  assert.strictEqual(reporter(cible, new Map([['x1', { fr: 'r', s: a.analysis }]])), 1);
});

'use strict';
// 23/12/2026, YORO : « Clint Eastwood placé en Mauritanie et au Sénégal », doublons.
const test = require('node:test');
const assert = require('node:assert');
const { reclasserCumul } = require('../reclasser-cumul');
const { dedoublonnerPourDocument } = require('../../web/js/noyau.js');
test('nécrologie étrangère et sport : sortis des rubriques pays', () => {
  const titres = ['Clint Eastwood est mort à 96 ans', 'Clint Eastwood, acteur et réalisateur à la carrière hors norme, est mort',
    'Lutte : Après Balla Gaye 2, Zarco s’attaque à Sa Thiès', 'Vinicius Jr sur le racisme : « le combat doit continuer »'];
  const c = { pays: { SN: titres.map((titre) => ({ titre, niveau: 'crit', cat: 'securite', source: 'x', publieMs: 1 })) } };
  reclasserCumul(c);
  c.pays.SN.forEach((f) => assert.ok(['culture', 'sport'].includes(f.cat), f.titre + ' → ' + f.cat));
});
test('un même carambolage sous trois titres : une seule entrée', () => {
  const r = dedoublonnerPourDocument(['Tambacounda : un mort et trois blessés dans un carambolage impliquant trois motos Jakarta et un camion',
    'Tambacounda : un mort et trois blessés dans un carambolage de motos Jakarta', 'Tambacounda : Un carambolage sur la RN1 fait un mort et trois blessés']
    .map((title) => ({ title, pubDate: 1, level: 'high', cy: 'SN' })));
  assert.strictEqual(r.length, 1);
});
test('décès âgé sans violence : pas d’alerte ; violence : inchangé', () => {
  const faits = ['L’écrivain Jean Dupont est mort à 91 ans', 'Un homme mort à 85 ans dans un incendie']
    .map((titre) => ({ titre, niveau: 'crit', cat: 'securite', source: 'x', publieMs: 1 }));
  reclasserCumul({ pays: { SN: faits } });
  assert.strictEqual(faits[0].niveau, 'ok');
  assert.strictEqual(faits[1].niveau, 'crit');
});

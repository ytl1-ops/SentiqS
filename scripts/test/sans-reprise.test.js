'use strict';
// 02/01/2027, YORO : « éviter les répétitions d'actu citées par plusieurs sources ».
const { test } = require('node:test');
const assert = require('node:assert');
require('../../web/js/v3.js');
const V = require('../../web/js/v3.js');
const API = (V && V.regrouperEvenements) ? V : globalThis.SentiqV3;
const J = Date.parse('2027-01-02T08:00:00Z');
const a = (title, extra) => Object.assign({ title, cy: 'DZ', level: 'mod', pubDate: J, analysis: '' }, extra || {});

test('un même fait raconté autrement par un autre média fait une seule carte', () => {
  const r = API.regrouperEvenements([
    a('L’Algérie récupère six Chinois enlevés au Mali'),
    a('Algérie : six ressortissants chinois libérés après leur enlèvement au Mali', { level: 'crit' }),
    a('Grève des jeunes médecins à Alger pendant deux jours'),
  ]);
  assert.strictEqual(r.length, 2);
  assert.strictEqual(r[0].level, 'crit', 'la carte montrée est la plus grave');
  assert.strictEqual(r[0]._groupe.length, 1, 'l’autre média reste accessible');
});
test('deux faits voisins restent séparés', () => {
  assert.strictEqual(API.regrouperEvenements([
    a('Thiès : accident d’une moto Jakarta transportant un écolier'),
    a('Kaolack : un jeune conducteur de moto Jakarta meurt dans un accident'),
  ]).length, 2);
});
test('entre deux pays, seul un même fait est fusionné', () => {
  const r = API.fusionnerEntrePays([
    a('MSF fait état de 43 morts dans une frappe de drone à Nyala', { cy: 'SD' }),
    a('Soudan : MSF condamne la frappe de drone à Nyala qui a fait 43 morts', { cy: 'SS' }),
    a('Inondations à Libreville : le maire présente ses condoléances', { cy: 'GA' }),
  ]);
  assert.strictEqual(r.length, 2);
});

test('le bandeau d’un site ne fait pas relire le titre dans le résumé', () => {
  const R = require('../../web/js/resume-propre.js');
  const titre = 'Soudan : La France envoie 700 tonnes de produits nutritionnels';
  const r = (R.resumeSansTitre || globalThis.SentiqResume.resumeSansTitre)('Mali Actu - maliactu.net - Mali Actualités, Les Actus et Informations sur le Mali Mali Actu ' + titre + ' Face à une situation alimentaire jugée critique, Paris annonce une aide.', [titre]);
  assert.ok(!r.includes('maliactu.net') && !r.includes(titre), r);
});
test('tous les médias du même fait sont cités, avec le lien de leur article', () => {
  const r = API.regrouperEvenements([
    a('L’Algérie récupère six Chinois enlevés au Mali', { primary: 'm1', url: 'https://a.example/1' }),
    a('Algérie : six ressortissants chinois libérés après leur enlèvement au Mali', { primary: 'm2', url: 'https://b.example/2' }),
  ]);
  assert.deepStrictEqual(r[0].srcs, ['m1', 'm2']);
  assert.strictEqual(r[0]._liens.m2, 'https://b.example/2');
});

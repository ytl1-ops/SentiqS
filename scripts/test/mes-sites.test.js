const { test } = require('node:test');
const assert = require('node:assert');
const noyau = require('../../web/js/noyau.js');
const { lignesSites, evenementSite } = require('../../web/js/mes-sites.js');

const actus = [
  { id: '1', title: 'Grève au port de San-Pédro', level: 'mod', pubDate: 2 },
  { id: '2', title: 'Attaque près de San-Pédro', level: 'crit', pubDate: 1 },
  { id: '3', title: 'Accident à Bouaké', level: 'high', pubDate: 3 },
];

test('les sites les plus touchés passent devant, les faits les plus graves aussi', () => {
  const l = lignesSites(['Korhogo', 'Bouaké', 'San-Pédro'], actus, noyau.siteConcerne);
  assert.deepStrictEqual(l.map((x) => x.site), ['San-Pédro', 'Bouaké', 'Korhogo']);
  assert.strictEqual(l[0].faits[0].id, '2');
  assert.strictEqual(l[0].total, 2);
  assert.strictEqual(l[2].total, 0);
});

test('événement : à venir sous 30 jours et nommant le site', () => {
  const now = Date.UTC(2026, 11, 23, 12);
  const ev = [
    { title: 'Festival de Bouaké', ts: now + 5 * 86400000 },
    { title: 'Foire de Bouaké', ts: now + 90 * 86400000 },
    { title: 'Meeting à Daloa', ts: now + 86400000 },
  ];
  assert.strictEqual(evenementSite('Bouaké', ev, noyau.siteConcerne, now, (e) => e.ts).e.title, 'Festival de Bouaké');
  assert.strictEqual(evenementSite('Korhogo', ev, noyau.siteConcerne, now, (e) => e.ts), null);
});

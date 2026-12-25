'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const M = require('../lib/moisson-agenda.js');

const detecter = M.detecteur(fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8'));
const maintenant = Date.parse('2026-12-25T12:00:00Z');
const o = { cy: 'CI', source: 'Test', theme: 'showbiz', maintenant };

test('un flux daté donne un événement ; sans date, rien', () => {
  const flux = '<rss><channel><item><title><![CDATA[Concert de Josey le 14 février à Abidjan]]></title><link>https://ex.test/a</link><pubDate>Thu, 24 Dec 2026 10:00:00 GMT</pubDate></item>'
    + '<item><title>Concert : Josey bientôt de retour sur scène</title><link>https://ex.test/b</link></item></channel></rss>';
  const [a, b] = M.lireFlux(flux);
  const e = M.evenement(a, detecter, o, false);
  assert.equal(e.type, 'concert');
  assert.equal(e.debut, '2027-02-14');
  assert.equal(M.evenement(b, detecter, o, false), null);
});

test('article entier : seule une phrase d’annonce donne la date', () => {
  const a = { titre: 'Concert : Josey bientôt de retour sur scène', url: 'https://ex.test/c', pub: maintenant, corps: '' };
  assert.equal(M.evenement(Object.assign({}, a, { corps: 'Son dernier album est sorti le 3 janvier.' }), detecter, o, true), null);
  const e = M.evenement(Object.assign({}, a, { corps: 'Elle remonte sur scène. Le spectacle aura lieu le 14 février à Abidjan.' }), detecter, o, true);
  assert.equal(e.debut, '2027-02-14');
});

test('route : une fermeture annoncée entre à l’agenda', () => {
  const a = { titre: 'Boulevard de Marseille : fermeture du 4 au 8 janvier', url: 'https://ex.test/d', pub: maintenant, corps: '' };
  assert.equal(M.evenement(a, detecter, Object.assign({}, o, { theme: 'route' }), false).type, 'travaux');
});

test('un événement placé ailleurs n’entre pas', () => {
  const noms = { CI: { fr: 'Côte d\'Ivoire' }, ML: { fr: 'Mali' } };
  const a = { titre: 'Roseline Layo renoue avec son public parisien en concert le 3 janvier', url: 'https://ex.test/p', pub: maintenant, corps: '' };
  assert.equal(M.evenement(a, detecter, Object.assign({}, o, { noms }), false), null);
  assert.equal(M.evenement(Object.assign({}, a, { titre: 'Mali : concert géant le 3 janvier' }), detecter, Object.assign({}, o, { noms }), false), null);
});

test('fusion : ni doublon ni passé', () => {
  const e = { cy: 'CI', type: 'concert', titre: 'Concert X', debut: '2027-01-02', fin: '2027-01-02', url: 'https://ex.test/x' };
  const r = M.fusionner([e, Object.assign({}, e, { url: 'https://ex.test/y', debut: '2026-12-01', fin: '2026-12-01' })], [e], maintenant);
  assert.deepStrictEqual(r, [e]);
});

test('page de rubrique : les liens d’articles du même site', () => {
  const l = M.liensPage('<a href="/articles/750000/concert-de-himra-au-stade">Concert de Himra au stade : les accès fermés</a><a href="https://autre.test/x">Un autre site sans rapport avec la rubrique</a>', 'https://news.abidjan.net/dossier/1');
  assert.deepStrictEqual(l.map((x) => x.url), ['https://news.abidjan.net/articles/750000/concert-de-himra-au-stade']);
});

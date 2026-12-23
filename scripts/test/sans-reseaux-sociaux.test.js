'use strict';
// Le module réseaux sociaux est retiré le 15/12/2026 (YORO) : Meta ne permet
// pas de lire un fil, X exige une clé payante, les canaux Telegram passaient
// par une instance RSSHub morte. Le filtre « Réseaux sociaux » du Flux ne
// renvoyait jamais rien. Rien ne doit plus le présenter comme disponible.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const WEB = path.join(__dirname, '..', '..', 'web');
const HTML = (fs.readFileSync(path.join(WEB, 'js/exports-documents.js'), 'utf8') + '\n' + fs.readFileSync(path.join(WEB, 'SentiqS_Web.html'), 'utf8'));

test('plus de pastille ni de filtre « Réseaux sociaux » dans le Flux', () => {
  assert.doesNotMatch(HTML, /chip-social/);
  assert.doesNotMatch(HTML, /setSocialFilter|let fSocial/);
  assert.doesNotMatch(HTML, /toggleSocialPlatform|updateSocialCounts\(/);
});

test('aucun article n’est plus marqué social, cache ancien compris', () => {
  assert.doesNotMatch(HTML, /_isSocial: isSocial|_isSocial:isSocial/);
  assert.match(HTML, /\n    a\._isSocial = false;\n/);
  assert.doesNotMatch(HTML, /label: 'Réseaux sociaux', icon/);
});

test('ni la fiche pays ni la Synthèse n’ont de section réseaux sociaux', () => {
  assert.doesNotMatch(HTML, /section\('Réseaux sociaux'/);
  assert.doesNotMatch(HTML, /Pouls reseaux sociaux/);
  assert.doesNotMatch(HTML, /socEvolBox/);
});

test('plus de canal Telegram via RSSHub au registre', () => {
  assert.doesNotMatch(HTML, /rss_method:'RSSHub\/Telegram'/);
});

test('aucun texte d’interface ou d’accueil n’annonce les réseaux sociaux', () => {
  assert.doesNotMatch(HTML, /Médias \+ Réseaux sociaux|Media \+ Social networks/);
  assert.doesNotMatch(HTML, /médias et réseaux sociaux confondus|media and social networks combined/);
  assert.doesNotMatch(HTML, /médias \+ '\+nbSrcsSociales/);
  for (const f of ['index.html', 'en.html']) {
    const page = fs.readFileSync(path.join(WEB, f), 'utf8');
    assert.doesNotMatch(page, /réseaux sociaux/i, f);
  }
});

'use strict';
// 02/01/2027, YORO : les actus en plus s'affichent juste sous les précédentes.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const HTML = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'SentiqS_Web.html'), 'utf8');

test('chaque page du Flux est groupée à part, à la suite', () => {
  const i = HTML.indexOf('async function renderFeed()');
  const bloc = HTML.slice(i, HTML.indexOf('const renderFeedDebounced', i));
  assert.match(bloc, /pagesFlux\(arts\)\.forEach/);
  assert.match(bloc, /lot\.filter\(a => a\.cy === cyCode\)/);
  assert.match(bloc, /if \(!_fluxAjout\) c\.innerHTML = '';/);
});

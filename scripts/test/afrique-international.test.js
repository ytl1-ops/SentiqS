'use strict';
// 02/01/2027, YORO : « sépare les inter des actu africaines ».
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const H = fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');

test('le Flux a deux onglets, Afrique par défaut, et le filtre les applique', () => {
  assert.match(H, /let fPerimetre = 'afrique';/);
  assert.match(H, /data-perim="inter"/);
  assert.match(H, /a = separerPerimetre\(a\);/);
});
test('Flash info, tableau de bord et actus à traiter ne mêlent plus les deux', () => {
  assert.match(H, /const items = \[\.\.\.afrique, \.\.\.monde\];/);
  assert.match(H, /actusModules\(ALL\)\.filter\(a => !estInternational\(a\)\)/);
  assert.match(H, /!traitesSet\.has\(a\.id\) && !estInternational\(a\)/);
});

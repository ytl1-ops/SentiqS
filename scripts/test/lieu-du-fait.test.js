'use strict';
// 02/01/2027, YORO : distinguer le pays du média du pays concerné par l'actu.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const H = fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');

test('le lieu en tête de titre et le pays nommé seul au titre priment sur le média', () => {
  assert.match(H, /const tete = lieuEnTete\(titre, srcCy\) \|\| lieuArabe\(titre, srcCy\);\s*\n\s*if \(tete\) return \{ cy: tete/);
  assert.match(H, /auTitre\.length === 1 && auTitre\[0\] !== srcCy && !villeSource/);
});

test('les titres arabes situent le fait', () => {
  const vm = require('node:vm');
  const code = H.slice(H.indexOf('const LIEUX_AR ='), H.indexOf('// « Pays : … » en tête de titre'));
  const ou = vm.runInNewContext(code + '\nlieuArabe', {});
  assert.strictEqual(ou('قصف إسرائيلي يسقط قتلى بمدينة غزة', 'MA'), 'INT');
  assert.strictEqual(ou('المؤبد لتاجرين كبيرين في سوق الكوكايين بالجزائر', 'MA'), 'DZ');
  assert.strictEqual(ou('أحداث في جنوب السودان', 'SD'), 'SS');
  assert.strictEqual(ou('المغرب يوقع اتفاقا مع تركيا', 'MA'), 'MA');
  assert.strictEqual(ou('رئيس الحكومة يناقش التعاون مع تركيا', 'MA'), null);
});

test('un âge ou des bêtes ne sont pas un bilan', () => {
  const { bilan } = require('../../web/js/importance.js');
  assert.strictEqual(bilan({ titre: 'Un homme de 91 ans tué dans un cambriolage' }), 0);
  assert.strictEqual(bilan({ titre: '29 bovins tués par des hommes armés' }), 0);
  assert.strictEqual(bilan({ titre: 'Attaque à Plateau', resume: 'Des hommes armés ont tué 29 têtes de bétail' }), 0);
  assert.strictEqual(bilan({ titre: '36 journalistes tués depuis le début de la guerre' }), 0);
  assert.strictEqual(bilan({ titre: '12 morts dans un accident' }), 12);
});

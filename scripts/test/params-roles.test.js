// Paramètres selon le compte, et transfert manuel masqué (27/12/2026).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');
const src = html.match(/function sectionsParams[\s\S]*?\n}\n/)[0];
const sectionsParams = new Function(src + 'return sectionsParams;')();

test('chaque compte ne voit que ses réglages', () => {
  assert.deepStrictEqual(sectionsParams('gratuit', false), { pmBulletins: false, pmMarque: false, pmRappels: false, pmTelechargements: true });
  assert.deepStrictEqual(sectionsParams('standard', false), { pmBulletins: true, pmMarque: false, pmRappels: false, pmTelechargements: false });
  const tout = { pmBulletins: true, pmMarque: true, pmRappels: true, pmTelechargements: true };
  assert.deepStrictEqual(sectionsParams('pro', false), tout);
  assert.deepStrictEqual(sectionsParams('gratuit', true), tout);
  Object.keys(tout).forEach(id => assert.ok(html.includes('id="' + id + '"'), id));
});

test('le transfert manuel est masqué quand le paiement en ligne est proposé', () => {
  assert.match(html, /<div id="pdManuel" hidden>/);
  assert.match(html, /manuel\.hidden = !!moi/);
});

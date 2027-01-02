'use strict';
// 02/01/2027 : un média privé n'est pas présenté comme une agence nationale.
const { test } = require('node:test');
const assert = require('node:assert');
const vm = require('node:vm');
const noyau = require('../../web/js/noyau.js');
const { tranche } = require('./_bac');

test('IOL est un média, l\'AIP une agence de presse', () => {
  const ctx = { categorieSource: noyau.categorieSource };
  vm.createContext(ctx);
  vm.runInContext(tranche('function srcTypeBadge(src) {', '// Recalcule _isSocial'), ctx);
  const lab = (src) => ctx.srcTypeBadge(src).label;
  assert.strictEqual(lab({ n: 'IOL', sc: 'national', url: 'https://iol.co.za/', score: 68 }), 'Média national');
  assert.strictEqual(lab({ n: 'iHarare News', sc: 'national', url: 'https://iharare.com/', score: 68 }), 'Média national');
  assert.strictEqual(lab({ n: 'AIP — Agence Ivoirienne Presse', sc: 'national', url: 'https://www.aip.ci/', score: 90 }), 'Agence de presse');
});

// Relais web gratuits réservés au job de collecte (revue juridique du 19/12/2026).
const test = require('node:test');
const assert = require('node:assert');
const vm = require('vm');
const { tranche } = require('./_bac.js');

test('un navigateur ordinaire n\'utilise pas les relais publics ; le navigateur piloté du job, si', () => {
  const code = tranche('function relaisPublicsPermis()', 'async function actualiserDepuisCollectePartagee()');
  for (const [nav, attendu] of [[{}, false], [{ webdriver: false }, false], [{ webdriver: true }, true]]) {
    const ctx = { navigator: nav };
    vm.runInNewContext(code + ';this.r = relaisPublicsPermis();', ctx);
    assert.equal(ctx.r, attendu, JSON.stringify(nav));
  }
});

test('la collecte et le test des relais s\'arrêtent avant tout appel chez un client', () => {
  const collecte = tranche('async function doCollect() {', 'const btn=document.getElementById(\'actuBtn\');');
  assert.ok(collecte.indexOf('if (!relaisPublicsPermis())') < collecte.indexOf('_cbarArt.reset()'));
  assert.match(collecte, /await actualiserDepuisCollectePartagee\(\)/);
  const detect = tranche('async function detectProxy() {', 'const testUrl');
  assert.match(detect, /if \(!relaisPublicsPermis\(\)\) return;/);
});

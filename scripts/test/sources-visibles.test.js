// Nom et lien du média visibles pour tous les comptes (19/12/2026, décision de YORO).
const test = require('node:test');
const assert = require('node:assert');
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const { tranche } = require('./_bac.js');
const html = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'SentiqS_Web.html'), 'utf8');

test('sourcesVisibles() vaut vrai pour tout compte, sans dépendre d\'un réglage', () => {
  const code = tranche('function sourcesVisibles() {', '// ── Zone prioritaire');
  const ctx = { getSession: () => ({ role: 'reader' }), getFTRights: () => ({ f_sources: ['admin'] }) };
  vm.runInNewContext(code + ';this.v = sourcesVisibles();', ctx);
  assert.equal(ctx.v, true);
});

test('le droit « Sources visibles » a quitté le tableau des droits', () => {
  assert.ok(!/\{ id:'f_sources'/.test(html));
  assert.ok(!/toggleFTRole\(\\'f_sources/.test(html));
});

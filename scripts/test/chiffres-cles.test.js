// Mots clés, chiffres clés et analyse (27/12/2026). YORO : « rendus pas
// suffisamment étayés, absence de mots clés et de chiffres clés ».
const test = require('node:test');
const assert = require('node:assert');
const C = require('../../web/js/chiffres-cles.js');

const ts = Date.parse('2026-12-26T10:00:00Z');
const f = (titre, x) => Object.assign({ titre, ts, pays: 'Mali', ville: 'Gao', niveau: 'crit', sources: ['AFP'] }, x);

test('chiffres clés : chaque chiffre a sa base, chaque constat ses faits datés', () => {
  const a = C.analyser([f('Attaque du JNIM près de Gao : 12 morts', { sources: ['AFP', 'RFI'] }), f('Enlèvement de commerçants à Mopti', { ville: 'Mopti', niveau: 'high' }),
    f('Attaque armée contre un convoi'), f('Grève des transporteurs à Bamako', { niveau: 'mod' })]);
  assert.ok(a.chiffres.every((k) => k.nom && k.valeur && k.base));
  assert.strictEqual(a.chiffres[0].valeur, '4');
  assert.strictEqual(a.motsCles.themes[0].mot, 'Attaques');
  assert.strictEqual(a.motsCles.acteurs[0].mot, 'JNIM');
  assert.ok(a.points.some((p) => p.preuves.some((x) => x.date === '26 déc.' && x.source.startsWith('AFP'))));
});

test('chiffres clés : les bilans cumulés ne sont pas des faits', () => {
  ['Nigeria : plus de 15 400 morts liés aux conflits en douze mois', 'Ebola fait plus de 7000 morts', 'La MINUSS enregistre 515 civils tués au troisième trimestre', 'Guinée : plus de 400 morts sur les routes', '634 000 morts du paludisme en un an']
    .forEach((t) => assert.deepStrictEqual(C.victimes(t), {}, t));
  assert.strictEqual(C.victimes('Boko Haram tue 56 soldats').morts, 56);
  assert.strictEqual(C.victimes('Collision : deux morts et 56 blessés').morts, 2);
});

test('chiffres clés : sans données, le document le dit', () => {
  const a = C.analyser([]);
  assert.strictEqual(a.points.length, 0);
  assert.ok(a.manques[0].startsWith('Aucun fait retenu'));
});

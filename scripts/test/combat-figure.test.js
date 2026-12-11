// « combat » au sens d'engagement (11/12/2026) : « Notre combat est de faire
// en sorte que les femmes enceintes n'accouchent… » sortait ÉLEVÉ et faisait
// passer le Sénégal de jaune à orange (mesure de la PR #229). Chaque cas de
// garde porte le mot ET un vrai combat armé, qui garde son niveau.
const test = require('node:test');
const assert = require('node:assert');
const { tranche, bac, exposer } = require('./_bac.js');

const { classify } = exposer(
  bac(tranche('const CK_CRIT', '//  FIABILITÉ & ANTI-HALLUCINATION')),
  'classify'
);
const niv = (titre, cy) => classify(titre, { cy: cy || 'SN' }, titre).lvl;

test('un combat au sens d\'engagement n\'est pas un incident', () => {
  for (const t of [
    'Forum économique, social et environnemental : « Notre combat est de faire en sorte que les femmes enceintes n’accouchent plus à domicile »',
    'Guinée : le Barreau célèbre « 40 ans de combat pour la défense et pour les libertés »',
    'Mali : le journaliste est sorti de prison, « son combat pour les libertés ne s’éteindra pas »',
  ]) assert.strictEqual(niv(t, 'ML'), 'ok', t);
});

test('les combats armés gardent leur niveau', () => {
  assert.notStrictEqual(niv('Reprise des combats entre FARDC et FRN dans la plaine de la Ruzizi', 'CD'), 'ok');
  assert.notStrictEqual(niv('Notre combat contre les terroristes : trois soldats tués à Djibo', 'BF'), 'ok');
  assert.notStrictEqual(niv('Al-Burhan réaffirme la poursuite du combat jusqu’à la paix', 'SD'), 'ok');
});

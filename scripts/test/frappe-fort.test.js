// « frappe fort » et « contre-attaque » au sens figuré (16/12/2026) : mesuré
// sur les cumuls d'octobre à décembre, 14 faits CRITIQUES ne tenaient qu'à
// ce mot (basket, football, « la justice frappe fort », six politiciens qui
// « contre-attaquent »). Chaque garde porte le mot ET un vrai fait armé.
const test = require('node:test');
const assert = require('node:assert');
const { tranche, bac, exposer } = require('./_bac.js');

const { classify } = exposer(
  bac(tranche('const CK_CRIT', '//  FIABILITÉ & ANTI-HALLUCINATION')),
  'classify'
);
const niv = (titre, cy) => classify(titre, { cy: cy || 'SN' }, titre).lvl;

test('« frappe fort » et « contre-attaque » figurés ne sont pas des incidents', () => {
  for (const t of [
    'Énergie : Sonelgaz frappe fort au Bénin !',
    'Gabon : National-Foot 1, Mangasport frappe fort et réussit son entrée',
    'Paiement de 792 millions à la Simar : La justice frappe fort',
    'Son exclusion de l’Assemblée annoncée, le député Djiby Ciss contre-attaque',
    'Affaire Cheikh Bara Ndiaye : La contre-attaque de Ousmane Sonko',
  ]) assert.strictEqual(niv(t), 'ok', t);
});

test('un vrai fait garde son niveau', () => {
  assert.notStrictEqual(niv('Frappe de drone à Gao : 12 morts', 'ML'), 'ok');
  assert.notStrictEqual(niv('La police frappe fort et démantèle un réseau armé, trois morts', 'ML'), 'ok');
  assert.notStrictEqual(niv('Contre-attaque de l’armée à Djibo : 20 terroristes tués', 'BF'), 'ok');
});

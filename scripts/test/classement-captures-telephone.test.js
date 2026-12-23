// Captures téléphone du 22/12/2026 (cache réel de 23 h) : trois actus
// sortaient CRITIQUE dans le Flash info sans être des incidents de sûreté.
// Banc du tri sur ce cache : ces trois-là seulement changent de niveau.
// Chaque cas a sa garde : un vrai incident garde son niveau.
const test = require('node:test');
const assert = require('node:assert');
const { tranche, bac, exposer } = require('./_bac.js');

const { classify } = exposer(
  bac(tranche('const CK_CRIT', '//  FIABILITÉ & ANTI-HALLUCINATION')),
  'classify'
);
const niv = (titre, cy) => classify(titre, { cy }, titre).lvl;

test('une charge verbale entre politiques n\'est pas une attaque', () => {
  assert.ok(['ok', 'mod'].includes(niv('Ousmane Sonko attaque frontalement Diomaye Faye : « Nous avons un président complètement égaré »', 'SN')));
  assert.strictEqual(niv('Des hommes armés attaquent un poste de police à Kidal', 'ML'), 'crit');
});

test('un enfant heurté par un camion qui recule est un accident de la route', () => {
  assert.strictEqual(niv('Marche arrière fatale : Un bébé de 18 mois tué par un camion de Touba Ca Kanam, le chauffeur arrêté', 'SN'), 'high');
  assert.strictEqual(niv('Un commerçant tué par des hommes armés à Touba', 'SN'), 'crit');
});

test('un point de vue (« Vu de Chine : comment… ») n\'est pas un incident', () => {
  assert.strictEqual(niv('Vu de Chine : comment le sauvetage des six otages au Mali confirme la puissance de l’ANP', 'ML'), 'mod');
  assert.strictEqual(niv('Six otages chinois libérés au Mali', 'ML'), 'crit');
});

// Thème d'une actu (audit du 15/12/2026, YORO : « L'intelligence stratégique
// au secours de l'économie camerounaise » rangée en Humanitaire). Le niveau
// n'est pas concerné : seul le thème bouge.
const test = require('node:test');
const assert = require('node:assert');
const { tranche, bac, exposer } = require('./_bac.js');

const { classify } = exposer(bac(tranche('const CK_CRIT', '//  FIABILITÉ & ANTI-HALLUCINATION')), 'classify');
const theme = (titre, corps = '', cat = 'politique') => classify(titre + ' ' + corps, { cy: 'CM', cat }, titre).cat;

test('« au secours de l\'économie » est économique, pas humanitaire', () => {
  assert.strictEqual(theme('L’intelligence stratégique au secours de l’économie camerounaise',
    'À l’approche de 2027, l’alerte du Centre africain de veille et d’intelligence économique (CAVIE) souligne que le Cameroun fait face à une convergence de tensions économiques'), 'economique');
});

test('égalité dans le titre : le corps départage', () => {
  assert.strictEqual(theme('Port : le syndicat dénonce un licenciement', 'Le trafic du port et les exportations de cacao reculent, selon la direction commerciale.'), 'economique');
});

test('une égalité avec la sécurité reste à la sécurité', () => {
  assert.strictEqual(theme('Six mois après son enlèvement, l’opposant toujours introuvable', 'Le président du parti et le gouvernement de transition sont interpellés par l’opposition.'), 'securite');
});

test('le Conseil de sécurité est politique, l’insécurité alimentaire humanitaire', () => {
  assert.strictEqual(theme('Conseil de sécurité : la RDC réclame un cessez-le-feu effectif'), 'politique');
  assert.strictEqual(theme("L'insécurité alimentaire touche 1,8 million de Mozambicains"), 'humanitaire');
});

test('un naufrage de migrants et une grève d’enseignants restent humanitaires', () => {
  assert.strictEqual(theme('Plus de 200 morts après le naufrage d’une embarcation de migrants', 'Les secours ont repêché des corps au large.'), 'humanitaire');
  assert.strictEqual(theme('Enseignement supérieur : la retenue sur salaire des grévistes relance la crise universitaire', 'Les étudiants attendent.'), 'humanitaire');
});

test('« déplacement » et « urgence » seuls ne font pas un thème humanitaire', () => {
  assert.notStrictEqual(theme('Le club se déplace au Bardo avec des atouts solides'), 'humanitaire');
  assert.strictEqual(theme('Électricité : le programme solaire d’urgence de 200 MW attendu en 2028', 'Le déficit de production et le prix du courant inquiètent.'), 'economique');
});

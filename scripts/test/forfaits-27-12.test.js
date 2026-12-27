// Grille du 27/12/2026 : ce que les forfaits affichent est ce que le code applique.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const lire = (p) => fs.readFileSync(path.join(__dirname, '../..', p), 'utf8');
const HTML = lire('web/SentiqS_Web.html');

function contexte(plan) {
  const ctx = { planUtilisateurActuel: () => plan, LANG: 'fr', _toastRapide: () => {},
    _forfaitPayant: (k) => ({ standard: { key: 'standard', prix: 9000 }, pro: { key: 'pro', prix: 39000 }, entreprise: { key: 'entreprise', prix: 250000 } })[k] || null };
  vm.createContext(ctx);
  vm.runInContext(HTML.match(/const FICHIER_RAPPORT = .*;/)[0].replace('const', 'var'), ctx);
  for (const n of ['prixAnnuel', 'moisPayes', 'offrePro', 'formatReserveAuPro', 'refuserFormat', 'finAbonnement']) {
    const i = HTML.indexOf('function ' + n + '(');
    assert.ok(i >= 0, n);
    const uneLigne = HTML.slice(i, HTML.indexOf('\n', i));
    vm.runInContext(uneLigne.trim().endsWith('}') ? uneLigne : HTML.slice(i, HTML.indexOf('\n}', i) + 2), ctx);
  }
  return ctx;
}

test('fichiers de rapport : aucun au Particulier, un PDF à l\'essai, tous au Professionnel', () => {
  for (const f of ['docx', 'word', 'pdf', 'pptx', 'xlsx', 'excel', 'csv']) {
    assert.strictEqual(contexte('standard').refuserFormat(f), true, 'standard ' + f);
    assert.strictEqual(contexte('gratuit').refuserFormat(f), f !== 'pdf', 'gratuit ' + f);
    for (const plan of ['pro', 'entreprise']) assert.strictEqual(contexte(plan).refuserFormat(f), false, plan + ' ' + f);
  }
  for (const f of ['txt', 'image', 'ics']) assert.strictEqual(contexte('standard').refuserFormat(f), false, f);
  assert.match(HTML, /const DL_QUOTA_DEFAUT = \{ gratuit: 1, standard: 0, pro: null, entreprise: null \};/);
});

test('la marque est au Professionnel et à l\'Institution', () => {
  assert.deepStrictEqual(['gratuit', 'standard', 'pro', 'entreprise'].map((p) => contexte(p).offrePro()), [false, false, true, true]);
});

test('paiement annuel : dix mensualités ouvrent douze mois', () => {
  const c = contexte('pro');
  assert.strictEqual(c.moisPayes('pro', 390000), 12);
  assert.strictEqual(c.moisPayes('standard', 90000), 12);
  assert.strictEqual(c.moisPayes('pro', 39000), 1);
  assert.strictEqual(c.moisPayes('entreprise', 2500000), 1);
  assert.strictEqual(c.finAbonnement(null, 'pro', new Date('2026-12-27T12:00:00'), 12), '2027-12-27');
  assert.strictEqual(c.finAbonnement(null, 'pro', new Date('2026-12-27T12:00:00')), '2027-01-27');
});

test('Présentation 1 et Note de risques passent par le contrôle du forfait', () => {
  for (const n of ['genererPresentation1', 'genererNoteRisques']) {
    const i = HTML.indexOf('async function ' + n + '(');
    assert.match(HTML.slice(i, i + 260), /refuserSurMesure/, n);
  }
});

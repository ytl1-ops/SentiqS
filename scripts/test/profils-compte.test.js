// Profil du compte choisi à l'ouverture — 19/12/2026.
//
// YORO : « Fait la distinction entre les utilisateurs (sûreté, financier...),
// à préciser selon le choix d'abonnement à l'ouverture de l'appli », puis
// « Ajoute une vue "autres" qui doit être généraliste ». Le profil ne touche
// ni aux faits, ni aux niveaux, ni aux cotations : il règle la vue du Flux à
// l'ouverture et les fenêtres d'alerte qui s'ouvrent seules.
const test = require('node:test');
const assert = require('node:assert');
const noyau = require('../../web/js/noyau.js');
const P = require('../../web/js/alertes-popup.js');
const { HTML } = require('./_bac');

test('trois profils : Sûreté, Finance, Autres (généraliste)', () => {
  assert.deepStrictEqual(noyau.PROFILS_COMPTE, ['surete', 'finance', 'autres']);
  assert.strictEqual(noyau.profilCompte({ profilUsage: 'finance' }), 'finance');
  assert.strictEqual(noyau.profilCompte({ profilUsage: 'admin' }), null, 'valeur inconnue ignorée');
  assert.strictEqual(noyau.profilCompte(null), null);
  assert.strictEqual(noyau.vueFluxDuProfil('surete'), 'surete');
  assert.strictEqual(noyau.vueFluxDuProfil('finance'), 'finance');
  assert.strictEqual(noyau.vueFluxDuProfil('autres'), 'tous', 'Autres = Flux complet');
  assert.strictEqual(noyau.vueFluxDuProfil(null), 'tous');
});

test('un FLASH s\'ouvre pour tous ; une ALERTE hors finance ne s\'ouvre pas pour Finance', () => {
  const f = noyau.alerteOuvrePourProfil;
  const flashSecu = { level: 'crit', cat: 'securite', title: 'Attaque contre un poste' };
  const alerteSecu = { level: 'high', cat: 'securite', title: 'Embuscade sur un axe' };
  const alerteGreve = { level: 'high', cat: 'securite', title: 'Grève au port, blocage des camions' };
  for (const p of ['surete', 'finance', 'autres', null]) assert.strictEqual(f(flashSecu, p), true, 'FLASH pour ' + p);
  assert.strictEqual(f(alerteSecu, 'surete'), true);
  assert.strictEqual(f(alerteSecu, 'autres'), true);
  assert.strictEqual(f(alerteSecu, null), true, 'sans profil : comme avant');
  assert.strictEqual(f(alerteSecu, 'finance'), false);
  assert.strictEqual(f(alerteGreve, 'finance'), true, 'une grève au port touche la finance');
});

test('les fenêtres : l\'ALERTE écartée rejoint la carte INFOS, rien ne disparaît', () => {
  const articles = [
    { id: 'a', level: 'crit', cat: 'securite', title: 'Attaque A' },
    { id: 'b', level: 'high', cat: 'securite', title: 'Embuscade B' },
    { id: 'c', level: 'high', cat: 'economique', title: 'Dette C' },
  ];
  const base = { estRecent: () => true, faitNiveau: () => true, dejaVu: () => false };
  const sans = P.trier(articles, base);
  assert.deepStrictEqual([sans.flash.length, sans.alerte.length, sans.infos.length], [1, 2, 0], 'sans profil : inchangé');
  const fin = P.trier(articles, Object.assign({ pourProfil: (a) => noyau.alerteOuvrePourProfil(a, 'finance') }, base));
  assert.deepStrictEqual(fin.flash.map(a => a.id), ['a']);
  assert.deepStrictEqual(fin.alerte.map(a => a.id), ['c']);
  assert.deepStrictEqual(fin.infos.map(a => a.id), ['b']);
});

test('la page demande le profil à l\'ouverture et le branche sur les fenêtres et le Flux', () => {
  assert.match(HTML, /setTimeout\(proposerProfilUsage, 2500\)/);
  assert.match(HTML, /pourProfil: \(a\) => alerteOuvrePourProfil\(a, profilUsageActuel\(\)\)/);
  assert.match(HTML, /actuFaitLeNiveau\(a\)\)\n\s*&& alerteOuvrePourProfil\(a, profilUsageActuel\(\)\)/, 'notifications système filtrées pareil');
  assert.match(HTML, /opt_profil_tous:'Autres \(vue généraliste\)'/);
  assert.match(HTML, /function choisirProfilUsage\(p\)[\s\S]{0,600}_majUnProfil\(u\)/, 'le choix suit le compte');
  assert.match(HTML, /_blocProfilAbonnement\(\)/, 'visible et modifiable dans Mon abonnement');
  // Le profil n'est pas un champ commercial : les règles Firestore le laissent écrire.
  const regles = require('fs').readFileSync(require('path').join(__dirname, '../../firebase/firestore.rules'), 'utf8');
  assert.doesNotMatch(regles, /profilUsage/);
});

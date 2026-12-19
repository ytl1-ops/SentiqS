// Retours de YORO du 18/12/2026 sur la version en ligne, depuis son téléphone :
// l'animation d'ouverture ne se voyait plus, et son adresse n'était plus
// reconnue comme administrateur.
const test = require('node:test');
const assert = require('node:assert');
const vm = require('node:vm');
const { tranche } = require('./_bac');

function bacRole() {
  const corps = tranche('  // Rôle administrateur rattrapé', '  const user = _profilVersUtilisateur(row);');
  const stock = {};
  const appels = [];
  const ctx = {
    stock, appels,
    localStorage: { getItem: (k) => (k in stock ? stock[k] : null), setItem: (k, v) => { stock[k] = String(v); } },
    _ls: (fn, fb) => { try { return fn(); } catch (_) { return fb; } },
  };
  vm.createContext(ctx);
  vm.runInContext('this.rattraper = async function (row, authUser, accepte) {\n'
    + 'const client = { from: () => ({ update: (v) => ({ eq: async () => { appels.push(v); return accepte ? { error: null } : { error: { code: "permission-denied" } }; } }) }) };\n'
    + corps + '\nreturn row; };', ctx);
  return ctx;
}

test('une adresse admin vérifiée retrouve son rôle ; les règles Firestore décident', async () => {
  const b = bacRole();
  const row = await b.rattraper({ id: 'u1', role: 'user', status: 'active' }, { id: 'u1', email_verified: true }, true);
  assert.strictEqual(row.role, 'admin');
  assert.strictEqual(b.appels.length, 1);
});

test('un compte ordinaire : un seul essai refusé, jamais retenté sur l\'appareil', async () => {
  const b = bacRole();
  const r1 = await b.rattraper({ id: 'u2', role: 'user', status: 'active' }, { id: 'u2', email_verified: true }, false);
  const r2 = await b.rattraper({ id: 'u2', role: 'user', status: 'active' }, { id: 'u2', email_verified: true }, false);
  assert.strictEqual(r1.role, 'user'); assert.strictEqual(r2.role, 'user');
  assert.strictEqual(b.appels.length, 1);
});

test('adresse non vérifiée ou déjà admin : aucun essai', async () => {
  const b = bacRole();
  await b.rattraper({ id: 'u3', role: 'user', status: 'active' }, { id: 'u3', email_verified: false }, true);
  await b.rattraper({ id: 'u4', role: 'admin', status: 'active' }, { id: 'u4', email_verified: true }, true);
  assert.strictEqual(b.appels.length, 0);
});

test('le code servi ne contient aucune adresse d\'administrateur', () => {
  const corps = tranche('  // Rôle administrateur rattrapé', '  const user = _profilVersUtilisateur(row);');
  assert.doesNotMatch(corps, /@/);
});

test('l\'animation joue aussi quand la session du jour se rouvre d\'office', () => {
  const f = tranche('async function checkAuth()', 'afficherEcranConnexion();\n  // Lien Firebase');
  // Depuis le 19/12/2026, sauf ouverture par une alerte (droit à l'actu).
  assert.match(f, /if \(!_retourLien && !_ouvertureDepuisAlerte\(\)\) afficherIntroVideo\(true\);\s*const ok = await _ouvrirSessionDepuisCompte/);
  const a = tranche('function afficherIntroVideo(pleinEcran)', 'function afficherEcranConnexion()');
  assert.match(a, /document\.body\.appendChild\(ov\)/);
  assert.match(a, /classList\.contains\('hidden'\)\) return/);
  assert.match(tranche('.intro-video-overlay{position:absolute', '\n.intro-video-overlay{background'), /intro-plein-ecran\{position:fixed/);
});

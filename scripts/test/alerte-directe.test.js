// Alerte touchée → l'actu, sans repasser par la connexion — 19/12/2026.
//
// YORO : « Configure de telle sorte que les actu en pop-up renvoient
// directement sur l'actu dont elles traitent sans renvoyer à chaque fois à la
// page de connexion. Même les pop-up sur écran de verrouillage. Mémorise mon
// mail de connexion selon les usages de sécurité. »
//
// Cause : la reconnexion était quotidienne. La première ouverture du jour,
// par une notification comprise, tombait sur la connexion.
const test = require('node:test');
const assert = require('node:assert');
const vm = require('node:vm');
const { tranche } = require('./_bac');
const domaine = require('../../web/js/domaine-canonique.js');

const JOUR = 24 * 3600 * 1000;

function bacSession(loginAt) {
  const stock = {};
  if (loginAt) stock.sentinel_auth_v1 = JSON.stringify({ email: 'a@b.ci', loginAt });
  const ctx = {
    STORE_KEY: 'sentinel_auth_v1',
    localStorage: { getItem: (k) => (k in stock ? stock[k] : null), setItem: (k, v) => { stock[k] = String(v); } },
    _ls: (fn, fb) => { try { return fn(); } catch (_) { return fb; } },
  };
  vm.createContext(ctx);
  vm.runInContext(tranche('const SESSION_INACTIVITE_MAX_MS', '\n// applyRoleMenus(role)'), ctx);
  return ctx;
}

test('une session ouverte hier reste ouverte ce matin (plus de reconnexion quotidienne)', () => {
  const maintenant = Date.parse('2026-12-20T07:00:00Z');
  const b = bacSession(new Date(maintenant - 14 * 3600 * 1000).toISOString());
  assert.strictEqual(b._sessionLocaleValide(new Date(maintenant - 3 * JOUR).toISOString(), maintenant), true);
});

test('30 jours sans ouverture, ou 90 jours depuis la dernière vraie connexion : connexion redemandée', () => {
  const maintenant = Date.parse('2026-12-20T07:00:00Z');
  assert.strictEqual(bacSession(new Date(maintenant - 31 * JOUR).toISOString())._sessionLocaleValide(null, maintenant), false);
  const recente = bacSession(new Date(maintenant - JOUR).toISOString());
  assert.strictEqual(recente._sessionLocaleValide(new Date(maintenant - 91 * JOUR).toISOString(), maintenant), false);
  assert.strictEqual(recente._sessionLocaleValide(new Date(maintenant - 89 * JOUR).toISOString(), maintenant), true);
  assert.strictEqual(bacSession(null)._sessionLocaleValide(null, maintenant), false);
  // Trace datée du futur (horloge reculée à la main) : refusée.
  assert.strictEqual(bacSession(new Date(maintenant + 2 * JOUR).toISOString())._sessionLocaleValide(null, maintenant), false);
});

test('checkAuth garde la session selon cette règle, et sans animation quand on vient d\'une alerte', () => {
  const f = tranche('async function checkAuth()', 'afficherEcranConnexion();\n  // Lien Firebase');
  assert.match(f, /_sessionLocaleValide\(session\.user\.last_sign_in_at\)/);
  assert.doesNotMatch(f, /_sessionLocaleDuJour/);
  assert.match(f, /!_ouvertureDepuisAlerte\(\)\) afficherIntroVideo\(true\)/);
  // Le lanceur précoce de l'animation s'écarte aussi devant ?actu= / ?vue=.
  const precoce = tranche('if (location.hash || window.SENTIQ_HORS_LIGNE', 'SentiqIntro.lancer({ overlay: ov');
  assert.match(precoce, /\(actu\|vue\)=/);
  // Sans session valide non plus : la connexion directement.
  assert.match(tranche('function afficherEcranConnexion()', 'showLoginForm();'), /if \(!_ouvertureDepuisAlerte\(\)\) afficherIntroVideo\(\)/);
});

function bacLien(search, ALL) {
  const appels = [];
  const minuteurs = [];
  const ctx = {
    location: { search, pathname: '/SentiqS_Web.html', hash: '' },
    history: { replaceState: (a, b, url) => appels.push(['adresse', url]) },
    URLSearchParams, ALL, LANG: 'fr', appels,
    document: { querySelector: () => null },
    switchView: (v) => appels.push(['vue', v]),
    showDet: (id) => appels.push(['actu', id]),
    _toastRapide: (t) => appels.push(['message', t]),
    setTimeout: (fn, ms) => { minuteurs.push([fn, ms]); return minuteurs.length; },
    clearTimeout: () => {},
    minuteurs,
  };
  vm.createContext(ctx);
  vm.runInContext(tranche('let _lienNotifTraite = false;', '\n// Suite d\'un fait'), ctx);
  return ctx;
}

test('notification touchée, appli fermée : l\'actu s\'ouvre dès qu\'elle est chargée', () => {
  const b = bacLien('?actu=x1', []);
  assert.strictEqual(b._ouvertureDepuisAlerte(), true);
  b._ouvrirLienNotification();
  assert.deepStrictEqual(b.appels, []);
  b.ALL = [{ id: 'x1' }];
  vm.runInContext('ALL = this.ALL', b);
  b._ouvrirLienNotification();
  assert.deepStrictEqual(b.appels.filter((a) => a[0] === 'actu'), [['actu', 'x1']]);
});

test('actu qui n\'arrive jamais : le Flux s\'ouvre au bout de 30 s, avec un mot', () => {
  const b = bacLien('?actu=disparue', [{ id: 'autre' }]);
  b._ouvrirLienNotification();
  assert.strictEqual(b.minuteurs.length, 1);
  assert.strictEqual(b.minuteurs[0][1], 30000);
  b.minuteurs[0][0]();
  assert.deepStrictEqual(b.appels.filter((a) => a[0] === 'vue'), [['vue', 'flux']]);
  assert.strictEqual(b.appels.filter((a) => a[0] === 'actu').length, 0);
  assert.strictEqual(b.appels.filter((a) => a[0] === 'message').length, 1);
});

function bacAdresse(stockInitial) {
  const stock = Object.assign({}, stockInitial || {});
  const champ = { value: '', focus() {} };
  const lien = { style: { display: 'none' } };
  const ctx = {
    stock, champ, lien,
    localStorage: {
      getItem: (k) => (k in stock ? stock[k] : null),
      setItem: (k, v) => { stock[k] = String(v); },
      removeItem: (k) => { delete stock[k]; },
    },
    _ls: (fn, fb) => { try { return fn(); } catch (_) { return fb; } },
    document: { getElementById: (id) => (id === 'loginEmail' ? champ : id === 'loginOublierAdresse' ? lien : null) },
  };
  vm.createContext(ctx);
  vm.runInContext(tranche('const ADRESSE_CONNEXION_KEY', '\n// _sessionLocaleValide(derniereAuth'), ctx);
  return ctx;
}

test('l\'adresse de connexion est retenue, jamais un mot de passe, et s\'oublie à la demande', () => {
  const b = bacAdresse();
  b.memoriserAdresseConnexion('  YORO@Exemple.CI ');
  assert.deepStrictEqual(Object.keys(b.stock), ['sentiq_adresse_connexion']);
  assert.strictEqual(b.stock.sentiq_adresse_connexion, 'yoro@exemple.ci');
  b.majAdresseMemorisee();
  assert.strictEqual(b.champ.value, 'yoro@exemple.ci');
  assert.strictEqual(b.lien.style.display, '');
  b.oublierAdresseConnexion();
  assert.strictEqual(b.champ.value, '');
  assert.strictEqual('sentiq_adresse_connexion' in b.stock, false);
  assert.strictEqual(b.lien.style.display, 'none');
  // Ni le compte du job de collecte, ni une saisie qui n'est pas une adresse.
  b.memoriserAdresseConnexion('collecteur@sentinel.interne');
  b.memoriserAdresseConnexion('pas une adresse');
  assert.strictEqual('sentiq_adresse_connexion' in b.stock, false);
});

test('connexion réussie, déconnexion et suppression du compte gèrent l\'adresse retenue', () => {
  assert.match(tranche('function finaliserConnexion(user)', 'saveSession('), /memoriserAdresseConnexion\(user\.email\)/);
  // Le lien d'alerte est tenté dès l'ouverture de session, pas seulement au
  // premier chargement d'actus (sinon le repli ne partait jamais).
  assert.match(tranche('function finaliserConnexion(user)', '// Rappel discret'), /_ouvrirLienNotification\(\)/);
  assert.match(tranche('async function doLogout()', 'showLoginForm();\n}'), /loginEmail'\)\.value=adresseConnexionMemorisee\(\)/);
  assert.match(tranche('function showLoginForm(){', '}\n'), /majAdresseMemorisee\(\)/);
  assert.match(tranche("['sentinel_marque_perso', STORE_KEY", '\n'), /ADRESSE_CONNEXION_KEY/);
});

test('l\'offre de notifications ne suit pas le renvoi d\'adresse : l\'autorisation vaut par adresse', () => {
  assert.strictEqual(domaine.cleTransferable('sentinel_notif_offre_ts'), false);
  assert.strictEqual(domaine.cleTransferable('sentinel_aff_images'), true);
});

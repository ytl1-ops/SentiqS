'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

// 24/12/2026 : les saisies suivent l'adresse e-mail du compte.
const HTML = fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');
const debut = HTML.indexOf("const PERSO_CACHE = 'sentiq_perso'");
const code = HTML.slice(debut, HTML.indexOf('// À la déconnexion, les saisies', debut));
const CLES = ['MARQUE_PERSO_KEY', 'WHATSAPP_CONTACTS_KEY', 'TELEGRAM_GROUPES_KEY', 'EMAIL_GROUPES_KEY', 'RAPPEL_WA_KEY', 'NOTE_SUJETS_PERSO_CLE', 'NOTE_IDENTITE_CLE', 'MENTION_DIFFUSION_CLE'];

function appareil() {
  const m = {};
  const localStorage = { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } };
  let compte = {}, email = '';
  const f = new Function('localStorage', '_ls', 'getSession', '_reglageCompte', '_majReglageCompte', ...CLES,
    code + '\nreturn { restaurer: restaurerReglagesPerso, modifie: _persoModifie };')(
    localStorage, (fn, fb) => { try { return fn(); } catch (e) { return fb; } }, () => ({ email }),
    (k) => compte[k], (k, v) => { compte[k] = v; }, ...CLES);
  return { m, connecter(u) { email = u.email; compte = u; f.restaurer(u); }, saisir(k, v) { m[k] = v; f.modifie(k); } };
}

test('une saisie existante est reprise par le compte, puis retrouvée sur un autre appareil', () => {
  const a = appareil(); a.m.MARQUE_PERSO_KEY = '{"marque":"ABC"}';
  const u = { email: 'a@x.ci' }; a.connecter(u);
  assert.strictEqual(u.reglagesPerso.MARQUE_PERSO_KEY, '{"marque":"ABC"}');
  a.saisir('EMAIL_GROUPES_KEY', '[1]');
  const b = appareil(); b.connecter(Object.assign({}, u));
  assert.strictEqual(b.m.MARQUE_PERSO_KEY, '{"marque":"ABC"}');
  assert.strictEqual(b.m.EMAIL_GROUPES_KEY, '[1]');
});

test('un autre compte sur le même appareil ne voit pas les saisies du précédent', () => {
  const a = appareil();
  a.connecter({ email: 'a@x.ci' }); a.saisir('WHATSAPP_CONTACTS_KEY', '[{"nom":"DG"}]');
  const v = { email: 'b@x.ci' }; a.connecter(v);
  assert.strictEqual(a.m.WHATSAPP_CONTACTS_KEY, undefined);
  assert.strictEqual(v.reglagesPerso, undefined);
  a.connecter({ email: 'a@x.ci' });
  assert.strictEqual(a.m.WHATSAPP_CONTACTS_KEY, '[{"nom":"DG"}]');
});

test('aucun numéro personnel par défaut, et des saisies anonymes restent à la dernière adresse', () => {
  assert.ok(HTML.includes("actif: false, numero: ''"));
  assert.ok(!/numero: '\d{8,}'/.test(HTML));
  assert.ok(HTML.includes('effacerReglagesPersoAffiches();\n  clearSession();'));
  assert.ok(HTML.includes('restaurerReglagesPerso(user, adressePrecedente);'));
});

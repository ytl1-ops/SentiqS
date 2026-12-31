// Attaque simulée — 31/12/2026 (vidéo « 5 documents » : « testé par une
// attaque simulée »). Un compte malveillant écrit dans son propre profil des
// valeurs faites pour s'exécuter dans l'écran de l'administrateur.
const test = require('node:test');
const assert = require('node:assert');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const { HTML, tranche } = require('./_bac');
const { orphelinsAPurger, PAR_COMPTE } = require('../purge-donnees');

const PIEGE = 'x\');alert(1);//"><img src=x onerror=alert(2)>';
const REGLES = fs.readFileSync(path.join(__dirname, '..', '..', 'firebase', 'firestore.rules'), 'utf8');

function bac() {
  const corps = { innerHTML: '' };
  const ctx = {
    document: { getElementById: () => corps },
    getUsers: () => [], estAdmin: () => false, _maskEmail: (e) => e,
  };
  vm.createContext(ctx);
  vm.runInContext(tranche('function _profilVersUtilisateur(', '\n// _utilisateurVersProfil'), ctx);
  vm.runInContext(tranche('function escHtml(', '\n// ── Anti-404'), ctx);
  vm.runInContext(tranche('function renderUsersTable()', '\nfunction renderPendingTable()'), ctx);
  return { ctx, corps };
}

test('un profil ne peut pas se donner une autre adresse, un autre rôle ni un autre statut', () => {
  const u = bac().ctx._profilVersUtilisateur({ id: 'u1', email: 'vrai@x.ci', role: 'user', status: 'suspended',
    data: { email: 'patron@x.ci', role: 'admin', status: 'active', id: 'u2', name: 'N' } });
  assert.deepStrictEqual({ ...u }, { email: 'vrai@x.ci', role: 'user', status: 'suspended', id: 'u1', name: 'N' });
});

test('une adresse piégée reste du texte dans la table des utilisateurs', () => {
  const { ctx, corps } = bac();
  ctx.getUsers = () => [{ email: PIEGE, name: PIEGE, role: 'user', status: 'active' }];
  ctx.renderUsersTable();
  assert.ok(!corps.innerHTML.includes('<img'), 'aucune balise injectée');
  for (const [, code] of corps.innerHTML.matchAll(/\son\w+="([^"]*)"/g)) assert.ok(!code.includes('alert'), code);
  assert.match(corps.innerHTML, /onclick="deleteUser\(this\.dataset\.mail\)"/);
});

test('un nom piégé reste du texte dans le journal des connexions', async () => {
  const { ctx, corps } = bac();
  ctx.fetchConnexionsRecentes = async () => [{ email: 'a@x.ci', name: PIEGE, role: PIEGE, platform: PIEGE, created_at: '2026-12-31T06:00:00Z' }];
  vm.runInContext(tranche('async function renderConnexionsServeur()', '\n// ── TARIFICATION'), ctx);
  await ctx.renderConnexionsServeur();
  assert.match(corps.innerHTML, /pm-users-table/);
  assert.ok(!corps.innerHTML.includes('<img'), 'aucune balise injectée');
});

test('aucun bouton ne colle une adresse de compte dans du code', () => {
  assert.doesNotMatch(HTML, /on(click|change)="\w+\(\\''\s*\+\s*\w+\.(email|name)/);
});

test('les règles tiennent l\'adresse du profil à celle du compte', () => {
  assert.match(REGLES, /request\.resource\.data\.email\.lower\(\) == adresseCompte\(\)/);
  assert.match(REGLES, /request\.resource\.data\.get\('email', null\) == resource\.data\.get\('email', null\)/);
});

test('la purge efface ce qu\'un compte supprimé a laissé, et rien si aucun compte n\'est lu', () => {
  const docs = [{ id: 'vivant' }, { id: 'parti' }, { id: '_canaux' }];
  assert.deepStrictEqual(orphelinsAPurger(docs, [{ id: 'vivant' }]).map((d) => d.id), ['parti']);
  assert.deepStrictEqual(orphelinsAPurger(docs, []), []);
  for (const c of ['bulletins_programmes', 'smtp_comptes', 'whatsapp_comptes']) assert.ok(PAR_COMPTE.includes(c), c);
});

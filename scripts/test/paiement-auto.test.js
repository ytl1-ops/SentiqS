// Accès automatique après paiement : faux Paystack, faux Firestore, vraies
// signatures. Aucun appel réseau, aucun argent.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const C = require('../../web/js/paiement-auto.js');

const RACINE = path.join(__dirname, '..', '..');
const PAGE = fs.readFileSync(path.join(RACINE, 'web', 'SentiqS_Web.html'), 'utf8');
const T0 = Date.parse('2026-12-24T12:00:00Z');
const rsa = () => crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const google = rsa(), compte = rsa();
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jeton(extra = {}, cle = google.privateKey) {
  const s = T0 / 1000;
  const corps = b64({ alg: 'RS256', kid: 'k1' }) + '.' + b64({ aud: 'projet', iss: 'https://securetoken.google.com/projet', sub: 'u1', email: 'client@exemple.test', email_verified: true, iat: s - 10, exp: s + 3600, ...extra });
  return corps + '.' + crypto.sign('RSA-SHA256', Buffer.from(corps), cle).toString('base64url');
}
const env = (extra = {}) => ({ PROJET: 'projet', SITE: 'https://site.test', ORIGINES: 'https://site.test',
  PAYSTACK_SECRET_KEY: 'sk_live_x', PAYSTACK_WEBHOOK_SECRET: 'whsec_y',
  FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'sa@projet', private_key: compte.privateKey.export({ type: 'pkcs8', format: 'pem' }) }), ...extra });

function monde({ tx = {}, profil = { plan: 'gratuit' }, statut = 'active' } = {}) {
  const docs = new Map([['profiles/u1', { updateTime: 't1', fields: { email: { stringValue: 'client@exemple.test' }, status: { stringValue: statut },
    data: { mapValue: { fields: Object.fromEntries(Object.entries(profil).map(([k, v]) => [k, { stringValue: v }])) } } } }]]);
  const envois = [];
  const rep = (j, status = 200) => new Response(JSON.stringify(j), { status });
  const fetchFn = async (url, o = {}) => {
    if (url.includes('/jwk/')) return rep({ keys: [{ ...google.publicKey.export({ format: 'jwk' }), kid: 'k1' }] });
    if (url.includes('oauth2')) return rep({ access_token: 'a' });
    if (url.endsWith('/transaction/initialize')) { envois.push(JSON.parse(o.body)); return rep({ status: true, data: { authorization_url: 'https://checkout.paystack.com/abc' } }); }
    if (url.includes('/transaction/verify/')) return rep({ status: true, data: { status: 'success', currency: 'XOF', amount: 3900000, domain: 'live',
      reference: url.split('/').pop(), metadata: { uid: 'u1', forfait: 'pro' }, ...tx } });
    if (url.endsWith(':commit')) {
      const { writes } = JSON.parse(o.body);
      const nom = (w) => w.update.name.split('/documents/')[1];
      if (writes.some((w) => w.currentDocument.exists === false && docs.has(nom(w)))) return rep({}, 409);
      for (const w of writes) {
        if (!w.updateMask) { docs.set(nom(w), { fields: w.update.fields }); continue; }
        Object.assign(docs.get(nom(w)).fields.data.mapValue.fields, w.update.fields.data.mapValue.fields);
      }
      return rep({});
    }
    const d = docs.get(url.split('/documents/')[1]);
    return d ? rep(d) : rep({}, 404);
  };
  const data = () => Object.fromEntries(Object.entries(docs.get('profiles/u1').fields.data.mapValue.fields).map(([k, v]) => [k, v.stringValue]));
  return { fetchFn, docs, data, envois };
}
const REF = 'sq-11111111-2222-3333-4444-555555555555';
const serveur = () => import('../../serveur/paiement/worker.mjs');
const appel = (chemin, corps, entetes = {}) => new Request('https://paiement.test' + chemin, { method: 'POST', headers: entetes, body: typeof corps === 'string' ? corps : JSON.stringify(corps) });
const signe = (corps, secret = 'whsec_y', t = T0 / 1000) => ({ 'paystack-signature': `t=${t},v1=k1:` + crypto.createHmac('sha512', secret).update(t + '.' + corps).digest('hex') });
const EVT = JSON.stringify({ event: 'charge.success', data: { reference: REF } });

test('les tarifs du serveur sont ceux de la page', async () => {
  const { TARIFS } = await import('../../serveur/paiement/coeur.mjs');
  for (const [cle, t] of Object.entries(TARIFS)) assert.match(PAGE, new RegExp(`\\{key:'${cle}',\\s*nom:'${t.nom}',\\s+prix:${t.prix},`));
});

test('payer : le montant vient du serveur, le client doit être connecté', async () => {
  const { traiter } = await serveur(); const m = monde();
  const ok = await traiter(appel('/payer', { forfait: 'pro', prix: 1 }, { authorization: 'Bearer ' + jeton() }), env(), m.fetchFn, T0);
  assert.strictEqual(ok.status, 200);
  assert.strictEqual(m.envois[0].amount, 3900000);
  assert.strictEqual(m.envois[0].currency, 'XOF');
  for (const j of ['', jeton({ exp: 1 }), jeton({ aud: 'autre' }), jeton({ email_verified: false }), jeton({}, compte.privateKey)]) {
    assert.strictEqual((await traiter(appel('/payer', { forfait: 'pro' }, { authorization: 'Bearer ' + j }), env(), m.fetchFn, T0)).status, 401);
  }
});

test("appel de Paystack signé : un mois ouvert, une seule fois", async () => {
  const { traiter } = await serveur(); const m = monde();
  for (let i = 0; i < 2; i++) assert.strictEqual((await traiter(appel('/webhook', EVT, signe(EVT)), env(), m.fetchFn, T0)).status, 200);
  assert.strictEqual(m.data().plan, 'pro');
  assert.strictEqual(m.data().accesJusquau, '2027-01-24');
  assert.strictEqual(m.docs.get('paiements_declares/' + REF).fields.statut.stringValue, 'confirme');
});

test('un appel mal signé ou périmé ne change rien', async () => {
  const { traiter } = await serveur(); const m = monde();
  for (const h of [{}, signe(EVT, 'faux'), signe(EVT, 'whsec_y', 1), { 'x-paystack-signature': 'aa' }]) {
    assert.strictEqual((await traiter(appel('/webhook', EVT, h), env(), m.fetchFn, T0)).status, 401);
  }
  assert.strictEqual(m.data().plan, 'gratuit');
});

test("montant, devise ou mode qui ne collent pas : pas d'accès, déclaration à vérifier", async () => {
  const { confirmer } = await import('../../serveur/paiement/coeur.mjs');
  for (const tx of [{ amount: 900000 }, { currency: 'NGN' }, { domain: 'test' }]) {
    const m = monde({ tx });
    assert.strictEqual((await confirmer({ reference: REF, env: env(), fetchFn: m.fetchFn, maintenant: T0 })).etat, 'a_verifier');
    assert.strictEqual(m.data().plan, 'gratuit');
  }
  for (const tx of [{ status: 'failed' }, { status: 'pending' }]) {
    const m = monde({ tx });
    await confirmer({ reference: REF, env: env(), fetchFn: m.fetchFn, maintenant: T0 });
    assert.strictEqual(m.data().plan, 'gratuit');
    assert.ok(!m.docs.has('paiements_declares/' + REF));
  }
});

test("en essai, un faux paiement n'ouvre rien à un inconnu", async () => {
  const { traiter } = await serveur(); const m = monde({ tx: { domain: 'test' } });
  const essai = env({ PAYSTACK_SECRET_KEY: 'sk_test_x', EMAILS_ESSAI: 'admin@exemple.test' });
  assert.strictEqual((await traiter(appel('/payer', { forfait: 'pro' }, { authorization: 'Bearer ' + jeton() }), essai, m.fetchFn, T0)).status, 403);
  await traiter(appel('/webhook', EVT, signe(EVT)), essai, m.fetchFn, T0);
  assert.strictEqual(m.data().plan, 'gratuit');
});

test("on ne vérifie que son propre paiement", async () => {
  const { traiter } = await serveur(); const m = monde();
  const r = await traiter(appel('/verifier', { reference: REF }, { authorization: 'Bearer ' + jeton({ sub: 'intrus' }) }), env(), m.fetchFn, T0);
  assert.deepStrictEqual(await r.json(), { etat: 'inconnu' });
  assert.strictEqual(m.data().plan, 'gratuit');
});

test("la page : bouton absent tant que rien n'est configuré, et jamais d'écriture du forfait", () => {
  assert.strictEqual(C.visible(C.CONFIG, false), false);
  assert.strictEqual(C.visible({ url: 'https://p.test', essai: true }, false), false);
  assert.strictEqual(C.visible({ url: 'https://p.test', essai: false }, false), true);
  assert.strictEqual(C.referenceRetour('?trxref=' + REF + '&reference=' + REF), REF);
  assert.strictEqual(C.referenceRetour('?reference=<script>'), '');
  if (C.CONFIG.url) assert.ok(PAGE.match(/connect-src ([^;]*)/)[1].includes(C.CONFIG.url));
});

test("à l'année : dix mois payés, douze ouverts, et jamais pour un montant qui ne colle pas", async () => {
  const { traiter } = await serveur(); const m = monde({ tx: { amount: 39000000, metadata: { uid: 'u1', forfait: 'pro', periode: 'an' } } });
  const r = await traiter(appel('/payer', { forfait: 'pro', periode: 'an' }, { authorization: 'Bearer ' + jeton() }), env(), m.fetchFn, T0);
  assert.strictEqual(r.status, 200);
  assert.strictEqual(m.envois[0].amount, 39000000);
  assert.strictEqual(m.envois[0].metadata.periode, 'an');
  await traiter(appel('/webhook', EVT, signe(EVT)), env(), m.fetchFn, T0);
  assert.strictEqual(m.data().accesJusquau, '2027-12-24');
  assert.strictEqual((await traiter(appel('/payer', { forfait: 'entreprise', periode: 'an' }, { authorization: 'Bearer ' + jeton() }), env(), m.fetchFn, T0)).status, 400);
  const faux = monde({ tx: { metadata: { uid: 'u1', forfait: 'pro', periode: 'an' } } });
  await traiter(appel('/webhook', EVT, signe(EVT)), env(), faux.fetchFn, T0);
  assert.strictEqual(faux.data().plan, 'gratuit');
});

test("le prix à l'année du serveur est celui de la page", async () => {
  const { montant } = await import('../../serveur/paiement/coeur.mjs');
  assert.ok(PAGE.includes("p.key === 'standard' || p.key === 'pro') ? p.prix * 10 : null"));
  assert.strictEqual(montant('standard', 'an'), 90000);
  assert.strictEqual(montant('entreprise', 'an'), null);
});

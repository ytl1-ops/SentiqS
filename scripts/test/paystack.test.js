const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const charger = () => import('../../paiement/worker.mjs');
const page = fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');

test('même date de fin que la page', async () => {
  const { finAbonnement } = await charger();
  const src = page.slice(page.indexOf('function finAbonnement('));
  const fin = new Function(src.slice(0, src.indexOf('\n}') + 2) + '; return finAbonnement;')();
  for (const [u, d, m] of [[null, '2027-01-31', 1], [{ plan: 'pro', accesJusquau: '2027-03-15' }, '2027-02-01', 12], [{ plan: 'standard', accesJusquau: '2027-03-15' }, '2027-02-01', 1]]) {
    assert.strictEqual(finAbonnement(u, 'pro', new Date(d + 'T12:00:00'), m), fin(u, 'pro', new Date(d + 'T12:00:00'), m));
  }
});

const env = { PAYSTACK_SECRET_KEY: 'secret_de_test', FIREBASE_SERVICE_ACCOUNT: '' };
const appel = (data, secret = env.PAYSTACK_SECRET_KEY) => {
  const corps = JSON.stringify({ event: 'charge.success', data });
  return new Request('https://x', { method: 'POST', body: corps, headers: { 'x-paystack-signature': crypto.createHmac('sha512', secret).update(corps).digest('hex') } });
};
const jamais = () => { throw new Error('aucune écriture attendue'); };
const bon = { status: 'success', domain: 'live', currency: 'XOF', amount: 900000, reference: 'r1', customer: { email: 'a@b.ci' } };

test('refuse fausse signature, test, autre devise, montant hors grille', async () => {
  const { traiter } = await charger();
  assert.strictEqual((await traiter(appel(bon, 'autre'), env, jamais)).status, 401);
  for (const d of [{ domain: 'test' }, { currency: 'NGN' }, { amount: 100 }]) {
    assert.strictEqual(await (await traiter(appel({ ...bon, ...d }), env, jamais)).text(), 'ignoré');
  }
});

test('paiement valide : forfait posé sur le bon compte, référence unique', async () => {
  const { traiter } = await charger();
  const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
  let ecrit;
  const f = async (url, o) => {
    if (url.includes('oauth2')) return Response.json({ access_token: 't' });
    if (url.endsWith(':runQuery')) return Response.json([{ document: { name: 'p/profiles/u1', updateTime: 'T', fields: { data: { mapValue: { fields: {} } } } } }]);
    ecrit = JSON.parse(o.body).writes;
    return Response.json({});
  };
  const r = await traiter(appel(bon), { ...env, FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ project_id: 'p', client_email: 'x@y', private_key: privateKey }) }, f);
  assert.match(await r.text(), /^activé/);
  assert.strictEqual(ecrit[0].currentDocument.exists, false);
  assert.strictEqual(ecrit[1].update.fields.data.mapValue.fields.plan.stringValue, 'standard');
});

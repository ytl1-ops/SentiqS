// Le quota Hosting du plan gratuit a été atteint le 06/12/2026 : le job
// firebase doit borner les versions conservées AVANT de déployer.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { bornerVersions, VERSIONS_GARDEES } = require('../borner-versions-hosting');
const ecr = require('../lib/cache-firestore-ecriture');

test('le workflow borne les versions avant de déployer Hosting', () => {
  const wf = fs.readFileSync(path.join(__dirname, '..', '..', '.github', 'workflows', 'gh-pages-deploy.yml'), 'utf8');
  const i = wf.indexOf('node scripts/borner-versions-hosting.js');
  const j = wf.indexOf('firebase-tools@');
  assert.ok(i > 0, 'étape absente');
  assert.ok(i < j, 'le bornage doit précéder le déploiement');
});

test('bornerVersions envoie maxVersions au site de la page', async () => {
  const appels = [];
  const orig = ecr.jetonAcces;
  ecr.jetonAcces = async () => 'JETON';
  try {
    const n = await bornerVersions({}, 'sentiqs-235ce', VERSIONS_GARDEES, async (url, o) => {
      appels.push({ url, o });
      return { ok: true, status: 200, json: async () => ({ maxVersions: '10' }) };
    });
    assert.strictEqual(n, 10);
  } finally { ecr.jetonAcces = orig; }
  assert.strictEqual(appels.length, 1);
  assert.match(appels[0].url, /\/projects\/sentiqs-235ce\/sites\/sentiqs-235ce\/config\?updateMask=maxVersions$/);
  assert.strictEqual(appels[0].o.method, 'PATCH');
  assert.deepStrictEqual(JSON.parse(appels[0].o.body), { maxVersions: '10' });
  assert.strictEqual(appels[0].o.headers.authorization, 'Bearer JETON');
});

test('un refus de l\'API est remonté, pas avalé', async () => {
  const orig = ecr.jetonAcces;
  ecr.jetonAcces = async () => 'J';
  try {
    await assert.rejects(bornerVersions({}, 'p', 10, async () => ({ ok: false, status: 403, json: async () => ({ error: { message: 'refus' } }) })), /HTTP 403 : refus/);
  } finally { ecr.jetonAcces = orig; }
});

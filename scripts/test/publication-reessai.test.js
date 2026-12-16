// Publication du cache : une coupure réseau passagère est rejouée (audit du
// 12/12/2026 : passages n° 2100 et 2108 en « fetch failed », cache non publié).
const test = require('node:test');
const assert = require('node:assert');
const { fetchAvecReessai } = require('../lib/cache-firestore-ecriture.js');

test('une coupure réseau puis un succès : la requête passe', async () => {
  let n = 0;
  const f = async () => { n++; if (n === 1) throw new TypeError('fetch failed'); return { ok: true, status: 200 }; };
  const r = await fetchAvecReessai(f, 'https://x', {}, [0, 0]);
  assert.strictEqual(r.status, 200);
  assert.strictEqual(n, 2);
});

test('une réponse 503 est rejouée, un refus 403 ne l\'est pas', async () => {
  let n = 0;
  const f503 = async () => { n++; return { ok: n > 1, status: n > 1 ? 200 : 503 }; };
  assert.strictEqual((await fetchAvecReessai(f503, 'u', {}, [0, 0])).status, 200);
  let m = 0;
  const f403 = async () => { m++; return { ok: false, status: 403 }; };
  assert.strictEqual((await fetchAvecReessai(f403, 'u', {}, [0, 0])).status, 403);
  assert.strictEqual(m, 1);
});

test('après trois coupures, l\'erreur remonte', async () => {
  let n = 0;
  const f = async () => { n++; throw new TypeError('fetch failed'); };
  await assert.rejects(fetchAvecReessai(f, 'u', {}, [0, 0]), /fetch failed/);
  assert.strictEqual(n, 3);
});

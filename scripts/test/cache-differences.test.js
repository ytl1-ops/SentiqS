// Différences du cache partagé (23/12/2026) : un appareil qui a une copie ne
// télécharge que ce qui a changé, et retombe sur la lecture complète au doute.
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const commun = require('../../web/js/cache-firestore.js');
const ecr = require('../lib/cache-firestore-ecriture.js');
const { copieCache } = require('../lib/copie-cache.js');

const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
const compte = { client_email: 'x@y', private_key: privateKey, project_id: 'p' };
const cfg = { projectId: 'p', apiKey: 'k' };

// Faux Firestore : garde les documents, compte les lectures.
function faux() {
  const docs = new Map(), lus = [];
  const fetchFn = async (url, init) => {
    const u = new URL(url);
    if (u.host === 'oauth2.googleapis.com') return { ok: true, status: 200, json: async () => ({ access_token: 'j' }) };
    const id = decodeURIComponent(u.pathname.split('/collecte_partagee/')[1]);
    if (init && init.method === 'PATCH') { docs.set(id, JSON.parse(init.body)); return { ok: true, status: 200, json: async () => ({}) }; }
    lus.push(id);
    const d = docs.get(id);
    return d ? { ok: true, status: 200, json: async () => d } : { ok: false, status: 404, json: async () => null };
  };
  return { docs, lus, fetchFn };
}
function memoire() { const m = {}; return { m, getItem: async (k) => (k in m ? m[k] : null), setItem: async (k, v) => { m[k] = String(v); } }; }

const art = (i, extra) => Object.assign({ id: 'a' + i, title: 'Titre ' + i + ' ' + crypto.createHash('sha256').update('t' + i).digest('hex'),
  pubDate: Date.now() - 3600000, time: 'il y a 1 h', _conf: { total: 60, srcScore: 30, fraicheurScore: 30, corroScore: 0, statut: 'non_verifie' } }, extra || {});
const liste = (n) => Array.from({ length: n }, (_, i) => art(i));
const sansTemps = (l) => l.map((a) => [a.id, a.title, a.tr || null]).sort((x, y) => x[0].localeCompare(y[0]));

async function publier(f, articles) {
  const precedent = await ecr.lireCache(compte, f.fetchFn);
  return ecr.ecrireCache(compte, articles, f.fetchFn, { precedent });
}

test('une copie à jour d\'une ou plusieurs publications ne lit que les différences', async () => {
  const f = faux(), st = memoire();
  const v1 = liste(300);
  await publier(f, v1);
  assert.strictEqual((await commun.lire(cfg, { fetchFn: f.fetchFn, stockage: st })).mode, 'complet');
  const v2 = v1.slice(2).concat(art(900));
  v2[0] = Object.assign({}, v2[0], { tr: { en: { t: 'Title' } } });
  await publier(f, v2);
  const v3 = v2.concat(art(901));
  await publier(f, v3);
  f.lus.length = 0;
  const r = await commun.lire(cfg, { fetchFn: f.fetchFn, stockage: st });
  assert.strictEqual(r.mode, 'differences');
  assert.deepStrictEqual(sansTemps(r.articles), sansTemps(v3));
  assert.deepStrictEqual(f.lus.sort(), ['global', 'global_d0', 'global_d1']);
  f.lus.length = 0;
  const r2 = await commun.lire(cfg, { fetchFn: f.fetchFn, stockage: st });
  assert.strictEqual(r2.mode, 'copie');
  assert.deepStrictEqual(sansTemps(r2.articles), sansTemps(v3));
  assert.deepStrictEqual(f.lus, ['global']);
});

test('`time` et la fraîcheur seuls ne comptent pas comme un changement', () => {
  const a = liste(5);
  const b = a.map((x) => Object.assign({}, x, { time: 'Hier', _conf: Object.assign({}, x._conf, { fraicheurScore: 1, total: 31 }) }));
  assert.deepStrictEqual(commun.difference(a, b), { m: [], r: [] });
  assert.strictEqual(commun.difference(a, b.concat(b[0])), null, 'identifiants en double : pas de différence');
});

test('au doute, lecture complète : différence écrasée, chaîne rompue, trop ancienne', async () => {
  const f = faux(), st = memoire();
  let l = liste(300);
  await publier(f, l);
  await commun.lire(cfg, { fetchFn: f.fetchFn, stockage: st });
  await publier(f, (l = l.concat(art(1000))));
  f.docs.get('global_d0').fields.v.stringValue = 'autre';
  let r = await commun.lire(cfg, { fetchFn: f.fetchFn, stockage: st });
  assert.strictEqual(r.mode, 'complet');
  assert.strictEqual(r.articles.length, 301);
  // Écriture sans `precedent` (ancien code) : la chaîne repart de zéro.
  await ecr.ecrireCache(compte, (l = l.concat(art(1001))), f.fetchFn);
  assert.strictEqual((await commun.lire(cfg, { fetchFn: f.fetchFn, stockage: st })).mode, 'complet');
  for (let i = 0; i <= commun.NB_DELTAS; i++) await publier(f, (l = l.concat(art(2000 + i))));
  r = await commun.lire(cfg, { fetchFn: f.fetchFn, stockage: st });
  assert.strictEqual(r.mode, 'complet');
  assert.strictEqual(r.articles.length, l.length);
});

test('copie du job : chiffrée, relue, et utilisée à la place du cache complet', async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'copie-'));
  const f = faux(), copie = copieCache(compte, d);
  const base = liste(300);
  await publier(f, base);
  await ecr.lireCache(compte, f.fetchFn, { copie });
  assert.ok(!fs.readFileSync(path.join(d, 'global.bin')).toString('latin1').includes('donnees'));
  await publier(f, base.concat(art(300)));
  f.lus.length = 0;
  const lu = await ecr.lireCache(compte, f.fetchFn, { copie });
  assert.strictEqual(lu.articles.length, 301);
  assert.deepStrictEqual(f.lus.sort(), ['global', 'global_d0']);
  assert.strictEqual(copieCache(Object.assign({}, compte, { private_key: 'autre' }), d).lire(), null);
  fs.rmSync(d, { recursive: true, force: true });
});

// Chemin « navigateur » : sans Buffer ni require, avec une IndexedDB simulée.
test('navigateur : copie dans IndexedDB, différences recompressées, ancienne copie libérée', async () => {
  const vm = require('node:vm');
  const kv = new Map(), ls = new Map([[commun.CLE_LOCALE, '{}']]);
  const indexedDB = { open() {
    const d = {};
    const db = { createObjectStore() {}, transaction() {
      const tx = {};
      tx.objectStore = () => ({
        get: (k) => { const q = {}; setImmediate(() => { q.result = kv.get(k); tx.oncomplete(); }); return q; },
        put: (v, k) => { const q = {}; setImmediate(() => { kv.set(k, v); tx.oncomplete(); }); return q; },
      });
      return tx;
    } };
    setImmediate(() => { d.result = db; d.onsuccess(); });
    return d;
  } };
  const w = { indexedDB, localStorage: { getItem: (k) => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, v), removeItem: (k) => ls.delete(k) },
    setTimeout: () => 0, atob, btoa };
  Object.assign(w, { window: w, CompressionStream, DecompressionStream, Response, Blob, Uint8Array, URL });
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'js', 'cache-firestore.js'), 'utf8'), w);
  const C = w.SentiqCacheFirestore, f = faux(), st = C.stockageNavigateur();
  const base = liste(300);
  await publier(f, base);
  assert.strictEqual((await C.lire(cfg, { fetchFn: f.fetchFn, stockage: st })).mode, 'complet');
  assert.ok(kv.has(C.CLE_LOCALE) && !ls.has(C.CLE_LOCALE), 'la copie passe de localStorage à IndexedDB');
  await publier(f, base.concat(art(300)));
  assert.strictEqual((await C.lire(cfg, { fetchFn: f.fetchFn, stockage: st })).mode, 'differences');
  const local = await C.lireLocal(cfg, st);
  assert.strictEqual(local.articles.length, 301, 'la copie recompressée se relit');
});

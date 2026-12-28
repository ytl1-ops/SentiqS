const test = require('node:test');
const assert = require('node:assert');
const { creerLecteurGarde } = require('../../web/js/garde-donnees.js');

function banc() {
  const magasin = new Map(); let serveur = 'v1', panne = false, avis = 0;
  const env = {
    caches: { open: async () => ({ match: async u => magasin.has(u) ? new Response(magasin.get(u)) : undefined, put: async (u, r) => magasin.set(u, await r.text()) }) },
    fetch: async () => { if (panne) throw new Error('hors réseau'); return new Response(serveur); },
    Response, setTimeout,
  };
  const lire = creerLecteurGarde(env);
  const pause = () => new Promise(r => setTimeout(r, 20));
  return { magasin, lire: u => lire(u, () => avis++), pause, avis: () => avis, publier: v => { serveur = v; }, couper: () => { panne = true; } };
}

test('la donnée gardée est rendue à l\'ouverture, même sans réseau', async () => {
  const b = banc();
  assert.equal(await (await b.lire('x')).text(), 'v1');
  await b.pause(); b.couper();
  assert.equal(await (await b.lire('x')).text(), 'v1');
});

test('une version plus récente remplace la gardée et prévient la page une fois', async () => {
  const b = banc();
  await b.lire('x'); await b.pause(); b.publier('v2');
  assert.equal(await (await b.lire('x')).text(), 'v1');
  await b.pause();
  assert.equal(b.avis(), 1);
  assert.equal(await (await b.lire('x')).text(), 'v2');
  await b.pause();
  assert.equal(b.avis(), 1);
});

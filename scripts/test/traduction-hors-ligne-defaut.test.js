// Revue juridique du 19/12/2026 : les services de traduction en ligne
// gratuits (Google « gtx », MyMemory) sont coupés par défaut dans les jobs.
const test = require('node:test');
const assert = require('node:assert');
delete process.env.TRADUCTION_EN_LIGNE;
const job = require('../lib/traduction-job');
const actus = require('../lib/traduction-actus');

test('par défaut, aucun appel aux services de traduction en ligne', async () => {
  let appels = 0;
  const fetchFn = async () => { appels++; return { ok: true, json: async () => [[['Bonjour', 'Hello']]] }; };
  assert.equal(job.enLigneAutorise(), false);
  assert.equal(await job.traduire('Hello world, this is a long enough title', 'en', { fetchFn }), null);
  const a = { id: 'x', title: 'Armed men attack a police post in the north', level: 'high' };
  const st = await actus.traduireActus([a], { fetchFn, pauseMs: 0, langues: new Map([[a.title, 'en']]) });
  assert.equal(appels, 0, 'aucun service en ligne appelé');
  assert.equal(st.traduits, 0);
});

test('le traducteur local reste utilisé', async () => {
  let appels = 0;
  const fetchFn = async () => { appels++; return { ok: false }; };
  const local = async (lignes) => lignes.map(() => 'Des hommes armés attaquent un poste de police');
  const a = { id: 'y', title: 'Armed men attack a police post in the north', level: 'high' };
  const st = await actus.traduireActus([a], { fetchFn, pauseMs: 0, traducteurLocal: local, langues: new Map([[a.title, 'en']]) });
  assert.equal(a.tr.fr.t, 'Des hommes armés attaquent un poste de police');
  assert.equal(appels, 0);
  assert.ok(st.traduits >= 1, JSON.stringify(st));
});

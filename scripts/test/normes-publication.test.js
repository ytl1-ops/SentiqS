// Normes « avant publication » (27/12/2026).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { connexionsAPurger, messagesAPurger } = require('../purge-donnees');
const lire = (...p) => fs.readFileSync(path.join(__dirname, '..', '..', ...p), 'utf8');
const J = 86400000, maintenant = Date.parse('2026-12-27T00:00:00Z');
const il = (jours) => new Date(maintenant - jours * J).toISOString();

test('purge : seul le journal des comptes supprimés part', () => {
  const profils = [{ data: { email: 'a@x.org' } }];
  const journal = [
    { id: '1', data: { email: 'A@x.org', created_at: il(400) } },
    { id: '2', data: { email: 'parti@x.org', created_at: il(2) } },
    { id: '3', data: { email: 'neuf@x.org', created_at: il(0) } },
  ];
  assert.deepStrictEqual(connexionsAPurger(journal, profils, maintenant).map((e) => e.id), ['2']);
  assert.deepStrictEqual(connexionsAPurger(journal, [], maintenant), []);
});
test('purge : les messages de contact de plus de douze mois', () => {
  const m = [{ id: 'v', data: { at: il(366) } }, { id: 'r', data: { at: il(30) } }, { id: 's', data: {} }];
  assert.deepStrictEqual(messagesAPurger(m, maintenant).map((e) => e.id), ['v']);
});
test('inscription : conditions et confidentialité liées, acceptation gardée', () => {
  for (const f of ['index.html', 'en.html']) {
    const t = lire('web', f);
    assert.match(t, /<label for="suTerms">[^\n]*legal\/cgu\.html[^\n]*legal\/confidentialite\.html/, f);
    assert.match(t, /conditionsAcceptees/, f);
  }
  assert.match(lire('web', 'SentiqS_Web.html'), /class="auth-conditions"/);
});
test('résumé écrit par IA signalé ; aucune promesse de publicité', () => {
  const app = lire('web', 'SentiqS_Web.html');
  assert.match(app, /marqueResumeIA\(a\) \+ '<\/p>'/);
  assert.doesNotMatch(app, /financée par les publicités/);
});

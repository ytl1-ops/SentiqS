// Le même fait sous plusieurs pays (23/12/2026) : repéré pour la vue « tous
// pays », jamais retiré d'un pays.
const test = require('node:test');
const assert = require('node:assert');
const { noyau, tranche, bac, HTML } = require('./_bac.js');
const { memeFaitEntrePays } = noyau;
const A = (id, cy, title, extra) => Object.assign({ id, cy, title, primary: 'src-' + id, score: 60, level: 'ok', pubDate: 1_800_000_000_000 }, extra || {});

test('même fait, deux pays : reconnu ; thème voisin sans nom propre commun : non', () => {
  assert.ok(memeFaitEntrePays(A('a', 'SN', 'ONU : le Conseil de sécurité recommande Catherine Pollard comme Secrétaire générale par intérim'),
    A('b', 'GN', 'ONU : le Conseil de sécurité recommande Catherine Pollard pour un intérim au secrétariat général')));
  assert.ok(!memeFaitEntrePays(A('a', 'MA', 'Le Maroc émet une alerte météo orange pour les vents forts et les fortes pluies'),
    A('b', 'MZ', 'Le sud du Mozambique sous alerte rouge pour de fortes pluies et des vents violents')));
  assert.ok(!memeFaitEntrePays(A('a', 'ML', 'Attaque à Djibo'), A('b', 'BF', 'Attaque à Djibo')), 'un titre trop court ne suffit pas');
});

test('marquerDoublonsEntrePays : rien n’est retiré, la version la plus grave porte les autres pays', () => {
  const ctx = bac(tranche('function marquerDoublonsEntrePays(arts) {', '\nfunction attachConfidenceScores'));
  const t = 'ONU : le Conseil de sécurité recommande Catherine Pollard comme Secrétaire générale par intérim';
  const arts = [A('a', 'SN', t), A('b', 'MZ', 'ONU : le Conseil de sécurité propose Catherine Pollard comme Secrétaire générale par intérim', { level: 'high' }),
    A('c', 'GN', t), A('d', 'SN', 'Dakar : un autre fait sans rapport avec l’ONU ni avec Catherine Pollard, ce matin')];
  const n = ctx.marquerDoublonsEntrePays(arts);
  assert.strictEqual(arts.length, 4, 'aucune actu retirée');
  assert.strictEqual(n, 2);
  const b = arts.find(x => x.id === 'b');
  assert.deepStrictEqual([...b._aussiPays].sort(), ['GN', 'SN']);
  assert.strictEqual(arts.find(x => x.id === 'a')._repliEntrePays, 'b');
  assert.strictEqual(arts.find(x => x.id === 'd')._repliEntrePays, undefined);
  // Rejouée, elle repart de zéro (pas de marques héritées).
  arts.find(x => x.id === 'b').cy = 'SN';
  ctx.marquerDoublonsEntrePays(arts);
  assert.strictEqual(arts.find(x => x.id === 'b')._aussiPays && arts.find(x => x.id === 'b')._aussiPays.includes('SN'), false);
});

test('même source, deux pays : repliée seulement si le titre est mot pour mot', () => {
  const ctx = bac(tranche('function marquerDoublonsEntrePays(arts) {', '\nfunction attachConfidenceScores'));
  const t = 'Communiqué du gouvernement à l’UA et à la Ligue arabe sur la frontière orientale';
  const arts = [A('a', 'SD', t, { primary: 'suna' }), A('b', 'ET', t, { primary: 'suna' })];
  assert.strictEqual(ctx.marquerDoublonsEntrePays(arts), 1);
  assert.deepStrictEqual([...ctx.sansCopiesAutresPays(arts)].map(a => a.id), ['a']);
  assert.deepStrictEqual([...ctx.sansCopiesAutresPays([arts[1]])].map(a => a.id), ['b'], 'seule dans la liste, elle reste');
});

test('la vue « tous pays » cache les répétitions, la vue d’un pays non ; le job les marque avant de publier', () => {
  const i = HTML.indexOf("if(fCy==='all' && fGeo==='all'){ const _vis=");
  assert.ok(i > 0 && i > HTML.indexOf("if(fCy!=='all') a=a.filter(x=>x.cy===fCy);"));
  assert.ok(HTML.indexOf('marquerDoublonsEntrePays(fusionnes)') > HTML.indexOf('fusionnes = dedupliquerArticles(fusionnes)'));
  const job = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'collecte-planifiee.js'), 'utf8');
  assert.ok(job.indexOf('marquerDoublonsEntrePays(r)') > job.indexOf('await traduireActus(fusionnes'));
});

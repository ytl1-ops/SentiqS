'use strict';
// Sonde de flux et mesure de couverture (09/12/2026).
//
// Ces outils parlent à des sites de presse tiers depuis GitHub : ce qui doit
// tenir avant tout, c'est leur politesse (robots.txt respecté, un seul appel à
// la fois par site, un site mort cesse d'être appelé, aucune adresse e-mail
// dans l'identification) et la justesse de ce qu'ils mesurent (âge des
// articles, articles perdus au plafond de douze par flux, partage presse du
// pays / agrégateur / presse étrangère, aucune requête Google News).
const test = require('node:test');
const assert = require('node:assert/strict');
const { lireRobots, robotsPermet, analyserFlux, creerLecteur, decouvrir, langueProbable, UA } = require('../lib/sonde-flux');
const { typeSource } = require('../couverture-pays');
const { moissonner, cleFlux } = require('../moisson-couverture');

const H = 3600000;
const MAINTENANT = Date.parse('2026-12-09T12:00:00Z');

function rss(items) {
  return '<?xml version="1.0"?><rss version="2.0"><channel><title>t</title>' + items.map((it, i) =>
    '<item><title>' + it.titre + '</title><link>https://media.test/a/' + i + '</link><pubDate>'
    + new Date(it.date).toUTCString() + '</pubDate></item>').join('') + '</channel></rss>';
}

// Faux réseau : une table adresse → réponse, et le journal des appels.
function fauxReseau(table, o) {
  const opt = Object.assign({ latenceMs: 5 }, o || {});
  const appels = [];
  let enCours = 0;
  const maxParHote = new Map();
  const actifsParHote = new Map();
  async function fetchFn(url) {
    const hote = new URL(url).hostname;
    appels.push(url);
    enCours++;
    actifsParHote.set(hote, (actifsParHote.get(hote) || 0) + 1);
    maxParHote.set(hote, Math.max(maxParHote.get(hote) || 0, actifsParHote.get(hote)));
    await new Promise((r) => setTimeout(r, opt.latenceMs));
    enCours--;
    actifsParHote.set(hote, actifsParHote.get(hote) - 1);
    const rep = typeof table === 'function' ? table(url) : table[url];
    if (rep instanceof Error) throw rep;
    if (!rep) return { ok: false, status: 404, url, text: async () => '', headers: { get: () => 'text/html' } };
    return { ok: (rep.status || 200) < 400, status: rep.status || 200, url, text: async () => rep.body || '',
      headers: { get: (n) => (/^location$/i.test(n) ? (rep.location || null) : (rep.type || 'text/html')) } };
  }
  return { fetchFn, appels, maxParHote };
}
const erreurReseau = () => Object.assign(new TypeError('fetch failed'), { cause: { code: 'ENOTFOUND' } });

test('robots.txt : la règle la plus longue gagne, et seul le groupe « * » nous concerne', () => {
  const rb = lireRobots([
    'User-agent: Googlebot', 'Disallow: /',
    '', 'User-agent: *', 'Disallow: /rss/', 'Allow: /rss/une.xml', 'Disallow: /*.php$', 'Sitemap: https://media.test/news-sitemap.xml',
  ].join('\n'));
  assert.equal(robotsPermet(rb, '/'), true, 'le Disallow de Googlebot ne nous vise pas');
  assert.equal(robotsPermet(rb, '/rss/tout.xml'), false);
  assert.equal(robotsPermet(rb, '/rss/une.xml'), true, 'Allow plus long que Disallow');
  assert.equal(robotsPermet(rb, '/index.php'), false, 'motif * et ancre $');
  assert.equal(robotsPermet(rb, '/index.php?x=1'), true, '$ ancre la fin');
  assert.deepEqual(rb.sitemaps, ['https://media.test/news-sitemap.xml']);
  assert.equal(robotsPermet(lireRobots('User-agent: *\nDisallow: /'), '/feed/'), false);
  assert.equal(robotsPermet(lireRobots('User-agent: *\nDisallow:'), '/feed/'), true, 'Disallow vide = tout permis');
});

test('analyserFlux : âge, fraîcheur, et articles perdus au plafond de douze', () => {
  // Quinze articles publiés dans la dernière demi-heure : une collecte toutes
  // les 30 minutes qui n'en garde que douze en perd trois.
  const quinze = Array.from({ length: 15 }, (_, i) => ({ titre: 'Titre ' + i, date: MAINTENANT - (i + 1) * 60000 }));
  const a = analyserFlux(rss(quinze), MAINTENANT);
  assert.equal(a.type, 'rss');
  assert.equal(a.n, 15);
  assert.equal(a.frais36h, 15);
  assert.equal(a.sous30min, 15);
  assert.equal(a.perteAuPlafond, 3);
  assert.ok(a.dernierH < 0.1);

  const vieux = analyserFlux(rss([{ titre: 'Ancien', date: MAINTENANT - 40 * 24 * H }]), MAINTENANT);
  assert.equal(vieux.frais36h, 0);
  assert.ok(vieux.dernierH > 720, 'muet depuis plus de trente jours');

  const atom = '<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Attaque à Kaya</title>'
    + '<link href="https://media.test/kaya"/><updated>2026-12-09T10:00:00Z</updated></entry></feed>';
  const b = analyserFlux(atom, MAINTENANT);
  assert.equal(b.type, 'atom');
  assert.equal(b.items[0].lien, 'https://media.test/kaya');
  assert.equal(b.frais12h, 1);

  const plan = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">'
    + '<url><loc>https://media.test/x</loc><news:news><news:publication><news:language>fr</news:language></news:publication>'
    + '<news:publication_date>2026-12-09T09:00:00+00:00</news:publication_date><news:title>Grève à Bamako</news:title></news:news></url></urlset>';
  const c = analyserFlux(plan, MAINTENANT);
  assert.equal(c.type, 'plan-actus');
  assert.equal(c.items[0].titre, 'Grève à Bamako');
  assert.equal(c.frais36h, 1);
});

test('le lecteur ne demande jamais une adresse que robots.txt interdit', async () => {
  const net = fauxReseau({
    'https://media.test/robots.txt': { body: 'User-agent: *\nDisallow: /feed/', type: 'text/plain' },
    'https://media.test/feed/': { body: rss([{ titre: 'x', date: MAINTENANT }]), type: 'application/rss+xml' },
  });
  const l = creerLecteur({ ecartMs: 0, fetchFn: net.fetchFn });
  const r = await l.lire('https://media.test/feed/');
  assert.equal(r.ok, false);
  assert.equal(r.robots, true);
  assert.equal(l.stats.interdites, 1);
  assert.ok(!net.appels.includes('https://media.test/feed/'), 'le flux interdit n a pas été demandé');
});

test('une redirection est suivie saut par saut, et jamais vers une adresse que robots.txt interdit', async () => {
  // Cas réel du 09/12/2026 : /rss de journalducameroun.com renvoyait vers
  // fr.journalducameroun.com/feed/, interdit par le robots.txt du sous-domaine.
  const net = fauxReseau({
    'https://www.journal.test/robots.txt': { body: '', type: 'text/plain' },
    'https://www.journal.test/rss': { status: 301, location: 'https://fr.journal.test/feed/' },
    'https://fr.journal.test/robots.txt': { body: 'User-agent: *\nDisallow: /feed/', type: 'text/plain' },
    'https://fr.journal.test/feed/': { body: rss([{ titre: 'x', date: MAINTENANT }]), type: 'application/rss+xml' },
    'https://ouvert.test/robots.txt': { body: '', type: 'text/plain' },
    'https://ouvert.test/rss': { status: 302, location: '/feed/' },
    'https://ouvert.test/feed/': { body: rss([{ titre: 'y', date: MAINTENANT }]), type: 'application/rss+xml' },
  });
  const l = creerLecteur({ ecartMs: 0, fetchFn: net.fetchFn });
  const interdit = await l.lire('https://www.journal.test/rss');
  assert.equal(interdit.ok, false);
  assert.equal(interdit.robots, true);
  assert.ok(!net.appels.includes('https://fr.journal.test/feed/'), 'la cible interdite n a pas été demandée');
  const permis = await l.lire('https://ouvert.test/rss');
  assert.equal(permis.ok, true);
  assert.equal(permis.url, 'https://ouvert.test/feed/', 'l adresse finale est rendue');
  assert.match(permis.texte, /<item>/);
});

test('un seul appel à la fois par site, plusieurs sites en parallèle', async () => {
  const table = (url) => (url.endsWith('robots.txt') ? { body: '', type: 'text/plain' } : { body: rss([{ titre: 'x', date: MAINTENANT }]) });
  const net = fauxReseau(table, { latenceMs: 15 });
  const l = creerLecteur({ ecartMs: 0, fetchFn: net.fetchFn });
  const adresses = [];
  for (const h of ['a.test', 'b.test']) for (let i = 0; i < 4; i++) adresses.push('https://' + h + '/f' + i);
  await Promise.all(adresses.map((u) => l.lire(u)));
  assert.equal(net.maxParHote.get('a.test'), 1);
  assert.equal(net.maxParHote.get('b.test'), 1);
});

test('un site injoignable cesse d être appelé après deux échecs réseau', async () => {
  const net = fauxReseau((url) => (url.includes('mort.test') ? erreurReseau() : null));
  const l = creerLecteur({ ecartMs: 0, fetchFn: net.fetchFn });
  for (let i = 0; i < 6; i++) await l.lire('https://mort.test/chemin' + i);
  const versMort = net.appels.filter((u) => u.includes('mort.test'));
  assert.equal(versMort.length, 2, 'robots.txt puis une page, ensuite plus rien : ' + versMort.join(' '));
  assert.equal(l.coupe('mort.test'), true);
  assert.ok(l.stats.coupees >= 4);
});

test('découverte : flux déclaré par la page, et site mort abandonné sans essayer les chemins usuels', async () => {
  const page = '<html><head><link rel="alternate" type="application/rss+xml" href="/rss/actus.xml"></head><body></body></html>';
  const net = fauxReseau({
    'https://journal.test/robots.txt': { body: '', type: 'text/plain' },
    'https://journal.test/': { body: page },
    'https://journal.test/rss/actus.xml': { body: rss([{ titre: 'Des hommes armés attaquent un poste', date: MAINTENANT - H }]), type: 'application/rss+xml' },
  });
  const l = creerLecteur({ ecartMs: 0, fetchFn: net.fetchFn });
  const r = await decouvrir('https://journal.test/', l, { maintenant: MAINTENANT });
  assert.equal(r.flux.length, 1);
  assert.equal(r.flux[0].url, 'https://journal.test/rss/actus.xml');
  assert.equal(r.flux[0].methode, 'déclaré par la page');
  assert.equal(r.flux[0].frais36h, 1);

  const net2 = fauxReseau(() => erreurReseau());
  const l2 = creerLecteur({ ecartMs: 0, fetchFn: net2.fetchFn });
  const r2 = await decouvrir('https://mort.test/', l2, { maintenant: MAINTENANT });
  assert.equal(r2.flux.length, 0);
  assert.ok(net2.appels.length <= 2, 'pas de chemins usuels sur un site injoignable : ' + net2.appels.length + ' appels');
});

test('l identification du robot ne porte aucune adresse e-mail', () => {
  assert.match(UA, /SentiqSBot/);
  assert.doesNotMatch(UA, /@/);
});

test('langue probable des titres', () => {
  assert.equal(langueProbable(['Attaque contre le poste de police de la ville', 'Le président de la République reçoit les syndicats']), 'fr');
  assert.equal(langueProbable(['Gunmen kill villagers in the north of the state', 'The president meets the opposition']), 'en');
  assert.equal(langueProbable(['Ataque armado mata pessoas na província do norte', 'O presidente da República recebe os sindicatos']), 'pt');
});

test('partage presse du pays / agrégateur / presse étrangère', () => {
  assert.equal(typeSource({ id: 'koaci', cy: 'CI', url: 'https://koaci.com' }, 'CI'), 'locale');
  assert.equal(typeSource({ id: 'allafrica_ci', cy: 'CI', rss: 'https://fr.allafrica.com/tools/headlines/rdf/cotedivoire/headlines.rdf' }, 'CI'), 'agregateur');
  assert.equal(typeSource({ id: 'rfi_afrique', cy: 'INT', url: 'https://www.rfi.fr' }, 'CI'), 'etrangere');
  assert.equal(typeSource(undefined, 'CI'), 'etrangere');
});

test('la moisson ne demande ni Google News ni les relais Telegram, et lit chaque flux une fois', async () => {
  const os = require('node:os');
  const fs = require('node:fs');
  const path = require('node:path');
  const rep = fs.mkdtempSync(path.join(os.tmpdir(), 'moisson-'));
  const net = fauxReseau((url) => (url.endsWith('robots.txt') ? { body: '', type: 'text/plain' }
    : { body: rss([{ titre: 'Titre', date: MAINTENANT - H }]), type: 'application/rss+xml' }));
  const lecteur = creerLecteur({ ecartMs: 0, fetchFn: net.fetchFn });
  const a = [
    { id: 'gn', cy: 'ML', score: 68, rss: 'https://news.google.com/rss/search?q=Mali', rss_method: 'Google News RSS' },
    { id: 'tg', cy: 'ML', score: 60, rss: 'https://rsshub.app/telegram/channel/x', rss_method: 'RSSHub/Telegram' },
    { id: 'malijet', cy: 'ML', score: 73, rss: 'https://malijet.test/rss.xml', rss_method: 'RSS natif' },
  ];
  const b = [{ id: 'malijet_bis', cy: 'ML', score: 73, rss: 'https://malijet.test/rss.xml', rss_method: 'RSS natif' }];
  const { sante } = await moissonner(rep, [a, b], { lecteur, maintenant: MAINTENANT });
  assert.ok(!net.appels.some((u) => /google\.com|rsshub/.test(u)), net.appels.join(' '));
  assert.equal(net.appels.filter((u) => u === 'https://malijet.test/rss.xml').length, 1);
  assert.equal(sante.length, 1);
  assert.deepEqual(sante[0].ids, ['malijet', 'malijet_bis']);
  assert.ok(fs.existsSync(path.join(rep, cleFlux('https://malijet.test/rss.xml') + '.xml')));
});

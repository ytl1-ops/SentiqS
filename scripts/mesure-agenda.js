// TEMPORAIRE (25/12/2026) — où l'agenda perd des événements, et ce que des
// sources gratuites en ajouteraient. Lecture seule, rien n'est publié en ligne.
'use strict';
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const FR = require('./lib/fetch-respectueux');
const { paragraphes } = require('./lib/texte-article');
const CACHE = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).articles || []; const OUT = process.argv[3];
const racine = path.resolve(__dirname, '..', 'web'); const J = []; const dire = (...a) => { console.log(...a); J.push(a.join(' ')); };
const UA = 'SentiqSBot/1.0 (veille agenda)';
const ecrire = () => fs.writeFileSync(path.join(OUT, 'journal.txt'), J.join('\n'));
const robots = new Map();
async function lire(url, delai) {
  const u = new URL(url);
  if (!robots.has(u.origin)) robots.set(u.origin, fetch(u.origin + '/robots.txt', { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.text() : '')).catch(() => ''));
  const regles = FR.reglesRobots(await robots.get(u.origin));
  if (!FR.cheminPermis(regles, u.pathname + u.search)) return { ok: false, raison: 'robots' };
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(delai || 12000) });
    return r.ok ? { ok: true, texte: await r.text() } : { ok: false, raison: 'HTTP ' + r.status };
  } catch (e) { return { ok: false, raison: e.name }; }
}
(async () => {
  const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css' };
  await new Promise((ok) => http.createServer((q, r) => { const f = path.join(racine, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8742, ok));
  const nav = await chromium.launch({ args: ['--no-sandbox'] });
  const page = await nav.newPage();
  await page.route('**', (r) => (r.request().url().startsWith('http://localhost:8742') ? r.continue() : r.abort()));
  await page.goto('http://localhost:8742/SentiqS_Web.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => typeof parseRSS === 'function' && typeof SRCS !== 'undefined' && typeof SentiqCalendrier !== 'undefined', null, { timeout: 60000 });
  // ── 1. Ce que les actus déjà collectées donnent, et ce qui se perd ──
  const a = await page.evaluate(async (arts) => {
    ALL = arts; try { rehydrateArticles(ALL); } catch (_) {}
    const C = SentiqCalendrier, auj = Math.floor(Date.now() / 864e5) * 864e5;
    const n = { articles: ALL.length, dansAgenda: 0, motSansDate: 0, dateSansMot: 0, extraitMoyen: 0 }, ex = { motSansDate: [], dateSansMot: [] };
    let car = 0;
    for (const x of ALL) {
      car += String(x.analysis || '').length;
      const t = typeEvenementDetecte(x.title + ' ' + (x.analysis || ''), x.title);
      const d = t ? C.annonceAgenda(x.title, x.analysis || '', x.pubDate, t) : (C.dateAnnoncee(x.title, x.pubDate) || C.dateAnnoncee(x.analysis || '', x.pubDate));
      const futur = d && d.finMs >= auj;
      if (t && futur) n.dansAgenda++;
      else if (t && !d && x.pubDate > Date.now() - 7 * 864e5) { n.motSansDate++; ex.motSansDate.push({ cy: x.cy, t, titre: x.title, url: x.url, pub: x.pubDate }); }
      else if (!t && futur && d.debutMs > x.pubDate) { n.dateSansMot++; ex.dateSansMot.push({ cy: x.cy, titre: x.title }); }
    }
    n.extraitMoyen = Math.round(car / (ALL.length || 1));
    const liste = (await agendaComplet()).filter((e) => !e._horsAgenda && _agendaTs(e) >= auj);
    n.agendaAVenir = liste.length;
    n.agendaDetectes = liste.filter((e) => e._detecteAuto).length;
    n.parPays = liste.reduce((m, e) => ((m[e.cy] = (m[e.cy] || 0) + 1), m), {});
    return { n, ex, titres: liste.map((e) => e.title) };
  }, CACHE);
  dire('ACTUS ' + JSON.stringify(a.n));
  const melange = (l) => l.map((x, i) => [((i * 2654435761) >>> 0), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  dire('— mot d’agenda, pas de date (échantillon) —'); melange(a.ex.motSansDate).slice(0, 40).forEach((x) => dire('  ' + x.cy + ' [' + x.t + '] ' + x.titre));
  dire('— date à venir, pas de mot d’agenda (échantillon) —'); melange(a.ex.dateSansMot).slice(0, 40).forEach((x) => dire('  ' + x.cy + ' ' + x.titre));
  ecrire();
  // ── 2. Lire l'article entier quand le titre et l'extrait n'ont pas de date ──
  const lot = melange(a.ex.motSansDate).filter((x) => /^https?:/.test(x.url)).slice(0, 120);
  const textes = [];
  let i = 0; const raisons = {};
  await Promise.all(Array.from({ length: 8 }, async () => { while (i < lot.length) { const x = lot[i++]; const r = await lire(x.url); if (r.ok) textes.push(Object.assign({ texte: paragraphes(r.texte).join(' ').slice(0, 2500) }, x)); else raisons[r.raison] = (raisons[r.raison] || 0) + 1; } }));
  const gagnes = await page.evaluate((l) => l.map((x) => { const d = SentiqCalendrier.annonceAgenda(x.titre, x.texte, x.pub, x.t); return d && d.finMs >= Math.floor(Date.now() / 864e5) * 864e5 && !d.enCoursALaParution ? { cy: x.cy, titre: x.titre, date: new Date(d.debutMs).toISOString().slice(0, 10) } : null; }).filter(Boolean), textes);
  dire('ARTICLE ENTIER : ' + lot.length + ' essayés, ' + textes.length + ' lus, ' + gagnes.length + ' datés à venir ' + JSON.stringify(raisons));
  gagnes.slice(0, 30).forEach((g) => dire('  ' + g.date + ' ' + g.cy + ' ' + g.titre));
  ecrire();
  // ── 3. Recherche par flux chez les médias déjà au registre ──
  const srcs = await page.evaluate(() => SRCS.map((s) => ({ id: s.id, cy: s.cy, score: s.score, url: s.rss || s.url })));
  const PAYS = ['CI', 'BF', 'ML', 'GN', 'SN', 'BJ', 'CM', 'NG', 'KE', 'GH'];
  const EN = new Set(['NG', 'KE', 'GH']);
  const sites = [];
  PAYS.forEach((cy) => { const vus = new Set(); srcs.filter((s) => s.cy === cy && /^https?:/.test(s.url || '')).sort((p, q) => q.score - p.score).forEach((s) => { const o = new URL(s.url).origin; if (!vus.has(o) && vus.size < 8 && !/google|bing|gdelt|reliefweb/.test(o)) { vus.add(o); sites.push({ cy, id: s.id, origine: o }); } }); });
  const items = []; const etat = {};
  let k = 0;
  await Promise.all(Array.from({ length: 10 }, async () => { while (k < sites.length) { const s = sites[k++]; let ok = 0;
    for (const q of (EN.has(s.cy) ? ['concert', 'festival', 'conference', 'scheduled'] : ['concert', 'festival', 'séminaire', 'prévu'])) {
      const r = await lire(s.origine + '/?s=' + encodeURIComponent(q) + '&feed=rss2');
      if (!r.ok || !/<rss|<feed/i.test(r.texte.slice(0, 600))) { if (!ok) etat[s.origine] = r.ok ? 'pas un flux' : r.raison; break; }
      ok++; etat[s.origine] = 'ok';
      (r.texte.match(/<item[\s>][\s\S]*?<\/item>/g) || []).forEach((bloc) => items.push({ id: s.id, cy: s.cy, bloc }));
    } } }));
  const ev = await page.evaluate((l) => {
    const auj = Math.floor(Date.now() / 864e5) * 864e5, out = [];
    for (const it of l) {
      const src = SRCS.find((s) => s.id === it.id);
      let x; try { x = (parseRSS('<rss xmlns:content="x" xmlns:dc="y" xmlns:media="z"><channel>' + it.bloc + '</channel></rss>', src) || [])[0]; } catch (_) {}
      if (!x) continue;
      const t = typeEvenementDetecte(x.title + ' ' + (x.analysis || ''), x.title);
      if (!t) continue;
      const d = SentiqCalendrier.annonceAgenda(x.title, x.analysis || '', x.pubDate, t);
      if (d && d.finMs >= auj) out.push({ cy: x.cy, titre: x.title, date: new Date(d.debutMs).toISOString().slice(0, 10) });
    }
    return out;
  }, items);
  const connus = new Set(a.titres), neufs = [...new Map(ev.filter((e) => !connus.has(e.titre)).map((e) => [e.titre, e])).values()];
  dire('RECHERCHE MÉDIAS : ' + sites.length + ' sites, ' + Object.values(etat).filter((v) => v === 'ok').length + ' répondent, ' + items.length + ' articles, ' + ev.length + ' datés à venir, ' + neufs.length + ' absents de l’agenda');
  dire('  refus : ' + JSON.stringify(Object.values(etat).filter((v) => v !== 'ok').reduce((m, v) => ((m[v] = (m[v] || 0) + 1), m), {})));
  neufs.slice(0, 40).forEach((g) => dire('  ' + g.date + ' ' + g.cy + ' ' + g.titre));
  ecrire();
  // ── 3 bis. Sites showbiz, route et ministères, pays prioritaires ──
  const CIBLES = [
    ['CI', 'koaci', 'https://koaci.com/feed/'], ['CI', 'abidjan.net', 'https://news.abidjan.net/rss/'], ['CI', 'abidjan.net showbiz', 'https://news.abidjan.net/dossier/1863-showbiz/articles'],
    ['CI', 'ministère entretien routier', 'https://www.entretienroutier.gouv.ci/all-communiques.php'], ['CI', 'ministère entretien routier actus', 'https://www.entretienroutier.gouv.ci/actualites-mier.php'],
    ['CI', 'connectionivoirienne', 'https://connectionivoirienne.net/feed/'],
    ['BF', 'burkina24 showbiz', 'https://burkina24.com/category/showbiz-2/feed/'], ['BF', 'burkina24 infrastructures', 'https://burkina24.com/category/actualite/societe/infrastructures/feed/'], ['BF', 'burkina24 musique', 'https://burkina24.com/category/actualite/culture/musique-culture/feed/'],
    ['SN', 'ageroute', 'https://ageroute.sn/category/communiques/feed/'],
    ['GN', 'guineenews culture', 'https://guineenews.org/category/culture/feed/'],
  ];
  for (const [cy, nom, url] of CIBLES) {
    const r = await lire(url, 20000);
    if (!r.ok) { dire('CIBLE ' + cy + ' ' + nom + ' : ' + r.raison); continue; }
    const flux = /<rss|<feed/i.test(r.texte.slice(0, 600));
    const alt = (r.texte.match(/<link[^>]+type="application\/(rss|atom)\+xml"[^>]*>/gi) || []).map((l) => (l.match(/href="([^"]+)"/) || [])[1]).filter(Boolean).slice(0, 3);
    if (!flux) {
      const titres = [...new Set((r.texte.match(/<a[^>]*>[^<]{40,200}<\/a>|<h[2-5][^>]*>[\s\S]{20,200}?<\/h[2-5]>/g) || []).map((x) => x.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()).filter((x) => x.length > 30))];
      const dates = (r.texte.match(/\b\d{1,2}[\/ -](\d{1,2}|janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)[\/ -]20\d\d\b/gi) || []).slice(0, 8);
      dire('CIBLE ' + cy + ' ' + nom + ' : page, flux annoncé ' + JSON.stringify(alt) + ', dates vues ' + JSON.stringify(dates)); titres.slice(0, 10).forEach((t) => dire('    · ' + t.slice(0, 160)));
      continue;
    }
    const blocs = (r.texte.match(/<item[\s>][\s\S]*?<\/item>|<entry[\s>][\s\S]*?<\/entry>/g) || []);
    const res = await page.evaluate(({ l, cy }) => l.map((bloc) => {
      let x; try { x = (parseRSS('<rss xmlns:content="x" xmlns:dc="y" xmlns:media="z"><channel>' + bloc + '</channel></rss>', SRCS.find((s) => s.cy === cy)) || [])[0]; } catch (_) {}
      if (!x) return null;
      const t = typeEvenementDetecte(x.title + ' ' + (x.analysis || ''), x.title);
      const d = t && SentiqCalendrier.annonceAgenda(x.title, x.analysis || '', x.pubDate, t);
      return { titre: x.title, t: t || '', date: d && d.finMs >= Math.floor(Date.now() / 864e5) * 864e5 ? new Date(d.debutMs).toISOString().slice(0, 10) : '', age: Math.round((Date.now() - x.pubDate) / 864e5) };
    }).filter(Boolean), { l: blocs, cy });
    dire('CIBLE ' + cy + ' ' + nom + ' : flux, ' + blocs.length + ' articles (' + (res.length ? Math.max(...res.map((x) => x.age)) : 0) + ' j), ' + res.filter((x) => x.t).length + ' mots d’agenda, ' + res.filter((x) => x.date).length + ' datés à venir');
    res.slice(0, 8).forEach((x) => dire('    · [' + x.t + (x.date ? ' ' + x.date : '') + '] ' + x.titre.slice(0, 150)));
    ecrire();
  }
  // ── 4. Wikidata (domaine public) : élections, sommets, compétitions ──
  const q = 'SELECT ?e ?eLabel ?d ?pLabel ?tLabel WHERE { ?p wdt:P30 wd:Q15 . ?e wdt:P17 ?p ; wdt:P585|wdt:P580 ?d . FILTER(?d > NOW() && ?d < "' + new Date(Date.now() + 200 * 864e5).toISOString() + '"^^xsd:dateTime) OPTIONAL { ?e wdt:P31 ?t } SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en" } } LIMIT 300';
  try {
    const r = await fetch('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q), { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(60000) });
    const d = r.ok ? (await r.json()).results.bindings : [];
    const u = [...new Map(d.map((x) => [x.e.value, x])).values()];
    dire('WIKIDATA : HTTP ' + r.status + ', ' + u.length + ' événements'); u.slice(0, 30).forEach((x) => dire('  ' + x.d.value.slice(0, 10) + ' ' + x.pLabel.value + ' — ' + x.eLabel.value + (x.tLabel ? ' (' + x.tLabel.value + ')' : '')));
  } catch (e) { dire('WIKIDATA : ' + e.message); }
  ecrire(); await nav.close(); process.exit(0);
})().catch((e) => { console.error(e); J.push(e.stack); ecrire(); process.exit(1); });

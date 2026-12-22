#!/usr/bin/env node
// TEMPORAIRE (22/12/2026) : captures de l'appli comme sur un téléphone, en
// français, sur le cache partagé réel, + texte visible des cartes, pour
// contrôler à l'œil ce que voit YORO. Lecture seule.
//   node scripts/captures-ecran.js web cache.json sortie
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RACINE = path.resolve(process.argv[2]); const CACHE = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const OUT = path.resolve(process.argv[4]); fs.mkdirSync(OUT, { recursive: true });
const HTML = fs.readFileSync(RACINE + '/SentiqS_Web.html', 'utf8');
const TOKEN = HTML.match(/const COLLECTOR_TOKEN = '([^']+)'/)[1];
const ARTS = CACHE.articles || [];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((req, res) => {
  const f = path.join(RACINE, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
});
const FIGER = () => {
  window.figerCache = (arts) => {
    try { doCollect = async () => {}; } catch (_) {}
    try { lireCollectePartagee = async () => null; lireTetePartagee = async () => null; } catch (_) {}
    try { limiteDeTelechargementAtteinte = () => false; } catch (_) {}
    try { if (typeof rehydrateArticles === 'function') rehydrateArticles(arts); } catch (e) {}
    _appliquerArticlesPartages(arts);
  };
};
(async () => {
  await new Promise((r) => srv.listen(8832, r)); const base = 'http://localhost:8832';
  const nav = await chromium.launch({ args: ['--no-sandbox'] });
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Africa/Abidjan' });
  const page = await ctx.newPage();
  const journal = [];
  page.on('pageerror', (e) => journal.push('erreur JS : ' + e.message.split('\n')[0]));
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  await ctx.route('**', (r) => { const u = r.request().url(); if (u.startsWith(base) || /^https:\/\/(cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com|unpkg\.com|cdnjs\.cloudflare\.com|www\.gstatic\.com)\//.test(u)) return r.continue(); return r.abort(); });
  await page.addInitScript(() => { try { sessionStorage.setItem('sentinel_intro_vue', '1'); localStorage.setItem('sentinel_lang', 'fr'); } catch (_) {} });
  await page.addInitScript(FIGER);
  await page.goto(base + '/SentiqS_Web.html#collecteur-' + TOKEN, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(5000);
  await page.evaluate(() => { if (typeof setLang === 'function') setLang('fr'); });
  await page.evaluate((arts) => { figerCache(arts); }, ARTS);
  await page.waitForTimeout(3000);
  journal.push('articles chargés : ' + await page.evaluate(() => (typeof ALL !== 'undefined' ? ALL.length : -1)));
  for (const v of ['dashboard', 'alertes', 'flux', 'geopolitique', 'agenda']) {
    try {
      await page.evaluate((v) => switchView(v, document.querySelector('.ntab[data-view="' + v + '"]')), v);
      await page.waitForTimeout(2500);
      await page.screenshot({ path: path.join(OUT, v + '-haut.png') });
      await page.screenshot({ path: path.join(OUT, v + '-page.png'), fullPage: true });
      const txt = await page.evaluate(() => { const el = document.querySelector('.view.active, .view[style*="block"]') || document.body; return el.innerText; });
      fs.writeFileSync(path.join(OUT, v + '-texte.txt'), txt);
      journal.push('ok ' + v + ' (' + txt.length + ' caractères)');
    } catch (e) { journal.push('ÉCHEC ' + v + ' : ' + e.message.split('\n')[0]); }
  }
  fs.writeFileSync(path.join(OUT, 'journal.txt'), journal.join('\n'));
  console.log(journal.join('\n'));
  await nav.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });

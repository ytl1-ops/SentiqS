// TEMPORAIRE (25/12/2026) — « Demain et après » avant/après sur le même cache, à retirer avant toute fusion.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const CACHE = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).articles || []; const OUT = process.argv[3];
let racine = path.resolve('web'); const J = []; const dire = (...a) => { console.log(...a); J.push(a.join(' ')); };
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
(async () => {
  await new Promise((ok) => http.createServer((q, r) => { const f = path.join(racine, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8741, ok));
  const jeton = fs.readFileSync('web/SentiqS_Web.html', 'utf8').match(/COLLECTOR_TOKEN *= *'([^']+)'/)[1];
  const nav = await chromium.launch({ args: ['--no-sandbox'] });
  for (const [nom, dossier] of [['avant', '/tmp/avant/web'], ['apres', path.resolve(__dirname, '..', 'web')]]) {
    racine = dossier;
    const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Africa/Abidjan' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => dire(nom + ' ERREUR ' + e.message.split('\n')[0]));
    await page.addInitScript(() => { try { localStorage.setItem('sentiqs_mes_pays', JSON.stringify(['CI', 'BF', 'ML', 'GN'])); sessionStorage.setItem('sentinel_intro_vue', '1'); } catch (_) {} });
    await page.goto('http://localhost:8741/SentiqS_Web.html#collecteur-' + jeton, { waitUntil: 'load', timeout: 60000 });
    await page.waitForTimeout(5000);
    await page.evaluate((arts) => { try { doCollect = async () => {}; lireCollectePartagee = async () => null; lireTetePartagee = async () => null; } catch (_) {} rehydrateArticles(arts); _appliquerArticlesPartages(arts); window.__retires = new Map(); if (SentiqV3.dedoublonnerAgenda) { const f = SentiqV3.dedoublonnerAgenda; SentiqV3.dedoublonnerAgenda = (l) => { const r = f(l); l.filter((x) => !r.includes(x)).forEach((x) => __retires.set(x.cy + ' ' + x.title, r.filter((y) => y.cy === x.cy && y.day === x.day && y.month === x.month && y.type === x.type).map((y) => y.title))); return r; }; } }, CACHE);
    await page.evaluate(() => { document.querySelectorAll('[id*="Overlay"],[id*="opup"]').forEach((e) => { e.style.display = 'none'; }); switchView('dashboard', document.querySelector('[data-view=dashboard]')); });
    await page.waitForSelector('#v3Matinee h2', { timeout: 60000 }); await page.waitForTimeout(10000);
    await page.evaluate(() => document.querySelectorAll('body *').forEach((e) => { if (['fixed', 'sticky'].includes(getComputedStyle(e).position)) e.style.visibility = 'hidden'; }));
    const clip = async () => page.evaluate(() => { const h = [...document.querySelectorAll('#v3Matinee h3')].find((x) => /après|venir/i.test(x.textContent)); const d = document.createElement('div'); d.id = 'bancVenir'; d.style.padding = '12px'; h.before(d); d.append(h, d.nextElementSibling, d.nextElementSibling.nextElementSibling || ''); return d.innerText; });
    dire('--- ' + nom + '\n' + await clip());
    await page.locator('#bancVenir').screenshot({ path: path.join(OUT, nom + '-venir.png') });
    dire(nom + ' Labé : ' + await page.evaluate(() => ALL.filter((a) => /Labé/.test(a.title) && /accident/i.test(a.title)).map((a) => a.cy + ' ' + a.title).join(' | ')));
    dire(nom + ' agenda : ' + await page.evaluate(async () => { const t = await agendaComplet(); return t.filter((e) => !e._horsAgenda).length; }));
    if (nom === 'apres') dire('RETIRÉS (' + await page.evaluate(() => __retires.size) + ')\n' + await page.evaluate(() => [...__retires].map(([k, v]) => '- ' + k + '\n    gardé parmi : ' + v.slice(0, 4).join(' || ')).join('\n')));
    await ctx.close();
  }
  fs.writeFileSync(path.join(OUT, 'journal.txt'), J.join('\n')); await nav.close(); process.exit(0);
})().catch((e) => { console.error(e); fs.writeFileSync(path.join(OUT, 'journal.txt'), J.join('\n') + '\n' + e.stack); process.exit(1); });

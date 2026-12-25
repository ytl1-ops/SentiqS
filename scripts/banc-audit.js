// TEMPORAIRE (25/12/2026) — mesures du contre-audit, à retirer avant toute fusion.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const { chromium } = require('playwright');
const [, , CACHE, OUT] = process.argv; const RACINE = path.resolve('web');
const ARTS = JSON.parse(fs.readFileSync(CACHE, 'utf8')).articles || [];
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const J = []; const dire = (...a) => { console.log(...a); J.push(a.join(' ')); };
(async () => {
  await new Promise((ok) => http.createServer((q, r) => { const f = path.join(RACINE, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream', 'content-encoding': 'gzip' }); r.end(zlib.gzipSync(fs.readFileSync(f))); }).listen(8741, ok));
  const jeton = fs.readFileSync('web/SentiqS_Web.html', 'utf8').match(/const COLLECTOR_TOKEN = '([^']+)'/)[1];
  const nav = await chromium.launch({ args: ['--no-sandbox'] });
  for (const lang of ['fr', 'en']) {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: lang === 'en' ? 'en-GB' : 'fr-FR', timezoneId: 'Africa/Abidjan' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => dire(lang + ' ERREUR JS ' + e.message.split('\n')[0]));
    page.on('console', (m) => { if (m.type() === 'error') J.push(lang + ' console ' + m.text().slice(0, 160)); });
    await page.addInitScript((l) => { try { sessionStorage.setItem('sentinel_intro_vue', '1'); localStorage.setItem('sentinel_lang', l); } catch (_) {} }, lang);
    await page.goto('http://localhost:8741/SentiqS_Web.html#collecteur-' + jeton, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(5000);
    await page.evaluate((l) => { if (typeof setLang === 'function') setLang(l); }, lang);
    const t0 = Date.now();
    await page.evaluate((arts) => { try { doCollect = async () => {}; lireCollectePartagee = async () => null; lireTetePartagee = async () => null; } catch (_) {} try { rehydrateArticles(arts); } catch (_) {} _appliquerArticlesPartages(arts); }, ARTS);
    dire(lang + ' cache appliqué : ' + ARTS.length + ' actus en ' + (Date.now() - t0) + ' ms');
    await page.evaluate(() => document.querySelectorAll('[id*="Overlay"],[id*="opup"]').forEach((e) => { e.style.display = 'none'; }));
    if (lang === 'fr') {
      dire(await page.evaluate(() => {
        const r = Object.keys(PAYS_INFO).map((cy) => { const s = calcAlertScore(cy); const a = ALL.filter((x) => x.cy === cy && estRecentReel(x)); return { cy, key: s.key, ev: s.events, n: a.length, graves: a.filter((x) => x.level === 'crit' || x.level === 'high') }; });
        const compte = {}; r.forEach((x) => { compte[x.key] = (compte[x.key] || 0) + 1; });
        const muets = r.filter((x) => !x.n).map((x) => x.cy + ':' + x.key);
        const lignes = r.filter((x) => x.key === 'rouge' || x.key === 'marron').map((x) => x.cy + ' ' + x.key + ' — ' + x.ev.length + ' faits pesés, ' + x.n + ' actus récentes, ' + x.graves.length + ' graves : ' + x.ev.slice(0, 3).map((e) => '[' + (e.date || (e.pubDate ? new Date(e.pubDate).toISOString().slice(0, 10) : '?')) + ' ' + (e.weight || '') + '] ' + String(e.title || e.label || e.desc || '').slice(0, 90)).join(' ; '));
        const graves = ALL.filter((x) => estRecentReel(x) && (x.level === 'crit' || x.level === 'high')).slice(0, 70).map((x) => x.cy + ' ' + x.level + ' ' + x.title.slice(0, 110));
        return 'NIVEAUX ' + JSON.stringify(compte) + '\nSANS ACTU RÉCENTE (' + muets.length + ') ' + muets.join(' ') + '\n' + lignes.join('\n') + '\nACTUS CRITIQUES/ÉLEVÉES\n' + graves.join('\n');
      }));
    }
    for (const vue of ['dashboard', 'flux', 'agenda', 'rapports']) {
      await page.evaluate((v) => switchView(v, document.querySelector('[data-view=' + v + ']')), vue).catch((e) => dire(lang + ' vue ' + vue + ' : ' + e.message.split('\n')[0]));
      await page.waitForTimeout(5000);
      dire(lang + ' ' + vue + ' ' + await page.evaluate((l) => {
        const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
        const petits = [...document.querySelectorAll('button,a[href],input,select,summary,[role=button]')].filter((e) => vis(e) && (e.getBoundingClientRect().height < 32 || e.getBoundingClientRect().width < 32));
        const texte = (document.querySelector('main') || document.body).innerText;
        const autres = texte.split('\n').filter((s) => s.length > 30 && (l === 'fr' ? /\b(the|with|after|says|over|from)\b.*\b(the|of|in|to|and)\b/i : /\b(le|la|les|des|une|est)\b.*\b(le|la|les|des|du|pour)\b/i).test(s));
        return 'débordement ' + (document.documentElement.scrollWidth - innerWidth) + ' px ; petites cibles ' + petits.length + ' (' + [...new Set(petits.map((e) => (e.innerText || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 25)))].slice(0, 12).join(' | ') + ') ; lignes dans l’autre langue ' + autres.length + (autres.length ? ' : ' + autres.slice(0, 5).join(' // ').slice(0, 500) : '') + ' ; hauteur ' + document.documentElement.scrollHeight;
      }, lang));
      await page.screenshot({ path: path.join(OUT, lang + '-' + vue + '.jpg'), type: 'jpeg', quality: 60 });
    }
    await ctx.close();
  }
  fs.writeFileSync(path.join(OUT, 'page.txt'), J.join('\n')); await nav.close(); process.exit(0);
})().catch((e) => { console.error(e); fs.writeFileSync(path.join(OUT, 'page.txt'), J.join('\n') + '\n' + e.stack); process.exit(1); });

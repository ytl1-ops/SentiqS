// TEMPORAIRE (25/12/2026) — vitesse sur mobile, avant/après, à retirer avant toute fusion.
//   node scripts/banc-vitesse.js <dossier web> <étiquette> <cache.json> <sortie> <port>
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), cp = require('node:child_process');
const { chromium } = require('playwright');
const [, , DOSSIER, NOM, CACHE, OUT, PORT] = process.argv; const RACINE = path.resolve(DOSSIER);
const ARTS = JSON.parse(fs.readFileSync(CACHE, 'utf8')).articles || [];
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webm': 'video/webm', '.webp': 'image/webp' };
const J = []; const dire = (...a) => { console.log(...a); J.push(a.join(' ')); };
const med = (t) => t.slice().sort((a, b) => a - b)[Math.floor(t.length / 2)];
const OBS = () => {
  window.__m = { lcp: 0, lcpEl: '', cls: 0, dec: [], longs: [] };
  const nom = (n) => !n ? '?' : (n.nodeType === 3 ? n.parentElement : n);
  const d = (n) => { n = nom(n); return n && n.tagName ? n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (n.classList.length ? '.' + [...n.classList].slice(0, 2).join('.') : '') : '?'; };
  new PerformanceObserver((l) => l.getEntries().forEach((e) => { __m.lcp = e.startTime; __m.lcpEl = d(e.element) + ' ' + Math.round(e.size); })).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (e.hadRecentInput) return; __m.cls += e.value; __m.dec.push(Math.round(e.startTime) + 'ms ' + e.value.toFixed(3) + ' [' + [...((document.getElementById('dashContent') || {}).children || [])].map((c) => d(c) + ':' + Math.round(c.getBoundingClientRect().y) + '/' + Math.round(c.getBoundingClientRect().height) + (c.childElementCount ? '' : ' vide')).join(' ') + '] ' + (e.sources || []).slice(0, 4).map((s) => d(s.node) + ' y' + Math.round(s.previousRect.y) + '>' + Math.round(s.currentRect.y) + ' h' + Math.round(s.previousRect.height) + '>' + Math.round(s.currentRect.height)).join(' , ')); })).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((l) => l.getEntries().forEach((e) => __m.longs.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true });
};
function resumerProfil(p) {
  const self = new Map(), parId = new Map(p.nodes.map((n) => [n.id, n]));
  p.samples.forEach((id, i) => { const n = parId.get(id); if (!n) return; const f = n.callFrame; const c = (f.functionName || '(anonyme)') + ' ' + (f.url || '').split('/').pop().split('?')[0] + ':' + f.lineNumber; self.set(c, (self.get(c) || 0) + (p.timeDeltas[i] || 0)); });
  return [...self].filter(([c]) => !/^\((idle|program)\)/.test(c)).sort((a, b) => b[1] - a[1]).slice(0, 28).map(([c, t]) => '  ' + Math.round(t / 1000) + ' ms ' + c).join('\n');
}
(async () => {
  await new Promise((ok) => http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = path.join(RACINE, u); if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream', 'content-encoding': 'gzip', 'cache-control': 'max-age=300' }); r.end(zlib.gzipSync(fs.readFileSync(f))); }).listen(+PORT, ok));
  const base = 'http://localhost:' + PORT + '/SentiqS_Web.html';
  const jeton = fs.readFileSync(RACINE + '/SentiqS_Web.html', 'utf8').match(/COLLECTOR_TOKEN\s*=\s*["'`]([^"'`]+)["'`]/);
  if (!jeton) throw new Error('COLLECTOR_TOKEN introuvable dans ' + RACINE);
  const nav = await chromium.launch({ args: ['--no-sandbox'] });
  for (const scen of ['visite', 'connecte']) {
    const res = [];
    for (let k = 0; k < 3; k++) {
      const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Africa/Abidjan' });
      const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
      page.on('pageerror', (e) => dire(NOM + ' ERREUR JS ' + e.message.split('\n')[0]));
      await page.addInitScript(() => { try { sessionStorage.setItem('sentinel_intro_vue', '1'); } catch (_) {} });
      await page.addInitScript(OBS);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
      const o = {};
      if (scen === 'visite') {
        await cdp.send('Profiler.start');
        await page.goto(base, { waitUntil: 'load', timeout: 120000 });
        await page.waitForTimeout(8000);
      } else {
        await page.goto(base + '#collecteur-' + jeton[1], { waitUntil: 'load', timeout: 120000 });
        await page.waitForTimeout(6000);
        await page.evaluate(() => { try { doCollect = async () => {}; lireCollectePartagee = async () => null; lireTetePartagee = async () => null; } catch (_) {} __m.longs = []; });
        await cdp.send('Profiler.start');
        o.appliquer = await page.evaluate((arts) => { const sig = signatureCode(); arts.forEach((x) => { x._rv = sig; }); const t = performance.now(); try { rehydrateArticles(arts); } catch (_) {} _appliquerArticlesPartages(arts); return Math.round(performance.now() - t); }, ARTS);
        await page.waitForTimeout(8000);
        for (const v of ['flux', 'agenda', 'dashboard']) {
          o[v] = await page.evaluate(async (vue) => { const t = performance.now(); await switchView(vue, document.querySelector('[data-view=' + vue + ']')); await new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 0))); return Math.round(performance.now() - t); }, v);
          await page.waitForTimeout(2500);
        }
      }
      const { profile } = await cdp.send('Profiler.stop');
      const m = await page.evaluate(() => window.__m);
      o.lcp = Math.round(m.lcp); o.cls = +m.cls.toFixed(3); o.bloque = Math.round(m.longs.reduce((s, [, d]) => s + Math.max(0, d - 50), 0)); o.pire = Math.max(0, ...m.longs.map((x) => x[1]));
      res.push(o);
      if (k === 0) dire('--- ' + NOM + ' ' + scen + ' : LCP ' + m.lcpEl + '\nDécalages :\n  ' + m.dec.slice(0, 8).join('\n  ') + '\nTâches longues : ' + JSON.stringify(m.longs.slice(0, 25)) + '\nFonctions (temps propre, CPU ×4) :\n' + resumerProfil(profile));
      await ctx.close();
    }
    dire('MEDIANE ' + NOM + ' ' + scen + ' ' + JSON.stringify(Object.fromEntries(Object.keys(res[0]).map((c) => [c, med(res.map((r) => r[c]))]))));
  }
  await nav.close();
  // Lighthouse (mobile simulé), trois passages sur la première visite.
  const notes = [];
  for (let k = 0; k < 3; k++) {
    const f = path.join(OUT, 'lh-' + NOM + k + '.json');
    await new Promise((ok) => cp.exec(`npx -y lighthouse@12 ${base} --quiet --only-categories=performance --chrome-flags="--headless=new --no-sandbox" --output=json --output-path=${f}`, { timeout: 180000 }, ok));
    if (!fs.existsSync(f)) continue;
    const r = JSON.parse(fs.readFileSync(f, 'utf8')); const a = r.audits;
    notes.push({ note: Math.round(r.categories.performance.score * 100), fcp: Math.round(a['first-contentful-paint'].numericValue), lcp: Math.round(a['largest-contentful-paint'].numericValue), tbt: Math.round(a['total-blocking-time'].numericValue), cls: +a['cumulative-layout-shift'].numericValue.toFixed(3) });
    if (k === 0) for (const id of ['lcp-breakdown-insight', 'largest-contentful-paint-element', 'layout-shifts', 'cls-culprits-insight', 'render-blocking-insight']) if (a[id] && a[id].details) dire(NOM + ' ' + id + ' ' + JSON.stringify(a[id].details).slice(0, 900));
    fs.rmSync(f);
  }
  if (notes.length) dire('MEDIANE ' + NOM + ' lighthouse ' + JSON.stringify(Object.fromEntries(Object.keys(notes[0]).map((c) => [c, med(notes.map((r) => r[c]))]))) + ' notes ' + notes.map((n) => n.note).join('/'));
  fs.writeFileSync(path.join(OUT, NOM + '.txt'), J.join('\n'));
  process.exit(0);
})().catch((e) => { console.error(e); fs.writeFileSync(path.join(OUT, NOM + '.txt'), J.join('\n') + '\n' + e.stack); process.exit(1); });

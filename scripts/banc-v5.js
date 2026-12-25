// TEMPORAIRE (25/12/2026) — avant/après de la revue des modules, à retirer à la fusion.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const SORTIE = '/tmp/captures', AVANT = '/tmp/avant';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
const servir = (racine, port) => new Promise((ok) => http.createServer((q, r) => {
  const f = path.join(racine, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(port, ok));
const jeton = fs.readFileSync('web/SentiqS_Web.html', 'utf8').match(/const COLLECTOR_TOKEN = '([^']+)'/)[1];
const journal = [];
const dire = (...a) => { console.log(...a); journal.push(a.join(' ')); };
(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  await servir(path.resolve('web'), 8741); await servir(path.join(AVANT, 'web'), 8742);
  const nav = await chromium.launch({ args: ['--no-sandbox'] });
  const ouvrir = async (port, nom) => {
    const page = await nav.newPage({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'fr-FR' });
    page.on('pageerror', (e) => dire('ERREUR ' + nom + ' : ' + e.message));
    await page.goto('http://localhost:' + port + '/SentiqS_Web.html#collecteur-' + jeton, { waitUntil: 'load', timeout: 60000 });
    await page.waitForTimeout(3000);
    return page;
  };
  const apres = await ouvrir(8741, 'après');
  await Promise.race([apres.evaluate(async () => { await detectProxy(); await doCollect(); }).catch((e) => dire('collecte : ' + e.message.split('\n')[0])), apres.waitForTimeout(4 * 60000)]);
  await apres.waitForTimeout(30000);
  const actus = await apres.evaluate(() => JSON.stringify(ALL));
  const tr = await apres.evaluate(() => JSON.stringify(TR_CACHE));
  dire('actus : ' + JSON.parse(actus).length);
  const avant = await ouvrir(8742, 'avant');
  await avant.evaluate(([a, t]) => { ALL = JSON.parse(a); Object.assign(TR_CACHE, JSON.parse(t)); }, [actus, tr]);
  for (const [p, s] of [[avant, 'avant'], [apres, 'apres']]) {
    for (const v of ['dashboard', 'alertes', 'agenda', 'rapports']) {
      try {
        await p.evaluate((vue) => { preTraduireRapport = async () => {}; document.querySelectorAll('[id*="Overlay"],[id*="opup"]').forEach((e) => { e.style.display = 'none'; }); switchView(vue, document.querySelector('.ntab[data-view="' + vue + '"]')); }, v);
        await p.waitForTimeout(6000);
        const info = await p.evaluate((vue) => { const x = document.getElementById('v-' + vue); return 'hauteur ' + Math.max(x.scrollHeight, ...[...x.querySelectorAll('*')].map((e) => e.scrollHeight)) + ' ; sous-onglets ' + [...x.querySelectorAll('.sous-onglet')].map((b) => b.textContent).join('/') + (vue === 'agenda' ? ' ; ' + x.querySelectorAll('.ag-item,.agenda-item,[data-ag]').length + ' entrées' : ''); }, v);
        dire(s + ' ' + v + ' : ' + info);
        await p.screenshot({ path: path.join(SORTIE, s + '-' + v + '.jpg'), type: 'jpeg', quality: 70, fullPage: true });
      } catch (e) { dire('ECHEC ' + s + ' ' + v + ' : ' + e.message.split('\n')[0]); }
    }
  }
  fs.writeFileSync(path.join(SORTIE, 'journal.txt'), journal.join('\n'));
  await nav.close(); process.exit(0);
})().catch((e) => { console.error(e); fs.writeFileSync(path.join(SORTIE, 'journal.txt'), journal.join('\n') + '\n' + e.stack); process.exit(1); });

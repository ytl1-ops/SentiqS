// TEMPORAIRE (25/12/2026) — vérifie l'accueil selon l'heure et « Autour de moi », à retirer à la fusion.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const SORTIE = '/tmp/captures';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
const journal = [];
const dire = (...a) => { console.log(...a); journal.push(a.join(' ')); };
(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const racine = path.resolve('web');
  await new Promise((ok) => http.createServer((q, r) => {
    const f = path.join(racine, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(8741, ok));
  const jeton = fs.readFileSync('web/SentiqS_Web.html', 'utf8').match(/const COLLECTOR_TOKEN = '([^']+)'/)[1];
  const nav = await chromium.launch({ args: ['--no-sandbox'] });
  // Position et nom de lieu simulés : le service réel n'accepte que la position réelle d'un appareil.
  const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1.25, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Africa/Abidjan', geolocation: { latitude: 5.36, longitude: -3.98 }, permissions: ['geolocation'] });
  await ctx.route('https://api.bigdatacloud.net/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"locality":"Cocody","city":"Abidjan","countryCode":"CI"}' }));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => dire('ERREUR ' + e.message));
  await page.goto('http://localhost:8741/SentiqS_Web.html#collecteur-' + jeton, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(3000);
  await Promise.race([page.evaluate(async () => { await detectProxy(); await doCollect(); }).catch((e) => dire('collecte : ' + e.message.split('\n')[0])), page.waitForTimeout(4 * 60000)]);
  await page.waitForTimeout(30000);
  // Une collecte d'atelier peut revenir presque vide : deux reprises au plus.
  for (let k = 0; k < 2 && await page.evaluate(() => ALL.length < 250); k++) {
    dire('collecte reprise, actus : ' + await page.evaluate(() => ALL.length));
    await page.waitForTimeout(60000);
    await Promise.race([page.evaluate(async () => { localStorage.removeItem('sentinel_src_health'); SRC_HEALTH = {}; await doCollect(); }).catch((e) => dire('collecte : ' + e.message.split('\n')[0])), page.waitForTimeout(4 * 60000)]);
    await page.waitForTimeout(30000);
  }
  dire(await page.evaluate(() => {
    const pays = ['CI', 'SN', 'ML', 'BF', 'NG', 'CM', 'KE', 'ZA'];
    return 'actus ' + ALL.length + ' ; ' + pays.map((c) => { const a = ALL.filter((x) => x.cy === c && (x.pubDate || 0) > Date.now() - 7 * 86400000); const t = a.map((x) => SentiqV3.themeProche(x.title)).filter(Boolean); return c + ' ' + a.length + ' actus, ' + t.length + ' pratiques, ' + t.filter((x) => x === 'Carburant').length + ' carburant'; }).join(' | ');
  }));
  await page.evaluate(() => { preTraduireRapport = async () => {}; document.querySelectorAll('[id*="Overlay"],[id*="opup"]').forEach((e) => { e.style.display = 'none'; }); switchView('dashboard', document.querySelector('[data-view=dashboard]')); });
  await page.waitForSelector('#v3Matinee h2', { timeout: 60000 });
  await page.click('#v3Matinee .v3-lieu');
  await page.waitForTimeout(8000);
  dire('bloc : ' + (await page.locator('#v3Matinee').innerText()).replace(/\n+/g, ' / ').slice(0, 1500));
  await page.locator('#v3Matinee').screenshot({ path: path.join(SORTIE, 'autour.jpg'), type: 'jpeg', quality: 75 });
  fs.writeFileSync(path.join(SORTIE, 'journal.txt'), journal.join('\n'));
  await nav.close(); process.exit(0);
})().catch((e) => { console.error(e); fs.writeFileSync(path.join(SORTIE, 'journal.txt'), journal.join('\n') + '\n' + e.stack); process.exit(1); });

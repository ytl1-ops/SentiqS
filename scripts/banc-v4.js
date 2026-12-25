// TEMPORAIRE (25/12/2026) — vérifie « Ma matinée » (lieu, 10 pays, À venir), à retirer à la fusion.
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
  const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Africa/Abidjan', geolocation: { latitude: 5.36, longitude: -3.98 }, permissions: ['geolocation'] });
  let appels = 0;
  await ctx.route('https://api.bigdatacloud.net/**', (r) => { appels++; dire('appel lieu : ' + r.request().url().split('?')[1]); r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"locality":"Cocody","city":"Abidjan"}' }); });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => dire('ERREUR ' + e.message));
  await page.addInitScript(() => localStorage.setItem('sentiqs_mes_pays', JSON.stringify(['BF', 'CI', 'GH', 'GN', 'ML', 'NG', 'NE', 'SN', 'TG'])));
  await page.goto('http://localhost:8741/SentiqS_Web.html#collecteur-' + jeton, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(3000);
  await page.evaluate(() => { preTraduireRapport = async () => {}; document.querySelectorAll('[id*="Overlay"],[id*="opup"]').forEach((e) => { e.style.display = 'none'; }); switchView('dashboard', document.querySelector('[data-view=dashboard]')); });
  await page.waitForSelector('#v3Matinee h2', { timeout: 30000 });
  dire('avant le bouton : ' + await page.textContent('#v3Matinee .v3-date') + ' ; appels ' + appels);
  await page.click('#v3Matinee .v3-lieu');
  await page.waitForTimeout(2000);
  dire('après le bouton : ' + await page.textContent('#v3Matinee .v3-date'));
  await page.click('#v3Matinee .v3-choix summary');
  await page.check('#v3Matinee .v3-choix input[value="BJ"]');
  await page.waitForTimeout(3000);
  dire('10e pays : ' + await page.evaluate(() => { const d = document.querySelector('#v3Matinee .v3-choix'); return 'liste ouverte ' + d.open + ' ; pays ' + document.querySelectorAll('#v3Matinee .v3-pays button').length + ' ; cases grisées ' + d.querySelectorAll('input:disabled').length; }));
  await page.click('#v3Matinee .v3-choix summary');
  await page.waitForTimeout(500);
  dire('à venir : ' + await page.evaluate(() => [...document.querySelectorAll('#v3Matinee ul li')].map((l) => l.textContent).join(' | ')));
  await page.locator('#v3Matinee').screenshot({ path: path.join(SORTIE, 'matinee.jpg'), type: 'jpeg', quality: 80 });
  fs.writeFileSync(path.join(SORTIE, 'journal.txt'), journal.join('\n'));
  await nav.close(); process.exit(0);
})().catch((e) => { console.error(e); fs.writeFileSync(path.join(SORTIE, 'journal.txt'), journal.join('\n') + '\n' + e.stack); process.exit(1); });

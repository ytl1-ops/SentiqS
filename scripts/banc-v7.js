// TEMPORAIRE (25/12/2026) — compare l'agenda avant/après sur la même collecte, à retirer à la fusion.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const SORTIE = '/tmp/captures';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
const journal = [];
const dire = (...a) => { console.log(...a); journal.push(a.join(' ')); };
(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  let racine = path.resolve('web');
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
  const mesurer = async (etiquette) => {
    await page.evaluate(() => { preTraduireRapport = async () => {}; document.querySelectorAll('[id*="Overlay"],[id*="opup"]').forEach((e) => { e.style.display = 'none'; }); });
    await page.evaluate(() => switchView('agenda', document.querySelector('[data-view=agenda]')));
    await page.waitForTimeout(6000);
    dire(etiquette + ' ' + await page.evaluate(async () => {
      const t = await agendaComplet();
      const vus = typeof agendaUtileSurete === 'function' ? t.filter(agendaUtileSurete) : t;
      const par = {}; vus.forEach((e) => { par[e.type] = (par[e.type] || 0) + 1; });
      return 'agenda ' + vus.length + ' ' + JSON.stringify(par) + ' ; lignes à l’écran ' + document.querySelectorAll('#agTl > *').length;
    }));
    await page.screenshot({ path: path.join(SORTIE, etiquette + '-agenda.jpg'), type: 'jpeg', quality: 70 });
    await page.evaluate(() => switchView('dashboard', document.querySelector('[data-view=dashboard]')));
    await page.waitForSelector('#v3Matinee h2', { timeout: 60000 });
    if (await page.locator('#v3Matinee .v3-lieu').count()) await page.click('#v3Matinee .v3-lieu').catch(() => {});
    await page.waitForTimeout(8000);
    dire(etiquette + ' bloc : ' + (await page.locator('#v3Matinee').innerText()).replace(/\n+/g, ' / ').slice(-900));
    await page.evaluate(() => document.querySelectorAll('body *').forEach((e) => { if (['fixed', 'sticky'].includes(getComputedStyle(e).position)) e.style.visibility = 'hidden'; }));
    await page.evaluate(() => { const h = [...document.querySelectorAll('#v3Matinee h3')].find((x) => /après|venir/i.test(x.textContent)); if (h && h.nextElementSibling) { const d = document.createElement('div'); d.id = 'bancVenir'; h.before(d); d.append(h, d.nextElementSibling, d.nextElementSibling.nextElementSibling); d.style.padding = '12px'; } });
    if (await page.locator('#bancVenir').count()) await page.locator('#bancVenir').screenshot({ path: path.join(SORTIE, etiquette + '-venir.jpg'), type: 'jpeg', quality: 80 });
    await page.evaluate(() => document.querySelectorAll('body *').forEach((e) => { e.style.visibility = ''; }));
    await page.locator('#v3Matinee').screenshot({ path: path.join(SORTIE, etiquette + '-accueil.jpg'), type: 'jpeg', quality: 70 });
  };
  await mesurer('apres');
  // Contre-contrôle : les spectacles et chantiers vus dans la collecte, et pourquoi certains manquent.
  dire(await page.evaluate(() => {
    const re = /concert|spectacle|humour|humoriste|th[eé][aâ]tre|gala|showcase|one.man.show|d[eé]dicace|festival|colloque|s[eé]minaire|rentr[eé]e|conseil [eé]conomique|chantier|d[eé]viation|circulation/i;
    const l = ALL.filter((a) => re.test(a.title || ''));
    const r = { pris: [], sansType: [], sansDate: [] };
    l.forEach((a) => {
      const type = typeEvenementDetecte((a.title || '') + ' ' + (a.analysis || ''), a.title || '');
      if (!type) r.sansType.push(a.cy + ' ' + a.title);
      else if (!estAnnonceAgenda(a.title, a.analysis, a.pubDate, type)) r.sansDate.push(a.cy + ' ' + type + ' ' + a.title);
      else r.pris.push(a.cy + ' ' + type + ' ' + a.title);
    });
    return Object.entries(r).map(([k, v]) => k + ' ' + v.length + '\n  ' + v.slice(0, 45).join('\n  ')).join('\n');
  }));
  // Avant : les deux anciens tris rejoués sur les mêmes données, pour une comparaison à l'identique.
  await page.evaluate(() => {
    const TYPES = ['concert', 'festival', 'foire', 'colloque', 'seminaire', 'sportif', 'ceremonie'];
    const MOTS = /concert|festival|championnat|tournoi|\bmatch\b|judo|foot(ball)?\b|\bgala\b|spectacle|arbre de no[eë]l|c[eé]l[eè]bre la naissance/i;
    const tout = agendaComplet;
    agendaComplet = async () => (await tout()).filter((e) => !(e._detecteAuto || e._agent) || !TYPES.includes(e.type) || e.impact !== 'faible');
    window.__venir = () => { const f = agendaComplet; agendaComplet = async () => (await f()).filter((e) => e._calendrier || e.impact === 'haut' || e.impact === 'moyen' || (!TYPES.includes(e.type) && !MOTS.test(e.title || ''))); };
  });
  await page.evaluate(() => window.__venir());
  await mesurer('avant');
  fs.writeFileSync(path.join(SORTIE, 'journal.txt'), journal.join('\n'));
  await nav.close(); process.exit(0);
})().catch((e) => { console.error(e); fs.writeFileSync(path.join(SORTIE, 'journal.txt'), journal.join('\n') + '\n' + e.stack); process.exit(1); });

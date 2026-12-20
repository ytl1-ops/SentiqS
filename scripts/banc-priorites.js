// OUTIL TEMPORAIRE (20/12/2026) : à retirer à la mise en ligne, avec
// .github/workflows/banc-priorites.yml et scripts/banc/fcm-validation.js.
// Banc des priorités de l'audit : Mes sites (réglage, fenêtre, badge, carte
// d'alerte) et délai publication → SentiqS, sur la page servie localement,
// avec le faux Firebase du banc « alerte directe ».
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const FAUX = fs.readFileSync(path.join(__dirname, 'banc/faux-firebase-alerte.js'), 'utf8');
function serveur(racine, port) {
  return new Promise((ok) => {
    const s = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
      const f = path.join(racine, p);
      if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
      const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
      res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    }).listen(port, '127.0.0.1', () => ok(s));
  });
}
async function ouvrir(navig, base, largeur) {
  const ctx = await navig.newContext({ viewport: { width: largeur, height: largeur < 600 ? 844 : 900 }, isMobile: largeur < 600, hasTouch: largeur < 600 });
  const page = await ctx.newPage();
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(String(e.message).slice(0, 160)));
  await page.route('**/*', (r) => {
    const u = r.request().url();
    if (u.endsWith('/js/firebase.js')) return r.fulfill({ status: 200, contentType: 'text/javascript', body: FAUX });
    if (u.startsWith(base)) return r.continue();
    return r.abort();
  });
  await page.addInitScript(() => {
    if (sessionStorage.getItem('banc_init')) return; sessionStorage.setItem('banc_init', '1');
    localStorage.setItem('sentinel_auth_v1', JSON.stringify({ email: 'yoro@exemple.ci', name: 'Banc', role: 'user', loginAt: new Date().toISOString() }));
    localStorage.setItem('BANC_SESSION', JSON.stringify({ id: 'u-banc', email: 'yoro@exemple.ci', email_verified: true, last_sign_in_at: new Date().toISOString() }));
    localStorage.setItem('sentinel_notif_offre_ts', String(Date.now()));
    localStorage.setItem('sentiq_profil_usage:yoro@exemple.ci', 'surete');
  });
  await page.goto(base + '/SentiqS_Web.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(7000);
  // Actus d'essai : 12 actus vues 25 à 50 min après publication, dont deux
  // qui nomment un site du compte.
  await page.evaluate(() => {
    document.querySelectorAll('.pu-ov').forEach((o) => o.remove());
    const src = (SRCS.find((s) => s.cy === 'CI') || SRCS[0]).id;
    const now = Date.now();
    const titres = ['Manifestation dispersée à Yopougon', 'Barrage routier sur l\'axe Abidjan-Bouaké', 'Grève des transporteurs à Korhogo',
      'Incendie au marché de Daloa', 'Enlèvement signalé près de Man', 'Coupure d\'électricité à San-Pédro', 'Affrontements à Bouna',
      'Contrôles renforcés à la frontière nord', 'Accident sur l\'autoroute du Nord', 'Vol à main armée à Cocody', 'Inondations à Abobo', 'Tension à Gagnoa'];
    ALL = titres.map((t, i) => ({ id: 'banc' + i, title: t, cy: 'CI', cat: 'securite', level: i < 2 ? 'high' : 'mod', primary: src, url: 'https://exemple.ci/' + i,
      pubDate: now - (60 + i * 5) * 60000, vu: now - (60 + i * 5) * 60000 + (25 + i * 2) * 60000, analysis: '' }));
    _majUnProfil = () => {};
    _majReglageCompte('sitesAlerte', ['Yopougon', 'Bouaké', 'San-Pédro']);
    _majReglageCompte('alertesSitesSeulement', true);
    _majDonneesTs = now - 12 * 60000;
    dessinerHeureDonnees();
  });
  // Hors réseau, le banc n'a ni registre de sources à jour ni traductions :
  // la règle commune des modules écarterait les actus d'essai. Le banc la
  // court-circuite pour voir la carte du Flux (la page servie n'est pas touchée).
  await page.evaluate(() => { window.__bancModules = actusModules(ALL).length; actusModules = (x) => x; actuLisible = () => true; });
  await page.evaluate(async () => {
    toastQueue = []; document.querySelectorAll('#toastContainer > *').forEach((e) => e.remove());
    fImp = 'all'; fCat = 'all';
    switchView('flux', document.querySelector('.ntab'));
    if (typeof renderFeed === 'function') await renderFeed();
  });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { toastQueue = []; document.querySelectorAll('#toastContainer > *').forEach((e) => e.remove()); });
  return { ctx, page, erreurs };
}
(async () => {
  const sortie = path.join(process.cwd(), 'captures-banc');
  fs.mkdirSync(sortie, { recursive: true });
  const s = await serveur(path.resolve(process.argv[2] || 'web'), 8766);
  const base = 'http://127.0.0.1:8766';
  const navig = await chromium.launch();
  const res = [];
  for (const largeur of [390, 1440]) {
    const tag = largeur < 600 ? 'telephone' : 'ordinateur';
    const { ctx, page, erreurs } = await ouvrir(navig, base, largeur);
    const r = { largeur };
    r.ligneDelai = await page.evaluate(() => { const e = document.getElementById('majDonneesFlux'); return e && !e.hidden ? e.textContent : null; });
    r.badges = await page.evaluate(() => Array.from(document.querySelectorAll('.pres-site')).map((e) => e.textContent.trim()));
    r.cartesFlux = await page.evaluate(() => document.querySelectorAll('[id^="trt-banc"]').length);
    r.vueFlux = await page.evaluate(() => !!document.querySelector('#v-flux.on'));
    r.retenuesParLesModules = await page.evaluate(() => window.__bancModules);
    await page.evaluate(() => { const b = document.querySelector('.pres-site'); if (b) b.scrollIntoView({ block: 'center' }); });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(sortie, tag + '-1-flux.png') });
    r.filtre = await page.evaluate(() => ALL.filter((a) => alerteOuvrePourSites(a, sitesAlerteActuels(), sitesSeulementActuel())).map((a) => a.id));
    await page.evaluate(() => { toastQueue = []; document.querySelectorAll('#toastContainer > *').forEach((e) => e.remove()); toastShowing = false; pushToast({ type: 'alerte', article: ALL[1] }); });
    await page.waitForTimeout(900);
    r.carte = await page.evaluate(() => { const e = document.querySelector('#toastContainer .alerte-pop'); return e ? e.innerText.replace(/\s+/g, ' ').slice(0, 200) : null; });
    await page.screenshot({ path: path.join(sortie, tag + '-2-alerte.png') });
    await page.evaluate(() => { toastQueue = []; document.querySelectorAll('#toastContainer > *').forEach((e) => e.remove()); switchView('params', document.querySelector('#tabParams')); });
    await page.waitForTimeout(500);
    await page.evaluate(() => { if (typeof renderMonAbonnement === 'function') renderMonAbonnement(); const l = Array.from(document.querySelectorAll('.rg-ligne')).find((x) => /Mes sites/.test(x.textContent)); if (l) l.scrollIntoView({ block: 'center' }); });
    await page.waitForTimeout(400);
    r.ligneReglage = await page.evaluate(() => { const l = Array.from(document.querySelectorAll('.rg-ligne')).find((x) => /Mes sites/.test(x.textContent)); return l ? l.innerText.replace(/\s+/g, ' ') : null; });
    await page.screenshot({ path: path.join(sortie, tag + '-3-reglage.png') });
    await page.evaluate(() => { toastQueue = []; document.querySelectorAll('#toastContainer > *').forEach((e) => e.remove()); ouvrirMesSites(); });
    await page.waitForTimeout(400);
    r.fenetre = await page.evaluate(() => { const o = document.getElementById('mesSitesOverlay'); return o ? { liste: o.querySelector('textarea').value, seulement: o.querySelector('#msSeulement').checked } : null; });
    await page.screenshot({ path: path.join(sortie, tag + '-4-mes-sites.png') });
    await page.fill('#msListe', 'Yopougon\nPlateau');
    await page.click('#mesSitesOverlay .pu-btn');
    await page.waitForTimeout(300);
    r.apresEnregistrement = await page.evaluate(() => sitesAlerteActuels());
    r.erreurs = erreurs.slice(0, 5);
    res.push(r);
    await ctx.close();
  }
  console.log(JSON.stringify(res, null, 1));
  await navig.close(); s.close();
})();

// OUTIL TEMPORAIRE (19/12/2026) : à retirer à la mise en ligne, avec
// .github/workflows/banc-alerte-directe.yml et scripts/banc/faux-firebase-alerte.js.
// Banc local : ancienne (main) et nouvelle version, session d'hier, alerte touchée.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const FAUX = fs.readFileSync(path.join(__dirname, 'banc/faux-firebase-alerte.js'), 'utf8');
function serveur(racine, port) {
  return new Promise((ok) => {
    const s = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
      const f = path.join(racine, p);
      if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
      const ext = path.extname(f);
      const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2' };
      res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    }).listen(port, '127.0.0.1', () => ok(s));
  });
}
const JOUR = 864e5;
async function scenario(navig, base, nom, { url = '/SentiqS_Web.html', loginAgeJ = 0.6, authAgeJ = 3, session = true, memo = null, largeur = 390, attendre = 6000, apres } = {}) {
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
  await page.addInitScript(([loginAt, auth, session, memo]) => {
    if (sessionStorage.getItem('banc_init')) return; sessionStorage.setItem('banc_init', '1');
    localStorage.setItem('sentinel_auth_v1', JSON.stringify({ email: 'yoro@exemple.ci', name: 'Banc', role: 'user', loginAt }));
    if (session) localStorage.setItem('BANC_SESSION', JSON.stringify({ id: 'u-banc', email: 'yoro@exemple.ci', email_verified: true, last_sign_in_at: auth }));
    if (memo) localStorage.setItem('sentiq_adresse_connexion', memo);
    localStorage.setItem('sentinel_notif_offre_ts', String(Date.now()));
  }, [new Date(Date.now() - loginAgeJ * JOUR).toISOString(), new Date(Date.now() - authAgeJ * JOUR).toISOString(), session, memo]);
  await page.goto(base + url, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(attendre);
  const etat = async () => page.evaluate(() => ({
    connexionVisible: !document.getElementById('authOverlay').classList.contains('hidden'),
    introVisible: (() => { const o = document.getElementById('introVideoOverlay'); return !!o && !o.classList.contains('hidden') && getComputedStyle(o).display !== 'none'; })(),
    vueFlux: !!document.querySelector('#v-flux.on'),
    adresse: location.pathname + location.search,
    champEmail: document.getElementById('loginEmail').value,
    lienAutre: (() => { const l = document.getElementById('loginOublierAdresse'); return l ? getComputedStyle(l).display : 'absent'; })(),
    signOut: window.__bancSignOut || 0,
    toasts: Array.from(document.querySelectorAll('#toastContainer > *')).map((e) => e.innerText.replace(/\s+/g, ' ').slice(0, 90)),
  }));
  const r = { nom, avant: await etat() };
  if (apres) r.apres = await apres(page, etat);
  r.erreurs = erreurs.slice(0, 5);
  await page.screenshot({ path: path.join(process.cwd(), 'captures-banc', nom + '.png') });
  await ctx.close();
  return r;
}
(async () => {
  fs.mkdirSync(path.join(process.cwd(), 'captures-banc'), { recursive: true });
  const [rep, ...noms] = process.argv.slice(2);
  const s = await serveur(path.resolve(rep), 8765);
  const base = 'http://127.0.0.1:8765';
  const navig = await chromium.launch();
  const out = [];
  const tag = noms[0] || 'version';
  out.push(await scenario(navig, base, tag + '-1-session-hier'));
  out.push(await scenario(navig, base, tag + '-2-alerte-actu-absente', { url: '/SentiqS_Web.html?actu=inconnue123', attendre: 4000,
    apres: async (page, etat) => { await page.waitForTimeout(22000); return etat(); } }));
  out.push(await scenario(navig, base, tag + '-3-session-31j', { loginAgeJ: 31, memo: 'yoro@exemple.ci' }));
  out.push(await scenario(navig, base, tag + '-4-deconnexion', { largeur: 1440,
    apres: async (page, etat) => { await page.evaluate(() => doLogout()); await page.waitForTimeout(800); return etat(); } }));
  out.push(await scenario(navig, base, tag + '-5-autre-adresse', { session: false, memo: 'yoro@exemple.ci', largeur: 390,
    apres: async (page, etat) => { const l = page.locator('#loginOublierAdresse'); if (await l.isVisible()) await l.click(); await page.waitForTimeout(300); return etat(); } }));
  console.log(JSON.stringify(out, null, 1));
  await navig.close(); s.close();
})();

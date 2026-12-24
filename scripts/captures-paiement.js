// Captures avant/après du parcours « compte expiré », avec une fausse base :
// aucun compte réel, aucun paiement, aucune requête hors de la machine.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const [avant, apres, sortie] = process.argv.slice(2);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
function servir(racine, port) {
  const s = http.createServer((req, res) => {
    const f = path.join(racine, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => s.listen(port, () => ok(s)));
}
function fausseBase() {
  const tables = { profiles: [{ id: 'u1', email: 'client@exemple.test', role: 'user', status: 'active',
    data: { name: 'Client essai', plan: 'gratuit', planSouhaite: 'pro', createdAt: new Date(Date.now() - 10 * 864e5).toISOString() } }],
    paiements_declares: [], moyens_paiement: [] };
  const q = (t) => { const f = []; let op = 'select', v, un = false; const a = {
    select: () => a, order: () => a, limit: () => a, eq: (c, x) => { f.push([c, x]); return a; }, maybeSingle: () => { un = true; return a; },
    insert: (x) => { op = 'insert'; v = x; return a; }, update: (x) => { op = 'update'; v = x; return a; }, upsert: (x) => { op = 'insert'; v = x; return a; },
    then: (ok, ko) => { const l = (tables[t] = tables[t] || []); let d = l.filter((r) => f.every(([c, x]) => r[c] === x));
      if (op === 'insert') l.push(Object.assign({ id: 'n' + l.length }, v)); if (op === 'update') d.forEach((r) => Object.assign(r, v));
      return Promise.resolve({ data: un ? d[0] || null : d, error: null }).then(ok, ko); } }; return a; };
  const user = { id: 'u1', email: 'client@exemple.test' };
  const base = { from: q, auth: { getSession: async () => ({ data: { session: { user } }, error: null }), signOut: async () => { window.__deconnecte = true; return {}; }, onAuthStateChange() {} } };
  window.getClientFirebase = () => base;
  window._clientPaiement = () => base;
}
(async () => {
  fs.mkdirSync(sortie, { recursive: true });
  const s1 = await servir(path.resolve(avant), 8741), s2 = await servir(path.resolve(apres), 8742);
  const nav = await chromium.launch(); const bilan = [];
  for (const [ecran, viewport] of [['telephone', { width: 390, height: 844 }], ['ordinateur', { width: 1280, height: 800 }]]) {
    for (const [etat, port] of [['avant', 8741], ['apres', 8742]]) {
      for (const langue of etat === 'apres' ? ['fr', 'en'] : ['fr']) {
        const page = await nav.newPage({ viewport, serviceWorkers: 'block' }); const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(e.message));
        await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
        await page.goto(`http://localhost:${port}/SentiqS_Web.html`, { waitUntil: 'load' });
        await page.waitForTimeout(2500);
        await page.evaluate(() => { const s = document.getElementById('introVideoSkip'); if (s) s.click(); });
        await page.waitForTimeout(1000);
        await page.evaluate(`(${fausseBase})()`);
        await page.evaluate(async (l) => { setLang(l); await _ouvrirSessionDepuisCompte({ id: 'u1', email: 'client@exemple.test' });
          const s = document.getElementById('introVideoSkip'); if (s) s.click(); }, langue);
        await page.waitForTimeout(1500);
        const nom = `${ecran}-${etat}${langue === 'en' ? '-en' : ''}`;
        await page.screenshot({ path: path.join(sortie, nom + '.png') });
        const r = { nom, erreurs };
        if (etat === 'apres') {
          r.texte = await page.evaluate(() => document.getElementById('paiementPanel').innerText);
          r.deborde = await page.evaluate(() => { const b = document.querySelector('#paiementPanel .admin-box'); return b.scrollWidth > b.clientWidth + 1; });
          r.inerte = await page.evaluate(() => !!document.getElementById('paiementPanel').closest('[inert]'));
          await page.fill('#pdReference', 'ESSAI-123'); await page.click('#pdEnvoyer'); await page.waitForTimeout(800);
          r.message = await page.innerText('#pdMsg');
          await page.locator('#pdExpireActions').scrollIntoViewIfNeeded();
          await page.screenshot({ path: path.join(sortie, nom + '-declare.png') });
          await page.click('#pdExpireActions button >> nth=1'); await page.waitForTimeout(500);
          r.retourConnexion = await page.evaluate(() => window.__deconnecte === true && document.getElementById('paiementPanel').classList.contains('hidden'));
        }
        bilan.push(r); await page.close();
      }
    }
  }
  fs.writeFileSync(path.join(sortie, 'bilan.json'), JSON.stringify(bilan, null, 1));
  await nav.close(); s1.close(); s2.close();
})().catch((e) => { console.error(e); process.exit(1); });

// Bouton Retour et touche retour du téléphone, sur chaque module.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const WEB = process.cwd() + '/avant/web';
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
setTimeout(() => { console.log('ARRET délai'); process.exit(0); }, 170000);
(async () => {
  const b = await chromium.launch();
  fs.mkdirSync('/tmp/m', { recursive: true });
  for (const [nom, opts] of [['tel', { viewport: { width: 360, height: 720 }, isMobile: true, hasTouch: true }], ['pc', { viewport: { width: 1280, height: 800 } }]]) {
    const p = await b.newPage(opts);
    p.on('pageerror', (e) => console.log('ERREUR', e.message.slice(0, 160)));
    await p.route('**/*', (r) => {
      const u = new URL(r.request().url());
      if (u.hostname !== 'app.local') return r.abort();
      const f = path.join(WEB, decodeURIComponent(u.pathname));
      if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return r.fulfill({ status: 404, body: '' });
      r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    });
    await p.addInitScript(() => { localStorage.setItem('sentinel_theme_choix', 'light'); });
    await p.goto('http://app.local/SentiqS_Web.html');
    await p.waitForTimeout(2500);
    await p.getByRole('button', { name: 'Passer' }).click({ timeout: 2000 }).catch(() => {});
    await p.waitForFunction(() => typeof SRCS !== 'undefined', null, { timeout: 30000 });
    await p.evaluate(() => { document.querySelectorAll('#authOverlay, #splash, .splash').forEach((e) => e.remove()); document.body.classList.remove('auth-lock', 'locked'); });
    await p.waitForTimeout(1000);
    for (const v of ['flux', 'alertes']) { await p.evaluate((v) => allerModule(v), v); await p.waitForTimeout(700); }
    await p.waitForTimeout(1500);
    await p.screenshot({ type: 'jpeg', quality: 60, path: '/tmp/m/avant-' + nom + '.jpg' });
    console.log(nom, 'avant pris');
    await p.close();
  }
  await b.close();
  process.exit(0);
})().catch((e) => { console.log('ECHEC', e.message); process.exit(0); });

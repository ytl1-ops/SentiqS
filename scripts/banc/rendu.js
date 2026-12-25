const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const WEB = process.cwd() + '/essai/web';
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'light' });
  const erreurs = [];
  p.on('pageerror', (e) => erreurs.push(e.message));
  await p.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'app.local') return r.abort();
    const f = path.join(WEB, decodeURIComponent(u.pathname));
    if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await p.addInitScript(() => localStorage.setItem('sentiqs_mes_pays', JSON.stringify(['BF', 'CI', 'GH', 'GN', 'LR', 'NE'])));
  await p.goto('http://app.local/SentiqS_Web.html');
  await p.waitForTimeout(4000);
  await p.getByText('Passer').click({ timeout: 3000 }).catch(() => {});
  await p.waitForTimeout(3000);
  const cle = await p.evaluate(() => { const s = document.documentElement.innerHTML.match(/CLE_PAYS = '([^']+)'/); return s && s[1]; });
  await p.evaluate(async () => {
    document.querySelectorAll('#authOverlay, #splash, .splash').forEach((e) => e.remove());
    document.body.classList.remove('auth-lock', 'locked');
    const h = Date.now() - 3600000;
    const f = (cy, level, src, title, i) => ({ id: 'x' + i, cy, level, src, title, analysis: '', url: 'https://exemple.test/' + i, pubDate: h - i * 60000, lang: 'fr', cat: 'securite' });
    ALL = dedupliquerArticles([
      f('BF', 'crit', 'Gouvernement de transition', 'SOLIDARITÉ : LE DIRECTEUR GÉNÉRAL DE LA POLICE NATIONALE AU CHEVET DES FAMILLES DES POLICIERS TOMBÉS AU COURS DES ATTAQUES TERRORISTES', 1),
      f('GN', 'crit', 'Mediaguinee', 'Gbessia Port 1 : un diplômé en droit de 37 ans retrouvé mort dans le magasin familial', 2),
      f('CI', 'high', 'Fraternité Matin', 'Grève des transporteurs : la circulation perturbée à Abidjan', 3),
    ]);
    await SentiqV3.remplirMatinee();
  });
  await p.waitForTimeout(1500);
  const z = await p.$('#v3Matinee');
  console.log('cle', cle, 'bloc', !!z);
  if (z) await z.evaluate((e) => e.scrollIntoView());
  await p.screenshot({ path: '/tmp/m/haut.png' });
  await p.evaluate(() => SentiqV3.aller('v3Retenir'));
  await p.waitForTimeout(800);
  await p.screenshot({ path: '/tmp/m/retenir.png' });
  await p.evaluate(() => { window.scrollTo(0, 0); document.querySelector('#v3Matinee .v3-actions .v3-principal').click(); });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: '/tmp/m/envoi.png' });
  await p.keyboard.press('Escape');
  const n = await p.evaluate(async () => { const tout = await agendaComplet(); const v = await agendaVeille(); return { agenda: tout.length, veille: tout.filter((e) => String(e.id).startsWith('veille-')).length, moisson: v.length }; });
  console.log('agenda', JSON.stringify(n));
  await p.evaluate(() => { switchView('agenda', document.querySelector('[data-view=agenda]')); window.scrollTo(0, 0); });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: '/tmp/m/agenda.png' });
  console.log(erreurs.slice(0, 8));
  await b.close();
})();

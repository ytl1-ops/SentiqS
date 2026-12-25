// Rendu de chaque module sur téléphone, avec de vraies actus lues à l'instant.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const WEB = process.cwd() + '/essai/web', OUT = '/tmp/m';
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp4': 'video/mp4' };
const PAYS = ['BF', 'CI', 'GH', 'GN', 'SN', 'ML'];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const erreurs = [];
  p.on('pageerror', (e) => erreurs.push('page: ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource|net::/.test(m.text())) erreurs.push('console: ' + m.text().slice(0, 160)); });
  await p.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'app.local') return r.abort();
    const f = path.join(WEB, decodeURIComponent(u.pathname));
    if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await p.addInitScript((pays) => { localStorage.setItem('sentinel_theme_choix', 'light'); localStorage.setItem('sentiqs_mes_pays', JSON.stringify(pays)); }, PAYS);
  await p.goto('http://app.local/SentiqS_Web.html');
  await p.waitForTimeout(3000);
  await p.getByText('Passer').click({ timeout: 3000 }).catch(() => {});
  await p.waitForTimeout(2000);
  // Vraies actus : les flux du registre des pays suivis, lus maintenant.
  const srcs = await p.evaluate((pays) => SRCS.filter((s) => pays.includes(s.cy) && /^https:/.test(s.rss || '') && !/google|bing|gdelt|reliefweb/.test(s.rss)), PAYS);
  const flux = await Promise.all(srcs.map(async (s) => {
    try { const r = await fetch(s.rss, { headers: { 'User-Agent': 'SentiqSBot/1.0 (+https://sentiqs-235ce.web.app; veille)' }, signal: AbortSignal.timeout(10000) }); return r.ok ? { s, xml: await r.text() } : null; } catch (_) { return null; }
  }));
  const n = await p.evaluate(async (liste) => {
    document.querySelectorAll('#authOverlay, #splash, .splash').forEach((e) => e.remove());
    document.body.classList.remove('auth-lock', 'locked');
    let tous = [];
    for (const { s, xml } of liste) { try { tous = tous.concat(parseRSS(xml, s).slice(0, 25)); } catch (_) {} }
    ALL = dedupliquerArticles(tous.filter((a) => estRecentReel(a)));
    try { if (typeof renderFeed === 'function') renderFeed(); if (typeof updStats === 'function') updStats(); await SentiqV3.remplirMatinee(); } catch (e) { return 'erreur ' + e.message; }
    return ALL.length;
  }, flux.filter(Boolean));
  console.log('actus', n, 'flux lus', flux.filter(Boolean).length + '/' + srcs.length);
  const bilan = {};
  async function photo(nom) {
    await p.waitForTimeout(1800);
    await p.screenshot({ path: OUT + '/' + nom + '.jpg', type: 'jpeg', quality: 70 });
    bilan[nom] = await p.evaluate(() => {
      const vus = document.querySelector('.view.on') || document.body;
      const titres = [...vus.querySelectorAll('h1,h2,h3,h4,strong,a,.ct,.title,.titre')].filter((e) => e.offsetParent).map((e) => e.textContent.trim()).filter((t) => t.length > 25);
      const cries = titres.filter((t) => typeof titreCrie === 'function' && titreCrie(t)).slice(0, 4);
      const doubles = titres.filter((t, i) => titres.indexOf(t) !== i).slice(0, 4);
      const petits = [...vus.querySelectorAll('button,a,select,input')].filter((e) => e.offsetParent && (e.getBoundingClientRect().height < 32)).map((e) => (e.textContent || e.getAttribute('aria-label') || e.id || e.tagName).trim().slice(0, 30));
      const morts = [...vus.querySelectorAll('a[href]')].filter((a) => a.offsetParent && /^(#)?$/.test(a.getAttribute('href')) && !a.onclick).length;
      return { deborde: document.documentElement.scrollWidth - innerWidth, hauteur: document.documentElement.scrollHeight, cries, doubles, petits: petits.length, exemplesPetits: petits.slice(0, 6), liensMorts: morts, texte: (vus.innerText || '').slice(0, 500) };
    });
  }
  await p.evaluate(() => window.scrollTo(0, 0)); await photo('01-situation');
  await p.evaluate(() => window.scrollTo(0, 1500)); await photo('02-situation-bas');
  const vues = ['alertes', 'flux', 'recherche', 'analyse', 'agenda', 'rapports', 'params'];
  let i = 3;
  for (const v of vues) {
    const ok = await p.evaluate((v) => { try { switchView(v, document.querySelector('.ntab[data-view="' + v + '"]')); window.scrollTo(0, 0); return true; } catch (e) { return e.message; } }, v);
    if (ok !== true) { erreurs.push(v + ': ' + ok); continue; }
    await photo(String(i).padStart(2, '0') + '-' + v); i++;
    await p.evaluate(() => window.scrollTo(0, 900)); await photo(String(i).padStart(2, '0') + '-' + v + '-bas'); i++;
  }
  await p.evaluate(() => { switchView('dashboard'); const a = ALL.find((x) => x.level === 'crit') || ALL[0]; if (a) showDet(a.id); });
  await photo(String(i++).padStart(2, '0') + '-fiche');
  await p.keyboard.press('Escape'); await p.evaluate(() => { document.querySelectorAll('.modal.on,.overlay.on').forEach((e) => e.classList.remove('on')); SentiqV3.ouvrirModeCrise('BF'); });
  await photo(String(i++).padStart(2, '0') + '-crise');
  await p.evaluate(() => { SentiqV3.fermerModeCrise(); setLang('en'); });
  await p.waitForTimeout(3000); await p.evaluate(() => { switchView('dashboard'); window.scrollTo(0, 0); });
  await photo(String(i++).padStart(2, '0') + '-anglais');
  await p.evaluate(() => { switchView('agenda', document.querySelector('.ntab[data-view="agenda"]')); window.scrollTo(0, 0); });
  await p.waitForTimeout(2500);
  await photo(String(i++).padStart(2, '0') + '-agenda-en');
  const suite = await p.evaluate(() => { const b = document.querySelector('.ag-suite'); const avant = document.querySelectorAll('#agTl > *').length; if (b) b.click(); return { bouton: !!b, avant, apres: document.querySelectorAll('#agTl > *').length, titre: (document.querySelector('.ag-suite') || {}).textContent || '' }; });
  console.log('suite', JSON.stringify(suite));
  fs.writeFileSync(OUT + '/bilan.json', JSON.stringify({ erreurs: [...new Set(erreurs)].slice(0, 30), bilan }, null, 1));
  console.log('fini', Object.keys(bilan).length);
  await b.close();
})().catch((e) => { console.log('ECHEC', e.message); process.exit(0); });

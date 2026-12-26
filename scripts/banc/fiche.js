// Contrôle ciblé sur téléphone : accueil et agenda, chaque bouton fait ce qu'il dit.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const WEB = process.cwd() + '/essai/web';
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
(async () => {
  setTimeout(() => { console.log('ARRET délai'); process.exit(0); }, 150000);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 360, height: 720 }, isMobile: true, hasTouch: true });
  p.on('pageerror', (e) => console.log('ERREUR', e.message.slice(0, 200)));
  await p.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'app.local') return r.abort();
    const f = path.join(WEB, decodeURIComponent(u.pathname));
    if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await p.addInitScript(() => { localStorage.setItem('sentinel_theme_choix', 'light'); localStorage.setItem('sentiqs_mes_pays', JSON.stringify(['BF', 'CI', 'GH', 'GN', 'LR', 'NE'])); });
  const charger = async () => {
    await p.goto('http://app.local/SentiqS_Web.html');
    await p.waitForTimeout(3000);
    await p.getByRole('button', { name: 'Passer' }).click({ timeout: 2000 }).catch(() => {});
    await p.waitForFunction(() => typeof SRCS !== 'undefined', null, { timeout: 30000 });
  };
  await charger();
  const srcs = await p.evaluate(() => SRCS.filter((s) => /^https:/.test(s.rss || '') && !/google|bing|gdelt|reliefweb/.test(s.rss)).sort((a, b) => b.score - a.score).slice(0, 140));
  const flux = (await Promise.all(srcs.map(async (s) => { try { const r = await fetch(s.rss, { headers: { 'User-Agent': 'SentiqSBot/1.0 (+https://sentiqs-235ce.web.app; veille)' }, signal: AbortSignal.timeout(10000) }); return r.ok ? { s, xml: await r.text() } : null; } catch (_) { return null; } }))).filter(Boolean);
  const remplir = () => p.evaluate(async (liste) => {
    document.querySelectorAll('#authOverlay, #splash, .splash').forEach((e) => e.remove());
    document.body.classList.remove('auth-lock', 'locked');
    let tous = [];
    for (const { s, xml } of liste) { try { tous = tous.concat(parseRSS(xml, s).slice(0, 20)); } catch (_) {} }
    ALL = dedupliquerArticles(tous.filter((a) => estRecentReel(a)));
    marquerDoublonsEntrePays(ALL); renderFeed(); updStats(); await SentiqV3.remplirMatinee(); await renderDashboard();
    return ALL.length;
  }, flux);
  console.log('actus', await remplir());
  await p.waitForTimeout(2500);
  const accueil = async () => { await p.evaluate(() => { document.querySelectorAll('.share-menu,.env-menu').forEach((e) => e.remove()); try { fermerAssistant(true); } catch (_) {} switchView('dashboard', document.querySelector('.ntab[data-view="dashboard"]')); window.scrollTo(0, 0); }); await p.waitForTimeout(2000); };
  const vue = () => p.evaluate(() => (document.querySelector('.view.on') || {}).id);
  const toucher = async (lib, sel, apres) => {
    try { await p.click(sel, { timeout: 4000 }); await p.waitForTimeout(1500); console.log(lib, '->', await apres()); }
    catch (e) { console.log(lib, '!!', e.message.split('\n').filter((l) => /intercepts|not visible|Timeout/.test(l)).slice(0, 2).join(' ').slice(0, 200)); }
  };
  const sonder = async (w) => {
    await p.setViewportSize({ width: w, height: 720 });
    await p.evaluate(() => { const o = document.getElementById('vuePaysOverlay'); if (o) o.remove(); switchView('dashboard', document.querySelector('.ntab[data-view="dashboard"]')); });
    await p.waitForTimeout(1500);
    await p.click('#v3Matinee > .v3-pays button >> nth=0'); await p.waitForTimeout(2000);
    console.log(w, await p.evaluate(() => { const o = document.getElementById('vuePaysOverlay'), x = o.querySelector('.vp-entete .vp-fermer'), bt = o.querySelector('.vp-entete button:not(.vp-fermer)'), r = (e) => { const c = e.getBoundingClientRect(); return [c.left, c.top, c.width, c.height].map(Math.round).join(','); }; const c = x.getBoundingClientRect(), t = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2); return 'croix ' + r(x) + ' partager ' + r(bt) + ' au centre de la croix : ' + t.tagName + ' ' + t.className + ' | ' + bt.parentElement.scrollWidth + ' ' + getComputedStyle(bt, '::after').content + ' ' + getComputedStyle(bt).margin; }));
    fs.writeFileSync('/tmp/m/fiche-' + w + '.jpg', await p.screenshot({ type: 'jpeg', quality: 70, clip: { x: 0, y: 0, width: w, height: 260 } }));
  };
  fs.mkdirSync('/tmp/m', { recursive: true });
  for (const w of [320, 360, 412]) {
    await sonder(w);
    console.log(w, await p.evaluate(() => {
      const d = document.documentElement, o = document.getElementById('vuePaysOverlay'), wd = (e) => Math.round(e.getBoundingClientRect().width);
      const larges = [...o.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > screen.width + 2 && ![...e.children].some((c) => c.getBoundingClientRect().right > screen.width + 2)).slice(0, 6).map((e) => e.tagName + '.' + e.className + ' de ' + (e.parentElement.className || e.parentElement.tagName) + ' droite ' + Math.round(e.getBoundingClientRect().right));
      return 'écran ' + screen.width + ' innerWidth ' + innerWidth + ' clientWidth ' + d.clientWidth + ' scrollWidth ' + d.scrollWidth + ' fiche ' + wd(o) + '/' + wd(o.firstElementChild) + ' entete ' + wd(o.querySelector('.vp-entete')) + ' || ' + larges.join(' ; ');
    }));
    await p.evaluate(() => document.getElementById('vuePaysOverlay').remove());
    console.log(w, 'sans la fiche :', await p.evaluate(() => 'innerWidth ' + innerWidth + ' scrollWidth ' + document.documentElement.scrollWidth));
  }
  await b.close();
})().catch((e) => { console.log('ECHEC', e.message); process.exit(0); });

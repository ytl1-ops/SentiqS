// Inventaire : rubriques de chaque module et actus qui y reviennent deux fois.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const WEB = process.cwd() + '/' + (process.env.DOSSIER || 'essai') + '/web', OUT = process.env.SORTIE || '/tmp/m';
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
const PAYS = ['BF', 'CI', 'GH', 'GN', 'SN', 'ML'];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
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
  const srcs = await p.evaluate(() => SRCS.filter((s) => /^https:/.test(s.rss || '') && !/google|bing|gdelt|reliefweb/.test(s.rss)).sort((a, b) => b.score - a.score).slice(0, 140));
  const flux = await Promise.all(srcs.map(async (s) => {
    try { const r = await fetch(s.rss, { headers: { 'User-Agent': 'SentiqSBot/1.0 (+https://sentiqs-235ce.web.app; veille)' }, signal: AbortSignal.timeout(10000) }); return r.ok ? { s, xml: await r.text() } : null; } catch (_) { return null; }
  }));
  console.log('actus', await p.evaluate(async (liste) => {
    document.querySelectorAll('#authOverlay, #splash, .splash').forEach((e) => e.remove());
    document.body.classList.remove('auth-lock', 'locked');
    let tous = [];
    for (const { s, xml } of liste) { try { tous = tous.concat(parseRSS(xml, s).slice(0, 20)); } catch (_) {} }
    ALL = dedupliquerArticles(tous.filter((a) => estRecentReel(a)));
    try { marquerDoublonsEntrePays(ALL); renderFeed(); updStats(); await SentiqV3.remplirMatinee(); if (typeof renderDashboard === 'function') await renderDashboard(); } catch (e) { return 'erreur ' + e.message; }
    return ALL.length;
  }, flux.filter(Boolean)));
  console.log('PAIRE', await p.evaluate(() => JSON.stringify(ALL.filter((a) => /orientale/i.test(a.title)).map((a) => ({ id: a.id, cy: a.cy, p: a.primary, t: a.title, d: a.pubDate, r: a._repliEntrePays, n: titreNormalise(a.title).length, m: motsSignificatifs(a.title).length })))));
  const bilan = {};
  for (const v of ['dashboard', 'alertes', 'flux', 'analyse', 'agenda', 'rapports']) {
    await p.evaluate((v) => { switchView(v, document.querySelector('.ntab[data-view="' + v + '"]')); window.scrollTo(0, 0); }, v);
    await p.waitForTimeout(3500);
    await p.screenshot({ path: OUT + '/' + v + '.jpg', type: 'jpeg', quality: 55, fullPage: v === 'dashboard' });
    bilan[v] = await p.evaluate(() => {
      const vue = document.querySelector('.view.on');
      vue.querySelectorAll('details').forEach((d) => { d.open = true; });
      const net = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      const rubriques = [], items = [];
      let rub = '(haut)';
      for (const e of vue.querySelectorAll('*')) {
        if (!e.offsetParent && e.tagName !== 'SUMMARY') continue;
        const txt = (e.textContent || '').replace(/\s+/g, ' ').trim();
        if (/^(H1|H2|H3|SUMMARY)$/.test(e.tagName) || /(^| )(vm-hd|sec-t|card-title|bloc-titre)( |$)/.test(e.className)) { if (txt && txt.length < 90 && rubriques[rubriques.length - 1] !== txt) { rubriques.push(txt); rub = txt; } continue; }
        if (e.children.length > 1 || txt.length < 40 || txt.length > 220) continue;
        items.push({ rub, t: txt.slice(0, 140), c: net(txt) });
      }
      const mots = (c) => new Set(c.split(' ').filter((m) => m.length > 3));
      const vus = [], doubles = [];
      for (const it of items.slice(0, 700)) {
        const m = mots(it.c);
        if (m.size < 4) continue;
        const d = vus.find((x) => { let n = 0; m.forEach((w) => { if (x.m.has(w)) n++; }); return x.it.c === it.c || n / (m.size + x.m.size - n) >= 0.6; });
        if (d) doubles.push([d.it.rub, it.rub, it.t]); else vus.push({ m, it });
      }
      const paires = {};
      doubles.forEach(([a, b]) => { const k = a + ' | ' + b; paires[k] = (paires[k] || 0) + 1; });
      return { rubriques: rubriques.slice(0, 40), nbItems: items.length, nbDoubles: doubles.length, paires, exemples: doubles.slice(0, 14) };
    });
  }
  await p.evaluate(() => switchView('dashboard', document.querySelector('.ntab[data-view="dashboard"]')));
  await p.waitForTimeout(3000);
  for (const [nom, sel] of [['tension', '.dash-resume'], ['veille', '#veilleMoment, .veille-moment']]) {
    const h = await p.$(sel); if (h) await h.screenshot({ path: OUT + '/bloc-' + nom + '.png' });
  }
  await p.evaluate(() => switchView('agenda', document.querySelector('.ntab[data-view="agenda"]')));
  await p.waitForTimeout(3500);
  await p.screenshot({ path: OUT + '/agenda-long.jpg', type: 'jpeg', quality: 60, clip: { x: 0, y: 0, width: 390, height: 2600 }, fullPage: true });
  fs.writeFileSync(OUT + '/inv.json', JSON.stringify(bilan, null, 1));
  console.log('fini');
  await b.close();
})().catch((e) => { console.log('ECHEC', e.message); process.exit(0); });

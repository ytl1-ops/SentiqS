// Qu'est-ce qui dépasse la largeur du téléphone ? (essai et en ligne)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
setTimeout(() => { console.log('ARRET délai'); process.exit(0); }, 150000);
(async () => {
  const srcsFlux = [];
  const b = await chromium.launch();
  for (const [nom, dossier] of [['essai', '/essai/web'], ['enligne', '/avant/web']]) {
    const WEB = process.cwd() + dossier;
    const p = await b.newPage({ viewport: { width: 360, height: 720 }, hasTouch: true });
    await p.route('**/*', (r) => {
      const u = new URL(r.request().url());
      if (u.hostname !== 'app.local') return r.abort();
      const f = path.join(WEB, decodeURIComponent(u.pathname));
      if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return r.fulfill({ status: 404, body: '' });
      r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    });
    await p.addInitScript(() => { localStorage.setItem('sentinel_theme_choix', 'light'); localStorage.setItem('sentiqs_mes_pays', JSON.stringify(['BF', 'CI', 'GH', 'GN', 'LR', 'NE'])); });
    await p.goto('http://app.local/SentiqS_Web.html');
    await p.waitForTimeout(3000);
    await p.getByRole('button', { name: 'Passer' }).click({ timeout: 2000 }).catch(() => {});
    await p.waitForFunction(() => typeof SRCS !== 'undefined', null, { timeout: 30000 });
    if (!srcsFlux.length) {
      const srcs = await p.evaluate(() => SRCS.filter((s) => /^https:/.test(s.rss || '') && !/google|bing|gdelt|reliefweb/.test(s.rss)).sort((a, b) => b.score - a.score).slice(0, 140));
      srcsFlux.push(...(await Promise.all(srcs.map(async (s) => { try { const r = await fetch(s.rss, { headers: { 'User-Agent': 'SentiqSBot/1.0 (+https://sentiqs-235ce.web.app; veille)' }, signal: AbortSignal.timeout(10000) }); return r.ok ? { s, xml: await r.text() } : null; } catch (_) { return null; } }))).filter(Boolean));
    }
    const mesure = (etape) => p.evaluate((etape) => {
      const W = document.documentElement.clientWidth;
      const defile = (e) => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(a).overflowX)) return true; return false; };
      const hors = [...document.body.querySelectorAll('*')].filter((e) => { const c = e.getBoundingClientRect(); return c.width && c.right > W + 1 && !defile(e); });
      const tetes = hors.filter((e) => !hors.includes(e.parentElement)).slice(0, 5).map((e) => e.tagName + '#' + e.id + '.' + e.className + ' de ' + (e.parentElement.id || e.parentElement.className) + ' ' + Math.round(e.getBoundingClientRect().left) + '-' + Math.round(e.getBoundingClientRect().right) + ' ' + getComputedStyle(e).position);
      return etape + ' page ' + document.documentElement.scrollWidth + ' || ' + tetes.join(' ; ');
    }, etape);
    console.log(nom, await mesure('accès'));
    await p.evaluate(async (liste) => {
      document.querySelectorAll('#authOverlay, #splash, .splash').forEach((e) => e.remove());
      document.body.classList.remove('auth-lock', 'locked');
      let tous = [];
      for (const { s, xml } of liste) { try { tous = tous.concat(parseRSS(xml, s).slice(0, 20)); } catch (_) {} }
      ALL = dedupliquerArticles(tous.filter((a) => estRecentReel(a)));
      marquerDoublonsEntrePays(ALL); renderFeed(); updStats(); if (window.SentiqV3) await SentiqV3.remplirMatinee(); await renderDashboard();
    }, srcsFlux);
    await p.waitForTimeout(2500);
    console.log(nom, await mesure('accueil'));
    const barre = (t) => p.evaluate((t) => { const e = document.getElementById('tbCloche'); let h = e; while (h.parentElement && h.parentElement !== document.body) h = h.parentElement; const d = (x) => [...x.children].filter((c) => c.getBoundingClientRect().width).map((c) => c.tagName + '#' + c.id + '.' + String(c.className).slice(0, 30) + ' ' + Math.round(c.getBoundingClientRect().left) + '+' + Math.round(c.getBoundingClientRect().width)); return t + ' barre ' + h.id + '.' + h.className + ' : ' + d(e.parentElement).join(' | ') + ' // parent ' + e.parentElement.id + '.' + e.parentElement.className + ' : ' + d(e.parentElement.parentElement).join(' | '); }, t);
    console.log(nom, await barre('avant'));
    await p.click('#v3Matinee > .v3-pays button >> nth=0'); await p.waitForTimeout(2500);
    console.log(nom, await barre('apres'));
    const tout = () => p.evaluate(() => {
      const W = 360, o = document.getElementById('vuePaysOverlay');
      const hors = [...document.querySelectorAll('body *')].filter((e) => { const c = e.getBoundingClientRect(); return c.width && c.right > W + 1; });
      return 'fiche=' + !!o + ' inner ' + innerWidth + ' page ' + document.documentElement.scrollWidth + ' body ' + document.body.scrollWidth + ' || ' + hors.slice(0, 14).map((e) => e.tagName + '#' + e.id + '.' + e.className + ' ' + Math.round(e.getBoundingClientRect().left) + '+' + Math.round(e.getBoundingClientRect().width) + ' ' + getComputedStyle(e).position + ' ' + getComputedStyle(e).overflowX).join(' ; ');
    });
    console.log(nom, await tout());
    await p.evaluate(() => { const o = document.getElementById('vuePaysOverlay'); if (o) o.remove(); });
    await p.waitForTimeout(800);
    console.log(nom, await tout());
    for (const v of []) {
      await p.evaluate((v) => { try { fermerAssistant(true); } catch (_) {} switchView(v, document.querySelector('.ntab[data-view="' + v + '"]')); }, v);
      await p.waitForTimeout(2000);
      console.log(nom, await mesure(v));
    }
    await p.close();
  }
  await b.close();
})().catch((e) => { console.log('ECHEC', e.message); process.exit(0); });

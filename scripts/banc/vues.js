// Captures avant / après : accueil avec liste dépliée, agenda filtré, accès sur petit écran.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
const src = fs.readFileSync(__dirname + '/acces.js', 'utf8');
const FAUX = eval(src.slice(src.indexOf('const FAUX = ') + 13, src.indexOf("const SNAP = ")).trim().replace(/;$/, ''));
(async () => {
  const b = await chromium.launch();
  for (const [dossier, nom] of [['avant', 'avant'], ['essai', 'apres']]) {
    const WEB = process.cwd() + '/' + dossier + '/web';
    const page = async (opts, faux) => {
      const p = await b.newPage(Object.assign({ isMobile: true, hasTouch: true }, opts));
      await p.route('**/*', (r) => {
        const u = new URL(r.request().url());
        if (u.hostname !== 'app.local') return r.abort();
        if (faux && u.pathname === '/js/firebase.js') return r.fulfill({ status: 200, contentType: 'application/javascript', body: FAUX });
        const f = path.join(WEB, decodeURIComponent(u.pathname));
        if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return r.fulfill({ status: 404, body: '' });
        r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
      });
      await p.addInitScript(() => { localStorage.setItem('sentinel_theme_choix', 'light'); localStorage.setItem('sentiqs_mes_pays', JSON.stringify(['BF', 'CI', 'GH', 'GN', 'LR', 'NE'])); });
      p.on('pageerror', (e) => console.log('ERR', nom, e.message.slice(0, 200)));
      await p.goto('http://app.local/SentiqS_Web.html');
      await p.waitForTimeout(3000);
      await p.getByRole('button', { name: 'Passer' }).click({ timeout: 2000 }).catch(() => {});
      await p.waitForTimeout(1500);
      return p;
    };
    let p = await page({ viewport: { width: 360, height: 640 } }, true);
    await p.click('#otpSendBtn').catch(() => {});
    await p.waitForTimeout(400);
    await p.evaluate(() => { document.getElementById('authOverlay').scrollTop = 0; });
    await p.screenshot({ path: '/tmp/m/' + nom + '-acces.png' });
    await p.close();
    p = await page({ viewport: { width: 390, height: 844 } }, false);
    await p.waitForFunction(() => typeof SRCS !== 'undefined', null, { timeout: 30000 }).catch(async () => console.log('pas de SRCS', nom, await p.evaluate(() => location.href + ' | ' + document.scripts.length + ' | ' + document.body.innerText.slice(0, 200))));
    const srcs = await p.evaluate(() => SRCS.filter((s) => /^https:/.test(s.rss || '') && !/google|bing|gdelt|reliefweb/.test(s.rss)).sort((a, b) => b.score - a.score).slice(0, 140));
    const flux = await Promise.all(srcs.map(async (s) => { try { const r = await fetch(s.rss, { headers: { 'User-Agent': 'SentiqSBot/1.0 (+https://sentiqs-235ce.web.app; veille)' }, signal: AbortSignal.timeout(10000) }); return r.ok ? { s, xml: await r.text() } : null; } catch (_) { return null; } }));
    console.log(nom, await p.evaluate(async (liste) => {
      document.querySelectorAll('#authOverlay, #splash, .splash').forEach((e) => e.remove());
      document.body.classList.remove('auth-lock', 'locked');
      let tous = [];
      for (const { s, xml } of liste) { try { tous = tous.concat(parseRSS(xml, s).slice(0, 20)); } catch (_) {} }
      ALL = dedupliquerArticles(tous.filter((a) => estRecentReel(a)));
      marquerDoublonsEntrePays(ALL); renderFeed(); updStats(); await SentiqV3.remplirMatinee(); await renderDashboard();
      return ALL.length;
    }, flux.filter(Boolean)));
    await p.waitForTimeout(2500);
    await p.click('.v3-poste .v3-kpi >> nth=2').catch((e) => console.log(e.message.slice(0, 80)));
    await p.waitForTimeout(1200);
    await p.evaluate(() => { const z = document.querySelector('.v3-poste'); if (z) window.scrollTo(0, z.getBoundingClientRect().top + scrollY - 140); });
    await p.waitForTimeout(500);
    await p.screenshot({ path: '/tmp/m/' + nom + '-accueil.png' });
    console.log(nom, 'liste', await p.evaluate(() => { const z = document.getElementById('v3Liste'); return z ? z.querySelectorAll('a,button').length + ' cliquables' : 'aucune'; }));
    await p.evaluate(() => switchView('agenda', document.querySelector('.ntab[data-view="agenda"]')));
    await p.waitForTimeout(3000);
    await p.click('.v3-poste-agenda .v3-kpi >> nth=2').catch((e) => console.log(e.message.slice(0, 80)));
    await p.waitForTimeout(1500);
    await p.evaluate(() => { const z = document.querySelector('.v3-poste-agenda'); if (z) window.scrollTo(0, z.getBoundingClientRect().top + scrollY - 140); });
    await p.waitForTimeout(500);
    await p.screenshot({ path: '/tmp/m/' + nom + '-agenda.png' });
    await p.close();
  }
  await b.close();
})().catch((e) => { console.log('ECHEC', e.message); process.exit(0); });

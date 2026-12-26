// Contrôle final sur téléphone : la fiche pays s'ouvre, tient dans l'écran, se ferme ; les boutons répondent.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const WEB = process.cwd() + '/essai/web';
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
setTimeout(() => { console.log('ARRET délai'); process.exit(0); }, 170000);
(async () => {
  const b = await chromium.launch();
  let flux = null;
  for (const w of [320, 360, 412]) {
    const p = await b.newPage({ viewport: { width: w, height: 720 }, isMobile: true, hasTouch: true });
    p.on('pageerror', (e) => console.log('ERREUR', e.message.slice(0, 160)));
    p.on('dialog', (d) => d.dismiss());
    await p.route('**/*', (r) => {
      const u = new URL(r.request().url());
      if (u.hostname !== 'app.local') return r.abort();
      const f = path.join(WEB, decodeURIComponent(u.pathname));
      if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return r.fulfill({ status: 404, body: '' });
      r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    });
    await p.addInitScript(() => { localStorage.setItem('sentinel_theme_choix', 'light'); localStorage.setItem('sentiqs_mes_pays', JSON.stringify(['BF', 'CI', 'GH', 'GN', 'LR', 'NE'])); });
    await p.goto('http://app.local/SentiqS_Web.html');
    await p.waitForTimeout(2500);
    await p.getByRole('button', { name: 'Passer' }).click({ timeout: 2000 }).catch(() => {});
    await p.waitForFunction(() => typeof SRCS !== 'undefined', null, { timeout: 30000 });
    if (!flux) {
      const srcs = await p.evaluate(() => SRCS.filter((s) => /^https:/.test(s.rss || '') && !/google|bing|gdelt|reliefweb/.test(s.rss)).sort((a, b) => b.score - a.score).slice(0, 100));
      flux = (await Promise.all(srcs.map(async (s) => { try { const r = await fetch(s.rss, { headers: { 'User-Agent': 'SentiqSBot/1.0 (+https://sentiqs-235ce.web.app; veille)' }, signal: AbortSignal.timeout(8000) }); return r.ok ? { s, xml: await r.text() } : null; } catch (_) { return null; } }))).filter(Boolean);
    }
    await p.evaluate(async (liste) => {
      document.querySelectorAll('#authOverlay, #splash, .splash').forEach((e) => e.remove());
      document.body.classList.remove('auth-lock', 'locked');
      let tous = [];
      for (const { s, xml } of liste) { try { tous = tous.concat(parseRSS(xml, s).slice(0, 20)); } catch (_) {} }
      ALL = dedupliquerArticles(tous.filter((a) => estRecentReel(a)));
      marquerDoublonsEntrePays(ALL); renderFeed(); updStats(); await SentiqV3.remplirMatinee(); await renderDashboard();
    }, flux);
    await p.waitForTimeout(2000);
    const etat = () => p.evaluate(() => 'page ' + document.documentElement.scrollWidth + '/' + screen.width + ' fiche=' + !!document.getElementById('vuePaysOverlay') + ' vue ' + (document.querySelector('.view.on') || {}).id);
    const toucher = async (lib, sel) => {
      try { await p.tap(sel, { timeout: 4000 }); await p.waitForTimeout(1500); console.log(w, lib, '->', await etat()); }
      catch (e) { console.log(w, lib, '!!', e.message.split('\n').filter((l) => /intercepts|outside|visible|Timeout/.test(l)).slice(0, 2).join(' ').slice(0, 180)); }
    };
    console.log(w, 'accueil', await etat());
    await toucher('tuile pays', '#v3Matinee > .v3-pays button >> nth=0');
    fs.mkdirSync('/tmp/m', { recursive: true });
    fs.writeFileSync('/tmp/m/fiche-' + w + '.jpg', await p.screenshot({ type: 'jpeg', quality: 70, clip: { x: 0, y: 0, width: w, height: 260 } }));
    await toucher('croix de la fiche', '#vuePaysOverlay .vp-fermer');
    await p.evaluate(() => { const o = document.getElementById('vuePaysOverlay'); if (o) o.remove(); window.scrollTo(0, 0); });
    fs.writeFileSync('/tmp/m/barre-' + w + '.jpg', await p.screenshot({ type: 'jpeg', quality: 70, clip: { x: 0, y: 0, width: w, height: 130 } }));
    await toucher('effacer le filtre pays', '#globalCyBadge .ti-x');
    await toucher('bouton Agenda', '.v3-actions .v3-action >> nth=0');
    await p.close();
  }
  await b.close();
})().catch((e) => { console.log('ECHEC', e.message); process.exit(0); });

// Contrôle ciblé sur téléphone : accueil et agenda, chaque bouton fait ce qu'il dit.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const WEB = process.cwd() + '/essai/web';
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
(async () => {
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
  for (const cle of ['crit', 'alerte', 'h48', 'routes']) {
    await toucher('chiffre ' + cle, '[data-poste="' + cle + '"]', () => p.evaluate((cle) => { const b = document.querySelector('[data-poste="' + cle + '"]'), z = document.getElementById('v3Liste'); return 'chiffre ' + b.querySelector('b').textContent + ', liste ' + (z.hidden ? 'fermée' : z.querySelectorAll('a.v3-fait,.v3-rdv,.v3-pays button').length + ' lignes, liens sans adresse ' + [...z.querySelectorAll('a')].filter((a) => !/^https?:/.test(a.getAttribute('href'))).length); }, cle));
    await toucher('refermer ' + cle, '#v3Liste .v3-lien', () => p.evaluate(() => document.getElementById('v3Liste').hidden ? 'fermée' : 'RESTE OUVERTE'));
  }
  console.log('à venir', await p.evaluate(() => { const l = [...document.querySelectorAll('#v3Matinee .v3-venir .v3-rdv')].filter((e) => !e.closest('#v3Liste')); return l.length + ' lignes, ' + l.filter((e) => e.tagName === 'A').length + ' avec article'; }));
  await toucher('tuile pays', '#v3Matinee > .v3-pays button >> nth=0', async () => 'vue ' + await vue() + ', fiche ' + await p.evaluate(() => /Burkina/.test(document.querySelector('.view.on').innerText.slice(0, 3000))));
  await p.evaluate(() => switchView('dashboard', document.querySelector('.ntab[data-view="dashboard"]')));
  await toucher('fermer la fiche pays', '#vuePaysOverlay span[role=button][onclick*="remove()"]', () => p.evaluate(() => { const o = document.getElementById('vuePaysOverlay'); return !o || getComputedStyle(o).display === 'none' || !o.classList.contains('on') ? 'fiche fermée' : 'fiche ouverte'; }));
  await p.evaluate(() => { const o = document.getElementById('vuePaysOverlay'); if (o) o.remove(); });
  await accueil();
  await toucher('envoyer à mon équipe', '.v3-actions .v3-principal', () => p.evaluate(() => /WhatsApp/.test(document.body.innerText) ? 'menu ouvert' : 'RIEN'));
  await p.keyboard.press('Escape'); await accueil();
  await toucher('bouton Agenda', '.v3-actions .v3-action >> nth=0', vue);
  await accueil();
  await toucher('bouton Flux', '.v3-actions .v3-action >> nth=1', vue);
  await p.evaluate(() => switchView('agenda', document.querySelector('.ntab[data-view="agenda"]')));
  await p.waitForTimeout(3500);
  const agenda = () => p.evaluate(() => { const k = [...document.querySelectorAll('.v3-poste-agenda .v3-kpi')]; return 'actif ' + k.findIndex((b) => b.getAttribute('aria-pressed') === 'true') + ', chiffres ' + k.map((b) => b.querySelector('b').textContent).join('/') + ', cartes ' + document.querySelectorAll('#agTl .ev').length + ' ' + ((document.querySelector('.ag-suite') || {}).textContent || ''); });
  for (let i = 0; i < 4; i++) await toucher('agenda chiffre ' + i, '.v3-poste-agenda .v3-kpi >> nth=' + i, agenda);
  await b.close();
})().catch((e) => { console.log('ECHEC', e.message); process.exit(0); });

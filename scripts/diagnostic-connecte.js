#!/usr/bin/env node
'use strict';
// Diagnostic « plantages connecté » (23/12/2026, temporaire) : rejoue l'appli
// comme après connexion (session de collecte de la page + vraies actus du jour)
// et relève erreurs JS, bandeau d'erreur, blocages, mémoire, plantage d'onglet.
// usage : node diagnostic-connecte.js <url> [<url>…]
const { chromium, devices } = require('playwright');
const JETON = process.env.JETON_COLLECTE;
const VUES = ['dashboard', 'alertes', 'geopolitique', 'flux', 'recherche', 'agenda', 'rapports', 'analyse', 'dashboard'];
async function recolter(nav, url) {
  const ctx = await nav.newContext({ viewport: { width: 1366, height: 820 } });
  const page = await ctx.newPage();
  await page.goto(url + '#collecteur-' + JETON, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => typeof _MEM_SESSION !== 'undefined' && _MEM_SESSION && _MEM_SESSION.email === 'collecteur@sentinel.interne', null, { timeout: 30000 });
  const arts = await page.evaluate(async () => {
    try { await detectProxy(); } catch (_) {}
    await Promise.race([doCollect().catch(() => {}), new Promise((ok) => setTimeout(ok, 420000))]);
    return JSON.parse(JSON.stringify(ALL));
  });
  await ctx.close();
  return arts;
}
async function sonder(nav, url, profil, arts) {
  const tel = profil.startsWith('telephone'), faible = profil.endsWith('faible');
  const ctx = await nav.newContext(tel ? devices['Pixel 7'] : { viewport: { width: 1366, height: 820 } });
  await ctx.addInitScript(() => {
    window.__longues = [];
    try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__longues.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true }); } catch (_) {}
    try { sessionStorage.setItem('sentinel_intro_vue', '1'); localStorage.setItem('sentinel_lastCollectTs', String(Date.now())); } catch (_) {}
  });
  const page = await ctx.newPage();
  const r = { url: url.replace(/^https:\/\//, ''), profil, articles: arts.length, erreurs: [], bandeau: false, plantage: false, vues: {}, memoire: [], longues: 0, plusLongue: 0, totalLonguesMs: 0, noeuds: null };
  const cdp = await ctx.newCDPSession(page);
  if (faible) { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 51200, uploadThroughput: 51200 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
  page.on('pageerror', (e) => r.erreurs.push('[page] ' + String(e.stack || e.message).slice(0, 400)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::|CORS|ERR_|Permissions-Policy/.test(m.text())) r.erreurs.push('[console] ' + m.text().slice(0, 300)); });
  page.on('crash', () => { r.plantage = true; });
  const mem = async (q) => { try { r.memoire.push([q, await page.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null)]); } catch (e) { r.memoire.push([q, 'X ' + String(e.message).slice(0, 60)]); } };
  try {
    await page.goto(url + '#collecteur-' + JETON, { waitUntil: 'load', timeout: 240000 });
    await page.waitForFunction(() => typeof _MEM_SESSION !== 'undefined' && _MEM_SESSION, null, { timeout: 120000 });
    await mem('ouverte');
    r.init = await Promise.race([page.evaluate(async () => { try { await init(); return 'ok'; } catch (e) { return 'ERREUR ' + e.message; } }), new Promise((ok) => setTimeout(() => ok('BLOQUÉE > 60 s'), 60000))]);
    await page.waitForTimeout(8000);
    r.application = await Promise.race([page.evaluate((a) => { try { _appliquerArticlesPartages(a); return 'ok ' + ALL.length; } catch (e) { return 'ERREUR ' + e.message; } }, arts), new Promise((ok) => setTimeout(() => ok('BLOQUÉE > 90 s'), 90000))]);
    await mem('actus chargées');
    for (let i = 1; i <= 6; i++) { await page.waitForTimeout(20000); await mem((i * 20) + ' s'); }
    for (const v of VUES) {
      const t0 = Date.now();
      r.vues[v] = await Promise.race([
        page.evaluate((v) => { try { switchView(v, document.querySelector('.ntab[onclick*="' + v + '"]')); return 'ok'; } catch (e) { return 'ERREUR ' + e.message; } }, v),
        new Promise((ok) => setTimeout(() => ok('BLOQUÉE > 30 s'), 30000)),
      ]) + ' (' + (Date.now() - t0) + ' ms)';
      await page.waitForTimeout(3000);
    }
    // Cloche, Flash, nouvelle application d'actus (comme une collecte suivante).
    r.cloche = await page.evaluate(() => { try { const d = document.getElementById('tbCloche'); if (d) { d.open = true; d.open = false; } return 'ok'; } catch (e) { return 'ERREUR ' + e.message; } });
    r.seconde = await Promise.race([page.evaluate((a) => { try { _appliquerArticlesPartages(a); return 'ok'; } catch (e) { return 'ERREUR ' + e.message; } }, arts), new Promise((ok) => setTimeout(() => ok('BLOQUÉE > 90 s'), 90000))]);
    await page.waitForTimeout(20000);
    await mem('fin');
    const m = await page.evaluate(() => ({ l: window.__longues || [], n: document.getElementsByTagName('*').length, b: !!document.getElementById('bandeauErreur') }));
    r.longues = m.l.filter((d) => d > 200).length; r.plusLongue = Math.max(0, ...m.l); r.totalLonguesMs = m.l.reduce((a, b) => a + b, 0); r.noeuds = m.n; r.bandeau = m.b;
    r.noeudsParVue = await page.evaluate(() => Array.from(document.querySelectorAll('[id^="v-"]')).map((v) => [v.id, v.getElementsByTagName('*').length]).filter((x) => x[1] > 300));
  } catch (e) { r.erreurs.push('[sonde] ' + String(e.message).slice(0, 200)); }
  r.erreurs = [...new Set(r.erreurs)].slice(0, 25);
  await ctx.close().catch(() => {});
  return r;
}
(async () => {
  const nav = await chromium.launch();
  const urls = process.argv.slice(2);
  const arts = await recolter(nav, urls[0]);
  console.log('Actus récoltées : ' + arts.length);
  for (const profil of (process.env.DIAG_PROFILS || 'ordinateur,telephone-faible').split(','))
    for (const url of urls) console.log(JSON.stringify(await sonder(nav, url, profil, arts), null, 1));
  await nav.close();
})();

#!/usr/bin/env node
'use strict';
// Diagnostic « plantages » (23/12/2026, YORO : « encore des plantages sur pc et
// mobile ») : ouvre la page servie dans un vrai Chromium, en téléphone et en
// ordinateur, passe par chaque module, et relève les erreurs JS, les tâches
// longues (blocages), la mémoire et un éventuel plantage de l'onglet.
// usage : node scripts/diagnostic-plantages.js <url> [<url>…]
const { chromium, devices } = require('playwright');
const VUES = ['dashboard', 'alertes', 'geopolitique', 'flux', 'recherche', 'agenda', 'rapports', 'analyse'];
async function sonder(navigateur, url, profil) {
  const tel = profil.startsWith('telephone'), faible = profil.endsWith('faible');
  const ctx = await navigateur.newContext(tel ? devices['Pixel 7'] : { viewport: { width: 1366, height: 820 } });
  await ctx.addInitScript(() => {
    window.__longues = [];
    try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__longues.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true }); } catch (_) {}
    try { sessionStorage.setItem('sentinel_intro_vue', '1'); } catch (_) {}
  });
  const page = await ctx.newPage();
  const r = { url, profil, telechargements: 0, erreurs: [], plantage: false, vues: {}, longues: 0, plusLongue: 0, totalLonguesMs: 0, memoireMo: null, flash: null,
    koTransferes: 0, requetes: 0, domPretMs: null, connexionVisibleMs: null, noeuds: null, minuteries: null };
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  const urls = {}; r.lourds = [];
  cdp.on('Network.responseReceived', (e) => { urls[e.requestId] = e.response.url.replace(/^https?:\/\/[^/]+/, '').slice(0, 90); });
  cdp.on('Network.loadingFinished', (e) => { r.koTransferes += e.encodedDataLength / 1024; r.requetes++; r.lourds.push([Math.round(e.encodedDataLength / 1024), urls[e.requestId] || '?']); });
  if (faible) {
    // Réseau lent (≈ 3G lente : 400 kb/s, 400 ms) et processeur divisé par 4.
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 400 * 1024 / 8, uploadThroughput: 400 * 1024 / 8 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  }
  page.on('pageerror', (e) => r.erreurs.push('[page] ' + String(e.message).slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::|CORS|ERR_/.test(m.text())) r.erreurs.push('[console] ' + m.text().slice(0, 200)); });
  page.on('crash', () => { r.plantage = true; });
  page.on('download', () => { r.telechargements++; });
  try {
    const t0 = Date.now();
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 180000 });
    r.domPretMs = Date.now() - t0;
    await page.waitForFunction(() => { const o = document.getElementById('authOverlay'); return o && o.offsetParent !== null && typeof switchView === 'function'; }, null, { timeout: 180000 }).then(() => { r.connexionVisibleMs = Date.now() - t0; }).catch(() => {});
    await page.waitForTimeout(faible ? 40000 : 25000);
    await page.evaluate(() => { const o = document.getElementById('authOverlay'); if (o) o.style.display = 'none'; const i = document.getElementById('introVideoOverlay'); if (i) i.remove(); });
    for (const v of VUES) {
      const t0 = Date.now();
      const res = await Promise.race([
        page.evaluate((v) => { try { if (typeof switchView !== 'function') return 'absente'; switchView(v, document.querySelector('.ntab[onclick*="' + v + '"]')); return 'ok'; } catch (e) { return 'ERREUR ' + e.message; } }, v),
        new Promise((ok) => setTimeout(() => ok('BLOQUÉE > 20 s'), 20000)),
      ]);
      await page.waitForTimeout(2500);
      r.vues[v] = res + ' (' + (Date.now() - t0) + ' ms)';
    }
    // Moteurs d'export chargés à la demande (23/12/2026).
    r.exports = await page.evaluate(async () => { try { const t0 = performance.now(); await chargerExportsDocuments(); const o = { ms: Math.round(performance.now() - t0) };
      ['exportPPTX', 'exportPDF', 'exportWord', 'genererModeEmploiPDF'].forEach((n) => { o[n] = typeof window['_' + n + 'Reel']; });
      for (const [n, a] of [['exportPDF', 'synthese'], ['exportWord', 'synthese'], ['exportPPTX', 'synthese']]) { try { await Promise.race([window[n](a), new Promise((ok) => setTimeout(ok, 20000))]); o['essai_' + n] = 'ok'; } catch (e) { o['essai_' + n] = 'ERREUR ' + String(e.message).slice(0, 120); } }
      return o; } catch (e) { return 'ERREUR ' + e.message; } });
    // Flash info : le survol doit arrêter le défilement.
    await page.evaluate(() => { try { switchView('dashboard'); } catch (_) {} });
    await page.waitForTimeout(1000);
    const piste = page.locator('#flashInfoBar .flashinfo-piste');
    if (await piste.count()) {
      const etat = () => page.evaluate(() => { const l = document.getElementById('flashInfoList'); return l ? { jeu: getComputedStyle(l).animationPlayState, nom: getComputedStyle(l).animationName, enLigne: l.getAttribute('style') || '' } : null; });
      const avant = await etat();
      await piste.hover({ force: true }).catch(() => {});
      await page.waitForTimeout(300);
      const survol = await etat();
      r.flash = { avant, survol };
    }
    const m = await page.evaluate(() => ({ l: window.__longues || [], mem: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, n: document.getElementsByTagName('*').length }));
    r.longues = m.l.filter((d) => d > 200).length; r.plusLongue = Math.max(0, ...m.l); r.totalLonguesMs = m.l.reduce((a, b) => a + b, 0); r.memoireMo = m.mem; r.noeuds = m.n;
    r.koTransferes = Math.round(r.koTransferes);
    r.lourds = r.lourds.sort((a, b) => b[0] - a[0]).slice(0, 15);
    r.noeudsParVue = await page.evaluate(() => Array.from(document.querySelectorAll('[id^="v-"]')).map((v) => [v.id, v.getElementsByTagName('*').length]).filter((x) => x[1] > 300));
  } catch (e) { r.erreurs.push('[sonde] ' + String(e.message).slice(0, 200)); }
  await ctx.close();
  return r;
}
(async () => {
  const navigateur = await chromium.launch();
  for (const url of process.argv.slice(2)) for (const profil of (process.env.DIAG_PROFILS || 'telephone,ordinateur,telephone-faible,ordinateur-faible').split(',')) {
    console.log(JSON.stringify(await sonder(navigateur, url, profil), null, 1));
  }
  await navigateur.close();
})();

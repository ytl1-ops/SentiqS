'use strict';
// 30/12/2026 — essai « sources libres ou permises par écrit » : rejoue le cache
// partagé avec toutes les sources, puis avec les seules sources retenues, et
// ne sort que des comptes par pays (aucun article).
const fs = require('node:fs');
const path = require('node:path');
const { lireRegistreFichier } = require('./lib/registre-page');

const PAGE = path.resolve('web/SentiqS_Web.html');
// PAGE_APRES : page de la branche d'essai, rejouée sur tout le cache.
const PAGE_APRES = process.env.PAGE_APRES ? path.resolve(process.env.PAGE_APRES) : null;
const { srcs, seuil } = lireRegistreFichier(PAGE);
// Relevé du 30/12/2026 (scripts/config/sonde-licences.json).
// VARIANTE=sansInterdits : retire seulement les éditeurs qui refusent par écrit.
const interdites = process.env.VARIANTE === 'sansInterdits'
  ? new Set(require('./config/sources-interdites.json')) : null;
const retenue = (s) => interdites ? !interdites.has(s.id) : /(^|\.)allafrica\.com$/.test(new URL(s.rss || s.url).hostname)
  || ['voaafrique', 'senenews_sn', 'radiotamazuj_ss'].includes(s.id);

(async () => {
  const [cheminCache, sortie] = process.argv.slice(2);
  const articles = JSON.parse(fs.readFileSync(cheminCache, 'utf8')).articles || [];
  const connus = new Set(srcs.map((s) => s.id));
  const ok = new Set(srcs.filter(retenue).map((s) => s.id));
  const inconnues = {};
  const apres = [];
  for (const a of articles) {
    const l = a.srcs && a.srcs.length ? a.srcs : [a.primary];
    l.filter((i) => !connus.has(i)).forEach((i) => { inconnues[i] = (inconnues[i] || 0) + 1; });
    const g = l.filter((i) => ok.has(i));
    if (g.length) apres.push({ ...a, srcs: g, primary: ok.has(a.primary) ? a.primary : g[0] });
  }
  const { chromium } = require('playwright');
  const nav = await chromium.launch({ args: ['--no-sandbox'] });
  const erreurs = [];
  const rejouer = async (liste, chemin = PAGE) => {
    const page = await (await nav.newContext()).newPage();
    page.on('pageerror', (e) => erreurs.push(String(e.message).slice(0, 160)));
    await page.route('**/*', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
    await page.goto('file://' + chemin, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof dedupliquerArticles === 'function' && typeof estRecentReel === 'function'
      && typeof calcAlertScore === 'function', { timeout: 60000 });
    return page.evaluate((l) => {
      ALL = dedupliquerArticles(l.filter((a) => estRecentReel(a)));
      if (typeof rehydrateArticles === 'function') rehydrateArticles(ALL);
      const pays = {};
      Object.keys(PAYS_INFO).filter((c) => c !== 'INT').forEach((c) => {
        pays[c] = { niveau: calcAlertScore(c).key, actus: ALL.filter((a) => a.cy === c).length };
      });
      return { total: ALL.length, pays };
    }, liste);
  };
  const avant = await rejouer(articles);
  const ap = PAGE_APRES ? await rejouer(articles, PAGE_APRES) : await rejouer(apres);
  await nav.close();
  const registre = (liste) => ({
    sources: liste.length,
    nationales: Object.fromEntries(Object.keys(avant.pays).map((c) => [c, liste.filter((s) => s.cy === c && s.score >= seuil).length])),
  });
  fs.writeFileSync(sortie, JSON.stringify({
    erreurs, date: new Date().toISOString(), cache: articles.length, cacheApres: apres.length, inconnues,
    registre: { avant: registre(srcs), apres: registre(srcs.filter(retenue)) }, avant, apres: ap,
  }, null, 1));
  console.log(articles.length, '->', apres.length);
})().catch((e) => { console.error(e); process.exit(1); });

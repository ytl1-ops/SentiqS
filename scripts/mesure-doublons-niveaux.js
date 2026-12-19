#!/usr/bin/env node
'use strict';
// Rejoue le cache partagé réel dans une version de la page (19/12/2026) :
// dédoublonnage (dedupliquerArticles), puis niveau d'alerte de chaque pays
// (calcAlertScore) et cotations. Lancé sur la page de main puis sur celle de
// la branche, avec la même horloge, il dit ce qu'un changement du
// dédoublonnage fait aux cartes du Flux et aux niveaux.
//
//   node scripts/mesure-doublons-niveaux.js <cache.json> <page.html> <instant ISO> <sortie.json>
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const [cheminCache, cheminPage, instantIso, sortie] = process.argv.slice(2);
  const articles = JSON.parse(fs.readFileSync(cheminCache, 'utf8')).articles || [];
  const instant = Date.parse(instantIso) || Date.now();
  const { chromium } = require('playwright');
  const nav = await chromium.launch({ args: ['--no-sandbox'] });
  try {
    const ctx = await nav.newContext();
    if (ctx.clock && ctx.clock.setFixedTime) await ctx.clock.setFixedTime(new Date(instant));
    const page = await ctx.newPage();
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e && e.message || e).slice(0, 160)));
    await page.route('**/*', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
    await page.goto('file://' + path.resolve(cheminPage), { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof dedupliquerArticles === 'function' && typeof estRecentReel === 'function'
      && typeof calcAlertScore === 'function' && typeof actusModules === 'function', { timeout: 60000 });
    const r = await page.evaluate((liste) => {
      const t0 = performance.now();
      const fenetre = liste.filter((a) => estRecentReel(a));
      ALL = dedupliquerArticles(fenetre.map((a) => JSON.parse(JSON.stringify(a))));
      const ms = Math.round(performance.now() - t0);
      if (typeof rehydrateArticles === 'function') rehydrateArticles(ALL);
      const mods = actusModules(ALL);
      const niveaux = {};
      Object.keys(PAYS_INFO).filter((cy) => cy !== 'INT').forEach((cy) => {
        const s = calcAlertScore(cy);
        niveaux[cy] = { key: s.key, total: Math.round((s.total || 0) * 10) / 10,
          live: (s.events || []).filter((e) => e.live).map((e) => String(e.title || '').slice(0, 120)) };
      });
      const cot = {};
      mods.forEach((a) => { const c = (typeof cotationActu === 'function' ? cotationActu(a) : null); const k = c && (c.cle || c); cot[k] = (cot[k] || 0) + 1; });
      return { fenetre: fenetre.length, cartes: ALL.length, modules: mods.length, ms, niveaux, cotations: cot,
        ids: ALL.map((a) => [a.id, a.level, a.cy, (a.srcs || []).length]) };
    }, articles);
    r.erreursPage = erreurs.slice(0, 5);
    fs.writeFileSync(sortie, JSON.stringify(r));
    console.log(cheminPage + ' : ' + r.fenetre + ' actus → ' + r.cartes + ' cartes (' + r.ms + ' ms), modules ' + r.modules
      + ', cotations ' + JSON.stringify(r.cotations) + (erreurs.length ? ', erreurs : ' + erreurs.join(' | ') : ''));
  } finally {
    await nav.close();
  }
})().catch((e) => { console.error('✗ ' + (e && e.stack || e)); process.exit(1); });

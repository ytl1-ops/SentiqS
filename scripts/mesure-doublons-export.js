#!/usr/bin/env node
'use strict';
// Mesure des doublons entre sources (19/12/2026, demande de YORO : « éviter
// les doublons, répétitions d'actu sous plusieurs sources »).
//
// Rejoue une moisson de flux (scripts/moisson-couverture.js) dans la vraie
// page, comme couverture-pays.js, et écrit les articles de la fenêtre AVANT
// le dédoublonnage, puis ceux que garde dedupliquerArticles. Rien n'est
// réimplémenté : la page décide du pays, du niveau et des doublons.
//
//   node scripts/mesure-doublons-export.js <moisson> <page.html> <sortie.json>
const fs = require('node:fs');
const path = require('node:path');
const { lireRegistreFichier } = require('./lib/registre-page');

(async () => {
  const [repertoire, cheminPage, sortie] = process.argv.slice(2);
  const { srcs } = lireRegistreFichier(cheminPage);
  const sante = JSON.parse(fs.readFileSync(path.join(repertoire, 'sante.json'), 'utf8'));
  const parRss = new Map(sante.flux.filter((f) => f.ok).map((f) => [f.rss, f.cle]));
  const instant = Date.parse(sante.le) || Date.now();
  const aRejouer = srcs.filter((s) => parRss.has(s.rss));
  const { chromium } = require('playwright');
  const nav = await chromium.launch({ args: ['--no-sandbox'] });
  try {
    const ctx = await nav.newContext();
    if (ctx.clock && ctx.clock.setFixedTime) await ctx.clock.setFixedTime(new Date(instant));
    const page = await ctx.newPage();
    await page.route('**/*', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
    await page.goto('file://' + path.resolve(cheminPage), { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof parseRSS === 'function' && typeof dedupliquerArticles === 'function'
      && typeof estRecentReel === 'function', { timeout: 60000 });
    await page.evaluate(() => { window.__fresh = {}; });
    for (let i = 0; i < aRejouer.length; i += 20) {
      const lot = aRejouer.slice(i, i + 20).map((s) => ({ src: s, xml: fs.readFileSync(path.join(repertoire, parRss.get(s.rss) + '.xml'), 'utf8') }));
      await page.evaluate((lot) => {
        for (const { src, xml } of lot) {
          try { (parseRSS(xml, src) || []).forEach((a) => { window.__fresh[a.id] = a; }); } catch (_) {}
        }
      }, lot);
    }
    const r = await page.evaluate(() => {
      const fresh = window.__fresh;
      if (typeof reconcilierDatesPremiereVue === 'function') reconcilierDatesPremiereVue(fresh);
      const leger = (a) => ({ id: a.id, title: a.title, primary: a.primary, n: a.n, cy: a.cy, pubDate: a.pubDate,
        url: a.url, level: a.level, cat: a.cat, score: a.score, lang: a.lang, analysis: String(a.analysis || '').slice(0, 300) });
      const avant = Object.values(fresh).filter((a) => estRecentReel(a));
      const copie = avant.map((a) => JSON.parse(JSON.stringify(a)));
      const apres = dedupliquerArticles(copie);
      return { avant: avant.map(leger), apres: apres.map((a) => Object.assign(leger(a), { srcs: a.srcs, _fusionnes: a._fusionnes })) };
    });
    fs.writeFileSync(sortie, JSON.stringify({ le: sante.le, instant, ...r }));
    console.log('✓ ' + r.avant.length + ' actus de la fenêtre, ' + r.apres.length + ' après dedupliquerArticles');
  } finally {
    await nav.close();
  }
})().catch((e) => { console.error('✗ ' + (e && e.stack || e)); process.exit(1); });
// Relance du 19/12 après mise en ligne.
// Relance du 19/12, 18 h.
// Relance du 23/12.
// Relance du 23/12, 9 h 30.

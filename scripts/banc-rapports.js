#!/usr/bin/env node
// Banc des rapports (22/12/2026) — OUTIL TEMPORAIRE, retiré à la mise en
// ligne. YORO : « Trop d'erreurs dans les rapports, des mauvaises
// traductions et autres me bloquent dans la mise en ligne de mon appli. »
// Génère dans Chromium, par la vraie page, tous les documents que reçoit un
// client, en français puis en anglais, sur le cache partagé réel (exporté de
// Firestore par le workflow, le même pour la version d'avant et d'après),
// heure figée à celle du cache. Les traductions sont celles que le job a
// rangées dans les articles (a.tr) : le navigateur n'en demande pas d'autres
// (preTraduireRapport neutralisé), cas d'un relais de traduction saturé.
//   node scripts/banc-rapports.js <dossier web> <cache.json> <sortie> [port]
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const { chromium } = require('playwright');
const RACINE = path.resolve(process.argv[2]); const CACHE = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const OUT = path.resolve(process.argv[4]); const PORT = +(process.argv[5] || 8831);
fs.mkdirSync(OUT, { recursive: true });
const HTML = fs.readFileSync(RACINE + '/SentiqS_Web.html', 'utf8');
const TOKEN = HTML.match(/const COLLECTOR_TOKEN = '([^']+)'/)[1];
const ARTS = CACHE.articles || [];
const FIXE = +(process.env.HEURE_FIXE_MS || Math.max(...ARTS.map((a) => a.pubDate || 0)) + 20 * 60000);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/json', '.mp4': 'video/mp4', '.webp': 'image/webp' };
const srv = http.createServer((req, res) => {
  const f = path.join(RACINE, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'content-encoding': 'gzip' }); res.end(zlib.gzipSync(fs.readFileSync(f)));
});
const FIGER = () => {
  window.figerCache = (arts) => {
    try { doCollect = async () => {}; } catch (_) {}
    try { lireCollectePartagee = async () => null; lireTetePartagee = async () => null; } catch (_) {}
    try { preTraduireRapport = async () => {}; } catch (_) {}
    try { limiteDeTelechargementAtteinte = () => false; } catch (_) {}
    // Comme le job de collecte avant de publier : tout le cache reclassé par
    // le code servi (sans budget), pour que avant et après jugent chacun
    // toutes les actus avec leurs propres règles.
    try { if (typeof rehydrateArticles === 'function') rehydrateArticles(arts); } catch (e) { console.error('rehydrate', e && e.message); }
    _appliquerArticlesPartages(arts);
  };
};
(async () => {
  await new Promise((r) => srv.listen(PORT, r)); const base = 'http://localhost:' + PORT;
  const nav = await chromium.launch({ args: ['--no-sandbox'] });
  const journal = [];
  for (const lang of ['fr', 'en']) {
    const dossier = path.join(OUT, lang); fs.mkdirSync(dossier, { recursive: true });
    const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, locale: lang === 'en' ? 'en-GB' : 'fr-FR', timezoneId: 'UTC' });
    await ctx.clock.setFixedTime(new Date(FIXE));
    const page = await ctx.newPage();
    page.on('pageerror', (e) => journal.push(lang + ' erreur JS : ' + e.message.split('\n')[0]));
    const boite = (d) => { journal.push(lang + ' boîte : ' + d.message().slice(0, 160)); d.dismiss().catch(() => {}); };
    page.on('dialog', boite); ctx.on('page', (p) => p.on('dialog', boite));
    // Réseau : la page elle-même, les bibliothèques et Firestore (agenda partagé) ; aucun service de traduction.
    await ctx.route('**', (r) => {
      const u = r.request().url();
      if (u.startsWith(base) || /^https:\/\/(cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com|cdn\.sheetjs\.com|unpkg\.com|cdnjs\.cloudflare\.com|firestore\.googleapis\.com|www\.gstatic\.com)\//.test(u)) return r.continue();
      return r.abort();
    });
    await page.addInitScript((l) => { try { sessionStorage.setItem('sentinel_intro_vue', '1'); localStorage.setItem('sentinel_lang', l); localStorage.setItem('sentinel_aff_images', 'non'); } catch (_) {} }, lang);
    await page.addInitScript(FIGER);
    await page.goto(base + '/SentiqS_Web.html#collecteur-' + TOKEN, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(5000);
    await page.evaluate((l) => { if (typeof setLang === 'function') setLang(l); }, lang);
    await page.evaluate((arts) => { figerCache(arts); }, ARTS);
    await page.waitForTimeout(3000);
    await page.evaluate(() => switchView('rapports', document.querySelector('.ntab[data-view="rapports"]')));
    await page.waitForTimeout(3000);
    journal.push(lang + ' ALL=' + await page.evaluate(() => ALL.length) + ' export=' + await page.evaluate(() => (typeof getExportData === 'function' ? getExportData().length : -1)) + ' heure=' + new Date(FIXE).toISOString());
    const telecharger = async (nom, fn) => {
      try {
        const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.evaluate(fn)]);
        await dl.saveAs(path.join(dossier, nom + path.extname(dl.suggestedFilename())));
        journal.push(lang + ' ok ' + nom);
      } catch (e) { journal.push(lang + ' ÉCHEC ' + nom + ' : ' + e.message.split('\n')[0]); }
    };
    await telecharger('flux-excel', "exportExcel('flux')");
    for (const t of ['flux', 'synthese', 'alertes', 'agenda', 'rapport_complet']) {
      await telecharger(t + '-word', `exportWord('${t}')`);
      await telecharger(t + '-pdf', `exportPDF('${t}')`);
      await telecharger(t + '-pptx', `exportPPTX('${t}')`);
    }
    for (const cy of ['CI', 'ML', 'NG']) {
      await page.evaluate(async () => { if (typeof initComposerNote === 'function') await initComposerNote(); });
      await page.waitForTimeout(1000);
      await page.evaluate((c) => {
        const r = document.querySelector('input[name="noteMode"][value="pays"]'); if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }
        const s = document.getElementById('notePays'); if (s) { s.value = c; s.dispatchEvent(new Event('change', { bubbles: true })); }
        const p = document.getElementById('notePeriode'); if (p) { p.value = '7'; p.dispatchEvent(new Event('change', { bubbles: true })); }
      }, cy);
      for (const f of ['pdf', 'docx', 'pptx']) await telecharger('note-' + cy + '-' + f, `genererNoteRisques('${f}')`);
    }
    await page.evaluate(async () => { if (typeof initComposerP1 === 'function') await initComposerP1(); });
    await page.waitForTimeout(2000);
    await page.evaluate(() => { const s = document.getElementById('p1Pays'); if (s) s.value = 'CI'; });
    for (const f of ['pptx', 'docx']) await telecharger('presentation1-CI-' + f, `genererPresentation1('${f}')`);
    for (const t of ['rapport_complet', 'synthese']) {
      try {
        const [pop] = await Promise.all([page.waitForEvent('popup', { timeout: 30000 }), page.evaluate((t) => { t === 'synthese' ? apercuSynthese() : apercuRapport(t); }, t)]);
        await pop.waitForTimeout(3000);
        await pop.pdf({ path: path.join(dossier, 'apercu-' + t + '.pdf'), printBackground: true, preferCSSPageSize: true });
        journal.push(lang + ' ok apercu-' + t);
      } catch (e) { journal.push(lang + ' ÉCHEC apercu-' + t + ' : ' + e.message.split('\n')[0]); }
    }
    fs.writeFileSync(path.join(OUT, 'journal.txt'), journal.join('\n') + '\n');
    await ctx.close();
  }
  console.log(journal.join('\n'));
  await nav.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });

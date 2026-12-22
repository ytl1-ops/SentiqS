#!/usr/bin/env node
// Banc des rendus (22/12/2026). Outil permanent du contrôle hebdomadaire
// (.github/workflows/controle-rendus.yml, skill .claude/skills/audit-rapports).
// YORO : « Audit les rendus des rapports, nombre de page, design pro,
// traduction… ». Génère dans Chromium, par la vraie page, chaque rapport
// encore proposé dans chaque format offert au client (menu Partager du
// module Rapports, aperçus imprimables, Note de risques, Présentation 1),
// en français puis en anglais, sur le cache partagé réel exporté de
// Firestore (le même pour avant et après), heure figée à celle du cache.
// Les traductions sont celles que le job a rangées dans les articles (a.tr).
//   node scripts/banc-rendus.js <dossier web> <cache.json> <sortie> [port]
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
    try { if (typeof rehydrateArticles === 'function') rehydrateArticles(arts); } catch (e) { console.error('rehydrate', e && e.message); }
    _appliquerArticlesPartages(arts);
  };
};
// Formats offerts par le menu Partager (RAPPORT_TYPES) : lus dans la page.
const FORMAT_FN = { word: 'exportWord', pdf: 'exportPDF', pptx: 'exportPPTX', excel: 'exportExcel', csv: 'exportCSV' };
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
    journal.push(lang + ' ALL=' + await page.evaluate(() => ALL.length) + ' heure=' + new Date(FIXE).toISOString());
    // Sonde : niveau final de quelques actus surveillées (contre-audit 22/12).
    journal.push(lang + ' sonde ' + await page.evaluate(() => JSON.stringify(ALL.filter((a) => /Mbuji-Mayi|Genocide Memorial|corrige une faille/.test(a.title || '')).map((a) => [a.title.slice(0, 40), a.level, a.primary, !!SRCS.find((s) => s.id === a.primary), a._rv === signatureCode(), typeof classify === 'function' ? classify((a.title || '') + ' ' + (a.analysis || ''), SRCS.find((s) => s.id === a.primary) || {}, a.title || '').lvl : '?']))));
    const telecharger = async (nom, fn) => {
      try {
        const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 90000 }), page.evaluate(fn)]);
        await dl.saveAs(path.join(dossier, nom + path.extname(dl.suggestedFilename())));
        journal.push(lang + ' ok ' + nom);
      } catch (e) { journal.push(lang + ' ÉCHEC ' + nom + ' : ' + e.message.split('\n')[0]); }
    };
    const types = await page.evaluate(() => JSON.parse(JSON.stringify(RAPPORT_TYPES)));
    journal.push(lang + ' formats : ' + JSON.stringify(types));
    for (const [t, cfg] of Object.entries(types)) {
      for (const f of cfg.formats) {
        if (FORMAT_FN[f]) { await telecharger(t + '-' + f, `${FORMAT_FN[f]}('${t}')`); continue; }
        if (f === 'texte') {
          try { const txt = await page.evaluate((t) => texteRapportPartage(t), t); fs.writeFileSync(path.join(dossier, t + '-texte.txt'), String(txt)); journal.push(lang + ' ok ' + t + '-texte'); } catch (e) { journal.push(lang + ' ÉCHEC ' + t + '-texte : ' + e.message.split('\n')[0]); }
        }
        if (f === 'image') {
          try {
            const b64 = await page.evaluate(async (t) => { const b = await genererImageRapportBlob(t, 'natif'); const buf = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 32768) s += String.fromCharCode.apply(null, buf.subarray(i, i + 32768)); return btoa(s); }, t);
            fs.writeFileSync(path.join(dossier, t + '-image.png'), Buffer.from(b64, 'base64')); journal.push(lang + ' ok ' + t + '-image');
          } catch (e) { journal.push(lang + ' ÉCHEC ' + t + '-image : ' + e.message.split('\n')[0]); }
        }
      }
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
    for (const t of ['synthese', 'agenda', 'alertes']) {
      try {
        const [pop] = await Promise.all([page.waitForEvent('popup', { timeout: 30000 }), page.evaluate((t) => { t === 'synthese' ? apercuSynthese() : apercuRapport(t); }, t)]);
        await pop.waitForTimeout(3000);
        await pop.pdf({ path: path.join(dossier, 'apercu-' + t + '.pdf'), printBackground: true, preferCSSPageSize: true });
        journal.push(lang + ' ok apercu-' + t);
        await pop.close();
      } catch (e) { journal.push(lang + ' ÉCHEC apercu-' + t + ' : ' + e.message.split('\n')[0]); }
    }
    fs.writeFileSync(path.join(OUT, 'journal.txt'), journal.join('\n') + '\n');
    await ctx.close();
  }
  console.log(journal.join('\n'));
  await nav.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });

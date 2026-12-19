#!/usr/bin/env node
// Banc des documents (19/12/2026) : génère dans Chromium, par la vraie page,
// les documents que reçoit un client, sur les faits publiés de décembre
// (web/rapports/mensuel), à heure figée. Outil de chantier, retiré à la mise
// en ligne (comme banc-design.js).
//   node scripts/banc-documents.js <dossier web> <dossier de sortie> [port]
// Sorties : exports des modules (Word, PDF, PowerPoint), note de risques
// (Côte d'Ivoire, 30 jours), Présentation 1 (Côte d'Ivoire, décembre) et
// bulletin pays du jour (PDF imprimé par Chromium).
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const { chromium } = require('playwright');
const RACINE = path.resolve(process.argv[2]); const OUT = path.resolve(process.argv[3]); const PORT = +(process.argv[4] || 8821);
fs.mkdirSync(OUT, { recursive: true });
const HTML = fs.readFileSync(RACINE + '/SentiqS_Web.html', 'utf8');
const TOKEN = HTML.match(/const COLLECTOR_TOKEN = '([^']+)'/)[1];
const FIXE = Date.parse(process.env.HEURE_FIXE || '2026-12-19T08:00:00Z');
const ARTS = (function () {
  const d = JSON.parse(fs.readFileSync(RACINE + '/rapports/mensuel/faits-2026-12.json', 'utf8'));
  const out = []; let i = 0;
  for (const [cy, l] of Object.entries(d.pays)) for (const f of l) {
    if (!f.publieMs || f.publieMs > FIXE || f.publieMs < FIXE - 36 * 3600e3) continue;
    out.push({ id: 't' + (i++), title: f.titre, analysis: f.resume || '', url: f.url, _srcNom: f.source, cy, cat: f.cat, _niv: f.niveau, pubDate: f.publieMs, verified: f.cotation === 'confirme', fromRSS: true, recos: [], crosses: [f.source] });
  }
  return out;
})();
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/json', '.mp4': 'video/mp4', '.webp': 'image/webp' };
const srv = http.createServer((req, res) => {
  const f = path.join(RACINE, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  const buf = fs.readFileSync(f); res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'content-encoding': 'gzip' }); res.end(zlib.gzipSync(buf));
});
const FIGER = () => {
  window.figerCache = (arts) => {
    try { doCollect = async () => {}; } catch (_) {}
    try { _appliquerArticlesPartages = () => {}; } catch (_) {}
    try { preTraduireRapport = async () => {}; } catch (_) {}
    const m = {}; (SRCS || []).forEach((s) => { m[s.n] = s.id; });
    ALL = arts.map((a) => Object.assign({}, a, { primary: m[a._srcNom] || (SRCS[0] && SRCS[0].id), srcs: [m[a._srcNom] || SRCS[0].id], level: a._niv, time: fmtAge(a.pubDate) }));
  };
};
(async () => {
  await new Promise((r) => srv.listen(PORT, r)); const base = 'http://localhost:' + PORT;
  const nav = await chromium.launch({ args: ['--no-sandbox'] });
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, locale: 'fr-FR', timezoneId: 'UTC' });
  await ctx.clock.setFixedTime(new Date(FIXE));
  const journal = [];
  const page = await ctx.newPage();
  page.on('pageerror', (e) => journal.push('erreur JS : ' + e.message.split('\n')[0]));
  page.on('console', (m) => { if (/SentiqS|Erreur|Error/.test(m.text()) && !/Failed to load resource/.test(m.text())) journal.push('console ' + m.type() + ' : ' + m.text().slice(0, 200)); });
  const ecrire = () => fs.writeFileSync(path.join(OUT, 'journal.txt'), journal.join('\n') + '\n');
  ctx.on('page', (p) => p.on('dialog', (d) => { journal.push('boîte : ' + d.message().slice(0, 120)); d.dismiss().catch(() => {}); }));
  page.on('dialog', (d) => { journal.push('boîte : ' + d.message().slice(0, 120)); d.dismiss().catch(() => {}); });
  await ctx.route('**', (r) => {
    const u = r.request().url();
    if (u.startsWith(base) || /^https:\/\/(cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com|cdn\.sheetjs\.com)\//.test(u)) return r.continue();
    return r.abort();
  });
  await page.addInitScript(() => { try { sessionStorage.setItem('sentinel_intro_vue', '1'); localStorage.setItem('sentinel_lang', 'fr'); localStorage.setItem('sentinel_aff_images', 'non'); } catch (_) {} });
  await page.addInitScript(FIGER);
  await page.goto(base + '/SentiqS_Web.html#collecteur-' + TOKEN, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(4000);
  // Banc : la limite de téléchargements du forfait d'essai (5) ne joue pas.
  await page.evaluate(() => { try { limiteDeTelechargementAtteinte = () => false; } catch (_) {} });
  await page.evaluate((arts) => { figerCache(arts); try { renderFeed(); updStats(); if (typeof recalcAlertes === 'function') recalcAlertes(); } catch (e) {} }, ARTS);
  await page.evaluate(() => switchView('rapports', document.querySelector('.ntab[data-view="rapports"]')));
  await page.waitForTimeout(3000);
  journal.push('ALL=' + await page.evaluate(() => (typeof ALL !== 'undefined' ? ALL.length : -1)) + ' ; export=' + await page.evaluate(() => (typeof getExportData === 'function' ? getExportData().length : -1)) + ' ; ARTS=' + ARTS.length); ecrire();
  const telecharger = async (nom, fn) => {
    try {
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 25000 }), page.evaluate(fn)]);
      const cible = path.join(OUT, nom + path.extname(dl.suggestedFilename()));
      await dl.saveAs(cible); journal.push('ok ' + nom + ' ← ' + dl.suggestedFilename());
    } catch (e) { journal.push('ÉCHEC ' + nom + ' : ' + e.message.split('\n')[0]); }
    ecrire();
  };
  for (const t of ['flux', 'synthese', 'alertes', 'agenda', 'rapport_complet']) {
    await telecharger(t + '-word', `exportWord('${t}')`);
    await telecharger(t + '-pdf', `exportPDF('${t}')`);
    await telecharger(t + '-pptx', `exportPPTX('${t}')`);
  }
  // Note de risques : Côte d'Ivoire, 30 jours.
  await page.evaluate(async () => { if (typeof initComposerNote === 'function') await initComposerNote(); });
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const r = document.querySelector('input[name="noteMode"][value="pays"]'); if (r) r.checked = true;
    const s = document.getElementById('notePays'); if (s) s.value = 'CI';
    const p = document.getElementById('notePeriode'); if (p) p.value = '30';
  });
  for (const f of ['pdf', 'docx', 'pptx']) await telecharger('note-' + f, `genererNoteRisques('${f}')`);
  // Présentation 1 : Côte d'Ivoire, mois en cours.
  await page.evaluate(async () => { if (typeof initComposerP1 === 'function') await initComposerP1(); });
  await page.waitForTimeout(2000);
  await page.evaluate(() => { const s = document.getElementById('p1Pays'); if (s) s.value = 'CI'; });
  for (const f of ['pptx', 'docx']) await telecharger('presentation1-' + f, `genererPresentation1('${f}')`);
  try {
    const [pop] = await Promise.all([page.waitForEvent('popup', { timeout: 20000 }), page.evaluate(() => { genererPresentation1('pdf'); })]);
    await pop.waitForFunction(() => !/Préparation de la Présentation 1/.test(document.body.innerText), null, { timeout: 40000 });
    await pop.waitForTimeout(2500);
    await pop.pdf({ path: path.join(OUT, 'presentation1-pdf.pdf'), printBackground: true, preferCSSPageSize: true });
    journal.push('ok presentation1-pdf (impression)');
  } catch (e) { journal.push('ÉCHEC presentation1-pdf : ' + e.message.split('\n')[0]); }
  // Aperçus imprimables des modules (window.print) : capturés en PDF.
  for (const t of ['rapport_complet', 'synthese']) {
    try {
      const [pop] = await Promise.all([page.waitForEvent('popup', { timeout: 30000 }), page.evaluate((t) => { t === 'synthese' ? apercuSynthese() : apercuRapport(t); }, t)]);
      await pop.waitForTimeout(3000);
      await pop.pdf({ path: path.join(OUT, 'apercu-' + t + '.pdf'), printBackground: true, preferCSSPageSize: true });
      journal.push('ok apercu-' + t);
    } catch (e) { journal.push('ÉCHEC apercu-' + t + ' : ' + e.message.split('\n')[0]); }
  }
  // Bulletin pays du jour (fichier statique écrit par le job).
  try {
    const b = await ctx.newPage(); await b.goto(base + '/bulletins/CI/dernier.html', { waitUntil: 'load' }); await b.waitForTimeout(1500);
    await b.pdf({ path: path.join(OUT, 'bulletin-CI.pdf'), printBackground: true, format: 'A4' }); journal.push('ok bulletin-CI'); await b.close();
  } catch (e) { journal.push('ÉCHEC bulletin : ' + e.message.split('\n')[0]); }
  fs.writeFileSync(path.join(OUT, 'journal.txt'), journal.join('\n') + '\n');
  console.log(journal.join('\n'));
  await nav.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });

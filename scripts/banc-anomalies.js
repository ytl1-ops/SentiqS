#!/usr/bin/env node
// Banc des anomalies (21/12/2026) — OUTIL TEMPORAIRE, à retirer à la mise en
// ligne. Rejoue les faits publiés de décembre (web/rapports/mensuel) dans la
// vraie page, avant (main) et après (branche), et photographie sur téléphone
// ce que YORO a signalé : fiche pays Côte d'Ivoire et Sierra Leone, fiche
// d'alerte de Sanhouman, cartes du Flux ; écrit aussi la note de risques
// Côte d'Ivoire du 12 au 18 décembre (page imprimable, Word, PowerPoint).
// Réseau extérieur refusé sauf les bibliothèques de documents.
//   node scripts/banc-anomalies.js <dossier web> <dossier de sortie> [port]
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), vm = require('vm');
const { chromium } = require('playwright');
const RACINE = path.resolve(process.argv[2]); const OUT = path.resolve(process.argv[3]); const PORT = +(process.argv[4] || 8821);
fs.mkdirSync(OUT, { recursive: true });
const HTML = fs.readFileSync(RACINE + '/SentiqS_Web.html', 'utf8');
const TOKEN = (HTML.match(/const COLLECTOR_TOKEN = '([^']+)'/) || [])[1];
const MOIS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'web', 'rapports', 'mensuel', 'faits-2026-12.json'), 'utf8'));

// classify() de la version rejouée (pas celle du job qui a écrit le cumul).
const noyau = require(RACINE + '/js/noyau.js');
const tranche = (a, b) => { const i = HTML.indexOf(a), j = HTML.indexOf(b, i); return HTML.slice(i, j); };
const ctx = Object.assign({ console, Date }, noyau); vm.createContext(ctx);
vm.runInContext(tranche('const CK_CRIT', '//  FIABILITÉ & ANTI-HALLUCINATION') + '\nthis.classify = classify;', ctx);

const FIN = Date.UTC(2026, 11, 21, 6, 0);
const ARTS = [];
let i = 0;
for (const [cy, l] of Object.entries(MOIS.pays)) for (const f of l) {
  if (!f.publieMs || f.publieMs < FIN - 9 * 86400000) continue;
  const r = ctx.classify(f.titre + ' ' + (f.resume || ''), { cy }, f.titre);
  const a = { id: 't' + (i++), title: f.titre, analysis: f.resume || '', url: f.url, _srcNom: f.source, cy, cat: r.cat, _niv: r.lvl,
    pubDate: f.publieMs, _cot: f.cotation, fromRSS: true, recos: [], crosses: [f.source] };
  if (f.titreFr) a.tr = { fr: { t: f.titreFr } };
  ARTS.push(a);
}

// ── Note de risques Côte d'Ivoire, 12 au 18 décembre (comme la capture) ──
async function noteCI(nav) {
  delete require.cache[require.resolve(RACINE + '/js/reperes-surete.js')];
  delete require.cache[require.resolve(RACINE + '/js/note-risques.js')];
  const NR = require(RACINE + '/js/note-risques.js');
  const debut = Date.UTC(2026, 11, 12), fin = Date.UTC(2026, 11, 18, 23, 59);
  const faits = (MOIS.pays.CI || []).filter((f) => f.publieMs >= debut && f.publieMs <= fin).map((f) => {
    const r = ctx.classify(f.titre + ' ' + (f.resume || ''), { cy: 'CI' }, f.titre);
    return { titre: f.titre, titreLu: f.titreFr || f.titre, resume: f.resume, cy: 'CI', pays: 'Côte d\'Ivoire', ville: '', niveau: r.lvl, cat: r.cat,
      ts: f.publieMs, cotation: f.cotation || 'non_confirme', nSources: 1, source: f.source, url: f.url };
  });
  const filtres = NR.filtrer(faits, { pays: ['CI'], debutMs: debut, finMs: fin });
  const note = NR.construire(filtres, { pays: [{ cy: 'CI', nom: 'Côte d\'Ivoire', niveau: 'jaune', libelle: 'JAUNE' }], debutMs: debut, finMs: fin, maintenantMs: fin, libellePerimetre: 'Côte d\'Ivoire' });
  fs.writeFileSync(path.join(OUT, 'note-ci.json'), JSON.stringify({ risques: note.risques, etat: note.etat }, null, 1));
  const page = await nav.newPage({ viewport: { width: 900, height: 1200 } });
  await page.setContent(NR.html(note, {}), { waitUntil: 'load' });
  await page.screenshot({ path: path.join(OUT, 'note-ci.jpg'), type: 'jpeg', quality: 80, fullPage: true });
  await page.pdf({ path: path.join(OUT, 'Note-risques-Cote-d-Ivoire.pdf'), format: 'A4', printBackground: true });
  await page.close();
  try { const D = require('docx'); fs.writeFileSync(path.join(OUT, 'Note-risques-Cote-d-Ivoire.docx'), await D.Packer.toBuffer(NR.word(D, note, {}))); } catch (e) { console.log('Word : ' + e.message); }
  try { const P = require('pptxgenjs'); await NR.powerpoint(P, note, {}).writeFile({ fileName: path.join(OUT, 'Note-risques-Cote-d-Ivoire.pptx') }); } catch (e) { console.log('PowerPoint : ' + e.message); }
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/json' };
const srv = http.createServer((req, res) => {
  const f = path.join(RACINE, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'content-encoding': 'gzip' }); res.end(zlib.gzipSync(fs.readFileSync(f)));
});
const FIGER = () => { window.figerCache = (arts, fin) => {
  try { doCollect = async () => {}; } catch (_) {} try { _appliquerArticlesPartages = () => {}; } catch (_) {} try { preTraduireRapport = async () => {}; } catch (_) {}
  try { fetchFCDOAdvice = async () => ({ date: '2026-06-19T10:00:00Z', resume: 'New information about completing a health travel declaration (‘Entry Requirements’ page.)', url: 'https://www.gov.uk/foreign-travel-advice' }); } catch (_) {}
  const m = {}; (SRCS || []).forEach((s) => { m[s.n] = s.id; });
  const dec = Date.now() - fin;
  ALL = arts.map((a) => Object.assign({}, a, { pubDate: a.pubDate + dec, primary: m[a._srcNom] || (SRCS[0] && SRCS[0].id), srcs: [m[a._srcNom] || SRCS[0].id], level: a._niv, time: fmtAge(a.pubDate + dec), score: 68 }));
  try { if (typeof semerTraductionsArticles === 'function') semerTraductionsArticles(ALL); } catch (_) {}
  try { ALL = dedupliquerArticles(ALL); } catch (_) {}
}; };

(async () => {
  await new Promise((r) => srv.listen(PORT, r)); const base = 'http://localhost:' + PORT;
  const nav = await chromium.launch({ args: ['--no-sandbox'] });
  await noteCI(nav);
  const contexte = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await contexte.newPage(); const err = []; page.on('pageerror', (e) => err.push(e.message));
  await page.route('**', (r) => { const u = r.request().url(); if (u.startsWith(base) || ['font', 'stylesheet'].includes(r.request().resourceType())) return r.continue(); return r.abort(); });
  await page.addInitScript(() => { try { sessionStorage.setItem('sentinel_intro_vue', '1'); localStorage.setItem('sentinel_lang', 'fr'); localStorage.setItem('sentinel_aff_images', 'non'); } catch (_) {} });
  await page.addInitScript(FIGER);
  await page.goto(base + '/SentiqS_Web.html#collecteur-' + TOKEN, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(3500);
  await page.addStyleTag({ content: '.proxy-bar,.cbar,#collecteBar{display:none!important}' });
  await page.evaluate(({ arts, fin }) => { figerCache(arts, fin); }, { arts: ARTS, fin: FIN });
  const mesures = {};
  // Fiche pays : sections une à une.
  for (const cy of ['CI', 'SL']) {
    await page.evaluate(async (c) => { await ouvrirVuePays(c); }, cy); await page.waitForTimeout(2500);
    const sections = await page.evaluate((c) => [...document.querySelectorAll('#vuePaysOverlay details.vp-sec')].map((d) => ({ id: d.id, titre: d.querySelector('summary').textContent.trim(), texte: d.innerText.slice(0, 2500) })), cy);
    mesures['fiche-' + cy] = sections;
    for (const [k, id] of [['haut', null], ['briefing', 'vp-briefing-' + cy], ['chrono', 'vp-chrono-' + cy], ['incidents', 'vp-incidents-' + cy], ['actus', 'vp-actus-' + cy]]) {
      await page.evaluate((x) => { const o = document.querySelector('#vuePaysOverlay > div'); if (!x) { o.scrollTop = 0; return; } const e = document.getElementById(x); if (e) e.scrollIntoView({ block: 'start' }); }, id);
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(OUT, 'fiche-' + cy + '-' + k + '.jpg'), type: 'jpeg', quality: 80 });
    }
    // Veille régionale : la section sans ancre, après les incidents.
    await page.evaluate(() => { const d = [...document.querySelectorAll('#vuePaysOverlay details.vp-sec')].find((x) => /Veille régionale/.test(x.textContent)); if (d) d.scrollIntoView({ block: 'start' }); });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT, 'fiche-' + cy + '-veille.jpg'), type: 'jpeg', quality: 80 });
    await page.evaluate(() => { const o = document.getElementById('vuePaysOverlay'); if (o) o.remove(); });
  }
  // Fiche d'alerte de Sanhouman.
  const id = await page.evaluate(() => { const a = ALL.find((x) => /Sanhouman/.test(x.title)); return a ? a.id : null; });
  if (id) {
    await page.evaluate((x) => { switchView('flux', document.querySelector('.ntab[data-view=flux]')); showDet(x); }, id); await page.waitForTimeout(1500);
    mesures.sanhouman = await page.evaluate(() => { const d = document.querySelector('.fiche-syn'); const h = document.querySelector('.det-pubdate'); return { fiche: d ? d.innerText : null, survenance: [...document.querySelectorAll('.det-pubdate')].map((e) => e.innerText) }; });
    await page.screenshot({ path: path.join(OUT, 'alerte-sanhouman-1.jpg'), type: 'jpeg', quality: 80 });
    await page.evaluate(() => { const d = document.querySelector('.fiche-syn'); if (d) d.scrollIntoView({ block: 'start' }); }); await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT, 'alerte-sanhouman-2.jpg'), type: 'jpeg', quality: 80 });
  }
  mesures.nbArticles = await page.evaluate(() => ALL.length);
  mesures.doublonsTiakola = await page.evaluate(() => ALL.filter((a) => /Tiakola/.test(a.title)).length);
  mesures.err = err.slice(0, 5);
  fs.writeFileSync(path.join(OUT, 'mesures.json'), JSON.stringify(mesures, null, 1));
  console.log(JSON.stringify({ nb: mesures.nbArticles, tiakola: mesures.doublonsTiakola, sanhouman: mesures.sanhouman, err: mesures.err }, null, 1));
  await nav.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });

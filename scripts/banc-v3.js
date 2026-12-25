// TEMPORAIRE (25/12/2026) — captures avant/après des maquettes, à retirer à la fusion.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const B = require('./lib/bulletin');
const SORTIE = process.env.SORTIE || '/tmp/captures';
const AVANT = process.env.AVANT || '/tmp/avant';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const servir = (racine, port) => new Promise((ok) => http.createServer((q, r) => {
  const f = path.join(racine, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(port, ok));
const jeton = fs.readFileSync('web/SentiqS_Web.html', 'utf8').match(/const COLLECTOR_TOKEN = '([^']+)'/)[1];
const journal = [];
const dire = (...a) => { console.log(...a); journal.push(a.join(' ')); };

async function ouvrir(nav, port, nom) {
  const page = await nav.newPage({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  page.on('pageerror', (e) => dire('ERREUR ' + nom + ' : ' + e.message));
  await page.goto('http://localhost:' + port + '/SentiqS_Web.html#collecteur-' + jeton, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(3000);
  return page;
}
async function capture(page, nom, avant) {
  try {
    if (avant) await page.evaluate(avant);
    await page.waitForTimeout(/flux|groupe/.test(nom) ? 30000 : 3500);
    if (/flux/.test(nom)) dire(nom + ' : ' + await page.evaluate(() => document.querySelectorAll('#feed .art').length + ' cartes, ' + document.querySelectorAll('#feed .v3-groupe').length + ' groupes'));
    await page.screenshot({ path: path.join(SORTIE, nom + '.jpg'), type: 'jpeg', quality: 80 });
    dire('capture ' + nom);
  } catch (e) { dire('ECHEC ' + nom + ' : ' + e.message.split('\n')[0]); }
}
const vue = (v) => `(() => { document.querySelectorAll('#vuePaysOverlay,#v3Crise').forEach(e => e.remove()); document.querySelectorAll('[id*="Overlay"],[id*="opup"]').forEach(e => { if (e.id !== 'authOverlay') e.style.display = 'none'; }); switchView('${v}', document.querySelector('[data-view=${v}]')); window.scrollTo(0, 0); })()`;

(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  await servir(path.resolve('web'), 8741); await servir(path.join(AVANT, 'web'), 8742);
  const nav = await chromium.launch({ args: ['--no-sandbox'] });
  const apres = await ouvrir(nav, 8741, 'après');
  dire('collecte…');
  await Promise.race([apres.evaluate(async () => { await detectProxy(); await doCollect(); }).catch((e) => dire('collecte : ' + e.message.split('\n')[0])), apres.waitForTimeout(4 * 60000)]);
  await apres.waitForTimeout(45000); // traductions
  const actus = await apres.evaluate(() => JSON.stringify(ALL));
  dire('actus : ' + JSON.parse(actus).length);
  const avant = await ouvrir(nav, 8742, 'avant');
  const semees = await apres.evaluate(() => JSON.stringify(TR_CACHE));
  await avant.evaluate(([a, t]) => { ALL = JSON.parse(a); Object.assign(TR_CACHE, JSON.parse(t)); }, [actus, semees]);
  for (const [p, s] of [[avant, 'avant'], [apres, 'apres']]) {
    await capture(p, s + '-1-accueil', vue('dashboard'));
    await capture(p, s + '-2-niveaux', vue('alertes'));
    if (s === 'apres') await capture(p, s + '-2b-pays-touche', `(async () => { await SentiqV3.choisirPays('CI'); document.getElementById('v3Choix').scrollIntoView({ block: 'end' }); })()`);
    // Flux : la traduction à la demande est coupée ici (services gratuits lents depuis un atelier).
    await p.evaluate(() => { preTraduireRapport = async () => {}; });
    await capture(p, s + '-3-flux', vue('flux'));
    dire(s + ' flux : ' + await p.evaluate(async () => {
      try {
        const t = getFiltered();
        const fini = await Promise.race([renderFeed().then(() => 'rendu'), new Promise((r) => setTimeout(() => r('toujours en cours après 60 s'), 60000))]);
        await new Promise((r) => setTimeout(r, 3000));
        return fini + ' ; ALL ' + ALL.length + ' ; filtrés ' + t.length + ' ; cartes ' + document.querySelectorAll('#feed .art').length + ' ; groupes ' + document.querySelectorAll('#feed .v3-groupe').length;
      } catch (e) { return 'ERREUR ' + e.message + ' ' + (e.stack || '').split('\n')[1]; }
    }));
    await capture(p, s + '-3c-flux-rendu', `window.scrollTo(0, 0)`);
    if (s === 'apres') await capture(p, s + '-3b-groupe', `(() => { const d = document.querySelector('#feed .v3-groupe'); if (!d) throw new Error('aucun groupe'); d.open = true; d.scrollIntoView({ block: 'center' }); })()`);
    await capture(p, s + '-4-fiche', `ouvrirVuePays('CI')`);
  }
  await capture(apres, 'apres-4b-crise', `(() => { SentiqV3.ouvrirModeCrise('CI'); })()`);
  // Bulletins : mêmes données, page d'avant et générateur d'avant.
  const Bavant = require(path.join(AVANT, 'scripts/lib/bulletin.js'));
  await apres.evaluate(() => chargerScriptLocal('js/presentation-1.js', 'SentiqPresentation1')).catch((e) => dire('p1 : ' + e.message));
  const jour = new Date().toISOString().slice(0, 10);
  const feuille = await nav.newPage({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1.5 });
  for (const cy of ['CI', 'NG', 'CD']) {
    for (const [p, s, gen] of [[avant, 'avant', Bavant], [apres, 'apres', B]]) {
      try {
        const d = await p.evaluate(async (c) => { const x = donneesBulletinPays(c); if (typeof SentiqV3 !== 'undefined') x.aVenir = await SentiqV3.aVenirPays(c, 7).catch(() => []); return x; }, cy);
        dire(s + ' ' + cy + ' : ' + d.faitsNotables + ' faits notables ; ' + d.faits.map((f) => f.titre).join(' | '));
        await feuille.setContent(gen.rendre(d, { jour, genereMs: Date.now() }));
        await capture(feuille, s + '-5-bulletin-' + cy);
      } catch (e) { dire('ECHEC bulletin ' + s + ' ' + cy + ' : ' + e.message.split('\n')[0]); }
    }
  }
  fs.writeFileSync(path.join(SORTIE, 'journal.txt'), journal.join('\n'));
  await nav.close(); process.exit(0);
})().catch((e) => { console.error(e); fs.writeFileSync(path.join(SORTIE, 'journal.txt'), journal.join('\n') + '\n' + e.stack); process.exit(1); });

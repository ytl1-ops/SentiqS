#!/usr/bin/env node
// Test de fumee : la page de production se charge-t-elle reellement ?
//
// Tous les autres controles lisent le fichier sans jamais l'executer. Ils ne
// voient donc pas une rupture d'execution — une dependance manquante, un
// script charge dans le mauvais ordre, une CSP qui refuse une ressource.
// C'est exactement le risque introduit le jour ou le noyau logique est sorti
// du script inline vers web/js/noyau.js.
//
// Ce controle sert la page sur un serveur local, l'ouvre dans un navigateur
// sans interface, coupe tout acces reseau exterieur (on teste le chargement,
// pas la collecte) et verifie que les fonctions de decision existent, qu'un
// score de pays se calcule, et qu'aucune erreur JS n'a ete levee.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const RACINE = path.join(__dirname, '..', 'web');
const PORT = Number(process.env.PORT_FUMEE || 8731);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png',
  '.xml': 'application/xml', '.txt': 'text/plain', '.mp4': 'video/mp4',
};

// NAVIGATEUR=firefox ou webkit (Safari) pour les autres moteurs.
const NAVIGATEUR = process.env.NAVIGATEUR || 'chromium';
let moteur;
try { moteur = require('playwright')[NAVIGATEUR]; }
catch (_) {
  console.log('· playwright absent : test de fumee ignore (installez-le pour l\'executer).');
  process.exit(0);
}

const serveur = http.createServer((req, res) => {
  const rel = decodeURIComponent(String(req.url).split('?')[0]);
  const f = path.join(RACINE, rel);
  if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    res.writeHead(404); return res.end();
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise((r) => serveur.listen(PORT, r));
  const base = 'http://localhost:' + PORT;

  const lancement = NAVIGATEUR === 'chromium' ? { args: ['--no-sandbox'] } : {};
  if (process.env.CHROMIUM_PATH) lancement.executablePath = process.env.CHROMIUM_PATH;

  let nav;
  try { nav = await moteur.launch(lancement); }
  catch (e) {
    console.log('· navigateur indisponible : test de fumee ignore (' + (e.message || e).split('\n')[0] + ')');
    serveur.close(); process.exit(0);
  }

  const page = await nav.newPage();
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(String(e && e.message ? e.message : e)));
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push('[console] ' + m.text()); });
  // Rien ne sort vers l'exterieur : on verifie le chargement, pas le reseau.
  await page.route('**', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));

  let sonde;
  try {
    await page.goto(base + '/SentiqS_Web.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(2500);
    sonde = await page.evaluate(async () => { try {
      const noyau = ['getNivKey', 'matchMot', 'dateEvenementMs', 'motsSignificatifs',
                     'borneRougeVerifie', 'articlesSontDoublons', 'normaliserAccents'];
      const manquants = noyau.filter((n) => typeof globalThis[n] !== 'function');
      let score = null;
      try { if (typeof calcAlertScore === 'function') { const s = calcAlertScore('BF'); score = s && s.key; } }
      catch (e) { score = 'ERREUR: ' + e.message; }
      return {
        manquants,
        score,
        classifieCritique: typeof classify === 'function'
          && classify('Attentat revendique dans la capitale', { cy: 'SN', cat: 'securite' }).lvl === 'crit',
        nbSources: typeof SRCS !== 'undefined' ? SRCS.length : 0,
        // Signature de la page servie (27/11/2026) : le job l'écrit dans
        // version.json, la page la compare à la sienne pour annoncer une
        // nouvelle version. Elles doivent coïncider, sinon le bandeau
        // « nouvelle version » s'afficherait en permanence.
        signature: typeof signatureCode === 'function' ? signatureCode() : null,
        // Un flux dont la date est enveloppee d'espaces et de retours a la
        // ligne (la forme exacte de Jeune Afrique) doit etre date. Sans le
        // trim() de parseRSS, ses 30 articles etaient sans date, donc
        // ecartes : la source paraissait muette. Mesure du 07/09/2026.
        dateEntoureeLue: (() => {
          if (typeof parseRSS !== 'function') return false;
          const xml = '<?xml version="1.0"?><rss version="2.0"><channel><title>t</title><item>'
            + '<title><![CDATA[Attaque contre un convoi pres de Gao]]></title>'
            + '<link>https://exemple.test/a</link>'
            + '<pubDate>\n                            <![CDATA[2026-09-07T08:50:13+00:00]]>\n                        </pubDate>'
            + '<description><![CDATA[Depeche.]]></description></item></channel></rss>';
          const arts = parseRSS(xml, { id: 'fumee', cy: 'ML', score: 80, cat: 'securite', n: 'fumee' }) || [];
          return arts.length === 1 && arts[0].pubDate > 0;
        })(),
        // Un flux precede d'un retour a la ligne avant « <?xml » (la forme
        // exacte de Diario Rombe, 07/09/2026) doit etre lu. Sans le retrait
        // des espaces de tete, DOMParser refuse tout le document et la
        // source parait muette.
        documentPrecedeDEspacesLu: (() => {
          if (typeof parseRSS !== 'function') return false;
          const xml = '\r\n<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>t</title><item>'
            + '<title>Attaque contre un poste a Malabo</title><link>https://exemple.test/b</link>'
            + '<pubDate>Mon, 07 Sep 2026 08:00:00 +0000</pubDate><description>Depeche.</description></item></channel></rss>';
          const arts = parseRSS(xml, { id: 'fumee2', cy: 'GQ', score: 80, cat: 'securite', n: 'fumee2' }) || [];
          return arts.length === 1;
        })(),
        // Un plan de site d'actualites (09/12/2026) doit se lire comme un
        // flux : The New Times (Rwanda) n'est joignable que par lui. Le plan
        // n'est pas range par date ; les douze retenus doivent etre les douze
        // plus recents, le plus recent d'abord, avec son image.
        planActusLu: (() => {
          if (typeof parseRSS !== 'function') return 'absente';
          const base = Date.parse('2026-12-09T12:00:00Z');
          const ordre = [5, 0, 13, 2, 9, 1, 12, 4, 8, 3, 11, 6, 10, 7];
          const xml = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'
            + ' xmlns:news="http://www.google.com/schemas/sitemap-news/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">'
            + ordre.map((h) => '<url><loc>https://exemple.test/p' + h + '</loc><news:news><news:publication><news:name>T</news:name>'
              + '<news:language>en</news:language></news:publication><news:publication_date>' + new Date(base - h * 3600000).toISOString()
              + '</news:publication_date><news:title>Gunmen attack a police post in Kigali, report ' + h + ' &amp; more</news:title></news:news>'
              + '<image:image><image:loc>https://exemple.test/i' + h + '.jpg</image:loc><image:title>Legende ' + h + '</image:title></image:image></url>').join('')
            + '</urlset>';
          const arts = parseRSS(xml, { id: 'fumee3', cy: 'RW', score: 72, cat: 'securite', n: 'fumee3' }) || [];
          const ok = arts.length === 12 && arts[0].url === 'https://exemple.test/p0' && arts[11].url === 'https://exemple.test/p11'
            && arts[0].title === 'Gunmen attack a police post in Kigali, report 0 & more' && arts[0].pubDate === base
            && arts[0]._media && arts[0]._media.img === 'https://exemple.test/i0.jpg';
          return ok ? 'ok' : (arts.length + ' article(s) : ' + arts.slice(0, 2).map((a) => a.url + ' ' + a.title).join(' | '));
        })(),
        // Bascule FR → EN → FR sur le DOM réel (21/10/2026) : avant, le
        // sélecteur n'existait que sur l'écran de connexion et l'appli restait
        // à moitié en français. Un libellé d'interface doit passer en anglais,
        // y compris s'il est ajouté APRÈS la bascule ; un titre d'actu jamais ;
        // et revenir au français rend le texte d'origine.
        bascule: await (async () => {
          if (typeof setLang !== 'function' || typeof SentiqLangue === 'undefined') return 'absente';
          const avant = document.createElement('p'); avant.textContent = 'Tableau de bord';
          const actu = document.createElement('p'); actu.textContent = 'Attaque contre un poste a Malabo';
          ALL = [{ id: 'fumee-langue', title: 'Attaque contre un poste a Malabo', analysis: '' }];
          document.body.append(avant, actu);
          setLang('en');
          const apres = document.createElement('p'); apres.textContent = 'Paramètres';
          document.body.append(apres);
          // La table anglaise se charge à la demande (18/12/2026) :
          // on attend qu'elle soit arrivée avant de lire le texte.
          if (typeof SentiqLangue.chargerTable === 'function') await SentiqLangue.chargerTable();
          await new Promise((r) => setTimeout(r, 50));
          const en = [avant.textContent, apres.textContent, actu.textContent, localStorage.getItem('sentinel_lang')].join('|');
          setLang('fr');
          const fr = [avant.textContent, apres.textContent, actu.textContent, localStorage.getItem('sentinel_lang')].join('|');
          avant.remove(); actu.remove(); apres.remove(); ALL = [];
          return en === 'Dashboard|Settings|Attaque contre un poste a Malabo|en'
            && fr === 'Tableau de bord|Paramètres|Attaque contre un poste a Malabo|fr' ? 'ok' : (en + ' / ' + fr);
        })(),
      };
      } catch (e) {
        // La sonde elle-meme ne doit jamais planter : quand le script inline
        // n'a pas pu s'executer, c'est le diagnostic qui compte, pas la trace.
        return { manquants: ['sonde interrompue'], score: null, classifieCritique: false, dateEntoureeLue: false, documentPrecedeDEspacesLu: false, planActusLu: 'sonde interrompue',
                 nbSources: 0, panne: String(e && e.message ? e.message : e) };
      }
    });
  } finally {
    await nav.close(); serveur.close();
  }

  // Le reseau est volontairement coupe : ces echecs-la sont attendus.
  const bloquantes = erreurs.filter((e) => !/Failed to fetch|net::ERR|ERR_FAILED|Load failed|ERR_BLOCKED|Cross-Origin Request Blocked|NS_ERROR_|NetworkError when attempting/i.test(e));

  console.log('Fonctions du noyau presentes dans la page : ' + (7 - sonde.manquants.length) + '/7');
  console.log('Sources chargees : ' + sonde.nbSources);
  console.log('Score de pays calculable : ' + sonde.score);
  console.log('Classification d\'un incident : ' + (sonde.classifieCritique ? 'critique, comme attendu' : 'INATTENDUE'));
  console.log('Date de flux entouree d\'espaces : ' + (sonde.dateEntoureeLue ? 'lue' : 'PERDUE'));
  console.log('Flux precede d\'espaces avant <?xml : ' + (sonde.documentPrecedeDEspacesLu ? 'lu' : 'REFUSE'));
  console.log('Plan de site d\'actualites lu comme un flux : ' + sonde.planActusLu);
  console.log('Bascule de langue FR → EN → FR : ' + sonde.bascule);
  const sigJob = require('./lib/signature-page').signaturePage(require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'web', 'SentiqS_Web.html'), 'utf8'));
  const signatureOk = sonde.signature === sigJob;
  console.log('Signature de la page (job / navigateur) : ' + sigJob + ' / ' + sonde.signature + (signatureOk ? '' : ' DIFFERENTES'));
  console.log('Erreurs JS non liees au reseau : ' + bloquantes.length);
  bloquantes.slice(0, 8).forEach((e) => console.error('   ' + e.slice(0, 200)));

  const ko = sonde.manquants.length || bloquantes.length || !sonde.nbSources
    || !sonde.classifieCritique || !sonde.dateEntoureeLue || !sonde.documentPrecedeDEspacesLu || sonde.planActusLu !== 'ok' || sonde.bascule !== 'ok' || !sonde.score || String(sonde.score).startsWith('ERREUR') || !signatureOk;
  if (ko) {
    if (sonde.panne) console.error('\n✗ Le script inline n\'a pas pu s\'executer : ' + sonde.panne);
    if (sonde.manquants.length) console.error('\n✗ Absentes de la page : ' + sonde.manquants.join(', '));
    console.error('\n✗ La page ne se charge pas correctement.');
    process.exit(1);
  }
  console.log('\n✓ La page se charge, le noyau est en place, les decisions se calculent.');
})();

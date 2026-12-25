#!/usr/bin/env node
'use strict';
// Écrit web/agenda/veille.json : les événements datés à venir trouvés chez les
// médias, les rubriques showbiz et route et les organismes routiers des pays
// prioritaires, la Côte d'Ivoire d'abord. Gratuit, sans clé ; robots.txt
// respecté, un article n'est ouvert que pour y chercher sa date.
const fs = require('node:fs');
const path = require('node:path');
const noyau = require('../web/js/noyau.js');
const M = require('./lib/moisson-agenda.js');
const { reglesRobots, cheminPermis } = require('./lib/fetch-respectueux.js');
const { lireRegistre } = require('./lib/registre-page.js');

const RACINE = path.join(__dirname, '..');
const SORTIE = path.join(RACINE, 'web', 'agenda', 'veille.json');
const UA = 'SentiqSBot/1.0 (+https://sentiqs-235ce.web.app; veille agenda)';
const PAYS = ['CI', 'BF', 'ML', 'GN', 'SN', 'BJ', 'TG', 'NE', 'CM'];
// Sources dédiées : showbiz et culture, routes et organismes routiers.
const DEDIEES = [
  ['CI', 'Abidjan.net Showbiz', 'showbiz', 'https://news.abidjan.net/dossier/1863-showbiz/articles'],
  ['CI', 'Abidjan.net Culture', 'showbiz', 'https://news.abidjan.net/dossier/4146-activites-artistiques-et-culturelles-2026'],
  ['CI', 'Ministère de l’Entretien routier', 'route', 'https://www.entretienroutier.gouv.ci/all-communiques.php'],
  ['BF', 'Burkina24 Musique', 'showbiz', 'https://burkina24.com/category/actualite/culture/musique-culture/feed/'],
  ['BF', 'Burkina24 Infrastructures', 'route', 'https://burkina24.com/category/actualite/societe/infrastructures/feed/'],
  ['SN', 'AGEROUTE Sénégal', 'route', 'https://ageroute.sn/category/communiques'],
  ['GN', 'Guinéenews Culture', 'showbiz', 'https://guineenews.org/category/culture/feed/'],
  ['CI', 'AIP Culture', 'showbiz', 'https://www.aip.ci/category/culture/feed/'],
  ['CI', 'AIP Société', 'presse', 'https://www.aip.ci/category/societe/feed/'],
  ['CI', 'Fraternité Matin Culture', 'showbiz', 'https://www.fratmat.info/category/culture/feed/'],
  ['CI', 'Économie Ivoirienne, agenda', 'presse', 'https://www.economie-ivoirienne.ci/agenda'],
];
// Organismes officiels des routes et ministères des travaux publics (25/12/2026,
// YORO : « des pages qui relaient ces actus, 54 pays, fiables »). Critère : site
// de l'organisme lui-même ; ceux qui ne répondent pas sont retirés de la liste.
const OFFICIELS = {
  AO: ['https://www.inea.gov.ao/', 'https://minop.gov.ao/'], BF: ['https://www.infrastructures.gov.bf/'], BI: ['https://or.bi/'],
  BJ: ['https://sirb.bj/', 'https://cadredevie.bj/'], BW: ['https://www.gov.bw/'], CD: ['https://officedesroutes.cd/', 'https://foner.cd/'],
  CG: ['https://grandstravaux.gouv.cg/'], CI: ['https://www.ageroute.ci/', 'https://www.fer.ci/', 'https://www.entretienroutier.gouv.ci/', 'https://www.oser.ci/'],
  CM: ['https://www.mintp.cm/'], CV: ['https://icv.cv/'], DJ: ['https://www.adr.dj/'], DZ: ['https://www.mtp.gov.dz/'],
  EG: ['https://www.garblt.gov.eg/', 'https://www.mot.gov.eg/'], ET: ['https://www.era.gov.et/'], GA: ['https://www.travauxpublics.gouv.ga/'],
  GH: ['https://www.highways.gov.gh/', 'https://mrh.gov.gh/'], GM: ['https://nra.gm/'], GN: ['https://mtp.gov.gn/'],
  KE: ['https://kenha.co.ke/', 'https://kura.go.ke/'], LR: ['https://mpw.gov.lr/'], LS: ['https://www.roadsdirectorate.org.ls/'],
  MA: ['https://www.equipement.gov.ma/', 'https://www.adm.co.ma/'], MG: ['https://www.arm.mg/'], MR: ['https://equipement.gov.mr/'],
  MU: ['https://rda.govmu.org/'], MW: ['https://www.ra.org.mw/'], MZ: ['https://www.ane.gov.mz/'], NA: ['https://www.ra.org.na/'],
  NG: ['https://ferma.gov.ng/', 'https://works.gov.ng/'], RW: ['https://www.rtda.gov.rw/'], SL: ['https://slra.gov.sl/'],
  SN: ['https://ageroute.sn/', 'https://www.fera.sn/'], TG: ['https://travauxpublics.gouv.tg/', 'https://safer.tg/'],
  TN: ['http://www.equipement.tn/'], TZ: ['https://www.tanroads.go.tz/', 'https://www.tarura.go.tz/'], UG: ['https://works.go.ug/'],
  ZA: ['https://www.nra.co.za/', 'https://www.jra.org.za/'], ZM: ['https://www.rda.org.zm/'], ZW: ['https://www.zinara.co.zw/'],
};
// Les annonces datent souvent de plusieurs semaines : les pages suivantes d'un
// flux (WordPress) sont lues aussi, jusqu'à 45 jours en arrière.
const PAGES_FLUX = 6;
// Recherches sur les sites de presse qui les acceptent (flux de recherche).
const RECHERCHES = { fr: [['concert', 'showbiz'], ['festival', 'showbiz'], ['spectacle', 'showbiz'], ['foire', 'presse'], ['forum', 'presse'], ['se tiendra', 'presse'], ['prévu le', 'presse'], ['fermeture', 'route'], ['déviation', 'route'], ['travaux route', 'route']],
  en: [['concert', 'showbiz'], ['festival', 'showbiz'], ['conference', 'presse'], ['scheduled', 'presse'], ['road closure', 'route']],
  pt: [['concerto', 'showbiz'], ['festival', 'showbiz'], ['conferência', 'presse'], ['estrada encerrada', 'route'], ['obras', 'route']] };
const ANGLOPHONES = ['BW', 'ER', 'ET', 'GH', 'GM', 'KE', 'LR', 'LS', 'LY', 'MU', 'MW', 'NA', 'NG', 'RW', 'SC', 'SD', 'SL', 'SO', 'SS', 'SZ', 'TZ', 'UG', 'ZA', 'ZM', 'ZW', 'EG'];
const LUSOPHONES = ['AO', 'CV', 'GW', 'MZ', 'ST'];

const robots = new Map();
const dernier = new Map();
const refus = new Map();
async function lire(url) {
  const u = new URL(url);
  if (!robots.has(u.origin)) robots.set(u.origin, fetch(u.origin + '/robots.txt', { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.text() : '')).catch(() => ''));
  if (!cheminPermis(reglesRobots(await robots.get(u.origin)), u.pathname + u.search)) return { raison: 'robots.txt' };
  // Une seconde au moins entre deux demandes au même site.
  const tour = Math.max(Date.now(), (dernier.get(u.host) || 0) + 1000);
  dernier.set(u.host, tour);
  await new Promise((ok) => setTimeout(ok, tour - Date.now()));
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(12000) });
    return r.ok ? { texte: await r.text() } : { raison: 'HTTP ' + r.status };
  } catch (e) { return { raison: e.name }; }
}
async function enParallele(liste, n, f) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < liste.length) await f(liste[i++]); }));
}

async function main() {
  const html = fs.readFileSync(path.join(RACINE, 'web', 'SentiqS_Web.html'), 'utf8');
  const detecter = M.detecteur(html);
  const { srcs, noms } = lireRegistre(html);
  const tous = Object.keys(noms);
  const registre = srcs.filter((s) => tous.includes(s.cy));
  const officiels = Object.entries(OFFICIELS).flatMap(([cy, urls]) => urls.map((url) => [cy, new URL(url).hostname.replace(/^www\./, ''), 'route', url]));
  const taches = DEDIEES.concat(officiels).map(([cy, source, theme, url]) => ({ cy, source, theme, url, dediee: true }));
  const sites = new Map();
  for (const s of registre.filter((x) => /^https?:/.test(x.rss || '') && !/google|bing|gdelt|reliefweb/.test(x.rss)).sort((a, b) => b.score - a.score)) {
    const origine = new URL(s.rss).origin;
    taches.push({ cy: s.cy, source: s.n, theme: 'presse', url: s.rss });
    if (!sites.has(origine) && [...sites.values()].filter((x) => x.cy === s.cy).length < (s.cy === 'CI' ? 10 : PAYS.includes(s.cy) ? 6 : 3)) sites.set(origine, { cy: s.cy, source: s.n });
  }
  for (const [origine, s] of sites) {
    for (const [q, theme] of RECHERCHES[LUSOPHONES.includes(s.cy) ? 'pt' : ANGLOPHONES.includes(s.cy) ? 'en' : 'fr']) taches.push({ cy: s.cy, source: s.source, theme, url: origine + '/?s=' + encodeURIComponent(q) + '&feed=rss2' });
  }
  taches.forEach((t) => { t.noms = noms; });
  const trouves = [], aOuvrir = new Map(), muets = new Set();
  await enParallele(taches, 24, async (t) => {
    if (refus.has(new URL(t.url).origin + '?s') && t.url.includes('?s=')) return;
    t.essaye = true;
    const r = await lire(t.url);
    if (!r.texte) { if (t.url.includes('?s=')) refus.set(new URL(t.url).origin + '?s', r.raison); if (t.dediee) muets.add(t.source + ' (' + r.raison + ')'); t.raison = r.raison; return; }
    const flux = /<(rss|feed|rdf)[\s>:]/i.test(r.texte.slice(0, 1000));
    if (!flux && !t.dediee) { if (t.url.includes('?s=')) refus.set(new URL(t.url).origin + '?s', 'pas un flux'); return; }
    const articles = flux ? M.lireFlux(r.texte) : M.liensPage(r.texte, t.url).slice(0, 40);
    t.lu = articles.length;
    if (!flux) t.page = ((r.texte.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').replace(/\s+/g, ' ').trim().slice(0, 90);
    if (flux && !t.url.includes('?s=') && /feed\/?$/.test(t.url)) {
      for (let n = 2; n <= PAGES_FLUX && articles.length; n++) {
        const p = await lire(t.url + '?paged=' + n);
        const suite = p.texte ? M.lireFlux(p.texte) : [];
        if (!suite.length || suite[0].url === articles[0].url) break;
        articles.push(...suite);
        if (suite[suite.length - 1].pub < Date.now() - 45 * 86400000) break;
      }
    }
    for (const a of articles) {
      const e = flux ? M.evenement(a, detecter, t, false) : null;
      if (e) trouves.push(e);
      else if ((!flux || (detecter(a.titre, a.corps.slice(0, 400)) && a.pub > Date.now() - 15 * 86400000)) && !aOuvrir.has(a.url)) aOuvrir.set(a.url, Object.assign({ t }, a));
    }
  });
  // Titre d'agenda sans date dans le résumé : la date est cherchée dans l'article.
  const lot = [...aOuvrir.values()].sort((a, b) => (b.t.dediee ? 1 : 0) - (a.t.dediee ? 1 : 0) || (a.t.cy === 'CI' ? -1 : 0) - (b.t.cy === 'CI' ? -1 : 0) || b.pub - a.pub).slice(0, 1400);
  let lus = 0;
  await enParallele(lot, 16, async (a) => {
    const r = await lire(a.url);
    if (!r.texte) return;
    lus++;
    const p = M.lireArticle(r.texte);
    const e = M.evenement({ titre: a.titre, url: a.url, corps: p.corps, pub: a.pub || p.pub }, detecter, a.t, true);
    if (e) trouves.push(e);
  });
  let anciens = [];
  try { anciens = JSON.parse(fs.readFileSync(SORTIE, 'utf8')).evenements || []; } catch (_) { /* premier passage */ }
  const evenements = M.fusionner(anciens, trouves, Date.now());
  const lexique = noyau.lexiqueCasse(evenements.map((e) => e.titre).concat(Object.values(noms).map((n) => 'à ' + n.fr)));
  evenements.forEach((e) => { e.titre = noyau.enPhrase(e.titre, lexique); });
  if (!evenements.length) { console.log('Aucun événement : fichier laissé tel quel.'); return; }
  fs.mkdirSync(path.dirname(SORTIE), { recursive: true });
  fs.writeFileSync(SORTIE, JSON.stringify({ maj: new Date().toISOString(), evenements }) + '\n');
  const compte = (f) => Object.entries(evenements.reduce((m, e) => ((m[f(e)] = (m[f(e)] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ');
  console.log('✓ ' + evenements.length + ' événements à venir (' + trouves.length + ' trouvés à ce passage) — ' + taches.length + ' flux et pages, ' + lus + '/' + lot.length + ' articles ouverts');
  console.log('  pays : ' + compte((e) => e.cy));
  console.log('  thèmes : ' + compte((e) => e.theme) + ' · types : ' + compte((e) => e.type));
  if (muets.size) console.log('  sources dédiées illisibles : ' + [...muets].join(' ; '));
  // Couverture pays par pays : sources lisibles et événements retenus.
  const couverture = Object.keys(noms).map((cy) => ({
    cy, pays: noms[cy].fr,
    medias: [...new Set(taches.filter((t) => t.cy === cy && !t.dediee && t.lu > 0).map((t) => t.source))],
    speciales: taches.filter((t) => t.cy === cy && t.dediee).map((t) => ({ nom: t.source, url: t.url, lu: t.lu || 0, raison: t.raison || '', titre: t.page || '' })),
    evenements: evenements.filter((e) => e.cy === cy).length,
  }));
  if (process.env.COUVERTURE) fs.writeFileSync(process.env.COUVERTURE, JSON.stringify(couverture, null, 1));
  console.log('  pays avec au moins un média lu : ' + couverture.filter((c) => c.medias.length).length + '/' + couverture.length + ' · avec un événement : ' + couverture.filter((c) => c.evenements).length);
}
if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });

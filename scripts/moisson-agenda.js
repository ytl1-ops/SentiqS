#!/usr/bin/env node
'use strict';
// Écrit web/agenda/veille.json : les événements datés à venir trouvés chez les
// médias, les rubriques showbiz et route et les organismes routiers des pays
// prioritaires, la Côte d'Ivoire d'abord. Gratuit, sans clé ; robots.txt
// respecté, un article n'est ouvert que pour y chercher sa date.
const fs = require('node:fs');
const path = require('node:path');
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
// Les annonces datent souvent de plusieurs semaines : les pages suivantes d'un
// flux (WordPress) sont lues aussi, jusqu'à 45 jours en arrière.
const PAGES_FLUX = 6;
// Recherches sur les sites de presse qui les acceptent (flux de recherche).
const RECHERCHES = { fr: [['concert', 'showbiz'], ['festival', 'showbiz'], ['spectacle', 'showbiz'], ['foire', 'presse'], ['forum', 'presse'], ['se tiendra', 'presse'], ['prévu le', 'presse'], ['fermeture', 'route'], ['déviation', 'route'], ['travaux route', 'route']],
  en: [['concert', 'showbiz'], ['festival', 'showbiz'], ['conference', 'presse'], ['scheduled', 'presse'], ['road closure', 'route']] };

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
  const registre = srcs.filter((s) => PAYS.includes(s.cy));
  const taches = DEDIEES.map(([cy, source, theme, url]) => ({ cy, source, theme, url, dediee: true }));
  const sites = new Map();
  for (const s of registre.filter((x) => /^https?:/.test(x.rss || '') && !/google|bing|gdelt|reliefweb/.test(x.rss)).sort((a, b) => b.score - a.score)) {
    const origine = new URL(s.rss).origin;
    taches.push({ cy: s.cy, source: s.n, theme: 'presse', url: s.rss });
    if (!sites.has(origine) && [...sites.values()].filter((x) => x.cy === s.cy).length < (s.cy === 'CI' ? 10 : 6)) sites.set(origine, { cy: s.cy, source: s.n });
  }
  for (const [origine, s] of sites) {
    for (const [q, theme] of RECHERCHES[['NG', 'GH', 'KE'].includes(s.cy) ? 'en' : 'fr']) taches.push({ cy: s.cy, source: s.source, theme, url: origine + '/?s=' + encodeURIComponent(q) + '&feed=rss2' });
  }
  taches.forEach((t) => { t.noms = noms; });
  const trouves = [], aOuvrir = new Map(), muets = new Set();
  await enParallele(taches, 24, async (t) => {
    if (refus.has(new URL(t.url).origin + '?s') && t.url.includes('?s=')) return;
    const r = await lire(t.url);
    if (!r.texte) { if (t.url.includes('?s=')) refus.set(new URL(t.url).origin + '?s', r.raison); if (t.dediee) muets.add(t.source + ' (' + r.raison + ')'); return; }
    const flux = /<(rss|feed|rdf)[\s>:]/i.test(r.texte.slice(0, 1000));
    if (!flux && !t.dediee) { if (t.url.includes('?s=')) refus.set(new URL(t.url).origin + '?s', 'pas un flux'); return; }
    const articles = flux ? M.lireFlux(r.texte) : M.liensPage(r.texte, t.url).slice(0, 40);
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
  const lot = [...aOuvrir.values()].sort((a, b) => (b.t.dediee ? 1 : 0) - (a.t.dediee ? 1 : 0) || (a.t.cy === 'CI' ? -1 : 0) - (b.t.cy === 'CI' ? -1 : 0) || b.pub - a.pub).slice(0, 500);
  let lus = 0;
  const sansDate = [];
  await enParallele(lot, 16, async (a) => {
    const r = await lire(a.url);
    if (!r.texte) return;
    lus++;
    const p = M.lireArticle(r.texte);
    const e = M.evenement({ titre: a.titre, url: a.url, corps: p.corps, pub: a.pub || p.pub }, detecter, a.t, true);
    if (e) trouves.push(e);
    else if (a.t.cy === 'CI') sansDate.push(a.t.source.slice(0, 16) + ' | ' + (p.corps.length) + ' | ' + a.titre.slice(0, 110));
  });
  console.log('CI ouverts non retenus : ' + sansDate.length + '\n' + sansDate.slice(0, 60).join('\n'));
  console.log('CI à ouvrir : ' + lot.filter((x) => x.t.cy === 'CI').length + ', dédiées : ' + lot.filter((x) => x.t.cy === 'CI' && x.t.dediee).length);
  let anciens = [];
  try { anciens = JSON.parse(fs.readFileSync(SORTIE, 'utf8')).evenements || []; } catch (_) { /* premier passage */ }
  const evenements = M.fusionner(anciens, trouves, Date.now());
  if (!evenements.length) { console.log('Aucun événement : fichier laissé tel quel.'); return; }
  fs.mkdirSync(path.dirname(SORTIE), { recursive: true });
  fs.writeFileSync(SORTIE, JSON.stringify({ maj: new Date().toISOString(), evenements }) + '\n');
  const compte = (f) => Object.entries(evenements.reduce((m, e) => ((m[f(e)] = (m[f(e)] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ');
  console.log('✓ ' + evenements.length + ' événements à venir (' + trouves.length + ' trouvés à ce passage) — ' + taches.length + ' flux et pages, ' + lus + '/' + lot.length + ' articles ouverts');
  console.log('  pays : ' + compte((e) => e.cy));
  console.log('  thèmes : ' + compte((e) => e.theme) + ' · types : ' + compte((e) => e.type));
  if (muets.size) console.log('  sources dédiées illisibles : ' + [...muets].join(' ; '));
}
main().catch((e) => { console.error(e); process.exit(1); });

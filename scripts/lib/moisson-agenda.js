'use strict';
// Moisson d'agenda (25/12/2026, YORO : « étayer l'agenda avec beaucoup plus
// d'actus ; sites showbiz, actus route, ministères de l'entretien routier, pays
// mis en premier »). Partie pure : lire un flux ou une page, trouver la date
// annoncée, garder ce qui est daté et à venir. Rien n'est deviné : sans date
// écrite dans le titre, le résumé ou une phrase d'annonce de l'article, rien
// n'entre. Seuls le titre, la date et le lien sont repris.
const fs = require('node:fs');
const vm = require('node:vm');
const noyau = require('../../web/js/noyau.js');
const C = require('../../web/js/calendrier-foules.js');
const { paragraphes } = require('./texte-article.js');

const J = 86400000;
const HORIZON_J = 200;

// Les mêmes mots d'agenda que la page, lus dans son code (jamais recopiés).
function detecteur(html) {
  const tranche = (a, b) => { const i = html.indexOf(a); const j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error('marqueur ' + a); return html.slice(i, j); };
  const ctx = Object.assign({ console, Date }, noyau);
  vm.createContext(ctx);
  vm.runInContext(tranche('const EVENT_PLANIFIE_KW', '// ═══'), ctx);
  vm.runInContext(tranche('const _MOTS_AGENDA_RE', '// ═══'), ctx);
  vm.runInContext('this.T = typeEvenementDetecte;', ctx);
  return (titre, corps) => ctx.T(String(titre || '') + ' ' + String(corps || ''), String(titre || ''));
}

const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', laquo: '«', raquo: '»', hellip: '…', ndash: '–', mdash: '—', eacute: 'é', egrave: 'è', agrave: 'à', ecirc: 'ê', ocirc: 'ô', ccedil: 'ç', icirc: 'î', ucirc: 'û', ugrave: 'ù', acirc: 'â', euml: 'ë', iuml: 'ï', Eacute: 'É' };
const decoder = (t) => String(t)
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(Number(n), 0x10ffff)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(Math.min(parseInt(n, 16), 0x10ffff)))
  .replace(/&([a-z]+);/gi, (m, n) => (n in ENTITES ? ENTITES[n] : m));
const texte = (t) => decoder(decoder(String(t || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).replace(/<script[\s\S]*?<\/script>|<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
// « Abidjan.net - 25 décembre 2026 … » : la date de parution collée au titre ne
// doit pas passer pour la date de l'événement.
const sansDatage = (t) => t.replace(/^abidjan\.net\s*-\s*\d{1,2}(er)?\s+\S+\s+\d{4}\s+/i, '');
// Le datage retiré sert de date de parution (pour « ce samedi », « demain »).
const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
function datage(t) {
  const m = t.match(/^abidjan\.net\s*-\s*(\d{1,2})(?:er)?\s+(\S+)\s+(\d{4})\s/i);
  const n = m ? MOIS.indexOf(m[2].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()) : -1;
  return n < 0 ? 0 : Date.UTC(Number(m[3]), n, Number(m[1]), 12);
}
const champ = (bloc, noms) => { for (const n of noms) { const m = bloc.match(new RegExp('<' + n + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + n + '>', 'i')); if (m && m[1].trim()) return m[1]; } return ''; };

// Flux RSS ou Atom → [{ titre, url, corps, pub }]
function lireFlux(xml) {
  return (String(xml).match(/<(item|entry)[\s>][\s\S]*?<\/\1>/g) || []).map((b) => {
    const lien = texte(champ(b, ['link'])) || (b.match(/<link[^>]+href="([^"]+)"/) || [])[1] || '';
    return { titre: sansDatage(texte(champ(b, ['title']))), url: decoder(lien), corps: texte(champ(b, ['content:encoded', 'content']) || champ(b, ['description', 'summary'])).slice(0, 2500), pub: Date.parse(texte(champ(b, ['pubDate', 'published', 'dc:date', 'updated']))) || 0 };
  }).filter((x) => x.titre.length > 12 && /^https?:\/\//.test(x.url));
}

// Page de rubrique (sans flux) → liens d'articles du même site.
function liensPage(html, base) {
  const racine = new URL(base).hostname.replace(/^www\./, '').split('.').slice(-2).join('.');
  const vus = new Map();
  for (const m of String(html).matchAll(/<a\s[^>]*href="([^"#]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    let u;
    try { u = new URL(decoder(m[1]), base); } catch (_) { continue; }
    const brut = texte(m[2]);
    const titre = sansDatage(brut);
    if (!u.hostname.endsWith(racine) || titre.length < 35 || u.pathname.length < 15) continue;
    if (!vus.has(u.href)) vus.set(u.href, { titre: titre.slice(0, 200), url: u.href, corps: '', pub: datage(brut) });
  }
  return [...vus.values()];
}

// Ce qu'une page d'article donne : ses paragraphes et sa date de parution.
function lireArticle(html) {
  const m = String(html).match(/(?:article:published_time|datePublished)["']?\s*(?:content=|:)\s*["']([^"']{10,30})["']/i);
  return { corps: paragraphes(html).map(texte).join(' ').slice(0, 3000), pub: (m && Date.parse(m[1])) || 0 };
}

const plat = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘]/g, "'");
const ANNONCE_RE = /\b(prevue?s?|aura lieu|auront lieu|se tiendra|se tiendront|se deroulera|a compter|a partir du|rendez-vous|programmee?s? (le|du|pour)|sera ferme|seront fermee?s|fermeture|deviation|will (be )?(held|take place|run|close)|se produira|sera en concert|donnera un concert|sera isolee?|ouvrira ses portes|se tient|a lieu|scheduled|slated|set for|takes place|kicks off)\b/;
const ROUTE_RE = /\b(ferme\w*|fermeture|deviation|deviee?s?|circulation|chantier|travaux|voie|road|traffic|closure|diversion)\b/;
// Bilans et textes budgétaires : ce ne sont pas des événements.
const BRUIT_RE = /^(synthese|compte[- ]rendu|revue de presse)\b|\b(code (general )?des impots|loi de finances|abordabilite)\b/;
const aVenir = (d, maintenant) => !!d && d.finMs >= Math.floor(maintenant / J) * J && d.debutMs <= maintenant + HORIZON_J * J;

// La date d'une phrase d'annonce de l'article entier (jamais d'une phrase au passé).
function dateDAnnonce(corps, pub, maintenant) {
  for (const phrase of String(corps || '').split(/(?<=[.!?])\s+/)) {
    if (!ANNONCE_RE.test(plat(phrase))) continue;
    const d = C.prochainJour(C.dateAnnoncee(phrase, pub || maintenant), maintenant);
    if (aVenir(d, maintenant)) return d;
  }
  return null;
}

// Titre qui place l'événement ailleurs : un autre pays nommé (et pas le sien),
// ou un public étranger (« son public parisien », « Expo Belgrade »).
function ailleurs(titre, o) {
  if (/^(france|usa|etats unis|chine)\s*:/.test(plat(titre))) return true;
  const t = ' ' + plat(titre).replace(/[^a-z0-9]+/g, ' ') + ' ';
  if (/ (parisiens?|a paris|belgrade|assouan|rdc|coupe de france|ligue 1 francaise|hong kong|las vegas|kocaelispor|trabzonspor) /.test(t) && o.cy !== 'CD') return true;
  const noms = o.noms || {};
  const a = (cy) => noms[cy] && t.includes(' ' + plat(noms[cy].fr).replace(/[^a-z0-9]+/g, ' ') + ' ');
  return !a(o.cy) && Object.keys(noms).some((cy) => cy !== o.cy && a(cy));
}

// Un article → un événement { cy, type, titre, debut, fin, url, source, theme } ou null.
// o : { cy, source, theme, maintenant }. `entier` : le corps vient de la page.
function evenement(a, detecter, o, entier) {
  const maintenant = o.maintenant || Date.now();
  const pub = a.pub || maintenant;
  if (pub < maintenant - 60 * J || BRUIT_RE.test(plat(a.titre))) return null;
  let type = detecter(a.titre, a.corps.slice(0, 400));
  if (!type && o.theme === 'route' && ROUTE_RE.test(plat(a.titre))) type = 'travaux';
  if (!type) return null;
  // Article entier : hors du titre, seule une phrase d’annonce fait foi.
  let d = C.prochainJour(C.annonceAgenda(a.titre, entier ? '' : a.corps.slice(0, 600), pub, type), maintenant);
  if (d && d.enCoursALaParution && pub < maintenant - 2 * J) d = null;
  if (!aVenir(d, maintenant)) d = entier ? dateDAnnonce(a.corps, pub, maintenant) : null;
  if (!d) return null;
  const tout = a.titre + ' ' + a.corps.slice(0, 600);
  if (C.lieuEtranger(tout) || C.lieuAutrePays(tout, o.cy) || ailleurs(a.titre, o)) return null;
  const jour = (ms) => new Date(ms).toISOString().slice(0, 10);
  return { cy: o.cy, type, titre: a.titre.slice(0, 200), debut: jour(d.debutMs), fin: jour(d.finMs), url: a.url, source: o.source, theme: o.theme };
}

// Anciens encore à venir + nouveaux, sans doublon (même lien, ou même pays, jour et titre).
function fusionner(anciens, nouveaux, maintenant, max) {
  const auj = new Date(maintenant || Date.now()).toISOString().slice(0, 10);
  const vus = new Set();
  return [].concat(nouveaux || [], anciens || []).filter((e) => {
    if (!e || !e.titre || String(e.fin || e.debut) < auj) return false;
    const cles = [e.url, e.cy + e.debut + plat(e.titre).replace(/[^a-z0-9]+/g, ' ').slice(0, 60)];
    if (cles.some((k) => vus.has(k))) return false;
    cles.forEach((k) => vus.add(k));
    return true;
  }).sort((a, b) => a.debut.localeCompare(b.debut) || a.cy.localeCompare(b.cy)).slice(0, max || 1500);
}

module.exports = { detecteur, lireFlux, liensPage, lireArticle, dateDAnnonce, evenement, fusionner };

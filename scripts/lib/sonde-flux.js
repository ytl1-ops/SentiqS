'use strict';
// ============================================================
// SentiqS — Lecture de sondage des flux et des sites (09/12/2026)
//
// Sert la moisson des flux du registre (scripts/moisson-couverture.js) et la
// découverte de nouveaux médias (scripts/sonde-decouverte.js), tous deux
// lancés depuis GitHub : le bac à sable n'atteint aucun site de presse.
//
// Ce que font les agrégateurs du marché, et ce qu'on en reprend (salle
// blanche, documentation publique seulement, voir replica/recon.md) :
//   - Inoreader et Feedly lisent d'abord le flux que le site déclare, puis
//     des « flux web » quand il n'en a pas ; ici, la page déclarée, les
//     chemins usuels, puis le plan de site d'actualités (format public de
//     Google News : titre et date de chaque article de moins de 48 h) ;
//   - ils surveillent la santé de chaque flux (dernier article, rythme) et
//     ralentissent ceux qui se taisent : la moisson mesure, elle ne décide
//     rien ;
//   - ils respectent robots.txt et s'identifient. Ici : règles du groupe
//     « User-agent: * » avec la règle la plus longue qui gagne (Allow ou
//     Disallow), une requête à la fois par hôte, délai borné, et une identité
//     de robot SANS adresse personnelle.
//
// Aucune fonction ne lève : un site injoignable est un résultat, jamais une
// exception qui arrêterait le lot.
// ============================================================

const { decouvrirFlux } = require('./decouverte-flux');

const UA = 'SentiqSBot/1.0 (+https://sentiqs-235ce.web.app; veille de surete pour 54 pays d Afrique)';
const ACCEPT_FLUX = 'application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.9, */*;q=0.5';
const ACCEPT_PAGE = 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5';
const HEURE = 3600000;

// Chemins de flux les plus répandus, WordPress d'abord (il domine la presse
// africaine en ligne), puis Drupal, Joomla, Blogger, Ghost.
const CHEMINS_FLUX = ['/feed/', '/rss.xml', '/rss', '/feed', '/atom.xml', '/index.xml', '/feed.xml',
  '/?feed=rss2', '/index.php?format=feed&type=rss', '/feeds/posts/default', '/rss/'];
// Plans de site d'actualités usuels (Yoast News, Rank Math, Drupal, sites
// sur mesure). Lus seulement si aucun flux vivant n'a été trouvé.
const PLANS_ACTUS = ['/news-sitemap.xml', '/sitemap-news.xml', '/sitemap_news.xml', '/news_sitemap.xml',
  '/sitemaps/news.xml', '/sitemap/news.xml'];

// ── robots.txt ──────────────────────────────────────────────────────────────
// lireRobots(texte) : { regles: [{ allow, motif }], sitemaps: [] } pour le
// groupe « User-agent: * ». Un robot de veille grand public suit la règle
// publiée pour tous ; il ne se prévaut d'aucun traitement particulier.
function lireRobots(texte) {
  const regles = [];
  const sitemaps = [];
  let agents = [];
  let regleVue = false;
  for (const brut of String(texte || '').split(/\r?\n/)) {
    const ligne = brut.replace(/#.*$/, '').trim();
    if (!ligne) continue;
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(ligne);
    if (!m) continue;
    const cle = m[1].toLowerCase();
    const val = m[2].trim();
    if (cle === 'sitemap') { if (val) sitemaps.push(val); continue; }
    if (cle === 'user-agent') {
      if (regleVue) { agents = []; regleVue = false; }
      agents.push(val.toLowerCase());
      continue;
    }
    if (cle === 'allow' || cle === 'disallow') {
      regleVue = true;
      // « Disallow: » vide veut dire « tout est permis » : rien à retenir.
      if (agents.includes('*') && val) regles.push({ allow: cle === 'allow', motif: val });
    }
  }
  return { regles, sitemaps };
}

function motifVersRegex(motif) {
  const fin = motif.endsWith('$');
  const corps = (fin ? motif.slice(0, -1) : motif).split('*')
    .map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*');
  return new RegExp('^' + corps + (fin ? '$' : ''));
}

// robotsPermet(robots, chemin) : la règle la plus longue qui couvre le chemin
// l'emporte ; à longueur égale, Allow. Aucune règle : permis.
function robotsPermet(robots, chemin) {
  let meilleure = null;
  for (const r of (robots && robots.regles) || []) {
    let ok;
    try { ok = motifVersRegex(r.motif).test(chemin); } catch (_) { ok = false; }
    if (!ok) continue;
    if (!meilleure || r.motif.length > meilleure.motif.length || (r.motif.length === meilleure.motif.length && r.allow)) meilleure = r;
  }
  return !meilleure || meilleure.allow;
}

// ── Lecteur respectueux ─────────────────────────────────────────────────────
// creerLecteur(o) : { lire(url, accept), robotsDe(origine) }.
// Une file par hôte (jamais deux requêtes en même temps vers le même site),
// un écart minimal entre deux appels, un délai par requête.
function creerLecteur(o) {
  const opt = Object.assign({ ecartMs: 1200, delaiMs: 20000, fetchFn: globalThis.fetch, maxOctets: 6 * 1024 * 1024 }, o || {});
  const robots = new Map();
  const files = new Map();
  const dernier = new Map();
  const stats = { requetes: 0, interdites: 0, coupees: 0 };
  // Disjoncteur par hôte, même règle que creerDisjoncteur dans le noyau : deux
  // échecs réseau de suite (délai dépassé, DNS, connexion refusée) et l'hôte
  // n'est plus appelé. Sans lui, un site mort coûtait 20 s par chemin essayé,
  // onze chemins par site : la sonde passait son budget à attendre.
  const echecsReseau = new Map();
  const COUPURE = 2;

  // Les redirections ne sont pas suivies en aveugle (suivre = false) : lire()
  // les suit une à une et relit robots.txt à chaque saut. Mesure du
  // 09/12/2026 : « /rss » de journalducameroun.com renvoyait vers
  // fr.journalducameroun.com/feed/, que le robots.txt de ce sous-domaine
  // interdit ; la sonde l'avait lu quand même. robots.txt, lui, se lit en
  // suivant ses redirections : le perdre rendrait la sonde plus permissive.
  async function brut(url, accept, suivre) {
    const t0 = Date.now();
    stats.requetes++;
    try {
      const r = await opt.fetchFn(url, {
        headers: { 'user-agent': UA, accept: accept || '*/*', 'accept-language': 'fr,en;q=0.8,pt;q=0.6' },
        redirect: suivre ? 'follow' : 'manual',
        signal: AbortSignal.timeout(opt.delaiMs),
      });
      if (!suivre && r.status >= 300 && r.status < 400) {
        const loc = r.headers && r.headers.get && r.headers.get('location');
        let cible = null;
        try { cible = loc ? new URL(loc, url).href : null; } catch (_) { cible = null; }
        if (r.body && r.body.cancel) { try { await r.body.cancel(); } catch (_) { /* corps déjà fermé */ } }
        if (cible) return { ok: false, statut: r.status, texte: '', url, redirection: cible, ms: Date.now() - t0, type: '' };
      }
      let texte = await r.text();
      if (texte.length > opt.maxOctets) texte = texte.slice(0, opt.maxOctets);
      return { ok: r.ok, statut: r.status, texte: r.ok ? texte : '', url: r.url || url, ms: Date.now() - t0,
        type: (r.headers && r.headers.get && r.headers.get('content-type')) || '' };
    } catch (e) {
      const code = e && e.cause && e.cause.code;
      const raison = e && e.name === 'TimeoutError' ? 'délai dépassé' : (code || (e && e.message) || 'erreur réseau');
      return { ok: false, statut: 0, texte: '', url, ms: Date.now() - t0, raison: String(raison).slice(0, 80) };
    }
  }

  // garde() : appelée avant l'attente ; si elle répond, la tâche n'est pas
  // lancée et l'hôte n'est pas « occupé » (un hôte coupé ne fait plus attendre
  // l'écart entre deux appels à ceux qui sont derrière lui dans la file).
  function enFile(hote, tache, garde) {
    const precedente = files.get(hote) || Promise.resolve();
    const suite = precedente.then(async () => {
      const court = garde && garde();
      if (court) return court;
      const attente = opt.ecartMs - (Date.now() - (dernier.get(hote) || 0));
      if (attente > 0) await new Promise((r) => setTimeout(r, attente));
      try { return await tache(); } finally { dernier.set(hote, Date.now()); }
    });
    files.set(hote, suite.catch(() => {}));
    return suite;
  }

  function noter(hote, r) {
    if (r.statut === 0 && !r.robots) echecsReseau.set(hote, (echecsReseau.get(hote) || 0) + 1);
    else echecsReseau.set(hote, 0);
    return r;
  }
  const coupe = (hote) => (echecsReseau.get(hote) || 0) >= COUPURE;

  async function robotsDe(origine) {
    if (!robots.has(origine)) {
      robots.set(origine, (async () => {
        let hote = '';
        try { hote = new URL(origine).hostname; } catch (_) { /* origine illisible */ }
        const r = noter(hote, await brut(origine + '/robots.txt', 'text/plain', true));
        return r.ok && !/<html[\s>]/i.test(r.texte.slice(0, 500)) ? lireRobots(r.texte) : { regles: [], sitemaps: [] };
      })());
    }
    return robots.get(origine);
  }

  // lire(url) : suit au plus cinq redirections, chacune soumise à robots.txt
  // et à la file de son hôte ; rend l'adresse finale dans .url.
  async function lire(url, accept) {
    let cible = url;
    for (let saut = 0; saut <= 5; saut++) {
      const r = await lireUn(cible, accept);
      if (!r.redirection) return saut ? Object.assign(r, { url: r.url || cible, demandee: url }) : r;
      if (r.redirection === cible) break;
      cible = r.redirection;
    }
    return { ok: false, statut: 0, texte: '', url, raison: 'trop de redirections' };
  }

  async function lireUn(url, accept) {
    let x;
    try { x = new URL(url); } catch (_) { return { ok: false, statut: 0, texte: '', url, raison: 'adresse invalide' }; }
    if (x.protocol !== 'https:' && x.protocol !== 'http:') return { ok: false, statut: 0, texte: '', url, raison: 'schéma refusé' };
    const injoignable = () => { stats.coupees++; return { ok: false, statut: 0, texte: '', url, raison: 'hôte injoignable', coupe: true }; };
    if (coupe(x.hostname)) return injoignable();
    return enFile(x.hostname, async () => {
      const rb = await robotsDe(x.origin);
      if (coupe(x.hostname)) return injoignable();
      if (!robotsPermet(rb, x.pathname + x.search)) {
        stats.interdites++;
        return { ok: false, statut: 0, texte: '', url, raison: 'interdit par robots.txt', robots: true };
      }
      return noter(x.hostname, await brut(url, accept));
    }, () => (coupe(x.hostname) ? injoignable() : null));
  }

  return { lire, robotsDe, stats, UA, coupe };
}

// ── Lecture d'un flux ───────────────────────────────────────────────────────
const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', eacute: 'é', egrave: 'è', ecirc: 'ê',
  agrave: 'à', acirc: 'â', ccedil: 'ç', ocirc: 'ô', icirc: 'î', iuml: 'ï', ucirc: 'û', ugrave: 'ù', rsquo: '’',
  lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', ndash: '–', mdash: '—', laquo: '«', raquo: '»' };
function decoder(t) {
  return String(t || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]{1,6});/gi, (_, h) => { const n = parseInt(h, 16); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ' '; })
    .replace(/&#(\d{1,7});/g, (_, d) => { const n = Number(d); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ' '; })
    .replace(/&([a-z]+);/gi, (m, e) => (ENTITES[e.toLowerCase()] !== undefined ? ENTITES[e.toLowerCase()] : m))
    .replace(/\s+/g, ' ').trim();
}
// balise(bloc, noms) : contenu de la première balise trouvée, nom exact
// (« title » ne prend pas « media:title »).
function balise(bloc, noms) {
  for (const n of noms) {
    const m = new RegExp('<' + n.replace(':', '\\:') + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + n.replace(':', '\\:') + '>', 'i').exec(bloc);
    if (m) return decoder(m[1]);
  }
  return '';
}
// baliseLocale(bloc, nom) : même chose quel que soit le préfixe d'espace de
// noms (« news:title », « n:title »). Pour les plans de site seulement.
function baliseLocale(bloc, nom) {
  const m = new RegExp('<(?:[\\w-]+:)?' + nom + '(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w-]+:)?' + nom + '>', 'i').exec(bloc);
  return m ? decoder(m[1]) : '';
}
function dateDe(s) {
  const t = Date.parse(String(s || '').trim());
  return Number.isFinite(t) ? t : null;
}
function lienAtom(bloc) {
  const liens = bloc.match(/<link\b[^>]*>/gi) || [];
  const alt = liens.find((l) => /rel\s*=\s*["']alternate["']/i.test(l)) || liens.find((l) => !/rel\s*=/i.test(l)) || liens[0];
  const m = alt && /href\s*=\s*["']([^"']+)["']/i.exec(alt);
  return m ? m[1] : '';
}

// typeDocument(texte) : rss | atom | rdf | plan-actus | plan | index-plans | html | autre
function typeDocument(texte) {
  const t = String(texte || '').replace(/^[\s﻿]+/, '');
  const debut = t.slice(0, 3000).toLowerCase();
  if (/<rss[\s>]/.test(debut)) return 'rss';
  if (/<feed[\s>]/.test(debut)) return 'atom';
  if (/<rdf:rdf[\s>]/.test(debut)) return 'rdf';
  if (/<urlset[\s>]/.test(debut)) return /<(?:[\w-]+:)?news[\s>]/i.test(t.slice(0, 40000)) ? 'plan-actus' : 'plan';
  if (/<sitemapindex[\s>]/.test(debut)) return 'index-plans';
  if (/<!doctype html|<html[\s>]/.test(debut)) return 'html';
  return 'autre';
}

// analyserFlux(texte, maintenant) : ce qu'un flux contient, dans l'ordre du
// document (celui que lit parseRSS, qui ne garde que les douze premiers).
function analyserFlux(texte, maintenant) {
  const m = maintenant === undefined ? Date.now() : maintenant;
  const t = String(texte || '').replace(/^[\s﻿]+/, '');
  const type = typeDocument(t);
  const items = [];
  let enfants = [];
  if (type === 'rss' || type === 'rdf') {
    for (const b of t.match(/<item[\s>][\s\S]*?<\/item>/gi) || []) {
      items.push({ titre: balise(b, ['title']), lien: balise(b, ['link', 'guid']),
        dateMs: dateDe(balise(b, ['pubDate', 'dc:date', 'published', 'updated'])) });
    }
  } else if (type === 'atom') {
    for (const b of t.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || []) {
      items.push({ titre: balise(b, ['title']), lien: lienAtom(b), dateMs: dateDe(balise(b, ['published', 'updated'])) });
    }
  } else if (type === 'plan-actus') {
    for (const b of t.match(/<url[\s>][\s\S]*?<\/url>/gi) || []) {
      items.push({ titre: baliseLocale(b, 'title'), lien: baliseLocale(b, 'loc'),
        dateMs: dateDe(baliseLocale(b, 'publication_date') || baliseLocale(b, 'lastmod')),
        langue: baliseLocale(b, 'language') || null });
    }
  } else if (type === 'index-plans') {
    enfants = (t.match(/<sitemap[\s>][\s\S]*?<\/sitemap>/gi) || []).map((b) => baliseLocale(b, 'loc')).filter(Boolean);
  }
  const valides = items.filter((i) => i.titre);
  const dates = valides.map((i) => i.dateMs).filter((d) => d && d <= m + HEURE);
  const recent = (h) => valides.filter((i) => i.dateMs && m - i.dateMs < h * HEURE && m - i.dateMs > -HEURE).length;
  // perteAuPlafond : articles de moins de 30 min au-delà du douzième. À
  // une collecte toutes les 30 min, ce sont ceux que parseRSS ne lit jamais.
  const perteAuPlafond = valides.slice(12).filter((i) => i.dateMs && m - i.dateMs < 0.5 * HEURE).length;
  return {
    type, items: valides, n: valides.length, enfants,
    frais12h: recent(12), frais36h: recent(36), sous30min: recent(0.5), perteAuPlafond,
    dernierH: dates.length ? Math.round(((m - Math.max(...dates)) / HEURE) * 10) / 10 : null,
  };
}

const LANGUES = {
  fr: /\b(le|la|les|des|du|une|est|dans|pour|sur|avec|aux|au|et|selon|apres|après)\b/gi,
  en: /\b(the|of|and|to|in|for|on|with|after|says|over|from|at|by)\b/gi,
  pt: /\b(o|os|as|do|da|dos|das|em|no|na|para|com|uma|um|e|pelo|pela|após)\b/gi,
  es: /\b(el|los|las|del|de la|en el|para|con|una|y|por|tras|según)\b/gi,
};
// langueProbable(titres) : la langue dominante d'un échantillon de titres
// (fr, en, pt, es, ar, ou ? quand rien ne se dégage). Une indication pour la
// lecture, pas une règle : la page a sa propre détection.
function langueProbable(titres) {
  const texte = (titres || []).join(' \n ');
  if (!texte.trim()) return '?';
  const arabe = (texte.match(/[؀-ۿ]/g) || []).length;
  if (arabe > texte.length * 0.3) return 'ar';
  const scores = Object.entries(LANGUES).map(([l, re]) => [l, (texte.match(re) || []).length]);
  scores.sort((a, b) => b[1] - a[1]);
  if (!scores[0][1]) return '?';
  if (scores[1] && scores[0][1] < scores[1][1] * 1.3) return scores[0][0] + '?';
  return scores[0][0];
}

// ── Découverte ──────────────────────────────────────────────────────────────
// decouvrir(urlPage, lecteur, o) : les flux d'un site, du plus sûr au moins
// sûr : ceux que la page déclare, les chemins usuels, puis les plans de site
// d'actualités (robots.txt, chemins usuels, index de plans). S'arrête au
// premier flux vivant, sauf o.tous.
//   { page, statutPage, flux: [{ url, methode, type, n, frais36h, dernierH, titres }], essais }
async function decouvrir(urlPage, lecteur, o) {
  const opt = Object.assign({ tous: false, maxEssais: 14, maintenant: Date.now(), echeance: Infinity }, o || {});
  const res = { page: urlPage, statutPage: null, urlFinale: null, flux: [], essais: [] };
  const page = await lecteur.lire(urlPage, ACCEPT_PAGE);
  res.statutPage = page.ok ? page.statut : (page.statut || page.raison || 'échec');
  res.urlFinale = page.url || urlPage;
  // Site injoignable (réseau, pas une réponse HTTP) : aucun chemin n'y
  // répondra. Un 403 ou un 5xx, lui, n'empêche pas d'essayer les flux.
  if (!page.ok && !page.statut && !page.robots) return res;
  const temps = () => Date.now() < opt.echeance;
  let origine;
  try { origine = new URL(page.url || urlPage).origin; } catch (_) { return res; }
  const vus = new Set();
  const candidats = [];
  const ajouter = (url, methode) => {
    try { url = new URL(url, origine).href; } catch (_) { return; }
    if (vus.has(url)) return;
    vus.add(url);
    candidats.push({ url, methode });
  };
  if (page.ok) decouvrirFlux(page.texte, page.url || urlPage).forEach((f) => ajouter(f.href, 'déclaré par la page'));
  CHEMINS_FLUX.forEach((c) => ajouter(origine + c, 'chemin usuel ' + c));

  const vivant = () => res.flux.some((f) => f.frais36h > 0);
  let essais = 0;
  for (const c of candidats) {
    if (essais >= opt.maxEssais || (vivant() && !opt.tous) || !temps()) break;
    // Les flux déclarés sont tous essayés ; un chemin usuel ne l'est que si
    // rien n'a encore été trouvé.
    if (res.flux.length && !opt.tous && !c.methode.startsWith('déclaré')) break;
    essais++;
    const r = await lecteur.lire(c.url, ACCEPT_FLUX);
    if (!r.ok) { res.essais.push(c.url + ' → ' + (r.statut || r.raison)); continue; }
    const a = analyserFlux(r.texte, opt.maintenant);
    if (!['rss', 'atom', 'rdf'].includes(a.type) || !a.n) { res.essais.push(c.url + ' → ' + a.type + ' sans article'); continue; }
    res.flux.push({ url: r.url || c.url, methode: c.methode, type: a.type, n: a.n, frais36h: a.frais36h, frais12h: a.frais12h,
      dernierH: a.dernierH, titres: a.items.slice(0, 10).map((i) => ({ titre: i.titre, dateMs: i.dateMs })) });
  }

  if (!vivant() && temps() && !(lecteur.coupe && lecteur.coupe(new URL(origine).hostname))) {
    const rb = await lecteur.robotsDe(origine);
    const plans = [];
    const indexes = [];
    (rb.sitemaps || []).forEach((u) => (/news|actu|noticia|noticias|nouvelles/i.test(u) ? plans : indexes).push(u));
    PLANS_ACTUS.forEach((p) => plans.push(origine + p));
    // Index de plans déclarés par robots.txt : on y cherche un plan d'actus.
    for (const ix of indexes.slice(0, 2)) {
      const r = await lecteur.lire(ix, ACCEPT_FLUX);
      if (!r.ok) continue;
      const a = analyserFlux(r.texte, opt.maintenant);
      if (a.type === 'plan-actus') plans.unshift(ix);
      a.enfants.filter((u) => /news|actu|noticia/i.test(u)).slice(0, 3).forEach((u) => plans.unshift(u));
    }
    const plansVus = new Set();
    for (const p of plans) {
      if (plansVus.has(p) || plansVus.size >= 8 || !temps()) continue;
      plansVus.add(p);
      const r = await lecteur.lire(p, ACCEPT_FLUX);
      if (!r.ok) { res.essais.push(p + ' → ' + (r.statut || r.raison)); continue; }
      const a = analyserFlux(r.texte, opt.maintenant);
      if (a.type !== 'plan-actus' || !a.n) { res.essais.push(p + ' → ' + a.type); continue; }
      res.flux.push({ url: r.url || p, methode: 'plan de site d’actualités', type: a.type, n: a.n, frais36h: a.frais36h,
        frais12h: a.frais12h, dernierH: a.dernierH, titres: a.items.slice(0, 10).map((i) => ({ titre: i.titre, dateMs: i.dateMs })) });
      if (a.frais36h > 0) break;
    }
  }
  res.flux.sort((x, y) => (y.frais36h - x.frais36h) || (y.n - x.n));
  return res;
}

// limiter(n) : exécute au plus n tâches à la fois (file simple).
function limiter(n) {
  let actives = 0;
  const attente = [];
  const suivant = () => {
    if (actives >= n || !attente.length) return;
    actives++;
    const { tache, ok, ko } = attente.shift();
    Promise.resolve().then(tache).then(ok, ko).finally(() => { actives--; suivant(); });
  };
  return (tache) => new Promise((ok, ko) => { attente.push({ tache, ok, ko }); suivant(); });
}

module.exports = { UA, ACCEPT_FLUX, ACCEPT_PAGE, CHEMINS_FLUX, PLANS_ACTUS, lireRobots, robotsPermet, creerLecteur,
  decoder, typeDocument, analyserFlux, langueProbable, decouvrir, limiter };

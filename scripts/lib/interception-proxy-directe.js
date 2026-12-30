// ============================================================
// SENTINEL — Interception des proxys CORS publics vers un fetch DIRECT
//
// Le moteur de collecte CLIENT (doCollect/proxyFetch, voir CORS_PX dans
// web/SENTINEL_Surete_Web.html) passe par des proxys CORS publics tiers
// (allorigins, corsproxy.org...) — INCONTOURNABLE pour un vrai visiteur
// (contrainte CORS du navigateur), mais inutile pour un job Node/Playwright
// qui contrôle sa propre page : aucune restriction CORS côté serveur, un
// fetch direct suffit. Ces proxys se sont montrés rate-limités en pratique
// face au volume du job de collecte planifiée (~495 requêtes depuis une
// seule IP).
//
// Interception totalement TRANSPARENTE pour le code client (AUCUNE
// modification de SENTINEL_Surete_Web.html) : la page continue de croire
// qu'elle parle au proxy réel — route.fulfill() lui sert une réponse
// construite à partir d'un fetch direct (voir fetch-respectueux.js —
// User-Agent identifiable, throttle par domaine, robots.txt, retries), mise
// en forme exactement comme le proxy visé l'aurait renvoyée. Le parsing
// RSS/JSON, la classification et la déduplication restent 100% ceux du
// moteur client, réutilisés sans la moindre duplication.
//
// Filet de sécurité : si le fetch direct échoue pour une raison quelconque
// (robots.txt, timeout, domaine injoignable...), route.continue() laisse
// passer la requête vers le VRAI proxy — comportement strictement identique
// à avant l'interception, jamais de dégradation possible.
// ============================================================

const { fetchRespectueux } = require('./fetch-respectueux');

const PROXY_PREFIXES = [
  { prefix: 'https://api.allorigins.win/raw?url=', decode: true, forme: 'brut' },
  { prefix: 'https://api.codetabs.com/v1/proxy?quest=', decode: true, forme: 'brut' },
  { prefix: 'https://api.allorigins.win/get?url=', decode: true, forme: 'allorigins_get' },
  { prefix: 'https://proxy.cors.sh/', decode: false, forme: 'brut' },
  { prefix: 'https://test.cors.workers.dev/?', decode: false, forme: 'brut' },
  { prefix: 'https://corsproxy.org/?', decode: true, forme: 'brut' },
  { prefix: 'https://thingproxy.freeboard.io/fetch/', decode: false, forme: 'brut' },
];

// PREFIXES_NEUTRALISES : services que le job doit refuser plutot qu'imiter.
//
// rss2json est le PREMIER service teste par detectProxy() cote application :
// s'il repond, bestProxy vaut 'rss2json' et les 495 sources y transitent —
// hors interception, donc sans robots.txt, sans throttle par domaine, et sous
// l'User-Agent de rss2json plutot que le notre. Les garde-fous de
// fetch-respectueux.js ne s'appliquaient alors quasiment jamais.
//
// Emuler le format de reponse de rss2json (status/items) demanderait de
// reimplementer son parseur ; le refuser est plus simple ET plus sur : la
// chaine de repli de l'application bascule d'elle-meme sur un proxy CORS de
// la liste ci-dessus, qui est intercepte. Aucune source ne sort donc du
// chemin respectueux.
const PREFIXES_NEUTRALISES = [
  'https://api.rss2json.com/',
];

// options.prefixes / options.fetchFn : injectables uniquement pour les
// tests (simuler d'autres domaines de proxy, ou mocker le reseau sans
// dependre de fetch-respectueux.js reel) — en production, creerIntercepteur()
// sans argument utilise toujours PROXY_PREFIXES et fetchRespectueux reels.
function creerIntercepteur(options) {
  const prefixes = (options && options.prefixes) || PROXY_PREFIXES;
  const fetchFn = (options && options.fetchFn) || fetchRespectueux;
  const neutralises = (options && options.neutralises) || PREFIXES_NEUTRALISES;
  const stats = { intercepte: 0, direct_ok: 0, repli_proxy: 0, neutralise: 0 };

  // Lecture préalable (30/12/2026) : la page demande ses sources par lots de
  // 30 à 60 et abandonne au bout de 7 s ; en servant ces demandes au fil de
  // l'eau, la lecture directe expirait pour la moitié des flux pourtant
  // lisibles. Les flux sont donc lus avant la collecte, à cadence calme : un
  // seul appel à la fois par site, douze sites de front.
  const dejaLus = new Map();
  async function precharger(urls, o) {
    const opt = Object.assign({ parallele: 12, echeance: Date.now() + 4 * 60000 }, o || {});
    const parSite = new Map();
    for (const u of new Set(urls)) {
      let site;
      try { site = new URL(u).hostname; } catch (_) { continue; }
      if (!parSite.has(site)) parSite.set(site, []);
      parSite.get(site).push(u);
    }
    const files = [...parSite.values()].sort((a, b) => b.length - a.length);
    // `manques` dit pourquoi des flux manquent : « site | raison » → nombre.
    const bilan = { demandes: 0, lus: 0, manques: {} };
    await Promise.all(Array.from({ length: opt.parallele }, async () => {
      let file;
      while ((file = files.shift())) {
        for (const u of file) {
          if (Date.now() > opt.echeance) return;
          const r = await fetchFn(u);
          dejaLus.set(u, r);
          bilan.demandes++;
          if (r.ok) bilan.lus++;
          else {
            const cle = new URL(u).hostname + ' | ' + (r.raison || 'raison inconnue');
            bilan.manques[cle] = (bilan.manques[cle] || 0) + 1;
          }
        }
      }
    }));
    return bilan;
  }

  async function interceptionProxyDirecte(route) {
    const url = route.request().url();
    // Services refuses (voir PREFIXES_NEUTRALISES) : on repond 503 plutot que
    // d'abandonner la requete, pour que la chaine de repli de l'application
    // traite ce service comme indisponible et bascule proprement sur un proxy
    // intercepte, au lieu de remonter une erreur reseau brute.
    if (neutralises.some(p => url.startsWith(p))) {
      stats.neutralise++;
      return route.fulfill({
        status: 503,
        headers: { 'access-control-allow-origin': '*' },
        body: 'Neutralise par le job de collecte planifiee : voir PREFIXES_NEUTRALISES.',
      });
    }
    const motif = prefixes.find(p => url.startsWith(p.prefix));
    if (!motif) return route.continue();
    stats.intercepte++;
    let cible = url.slice(motif.prefix.length);
    if (motif.decode) {
      try { cible = decodeURIComponent(cible); } catch (_) { stats.repli_proxy++; return route.continue(); }
    }
    if (!/^https?:\/\//.test(cible)) { stats.repli_proxy++; return route.continue(); }
    const resultat = dejaLus.get(cible) || await fetchFn(cible);
    if (!resultat.ok) { stats.repli_proxy++; return route.continue(); }
    stats.direct_ok++;
    // Access-Control-Allow-Origin: * — les VRAIS proxys CORS l'envoient
    // systematiquement (c'est litteralement leur raison d'etre) ; sans cet
    // en-tete sur la reponse fabriquee ici, le fetch() de la page echouerait
    // avec une erreur CORS malgre l'interception (le navigateur applique ses
    // regles CORS a la reponse recue, meme construite via route.fulfill()).
    const entetesCORS = { 'Access-Control-Allow-Origin': '*' };
    if (motif.forme === 'allorigins_get') {
      return route.fulfill({ status: 200, headers: { ...entetesCORS, 'content-type': 'application/json' }, body: JSON.stringify({ contents: resultat.texte }) });
    }
    return route.fulfill({ status: 200, headers: { ...entetesCORS, 'content-type': 'application/xml; charset=utf-8' }, body: resultat.texte });
  }

  return { interceptionProxyDirecte, precharger, stats };
}

// lignesManques(manques) : le relevé écrit au journal de chaque collecte,
// d'abord par raison, puis les sites qui manquent le plus.
function lignesManques(manques) {
  const entrees = Object.entries(manques || {});
  if (!entrees.length) return [];
  const parRaison = {};
  for (const [cle, n] of entrees) {
    const raison = cle.slice(cle.indexOf(' | ') + 3);
    parRaison[raison] = (parRaison[raison] || 0) + n;
  }
  const trier = (a, b) => b[1] - a[1];
  return [
    'Flux manquants, par raison : ' + Object.entries(parRaison).sort(trier).map(([r, n]) => r + ' × ' + n).join(' ; '),
    'Flux manquants, par site : ' + entrees.sort(trier).slice(0, 15).map(([c, n]) => c + ' × ' + n).join(' ; '),
  ];
}

module.exports = { creerIntercepteur, lignesManques, PROXY_PREFIXES, PREFIXES_NEUTRALISES };

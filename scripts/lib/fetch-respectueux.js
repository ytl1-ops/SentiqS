// ============================================================
// SENTINEL — Fetch HTTP respectueux (délais, User-Agent, robots.txt, retries)
//
// Objectif : donner au job de collecte planifiée (et à tout futur script
// serveur) un moyen d'aller chercher directement les flux RSS des sources
// (voir SRCS dans web/SENTINEL_Surete_Web.html) SANS passer par les proxys
// CORS publics partagés (allorigins, corsproxy.org...) — nécessaires côté
// NAVIGATEUR (contrainte CORS incontournable pour un visiteur), mais inutiles
// côté SERVEUR : Node n'a aucune restriction CORS, un fetch() direct suffit.
//
// Utilise UNIQUEMENT des ressources gratuites et déjà publiques (les flux
// RSS eux-mêmes, syndiqués par leurs éditeurs pour être agrégés — aucune clé
// d'API payante requise). "Respectueux" ici signifie concrètement :
//   - un User-Agent identifiable (nom du projet + contact), jamais déguisé
//     en navigateur — pratique de bonne foi pour tout opérateur de site qui
//     consulterait ses journaux d'accès ;
//   - un throttle PAR DOMAINE (jamais plus d'une requête toutes les
//     DELAI_MIN_PAR_DOMAINE_MS vers le même hôte), même si plusieurs sources
//     de SRCS partagent un domaine (ex. plusieurs flux Google News) ;
//   - une lecture best-effort de robots.txt (règles génériques "User-agent:
//     *" — un bot de veille RSS grand public suit les règles publiées pour
//     tous, il ne prétend pas avoir un traitement dédié) : une ressource
//     explicitement interdite n'est jamais récupérée ;
//   - des tentatives limitées avec backoff (jamais de boucle agressive sur
//     une source qui échoue), un timeout raisonnable, et des erreurs
//     toujours capturées individuellement (une source en échec ne bloque
//     jamais les autres).
// ============================================================

const USER_AGENT = 'SentiqSBot/1.0 (+https://sentiqs-235ce.web.app; veille de surete pour 54 pays d Afrique; contact: yorot225@gmail.com)';

const DELAI_MIN_PAR_DOMAINE_MS = 1500;
const TIMEOUT_MS = 10000;
const MAX_TENTATIVES = 2;
const DELAI_RETRY_BASE_MS = 3000;
const TIMEOUT_ROBOTS_MS = 5000;

const robotsCache = new Map();      // domaine -> regles { permis, chemin } du groupe qui nous concerne
const domaineDernierAppel = new Map(); // domaine -> timestamp du dernier fetch (throttle)

function domaineDe(url) {
  try { return new URL(url).hostname; } catch (_) { return null; }
}

// robotsAutorise(url) : lecture de robots.txt selon la norme (RFC 9309).
// Règle presse du 18/12/2026 (web/js/regle-presse.js) : robots.txt est la
// façon lisible par machine dont un éditeur refuse la fouille de ses contenus
// (directive UE 2019/790, art. 4). Il est donc suivi en entier :
//   - le groupe qui nomme notre robot (« SentiqSBot ») s'il existe, sinon le
//     groupe « * » ;
//   - « Disallow: / » interdit tout le site (il était ignoré avant cette date) ;
//   - « Allow » l'emporte quand sa règle est la plus longue, comme le prévoit
//     la norme.
// Un robots.txt absent, injoignable ou illisible reste traité comme « aucune
// restriction » : l'absence de robots.txt n'est jamais une interdiction.
const NOM_ROBOT = 'sentiqsbot';
function reglesRobots(texte) {
  const groupes = [];
  let courant = null;
  let dernierEtaitAgent = false;
  String(texte || '').split(/\r?\n/).forEach((brute) => {
    const ligne = brute.replace(/#.*$/, '').trim();
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(ligne);
    if (!m) return;
    const cle = m[1].toLowerCase();
    const val = m[2].trim();
    if (cle === 'user-agent') {
      if (!courant || !dernierEtaitAgent) { courant = { agents: [], regles: [] }; groupes.push(courant); }
      courant.agents.push(val.toLowerCase());
      dernierEtaitAgent = true;
      return;
    }
    dernierEtaitAgent = false;
    if (!courant) return;
    if (cle === 'disallow' || cle === 'allow') courant.regles.push({ permis: cle === 'allow', chemin: val });
  });
  const pour = (nom) => groupes.filter((g) => g.agents.some((a) => a === nom || (nom !== '*' && a !== '*' && nom.includes(a))));
  const dedies = pour(NOM_ROBOT);
  const choisis = dedies.length ? dedies : groupes.filter((g) => g.agents.includes('*'));
  return choisis.reduce((t, g) => t.concat(g.regles), []).filter((r) => r.chemin !== '');
}
function cheminPermis(regles, chemin) {
  let meilleur = null;
  for (const r of regles) {
    const motif = r.chemin;
    const ancre = motif.endsWith('$');
    const corps = ancre ? motif.slice(0, -1) : motif;
    const re = new RegExp('^' + corps.split('*').map((x) => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + (ancre ? '$' : ''));
    if (!re.test(chemin)) continue;
    if (!meilleur || motif.length > meilleur.chemin.length || (motif.length === meilleur.chemin.length && r.permis)) meilleur = r;
  }
  return !meilleur || meilleur.permis;
}
async function robotsAutorise(url) {
  const domaine = domaineDe(url);
  if (!domaine) return true;
  const cleCache = domaine + ':' + (new URL(url).port || '');
  if (!robotsCache.has(cleCache)) {
    let regles = [];
    try {
      // Meme origine (protocole + hote + port) que l URL ciblee, jamais une
      // origine differente devinee — indispensable en local/tests (http).
      const origine = new URL(url).origin;
      const r = await fetch(origine + '/robots.txt', {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(TIMEOUT_ROBOTS_MS),
      });
      if (r.ok) regles = reglesRobots(await r.text());
    } catch (_) { /* robots.txt absent/injoignable -> pas de restriction connue */ }
    robotsCache.set(cleCache, regles);
  }
  const regles = robotsCache.get(cleCache);
  if (!regles.length) return true;
  let chemin;
  try { const u = new URL(url); chemin = u.pathname + u.search; } catch (_) { return true; }
  return cheminPermis(regles, chemin);
}

// attendreQuota(url) : impose un ecart minimal entre deux requetes vers le
// MEME domaine, quel que soit le nombre de sources SRCS qui le partagent.
//
// Un domaine peut exiger plus : l'API GDELT demande au plus une requete
// toutes les cinq secondes (DELAIS_PAR_DOMAINE_MS, 18/11/2026).
//
// Pour ces domaines a quota declare, le creneau est RESERVE avant
// l'attente : sans cela, plusieurs appels paralleles lisaient le meme
// « dernier appel », calculaient la meme attente et partaient ensemble.
//
// Pour TOUS LES AUTRES domaines, pas de reservation : l'ecart ne vaut
// qu'entre deux appels successifs, comme avant le 18/11/2026. La
// reservation generalisee ce jour-la a mis en file les 57 sources
// AllAfrica et leurs relais (1,5 s chacune, plus de 10 min de file) : la
// page abandonnait ces requetes, les sources passaient en veille (48 → 377,
// sources qui repondent 90 % → 28 %) et les minuteries encore en attente
// empechaient le job de se terminer. Les passages 1239 a 1243
// (18-20/11/2026) ont tous ete annules au plafond de 30 minutes, archive,
// bulletins et PDF du rapport compris. Un test l'interdit desormais.
// Moteurs interrogés par l'agent de recherche (22/11/2026) : une requête
// toutes les trois secondes au plus, même si plusieurs demandes s'enchaînent.
const DELAIS_PAR_DOMAINE_MS = { 'api.gdeltproject.org': 5500, 'www.bing.com': 3000, 'api.reliefweb.int': 2000 };
async function attendreQuota(url) {
  const domaine = domaineDe(url);
  if (!domaine) return;
  const dernier = domaineDernierAppel.get(domaine) || 0;
  const strict = DELAIS_PAR_DOMAINE_MS[domaine];
  if (strict) {
    const creneau = Math.max(Date.now(), dernier + strict);
    domaineDernierAppel.set(domaine, creneau);
    const attente = creneau - Date.now();
    if (attente > 0) await new Promise(resolve => setTimeout(resolve, attente));
    return;
  }
  const attente = DELAI_MIN_PAR_DOMAINE_MS - (Date.now() - dernier);
  if (attente > 0) await new Promise(resolve => setTimeout(resolve, attente));
  domaineDernierAppel.set(domaine, Date.now());
}

// fetchRespectueux(url) : {ok:true, texte, status, tentatives} en cas de
// succes ; {ok:false, raison, bloque?} en cas d'echec (raison lisible,
// jamais d'exception non capturee — a l'appelant de decider comment agreger
// les echecs, jamais bloquant pour le reste d'une collecte en lot).
async function fetchRespectueux(url) {
  if (!(await robotsAutorise(url))) {
    return { ok: false, raison: 'interdit par robots.txt (regle Disallow generale)', bloque: true };
  }
  let derniereErreur = 'raison inconnue';
  for (let tentative = 1; tentative <= MAX_TENTATIVES; tentative++) {
    await attendreQuota(url);
    try {
      const r = await fetch(url, {
        headers: {
          'User-Agent': USER_AGENT,
          'Accept': 'application/rss+xml, application/atom+xml, application/xml, text/xml, application/json;q=0.8, */*;q=0.5',
        },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if ((r.status === 429 || r.status >= 500) && tentative < MAX_TENTATIVES) {
        derniereErreur = 'HTTP ' + r.status;
        await new Promise(resolve => setTimeout(resolve, DELAI_RETRY_BASE_MS * tentative));
        continue;
      }
      if (!r.ok) return { ok: false, raison: 'HTTP ' + r.status, tentatives: tentative };
      const texte = await r.text();
      return { ok: true, texte, status: r.status, tentatives: tentative };
    } catch (e) {
      derniereErreur = e && e.name === 'TimeoutError' ? 'delai depasse (' + (TIMEOUT_MS / 1000) + 's)' : (e && e.message) || 'erreur reseau';
      if (tentative < MAX_TENTATIVES) {
        await new Promise(resolve => setTimeout(resolve, DELAI_RETRY_BASE_MS * tentative));
      }
    }
  }
  return { ok: false, raison: derniereErreur, tentatives: MAX_TENTATIVES };
}

module.exports = { fetchRespectueux, USER_AGENT, DELAI_MIN_PAR_DOMAINE_MS, DELAIS_PAR_DOMAINE_MS, TIMEOUT_MS, MAX_TENTATIVES, attendreQuota, robotsAutorise, reglesRobots, cheminPermis };

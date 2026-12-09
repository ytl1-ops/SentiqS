'use strict';
// Sonde de découverte de flux, pays par pays — 09/12/2026.
//
//   node scripts/sonde-decouverte.js <sortie.json> [sante.json]
//
// Demande de YORO : s'inspirer de la façon dont les grands agrégateurs
// (Feedly, Inoreader, Ground News, Opera News, Google Actualités) couvrent
// l'actualité pour élargir la couverture des 54 pays. Leur méthode publique
// tient en trois gestes, que ce script refait à coût nul et sans rien copier :
//
//   1. RÉPARER : un flux du registre qui ne répond plus est cherché à nouveau
//      sur l'accueil du même média (flux déclarés dans la page, chemins
//      usuels, plan de site d'actualités). Une adresse changée n'est pas un
//      média perdu (voir CLAUDE.md, « Le registre vieillit »).
//   2. SONDER NOMMÉMENT : les titres connus de chaque pays, absents du
//      registre (`scripts/lib/candidats-medias.js`). C'est la méthode qui a
//      tout trouvé le 07/09/2026, quand le crawl d'annuaires n'a rien donné.
//   3. ANNUAIRE PAR LES ÉDITEURS : Bing Actualités nomme l'éditeur de chaque
//      article ; une requête par pays dit quels médias parlent réellement de
//      ce pays et que la veille ne lit pas encore. Même idée que
//      `couverture-medias.js` (Google News), avec le seul moteur dont le
//      robots.txt autorise la lecture des résultats en flux.
//
// Chaque flux trouvé est jugé comme la page le jugerait : la vraie
// `classify()` de la page, extraite du fichier servi, dit combien de titres
// montent au-dessus du normal et sur quel mot. Le titre seul est lu (une
// sonde ne lit pas les articles) : c'est la règle « le titre décide » de la
// page, le corps ne pouvant que nuancer.
//
// Ce que ce script NE fait PAS : noter un média, l'ajouter au registre,
// contourner un refus. Un robots.txt qui interdit est respecté (le lecteur
// refuse de lui-même), un 403 est noté tel quel. La décision d'intégrer et la
// note (68 par défaut, 72 après lecture) restent éditoriales.
//
// Lancé depuis GitHub (workflow `couverture-pays.yml`) : le bac à sable de
// développement n'atteint pas les sites de presse.

const fs = require('node:fs');
const path = require('node:path');
const { creerLecteur, decouvrir, limiter, langueProbable, ACCEPT_FLUX } = require('./lib/sonde-flux');
const { lireRegistre } = require('./lib/registre-page');
const { CANDIDATS } = require('./lib/candidats-medias');
const AG = require('./lib/agent-recherche');
const A = require('../web/js/agent-recherche.js');
const { bac, exposer } = require('./test/_bac.js');

const SORTIE = process.argv[2] || '';
const SANTE = process.argv[3] || process.env.SANTE || '';
const CHEMIN_HTML = process.env.SENTINEL_HTML_PATH || path.join(__dirname, '..', 'web', 'SentiqS_Web.html');
const HTML = fs.readFileSync(CHEMIN_HTML, 'utf8');
const BUDGET_MS = (Number(process.env.SONDE_BUDGET_MIN) || 35) * 60000;
const PAR_PAYS_ANNUAIRE = Number(process.env.SONDE_ANNUAIRE_PAR_PAYS) || 4;
const MAX_ANNUAIRE = Number(process.env.SONDE_ANNUAIRE_MAX) || 140;
// PARTIES=reparations,candidats,annuaire (toutes par défaut) : le workflow
// lance les réparations après la moisson, les deux autres en parallèle.
const PARTIES = new Set(String(process.env.PARTIES || 'reparations,candidats,annuaire').split(',').map((x) => x.trim()).filter(Boolean));

// ── Contexte de classification : la vraie classify() de la page ─────────────
function tranche(debut, fin) {
  const i = HTML.indexOf(debut); const j = HTML.indexOf(fin, i);
  if (i === -1 || j === -1) throw new Error('marqueur introuvable : ' + debut);
  return HTML.slice(i, j);
}
const ctx = exposer(bac(tranche('const CK_CRIT', '//  FIABILITÉ & ANTI-HALLUCINATION')),
  'classify', 'CK_CRIT', 'CK_HIGH', 'matchMot', 'normaliserAccents', 'neutraliserExpressions');

function motDeclencheur(titre) {
  const tt = ctx.neutraliserExpressions(ctx.normaliserAccents(String(titre).toLowerCase()));
  const listes = [].concat(ctx.CK_CRIT || [], ctx.CK_HIGH || []);
  return listes.find((k) => ctx.matchMot(tt, k)) || '?';
}

// analyserTitres(titres, cy, cat) : niveaux que la page donnerait à ces
// titres, et les titres au-dessus du normal avec le mot qui les fait monter.
function analyserTitres(titres, cy, cat) {
  const niv = { crit: 0, high: 0, mod: 0, ok: 0 };
  const audessus = [];
  for (const t of titres || []) {
    let r;
    try { r = ctx.classify(t.titre, { cy, cat: cat || 'securite' }, t.titre); } catch (_) { continue; }
    const lvl = r && r.lvl in niv ? r.lvl : 'ok';
    niv[lvl]++;
    if (lvl === 'crit' || lvl === 'high') audessus.push({ niveau: lvl, titre: String(t.titre).slice(0, 140), mot: motDeclencheur(t.titre) });
  }
  return { niv, audessus };
}

// ── Registre ─────────────────────────────────────────────────────────────────
const REG = lireRegistre(HTML);
const SRCS = REG.srcs.filter((s) => s && s.cy);
const domaineDe = (u) => { try { return A.domaineRacine(new URL(u).hostname); } catch (_) { return ''; } };
const DOMAINES_REGISTRE = new Map();
for (const s of SRCS) {
  for (const u of [s.url, s.rss]) {
    const d = domaineDe(u);
    if (d && !AG.HOTES_RELAIS.has(d) && d !== 'google.com') DOMAINES_REGISTRE.set(d, s);
  }
}

// Médias internationaux : comptés à part dans l'annuaire. Ils parlent de
// l'Afrique, ils ne sont pas la presse du pays — et la plupart sont déjà lus
// au registre ou derrière Cloudflare.
const INTERNATIONAUX = new Set(['bbc.co.uk', 'bbc.com', 'reuters.com', 'aljazeera.com', 'aljazeera.net', 'france24.com',
  'rfi.fr', 'lemonde.fr', 'lefigaro.fr', 'liberation.fr', 'apnews.com', 'cnn.com', 'theguardian.com', 'nytimes.com',
  'washingtonpost.com', 'bloomberg.com', 'ft.com', 'economist.com', 'yahoo.com', 'msn.com', 'dw.com', 'voanews.com',
  'voaafrique.com', 'africanews.com', 'allafrica.com', 'jeuneafrique.com', 'theafricareport.com', 'lepoint.fr',
  'francetvinfo.fr', 'tv5monde.com', '20minutes.fr', 'ouest-france.fr', 'aa.com.tr', 'xinhuanet.com', 'news.cn',
  'cgtn.com', 'sputniknews.com', 'sputniknews.africa', 'ria.ru', 'trtafrika.com', 'trtworld.com', 'independent.co.uk',
  'telegraph.co.uk', 'euronews.com', 'devdiscourse.com', 'zawya.com', 'prnewswire.com', 'globenewswire.com',
  'businessinsider.com', 'forbes.com', 'cnbc.com', 'foxnews.com', 'nbcnews.com', 'usnews.com', 'wikipedia.org',
  'lexpress.fr', 'nouvelobs.com', 'bfmtv.com', 'rtl.fr', 'europe1.fr', 'lesechos.fr', 'la-croix.com', 'lalibre.be',
  'rtbf.be', 'rts.ch', 'letemps.ch', 'swissinfo.ch', 'aps.dz', 'arabnews.com', 'thenationalnews.com', 'middleeasteye.net',
  'newarab.com', 'dailymail.co.uk', 'thesun.co.uk', 'mirror.co.uk', 'sky.com', 'abc.net.au', 'scmp.com',
  'timesofindia.com', 'indiatimes.com', 'hindustantimes.com', 'thehindu.com', 'ndtv.com', 'news24.com',
  'barrons.com', 'wsj.com', 'marketwatch.com', 'investing.com', 'seekingalpha.com', 'globalsecurity.org',
  'reliefweb.int', 'un.org', 'unicef.org', 'who.int', 'worldbank.org', 'imf.org', 'crisisgroup.org', 'hrw.org',
  'amnesty.org', 'icrc.org', 'msf.org', 'iom.int', 'unhcr.org', 'wfp.org', 'fao.org', 'undp.org']);

// ── Lecteurs : un pour les médias, un plus lent pour Bing ────────────────────
const lecteur = creerLecteur({ ecartMs: 1200, delaiMs: 20000 });
const lecteurMoteur = creerLecteur({ ecartMs: 3000, delaiMs: 20000 });
const debut = Date.now();
const budgetEpuise = () => Date.now() - debut > BUDGET_MS;
const file = limiter(10);

function resumeFlux(f, cy, cat) {
  const titres = f.titres || [];
  const a = analyserTitres(titres, cy, cat);
  return {
    url: f.url, methode: f.methode, type: f.type, n: f.n, frais36h: f.frais36h, frais12h: f.frais12h, dernierH: f.dernierH,
    langue: langueProbable(titres.map((t) => t.titre)), niveaux: a.niv, audessus: a.audessus.slice(0, 4),
    echantillon: titres.slice(0, 5).map((t) => String(t.titre).slice(0, 120)),
  };
}

async function sonderPage(urlPage, cy, cat) {
  if (budgetEpuise()) return { page: urlPage, nonSonde: 'budget épuisé' };
  let r;
  try { r = await decouvrir(urlPage, lecteur, { echeance: debut + BUDGET_MS }); } catch (e) { return { page: urlPage, erreur: e.message }; }
  return {
    page: urlPage, statutPage: r.statutPage, urlFinale: r.urlFinale,
    flux: r.flux.map((f) => resumeFlux(f, cy, cat)), essais: r.essais.slice(0, 8),
  };
}

// ── 1. Réparations ───────────────────────────────────────────────────────────
function fluxAReparer() {
  if (!SANTE || !fs.existsSync(SANTE)) return [];
  const sante = JSON.parse(fs.readFileSync(SANTE, 'utf8'));
  const parId = new Map(SRCS.map((s) => [s.id, s]));
  return (sante.flux || []).filter((f) => !f.ok || !f.n || (f.dernierH != null && f.dernierH > 720))
    .map((f) => {
      const s = (f.ids || []).map((id) => parId.get(id)).find(Boolean);
      return s ? { f, s } : null;
    }).filter(Boolean);
}

async function reparer() {
  const liste = fluxAReparer();
  const res = await Promise.all(liste.map(({ f, s }) => file(async () => {
    let accueil = s.url;
    if (!accueil || !/^https?:/.test(accueil)) { try { accueil = new URL(f.rss).origin + '/'; } catch (_) { accueil = null; } }
    if (!accueil) return null;
    const p = await sonderPage(accueil, s.cy, s.cat);
    const vivants = (p.flux || []).filter((x) => x.frais36h > 0 || (x.dernierH != null && x.dernierH <= 72));
    return {
      ids: f.ids, cy: s.cy, nom: s.n, score: s.score, ancien: f.rss,
      panne: f.ok ? (f.n ? 'muet depuis ' + Math.round(f.dernierH / 24) + ' j' : 'flux vide') : String(f.statut || f.raison || 'échec'),
      accueil, statutAccueil: p.statutPage || p.erreur || p.nonSonde || null,
      memeDomaine: vivants.length ? domaineDe(vivants[0].url) === domaineDe(f.rss) : null,
      remplacant: vivants[0] && vivants[0].url !== f.rss ? vivants[0] : null,
      autres: vivants.slice(1, 3).map((x) => x.url),
    };
  })));
  return res.filter(Boolean);
}

// ── 2. Candidats nommés ──────────────────────────────────────────────────────
async function sonderCandidats() {
  const taches = [];
  for (const [cy, liste] of Object.entries(CANDIDATS)) {
    for (const [nom, url] of liste) {
      const d = domaineDe(url);
      if (!d || DOMAINES_REGISTRE.has(d)) continue;
      // Un blog hébergé (blogspot, wordpress) se nomme par son hôte entier.
      const hote = new URL(url).hostname.replace(/^www\./, '');
      taches.push({ cy, nom, url, d: AG.HOTES_RELAIS.has(d) ? hote : d });
    }
  }
  const res = await Promise.all(taches.map((t) => file(async () => {
    const p = await sonderPage(t.url, t.cy, 'securite');
    return Object.assign({ cy: t.cy, nom: t.nom, domaine: t.d }, p);
  })));
  return res;
}

// ── 3. Annuaire des éditeurs par Bing Actualités ─────────────────────────────
// La presse lusophone et hispanophone parle de son pays dans sa langue : la
// requête anglaise ne ramènerait que la presse étrangère (le piège de langue
// du 06/09/2026, voir « Silence n'est pas calme » dans CLAUDE.md).
const NOMS_LOCAUX = {
  AO: { q: 'Angola', marche: 'pt-PT' }, MZ: { q: 'Moçambique', marche: 'pt-PT' }, GW: { q: 'Guiné-Bissau', marche: 'pt-PT' },
  CV: { q: 'Cabo Verde', marche: 'pt-PT' }, ST: { q: 'São Tomé e Príncipe', marche: 'pt-PT' },
  GQ: { q: 'Guinea Ecuatorial', marche: 'es-ES' },
};
function requeteAnnuaire(cy) {
  if (NOMS_LOCAUX[cy]) return Object.assign({}, NOMS_LOCAUX[cy]);
  const nom = REG.noms[cy] || { fr: cy, en: cy };
  const fr = AG.PAYS_FRANCOPHONES.has(cy);
  return { q: fr ? nom.fr : nom.en, marche: fr ? 'fr-FR' : 'en-GB' };
}

async function annuaire() {
  const pays = Object.keys(REG.noms).sort();
  const parPays = {};
  await Promise.all(pays.map((cy) => (async () => {
    if (budgetEpuise()) { parPays[cy] = { nonSonde: 'budget épuisé' }; return; }
    const { q, marche } = requeteAnnuaire(cy);
    const r = await lecteurMoteur.lire(AG.urlBing(q, marche), ACCEPT_FLUX);
    if (!r.ok) { parPays[cy] = { requete: q, marche, statut: r.statut || r.raison }; return; }
    const arts = AG.parserRss(r.texte, 'bing');
    const doms = new Map();
    for (const a of arts) {
      const d = domaineDe(a.url);
      if (!d || AG.HOTES_RELAIS.has(d)) continue;
      const e = doms.get(d) || { domaine: d, n: 0, origine: null, exemple: null, nomSource: a.nomSource || null };
      e.n++;
      if (!e.origine) { try { e.origine = new URL(a.url).origin + '/'; } catch (_) { /* adresse illisible */ } }
      if (!e.exemple) e.exemple = a.titre.slice(0, 110);
      doms.set(d, e);
    }
    const liste = [...doms.values()].map((e) => Object.assign(e, {
      registre: DOMAINES_REGISTRE.has(e.domaine), international: INTERNATIONAUX.has(e.domaine),
      tldPays: e.domaine.endsWith('.' + cy.toLowerCase()),
    })).sort((x, y) => (y.tldPays - x.tldPays) || (y.n - x.n));
    parPays[cy] = { requete: q, marche, articles: arts.length, domaines: liste };
  })()));

  // Les éditeurs inconnus de chaque pays, domaine du pays d'abord : ce sont
  // eux qu'on sonde, au plus PAR_PAYS_ANNUAIRE par pays.
  const aSonder = [];
  const dejaCandidats = new Set();
  for (const liste of Object.values(CANDIDATS)) for (const [, u] of liste) dejaCandidats.add(domaineDe(u));
  for (const cy of pays) {
    const p = parPays[cy];
    if (!p || !p.domaines) continue;
    p.domaines.filter((e) => !e.registre && !e.international && !dejaCandidats.has(e.domaine) && e.origine)
      .slice(0, PAR_PAYS_ANNUAIRE).forEach((e) => aSonder.push({ cy, e }));
  }
  const sondes = await Promise.all(aSonder.slice(0, MAX_ANNUAIRE).map(({ cy, e }) => file(async () => {
    const p = await sonderPage(e.origine, cy, 'securite');
    return Object.assign({ cy, domaine: e.domaine, nomSource: e.nomSource, vuDansBing: e.n, tldPays: e.tldPays }, p);
  })));
  return { parPays, sondes };
}

// ── Synthèse lisible dans le journal ─────────────────────────────────────────
const vivant = (f) => f && (f.frais36h > 0 || (f.dernierH != null && f.dernierH <= 72));

function imprimer(rapport) {
  const L = (s) => console.log(s);
  L('\n=== Réparations du registre (' + rapport.reparations.length + ' flux en panne ou muets) ===');
  for (const r of rapport.reparations) {
    L(r.cy + ' ' + r.ids.join('+') + ' (' + r.score + ') ' + r.panne + ' : ' + r.ancien);
    if (r.remplacant) {
      L('    → ' + r.remplacant.url + ' [' + r.remplacant.methode + '] ' + r.remplacant.n + ' articles, '
        + r.remplacant.frais36h + ' sous 36 h, dernier à ' + r.remplacant.dernierH + ' h, langue ' + r.remplacant.langue
        + (r.memeDomaine ? '' : ' — AUTRE DOMAINE, à relire'));
      r.remplacant.echantillon.slice(0, 2).forEach((t) => L('      · ' + t));
    } else {
      L('    → rien de vivant trouvé (accueil : ' + r.statutAccueil + ')');
    }
  }

  const trouves = rapport.candidats.filter((c) => (c.flux || []).some(vivant));
  L('\n=== Candidats nommés : ' + rapport.candidats.length + ' sondés, ' + trouves.length + ' avec un flux vivant ===');
  const parPays = {};
  for (const c of trouves) (parPays[c.cy] = parPays[c.cy] || []).push(c);
  for (const cy of Object.keys(parPays).sort()) {
    for (const c of parPays[cy]) {
      const f = c.flux.find(vivant);
      L(cy + ' ' + c.nom + ' → ' + f.url + ' [' + f.methode + '] ' + f.n + ' articles, ' + f.frais36h + ' sous 36 h, dernier à '
        + f.dernierH + ' h, langue ' + f.langue + ', niveaux crit ' + f.niveaux.crit + ' / élevé ' + f.niveaux.high
        + ' / modéré ' + f.niveaux.mod + ' / normal ' + f.niveaux.ok);
      f.audessus.slice(0, 2).forEach((a) => L('      ! ' + a.niveau + ' « ' + a.titre + ' » (mot : ' + a.mot + ')'));
      f.echantillon.slice(0, 2).forEach((t) => L('      · ' + t));
    }
  }
  const echecs = rapport.candidats.filter((c) => !(c.flux || []).some(vivant));
  L('\nSans flux vivant (' + echecs.length + ') : ' + echecs.map((c) => c.cy + ' ' + c.domaine + ' (' + (c.statutPage || c.erreur || c.nonSonde || '?') + ')').join(' ; '));

  L('\n=== Annuaire Bing Actualités : éditeurs par pays ===');
  for (const [cy, p] of Object.entries(rapport.annuaire.parPays).sort()) {
    if (!p.domaines) { L(cy + ' : ' + (p.statut || p.nonSonde || 'aucune réponse')); continue; }
    const inconnus = p.domaines.filter((e) => !e.registre && !e.international);
    L(cy + ' « ' + p.requete + ' » : ' + p.articles + ' articles, ' + p.domaines.length + ' éditeurs, dont '
      + p.domaines.filter((e) => e.registre).length + ' au registre et ' + inconnus.length + ' inconnus'
      + (inconnus.length ? ' — ' + inconnus.slice(0, 6).map((e) => e.domaine + '×' + e.n).join(', ') : ''));
  }
  const sondesVivantes = rapport.annuaire.sondes.filter((c) => (c.flux || []).some(vivant));
  L('\nÉditeurs inconnus sondés : ' + rapport.annuaire.sondes.length + ', avec flux vivant : ' + sondesVivantes.length);
  for (const c of sondesVivantes) {
    const f = c.flux.find(vivant);
    L(c.cy + ' ' + c.domaine + ' (vu ' + c.vuDansBing + ' fois) → ' + f.url + ' ' + f.n + ' articles, ' + f.frais36h
      + ' sous 36 h, langue ' + f.langue + ', crit ' + f.niveaux.crit + ' / élevé ' + f.niveaux.high);
    f.echantillon.slice(0, 2).forEach((t) => L('      · ' + t));
  }
  L('\nRequêtes : ' + rapport.requetes + ', refusées par robots.txt : ' + rapport.interditesRobots
    + ', durée ' + Math.round(rapport.dureeS) + ' s' + (rapport.budgetEpuise ? ' — BUDGET ÉPUISÉ, sonde incomplète' : ''));
}

async function main() {
  const [reparations, candidats, ann] = await Promise.all([
    PARTIES.has('reparations') ? reparer() : [],
    PARTIES.has('candidats') ? sonderCandidats() : [],
    PARTIES.has('annuaire') ? annuaire() : { parPays: {}, sondes: [] },
  ]);
  const rapport = {
    le: new Date().toISOString(), page: path.relative(process.cwd(), CHEMIN_HTML), seuil: REG.seuil, parties: [...PARTIES],
    registre: { sources: SRCS.length, domaines: DOMAINES_REGISTRE.size },
    reparations, candidats, annuaire: ann,
    requetes: lecteur.stats.requetes + lecteurMoteur.stats.requetes, hotesCoupes: lecteur.stats.coupees,
    interditesRobots: lecteur.stats.interdites + lecteurMoteur.stats.interdites,
    dureeS: (Date.now() - debut) / 1000, budgetEpuise: budgetEpuise(),
  };
  imprimer(rapport);
  if (SORTIE) fs.writeFileSync(SORTIE, JSON.stringify(rapport, null, 1));
}

if (require.main === module) {
  main().catch((e) => { console.error(e); process.exit(1); });
}

module.exports = { analyserTitres, requeteAnnuaire, INTERNATIONAUX };

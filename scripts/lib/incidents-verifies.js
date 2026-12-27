// ============================================================
// SentiqS — incidents vérifiés automatiquement.
//
// Le socle ALERTE_EVENTS est saisi à la main : au 27/12/2026 son incident le
// plus récent datait de juin. Ce module tire du cumul mensuel (faits relevés à
// chaque collecte, web/rapports/mensuel/faits-AAAA-MM.json) les incidents de
// sûreté RECOUPÉS, pour les 54 pays, sans saisie ni relecture.
//
// Il n'invente rien : chaque incident reprend le titre, la date, les sources
// et l'adresse d'articles collectés. Règle de vérification : cotation
// « Confirmé » (ou validée), ou même fait rapporté par deux médias distincts
// dont au moins un capable d'alerter. Dans le doute, le fait est écarté.
// ============================================================
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const RACINE = path.join(__dirname, '..', '..');
const noyau = require('../../web/js/noyau.js');
const { compteDansNiveau } = require('../../web/js/reperes-surete.js');
const { estHorsSurete } = require('./hors-surete.js');
const { FENETRE_JOURS } = require('../../web/js/incidents-auto.js');

const PAR_PAYS_MAX = 8;
const SIGNALEMENTS_JOURS = 30;
const SIGNALEMENTS_MAX = 3;
const JOURS_MEME_FAIT = 4;

function norm(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘`]/g, "'").replace(/\s+/g, ' ');
}

// Un titre retenu dit un acte violent ou une atteinte à l'ordre public…
const ACTE_RE = new RegExp([
  "\\b(tue[es]?|tuent|tuant|abattu[es]?|massacre\\w*|egorge\\w*)\\b", "\\bmorts?\\b.*\\b(attaque|combats?|frappes?|violences?|affrontements?|manifestations?|explosion)",
  "\\b(attaque|attentat|assaut|raid|embuscade|fusillade|explosion|bombe)\\b", "\\battaques? (de|du|des|d'|contre|meurtriere|armee|terroriste|jihadiste)",
  "\\b(attaquent|attaques par)\\b", "\\benlev", "\\botages?\\b", "\\bkidnapp", "\\brapt\\b",
  "\\b(combats|affrontements|heurts|emeutes?|violences (armees|intercommunautaires|electorales|post-?electorales|politiques))\\b",
  "\\bfrappes? (de drones?|aeriennes?|de l'armee|militaires?)", "\\bdrones?\\b.*\\b(tue|frappe|attaque|mort)",
  "\\bcoup d'etat\\b", "\\bmutinerie", "\\bcouvre-feu\\b", "\\bmanifestants?\\b.*\\b(disperse|tue|bless|arrete)", "\\bpolice disperse",
].join('|'));
// … et n'est ni un procès, ni une commémoration, ni une prise de parole, ni du
// sport, du spectacle, un accident ou une figure de style.
const EXCLU_RE = new RegExp([
  "\\bproces\\b", "\\btribunal\\b", "\\bcour (d'appel|supreme|penale)", "\\bjuge", "\\bcoupables?\\b", "\\bcondamn", "\\bmandats? d'arret", "\\bplainte\\b", "\\benquete",
  "\\bcommemor", "\\bmemoire\\b", "\\banniversaire", "\\bhommage", "\\bchevet\\b", "\\bil y a \\d+ (ans|mois)", "\\b(six|trois|un) (mois|ans?) apres", "\\bthiaroye\\b",
  "\\bappelle\\b", "\\bpromet", "\\breagi", "\\breaction", "\\bdeclaration\\b", "\\bconteste", "\\bmaintiendra", "\\bdetention de", "\\bliberte\\b", "\\bdemocratie", "\\ble messager\\b", "\\b(ferveur|fievre|kokowa)\\b",
  "\\bliberation\\b", "\\bliberes?\\b.*\\botages?", "\\botages?\\b.*\\bliber", "\\ben \\w+ (semaines|mois)\\b", "\\brelance la question", "\\bsoupconne d", "\\bagression sexuelle", "\\bexigent\\b", "\\bdenoncent\\b", "\\bremis aux\\b", "\\breception de", "\\brecuper", "\\blibere\\b", "\\baccuse (le|la|les|son|sa)\\b.*\\b(accord|majorite|gouvernement|president)", "\\bpourquoi\\b", "\\banalyse\\b", "\\btribune\\b", "\\binterview\\b",
  "\\bspectacle", "\\bopus\\b", "\\bfilm\\b", "\\blutte\\b", "\\bcombat (zar|balla|possible|royal|de lutte|solitaire)", "\\barene\\b", "\\bmatch\\b", "\\bfootball",
  "\\baccident", "\\bcollision\\b", "\\bnaufrage", "\\bincendie", "\\beffondrement", "\\binondation", "\\bepidemie", "\\btabagisme",
  "\\battaque (l'|la majorite|le gouvernement|le president|verbale|au vitriol|severement)", "\\battaque \\w+ (severement|sur l'accord)", "\\bbraquage identitaire", "\\botages? d'une",
  "\\bsous-estim", "\\bstrategie\\b", "\\breponse au terrorisme", "\\bpacte\\b", "\\bcooperation\\b",
].join('|'));

const MORTS_RE = /\b(tue[es]?|tuent|tuant|morts?|abattu[es]?|massacre\w*|egorge\w*)\b/;

function titreFrDe(f) { return f.titreFr || (f.langue === 'fr' ? f.titre : null); }

// Le moteur d'attribution pays de la page, évalué tel quel (même méthode que
// scripts/reclasser-cumul.js) : un fait porte le pays où il a lieu.
let _ctx = null;
function moteurPays() {
  if (_ctx) return _ctx;
  const html = fs.readFileSync(path.join(RACINE, 'web', 'SentiqS_Web.html'), 'utf8');
  const i = html.indexOf('const PAYS_DETECT');
  const j = html.indexOf('function classify', i);
  if (i < 0 || j < 0) throw new Error('moteur d’attribution introuvable dans la page');
  const ctx = Object.assign({ console, Date }, noyau);
  vm.createContext(ctx);
  vm.runInContext(html.slice(i, j) + '\nthis._detecterPaysCoeur = _detecterPaysCoeur;', ctx);
  const s = html.indexOf('const SRCS=[');
  const SRCS = vm.runInNewContext(html.slice(s, html.indexOf('\n];', s)).replace('const SRCS=', '(') + '\n])');
  const cyDe = new Map(SRCS.map((x) => [x.n, x.cy]));
  _ctx = (f, cy) => {
    const srcCy = cyDe.get(f.source) || ((/\(([A-Z]{2})\)$/.exec(f.source || '') || [])[1]) || cy;
    return ctx._detecterPaysCoeur(f.titre, f.resume || '', srcCy).cy;
  };
  return _ctx;
}

function retenable(f, cy, paysDe) {
  if (!f || !f.titre || !f.publieMs || !f.source) return false;
  if (f.niveau !== 'crit' && f.niveau !== 'high') return false;
  if (f.cat === 'sport' || f.cat === 'culture') return false;
  const t = norm([f.titreFr, f.titre].filter(Boolean).join(' · '));
  if (!ACTE_RE.test(norm(titreFrDe(f) || f.titre)) || EXCLU_RE.test(t)) return false;
  // Un bilan ou un récit d'une année passée n'est pas un incident du moment.
  const an = new Date(f.publieMs).getUTCFullYear();
  if ((t.match(/\b20\d\d\b/g) || []).some((a) => Number(a) < an)) return false;
  if (!compteDansNiveau({ titre: f.titre, titreFr: f.titreFr, cat: f.cat })) return false;
  if (estHorsSurete({ titre: titreFrDe(f) || f.titre, resume: f.resume, cat: f.cat }, cy)) return false;
  return !dAilleurs(titreFrDe(f) || f.titre, cy) && paysDe(f, cy) === cy;
}

// Le moteur d'attribution suit les noms de pays ; deux tournures lui échappent
// en français et rangeaient un fait chez le voisin (mesuré le 27/12/2026) :
// « 56 soldats tchadiens tués » (rubrique Nigeria) et « Gabon : un commerçant
// sénégalais abattu » (rubrique Sénégal).
const GENTILES = {
  TD: 'tchadien', SD: 'soudanais', SS: 'sud-soudanais', ML: 'malien', NE: 'nigerien', NG: 'nigerian', BF: 'burkinabe', CM: 'camerounais',
  CD: 'congolais', ET: 'ethiopien', SO: 'somalien', KE: 'kenyan', UG: 'ougandais', RW: 'rwandais', BI: 'burundais', SN: 'senegalais',
  MR: 'mauritanien', GN: 'guineen', CI: 'ivoirien', GH: 'ghaneen', TG: 'togolais', BJ: 'beninois', LY: 'libyen', DZ: 'algerien',
  MA: 'marocain', TN: 'tunisien', EG: 'egyptien', MZ: 'mozambicain', CF: 'centrafricain', GA: 'gabonais', ZA: 'sud-africain',
};
const ENTETES = {
  GA: 'gabon', TD: 'tchad', SD: 'soudan', ML: 'mali', NE: 'niger', NG: 'nigeria', BF: 'burkina( faso)?', CM: 'cameroun', SN: 'senegal',
  MR: 'mauritanie', ET: 'ethiopie', SO: 'somalie', KE: 'kenya', CD: '(rd ?congo|rdc)', LY: 'libye', DZ: 'algerie', ZA: 'afrique du sud',
};
function dAilleurs(titre, cy) {
  const t = norm(titre);
  for (const [c, g] of Object.entries(GENTILES)) {
    if (c !== cy && new RegExp("\\b(soldats?|militaires?|armee|forces)( \\w+)? " + g + '(e|es|s)?\\b').test(t)) return true;
  }
  return Object.entries(ENTETES).some(([c, n]) => c !== cy && new RegExp('^' + n + ' ?:').test(t));
}

function memeFait(a, b) {
  if (Math.abs(a.publieMs - b.publieMs) > JOURS_MEME_FAIT * 86400000) return false;
  for (const [x, y] of [[a.titre, b.titre], [titreFrDe(a), titreFrDe(b)]]) {
    if (!x || !y) continue;
    if (norm(x) === norm(y)) return true;
    const mx = new Set(noyau.motsSignificatifs(x));
    const my = new Set(noyau.motsSignificatifs(y));
    const communs = [...my].filter((m) => mx.has(m)).length;
    if (communs >= 3 || (communs >= 2 && communs >= 0.6 * Math.min(mx.size, my.size))) return true;
  }
  return !!(noyau.memeEvenementEntreLangues && noyau.memeEvenementEntreLangues(a.titre, b.titre));
}

// Deux rubriques d'un même média ne font pas deux sources.
function media(source) { return norm(source).split(/[(—–-]/)[0].replace(/\b(francais|english)\b/g, '').trim(); }

function verifie(grappe) {
  if (grappe.some((f) => f.cotation === 'confirme' || f.cotation === 'valide')) return true;
  return new Set(grappe.map((f) => media(f.source))).size >= 2 && grappe.some((f) => f.cotation === 'probable');
}

const jjmmaaaa = (ms) => new Date(ms).toISOString().slice(0, 10).split('-').reverse().join('/');

/** faitsParPays : { CY: [fait, …] } (tous mois confondus). */
function construire(faitsParPays, { maintenant = Date.now(), paysDe = moteurPays() } = {}) {
  const depuis = maintenant - FENETRE_JOURS * 86400000;
  const pays = {};
  for (const cy of Object.keys(faitsParPays).sort()) {
    const faits = faitsParPays[cy]
      .filter((f) => f.publieMs >= depuis && f.publieMs <= maintenant + 3600000 && retenable(f, cy, paysDe))
      .sort((a, b) => a.publieMs - b.publieMs || String(a.titre).localeCompare(String(b.titre)));
    const grappes = [];
    for (const f of faits) {
      const g = grappes.find((x) => x.some((y) => memeFait(y, f)));
      if (g) g.push(f); else grappes.push([f]);
    }
    const incidents = [];
    for (const g of grappes) {
      if (!verifie(g)) continue;
      // Une seule langue à l'écran : sans titre français, on attend la
      // traduction (le passage suivant la reprend).
      const lu = g.find((f) => titreFrDe(f));
      if (!lu) continue;
      // Poids d'un fait grave (morts) : 2 ; sinon 1. Un enlèvement ou des
      // heurts sans mort connue ne font pas monter un pays à eux seuls.
      const crit = g.some((f) => f.niveau === 'crit' && MORTS_RE.test(norm(titreFrDe(f) || f.titre)));
      incidents.push({
        cy, date: jjmmaaaa(g[0].publieMs), title: titreFrDe(lu), level: crit ? 'rouge' : 'marron',
        weight: crit ? 2 : 1, src: [...new Set(g.map((f) => f.source))].slice(0, 3).join(' · '), url: lu.url || null,
      });
    }
    if (incidents.length) pays[cy] = incidents.reverse().slice(0, PAR_PAYS_MAX);
  }
  return pays;
}

// Actes violents rapportés par UNE source capable d'alerter, dans les pays sans
// incident vérifié depuis 30 jours. Affichés « non comptés » : jamais un poids.
function signaler(faitsParPays, verifies, { maintenant = Date.now(), paysDe = moteurPays() } = {}) {
  const depuis = maintenant - SIGNALEMENTS_JOURS * 86400000;
  const iso = (d) => d.split('/').reverse().join('-');
  const pays = {};
  for (const cy of Object.keys(faitsParPays).sort()) {
    if ((verifies[cy] || []).some((e) => Date.parse(iso(e.date)) >= depuis - 86400000)) continue;
    const retenus = [];
    const faits = faitsParPays[cy]
      .filter((f) => f.cotation === 'probable' && titreFrDe(f) && f.publieMs >= depuis && f.publieMs <= maintenant + 3600000 && retenable(f, cy, paysDe))
      .sort((a, b) => b.publieMs - a.publieMs || String(a.titre).localeCompare(String(b.titre)));
    for (const f of faits) {
      if (retenus.length >= SIGNALEMENTS_MAX) break;
      if (!retenus.some((g) => memeFait(g, f))) retenus.push(f);
    }
    if (retenus.length) pays[cy] = retenus.map((f) => ({ date: jjmmaaaa(f.publieMs), title: titreFrDe(f), src: f.source, url: f.url || null }));
  }
  return pays;
}

function lireCumuls(racine) {
  const tout = {};
  for (const nom of fs.readdirSync(racine).filter((n) => /^faits-\d{4}-\d{2}\.json$/.test(n)).sort()) {
    const c = JSON.parse(fs.readFileSync(path.join(racine, nom), 'utf8'));
    for (const [cy, l] of Object.entries(c.pays || {})) (tout[cy] = tout[cy] || []).push(...l);
  }
  return tout;
}

module.exports = { construire, signaler, lireCumuls, retenable, memeFait };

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
const { extraitPresse } = require('../../web/js/regle-presse.js');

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
  "\\b(attaque(e|s|es)?|attentat|assaut|raid|embuscade|fusillade|explosion|bombe)\\b", "\\battaques? (de|du|des|d'|contre|meurtriere|armee|terroriste|jihadiste)",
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

// Évènement de sûreté à recenser : plus large que « retenable » (un
// enlèvement modéré compte), même exclusions.
function evenementSurete(f, cy, paysDe) {
  if (!f || !f.titre || !f.publieMs || !f.source || !titreFrDe(f)) return false;
  if (f.niveau !== 'crit' && f.niveau !== 'high' && f.niveau !== 'mod') return false;
  if (f.cat === 'sport' || f.cat === 'culture') return false;
  const t = norm([f.titreFr, f.titre].filter(Boolean).join(' · '));
  // Un combat de lutte sénégalaise n'est pas un affrontement (28/12/2026).
  if (/\b(arene|lutteurs?|avant le combat)\b/.test(norm([t, f.resumeFr || f.resume || ''].join(' ')))) return false;
  if (EXCLU_RE.test(t) || PAS_UN_ACTE_RE.test(t) || !compteDansNiveau({ titre: f.titre, titreFr: f.titreFr, cat: f.cat })) return false;
  if (estHorsSurete({ titre: titreFrDe(f), resume: f.resume, cat: f.cat }, cy)) return false;
  return !dAilleurs(titreFrDe(f), cy) && paysDe(f, cy) === cy;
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

// Actualité des 30 jours d'un pays : la matière de la note A de la grille.
const ACTUALITE_JOURS = 30;
// Terrorisme : un acteur ou un mot terroriste nommé. « Hommes armés » seul ne
// suffit que là où une insurrection jihadiste est établie (un braquage à
// Abidjan n'est pas un attentat). « Lutte antiterroriste », partenariats et
// démentis ne sont pas des actes (erreurs relevées en Côte d'Ivoire, 28/12/2026).
const TERRO_NOMME_RE = /\b(terroris\w*|terrorists?|jihad\w*|djihad\w*|jnim|gsim|eigs|iswap|is-?wap|boko haram|shabaab|shebab\w*|chabab|aqmi|etat islamique|daech|adf)\b/;
const HOMMES_ARMES_RE = /\b(hommes armes|assaillants?|insurg\w*|groupes? armes?|gunmen|militants?)\b/;
const PAYS_JIHADISTES = ['BF', 'ML', 'NE', 'SO', 'MZ', 'TD'];
const PAS_UN_ACTE_RE = /\b(anti-?terroris\w*|lutte (contre|anti)\w*( le)? ?terroris\w*|contre-terrorisme|financement du terrorisme|partenariat|cooperation|corridor|exposee?s?|aucune?|n'est (pas )?atteste\w*|dement\w*|infox|intox|prevention|sensibilisation|formation|exercice|sommet|conference|seminaire)\b/;
function estTerroriste(t, cy) {
  if (PAS_UN_ACTE_RE.test(t)) return false;
  return TERRO_NOMME_RE.test(t) || (PAYS_JIHADISTES.includes(cy) && HOMMES_ARMES_RE.test(t));
}
const TERRO_JOURS = 14;
const LIEUX_VAGUES = /^(centre|nord|sud|est|ouest|central|centrale|northern|southern|central region|western|eastern|delta|rivers|littoral|plateaux?|savanes?|maritime|littoral|red sea|blue nile|white nile|northern cape|western cape|eastern cape)$/;

function grouper(faits) {
  const grappes = [];
  faits.sort((a, b) => a.publieMs - b.publieMs || String(a.titre).localeCompare(String(b.titre)))
    .forEach((f) => {
      const g = grappes.find((x) => x.some((y) => memeFait(y, f)));
      if (g) g.push(f); else grappes.push([f]);
    });
  return grappes;
}

// Lieux connus d'un pays : ceux de la Présentation 1 (avec leur zone) et de
// l'assistant. Deux graphies d'un même lieu comptent pour une.
const ALIAS_LIEUX = {
  darfur: 'Darfour', mogadishu: 'Mogadiscio', 'far north': 'Extrême-Nord', fada: "Fada N'Gourma", gourma: "Fada N'Gourma",
  'fada ngourma': "Fada N'Gourma", lac: 'Lac Tchad', 'lac tchad': 'Lac Tchad', timbuktu: 'Tombouctou', juba: 'Djouba',
};
// Ville principale de la zone quand la liste de l'assistant la nomme seule.
function lieuxConnus(cy) {
  const { ZONES } = require('../../web/js/presentation-perimetre.js');
  const { LIEUX } = require('../../web/js/assistant.js');
  const titre = (l) => l.replace(/(^|[\s'-])([a-z])/g, (_, a, b) => a + b.toUpperCase());
  const vus = new Map();
  const ajouter = (l, zone) => {
    const brut = l.replace(/^=/, '');
    const cle = norm(brut).replace(/[^a-z0-9]+/g, ' ').trim();
    if (cle.length < 3 || PAS_UN_LIEU.test(cle)) return;
    const nom = ALIAS_LIEUX[cle] || brut;
    zone = String(zone || '').replace(/=/g, '').replace(/\s*\(.*\)\s*$/, '');
    const deja = vus.get(cle);
    if (!deja) vus.set(cle, { nom, zone: zone || '' });
    else if (!deja.zone && zone) deja.zone = zone;
  };
  ((ZONES && ZONES[cy]) || []).forEach((z) => z.lieux.forEach((l) => ajouter(l, z.nom)));
  (LIEUX[cy] || []).forEach((l) => ajouter(titre(l), ''));
  try {
    const carte = JSON.parse(fs.readFileSync(path.join(RACINE, 'web', 'assets', 'cartes', cy + '.json'), 'utf8'));
    Object.keys(carte.lieux).forEach((l) => { if (norm(l).length > 3 && !LIEUX_VAGUES.test(norm(l))) ajouter(l, ''); });
  } catch (e) { /* pas de carte : les listes seules */ }
  return vus;
}
// Un nom de pays n'est pas une localité : « Niger » n'est pas l'État du Niger,
// « Guinée-Bissau » ne situe rien à Bissau (contrôle des 54 cartes, 27/12/2026).
const NOMS_PAYS = /\b(guinea bissau|guinee bissau|guine bissau|sierra leone|burkina faso|cote d ivoire|sud soudan|south sudan|soudan du sud)\b/gi;
const PAS_UN_LIEU = /^(niger|mocambique|mozambique|mali|tchad|chad|soudan|sudan|benin|togo|ghana|senegal|guinee|guinea|cameroun|cameroon|gabon|congo|angola|kenya|uganda|ouganda|somalie|somalia|ethiopie|ethiopia|libye|libya|egypte|egypt|algerie|algeria|maroc|morocco|rwanda|burundi|zambie|zambia|namibie|namibia|malawi|djibouti)$/;
// Nom propre seulement (initiale majuscule) : « mango » n'est pas Mango. Le
// plus long d'abord : « Nord-Kivu » ne compte pas aussi pour « Kivu ».
function lieuxCites(texte, connus) {
  let mots = String(texte || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, ' ').replace(NOMS_PAYS, '#');
  const trouves = new Map();
  [...connus].sort((a, b) => b[0].length - a[0].length).forEach(([cle, l]) => {
    const re = new RegExp('(^| )(' + cle.replace(/ /g, '[ ]') + ')(?= |$)', 'gi');
    mots = mots.replace(re, (tout, avant, m) => {
      if (!/^[A-Z]/.test(m)) return tout;
      trouves.set(l.nom, l);
      return avant + '#';
    });
  });
  return [...trouves.values()];
}
// Type d'évènement, lu sur le titre (le premier qui correspond).
const TYPES_EVENEMENT = [
  ['Enlèvements', /\b(enlev\w*|otages?|kidnapp\w*|rapts?)\b/],
  ['Manifestations et émeutes', /\b(manifest\w*|emeutes?|heurts|protest\w*|couvre-feu)\b/],
  ['Criminalité violente', /\b(braqu\w*|vol a main armee|cambriol\w*|coupeurs? de route|bandits?)\b/],
  ['Attaques et combats', /\b(attaqu\w*|assauts?|embuscade|raid|fusillade|explosion|bombe|frappes?|drones?|combats?|affrontements?)\b/],
];
function typeEvenement(t, cy) {
  if (estTerroriste(t, cy)) return 'Terrorisme';
  const x = TYPES_EVENEMENT.find(([, re]) => re.test(t));
  return x ? x[0] : 'Autres violences';
}
// Accidents et sinistres susceptibles de toucher la sûreté (28/12/2026) :
// comptés à part, hors du calcul du niveau.
const TYPES_ACCIDENT = [
  ['Accidents de la route', /\b(accidents? (de (la )?(route|circulation)|mortel|routier)|collision|carambolage|sortie de route)\b|\baccident\b.*\b(car|bus|camion|moto|vehicule|minibus|route|axe)\b/],
  ['Incendies et explosions accidentelles', /\b(incendies?|part en fumee|ravage par les flammes|explosion (d'une|de la|d'un) (citerne|bouteille|depot|gaz|camion))\b/],
  ['Inondations et intempéries', /\b(inondations?|inonde\w*|crues?|pluies diluviennes|cyclone|glissement de terrain|tempete)\b/],
  ['Effondrements et naufrages', /\b(effondrement|s'effondre|naufrage|chavire\w*|eboulement)\b/],
  ['Épidémies', /\b(epidemie|cholera|ebola|mpox|dengue|flambee de)\b/],
];
// Ni prévention, ni procès, ni souvenir, ni bilan annuel.
const PAS_UN_ACCIDENT_RE = /\b(prevention|sensibilisation|assurance|proces|tribunal|condamn\w*|commemor\w*|anniversaire|hommage|il y a \d+ (ans|mois)|bilan (annuel|de l'annee)|statistiques?|formation|exercice|simulation|lutte contre|campagne|numeros d'urgence|exigences sanitaires|declaration sanitaire|fausses alertes|gestion des risques|voici|face (a|au|aux)|expert|portrait|en premiere ligne)\b/;
function typeAccident(t) {
  if (PAS_UN_ACCIDENT_RE.test(t)) return null;
  const x = TYPES_ACCIDENT.find(([, re]) => re.test(t));
  return x ? x[0] : null;
}
function accidentsPays(faits, cy, depuis, maintenant, paysDe) {
  const retenus = faits.filter((f) => f.publieMs >= depuis && f.publieMs <= maintenant + 3600000 && f.source && titreFrDe(f)
    && f.cat !== 'sport' && f.cat !== 'culture' && typeAccident(norm(titreFrDe(f)))
    && !dAilleurs(titreFrDe(f), cy) && paysDe(f, cy) === cy);
  // Les suites d'un même sinistre (bilan, secours, réactions) citent la même
  // localité dans les jours qui suivent : un seul fait.
  const connus = lieuxConnus(cy);
  const vus = [];
  const out = {};
  for (const g of grouper(retenus).sort((a, b) => a[0].publieMs - b[0].publieMs)) {
    const type = typeAccident(norm(titreFrDe(g[0])));
    const lieux = g.flatMap((f) => lieuxCites([f.titreFr, f.titre].join(' · '), connus)).map((l) => l.nom);
    const fin = g[g.length - 1].publieMs;
    const lu = g.find((f) => titreFrDe(f)) || g[0];
    const suite = vus.find((v) => v.type === type && g[0].publieMs - v.fin <= JOURS_MEME_FAIT * 86400000 && lieux.some((l) => v.lieux.includes(l)));
    if (suite) { suite.fin = Math.max(suite.fin, fin); suite.lieux.push(...lieux); continue; }
    vus.push({ type, lieux, fin, lu, recoupe: verifie(g) });
  }
  // Zones accidentogènes (localités écrites) et les derniers accidents.
  const zones = new Map();
  for (const v of vus.filter((x) => x.type !== 'Épidémies')) {
    for (const nom of [...new Set(v.lieux)]) {
      const z = zones.get(nom) || [nom, 0, []];
      z[1]++; z[2].push([v.fin, jjmmaaaa(v.fin), titreFrDe(v.lu), v.lu.source, v.lu.url || null]);
      zones.set(nom, z);
    }
  }
  for (const v of vus) {
    out[v.type] = out[v.type] || [0, 0, 0];
    const age = maintenant - v.fin;
    if (age <= 30 * 86400000) out[v.type][0]++;
    else if (age <= 60 * 86400000) out[v.type][2]++;
    out[v.type][1]++;
  }
  return {
    stats: out,
    zones: [...zones.values()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([nom, n, l]) => [nom, n, l.sort((a, b) => b[0] - a[0]).slice(0, 5).map((f) => f.slice(1))]),
    derniers: vus.sort((a, b) => b.fin - a.fin).slice(0, DERNIERS_MAX).map((v) => ({
      date: jjmmaaaa(v.fin), type: v.type, niveau: 'mod', titre: titreFrDe(v.lu),
      extrait: extraitPresse(v.lu.resumeFr || (v.lu.langue === 'fr' ? v.lu.resume : '') || ''),
      lieu: [...new Set(v.lieux)].slice(0, 2).join(', '), recoupe: v.recoupe, src: v.lu.source, url: v.lu.url || null })),
  };
}

const EVENEMENTS_JOURS = 90;
const DERNIERS_MAX = 10;

// Évènements de sûreté d'un pays sur 90 jours : comptes par type (30 et 90
// jours), localités citées (pour la carte) et les 10 derniers. Rien n'est
// situé sans un lieu écrit dans le titre ou le chapô.
function recenser(faitsParPays, pays, { maintenant = Date.now(), paysDe = moteurPays() } = {}) {
  const depuis = maintenant - EVENEMENTS_JOURS * 86400000;
  const out = {};
  for (const cy of pays) {
    const connus = lieuxConnus(cy);
    const faits = (faitsParPays[cy] || []).filter((f) => f.publieMs >= depuis && f.publieMs <= maintenant + 3600000 && evenementSurete(f, cy, paysDe));
    const accidents = accidentsPays(faitsParPays[cy] || [], cy, depuis, maintenant, paysDe);
    if (!faits.length && !Object.keys(accidents.stats).length) continue;
    const stats = {};
    const lieux = new Map();
    let courants = 0, precedents = 0;
    const volume = (de, a) => (faitsParPays[cy] || []).filter((f) => maintenant - f.publieMs > de * 86400000 && maintenant - f.publieMs <= a * 86400000).length;
    const liste = grouper(faits).map((g) => {
      const lu = g.find((f) => titreFrDe(f)) || g[0];
      const titreLu = titreFrDe(lu) || lu.titre;
      const type = typeEvenement(norm(titreLu), cy);
      const ms = g[g.length - 1].publieMs;
      let l = g.flatMap((f) => lieuxCites([f.titreFr, f.titre].join(' · '), connus));
      if (!l.length) l = g.flatMap((f) => lieuxCites(f.resume, connus));
      const noms = [...new Set(l.map((x) => x.nom))];
      const recent = maintenant - ms <= 30 * 86400000;
      stats[type] = stats[type] || [0, 0, 0]; // 30 j, 90 j, 30 j précédents
      const age = maintenant - ms;
      if (age > 30 * 86400000 && age <= 60 * 86400000) { precedents++; stats[type][2]++; }
      else if (age <= 30 * 86400000) courants++;
      if (recent) stats[type][0]++;
      stats[type][1]++;
      for (const nom of noms) {
        const z = lieux.get(nom) || [nom, 0, 0, []];
        z[3].push([ms, jjmmaaaa(ms), titreLu, lu.source, lu.url || null]);
        z[1]++; if (type === 'Terrorisme') z[2]++;
        lieux.set(nom, z);
      }
      const niveau = ['crit', 'high', 'mod'].find((n) => g.some((f) => f.niveau === n)) || 'mod';
      // Extrait court du média (règle presse), en français seulement.
      const extrait = extraitPresse(lu.resumeFr || (lu.langue === 'fr' ? lu.resume : '') || '');
      return { ms, date: jjmmaaaa(ms), type, niveau, titre: titreLu, extrait, lieu: noms.slice(0, 2).join(', '), recoupe: verifie(g), src: lu.source, url: lu.url || null };
    });
    out[cy] = {
      stats,
      accidents: accidents.stats,
      zonesAccidents: accidents.zones,
      derniersAccidents: accidents.derniers,
      // [évènements 30 j, 30 j précédents, articles collectés 30 j, précédents]
      tendance: [courants, precedents, volume(0, 30), volume(30, 60)],
      lieux: [...lieux.values()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([nom, n, t, faits]) => [nom, n, t, faits.sort((a, b) => b[0] - a[0]).slice(0, 5).map((f) => f.slice(1))]),
      derniers: liste.sort((a, b) => b.ms - a.ms || a.titre.localeCompare(b.titre)).slice(0, DERNIERS_MAX).map(({ ms, ...e }) => e),
    };
  }
  return out;
}

// Morts rapportés par un titre (0 si aucun).
function bilan(t) {
  const m = /(\d+)\s+(?:[a-z']+\s+){0,2}(?:morts?|tue[es]*|victimes)\b|\b(?:tue[es]*|tuent|massacre\w*)\s+(?:au moins\s+)?(\d+)/.exec(t);
  return m ? Number(m[1] || m[2]) : (MORTS_RE.test(t) ? 1 : 0);
}
function mesurerActualite(faitsParPays, pays, { maintenant = Date.now(), paysDe = moteurPays() } = {}) {
  const depuis = maintenant - ACTUALITE_JOURS * 86400000;
  const out = {};
  for (const cy of pays) {
    const grappes = grouper((faitsParPays[cy] || [])
      .filter((f) => f.publieMs >= depuis && f.publieMs <= maintenant + 3600000 && retenable(f, cy, paysDe)));
    const jours = {};
    let confirmes = 0;
    for (const g of grappes) {
      const ok = verifie(g);
      if (ok) confirmes++;
      const morts = Math.max(...g.map((f) => bilan(norm(titreFrDe(f) || f.titre))));
      const poids = (ok ? 1 : 0.3) * (morts >= 10 ? 3 : morts >= 1 ? 1.5 : 1);
      const j = Math.max(0, Math.floor((maintenant - g[g.length - 1].publieMs) / 86400000));
      jours[j] = (jours[j] || 0) + poids;
    }
    // Plafond par jour : un même événement mal replié ne gonfle pas la note.
    const score = Object.entries(jours).reduce((s, [j, p]) => s + Math.min(p, 4) * Math.pow(0.5, j / 15), 0);
    const terro = grappes.filter((g) => maintenant - g[g.length - 1].publieMs <= TERRO_JOURS * 86400000
      && g.some((f) => estTerroriste(norm(titreFrDe(f) || f.titre), cy)));
    out[cy] = { score: Math.round(score * 10) / 10, evenements: grappes.length, confirmes,
      terroristes: terro.length, terroristesConfirmes: terro.filter(verifie).length };
  }
  return out;
}

function lireCumuls(racine) {
  const tout = {};
  for (const nom of fs.readdirSync(racine).filter((n) => /^faits-\d{4}-\d{2}\.json$/.test(n)).sort()) {
    const c = JSON.parse(fs.readFileSync(path.join(racine, nom), 'utf8'));
    for (const [cy, l] of Object.entries(c.pays || {})) (tout[cy] = tout[cy] || []).push(...l);
  }
  return tout;
}

module.exports = { construire, signaler, mesurerActualite, recenser, lireCumuls, lieuxConnus, lieuxCites, retenable, memeFait };

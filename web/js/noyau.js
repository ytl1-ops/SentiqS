// ═══════════════════════════════════════════════════════════════════════════
//  SentiqS — NOYAU LOGIQUE
//
//  Les fonctions de decision du produit : normalisation, correspondance sur
//  le mot entier, mots significatifs, seuils de niveau d'alerte, fraicheur de
//  la donnee verifiee. Elles vivaient dans les 20 000 lignes inline de
//  web/SentiqS_Web.html, d'ou les tests devaient les extraire au vol avec le
//  module vm et des marqueurs de texte — un montage qui cassait des qu'un
//  commentaire bougeait.
//
//  Sorties telles quelles, sans une ligne reecrite : ce fichier est le code
//  de production, pas une copie. La page le charge avant son script inline ;
//  les tests font simplement require('../../web/js/noyau.js').
//
//  N'ajouter ici que de la logique PURE — rien qui touche au DOM, au reseau
//  ou au stockage. C'est ce qui rend ce noyau testable des deux cotes.
// ═══════════════════════════════════════════════════════════════════════════
// Safari avant 16 (iPhone anciens) : sans ceci, la collecte échouait en silence.
if (typeof AbortSignal !== 'undefined' && !AbortSignal.timeout) AbortSignal.timeout = function (ms) { var c = new AbortController(); setTimeout(function () { c.abort(); }, ms); return c.signal; };
(function (global) {
  'use strict';

// Plafond du nombre de signaux temps reel retenus par pays. Vit ici parce que
// borneRougeVerifie() en depend : le laisser dans la page ferait diverger la valeur
// vue par les tests de celle vue en production.
const MAX_LIVE_EVENTS_PAR_PAYS = 5;

// ── Normalisation des accents ───────────────────────────────────
function normaliserAccents(t) {
  return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// ── Correspondance sur le mot entier ────────────────────────────
const TERMES_AMBIGUS_MASQUES = {
  soudan:  ['soudan du sud', 'sud-soudan', 'sud soudan'],
  guinée:  ['nouvelle-guinée', 'nouvelle-guinee', 'nouvelle guinée', 'nouvelle guinee', 'guinée-bissau', 'guinée équatoriale', 'bissau-guinéen', 'bissau-guinéenne'],
  guinee:  ['nouvelle-guinée', 'nouvelle-guinee', 'nouvelle guinée', 'nouvelle guinee', 'guinee-bissau', 'guinee equatoriale', 'bissau-guineen', 'bissau-guineenne'],
  guinéen: ['bissau-guinéen', 'bissau-guinéenne'],
  guineen: ['bissau-guineen', 'bissau-guineenne'],
  // Memes pieges dans les autres langues de la presse africaine. Sans ces
  // entrees, « Sudan » et « Guinea » ne pouvaient pas entrer dans
  // PAYS_DETECT : un article sur le Soudan du Sud aurait fait gagner des
  // points au Soudan, exactement comme en francais.
  sudan:   ['south sudan', 'sudão do sul', 'sudao do sul'],
  sudão:   ['sudão do sul'],
  // « guinea ecuatorial » : ordre des mots espagnol. Sans ce masque, les
  // articles de Diario Rombe et d'Ahora EG (07/09/2026) etaient rattaches a
  // la Guinee (GN) — le seul pays hispanophone suivi perdait sa propre presse.
  guinea:  ['guinea-bissau', 'guinea bissau', 'equatorial guinea', 'guinea ecuatorial', 'guinea equatorial', 'papua new guinea'],
  guiné:   ['guiné-bissau', 'guiné equatorial'],
  guine:   ['guine-bissau', 'guine equatorial'],
  // « Niger Delta » et « Niger State » sont au NIGERIA, et le fleuve Niger
  // traverse cinq pays. Sans masquage, chaque article du delta nigerian
  // faisait gagner des points au Niger — le piege existait deja en francais.
  niger:   ['niger delta', 'niger state', 'niger river', 'delta du niger', 'fleuve niger', 'etat du niger', 'état du niger'],
  // « Maurice Kamto » est un opposant camerounais. Mesure de la collecte
  // n° 851 (07/09/2026) : un article d'AllAfrica Cameroun sur sa candidature
  // etait rattache a l'ile Maurice, classe eleve, et faisait passer l'ile de
  // jaune a orange. Un prenom n'est pas un pays.
  maurice: ['maurice kamto'],
  // « Benin City » (Etat d'Edo, Nigeria) et l'ancien royaume du Benin :
  // audit du 15/11/2026, faits nigerians rattaches au Benin dans la
  // Presentation 1 de novembre (« Oba of Benin », « TCN Benin 330kV »).
  benin:   ['benin city', 'benin-city', 'oba of benin', 'benin kingdom', 'kingdom of benin', 'university of benin', 'benin-ore', 'benin-lagos', 'lagos-benin', 'benin-auchi'],
};
function masquerTermesComposes(texte, terme) {
  const masques = TERMES_AMBIGUS_MASQUES[terme];
  if (!masques) return texte;
  let t = texte;
  for (const m of masques) t = t.split(m).join(' '.repeat(m.length));
  return t;
}
// Mot entier, sans expression régulière par terme (18/12/2026). Une
// expression Unicode (\p{L}) coûte environ 2 ms à compiler, et classify()
// touche plus d'un millier de termes : la première lecture d'un texte un peu
// long figeait la page plusieurs secondes sur téléphone (Veille active
// « bloquée »). On cherche le terme, puis on regarde les deux caractères qui
// l'entourent avec UNE expression compilée une seule fois. Même règle
// qu'avant : la casse est ignorée, et une lettre ou un chiffre collé au
// terme l'empêche de compter.
const _LETTRE_OU_CHIFFRE = /^[\p{L}\p{N}]$/u;
function _carAvant(s, i) {
  if (i <= 0) return '';
  const c = s.charCodeAt(i - 1);
  if (c >= 0xDC00 && c <= 0xDFFF && i >= 2) return s.slice(i - 2, i);
  return s[i - 1];
}
function _carApres(s, i) {
  if (i >= s.length) return '';
  const cp = s.codePointAt(i);
  return String.fromCodePoint(cp);
}
let _dernierTexte = '', _dernierBas = '';
function matchMot(texte, terme) {
  // classify() pose plus de mille termes au même texte : une seule mise en minuscules.
  const brut = String(masquerTermesComposes(String(texte == null ? '' : texte), terme));
  if (brut !== _dernierTexte) { _dernierTexte = brut; _dernierBas = brut.toLowerCase(); }
  const t = _dernierBas;
  const m = String(terme == null ? '' : terme).toLowerCase();
  if (!m) return true;
  let i = t.indexOf(m);
  while (i !== -1) {
    const av = _carAvant(t, i), ap = _carApres(t, i + m.length);
    if ((!av || !_LETTRE_OU_CHIFFRE.test(av)) && (!ap || !_LETTRE_OU_CHIFFRE.test(ap))) return true;
    i = t.indexOf(m, i + 1);
  }
  return false;
}

// Mémoire des calculs par titre (18/12/2026). Le repli des doublons d'un
// document compare les titres deux à deux : 1 400 actus récentes, et chaque
// paire refaisait le découpage des deux titres (minuscules, accents, mots,
// racines, nombres). Mesure sur le cache du jour : 27 s de page figée à
// chaque mise à jour des compteurs — les « plantages » vus par YORO. Les
// résultats ne dépendent que du titre : on les garde, sans jamais les
// modifier (les appelants ne font que les lire).
const MEMO_TITRE_MAX = 50000;
function _memoTitre(cache, titre, calcul) {
  const k = titre == null ? '' : String(titre);
  let v = cache.get(k);
  if (v === undefined) {
    if (cache.size >= MEMO_TITRE_MAX) cache.clear();
    v = calcul(k);
    cache.set(k, v);
  }
  return v;
}
const _cache_motsSignificatifs = new Map();
const _cache_titreNormalise = new Map();
const _cache_nombresDuTitre = new Map();
const _cache_famillesEvenement = new Map();
const _cache_racinesSignificatives = new Map();
const _cache_expressionsCitees = new Map();
const _cache_montantsDuTitre = new Map();

// ── Mots significatifs et doublons ──────────────────────────────
const MOTS_VIDES_DEDUP = new Set([
  'gouvernement','securite','personnes','situation','selon','apres','avant','contre','entre',
  'premier','premiere','nouveau','nouvelle','autorites','president','ministre','ministere',
  'national','nationale','pays','region','regionale','ville','habitants','population',
  'declare','declaration','annonce','affirme','estime','indique','precise','ajoute',
  'plusieurs','certains','autres','cette','cettes','leurs','notamment','egalement','encore',
  'aujourd','hier','demain','matin','soir','journee','semaine','mois','annee',
  'millions','milliards','pourcent','environ','preoccupante','important','importante',
  'government','security','people','situation','according','after','before','against',
  'president','minister','national','country','region','city','several'
, 'depuis']);

// motsSignificatifs(titre) : tokens porteurs de sens d'un titre — accents
// neutralises, mots vides retires, longueur > 4. Isolee et exportee pour
// etre testable hors navigateur (voir scripts/test/dedup.test.js).
function motsSignificatifs(titre) { return _memoTitre(_cache_motsSignificatifs, titre, _motsSignificatifs); }
function _motsSignificatifs(titre) {
  return (titre || '')
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(m => m.length > 4 && !MOTS_VIDES_DEDUP.has(m));
}

// Seuils : 4 mots significatifs communs ET au moins 40% du titre le plus
// court. Le ratio evite qu'un titre tres long ne recoupe n'importe quoi par
// accumulation, le plancher evite les fusions sur trois mots de vocabulaire
// courant. L'appariement se fait sur le MOT ENTIER (Set.has), plus par
// sous-chaine : "region" ne correspond plus a "regionale", ni "attaque" a
// "contre-attaquer".
const DEDUP_MIN_COMMUNS = 4;
const DEDUP_MIN_RATIO   = 0.4;

function titreNormalise(titre) { return _memoTitre(_cache_titreNormalise, titre, _titreNormalise); }
function _titreNormalise(titre) {
  return (titre || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

// ── Pont entre langues pour le dedoublonnage ────────────────────
// Le meme evenement arrive en francais, en anglais et en portugais, et les
// titres ne partagent alors AUCUN mot : « 25 tuees dans un accident de bus »,
// « Bus crash kills 25 », « Acidente de autocarro faz 25 mortos ». Mesure du
// 06/09/2026 sur le cache publie : l'accident de Fogo (Cap-Vert) y figurait
// CINQ fois, dont trois au niveau eleve, et aucune paire n'etait reconnue.
//
// Le pont n'est pas une traduction. Deux titres sont rapproches s'ils
// portent le MEME NOMBRE (un bilan : 25 morts, 18 blesses — jamais une annee)
// ET un mot de la MEME FAMILLE d'evenement, les familles etant de courtes
// listes de synonymes en trois langues. Le nombre seul serait trop faible
// (« 25 » est partout), la famille seule aussi (deux accidents differents le
// meme jour) ; les deux ensemble, dans le meme pays et la meme fenetre, ne
// designent qu'un fait. Un article sans nombre — les funerailles des
// victimes, par exemple — n'est jamais rapproche : c'est un autre article.
const FAMILLES_EVENEMENT = [
  ['mort', 'morts', 'morte', 'mortes', 'tue', 'tues', 'tuee', 'tuees', 'deces', 'decede', 'decedes',
   'killed', 'kills', 'kill', 'dead', 'death', 'deaths', 'die', 'dies', 'died',
   'mortos', 'mortas', 'morreu', 'morreram', 'muertos', 'muertas', 'fallecidos', 'fallecidas'],
  ['blesse', 'blesses', 'blessee', 'blessees', 'injured', 'injures', 'wounded', 'feridos', 'feridas', 'heridos', 'heridas'],
  ['bus', 'autocar', 'autobus', 'autocarro', 'minibus', 'onibus'],
  ['accident', 'accidents', 'crash', 'crashes', 'acidente', 'acidentes', 'accidente', 'accidentes', 'collision', 'carambolage'],
  ['attaque', 'attaques', 'attack', 'attacks', 'attacked', 'ataque', 'ataques', 'attentat', 'atentado', 'assault'],
  ['enlevement', 'enlevements', 'enleves', 'enlevees', 'kidnap', 'kidnapped', 'kidnapping', 'abduction', 'abducted',
   'rapto', 'raptados', 'raptadas', 'sequestro', 'secuestro', 'secuestrados'],
  ['putsch', 'coup', 'golpe'],
  ['inondation', 'inondations', 'flood', 'floods', 'flooding', 'inundacao', 'inundacoes', 'cheias', 'inundacion', 'inundaciones'],
  ['explosion', 'explosions', 'explosao', 'explosoes', 'blast', 'bombe', 'bombes', 'bomb', 'bombing', 'bomba'],
  ['incendie', 'incendies', 'fire', 'blaze', 'incendio', 'incendios'],
  ['naufrage', 'naufrages', 'shipwreck', 'capsized', 'capsize', 'naufragio', 'naufragios', 'pirogue', 'chavire'],
  ['manifestation', 'manifestations', 'manifestants', 'protest', 'protests', 'protesters', 'manifestacao', 'manifestacoes', 'protesta', 'protestas'],
];
const ANNEE_MIN = 1900;
const ANNEE_MAX = 2100;

// Les nombres d'un titre, hors annees : « 25 morts », « 18 blesses ». Les
// annees sont ecartees parce qu'elles ne designent pas un bilan, et « 2021 »
// rapprocherait n'importe quel anniversaire de n'importe quel autre.
function nombresDuTitre(titre) { return _memoTitre(_cache_nombresDuTitre, titre, _nombresDuTitre); }
function _nombresDuTitre(titre) {
  const out = new Set();
  for (const m of String(titre || '').match(/\d+/g) || []) {
    const n = Number(m);
    if (n >= 2 && !(n >= ANNEE_MIN && n <= ANNEE_MAX)) out.add(n);
  }
  return out;
}

function famillesEvenement(titre) { return _memoTitre(_cache_famillesEvenement, titre, _famillesEvenement); }
function _famillesEvenement(titre) {
  const mots = new Set(titreNormalise(titre).split(' '));
  const out = new Set();
  FAMILLES_EVENEMENT.forEach((famille, i) => { if (famille.some(m => mots.has(m))) out.add(i); });
  return out;
}

function memeEvenementEntreLangues(a, b) {
  const nA = nombresDuTitre(a.title);
  if (!nA.size) return false;
  const nB = nombresDuTitre(b.title);
  if (![...nA].some(n => nB.has(n))) return false;
  const fA = famillesEvenement(a.title);
  if (!fA.size) return false;
  const fB = famillesEvenement(b.title);
  return [...fA].some(f => fB.has(f));
}

function articlesSontDoublons(a, b) {
  // Deux titres strictement identiques sont un doublon, quel que soit leur
  // nombre de mots : « Putin toasts HH victory » (trois mots significatifs)
  // passait sous le plancher de quatre mots et restait en double.
  const na = titreNormalise(a.title);
  if (na && na === titreNormalise(b.title)) return true;
  const motsA = motsSignificatifs(a.title);
  const motsB = motsSignificatifs(b.title);
  if (motsA.length >= DEDUP_MIN_COMMUNS && motsB.length >= DEDUP_MIN_COMMUNS) {
    const setB = new Set(motsB);
    const communs = new Set(motsA.filter(m => setB.has(m))).size;
    if (communs >= DEDUP_MIN_COMMUNS && communs / Math.min(motsA.length, motsB.length) >= DEDUP_MIN_RATIO) return true;
  }
  if (memeFaitParRacines(a, b)) return true;
  // Même montant et même lieu (21/12/2026, captures de YORO) : « Homme
  // mozambicain arrêté avec R3m de "fausses chaussures" à Mpumalanga » (IOL)
  // et « La police saisit de fausses baskets suspectées d'une valeur de R3m à
  // Mpumalanga » (The Citizen) restaient deux cartes.
  if (memeMontantMemeLieu(a, b)) return true;
  // Meme langue, pas assez de mots communs — ou langues differentes, aucun
  // mot commun : le pont par nombre et famille d'evenement tranche.
  return memeEvenementEntreLangues(a, b);
}
// Un montant écrit comme un montant (R3m, $5m, 2,5 milliards, 300 millions
// FCFA, 10 kg) : jamais une année ni un simple nombre.
const MONTANT_RE = /(?:^|[^a-z0-9])((?:r|n|\$|usd|ksh|ghs|zar|cfa|fcfa|€|£)\s?\d+(?:[.,]\d+)?\s?(?:m|bn|k|million|millions|milliards?|billion)?|\d+(?:[.,]\d+)?\s?(?:m|bn|millions?|milliards?|billions?|tonnes?|kg|kilos?)(?:\s+(?:de\s+)?(?:fcfa|cfa|rands?|nairas?|dollars?|euros?|cedis?|shillings?|usd|zar))?)(?=$|[^a-z0-9])/g;
function montantsDuTitre(titre) { return _memoTitre(_cache_montantsDuTitre, titre, _montantsDuTitre); }
function _montantsDuTitre(titre) {
  const t = String(titre || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const out = new Set();
  for (const m of t.matchAll(MONTANT_RE)) {
    const v = m[1].replace(/\s+/g, '').replace(',', '.').replace(/^(?:usd|\$)/, '$').replace(/^(?:zar)/, 'r');
    if (/\d/.test(v) && !/^\d+$/.test(v)) out.add(v.replace(/(millions?|million)$/, 'm').replace(/(milliards?|billions?|billion)$/, 'bn'));
  }
  return out;
}
function memeMontantMemeLieu(a, b) {
  const mA = montantsDuTitre(a.title);
  if (!mA.size) return false;
  const mB = montantsDuTitre(b.title);
  if (![...mA].some((m) => mB.has(m))) return false;
  const setB = new Set(motsSignificatifs(b.title));
  const communs = [...new Set(motsSignificatifs(a.title))].filter((m) => setB.has(m) && !/^\d+$/.test(m));
  return communs.length >= 2 || communs.some((m) => m.length >= 8);
}

// ── Republication par la même source (21/12/2026) ─────────────────
// « Concert Tiakola à Abidjan : comment l'un des concerts les plus attendus
// à viré au fiasco » et « Tiakola à Abidjan : comment l'un des concerts les
// plus attendus a viré au fiasco » : le même média, deux adresses, deux
// cartes. La règle du 26/11/2026 tient : une source qui REFORMULE son titre
// garde ses deux articles (« contre » / « visant un convoi » peuvent être
// deux attaques). Seule la republication au mot près se replie : un titre
// normalisé (accents, ponctuation) contenu tel quel dans l'autre, à trois
// mots près, ou les deux qui ne diffèrent que d'une coquille.
function _distanceBornee(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prec = Array.from({ length: b.length + 1 }, (_, k) => k);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let minLigne = i;
    for (let k = 1; k <= b.length; k++) {
      cur[k] = Math.min(prec[k] + 1, cur[k - 1] + 1, prec[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1));
      if (cur[k] < minLigne) minLigne = cur[k];
    }
    if (minLigne > max) return max + 1;
    prec = cur;
  }
  return prec[b.length];
}
// « deux véhicules » / « 2 véhicules » : le même titre (Linfodrome, 20/12/2026).
const CHIFFRES_EN_LETTRES = { deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, two: 2, three: 3, four: 4, five: 5, seven: 7, eight: 8, nine: 9, ten: 10 };
function _chiffres(t) { return t.replace(/\b(deux|trois|quatre|cinq|six|sept|huit|neuf|dix|two|three|four|five|seven|eight|nine|ten)\b/g, (m) => String(CHIFFRES_EN_LETTRES[m])); }
function republicationMemeSource(a, b) {
  const tA = _chiffres(titreNormalise(a && a.title)), tB = _chiffres(titreNormalise(b && b.title));
  if (!tA || !tB) return false;
  if (tA === tB) return true;
  const [court, long] = tA.length <= tB.length ? [tA, tB] : [tB, tA];
  const nCourt = court.split(' ').length, nLong = long.split(' ').length;
  if (nCourt >= 6 && nLong - nCourt <= 3 && (' ' + long + ' ').indexOf(' ' + court + ' ') !== -1) return true;
  return nCourt >= 6 && _distanceBornee(court, long, 2) <= 2;
}

// ── Traduction inachevée (21/12/2026) ─────────────────────────────
// « Kono Drug Abuse Crisis: Les victimes de Kush prennent dans les rues Amid
// Rehab Centre Fermeture », « Sierra Leone : Armoiries sur le plancher de la
// maison d'État Sparks Critique » (captures de YORO) : le traducteur a laissé
// des mots anglais. Règle de YORO : jamais d'actu dans une autre langue que
// celle de l'appli. Une traduction française qui garde des mots-outils ou des
// mots de titre anglais n'est pas une traduction : elle ne s'affiche pas.
const MOTS_ANGLAIS_RESIDUELS = new Set(['the', 'of', 'and', 'with', 'for', 'from', 'into', 'over', 'after', 'amid', 'against', 'between', 'says', 'said', 'sparks', 'slams', 'urges', 'warns', 'calls', 'takes', 'take', 'hits', 'set', 'sets', 'gets', 'its', 'their', 'his', 'her', 'who', 'what', 'why', 'how', 'will', 'would', 'should', 'could', 'has', 'have', 'been', 'being', 'was', 'were', 'are', 'is', 'this', 'that', 'these', 'those', 'crisis', 'drug', 'abuse', 'closure', 'victims', 'streets', 'criticism', 'floor', 'house', 'state', 'police', 'arrested', 'killed', 'shooting', 'news', 'update', 'week', 'year', 'new', 'first', 'last']);
const MOTS_FRANCAIS_HOMONYMES = new Set(['police', 'crisis', 'centre', 'rehab', 'news']);
// Créole seychellois : aucune traduction fiable, l'actu n'est pas gardée
// (règle de YORO : une seule langue à l'écran). Un mot qui ne trompe pas
// suffit ; les autres comptent à partir de deux.
function estCreole(t) {
  const s = String(t || '').toLowerCase();
  if (/\b(larepiblik|seselwa|gouvernman|lapolis|lasante|zournen)\b/.test(s)) return true;
  return new Set(s.match(/\b(sesel|prezidan|lafet|mesaz|bann|zot|ansanm|avek|pou|ganny|ek|zanfan|distrik)\b/g) || []).size >= 2;
}

function traductionInachevee(t, langue) {
  if (langue && langue !== 'fr') return false;
  const mots = String(t || '').replace(/[’']/g, ' ').split(/[^A-Za-zÀ-ÿ]+/).filter(Boolean);
  if (mots.length < 3) return false;
  let n = 0;
  for (const m of mots) {
    const b = m.toLowerCase();
    if (!MOTS_ANGLAIS_RESIDUELS.has(b)) continue;
    // « police » existe en français : il ne compte que s'il porte une majuscule
    // au milieu d'une suite de mots anglais.
    if (MOTS_FRANCAIS_HOMONYMES.has(b) && m[0] === m[0].toLowerCase()) continue;
    n++;
  }
  return n >= 2 || (n >= 1 && /\b(?:Amid|Sparks|Slams|Urges|Warns)\b/.test(t));
}

// ── Traduction infidèle (22/12/2026) ──────────────────────────────
// Skill « traduction-surete ». Mesure sur le cache du 22/12/2026 (5 966 actus,
// 12 417 traductions rangées) : le traducteur hors ligne invente ou perd des
// chiffres (« Round 21 (01–31 October) » → « (013131 octobre) », « R2 211 105
// million » → « 211 105 millions de roupies »), coupe un titre (« Rap’Adio au
// Soldaaru Mbed Show à Paris le 16 janvier 2027 » → « Rap »), insère des
// caractères d'une autre écriture (« ‘的Kayré ») ou boucle (« N422 milliards
// N422 milliards… »). Pour un outil de sûreté, un bilan faux est pire qu'une
// actu absente : une traduction infidèle ne s'affiche pas (règle d'une seule
// langue), et le job la refait au passage suivant.
// Contrôle déterministe, sans modèle : chiffres, écriture, boucle, coupure.
const NOMBRES_EN_LETTRES = {
  un: 1, une: 1, one: 1, deux: 2, two: 2, trois: 3, three: 3, quatre: 4, four: 4, cinq: 5, five: 5,
  six: 6, sept: 7, seven: 7, huit: 8, eight: 8, neuf: 9, nine: 9, dix: 10, ten: 10, onze: 11, eleven: 11,
  douze: 12, twelve: 12, dozen: 12, douzaine: 12, treize: 13, thirteen: 13, quatorze: 14, fourteen: 14,
  quinze: 15, fifteen: 15, quinzaine: 15, seize: 16, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19, vingt: 20, twenty: 20, vingtaine: 20, trente: 30, thirty: 30, trentaine: 30,
  quarante: 40, forty: 40, quarantaine: 40, cinquante: 50, fifty: 50, cinquantaine: 50, soixante: 60,
  sixty: 60, soixantaine: 60, seventy: 70, eighty: 80, ninety: 90, cent: 100, hundred: 100, centaine: 100,
  mille: 1000, thousand: 1000, millier: 1000, milliers: 1000,
  first: 1, premier: 1, premiere: 1, premiers: 1, premieres: 1, second: 2, deuxieme: 2, seconde: 2,
  third: 3, troisieme: 3, fourth: 4, quatrieme: 4, fifth: 5, cinquieme: 5, sixth: 6, sixieme: 6,
  seventh: 7, septieme: 7, eighth: 8, huitieme: 8, ninth: 9, neuvieme: 9, tenth: 10, dixieme: 10,
  onzieme: 11, douzieme: 12, treizieme: 13, quatorzieme: 14, quinzieme: 15, vingtieme: 20, centieme: 100,
  eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15, sixteenth: 16, seventeenth: 17,
  eighteenth: 18, nineteenth: 19, twentieth: 20, dixhuitieme: 18,
  noventa: 90, cem: 100, cien: 100, mil: 1000,
  twice: 2, double: 2, triple: 3, half: 0.5, moitie: 0.5,
  dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10,
  dos: 2, cuatro: 4, siete: 7, ocho: 8, nueve: 9, diez: 10,
};
const ROMAIN_RE = /\b([IVXLC]{1,6})(?:e|er|ème|eme|è|th|st|nd|rd)?\b/g;
function _romain(r) {
  const v = { I: 1, V: 5, X: 10, L: 50, C: 100 };
  let n = 0;
  for (let i = 0; i < r.length; i++) {
    const a = v[r[i]], b = v[r[i + 1]] || 0;
    n += a < b ? -a : a;
  }
  return n;
}
function _sansAccents(t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
// Les nombres d'un texte, normalisés : chiffres arabes-indiens ramenés aux
// chiffres latins, séparateurs de milliers ôtés, virgule décimale = point,
// zéros de tête ôtés. Rend un Set de chaînes, plus les nombres écrits en
// lettres et en chiffres romains (pour l'autre côté de la comparaison).
const EXPOSANTS = { '²': '2', '³': '3', '₂': '2', '₃': '3', '¹': '1' };
function _composes(s) {
  // « dix-huit » 18, « trente-deux » 32, « quatre-vingts » 80, « vingt-et-un » 21.
  return s.replace(/\b([a-z]+(?:-(?:et-)?[a-z]+)+)\b/g, (m) => {
    const parts = m.split('-').filter((x) => x !== 'et').map((x) => NOMBRES_EN_LETTRES[x.replace(/s$/, '')] !== undefined ? NOMBRES_EN_LETTRES[x.replace(/s$/, '')] : NOMBRES_EN_LETTRES[x]);
    if (parts.some((x) => x === undefined)) return m;
    let v = 0;
    parts.forEach((x, i) => { v = (i > 0 && x === 20 && parts[i - 1] === 4) ? v - 4 + 80 : v + x; });
    return ' ' + v + ' ';
  });
}
function _nombres(t) {
  let s = String(t || '')
    .replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (c) => String(c.charCodeAt(0) - 0x06f0))
    // Unités et formules : m², km2, m³, CO₂ ne sont pas des nombres du fait.
    .replace(/\b(k?m|cm|CO|NO|H)[²³₂₃23](?![0-9A-Za-z])/g, '$1')
    .replace(/[²³₂₃¹]/g, (c) => EXPOSANTS[c])
    // « 24 heures sur 24 », « 24/7 », « 24h/24 » : une tournure, pas un chiffre.
    .replace(/\b24\s*(?:h(?:eures)?\s*(?:sur|\/)\s*24|\/\s*7)\b/gi, ' ')
    // « 11.30 a.m. » = « 11 h 30 ».
    .replace(/\b(\d{1,2})[.:](\d{2})(?=\s*(?:a\.?m|p\.?m|h\b))/gi, '$1 $2');
  s = _composes(_sansAccents(s.toLowerCase()));
  // Séparateur de milliers : espace (fine ou non), virgule ou point suivis
  // d'exactement trois chiffres.
  for (let i = 0, av = ''; i < 8 && av !== s; i++) { av = s; s = s.replace(/(\d)[\u00a0\u202f ,.](\d{3})(?!\d)/g, '$1$2'); }
  s = s.replace(/(\d),(\d)/g, '$1.$2');
  const chiffres = new Set();
  (s.match(/\d+(?:\.\d+)?/g) || []).forEach((n) => { if (parseFloat(n)) chiffres.add(String(parseFloat(n))); });
  const lettres = new Set();
  s.split(/[^a-z]+/).forEach((m) => {
    if (NOMBRES_EN_LETTRES[m] !== undefined) lettres.add(String(NOMBRES_EN_LETTRES[m]));
  });
  let r;
  ROMAIN_RE.lastIndex = 0;
  while ((r = ROMAIN_RE.exec(String(t || '')))) {
    if (r[1].length >= 2 || r[0].length > 1) lettres.add(String(_romain(r[1])));
  }
  return { chiffres, lettres };
}
// Un nombre est « retrouvé » de l'autre côté s'il y figure en chiffres ou en
// lettres, multiplié par mille ou un million (« 500 ألف » → « 500 000 »,
// « 30 mil » → « 30 000 », « R108m » → « 108 millions »), ou converti d'une
// heure sur 24 h à 12 h (« 23 h » → « 11 pm »).
function _retrouve(n, autre) {
  const v = parseFloat(n);
  const tous = new Set([...autre.chiffres, ...autre.lettres]);
  if (tous.has(n)) return true;
  for (const x of autre.chiffres) {
    const w = parseFloat(x);
    if (!w) continue;
    if ([1e3, 1e6, 1e9].some((k) => Math.abs(v - w * k) < 1e-6 || Math.abs(w - v * k) < 1e-6)) return true;
    if (Number.isInteger(v) && Number.isInteger(w) && v <= 24 && w <= 24 && Math.abs(v - w) === 12) return true;
  }
  return false;
}
const AUTRES_ECRITURES_RE = /[\u0400-\u04ff\u0590-\u05ff\u0600-\u06ff\u0900-\u097f\u0e00-\u0e7f\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g;
// traductionInfidele(source, traduction, opts) → '' si rien à redire, sinon
// la raison : 'chiffres', 'ecriture', 'boucle' ou 'coupee'.
// opts.titre : le texte d'origine est entier (titre) ; pour un chapô, le texte
// envoyé a pu être borné, on ne reproche donc que les chiffres AJOUTÉS.
function traductionInfidele(source, traduction, opts) {
  const o = opts || {};
  const src = String(source || ''), dst = String(traduction || '');
  if (!src || !dst) return '';
  // Écriture : un caractère chinois, cyrillique, arabe… absent de l'original.
  const etr = dst.match(AUTRES_ECRITURES_RE);
  if (etr && etr.some((c) => src.indexOf(c) === -1)) return 'ecriture';
  // Boucle : le même groupe de trois mots trois fois, ou le même mot quatre
  // fois de suite.
  const mots = _sansAccents(dst.toLowerCase()).split(/[^a-z0-9]+/).filter(Boolean);
  const vus = new Map();
  const motsSrc = _sansAccents(src.toLowerCase()).split(/[^a-z0-9]+/).filter(Boolean);
  const repeteDeja = (() => { const v = new Map(); for (let i = 0; i + 3 < motsSrc.length; i++) { const k = motsSrc.slice(i, i + 4).join(' '); v.set(k, (v.get(k) || 0) + 1); if (v.get(k) >= 2) return true; } return false; })();
  for (let i = 0; !repeteDeja && i + 3 < mots.length; i++) {
    const k = mots.slice(i, i + 4).join(' ');
    vus.set(k, (vus.get(k) || 0) + 1);
    if (vus.get(k) >= 3) return 'boucle';
  }
  for (let i = 0; i + 3 < mots.length; i++) {
    if (mots[i] === mots[i + 1] && mots[i] === mots[i + 2] && mots[i] === mots[i + 3]) return 'boucle';
  }
  // Chiffres, pour un original en écriture latine seulement : en arabe, les
  // nombres s'écrivent souvent en lettres (« أربعة آلاف ») et l'on ne sait
  // pas encore les lire.
  if (/[\u0600-\u06ff]/.test(src)) return '';
  const nS = _nombres(src), nD = _nombres(dst);
  for (const n of nD.chiffres) if (!_retrouve(n, nS)) return 'chiffres';
  if (o.titre) for (const n of nS.chiffres) if (!_retrouve(n, nD)) return 'chiffres';
  // Coupure : un titre de 40 signes ou plus rendu en moins du tiers.
  if (o.titre && src.length >= 40 && dst.length < src.length * 0.34) return 'coupee';
  // Casse : titre anglais « Gunmen Kidnap Woman, Son… » rendu mot à mot en
  // « Gunmen Enlèvement Femme, Fils… » (cache du 22/12/2026, 18 cas sur 650
  // titres en casse de titre) : la traduction garde la casse de titre.
  if (o.titre && enCasseDeTitre(src) && enCasseDeTitre(dst, 5)) return 'casse';
  return '';
}

// texteATraduire(t) : le texte tel qu'on l'envoie au traducteur (22/12/2026).
// Mesure sur le cache du 22/12/2026 : le modèle français → anglais coupe ou
// abîme un titre à l'apostrophe ou au guillemet typographique (« Rap’Adio… »
// → « Rap », « L’Africa cale… » → « L », « N’Djaména » → « N的Djamena »,
// « [Tribune] “Made in Europe”… » → « [Tribune] ») et à la barre verticale
// (« Météo | Des pluies… » → « Weather »). Un titre tout en capitales
// (« STORM KILLS CHILD, AFFECTS 177 HOUSEHOLDS ») ressort en charabia. On
// envoie donc (vers l'anglais) apostrophes et guillemets droits, et partout
// « : » à la place de « | » et une suite de mots en capitales en casse de titre.
// Le texte affiché, lui, ne change pas.
// enCasseDeTitre(t, min) : au moins `min` mots (4 par défaut) et les trois
// quarts commencent par une majuscule sans être des sigles.
function enCasseDeTitre(t, min) {
  const w = String(t || '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').split(/\s+/).filter((x) => /^\p{L}/u.test(x) && x.length > 1);
  if (w.length < (min || 4)) return false;
  const maj = w.filter((x) => /^\p{Lu}/u.test(x) && !/^\p{Lu}[\p{Lu}\d'’.\-]*$/u.test(x.replace(/[^\p{L}\d'’.\-]/gu, ''))).length;
  return maj / w.length >= 0.75;
}
// ── Titres écrits tout en MAJUSCULES → phrase normale (YORO, 25/12/2026) ──
// Les noms propres et les sigles gardent leurs majuscules : liste sûre, puis
// l'usage relevé dans les autres textes (le résumé de l'article compris).
const SIGLES = new Set('cedeao uemoa cemac onu ua ue fmi bad boad oms ong rdc pm dg pdg fds fama fan vdp aes cnsp cnrd mpsr pam hcr cicr jnim eigs iswap chu chr can caf fifa pme tic tv rti rtb ortm sonabel sonatel cie sodeci'.split(' '));
const PROPRES = new Set('afrique africa europe asie sahel burkina faso côte ivoire mali niger nigeria guinée guinea bissau sénégal senegal togo bénin benin ghana liberia libéria sierra leone mauritanie tchad cameroun gabon congo abidjan yamoussoukro bouaké korhogo ouagadougou bobo dioulasso bamako conakry niamey dakar lomé cotonou accra monrovia abuja lagos yaoundé douala france paris dieu noël ramadan tabaski'.split(' '));
const MOT_RE = /[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu;
const toutEnCapitales = (m) => /\p{Lu}/u.test(m) && !/\p{Ll}/u.test(m);
// Au moins 3 mots et 70 % des lettres en capitales, ou 4 mots de suite.
function titreCrie(t) {
  const s = String(t || '');
  const lettres = (s.match(/[\p{Lu}\p{Ll}]/gu) || []).length;
  const mots = (s.match(MOT_RE) || []).filter((m) => /\p{L}{2}/u.test(m));
  if (mots.length >= 3 && (s.match(/\p{Lu}/gu) || []).length >= lettres * 0.7) return true;
  let suite = 0;
  return mots.some((m) => { suite = toutEnCapitales(m) ? suite + 1 : 0; return suite >= 4; });
}
function lexiqueCasse(textes) {
  const lex = new Map();
  for (const t of textes) {
    if (!t || titreCrie(t)) continue;
    for (const phrase of String(t).split(/[.!?:«"]+/)) {
      (phrase.match(MOT_RE) || []).forEach((m, i) => {
        const cle = m.toLowerCase();
        const u = lex.get(cle) || [0, 0, 0]; // minuscules, Majuscule, CAPITALES
        if (/^\p{Ll}/u.test(m)) u[0]++;
        else if (m.length > 1 && toutEnCapitales(m)) u[2]++;
        else if (i) u[1]++;
        lex.set(cle, u);
      });
    }
  }
  return lex;
}
function enPhrase(titre, lexique) {
  if (!titreCrie(titre)) return titre;
  const tout = (String(titre).match(/\p{Lu}/gu) || []).length >= (String(titre).match(/[\p{Lu}\p{Ll}]/gu) || []).length * 0.7;
  const majuscule = (m) => m.replace(/(^|-)(\p{Ll})/gu, (_, a, b) => a + b.toUpperCase());
  let debut = true, fin = 0;
  return String(titre).replace(MOT_RE, (m, i, s) => {
    if (/[.!?]/.test(s.slice(fin, i))) debut = true;
    fin = i + m.length;
    const premier = debut;
    debut = false;
    // Titre en partie crié : ce qui est déjà en minuscules ne change pas.
    if (!tout && !toutEnCapitales(m)) return m;
    const cle = m.toLowerCase();
    // Sigle à points (F.D.S.), chiffres (G5, COVID-19), chiffres romains.
    if (/\p{N}/u.test(m) || (m.length === 1 && s[fin] === '.') || /^[IVXL]{2,}$/.test(m) || SIGLES.has(cle) || (m.length > 1 && !/[aeiouyàâäéèêëîïôöùûü]/.test(cle))) return m;
    const u = (lexique && lexique.get(cle)) || [0, 0, 0];
    if (u[2] > u[0] && u[2] > u[1]) return m;
    const propre = PROPRES.has(cle) || u[1] > u[0];
    return propre || premier ? majuscule(cle) : cle;
  });
}
// Corrige sur place les titres criés d'une liste d'articles.
function casserMajuscules(articles, graines) {
  const cries = (articles || []).filter((a) => a && titreCrie(a.title));
  if (!cries.length) return 0;
  const textes = [String(graines || '')];
  articles.forEach((a) => { if (a) textes.push(a.title, a.analysis, a.desc); });
  const lexique = lexiqueCasse(textes);
  let n = 0;
  cries.forEach((a) => { const t = enPhrase(a.title, lexique); if (t !== a.title) { a.title = t; n++; } });
  return n;
}
// Mots anglais courants des titres que la casse de titre met en majuscule.
const CASSE_MOTS_EN = new Set(('a an the and or but nor of to in on at by for with from into onto over under after before amid against as is are was were be been has have had will would can could may might must shall should do does did not no yes its it this that these those his her their our your my one two three four five six seven eight nine ten first second other others another more most new old says say said year years month day week man men woman women son sons daughter wife husband widow child children boy girl people residents community communities village town city state police troops gunmen bandits soldiers suspects herders farmers traders students workers members leaders elders govt government court judge president minister governor senate assembly party election campaign rally polls vote votes bill law budget fund funds funding project projects price prices market shop shops rents rent fire flood floods attack attacks killed kills kill kidnap kidnaps kidnapped abduct abducts abducted arrest arrests arrested rescue rescues rescued release released free freed protest protests strike strikes ban bans warns warn urge urges calls call backs back slams hails hail eyes eye moves move plans plan set sets get gets push pushes take takes make makes give gives hold holds meet meets launch launches open opens close closes win wins lose loses lead leads face faces seek seeks deny denies demand demands vows vow threatens begins ends returns joins quits named appoints sacks suspends expand revive boost cut cuts rise rises fall falls hike hikes tension crisis deal talks peace war violence clash clashes death deaths dead body bodies water power fuel road roads bridge school schools hospital health food security safety transformation experience mentality concert umbrellas under very how why what who where when rural dams dam peaceful grace teachers nurses doctors youths youth chiefs monarch king queen affects affect household households family families comfort comforts').split(' '));
let _lpEn = null;
function _lpCourantEn(x) {
  if (!_lpEn) _lpEn = new Set((LP_OUTILS.en + ' ' + (LP_COURANTS.en || '')).split(/\s+/).filter(Boolean));
  return _lpEn.has(x);
}
function versCasseDePhrase(t, contexte) {
  const ctx = new Set(String(contexte || '').split(/[^\p{L}'’]+/u).filter((x) => x && /^\p{Ll}/u.test(x)));
  let premier = true, apresDeuxPoints = false;
  return t.replace(/[\p{L}][\p{L}'’\-]*|[:.!?]/gu, (w) => {
    if (/^[:.!?]$/.test(w)) { apresDeuxPoints = true; return w; }
    if (premier || apresDeuxPoints) { premier = false; apresDeuxPoints = false; return w; }
    if (!/^\p{Lu}\p{Ll}/u.test(w)) return w; // sigle, mot déjà en minuscules
    const bas = w.toLowerCase();
    const racine = bas.replace(/['’]s$/, '');
    const sing = racine.replace(/([a-z]{3})(es|s)$/, '$1');
    const courant = (x) => CASSE_MOTS_EN.has(x) || ctx.has(x) || _lpCourantEn(x);
    const suffixe = bas.length >= 6 && /(ing|ings|ed|tion|tions|ment|ments|ness|ity|ities|ly|logy|ance|ence|ship|ships|ful)$/.test(bas);
    return (courant(bas) || courant(racine) || courant(sing) || suffixe) ? bas : w;
  });
}
function texteATraduire(t, source, opts) {
  // Apostrophes et guillemets : seulement vers l'anglais (modèle de base) ;
  // le modèle tc-big (anglais → français) les rend bien et garde ’ et « ».
  const typo = source !== 'en';
  let s = String(t || '');
  if (typo) s = s
    .replace(/[\u2018\u2019\u201b\u02bc\u2032`´]{2}/g, '"')
    .replace(/[\u2018\u2019\u201b\u02bc\u2032`´]/g, "'")
    .replace(/\u00ab\s*/g, '"').replace(/\s*\u00bb/g, '"')
    .replace(/[\u201c\u201d\u201e\u201f]/g, '"');
  s = s
    .replace(/\s*\|\s*/g, ' : ')
    .replace(/([A-Za-z])@(\d)/g, '$1 $2')
    .replace(/[\u200b\u200c\u200d\u2060\ufeff\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '');
  // Trois mots ou plus en capitales d'affilée (chiffres admis entre eux).
  s = s.replace(/(?:\b[A-ZÀ-Ý][A-ZÀ-Ý'\-]+\b[\s,;:!?.\-–]*|\b\d[\d,.]*\b[\s,;:!?.\-–]*){3,}/g, (m) => {
    // Au moins trois mots de quatre lettres : « UN SG AU CEDEAO » (sigles) reste tel quel.
    if ((m.match(/\b[A-ZÀ-Ý][A-ZÀ-Ý'\-]{3,}\b/g) || []).length < 3) return m;
    // Casse de titre (« Storm Kills Child ») : les noms propres gardent leur
    // majuscule ; les mots de deux lettres restent tels quels (VP, UN, RA).
    return m.replace(/[A-ZÀ-Ý][A-ZÀ-Ý'\-]{2,}/g, (w) => w.charAt(0) + w.slice(1).toLowerCase())
      .replace(/\b(TO|BY|OF|IN|ON|AT|AS|IS|AN|OR|IT|BE|DE|DU|LA|LE|EN|ET|AU)\b/g, (w) => w.toLowerCase());
  });
  // Casse de titre anglaise (« Gunmen Kidnap Woman, Son, One Other In Ondo
  // Community ») : tc-big la traduit en général bien, mais parfois mot à mot
  // (18 titres sur 650 le 22/12/2026). Seulement pour ce second essai
  // (opts.casseDePhrase), on la ramène en casse de phrase ; un mot garde sa
  // majuscule s'il n'est ni courant ni écrit en minuscules dans le résumé
  // (noms propres : Ondo, Tinubu). En premier envoi, le banc du 22/12 montrait
  // des noms propres abîmés (« Kaizer Chiefs » → « chefs de Kaizer »).
  if (opts && opts.casseDePhrase && source === 'en' && enCasseDeTitre(s)) s = versCasseDePhrase(s, opts.contexte);
  return s.replace(/\s{2,}/g, ' ').trim();
}

// langueProbable(t) → 'fr' | 'en' | 'pt' | 'es' | null (22/12/2026). Second
// avis POUR LE JOB seulement, quand langueSure ne tranche pas : un titre de
// presse a peu de mots-outils (« Police probe deadly mall shooting »,
// « Operations militaires renforcees Etat Zamfara »). Sur les 300 demandes de
// traduction des navigateurs du 22/12/2026, langueSure en laissait 146 sans
// langue, donc jamais traduites. Indices : mots-outils (2 points), mots
// courants des titres, terminaisons et graphies propres à chaque langue.
// Ne tranche qu'avec une avance nette ; sinon null (rien n'est deviné).
const LP_OUTILS = {
  en: 'the of and to in for on with as at by after over from near into onto its his her their is are was were be has have will says amid against off out up who what how why than this that these those new',
  fr: 'le la les des du de et en un une pour dans sur au aux avec par est sont ne pas qui que se sa son ses leurs leur ce cette ces entre selon vers chez apres sous lors contre plus nouvel nouvelle',
  pt: 'do da dos das em no na nos nas um uma para com os pelo pela ao aos mais sobre entre nao sao',
  es: 'el los las del y al por con una para sobre entre tras segun mas deja hasta durante desde pero sus han fue esta tambien',
};
const LP_COURANTS = {
  en: 'police probe deadly shooting killed kills killing dead death wins win won loses loss sack sacked appoints appointed defends pushes results top cases dump warns warning face faces jail court arrests arrested seize seizes seized storm floods attack attacks gunmen bandits fire minister president government state governor election vote rally protest strike workers students school health hospital doctors bank bond lists unveils rewards award honours honors celebrates climbed thrash retains sweeps announces championship league cup title season episode trailer daily weekly report update plan action conference opens launches mall truck overturns minibus near prices soar steal christmas show heart referrals shopping deadline traditional elected deputy general secretaries scholars somali prime discuss cooperation employment vocational training humanitarian access snapshot earthquake improves healthcare solar power maternal newborn raises alarm project estate disowns founder supplied come back flash update crisis response appeal funding food security displacement outbreak measles flooding drought killed injured missing rescued arrested charged sentenced jailed released freed hostage hostages abducted kidnapped kidnap troops soldiers army military rebels militants insurgents jihadists ambush clashes unrest border security safety threat threats warning alert says said ahead amid over under after before during between against toward towards probes probe admission portal hack hacked claims promotes staff members congratulates coronation weekend edition sunday saturday monday tuesday wednesday thursday friday secures win wins unveil unveils budgets budget opens motor vehicle clearance office updated commend commends backs investigates breach denies records compromise compromised keep keeps lead suspends suspended commuter trains linking routes live ambassador brand becomes nears billion million intercept intercepts illegal firearms rescue rescues trafficked inaugurated leaves empty shops achievements ranks updates fitness defends displays documents church land sale cover claims',
  fr: 'operations militaires renforcees etat fermeture marches hebdomadaires vigilance maintenue zone transfrontaliere enlevements ressortissants etrangers potentiels calme confirme axes routiers point situation quotidien extension portuaire logistique normale elections generales presidentielle legislatives assemblee nationale revision constitution soumise vote elu membre permanent conseil securite mandat lettre controles acces maintenus mouvements source unique confirme ceremonie officielle place ecrase refondation inspire dialogue inclusif gabonais bande annonce saison episode foi manifestants interpellations mobilisation sociale hausse tarifs electricite humanitaire reportee reporte sommet trilateral extraordinaire urgent securite coupure greve route axe frontiere tenue',
};
const _lpSet = {};
['en', 'fr', 'pt', 'es'].forEach((l) => { _lpSet[l] = new Set(LP_OUTILS[l].split(' ')); });
const _lpCour = { en: new Set(LP_COURANTS.en.split(' ')), fr: new Set(LP_COURANTS.fr.split(' ')) };
function langueProbable(t) {
  const brut = String(t || '');
  if (!brut.trim() || /[\u0600-\u06ff]/.test(brut)) return null;
  const sc = { en: 0, fr: 0, pt: 0, es: 0 };
  if (/[éèêàùçœ]/i.test(brut)) sc.fr += 2;
  if (/[ãõ]|ção|ções/i.test(brut)) sc.pt += 3;
  if (/ñ|¿|¡/.test(brut)) sc.es += 3;
  // á í ó ú sans accent français : espagnol (ou portugais, départagé plus bas).
  const indiceEs = /[áíóúñ]/i.test(brut) && !/[éèêàùçœãõ]/i.test(brut);
  if (indiceEs) { sc.es += 2; sc.pt += 1; }
  if (/(?:ción|ciones)\b/i.test(brut)) sc.es += 3;
  if (/\b[ldjnmsc][’']\s?[a-zà-ÿ]/i.test(brut)) sc.fr += 2;
  if (/\w[’']s\b/i.test(brut)) sc.en += 2;
  const mots = _sansAccents(brut.toLowerCase()).replace(/[’']/g, ' ').split(/[^a-z]+/).filter((m) => m.length > 1);
  mots.forEach((m) => {
    ['en', 'fr', 'pt', 'es'].forEach((l) => { if (_lpSet[l].has(m)) sc[l] += 2; });
    // un, de, en, la : communs au français et à l'espagnol ; comptés pour
    // l'espagnol seulement quand ses accents sont là.
    if (indiceEs && (m === 'un' || m === 'de' || m === 'en' || m === 'la')) sc.es += 2;
    if (_lpCour.en.has(m)) sc.en += 1.5;
    if (_lpCour.fr.has(m)) sc.fr += 1.5;
    if (/(?:ing|ed|ly|ness|ship)$/.test(m) && m.length > 4) sc.en += 1;
    if (/(?:th|wh|sh|ck|ght|w)/.test(m)) sc.en += 0.5;
    if (/(?:eau|eux|aux|ees|ment|tion|ique|oire|elle)$/.test(m) && m.length > 4) sc.fr += 1;
    if (/(?:ou|oi|ai)/.test(m) && !/(?:ough|our)/.test(m)) sc.fr += 0.3;
    if (/(?:ado|ada|idos|idas|dad|mente)$/.test(m) && m.length > 4) sc.es += 1;
  });
  const tri = Object.entries(sc).sort((a, b) => b[1] - a[1]);
  const [l1, v1] = tri[0], v2 = tri[1][1];
  if (v1 >= 2 && v1 >= 2 * v2 + 0.5) return l1;
  return null;
}

// ── Le même fait, lu dans la langue de l'écran (19/12/2026) ─────
// YORO : « éviter les doublons, répétitions d'actu sous plusieurs sources ».
// Mesure sur le cache partagé du 19/12/2026 à 15 h 20 (5 888 actus, 36 h) :
// la règle ci-dessus ne laissait AUCUNE paire en double sur les titres
// d'origine, mais l'utilisateur lit les titres TRADUITS (a.tr, écrits par le
// job). « EPL: Arsenal look to pile misery on Man Utd » et « Arsenal look to
// pile misery on Manchester United », l'EFCC et Omokore trois fois, les
// inondations de Dar es Salaam en anglais et en français : une fois traduits,
// ce sont les mêmes titres, et la règle n'était jamais appliquée à ces
// versions. On applique la MÊME règle (articlesSontDoublons) aux titres
// traduits, langue par langue — aucun seuil n'est assoupli.
// Une traduction ratée ne doit rien rapprocher : le cache contenait « N »
// comme traduction anglaise de « N'Djaména : des conseils… » ; deux titres
// réduits à « N » seraient « identiques ». Une version traduite ne compte que
// si elle garde au moins deux mots porteurs de sens et vingt caractères.
const TITRE_LU_MIN_CARACTERES = 20;
const TITRE_LU_MIN_MOTS = 2;
function titreLuUtilisable(t) {
  if (typeof t !== 'string' || !t) return false;
  if (/^(Traduction en cours|Translating)/i.test(t)) return false;
  return titreNormalise(t).length >= TITRE_LU_MIN_CARACTERES && motsSignificatifs(t).length >= TITRE_LU_MIN_MOTS;
}
// titresParLangue(a) : { fr, en } — le titre tel qu'il se lit dans chaque
// langue de l'écran : la traduction du job si elle existe et tient debout,
// sinon le titre d'origine.
function titresParLangue(a) {
  const tr = a && a.tr && typeof a.tr === 'object' ? a.tr : null;
  const out = {};
  for (const l of ['fr', 'en']) {
    const t = tr && tr[l] && tr[l].t;
    out[l] = titreLuUtilisable(t) ? t : (a && a.title) || '';
  }
  return out;
}
function articlesSontDoublonsLus(a, b) {
  if (articlesSontDoublons(a, b)) return true;
  const trA = a && a.tr, trB = b && b.tr;
  if (!trA && !trB) return false;
  const lA = titresParLangue(a), lB = titresParLangue(b);
  for (const l of ['fr', 'en']) {
    if (lA[l] === a.title && lB[l] === b.title) continue; // déjà comparé
    if (articlesSontDoublons({ title: lA[l] }, { title: lB[l] })) return true;
  }
  return false;
}

// ── Le même fait sous deux pays (23/12/2026) ────────────────────
// YORO : « actu redondantes … dans le flux ». Cache partagé du 23/12 à 8 h 28
// (5 368 actus) : aucun doublon dans un même pays, mais la recommandation de
// Catherine Pollard à l'ONU y figurait sous une vingtaine de pays, chaque
// média la rattachant au sien. Le repli du Flux (dedupliquerArticles) reste
// pays par pays : replier entre pays retirerait le fait de la vue d'un pays
// et toucherait son niveau. On ne fait que REPÉRER ces répétitions, pour que
// la vue « tous pays » n'en montre qu'une (marquerDoublonsEntrePays, page).
// Règle plus stricte que dans un pays, faute de la garde du pays commun :
// titre identique (vingt caractères et quatre mots porteurs de sens au
// moins), ou cinq mots porteurs de sens communs couvrant la moitié du titre
// le plus court, sans bilans chiffrés différents, ET un même nom propre
// (Pollard, Maradona, OMVS…). Sans la garde du nom propre, « Le Maroc émet une
// alerte orange pour les vents forts » et « Le sud du Mozambique sous alerte
// rouge pour de fortes pluies et des vents » passaient. Un titre écrit en
// capitales n'a pas de nom propre lisible : il lui faut six mots communs.
// Mesure, cas relus : 23/12, 89 paires, 1 fausse ; 19/12, 61 paires, 3 à 4
// discutables.
const ENTRE_PAYS_MIN_MOTS = 5;
const ENTRE_PAYS_RATIO = 0.5;
const ENTRE_PAYS_MIN_MOTS_SANS_NOM = 6;
function nomsPropresDuTitre(t) {
  const s = String(t || '');
  const maj = s.replace(/[^A-ZÀ-Ý]/g, '').length, min = s.replace(/[^a-zà-ÿ]/g, '').length;
  if (maj > min) return null; // titre en capitales : rien de lisible
  const out = new Set();
  const mots = s.split(/\s+/);
  mots.forEach((w, i) => {
    const prec = i ? mots[i - 1] : '';
    if (i === 0 || /[:.!?]$/.test(prec) || /^[–—|\-]$/.test(prec)) return; // début de phrase
    const m = w.match(/^[«“"(]?([A-ZÀ-Ý][\p{L}'’-]{2,})/u);
    if (!m) return;
    const k = titreNormalise(m[1].replace(/['’].*$/, ''));
    if (k.length >= 3) out.add(k);
  });
  return out;
}
function memeFaitTitresEntrePays(x, y) {
  const mA = motsSignificatifs(x), mB = motsSignificatifs(y);
  const nA0 = titreNormalise(x);
  if (nA0.length >= TITRE_LU_MIN_CARACTERES && mA.length >= 4 && nA0 === titreNormalise(y)) return true;
  if (mA.length < ENTRE_PAYS_MIN_MOTS || mB.length < ENTRE_PAYS_MIN_MOTS) return false;
  const setB = new Set(mB);
  const k = new Set(mA.filter(m => setB.has(m))).size;
  if (k < ENTRE_PAYS_MIN_MOTS || k / Math.min(mA.length, mB.length) < ENTRE_PAYS_RATIO) return false;
  const nA = nombresDuTitre(x), nB = nombresDuTitre(y);
  if (nA.size && nB.size && ![...nA].some(n => nB.has(n))) return false;
  const pA = nomsPropresDuTitre(x), pB = nomsPropresDuTitre(y);
  if (pA && pB) return [...pA].some(p => pB.has(p));
  return k >= ENTRE_PAYS_MIN_MOTS_SANS_NOM;
}
// Les titres à comparer : l'original et ses traductions qui tiennent debout.
function titresComparables(a) {
  const out = [a && a.title || ''];
  const tr = a && a.tr && typeof a.tr === 'object' ? a.tr : null;
  for (const l of ['fr', 'en']) {
    const t = tr && tr[l] && tr[l].t;
    if (titreLuUtilisable(t) && !out.includes(t)) out.push(t);
  }
  return out;
}
function memeFaitEntrePays(a, b) {
  const va = titresComparables(a), vb = titresComparables(b);
  for (const x of va) for (const y of vb) if (memeFaitTitresEntrePays(x, y)) return true;
  return false;
}

// memeFaitParRacines(a, b) : deux médias qui écrivent le même fait avec des
// mots accordés ou conjugués autrement. Audit des rendus du 09/12/2026 :
// « JNIM attaque l'armée… Ségou » / « des jihadistes du JNIM attaquent
// l'armée… Ségou », « condamnées à mort… fillette albinos » / « condamnés à
// mort… » restaient en double, faute d'un mot identique de plus. On compare les RACINES (six
// premières lettres : attaque/attaquent, condamnees/condamnes) et l'on exige
// plus que la règle des mots entiers : quatre racines et deux tiers du titre
// le plus court, ou trois racines qui forment TOUT le titre le plus court.
// Deux bilans chiffrés différents (« 10 tués » / « 8 tués ») ne sont jamais
// rapprochés ici : ce sont peut-être deux faits.
// Mesure sur les cumuls de novembre et décembre (3 976 faits français,
// sources différentes, même pays, moins de 36 h d'écart) : voir CLAUDE.md,
// « Le même fait, deux médias, d'autres mots ».
const DEDUP_RACINE_LONGUEUR = 6;
const DEDUP_RACINE_MIN = 4;
const DEDUP_RACINE_RATIO = 2 / 3;
const DEDUP_RACINE_COURT_MIN = 3;

function racinesSignificatives(titre) { return _memoTitre(_cache_racinesSignificatives, titre, _racinesSignificatives); }
function _racinesSignificatives(titre) {
  return new Set(motsSignificatifs(titre).map(m => m.slice(0, DEDUP_RACINE_LONGUEUR)));
}

function memeFaitParRacines(a, b) {
  const rA = racinesSignificatives(a.title);
  const rB = racinesSignificatives(b.title);
  const plusCourt = Math.min(rA.size, rB.size);
  if (plusCourt < DEDUP_RACINE_COURT_MIN) return false;
  const communs = [...rA].filter(r => rB.has(r)).length;
  const assez = (communs >= DEDUP_RACINE_MIN && communs / plusCourt >= DEDUP_RACINE_RATIO)
    || (communs >= DEDUP_RACINE_COURT_MIN && communs === plusCourt);
  if (!assez) return false;
  const nA = nombresDuTitre(a.title), nB = nombresDuTitre(b.title);
  if (nA.size && nB.size && ![...nA].some(n => nB.has(n))) return false;
  return true;
}

// ── Un fait, une fois, dans un document ou un partage (18/12/2026) ──
// YORO : « répétitions d'actu » dans les rapports. Mesure sur le cache
// partagé du 18/12/2026 (3 676 actus exportables) : le repli de la collecte
// compare les titres D'ORIGINE, si bien qu'un même fait écrit en anglais par
// un média et en français par un autre, ou repris avec d'autres mots,
// restait en double une fois traduit. La synthèse ouvrait sur trois fois le
// même drame de Grand-Yoff (« Enquête accablante… », « «Immeuble de la
// mort»: les graves révélations… », « 5 infos à ne pas manquer… »).
// Ce repli ne touche QUE ce qui part dans un document ou un message : il ne
// modifie aucun article, aucune cotation, aucun niveau. On garde la version
// la plus grave, puis la plus recoupée, et l'on y joint les sources des
// versions écartées (le « +n sources » du rapport le dit).
// Deux titres désignent le même fait s'ils sont doublons au sens de la
// collecte (articlesSontDoublons, sur le titre d'origine OU le titre lu),
// ou s'ils citent la même expression entre guillemets (deux mots au moins),
// dans le même pays et à moins de DOC_DOUBLON_FENETRE_MS d'écart. Un titre
// identique une fois normalisé est un doublon quel que soit le pays : la
// même dépêche reprise par deux médias de deux pays.
const DOC_DOUBLON_FENETRE_MS = 72 * 3600 * 1000;
const RANG_GRAVITE_DOC = { crit: 0, high: 1, mod: 2, ok: 3 };
function expressionsCitees(titre) { return _memoTitre(_cache_expressionsCitees, titre, _expressionsCitees); }
function _expressionsCitees(titre) {
  const out = new Set();
  const re = /[«“"]\s*([^«»“”"]{6,80}?)\s*[»”"]/g;
  let m;
  while ((m = re.exec(String(titre || '')))) {
    const n = titreNormalise(m[1]);
    if (n.split(' ').length >= 2 && n.length >= 8) out.add(n);
  }
  return out;
}
// ── Le même sinistre raconté trois fois (24/12/2026) ─────────────
// Note de risques Côte d'Ivoire : « Tragédie sur l'axe Aboisso-Noé… »,
// « 14 morts dans un accident sur l'axe Aboisso-Noé… » et « enquête
// technique… 14 morts près d'Aboisso » : un seul accident, trois faits. Deux
// titres du même type de sinistre qui nomment le même lieu, sans bilans
// différents, le racontent. Attaques et enlèvements n'en sont pas : un même
// lieu peut être frappé deux fois.
const SINISTRES = [
  /\b(?:accidents?|collisions?|crash\w*|carambolage|ecrase\w*|percute\w*|sortie de route)\b/,
  /\b(?:incendies?|brasier|ravage par les flammes|fire|blaze)\b/,
  /\b(?:naufrages?|chavire\w*|shipwreck|capsize\w*)\b/,
];
const LIEU_TROP_LARGE = new Set(('jakarta afrique africa cote ivoire ivory coast senegal mali niger nigeria ghana benin togo burkina faso guinee guinea cameroun cameroon tchad chad soudan sudan congo kenya maroc algerie tunisie libye egypte ethiopie ouganda uganda rwanda burundi tanzanie tanzania angola zambie zimbabwe mozambique madagascar mauritanie mauritania gabon gambie liberia sierra leone somalie somalia centrafrique africaine sud nord ouest abidjan dakar bamako niamey lagos abuja accra cotonou lome ouagadougou conakry yaounde douala kinshasa nairobi rabat casablanca alger tunis caire kampala johannesburg autoroute route axe alerte drame tragedie accident incendie video photos urgent morts blesses').split(' '));
function lieuxNommes(titre) {
  const out = new Set();
  // Titre « à l'anglaise » (chaque mot en majuscule) : la majuscule ne
  // désigne plus un lieu (« Three Killed… »), on ne conclut rien.
  const mots = String(titre || '').split(/\s+/).filter((w) => w.length >= 4);
  if (mots.length >= 4 && mots.filter((w) => /^[A-ZÀ-Ý]/.test(w)).length / mots.length > 0.7) return out;
  String(titre || '').split(/\s+/).slice(1).forEach((bloc) => bloc.split(/[-–—'’«»“”"():,;.!?\/]+/).forEach((w) => {
    if (!/^[A-ZÀ-Ý][a-zà-ÿ]{3,}$/.test(w)) return;
    const k = titreNormalise(w);
    if (!LIEU_TROP_LARGE.has(k)) out.add(k);
  }));
  return out;
}
function clesSinistre(titre) {
  const t = titreNormalise(titre);
  const types = SINISTRES.map((re, i) => (re.test(t) ? i : -1)).filter((i) => i >= 0);
  if (!types.length) return [];
  const lieux = [...lieuxNommes(titre)];
  return types.flatMap((i) => lieux.map((l) => i + ' ' + l));
}
function memeSinistre(ta, tb) {
  const a = clesSinistre(ta);
  if (!a.length) return false;
  const b = new Set(clesSinistre(tb));
  if (!a.some((k) => b.has(k))) return false;
  const nA = nombresDuTitre(ta), nB = nombresDuTitre(tb);
  return !(nA.size && nB.size && ![...nA].some((n) => nB.has(n)));
}
function memeFaitDocument(titresA, titresB) {
  for (const ta of titresA) for (const tb of titresB) {
    if (!ta || !tb) continue;
    if (articlesSontDoublons({ title: ta }, { title: tb }) || memeSinistre(ta, tb)) return true;
    const ea = expressionsCitees(ta);
    if (ea.size) { const eb = expressionsCitees(tb); for (const e of ea) if (eb.has(e)) return true; }
  }
  return false;
}
// Comparer chaque actu à toutes les autres figeait le téléphone (23/12/2026 :
// 5 600 actus, plus d'une minute de gel). Chaque règle de memeFaitDocument
// exige un élément commun : titre identique, quatre mots ou trois racines,
// un montant, un nombre avec la même famille d'évènement, une citation. On ne
// compare que les paires qui en ont un ; le résultat est identique.
function pairesPossibles(groupes) {
  const fiches = groupes.map(titres => {
    const forts = new Set(), mots = new Set(), racines = new Set();
    for (const t of titres) {
      const n = titreNormalise(t);
      if (n) forts.add('t ' + n);
      motsSignificatifs(t).forEach(m => mots.add(m));
      racinesSignificatives(t).forEach(r => racines.add(r));
      montantsDuTitre(t).forEach(m => forts.add('m ' + m));
      expressionsCitees(t).forEach(e => forts.add('e ' + e));
      clesSinistre(t).forEach(k => forts.add('s ' + k));
      const fam = famillesEvenement(t);
      nombresDuTitre(t).forEach(nb => fam.forEach(f => forts.add('n ' + nb + ' ' + f)));
    }
    return { forts, mots, racines };
  });
  const indexer = champ => {
    const index = new Map();
    fiches.forEach((f, x) => f[champ].forEach(k => { const l = index.get(k); if (l) l.push(x); else index.set(k, [x]); }));
    return index;
  };
  const iForts = indexer('forts'), iMots = indexer('mots'), iRacines = indexer('racines');
  return x => {
    const retenus = new Set();
    fiches[x].forts.forEach(k => iForts.get(k).forEach(y => { if (y > x) retenus.add(y); }));
    for (const [champ, index, seuil] of [['mots', iMots, DEDUP_MIN_COMMUNS], ['racines', iRacines, DEDUP_RACINE_COURT_MIN]]) {
      const compte = new Map();
      fiches[x][champ].forEach(k => index.get(k).forEach(y => { if (y > x) compte.set(y, (compte.get(y) || 0) + 1); }));
      compte.forEach((c, y) => { if (c >= seuil) retenus.add(y); });
    }
    return [...retenus].sort((a, b) => a - b);
  };
}

function dedoublonnerPourDocument(arts, opts) {
  const titreLu = (opts && opts.titreLu) || (() => '');
  const fenetre = (opts && opts.fenetreMs) || DOC_DOUBLON_FENETRE_MS;
  const liste = (arts || []).filter(Boolean);
  const meilleur = (x, y) => {
    const g = (RANG_GRAVITE_DOC[x.level] ?? 4) - (RANG_GRAVITE_DOC[y.level] ?? 4);
    if (g) return g < 0;
    const s = ((x.srcs || []).length) - ((y.srcs || []).length);
    if (s) return s > 0;
    return (x.score || 0) >= (y.score || 0);
  };
  const titres = liste.map(a => {
    const lu = titreLu(a);
    return [...new Set([a.title, lu].filter(t => t && String(t).trim()))];
  });
  const cles = titres.map(ts => ts.map(titreNormalise));
  const ecarte = new Array(liste.length).fill(false);
  const absorbe = liste.map(() => []);
  const fusionner = (i, j) => {
    // i garde, j part
    ecarte[j] = true;
    absorbe[i].push(j, ...absorbe[j]);
    absorbe[j] = [];
  };
  // 1. Titre identique, tous pays confondus.
  const parCle = new Map();
  liste.forEach((a, i) => cles[i].forEach(k => {
    if (!k || k.split(' ').length < 3) return;
    if (!parCle.has(k)) parCle.set(k, []);
    parCle.get(k).push(i);
  }));
  parCle.forEach(idx => {
    const vivants = [...new Set(idx)].filter(i => !ecarte[i]);
    if (vivants.length < 2) return;
    let g = vivants[0];
    vivants.slice(1).forEach(i => { if (meilleur(liste[i], liste[g])) { fusionner(i, g); g = i; } else fusionner(g, i); });
  });
  // 2. Même fait, même pays, fenêtre de temps.
  const parPays = {};
  liste.forEach((a, i) => { if (!ecarte[i]) (parPays[a.cy || 'INT'] = parPays[a.cy || 'INT'] || []).push(i); });
  Object.values(parPays).forEach(idx => {
    const candidats = pairesPossibles(idx.map(i => titres[i]));
    for (let x = 0; x < idx.length; x++) {
      const i = idx[x];
      if (ecarte[i]) continue;
      for (const y of candidats(x)) {
        const j = idx[y];
        if (ecarte[j] || ecarte[i]) continue;
        const ti = liste[i].pubDate || 0, tj = liste[j].pubDate || 0;
        if (ti && tj && Math.abs(ti - tj) > fenetre) continue;
        if (!memeFaitDocument(titres[i], titres[j])) continue;
        if (meilleur(liste[j], liste[i])) { fusionner(j, i); break; }
        fusionner(i, j);
      }
    }
  });
  const out = [];
  liste.forEach((a, i) => {
    if (ecarte[i]) return;
    if (!absorbe[i].length) { out.push(a); return; }
    const srcs = new Set(a.srcs && a.srcs.length ? a.srcs : [a.primary]);
    absorbe[i].forEach(j => { const b = liste[j]; (b.srcs && b.srcs.length ? b.srcs : [b.primary]).forEach(s => s && srcs.add(s)); });
    out.push(Object.assign({}, a, { srcs: [...srcs].filter(Boolean), _versionsRepliees: absorbe[i].length, _idsRepliees: absorbe[i].map(j => liste[j].id).filter(x => x != null) }));
  });
  return out;
}

// ── Seuils de niveau d'alerte ───────────────────────────────────
function getNivKey(total) {
  if (total >= 14) return 'rouge';
  if (total >= 8)  return 'marron';
  if (total >= 5)  return 'orange';
  if (total >= 2)  return 'jaune';
  return 'vert';
}

// ── Fraicheur de la donnee verifiee ─────────────────────────────
const MOIS_FR_IDX = {
  janvier:0, fevrier:1, mars:2, avril:3, mai:4, juin:5,
  juillet:6, aout:7, septembre:8, octobre:9, novembre:10, decembre:11,
  jan:0, fev:1, avr:3, jun:5, jul:6, aou:7, sept:8, sep:8, oct:9, nov:10, dec:11,
};

// PRECISION_DATE : ce que la chaîne saisie permet réellement d'affirmer.
//  'jour'  — 29/06/2026, 2026-06-29, 18-19/01/2026
//  'mois'  — Juin 2026, Juillet-Aout 2025
//  'annee' — 2026, 2020-2026 : trop imprécis pour dater un incident ponctuel
//  null    — non analysable
//
// Une date imprécise n'est PAS traitée comme fraîche : ce serait exactement
// l'hallucination que le reste de l'application s'emploie à empêcher. Elle
// est traitée comme un élément de contexte structurel (poids réduit, sans
// décroissance) et signalée par scripts/verifier-datation-incidents.js, pour
// que la dette éditoriale soit visible au lieu d'être silencieuse.
function dateEvenementMs(txt) {
  if (!txt) return { ms: null, precision: null };
  const s = String(txt).trim();
  const maintenant = Date.now();
  const borne = (ms) => (ms === null || !isFinite(ms)) ? null : Math.min(ms, maintenant);
  const sansAccents = (typeof normaliserAccents === 'function')
    ? normaliserAccents(s.toLowerCase())
    : s.toLowerCase();

  // JJ/MM/AAAA [HHhMM]  et  JJ-JJ/MM/AAAA (on retient le DERNIER jour cité :
  // c'est l'instant le plus récent auquel l'événement a pu se produire).
  let m = s.match(/^(\d{1,2})(?:\s*-\s*(\d{1,2}))?\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2})h(\d{2}))?$/);
  if (m) {
    const jour = Number(m[2] || m[1]);
    const h = m[5] !== undefined ? Number(m[5]) : 23;
    const min = m[6] !== undefined ? Number(m[6]) : 59;
    return { ms: borne(Date.UTC(Number(m[4]), Number(m[3]) - 1, jour, h, min)), precision: 'jour' };
  }

  // AAAA-MM-JJ
  m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return { ms: borne(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59)), precision: 'jour' };

  // [Mois-]Mois AAAA — fin du dernier mois cité (Date.UTC(a, idx+1, 0) = son dernier jour)
  m = sansAccents.match(/^([a-z]+)(?:\s*-\s*([a-z]+))?\s+(\d{4})$/);
  if (m) {
    const idx = MOIS_FR_IDX[m[2] || m[1]];
    // Un mot qui n'est pas un mois ("Fin 2025") n'est pas une erreur : on
    // laisse les formats suivants tenter leur chance plutot que d'abandonner
    // ici — c'est ce court-circuit qui rendait "Fin 2025" non analysable.
    if (idx !== undefined) {
      return { ms: borne(Date.UTC(Number(m[3]), idx + 1, 0, 23, 59)), precision: 'mois' };
    }
  }

  // AAAA, AAAA-AAAA, ou une année qualifiée ("Fin 2025", "Debut 2026") —
  // une année seule ne date pas un incident ponctuel.
  m = s.match(/^(\d{4})(?:\s*-\s*(\d{4}))?$/);
  if (m) return { ms: borne(Date.UTC(Number(m[2] || m[1]), 11, 31, 23, 59)), precision: 'annee' };
  m = sansAccents.match(/^(?:fin|debut|mi|courant|vers)\s+(\d{4})$/);
  if (m) return { ms: borne(Date.UTC(Number(m[1]), 11, 31, 23, 59)), precision: 'annee' };

  return { ms: null, precision: null };
}

// Décroissance : poids plein pendant DECROISSANCE_PLEIN_J, puis décroissance
// linéaire jusqu'à zéro à DECROISSANCE_NULLE_J. Un incident de sûreté reste
// pertinent quelques semaines ; au-delà de six mois il relève de l'historique,
// que l'application traite déjà séparément (HISTORIQUE_MAX_AGE_MS).
const DECROISSANCE_PLEIN_J = 45;
const DECROISSANCE_NULLE_J = 180;
// Part de poids conservée par un élément daté à l'année près ou non daté :
// contexte structurel, jamais une actualité — d'où un poids réduit et constant.
const POIDS_CONTEXTE_NON_DATE = 0.5;

function facteurFraicheur(ageMs) {
  if (!isFinite(ageMs) || ageMs < 0) return 1;
  const jours = ageMs / 86400000;
  if (jours <= DECROISSANCE_PLEIN_J) return 1;
  if (jours >= DECROISSANCE_NULLE_J) return 0;
  return 1 - (jours - DECROISSANCE_PLEIN_J) / (DECROISSANCE_NULLE_J - DECROISSANCE_PLEIN_J);
}

// poidsVerifie(evenement) : poids effectif d'un incident, et fraîcheur associée.
function poidsVerifie(e, maintenant) {
  const now = (maintenant === undefined) ? Date.now() : maintenant;
  const brut = e.weight || 0;
  const { ms, precision } = dateEvenementMs(e.date);
  if (ms === null || precision === 'annee') {
    return { poids: brut * POIDS_CONTEXTE_NON_DATE, fraicheur: 0, precision, ms: null };
  }
  const f = facteurFraicheur(now - ms);
  return { poids: brut * f, fraicheur: f, precision, ms };
}

// ── Le socle vérifié est un PLANCHER, pas un plafond ───────────────────────
//
// Il exista ici un plafondLive() qui bridait le temps réel d'autant plus que
// le socle vérifié était récent. L'intention était juste — si un humain vient
// de qualifier la situation, la collecte ne doit pas la contredire — mais la
// mesure (scripts/tableau-niveaux.js) a montré qu'il produisait l'inverse :
// le frein était indexé sur l'ancienneté de la SAISIE, pas sur la couverture
// réelle. Les Seychelles, sans un seul incident au dossier, pouvaient
// atteindre l'ORANGE ; le Sénégal, qui en a trois, ne le pouvait pas.
// Vérifier un pays le rendait moins réactif. Neuf des quinze pays alors
// bloqués l'étaient pour cette seule raison.
//
// Le socle vérifié fixe donc désormais le niveau MINIMUM d'un pays — son
// risque structurel, que rien d'autre ne porte — et la collecte monte
// librement au-dessus, bornée par le seul nombre d'articles live retenus
// (MAX_LIVE_EVENTS_PAR_PAYS). Aucun pays ne redescend jamais parce que sa
// donnée a vieilli : c'est la propriété à préserver, et une première
// tentative de décroissance faisait tomber la Somalie, le Kenya et
// l'Éthiopie au VERT.

// La seule borne qui reste. Le ROUGE est l'affirmation la plus grave de
// l'outil ; la collecte ne peut l'atteindre que là où le dossier humain place
// DÉJÀ le pays au MARRON. Un saut du jaune au rouge sur la seule collecte est
// interdit — c'est exactement ce qu'une rafale d'articles mal dédoublonnés
// produirait. Là où le socle dit déjà « marron », le rouge automatique reste
// possible : ce sont les pays où il compte le plus, et les leur retirer
// serait une régression, pas une protection.
const NIVEAUX_ORDRE = ['vert', 'jaune', 'orange', 'marron', 'rouge'];
const NIVEAU_MIN_POUR_ROUGE_AUTO = 'marron';
function borneRougeVerifie(niveauCalcule, niveauPlancher) {
  if (niveauCalcule !== 'rouge') return niveauCalcule;
  const rang = NIVEAUX_ORDRE.indexOf(niveauPlancher);
  const requis = NIVEAUX_ORDRE.indexOf(NIVEAU_MIN_POUR_ROUGE_AUTO);
  return (rang >= requis) ? 'rouge' : NIVEAU_MIN_POUR_ROUGE_AUTO;
}

// Seconde borne, décidée par l'éditeur le 07/09/2026 : le point qui fait
// FRANCHIR le rouge ne peut pas venir d'un article seul.
//
// Collecte n° 851 : Centrafrique, Niger et Ouganda sont passés au rouge sur
// un seul article élevé chacun — une fraude alimentaire à Bangui, un congrès
// de médecine militaire à Niamey, un sermon de mariage sur les violences
// domestiques. Six pays ont un socle à un ou deux points du seuil : n'importe
// quel titre classé élevé par une source à 70 les faisait basculer, recoupé
// ou non. borneRougeVerifie ne jouait pas, le socle étant déjà marron.
//
// Le rouge automatique exige donc qu'au moins un signal du jour soit
// recoupé par une seconde source (fusion au dédoublonnage) ou classé critique
// (un critique n'entre dans getLiveAlertEvents que corroboré). Là où le
// dossier humain place déjà le pays au rouge, la collecte n'a rien à prouver.
// Effet mesuré sur le cache publié : rouge 8 -> 5, rien d'autre ne bouge.
function borneRougeRecoupe(niveauCalcule, niveauPlancher, eventsLive) {
  if (niveauCalcule !== 'rouge') return niveauCalcule;
  if (niveauPlancher === 'rouge') return 'rouge';
  // `ouvreRouge`, quand le signal le porte, applique la borne du 11/12/2026
  // (deux sources capables d'alerter) ; sinon règle du 07/09/2026.
  const porte = (eventsLive || []).some(e => e && (typeof e.ouvreRouge === 'boolean'
    ? e.ouvreRouge
    : (e.recoupe === true || e.niveauArticle === 'crit')));
  return porte ? 'rouge' : NIVEAU_MIN_POUR_ROUGE_AUTO;
}


// ── Fraîcheur d'un facteur structurel ──────────────────────────────────────
//
// Les 38 facteurs de FACTEURS_SPECIAUX portent un contexte non daté — « deux
// gouvernements rivaux depuis 2014 », « insurrection active depuis 2017 » —
// et pèsent leur bonus plein sans que personne puisse dire de quand date la
// dernière vérification. Un contexte structurel finit pourtant par cesser
// d'être vrai, et c'est alors le pays qui reste bloqué haut sans raison.
//
// Ce qui suit ne RETRANCHE rien. Dater ces facteurs demande un analyste, pas
// du code, et retirer du poids à partir de dates qu'on n'a pas produirait un
// faux négatif — l'erreur la plus chère de cet outil. On se contente donc de
// rendre la dette visible là où elle se décide, et d'empêcher qu'elle
// grossisse (voir scripts/verifier-datation-incidents.js).
const REVUE_RECOMMANDEE_MOIS = 6;

/**
 * L'âge en mois d'un champ revu:'AAAA-MM'.
 *
 * null si le champ est absent ou illisible. Négatif si la date est dans le
 * futur — cas que la CI doit refuser plutôt que d'afficher « revu il y a -3
 * mois », qui ne veut rien dire.
 */
function ageRevueMois(revu, maintenant) {
  if (typeof revu !== 'string') return null;
  const m = /^(\d{4})-(\d{2})$/.exec(revu.trim());
  if (!m) return null;
  const annee = Number(m[1]);
  const mois = Number(m[2]);
  if (mois < 1 || mois > 12) return null;
  const d = new Date(maintenant || Date.now());
  return (d.getUTCFullYear() - annee) * 12 + (d.getUTCMonth() + 1 - mois);
}

/** Un facteur non daté, ou revu il y a plus de REVUE_RECOMMANDEE_MOIS mois. */
function revueDepassee(revu, maintenant) {
  const age = ageRevueMois(revu, maintenant);
  return age === null || age > REVUE_RECOMMANDEE_MOIS;
}

// ── Disjoncteur pour service externe ───────────────────────────────────────
//
// Mesuré le 02/09/2026, en interrogeant directement les trois moteurs de
// traduction déclarés par l'application :
//
//   MyMemory                        HTTP 200  — répond
//   lingva.ml                       HTTP 500
//   translate.plausibility.cloud    HTTP 502
//   lingva.garudalinux.org          HTTP 403  (Cloudflare)
//   translate.googleapis.com        HTTP 429  (depuis une IP de centre de données)
//
// Les trois miroirs de Lingva sont morts, pas ralentis. Or la chaîne les
// essaie l'un après l'autre avec neuf secondes de patience chacun : dès que
// le quota MyMemory est épuisé, chaque titre à traduire coûtait jusqu'à
// vingt-sept secondes d'attente avant même d'atteindre le dernier moteur.
// C'est ce qu'on lit dans les journaux du run #800.
//
// Un disjoncteur retient l'échec au lieu de le revivre : après `seuil`
// échecs consécutifs, le service est court-circuité pour le reste de la
// session. Un seul succès le referme — un miroir qui revient doit pouvoir
// resservir, c'est toute la raison d'en déclarer plusieurs.
//
// Volontairement sans minuterie de réarmement : une session d'interface dure
// des minutes, pas des jours, et une temporisation ajouterait un état
// difficile à tester pour un gain nul à cette échelle.
const DISJONCTEUR_SEUIL = 2;

function creerDisjoncteur(options) {
  const o = options || {};
  const seuil = (typeof o.seuil === 'number' && o.seuil > 0) ? o.seuil : DISJONCTEUR_SEUIL;
  let echecs = 0;
  return {
    nom: o.nom || 'service',
    ouvert() { return echecs >= seuil; },
    succes() { echecs = 0; },
    echec() { echecs += 1; },
    echecs() { return echecs; },
  };
}

/**
 * Enveloppe une fonction asynchrone d'un disjoncteur.
 *
 * Quand le disjoncteur est ouvert, on lève immédiatement au lieu d'attendre
 * le réseau : c'est exactement le temps qu'on cherche à ne plus perdre.
 */
function avecDisjoncteur(fn, disjoncteur) {
  const d = disjoncteur || creerDisjoncteur({});
  const enveloppe = async function (...args) {
    if (d.ouvert()) throw new Error(d.nom + ' : disjoncteur ouvert apres ' + d.echecs() + ' echecs');
    try {
      const r = await fn.apply(this, args);
      d.succes();
      return r;
    } catch (e) {
      d.echec();
      throw e;
    }
  };
  enveloppe.disjoncteur = d;
  return enveloppe;
}

// ── Tendance d'un pays sur la série archivée ───────────────────────────────
//
// Une seule implémentation, partagée par l'interface (qui lit
// web/historique/serie.json) et par le job de collecte (via
// scripts/lib/historique.js). Ce dépôt a déjà payé le prix de deux
// implémentations du même calcul : le parsing RSS avait failli être réécrit
// en Node avant qu'on ne décide de piloter la vraie page.
//
// `points` est une suite [jour, niveau] triée du plus ancien au plus récent.
// On retourne null en dessous de deux points : afficher « stable » le
// premier jour serait une affirmation sans mesure, et sur ce produit une
// affirmation sans mesure coûte cher.
function tendanceNiveaux(points, fenetre) {
  if (!Array.isArray(points) || points.length < 2) return null;
  const f = (typeof fenetre === 'number' && fenetre > 1) ? fenetre : 30;
  const vus = points.slice(-f);
  const debut = vus[0], fin = vus[vus.length - 1];
  const rDebut = NIVEAUX_ORDRE.indexOf(debut[1]);
  const rFin = NIVEAUX_ORDRE.indexOf(fin[1]);
  if (rDebut < 0 || rFin < 0) return null;
  return {
    depuis: debut[0], jusqu: fin[0],
    de: debut[1], vers: fin[1],
    crans: rFin - rDebut, points: vus.length,
  };
}

// ── Confiance d'un niveau d'alerte ─────────────────────────────────────────
//
// Le socle vérifié est un plancher qui ne décroît pas (voir
// borneRougeVerifie) : c'est voulu, une décroissance faisait tomber la
// Somalie, le Kenya et l'Éthiopie au vert. Mais l'audit du 20/10/2026 a
// mesuré le prix de ce choix quand il reste muet : aucun des 172 incidents
// n'avait moins de 112 jours, et la collecte du jour n'apportait que 4,6 %
// des points. Un rouge de juin s'affichait en octobre comme un rouge de la
// veille, rapports clients compris.
//
// Arbitrage du même jour : le niveau ne bouge pas, la confiance s'affiche à
// côté de lui. Elle répond à « depuis quand le sait-on, et qui le confirme
// aujourd'hui ? » :
//   - faible  : socle de plus de CONFIANCE_SOCLE_ANCIEN_J, ou aucun incident
//               daté, et aucun signal du jour pour en témoigner ;
//   - moyenne : socle de plus de CONFIANCE_SOCLE_RECENT_J, ou aucun signal du
//               jour, ou pays muet (rien publié sur la fenêtre) ;
//   - élevée  : socle récent ET au moins un signal du jour.
// Une absence de date compte comme ancienne : on ne sait pas, donc on le dit.
const CONFIANCE_SOCLE_RECENT_J = DECROISSANCE_PLEIN_J;
const CONFIANCE_SOCLE_ANCIEN_J = 90;
const CONFIANCE_LIBELLES = { elevee: 'élevée', moyenne: 'moyenne', faible: 'faible' };

// ── Avis officiel : un second témoin quand la collecte se tait ─────────────
//
// Audit du 15/11/2026 : 35 pays sur 54 étaient à confiance faible, presque
// tous parce que leur socle avait plus de 90 jours et qu'aucune source n'en
// parlait ce jour-là. Le Lesotho s'affichait orange sur un socle de 502 jours.
// Le niveau ne baisse jamais (arbitrage du 20/10/2026) ; reste à dire s'il est
// encore tenu. L'avis aux voyageurs du FCDO britannique est un témoin public,
// gratuit, revu par une administration et daté : s'il a été revu depuis moins
// de CONFIANCE_SOCLE_ANCIEN_J jours ET que son degré est compatible avec le
// niveau affiché, le socle ancien est corroboré et la confiance remonte à
// « moyenne », jamais au-delà (un avis n'est pas un fait daté). S'il diverge,
// la confiance reste faible et le motif le dit : c'est le socle à relire.
//
// Degré FCDO (le plus sévère des statuts `alert_status`) → niveaux compatibles.
// Les bornes sont larges exprès : un avis national ne se lit pas comme un
// barème, il ne doit signaler que les écarts francs (un pays « sans
// restriction » affiché marron, un pays « déconseillé en totalité » au jaune).
const DEGRES_AVIS_FCDO = ['aucun', 'aabe_partie', 'aat_partie', 'aabe_total', 'aat_total'];
const AVIS_COMPATIBLE = {
  aucun:       ['vert', 'jaune'],
  aabe_partie: ['jaune', 'orange', 'marron'],
  aat_partie:  ['jaune', 'orange', 'marron', 'rouge'],
  aabe_total:  ['orange', 'marron', 'rouge'],
  aat_total:   ['marron', 'rouge'],
  // Degrés des deux témoins ajoutés le 18/11/2026 (Canada, États-Unis), dont
  // l'échelle n'a pas d'équivalent FCDO : « grande prudence » nationale, sans
  // zone déconseillée (prudence) ou avec (prudence_partie, qui peut couvrir
  // une zone rouge).
  //
  // « Grande prudence » inclut le vert : le Canada l'applique à des pays
  // stables pour la seule délinquance (Botswana, Namibie au 18/11/2026, et
  // la France elle-même). La lire comme incompatible avec un pays vert
  // faisait tomber BW à « faible » sur un avis qui ne dit rien d'un danger.
  prudence:        ['vert', 'jaune', 'orange', 'marron'],
  prudence_partie: ['vert', 'jaune', 'orange', 'marron', 'rouge'],
};
const AVIS_LIBELLES = {
  aucun: 'aucune restriction', aabe_partie: 'voyages non essentiels déconseillés dans une partie du pays',
  aat_partie: 'voyages déconseillés dans une partie du pays', aabe_total: 'voyages non essentiels déconseillés dans tout le pays',
  aat_total: 'voyages déconseillés dans tout le pays',
  prudence: 'grande prudence', prudence_partie: 'grande prudence, voyages déconseillés dans une partie du pays',
};

// Les statuts tels que les publie l'API de contenu de gov.uk
// (`details.alert_status`) ramenés à un seul degré, le plus sévère.
function degreAvisFcdo(statuts) {
  let rang = 0;
  (Array.isArray(statuts) ? statuts : []).forEach((s) => {
    s = String(s || '');
    const total = /whole/.test(s);
    const r = /avoid_all_travel/.test(s) ? (total ? 4 : 2)
      : /avoid_all_but_essential/.test(s) ? (total ? 3 : 1) : 0;
    if (r > rang) rang = r;
  });
  return DEGRES_AVIS_FCDO[rang];
}

// null quand l'avis manque, est illisible ou trop ancien pour témoigner.
function lectureAvisOfficiel(avis, cleNiveau, maintenant) {
  if (!avis || !Array.isArray(avis.statuts)) return null;
  const ms = Date.parse(avis.revu || avis.maj || '');
  if (!isFinite(ms)) return null;
  const ageJ = Math.max(0, Math.floor((maintenant - ms) / 86400000));
  if (ageJ > CONFIANCE_SOCLE_ANCIEN_J) return null;
  const degre = degreAvisFcdo(avis.statuts);
  return { degre, ageJ, compatible: (AVIS_COMPATIBLE[degre] || []).includes(cleNiveau) };
}

// ── Plusieurs témoins officiels (18/11/2026) ────────────────────────────────
//
// Le FCDO seul laissait 14 pays sur 54 à confiance faible le 18/11/2026 :
// Guinée équatoriale, Guinée-Bissau, Comores, Lesotho, São Tomé n'avaient pas
// été revus par Londres depuis 342 jours. Deux administrations publient aussi
// un avis daté, gratuit et réutilisable : Affaires mondiales Canada (données
// ouvertes, Licence du gouvernement ouvert — Canada) et le Département d'État
// (domaine public). scripts/avis-officiels.js les ramène au même vocabulaire
// de degrés ; chacun est rangé dans `avis.temoins` : [{source, degre, revu, url}].
//
// Règle : seuls les avis revus depuis moins de CONFIANCE_SOCLE_ANCIEN_J jours
// comptent. Le socle ancien est corroboré quand les avis compatibles sont
// STRICTEMENT plus nombreux que les divergents. À égalité (un pour, un
// contre), deux administrations se contredisent : la confiance reste faible et
// le socle est à relire. Le niveau n'en dépend que par la règle du socle
// contredit (socleContreditParAvis, 18/12/2026).
function lectureTemoinsOfficiels(avis, cleNiveau, maintenant) {
  const out = [];
  const fcdo = lectureAvisOfficiel(avis, cleNiveau, maintenant);
  if (fcdo) out.push(Object.assign({ source: 'FCDO' }, fcdo));
  ((avis && Array.isArray(avis.temoins)) ? avis.temoins : []).forEach((t) => {
    if (!t || !AVIS_COMPATIBLE[t.degre]) return;
    const ms = Date.parse(t.revu || '');
    if (!isFinite(ms)) return;
    const ageJ = Math.max(0, Math.floor((maintenant - ms) / 86400000));
    if (ageJ > CONFIANCE_SOCLE_ANCIEN_J) return;
    out.push({ source: String(t.source || 'avis officiel'), degre: t.degre, ageJ,
      compatible: AVIS_COMPATIBLE[t.degre].includes(cleNiveau) });
  });
  return out;
}

// ── Socle ancien contredit par un avis officiel (18/12/2026) ─────────────────
//
// Règle validée par YORO le 18/12/2026 : un incident saisi à la main il y a
// plus de SOCLE_CONTREDIT_AGE_J jours ne compte plus quand un avis officiel
// récent (moins de CONFIANCE_SOCLE_ANCIEN_J jours, voir
// lectureTemoinsOfficiels) dit le pays PLUS CALME que son niveau. Mesure du
// 18/12/2026 : Madagascar restait marron sur le coup d'État d'octobre 2025,
// l'Ouganda sur deux incidents de juin 2025, les Comores orange sur l'attaque
// de septembre 2024, alors que le FCDO ne déconseillait aucun voyage.
//
// Bornes, toutes voulues :
//  - seul un avis plus calme écarte ; un avis plus sévère (Canada sur
//    l'Érythrée) ne retire rien, il fait seulement baisser la confiance ;
//  - seuls les incidents DATÉS et anciens sont écartés : un incident sans
//    date, ou de moins d'un an, garde son poids plein ;
//  - les facteurs structurels et la collecte du jour ne sont jamais touchés ;
//  - l'écart est dit à l'écran (motif), jamais silencieux.
const SOCLE_CONTREDIT_AGE_J = 365;

// Premier témoin lu qui situe le pays strictement SOUS cleNiveau : aucun des
// niveaux compatibles avec son degré n'atteint cleNiveau. null sinon.
function avisPlusCalme(temoinsLus, cleNiveau) {
  const rang = NIVEAUX_ORDRE.indexOf(cleNiveau);
  if (rang < 0) return null;
  for (const t of (Array.isArray(temoinsLus) ? temoinsLus : [])) {
    const compat = AVIS_COMPATIBLE[t && t.degre];
    if (!compat || t.compatible) continue;
    if (compat.every((k) => NIVEAUX_ORDRE.indexOf(k) < rang)) return t;
  }
  return null;
}

// Incidents du socle à écarter pour ce pays : datés (au mois près au moins)
// et plus anciens que SOCLE_CONTREDIT_AGE_J, seulement si un avis officiel
// récent est plus calme que le niveau. Renvoie { temoin, incidents } ou null.
function socleContreditParAvis(eventsVerifies, temoinsLus, cleNiveau, maintenant) {
  const temoin = avisPlusCalme(temoinsLus, cleNiveau);
  if (!temoin) return null;
  const now = (maintenant === undefined) ? Date.now() : maintenant;
  const incidents = (eventsVerifies || []).filter((e) => {
    const d = dateEvenementMs(e && e.date);
    return d.ms !== null && d.precision !== 'annee' && (now - d.ms) > SOCLE_CONTREDIT_AGE_J * 86400000;
  });
  return incidents.length ? { temoin, incidents } : null;
}

// ── Base du niveau : les avis officiels en vigueur (27/12/2026) ─────────────
//
// YORO : « pas normal que les derniers incidents datent de plus d'un mois ».
// Le dossier saisi à la main s'arrêtait à juin et portait le niveau des 54
// pays. Le retirer sans rien mettre à la place faisait passer 36 pays au vert.
// La base devient la MÉDIANE des avis aux voyageurs en vigueur (FCDO, Canada,
// États-Unis), relevés chaque jour ; les incidents de plus de
// SOCLE_INCIDENT_MAX_J jours restent en contexte et ne comptent plus.
// Prudence : moins de deux avis, ou un relevé de plus de
// AVIS_RELEVE_MAX_J jours, et l'ancien calcul s'applique tel quel.
const POINTS_AVIS = { aucun: 0, prudence: 2, prudence_partie: 3, aabe_partie: 4, aat_partie: 6, aabe_total: 8, aat_total: 10 };
const SOCLE_INCIDENT_MAX_J = 90;
const AVIS_RELEVE_MAX_J = 7;

function socleAvisOfficiels(avis, lu, maintenant) {
  const ms = Date.parse(lu || '');
  if (!avis || !isFinite(ms) || (maintenant - ms) > AVIS_RELEVE_MAX_J * 86400000) return null;
  const lus = [];
  if (Array.isArray(avis.statuts)) lus.push({ source: 'FCDO', degre: degreAvisFcdo(avis.statuts) });
  (Array.isArray(avis.temoins) ? avis.temoins : []).forEach((t) => {
    if (t && POINTS_AVIS[t.degre] !== undefined) lus.push({ source: String(t.source || 'avis officiel'), degre: t.degre });
  });
  if (lus.length < 2) return null;
  // Moyenne des avis : chacun pèse, un avis sévère n'est pas effacé par deux
  // avis mesurés (la médiane le faisait pour l'Éthiopie et l'Ouganda).
  const points = Math.round(10 * lus.reduce((s, t) => s + POINTS_AVIS[t.degre], 0) / lus.length) / 10;
  return { points, sources: lus.map((t) => t.source), lus, releveMs: ms };
}

// Un incident saisi à la main reste compté s'il est daté et récent.
function incidentEncoreCompte(e, maintenant) {
  if (e && e.auto) return true;
  const d = dateEvenementMs(e && e.date);
  return d.ms !== null && d.precision !== 'annee' && (maintenant - d.ms) <= SOCLE_INCIDENT_MAX_J * 86400000;
}

// ── Grille de niveau : actualité × évaluation internationale (27/12/2026) ──
//
// YORO : « le niveau rouge doit être atteint après croisement des données des
// actus et pondéré des données internationales ». Deux notes de 0 à 4 :
//  A, l'actualité des 30 jours (scripts/lib/incidents-verifies.js) : incidents
//     violents, poids selon le recoupement et les morts, plafonnés par jour,
//     divisés par deux tous les 15 jours ;
//  I, la moyenne des avis aux voyageurs en vigueur.
// Le rouge exige I ≥ 3 ET A ≥ 3 : aucune des deux sources ne le donne seule.
// Les incidents anciens et les facteurs saisis n'entrent pas dans la grille.
const GRILLE_NIVEAUX = [
  // A : 0      1         2         3         4
  ['vert',   'vert',   'jaune',  'jaune',  'orange'], // I = 0
  // « Vert » réservé aux pays sans appel officiel à la prudence : un avis de
  // prudence (Liberia, Sierra Leone) interdit de les dire stables (28/12/2026).
  ['jaune',  'jaune',  'jaune',  'orange', 'orange'],
  ['jaune',  'jaune',  'orange', 'orange', 'marron'],
  ['orange', 'orange', 'marron', 'rouge',  'rouge'],
  ['orange', 'marron', 'marron', 'rouge',  'rouge'],  // I = 4
];
const ACTUALITE_MAX_J = 3;
const BANDES_NIVEAU = { vert: [0, 2], jaune: [2, 5], orange: [5, 8], marron: [8, 14], rouge: [14, 20] };

// Les paliers 3 et 4 exigent des événements recoupés, pas seulement du volume.
function noteActualite(a) {
  const s = Number(a && a.score) || 0;
  const c = Number(a && a.confirmes) || 0;
  return s >= 15 && c >= 5 ? 4 : s >= 7 && c >= 2 ? 3 : s >= 2.5 ? 2 : s >= 0.6 ? 1 : 0;
}
function noteInternationale(points) {
  return points >= 7.5 ? 4 : points >= 5 ? 3 : points >= 3 ? 2 : points >= 1 ? 1 : 0;
}

// null sans les deux mesures à jour : l'appelant garde alors son calcul.
function grilleNiveau(actu, calculeLe, socleAvis, maintenant) {
  const ms = Date.parse(calculeLe || '');
  if (!actu || !socleAvis || !isFinite(ms) || (maintenant - ms) > ACTUALITE_MAX_J * 86400000) return null;
  const a = noteActualite(actu);
  const i = noteInternationale(socleAvis.points);
  // Activité terroriste soutenue (YORO : « la recrudescence d'actes
  // terroristes relève du rouge »), toujours croisée avec l'international :
  // 3 actes en 14 jours (2 si les avis déconseillent tout le pays), dont au
  // moins un recoupé.
  const t = Number(actu.terroristes) || 0;
  const terrorisme = (Number(actu.terroristesConfirmes) || 0) >= 1 && ((i >= 2 && t >= 3) || (i >= 4 && t >= 2));
  const key = terrorisme ? 'rouge' : GRILLE_NIVEAUX[i][a];
  const [bas, haut] = BANDES_NIVEAU[key];
  const total = Math.round(10 * (bas + (haut - bas) * (a + i) / 9)) / 10;
  const cle = (a === 0 && i >= 3) ? 'faible' : (Number(actu.confirmes) >= 2 ? 'elevee' : 'moyenne');
  const n = (x, mot) => x + ' ' + mot + (x > 1 ? 's' : '');
  return { a, i, key, total, confiance: cle, terrorisme,
    motifTerrorisme: terrorisme ? 'Activité terroriste soutenue : ' + n(t, 'acte') + ' en 14 jours' : null,
    motifActualite: 'Actualité des 30 jours : ' + a + '/4 (' + n(Number(actu.evenements) || 0, 'incident') + ', ' + n(Number(actu.confirmes) || 0, 'recoupé') + ')',
    motifInternational: 'Évaluation internationale : ' + i + '/4 (' + socleAvis.sources.join(', ') + ')' };
}

function indiceConfiance(o) {
  o = o || {};
  const now = (o.maintenant === undefined) ? Date.now() : o.maintenant;
  const ms = (typeof o.dernierVerifieMs === 'number' && isFinite(o.dernierVerifieMs)) ? o.dernierVerifieMs : null;
  const ageSocleJ = ms === null ? null : Math.max(0, Math.floor((now - ms) / 86400000));
  const signaux = Number(o.signauxDuJour) || 0;
  const muet = !!o.muet;

  const ancien = ageSocleJ === null || ageSocleJ > CONFIANCE_SOCLE_ANCIEN_J;
  const recent = ageSocleJ !== null && ageSocleJ <= CONFIANCE_SOCLE_RECENT_J;
  let cle = 'elevee';
  if (!recent || signaux === 0 || muet) cle = 'moyenne';
  if (ancien && signaux === 0) cle = 'faible';
  // Second témoin : l'avis officiel récent et compatible corrobore un socle
  // ancien (voir lectureAvisOfficiel). Il ne fait jamais monter au-delà de
  // « moyenne » et ne touche pas au niveau.
  const avis = (o.avisOfficiel && o.niveau) ? lectureAvisOfficiel(o.avisOfficiel, o.niveau, now) : null;
  const temoins = (o.avisOfficiel && o.niveau) ? lectureTemoinsOfficiels(o.avisOfficiel, o.niveau, now) : [];
  const pour = temoins.filter((t) => t.compatible);
  const contre = temoins.filter((t) => !t.compatible);
  if (cle === 'faible' && pour.length > contre.length) cle = 'moyenne';

  const socle = ageSocleJ === null ? 'aucun incident vérifié daté'
    : ('incident vérifié le plus récent : ' + ageSocleJ + (ageSocleJ === 1 ? ' jour' : ' jours'));
  const jour = muet ? 'aucune publication sur ce pays'
    : signaux === 0 ? 'aucun signal du jour'
    : (signaux + (signaux === 1 ? ' signal du jour' : ' signaux du jour'));
  const nomTemoin = (t) => t.source === 'FCDO' ? 'du FCDO' : (t.source === 'Canada' ? 'du Canada' : (t.source === 'États-Unis' ? 'des États-Unis' : 'de ' + t.source));
  const jours = (n) => n + (n === 1 ? ' jour' : ' jours');
  const temoin = temoins.map((t) => t.compatible
    ? ' ; niveau cohérent avec l\'avis ' + nomTemoin(t) + ' revu il y a ' + jours(t.ageJ) + ' (' + AVIS_LIBELLES[t.degre] + ')'
    : ' ; avis ' + nomTemoin(t) + ' divergent (' + AVIS_LIBELLES[t.degre] + ')').join('')
    + (contre.length && pour.length <= contre.length ? ' : socle à relire' : '');
  return { cle, libelle: CONFIANCE_LIBELLES[cle], ageSocleJ, signauxDuJour: signaux, muet,
    avisOfficiel: avis, temoins, motif: socle + ' ; ' + jour + temoin };
}

// ── Où l'outil est aveugle : « Ce que nous ne savons pas » ──────────────────
//
// Audit du 20/10/2026 : 26 pays n'avaient qu'une source capable d'alerter,
// deux aucune actualité de moins de 12 h, et la plupart un socle de plus de
// 90 jours. Tout était mesuré, rien n'était dit dans la Synthèse ni dans les
// rapports clients : un pays sur lequel on ne sait rien s'y lisait comme un
// pays calme. angleMort range un périmètre en quatre familles. Il ne note
// aucun pays : il dit seulement où l'outil ne voit pas.
//
// Chaque entrée : {cy, nom, muet, aveugle, sourcesAlerte, ageSocleJ}.
function angleMort(pays) {
  const liste = Array.isArray(pays) ? pays.filter(Boolean) : [];
  const muets = liste.filter(p => p.muet);
  const horsAlerte = liste.filter(p => !p.muet && p.aveugle);
  const sourceUnique = liste.filter(p => (Number(p.sourcesAlerte) || 0) <= 1);
  const socleAncien = liste.filter(p => p.ageSocleJ === null || p.ageSocleJ === undefined || p.ageSocleJ > CONFIANCE_SOCLE_ANCIEN_J);
  const cles = new Set([...muets, ...horsAlerte, ...sourceUnique, ...socleAncien].map(p => p.cy));
  return { muets, horsAlerte, sourceUnique, socleAncien, total: cles.size, vide: cles.size === 0, perimetre: liste.length };
}

// ── Une source « capable d'alerter » ───────────────────────────────────────
//
// Déplacée ici depuis scripts/lib/capacite-alerte.js (qui la réexporte) pour
// que la page compte les sources avec la même règle que les contrôles de
// registre. Deux conditions : la note (seuil 70, celui de getLiveAlertEvents)
// et la route — une requête Google News de RECHERCHE est écartée par
// sourceDateNonFiable avant d'entrer dans ALL : elle ne peut rien signaler,
// quelle que soit sa note (mesure du 07/09/2026, collecte n° 850).
function estRequeteGoogleNews(source) {
  let hote = '', chemin = '';
  try { const u = new URL(String((source && source.rss) || '')); hote = u.hostname; chemin = u.pathname; }
  catch (_) { return false; }
  return hote === 'news.google.com' && /^\/rss\/search/.test(chemin);
}

// ── Catégorie de fiabilité d'une source (18/12/2026) ──────────────────────
// Demande de YORO : « faire comme les grands, à petite échelle », sans tout
// vérifier lui-même. Chaque source reçoit une catégorie lisible :
//   officielle : État, ONU, organisation régionale (adresse .gov/.gouv,
//                un.org, reliefweb, ecowas, au.int… ou champ type explicite) ;
//   agence     : agence de presse nationale ;
//   media      : média reconnu (note 80 ou plus) ;
//   autre      : le reste.
// Une source officielle capable d'alerter confirme seule un fait ; sinon il
// faut deux sources distinctes capables d'alerter (recoupeParSourcesAlerte).
const CATEGORIES_SOURCE = { officielle: 'Source officielle', agence: 'Agence de presse nationale', media: 'Média reconnu', autre: 'Autre source' };
const OFFICIELLE_RE = /(^|[./])(gov|gouv|gob|govt)\.|\.(gov|gouv)(\.[a-z]{2})?(\/|$)|(^|\.)(un\.org|reliefweb\.int|unocha\.org|who\.int|unhcr\.org|ecowas\.int|au\.int|sadc\.int|igad\.int|eeas\.europa\.eu|travel\.state\.gov|diplomatie\.gouv\.fr|gov\.uk)(\/|$)/i;
const AGENCE_RE = /\b(agence\s+(ivoirienne|info|malienne|nig[ée]rienne|togolaise|s[ée]n[ée]galaise|mauritanienne|djiboutienne|burundaise|capverdienne|tchadienne|gabonaise|guin[ée]enne|congolaise|centrafricaine|b[ée]ninoise|de presse|d.information)|news agency|press agency|ag[eê]ncia de not[ií]cias|inforpress|stp-press|angop|lusa)\b/i;
function hoteDe(u) {
  const m = /^https?:\/\/([^/?#]+)/i.exec(String(u || ''));
  return m ? m[1].toLowerCase().replace(/^www\./, '') : '';
}
function categorieSource(source) {
  const s = source || {};
  if (s.type && CATEGORIES_SOURCE[s.type]) return s.type;
  const hotes = [hoteDe(s.url), hoteDe(s.rss)].filter(Boolean);
  if (hotes.some(h => OFFICIELLE_RE.test(h + '/'))) return 'officielle';
  if (AGENCE_RE.test(String(s.n || ''))) return 'agence';
  if ((Number(s.score) || 0) >= 80) return 'media';
  return 'autre';
}
// Confirmé sans analyste : deux sources distinctes capables d'alerter, ou une
// source officielle capable d'alerter.
function confirmeAutomatiquement(a, sourceDe, seuil) {
  if (!a || typeof sourceDe !== 'function') return false;
  if (recoupeParSourcesAlerte(a, sourceDe, seuil)) return true;
  const src = sourceDe(a.primary);
  return categorieSource(src) === 'officielle' && peutAlerter(src, seuil);
}

function peutAlerter(source, seuil) {
  if (!source) return false;
  if ((Number(source.score) || 0) < seuil) return false;
  return !estRequeteGoogleNews(source);
}

// ── Qui couvre un pays : presse du pays, agrégateur, presse étrangère ───────
//
// Demande du 09/12/2026 : s'inspirer des grands agrégateurs. Pour un fait,
// Ground News montre la répartition des médias qui le couvrent ; Google
// Actualités signale la « source locale », celle qui écrit d'habitude sur ce
// lieu. Transposé à un pays : parmi les sources qui ont publié sur lui dans la
// fenêtre, combien sont sa propre presse, combien un agrégateur (AllAfrica,
// qui republie au mieux une fois par jour), combien une presse étrangère ou
// régionale. Un pays lu par la seule presse étrangère paraît couvert alors
// qu'un incident de province n'y arrive qu'une fois repris par la presse
// nationale, s'il l'est : c'est l'ambiguïté que paysMuet() combat déjà, un
// cran plus fin.
//
// Ne note rien et ne touche pas au niveau : elle compte.
function typeSourcePays(source, cy) {
  if (!source) return 'etrangere';
  const ident = String(source.id || '') + ' ' + String(source.url || '') + ' ' + String(source.rss || '');
  if (/allafrica/i.test(ident)) return 'agregateur';
  return source.cy === cy ? 'locale' : 'etrangere';
}

// couvertureMediatique(articles, sourceDe, seuil) → { CY: {actus, sources,
// locales, agregateurs, etrangeres, alerte, derniereMs} }. `articles` : les
// actus déjà passées par la règle commune des modules ; `sourceDe(id)` : la
// source du registre. Un article fusionné compte chacune de ses sources.
function couvertureMediatique(articles, sourceDe, seuil) {
  const parPays = {};
  for (const a of Array.isArray(articles) ? articles : []) {
    if (!a || !a.cy || a.cy === 'INT') continue;
    const p = parPays[a.cy] || (parPays[a.cy] = { actus: 0, ids: new Set(), derniereMs: 0 });
    p.actus++;
    const ids = Array.isArray(a.srcs) && a.srcs.length ? a.srcs : [a.primary];
    ids.forEach(id => { if (id) p.ids.add(id); });
    const t = Number(a.pubDate) || 0;
    if (t > p.derniereMs) p.derniereMs = t;
  }
  const res = {};
  Object.keys(parPays).forEach(cy => {
    const p = parPays[cy];
    const c = { actus: p.actus, sources: p.ids.size, locales: 0, agregateurs: 0, etrangeres: 0, alerte: 0,
      derniereMs: p.derniereMs || null };
    p.ids.forEach(id => {
      const s = typeof sourceDe === 'function' ? sourceDe(id) : null;
      const t = typeSourcePays(s, cy);
      if (t === 'locale') c.locales++; else if (t === 'agregateur') c.agregateurs++; else c.etrangeres++;
      if (peutAlerter(s, seuil)) c.alerte++;
    });
    res[cy] = c;
  });
  return res;
}

// ── Cotation d'un fait pour le client ───────────────────────────────────────
//
// Décision du 20/10/2026 (profil pilote : responsable sûreté d'entreprise) :
// le client lit trois mots, pas la grille A-F/1-6 de l'analyste. Ils disent
// ce que l'outil sait réellement, rien de plus :
//   - confirmé     : recoupé par une seconde source distincte (fusion au
//                    dédoublonnage) — c'est la seule chose que `verified` veut
//                    dire dans ce produit ;
//   - probable     : une seule source, mais capable d'alerter (même règle que
//                    peutAlerter : note >= seuil, pas une recherche Google News) ;
//   - non confirmé : une seule source, sous le seuil.
// « Confirmé » ne veut PAS dire confirmé par une autorité : le bulletin
// l'écrit en toutes lettres sous la légende.
const COTATION_LIBELLES = { confirme: 'Confirmé', probable: 'Probable', non_confirme: 'Non confirmé',
  valide: 'Validé analyste', infirme: 'Infirmé par l\'analyste' };

// ── Validation d'un fait par un analyste ────────────────────────────────────
//
// Recommandation n° 2 du comparatif du 13/11/2026 : ce que vendent Factal,
// Seerist et Crisis24, c'est la signature humaine sur un fait. SentiqS avait
// la methode (cotation, confiance) mais aucun fait n'etait jamais valide par
// une personne. Decision du meme jour : YORO valide seul pendant le pilote,
// chaque matin avant le bulletin de 7 h GMT.
//
// L'analyste note avec la grille de l'Amiraute (lettre = fiabilite de la
// SOURCE, chiffre = credibilite de l'INFORMATION, les deux independants) ;
// le client ne lit que « Validé analyste » ou « Infirmé par l'analyste »,
// avec la grille en info-bulle. Une decision doit etre coherente avec sa
// note : confirmer exige une information 1 a 3, infirmer une information
// 4 ou 5. Le 6 (« veracite inconnue ») ne permet ni l'un ni l'autre : on ne
// valide pas ce qu'on ne sait pas juger, on le laisse a la cotation
// automatique.
const GRILLE_SOURCE = {
  A: 'Totalement fiable', B: 'Habituellement fiable', C: 'Assez fiable',
  D: 'Pas toujours fiable', E: 'Peu fiable', F: 'Fiabilité inconnue',
};
const GRILLE_INFO = {
  1: 'Confirmée par d\'autres sources', 2: 'Probablement vraie', 3: 'Possiblement vraie',
  4: 'Douteuse', 5: 'Improbable', 6: 'Véracité inconnue',
};
const INFO_PAR_DECISION = { confirme: ['1', '2', '3'], infirme: ['4', '5'] };
const VALIDATION_NOTE_MAX = 500;

// Cle stable d'un fait : pays + titre normalise. Pas l'identifiant de
// l'article, qui change quand deux articles fusionnent au dedoublonnage ou
// quand le cache est reconstruit : une validation doit survivre a ces
// operations, sinon elle disparait au cycle suivant sans que personne le voie.
function cleValidation(article) {
  const a = article || {};
  const texte = String(a.cy || '') + '|' + titreNormalise(a.title || '');
  let h = 0x811c9dc5;
  for (let i = 0; i < texte.length; i++) { h ^= texte.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return 'v' + h.toString(36);
}

function validationValide(v) {
  if (!v || typeof v !== 'object') return false;
  if (!INFO_PAR_DECISION[v.decision]) return false;
  if (!Object.prototype.hasOwnProperty.call(GRILLE_SOURCE, v.source)) return false;
  if (INFO_PAR_DECISION[v.decision].indexOf(String(v.info)) < 0) return false;
  if (!v.par || typeof v.par !== 'string') return false;
  if (!v.le || isNaN(Date.parse(v.le))) return false;
  if (v.note != null && (typeof v.note !== 'string' || v.note.length > VALIDATION_NOTE_MAX)) return false;
  return true;
}


// estRecoupe(a) : un fait est recoupé quand une AUTRE source le rapporte.
// Depuis le 26/11/2026, le dédoublonnage replie aussi les republications d'une
// même source et en garde la trace dans _fusionnes : compter toute trace comme
// un recoupement faisait coter « Confirmé » un article que son propre média
// avait publié deux fois, et lui ouvrait la voie du rouge (borneRougeRecoupe)
// et des critiques corroborés de getLiveAlertEvents. Rejeu du 09/12/2026 sur
// cinq fenêtres de 40 h des cumuls : un fait « Confirmé » sur sa seule
// republication (30/11). Une trace sans source connue (ancien cache) compte
// encore, comme avant.
function estRecoupe(a) {
  if (!a) return false;
  if (a.verified === true) return true;
  return Array.isArray(a._fusionnes) && a._fusionnes.some(f => !f || !f.primary || f.primary !== a.primary);
}

// Troisième borne du rouge, décidée le 11/12/2026 (délégation de l'éditeur,
// « cadrer avec la réalité sans alarmisme ») : un recoupement n'ouvre le rouge
// que s'il réunit DEUX sources distinctes capables d'alerter (peutAlerter :
// note au seuil, hors requête Google News). Mesure de la PR #229 : le Niger
// passait marron → rouge sur Libya Herald (72) recoupé par Libya Review (68),
// deux titres libyens dont l'un est noté « couverture seulement ». Un média à
// 68 corrobore la cotation (« Confirmé ») ; il ne fait pas franchir le rouge.
function sourcesAlertantesDuFait(a, sourceDe, seuil) {
  if (!a || typeof sourceDe !== 'function') return 0;
  const ids = new Set();
  if (a.primary) ids.add(a.primary);
  (Array.isArray(a._fusionnes) ? a._fusionnes : []).forEach(f => { if (f && f.primary) ids.add(f.primary); });
  let n = 0;
  ids.forEach(id => { if (peutAlerter(sourceDe(id), seuil)) n++; });
  return n;
}
function recoupeParSourcesAlerte(a, sourceDe, seuil) {
  return estRecoupe(a) && sourcesAlertantesDuFait(a, sourceDe, seuil) >= 2;
}

function cotationArticle(article, source, seuil, validation) {
  const a = article || {};
  // Validation par un analyste (13/11/2026) : quand elle existe et qu'elle est
  // bien formee, c'est elle qui parle au client, avant toute regle automatique.
  // Une validation mal formee est ignoree, jamais affichee a moitie.
  const v = validationValide(validation) ? validation : null;
  if (v) {
    const cleV = v.decision === 'confirme' ? 'valide' : 'infirme';
    return { cle: cleV, libelle: COTATION_LIBELLES[cleV], grille: v.source + v.info };
  }
  const recoupe = estRecoupe(a);
  // Une source officielle capable d'alerter confirme seule (18/12/2026).
  const officielle = categorieSource(source) === 'officielle' && peutAlerter(source, seuil);
  const cle = (recoupe || officielle) ? 'confirme' : (peutAlerter(source, seuil) ? 'probable' : 'non_confirme');
  return { cle, libelle: COTATION_LIBELLES[cle] };
}

// ── Pré-tri de la validation : ne montrer à l'analyste que ce qui demande
//    son jugement ─────────────────────────────────────────────────────────────
//
// Demande de YORO du 13/11/2026 : « la configuration doit alléger le travail ».
// Valider un à un tous les faits du jour serait une charge que personne ne
// tiendrait. Trois groupes, chacun avec sa règle écrite à l'écran :
//   jugement : tout fait critique, et tout fait élevé rapporté par une seule
//              source — c'est là qu'une erreur coûte le plus, dans les deux
//              sens (alerte manquée, alerte de trop) ;
//   lot      : fait élevé ou modéré déjà recoupé par une seconde source ET
//              porté par une source capable d'alerter — validable en un clic,
//              avec une grille proposée que l'analyste peut refuser ;
//   ecartes  : fait modéré rapporté par une seule source — il garde sa
//              cotation automatique, l'analyste n'a rien à faire. Le motif est
//              affiché : rien ne disparaît en silence.
// Un fait critique n'est JAMAIS validé en lot, même recoupé : un test l'exige.
const NIVEAUX_A_VALIDER = { crit: 0, high: 1, mod: 2 };
function trierPourValidation(arts, o) {
  const opts = o || {};
  const suivis = opts.paysSuivis || [];
  const seuil = opts.seuil;
  const sourceDe = opts.sourceDe || (() => null);
  const dejaValide = opts.validationDe || (() => null);
  const recent = opts.estRecent || (() => true);
  const rangPays = (a) => (suivis.indexOf(a.cy) === 0 ? 0 : 1);
  const ordre = (x, y) => rangPays(x) - rangPays(y)
    || NIVEAUX_A_VALIDER[x.level] - NIVEAUX_A_VALIDER[y.level] || (y.pubDate || 0) - (x.pubDate || 0);
  // 18/12/2026 — YORO ne peut pas tout vérifier : la file ne garde que le
  // doute. Un fait confirmé par deux sources distinctes capables d'alerter,
  // ou par une source officielle, passe seul (groupe auto). Un fait élevé à
  // source unique reste affiché « non confirmé », sans demander d'analyste.
  // Seul le critique douteux (une source, sources faibles) va au jugement.
  const r = { jugement: [], lot: [], ecartes: [], auto: [] };
  const sourceDeId = (id) => sourceDe({ primary: id });
  (arts || []).forEach((a) => {
    if (!a || a.flagged || !(a.level in NIVEAUX_A_VALIDER) || suivis.indexOf(a.cy) < 0) return;
    if (dejaValide(a) || !recent(a)) return;
    const recoupe = estRecoupe(a);
    const fiable = peutAlerter(sourceDe(a), seuil);
    if ((a.level === 'crit' || a.level === 'high') && confirmeAutomatiquement(a, sourceDeId, seuil)) r.auto.push(a);
    else if (a.level === 'crit') r.jugement.push(a);
    else if (a.level === 'high' && !recoupe) r.ecartes.push({ article: a, motif: 'Élevé, une seule source : affiché « non confirmé »' });
    else if (recoupe && fiable) r.lot.push(a);
    else if (recoupe) r.jugement.push(a);
    else r.ecartes.push({ article: a, motif: 'Modéré, une seule source : cotation automatique conservée' });
  });
  r.jugement.sort(ordre); r.lot.sort(ordre);
  r.ecartes.sort((x, y) => ordre(x.article, y.article));
  return r;
}

// ── Profils d'usage : la même base de faits, deux lectures ──────────────────
//
// Demande de YORO du 13/11/2026 : les faits vérifiés sont « à exploiter par
// les experts selon l'activité, sûreté ou financière ». Pas deux bases : un
// filtre de lecture sur les mêmes faits, avec les mêmes cotations.
//   surete  : incidents, menaces, humanitaire — ce qui touche aux personnes
//             et aux sites ;
//   finance : risque pays et continuité d'activité — économie, politique, et
//             tout fait qui touche aux flux (grève, blocage, port, douane,
//             carburant, devise, dette, sanctions), quelle que soit sa
//             catégorie.
const MOTS_FINANCE_RE = /\b(gr[eè]ves?|strikes?|blocus|bloqu\w*|blockades?|ports?|douanes?|customs|fiscal\w*|imp[oô]ts?|taxes?|tax|devises?|franc cfa|fcfa|inflation|carburants?|fuel|p[eé]nuries?|shortages?|sanctions?|eurobonds?|dettes?|debt|banques?|banks?|bourse|brvm|notation|investiss\w*|investments?|corridors?|logistique|logistics|fret|freight|cacao|cocoa|orpaill\w*|gold|p[eé]trole|oil|[eé]lections?|coup d.?[eé]tat|budgets?)\b/i;
const PROFILS_USAGE = {
  surete: { libelle: 'Sûreté', cats: ['securite', 'humanitaire'] },
  finance: { libelle: 'Finance', cats: ['economique', 'politique'] },
};
function correspondProfil(article, profil) {
  const p = PROFILS_USAGE[profil];
  if (!p) return true;
  const a = article || {};
  if (p.cats.indexOf(a.cat) >= 0) return true;
  // Agent d'impact sûreté (19/12/2026) : une actu économique ou politique qui
  // pèse sur la sûreté du pays entre aussi dans la Vue Sûreté.
  if (profil === 'surete') return !!impactSurete(a);
  if (profil === 'finance') return MOTS_FINANCE_RE.test(normaliserAccents(String(a.title || '')).toLowerCase())
    || MOTS_FINANCE_RE.test(String(a.title || ''));
  return false;
}

// ── Profil du compte, choisi à l'ouverture (19/12/2026) ─────────────────────
//
// YORO, 19/12 : « Fait la distinction entre les utilisateurs (sûreté,
// financier...), à préciser selon le choix d'abonnement à l'ouverture de
// l'appli », puis « Ajoute une vue "autres" qui doit être généraliste ».
// Audit des avis d'outils comparables (Dataminr, Seerist, International SOS) :
// le premier reproche est le bruit, des alertes sans rapport avec le métier.
// Le profil ne change ni les faits, ni les niveaux, ni les cotations : il
// choisit la vue du Flux à l'ouverture et les fenêtres qui s'ouvrent seules.
//   surete  : Flux « Vue Sûreté », toutes les fenêtres FLASH et ALERTE ;
//   finance : Flux « Vue Finance », tous les FLASH, une ALERTE seulement si
//             le fait touche la lecture Finance (le reste va à la carte INFOS
//             et reste dans le Flux) ;
//   autres  : vue généraliste, Flux complet, toutes les fenêtres.
const PROFILS_COMPTE = ['surete', 'finance', 'autres'];
function profilCompte(u) {
  const p = u && u.profilUsage;
  return PROFILS_COMPTE.indexOf(p) >= 0 ? p : null;
}
function vueFluxDuProfil(profil) {
  return profil === 'surete' || profil === 'finance' ? profil : 'tous';
}
function alerteOuvrePourProfil(article, profil) {
  const a = article || {};
  if (a.level === 'crit') return true;
  if (profil === 'finance') return correspondProfil(a, 'finance');
  return true;
}

// ── Agent d'impact sûreté (19/12/2026) ──────────────────────────────────────
// YORO, 19/12 : « En ce qui concerne la finance, met en place un agent ia
// sûreté en charge d'analyser particulièrement toute actu pour vérifier si
// cette actu a un impact sur la sûreté pays pour les insérer dans la partie
// destinée aux responsables sûreté. » Chaque actu économique ou politique est
// relue ; si elle décrit un fait qui pèse sur la sûreté (grève, manifestation,
// blocage d'axe, pénurie de carburant, coup d'État, couvre-feu, coupure
// d'internet, violences...), elle entre aussi dans la Vue Sûreté avec son
// motif écrit. Analyse par règles, gratuite et vérifiable (CLAUDE.md : coût
// nul, aucune API payante) : le motif dit toujours pourquoi. Le niveau, la
// cotation et la catégorie de l'actu ne changent pas.
const IMPACT_SURETE_REGLES = [
  { motif: 'coup d\'État ou mutinerie', en: 'coup or mutiny', re: /\b(coup d.?etat|putsch|putschistes?|mutineri\w*|mutins?|tentative de destabilisation|coup attempt|mutiny|junta seizes?)\b/ },
  { motif: 'couvre-feu ou état d\'urgence', en: 'curfew or state of emergency', re: /\b(couvre.?feu|etat d.?urgence|etat de siege|curfew|state of emergency|martial law|loi martiale)\b/ },
  { motif: 'violences', en: 'violence', re: /\b(attaques? (?:arm\w+|contre|d.?une?|de la|du|des)|attentats?|explosions?|fusillades?|affrontements?|heurts|violences? (?:politiques?|electorales?|post.?electorales?|intercommunautaires?|communautaires?)|clashes|killings?|gunmen|bombings?|shooting)\b/ },
  { motif: 'enlèvement', en: 'kidnapping', re: /\b(enlevements? d|enleve[es]? par|kidnapp\w*|rapts? d|abducted|abduction)\b/ },
  { motif: 'manifestation ou émeute', en: 'protest or riot', re: /\b(manifestations? (?:de colere|des?|du|contre|pour|a|dans|devant|dispersees?|reprimees?|interdites?|violentes?|spontanees?|publiques?)|manifestations? (?:a|dans) |manifestants?|marches? de protestation|emeutes?|emeutiers|soulevement|protests?|protesters?|riots?|unrest|demonstrations?|demonstrators?)\b/ },
  { motif: 'pillages', en: 'looting', re: /\b(pillages?|pilles?|saccag\w*|looting|looted)\b/ },
  { motif: 'grève', en: 'strike', re: /\b(greves?|grevistes?|preavis de greve|strikes?|walkout)\b/ },
  { motif: 'blocage d\'axe ou de site', en: 'road or site blockade', re: /\b(blocus|barrages? routiers?|routes? coupees?|axes? bloques?|bloquent|bloque l.?acces|blockades?|roadblocks?|blocked roads?|sit.?in)\b/ },
  { motif: 'pénurie', en: 'shortage or power cuts', re: /\b(penuries? (?:de|d.?|du)\s*(?:carburant|essence|gasoil|gaz|electricite|eau|pain|farine|riz|vivres)|fuel shortages?|fuel crisis|delestages?|load.?shedding)\b/ },
  { motif: 'fermeture de frontière', en: 'border closure', re: /\b(fermeture des? frontieres?|frontieres? fermees?|border clos\w*|closes? (?:its |the )?borders?)\b/ },
  { motif: 'coupure d\'internet', en: 'internet shutdown', re: /\b(coupure d.?internet|internet coupe|restriction des reseaux sociaux|internet shutdown|internet blackout|social media ban)\b/ },
  { motif: 'arrestations politiques', en: 'political arrests', re: /\b(arrestations? d.?opposants?|opposants? arretes?|arrestation du chef de l.?opposition|crackdown|opposition leaders? arrested)\b/ },
  { motif: 'tension électorale', en: 'electoral tension', re: /\b(crise post.?electorale|resultats? contestes?|contestation electorale|fraude electorale|post.?election violence|disputed (?:election|vote|results?))\b/ },
];
// Ce qui ressemble à un fait de sûreté sans en être un : fin ou suspension du
// mouvement, sens figuré, appel d'offres, commémoration.
const IMPACT_SURETE_EXCLUS = /\b(19\d\d|intox|fake news|riot act|not (?:a )?protest|clash(?:es)? with (?:an? )?(?:interviewer|journalist|reporter|host)|diaspora|abroad|a l.?etranger|awards?|ballon d.?or|manifestations? (?:de la verite|culturelles?|sportives?|festives?|religieuses?|d.?interet)|manifestations? of|cadre juridique|encadrant|projet (?:de loi|d.?ordonnance)|droit de greve|etat d.?urgence leve|fin de la greve|greves? (?:levees?|suspendues?|terminees?)|suspend\w* (?:la |leur |sa )?(?:greve|manifestation)|leve l.?etat d.?urgence|levee de l.?etat d.?urgence|lifts? (?:the )?curfew|manifestations? d.?interet|coup d.?etat (?:constitutionnel|institutionnel|electoral)|constitutional coup|anniversaire|commemor\w*|il y a \d+ ans|years? ago|retro\w*)\b/;
// Un démenti (« Non, aucun affrontement n'est attesté ») n'est pas un fait.
const IMPACT_SURETE_DEMENTI = /(\bnon, |\baucune? \S.{0,80}\b(?:attestee?s?|confirmee?s?|avere(?:e|s)?)\b|\bfaux\b|\bfake\b)/;
const CATS_A_RELIRE = ['economique', 'politique'];
// Seul le TITRE est lu : mesuré le 19/12/2026 sur 2 737 actus économiques et
// politiques d'octobre à décembre, le résumé ajoutait surtout du bruit (bilans
// cités en passant, sens figurés).
function impactSurete(article) {
  const a = article || {};
  if (CATS_A_RELIRE.indexOf(a.cat) < 0) return null;
  const brut = String(a.title || '').replace(/[\u2018\u2019\u02bc]/g, "'");
  const t = neutraliserSensMarchand(normaliserAccents(brut).toLowerCase());
  if (IMPACT_SURETE_EXCLUS.test(t) || IMPACT_SURETE_DEMENTI.test(t)) return null;
  for (const r of IMPACT_SURETE_REGLES) if (r.re.test(t)) return { motif: r.motif, en: r.en };
  return null;
}

// ── Lieu du fait hors d'Afrique (27/12/2026) ───────────────────────────────
// YORO : « ne pas afficher Mali pour un fait rapporté par un média du Mali qui
// a lieu dans un autre pays » ; « si pas en Afrique, indique International et
// par la suite le pays ». Un séisme à Sulawesi relayé par Bamada sortait
// CRITIQUE au Mali : la liste hors périmètre n'avait ni « indonésienne » ni
// « Sulawesi ». Chaque ligne : code | nom FR | nom EN | LIEUX (le fait s'y
// passe) | GENTILÉS (formes de base ; féminin et pluriel ajoutés).
// Sont écartés les homonymes africains ou mots courants : Nice, Tours, Bali
// (Cameroun), Victoria, Santiago (Cap-Vert), Tripoli, Grenade, Orange.
const PAYS_MONDE = [
  'FR|France|France|france,paris,marseille,lyon,toulouse,bordeaux,lille,strasbourg,nantes,mayotte,martinique,guadeloupe,nouvelle-caledonie,franca|francais,macron,psg',
  'BE|Belgique|Belgium|belgique,belgium,bruxelles,brussels,anvers,charleroi,bruxelas,belgica|belge,belgian',
  'CH|Suisse|Switzerland|suisse,switzerland,geneve,geneva,zurich,lausanne,davos,suiza,suica|helvetique,swiss',
  'DE|Allemagne|Germany|allemagne,germany,alemanha,berlin,munich,francfort,hambourg,alemania,berlim|allemand,german,alemao,aleman,merz,bayern',
  'GB|Royaume-Uni|United Kingdom|royaume-uni,united kingdom,angleterre,england,ecosse,scotland,pays de galles,londres,london,manchester,birmingham,liverpool,wales,reino unido,inglaterra,gra-bretanha,gran bretana,escocia|britannique,british,ecossais,anglais,english,welsh,scottish,starmer,epl,premier league,arsenal,chelsea,man united,man city,tottenham,everton,fulham,brighton,aston villa,sunderland,bournemouth,leeds,west ham,king charles,roi charles',
  'IE|Irlande|Ireland|irlande,ireland,dublin|irlandais,irish',
  'ES|Espagne|Spain|espagne,spain,madrid,barcelone,barcelona,iles canaries,canaries,espanha,espana,madri|espagnol,spanish,espanhol,espanhola,espanol,laliga,la liga,levante,barca,atletico madrid',
  'PT|Portugal|Portugal|portugal,lisbonne,lisbon,lisboa|portugais,portuguese',
  'IT|Italie|Italy|italie,italy,rome,milan,naples,turin,sicile,lampedusa,venise,roma|italien,italian,juventus,inter milan',
  'NL|Pays-Bas|Netherlands|pays-bas,netherlands,hollande,amsterdam,la haye,the hague,rotterdam,holanda,paises bajos,paises baixos|neerlandais,dutch',
  'AT|Autriche|Austria|autriche,austria,vienne,vienna|autrichien,austrian',
  'SE|Suède|Sweden|suede,sweden,stockholm,suecia|suedois,swedish',
  'NO|Norvège|Norway|norvege,norway,oslo,noruega|norvegien,norwegian',
  'DK|Danemark|Denmark|danemark,denmark,copenhague,groenland,greenland,dinamarca|danois,danish',
  'FI|Finlande|Finland|finlande,finland,helsinki,finlandia|finlandais,finnish',
  'IS|Islande|Iceland|islande,iceland|islandais,icelandic',
  'PL|Pologne|Poland|pologne,poland,varsovie,warsaw,polonia|polonais,polish',
  'CZ|Tchéquie|Czechia|tchequie,czechia,prague|tcheque,czech',
  'SK|Slovaquie|Slovakia|slovaquie,slovakia|slovaque',
  'HU|Hongrie|Hungary|hongrie,hungary,budapest,hungria|hongrois,hungarian',
  'RO|Roumanie|Romania|roumanie,romania,bucarest,romenia,rumania|roumain,romanian',
  'BG|Bulgarie|Bulgaria|bulgarie,bulgaria|bulgare,bulgarian',
  'GR|Grèce|Greece|grece,greece,athenes,athens,grecia|grec,greek,grego',
  'HR|Croatie|Croatia|croatie,croatia,croacia|croate',
  'RS|Serbie|Serbia|serbie,serbia,belgrade,servia|serbe,serbian',
  'BA|Bosnie|Bosnia|bosnie,bosnia,sarajevo|bosniaque',
  'AL|Albanie|Albania|albanie,albania,tirana|albanais',
  'UA|Ukraine|Ukraine|ukraine,kiev,kyiv,kharkiv,odessa,donetsk,zaporijjia,crimee,ucrania|ukrainien,ukrainian,zelensky',
  'RU|Russie|Russia|russie,russia,russian federation,moscou,moscow,saint-petersbourg,sotchi,siberie,kremlin,rusia,moscovo,moscu|russe,russian,russo,ruso,poutine,putin',
  'BY|Biélorussie|Belarus|bielorussie,belarus,minsk|bielorusse,belarusian',
  'CY|Chypre|Cyprus|chypre,cyprus,chipre|chypriote',
  'MT|Malte|Malta|malte,malta|maltais',
  'VA|Vatican|Vatican|vatican,saint-siege|',
  'US|États-Unis|United States|etats-unis,united states,usa,washington,new york,los angeles,chicago,miami,houston,atlanta,californie,california,texas,milwaukee,maison blanche,white house,pentagone,pentagon,estados unidos,casa blanca,casa branca,nova iorque|americain,american,norte-americano,norte americano,estadounidense,trump,biden,sixers,lakers',
  'CA|Canada|Canada|canada,ottawa,toronto,montreal,quebec,vancouver|canadien,canadian,quebecois',
  'MX|Mexique|Mexico|mexique,mexico|mexicain,mexican',
  'BR|Brésil|Brazil|bresil,brazil,brasil,brasilia,sao paulo,rio de janeiro|bresilien,brazilian,brasileiro,brasileno,lula',
  'AR|Argentine|Argentina|argentine,argentina,buenos aires|argentin,argentinian',
  'CL|Chili|Chile|chili,chile|chilien,chilean',
  'CO|Colombie|Colombia|colombie,colombia,bogota,medellin|colombien,colombian',
  'PE|Pérou|Peru|perou,peru|peruvien,peruvian',
  'VE|Venezuela|Venezuela|venezuela,caracas|venezuelien,venezuelan',
  'EC|Équateur|Ecuador|ecuador,quito,guayaquil,equador|equatorien,ecuadorian',
  'BO|Bolivie|Bolivia|bolivie,bolivia|bolivien',
  'PY|Paraguay|Paraguay|paraguay,paraguai|',
  'UY|Uruguay|Uruguay|uruguay,montevideo,uruguai|uruguayen',
  'CU|Cuba|Cuba|cuba,la havane,guantanamo|cubain,cuban',
  'HT|Haïti|Haiti|haiti,port-au-prince|haitien,haitian',
  'DO|République dominicaine|Dominican Republic|republique dominicaine,dominican republic,republica dominicana|',
  'JM|Jamaïque|Jamaica|jamaique,jamaica,kingston|jamaicain,jamaican',
  'PA|Panama|Panama|panama|panameen',
  'CR|Costa Rica|Costa Rica|costa rica|costaricain',
  'GT|Guatemala|Guatemala|guatemala|guatemalteque',
  'HN|Honduras|Honduras|honduras|hondurien',
  'NI|Nicaragua|Nicaragua|nicaragua|nicaraguayen',
  'SV|Salvador|El Salvador|salvador,el salvador|salvadorien',
  'CN|Chine|China|chine,china,pekin,beijing,shanghai,shenzhen,guangzhou,wuhan,hong kong,hong-kong,xinjiang,tibet,pequim,pequin|chinois,chinese,xi jinping',
  'TW|Taïwan|Taiwan|taiwan,taipei|taiwanais,taiwanese',
  'JP|Japon|Japan|japon,japan,tokyo,osaka,fukushima,japao,toquio|japonais,japanese',
  'KR|Corée du Sud|South Korea|coree du sud,south korea,seoul,coreia do sul,corea del sur|sud-coreen,south korean,coreen,korean',
  'KP|Corée du Nord|North Korea|coree du nord,north korea,pyongyang,coreia do norte,corea del norte|nord-coreen,north korean',
  'IN|Inde|India|inde,india,new delhi,delhi,mumbai,bombay,calcutta,bangalore,cachemire,kashmir|indien,indian,modi',
  'PK|Pakistan|Pakistan|pakistan,islamabad,karachi,lahore,peshawar,baloutchistan,paquistao|pakistanais,pakistani',
  'BD|Bangladesh|Bangladesh|bangladesh,dacca,dhaka|bangladais,bangladeshi',
  'LK|Sri Lanka|Sri Lanka|sri lanka,colombo|sri-lankais',
  'NP|Népal|Nepal|nepal,katmandou,kathmandu|nepalais,nepalese',
  'AF|Afghanistan|Afghanistan|afghanistan,kaboul,kabul,kandahar,afeganistao,afganistan|afghan',
  'IR|Iran|Iran|iran,teheran,tehran,detroit d ormuz,strait of hormuz,irao|iranien,iranian,khamenei',
  'IQ|Irak|Iraq|irak,iraq,bagdad,baghdad,mossoul,erbil,kurdistan,iraque|irakien,iraqi',
  'SY|Syrie|Syria|syrie,syria,damas,damascus,alep,aleppo,idlib,siria|syrien,syrian,golan',
  'LB|Liban|Lebanon|liban,lebanon,beyrouth,beirut,libano|libanais,lebanese,hezbollah',
  'IL|Israël|Israel|israel,tel-aviv,tel aviv,jerusalem|israelien,israeli,netanyahu,sioniste',
  'PS|Palestine|Palestine|palestine,gaza,cisjordanie,west bank,ramallah,rafah,khan younes|palestinien,palestinian,hamas',
  'JO|Jordanie|Jordan|jordanie,amman,jordania|jordanien,jordanian',
  'SA|Arabie saoudite|Saudi Arabia|arabie saoudite,saudi arabia,riyad,riyadh,djeddah,jeddah,la mecque,mecca,arabia saudita|saoudien,saudi',
  'YE|Yémen|Yemen|yemen,sanaa,aden,iemen|yemenite,yemeni,houthi',
  'OM|Oman|Oman|oman,mascate|omanais',
  'AE|Émirats arabes unis|United Arab Emirates|emirats arabes unis,united arab emirates,emirats,uae,dubai,abou dhabi,abu dhabi|emirati',
  'QA|Qatar|Qatar|qatar,doha,catar|qatari',
  'KW|Koweït|Kuwait|koweit,kuwait|koweitien,kuwaiti',
  'BH|Bahreïn|Bahrain|bahrein,bahrain|bahreini,bahraini',
  'TR|Turquie|Turkey|turquie,turkey,turkiye,ankara,istanbul,antalya,turquia|turc,turkish,erdogan',
  'ID|Indonésie|Indonesia|indonesie,indonesia,sulawesi,sumatra,ile de java,java island,kalimantan,papouasie occidentale|indonesien,indonesian',
  'MY|Malaisie|Malaysia|malaisie,malaysia,kuala lumpur,malasia|malaisien,malaysian',
  'SG|Singapour|Singapore|singapour,singapore|singapourien',
  'TH|Thaïlande|Thailand|thailande,thailand,bangkok,phuket,tailandia|thailandais,thai',
  'VN|Vietnam|Vietnam|vietnam,viet nam,hanoi,ho chi minh,vietname|vietnamien,vietnamese',
  'KH|Cambodge|Cambodia|cambodge,cambodia,phnom penh|cambodgien,cambodian',
  'LA|Laos|Laos|laos|laotien',
  'MM|Birmanie|Myanmar|birmanie,myanmar,rangoun,yangon,birmania|birman',
  'PH|Philippines|Philippines|philippines,manille,manila,mindanao,filipinas|philippin,filipino',
  'MN|Mongolie|Mongolia|mongolie,mongolia|mongol',
  'KZ|Kazakhstan|Kazakhstan|kazakhstan,astana,cazaquistao|kazakh',
  'UZ|Ouzbékistan|Uzbekistan|ouzbekistan,uzbekistan,tachkent|ouzbek',
  'AZ|Azerbaïdjan|Azerbaijan|azerbaidjan,azerbaijan,bakou,baku|azerbaidjanais',
  'AM|Arménie|Armenia|armenie,armenia,erevan|armenien',
  'GE|Géorgie|Georgia|georgie,tbilissi,tbilisi|georgien',
  'MD|Moldavie|Moldova|moldavie,moldova|moldave',
  'LT|Lituanie|Lithuania|lituanie,lithuania,vilnius|lituanien',
  'LV|Lettonie|Latvia|lettonie,latvia,riga|letton',
  'EE|Estonie|Estonia|estonie,estonia,tallinn|estonien',
  'AU|Australie|Australia|australie,australia,sydney,melbourne,canberra,brisbane,bondi|australien,australian',
  'NZ|Nouvelle-Zélande|New Zealand|nouvelle-zelande,new zealand,nova zelandia,nueva zelanda|neo-zelandais',
  'PG|Papouasie-Nouvelle-Guinée|Papua New Guinea|papouasie-nouvelle-guinee,papouasie,papua new guinea|',
  'MV|Maldives|Maldives|maldives|',
  'LU|Luxembourg|Luxembourg|luxembourg|luxembourgeois',
  'MC|Monaco|Monaco|monaco|monegasque',
  'AD|Andorre|Andorra|andorre,andorra|andorran',
  'SI|Slovénie|Slovenia|slovenie,slovenia|slovene,slovenian',
  'MK|Macédoine du Nord|North Macedonia|macedoine du nord,north macedonia,macedoine|macedonien',
  'ME|Monténégro|Montenegro|montenegro|montenegrin',
  'XK|Kosovo|Kosovo|kosovo|kosovar',
  'BT|Bhoutan|Bhutan|bhoutan,bhutan|bhoutanais',
  'TM|Turkménistan|Turkmenistan|turkmenistan|turkmene',
  'KG|Kirghizistan|Kyrgyzstan|kirghizistan,kyrgyzstan|kirghize',
  'TJ|Tadjikistan|Tajikistan|tadjikistan,tajikistan|tadjik',
  'FJ|Fidji|Fiji|fidji,fiji|fidjien',
  'TT|Trinité-et-Tobago|Trinidad and Tobago|trinite-et-tobago,trinidad|',
  'BS|Bahamas|Bahamas|bahamas|',
  'BB|Barbade|Barbados|barbade,barbados|',
  'GY|Guyana|Guyana|guyana|',
  'SR|Suriname|Suriname|suriname|',
  'BN|Brunei|Brunei|brunei|',
  'TL|Timor oriental|East Timor|timor oriental,east timor,timor-leste|',
  'VU|Vanuatu|Vanuatu|vanuatu|',
].map((l) => { const c = l.split('|'); return { code: c[0], fr: c[1], en: c[2], lieux: c[3].split(','), gentiles: c[4] ? c[4].split(',') : [] }; });

const REGIONS_MONDE = [
  [/\b(union europeenne|european union|uniao europeia|union europea|bruxelles et les 27)\b/, 'Union européenne', 'European Union'],
  [/\b(europe\w*|europa|balkans)\b/, 'Europe', 'Europe'],
  [/\b(moyen orient|proche orient|middle east|oriente medio)\b/, 'Moyen-Orient', 'Middle East'],
  [/\b(asie\w*|asia|asian|indo pacifique|indo pacific)\b/, 'Asie', 'Asia'],
  [/\b(amerique latine|latin america|ameriques|americas)\b/, 'Amérique latine', 'Latin America'],
  [/\b(caraibes|caribbean)\b/, 'Caraïbes', 'Caribbean'],
  [/\b(oceanie|oceania|pacifique sud|south pacific)\b/, 'Océanie', 'Oceania'],
];
function regionHorsAfrique(texte) {
  const t = _plierLieu(texte);
  const r = REGIONS_MONDE.find((x) => x[0].test(t));
  return r ? { fr: r[1], en: r[2] } : null;
}
// Féminin et pluriel d'un gentilé masculin (« indonésien » → « indonésienne »).
function formesGentile(g) {
  const f = [g, g + 's'];
  if (/(ien|een|yen)$/.test(g)) f.push(g + 'ne', g + 'nes');
  else if (/[^aeiou]c$/.test(g)) f.push(g.slice(0, -1) + 'que', g.slice(0, -1) + 'ques');
  else if (/grec$/.test(g)) f.push('grecque', 'grecques');
  else if (/(ais|ois|and|ain|in|ol|an|al)$/.test(g)) { f.push(g + 'e', g + 'es'); if (/(ol|al)$/.test(g)) f.push(g + 'le', g + 'les'); }
  return f;
}
// Expressions qui contiennent un de ces mots sans désigner un lieu du fait.
const FAUX_LIEUX_RE = /\b(ocean indien|indian ocean|paris sportifs?|paris en ligne|en francais|en anglais|en chinois|langue (francaise|anglaise|chinoise)|salade russe|grippe espagnole|gris bordeaux|(ghana|nigeria|kenya|kenyan|uganda|zambia|tanzania|egyptian|ethiopian|malta guinness|rock) premier league|lille piedjou|accords? de (paris|geneve)|club de paris)\b/g;
const _plierLieu = (s) => normaliserAccents(String(s || '')).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
let _indexMonde = null;
function indexMonde() {
  if (_indexMonde) return _indexMonde;
  _indexMonde = { lieux: new Map(), gentiles: new Map(), max: 1 };
  const poser = (m, terme, p) => {
    const k = _plierLieu(terme);
    if (!k || m.has(k)) return;
    m.set(k, p);
    _indexMonde.max = Math.max(_indexMonde.max, k.split(' ').length);
  };
  PAYS_MONDE.forEach((p) => {
    p.lieux.forEach((t) => poser(_indexMonde.lieux, t, p));
    p.gentiles.forEach((g) => formesGentile(g).forEach((t) => poser(_indexMonde.gentiles, t, p)));
  });
  return _indexMonde;
}
// « l'île indonésienne », « le parlement israélien » : le gentilé qualifie un
// lieu ou une institution, donc le fait est là-bas. « Un Chinois arrêté » ne
// dit rien du lieu.
const APPUI_GENTILE_RE = /\b(ile|iles|ville|capitale|province|region|etat|gouvernement|parlement|armee|police|justice|president|presidente|city|island|government|parliament|army|capital)$/;
const APPUI_GENTILE_EN_RE = /^(island|city|capital|government|parliament|army|police|province|region|court|president)\b/;
const LOCATIF_RE = /\b(en|au|aux|a|dans|sur|in|at|near|pres de|au large de)( (le|la|les|l|the))?$/;
let _memoMonde = new Map();
// paysHorsAfrique(texte, large) : { code, fr, en, lieu, locatif } du premier
// pays hors d'Afrique que le texte situe, sinon null. lieu=false : seul un
// gentilé. large=true (affichage seulement) : un gentilé ou un dirigeant seul
// suffit à nommer le pays.
function paysHorsAfrique(texte, large) {
  const brut = String(texte || '');
  const cle = (large ? '+' : '-') + brut;
  let r = _memoMonde.get(cle);
  if (r !== undefined) return r;
  const idx = indexMonde();
  const t = _plierLieu(brut).replace(FAUX_LIEUX_RE, ' ').replace(/\s+/g, ' ');
  const mots = t.split(' ');
  let lieu = null, lieuLoc = null, gentile = null;
  for (let i = 0; i < mots.length; i++) {
    for (let n = Math.min(idx.max, mots.length - i); n > 0; n--) {
      const k = mots.slice(i, i + n).join(' ');
      const avant = mots.slice(Math.max(0, i - 3), i).join(' ');
      const l = idx.lieux.get(k);
      if (l) {
        if (/\b((avec|vers)( (le|la|les|l))?|route des)$/.test(avant)) { i += n - 1; break; }
        if (LOCATIF_RE.test(avant)) lieuLoc = lieuLoc || l; else lieu = lieu || l;
        i += n - 1; break;
      }
      const g = idx.gentiles.get(k);
      if (g) {
        if (!gentile && (large || APPUI_GENTILE_RE.test(avant) || APPUI_GENTILE_EN_RE.test(mots.slice(i + n, i + n + 1).join(' ')))) gentile = g;
        i += n - 1; break;
      }
    }
  }
  const p = lieuLoc || lieu || gentile;
  r = p ? { code: p.code, fr: p.fr, en: p.en, lieu: !!(lieuLoc || lieu), locatif: !!lieuLoc } : null;
  if (_memoMonde.size >= MEMO_TITRE_MAX) _memoMonde.clear();
  _memoMonde.set(cle, r);
  return r;
}
// ── Réglages d'alerte du compte (19/12/2026, audit des avis) ──────────────
// YORO, 19/12 : « Met en œuvre les recommandations de l'audit ». Les avis
// d'outils comparables reprochent les alertes « hors de ma zone »
// (International SOS, Citizen) et l'absence de filtre « pas pour moi »
// (Ground News). Ces réglages ne touchent ni aux faits, ni aux niveaux, ni
// aux cotations : ils décident seulement de ce qui s'ouvre en fenêtre et de
// ce que le Flux de CE compte affiche.
//   paysAlerte : liste de codes pays ; vide = tous les pays. Un fait d'un
//                autre pays ne s'ouvre pas en fenêtre (il reste dans le Flux
//                et compte dans la carte INFOS).
//   masques    : { faits:[id...], sources:[id...] } choisis par le compte.
function paysAlerteOk(article, pays) {
  if (!Array.isArray(pays) || !pays.length) return true;
  const cy = (article || {}).cy;
  return pays.indexOf(cy) >= 0;
}
function estMasquePourCompte(article, masques) {
  const a = article || {}, m = masques || {};
  if (Array.isArray(m.faits) && m.faits.indexOf(a.id) >= 0) return true;
  if (Array.isArray(m.sources) && a.primary && m.sources.indexOf(a.primary) >= 0) return true;
  return false;
}
// Rythme des ALERTES (élevées) : une à une, ou en résumé matin et soir. Les
// FLASH (critiques) s'ouvrent toujours tout de suite. Par défaut : une à une
// pour Sûreté, résumé pour Finance et Autres (audit : la surcharge est le
// premier reproche, 11 avis sur 119).
const RYTHMES_ALERTE = ['direct', 'resume'];
function rythmeAlertes(u, profil) {
  const r = u && u.rythmeAlertes;
  if (RYTHMES_ALERTE.indexOf(r) >= 0) return r;
  return profil === 'finance' || profil === 'autres' ? 'resume' : 'direct';
}

// ── Mes sites (20/12/2026, audit face aux grands outils) ───────────────────
// YORO, 19/12 : « Appliquées recommandations Audit possible dans
// l'immédiat ». Crisis24 et Everbridge relient chaque alerte aux sites et aux
// personnes du client (carte, périmètre autour des sites). Version simple et
// gratuite : le compte nomme ses villes, sites ou axes ; un fait qui en nomme
// un porte « Près de : X ». Option « seulement près de mes sites » : les
// ALERTE qui n'en nomment aucun ne s'ouvrent plus en fenêtre ni en
// notification ; les FLASH arrivent TOUJOURS (un coup d'État ou une attaque
// d'ampleur ne cite pas forcément la ville du client). Rien ne change aux
// faits, aux niveaux ni aux cotations : c'est un filtre d'annonce.
const SITES_MAX = 20;
function normaliserLieu(s) {
  return normaliserAccents(String(s || '')).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}
function sitesDuCompte(u) {
  const brut = u && Array.isArray(u.sitesAlerte) ? u.sitesAlerte : [];
  const vus = new Set();
  const out = [];
  brut.forEach((s) => {
    const nom = String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, 60);
    const cle = normaliserLieu(nom);
    if (cle.length < 2 || vus.has(cle)) return;
    vus.add(cle);
    out.push(nom);
  });
  return out.slice(0, SITES_MAX);
}
// Premier site nommé par le fait (titre, puis début du texte), en mot entier,
// sans accents ni casse : « Abidjan » trouve « ABIDJAN », pas « Abidjanais ».
function siteConcerne(article, sites) {
  if (!Array.isArray(sites) || !sites.length) return null;
  const a = article || {};
  const texte = ' ' + normaliserLieu(String(a.title || '') + ' ' + String(typeof a.analysis === 'string' ? a.analysis.slice(0, 400) : '')) + ' ';
  for (const s of sites) {
    const cle = normaliserLieu(s);
    if (cle.length >= 2 && texte.indexOf(' ' + cle + ' ') >= 0) return s;
  }
  return null;
}
function alerteOuvrePourSites(article, sites, seulement) {
  if (!seulement || !Array.isArray(sites) || !sites.length) return true;
  if ((article || {}).level === 'crit') return true;
  return !!siteConcerne(article, sites);
}

// ── Alertes appli fermée (20/12/2026, audit face aux grands outils) ────────
// Le premier écart relevé face à Dataminr, Crisis24 ou Everbridge : aucune
// alerte n'arrivait quand l'appli était fermée. Le job de collecte pousse
// désormais une notification (Firebase Cloud Messaging, gratuit) pour chaque
// nouveau FLASH ou ALERTE, avec EXACTEMENT les réglages qui décident des
// fenêtres dans la page : pays d'alerte, profil, faits et sources masqués,
// rythme (résumé = FLASH seuls), Mes sites. Fonctions pures, partagées par la
// page et par le job (scripts/lib/alertes-push.js).
//
// reglages : le champ data du profil Firestore (mêmes noms que la page).
function alertesPushPourCompte(alertes, reglages) {
  const r = reglages || {};
  const profil = PROFILS_COMPTE.indexOf(r.profilUsage) >= 0 ? r.profilUsage : null;
  const rythme = rythmeAlertes({ rythmeAlertes: r.rythmeAlertes }, profil);
  const masques = {
    faits: Array.isArray(r.faitsMasques) ? r.faitsMasques : [],
    sources: Array.isArray(r.sourcesMasquees) ? r.sourcesMasquees : [],
  };
  const pays = Array.isArray(r.paysAlerte) ? r.paysAlerte.filter((c) => typeof c === 'string') : [];
  const sites = sitesDuCompte(r);
  return (alertes || []).filter((a) => a && a.id && (a.level === 'crit' || a.level === 'high')
    && paysAlerteOk(a, pays)
    && alerteOuvrePourProfil(a, profil)
    && !estMasquePourCompte(a, masques)
    && alerteOuvrePourSites(a, sites, r.alertesSitesSeulement === true)
    && (a.level === 'crit' || rythme !== 'resume'));
}
// Le compte peut-il recevoir des alertes ? Même règle que l'accès au cache
// partagé (firestore.rules, accesEnCours) : compte actif ; « accès valide
// jusqu'au » posé par l'admin ; forfait payant ; essai gratuit compté au jour
// près (jour de création + 8 jours). Un essai échu ne reçoit plus rien.
function accesAlertesPush(profilDoc, maintenantMs) {
  const p = profilDoc || {};
  const d = p.data || {};
  const now = maintenantMs || Date.now();
  if (p.status !== 'active') return false;
  if (p.role === 'admin') return true;
  const jour = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };
  if (typeof d.accesJusquau === 'string') { const j = jour(d.accesJusquau); return !isNaN(j) && now < j + 86400000; }
  if (['standard', 'pro', 'entreprise'].indexOf(d.plan) >= 0) return true;
  const c = jour(d.createdAt);
  return !isNaN(c) && now < c + 8 * 86400000;
}
// Messages à pousser pour une langue : un fait = une notification
// (« FLASH · Pays », le titre, la cotation) ; plusieurs du même type = une
// notification groupée qui ouvre la vue Alertes. Un fait sans titre dans la
// langue du compte n'est pas annoncé (règle de YORO du 19/12/2026 : jamais
// une actu dans une autre langue que celle de l'appli).
function messagesPush(alertes, langue) {
  const en = langue === 'en';
  const lisibles = (alertes || []).filter((a) => a && a.titres && a.titres[en ? 'en' : 'fr']);
  const out = [];
  [['crit', 'FLASH', 'FLASH', 'FLASH', 'FLASHES'], ['high', 'ALERTE', 'ALERTES', 'ALERT', 'ALERTS']].forEach(([niv, fr1, frN, en1, enN]) => {
    const liste = lisibles.filter((a) => a.level === niv);
    if (!liste.length) return;
    const nomPays = (a) => (a.pays && (en ? a.pays.en : a.pays.fr)) || a.cy || '';
    if (liste.length === 1) {
      const a = liste[0];
      const cot = a.cotations ? (en ? a.cotations.en : a.cotations.fr) : '';
      out.push({
        titre: (en ? en1 : fr1) + ' · ' + nomPays(a),
        corps: a.titres[en ? 'en' : 'fr'] + (cot ? '\n' + cot : ''),
        tag: 'sentiqs-' + a.id, id: a.id, vue: '', crit: niv === 'crit',
      });
      return;
    }
    const noms = [];
    liste.forEach((a) => { const n = nomPays(a); if (n && noms.indexOf(n) < 0) noms.push(n); });
    const pays = noms.slice(0, 4).join(', ') + (noms.length > 4 ? '…' : '');
    const apercu = liste.slice(0, 2).map((a) => a.titres[en ? 'en' : 'fr']).join('\n');
    const reste = liste.length - 2;
    out.push({
      titre: liste.length + ' ' + (en ? enN : frN) + (pays ? ' · ' + pays : ''),
      corps: apercu + (reste > 0 ? '\n' + (en ? '+' + reste + ' more' : '+' + reste + ' autre' + (reste > 1 ? 's' : '')) : ''),
      tag: 'sentiqs-groupe-' + niv, id: '', vue: 'alertes', crit: niv === 'crit',
    });
  });
  return out;
}

// ── Délai de collecte (20/12/2026, audit face aux grands outils) ───────────
// Délai médian entre la publication d'une actu et sa première vue par
// SentiqS (champ `vu`, noté par le job : scripts/lib/premiere-vue.js), sur
// les 24 dernières heures. Une date de publication dans le futur (fuseau mal
// déclaré par le média) compte pour zéro ; un écart de plus de 24 h (date
// erronée, ancien article republié) est écarté. null sous 10 actus : un
// chiffre sur trois actus ne dit rien.
function delaiCollecte(articles, maintenantMs) {
  const now = maintenantMs || Date.now();
  const ecarts = [];
  (articles || []).forEach((a) => {
    if (!a || typeof a.vu !== 'number' || !a.pubDate) return;
    if (now - a.vu > 24 * 3600 * 1000) return;
    const e = a.vu - a.pubDate;
    if (e > 24 * 3600 * 1000) return;
    ecarts.push(Math.max(0, e));
  });
  if (ecarts.length < 10) return null;
  ecarts.sort((x, y) => x - y);
  const m = ecarts.length % 2 ? ecarts[(ecarts.length - 1) / 2] : (ecarts[ecarts.length / 2 - 1] + ecarts[ecarts.length / 2]) / 2;
  return { medianeMin: Math.round(m / 60000), n: ecarts.length };
}

// ── Exposition ─────────────────────────────────────────────────────────────
// Navigateur : les noms deviennent globaux, exactement comme lorsqu'ils
// etaient declares dans le script inline. Node : export CommonJS pour les
// tests. Aucun appelant n'a eu a changer.
// ── Sens marchands des mots d'atteinte (18/12/2026) ─────────────────────────
// YORO, 18/12 : « Grave erreur dans les notes, pour enlèvement de cacao, l'IA a
// conclu à risque d'enlèvements de personnes en mission. » Dans la filière
// cacao, l'« enlèvement » des stocks est leur chargement chez le producteur
// (« opération d'enlèvement des stocks résiduels », CNMA-CI, Lidopa, déc. 2026,
// classé CRITIQUE et lu comme un rapt). Même chose pour les marchandises au
// port, les ordures, le bétail volé (« rapt de bétail »), et « prendre en
// otage » des usagers lors d'une grève.
// Entrée : texte en minuscules SANS accents. Sortie : le même texte où ces
// sens sont retirés. Un enlèvement de personnes (« enlèvement de quatre
// enseignants », « planteur enlevé ») n'est jamais touché : quand le texte
// nomme une personne, un agresseur ou une rançon, seules les locutions
// marchandes explicites sont retirées.
const _MARCHANDISES = '(?:stocks?|cacao|cafe|cafe-cacao|feves?|recoltes?|produits?(?:\\s+agricoles)?|marchandises?|cargaisons?|conteneurs?|containers?|colis|lots?|sacs?|tonnes?|tonnages?|noix(?:\\s+de\\s+cajou)?|cajou|anacarde|coton|hevea|caoutchouc|cereales?|riz|mais|sucre|engrais|intrants|carburants?|hydrocarbures?|minerais?|bois|grumes|sable|ordures(?:\\s+menageres)?|dechets|epaves?|vehicules?|engins|bagages?|vivres|dons|kits|quotas?|cotons?|graines|karite)';
const _QUALIF = '(?:(?:un|une|les?|la)\\s+)?(?:(?:stocks?|residuels?|restants?|invendus?|derniers?|dernieres?|lots?|sacs?|tonnes?|kilos?|\\d[\\d\\s.,]*)\\s+(?:de\\s+|d\'|des\\s+)?){0,3}';
// Locutions toujours marchandes, même à côté d'un nom de personne.
const SENS_MARCHAND_RE = [
  // « enlèvement des stocks (résiduels) de cacao », « enlèvement du café »
  new RegExp('\\benlevements?\\s+(?:des|de\\s+la|du|de|d\')\\s*' + _QUALIF + _MARCHANDISES + '\\b', 'g'),
  // « opération d'enlèvement », « bon d'enlèvement », « taux d'enlèvement »
  /\b(?:operations?|campagnes?|taux|rythme|delais?|bons?|bordereaux?|frais|autorisations?|ordres?|programmes?|calendriers?|cheques?|paiements?|primes?|couts?|zones?|aires?|centres?)\s+d'enlevements?\b/g,
  // « rapt / enlèvement de bétail » : un vol de bétail, pas un rapt
  /\b(?:rapts?|enlevements?)\s+(?:de|du|des|d')\s*(?:betail|boeufs?|bovins?|vaches?|troupeaux?|animaux|moutons?|chevres?|chameaux?)\b/g,
  // « prendre en otage les usagers / l'économie » (grève, blocage)
  /\b(?:pri(?:s|se|ses)|prend(?:re|s|ent)?|prenant)\s+en\s+otages?\s+(?:les?\s+|la\s+|l'|des\s+|nos\s+)?(?:usagers?|consommateurs?|populations?|eleves?|etudiants?|parents?|patients?|malades?|clients?|voyageurs?|economie|filiere|secteur|pays|debat|institutions?|ecole|annee\s+scolaire)\b/g,
];
// « stocks enlevés », « 16 000 tonnes de riz enlevées » : seulement quand le
// texte ne nomme ni personne ni agresseur (« un planteur de cacao enlevé »).
const SENS_MARCHAND_PARTICIPE_RE = new RegExp('\\b' + _MARCHANDISES + '\\s+(?:[a-z-]+\\s+){0,3}?(?:deja\\s+|non\\s+|pas\\s+)?enleve(?:e|es|s)?\\b', 'g');
const _VICTIME_OU_AUTEUR_RE = /\benlev\w*\s+(?:d'un|d'une|de\s+(?:deux|trois|quatre|cinq|six|sept|huit|neuf|dix|plusieurs|nombreux|\d+))\b|\b(?:personnes?|exportateurs?|operateurs?|directeurs?|responsables?|agents?|gerants?|proprietaires?|hommes?\s+d'affaires|dockers?|inconnus|individus\s+armes|individus?|enfants?|femmes?|hommes?|filles?|fillettes?|garcons?|eleves?|etudiants?|enseignants?|instituteurs?|pretres?|religieu\w*|pasteurs?|imams?|chefs?|notables?|maires?|elus?|deputes?|travailleurs?|ouvriers?|employes?|expatries?|ressortissants?|etrangers?|touristes?|humanitaires?|otages?|civils?|villageois|passagers?|voyageurs?|commercants?|transporteurs?|chauffeurs?|camionneurs?|planteurs?|producteurs?|paysans?|eleveurs?|bergers?|pecheurs?|militaires?|soldats?|policiers?|gendarmes?|journalistes?|medecins?|infirmi\w*|bebes?|nourrissons?|jeunes?|adolescent\w*|victimes?|rancons?|sequestr\w*|kidnapp\w*|abduct\w*|ravisseurs?|hommes\s+armes|bandits?|assaillants?|jihad\w*|djihad\w*|terror\w*|gunmen|rebelles?|milices?|libere\w*|disparu\w*|porte\w*\s+disparu\w*)\b/;
const _MOT_ENLEVEMENT_RE = /\benlev\w*|\brapts?\b/g;
const _CONTEXTE_MARCHAND_RE = new RegExp('\\b' + _MARCHANDISES + '\\b|\\bfiliere\\b|\\bcooperatives?\\b|\\bexportateurs?\\b|\\bconseil\\s+(?:du\\s+)?cafe|\\bccc\\b|\\bport(?:uaire)?\\b|\\bdouanes?\\b|\\bmagasins?\\b|\\bentrepots?\\b|\\bcampagne\\s+de\\s+commercialisation\\b');
function neutraliserSensMarchand(t) {
  let out = String(t || '').replace(/[\u2018\u2019\u02bc]/g, "'");
  const avant = out;
  for (const re of SENS_MARCHAND_RE) out = out.replace(re, ' ');
  const personne = _VICTIME_OU_AUTEUR_RE.test(out);
  if (!personne) out = out.replace(SENS_MARCHAND_PARTICIPE_RE, ' ');
  // Reste un « enlèvement » sans personne ni agresseur nommé, dans un texte
  // de filière ou de logistique : c'est la même opération, dite autrement
  // (« Filière cacao / la Lidopa exige … l'opération … »).
  _MOT_ENLEVEMENT_RE.lastIndex = 0;
  if (!personne && _MOT_ENLEVEMENT_RE.test(out) && _CONTEXTE_MARCHAND_RE.test(avant)) {
    out = out.replace(_MOT_ENLEVEMENT_RE, ' ');
  }
  _MOT_ENLEVEMENT_RE.lastIndex = 0;
  return out;
}
// Vrai quand le texte (minuscules, sans accents) portait un sens marchand :
// sert au rejeu du classement sur un cumul déjà versé (plafond).
function aSensMarchand(t) { const s = String(t || '').replace(/[\u2018\u2019\u02bc]/g, "'"); return neutraliserSensMarchand(s) !== s; }

// ── LIEU DE SURVENANCE (21/12/2026) ─────────────────────────────────────────
// Captures de YORO : « Tragédie sur l'axe Aboisso-Noé : un camion écrase 2
// véhicules et fait plusieurs morts à Sanhouman » avait pour lieu de
// survenance « Man ». La page cherchait les villes connues comme des
// morceaux de texte : « man » est dans « Sanhouman », « Kaya » dans
// « Kayanza », « Plateau » dans « plateau technique ». Deux règles :
//  - nomPresentDans : un nom de lieu est un mot entier ; un nom court ou
//    qui est aussi un mot courant (Man, Gao, Kati, Plateau…) doit garder sa
//    majuscule ;
//  - lieuDuTitre : à défaut de ville connue, le lieu que le titre nomme
//    lui-même (« Touba : … », « dans le village de Fouenan », « plusieurs
//    morts à Sanhouman »). Rien n'est deviné : sans indice, pas de lieu.
const LIEUX_AMBIGUS = new Set(['man', 'gao', 'kati', 'dori', 'kaya', 'plateau', 'bouna', 'mali', 'kidal', 'ziguinchor', 'buchanan', 'harper', 'assaba', 'casamance', 'songon', 'lome', 'diffa']);
function _sansAccentsMin(t) { return normaliserAccents(String(t || '').toLowerCase()); }
function nomPresentDans(nom, texte) {
  if (!nom || !texte) return false;
  const n = String(nom).trim();
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const bord = "(^|[^\\p{L}\\p{N}])";
  const fin = "(?=$|[^\\p{L}\\p{N}])";
  const cle = _sansAccentsMin(n);
  if (cle.length <= 4 || LIEUX_AMBIGUS.has(cle)) {
    // Majuscule exigée, accents tolérés.
    const t = normaliserAccents(String(texte));
    return new RegExp(bord + esc(normaliserAccents(n)) + fin, 'u').test(t);
  }
  return new RegExp(bord + esc(cle) + fin, 'u').test(_sansAccentsMin(texte));
}
// Mots qui ouvrent un titre suivis de « : » sans être un lieu.
const PAS_UN_LIEU = new Set(['afrique', 'africa', 'urgent', 'exclusif', 'communique', 'justice', 'politique', 'economie', 'societe', 'sante', 'sport', 'sports', 'football', 'insecurite', 'securite', 'drame', 'tragedie', 'necrologie', 'opinion', 'tribune', 'editorial', 'edito', 'diplomatie', 'education', 'interview', 'enquete', 'agriculture', 'culture', 'religion', 'environnement', 'faits', 'breaking', 'update', 'live', 'video', 'photos', 'direct', 'alerte', 'flash', 'infos', 'info', 'covid', 'cacao', 'coton', 'decryptage', 'analyse', 'portrait', 'reportage', 'temoignage', 'cameroun', 'senegal', 'niger', 'nigeria', 'ghana', 'togo', 'benin', 'guinee', 'liberia', 'tchad', 'soudan', 'somalie', 'kenya', 'ouganda', 'rwanda', 'burundi', 'congo', 'rdc', 'gabon', 'angola', 'zambie', 'zimbabwe', 'mozambique', 'madagascar', 'maroc', 'algerie', 'tunisie', 'libye', 'egypte', 'ethiopie', 'erythree', 'djibouti', 'mauritanie', 'gambie', 'namibie', 'botswana', 'lesotho', 'eswatini', 'malawi', 'tanzanie', 'comores', 'maurice', 'seychelles', 'burkina', 'abidjan.net', 'aip', 'apa', 'afp', 'reuters', 'onu', 'cedeao', 'ecowas', 'uemoa', 'gouvernement', 'parlement', 'assemblee', 'ministere', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche', 'janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre', 'noel', 'tabaski', 'ramadan', 'can', 'fif', 'caf', 'mali', 'tchad', 'soudan', 'egypte', 'libye', 'tunisie', 'algerie', 'maroc', 'mauritanie', 'nigeria', 'kenya', 'ethiopie', 'somalie', 'erythree', 'ouganda', 'tanzanie', 'zambie', 'cap-vert', 'sierra', 'leone', 'liberia', 'guinee-bissau', 'centrafrique', 'rca', 'cameroun', 'senegal', 'gambie', 'france', 'chine', 'russie', 'usa', 'israel', 'gaza', 'iran', 'ukraine', 'paludisme', 'cholera', 'ebola', 'dengue', 'mpox', 'sida', 'vih', 'intoxication', 'cybersecurite', 'cybercriminalite', 'collectivites', 'whatsapp', 'facebook', 'tiktok', 'instagram', 'youtube', 'chat', 'internet', 'drogue', 'drogues', 'immigration', 'migration', 'emploi', 'jeunesse', 'femmes', 'enfants', 'police', 'gendarmerie', 'armee', 'douane', 'douanes', 'transport', 'transports', 'routes', 'route', 'circulation', 'inondations', 'pluies', 'meteo', 'elections', 'election', 'presidentielle', 'legislatives', 'municipales', 'fraude', 'corruption', 'terrorisme', 'insecurite', 'braquage', 'braquages', 'vol', 'viol', 'incendie', 'accident', 'accidents', 'secheresse', 'famine', 'faits divers', 'fait divers', 'necro', 'religion', 'islam', 'eglise', 'mosquee', 'tabaski', 'noel', 'fetes', 'livestream', 'cyberattacks', 'cyberattaque', 'cyberattaques', 'breaking news', 'exclusive', 'watch', 'photos', 'opinion', 'editorial']);
const EVENEMENT_LIEU_RE = /\b(morts?|tues?|tuee?s?|blesses?|blessee?s?|deces|accident|collision|incendie|feu|attaque|braquage|enlev\w*|explosion|drame|tragedie|affrontements?|heurts|camion|vehicules?|ecras\w*|noy\w*|effondr\w*|inondation\w*|eboulement|manifestation|greve|marche|sit-in|arrestation|interpell\w*|killed|dead|attack|crash|fire|flood)\b/;
function _lieuValide(x) {
  if (!x) return '';
  const nom = String(x).replace(/[’']$/, '').trim();
  if (nom.length < 3 || nom.length > 40) return '';
  if (nom === nom.toUpperCase()) return ''; // sigle (RHDP, PDCI-RDA)
  if (PAS_UN_LIEU.has(_sansAccentsMin(nom)) || /[’']s$|^(new year|nouvel an|donald|trump|biden|putin|poutine|macron|sudan|egypt|chad|ethiopia|somalia|uganda|tanzania|zambia|south|north|christmas)\b/.test(_sansAccentsMin(nom))) return '';
  if (_sansAccentsMin(nom).split(/[\s-]+/).some((m) => PAS_UN_LIEU.has(m) && m.length > 3 && !/^(saint|sainte|grand|petit|port|san|santa|bouna)$/.test(m))) return '';
  return nom;
}
const MAJ = "[A-ZÀ-ÖØ-Þ]";
const SUITE_NOM = "[\\p{L}’'-]*";
function lieuDuTitre(titre) {
  const t = String(titre || '').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  // Un lieu tiré du titre ne vaut que si le titre décrit un fait (« Touba :
  // un camion… tue un couple ») : « WhatsApp : alerte arnaque » ou
  // « Collectivités : la grève… » ne nomment pas un lieu.
  if (!EVENEMENT_LIEU_RE.test(_sansAccentsMin(t))) return '';
  // Un hommage ou une nécrologie nomme une personne après « à ».
  if (/\b(hommage|necrologie|obseques|deces de|tribute)\b/.test(_sansAccentsMin(t))) return '';
  // « Touba : … », « Grand-Bassam : … » (un seul nom avant les deux-points).
  let m = t.match(new RegExp('^(' + MAJ + SUITE_NOM + ')\\s*:', 'u'));
  if (m && _lieuValide(m[1])) return _lieuValide(m[1]);
  // « dans le village de Fouenan », « la commune d'Attécoubé ».
  m = t.match(new RegExp("\\b(?:village|localite|localité|ville|commune|quartier|sous-pr[eé]fecture|d[eé]partement|cit[eé]|campement|hameau)\\s+(?:de\\s+|d[’']\\s*)(" + MAJ + SUITE_NOM + "(?:[ -]" + MAJ + SUITE_NOM + ")?)", 'u'));
  if (m && _lieuValide(m[1])) return _lieuValide(m[1]);
  // « fait plusieurs morts à Sanhouman » : seulement si le titre décrit un fait.
  {
    const re = new RegExp("(?:^|\\s)(?:à|a|au|près de|pres de|in|at)\\s+(" + MAJ + SUITE_NOM + "(?:[ -]" + MAJ + SUITE_NOM + ")?)", 'gu');
    let r, dernier = '';
    while ((r = re.exec(t))) { const v = _lieuValide(r[1]); if (v) dernier = v; }
    if (dernier) return dernier;
  }
  return '';
}

const API = {
  normaliserAccents, neutraliserSensMarchand, aSensMarchand, SENS_MARCHAND_RE, TERMES_AMBIGUS_MASQUES, masquerTermesComposes, matchMot,
  MOTS_VIDES_DEDUP, motsSignificatifs, titreNormalise, articlesSontDoublons, memeFaitParRacines,
  TITRE_LU_MIN_CARACTERES, TITRE_LU_MIN_MOTS, titreLuUtilisable, titresParLangue, articlesSontDoublonsLus,
  ENTRE_PAYS_MIN_MOTS, ENTRE_PAYS_RATIO, ENTRE_PAYS_MIN_MOTS_SANS_NOM, nomsPropresDuTitre, memeFaitTitresEntrePays, titresComparables, memeFaitEntrePays,
  FAMILLES_EVENEMENT, nombresDuTitre, famillesEvenement, memeEvenementEntreLangues,
  DEDUP_MIN_COMMUNS, DEDUP_MIN_RATIO,
  DOC_DOUBLON_FENETRE_MS, memeSinistre, expressionsCitees, memeFaitDocument, dedoublonnerPourDocument,
  getNivKey,
  MOIS_FR_IDX, dateEvenementMs, facteurFraicheur, poidsVerifie,
  DECROISSANCE_PLEIN_J, DECROISSANCE_NULLE_J, POIDS_CONTEXTE_NON_DATE,
  NIVEAUX_ORDRE, NIVEAU_MIN_POUR_ROUGE_AUTO, borneRougeVerifie, borneRougeRecoupe,
  REVUE_RECOMMANDEE_MOIS, ageRevueMois, revueDepassee,
  DISJONCTEUR_SEUIL, creerDisjoncteur, avecDisjoncteur,
  tendanceNiveaux,
  CONFIANCE_SOCLE_RECENT_J, CONFIANCE_SOCLE_ANCIEN_J, CONFIANCE_LIBELLES, indiceConfiance,
  DEGRES_AVIS_FCDO, AVIS_COMPATIBLE, AVIS_LIBELLES, degreAvisFcdo, lectureAvisOfficiel, lectureTemoinsOfficiels,
  SOCLE_CONTREDIT_AGE_J, avisPlusCalme, socleContreditParAvis,
  GRILLE_NIVEAUX, grilleNiveau, noteActualite, noteInternationale,
  POINTS_AVIS, SOCLE_INCIDENT_MAX_J, socleAvisOfficiels, incidentEncoreCompte,
  angleMort, estRequeteGoogleNews, peutAlerter, CATEGORIES_SOURCE, categorieSource, confirmeAutomatiquement, typeSourcePays, couvertureMediatique,
  COTATION_LIBELLES, cotationArticle, estRecoupe, sourcesAlertantesDuFait, recoupeParSourcesAlerte,
  GRILLE_SOURCE, GRILLE_INFO, INFO_PAR_DECISION, VALIDATION_NOTE_MAX, cleValidation, validationValide,
  NIVEAUX_A_VALIDER, trierPourValidation, MOTS_FINANCE_RE, PROFILS_USAGE, correspondProfil,
  PROFILS_COMPTE, profilCompte, vueFluxDuProfil, alerteOuvrePourProfil,
  paysAlerteOk, estMasquePourCompte, RYTHMES_ALERTE, rythmeAlertes,
  IMPACT_SURETE_REGLES, impactSurete,
  PAYS_MONDE, paysHorsAfrique, regionHorsAfrique,
  SITES_MAX, normaliserLieu, sitesDuCompte, siteConcerne, alerteOuvrePourSites,
  alertesPushPourCompte, accesAlertesPush, messagesPush, delaiCollecte,
  MAX_LIVE_EVENTS_PAR_PAYS,
  LIEUX_AMBIGUS, nomPresentDans, lieuDuTitre,
  montantsDuTitre, memeMontantMemeLieu, republicationMemeSource, MOTS_ANGLAIS_RESIDUELS, traductionInachevee, estCreole,
  traductionInfidele, texteATraduire, langueProbable, enCasseDeTitre,
  titreCrie, lexiqueCasse, enPhrase, casserMajuscules,
};

if (typeof module !== 'undefined' && module.exports) module.exports = API;
else Object.assign(global, API);

})(typeof globalThis !== 'undefined' ? globalThis : this);

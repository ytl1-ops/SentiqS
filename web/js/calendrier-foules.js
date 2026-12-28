// ═══════════════════════════════════════════════════════════════════════════
//  SentiqS — CALENDRIER DES GRANDS RASSEMBLEMENTS (14/11/2026)
//
//  Demande de YORO : un agenda riche des événements qui « drainent du monde »
//  et pèsent donc sur les mouvements de foule et la sûreté d'un pays. La
//  presse n'annonce souvent une Tabaski ou un Magal que la veille ; leur date
//  se calcule. Ce module les calcule, sans réseau ni clé :
//
//  - fêtes musulmanes (Aïd el-Fitr / Korité, Aïd el-Kébir / Tabaski,
//    Maouloud, Achoura / Tamkharit, Nuit du Destin, début du Ramadan) :
//    calendrier Umm al-Qura de la bibliothèque Intl du navigateur. Ce sont des
//    dates ESTIMÉES — l'observation du croissant lunaire peut les décaler d'un
//    jour selon le pays — et l'écran le dit ;
//  - grands pèlerinages nationaux : Grand Magal de Touba (18 safar, Sénégal),
//    Gamou de Tivaouane (Maouloud, Sénégal), pèlerinage marial de Popenguine
//    (lundi de Pentecôte, Sénégal), Martyrs de l'Ouganda à Namugongo (3 juin),
//    Timkat et Meskel (Éthiopie, Érythrée) ;
//  - fêtes chrétiennes à fort déplacement : Pâques (comput grégorien), Noël.
//
//  Les jours fériés officiels de chaque pays viennent, eux, de Nager.Date
//  (web/agenda/externe.json, écrit par scripts/sources-agenda.js) : quand un
//  pays y publie déjà la même fête, le calcul s'efface pour ce pays (une
//  ligne par fait, pas deux).
//
//  Aucun incident n'entre ici : ce sont des calendriers.
//  Module pur, double export : testé par scripts/test/calendrier-foules.test.js.
// ═══════════════════════════════════════════════════════════════════════════
(function (global) {
'use strict';

const JOUR = 86400000;
// Pays où la fête musulmane rassemble l'essentiel de la population ou une
// très large communauté (jour férié dans chacun d'eux).
const PAYS_FETES_MUSULMANES = ['DZ', 'BJ', 'BF', 'CM', 'TD', 'KM', 'CI', 'DJ', 'EG', 'ER', 'ET', 'GM', 'GH', 'GN', 'GW',
  'KE', 'LY', 'ML', 'MR', 'MA', 'NE', 'NG', 'SN', 'SL', 'SO', 'SD', 'TZ', 'TG', 'TN', 'UG'];
// L'Éthiopie et l'Érythrée fêtent Noël le 7 janvier (Genna), pas le 25 décembre ;
// l'Égypte aussi (Noël copte, 7 janvier) : son 25 décembre n'est pas férié.
// Audit du 27/11/2026 : l'agenda annonçait « Noël — Égypte » le 25 décembre.
const PAYS_SANS_NOEL_PUBLIC = ['DZ', 'LY', 'MR', 'MA', 'SO', 'TN', 'DJ', 'KM', 'ET', 'ER', 'EG'];

// Fêtes du calendrier hégirien : [mois, jour].
const FETES_HEGIRE = [
  { cle: 'ramadan', m: 9, j: 1, fr: 'Début du Ramadan', en: 'Start of Ramadan', type: 'religieux', impact: 'faible',
    descFr: 'Premier jour du jeûne. Horaires de travail et de circulation modifiés pendant un mois ; affluence en soirée autour des mosquées et des marchés.',
    descEn: 'First day of the fast. Working and traffic hours change for a month; evening crowds around mosques and markets.' },
  { cle: 'qadr', m: 9, j: 27, fr: 'Nuit du Destin (Laylat al-Qadr)', en: 'Night of Power (Laylat al-Qadr)', type: 'religieux', impact: 'moyen',
    descFr: 'Nuit de prière : très forte affluence dans les mosquées, déplacements nocturnes.', descEn: 'Night of prayer: very large crowds in mosques, night-time travel.' },
  { cle: 'fitr', m: 10, j: 1, fr: 'Aïd el-Fitr (Korité)', en: 'Eid al-Fitr', type: 'religieux', impact: 'moyen',
    descFr: 'Fin du Ramadan. Grandes prières collectives le matin, déplacements familiaux massifs les jours précédents.', descEn: 'End of Ramadan. Large collective prayers in the morning, heavy family travel in the days before.' },
  { cle: 'adha', m: 12, j: 10, fr: 'Aïd el-Kébir (Tabaski)', en: 'Eid al-Adha (Tabaski)', type: 'religieux', impact: 'haut',
    descFr: 'Plus grande fête de l\'année dans une grande partie de l\'Afrique de l\'Ouest : exode vers l\'intérieur, marchés au bétail saturés, routes et gares routières très chargées.',
    descEn: 'The biggest celebration of the year across much of West Africa: travel to home towns, saturated livestock markets, very busy roads and bus stations.' },
  { cle: 'achoura', m: 1, j: 10, fr: 'Achoura (Tamkharit)', en: 'Ashura (Tamkharit)', type: 'religieux', impact: 'faible',
    // 10 mouharram, dix jours APRÈS le nouvel an hégirien (1er mouharram) :
    // la description disait « nouvel an musulman » jusqu'au 27/11/2026.
    descFr: 'Dixième jour de mouharram (Tamkharit au Sénégal) : veillées et rassemblements de quartier en soirée.', descEn: 'Tenth day of Muharram (Tamkharit in Senegal): vigils and neighbourhood gatherings in the evening.' },
  { cle: 'mawlid', m: 3, j: 12, fr: 'Maouloud (naissance du Prophète)', en: 'Mawlid (Prophet\'s birthday)', type: 'religieux', impact: 'moyen',
    descFr: 'Veillées religieuses et grands rassemblements confrériques.', descEn: 'Religious vigils and large brotherhood gatherings.' },
];
const PELERINAGES_HEGIRE = [
  { cle: 'magal', m: 2, j: 18, cy: 'SN', fr: 'Grand Magal de Touba', en: 'Grand Magal of Touba', type: 'religieux', impact: 'haut',
    descFr: 'Pèlerinage mouride : plusieurs millions de fidèles à Touba. Axes Dakar–Touba saturés plusieurs jours avant et après.',
    descEn: 'Mouride pilgrimage: several million faithful in Touba. Dakar–Touba routes saturated for several days before and after.' },
  { cle: 'gamou', m: 3, j: 12, cy: 'SN', fr: 'Gamou de Tivaouane', en: 'Gamou of Tivaouane', type: 'religieux', impact: 'haut',
    descFr: 'Célébration du Maouloud par la confrérie tidiane : très forte affluence à Tivaouane, axes vers Thiès et Dakar chargés.',
    descEn: 'Mawlid celebration by the Tijaniyya: very large crowds in Tivaouane, heavy traffic towards Thiès and Dakar.' },
];

const MOIS_ABBR = ['Jan', 'Fev', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aou', 'Sep', 'Oct', 'Nov', 'Dec'];

// Date hégirienne (Umm al-Qura) d'un jour grégorien. Mise en cache : un
// formateur Intl coûte cher et le même jour est demandé à chaque rendu.
let _fmt = null;
const _cache = new Map();
function hegire(ms) {
  const k = Math.floor(ms / JOUR);
  if (_cache.has(k)) return _cache.get(k);
  let r = null;
  try {
    if (!_fmt) _fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', timeZone: 'UTC' });
    const parts = _fmt.formatToParts(new Date(k * JOUR + 12 * 3600000));
    const j = parseInt((parts.find((p) => p.type === 'day') || {}).value, 10);
    const m = parseInt((parts.find((p) => p.type === 'month') || {}).value, 10);
    if (j && m) r = { j, m };
  } catch (_) { r = null; }
  _cache.set(k, r);
  return r;
}

// Pâques grégorienne (algorithme de Meeus/Jones/Butcher).
function paques(annee) {
  const a = annee % 19, b = Math.floor(annee / 100), c = annee % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mois = Math.floor((h + l - 7 * m + 114) / 31), jour = ((h + l - 7 * m + 114) % 31) + 1;
  return Date.UTC(annee, mois - 1, jour);
}
function bissextile(a) { return (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0; }

function fetesFixes(annee) {
  const p = paques(annee);
  // Timkat et Meskel tombent un jour plus tard l'année grégorienne qui
  // précède une année bissextile éthiopienne (calendrier éthiopien).
  const decale = bissextile(annee + 1) ? 1 : 0;
  const tousSaufNoel = (toutes) => toutes.filter((cy) => !PAYS_SANS_NOEL_PUBLIC.includes(cy));
  return [
    { cle: 'paques', ms: p, pays: 'chretiens', fr: 'Pâques', en: 'Easter', type: 'religieux', impact: 'moyen', exact: true,
      descFr: 'Veillée et offices très fréquentés, déplacements familiaux sur le week-end prolongé.', descEn: 'Crowded vigils and services, family travel over the long weekend.' },
    { cle: 'popenguine', ms: p + 50 * JOUR, pays: ['SN'], fr: 'Pèlerinage marial de Popenguine', en: 'Marian pilgrimage of Popenguine', type: 'religieux', impact: 'moyen', exact: true,
      descFr: 'Lundi de Pentecôte : des dizaines de milliers de pèlerins à Popenguine, axe Dakar–Mbour chargé.', descEn: 'Whit Monday: tens of thousands of pilgrims in Popenguine, busy Dakar–Mbour road.' },
    { cle: 'namugongo', ms: Date.UTC(annee, 5, 3), pays: ['UG'], fr: 'Martyrs de l\'Ouganda — Namugongo', en: 'Uganda Martyrs Day — Namugongo', type: 'religieux', impact: 'haut', exact: true,
      descFr: 'Pèlerinage de plusieurs millions de fidèles au sanctuaire de Namugongo, venus de toute la région.', descEn: 'Pilgrimage of several million faithful to the Namugongo shrine, from across the region.' },
    { cle: 'timkat', ms: Date.UTC(annee, 0, 19 + (bissextile(annee) ? 1 : 0)), pays: ['ET', 'ER'], fr: 'Timkat (Épiphanie orthodoxe)', en: 'Timkat (Orthodox Epiphany)', type: 'religieux', impact: 'moyen', exact: true,
      descFr: 'Processions massives, notamment à Addis-Abeba et Gondar.', descEn: 'Massive processions, notably in Addis Ababa and Gondar.' },
    { cle: 'meskel', ms: Date.UTC(annee, 8, 27 + decale), pays: ['ET', 'ER'], fr: 'Meskel', en: 'Meskel', type: 'religieux', impact: 'moyen', exact: true,
      descFr: 'Grand feu de Meskel Square à Addis-Abeba : foule très dense en soirée.', descEn: 'Great bonfire on Meskel Square in Addis Ababa: very dense evening crowd.' },
    { cle: 'noel', ms: Date.UTC(annee, 11, 25), pays: 'chretiens', fr: 'Noël', en: 'Christmas', type: 'religieux', impact: 'moyen', exact: true,
      descFr: 'Veillées et offices très fréquentés, déplacements familiaux et marchés saturés les jours précédents.', descEn: 'Crowded vigils and services, family travel and busy markets in the days before.' },
  ].map((f) => Object.assign(f, { pays: f.pays === 'chretiens' ? 'chretiens' : f.pays, _tousSaufNoel: tousSaufNoel }));
}

// Familles de fêtes, pour reconnaître dans les jours fériés officiels une
// fête que le calcul produit aussi (et ne la montrer qu'une fois).
const FAMILLE_FERIE = {
  fitr: /(fitr|korit|aid el seghir|eid al-?fitr|end of ramadan|ramadan feast)/i,
  adha: /(adha|tabaski|kebir|kabir|eid al-?kabir|sacrifice)/i,
  mawlid: /(mawlid|maouloud|mouloud|prophet|nabi|gamou)/i,
  achoura: /(ashura|achoura|tamkharit)/i,
  qadr: /(qadr|leylatoul|destin)/i,
  ramadan: /(start of ramadan|debut du ramadan)/i,
  paques: /(easter|paques|pâques)/i,
  noel: /(christmas|noel|noël)/i,
  timkat: /(timkat|epiphany \(orthodox\)|orthodox epiphany)/i,
  meskel: /(meskel|finding of the true cross)/i,
};

/**
 * evenementsCalendrier(debutMs, finMs, o) → entrées d'agenda (même forme que
 * AGENDA). o.paysConnus : codes des pays suivis (pour « chrétiens » = tous
 * sauf PAYS_SANS_NOEL_PUBLIC) ; o.feriesOfficiels : entrées de externe.json
 * (pour l'effacement des doublons) ; o.lang ; o.nomPays(cy).
 */
function evenementsCalendrier(debutMs, finMs, o) {
  const opts = o || {};
  const en = opts.lang === 'en';
  const connus = opts.paysConnus || [];
  const nomPays = opts.nomPays || ((cy) => cy);
  const feries = opts.feriesOfficiels || [];
  const out = [];
  const ajouter = (f, ms, pays, estime) => {
    let liste = (pays === 'chretiens' ? connus.filter((cy) => !PAYS_SANS_NOEL_PUBLIC.includes(cy)) : pays).slice();
    const fam = FAMILLE_FERIE[f.cle];
    if (fam) {
      liste = liste.filter((cy) => !feries.some((h) => h.cy === cy && Math.abs(Date.parse(h.date + 'T12:00:00Z') - ms) <= 2 * JOUR
        && fam.test((h.titreEn || '') + ' ' + (h.titre || ''))));
    }
    if (!liste.length) return;
    const d = new Date(ms);
    const cyLib = liste.length === 1 ? nomPays(liste[0])
      : (en ? liste.length + ' countries' : liste.length + ' pays');
    out.push({
      id: 'cal-' + f.cle + '-' + new Date(ms).toISOString().slice(0, 10),
      day: String(d.getUTCDate()).padStart(2, '0'), month: MOIS_ABBR[d.getUTCMonth()], year: String(d.getUTCFullYear()), hour: '',
      title: (en ? f.en : f.fr) + (estime ? (en ? ' (estimated date)' : ' (date estimée)') : ''),
      desc: (en ? f.descEn : f.descFr) + (estime ? (en ? ' Date computed from the Umm al-Qura calendar; it depends on the sighting of the crescent moon and may vary by one day between countries.'
        : ' Date calculée d\'après le calendrier Umm al-Qura ; elle dépend de l\'observation du croissant lunaire et peut varier d\'un jour selon le pays.') : ''),
      type: f.type, status: 'planifie', cy: cyLib, _pays: liste, impact: f.impact,
      src: en ? 'SentiqS calendar (computed)' : 'Calendrier SentiqS (calcul)', surl: null,
      _ts: ms, _calendrier: true, _estime: !!estime,
    });
  };
  // Fêtes hégiriennes : on parcourt les jours de la période.
  for (let t = Math.floor(debutMs / JOUR) * JOUR; t <= finMs; t += JOUR) {
    const h = hegire(t);
    if (!h) break; // Intl sans calendrier islamique : on ne devine pas
    FETES_HEGIRE.forEach((f) => { if (h.m === f.m && h.j === f.j) ajouter(f, t, PAYS_FETES_MUSULMANES, true); });
    PELERINAGES_HEGIRE.forEach((f) => { if (h.m === f.m && h.j === f.j) ajouter(f, t, [f.cy], true); });
  }
  const a0 = new Date(debutMs).getUTCFullYear(), a1 = new Date(finMs).getUTCFullYear();
  for (let a = a0; a <= a1; a++) {
    fetesFixes(a).forEach((f) => { if (f.ms >= Math.floor(debutMs / JOUR) * JOUR && f.ms <= finMs) ajouter(f, f.ms, f.pays, false); });
  }
  return out.sort((x, y) => x._ts - y._ts);
}

// Libellés français des jours fériés les plus courants de Nager.Date (qui
// les publie en anglais). Le reste garde son nom local.
const FERIES_FR = {
  "new year's day": 'Jour de l\'an', 'christmas day': 'Noël', 'christmas eve': 'Veille de Noël', "st. stephen's day": 'Lendemain de Noël',
  'boxing day': 'Lendemain de Noël', 'independence day': 'Fête de l\'indépendance', 'national day': 'Fête nationale',
  'republic day': 'Fête de la République', "international women's day": 'Journée internationale des femmes', 'international women’s day': 'Journée internationale des femmes',
  "women's day": 'Journée des femmes', 'revolution day': 'Fête de la Révolution', 'liberation day': 'Fête de la Libération',
  'armed forces day': 'Journée des forces armées', 'unity day': 'Journée de l\'unité', 'national peace day': 'Journée nationale de la paix',
  "martyrs' day": 'Journée des martyrs', 'martyrs day': 'Journée des martyrs', 'youth day': 'Fête de la jeunesse', "national heroes' day": 'Journée des héros nationaux',
  "heroes' day": 'Journée des héros', 'constitution day': 'Fête de la Constitution', 'democracy day': 'Fête de la démocratie',
  'easter sunday': 'Pâques', 'easter monday': 'Lundi de Pâques', 'good friday': 'Vendredi saint', 'labour day': 'Fête du travail',
  'ascension day': 'Ascension', 'whit monday': 'Lundi de Pentecôte', 'assumption day': 'Assomption', "all saints' day": 'Toussaint',
  'immaculate conception': 'Immaculée Conception', 'the feast of the immaculate conception': 'Immaculée Conception', 'human rights day': 'Journée des droits de l\'homme',
  'christmas day (orthodox)': 'Noël orthodoxe', 'orthodox christmas': 'Noël orthodoxe', 'coptic christmas': 'Noël copte',
  'proclamation of independence day': 'Proclamation de l\'indépendance', 'proclamation of independence': 'Proclamation de l\'indépendance',
  "new year's eve": 'Saint-Sylvestre', "new year's evey": 'Saint-Sylvestre', 'day of goodwill': 'Lendemain de Noël',
  'farmers\' day': 'Journée des agriculteurs', 'freedom and democracy day': 'Journée de la liberté et de la démocratie',
  // Audit du 27/11/2026 : ces fêtes s'affichaient en portugais, en swahili,
  // en amharique ou en arabe dans l'interface française.
  'amazigh new year': 'Nouvel an amazigh (Yennayer)', carnival: 'Carnaval', 'holy saturday': 'Samedi saint',
  'liberation day': 'Fête de la Libération', 'day of the liberation of southern africa': 'Journée de la libération de l\'Afrique australe',
  'são tomé day': 'Fête de São Tomé', "heroes's day": 'Journée des héros', 'remembrance day': 'Journée du souvenir',
  "people's sovereignty day": 'Journée de la souveraineté du peuple', 'vodoun festival': 'Fête du vodoun (religions endogènes)',
  'zanzibar revolution day': 'Fête de la Révolution de Zanzibar', 'orthodox epiphany': 'Timkat (Épiphanie orthodoxe)',
  'epiphany (orthodox)': 'Timkat (Épiphanie orthodoxe)', 'adwa victory day': 'Victoire d\'Adoua',
  'revolution day 2011 / national police day': 'Fête de la Révolution du 25 janvier et de la Police',
  'day of reconciliation': 'Journée de la réconciliation', 'renovation day': 'Fête de la Rénovation',
  'nigerien republic day': 'Fête de la République', 'national decoration day': 'Journée nationale de la décoration',
  'new year holiday': 'Lendemain du jour de l\'an', 'korité': 'Aïd el-Fitr (Korité)', 'leylatoul qadr': 'Nuit du Destin (Laylat al-Qadr)',
};
// Pays dont Nager.Date publie le nom local EN FRANÇAIS : ailleurs, le nom
// local est en portugais, en swahili, en arabe ou en amharique, et ne doit
// pas s'afficher seul dans l'interface française (une seule langue).
const PAYS_NOM_LOCAL_FR = ['BJ', 'BF', 'BI', 'CM', 'CF', 'KM', 'CG', 'CD', 'CI', 'DJ', 'GA', 'GN', 'MG', 'ML', 'NE', 'RW', 'SN', 'SC', 'TD', 'TG'];
// « (Roughly Date) » : Nager.Date dit lui-même que la date est approchée.
const APPROCHEE_RE = /\s*\(roughly date\)\s*$/i;
const PONT_RE = /\s*\(ponte\)\s*$/i;
function titreFerie(h, lang) {
  let en = (h.titreEn || h.titre || '').trim();
  const approchee = APPROCHEE_RE.test(en) || APPROCHEE_RE.test(String(h.titre || ''));
  const pont = PONT_RE.test(en);
  en = en.replace(APPROCHEE_RE, '').replace(PONT_RE, '').trim();
  const suffixe = approchee ? (lang === 'en' ? ' (estimated date)' : ' (date estimée)') : '';
  const md = String(h.date || '').slice(5);
  const base = FERIES_FR[en.toLowerCase()];
  if (lang === 'en') {
    let t = en.replace(/new year's evey/i, "New Year's Eve");
    if (base === 'Jour de l\'an' && md !== '01-01') t = "Day after New Year's Day";
    else if ((base === 'Lendemain de Noël' && md !== '12-26') || (base === 'Noël' && md !== '12-25')) t += ' (substitute day)';
    return (pont ? 'Bridge day: ' : '') + t + suffixe;
  }
  let fr = base;
  if (!fr) {
    // Nager.Date écrit parfois « nom local (nom anglais) » : le nom local, s'il
    // est en français (pays francophone, écriture latine).
    const loc = String(h.titre || '').replace(APPROCHEE_RE, '').split(' (')[0].trim();
    const latin = !/[^\u0000-ɏ’]/.test(loc);
    if (loc && latin && loc.toLowerCase() !== en.toLowerCase() && PAYS_NOM_LOCAL_FR.includes(h.cy)) fr = loc;
    // Un nom propre sans équivalent (« Jamhuri Day ») garde son nom, présenté
    // comme tel : jamais une phrase étrangère seule dans l'interface française.
    else fr = 'Jour férié : ' + en;
  }
  // Un jour reporté ou un second jour porte le même nom anglais que la fête :
  // le dire, sinon « Jour de l'an » s'affiche le 1er ET le 2 janvier.
  if (fr === 'Jour de l\'an' && md !== '01-01') fr = 'Lendemain du jour de l\'an';
  else if (fr === 'Lendemain de Noël' && md !== '12-26') fr = 'Lendemain de Noël (jour reporté)';
  else if (fr === 'Noël' && md !== '12-25') fr = 'Noël (jour reporté)';
  return (pont ? 'Pont : ' : '') + fr + suffixe;
}

// Famille d'une fête officielle (FAMILLE_FERIE), pour la réunir à la même
// fête calculée.
function familleFerie(h) {
  const t = (h.titreEn || '') + ' ' + (h.titre || '');
  return Object.keys(FAMILLE_FERIE).find((k) => FAMILLE_FERIE[k].test(t)) || null;
}

/**
 * feriesVersAgenda(liste, lang, nomPays) : les jours fériés officiels en
 * entrées d'agenda. Le même jour férié, à la même date, dans plusieurs pays
 * (Noël dans 42 pays, le jour de l'an dans 50) devient UNE ligne qui liste
 * ses pays : quarante-deux lignes « Noël » ne disent rien de plus qu'une.
 */
function feriesVersAgenda(liste, lang, nomPays) {
  const en = lang === 'en';
  const groupes = new Map();
  (liste || []).filter((h) => h && h.date && h.cy).forEach((h) => {
    // Clé sur le libellé français : « Boxing Day » et « St. Stephen's Day »
    // sont le même lendemain de Noël.
    const k = h.date + '|' + titreFerie(h, 'fr').toLowerCase();
    if (!groupes.has(k)) groupes.set(k, { h, pays: [] });
    const g = groupes.get(k);
    if (!g.pays.includes(h.cy)) g.pays.push(h.cy);
  });
  return [...groupes.values()].map(({ h, pays }) => {
    const ms = Date.parse(h.date + 'T00:00:00Z');
    const d = new Date(ms);
    const cyLib = pays.length === 1 ? (nomPays ? nomPays(pays[0]) : pays[0]) : (en ? pays.length + ' countries' : pays.length + ' pays');
    return {
      id: 'ferie-' + pays.join('') .slice(0, 12) + '-' + h.date + '-' + String(h.titreEn || '').length,
      day: String(d.getUTCDate()).padStart(2, '0'), month: MOIS_ABBR[d.getUTCMonth()], year: String(d.getUTCFullYear()), hour: '',
      title: titreFerie(h, lang), type: 'ceremonie', status: 'planifie', cy: cyLib, _pays: pays, impact: 'faible',
      desc: en ? 'Official public holiday: administrations and many businesses closed; ceremonies or parades possible depending on the day.'
        : 'Jour férié officiel : administrations et nombreux commerces fermés ; cérémonies ou défilés possibles selon la fête.',
      src: en ? 'Official public holidays (Nager.Date)' : 'Jours fériés officiels (Nager.Date)', surl: pays.length === 1 ? (h.surl || 'https://date.nager.at') : 'https://date.nager.at',
      _ts: ms, _calendrier: true, _ferie: true, _famille: familleFerie(h),
    };
  }).sort((x, y) => x._ts - y._ts);
}


/**
 * fusionnerCalendrier(calc, off, lang, nomPays) : une fête, un jour, UNE ligne.
 * Audit du 27/11/2026 : « Noël — 42 pays » (fériés officiels) côtoyait
 * « Noël — 2 pays » (calcul, pour les pays que Nager.Date ne couvre pas), et
 * « Aïd el-Fitr — 29 pays » côtoyait « Korité — Mali » le même jour. Quand une
 * fête officielle et la même fête calculée tombent le même jour, leurs pays
 * sont réunis sur une ligne : celle du calcul si sa date est estimée (la
 * ligne le dit, avec les pays où elle est officielle), sinon celle du férié.
 */
function fusionnerCalendrier(calc, off, lang, nomPays) {
  const en = lang === 'en';
  const jour = (ms) => Math.floor(ms / JOUR);
  const libelle = (pays) => (pays.length === 1 ? (nomPays ? nomPays(pays[0]) : pays[0]) : (en ? pays.length + ' countries' : pays.length + ' pays'));
  const restants = (off || []).slice();
  const out = (calc || []).map((c) => {
    const cle = String(c.id || '').replace(/^cal-/, '').replace(/-\d{4}-\d\d-\d\d$/, '');
    const memes = restants.filter((o) => o._famille === cle && jour(o._ts) === jour(c._ts));
    if (!memes.length) return c;
    memes.forEach((o) => restants.splice(restants.indexOf(o), 1));
    const officiels = [...new Set(memes.flatMap((o) => o._pays || []))];
    const tous = [...new Set([...(c._pays || []), ...officiels])];
    if (!c._estime) {
      const base = memes[0];
      return Object.assign({}, base, { _pays: [...new Set([...officiels, ...(c._pays || [])])], cy: libelle(tous) });
    }
    const noms = officiels.map((cy) => (nomPays ? nomPays(cy) : cy)).join(', ');
    return Object.assign({}, c, {
      _pays: tous, cy: libelle(tous),
      desc: c.desc + (en ? ' Official date published for: ' + noms + '.' : ' Date officielle publiée pour : ' + noms + '.'),
    });
  });
  return out.concat(restants).sort((x, y) => x._ts - y._ts);
}

// Date d'un événement écrite en toutes lettres (« du 25 au 27 novembre »,
// « le 5 janvier », « du 19 novembre au 19 décembre 2026 », « November 30 »,
// « 3 de diciembre ») → { debutMs, finMs } à midi UTC, ou null : sans date
// écrite, rien n'est deviné. Partagée par la page (agenda détecté dans le
// Flux) et par l'agent de recherche (scripts/lib/agent-recherche.js).
// Sans année : l'occurrence passée si elle tombe dans les 60 jours qui
// précèdent la publication (un compte rendu du 26/11 qui parle « du
// 10 novembre »), sinon la suivante (un article du 28/12 qui annonce « le
// 5 janvier »). Jusqu'au 27/11/2026 une date déjà passée de plus de trois
// jours était renvoyée à l'année suivante.
const MOIS_TEXTE = {
  janvier: 0, fevrier: 1, mars: 2, avril: 3, mai: 4, juin: 5, juillet: 6, aout: 7, septembre: 8, octobre: 9, novembre: 10, decembre: 11,
  january: 0, february: 1, march: 2, april: 3, june: 5, july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
  janeiro: 0, fevereiro: 1, marco: 2, abril: 3, maio: 4, junho: 5, julho: 6, agosto: 7, setembro: 8, outubro: 9, dezembro: 11,
  enero: 0, febrero: 1, marzo: 2, mayo: 4, junio: 5, julio: 6, septiembre: 8, octubre: 9, noviembre: 10, diciembre: 11,
};
const PASSE_MAX_J = 60;
function dateAnnoncee(texte, publieMs) {
  const noms = Object.keys(MOIS_TEXTE).join('|');
  // Un lieu qui porte une date n'est pas une date : « stade du 1er mai de
  // Boké » datait l'article au 1er mai 2027 (mesuré le 27/11/2026).
  const t = String(texte || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(new RegExp('\\b(?:stade|stadium|place|square|boulevard|bd|avenue|av|rue|street|road|pont|carrefour|rond-point|lycee|college|ecole|universite|quartier|cite|marche|hopital|monument|camp|caserne|aeroport)\\s+(?:du\\s+|de\\s+|des\\s+|of\\s+)?\\d{1,2}(?:er)?\\s+(?:' + noms + ')\\b', 'g'), ' ');
  const pub = publieMs || Date.now();
  const an = (j, m, y) => {
    if (y) return Date.UTC(Number(y), m, Number(j), 12);
    const a = new Date(pub).getUTCFullYear();
    const passe = [a - 1, a].map((x) => Date.UTC(x, m, Number(j), 12)).filter((ms) => ms <= pub + JOUR).pop();
    if (passe !== undefined && pub - passe <= PASSE_MAX_J * JOUR) return passe;
    return [a, a + 1].map((x) => Date.UTC(x, m, Number(j), 12)).find((ms) => ms > pub + JOUR) || Date.UTC(a + 1, m, Number(j), 12);
  };
  const ok = (j) => Number(j) >= 1 && Number(j) <= 31;
  // « du 19 novembre au 19 décembre [2026] »
  let m = new RegExp('\\b(\\d{1,2})(?:er)?\\s+(' + noms + ')\\s*(?:-|au|to|a|–)\\s*(?:le\\s+)?(\\d{1,2})(?:er)?\\s+(' + noms + ')\\b(?:\\s+(20\\d\\d))?').exec(t);
  if (m && ok(m[1]) && ok(m[3])) {
    const fin = an(m[3], MOIS_TEXTE[m[4]], m[5]);
    const mFin = new Date(fin);
    let debut = Date.UTC(mFin.getUTCFullYear(), MOIS_TEXTE[m[2]], Number(m[1]), 12);
    if (debut > fin) debut = Date.UTC(mFin.getUTCFullYear() - 1, MOIS_TEXTE[m[2]], Number(m[1]), 12);
    return { debutMs: debut, finMs: fin };
  }
  // « du 25 au 27 novembre [2026] », « 25-27 novembre », « 25 et 26 novembre »
  m = new RegExp('\\b(\\d{1,2})(?:er)?\\s*(-|au|et|&|and|to|a|–)\\s*(\\d{1,2})\\s+(' + noms + ')\\b(?:\\s+(20\\d\\d))?').exec(t);
  if (m && ok(m[1]) && ok(m[3])) {
    const fin = an(m[3], MOIS_TEXTE[m[4]], m[5]);
    let debut = Date.UTC(new Date(fin).getUTCFullYear(), MOIS_TEXTE[m[4]], Number(m[1]), 12);
    if (debut > fin) debut = fin;
    // « les 12 et 19 décembre » (18/12/2026, concerts de Meiway) : deux
    // dates, pas une semaine entière. Deux jours qui se suivent restent une
    // durée (« 25 et 26 novembre »).
    if (/^(et|&|and)$/.test(m[2]) && fin - debut > JOUR) return { debutMs: debut, finMs: fin, jours: [debut, fin] };
    return { debutMs: debut, finMs: fin };
  }
  // « 25 novembre [2026] », « le 1er décembre », « 3 de diciembre »
  m = new RegExp('\\b(\\d{1,2})(?:er|st|nd|rd|th)?\\s+(?:de\\s+)?(' + noms + ')\\b(?:\\s+(?:de\\s+)?(20\\d\\d))?').exec(t);
  if (m && ok(m[1])) { const d = an(m[1], MOIS_TEXTE[m[2]], m[3]); return { debutMs: d, finMs: d }; }
  // « November 25[, 2026] »
  m = new RegExp('\\b(' + noms + ')\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s+(20\\d\\d))?').exec(t);
  if (m && ok(m[2])) { const d = an(m[2], MOIS_TEXTE[m[1]], m[3]); return { debutMs: d, finMs: d }; }
  return null;
}

// ── Un événement d'agenda est PROGRAMMÉ, et il a lieu DANS le pays ─────────
// Audit du 18/12/2026 (YORO : « l'agenda relate des actus non programmées qui
// n'ont pas leur place dans l'agenda »). Sur le tableau de bord du soir, cinq
// lignes d'agenda sur six étaient des articles : « Bizerte ouvre les portes de
// son festival », « Diaspora Insurance Headlines … Awards », deux fois la
// marque malgache Edenia « à la Foire de Noël » … de Paris. Un mot d'agenda
// (festival, foire, awards) dans un titre ne fait pas un rendez-vous : sans
// date écrite, l'article était daté du jour de sa PARUTION et passait pour un
// événement du jour. Trois règles, communes à la page et à l'agent :
//  1. une date écrite (titre, puis extrait, sans la ligne de date de dépêche) ;
//  2. pas un compte rendu : un événement fini avant la parution est une actu ;
//  3. pas à l'étranger : l'agenda dit où la foule se forme dans le pays.
// Ce qui échoue reste au Flux, comme toute actu : rien ne se perd.
const MOIS_COURTS = 'janv|fevr?|mars|avr|mai|juin|juil|aout|sept?|oct|nov|dec|jan|feb|mar|apr|may|jun|jul|aug|sep';
// « Lomé, 18 déc. (ATOP) - », « Dakar, le 18 décembre 2026 — » : la date de
// la dépêche, pas celle d'un événement.
const DATELINE_RE = new RegExp('^\\s*(?:\\[[^\\]]{1,60}\\]\\s*)?[a-z\'’ .-]{2,40},?\\s+(?:le\\s+)?(?:(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\\s+)?\\d{1,2}(?:er)?\\s+(?:' + Object.keys(MOIS_TEXTE).join('|') + '|' + MOIS_COURTS + ')\\.?(?:\\s+20\\d\\d)?\\s*(?:\\([^)]{1,30}\\)\\s*)?(?:[-–—:/]|\\()');
function sansDateline(texte) {
  const brut = String(texte || '');
  const m = DATELINE_RE.exec(plat(brut));
  return m ? brut.slice(m[0].length) : brut;
}
// Pas de « Porto » (Porto-Novo), « Canton » (chef de canton), « Nice » (a nice
// day) : homonymes africains ou mots courants.
const VILLES_ETRANGERES = ['paris', 'lyon', 'marseille', 'bordeaux', 'toulouse', 'lille', 'strasbourg', 'nantes',
  'bruxelles', 'brussels', 'liege', 'geneve', 'geneva', 'lausanne', 'zurich', 'londres', 'london', 'manchester', 'birmingham',
  'madrid', 'barcelone', 'barcelona', 'lisbonne', 'lisboa', 'lisbon', 'rome', 'milan', 'turin', 'berlin',
  'francfort', 'frankfurt', 'munich', 'amsterdam', 'la haye', 'the hague', 'vienne', 'vienna', 'moscou', 'moscow',
  'saint-petersbourg', 'istanbul', 'ankara', 'dubai', 'dubaï', 'abou dhabi', 'abu dhabi', 'doha', 'riyad', 'riyadh',
  'djeddah', 'jeddah', 'pekin', 'beijing', 'shanghai', 'guangzhou', 'hong kong', 'tokyo', 'seoul', 'new delhi',
  'mumbai', 'new york', 'washington', 'montreal', 'ottawa', 'toronto', 'quebec', 'atlanta', 'houston', 'chicago',
  'los angeles', 'miami', 'brasilia', 'sao paulo', 'rio de janeiro', 'sydney', 'melbourne'];
const PAYS_ETRANGERS = ['france', 'belgique', 'suisse', 'espagne', 'portugal', 'italie', 'allemagne', 'royaume-uni',
  'angleterre', 'canada', 'chine', 'russie', 'turquie', 'japon', 'inde', 'qatar', 'bresil', 'etats-unis', 'europe',
  'the uk', 'the united kingdom', 'the united states', 'the us', 'the usa', 'china', 'russia', 'turkey',
  'japan', 'india', 'brazil', 'germany', 'spain', 'italy', 'belgium', 'switzerland'];
const LIEU_ETRANGER_RE = new RegExp('(?:^|[^a-z])(?:(?:a|in|at|em|na|no)\\s+(?:' + VILLES_ETRANGERES.join('|')
  + ')|(?:en|au|aux|in|em|na|no)\\s+(?:' + PAYS_ETRANGERS.join('|') + '))(?![a-z])');
function lieuEtranger(texte) {
  const t = String(texte || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘]/g, "'");
  return LIEU_ETRANGER_RE.test(t);
}
// lieuAutrePays(texte, cy) : l'article situe l'événement dans une ville d'un
// AUTRE pays africain, et dans aucune ville du pays de la ligne. Banc du
// 18/12/2026 : « Match Espérance – Petro Atlético : restrictions de
// circulation à Radès » (Tunisie) figurait dans l'agenda de l'Angola, le club
// de Luanda étant cité ; « le Mali au Forum de la diaspora guinéenne » (à
// Conakry) dans celui du Mali. Villes d'accueil courantes seulement : les
// homonymes (Victoria, Praia comme mot) n'y sont pas.
const VILLES_PAYS = {
  CI: 'abidjan|yamoussoukro|bouake|ebimpe|treichville|yopougon|cocody|san-pedro|korhogo', SN: 'dakar|thies|ziguinchor|saint-louis|diamniadio|touba',
  TN: 'tunis|rades|sfax|sousse|bizerte|gammarth|le kram|hammamet|monastir', AO: 'luanda|benguela|lubango', DZ: 'alger|algiers|oran|constantine|annaba|tizi ouzou',
  MA: 'rabat|casablanca|marrakech|tanger|tangier|fes|agadir', EG: 'le caire|cairo|alexandrie|alexandria|charm el-cheikh|sharm el-sheikh',
  NG: 'lagos|abuja|kano|ibadan|port harcourt', GH: 'accra|kumasi|tamale', KE: 'nairobi|mombasa|kisumu', ZA: 'johannesburg|pretoria|cape town|le cap|durban',
  CM: 'yaounde|douala|garoua', GA: 'libreville|port-gentil|franceville|oyem', ML: 'bamako|sikasso|mopti', BF: 'ouagadougou|bobo-dioulasso',
  NE: 'niamey|maradi|zinder|agadez', TG: 'lome|kara', BJ: 'cotonou|porto-novo|parakou|ouidah', GN: 'conakry|kindia|kankan', CD: 'kinshasa|lubumbashi|goma',
  CG: 'brazzaville|pointe-noire', TD: "n'djamena|ndjamena|abeche|ati", ET: 'addis abeba|addis ababa|hawassa', RW: 'kigali', TZ: 'dar es salaam|dodoma|zanzibar|arusha',
  UG: 'kampala|entebbe', SD: 'khartoum|port-soudan|port sudan', LY: 'tripoli|benghazi', MG: 'antananarivo|tananarive|toliara|toamasina', MZ: 'maputo|beira|pemba',
  ZW: 'harare|bulawayo', ZM: 'lusaka|ndola', MW: 'lilongwe|blantyre', MU: 'port-louis|rodrigues', MR: 'nouakchott', GM: 'banjul', SL: 'freetown', LR: 'monrovia',
  GW: 'bissau', BI: 'bujumbura|gitega', SS: 'juba', SO: 'mogadiscio|mogadishu', ER: 'asmara', NA: 'windhoek', BW: 'gaborone', LS: 'maseru', SZ: 'mbabane|manzini|malkerns',
  GQ: 'malabo|bata', CF: 'bangui', KM: 'moroni', CV: 'mindelo',
};
const VILLE_PAYS_RE = {};
for (const cy in VILLES_PAYS) VILLE_PAYS_RE[cy] = new RegExp("(?:^|[^a-z])(?:a|in|at|em|na|no|au stade de|stade de)\\s+(?:" + VILLES_PAYS[cy] + ")(?![a-z])");
function lieuAutrePays(texte, cy) {
  const pays = String(cy || '').trim().toUpperCase();
  if (!VILLE_PAYS_RE[pays]) return false;
  const t = plat(texte);
  if (VILLE_PAYS_RE[pays].test(t)) return false;
  for (const autre in VILLE_PAYS_RE) if (autre !== pays && VILLE_PAYS_RE[autre].test(t)) return true;
  return false;
}
// annonceAgenda(titre, extrait, publieMs) : { debutMs, finMs } si l'article
// annonce un événement programmé dans le pays, sinon null.
// Mesure sur les 54 pays (banc de l'agenda, 18/12/2026, 6 493 titres) : la
// seule date écrite en chiffres laissait dehors « campaign rally in Kano
// shifted to Saturday », « tournament kicks off on Saturday », « ahead of
// weekend concert », « Luanda accueille un Salon », « Tebboune inaugure la
// Foire de la production » et les fermetures de routes sans date. Trois
// lectures de plus, toujours sans deviner une date absente :
//  - un jour de la semaine annoncé (« ce samedi », « on Saturday », « to
//    Saturday », « samedi prochain »), « demain », « ce week-end » : le
//    prochain jour qui porte ce nom après la parution ;
//  - un événement qui s'ouvre ou se tient au moment de l'article (« accueille »,
//    « s'ouvre », « bat son plein », « kicks off », « gets underway ») : en
//    cours le jour de parution et le lendemain ;
//  - une fermeture de route ou un chantier (type travaux) : en cours trois
//    jours à partir de la parution, le temps que la perturbation se lise.
const JOURS_SEMAINE = { dimanche: 0, lundi: 1, mardi: 2, mercredi: 3, jeudi: 4, vendredi: 5, samedi: 6,
  sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6,
  domingo: 0, 'segunda-feira': 1, 'terca-feira': 2, 'quarta-feira': 3, 'quinta-feira': 4, 'sexta-feira': 5, sabado: 6 };
const NOMS_JOURS = Object.keys(JOURS_SEMAINE).join('|');
const JOUR_ANNONCE_RE = new RegExp('\\b(?:ce|cette|this|this coming|on|to|till|until|des|a partir de|next|prochain|na|no|neste|nesta|esta|este)\\s+(' + NOMS_JOURS + ')\\b|\\b(' + NOMS_JOURS + ')\\s+(?:prochain|next|que vem)\\b');
const DEMAIN_RE = /\b(demain|tomorrow|amanha)\b/;
const WEEKEND_RE = /\b(ce week-?end|this week-?end|weekend (concert|show|match|fixtures?|festival|games?)|ahead of (the |this )?week-?end|neste fim de semana)\b/;
const PASSE_RE = /\b(dernier|derniere|last|passe|passee|a eu lieu|s'est tenue?|ont eu lieu|took place|was held|were held|held on)\b/;
const EN_COURS_RE = /\b(ouverture (officielle )?(de la |du |des )?(\d+(e|eme|ème) )?(edition|festival|salon|foire|journees|semaine|congres|biennale)|accueille|accueillent|s'ouvre|s'ouvrent|ouvre ses portes|ouvrent leurs portes|bat son plein|battent leur plein|se tient|se tiennent|se deroule|se deroulent|demarre|demarrent|debute|debutent|inaugure la|inaugure le|lance la|lance le|donne le coup d'envoi|kicks? off|gets? underway|is underway|opens|open today|begins today|starts today|is on|arranca|decorre|abre)\b/;
function sansAccents(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘]/g, "'"); }
function jourDe(ms) { return Math.floor(ms / JOUR) * JOUR + JOUR / 2; }
// Compte rendu : un verbe au passé dans l'article (« a célébré », « s'est
// achevé », « was held today », « ICAS dismissed on Thursday », « aprovou »).
// Banc du 18/12/2026 : « Le TAS a annoncé ce jeudi le rejet » était daté du
// jeudi SUIVANT, « les députés ont adopté » et « 34 lois adoptées à l'issue
// de la session » du 24 et du 25 décembre ; « a célébré ce vendredi 18 » ou
// « l'équipe n°7 remporte le trophée » restaient au jour de parution. Le passé
// composé se lit sur le texte accentué : « a célébré », pas « à Lomé ».
const PASSE_COMPOSE_RE = /(?:^|[\s,(«"])(?:a|ont|avait|avaient)\s+(?:(?:ete|été|déjà|deja|bien|aussi|notamment|officiellement|finalement)\s+)?(?!lieu\b)[a-zà-ÿ'-]{2,}(?:é|ée|és|ées|i|is|it|u|us)(?=[\s,.;:!?)»"]|$)/;
// « will be held » annonce, ne raconte pas (sans « lookbehind », illisible
// pour les anciens iPhone).
function sansFutur(s) { return String(s).replace(/\b((?:will|to|be|been|being) )held/g, '$1he_d'); }
const PASSE_MOTS_RE = /\b(s'est|se sont|s'etait|s'etaient|a eu lieu|ont eu lieu|a pris fin|ont pris fin|a ouvert|ont ouvert|a rendu|a clos|a clot|a conquis|a remis|a reuni|a abrite|a accueilli|ont accueilli|a vu|ont vu|a fait|ont fait|remporte|remportent|a l'issue (de|du|des)|au terme (de|du|des)|a la sortie (de|du|des)|initialement prevue?s?|was held|were held|has been held|held today|held (on|at|in)|took place|has taken place|concluded|came to an end|ended|was won|won the|dismissed|rejected|announced|approved|adopted|ruled out|was laid to rest|were laid to rest|eulogi[sz]ed|was celebrated|were celebrated|aprovou|aprovaram|procedeu|realizou|decorreu|encerrou|terminou|venceu|foi realizad[oa]|foram realizad[oa]s|apresentad[oa]s?|anunciad[oa]s?|inaugurad[oa]s?|made the announcement|said|told|declared|confirmed|revealed|stated|met with|visited|beat|defeated|drew with|was played|were played)\b/;
function auPasse(brut) {
  const r = String(brut || '').toLowerCase().replace(/[’‘]/g, "'");
  return PASSE_COMPOSE_RE.test(r) || PASSE_MOTS_RE.test(sansFutur(sansAccents(r)));
}
// Un verbe au futur ou une annonce l'emporte : « ont annoncé que le concert
// aura lieu ce samedi » reste à venir.
const FUTUR_RE = /\b(aura lieu|auront lieu|se tiendra|se tiendront|se deroulera|se derouleront|prevue?s?|programmee?s?|sera|seront|aura|auront|va|vont|devra|devront|attendue?s?|annoncee?s? pour|will|is set|are set|to be held|scheduled|expected|upcoming|ahead of|vai|vao|decorrera|tera lugar)\b/;
function auFutur(brut) { return FUTUR_RE.test(sansAccents(brut).replace(/initialement prevue?s?/g, '')); }
function racontePasse(brut) { return auPasse(brut) && !auFutur(brut); }
// Passé simple anglais d'un compte rendu (« was booed », « were held »,
// « returned to the summit », « delivered a ruthless display ») : lu
// seulement pour un jour nommé sans date écrite (voir annonceAgenda).
const PASSE_SIMPLE_EN_RE = /\b(?:was|were)\s+(?:\w+\s+)?[a-z]+(?:ed|en|wn|ung|ught)\b|\b(?:returned|delivered|crushed|thrashed|edged|clinched|secured|claimed|recorded|hosted|honou?red|celebrated|marked|staged|attended|addressed|dispersed|booed|heckled|stormed|beat|won|lost|drew|arrived|apologi[sz]ed|issued|warned|cautioned|condemned|critici[sz]ed|unveiled|launched|inaugurated|graduated|received|presented|handed over)\b/;
function passeSimpleAnglais(brut) { return PASSE_SIMPLE_EN_RE.test(plat(brut)); }
// Minuscules sans accents, même longueur que le texte d'origine : les
// positions trouvées sur l'un valent pour l'autre.
function plat(t) { return String(t || '').toLowerCase().replace(/[’‘]/g, "'").split('').map((c) => c.normalize('NFD')[0]).join(''); }
// Un jour de la semaine se lit selon le temps de la phrase qui le porte :
// « a annoncé ce jeudi » (passé) est le dernier jeudi, jour de parution
// compris ; « ce jeudi », « on Thursday » (à venir) le prochain, jour de
// parution compris ; « jeudi prochain », « next Thursday » la semaine suivante.
function autourDe(brut, i, n) { return String(brut || '').toLowerCase().replace(/[’‘]/g, "'").slice(Math.max(0, i - 80), i + n + 30); }
// Le temps de la phrase qui porte une date : le marqueur (passé ou futur) le
// plus proche AVANT elle l'emporte ; « prévu en 2027, a annoncé ce mercredi »
// est passé, « ont annoncé que le concert aura lieu ce samedi » à venir.
// Sans marqueur avant, le premier qui suit (« jeudi, la cérémonie s'est… »).
function derniere(re, t) { let m, pos = -1; const g = new RegExp(re.source, 'g'); while ((m = g.exec(t))) { pos = m.index + m[0].length; if (m[0].length === 0) g.lastIndex++; } return pos; }
function premiere(re, t) { const m = re.exec(t); return m ? m.index : -1; }
function tempsPres(brut, i, n) {
  const r = String(brut || '').toLowerCase().replace(/[’‘]/g, "'");
  const p = plat(brut).replace(/initialement prevue?s?/g, (x) => ' '.repeat(x.length));
  const debut = Math.max(0, i - 80);
  const avR = r.slice(debut, i), avP = p.slice(debut, i);
  const pa = Math.max(derniere(PASSE_COMPOSE_RE, avR), derniere(PASSE_MOTS_RE, sansFutur(avP)));
  const fu = derniere(FUTUR_RE, avP);
  if (pa >= 0 || fu >= 0) return pa > fu ? 'passe' : 'futur';
  const apR = r.slice(i + n, i + n + 40), apP = p.slice(i + n, i + n + 40);
  const pa2 = [premiere(PASSE_COMPOSE_RE, apR), premiere(PASSE_MOTS_RE, sansFutur(apP))].filter((x) => x >= 0);
  const fu2 = premiere(FUTUR_RE, apP);
  const paMin = pa2.length ? Math.min(...pa2) : -1;
  if (paMin >= 0 && (fu2 < 0 || paMin < fu2)) return 'passe';
  return fu2 >= 0 ? 'futur' : null;
}
// Où est écrite la date (« 18 décembre », « December 18 ») : pour lire le
// temps de sa phrase.
const DATE_ECRITE_RE = /\b(\d{1,2}(er)?\s+(janv|fevr|mars|avr|mai|juin|juil|aout|sept|oct|nov|dec|jan|feb|mar|apr|may|jun|jul|aug|sep)[a-z]*|(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2})\b/;
function tempsDeLaDate(titre, extrait) {
  for (const t of [titre, extrait]) {
    const m = DATE_ECRITE_RE.exec(plat(t));
    if (m) return tempsPres(t, m.index, m[0].length);
  }
  return null;
}
function dateRelative(texte, pub) {
  const t = plat(texte);
  if (PASSE_RE.test(t)) return null;
  const p0 = jourDe(pub);
  const md = DEMAIN_RE.exec(t);
  if (md && tempsPres(texte, md.index, md[0].length) !== 'passe') return { debutMs: p0 + JOUR, finMs: p0 + JOUR, relative: true };
  const m = JOUR_ANNONCE_RE.exec(t);
  if (m) {
    const cible = JOURS_SEMAINE[m[1] || m[2]];
    const jp = new Date(p0).getUTCDay();
    const suivant = !!m[2] || /^(next|prochain|this coming)\b/.test(m[0]);
    const temps = suivant ? 'futur' : tempsPres(texte, m.index, m[0].length);
    const passe = temps === 'passe';
    const ecart = passe ? -(((jp - cible) + 7) % 7) : (((cible - jp) + 7) % 7 || (suivant ? 7 : 0));
    return { debutMs: p0 + ecart * JOUR, finMs: p0 + ecart * JOUR, relative: true, passe, temps };
  }
  const mw = WEEKEND_RE.exec(t);
  if (mw) {
    const temps = tempsPres(texte, mw.index, mw[0].length);
    if (temps === 'passe') {
      const recul = new Date(p0).getUTCDay() || 7;
      return { debutMs: p0 - (recul + 1) * JOUR, finMs: p0 - recul * JOUR, relative: true, passe: true };
    }
    const ecart = ((6 - new Date(p0).getUTCDay()) + 7) % 7;
    return { debutMs: p0 + ecart * JOUR, finMs: p0 + (ecart + 1) * JOUR, relative: true, temps };
  }
  return null;
}
// Une date d'effet ou une échéance n'est pas un rendez-vous : « compensation
// salariale entrant en vigueur le 1er janvier 2027 » (Maurice), « date
// limite le 31 décembre ». Un titre qui annonce un report ou une annulation
// (« malgré le report du match ») ne date pas non plus l'événement.
const ECHEANCE_RE = /(?:en vigueur|effective(?: from| on)?|date limite|deadline|délai|delai|au plus tard|d'ici (?:au|le)|applicable (?:dès|des|à compter du|a compter du))\s+(?:le |du |au |à compter du |a compter du |on |from |by )?\d{1,2}(?:er)?\s+[\p{L}]+\.?(?:\s+\d{4})?/giu;
function sansEcheances(t) { return String(t || '').replace(/[’‘]/g, "'").replace(ECHEANCE_RE, ' '); }
const REPORT_RE = /\b(reportee?s?|report (du|de la|des|de l')|postponed?|annulee?s?|annulation|cancel+ed|called off)\b/;
function annonceAgenda(titre, extrait, publieMs, type) {
  const pub = publieMs || Date.now();
  if (lieuEtranger(String(titre || '') + ' ' + String(extrait || ''))) return null;
  const tt = sansAccents(titre);
  const auj = Math.floor(pub / JOUR) * JOUR;
  // Le titre dit que l'événement s'ouvre ou se tient (« Tebboune inaugure la
  // Foire », « Luanda accueille un Salon ») : en cours, même si l'article
  // raconte la cérémonie d'ouverture au passé.
  const enCours = EN_COURS_RE.test(tt.replace(/((?:avant|veille de|approche de|prelude a|preparatifs de|heures de|jours de) l')ouverture/g, '$1ferm')) && !PASSE_RE.test(tt);
  const enCoursParution = { debutMs: jourDe(pub), finMs: jourDe(pub) + JOUR, enCoursALaParution: true };
  if (REPORT_RE.test(tt)) return null;
  const tps = tempsDeLaDate(titre, sansDateline(extrait));
  const passe = tps ? tps === 'passe' : racontePasse(String(titre || '') + ' . ' + String(extrait || ''));
  const d = dateAnnoncee(sansEcheances(titre), pub) || dateAnnoncee(sansEcheances(sansDateline(extrait)), pub);
  if (d) {
    if (d.finMs < auj) return null;
    // Fini le jour même et raconté au passé : un compte rendu.
    if (d.finMs < auj + JOUR && passe && !enCours) return null;
    return d;
  }
  const rel = dateRelative(titre, pub) || dateRelative(sansDateline(extrait), pub);
  if (rel) {
    if (rel.finMs < auj + JOUR && (rel.passe || passe)) return enCours ? enCoursParution : null;
    // Banc des rapports du 22/12/2026 : « Vance was booed at a conference in
    // Arizona on Saturday », « Tigresses crush Thunder Queens in a derby on
    // Sunday », « Ce week-end, le Polisario a dispersé un rassemblement »
    // sortaient PLANIFIÉS au samedi et au dimanche suivants. Un jour nommé
    // sans temps lisible autour de lui prend le temps de l'article : un
    // compte rendu au passé, sans rien d'annoncé, ne date pas un rendez-vous.
    if (!rel.temps && (passe || passeSimpleAnglais(String(titre || '') + ' . ' + String(extrait || ''))) && !auFutur(String(titre || '') + ' . ' + String(extrait || ''))) return enCours ? enCoursParution : null;
    return rel;
  }
  if (enCours) return enCoursParution;
  // Travaux sans date : seulement une coupure de circulation (fermeture,
  // déviation, route barrée), pas une réception ou une visite de chantier.
  if (type === 'travaux' && /\b(ferm\w*|closures?|closed|barree?s?|deviations?|diversions?|coupures?|perturb\w*|interdiction|restrictions?|impraticables?|bloque\w*)\b/.test(tt))
    return { debutMs: jourDe(pub), finMs: jourDe(pub) + 2 * JOUR, enCoursALaParution: true };
  return null;
}
// prochainJour(d, maintenant) : pour « les 12 et 19 décembre », la prochaine
// des deux dates (ou la dernière, une fois toutes passées) ; sinon d tel quel.
function prochainJour(d, maintenant) {
  if (!d || !Array.isArray(d.jours) || !d.jours.length) return d;
  const auj = Math.floor((maintenant || Date.now()) / JOUR) * JOUR;
  const j = d.jours.find((x) => x >= auj) || d.jours[d.jours.length - 1];
  return { debutMs: j, finMs: j, jours: d.jours };
}
// encoreAVenir(titre, extrait, publieMs, maintenant) : l'annonce vaut-elle
// encore ? Un concert annoncé un mois à l'avance (Meiway, annoncé le 17/11
// pour le 19/12) sortait de l'agenda sept jours après l'article, avant la
// date. Il reste désormais jusqu'au lendemain du dernier jour, 120 jours au
// plus après la parution.
const ANNONCE_MAX_J = 120;
function encoreAVenir(titre, extrait, publieMs, maintenant, type) {
  const now = maintenant || Date.now();
  if (!(publieMs > 0) || now - publieMs > ANNONCE_MAX_J * JOUR) return false;
  const d = annonceAgenda(titre, extrait, publieMs, type);
  return !!d && d.finMs >= Math.floor(now / JOUR) * JOUR - JOUR;
}

/**
 * statutParDate(debutMs, finMs, maintenant, statut) : le statut d'un
 * événement daté suit sa date. Audit du 27/11/2026 : le sommet de la CEDEAO
 * du 2 juillet s'affichait encore « URGENT » en tête de l'agenda fin novembre,
 * et un événement annoncé pour le 5 décembre passait « ACHEVÉ » 24 h après la
 * parution de l'article qui l'annonçait. Passé le dernier jour : achevé ;
 * entre le premier et le dernier jour : en cours ; à venir : le statut donné
 * (planifié, surveillance, urgent), jamais « achevé » ni « en cours ».
 */
function statutParDate(debutMs, finMs, maintenant, statut) {
  const d0 = Math.floor(debutMs / JOUR) * JOUR;
  const f1 = Math.floor(Math.max(finMs || debutMs, debutMs) / JOUR) * JOUR + JOUR;
  if (maintenant >= f1) return 'acheve';
  if (maintenant >= d0) return 'en-cours';
  return (statut === 'acheve' || statut === 'en-cours' || !statut) ? 'planifie' : statut;
}

const API = { evenementsCalendrier, feriesVersAgenda, fusionnerCalendrier, titreFerie, familleFerie, dateAnnoncee, annonceAgenda, prochainJour, encoreAVenir, lieuEtranger, lieuAutrePays, sansDateline, statutParDate, paques, hegire, PAYS_FETES_MUSULMANES };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
else global.SentiqCalendrier = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);

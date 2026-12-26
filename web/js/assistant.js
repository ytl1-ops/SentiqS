// ═══════════════════════════════════════════════════════════════════════════
//  SentiqS — ASSISTANT DE VEILLE (14/11/2026)
//
//  Demande de YORO : poser une question en langage courant (« Quelle est la
//  situation en Côte d'Ivoire cette semaine ? ») et obtenir une réponse
//  sourcée, cotée, avec les liens vers les actus. Et, en propres termes :
//  « travailler uniquement la base de données générée par l'appli pour
//  éviter toute hallucination », « éviter des répétitions ou redondances
//  improductives ».
//
//  D'où le parti pris : AUCUN modèle de langage ne rédige ici. L'assistant
//  comprend la question (pays, région, période, thème, intention) avec des
//  règles écrites, puis assemble la réponse à partir des données que la page
//  lui passe — niveau calculé, faits collectés et cotés, incidents vérifiés,
//  agenda. Chaque phrase est un gabarit rempli par un chiffre ou un titre de
//  la base : il ne peut rien affirmer que la base ne contienne. Une question
//  à laquelle la base ne répond pas reçoit « je ne sais pas », jamais une
//  supposition. Coût nul, aucune clé, rien ne quitte l'appareil.
//
//  Redondances : les faits rapportés par plusieurs médias sont repliés en un
//  seul (même règle que le rapport mensuel : racines communes, moins de
//  quatre jours d'écart, et le pont entre langues du noyau), avec la liste de
//  leurs sources. Deux médias distincts sur un même fait, c'est la définition
//  du recoupement : le fait replié passe « Confirmé ». Le niveau du pays est
//  dit une fois, l'avertissement de méthode une fois, en pied de réponse.
//
//  Module pur, double export (navigateur / CommonJS) : testé sans navigateur
//  par scripts/test/assistant.test.js.
// ═══════════════════════════════════════════════════════════════════════════
(function (global) {
'use strict';

const noyau = (typeof module !== 'undefined' && module.exports) ? require('./noyau.js') : global;
// Fiches « ce que le site dit de lui-même » (contacts, délais, horaires,
// zones, méthode…) : web/js/veille-active-savoir.js, 18/12/2026.
const savoir = (typeof module !== 'undefined' && module.exports) ? require('./veille-active-savoir.js') : global;

function norm(t) {
  return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, ' ').trim();
}
function echapRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function motRe(m) { return new RegExp("(^|[^a-z0-9])" + echapRe(norm(m)) + "($|[^a-z0-9])"); }

// ── Pays et régions ─────────────────────────────────────────────────────────
// Les noms officiels viennent de la page (PAYS_INFO, PAYS_EN). Ici, les noms
// d'usage que la presse et les professionnels emploient, et les gentilés.
const ALIAS_PAYS = {
  CI: ["cote d'ivoire", 'cote d ivoire', 'cote divoire', 'ivory coast', 'ivoirien', 'ivoirienne', 'ivoiriens'],
  CD: ['rdc', 'rd congo', 'congo-kinshasa', 'congo kinshasa', 'drc', 'dr congo', 'congolais de rdc'],
  CG: ['congo-brazzaville', 'congo brazzaville'],
  CF: ['rca', 'centrafrique', 'centrafricain', 'centrafricaine'],
  BF: ['burkina', 'burkinabe'],
  ML: ['malien', 'malienne', 'maliens'],
  NE: ['nigerien', 'nigerienne'],
  NG: ['nigerian', 'nigeriane', 'nigerians'],
  GH: ['ghaneen', 'ghaneenne', 'ghanaian'],
  TG: ['togolais', 'togolaise'],
  BJ: ['beninois', 'beninoise'],
  SN: ['senegalais', 'senegalaise'],
  CM: ['camerounais', 'camerounaise', 'cameroun'],
  GN: ['guineen', 'guineenne', 'guinee-conakry', 'guinee conakry'],
  GQ: ['guinee equatoriale', 'equatorial guinea'],
  GW: ['guinee-bissau', 'guinee bissau', 'guinea-bissau'],
  SS: ['soudan du sud', 'south sudan'],
  SD: ['soudanais'],
  TD: ['tchadien', 'tchadienne'],
  MR: ['mauritanien', 'mauritanienne'],
  ZA: ['afrique du sud', 'south africa', 'sud-africain'],
  ET: ['ethiopien', 'ethiopienne'],
  KE: ['kenyan', 'kenyane'],
  SO: ['somalien', 'somalienne'],
  MA: ['marocain', 'marocaine'],
  DZ: ['algerien', 'algerienne'],
  TN: ['tunisien', 'tunisienne'],
  LY: ['libyen', 'libyenne'],
  EG: ['egyptien', 'egyptienne'],
  MZ: ['mozambicain'],
  CV: ['cap-vert', 'cap vert', 'cabo verde', 'cape verde'],
  ST: ['sao tome', 'sao tome-et-principe'],
  SZ: ['eswatini', 'swaziland'],
};
// Lieux (16/12/2026, audit « Louis trop limité ») : villes, régions et zones
// qu'un professionnel nomme plutôt que le pays. Un lieu donne le pays ET
// filtre les faits sur ce lieu (titre, chapô ou ville notée) ; si la base ne
// dit rien de ce lieu, la réponse le dit puis montre le reste du pays. Mesuré
// avant : « Quoi de neuf à Bouaké ? », « Kidnappings in Kano », « Darfour »
// recevaient le panorama des 54 pays, sans rapport avec la question. Les noms
// ambigus (Man, Touba, Beni, Kaya…) ne sont pas listés.
const LIEUX = {
  CI: ['abidjan', 'bouake', 'yamoussoukro', 'korhogo', 'san-pedro', 'san pedro', 'daloa', 'odienne', 'bondoukou', 'ferkessedougou', 'gagnoa', 'tengrela', 'bouna', 'kafolo', 'zanzan', 'savanes', 'tchologo', 'bagoue', 'boundiali', 'cocody', 'yopougon', 'abobo', 'adjame', 'treichville', 'grand-bassam', 'grand bassam'],
  ML: ['bamako', 'mopti', 'gao', 'tombouctou', 'timbuktu', 'kidal', 'menaka', 'segou', 'kayes', 'sikasso', 'nioro', 'koulikoro', 'douentza', 'bandiagara', 'tessalit', 'anefis', 'ansongo', 'boni', 'nara', 'diafarabe'],
  BF: ['ouagadougou', 'bobo-dioulasso', 'bobo dioulasso', 'djibo', 'dori', 'fada n\'gourma', 'fada ngourma', 'ouahigouya', 'koudougou', 'diapaga', 'arbinda', 'gorom-gorom', 'sebba', 'tougouri', 'barsalogho', 'titao', 'solenzo', 'banfora'],
  NE: ['niamey', 'tillaberi', 'agadez', 'diffa', 'tahoua', 'zinder', 'maradi', 'dosso', 'arlit', 'ouallam', 'tera', 'makalondi', 'bosso', 'torodi'],
  NG: ['lagos', 'abuja', 'kano', 'kaduna', 'maiduguri', 'borno', 'zamfara', 'katsina', 'sokoto', 'kebbi', 'niger state', 'benue', 'plateau state', 'jos', 'port harcourt', 'ibadan', 'enugu', 'owerri', 'anambra', 'imo state', 'kwara', 'kogi', 'yobe', 'adamawa', 'taraba', 'rivers state', 'delta state', 'bayelsa', 'ondo', 'osun', 'oyo', 'ekiti', 'ogun', 'edo state', 'calabar'],
  GH: ['accra', 'kumasi', 'tamale', 'bawku', 'bolgatanga', 'takoradi', 'tema', 'wa'],
  TG: ['lome', 'kara', 'dapaong', 'mango', 'sokode', 'atakpame', 'kpendjal', 'tone'],
  BJ: ['cotonou', 'porto-novo', 'porto novo', 'parakou', 'natitingou', 'kandi', 'malanville', 'tanguieta', 'karimama', 'djougou', 'abomey'],
  SN: ['dakar', 'thies', 'ziguinchor', 'casamance', 'saint-louis', 'kaolack', 'tambacounda', 'kedougou', 'mbour', 'rufisque'],
  GN: ['conakry', 'kankan', 'nzerekore', 'labe', 'kindia', 'boke', 'siguiri', 'mamou'],
  CM: ['yaounde', 'douala', 'bamenda', 'buea', 'maroua', 'garoua', 'extreme-nord', 'extreme nord', 'far north', 'nord-ouest', 'sud-ouest', 'ambazonia', 'kousseri', 'mokolo', 'bafoussam'],
  TD: ['n\'djamena', 'ndjamena', 'abeche', 'tibesti', 'lac tchad', 'moundou', 'sarh', 'bol', 'faya'],
  MR: ['nouakchott', 'nouadhibou', 'zouerate', 'bassikounou', 'mbera'],
  KM: ['moroni', 'anjouan', 'moheli'], MU: ['port-louis', 'port louis', 'rodrigues'], ST: ['sao tome'], SC: ['mahe', 'praslin'],
  CF: ['bangui', 'bambari', 'birao', 'bria', 'bouar', 'berberati', 'obo', 'ndele', 'kaga-bandoro'],
  CD: ['kinshasa', 'goma', 'bukavu', 'bunia', 'butembo', 'uvira', 'kivu', 'nord-kivu', 'sud-kivu', 'north kivu', 'south kivu', 'ituri', 'kasai', 'lubumbashi', 'kisangani', 'kolwezi', 'masisi', 'rutshuru', 'walikale', 'djugu', 'fizi'],
  CG: ['brazzaville', 'pointe-noire', 'pointe noire', 'pool'],
  GA: ['libreville', 'port-gentil', 'franceville'],
  GQ: ['malabo', 'bata'],
  GW: ['bissau'],
  LR: ['monrovia'], SL: ['freetown'], GM: ['banjul'], CV: ['praia'],
  SD: ['khartoum', 'darfour', 'darfur', 'el fasher', 'el-fasher', 'kordofan', 'port-soudan', 'port sudan', 'omdurman', 'nyala', 'el obeid', 'wad madani', 'gezira'],
  SS: ['juba', 'malakal', 'bor', 'wau', 'jonglei', 'upper nile', 'bentiu'],
  ET: ['addis-abeba', 'addis abeba', 'addis ababa', 'tigre', 'tigray', 'amhara', 'oromia', 'mekele', 'gondar', 'bahir dar', 'afar', 'dire dawa'],
  ER: ['asmara'], DJ: ['djibouti-ville'],
  SO: ['mogadiscio', 'mogadishu', 'puntland', 'somaliland', 'kismayo', 'baidoa', 'jubaland', 'beledweyne', 'galkayo', 'hargeisa', 'bosaso', 'lower shabelle', 'basse-shabelle'],
  KE: ['nairobi', 'mombasa', 'garissa', 'lamu', 'mandera', 'wajir', 'kisumu', 'nakuru', 'eldoret', 'marsabit'],
  UG: ['kampala', 'gulu', 'kasese', 'karamoja'], RW: ['kigali'], BI: ['bujumbura', 'gitega'],
  TZ: ['dar es salaam', 'dodoma', 'zanzibar', 'arusha', 'mtwara'],
  MZ: ['maputo', 'cabo delgado', 'pemba', 'mocimboa', 'palma', 'nampula', 'niassa', 'beira'],
  ZA: ['johannesburg', 'pretoria', 'le cap', 'cape town', 'durban', 'kwazulu-natal', 'soweto'],
  ZW: ['harare', 'bulawayo'], ZM: ['lusaka'], MW: ['lilongwe', 'blantyre'], AO: ['luanda', 'cabinda'],
  NA: ['windhoek'], BW: ['gaborone'], LS: ['maseru'], SZ: ['mbabane'], MG: ['antananarivo', 'tananarive', 'toamasina'],
  MA: ['rabat', 'casablanca', 'marrakech', 'tanger', 'fes', 'agadir', 'laayoune', 'sahara occidental', 'western sahara'],
  DZ: ['alger', 'algiers', 'oran', 'constantine', 'tamanrasset', 'in amenas'],
  TN: ['tunis', 'sfax', 'sousse', 'kasserine', 'ben guerdane'],
  LY: ['tripoli', 'benghazi', 'misrata', 'sabha', 'syrte', 'sirte', 'derna', 'fezzan'],
  EG: ['le caire', 'cairo', 'alexandrie', 'alexandria', 'sinai', 'sinai', 'louxor', 'assouan', 'suez'],
};
// Noms qui désignent deux pays : on demande lequel plutôt que de deviner.
const AMBIGUS = [
  { re: /(^|[^a-z])congo($|[^a-z-])/, precis: /(rd|rdc|dr|democratique|democratic|kinshasa|brazzaville|brazza)[ -]*congo|congo[ -]*(kinshasa|brazzaville|brazza|rdc|rd|democratique|democratic)/, choix: ['CD', 'CG'] },
];
// Régions : un professionnel dit « le Sahel » ou « l'AES », pas une liste.
const REGIONS = [
  { cle: 'aes', noms: ['aes', 'alliance des etats du sahel', 'confederation des etats du sahel'], pays: ['ML', 'BF', 'NE'], fr: 'pays de l\'AES', en: 'AES countries' },
  { cle: 'sahel', noms: ['sahel', 'sahelien', 'sahelienne'], pays: ['ML', 'BF', 'NE', 'TD', 'MR'], fr: 'Sahel', en: 'the Sahel' },
  { cle: 'golfe', noms: ['golfe de guinee', 'gulf of guinea', 'pays cotiers'], pays: ['CI', 'GH', 'TG', 'BJ', 'NG', 'CM'], fr: 'golfe de Guinée', en: 'the Gulf of Guinea' },
  { cle: 'uemoa', noms: ['uemoa', 'waemu', 'zone uemoa'], pays: ['BJ', 'BF', 'CI', 'GW', 'ML', 'NE', 'SN', 'TG'], fr: 'UEMOA', en: 'WAEMU' },
  { cle: 'cedeao', noms: ['cedeao', 'ecowas', "afrique de l'ouest", 'west africa', 'sous-region', 'sous region'], pays: ['BJ', 'CV', 'CI', 'GM', 'GH', 'GN', 'GW', 'LR', 'NG', 'SN', 'SL', 'TG', 'ML', 'BF', 'NE'], fr: 'Afrique de l\'Ouest', en: 'West Africa' },
  { cle: 'centrale', noms: ['afrique centrale', 'central africa', 'ceeac', 'eccas', 'cemac'], pays: ['CM', 'CF', 'TD', 'CG', 'CD', 'GQ', 'GA', 'ST', 'BI'], fr: 'Afrique centrale', en: 'Central Africa' },
  { cle: 'est', noms: ["afrique de l'est", 'afrique orientale', 'east africa', 'eastern africa'], pays: ['KE', 'UG', 'TZ', 'RW', 'BI', 'ET', 'SO', 'SS', 'SD', 'DJ', 'ER'], fr: 'Afrique de l\'Est', en: 'East Africa' },
  { cle: 'australe', noms: ['afrique australe', 'southern africa', 'sadc'], pays: ['ZA', 'MZ', 'ZW', 'ZM', 'MW', 'AO', 'NA', 'BW', 'LS', 'SZ'], fr: 'Afrique australe', en: 'Southern Africa' },
  { cle: 'ocean-indien', noms: ['ocean indien', 'indian ocean'], pays: ['MG', 'MU', 'KM', 'SC'], fr: 'océan Indien', en: 'the Indian Ocean' },
  { cle: 'grands-lacs', noms: ['grands lacs', 'great lakes', 'est de la rdc', 'eastern drc'], pays: ['CD', 'RW', 'BI', 'UG'], fr: 'Grands Lacs', en: 'the Great Lakes' },
  { cle: 'corne', noms: ["corne de l'afrique", 'horn of africa'], pays: ['ET', 'ER', 'DJ', 'SO', 'SD', 'SS', 'KE'], fr: 'Corne de l\'Afrique', en: 'the Horn of Africa' },
  { cle: 'maghreb', noms: ['maghreb', 'afrique du nord', 'north africa'], pays: ['MA', 'DZ', 'TN', 'LY', 'MR', 'EG'], fr: 'Afrique du Nord', en: 'North Africa' },
];

// Index des noms de pays, du plus long au plus court : « Guinée équatoriale »
// avant « Guinée », « Soudan du Sud » avant « Soudan ». Le mot entier garde
// « Niger » de « Nigeria ».
function indexPays(pays) {
  const entrees = [];
  (pays || []).forEach((p) => {
    const noms = new Set([].concat(p.noms || [], ALIAS_PAYS[p.cy] || []).map(norm).filter(Boolean));
    noms.forEach((n) => entrees.push({ cy: p.cy, n, re: motRe(n) }));
  });
  return entrees.sort((a, b) => b.n.length - a.n.length);
}

function indexLieux() {
  if (indexLieux._i) return indexLieux._i;
  const e = [];
  // « Guinée-Bissau » est un pays : « Bissau » seul y désigne la ville, mais pas
  // dans ce nom, sinon la question devenait une comparaison avec la Guinée.
  Object.keys(LIEUX).forEach((cy) => LIEUX[cy].forEach((n) => { const k = norm(n); e.push({ cy, n: k, re: k === 'bissau' ? /(^|^(?!.*guine[ea][- ]bissau).*[^a-z0-9])bissau($|[^a-z0-9])/ : motRe(k) }); }));
  indexLieux._i = e.sort((a, b) => b.n.length - a.n.length);
  return indexLieux._i;
}
// Lieux nommés dans la question, dans l'ordre : [{ cy, nom }]. Le texte du
// lieu est retiré pour ne pas être relu comme un pays (« Niger State »).
function trouverLieux(qn) {
  let reste = qn;
  const out = [];
  indexLieux().forEach((e) => {
    const m = e.re.exec(reste);
    if (m) { out.push({ cy: e.cy, nom: e.n, pos: m.index }); reste = reste.replace(e.re, '$1 $2'); }
  });
  return { lieux: out.sort((a, b) => a.pos - b.pos).map((l) => ({ cy: l.cy, nom: l.nom })), reste };
}

function trouverPays(q, index, qnPrepare) {
  let reste = qnPrepare || (' ' + norm(q) + ' ');
  const trouves = [];
  index.forEach((e) => {
    const m = e.re.exec(reste);
    if (m) {
      if (!trouves.some((t) => t.cy === e.cy)) trouves.push({ cy: e.cy, pos: m.index });
      reste = reste.replace(e.re, '$1 $2');
    }
  });
  // Sigles : seulement s'ils sont écrits en capitales dans la question
  // (« car » est un mot courant en français et en anglais).
  [['RCA', 'CF'], ['CAR', 'CF'], ['RCI', 'CI'], ['RDC', 'CD'], ['DRC', 'CD']].forEach(([s, cy]) => {
    const m = new RegExp('(^|[^A-Za-z])' + s + '($|[^A-Za-z])').exec(String(q || ''));
    if (m && !trouves.some((t) => t.cy === cy)) trouves.push({ cy, pos: m.index });
  });
  // Dans l'ordre de la question : « Mali vs Burkina » se lit dans cet ordre.
  return trouves.sort((a, b) => a.pos - b.pos).map((t) => t.cy);
}

// ── Période ─────────────────────────────────────────────────────────────────
const JOUR = 86400000;
function debutJour(ms) { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); }
const NOMBRES = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, dix: 10, quinze: 15, trente: 30,
  one: 1, two: 2, three: 3, four: 4, five: 5, seven: 7, ten: 10, fifteen: 15, thirty: 30 };

// Mois nommés (FR/EN, sans accents) → index 0-11.
const MOIS = { janvier: 0, january: 0, fevrier: 1, february: 1, mars: 2, march: 2, avril: 3, april: 3, mai: 4, may: 4, juin: 5, june: 5,
  juillet: 6, july: 6, aout: 7, august: 7, septembre: 8, september: 8, octobre: 9, october: 9, novembre: 10, november: 10, decembre: 11, december: 11 };
const MOIS_RE = '(janvier|january|fevrier|february|mars|march|avril|april|mai|may|juin|june|juillet|july|aout|august|septembre|september|octobre|october|novembre|november|decembre|december)';
const MOIS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MOIS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// Date explicite écrite dans la question (« depuis le 1er décembre », « le
// 12 décembre », « since 3 December », « en novembre »). Sans année : la
// dernière occurrence passée (l'avenir pour l'agenda). Avant cet ajout, la
// date était ignorée sans un mot et la réponse portait sur 36 heures.
function lireDateExplicite(qn, maintenant, futur) {
  const annee = (mois, jour) => {
    const n = new Date(maintenant);
    let a = n.getFullYear();
    const t = new Date(a, mois, jour || 1).getTime();
    if (!futur && t > maintenant + JOUR) a -= 1;
    if (futur && new Date(a, mois + (jour ? 0 : 1), jour ? jour + 1 : 1).getTime() < maintenant) a += 1;
    return a;
  };
  const libJour = (j, mo, a) => ({ fr: j + (j === 1 ? 'er' : '') + ' ' + MOIS_FR[mo] + ' ' + a, en: j + ' ' + MOIS_EN[mo] + ' ' + a });
  let m;
  if ((m = qn.match(new RegExp('(?:depuis|since|from|a partir du|a compter du)(?: le| the)? (\\d{1,2})(?:er|e|st|nd|rd|th)? ' + MOIS_RE)))) {
    const j = parseInt(m[1], 10), mo = MOIS[m[2]], a = annee(mo, j);
    const l = libJour(j, mo, a);
    return { cle: 'date', depuis: new Date(a, mo, j).getTime(), jusqua: maintenant, fr: 'depuis le ' + l.fr, en: 'since ' + l.en };
  }
  if ((m = qn.match(new RegExp('(?:du|from) (\\d{1,2})(?:er)? (?:' + MOIS_RE + ' )?(?:au|to) (\\d{1,2}) ' + MOIS_RE)))) {
    const mo2 = MOIS[m[4]], mo1 = m[2] ? MOIS[m[2]] : mo2, j1 = parseInt(m[1], 10), j2 = parseInt(m[3], 10), a = annee(mo2, j2);
    const d = new Date(mo1 > mo2 ? a - 1 : a, mo1, j1).getTime(), f = new Date(a, mo2, j2 + 1).getTime();
    return { cle: 'date', depuis: d, jusqua: Math.min(f, futur ? f : maintenant), fr: 'du ' + libJour(j1, mo1, a).fr.replace(/ \d{4}$/, '') + ' au ' + libJour(j2, mo2, a).fr, en: 'from ' + libJour(j1, mo1, a).en.replace(/ \d{4}$/, '') + ' to ' + libJour(j2, mo2, a).en };
  }
  if ((m = qn.match(new RegExp('(?:^|[^0-9])(\\d{1,2})(?:er|st|nd|rd|th)? ' + MOIS_RE)))) {
    const j = parseInt(m[1], 10), mo = MOIS[m[2]], a = annee(mo, j);
    const d = new Date(a, mo, j).getTime();
    const l = libJour(j, mo, a);
    return { cle: 'date', depuis: d, jusqua: Math.min(d + JOUR, futur ? d + JOUR : maintenant), fr: 'le ' + l.fr, en: 'on ' + l.en };
  }
  if ((m = qn.match(new RegExp('(?:^|[^a-z])(?:en |in |de |du mois de |mois de |month of )?' + MOIS_RE + '(?: (\\d{4}))?(?:$|[^a-z])')))) {
    // « mai » est aussi un mot anglais (« may ») : seulement en français.
    if (m[1] === 'may' && !/\bin may\b/.test(qn)) return null;
    const mo = MOIS[m[1]], a = m[2] ? parseInt(m[2], 10) : annee(mo, 0);
    const d = new Date(a, mo, 1).getTime(), f = new Date(a, mo + 1, 1).getTime();
    return { cle: 'date', depuis: futur ? Math.max(d, maintenant) : d, jusqua: futur ? f : Math.min(f, maintenant), fr: 'en ' + MOIS_FR[mo] + ' ' + a, en: 'in ' + MOIS_EN[mo] + ' ' + a };
  }
  return null;
}

function lirePeriode(qn, maintenant, fenetreMs, futur) {
  const nb = (s) => (/^\d+$/.test(s) ? parseInt(s, 10) : NOMBRES[s]);
  let m;
  const explicite = lireDateExplicite(qn, maintenant, futur);
  if (explicite) return explicite;
  if (futur) {
    if ((m = qn.match(/(\d+|[a-z]+) (prochains jours|next days|days ahead)/)) && nb(m[1])) {
      return { cle: 'futur', depuis: maintenant, jusqua: maintenant + nb(m[1]) * JOUR, fr: 'les ' + nb(m[1]) + ' prochains jours', en: 'the next ' + nb(m[1]) + ' days' };
    }
    if (/semaine prochaine|next week|7 prochains|cette semaine|this week/.test(qn)) return { cle: 'futur', depuis: maintenant, jusqua: maintenant + 7 * JOUR, fr: 'les 7 prochains jours', en: 'the next 7 days' };
    if (/mois prochain|next month|ce mois|this month/.test(qn)) return { cle: 'futur', depuis: maintenant, jusqua: maintenant + 31 * JOUR, fr: 'les 31 prochains jours', en: 'the next 31 days' };
    return { cle: 'futur', depuis: maintenant, jusqua: maintenant + 30 * JOUR, fr: 'les 30 prochains jours', en: 'the next 30 days' };
  }
  if (/aujourd'?hui|ce jour|today|ce matin|this morning/.test(qn)) return { cle: 'jour', depuis: debutJour(maintenant), jusqua: maintenant, fr: 'aujourd\'hui', en: 'today' };
  if (/\bhier\b|yesterday/.test(qn)) return { cle: 'hier', depuis: debutJour(maintenant) - JOUR, jusqua: debutJour(maintenant), fr: 'hier', en: 'yesterday' };
  if ((m = qn.match(/(\d+|[a-z]+) (derniers jours|dernieres 24|jours|last days|days)\b/)) && nb(m[1]) && !/prochain/.test(qn)) {
    return { cle: 'jours', depuis: maintenant - nb(m[1]) * JOUR, jusqua: maintenant, fr: 'les ' + nb(m[1]) + ' derniers jours', en: 'the last ' + nb(m[1]) + ' days' };
  }
  if ((m = qn.match(/(\d+) ?(h|heures|hours)\b/))) {
    const h = parseInt(m[1], 10);
    return { cle: 'heures', depuis: maintenant - h * 3600000, jusqua: maintenant, fr: 'les ' + h + ' dernières heures', en: 'the last ' + h + ' hours' };
  }
  if (/semaine derniere|semaine passee|last week|past week|7 derniers/.test(qn)) return { cle: 'jours', depuis: maintenant - 7 * JOUR, jusqua: maintenant, fr: 'les 7 derniers jours', en: 'the last 7 days' };
  if (/cette semaine|this week|de la semaine/.test(qn)) {
    const d = new Date(debutJour(maintenant)); const j = (d.getDay() + 6) % 7; // lundi = 0
    return { cle: 'semaine', depuis: d.getTime() - j * JOUR, jusqua: maintenant, fr: 'cette semaine (depuis lundi)', en: 'this week (since Monday)' };
  }
  if (/ce mois|this month|du mois|depuis le debut du mois/.test(qn)) {
    const d = new Date(maintenant); d.setDate(1); d.setHours(0, 0, 0, 0);
    return { cle: 'mois', depuis: d.getTime(), jusqua: maintenant, fr: 'ce mois-ci (depuis le 1er)', en: 'this month (since the 1st)' };
  }
  if (/mois dernier|last month|30 derniers|past month/.test(qn)) return { cle: 'jours', depuis: maintenant - 30 * JOUR, jusqua: maintenant, fr: 'les 30 derniers jours', en: 'the last 30 days' };
  const h = Math.round(fenetreMs / 3600000);
  return { cle: 'fenetre', depuis: maintenant - fenetreMs, jusqua: maintenant, fr: 'les ' + h + ' dernières heures', en: 'the last ' + h + ' hours', parDefaut: true };
}

// ── Thèmes ──────────────────────────────────────────────────────────────────
// Un thème filtre les faits sur leur titre et leur chapô (mots entiers ou
// racines). Il ne reclasse rien : le niveau d'un fait reste celui calculé.
const THEMES = [
  { cle: 'terrorisme', fr: 'attaques et violences armées', en: 'attacks and armed violence',
    q: /(terror|jihad|djihad|attaque|attentat|embuscade|violence|arme|attack|militant|insurg|bandit|groupes? arme|securitaire|security|surete)/,
    re: /(terror|jihad|djihad|attaqu|attentat|embuscad|frappe|drone|tue[se]?\b|morts?\b|killed|attack|militant|insurg|bandit|arme[se]?\b|armed|gunmen|assaillant|jnim|eigs|iswap|boko|shebab|shabaab|m23|adf|explosi|ied|massacr|affrontement|clash)/ },
  { cle: 'enlevement', fr: 'enlèvements', en: 'kidnappings',
    q: /(enlev|kidnap|rapt|otage|hostage|abduct)/, re: /(enlev|kidnap|rapt|otage|hostage|abduct|sequestr)/ },
  { cle: 'manifestation', fr: 'manifestations et grèves', en: 'protests and strikes',
    q: /(manifest|protest|greve|strike|emeute|riot|troubles?|unrest)/, re: /(manifest|protest|greve|strike|emeute|riot|sit-in|marche de|troubles|unrest|contestation|barricad)/ },
  { cle: 'politique', fr: 'politique et élections', en: 'politics and elections',
    q: /(politi|elect|scrutin|vote|campagne|gouvernement|coup d'etat|putsch|junte|junta)/, re: /(elect|scrutin|vote|campagne|candidat|presiden|gouvernement|ministre|coup d'etat|putsch|junte|junta|parlement|assemblee|opposition|parti)/ },
  { cle: 'criminalite', fr: 'criminalité', en: 'crime',
    q: /(crimin|braquage|vol|robbery|trafic|drogue|pirat|cambriol)/, re: /(crimin|braquag|vol a main|robbery|robber|trafic|drogue|cocaine|pirat|cambriol|gang|escroquer|fraud|arnaque)/ },
  { cle: 'humanitaire', fr: 'situation humanitaire', en: 'humanitarian situation',
    q: /(humanit|refugi|deplace|inondation|flood|famine|secheresse|drought)/, re: /(humanit|refugi|deplace|displaced|inond|flood|famine|secheress|drought|faim|hunger|malnutri|sinistr)/ },
  { cle: 'sante', fr: 'santé et épidémies', en: 'health and epidemics',
    q: /(sante|health|epidemi|cholera|ebola|mpox|variole|paludisme|malaria)/, re: /(epidemi|cholera|ebola|mpox|variole|paludisme|malaria|dengue|meningit|fievre|fever|outbreak|vaccin)/ },
  { cle: 'transport', fr: 'routes et déplacements', en: 'roads and travel',
    q: /(route|axe|deplacement|transport|voyage|travel|road|corridor|frontiere|border|checkpoint|convoi|convoy)/, re: /(route|axe |road|corridor|frontiere|border|checkpoint|barrage|convoi|convoy|aeroport|airport|vol annul|flight|port de|accident)/ },
  { cle: 'economie', fr: 'économie et finance', en: 'economy and finance',
    q: /(econom|financ|inflation|prix|carburant|fuel|penurie|shortage|banque|bank|dette|debt|monnaie|currency|investis)/, re: /(econom|financ|inflation|prix|price|carburant|fuel|penurie|shortage|banque|bank|dette|debt|monnaie|currency|fcfa|naira|cedi|investis|bourse|budget)/ },
];

// Thème « attaques » : ce qui FILTRE une réponse est plus strict que `re`, qui
// sert aussi au regroupement des doublons. Mesuré le 26/12/2026 : « Attaques au
// Mali » montrait un incendie de bus, une dette entre collègues (« tue ») et les
// retraités de l'Armée de l'air (« armée » lu comme « armé »).
THEMES[0].filtre = /(terror|jihad|djihad|attaqu|attentat|embuscad|frappes? (aerienne|de drone)|drone|attack|militant|insurg|bandit|\barmes?\b|\barmed\b|hommes armes|gunmen|assaillant|jnim|eigs|iswap|boko|shebab|shabaab|\bm23\b|\badf\b|explosi|\bied\b|massacr|affrontement|clash|combats|milice|militia|fusillade|par balles?|shot dead|shooting|assassin|vol de betail|cattle (raid|rustl))/;

// Routes et déplacements : « en route pour le sommet », « feuille de route » ne
// disent rien d'une route.
const TRANSPORT_RE = THEMES.find((t) => t.cle === 'transport').re;
THEMES.find((t) => t.cle === 'transport').filtre = { test: (t) => TRANSPORT_RE.test(t.replace(/(en route|feuille de route|mise en route)/g, ' ')) };

// ── Sujets précis (26/12/2026) ──────────────────────────────────────────────
// Un thème est large : « inondations » ramenait tout l'humanitaire (expulsions,
// irrigation), « piraterie » toute la criminalité, « JNIM » rien dès que la
// presse écrivait GSIM. Un sujet nommé filtre sur ses synonymes, en français
// et en anglais. `repli` : le thème montré, en le disant, quand rien ne nomme
// le sujet.
const SUJETS = [
  ['inondation', 'inondations', 'floods', /\b(inondations?|crues?|floods?|flooding)\b/, /\b(inondations?|inondee?s?|crues?|floods?|flooded|flooding)\b/],
  ['incendie', 'incendies', 'fires', /\b(incendies?|fires?)\b/, /\b(incendies?|fires?|blaze)\b/],
  ['accident', 'accidents', 'accidents', /\b(accidents?|collisions?|crash(es)?)\b/, /(\baccident|collision|carambolage|renverse|percute|\bcrash)/],
  ['piraterie', 'piraterie', 'piracy', /\b(pirates?|piraterie|piracy)\b/, /(\bpirates?\b|piraterie|\bpiracy\b|arraisonn|navire[^.]{0,30}attaqu|attaqu[^.]{0,30}navire|(vessel|ship)[^.]{0,30}(attack|hijack)|(attack|hijack)[^.]{0,30}(vessel|ship)\b)/],
  ['coupeurs', 'coupeurs de route', 'highway robbery', /\b(coupeurs? de routes?|highway (robbery|robbers|bandits))\b/, /(coupeurs? de routes?|braquage[^.]{0,40}\b(route|axe)\b|highway|\bbandits?\b|attaqu[^.]{0,30}\b(car|bus)\b)/],
  ['couvrefeu', 'couvre-feu', 'curfew', /\b(couvre[- ]feux?|curfews?)\b/, /(couvre[- ]feu|curfew)/],
  ['orpaillage', 'orpaillage', 'illegal mining', /\b(orpaillage|orpailleurs?|illegal mining|galamsey)\b/, /(orpaill|illegal mining|illegal miners?|galamsey)/],
  ['ebola', 'Ebola', 'Ebola', /\bebola\b/, /\bebola\b/],
  ['cholera', 'choléra', 'cholera', /\bcholera\b/, /\bcholera\b/],
  ['mpox', 'mpox', 'mpox', /\b(mpox|variole)\b/, /\b(mpox|variole du singe|monkeypox)\b/],
  ['greve', 'grèves', 'strikes', /\b(greves?|strikes?|debrayages?)\b/, /(\bgreves?\b|grevistes?|debrayage|\bstrikes?\b|arret de travail)/],
  ['jnim', 'JNIM', 'JNIM', /\b(jnim|gsim|katibas?)\b/, /(\bjnim\b|\bgsim\b|groupe de soutien a l'islam|\bkatibas?\b)/, 'terrorisme'],
  ['eigs', 'État islamique', 'Islamic State', /(\b(eigs|issp|daech|isis)\b|etat islamique|islamic state)/, /(\b(eigs|issp|daech|isis|iswap)\b|etat islamique|islamic state)/, 'terrorisme'],
  ['boko', 'Boko Haram', 'Boko Haram', /\b(boko haram|iswap)\b/, /\b(boko haram|iswap)\b/, 'terrorisme'],
  ['shabaab', 'Al-Shabaab', 'Al-Shabaab', /\b(al[- ])?(shabaab|shabab|shebabs?|chebabs?)\b/, /(shabaab|shabab|shebab|chebab)/, 'terrorisme'],
  ['m23', 'M23', 'M23', /\b(m23|afc)\b/, /\b(m23|afc)\b/, 'terrorisme'],
  ['adf', 'ADF', 'ADF', /\badf\b/, /(\badf\b|forces democratiques alliees|allied democratic forces)/, 'terrorisme'],
  ['wagner', 'Wagner / Africa Corps', 'Wagner / Africa Corps', /\b(wagner|africa corps)\b/, /(wagner|africa corps)/, 'terrorisme'],
].map(([cle, fr, en, q, re, repli]) => ({ cle, fr, en, q, re, repli: repli || null }));
// Deux sujets de même nature s'ajoutent (« inondations et incendies », « JNIM ou
// EIGS ») ; un groupe armé et un type de fait se croisent.
function correspondSujets(f, sujets) {
  if (!sujets || !sujets.length) return true;
  const t = texteFait(f);
  const dit = (s) => { const x = SUJETS.find((y) => y.cle === s.cle); return !x || x.re.test(t); };
  const groupes = sujets.filter((s) => s.repli);
  const faits = sujets.filter((s) => !s.repli);
  return (!groupes.length || groupes.some(dit)) && (!faits.length || faits.some(dit));
}

// ── Intention ───────────────────────────────────────────────────────────────
function lireIntention(qn, nbPays) {
  if (/(ce que (nous|vous|tu|l'appli) ne sai|angle mort|blind spot|pays muets?|ne savons pas|don'?t know|what we do not know|couverture|coverage|zones? d'ombre)/.test(qn)) return 'inconnu';
  if (/(agenda|evenement|evenements|a venir|prevu|prevue|programme|calendrier|colloque|seminaire|salon|festival|concert|match|ceremonie|fete|jour ferie|ferie|tabaski|ramadan|magal|upcoming|scheduled|event|holiday|what'?s planned)/.test(qn)) return 'agenda';
  if (/(pourquoi|qu'est-ce qui (porte|explique|justifie)|ce qui (porte|explique|justifie)|justifi|sur quoi repose|why|explain|what drives|drivers|based on)/.test(qn)) return 'pourquoi';
  if (nbPays >= 2 && /(compar|versus|\bvs\b|entre|difference|plus (dangereux|risque|expose)|which is|between)/.test(qn)) return 'comparer';
  if (nbPays === 0 && /(quels? pays|which countr|les plus (exposes|dangereux|a risque|risques|touches)|most (exposed|dangerous|at risk|affected)|classement|ranking|top \d*|en rouge|en marron|en orange|au rouge|au marron|niveau (rouge|marron|orange)|red|maroon|countries)/.test(qn)) return 'classement';
  if (nbPays >= 2) return 'comparer';
  return 'situation';
}

const NIVEAUX = ['vert', 'jaune', 'orange', 'marron', 'rouge'];
function lireNiveauDemande(qn) {
  if (/\brouge|\bred\b/.test(qn)) return 'rouge';
  if (/\bmarron|maroon|brown/.test(qn)) return 'marron';
  if (/\borange\b/.test(qn)) return 'orange';
  if (/\bjaune|yellow/.test(qn)) return 'jaune';
  return null;
}

// Mots qui ne disent rien du sujet : formules de question, période, niveau,
// verbes vides. Ce qui reste après eux, les pays, les lieux, les régions et
// les mots de thème, est cherché tel quel dans les faits (« JNIM », « Boko
// Haram », « Wagner », « Tinubu »). Mesuré le 16/12/2026 : ces questions
// recevaient le panorama des 54 pays, sans rapport avec ce qui était demandé.
const MOTS_VIDES = new Set(('quel quelle quels quelles est sont etait etaient ce cet cette ces se sa son ses le la les l un une des du de d en au aux a '
  + 'et ou ni mais donc or car que qu qui quoi dont ou comment pourquoi quand combien y il ils elle elles on nous vous je j tu me te moi toi lui leur leurs '
  + 'situation situations securitaire securite surete point etat etats actu actus actualite actualites news nouvelle nouvelles info infos information informations '
  + 'derniere dernieres dernier derniers recent recente recentes recents latest last recently neuf new quoi passe passer passee fait faire fais font '
  + 'ya t sur dans pour par avec sans chez vers entre depuis since from to of the in on at for about with what whats how is are was were any there '
  + 'happening happened going happen tell me give donne donner dis dire montre montrer resume resumer summary summarize overview apercu panorama brief briefing '
  + 'jour journee semaine mois annee hier aujourd hui today yesterday week month year matin soir heure heures hours jours days derniers prochains prochaines next '
  + 'pays country countries region regions zone zones afrique africa africain africaine monde world nord sud est ouest north south east west centre central '
  + 'niveau niveaux level levels alerte alertes alert alerts critique critiques critical grave graves eleve eleves elevee elevees high moderate modere '
  + 'rouge marron orange jaune vert red maroon brown yellow green risque risques risk risks danger dangereux dangerous sur safe safety '
  + 'savoir connaitre voir regarder suivre veille monitor monitoring svp please merci stp plait peux pouvez peut can could would should '
  + 'mon ma mes notre nos votre vos tout tous toute toutes all every plus moins tres more most less very bien autre autres other others '
  + 'cas lieu place lieux aussi also encore still deja already ici here la-bas there actuellement currently maintenant now '
  + "aujourd'hui er 1er incident incidents evenement evenements event events fait faits fact facts agenda calendrier sujet propos concernant regarding "
  + 'this these those venir ' // « this week » était lu comme un mot cherché (26/12/2026)
  + 'liste list donnees data base y-a-t-il y-a il-y-a eu ete been has have had will sera seront'
).split(' '));

// Salutations, remerciements, demande d'aide : une réponse courte, pas le
// panorama des 54 pays (mesuré : « Bonjour » et « Merci » le recevaient).
const SALUT_RE = /^(bonjour|bonsoir|salut|coucou|hello|hi|hey|good (morning|evening|afternoon)|merci|merci beaucoup|thanks|thank you|thx|ok|okay|d'accord|super|parfait|top|au revoir|bye|a bientot)( louis| veille active)?[ !.]*$/;
const AIDE_RE = /(^aide$|^help$|que (sais|peux)[- ]tu faire|qu'est-ce que tu (sais|peux) faire|what can you do|how can you help|comment (t'utiliser|te poser|poser une question)|exemples? de questions?)/;
// Évolution des niveaux : « quels pays se dégradent ? », « ont changé de
// niveau ? ». Avant, une liste figée des pays exposés, sans rapport.
const EVOLUTION_RE = /(se degrad|s'aggrav|aggrav|en hausse|qui montent|monte de niveau|ont change|change de niveau|changements? de niveau|evolution|evolue|ameliore|s'ameliore|en baisse|qui baissent|deteriorat|worsen|improv|changed level|level changes?|trend|rising|going up|going down)/;

function motsClesQuestion(qn, theme) {
  const out = [];
  qn.split(/[^a-z0-9'-]+/).map((m) => m.replace(/^['-]+|['-]+$/g, '').replace(/^(l|d|qu|j|s|n|c)'/, '').replace(/-(t-)?(il|ils|elle|elles|on|ci|la|vous|nous|tu)$/, '')).forEach((m) => {
    if (!m || MOTS_VIDES.has(m) || /^\d+$/.test(m)) return;
    if (m.length < 3 && !/^[a-z]\d+$/.test(m)) return; // « M23 » garde son nom
    if (THEMES.some((t) => t.q.test(' ' + m + ' '))) return;
    if (Object.prototype.hasOwnProperty.call(MOIS, m) || NOMBRES[m]) return;
    if (/^(prochain|dernier|passe|precedent|suivant|actuel)/.test(m)) return;
    if (out.indexOf(m) === -1) out.push(m);
  });
  return out.slice(0, 4);
}

/**
 * interpreterQuestion(question, ctx) → ce que la question demande.
 * ctx : { maintenant, fenetreMs, pays: [{ cy, noms: [...] }], paysCourant }
 * Aucune donnée n'est lue ici : seulement la question.
 */
function interpreterQuestion(question, ctx) {
  const c = ctx || {};
  const maintenant = c.maintenant != null ? c.maintenant : Date.now();
  const fenetreMs = c.fenetreMs || 36 * 3600000;
  const qn = ' ' + norm(question) + ' ';
  const index = c._index || indexPays(c.pays || []);
  // Régions d'abord, puis lieux, puis pays, chacun retiré du texte avant le
  // suivant : « golfe de Guinée » ne doit pas faire lire « Guinée », ni
  // « Niger State » le Niger.
  let reste = qn;
  const regions = [];
  REGIONS.forEach((r) => r.noms.forEach((n) => { const re = motRe(n); if (re.test(reste)) { if (!regions.includes(r)) regions.push(r); reste = reste.replace(re, '$1 $2'); } }));
  const tl = trouverLieux(reste);
  reste = tl.reste;
  // « Le Congo » sans précision : deux pays. On demande lequel.
  let ambigu = null;
  AMBIGUS.forEach((a) => { if (!ambigu && a.re.test(reste) && !a.precis.test(reste)) { ambigu = a.choix; reste = reste.replace(a.re, '$1 '); } });
  const pays = trouverPays(question, index, reste);
  index.forEach((e) => { reste = reste.replace(e.re, '$1 $2'); });
  tl.lieux.forEach((l) => { if (!pays.includes(l.cy)) pays.push(l.cy); });
  const nommes = pays.length;
  regions.forEach((r) => r.pays.forEach((cy) => { if (!pays.includes(cy)) pays.push(cy); }));
  let intention = lireIntention(qn, nommes + regions.length);
  // Sujets précis : leurs mots ne comptent ensuite ni comme thème ni comme
  // mot-clé littéral.
  let sujets = SUJETS.filter((s) => s.q.test(qn));
  const sansSujets = (t) => SUJETS.filter((s) => s.q.test(qn)).reduce((x, s) => x.replace(new RegExp(s.q.source, 'g'), ' '), t);
  const qnTheme = sansSujets(qn);
  const theme = THEMES.find((t) => t.q.test(qnTheme)) || null;
  // « Grèves et manifestations » : le thème couvre les deux, la grève seule
  // écarterait les manifestations.
  if (theme && theme.cle === 'manifestation') sujets = sujets.filter((s) => s.cle !== 'greve');
  // « Ici », « ce pays » : le pays déjà choisi dans l'appli, s'il y en a un.
  if (!pays.length && c.paysCourant && /(ici|ce pays|this country|le pays selectionne|mon pays|chez nous)/.test(qn)) pays.push(c.paysCourant);
  // Question sur l'outil : réponse immédiate. Un pays nommé l'emporte (sauf
  // pour le bulletin, qui se demande souvent « pour la Côte d'Ivoire »).
  // Une question sur le site (contact, délais, horaires, zones…) passe
  // avant les autres réponses rapides : la fiche dit ce que le site affirme.
  const fiche = (nommes === 0 && !regions.length && savoir.trouverFicheSite) ? savoir.trouverFicheSite(question) : null;
  const faq = fiche ? { cle: 'site:' + fiche.cle } : trouverFaq(qn);
  if (faq && (nommes === 0 && !regions.length || faq.cle === 'bulletin')) intention = 'faq';
  else if (SALUT_RE.test(norm(question))) intention = 'salut';
  else if (AIDE_RE.test(norm(question))) intention = 'aide';
  else if (!nommes && !regions.length && EVOLUTION_RE.test(qn)) intention = 'evolution';
  if (ambigu && !pays.length && intention !== 'faq') intention = 'ambigu';
  else ambigu = null;
  const motsCles = (intention === 'faq' || intention === 'salut' || intention === 'aide' || intention === 'ambigu' || intention === 'evolution') ? [] : motsClesQuestion(sansSujets(reste), theme);
  const periode = lirePeriode(qn, maintenant, fenetreMs, intention === 'agenda');
  return {
    question: String(question || '').trim(), pays, regions: regions.map((r) => ({ cle: r.cle, fr: r.fr, en: r.en, pays: r.pays })),
    lieux: tl.lieux, motsCles, sujets: sujets.map((s) => ({ cle: s.cle, fr: s.fr, en: s.en, repli: s.repli })), ambigu, maintenant,
    intention, faq: intention === 'faq' ? faq.cle : null, theme: theme ? { cle: theme.cle, fr: theme.fr, en: theme.en } : null,
    periode, niveau: lireNiveauDemande(qn), vide: !norm(question),
  };
}

// Un mot-clé correspond au début d'un mot du fait (« attaqu » trouve
// « attaques ») ; tous les mots-clés doivent y être. Un lieu correspond à la
// ville notée par la collecte ou à un mot entier du titre ou du chapô.
function texteFait(f) { return ' ' + norm((f.titre || '') + ' ' + (f.titreFr || '') + ' ' + (f.texte || '') + ' ' + (f.ville || '')) + ' '; }
function correspondMots(f, mots) {
  if (!mots || !mots.length) return true;
  const t = texteFait(f);
  return mots.every((m) => new RegExp('(^|[^a-z0-9])' + echapRe(m.replace(/s$/, '')) ).test(t));
}
function correspondLieux(f, lieux) {
  if (!lieux || !lieux.length) return true;
  const t = texteFait(f);
  const v = norm(f.ville || '');
  return lieux.some((l) => v === l || motRe(l).test(t));
}
function themeParCle(cle) { return THEMES.find((t) => t.cle === cle) || null; }
function correspondTheme(fait, themeCle) {
  if (!themeCle) return true;
  const t = themeParCle(themeCle);
  if (!t) return true;
  if (themeCle === 'humanitaire' && fait.cat === 'humanitaire') return true;
  if (themeCle === 'economie' && fait.cat === 'economique') return true;
  if (themeCle === 'politique' && fait.cat === 'politique') return true;
  return (t.filtre || t.re).test(norm((fait.titre || '') + ' ' + (fait.titreFr || '') + ' ' + (fait.texte || '')));
}

// ── Regroupement des faits : un fait, une ligne ─────────────────────────────
const RANG_NIVEAU = { crit: 0, high: 1, mod: 2, low: 3 };
const RANG_COTATION = { valide: 0, confirme: 1, probable: 2, non_confirme: 3, infirme: 4 };
const VIDES = new Set(('le la les un une des du de d l et ou en au aux a pour par sur dans avec sans ce cette ces son sa ses leur leurs qui que quoi dont est sont ete apres avant contre entre plus moins tres '
  + 'the of in on at to for and or with by from as is are was were has have after over its their an new says said').split(' '));
function racines(titre, motsPays) {
  const out = new Set();
  norm(titre).split(/[^a-z0-9]+/).forEach((m) => {
    if (m.length < 3 || VIDES.has(m) || motsPays.has(m) || /^\d+$/.test(m)) return;
    out.add(m.slice(0, 5));
  });
  return out;
}
const ECART_MAX_MS = 4 * JOUR;
function nombres(titre) {
  const out = new Set();
  (String(titre || '').match(/\b\d{1,4}\b/g) || []).forEach((n) => { const v = parseInt(n, 10); if (v >= 2 && !(v >= 1900 && v <= 2100)) out.add(v); });
  return out;
}
// Thèmes assez précis pour désigner un type d'événement (les thèmes larges,
// politique, économie, transport, n'en désignent pas).
const THEMES_EVENEMENT = ['terrorisme', 'enlevement', 'manifestation', 'criminalite', 'humanitaire', 'sante'];
function themesEvenement(t) {
  const n = norm(t);
  return new Set(THEMES_EVENEMENT.filter((k) => THEMES.find((x) => x.cle === k).re.test(n)));
}
function memeFait(a, b) {
  if (a.cy !== b.cy) return false;
  if (a.publieMs && b.publieMs && Math.abs(a.publieMs - b.publieMs) > ECART_MAX_MS) return false;
  if (a.url && b.url && a.url === b.url) return true;
  if (noyau.articlesSontDoublons && noyau.articlesSontDoublons({ title: a.titre }, { title: b.titre })) return true;
  if (a.titreFr && b.titreFr && noyau.articlesSontDoublons && noyau.articlesSontDoublons({ title: a.titreFr }, { title: b.titreFr })) return true;
  let commun = 0;
  a._r.forEach((r) => { if (b._r.has(r)) commun++; });
  // Pont local, plus large que celui du noyau (qui sert au dédoublonnage de
  // production et n'est pas touché ici) : un même nombre (un bilan, pas une
  // année) ET un même thème d'événement, à moins de deux jours. « Terrorists
  // abduct 14 students » et « police confirm 14 students abducted » sont un
  // seul enlèvement.
  if (a._n.size && b._n.size && (!a.publieMs || !b.publieMs || Math.abs(a.publieMs - b.publieMs) <= 2 * JOUR)
      && [...a._n].some((n) => b._n.has(n)) && [...a._t].some((t) => b._t.has(t))) return true;
  const min = Math.min(a._r.size, b._r.size);
  if (!min) return false;
  const part = commun / min;
  return (commun >= 3 && part >= 0.6) || (commun >= 4 && part >= 0.5);
}

/**
 * regrouperFaits(faits, nomsPays) : replie les faits qui décrivent le même
 * événement. Le plus grave puis le plus récent porte le titre ; les autres
 * médias sont listés. Deux médias distincts → « Confirmé » (sauf si un
 * analyste a infirmé). Une même source qui republie ne recoupe rien.
 */
function regrouperFaits(faits, nomsPays) {
  const motsPays = new Set();
  Object.values(nomsPays || {}).forEach((n) => norm(n).split(/[^a-z0-9]+/).forEach((m) => m && motsPays.add(m)));
  const tries = (faits || []).filter((f) => f && f.titre).map((f) => Object.assign({}, f, { _r: racines(f.titreFr || f.titre, motsPays), _n: nombres(f.titre), _t: themesEvenement(f.titre + ' ' + (f.titreFr || '')) }))
    .sort((x, y) => ((RANG_NIVEAU[x.niveau] ?? 4) - (RANG_NIVEAU[y.niveau] ?? 4)) || ((y.publieMs || 0) - (x.publieMs || 0)));
  const groupes = [];
  // Un groupe ne réunit que des faits d'un même pays (memeFait l'exige) :
  // l'index par pays évite de comparer chaque fait à tout le continent
  // (près d'une seconde pour 1 400 faits, le 18/12/2026).
  const parPays = new Map();
  tries.forEach((f) => {
    const duPays = parPays.get(f.cy) || [];
    const g = duPays.find((x) => x.membres.some((m) => memeFait(m, f)));
    if (!g) {
      const nouveau = { membres: [f], fait: { id: f.id, titre: f.titre, titreFr: f.titreFr || null, cy: f.cy, niveau: f.niveau, publieMs: f.publieMs || null,
        url: f.url || null, cotation: f.cotation || 'non_confirme', sources: f.source ? [f.source] : [], liens: f.url ? [{ source: f.source || null, url: f.url }] : [], cat: f.cat || null } };
      groupes.push(nouveau);
      duPays.push(nouveau);
      parPays.set(f.cy, duPays);
      return;
    }
    g.membres.push(f);
    const fg = g.fait;
    if (f.source && !fg.sources.includes(f.source)) {
      fg.sources.push(f.source);
      if (f.url && !fg.liens.some((l) => l.url === f.url)) fg.liens.push({ source: f.source, url: f.url });
    }
    if ((RANG_COTATION[f.cotation] ?? 9) < (RANG_COTATION[fg.cotation] ?? 9)) fg.cotation = f.cotation;
    if (!fg.url && f.url) fg.url = f.url;
  });
  return groupes.map((g) => {
    const f = g.fait;
    if (f.sources.length > 1 && f.cotation !== 'valide' && f.cotation !== 'infirme') f.cotation = 'confirme';
    f.reprises = g.membres.length;
    return f;
  });
}

// ── Libellés ────────────────────────────────────────────────────────────────
const LIB = {
  fr: {
    niv: { vert: 'Vert (stable)', jaune: 'Jaune (modéré)', orange: 'Orange (élevé)', marron: 'Marron (critique)', rouge: 'Rouge (grave)' },
    cot: { valide: 'Validé analyste', confirme: 'Confirmé', probable: 'Probable', non_confirme: 'Non confirmé', infirme: 'Infirmé par l\'analyste' },
    cotP: { valide: 'Validés analyste', confirme: 'Confirmés', probable: 'Probables', non_confirme: 'Non confirmés', infirme: 'Infirmés par l\'analyste' },
    grav: { crit: 'critique', high: 'élevé', mod: 'modéré' },
  },
  en: {
    niv: { vert: 'Green (stable)', jaune: 'Yellow (moderate)', orange: 'Orange (high)', marron: 'Maroon (critical)', rouge: 'Red (severe)' },
    cot: { valide: 'Analyst-validated', confirme: 'Confirmed', probable: 'Probable', non_confirme: 'Unconfirmed', infirme: 'Rejected by analyst' },
    cotP: { valide: 'Analyst-validated', confirme: 'Confirmed', probable: 'Probable', non_confirme: 'Unconfirmed', infirme: 'Rejected by analyst' },
    grav: { crit: 'critical', high: 'high', mod: 'moderate' },
  },
};
function pluriel(n, s, p) { return n + ' ' + (n > 1 ? p : s); }
// « au Sénégal », « en Côte d'Ivoire », « aux Comores », « à Maurice ».
const PAYS_AU = ['BJ', 'BF', 'BI', 'CM', 'CV', 'CG', 'GA', 'GH', 'KE', 'LS', 'LR', 'MW', 'ML', 'MA', 'MZ', 'NE', 'NG', 'RW', 'SN', 'SD', 'SS', 'TD', 'TG', 'ZW', 'BW'];
const PAYS_AUX = ['KM', 'SC'];
const PAYS_A = ['MU', 'MG', 'DJ', 'ST'];
function dansPays(cy, nom, lg) {
  if (lg === 'en') return 'in ' + nom;
  if (PAYS_AUX.includes(cy)) return 'aux ' + nom;
  if (PAYS_A.includes(cy)) return 'à ' + nom;
  if (PAYS_AU.includes(cy)) return 'au ' + nom;
  return 'en ' + nom;
}
function decompteCotations(groupes, lg) {
  const c = {};
  groupes.forEach((g) => { c[g.cotation] = (c[g.cotation] || 0) + 1; });
  return ['valide', 'confirme', 'probable', 'non_confirme', 'infirme'].filter((k) => c[k])
    .map((k) => c[k] + ' ' + (c[k] > 1 ? LIB[lg].cotP[k] : LIB[lg].cot[k]).toLowerCase()).join(', ');
}
// La tendance se lit dans l'archive quotidienne, mais elle est dite par
// rapport au niveau AFFICHÉ (calculé à l'instant, collecte comprise). Mesuré
// le 16/12/2026 : « Maurice — Jaune, en hausse, depuis Jaune » (l'archive du
// jour disait orange, le calcul de l'instant jaune). Le point de départ reste
// celui de l'archive ; l'arrivée est le niveau affiché.
function phraseTendance(t, lg, niveauActuel) {
  if (!t || t.points < 2) return '';
  const L = LIB[lg].niv;
  const ordre = ['vert', 'jaune', 'orange', 'marron', 'rouge'];
  const crans = (niveauActuel && ordre.indexOf(niveauActuel) >= 0 && ordre.indexOf(t.de) >= 0) ? ordre.indexOf(niveauActuel) - ordre.indexOf(t.de) : t.crans;
  if (crans === 0) return lg === 'en' ? 'same level as ' + t.points + ' daily readings ago' : 'même niveau qu\'il y a ' + t.points + ' relevés quotidiens';
  const de = L[t.de] ? L[t.de].split(' ')[0] : t.de;
  return crans > 0
    ? (lg === 'en' ? 'up from ' + de + ' over the last ' + t.points + ' readings' : 'en hausse, depuis ' + de + ', sur les ' + t.points + ' derniers relevés')
    : (lg === 'en' ? 'down from ' + de + ' over the last ' + t.points + ' readings' : 'en baisse, depuis ' + de + ', sur les ' + t.points + ' derniers relevés');
}

const FAITS_MAX = 8;
const GROUPER_MAX = 150;

/**
 * composerReponse(interp, donnees, lang) → { blocs, suggestions }
 * donnees : {
 *   pays: { CY: { nom, niveau, tendance, angleMort:{muet,horsAlerte,sourceUnique,socleAncien}, socle:[{titre,date,ageJ}], facteurs:[label] } },
 *   faits: [{ id, titre, titreFr, cy, niveau, publieMs, source, url, cotation, cat, texte }],
 *   agenda: [{ titre, dateMs, cy, nomLieu, type, src, surl, estime }],
 *   classement: [{ cy, nom, niveau, total100 }],
 *   couverture: { fenetreH, depuisMs (plus ancien fait disponible), sources: [...] },
 * }
 * Toute phrase est un gabarit rempli par la base. Rien d'autre.
 */
function composerReponse(interp, donnees, lang) {
  const lg = lang === 'en' ? 'en' : 'fr';
  const en = lg === 'en';
  const d = donnees || {};
  const P = d.pays || {};
  const blocs = [];
  const sugg = [];
  // `rien` : la base n'a pas ce qui est demandé ; la page lance alors d'elle-même
  // la recherche web (26/12/2026, YORO).
  let rien = false;
  const rendre = (i) => Object.assign(fin(blocs, sugg, d, lg, i), { rien });
  const nom = (cy) => (P[cy] && P[cy].nom) || cy;
  const per = interp.periode || {};
  const perLib = en ? per.en : per.fr;

  if (interp.vide) {
    return { blocs: [{ t: 'texte', texte: en ? 'Ask a question about a country, a region, a period or a theme.' : 'Posez une question sur un pays, une région, une période ou un thème.' }], suggestions: exemples(lg) };
  }

  if (interp.intention === 'faq') {
    return { blocs: reponseFaq(interp.faq, d, lg, interp), suggestions: [], faq: true };
  }
  const groupesDe = (cys, theme, o) => {
    const op = o || {};
    const pr = op.per || per;
    const su = op.sujets || [];
    const f = (d.faits || []).filter((x) => cys.includes(x.cy) && (x.publieMs || 0) >= pr.depuis && (x.publieMs || 0) <= pr.jusqua + 3600000 && correspondTheme(x, theme)
      && correspondSujets(x, su) && correspondMots(x, op.mots) && correspondLieux(x, op.lieux));
    // Le titre dit de quoi parle l'actu : un fait dont seul le corps cite le
    // thème (« Noël paisible à Kaduna » pour « enlèvements ») passe après.
    const auTitre = (x) => {
      const t = { titre: x.titre, titreFr: x.titreFr };
      return correspondTheme(t, theme) && correspondSujets(t, su) && correspondMots(t, op.mots) && correspondLieux(t, op.lieux) ? 0 : 1;
    };
    const titreDAbord = (g) => (theme || su.length || (op.mots || []).length || (op.lieux || []).length ? g.sort((a, b) => auTitre(a) - auTitre(b)) : g);
    const nomsP = {}; cys.forEach((cy) => { nomsP[cy] = nom(cy); });
    // Le regroupement compare les faits deux à deux : au-delà de
    // GROUPER_MAX faits (les plus graves puis les plus récents), le reste
    // n'est que compté. Sans cette borne, « attaques ces 30 derniers jours »
    // gelait un téléphone plusieurs secondes (18/12/2026).
    if (f.length <= GROUPER_MAX) return titreDAbord(regrouperFaits(f, nomsP));
    const tries = f.slice().sort((x, y) => (auTitre(x) - auTitre(y)) || ((RANG_NIVEAU[x.niveau] ?? 4) - (RANG_NIVEAU[y.niveau] ?? 4)) || ((y.publieMs || 0) - (x.publieMs || 0)));
    const g = titreDAbord(regrouperFaits(tries.slice(0, GROUPER_MAX), nomsP));
    g.reste = f.length - GROUPER_MAX;
    return g;
  };
  const blocFaits = (groupes, titre) => {
    if (!groupes.length) return;
    const reste = groupes.reste || 0;
    blocs.push({ t: 'faits', titre, faits: groupes.slice(0, FAITS_MAX), plus: Math.max(0, groupes.length - FAITS_MAX) + reste, environ: reste > 0 });
  };
  const themeLib = interp.theme ? (en ? interp.theme.en : interp.theme.fr) : '';
  if (interp.intention === 'salut') {
    const merci = /merci|thank|thx/.test(norm(interp.question));
    const bye = /revoir|bye|bientot/.test(norm(interp.question));
    return { blocs: [{ t: 'texte', texte: merci ? (en ? 'You are welcome. Ask me about another country, a town, a period or an armed group whenever you like.' : 'Avec plaisir. Interrogez-moi quand vous voulez sur un autre pays, une ville, une période ou un groupe armé.')
      : bye ? (en ? 'Goodbye. Your web searches keep running and their answers will be here.' : 'Au revoir. Vos recherches sur le web continuent ; leurs réponses vous attendront ici.')
        : (en ? 'Hello. Ask me about a country, a town, a region, a period, a theme or an armed group.' : 'Bonjour. Interrogez-moi sur un pays, une ville, une région, une période, un thème ou un groupe armé.') }], suggestions: exemples(lg).slice(0, 4) };
  }
  if (interp.intention === 'aide') return { blocs: reponseFaq('aide', d, lg, interp), suggestions: exemples(lg).slice(0, 4), faq: true };
  if (interp.intention === 'ambigu') {
    return { blocs: [{ t: 'texte', texte: en ? 'Two countries share this name. Which one do you mean?' : 'Deux pays portent ce nom. Lequel voulez-vous dire ?' }],
      suggestions: interp.ambigu.map((cy) => (en ? 'Situation in ' : 'Situation ') + (en ? nom(cy) : dansPays(cy, nom(cy), lg))) };
  }
  // Période élargie : quand la fenêtre par défaut ne donne rien, ou pour une
  // recherche par mot-clé ou par lieu, la base remonte à 30 jours (cumul
  // publié). La réponse dit toujours sur quelle période elle porte.
  const maintenantR = interp.maintenant || per.jusqua || Date.now();
  const per30 = { cle: 'jours', depuis: maintenantR - 30 * JOUR, jusqua: maintenantR, fr: 'les 30 derniers jours', en: 'the last 30 days' };
  const mots = interp.motsCles || [];
  const lieux = (interp.lieux || []).map((l) => l.nom);
  const sujets = interp.sujets || [];
  const libSujets = sujets.map((s) => (en ? s.en : s.fr));
  const termes = libSujets.concat(mots);
  const guil = (l) => l.map((m) => '« ' + m + ' »').join(en ? ' and ' : ' et ');
  const nomLieu = (l) => l.map((m) => m.replace(/(^|[ -])([a-z])/g, (x, a, b) => a + b.toUpperCase())).join(', ');

  if (interp.intention === 'evolution') {
    const nbJ = per.parDefaut ? 7 : Math.max(2, Math.round((per.jusqua - per.depuis) / JOUR) + 1);
    const ordre = ['vert', 'jaune', 'orange', 'marron', 'rouge'];
    const ch = (d.classement || []).map((p) => {
      const t = noyau.tendanceNiveaux ? noyau.tendanceNiveaux(p.serie || [], nbJ) : null;
      if (!t || t.points < 2) return null;
      const c = ordre.indexOf(p.niveau) - ordre.indexOf(t.de);
      return c ? { p, t, c } : null;
    }).filter(Boolean);
    const hausse = ch.filter((x) => x.c > 0).sort((a, b) => b.c - a.c);
    const baisse = ch.filter((x) => x.c < 0).sort((a, b) => a.c - b.c);
    const lig = (x) => ({ cy: x.p.cy, texte: x.p.nom + ' — ' + LIB[lg].niv[x.t.de].split(' ')[0] + ' → ' + LIB[lg].niv[x.p.niveau] });
    const perEv = en ? 'the last ' + nbJ + ' daily readings' : 'les ' + nbJ + ' derniers relevés quotidiens';
    if (!/(ameliore|baisse|improv|going down)/.test(norm(interp.question)) || !baisse.length) {
      if (hausse.length) blocs.push({ t: 'liste', titre: (en ? 'Level up — ' : 'Niveau en hausse — ') + perEv, items: hausse.map(lig) });
      else blocs.push({ t: 'texte', texte: en ? 'No country moved up over ' + perEv + '.' : 'Aucun pays n\'est monté de niveau sur ' + perEv + '.' });
    }
    if (baisse.length) blocs.push({ t: 'liste', titre: (en ? 'Level down — ' : 'Niveau en baisse — ') + perEv, items: baisse.map(lig) });
    blocs.push({ t: 'note', texte: en ? 'Read from the daily archive of levels. A drop can come from a review of the verified base rather than from an improvement on the ground.'
      : 'Lu dans l\'archive quotidienne des niveaux. Une baisse peut tenir à une revue du socle vérifié plutôt qu\'à une amélioration sur le terrain.' });
    if (hausse[0]) sugg.push(en ? 'Why is ' + hausse[0].p.nom + ' at this level?' : 'Pourquoi ce niveau ' + dansPays(hausse[0].p.cy, hausse[0].p.nom, lg) + ' ?');
    return rendre(interp);
  }

  // Recherche par mot-clé sans pays (« JNIM », « Boko Haram », « Wagner ») :
  // dans tous les pays, sur 30 jours si aucune période n'est donnée.
  if (!interp.pays.length && termes.length && interp.intention !== 'classement' && interp.intention !== 'agenda' && interp.intention !== 'inconnu') {
    const prK = per.parDefaut ? per30 : per;
    const prLib = en ? prK.en : prK.fr;
    const tous = [...new Set((d.classement || []).map((p) => p.cy).concat((d.faits || []).map((f) => f.cy)))];
    const g = groupesDe(tous, interp.theme && interp.theme.cle, { per: prK, mots, sujets });
    if (g.length) {
      const parPays = {};
      g.forEach((x) => { parPays[x.cy] = (parPays[x.cy] || 0) + 1; });
      const liste = Object.keys(parPays).sort((a, b) => parPays[b] - parPays[a]);
      blocs.push({ t: 'texte', texte: (en ? 'Facts mentioning ' : 'Faits qui mentionnent ') + guil(termes) + (themeLib ? (en ? ' (' + themeLib + ')' : ' (' + themeLib + ')') : '') + ', ' + prLib + ' : '
        + pluriel(g.length, en ? 'fact' : 'fait', en ? 'facts' : 'faits') + ' — ' + decompteCotations(g, lg) + '.' });
      blocs.push({ t: 'liste', titre: en ? 'By country' : 'Par pays', items: liste.slice(0, 8).map((cy) => ({ cy, texte: nom(cy) + ' — ' + parPays[cy] })) });
      blocFaits(g, '');
      sugg.push('Situation ' + dansPays(liste[0], nom(liste[0]), lg) + (en ? ' this week' : ' cette semaine'));
    } else {
      rien = true;
      blocs.push({ t: 'texte', texte: en ? 'No fact in the database mentions ' + guil(termes) + ' over ' + prLib + '.'
        : 'Aucun fait de la base ne mentionne ' + guil(termes) + ' sur ' + prLib + '.' });
      blocs.push({ t: 'note', texte: en ? 'Check the spelling, or name a country or a town. Veille active can also search the web for you (button below).'
        : 'Vérifiez l\'orthographe, ou précisez un pays ou une ville. Veille active peut aussi chercher sur le web (bouton ci-dessous).' });
    }
    return rendre(Object.assign({}, interp, { periode: prK }));
  }


  if (interp.intention === 'classement' || (!interp.pays.length && interp.intention !== 'agenda' && interp.intention !== 'inconnu')) {
    const cl = (d.classement || []).slice().sort((a, b) => NIVEAUX.indexOf(b.niveau) - NIVEAUX.indexOf(a.niveau) || (b.total100 || 0) - (a.total100 || 0));
    const filtre = interp.niveau ? cl.filter((p) => p.niveau === interp.niveau) : cl.filter((p) => NIVEAUX.indexOf(p.niveau) >= 2).slice(0, 10);
    if (!interp.pays.length && interp.intention !== 'classement' && !interp.theme) {
      // Question sans pays ni classement explicite : vue d'ensemble.
      const n = {}; cl.forEach((p) => { n[p.niveau] = (n[p.niveau] || 0) + 1; });
      blocs.push({ t: 'texte', texte: en
        ? 'Across the ' + cl.length + ' countries monitored: ' + NIVEAUX.slice().reverse().filter((k) => n[k]).map((k) => n[k] + ' ' + LIB.en.niv[k].split(' ')[0]).join(', ') + '.'
        : 'Sur les ' + cl.length + ' pays suivis : ' + NIVEAUX.slice().reverse().filter((k) => n[k]).map((k) => n[k] + ' en ' + LIB.fr.niv[k].split(' ')[0].toLowerCase()).join(', ') + '.' });
    }
    if (filtre.length) {
      blocs.push({ t: 'liste', titre: interp.niveau
        ? (en ? 'Countries at ' + LIB.en.niv[interp.niveau] : 'Pays au niveau ' + LIB.fr.niv[interp.niveau])
        : (en ? 'Most exposed countries (Orange or above)' : 'Pays les plus exposés (Orange et au-dessus)'),
        items: filtre.map((p) => ({ cy: p.cy, texte: p.nom + ' — ' + LIB[lg].niv[p.niveau] })) });
    } else if (interp.niveau) {
      blocs.push({ t: 'texte', texte: en ? 'No country is currently at ' + LIB.en.niv[interp.niveau] + '.' : 'Aucun pays n\'est actuellement au niveau ' + LIB.fr.niv[interp.niveau] + '.' });
    }
    if (interp.theme) {
      const tous = (d.classement || []).map((p) => p.cy);
      const g = groupesDe(tous, interp.theme.cle).filter((x) => x.niveau === 'crit' || x.niveau === 'high');
      if (g.length) blocFaits(g, en ? 'Most serious facts — ' + themeLib + ', ' + perLib : 'Faits les plus graves — ' + themeLib + ', ' + perLib);
      else rien = true, blocs.push({ t: 'texte', texte: en ? 'No critical or high fact on ' + themeLib + ' in the database for ' + perLib + '.' : 'Aucun fait critique ou élevé sur ' + themeLib + ' dans la base pour ' + perLib + '.' });
    } else if (interp.intention !== 'classement') {
      const tous = (d.classement || []).map((p) => p.cy);
      const g = groupesDe(tous, null).filter((x) => x.niveau === 'crit');
      blocFaits(g, en ? 'Critical facts, ' + perLib : 'Faits critiques, ' + perLib);
    }
    sugg.push(en ? 'Which countries are at Red?' : 'Quels pays sont au rouge ?');
    if (filtre[0]) sugg.push((en ? 'Situation ' : 'Situation ') + dansPays(filtre[0].cy, filtre[0].nom, lg) + (en ? ' this week' : ' cette semaine'));
    return rendre(interp);
  }

  if (interp.intention === 'inconnu') {
    const cys = interp.pays.length ? interp.pays : Object.keys(P);
    const lignes = [];
    const fam = [
      ['muet', en ? 'no news at all in the window' : 'aucune actu dans la fenêtre'],
      ['horsAlerte', en ? 'news, but no source able to raise the level' : 'des actus, mais aucune source capable de faire monter le niveau'],
      ['sourceUnique', en ? 'a single source able to raise an alert' : 'une seule source capable d\'alerter'],
      ['socleAncien', en ? 'verified incidents more than 90 days old' : 'incidents vérifiés de plus de 90 jours'],
    ];
    fam.forEach(([k, lib]) => {
      const l = cys.filter((cy) => P[cy] && P[cy].angleMort && P[cy].angleMort[k]);
      if (l.length) lignes.push({ texte: lib + ' : ' + l.map(nom).join(', ') });
    });
    if (lignes.length) blocs.push({ t: 'liste', titre: en ? 'What we do not know' : 'Ce que nous ne savons pas', items: lignes });
    else blocs.push({ t: 'texte', texte: en ? 'No blind spot recorded for this scope.' : 'Aucun angle mort relevé sur ce périmètre.' });
    blocs.push({ t: 'texte', texte: en ? 'A country listed here is not more dangerous: it is a country the tool sees poorly.' : 'Un pays listé ici n\'est pas plus dangereux : c\'est un pays que l\'outil voit mal.' });
    return rendre(interp);
  }

  if (interp.intention === 'agenda') {
    const cys = interp.pays;
    const ev = (d.agenda || []).filter((e) => e.dateMs >= per.depuis - JOUR && e.dateMs <= per.jusqua
      && (!cys.length || cys.some((cy) => e.cy === cy || (e.pays || []).includes(cy))))
      .sort((a, b) => a.dateMs - b.dateMs);
    // Un même événement vu par deux sources (fête nationale au calendrier et
    // au jour férié officiel) : une ligne.
    const vus = new Set();
    const uniques = ev.filter((e) => { const k = (e.cy || '') + '|' + new Date(e.dateMs).toISOString().slice(0, 10) + '|' + norm(e.titre).slice(0, 24); if (vus.has(k)) return false; vus.add(k); return true; });
    const zone = cys.length ? cys.map(nom).join(', ') : (en ? 'all countries' : 'tous les pays');
    if (uniques.length) {
      blocs.push({ t: 'agenda', titre: (en ? 'Scheduled — ' : 'Prévu — ') + zone + ', ' + perLib, evenements: uniques.slice(0, 12), plus: Math.max(0, uniques.length - 12) });
      if (uniques.some((e) => e.estime)) blocs.push({ t: 'texte', texte: en ? 'Dates marked “estimated” follow the lunar calendar and may shift by a day depending on the country.' : 'Les dates « estimées » suivent le calendrier lunaire et peuvent varier d\'un jour selon le pays.' });
    } else {
      rien = true;
      const ou = cys.length === 1 ? dansPays(cys[0], nom(cys[0]), lg) : (en ? 'for ' + zone : 'pour ' + zone);
      blocs.push({ t: 'texte', texte: en ? 'Nothing scheduled in the agenda ' + ou + ' over ' + perLib + '.' : 'Rien de prévu à l\'agenda ' + ou + ' sur ' + perLib + '.' });
    }
    if (cys[0]) sugg.push('Situation ' + dansPays(cys[0], nom(cys[0]), lg) + (en ? ' this week' : ' cette semaine'));
    return rendre(interp);
  }

  // situation / pourquoi / comparer : un paragraphe par pays.
  const cys = interp.pays.slice(0, interp.intention === 'comparer' ? 6 : 15);
  if (interp.regions.length && interp.intention !== 'comparer') {
    const items = cys.map((cy) => ({ cy, texte: nom(cy) + ' — ' + (P[cy] ? LIB[lg].niv[P[cy].niveau] : '?') }));
    blocs.push({ t: 'liste', titre: (en ? 'Alert levels — ' : 'Niveaux d\'alerte — ') + interp.regions.map((r) => (en ? r.en : r.fr)).join(', '), items });
    const garde = (l) => l.filter((x) => termes.length || x.niveau === 'crit' || x.niveau === 'high');
    let g = garde(groupesDe(cys, interp.theme && interp.theme.cle, { mots, sujets }));
    let prR = perLib;
    if (!g.length && termes.length && per.parDefaut) { g = garde(groupesDe(cys, interp.theme && interp.theme.cle, { mots, sujets, per: per30 })); prR = en ? per30.en : per30.fr; }
    if (g.length) blocFaits(g, (en ? 'Main facts' : 'Faits principaux') + (termes.length ? ' — ' + guil(termes) : '') + (themeLib ? ' — ' + themeLib : '') + ', ' + prR);
    else if (termes.length) rien = true, blocs.push({ t: 'texte', texte: en ? 'No fact in the database mentions ' + guil(termes) + ' there over ' + prR + '.' : 'Aucun fait de la base n\'y mentionne ' + guil(termes) + ' sur ' + prR + '.' });
    else blocs.push({ t: 'texte', texte: en ? 'No critical or high fact in the database for ' + perLib + '.' : 'Aucun fait critique ou élevé dans la base pour ' + perLib + '.' });
    return rendre(interp);
  }
  if (interp.intention === 'comparer') {
    blocs.push({ t: 'liste', titre: en ? 'Comparison' : 'Comparaison', items: cys.map((cy) => {
      const g = groupesDe([cy], interp.theme && interp.theme.cle);
      const graves = g.filter((x) => x.niveau === 'crit' || x.niveau === 'high').length;
      return { cy, texte: nom(cy) + ' — ' + (P[cy] ? LIB[lg].niv[P[cy].niveau] : '?') + ' · '
        + (en ? pluriel(g.length, 'fact', 'facts') + ' above normal, ' + graves + ' critical or high'
          : pluriel(g.length, 'fait', 'faits') + ' au-dessus du normal, dont ' + graves + ' critique' + (graves > 1 ? 's' : '') + ' ou élevé' + (graves > 1 ? 's' : '')) };
    }) });
    blocs.push({ t: 'texte', texte: en ? 'Period: ' + perLib + (themeLib ? ', theme: ' + themeLib : '') + '.' : 'Période : ' + perLib + (themeLib ? ', thème : ' + themeLib : '') + '.' });
    return rendre(interp);
  }

  cys.forEach((cy) => {
    const p = P[cy];
    if (!p) { blocs.push({ t: 'texte', texte: en ? 'No data for this country.' : 'Aucune donnée pour ce pays.' }); return; }
    const tend = phraseTendance(p.tendance, lg, p.niveau);
    blocs.push({ t: 'titre', cy, texte: p.nom + ' — ' + LIB[lg].niv[p.niveau] + (tend ? ', ' + tend : '') });
    const g = groupesDe([cy], interp.theme && interp.theme.cle);
    if (interp.intention === 'pourquoi') {
      const socle = (p.socle || []).slice(0, 4);
      if (socle.length) blocs.push({ t: 'liste', titre: en ? 'Verified incidents carrying the level' : 'Incidents vérifiés qui portent le niveau',
        items: socle.map((s) => ({ texte: s.titre + (s.date ? ' (' + s.date + (s.ageJ != null ? (en ? ', ' + s.ageJ + ' days ago' : ', il y a ' + s.ageJ + ' j') : '') + ')' : '') })) });
      if ((p.facteurs || []).length) blocs.push({ t: 'liste', titre: en ? 'Structural factors' : 'Facteurs structurels', items: p.facteurs.slice(0, 5).map((f) => ({ texte: f })) });
      const live = g.filter((x) => x.niveau === 'crit' || x.niveau === 'high');
      blocs.push({ t: 'texte', texte: live.length
        ? (en ? 'Plus ' + pluriel(live.length, 'critical or high fact', 'critical or high facts') + ' collected over ' + perLib + ' (below).'
          : 'S\'y ajoutent ' + pluriel(live.length, 'fait critique ou élevé collecté', 'faits critiques ou élevés collectés') + ' sur ' + perLib + ' (ci-dessous).')
        : (en ? 'No critical or high fact collected over ' + perLib + ': the level rests on the verified base.' : 'Aucun fait critique ou élevé collecté sur ' + perLib + ' : le niveau repose sur le socle vérifié.') });
      blocFaits(live, en ? 'Facts collected' : 'Faits collectés');
    } else {
      // Lieux et mots-clés de la question qui touchent CE pays : on cherche
      // d'abord ce qui les nomme, et on dit franchement quand rien ne les nomme.
      const lieuxCy = (interp.lieux || []).filter((l) => l.cy === cy).map((l) => l.nom);
      const precis = lieuxCy.length || termes.length;
      const dire = (gg, prL, quoi) => {
        const P1 = prL.charAt(0).toUpperCase() + prL.slice(1);
        blocs.push({ t: 'texte', texte: (en
          ? P1 + ': ' + pluriel(gg.length, 'fact', 'facts') + (quoi ? ' mentioning ' + quoi : ' above normal') + (themeLib ? ' on ' + themeLib : '') + ' — '
          : P1 + ' : ' + pluriel(gg.length, 'fait', 'faits') + (quoi ? ' qui mentionne' + (gg.length > 1 ? 'nt ' : ' ') + quoi : ' au-dessus du normal') + (themeLib ? ' sur ' + themeLib : '') + ' — ') + decompteCotations(gg, lg) + '.' });
        blocFaits(gg, '');
      };
      let fait = false;
      if (precis) {
        const quoi = lieuxCy.length ? nomLieu(lieuxCy) + (termes.length ? ' (' + guil(termes) + ')' : '') : guil(termes);
        const th = interp.theme && interp.theme.cle;
        // Fenêtre demandée, puis 30 jours si la question ne fixait pas de période.
        const chercher = (theme, o) => {
          const a = groupesDe([cy], theme, o);
          if (a.length || !per.parDefaut) return { g: a, pr: per };
          return { g: groupesDe([cy], theme, Object.assign({ per: per30 }, o)), pr: per30 };
        };
        let { g: gp, pr: prP } = chercher(th, { mots, sujets, lieux: lieuxCy });
        const prPL = en ? prP.en : prP.fr;
        const absent = () => blocs.push({ t: 'texte', texte: en ? 'Nothing in the database mentions ' + quoi + ' (period: ' + prPL + ').' : 'Rien dans la base ne mentionne ' + quoi + ' (période : ' + prPL + ').' });
        if (gp.length) {
          dire(gp, prPL, quoi); fait = true;
          // Peu de résultats au lieu demandé : le sujet ailleurs dans le pays.
          if (lieuxCy.length && sujets.length && gp.length < 3) {
            const vus = new Set(gp.map((x) => x.url || x.titre));
            const suite = chercher(th, { sujets }).g.filter((x) => !vus.has(x.url || x.titre));
            if (suite.length) blocFaits(suite, (en ? 'Also ' : 'Aussi ') + dansPays(cy, p.nom, lg) + ' : ' + guil(libSujets));
          }
        } else if (lieuxCy.length && termes.length && chercher(th, { lieux: lieuxCy }).g.length) {
          const l = chercher(th, { lieux: lieuxCy });
          rien = true; absent(); dire(l.g, en ? l.pr.en : l.pr.fr, nomLieu(lieuxCy)); fait = true;
        } else if (sujets.some((s) => s.repli) && chercher(sujets.find((s) => s.repli).repli, {}).g.length) {
          const cle = sujets.find((s) => s.repli).repli;
          const r = chercher(cle, {});
          const t = themeParCle(cle);
          rien = true; absent(); blocFaits(r.g, (en ? t.en + ', ' + r.pr.en : t.fr + ', ' + r.pr.fr).replace(/^./, (c) => c.toUpperCase()) + ' — ' + p.nom); fait = true;
        }
        else rien = true, blocs.push({ t: 'texte', texte: en ? 'Nothing in the database mentions ' + quoi + ' (period: ' + prPL + '). Elsewhere ' + dansPays(cy, p.nom, lg) + ':'
          : 'Rien dans la base ne mentionne ' + quoi + ' (période : ' + prPL + '). Ailleurs ' + dansPays(cy, p.nom, lg) + ' :' });
      }
      if (!fait) {
        if (g.length) dire(g, perLib, '');
        else if (per.parDefaut) {
          if (!precis) rien = true;
          // Rien sur la fenêtre de 36 h : on remonte à 30 jours plutôt que de
          // répondre « rien » (le silence d'une fenêtre courte n'est pas un calme).
          const g30 = groupesDe([cy], interp.theme && interp.theme.cle, { per: per30 });
          blocs.push({ t: 'texte', texte: en ? 'No fact above normal' + (themeLib ? ' on ' + themeLib : '') + ' in the database over ' + perLib + '.' : 'Aucun fait au-dessus du normal' + (themeLib ? ' sur ' + themeLib : '') + ' dans la base sur ' + perLib + '.' });
          if (g30.length) dire(g30, en ? per30.en : per30.fr, '');
        } else {
          rien = true;
          blocs.push({ t: 'texte', texte: en
            ? 'No fact above normal' + (themeLib ? ' on ' + themeLib : '') + ' in the database for ' + perLib + '.'
            : 'Aucun fait au-dessus du normal' + (themeLib ? ' sur ' + themeLib : '') + ' dans la base pour ' + perLib + '.' });
        }
      }
    }
    const am = p.angleMort || {};
    const reserves = [];
    if (am.muet) reserves.push(en ? 'no news received in the window: silence here is not calm' : 'aucune actu reçue dans la fenêtre : ce silence n\'est pas un calme');
    else if (am.horsAlerte) reserves.push(en ? 'no source able to raise the level has published' : 'aucune source capable de faire monter le niveau n\'a publié');
    if (am.sourceUnique) reserves.push(en ? 'a single source able to alert' : 'une seule source capable d\'alerter');
    if (am.socleAncien) reserves.push(en ? 'verified incidents more than 90 days old' : 'incidents vérifiés de plus de 90 jours');
    if (reserves.length) blocs.push({ t: 'note', texte: (en ? 'Caution: ' : 'Réserve : ') + reserves.join(' ; ') + '.' });
    if (d.bulletinsBase) blocs.push({ t: 'lien', texte: (en ? 'Free daily bulletin — ' : 'Bulletin quotidien gratuit — ') + p.nom, url: d.bulletinsBase + cy + '/dernier.html' });
  });
  const c0 = cys[0];
  if (c0 && interp.intention !== 'pourquoi') sugg.push(en ? 'Why is ' + nom(c0) + ' at this level?' : 'Pourquoi ce niveau ' + dansPays(c0, nom(c0), lg) + ' ?');
  if (c0) sugg.push((en ? 'Upcoming events ' : 'Événements à venir ') + dansPays(c0, nom(c0), lg));
  if (c0 && !interp.theme) sugg.push((en ? 'Kidnappings ' : 'Enlèvements ') + dansPays(c0, nom(c0), lg) + (en ? ' this month' : ' ce mois-ci'));
  return rendre(interp);
}

// Pied de réponse : d'où vient la réponse, dit une fois. Et si la période
// demandée remonte avant les données disponibles, on le dit plutôt que de
// laisser croire que rien ne s'est passé.
function fin(blocs, sugg, d, lg, interp) {
  const en = lg === 'en';
  const cov = d.couverture || {};
  const per = interp.periode || {};
  if (interp.intention !== 'agenda' && cov.depuisMs && per.depuis && per.depuis < cov.depuisMs - 3600000) {
    const j = new Date(cov.depuisMs);
    const date = j.toLocaleDateString(en ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long' });
    blocs.push({ t: 'note', texte: en ? 'The database on this device only goes back to ' + date + ' for this scope.' : 'Sur ce périmètre, la base disponible sur cet appareil ne remonte qu\'au ' + date + '.' });
  }
  // L'avertissement de méthode n'est PAS répété sous chaque réponse : il est
  // dit une fois, en tête de la fenêtre (consigne « pas de redondance »).
  return { blocs, suggestions: sugg.slice(0, 3) };
}

function exemples(lg) {
  return lg === 'en'
    ? ['What is the situation in Côte d\'Ivoire this week?', 'What is new in Bouaké?', 'JNIM over the last 30 days', 'Which countries are getting worse?', 'Kidnappings in the Sahel since 1 December', 'Upcoming events in Senegal', 'What do we not know?', 'What can you do?']
    : ['Quelle est la situation en Côte d\'Ivoire cette semaine ?', 'Quoi de neuf à Bouaké ?', 'JNIM sur les 30 derniers jours', 'Quels pays se dégradent ?', 'Enlèvements au Sahel depuis le 1er décembre', 'Événements à venir au Sénégal', 'Ce que nous ne savons pas', 'Que sais-tu faire ?'];
}


// ── Questions sur l'outil : réponses immédiates ─────────────────────────────
// Demande de YORO du 14/11/2026 (« FAQ instantanée ») : les questions sur
// SentiqS lui-même reçoivent une réponse tout de suite, sans chercher dans
// les faits. Chaque réponse décrit une règle réellement appliquée par le
// code (voir CLAUDE.md) ; les chiffres (sources, fenêtre, forfaits) viennent
// de la page, jamais d'ici.
const FAQ = [
  { cle: 'assistant', q: /(comment tu (fonctionnes?|marches?|reponds)|comment fonctionnes?[- ]tu|comment (marche|fonctionne) l'assistant|qui es[- ]tu|qui est louis|c'est qui louis|qui est veille active|c'est quoi veille active|tu es qui|who is louis|who are you|d'ou viennent (tes|les) reponses|tu (inventes|hallucine)|hallucin|how do you work|what are you|where do your answers come)/ },
  { cle: 'cotation', q: /(cotation|que veut dire (confirme|probable|non confirme)|c'est quoi (confirme|probable)|difference entre confirme|what does (confirmed|probable|unconfirmed) mean|\brating\b)/ },
  { cle: 'validation', q: /(validation analyste|valide analyste|qui valide|analyste|analyst)/ },
  { cle: 'niveau', q: /(comment (est )?(calcule|se calcule|fonctionne) (le|un) niveau|calcul du niveau|que (veut dire|signifie)nt? les (couleurs|niveaux)|les cinq niveaux|5 niveaux|how (is|are) (the )?(alert )?levels? (calculated|computed)|what do the colou?rs mean)/ },
  { cle: 'bulletin', q: /(bulletin)/ },
  { cle: 'forfaits', q: /(prix|tarif|forfait|abonnement|abonner|combien (ca )?coute|payer|paiement|pricing|price|subscription|subscribe|how much)/ },
  { cle: 'essai', q: /(essai|periode d'essai|72 ?h|free trial|\btrial\b)/ },
  { cle: 'sources', q: /(d'ou viennent (les|vos) (informations|donnees|actus)|quelles sources|combien de sources|vos sources|which sources|how many sources|where does the (data|information|news) come)/ },
  { cle: 'fenetre', q: /(fenetre d'actualite|36 ?h|pays muet|que veut dire muet|silence|how recent|news window)/ },
  { cle: 'donnees', q: /(mes donnees|confidentialit|vie privee|supprimer mon compte|privacy|my data|delete my account)/ },
  { cle: 'mobile', q: /(sur (mon )?telephone|application mobile|android|iphone|tablette|on (my )?phone|mobile app)/ },
];
function trouverFaq(qn) { return FAQ.find((f) => f.q.test(qn)) || null; }

function reponseFaq(cle, d, lg, interp) {
  const en = lg === 'en';
  const h = (d.couverture && d.couverture.fenetreH) || 36;
  const B = [];
  const t = (fr, enTxt) => B.push({ t: 'texte', texte: en ? enTxt : fr });
  if (/^site:/.test(cle)) {
    const f = (savoir.FICHES_SITE || []).find((x) => 'site:' + x.cle === cle);
    if (!f) return B;
    (en ? f.en : f.fr).forEach((x) => B.push({ t: 'texte', texte: x }));
    if (f.lien === 'contact') B.push({ t: 'contact', texte: en ? 'Open the “Contact us” form' : 'Ouvrir le formulaire « Nous contacter »' });
    else if (f.lien) B.push({ t: 'lien', texte: en ? 'Read the page on the site' : 'Lire la page du site', url: f.lien });
    return B;
  }
  if (cle === 'aide') {
    B.push({ t: 'liste', titre: en ? 'What you can ask me' : 'Ce que vous pouvez me demander', items: (en ? [
      'A country, a town or a region: “Situation in Mali”, “What is new in Bouaké?”, “Darfur”, “Central Africa”.',
      'A theme: kidnappings, attacks, protests, elections, health, roads, economy.',
      'A period: today, yesterday, this week, last 3 days, in November, since 1 December.',
      'A name: an armed group or a person (“JNIM”, “Boko Haram”, “M23”) — I look for it in the facts of the last 30 days.',
      'Levels: “Which countries are at Red?”, “Which countries are getting worse?”, “Why is Niger at this level?”.',
      'The agenda: “Upcoming events in Senegal”.',
    ] : [
      'Un pays, une ville ou une région : « Situation au Mali », « Quoi de neuf à Bouaké ? », « Darfour », « Afrique centrale ».',
      'Un thème : enlèvements, attaques, manifestations, élections, santé, routes, économie.',
      'Une période : aujourd\'hui, hier, cette semaine, 3 derniers jours, en novembre, depuis le 1er décembre.',
      'Un nom : groupe armé ou personnalité (« JNIM », « Boko Haram », « M23 ») — je le cherche dans les faits des 30 derniers jours.',
      'Les niveaux : « Quels pays sont au rouge ? », « Quels pays se dégradent ? », « Pourquoi ce niveau au Niger ? ».',
      'L\'agenda : « Événements à venir au Sénégal ».',
    ]).map((x) => ({ texte: x })) });
    t('Je ne réponds qu\'avec la base de SentiqS, et je le dis quand elle ne sait pas. Pour aller plus loin, je peux chercher sur le web chez les médias du registre.',
      'I only answer from the SentiqS database, and I say so when it does not know. To go further, I can search the web among the registry outlets.');
  } else if (cle === 'assistant') {
    t('Je suis Veille active, l\'agent de SentiqS : je réponds sur la situation des pays et sur le service lui-même (contacts, délais, horaires, zones, méthode, tarifs).', 'I am Veille active, the SentiqS agent: I answer about the situation in each country and about the service itself (contact, timeframes, hours, zones, method, prices).');
    t('Je comprends votre question (pays, ville, région, période, thème, nom d\'un groupe ou d\'une personnalité) avec des règles fixes, puis je rassemble ce que la base de SentiqS contient : niveaux calculés, faits collectés et leur cotation, incidents vérifiés, agenda. Je ne rédige rien et je ne cherche rien hors de l\'application : quand la base ne sait pas, je le dis.',
      'I read your question (country, town, region, period, theme, name of a group or a person) with fixed rules, then gather what the SentiqS database holds: computed levels, collected facts and their rating, verified incidents, agenda. I write nothing myself and search nothing outside the application: when the database does not know, I say so.');
    t('Un même fait rapporté par plusieurs médias n\'apparaît qu\'une fois, avec la liste de ses sources.', 'A fact reported by several outlets appears once, with the list of its sources.');
    t('Si vous me le demandez, je cherche aussi sur le web, chez les médias du registre seulement : je passe toutes les 30 minutes environ, et ce que je ne trouve pas, je le dis « introuvable ».',
      'If you ask me, I also search the web, among the outlets of the registry only: I pass about every 30 minutes, and what I cannot find, I report as “not found”.');
  } else if (cle === 'cotation') {
    B.push({ t: 'liste', titre: en ? 'Rating of a fact' : 'Cotation d\'un fait', items: (en ? [
      'Confirmed: reported by at least two distinct sources (not an official confirmation).',
      'Probable: a single source, rated reliable.',
      'Unconfirmed: a single source, below the reliability threshold.',
      'Analyst-validated / Rejected by analyst: an analyst has reviewed the fact; their decision prevails over the automatic rule.',
    ] : [
      'Confirmé : rapporté par au moins deux sources distinctes (ce n\'est pas une confirmation officielle).',
      'Probable : une seule source, jugée fiable.',
      'Non confirmé : une seule source, sous le seuil de fiabilité.',
      'Validé analyste / Infirmé par l\'analyste : un analyste a examiné le fait ; sa décision prime sur la règle automatique.',
    ]).map((x) => ({ texte: x })) });
  } else if (cle === 'validation') {
    t('Chaque matin avant 7 h GMT, un analyste examine les faits critiques et les faits élevés rapportés par une seule source, et les cote selon la grille de l\'Amirauté (fiabilité de la source de A à F, crédibilité de l\'information de 1 à 6). Sa décision change la cotation affichée, jamais le niveau du pays.',
      'Every morning before 7 am GMT, an analyst reviews critical facts and high facts reported by a single source, and rates them on the Admiralty grid (source reliability A to F, information credibility 1 to 6). The decision changes the rating shown, never the country\'s level.');
  } else if (cle === 'niveau') {
    t('Cinq niveaux : vert (stable), jaune (modéré), orange (élevé), marron (critique), rouge (grave). Le niveau part d\'un socle d\'incidents vérifiés et datés, auquel s\'ajoutent des facteurs structurels et les faits collectés.',
      'Five levels: green (stable), yellow (moderate), orange (high), maroon (critical), red (severe). The level starts from a base of verified, dated incidents, plus structural factors and collected facts.');
    t('La collecte seule ne fait pas passer un pays au rouge : il faut un fait recoupé par une seconde source ou classé critique.', 'Collection alone cannot turn a country red: it takes a fact corroborated by a second source or rated critical.');
  } else if (cle === 'bulletin') {
    t('Chaque jour, un bulletin public et gratuit par pays : niveau, faits cotés, ce qui porte le niveau, ce que nous ne savons pas, liens vers les avis officiels aux voyageurs.',
      'Every day, a free public bulletin for each country: level, rated facts, what drives the level, what we do not know, links to official travel advice.');
    t('Les abonnés peuvent en programmer l\'envoi (pays, heure, e-mail, Telegram ou WhatsApp) depuis Paramètres.', 'Subscribers can schedule its delivery (countries, time, e-mail, Telegram or WhatsApp) from Settings.');
    B.push({ t: 'lien', texte: en ? 'Bulletins for the 54 countries' : 'Bulletins des 54 pays', url: (d.bulletinsBase || 'bulletins/') + 'index.html' });
    (interp.pays || []).slice(0, 3).forEach((cy) => B.push({ t: 'lien', texte: (en ? 'Free daily bulletin — ' : 'Bulletin quotidien gratuit — ') + ((d.pays && d.pays[cy] && d.pays[cy].nom) || cy), url: (d.bulletinsBase || 'bulletins/') + cy + '/dernier.html' }));
  } else if (cle === 'forfaits') {
    const f = d.forfaits || [];
    if (f.length) B.push({ t: 'liste', titre: en ? 'Plans' : 'Forfaits', items: f.map((x) => ({ texte: x.nom + ' — ' + (x.prix ? x.prix.toLocaleString(en ? 'en-GB' : 'fr-FR') + ' FCFA' + (x.periode || '') : (en ? 'free, 72 hours' : 'gratuit, 72 heures')) })) });
    t('Paiement par Orange Money, Wave ou virement ; le forfait est actif à votre prochaine connexion, après vérification du paiement.', 'Payment by Orange Money, Wave or bank transfer; the plan is active at your next sign-in, once the payment is checked.');
  } else if (cle === 'essai') {
    t('L\'essai gratuit dure 72 heures ; votre adresse e-mail suffit, aucune carte bancaire n\'est demandée. Il s\'arrête de lui-même, sans prélèvement.',
      'The free trial lasts 72 hours; your e-mail address is enough, no bank card is asked. It stops by itself, with no charge.');
  } else if (cle === 'sources') {
    t((d.nbSources ? d.nbSources + ' sources suivies' : 'Les sources suivies') + ' : presse nationale, agences de presse, institutions et organisations régionales, collectées plusieurs fois par jour. Chaque source a une note de fiabilité ; seules les mieux notées peuvent faire monter un niveau.',
      (d.nbSources ? d.nbSources + ' sources monitored' : 'Sources monitored') + ': national press, news agencies, institutions and regional organisations, collected several times a day. Each source has a reliability score; only the best-rated can raise a level.');
  } else if (cle === 'fenetre') {
    t('Un article compte comme actualité pendant ' + h + ' heures. Un pays sans actualité dans cette fenêtre est signalé « muet » : ce silence ne veut pas dire calme, c\'est un pays sur lequel l\'outil ne voit rien.',
      'An article counts as news for ' + h + ' hours. A country with no news in that window is flagged “silent”: silence does not mean calm, it is a country the tool cannot see.');
  } else if (cle === 'donnees') {
    t('Votre compte sert à vous connecter et à appliquer votre forfait. Vous pouvez le supprimer vous-même depuis Paramètres, à tout moment et sans frais. Vos questions à Veille active restent sur votre appareil, sauf une recherche sur le web que vous demandez : la question est alors transmise au serveur de SentiqS pour être cherchée.',
      'Your account is used to sign in and apply your plan. You can delete it yourself from Settings, at any time and free of charge. Your questions to Veille active stay on your device, except a web search you ask for: the question is then sent to the SentiqS server to be searched.');
  } else if (cle === 'mobile') {
    t('Oui : l\'application s\'ouvre dans le navigateur d\'un ordinateur, d\'une tablette ou d\'un téléphone, avec une présentation adaptée à chaque écran.',
      'Yes: the application opens in the browser of a computer, tablet or phone, with a layout suited to each screen.');
  }
  return B;
}

// Vrai si ce titre parle d'un autre pays ou d'ailleurs, sans nommer aucun des
// pays demandés : un tel article n'est pas un résultat pour ces pays.
const AILLEURS_RE = /\b(syria|syrie|ukraine|russia|russie|gaza|israel|iran|iraq|irak|afghanistan|pakistan|london|londres|britain|royaume uni|united kingdom|united states|etats unis|washington|china|chine|europe|venezuela|mexico|siria|ucrania|estados unidos|security council|conseil de securite|consejo de seguridad|conselho de seguranca)\b/;
// La presse lusophone et hispanophone nomme les voisins dans sa langue.
const PAYS_PT_ES = [
  { cy: 'TD', noms: ['Chade'] }, { cy: 'CM', noms: ['Camarões', 'Camerún'] }, { cy: 'CD', noms: ['República Democrática do Congo', 'República Democrática del Congo'] },
  { cy: 'ET', noms: ['Etiópia', 'Etiopía'] }, { cy: 'SD', noms: ['Sudão', 'Sudán'] }, { cy: 'LY', noms: ['Líbia', 'Libia'] }, { cy: 'MZ', noms: ['Moçambique'] }, { cy: 'ZA', noms: ['África do Sul', 'Sudáfrica'] },
];
function titreAilleurs(titre, cys, pays) {
  const t = ' ' + norm(titre).replace(/[^a-z0-9]+/g, ' ') + ' ';
  const l = trouverLieux(t);
  if (l.lieux.some((x) => cys.indexOf(x.cy) !== -1) || trouverPays(titre, indexPays(pays), l.reste).some((cy) => cys.indexOf(cy) !== -1)) return false;
  // Pour écarter, seuls les noms de pays et de lieux comptent : un « Malien
  // interpellé » à Abidjan reste une nouvelle de Côte d'Ivoire.
  const autre = pays.concat(PAYS_PT_ES).some((p) => cys.indexOf(p.cy) === -1 && p.noms.some((n) => n && motRe(n).test(l.reste)));
  return autre || l.lieux.length > 0 || AILLEURS_RE.test(t) || /(^|[^A-Za-z])(US|U\.S\.|UK|EU)($|[^A-Za-z])/.test(String(titre));
}

const API = { titreAilleurs, FAQ_ASSISTANT: FAQ, interpreterQuestion, composerReponse, regrouperFaits, correspondTheme, indexPays, exemplesAssistant: exemples, THEMES_ASSISTANT: THEMES, REGIONS_ASSISTANT: REGIONS, LIB_ASSISTANT: LIB };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
else global.SentiqAssistant = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);

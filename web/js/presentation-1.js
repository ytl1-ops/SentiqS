// FICHIER CONSTRUIT — ne pas modifier : node scripts/construire-presentation-web.js
// Sources : le générateur de la Présentation 1 du job (scripts/lib), 9 modules.
(function (racine) {
  'use strict';
  const defs = {}; const faits = {};
  // Le navigateur n'a ni disque ni chemins : le générateur n'y lit que ce
  // qu'on lui donne (images du modèle par utiliserRessources, émetteur et
  // logo dans les données). Une lecture de fichier y est une erreur.
  const fsNav = { readFileSync() { throw new Error('fichier indisponible dans le navigateur'); }, existsSync() { return false; }, writeFileSync() { throw new Error('écriture indisponible dans le navigateur'); }, mkdirSync() {}, readdirSync() { return []; }, statSync() { throw new Error('indisponible'); } };
  const pathNav = { join: (...p) => p.join('/').replace(/\/+/g, '/'), resolve: (...p) => p.join('/').replace(/\/+/g, '/'), dirname: (p) => String(p).replace(/\/[^/]*$/, '') || '/', basename: (p) => String(p).replace(/^.*\//, '') };
  function definir(nom, f) { defs[nom] = f; }
  function exiger(nom) {
    if (nom === 'node:fs' || nom === 'fs') return fsNav;
    if (nom === 'node:path' || nom === 'path') return pathNav;
    const k = './' + nom.replace(/^.*\//, '').replace(/\.js$/, '');
    if (faits[k]) return faits[k].exports;
    if (!defs[k]) throw new Error('module absent : ' + nom);
    const m = faits[k] = { exports: {} };
    defs[k](m, m.exports, exiger, '/lib');
    return m.exports;
  }
  definir("./hors-surete", function (module, exports, require, __dirname) {
// Faits « hors sûreté » écartés du rapport mensuel (Présentation 1).
//
// Pourquoi (relecture du 14/11/2026, demande de YORO : « corrige en retirant
// les faits hors sûreté ») : le rapport de novembre ouvrait la Côte d'Ivoire
// sur « Fête de la Toussaint : ce qu'il faut savoir… », puis « Voici comment
// réagir face à un arrêt cardiaque chez un enfant », « Cuisinière à gaz : ce
// que révèle la couleur de la flamme », un appel d'offres du Trésor, un
// chantier de métro. La classification les avait montés au-dessus du normal
// sur un mot (« morts », « sécurité », « crise ») ; le rapport, lui, est lu
// par un responsable sûreté qui juge l'outil à sa première page.
//
// Le filtre s'applique AU MOMENT DU RAPPORT, sur le cumul du mois, et ne
// touche pas au cumul lui-même : une règle corrigée vaut pour tout le mois,
// rétroactivement, et rien n'est perdu.
//
// Deux parties :
// 1. des THÈMES hors sûreté (conseils pratiques, fêtes, finance de marché,
//    chantiers, agriculture, sport, culture, carrière, revue de presse…) ;
// 2. une GARDE : un titre qui porte un vocabulaire d'atteinte (mort, attaque,
//    enlèvement, incendie, manifestation, grève, arrestation…) reste, même sur
//    un de ces thèmes — un festival attaqué n'est pas un festival. Certaines
//    locutions (« fête des morts », « crise de légitimité ») sont retirées
//    avant la garde : elles ne disent aucune atteinte.
//
// En cas de doute, le fait RESTE : un fait de trop coûte une ligne au
// lecteur, un fait de sûreté retiré peut lui coûter une décision.

// 02/01/2027 (YORO : « selon les critères ISO sûreté pour éviter les bruits ») :
// le filtre, jusque-là réservé au rapport mensuel, sert aussi à l'écran et aux
// documents du jour. D'où son déplacement dans web/js (docs/criteres-collecte.md).
(function (racine) {
'use strict';

function norm(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[’‘`]/g, "'").replace(/\s+/g, ' ');
}

// Locutions qui contiennent un mot de la garde sans dire une atteinte.
const LOCUTIONS_NEUTRES = [
  /fete des morts/g, /jour des morts/g, /mort-ne[s]?\b/g,
  /enlevement des (marchandises|ordures|dechets|conteneurs|vehicules)/g,
  /gestion de crise/g, /cellule de crise/g, /exercice (de simulation|de secours)/g,
  /annonce mort/g, /millions? de morts/g, /crise de legitimite/g,
  // « manifest » est dans la garde (manifestation de rue) : l'appel d'offres non.
  /manifestation d'interet/g,
];
// « Opération d'enlèvement des stocks de cacao », « rapt de bétail » : la
// règle du noyau, partagée avec classify() et les repères (18/12/2026).
const _sensMarchand = (function () {
  if (typeof neutraliserSensMarchand === 'function') return neutraliserSensMarchand;
  try { return require('./noyau.js').neutraliserSensMarchand; } catch (e) { return null; }
})();

// Compilations et avis signés : un florilège (« … : 5 infos à ne pas
// manquer », souvent coupé en « 5 inf »), une revue de presse, même après un
// préfixe (« Afrique: Revue de presse… »), une tribune « (Par Untel) ». Ils
// ne relatent pas un fait : retirés même quand un de leurs titres dit
// « mort » ou « condamné » (quatre florilèges Seneweb classés CRITIQUE dans
// le cumul de décembre, audit du 18/12/2026).
const COMPILATION_RE = /(?:^|[:\-–|]\s*)(?:revue de (?:la )?presse|la une des journaux|a la une de la presse)\b|\b\d+\s+inf(?:os?)?(?:\s+a\s+ne\s+pas(?:\s+\w+)?)?\s*(?:\.{3}|…)?\s*$|\b\d+\s+infos?\s+a\s+ne\s+pas\s+(?:manquer|rater)\b|\(\s*par\s+[^)]{3,60}\)\s*$/;

// Vocabulaire d'atteinte : sa présence garde le fait, quel que soit le thème.
const GARDE_RE = new RegExp([
  "\\btue[es]?\\b", "\\bmort[s]?\\b", "\\bmorte[s]?\\b", "\\bdeces\\b", "\\bmeurtre", "\\bassassin", "\\bhomicide",
  "\\bblesse", "\\battaque", "\\battentat", "\\bexplosion", "\\bexplosif", "\\bembuscade", "\\bfusillade",
  "\\benlev", "\\bkidnapp", "\\botage", "\\brapt", "\\bincendi", "\\bnoyade", "\\beffondrement", "\\binondation",
  "\\bmanifest", "\\bemeute", "\\bheurt", "\\baffrontement", "\\bviolence", "\\bgreve\\b", "\\bgrevistes?\\b",
  "\\barret(e|ation)", "\\binterpell", "\\bgarde a vue\\b", "\\bpoursuivi", "\\bproces\\b", "\\bcondamn",
  "\\bdjihad", "\\bjihad", "\\bterror", "\\bcoup d'etat\\b", "\\bputsch", "\\bmutin", "\\barme[es]?\\b(?! de)",
  "\\bbandit", "\\bbraquage", "\\bvol a main", "\\bcambriol", "\\bescroquer", "\\bfraude\\b", "\\btrafic",
  "\\bdrogue", "\\bevasion\\b", "\\bepidemie", "\\bcholera\\b", "\\bebola\\b", "\\bmpox\\b", "\\bpenurie",
  "\\bkilled\\b", "\\bdead\\b", "\\battack", "\\bkidnap", "\\babduct", "\\bprotest", "\\bclash", "\\barrest",
  "\\bmilitaire", "\\bsecuritaire", "\\bprocureur", "\\bmeur[st]?\\b", "\\bse noie", "\\bnoye", "\\bperi[st]?\\b",
  "\\bgunmen\\b", "\\bbomb", "\\bbousculade", "mouvement de foule", "\\bshooting\\b(?! (photo|video|star))", "\\bfire\\b", "\\bblaze\\b", "\\bstrike\\b", "\\bmorto", "\\bataque",
].join('|'));

// Thèmes hors sûreté. Chaque famille nomme ce qu'elle retire : une famille
// qui en retire trop se corrige seule, sans toucher aux autres.
const THEMES = {
  conseil_pratique: /\b(voici comment|ce qu'il faut savoir|comment (reagir|choisir|eviter|bien|reconnaitre|preparer)|astuces?|recette|bienfaits?|ce que revele|arret cardiaque|cuisiniere|regime alimentaire|beaute)\b/,
  fete_religieuse: /\b(toussaint|noel|paques|tabaski|maouloud|careme|fete de (la|l'|fin)|celebration|pelerinage|messe)\b/,
  finance_marche: /\b(appel d'offres|bons? (et obligations )?du tresor|obligations? du tresor|emprunt obligataire|emission (simultanee|de titres)|brvm|bourse|dividende|introduction en bourse|resultats? financiers?|chiffre d'affaires|taux directeur|levee de fonds|execution (du budget|budgetaire|des reformes)|rapport d'execution|taux d'execution|sursis a execution|retard dans l'execution|marches publics|budgets? sous tension|recettes mobilisees|depenses executees|crise energetique|reserves sous pression)\b/,
  chantier: /\b(travaux (executes|de construction|de rehabilitation|de reprise|du futur)|mise en service|echangeurs?|premiere pierre|inauguration|inaugure|livraison des travaux|lance le chantier|coup d'envoi des travaux|renovation|revetement|parking|electrification)\b/,
  agriculture_dev: /\b(hectares|agroforesterie|cacaoyeres|production de (cacao|cafe|coton|riz|mais|noix de cajou)|production attendue|riz paddy|campagne (agricole|cotonniere|de commercialisation)|semences|clinique[s]? mobile[s]?|sante reproductive|avenir demographique|dividende demographique|renforce(nt)? les capacites|potentiel economique|erosion cotiere|consommer local|siao|navire-hopital|salubrite|par l'assiette)\b/,
  sante_chronique: /\b(diabete|cancer|tuberculose|inactivite physique|prevalence|bilharziose|hypertension|obesite)\b/,
  sport: /\b(can 20\d\d|qualifs?|qualification[s]? (pour|a) la (can|coupe)|eliminatoires|match|matchday|ligue \d|ligue des champions|championnat|champion(ne)?s|coupe (du monde|d'afrique|de la confederation|inter)|selection nationale|selectionneur|buteur|mercato|footballeur|handball|basket(ball)?|athletisme|lutteurs?|lutte (avec frappe|traditionnelle)|combat royal|special combat|beach wrestling|jeux olympiques| vs )\b/,
  culture_people: /\b(festival|concert|album|clip officiel|film|cinema|miss |artiste|chanteu[rs]e?|comedien|celebrite|kardashian|tupac|mariage de|anniversaire de|defile de mode|vernissage|ecrivains?|celebre (\d+|les)|fausse rumeur|recompensee?s?)\b/,
  // Avis administratifs (27/11/2026) : relus dans la Présentation 1 de Mali
  // et de Niger, classés « élevé » (« AVIS À MANIFESTATION D'INTÉRÊT …
  // RECRUTEMENT D'UN CABINET »). 9 sur les cumuls d'octobre et novembre, tous
  // des appels d'offres ou de candidatures.
  avis_administratif: /\b(manifestation d'interet|avis d'appel|appels? a candidatures?|avis de recrutement|recrutement d'un (cabinet|consultant|bureau)|avis de vacance|dossier d'appel|avis general de passation|demande de cotation|demande de propositions)\b/,
  // Éloges, vœux, doléances et remises de dons : aucune atteinte, aucune
  // perturbation annoncée (ISO 31000 : pas d'événement, pas de risque).
  ceremonial: /\b(saluent?|se felicite(nt)?|felicite(nt)?|remercie(nt)?|rend(ent)? hommage|voeux|expose(nt)? (leurs|ses) (priorites|preoccupations|doleances)|remise de (dons|kits|vivres)|offre des (vivres|kits|dons))\b/,
  communication: /\b(tournee (nationale )?d'information|journee portes ouvertes)\b/,
  carriere: /\b(depart a la retraite|admis a la retraite|prise de fonction|passation de (charges|service)|distinction honorifique)\b/,
  presse_opinion: /^(revue de (la )?presse|editorial|edito|chronique|billet|lu pour vous)\b|\brevue de (la )?presse\b/,
  education: /\b(rentree (scolaire|universitaire)|resultats? (du bac|du bepc|du cepe|des examens)|bourses? d'etudes|remise de diplomes|soutenance)\b/,
};

// Un fait qui se passe hors d'Afrique, ou dans un autre pays, sans que le
// titre nomme le pays du rapport ni ses ressortissants : la collecte l'a
// rattaché par erreur (« Congo – Délits fauniques » dans la Côte d'Ivoire,
// « patrouilles à Sydney après l'attaque de Bondi Beach » dans le Ghana).
// Un Ghanéen tué dans le Bronx, lui, concerne le Ghana et reste.
const AILLEURS_RE = /\b(sydney|australie|bondi|barcelone|madrid|espagne|italie|europeen(ne)?s?|etats-unis|bronx|new york|washington|ukraine|liban|israel|gaza|congo|rdc|kinshasa|golan|cisjordanie|west bank|hamas|hezbollah|iran(ien(ne)?s?|ians?)?|teheran|tehran|nepal(ais|ese)?|syrie|yemen|irak|afghanistan|pakistan|marseille|londres)\b|^(world|monde|global)\s*:/;
const PEOPLE_ETRANGER_RE = /\b(kardashian|tupac|hollywood|premier league|nba|nfl|beyonce|taylor swift|rihanna|drake|kanye|jay-z|diddy|chris brown|cardi b)\b/;
const NATIONAL = {
  CI: /ivoir|abidjan/, BF: /burkin|faso|ouaga/, ML: /\bmali|bamako/, NE: /niger|niamey/, GH: /ghan|accra/,
  TG: /togo|lome/, BJ: /benin|cotonou/, GN: /guine|conakry/, LR: /liberi|monrovia/, SN: /senegal|dakar/,
  // Ajoutés le 18/12/2026 (Golan rattaché au Soudan du Sud) : les pays dont
  // les sources régionales ou onusiennes relaient le plus de dépêches d'ailleurs.
  SS: /soudan du sud|south sudan|juba/, SD: /soudan|sudan|khartoum/, CD: /congo|rdc|kinshasa|goma|kivu/,
  CF: /centrafri|bangui|central african/, NG: /niger|abuja|lagos/, CM: /camer|yaound|douala/,
  TD: /tchad|chad|ndjamena|n'djamena/, SO: /somali|mogadis/, ET: /ethiop|addis/, KE: /kenya|nairobi/,
  MZ: /mozambi|maputo|cabo delgado/, LY: /libye|libya|tripoli|benghazi/,
  MA: /maroc|morocc|rabat|casablanca/, DZ: /alger|algeri/, TN: /tunisi/, EG: /egypt|caire|cairo/,
  BI: /burundi|bujumbura|gitega/, RW: /rwand|kigali/, UG: /ougand|uganda|kampala/, MG: /madagas|antananarivo/,
  GW: /bissau/, SL: /sierra leone|freetown/, GM: /gambi|banjul/, MR: /mauritani|nouakchott/,
};


/**
 * Le thème hors sûreté du fait, ou null s'il reste dans le rapport.
 * `f` : un fait du cumul ({ titre, titreFr? }), `cy` : son pays. Seul le titre décide, comme
 * pour la classification (« le titre décide, le corps nuance ») : un chapô
 * qui cite « la sécurité » ne fait pas d'un conseil de cuisine un fait de
 * sûreté, et un chapô anodin ne retire pas une attaque titrée.
 */
function themeHorsSurete(f, cy) {
  const titre = norm(f && (f.titreFr || f.titre));
  if (!titre) return null;
  const nat = NATIONAL[cy];
  if (nat && AILLEURS_RE.test(titre) && !nat.test(titre)) return 'autre_pays';
  if (COMPILATION_RE.test(titre)) return 'presse_opinion';
  let t = titre;
  for (const re of LOCUTIONS_NEUTRES) t = t.replace(re, ' ');
  if (_sensMarchand) t = _sensMarchand(t);
  // Vedettes étrangères et ligues hors d'Afrique : rien ne les rattache à la
  // sûreté du pays, même quand le titre dit « mort » (« L'avocat qui
  // défendait le meurtrier de Tupac Shakur retrouvé mort », rattaché au
  // Sénégal le 13/11/2026).
  if (PEOPLE_ETRANGER_RE.test(titre)) return 'culture_people';
  if (GARDE_RE.test(t)) return null;
  for (const [nom, re] of Object.entries(THEMES)) if (re.test(titre)) return nom;
  return null;
}

// Le sport n'entre dans le rapport que s'il a un impact avéré sur la sûreté
// (YORO, 27/11/2026 : « Retire le sport sauf si après analyse, il a un impact
// avéré sur la sûreté pays ou autre »). La garde générale ne suffit pas ici :
// « attaque », « blessé », « condamné », « frappe fort » ont un sens sportif
// (« Tour du Faso : Tom Wijfje frappe fort », « Football scolaire : 38 jeunes
// à l'assaut de la phase zonale », classés critiques). Mesure sur les cumuls
// d'octobre et novembre 2026 : 38 faits sportifs passaient le filtre ; 8 ont
// un impact (convoi d'un lutteur attaqué, supporters qui s'affrontent, combat
// interdit par le préfet, alerte de la CNDH sur les violences) et restent.
// « lutte contre … » n'est pas un sport, « course-poursuite » non plus, et
// « stade » ne compte qu'avec une majuscule (« à un stade avancé »). « JOJ »
// seul ne fait pas un fait sportif : la presse sénégalaise date tout par
// rapport aux Jeux (grève suspendue « pour les JOJ », budget des armées
// « après les JOJ »), et le dispositif de sécurité des Jeux est de la sûreté.
const SPORT_RE = new RegExp([
  "\\bfootball", "\\bsoccer\\b", "\\bfifa\\b", "\\bla caf\\b", "\\bcoupe (de la caf|assep|du monde|d'afrique|de la confederation)",
  "\\bcan (beach|20\\d\\d|u\\d\\d)", "\\bafcon\\b", "\\bchan 20\\d\\d", "\\bmondial u\\d+", "\\bu1[5-9]\\b", "\\bu2[0-3]\\b",
  "\\bufoa", "\\bmedailles?\\b", "\\bdecroche l'or\\b", "\\btour du faso\\b", "\\bcyclis", "\\bmarathon\\b", "\\bboxe(ur)?s?\\b",
  "\\bbasket", "\\bhandball\\b", "\\bvolley", "\\btennis\\b", "\\bathletisme\\b", "\\blutteurs?\\b",
  "\\blutte (senegalaise|olympique|avec frappe|traditionnelle)", "^lutte ?:", "\\bcombat royal\\b", "\\bopen press\\b",
  "\\blamb\\b", "\\barene nationale\\b", "\\btournoi", "\\bmaracana\\b", "\\bequipe nationale\\b", "\\bselection nationale\\b",
  "\\bselectionneur", "\\bentraineur", "\\bcoach\\b", "\\bmercato\\b", "\\bchampionnat", "\\bchampionship\\b",
  "\\bligue (\\d|des champions)", "\\bpremier league\\b", "\\bmatch(s)?\\b", "\\bderby\\b", "\\bsupporters?\\b",
  "\\bfeguifoot\\b", "\\btribunal arbitral du sport\\b", "\\ble sport\\b", "\\bsportifs?\\b", "\\bsuper eagles\\b",
  "\\bblack stars\\b", "\\bbeach soccer\\b", "\\bqualifs?\\b", "\\beliminatoires\\b",
  "\\bcoupe de france\\b", "\\b\\d+es de finale\\b", "\\b(huitiemes?|quarts?|demi[- ]finales?) de finale\\b",
].join('|'));
const STADE_RE = /\b(Stade|Stadium)\s+[A-ZÉÈ]/;
// Ce qu'un fait sportif doit dire pour rester : une atteinte aux personnes,
// une violence collective, ou une mesure des autorités.
const IMPACT_SPORT_RE = new RegExp([
  "\\btue[es]?\\b", "\\bmort[s]?\\b", "\\bmorte[s]?\\b", "\\bmeurt\\b", "\\bdeces\\b", "\\bblesses\\b", "\\bblessee?s? (grave|par)",
  "\\battaqu(e|es|ee|ees)\\b(?! par l'adversaire)", "\\battentat", "\\baffrontements?\\b", "\\bviolences?\\b", "\\bemeute",
  "\\bbousculade", "\\bheurts?\\b", "\\bhooligan", "\\bvandal", "\\bsaccag", "\\bpillage",
  "\\binterdit\\b", "\\binterdiction\\b", "\\bsecuritaires?\\b", "\\bsecurite\\b", "\\bagents de securite\\b", "\\bhuis clos\\b", "\\bmesures? de securite\\b", "\\bdispositif (securitaire|de securite)",
  "\\barrete?s\\b", "\\binterpell", "\\bterror", "\\bdjihad", "\\bstampede\\b", "\\briots?\\b", "\\bclash", "\\bkilled\\b",
].join('|'));

/** Fait sportif (catégorie ou vocabulaire du titre). */
function estSport(f) {
  if (!f) return false;
  const brut = String(f.titreFr || f.titre || '');
  return f.cat === 'sport' || SPORT_RE.test(norm(brut)) || STADE_RE.test(brut);
}
/** Un fait sportif sans impact avéré sur la sûreté : hors du rapport. */
function estSportSansImpact(f) {
  return estSport(f) && !IMPACT_SPORT_RE.test(norm(f.titreFr || f.titre));
}


// 02/01/2027 (YORO) : une actu sans impact possible sur la sûreté du pays n'est
// pas prise en compte. La règle est donc POSITIVE : il faut un signe d'atteinte,
// de trouble, de crise ou de risque collectif (titre d'origine ou traduit).
const SURETE_RE = new RegExp([
"\\bdetenus?\\b","\\bprisonniers?\\b","prefet .{0,30}interdit","interdit .{0,30}(combat|rassemblement|manifestation|marche)",
"bousculade","mouvement de foule","dans la foule","sans (electricite|courant|eau)\\b","orpaillage","mine.{0,15}clandestine",
"\\bopposants?\\b","(annulation|annule\\w*) .{0,25}\\belection","\\belection .{0,25}annul","zone de turbulence",
"crise (judiciaire|sociale|interne|au sein|au pdci|de la filiere|filiere|cacao)","comite de crise","stocks invendus",
"\\btue[es]?\\b","\\btuant\\b","\\d+ (morts?|tues?|dead)\\b","\\bkill","\\bmeurtre","\\bassassin","\\bhomicide","\\bmurder","\\bkidnapp","\\benlev","\\babduct","\\botage","\\bhostage",
"\\battentat","\\battaque[rs]? (terroriste|armee|djihadiste|a main)","\\battaques? (de|contre) (un|des|le|la) (village|poste|camp|convoi|base|localite|position|civil)","\\bambush","\\bembuscade","\\bexplosion","\\bblast\\b","\\bincendi","\\bfire\\b","\\bblaze",
"\\bmanifest(ant|ation)","\\bprotest","\\bheurts?\\b","\\baffrontement","\\bclash","\\bdjihad","\\bjihad","\\bterror","\\barmes? (a feu|legeres|saisie)","\\bbandit","\\bbraquage","\\bgunmen","\\bbomb","trafic (de|d') ?(drogue|armes|etres|personnes|migrants)","\\bcocaine","\\bevasion (de|d'une prison)","\\bprison ?break",
"securite (nationale|publique)","strategie de securite","raisons de securite","raisons securitaires","securite (de|a) l'aeroport","renforce(ment)? (de )?la securite","\\bsecuritaire","\\bpatrouille","security (forces|threat|alert|operation)","\\btreve\\b","ultimatum","crise (dans (les|l')|securitaire|politique|migratoire)","(associations|partis|ong) .{0,20}(interdit|suspendu|dissou)","(interdi|suspen|dissol)\\w* .{0,25}(associations|parti|ong|manifestation)",
"\\btirs?\\b","\\bdrones?\\b","\\bfrappes? (aerienne|de drone|israel|russe|americaine)","\\bfusill","\\bshooting\\b(?! (photo|video|star|percentage))","mass shooting","\\bshot (dead|and)","\\bgunfire","\\bair ?strike","\\bshelling",
"insecurit","\\bguerre\\b","\\bwar\\b","\\bconflit","\\bconflict","\\bcombats? (entre|contre|opposent)","cessation des combats","reprise des combats","\\bfighting\\b","cessez-le-feu","ceasefire",
"\\bmilices?\\b","\\bmilitia","mercenaire","\\brebel","groupes? armes?","armed (group|men)","\\barmee\\b","\\bsoldat","\\btroops?\\b","\\bsoldier","\\bgendarm","operation militaire","\\boffensive\\b",
"\\bfamine","insecurite alimentaire","food (crisis|insecurity)","\\brefugie","\\bdeplace","\\brefugee","\\bdisplaced","expuls","\\bmigrants?\\b.{0,40}(mort|naufrage|intercept|arrive)","xenophob",
"epidemi","outbreak","\\bvirus\\b","cholera","ebola","\\bmpox","marburg","dengue",
"penurie","shortage","coupure","delestage","blackout","power (cut|outage)","emeute","riot","pillage","loot","violen","unrest","troubles (post|a l'ordre|sociaux)","couvre-feu","curfew","etat d'urgence","state of emergency",
"\\bgreve","\\bgrevistes?\\b","\\bstrike (action|notice|over)","debrayage","\\bmarche (de protestation|contre)","sit-in",
"coup d'etat","tentative de coup","\\bcoup\\b.*(attempt|plot)","mutiner","mutiny","putsch","crise politique","political crisis","dissolution (du|de l'assemblee)","arrestation d('un|es) (opposant|journaliste)",
"fraude electorale","violences? electorale","resultats? contestes?",
"frontiere.{0,30}(ferm|tension|incident)","(fermeture|ferme).{0,30}frontiere","border (closure|clash)","espace aerien","airspace","sanction","rupture des relations","tensions? (diplomatique|entre|avec)",
"inondation","flood","seisme","earthquake","cyclone","eruption","glissement de terrain","secheresse","drought","feu de brousse","wildfire",
"piraterie","pirate","\\bcyberattaque|cyberattack|ransomware","sabotage","menace (terroriste|d'attaque|securitaire)","\\balerte (securite|sanitaire|inondation)","naufrage","crash","accident","collision","derail",
"vol(e|s)? (de|a) (vehicule|main)","\\bvoleur","\\brobber","\\bagress","\\bviol(s|ee?)?\\b","\\brape","lynch","vindicte","\\bfusil","\\bgrenade","engin explosif","\\bied\\b","mine antipersonnel",
"pertes? en vies","casualt","\\bblesse","wounded","\\binjured","secouru","rescue[ds]? ","disparu","missing",
"\\bmilitaire","\\bmilitary","malnutrition","\\bfrappes? (contre|sur) "
].join('|'));
const FAMILLES_A_RISQUE = ['attaque', 'enlevement', 'liberation', 'operation', 'coup', 'manifestation',
  'violence_politique', 'criminalite', 'homicide', 'trafic', 'accident', 'naturel', 'frontiere', 'animal'];
const SPORT_MOTS = /footbal|basket|\blions\b|\bmatch|\bbuteurs?\b|\bligue|lutte (avec|senegalaise)|\battaquant\b|son attaque/;

function aImpactSurete(f) {
  const titre = String((f && f.titre) || ''), fr = String((f && f.titreFr) || '');
  const t = norm(fr + ' . ' + titre).replace(/s'attaqu\w*/g, ' ');
  // Titre sans lettres latines et pas encore traduit : dans le doute, on garde.
  if (!/[a-z]/.test(t)) return true;
  if (SURETE_RE.test(t)) return true;
  const R = (typeof require === 'function') ? require('./reperes-surete.js') : racine.SentiqReperes;
  if (R && !SPORT_MOTS.test(t)) {
    const k = R.enjeuxSurete({ titre: t, cat: f && f.cat }).cle;
    if (FAMILLES_A_RISQUE.includes(k)) return true;
  }
  // Dans la Présentation 1 construite pour le navigateur, noyau n'est pas
  // embarqué : on lit alors la fonction de la page.
  let impact = racine.impactSurete;
  if (typeof require === 'function') { try { impact = require('./noyau.js').impactSurete; } catch (e) { /* page */ } }
  return !!(impact && impact({ title: fr || titre, cat: f && f.cat }));
}

function estHorsSurete(f, cy) { return themeHorsSurete(f, cy) !== null; }

// Bruit pour une veille de sûreté : hors thème, ou sport sans impact.
function estBruit(f, cy) { return themeHorsSurete(f, cy) !== null || estSportSansImpact(f) || !aImpactSurete(f); }

const API = { themeHorsSurete, estHorsSurete, estSport, estSportSansImpact, aImpactSurete, estBruit, THEMES, GARDE_RE };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
else racine.SentiqHorsSurete = API;
}(typeof self !== 'undefined' ? self : this));

  });
  definir("./reperes-surete", function (module, exports, require, __dirname) {
// REPÈRES DE SÛRETÉ PAR FAMILLE D'ÉVÉNEMENT — partagés depuis le 26/11/2026.
// Écrits pour la Présentation 1 (scripts/lib/redaction-p1.js, 23-24/11/2026),
// lus aussi par la page pour la « fiche de synthèse » du détail d'une actu
// (format repris du prototype SentiqS 2, demande de YORO du 26/11/2026).
// Un seul texte pour les deux : une copie dans la page divergerait du rapport.
// Rien n'est inventé ni généré : un repère par famille, reconnue par des mots
// du titre (le chapô seulement à défaut). Aucun niveau, aucun score.
(function (racine, fabrique) {
  if (typeof module === 'object' && module.exports) module.exports = fabrique();
  else racine.SentiqReperes = fabrique();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
function sansAccents(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

// Familles d'événements, testées dans l'ordre : la première qui reconnaît le
// titre ou le chapô donne le repère. Mots en français ET en anglais, comme
// les lexiques de la page (62 titres sur 262 étaient en anglais).
const DOMESTIQUE_RE = /\b(?:kills?|killed|murders?|murdered|stabs?|stabbed|tue|tues|tuee?|assassine|poignarde|egorge)\b[^.:;]{0,40}\b(?:(?:his|her|sa|son|ses) )?(?:wife|husband|girlfriend|boyfriend|partner|lover|children|kids|son|daughter|sister|brother|mother|father|family|epouse|femme|mari|copine|compagne|concubine|petite amie|enfants?|fils|fille|soeur|frere|mere|pere|famille)\b|\b(?:homicide-suicide|murder-suicide|drame (?:conjugal|familial)|feminicide|femicide)\b/;
const NON_DOMESTIQUE_RE = /\b(?:bandits?|gunmen|terror\w*|jihad\w*|djihad\w*|insurg\w*|militants?|soldiers?|soldats?|army|armee|police\w*|rebels?|rebelles?|assailants?|assaillants?|hommes armes|attackers?)\b/;
const ENLEVEMENT_MOT_RE = /\b(enlev|kidnapp|otage|hostage|rapt|abduct|captiv|sequestr)/;
const LIBERATION_RE = /\b(liber\w*|relach\w*|remis\w* aux|remis a|freed|released?|release of|rescued?|rescue of|secouru\w*|delivr\w*|regain\w* (?:leur |their )?(?:liberte|freedom)|handed over)\b/;
// « Ndume supplie le gouvernement de secourir les écoliers enlevés » : un appel, pas une libération.
const APPEL_RE = /\b(begs?|urges?|calls? (?:on|for)|appeals?|pleads?|supplie\w*|exhorte\w*|appelle\w*|demande\w*|reclame\w*)\b|\bto (?:rescue|free|release|secure)\b|\bpour (?:secourir|liberer|obtenir)\b/;
const FORCES_RE = /\b(police|policiers?|gendarm\w*|militaires?|soldats?|armee|forces? (?:de defense|de securite|armees|speciales|de l.ordre)|fds|fama|fanci|troops|soldiers|army|military|navy|air force|security forces|operatives|vigilantes?|residents?|habitants)\b/;
const ACTION_FORCES_RE = /\b(neutralis\w*|tuent|tue|abattent|abattu\w*|interpell\w*|arret\w*|repouss\w*|deloge\w*|demantel\w*|kill|kills|killed|neutrali[sz]\w*|arrest\w*|repel\w*|dislodge\w*|rescue\w*|raid\w*|bust\w*|nab\w*|capture\w*)\b/;
const CIBLE_FORCES_RE = /\b(bandits?|terroris\w*|jihad\w*|djihad\w*|insurg\w*|rebelles?|rebels?|militants|assaillants?|ravisseurs|kidnappers?|gunmen|criminals?|suspects?|boko haram|iswap|jnim|eigs|al.?shabaa?b|shebab|hors-la-loi)\b/;
const VIOLENCE_RE = /\b(attaqu\w*|attack\w*|violence\w*|agress\w*|heurts|affrontement\w*|clash\w*|thugs|voyous|loubards|casseurs|microbes)\b/;
const POLITIQUE_CTX_RE = /\b(partisans?|supporters?|militants? (?:du|de la|de l)|rally|rallies|meeting|campagne|campaign|candidat\w*|candidates?|electoral|electorale?s?|election\w*|scrutin|vote|parti|party|thugs|loubards)\b/;
const TEXTES_EXTRA = {
  liberation: 'Dénouement d\'un enlèvement : la menace de rapt reste présente dans la zone. Maintenir la discrétion des déplacements et le suivi des personnels en mission ; s\'informer des conditions de la libération.',
  operation: 'Opération des forces de sécurité : activité armée dans la zone et représailles possibles des groupes visés. Garder de la marge sur les axes concernés et suivre les consignes des autorités.',
  violence_politique: 'Violence liée à la compétition politique : éviter les meetings, les sièges de partis et les cortèges, et adapter les déplacements aux dates de rassemblement.',
};
const ENJEUX = [
  // EN TÊTE depuis le 27/11/2026 : « Piqûre de scorpion : voici les gestes à
  // adopter après une attaque » recevait le repère « menace armée sur les
  // axes » par le mot « attaque ». Une morsure ou une piqûre est un risque
  // sanitaire de terrain. Si le titre nomme aussi un agresseur humain
  // (hommes armés, assaillants…), cette famille est sautée (AGRESSEUR_RE).
  { cle: 'animal', re: /\b(scorpion|serpent|vipere|morsure|piqure|abeilles?|essaim|guepes?|chiens? errants?|rage\b|crocodile|hippopotame|hyenes?|snake|snakebite|bees?\b|swarm|dog bite|rabies|hippos?\b)/,
    texte: 'Risque animal ou sanitaire de terrain : rappeler aux personnels les gestes de premiers secours, l\'emplacement des centres de soins disposant de sérums ou de vaccins, et les précautions sur les sites isolés.' },
  { cle: 'coup', re: /\b(coup d.?etat|putsch|junte|mutinerie|mutin|coup attempt|military takeover|junta)\b/,
    texte: 'Instabilité institutionnelle : couvre-feu, fermeture des frontières ou coupure des communications possibles. Vérifier les plans d\'évacuation et de continuité d\'activité, et les moyens de joindre les personnels.' },
  { cle: 'enlevement', re: /\b(enlev|kidnapp|otage|hostage|rapt|abduct)/,
    texte: 'Risque d\'enlèvement : discrétion des déplacements, suivi des personnels en mission et des visiteurs, vérification des procédures de crise et des contacts d\'urgence.' },
  { cle: 'attaque', re: /\b(attaqu|attack|embuscade|ambush|jihad|djihad|terror|insurg|bandits?\b|hommes armes|gunmen|assaillant|engin explosif|\bied\b|kamikaze|suicide bomb|massacre|frappes? aeriennes?|airstrikes?|frappes? de drone|attaque de drone|drone strike|al.?shabaa?b|shebab|boko haram|iswap|jnim|etat islamique|islamic state|rebelles?\b|rebels?\b|casques bleus|soldats? de la paix|peacekeepers?)/,
    texte: 'Menace armée sur les axes et localités de la zone : réévaluer les déplacements terrestres (horaires, convois, itinéraires de repli) et les consignes des sites et des personnels présents à proximité.' },
  { cle: 'manifestation', re: /\b(manifest|greve|strike|protest|emeute|riot|marche pacifique|marche de protestation|sit-in|barricade|soulevement|boycott|syndicat)/,
    texte: 'Perturbations possibles de l\'activité et de la circulation : éviter les rassemblements, prévoir des horaires décalés ou le travail à distance, informer les personnels.' },
  { cle: 'criminalite', re: /\b(braquage|braqueur|robbery|vol a main|cambriol|coupeurs? de route|gangs? arm|car-?jack|criminal gang)/,
    texte: 'Criminalité de droit commun : vigilance sur les trajets et les arrêts, sécurisation des sites, des véhicules et des transferts de fonds.' },
  // Séparés des braquages le 21/12/2026 : « Vavoua : trafic de tramadol,
  // exploitation des mineurs… » illustrait dans la note de risques le risque
  // « braquages, vols et criminalité visant les personnes et les biens ».
  { cle: 'trafic', re: /\b(trafic|trafiqu|drogue|drug|stupefiant|tramadol|cannabis|cocaine|kush|contrefa|counterfeit|fake (?:goods|shoes|sneakers)|escroquer|arnaque|fraude|cybercrim|gang|criminal|blanchiment)/,
    texte: 'Trafics et criminalité organisée : pas de menace directe sur les personnes à ce stade ; vigilance sur les prestataires, les approvisionnements et les zones de deal ou de stockage signalées.' },
  // Avant « homicide » depuis le 24/11/2026 : « trois enfants tués dans un
  // accident » est un accident.
  // Vocabulaire routier sans le mot « accident » (21/12/2026) : « Un camion
  // de transport de marchandises fait une sortie de route et tue un couple »
  // recevait le repère « violences meurtrières » par « tue ».
  { cle: 'accident', re: /\b(securite routiere|code de la route|conducteurs? indiscipline|chauffards?|controles? routiers?|road safety|reckless driv|drunk driv|accident|crash|collision|incendie|fire|explosion|effondr|collapse|naufrage|chavir|sortie de route|carambol|(?:tragedie|drame|hecatombe) sur (?:l.axe|la route|l.autoroute)|(?:camions?|vehicules?|voitures?|minicars?|gbakas?|autocars?|cars?|bus|taxis?|motos?|tricycles?|remorques?|citernes?)\s+(?:\S+\s+){0,3}?(?:ecras|percut|renvers|fauch|derap|se couch))/,
    texte: 'Risque accidentel ou technique : rappeler les consignes de sécurité routière et incendie, vérifier l\'exposition des sites et des prestataires.' },
  // Ajoutée le 24/11/2026 avec l'analyse : un suicide ou une noyade recevait
  // le repère « climat politique » de sa rubrique.
  { cle: 'drame', re: /\b(se donne la mort|s.est donne la mort|suicid|noyade|noye|retrouve sans vie|retrouvee sans vie|corps sans vie)/,
    texte: 'Drame individuel : aucun lien établi à ce stade avec la sûreté des sites ou des personnels. Pas de mesure particulière sans élément nouveau.' },
  // Ajoutée le 24/11/2026 avec l'analyse : « un instituteur tué à la machette »
  // tombait dans la famille politique par un mot du chapô.
  { cle: 'homicide', re: /\b(tue[es]?\b|tuee?s\b|meurtr|assassin|homicide|machette|poignard|egorge|lynch|kills?\b|killed|murder|stabbed|shot dead)/,
    texte: 'Violence criminelle ou interpersonnelle, localisée : rien n\'indique à ce stade une menace dirigée contre les entreprises ou les expatriés. Rappeler la vigilance aux personnels de la zone.' },
  { cle: 'politique', re: /\b(election|electoral|scrutin|vote|campagne|candidat|opposition|partis?\b|referendum|constitution|parlement|assemblee nationale|gouvernement|ministre|president|arrestation|arrest|detention)/,
    texte: 'Climat politique à suivre : tensions possibles autour des échéances et des décisions institutionnelles. Adapter la veille et les déplacements aux dates sensibles.' },
  { cle: 'justice', re: /\b(peine de mort|death penalty|condamn|sentenc|tribunal|proces|trial|code penal|loi |law |reclusion|cour d.assises|session criminelle)/,
    texte: 'Évolution du cadre juridique et sécuritaire : à intégrer à l\'analyse pays et à la sensibilisation des personnels expatriés et locaux.' },
  { cle: 'naturel', re: /\b(inondation|flood|pluie|rain|secheresse|drought|epidemi|cholera|ebola|mpox|paludisme|malaria|dengue|sanitaire|outbreak)/,
    texte: 'Risque naturel ou sanitaire : anticiper les perturbations logistiques et les mesures de protection des personnels (vaccination, consignes d\'hygiène, déplacements).' },
  { cle: 'frontiere', re: /\b(frontiere|border|refugi|refugee|deplac|displaced|migrant)/,
    texte: 'Pression aux frontières et mouvements de population : suivre l\'état des points de passage et des zones d\'accueil sur les itinéraires utilisés.' },
];
const ENJEU_PAR_CATEGORIE = {
  securite: 'Fait sécuritaire à suivre : vérifier son incidence sur les sites, les itinéraires et les personnels présents dans la zone.',
  politique: 'Climat politique à suivre : en mesurer l\'incidence sur la stabilité locale et les déplacements.',
  humanitaire: 'Contexte social à suivre : incidence possible sur l\'activité, la circulation et l\'environnement des sites.',
  economique: 'Incidence possible sur l\'environnement des affaires, les approvisionnements et la sûreté des opérations.',
};

// « s'attaque aux violences », « s'attaque au chômage » : le verbe au sens
// figuré n'est pas une attaque armée (dépistage du VIH classé « violence
// armée », relu le 24/11/2026).
// « Opération d'enlèvement des stocks de cacao », « rapt de bétail » : le sens
// marchand d'un mot de rapt n'est pas une personne enlevée (erreur relevée par
// YORO le 18/12/2026 : une note concluait au « risque d'enlèvement des
// personnels en mission » sur une affaire de chèques de la filière cacao).
// La règle vit dans le noyau, partagée avec classify() et hors-surete.js.
const _sensMarchand = (function () {
  if (typeof neutraliserSensMarchand === 'function') return neutraliserSensMarchand;
  try { return require('./noyau.js').neutraliserSensMarchand; } catch (e) { return null; }
})();
// Attaque au sens figuré (captures de YORO, 21/12/2026) : « Yssouf Diabaté
// attaque, la réaction d'Abel Djohoré » (querelle au RHDP) donnait à la note
// de risques « Nouvelles attaques armées sur les axes » ; « Attaque numérique
// des femmes » aussi. Même règle que neutraliserAttaqueVerbale dans la page.
const ATTAQUE_FIGUREE_RE = /\battaques?\s+(?:numeriques?|informatiques?|en\s+ligne|verbales?|mediatiques?|personnelles?|en\s+regle|en\s+justice|judiciaires?)\b|\b(?:online|verbal|digital)\s+attacks?\b|\bviolences?\s+numeriques?\b/g;
const ACTEURS_POLITIQUES_RE = /\b(?:rhdp|pdci(?:-rda)?|ppa-ci|fpi|udpci|pastef|parti|partis|opposition|opposants?|deputes?|deputee?s?|senateurs?|ministres?|maires?|candidats?|candidates?|militants?\s+du|cadres?\s+du|tensions?\s+au|au\s+sein\s+d[eu]|querelles?|polemiques?|reaction\s+d|repond|replique|riposte|accuse|contre\s+sa\s+personne)\b/;
const VIOLENCE_PHYSIQUE_RE = /\b(?:armes?|armee|fama|fardc|soldats?|militaires?|forces|policiers?|gendarm\w*|drones?|hommes?\s+armes?|assaillants?|bandits?|inconnus|individus|loubards?|microbes|gros\s+bras|jeunes|foule|jihadistes?|djihadistes?|terroristes?|rebelles?|machettes?|gourdins?|couteaux?|tirs?|fusillade|balles?|morts?|mortel\w*|tues?|tuee?s?|blesses?|blessee?s?|victimes?|enlev\w*|rapt|otages?|domicile|maison|siege|permanence|meeting|rassemblements?|marches?|bureaux?|vehicule|convoi|cortege|incendi\w*|saccag\w*|vandalis\w*|lapid\w*|agress\w*|molest\w*|bastonn\w*|passe\s+a\s+tabac)\b/;
function sansAttaqueFiguree(t) {
  t = t.replace(ATTAQUE_FIGUREE_RE, ' ');
  if (/\battaqu/.test(t) && ACTEURS_POLITIQUES_RE.test(t) && !VIOLENCE_PHYSIQUE_RE.test(t)) t = t.replace(/\battaqu\w*/g, ' ');
  return t;
}
// Une rumeur démentie n'est pas un fait (« 15 bébés morts en 4 mois à
// Biantouo 2 : le ministère de la Santé dément la rumeur » était l'exemple
// « inondations, épidémies » de la note du 18/12/2026).
const DEMENTI_RE = /\b(dement|dementi|rumeur|fausse information|fake news|infox|intox|il ne s.agit pas|n.a jamais eu lieu|denies|debunk|false report|hoax)/;
// Sujets de société (même règle que estSujetSociete dans la page) : un
// rapport sur les mariages précoces ou la violence de genre n'est ni un
// climat politique ni un incident.
const SOCIETE_RE = /\b(mariages? (?:precoces?|forces?|d.enfants|des enfants)|violences? (?:faites aux femmes|basees? sur le genre|de genre|fondees? sur le genre|conjugales|domestiques)|excision|mutilations? genitales?|droits (?:des femmes|de l.enfant|des enfants)|egalite (?:des sexes|femmes-hommes|de genre)|travail des enfants|autonomisation des femmes|child marriage|gender-based violence|16 jours d.activisme)/;
const SOCIETE = { cle: 'societe', texte: 'Fait de société : il éclaire le contexte social du pays sans être un incident de sûreté. À intégrer à l\'analyse pays et à la sensibilisation des personnels, pas aux consignes opérationnelles.' };
function sansFigure(t) {
  if (_sensMarchand) t = _sensMarchand(t);
  t = sansAttaqueFiguree(t);
  // « loi de finances » est un budget, pas une évolution du cadre pénal.
  return t.replace(/\bloi de finances\w*( rectificative)?/g, ' budget ').replace(/\bs.attaqu\w*\s+(a|au|aux|a la|a l.)\s*(la |le |les |l.)?(violence|pauvrete|chomage|defi|probleme|corruption|maladie|vih|sida|paludisme|inegalite|cherte|vie chere|fleau|racine|question|dossier|contrainte)\w*/g, ' ');
}
// UN FAIT DE CONTEXTE N'EST PAS UN INCIDENT (24/11/2026). Relu sur le cumul de
// novembre en écrivant l'analyse : « Burkina Faso : le Parquet fait le point
// sur les poursuites pour faits de terrorisme », « Blanchiment d'argent et
// terrorisme : le Mali muscle la surveillance… », « Les plans de Donald Trump
// pour Assimi Goïta face au terrorisme » recevaient le repère « menace armée
// sur les axes ». Un titre qui parle d'une procédure, d'une déclaration, d'une
// rencontre ou d'une coopération, sans aucun mot d'événement, reçoit le repère
// de contexte. Le titre seul en décide : c'est lui qui dit de quoi parle l'actu.
// « Kozah / session d'assises : quatre accusés condamnés… pour enlèvement » est
// une procédure : « enlèvement » n'est pas compté ici comme un mot d'événement.
const EVENEMENT_RE = /\b(tue[es]?\b|tuee?s\b|morts?\b|attaqu|embuscade|frappe|explos|blesse|assassin|incendie|accident|fusillade|affrontement|combats?\b|greve|manifest|emeute|killed|dead|attack|ambush|injur|clash|protest)/;
const CONTEXTE_RE = /\b(lutte contre|face au|face a la|poursuites|parquet|proces\b|juges?\b|jugement|condamn|tribunal|assises|reclusion|plans?\b|strategie|cooperation|partenariat|formation|formes?\b|atelier|seminaire|conference|sommet|forum|debat|sensibilis|recoit|audience|visite|dessous|tribune|interview|entretien|plaidoyer|condoleances|remaniement|nomination|nomme|surveillance)/;
const CONTEXTE = { cle: 'contexte', texte: 'Fait de contexte (procédure, décision, déclaration ou coopération) : il éclaire la situation du pays sans être un incident sur le terrain. À intégrer à l\'analyse pays plutôt qu\'aux consignes opérationnelles.' };
const AGRESSEUR_RE = /\b(hommes armes|assaillant|gunmen|jihad|djihad|terror|bandits? arm|militaire|soldat|police|rebelle|insurg|kidnapp|enlev)/;
function enjeuxSurete(f, opts) {
  // Le titre décide, le chapô ne sert qu'à défaut (même règle que classify) :
  // « Le Burkina Faso rétablit la peine de mort », dont le chapô cite les
  // crimes de terrorisme, est un fait juridique, pas une attaque armée.
  const titre = sansFigure(sansAccents([f.titreFr, f.titre].filter(Boolean).join(' ')));
  const chapo = sansFigure(sansAccents([f.resumeFr, f.resume].filter(Boolean).join(' ')));
  if (CONTEXTE_RE.test(titre) && !EVENEMENT_RE.test(titre)) return { cle: CONTEXTE.cle, texte: CONTEXTE.texte };
  if (DEMENTI_RE.test(titre)) return { cle: CONTEXTE.cle, texte: CONTEXTE.texte };
  if (SOCIETE_RE.test(titre) && !AGRESSEUR_RE.test(titre) && !/\b(tue[es]?\b|tuee?s\b|morts?\b|assassin|meurtr|feminicide|enlev|viols?\b|violee?s?\b|killed|murder)/.test(titre)) return { cle: SOCIETE.cle, texte: SOCIETE.texte };
  // Drame familial (22/12/2026) : « Limpopo massacre: Man kills girlfriend,
  // sister and two kids, then himself » recevait le repère « menace armée sur
  // les axes » par « massacre ». Un meurtre dans le cercle familial est une
  // violence criminelle localisée.
  // Trois situations que les familles générales lisaient de travers (rapports
  // du 22/12/2026) : « Six otages chinois enlevés au Mali remis aux autorités
  // algériennes » recevait « demandes de rançon », « La police, les militaires
  // tuent des bandits à Zamfara » et « Les Thugs attaquent les partisans de
  // Peter Obi » le même « menace armée sur les axes » qu'une embuscade.
  const nouvelles = !(opts && opts.sansFamillesDu22);
  if (nouvelles && ENLEVEMENT_MOT_RE.test(titre) && LIBERATION_RE.test(titre) && !APPEL_RE.test(titre)) return { cle: 'liberation', texte: TEXTES_EXTRA.liberation };
  if (nouvelles && FORCES_RE.test(titre) && ACTION_FORCES_RE.test(titre) && CIBLE_FORCES_RE.test(titre) && !/\b(?:tuent|tue|kill|killed|kills|abattent|abattu)\b[^.:;]{0,30}\b(?:soldats?|soldiers?|policiers?|policemen|militaires?|troops)\b/.test(titre)) return { cle: 'operation', texte: TEXTES_EXTRA.operation };
  if (nouvelles && VIOLENCE_RE.test(titre) && POLITIQUE_CTX_RE.test(titre)) return { cle: 'violence_politique', texte: TEXTES_EXTRA.violence_politique };
  if (DOMESTIQUE_RE.test(titre) && !AGRESSEUR_RE.test(titre) && !NON_DOMESTIQUE_RE.test(titre)) { const h = ENJEUX.find((e) => e.cle === 'homicide'); return { cle: h.cle, texte: h.texte }; }
  const humain = AGRESSEUR_RE.test(titre);
  const candidates = humain ? ENJEUX.filter((e) => e.cle !== 'animal') : ENJEUX;
  // Le chapô ne donne qu'une famille sans gravité (21/12/2026) : « Mettre fin
  // à la violence de genre — 5 points à retenir du dialogue » recevait
  // « climat politique » par un mot de son chapô, et « 15 bébés morts…
  // le ministère dément la rumeur » le repère épidémie. Une famille grave,
  // politique ou judiciaire doit être dans le titre.
  const PAR_CHAPO = ['animal', 'accident', 'naturel', 'frontiere'];
  const famille = candidates.find((e) => e.re.test(titre)) || (DEMENTI_RE.test(chapo) ? null : candidates.find((e) => PAR_CHAPO.indexOf(e.cle) !== -1 && e.re.test(chapo)));
  if (famille) return { cle: famille.cle, texte: famille.texte };
  return { cle: 'categorie', texte: ENJEU_PAR_CATEGORIE[f.cat] || ENJEU_PAR_CATEGORIE.economique };
}

// CE QUI FAIT LE NIVEAU D'ALERTE D'UN PAYS — 15/12/2026.
// Demande de YORO : « prendre en compte dans le niveau d'alerte les actus
// pouvant réellement impacter la sûreté pays ». Mesure sur le cumul de
// décembre (2 407 actus critiques ou élevées, 54 pays) : 1 401 seulement
// étaient classées sécurité, et parmi elles des accidents de la route, des
// naufrages, des procès, des commémorations (« Massacre de Thiaroye : … une
// grande classe »), des alertes météo, des cyberattaques contre des banques
// ou des faits survenus à l'étranger (« Corps carbonisé… à Marseille »).
// Toutes pouvaient faire monter un pays d'un point.
// La règle lit le TITRE seul (le titre décide, comme classify) et ne retient
// que les familles d'incident qui menacent les personnes et les sites :
// attaque armée ou terroriste, enlèvement, coup de force, troubles à l'ordre
// public, criminalité organisée, et un homicide seulement s'il est commis par
// des hommes armés ou dans une violence collective (raid, affrontements,
// foule). Le reste garde son importance à l'écran et dans les documents : il
// ne fait simplement plus monter le niveau.
const FAMILLES_NIVEAU = ['coup', 'enlevement', 'attaque', 'manifestation', 'criminalite'];
// Pas un incident sur le terrain : mémoire, enquête d'opinion, étude, exercice,
// sensibilisation, cyber (hors périmètre depuis le 20/10/2026), procédure.
const HORS_INCIDENT_RE = /\b(commemor|celebration|anniversaire|hommage|memoire|souvenir|sondage|documentaire|exercice|simulation|sensibilis|cyber|rapport|analyse|dossier|remembrance|anniversary|tribute|survey|poll|study|drill|awareness|juges?\b|jugement|tribunal|proces\b|condamn|verdict|cour d|court\b|sentenc|inculp|parquet|procedure|julgamento|testemunh\w*|juicio|un an apres|ans apres|years? after|il y a \d+ ans|\b1[89]\d\d\b|contre sa personne|prix|il ne s.agissait pas|warns?|previent|met en garde|alerte sur|appelle a|exhorte|urges?)/;
// Une grève ou un préavis ne trouble pas l'ordre public par lui-même ; une
// manifestation, une émeute ou une ville morte, si.
const GREVE_RE = /\b(greve|strike|syndicat|boycott|preavis|go-slow|concertation|revendicat|exige)/;
const TROUBLE_RE = /\b(manifest|protest|emeute|riot|barricade|soulevement|affrontement|clash|ville morte|paralys|heurts|sit-in|marche|tension)/;
const VIOLENCE_COLLECTIVE_RE = /\b(hommes armes|assaillants?|gunmen|jihad\w*|djihad\w*|terror\w*|bandits?|militaires?|soldats?|rebelles?|insurg\w*|milices?|militia|troops|policiers?|raids?|combats?|affrontements?|foule|lynch\w*|vindicte|mob|clashes|fighting)\b/;
// Titres portugais et espagnols (Mozambique, Angola, Guinée-Bissau, Guinée
// équatoriale) : les familles ci-dessus sont écrites en français et en
// anglais, « ataque armado » n'y est pas.
const INCIDENT_PT_ES_RE = /\b(ataqu\w*|atacad\w*|emboscad\w*|sequestr\w*|raptad\w*|rapto|insurgent\w*|terroris\w*|tiroteio|tiroteo|balacera|assassinad\w*|asesinad\w*|manifestac\w*|disturbios?|motim|motin|golpe de estado|confront\w*|enfrentamient\w*)\b/;
const CRIME_VIOLENT_RE = /\b(braqu\w*|robbery|robbers|vol a main armee|armed robbery|cambriol\w*|coupeurs? de route|gangs? arme|car-?jack\w*|assaut)/;
// Combats, évasion, vague de violence armée : un incident de sûreté quelle
// que soit la famille que le titre reçoit par ailleurs (« Combats FRN-FARDC
// dans la Ruzizi : des milliers de déplacés » tombait dans « frontière »).
const COMBAT_RE = /\b(combats?(?! (contre|pour|de |du |des |politique|judiciaire|juridique|syndical|quotidien))|affrontements?|clashes|fighting|heurts|evasion|jailbreak|vague de violences?|violences (armees|intercommunautaires|communautaires|post-?electorales)|frappes? (de l.armee|militaires?|aeriennes?)|l.armee (frappe|annonce des frappes)|(mob|gunmen|bandits|terrorists|militants|attackers|insurgents|herders|jihadists) (kill|attack|abduct|storm|burn)\w*)\b/;
const SPORT_ANIMAL_RE = /\b(match|supporters?|taekwondo|football|championnat|coupe d|tournoi|sacre|elephants?|guepard|lion|buffles?|faune|karites?)\b/;
// Des civils tués en nombre sont un fait de sûreté même quand le titre ne
// nomme pas l'auteur (27/12/2026 : « au moins 30 civils tués à Madéni » ne
// comptait pas). Un accident, une noyade ou une épidémie restent dehors.
const TUERIE_RE = /\b(civils|villageois|habitants|paysans|fideles|eleveurs|commercants|refugies|civilians|villagers|worshippers)\b.{0,60}\b(tue(s|es)?|massacre(s|es)?|egorge(s|es)?|killed|massacred|slain)\b|\b(massacres?|tuerie) (de|d.|of) /;
const PAS_TUERIE_RE = /\b(accident|collision|crash|naufrage|chavir\w*|noyad\w*|noye\w*|incendie|effondrement|eboulement|inondation|epidemie|cholera|foudre|flood|fire|capsiz\w*|outbreak)\b/;
function compteDansNiveau(f) {
  const titre = sansFigure(sansAccents([f.titreFr, f.titre].filter(Boolean).join(' ')));
  if (!titre.trim()) return false;
  if (HORS_INCIDENT_RE.test(titre) || SPORT_ANIMAL_RE.test(titre)) return false;
  // « Shettima attaque Atiku, décrit l'ex-VP comme une calamité » : des mots.
  if (/\battaqu\w*\b.*\b(decri[tv]|qualifi|traite)\w*\b.*\bcomme\b|\battacks?\b.*\b(describ\w*|calls him|brands)\b/.test(titre) && !/\b(morts?|tues?|blesse\w*|killed|dead|injured)\b/.test(titre)) return false;
  if (COMBAT_RE.test(titre)) return true;
  if (TUERIE_RE.test(titre) && !PAS_TUERIE_RE.test(titre)) return true;
  // Les familles du 22/12/2026 (libération, opération des forces, violence
  // politique) ne changent que le texte de l'analyse : le niveau d'alerte se
  // lit sur les familles d'avant, pour qu'il ne bouge pas.
  const e = enjeuxSurete({ titre: String(f.titre || '').replace(/\ben embuscade\b/gi, ' '), titreFr: f.titreFr ? String(f.titreFr).replace(/\ben embuscade\b/gi, ' ') : f.titreFr, cat: f.cat }, { sansFamillesDu22: true });
  // Criminalité : le braquage, le vol à main armée, les coupeurs de route
  // menacent les personnes ; un trafic, une fraude ou une affaire de drogue
  // relèvent de l'enquête, pas de la sûreté du jour (« Le trafic menace la
  // survie des lémuriens » faisait monter Madagascar).
  if (e.cle === 'criminalite') return CRIME_VIOLENT_RE.test(titre);
  if (INCIDENT_PT_ES_RE.test(titre) && (e.cle === 'categorie' || e.cle === 'politique' || e.cle === 'contexte')) return true;
  if (e.cle === 'manifestation') return !GREVE_RE.test(titre) || TROUBLE_RE.test(titre);
  if (e.cle === 'homicide') return VIOLENCE_COLLECTIVE_RE.test(titre);
  return FAMILLES_NIVEAU.indexOf(e.cle) !== -1;
}


// L'ANALYSE APRÈS CHAQUE ACTU (demande de YORO du 24/11/2026 : « Présentation 1,
// réalise des analyses après chaque actu publiée »). Comme le reste de ce
// module, elle n'invente rien et n'appelle aucun modèle de langue :
// - « Lecture » dit ce que les données du mois établissent sur le fait : son
//   recoupement, et sa place
//   parmi les faits de même nature relevés dans le pays sur la période
//   (premier, ou n-ième, avec la date du précédent) ;
// - « Implications » reprend le repère par famille d'événement (ENJEUX) ;
// - « À surveiller » donne, par famille, les signaux qui feraient évoluer la
//   lecture — ce qu'un analyste chercherait dans les jours suivants.
// Ni gravité, ni niveau d'alerte, ni score : le modèle du rapport n'en a pas.
const SURVEILLER = {
  animal: 'répétition des cas dans la même localité, disponibilité des sérums ou vaccins dans les centres de soins proches.',
  coup: 'position des forces armées, annonces de la junte ou du gouvernement, couvre-feu, état des frontières, de l\'aéroport et des télécommunications.',
  enlevement: 'revendication, demandes de rançon, nouveaux rapts sur les mêmes axes, consignes des ambassades.',
  attaque: 'bilan définitif, revendication, riposte des forces de défense, extension aux localités et axes voisins.',
  manifestation: 'durée du mot d\'ordre, appels à de nouvelles mobilisations, réponse des autorités, points de rassemblement.',
  criminalite: 'répétition du mode opératoire, axes et horaires visés, réponse policière.',
  trafic: 'saisies et démantèlements annoncés, extension à d\'autres localités, violences liées aux réseaux.',
  politique: 'calendrier des échéances, réactions de l\'opposition et de la rue, mesures de sécurité annoncées.',
  justice: 'entrée en vigueur, premières applications, réactions nationales et internationales.',
  accident: 'cause établie, mesures des autorités, perturbations durables de la circulation ou de l\'activité.',
  naturel: 'évolution du nombre de cas ou des zones touchées, mesures sanitaires ou de restriction, état des routes.',
  frontiere: 'ouverture des points de passage, volume des déplacements, incidents dans les zones d\'accueil.',
  drame: 'conclusions de l\'enquête et lien éventuel avec un contexte plus large.',
  contexte: 'mise en œuvre effective de ce qui est annoncé, et ses effets sur le terrain.',
  homicide: 'identification et mobile des auteurs, répétition dans la même localité, tensions communautaires éventuelles.',
  societe: 'mesures annoncées par les autorités, mobilisations éventuelles, effets sur le personnel local.',
  categorie: 'suites données par les autorités et reprise du sujet par d\'autres médias.',
  liberation: 'conditions de la libération, sort des autres otages, réaction des groupes armés, consignes des ambassades.',
  operation: 'bilan communiqué par les autorités, représailles des groupes visés, restrictions de circulation ou couvre-feu.',
  violence_politique: 'nouvelles violences entre camps, réponse des forces de l\'ordre, calendrier des meetings et des rassemblements.',
};

// Les mêmes repères en anglais, pour la fiche de synthèse quand l'interface est
// en anglais (une seule langue à l'écran, 21/10/2026). La Présentation 1, en
// français, ne les lit pas. Une clé ajoutée à ENJEUX ou SURVEILLER sans sa
// traduction ici fait échouer scripts/test/fiche-synthese.test.js.
const IMPLICATIONS_EN = {
  animal: 'Animal or field health risk: remind staff of first-aid steps, where to find care centres with antivenom or vaccines, and precautions on isolated sites.',
  coup: 'Institutional instability: curfew, border closures or communication cuts are possible. Check evacuation and business continuity plans, and the means of reaching staff.',
  enlevement: 'Kidnapping risk: keep movements discreet, track staff on assignment and visitors, check crisis procedures and emergency contacts.',
  attaque: 'Armed threat on the roads and localities of the area: reassess overland movements (timing, convoys, fallback routes) and the instructions for nearby sites and staff.',
  manifestation: 'Possible disruption of activity and traffic: avoid gatherings, plan staggered hours or remote work, inform staff.',
  criminalite: 'Ordinary crime: stay alert on journeys and stops, secure sites, vehicles and cash transfers.',
  trafic: 'Trafficking and organised crime: no direct threat to people at this stage; stay alert on contractors, supplies and reported dealing or storage areas.',
  accident: 'Accidental or technical risk: restate road and fire safety instructions, check the exposure of sites and contractors.',
  drame: 'Individual tragedy: no link established at this stage with the security of sites or staff. No specific measure without new information.',
  homicide: 'Localised criminal or interpersonal violence: nothing at this stage points to a threat aimed at companies or expatriates. Remind staff in the area to stay alert.',
  politique: 'Political climate to follow: tensions possible around deadlines and institutional decisions. Adapt monitoring and movements to sensitive dates.',
  justice: 'Change in the legal and security framework: to include in the country analysis and in briefings for expatriate and local staff.',
  naturel: 'Natural or health risk: anticipate logistical disruption and staff protection measures (vaccination, hygiene instructions, movements).',
  frontiere: 'Border pressure and population movements: follow the status of crossing points and reception areas on the routes used.',
  contexte: 'Context item (procedure, decision, statement or cooperation): it sheds light on the country situation without being an incident on the ground. To include in the country analysis rather than in operational instructions.',
  societe: 'Social issue: it sheds light on the social context of the country without being a security incident. To include in the country analysis and staff awareness, not in operational instructions.',
  liberation: 'End of a kidnapping: the abduction threat remains in the area. Keep movements discreet and track staff on assignment; find out the conditions of the release.',
  operation: 'Security forces operation: armed activity in the area and possible reprisals by the targeted groups. Keep a margin on the roads concerned and follow the authorities\' instructions.',
  violence_politique: 'Violence linked to political competition: avoid rallies, party offices and convoys, and adapt movements to rally dates.',
};
const IMPLICATIONS_CATEGORIE_EN = {
  securite: 'Security item to follow: check its impact on sites, routes and staff present in the area.',
  politique: 'Political climate to follow: assess its impact on local stability and movements.',
  humanitaire: 'Social context to follow: possible impact on activity, traffic and the surroundings of sites.',
  economique: 'Possible impact on the business environment, supplies and the security of operations.',
};
const SURVEILLER_EN = {
  animal: 'repeated cases in the same locality, availability of antivenom or vaccines in nearby care centres.',
  coup: 'position of the armed forces, announcements by the junta or government, curfew, status of borders, the airport and telecommunications.',
  enlevement: 'claim of responsibility, ransom demands, new abductions on the same roads, embassy advice.',
  attaque: 'final toll, claim of responsibility, response by the defence forces, spread to neighbouring localities and roads.',
  manifestation: 'duration of the call to action, calls for new mobilisations, response by the authorities, gathering points.',
  criminalite: 'repetition of the modus operandi, roads and hours targeted, police response.',
  trafic: 'announced seizures and dismantling, spread to other localities, violence linked to the networks.',
  politique: 'calendar of deadlines, reactions from the opposition and the street, announced security measures.',
  justice: 'entry into force, first applications, national and international reactions.',
  accident: 'established cause, measures by the authorities, lasting disruption to traffic or activity.',
  naturel: 'change in the number of cases or affected areas, health or restriction measures, road conditions.',
  frontiere: 'opening of crossing points, volume of movements, incidents in reception areas.',
  drame: 'findings of the investigation and any link with a wider context.',
  contexte: 'actual implementation of what is announced, and its effects on the ground.',
  homicide: 'identification and motive of the perpetrators, repetition in the same locality, possible community tensions.',
  societe: 'measures announced by the authorities, possible mobilisations, effects on local staff.',
  categorie: 'follow-up by the authorities and coverage of the subject by other media.',
  liberation: 'conditions of the release, fate of the other hostages, reaction of the armed groups, embassy advice.',
  operation: 'toll announced by the authorities, reprisals by the targeted groups, traffic restrictions or curfew.',
  violence_politique: 'new violence between camps, response by law enforcement, calendar of rallies and gatherings.',
};
  // À FAIRE (01/01/2027, méthode OODA) : une action courte par famille, pour
  // le message partagé et le Bulletin. Repère automatique, à adapter au site.
  const ACTIONS = {
    attaque: 'Suspendre les trajets non essentiels dans la zone et vérifier la position des personnels.',
    enlevement: 'Tracer les déplacements, varier horaires et itinéraires, relire la procédure de crise.',
    liberation: 'Maintenir les restrictions de déplacement tant que le groupe auteur reste actif.',
    operation: 'Éviter la zone des opérations et prévoir des contrôles ou un couvre-feu.',
    coup: 'Garder les personnels à l\'abri, tester les communications de secours, préparer l\'évacuation.',
    manifestation: 'Éviter les lieux de rassemblement, décaler les horaires ou passer au télétravail.',
    violence_politique: 'Éviter meetings et sièges de partis, informer les personnels avant les échéances.',
    criminalite: 'Renforcer la surveillance des sites et des transferts, limiter les trajets de nuit.',
    homicide: 'Rappeler la vigilance et éviter les déplacements isolés dans la localité.',
    trafic: 'Vérifier les prestataires et les approvisionnements sensibles.',
    accident: 'Vérifier les itinéraires touchés et rappeler les consignes routières et incendie.',
    naturel: 'Vérifier l\'accès aux sites, les stocks et les consignes sanitaires.',
    frontiere: 'Vérifier l\'ouverture des points de passage avant tout déplacement.',
  };
  const ACTIONS_EN = {
    attaque: 'Suspend non-essential travel in the area and check where staff are.',
    enlevement: 'Track movements, vary times and routes, review the crisis procedure.',
    liberation: 'Keep travel restrictions while the group behind it remains active.',
    operation: 'Avoid the operation area and expect checkpoints or a curfew.',
    coup: 'Keep staff sheltered, test backup communications, prepare evacuation.',
    manifestation: 'Avoid gathering points, shift working hours or work remotely.',
    violence_politique: 'Avoid rallies and party offices, brief staff before key dates.',
    criminalite: 'Tighten site and cash-transfer security, limit night travel.',
    homicide: 'Remind staff to stay alert and avoid moving alone in the locality.',
    trafic: 'Check sensitive suppliers and service providers.',
    accident: 'Check affected routes and restate road and fire safety rules.',
    naturel: 'Check site access, stocks and health instructions.',
    frontiere: 'Check that crossing points are open before any travel.',
  };

  return { ACTIONS, ACTIONS_EN, TEXTES_EXTRA, compteDansNiveau, FAMILLES_NIVEAU, SOCIETE, DEMENTI_RE, sansAttaqueFiguree, IMPLICATIONS_EN, IMPLICATIONS_CATEGORIE_EN, SURVEILLER_EN, sansAccents, ENJEUX, ENJEU_PAR_CATEGORIE, sansFigure, EVENEMENT_RE, CONTEXTE_RE, CONTEXTE, enjeuxSurete, SURVEILLER };
});

  });
  definir("./resume-propre", function (module, exports, require, __dirname) {
// LE RÉSUMÉ D'UNE ACTU NE REDIT PAS SON TITRE — partagé depuis le 09/12/2026.
// Audit des rapports du 09/12/2026 (YORO : « il y a des doublons et des actus
// reprises »). Mesuré sur les faits réels de décembre :
// - dans les exports de l'appli (Flux, Alertes, Synthèse, rapport complet), 21
//   actus sur 180 étaient imprimées deux fois de suite : le titre, puis un
//   « résumé » qui le recopiait. Le flux RSS de la source met le titre dans sa
//   description (« Mali Actu - maliactu.net - … Mali Actu <titre> … »), ou le
//   pied de WordPress (« L'article <titre> est apparu en premier sur <site> »),
//   ou un lecteur audio (« Listen to « <titre> » on Spreaker »). La garde
//   existante ne retirait qu'un résumé IDENTIQUE au titre ;
// - dans la Présentation 1, 328 fiches sur 4 715 citaient un extrait qui
//   redisait le titre, et 136 gardaient la mention WordPress en français
//   (sansMentionsDeFlux ne connaissait que « The post … appeared first on »).
// Une seule fonction pour la page et pour le générateur de la Présentation 1 :
// une copie dans chacun divergerait au premier correctif.
// Ce module ne réécrit rien : il RETIRE ce qui répète le titre et les mentions
// techniques des flux. Une phrase du résumé qui ne fait que reprendre une
// partie du titre (cas ordinaire d'un chapô) reste : seul le titre ENTIER est
// retiré.
(function (racine, fabrique) {
  if (typeof module === 'object' && module.exports) module.exports = fabrique();
  else racine.SentiqResume = fabrique();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Mentions ajoutées par les flux, en anglais ET en français.
  function sansMentionsDeFlux(t) {
    return String(t || '')
      // « Armand Hough/File En mars… » (crédit photo) ; « www.site.com » seul.
      .replace(/^\s*\p{Lu}[\p{L}’'.-]+(?: \p{Lu}[\p{L}’'.-]+){0,2}\s?\/\s?(?:File|AFP|Reuters|AP|Getty Images|Supplied|ANA|Independent Newspapers|African News Agency(?: \(ANA\))?)(?!\p{L})\.?\s*/u, '')
      .replace(/(^|\s)(?:https?:\/\/)?www\.[\w.-]+\/?\s*$/i, '')
      // Bandeau du site en tête de chapô (« Mali Actu - maliactu.net - Mali
      // Actualités … Mali Actu <titre> … », 02/01/2027).
      .replace(/^\s*([^-]{3,30}?) - [\w.-]+\.(?:net|com|info|org|sn|ci|ml) - [\s\S]{0,140}?(?:\1|Mali News)\s+/i, '')
      // Mention coupée par le flux avant « appeared first » : après « […] ».
      .replace(/\s*\[(…|\.\.\.)\]\s*(The post|L[’']article)\b[\s\S]*$/i, ' …')
      // Même mention coupée après « … » sans crochets (« … The post Boss LAJ’s
      // January 6 Concert in Limbo… », Agenda exporté du 22/12/2026).
      .replace(/\s*(?:\.{3}|…)\s*(The post|L[’']article)\s[\s\S]*$/i, ' …')
      .replace(/\s*The post\b[\s\S]*?\bappeared first on\b[^.]*\.?/gi, ' ')
      // WordPress en français : « L'article <titre> est apparu en premier sur <site>. »
      // Le négatif « (?!L'article) » garde un « L'article 7 de la Constitution »
      // cité plus haut : seule la dernière mention, celle du pied, est retirée.
      .replace(/\s*L[’']article\s+(?:(?!L[’']article)[\s\S]){0,400}?\best apparu en premier sur\b[^.]*\.?/gi, ' ')
      // Lecteur audio intégré au flux (Studio Kalangou, 08/12/2026) : il
      // recopie le titre entre guillemets, une fois par langue de diffusion.
      .replace(/\s*Listen to «[^»]{0,300}» on Spreaker\.?/gi, ' ')
      .replace(/^\s*Source\s*:[^.]*?(Please refer to the attached file\.?|\.)\s*/i, '')
      .replace(/\s*Please refer to the attached file\.?\s*/gi, ' ')
      // « … lire la suite <titre repris> », « Read more », et la mention de
      // fin traduite (« Le contenu <titre> … », de « O conteúdo … aparece
      // primeiro em ») : vus dans les rapports du 22/12/2026.
      .replace(/\s*(?:lire la suite|lire plus|read more|continue reading|continuer la lecture|leia mais)\b[\s\S]*$/i, ' …')
      .replace(/\s*(?:\.{3}|…)\s*(?:Le contenu|O conte[úu]do|The content|Il contenuto)\b[\s\S]*$/i, ' …')
      .replace(/\s*(?:Le contenu|O conte[úu]do|The content)\b[\s\S]{0,400}?\b(?:aparece primeiro em|apparaît en premier sur|appears? first on|appeared first on)\b[^.]*\.?/gi, ' ')
      // Mention traduite par la machine au milieu d'une phrase (« …, avec The
      // post IP met en garde … est apparu en … », Synthèse du 22/12/2026), ou
      // seule, sans « L'article » (« … frappe de drones est apparu en premier
      // sur Radio Tamazuj. »).
      .replace(/\s*(?:The post|L[’']article)\s[\s\S]{0,400}?\best apparu en\b[\s\S]*$/i, ' …')
      .replace(/[^.!?…]{0,300}\best apparu en premier sur\b[^.]*\.?/gi, ' ')
      .replace(/\s*\[(…|\.\.\.)\]\s*$/, ' …')
      // Bouche-trou posé par parseRSS quand le flux n'a pas de description
      // (12/12/2026 : imprimé 4 fois dans le Flux et les Alertes exportés).
      .replace(/^\s*R[ée]sum[ée] non disponible pour cette actualit[ée]\.?\s*$/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Forme comparable d'un caractère : minuscule, sans accent, apostrophes et
  // guillemets typographiques ramenés ; tout le reste (ponctuation, espaces)
  // compte pour un séparateur.
  function plier(c) {
    return c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }
  // Texte plié et table de correspondance vers l'original : on cherche le
  // titre dans la forme pliée, on coupe dans l'original.
  function indexer(s) {
    let plie = '';
    const pos = [];
    let sep = true;
    for (let i = 0; i < s.length; i++) {
      const p = plier(s[i]);
      if (/^[a-z0-9]+$/.test(p)) {
        for (const ch of p) { plie += ch; pos.push(i); }
        sep = false;
      } else if (!sep) {
        plie += ' '; pos.push(i); sep = true;
      }
    }
    return { plie, pos };
  }
  function cle(t) { return indexer(String(t || '')).plie.trim(); }

  // Titre minimal pour être cherché : en dessous, une coïncidence est trop
  // probable (« Mali », « Attaque à Djibo »).
  const TITRE_MIN = 20;
  // Au-delà de cette position, le titre cité est rapporté dans le corps du
  // résumé : on retire l'occurrence seule. En deçà, ce qui précède est un
  // en-tête de site (nom, slogan, rubrique) : on le retire avec le titre.
  const ENTETE_MAX = 220;
  // Un reste plus court n'apporte rien à côté du titre.
  const RESTE_MIN = 25;

  function retirerTitre(texte, titre) {
    const tk = cle(titre);
    if (tk.length < TITRE_MIN) return texte;
    let s = texte;
    for (let tour = 0; tour < 4; tour++) {
      const ix = indexer(s);
      const p = ix.plie.indexOf(tk);
      if (p < 0) break;
      const debut = ix.pos[p];
      const fin = ix.pos[p + tk.length - 1] + 1;
      // Titre cité entre guillemets au fil d'une phrase (« … a déclaré « … » ») :
      // c'est une citation, pas un recopiage du flux ; on n'y touche pas.
      if (/[«"“]\s*$/.test(s.slice(Math.max(0, debut - 3), debut))) break;
      // Ce qui colle au titre : guillemets, parenthèse d'étiquette « (Magazine) ».
      let apres = s.slice(fin).replace(/^\s*(\([^)]{0,30}\))?\s*[»"”’)]?\s*/, '');
      if (debut <= ENTETE_MAX) s = apres;
      else s = s.slice(0, debut).replace(/[\s«"“(:–—-]+$/, '') + ' ' + apres;
      s = s.replace(/^[\s.,;:!?…»"”’)\-–—]+/, '');
    }
    return s;
  }

  /**
   * Le résumé à imprimer sous un titre : mentions des flux retirées, titre
   * retiré s'il y est recopié en entier. `titres` : le titre affiché, et au
   * besoin son original (un résumé non traduit recopie le titre d'origine).
   * Rend '' quand il ne reste rien d'utile.
   */
  function resumeSansTitre(resume, titres) {
    const origine = sansMentionsDeFlux(resume);
    if (!origine) return '';
    const liste = (Array.isArray(titres) ? titres : [titres]).filter(Boolean);
    let s = origine;
    for (const t of liste) s = retirerTitre(s, t);
    s = s.replace(/\s+/g, ' ').trim();
    if (!s) return '';
    const sk = cle(s);
    // Un chapô court de la source reste ; un reste court après retrait du
    // titre n'est que de la ponctuation ou un nom de site.
    if (s !== origine && sk.length < RESTE_MIN) return '';
    // Ce qui reste est-il encore le titre (ou une partie de lui) ?
    if (liste.some((t) => cle(t).includes(sk))) return '';
    return s;
  }

  // Dans une analyse pays, un texte ne s'arrête jamais au milieu d'une phrase
  // (28/12/2026, YORO) : un extrait coupé revient à sa dernière phrase entière ;
  // sans phrase entière, rien, le titre et le lien suffisent.
  function extraitEntier(texte) {
    let t = String(texte || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    const coupe = /\s*(\[\s*)?(…|\.{3,})(\s*\])?\s*["»”]?$/;
    if (!coupe.test(t)) return t;
    t = t.replace(coupe, '').trim();
    const re = /[.!?]["'»”)]*(?=\s|$)/g;
    let fin = 0, m;
    while ((m = re.exec(t))) fin = m.index + m[0].length;
    return fin >= 40 ? t.slice(0, fin) : '';
  }

  return { sansMentionsDeFlux, resumeSansTitre, cleTexte: cle, extraitEntier };
});

  });
  definir("./regle-presse", function (module, exports, require, __dirname) {
// Règle presse de SentiqS (18/12/2026).
//
// YORO : « Conforme la collecte au cadre juridique pour éviter toutes plaintes
// d'organe de presse. »
//
// Ce que SentiqS reprend d'un article, partout (écran, cache partagé, cumul
// mensuel, rapports Word, PDF et PowerPoint, Présentation 1, Veille active) :
//   · le titre, le nom du média, la date et le lien vers l'article ;
//   · au plus EXTRAIT_PRESSE_MAX caractères du chapô que le média publie
//     lui-même dans son flux, entre guillemets, attribué : un très court
//     extrait, ce que le droit voisin des éditeurs de presse laisse libre
//     (France, CPI art. L. 211-3-1 et L. 218-2 ; directive UE 2019/790,
//     art. 15) et ce que permet la courte citation (Berne, art. 10) ;
//   · rien d'autre : la page de l'article n'est jamais lue pour en tirer du
//     texte ou une image, aucune photo d'un média n'est copiée dans un
//     document, et une image n'est montrée à l'écran que si le média la
//     publie dans son propre flux, depuis son adresse, avec son lien.
// Un média qui demande son retrait est retiré sous trois jours ouvrés
// (node scripts/regle-presse.js --retirer DOMAINE, mentions légales
// « Éditeurs de presse » et « Signalement »).
//
// Pur, sans dépendance : chargé par la page et par le job (double export).

(function (racine) {
  'use strict';

  const EXTRAIT_PRESSE_MAX = 200;
  // Seule une phrase d'au moins ce nombre de caractères sert de point de
  // coupe : un point plus tôt est souvent une abréviation (« M. », « E.U. »).
  const PHRASE_MIN = 40;

  function extraitPresse(texte, max) {
    const limite = Math.min(Number(max) || EXTRAIT_PRESSE_MAX, EXTRAIT_PRESSE_MAX);
    if (!texte) return '';
    const t = String(texte).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    if (t.length <= limite) return t;
    const zone = t.slice(0, limite);
    const fins = [...zone.matchAll(/[.!?](?=["'»)]?(?:\s|$))/g)];
    if (fins.length) {
      const fin = fins[fins.length - 1].index + 1;
      if (fin >= PHRASE_MIN) return t.slice(0, fin).trim();
    }
    const espace = zone.lastIndexOf(' ', limite - 1);
    return (espace > PHRASE_MIN ? zone.slice(0, espace) : zone.slice(0, limite - 1)).trim() + '…';
  }

  // Champs d'un fait qui ne passent jamais dans un fichier public ni un
  // document : le début d'article lu sur la page (texte, texteFr) et l'image.
  const CHAMPS_RETIRES = ['texte', 'texteFr', 'img', 'image', 'photo'];

  /** Un fait du cumul ramené à la règle (nouvel objet). */
  function faitConforme(f) {
    if (!f || typeof f !== 'object') return f;
    const o = Object.assign({}, f);
    CHAMPS_RETIRES.forEach((k) => { delete o[k]; });
    ['resume', 'resumeFr'].forEach((k) => { if (o[k]) o[k] = extraitPresse(o[k]); });
    return o;
  }

  const api = { EXTRAIT_PRESSE_MAX, extraitPresse, faitConforme, CHAMPS_RETIRES,
    // Aucune photo d'un média n'est copiée dans un document exporté.
    PHOTOS_DANS_DOCUMENTS: false,
    // Aucune page d'article n'est lue (ni texte ni image).
    LECTURE_PAGE_ARTICLE: false,
    DELAI_RETRAIT_JOURS_OUVRES: 3 };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else racine.SentiqSRegle = api;
})(typeof window !== 'undefined' ? window : globalThis);

  });
  definir("./chiffres-cles", function (module, exports, require, __dirname) {
/* Mots clés, chiffres clés et analyse étayée, communs à tous les rapports
   (27/12/2026). YORO : « rendus pas suffisamment étayés, absence de mots clés
   et de chiffres clés. Merci d'automatiser ces rendus. »
   Tout est calculé depuis les titres, résumés et champs des faits : rien n'est
   saisi ni inventé. Chaque chiffre porte sa base de calcul, chaque affirmation
   ses faits datés et sourcés, et ce qui manque est dit. */
(function (racine) {
  'use strict';

  const plat = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/’/g, "'");
  const net = (t) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
  const RANG = { crit: 0, high: 1, mod: 2, ok: 3 };

  // [libellé fr, libellé en, motif sur le texte sans accents]
  const THEMES = [
    ['Attaques', 'Attacks', /\battaqu|\bassaut|embuscade|\braid\b|\battacks?\b|ambush/],
    ['Affrontements', 'Clashes', /affrontement|\bcombats?\b|clashes|fighting/],
    ['Explosions et engins', 'Explosions', /engin explosif|\beei\b|explosion|\bbombes?\b|\bbombing|\bied\b|mine antipersonnel/],
    ['Frappes et drones', 'Strikes and drones', /\bdrones?\b|frappes? aerienne|bombardement|air ?strikes?/],
    ['Terrorisme', 'Terrorism', /terroris|d?jihadis/],
    ['Enlèvements', 'Kidnappings', /enlevement|\benlevee?s?\b|kidnapp|\botages?\b|\babduct|\bhostages?\b/],
    ['Massacres', 'Massacres', /massacre|tuerie/],
    ['Homicides', 'Homicides', /meurtre|assassin|abattue?\b|tuee? par balle|\bmurder|shot dead/],
    ['Braquages et vols', 'Robbery', /braquage|vol a main armee|cambriol|robbery|robbers/],
    ['Arrestations', 'Arrests', /arrestation|\barretee?s?\b|interpell|apprehende|\barrests?\b|arrested/],
    ['Opérations militaires', 'Military operations', /operations? militaires?|ratissage|offensive|neutralise|military operation/],
    ['Trafics', 'Trafficking', /\btrafic|\bdrogue|cocaine|cannabis|tramadol|contrebande|trafficking|smuggl/],
    ['Manifestations', 'Protests', /manifestants?\b|manifestations?\b(?! d.interet| culturelle)|emeute|\bprotest|\briots?\b/],
    ['Grèves', 'Walkouts', /\bgreves?\b|on strike|strike action|walkout/],
    ['Élections', 'Elections', /election|scrutin|presidentielle|legislatives?\b|referendum|\bpolls?\b|ballot/],
    ['Coups d’État et mutineries', 'Coups and mutinies', /coup d.etat|putsch|mutinerie|\bcoup\b|mutiny/],
    ['Couvre-feu et état d’urgence', 'Curfew and emergency', /couvre.?feu|etat d.urgence|loi martiale|curfew|state of emergency/],
    ['Frontières', 'Borders', /frontiere|\bborders?\b/],
    ['Réfugiés et déplacés', 'Refugees and displaced', /refugie|deplaces\b|refugee|displaced/],
    ['Épidémies', 'Epidemics', /epidemie|cholera|ebola|\bmpox\b|rougeole|\bdengue|meningite|outbreak|epidemic/],
    ['Inondations et pluies', 'Floods', /inondation|\bcrues?\b|pluies diluviennes|\bfloods?\b/],
    ['Incendies', 'Fires', /incendie|feu de brousse|\bfire\b|\bblaze/],
    ['Accidents de la route', 'Road crashes', /accident de la (route|circulation)|collision|carambolage|road (accident|crash)/],
    ['Naufrages', 'Shipwrecks', /naufrage|chavir|shipwreck|capsize/],
    ['Carburant et pénuries', 'Fuel and shortages', /carburant|\bgasoil\b|penurie|\bfuel\b|shortage/],
    ['Électricité et eau', 'Power and water', /coupures? d.(electricite|eau)|delestage|power (cut|outage)/],
    ['Prix et vie chère', 'Prices', /inflation|hausse des prix|vie chere|cost of living|price (rise|hike)/],
    ['Cybercriminalité', 'Cybercrime', /cyber|piratage|hackers?\b/],
  ];
  const ACTEURS = [
    ['Boko Haram', /boko haram/], ['ISWAP', /\biswap\b|etat islamique en afrique de l.ouest|islamic state west africa/],
    ['État islamique', /etat islamique(?! en afrique de l.ouest)|islamic state(?! west)|\bdaech\b|\beigs\b/],
    ['JNIM', /\bjnim\b|\bgsim\b|groupe de soutien a l.islam/], ['Al-Shabaab', /al.?shabaa?b|\bshebabs?\b/],
    ['AQMI', /\baqmi\b|\baqim\b/], ['ADF', /\badf\b|forces democratiques alliees/], ['M23', /\bm23\b/], ['FDLR', /\bfdlr\b/],
    ['CODECO', /\bcodeco\b/], ['Wazalendo', /wazalendo/], ['FSR (Soudan)', /\bfsr\b|\brsf\b|forces de soutien rapide|rapid support forces/],
    ['Lakurawa', /lakurawa/], ['IPOB / ESN', /\bipob\b|\besn\b/], ['Séparatistes anglophones', /ambazon|separatistes anglophones/],
    ['Africa Corps / Wagner', /africa corps|\bwagner\b/], ['VDP', /\bvdp\b|volontaires pour la defense/],
  ];

  // Victimes citées dans le TITRE. Les cumuls (« depuis », « en un an ») ne sont
  // pas le bilan d'un fait ; les chiffres ne sont jamais additionnés.
  const LETTRES = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10 };
  const N = '(\\d{1,3}(?:[ .\\u00a0\\u202f]\\d{3})+|\\d+|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix)';
  const AVANT = '(?:au moins\\s+|pres de\\s+|plus de\\s+|at least\\s+|over\\s+)?';
  const motif = (apres, avant) => [new RegExp('\\b' + N + '\\s+(?!(?:ans|annees?|years?|mois|jours?|heures?|h|km|bovins|tetes|betail|cattle|cows|sheep|goats|moutons|chevres|animaux|animals|anes|donkeys)\\b)(?:[a-z\']+\\s+){0,2}?(?:' + apres + ')\\b', 'g')]
    .concat(avant ? [new RegExp('\\b(?:' + avant + ')\\s+' + AVANT + N + '\\b(?!\\s*(?:ans|years|bovins|tetes|betail|cattle|cows|sheep|goats|moutons|chevres|animaux|animals|anes|donkeys))', 'g')] : []);
  const VICTIMES = [
    { cle: 'morts', fr: 'morts', en: 'dead', m: motif('morts?|tuee?s?|killed|dead', 'tue|tuent|tuant|kills?') },
    { cle: 'enleves', fr: 'personnes enlevées', en: 'kidnapped', m: motif('enlevee?s?|kidnappee?s?|otages|abducted|kidnapped', 'enleve|enlevent|abducts?|kidnaps?') },
    { cle: 'blesses', fr: 'blessés', en: 'injured', m: motif('blessee?s?|injured|wounded') },
  ];
  const CUMUL = /trimestre|semestre|quarter\b|en (janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)\b|in (january|february|march|april|may|june|july|august|september|october|november|december)\b|sur (les|nos) routes|on (the |our )?roads|l'annee|\bdepuis\b|\bsince\b|en (un|une|\d+|douze|deux|trois|quatre|cinq|six|sept|huit|neuf|dix) (an|ans|mois|annees?|semaines)\b|sur (un|\d+|douze) (an|ans|mois)\b|over (the )?(past |last )?(\w+ )?(months|years)|this year|cette annee|epidemie|epidemic|ebola|cholera|mpox|pandemie|plus meurtrier|en un an|depuis|au total|cumul|bilan annuel|en 20\d\d|chaque annee|millions?|milliers|since|in a year|annual/;
  function victimes(titre) {
    const s = plat(titre), r = {};
    if (CUMUL.test(s)) return r;
    VICTIMES.forEach((v) => {
      let max = 0;
      v.m.forEach((re) => {
        re.lastIndex = 0;
        let m;
        while ((m = re.exec(s))) {
          const x = LETTRES[m[1]] || Number(m[1].replace(/\D/g, ''));
          // Au-delà de 1 000, un titre parle presque toujours d'un cumul.
          if (x > max && x <= 1000) max = x;
        }
      });
      if (max) r[v.cle] = max;
    });
    return r;
  }

  const MOIS = { fr: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
  const jourDe = (ts, lang) => { if (!ts) return ''; const d = new Date(ts); return d.getUTCDate() + ' ' + MOIS[lang][d.getUTCMonth()]; };
  const pc = (n, total, lang) => (total ? Math.round(100 * n / total) : 0) + (lang === 'en' ? '%' : ' %');
  const nomsDe = (f) => (Array.isArray(f.medias) && f.medias.length ? f.medias.map(net) : Array.isArray(f.sources) ? f.sources.map((x) => net(x && (x.nom || x.source || x))) : [net(f.media || f.source)]).filter(Boolean);
  const nbDe = (f) => (typeof f.sources === 'number' ? f.sources : Math.max(nomsDe(f).length, 0));
  const grave = (f) => (RANG[f.niveau] ?? 3) <= 1;
  const ordre = (a, b) => (RANG[a.niveau] ?? 3) - (RANG[b.niveau] ?? 3) || nbDe(b) - nbDe(a) || (b.ts || 0) - (a.ts || 0);
  function compter(liste, cle) {
    const c = {};
    liste.forEach((x) => { const k = cle(x); if (k) c[k] = (c[k] || 0) + 1; });
    return Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr')).map(([mot, n]) => ({ mot, n }));
  }
  const liste = (l, n) => l.slice(0, n).map((x) => x.mot + ' (' + x.n + ')').join(', ');

  // faits : { titre, resume, ts, pays, ville, niveau, sources (tableau ou
  //   nombre), media, marque }
  // o : { lang, sources (false = ne pas nommer les médias), paysSuivis,
  //   incidents (nombre d'incidents vérifiés), perimetre ('pays' si un seul) }
  function analyser(faits, o) {
    o = o || {};
    const lang = o.lang === 'en' ? 'en' : 'fr';
    const en = lang === 'en';
    const nommer = o.sources !== false;
    const T = (fr, an) => (en ? an : fr);
    const tous = (faits || []).filter((f) => f && net(f.titre));
    const ecartes = tous.filter((f) => f.marque === 'dementi' || f.marque === 'opinion');
    const base = tous.filter((f) => !ecartes.includes(f)).map((f) => {
      const texte = plat(f.titre + ' ' + String(f.resume || '').slice(0, 220));
      return Object.assign({}, f, {
        themes: THEMES.filter((t) => t[2].test(texte)).map((t) => t[en ? 1 : 0]),
        acteurs: ACTEURS.filter((a) => a[1].test(texte)).map((a) => a[0]),
        victimes: victimes(f.titre),
      });
    });
    const total = base.length;
    const themes = compter(base.flatMap((f) => f.themes), (x) => x);
    const acteurs = compter(base.flatMap((f) => f.acteurs), (x) => x);
    const pays = compter(base, (f) => f.pays);
    const nomsPays = new Set(pays.map((p) => p.mot));
    const lieux = compter(base, (f) => (f.ville && !nomsPays.has(f.ville) ? f.ville : ''));
    const graves = base.filter(grave);
    const avecVictimes = base.filter((f) => Object.keys(f.victimes).length);
    const lourdDe = (cle) => avecVictimes.filter((f) => f.victimes[cle]).sort((a, b) => b.victimes[cle] - a.victimes[cle] || ordre(a, b))[0];
    const lourd = lourdDe('morts') || lourdDe('enleves') || null;
    const lourdCle = lourd ? (lourd.victimes.morts ? 'morts' : 'enleves') : '';
    const lourdNom = lourd ? lourd.victimes[lourdCle] + ' ' + VICTIMES.find((v) => v.cle === lourdCle)[lang] : '';
    const sourcesConnues = base.some((f) => nbDe(f) > 0);
    const recoupes = base.filter((f) => nbDe(f) >= 2);
    const medias = new Set(base.flatMap(nomsDe));
    const preuve = (f) => ({ date: jourDe(f.ts, lang), pays: f.pays || '', ville: f.ville || '', titre: net(f.titre), source: nommer ? nomsDe(f).slice(0, 2).join(', ') : '' });

    const dates = base.map((f) => f.ts).filter(Boolean).sort((a, b) => a - b);
    const periode = !dates.length ? '' : jourDe(dates[0], lang) === jourDe(dates[dates.length - 1], lang) ? T(' le ', ' on ') + jourDe(dates[0], lang)
      : T(' du ', ' from ') + jourDe(dates[0], lang) + T(' au ', ' to ') + jourDe(dates[dates.length - 1], lang);
    const chiffres = [
      { nom: T('Faits retenus', 'Facts kept'), valeur: String(total), base: (periode ? periode.trim() + ' ; ' : '') + T('sans doublons ni hors-sujet', 'duplicates and off-topic removed') + (ecartes.length ? T(' ; ' + ecartes.length + ' démentis ou tribunes non comptés', '; ' + ecartes.length + ' denials or op-eds not counted') : '') },
      { nom: T('Faits avec victimes chiffrées', 'Facts with victim figures'), valeur: avecVictimes.length + ' (' + pc(avecVictimes.length, total, lang) + ')', base: T('chiffre lu dans le titre, bilans cumulés exclus ; non additionnés', 'figure read in the headline, cumulative tolls excluded; not added up') },
    ];
    // Quand le document ne garde que des faits graves, « 100 % » n'apprend rien.
    if (graves.length < total) chiffres.splice(1, 0, { nom: T('Faits graves', 'Serious facts'), valeur: graves.length + ' (' + pc(graves.length, total, lang) + ')', base: T('niveaux critique et élevé, sur ' + total + ' faits', 'critical and high levels, out of ' + total + ' facts') });
    if (lourd) chiffres.push({ nom: T('Bilan le plus lourd cité', 'Heaviest toll quoted'), valeur: lourdNom, base: [lourd.pays, jourDe(lourd.ts, lang), nommer ? nomsDe(lourd)[0] : ''].filter(Boolean).join(', ') });
    if (sourcesConnues) {
      chiffres.push({ nom: T('Faits recoupés', 'Corroborated facts'), valeur: recoupes.length + ' (' + pc(recoupes.length, total, lang) + ')', base: T('rapportés par 2 médias ou plus, sur ' + total, 'reported by 2 outlets or more, out of ' + total) });
      if (medias.size) chiffres.push({ nom: T('Médias distincts', 'Distinct outlets'), valeur: String(medias.size), base: T('cités dans les faits retenus', 'quoted in the facts kept') });
    }
    if (o.perimetre !== 'pays' && pays.length) chiffres.push({ nom: T('Pays concernés', 'Countries concerned'), valeur: String(pays.length), base: o.paysSuivis ? T('sur ' + o.paysSuivis + ' suivis', 'out of ' + o.paysSuivis + ' monitored') : T('avec au moins un fait', 'with at least one fact') });
    if (o.incidents != null) chiffres.push({ nom: T('Incidents vérifiés', 'Verified incidents'), valeur: String(o.incidents), base: T('recoupés et datés, sur la période', 'corroborated and dated, over the period') });

    // ── Analyse : une affirmation calculée, puis les faits qui la fondent ──
    const points = [];
    const cites = new Set();
    const choisir = (l, n) => {
      const r = l.slice().sort(ordre).filter((f) => !cites.has(f)).slice(0, n);
      r.forEach((f) => cites.add(f));
      return r.map(preuve);
    };
    if (themes.length && total >= 3) {
      const th = themes[0], l = base.filter((f) => f.themes.includes(th.mot)), ou = (o.perimetre === 'pays' ? compter(l, (f) => f.ville) : compter(l, (f) => f.pays)).filter((x) => x.n > 1);
      points.push({ titre: T('Sujet le plus fréquent : ', 'Most frequent topic: ') + th.mot,
        texte: T('« ' + th.mot + ' » revient dans ' + th.n + ' faits sur ' + total + ' (' + pc(th.n, total, lang) + ')', '“' + th.mot + '” appears in ' + th.n + ' of ' + total + ' facts (' + pc(th.n, total, lang) + ')') + (ou.length ? T(', surtout : ', ', mostly: ') + liste(ou, 3) : '') + '.',
        preuves: choisir(l, 2) });
    }
    const zone = o.perimetre === 'pays' ? lieux : pays;
    if (zone.length >= 2 && total >= 5) {
      const z = zone[0], l = base.filter((f) => (o.perimetre === 'pays' ? f.ville : f.pays) === z.mot), th = compter(l.flatMap((f) => f.themes), (x) => x)[0];
      const g = l.filter(grave).length;
      points.push({ titre: T('Où se concentrent les faits : ', 'Where facts concentrate: ') + z.mot,
        texte: z.mot + T(' concentre ' + z.n + ' faits sur ' + total + ' (' + pc(z.n, total, lang) + ')', ' accounts for ' + z.n + ' of ' + total + ' facts (' + pc(z.n, total, lang) + ')') + (graves.length < total ? T(', dont ' + g + ' graves', ', ' + g + ' of them serious') : '') + (th ? T(' ; premier sujet sur place : ', '; main topic there: ') + th.mot.toLowerCase() + ' (' + th.n + ')' : '') + '.',
        preuves: choisir(l, 2) });
    }
    if (acteurs.length && acteurs[0].n >= 2) {
      const a = acteurs[0], l = base.filter((f) => f.acteurs.includes(a.mot));
      points.push({ titre: T('Acteur le plus cité : ', 'Most quoted actor: ') + a.mot,
        texte: T(a.mot + ' est cité dans ' + a.n + ' faits', a.mot + ' is quoted in ' + a.n + ' facts') + (o.perimetre === 'pays' ? '' : ' : ' + liste(compter(l, (f) => f.pays), 3)) + '.',
        preuves: choisir(l, 2) });
    }
    if (lourd && !cites.has(lourd)) {
      points.push({ titre: T('Le fait le plus lourd', 'The heaviest fact'), texte: T('Bilan le plus élevé cité dans un titre : ', 'Highest toll quoted in a headline: ') + lourdNom + '.', preuves: [preuve(lourd)] });
      cites.add(lourd);
    }
    if (sourcesConnues && total) {
      points.push({ titre: T('Solidité de l’information', 'How solid the information is'),
        texte: T(recoupes.length + ' faits sur ' + total + ' sont recoupés par 2 médias ou plus ; les ' + (total - recoupes.length) + ' autres reposent sur un seul média et restent à confirmer avant décision.',
          recoupes.length + ' of ' + total + ' facts are reported by 2 outlets or more; the other ' + (total - recoupes.length) + ' rest on a single outlet and should be confirmed before acting.'),
        preuves: [] });
    }

    const manques = [];
    if (!total) manques.push(T('Aucun fait retenu : ni chiffre ni analyse à présenter.', 'No fact kept: no figure or analysis to show.'));
    else if (total < 10) manques.push(T('Peu de faits (' + total + ') : les pourcentages sont indicatifs.', 'Few facts (' + total + '): percentages are indicative only.'));
    if (total && !themes.length) manques.push(T('Aucun mot clé reconnu dans les titres.', 'No keyword recognised in the headlines.'));
    const sansLieu = base.filter((f) => !f.ville).length;
    if (total && sansLieu) manques.push(T(sansLieu + ' faits sur ' + total + ' sans localité précise.', sansLieu + ' of ' + total + ' facts have no precise location.'));
    if (total && !avecVictimes.length) manques.push(T('Aucun titre ne chiffre de victimes.', 'No headline gives victim figures.'));
    if (!nommer || (total && !sourcesConnues)) manques.push(T('Médias non nommés dans ce document.', 'Outlets are not named in this document.'));

    const motsCles = { themes: themes.slice(0, 10), acteurs: acteurs.slice(0, 6), lieux: lieux.slice(0, 6) };
    const lignesMots = [
      motsCles.themes.length ? T('Thèmes : ', 'Topics: ') + liste(motsCles.themes, 10) : '',
      motsCles.acteurs.length ? T('Acteurs : ', 'Actors: ') + liste(motsCles.acteurs, 6) : '',
      motsCles.lieux.length ? T('Lieux : ', 'Places: ') + liste(motsCles.lieux, 6) : '',
    ].filter(Boolean);
    return { lang, total, chiffres, motsCles, lignesMots, points, manques,
      methode: T('Chiffres et mots clés calculés automatiquement sur les titres et résumés des faits retenus ; le nombre entre parenthèses est le nombre de faits qui citent le mot.',
        'Figures and keywords computed automatically from the headlines and summaries of the facts kept; the number in brackets is how many facts mention the word.') };
  }

  const api = { analyser, victimes, THEMES, ACTEURS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.SentiqChiffres = api;
})(typeof window !== 'undefined' ? window : globalThis);

  });
  definir("./faits-p1", function (module, exports, require, __dirname) {
// Matière du rapport mensuel P1 : cumul du mois, nettoyage, regroupement
// d'un même fait rapporté par plusieurs médias, tri.
//
// Pourquoi ce module existe (relecture du 23/10/2026, rapport d'octobre) :
// - le rapport lisait `donneesBulletinPays`, donc la fenêtre d'actualité de
//   36 h. Un rapport « mensuel » y trouvait DEUX faits pour la Côte d'Ivoire,
//   aucun pour le Bénin ni le Liberia ;
// - la réintroduction de la peine de mort au Burkina Faso y occupait six
//   puces, une par média ; le massacre de Ménaka trois ;
// - des titres portaient un espace de largeur nulle (« ​GRÈVE ») qui coupait
//   le mot en deux dans le PDF.
//
// Le job appelle `cumuler` à chaque passage, pas seulement le jour du
// rapport : le mois se construit passage après passage, dans
// web/rapports/mensuel/faits-AAAA-MM.json. Le module ne touche ni au réseau ni
// à la page.
const fs = require('node:fs');
const path = require('node:path');
const horsSurete = require('./hors-surete');
const reglePresse = require('../../web/js/regle-presse.js');

const RANG = { crit: 0, high: 1, mod: 2 };

function cheminCumul(racine, mois) {
  return path.join(racine, 'faits-' + mois + '.json');
}

// Espaces de largeur nulle, marques de sens, BOM : invisibles à l'écran,
// mais LibreOffice les rend comme un saut de ligne au milieu d'un mot.
function nettoyerTitre(t) {
  return String(t || '').replace(/[\u200B-\u200F\u2028\u2029\u2060\uFEFF]/g, '').replace(/\s+/g, ' ').trim();
}

function cleFait(f) {
  return f.url || ('t:' + nettoyerTitre(f.titre).toLowerCase());
}

const RANG_COTATION = { confirme: 0, probable: 1, non_confirme: 2 };
function meilleureCotation(a, b) {
  if (!a) return b || null;
  if (!b) return a;
  return RANG_COTATION[b] < RANG_COTATION[a] ? b : a;
}

function lireCumul(racine, mois) {
  try { return JSON.parse(fs.readFileSync(cheminCumul(racine, mois), 'utf8')); } catch (e) { return { mois, pays: {} }; }
}

/**
 * Ajoute au cumul du mois les faits relevés par ce passage. `parPays` :
 * { CI: [fait, ...], BF: [...] }. Un fait déjà connu garde sa première
 * entrée (son titre traduit compris) ; seuls le niveau et la catégorie sont
 * rafraîchis, parce qu'un correctif de classement doit pouvoir s'appliquer.
 */
function cumuler(racine, mois, parPays) {
  const c = lireCumul(racine, mois);
  c.mois = mois;
  c.pays = c.pays || {};
  for (const [cy, faits] of Object.entries(parPays || {})) {
    const liste = c.pays[cy] = c.pays[cy] || [];
    const index = new Map(liste.map((f, i) => [cleFait(f), i]));
    for (const f of faits || []) {
      if (!f || !f.titre || !f.publieMs) continue;
      if (String(new Date(f.publieMs).toISOString()).slice(0, 7) !== mois) continue;
      const propre = {
        titre: nettoyerTitre(f.titre), url: f.url || null, source: f.source || null,
        niveau: f.niveau || null, cat: f.cat || null, publieMs: f.publieMs, langue: f.langue || null,
        cotation: f.cotation || null,
        resume: f.resume ? reglePresse.extraitPresse(nettoyerTitre(f.resume)) : null, ville: f.ville || null,
        video: f.video || null,
        // Traductions déjà faites par le job de traduction du cache (a.tr,
        // 19/11/2026) : versées avec le fait, elles rendent lisibles en
        // français les faits des 54 pays sans nouvel appel (25/11/2026).
        titreFr: f.titreFr ? nettoyerTitre(f.titreFr) : null,
        resumeFr: f.resumeFr ? reglePresse.extraitPresse(nettoyerTitre(f.resumeFr)) : null,
      };
      if (!propre.titreFr) delete propre.titreFr;
      if (!propre.resumeFr) delete propre.resumeFr;
      const k = cleFait(propre);
      if (index.has(k)) {
        const ancien = liste[index.get(k)];
        ancien.niveau = propre.niveau; ancien.cat = propre.cat;
        // Une cotation ne redescend pas : un fait recoupé au passage suivant
        // reste « Confirmé » même si la fusion n'est plus visible ensuite.
        ancien.cotation = meilleureCotation(ancien.cotation, propre.cotation);
        // Un chapô, une ville ou une image arrivés plus tard (aperçu de la
        // source chargé après coup) complètent l'entrée ; jamais ne l'effacent.
        for (const k of ['resume', 'ville', 'video', 'langue', 'titreFr', 'resumeFr']) if (!ancien[k] && propre[k]) ancien[k] = propre[k];
      } else {
        index.set(k, liste.length);
        liste.push(propre);
      }
    }
  }
  return ecrireCumul(racine, c);
}

// reattribuer(cumul, paysDe) : déplace les faits que la règle courante
// rattache à un autre pays (paysDe(fait, cy) rend le code). « INT » (lieu hors
// d'Afrique nommé dans le titre, 27/12/2026) retire le fait du pays. Rend la
// liste des déplacements, pour le journal du job.
function reattribuer(c, paysDe) {
  const deplaces = [];
  for (const cy of Object.keys(c.pays || {})) {
    const garde = [];
    for (const f of c.pays[cy]) {
      const n = paysDe(f, cy);
      if (n === 'INT' && cy !== 'INT') {
        deplaces.push({ de: cy, vers: n, titre: f.titre });
      } else if (n && n !== cy && /^[A-Z]{2}$/.test(n)) {
        const cible = c.pays[n] = c.pays[n] || [];
        if (!cible.some((x) => cleFait(x) === cleFait(f))) cible.push(f);
        deplaces.push({ de: cy, vers: n, titre: f.titre });
      } else garde.push(f);
    }
    c.pays[cy] = garde;
  }
  return deplaces;
}

// reclasser(cumul, classerDe) : rejoue le classement courant (niveau,
// catégorie) sur les faits déjà versés. `classerDe(f, cy)` rend
// { niveau, cat }. Audit du 27/11/2026 : `cumuler` ne revoit un fait que s'il
// repasse dans la collecte, donc un correctif de classement (piqûre de
// scorpion en « politique ») laissait les erreurs du mois en place. La
// cotation n'est jamais touchée. Rend la liste des changements.
function reclasser(c, classerDe) {
  const changes = [];
  for (const cy of Object.keys(c.pays || {})) {
    for (const f of c.pays[cy]) {
      const r = classerDe(f, cy);
      if (!r) continue;
      const avant = { niveau: f.niveau, cat: f.cat };
      if (r.niveau && r.niveau !== f.niveau) f.niveau = r.niveau;
      if (r.cat && r.cat !== f.cat) f.cat = r.cat;
      if (avant.niveau !== f.niveau || avant.cat !== f.cat) changes.push({ cy, titre: f.titre, avant, apres: { niveau: f.niveau, cat: f.cat } });
    }
  }
  return changes;
}

// retirerDoublonsEntrePays(cumul, prioritaire) : un même article (même adresse,
// ou même titre à l'identique) ne figure qu'une fois dans le cumul du mois.
// Audit du 26/11/2026 : 23 titres identiques dans le cumul, 3 d'un pays à
// l'autre (le même article HCR au Bénin et au Niger). `cumuler` ne
// dédoublonne que DANS un pays. Le fait reste dans le pays prioritaire (la
// Côte d'Ivoire dans le rapport), sinon dans le premier par ordre de code ;
// il garde la meilleure cotation et le meilleur niveau des exemplaires, et
// complète ses champs vides. Rend la liste des retraits pour le journal.
function retirerDoublonsEntrePays(c, prioritaire) {
  const retires = [];
  const codes = Object.keys((c && c.pays) || {}).sort((a, b) => (a === prioritaire ? -1 : b === prioritaire ? 1 : a < b ? -1 : 1));
  const vus = new Map();
  const RANG_NIVEAU = { crit: 0, high: 1, mod: 2 };
  for (const cy of codes) {
    const garde = [];
    for (const f of c.pays[cy]) {
      const cles = [];
      if (f.url) cles.push('u:' + f.url);
      const t = nettoyerTitre(f.titre).toLowerCase();
      if (t.length >= 25) cles.push('t:' + t);
      const ancien = cles.map((k) => vus.get(k)).find(Boolean);
      if (ancien && ancien.cy !== cy) {
        ancien.f.cotation = meilleureCotation(ancien.f.cotation, f.cotation);
        if ((RANG_NIVEAU[f.niveau] ?? 9) < (RANG_NIVEAU[ancien.f.niveau] ?? 9)) ancien.f.niveau = f.niveau;
        for (const k of ['resume', 'ville', 'img', 'video', 'langue', 'titreFr']) if (!ancien.f[k] && f[k]) ancien.f[k] = f[k];
        retires.push({ de: cy, garde: ancien.cy, titre: f.titre });
        continue;
      }
      garde.push(f);
      cles.forEach((k) => { if (!vus.has(k)) vus.set(k, { cy, f }); });
    }
    c.pays[cy] = garde;
  }
  return retires;
}

// Copie légère pour la chronologie d'une fiche pays (02/01/2027, « allège
// l'appli ») : faits majeurs et importants seulement, sans les extraits. La
// fiche téléchargeait tout le mois (2 Mo compressés) pour les afficher.
const CHAMPS_CHRONO = ['titre', 'titreFr', 'niveau', 'publieMs', 'url', 'source', 'cotation', 'cat'];
function ecrireChrono(racine, c) {
  const pays = {};
  for (const cy of Object.keys(c.pays || {})) {
    pays[cy] = (c.pays[cy] || []).filter((f) => f.niveau === 'crit' || f.niveau === 'high')
      .map((f) => CHAMPS_CHRONO.reduce((o, k) => (f[k] === undefined || f[k] === null ? o : Object.assign(o, { [k]: f[k] })), {}));
  }
  fs.writeFileSync(path.join(racine, 'chrono-' + c.mois + '.json'), JSON.stringify({ mois: c.mois, pays }) + '\n');
}

function ecrireCumul(racine, c) {
  fs.mkdirSync(racine, { recursive: true });
  // Règle presse (18/12/2026, web/js/regle-presse.js) : le cumul est un
  // fichier public ; il ne garde que titre, lien, média, date et un très
  // court extrait, jamais une image ni un début d'article.
  for (const cy of Object.keys(c.pays || {})) c.pays[cy] = (c.pays[cy] || []).map(reglePresse.faitConforme);
  fs.writeFileSync(cheminCumul(racine, c.mois), JSON.stringify(c) + '\n');
  ecrireChrono(racine, c);
  return c;
}

// Mots qui ne disent rien du fait : outils, et le nom du pays lui-même (il
// figure dans presque tous les titres d'une page consacrée à ce pays).
const VIDES = new Set(('le la les un une des de du d l au aux et ou en dans sur pour par avec sans sous '
  + 'a à est sont ont qui que quoi ce cette ces son sa ses leur leurs plus apres après selon contre entre '
  + 'the of in on at to for and or with by from as is are was were has have after over its their an '
  + 'o os as do da dos das em no na nos nas um uma com para por').split(' '));

function sansAccents(s) {
  return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function racines(titre, motsPays) {
  const mots = sansAccents(nettoyerTitre(titre).toLowerCase()).split(/[^a-z0-9]+/).filter(Boolean);
  const out = new Set();
  for (const m of mots) {
    if (m.length < 3 || VIDES.has(m) || motsPays.has(m) || /^\d+$/.test(m)) continue;
    out.add(m.slice(0, 5));
  }
  return out;
}

// Deux titres décrivent le même fait s'ils partagent au moins trois racines
// de mots significatifs couvrant 60 % du plus court (ou quatre couvrant la
// moitié), ET s'ils sont publiés à moins de quatre jours d'écart. Mesuré sur
// le rapport d'octobre : les six titres de la peine de mort au Burkina Faso se
// replient en un, le massacre de Ménaka en anglais (traduit) et en français
// aussi ; la rizerie de Bagré et la récolte de maïs à Bagré restent séparées.
// L'écart de dates est la garde : deux attaques distinctes dans la même
// région, à deux semaines d'intervalle, ont des titres voisins et ne doivent
// jamais se replier en une — un fait effacé coûte plus qu'un doublon.
const ECART_MAX_MS = 4 * 86400000;
const sinistre = (() => {
  if (typeof memeSinistre === 'function') return memeSinistre; // navigateur
  try { return require('../../web/js/noyau.js').memeSinistre; } catch (e) { return null; }
})();
function memeFait(a, b) {
  if (a.t && b.t && Math.abs(a.t - b.t) > ECART_MAX_MS) return false;
  // Même sinistre au même lieu (noyau.js) : à trois jours au plus.
  if (sinistre && Math.abs((a.t || 0) - (b.t || 0)) <= 3 * 86400000 && sinistre(a.titre, b.titre)) return true;
  let commun = 0;
  for (const r of a.r) if (b.r.has(r)) commun++;
  const part = commun / Math.min(a.r.size, b.r.size);
  return (commun >= 3 && part >= 0.6) || (commun >= 4 && part >= 0.5);
}

function trier(faits) {
  return faits.slice().sort((x, y) => ((RANG[x.niveau] ?? 3) - (RANG[y.niveau] ?? 3)) || ((y.publieMs || 0) - (x.publieMs || 0)));
}

// Ce qu'un média dit d'un fait : son chapô (flux RSS) et, depuis le
// 25/11/2026, le début de son article quand le job a pu le lire (`texte`,
// texte-article.js), chacun avec sa traduction française quand elle existe.
function extraitDe(f) {
  // Les titres de CE média : un chapô qui recopie son propre titre se
  // reconnaît par lui, pas par celui du fait regroupé (09/12/2026).
  return { source: f.source || null, resume: f.resumeFr || f.resume || null, url: f.url || null, langue: f.langue || null, fr: !!f.resumeFr,
    titres: [f.titreFr, f.titre].filter(Boolean),
    long: f.texteFr || f.texte || null, longFr: !!f.texteFr };
}

/**
 * Regroupe les faits d'un même pays qui décrivent le même événement. Le
 * premier (le plus grave, puis le plus récent) porte le titre et le lien ;
 * les autres médias sont listés dans `sources` : un fait rapporté par
 * plusieurs titres est un fait recoupé, pas six faits.
 */
function regrouper(faits, nomPays) {
  const motsPays = new Set(sansAccents(String(nomPays || '').toLowerCase()).split(/[^a-z0-9]+/).filter(Boolean));
  const groupes = [];
  for (const f of trier(faits)) {
    const r = { r: racines(f.titreFr || f.titre, motsPays), t: f.publieMs || 0, titre: f.titreFr || f.titre };
    // Comparé à chaque titre déjà rangé dans le groupe, pas à l'union de
    // leurs mots : une union grossirait à chaque ajout et finirait par
    // avaler des faits voisins mais distincts.
    const g = groupes.find((x) => x.membres.some((m) => memeFait(m, r)));
    if (g) {
      if (f.source && !g.fait.sources.includes(f.source)) {
        g.fait.sources.push(f.source);
        // Ce que chaque autre média en dit : la matière du texte rédigé
        // d'un fait marquant (redaction-p1.js).
        if (f.resume || f.texte || f.url) g.fait.extraits.push(extraitDe(f));
        if (f.url) g.fait.liens.push({ source: f.source, url: f.url });
      }
      for (const k of ['ville', 'img', 'video']) if (!g.fait[k] && f[k]) g.fait[k] = f[k];
      g.fait.cotation = meilleureCotation(g.fait.cotation, f.cotation);
      // Deux médias distincts sur le même fait : c'est la définition du
      // recoupement, donc « Confirmé » (même règle que cotationArticle).
      if (g.fait.sources.length > 1) g.fait.cotation = 'confirme';
      g.membres.push(r);
    } else {
      groupes.push({ membres: [r], fait: Object.assign({}, f, {
        titre: nettoyerTitre(f.titre), sources: f.source ? [f.source] : [],
        extraits: (f.resume || f.texte || f.url) ? [extraitDe(f)] : [],
        liens: f.url ? [{ source: f.source || null, url: f.url }] : [],
      }) });
    }
  }
  return groupes.map((x) => x.fait);
}

/**
 * Les faits du mois pour un pays, prêts pour le rapport. Les faits hors
 * sûreté (hors-surete.js, demande de YORO du 14/11/2026) sont écartés ICI,
 * pas dans le cumul : une règle corrigée vaut pour tout le mois.
 */
// La vie interne de l'ONU (succession du secrétaire général, intérim) n'est
// pas un fait du pays qui la rapporte (22/12/2026 : « ONU : Catherine Pollard
// désignée SG intérimaire » sortait sous « Politique » de la Côte d'Ivoire,
// et 25 fois ailleurs). Une décision de l'ONU sur le pays (mandat de la
// MONUSCO, siège obtenu) reste.
const ONU_TETE_RE = /^\s*(?:Afrique\s*:\s*)?(?:ONU|UN|Nations[- ]?[Uu]nies|United Nations|(?:UN )?Security Council)\b/;
const ONU_INTERNE_RE = /secr[ée]taire[- ]g[ée]n[ée]ral|secretary[- ]general|\bSG\b|Guterres|Pollard|succession|successeur|int[ée]rim|caretaker|interim/i;
const ONU_SUJET_PAYS_RE = /famine|guerre|\bwar\b|conflit|conflict|attaque|attack|crise humanitaire|humanitarian/i;
function estVieInterneOnu(f, nomPays) {
  const t = String((f && f.titre) || '');
  if (!ONU_TETE_RE.test(t) || !ONU_INTERNE_RE.test(t)) return false;
  // Le pays nommé, ou une guerre, une famine : le fait parle du pays.
  const sansAccent = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (nomPays && sansAccent(t).includes(sansAccent(nomPays))) return false;
  return !ONU_SUJET_PAYS_RE.test(t);
}
// 02/01/2027 (YORO) : un fait sans impact possible sur la sûreté du pays ne
// compte pas.
function pris(f, cy) {
  return !horsSurete.estHorsSurete(f, cy) && !estSortiDuRadar(f) && horsSurete.aImpactSurete(f);
}

function faitsDuMois(cumul, cy, nomPays) {
  const liste = ((cumul && cumul.pays && cumul.pays[cy]) || []).filter((f) => !estVieInterneOnu(f, nomPays));
  // Un fait que le classement courant ramène au niveau normal, au sport ou à
  // la culture (reclasser, 27/11/2026) n'est plus un fait du mois.
  return regrouper(liste.filter((f) => pris(f, cy)), nomPays)
    .filter(faitEnFrancais);
}

// Ce que la règle de langue écarte, sur une période (27/11/2026) : le
// composeur le dit au lieu de le taire, sinon un pays anglophone paraît
// calme. debut / fin en AAAA-MM-JJ, bornes comprises (UTC).
function faitsNonTraduits(cumul, cy, nomPays, debut, fin) {
  const liste = (cumul && cumul.pays && cumul.pays[cy]) || [];
  const d = debut ? Date.parse(debut + 'T00:00:00Z') : -Infinity;
  const f2 = fin ? Date.parse(fin + 'T23:59:59Z') : Infinity;
  return regrouper(liste.filter((f) => pris(f, cy)
    && (f.publieMs || 0) >= d && (f.publieMs || 0) <= f2), nomPays)
    .filter((f) => !faitEnFrancais(f)).length;
}

// Le sport reste seulement avec un impact avéré sur la sûreté
// (horsSurete.estSportSansImpact, YORO 27/11/2026) : une rixe de supporters
// classée « sport » ne doit pas disparaître, un match oui.
function estSortiDuRadar(f) {
  return !!f && (f.niveau === 'ok' || f.cat === 'culture' || horsSurete.estSportSansImpact(f));
}

// Une seule langue par document (YORO, 19/11/2026 : « tout type de rapport
// sera soit en FR soit en ENG ») : un fait dont le titre en langue étrangère
// n'a pas encore été traduit par le job n'entre pas dans le rapport, au lieu
// d'y figurer en « (EN) … ». Il y entre au passage qui le traduit.
const LANGUES_ETRANGERES = new Set(['en', 'pt', 'ar']);
// La langue notée par la collecte ne suffit pas (27/11/2026) : seuls les dix
// pays du rapport du job passaient par la détection, les 44 autres versés au
// cumul depuis le 25/11 n'en ont pas (ou « other »). Mesure sur le cumul de
// novembre : 45 titres anglais notés « other » ; une Présentation 1 « Afrique
// de l'Ouest » sur 7 jours en portait 13 en anglais et 1 en portugais, et 12
// extraits anglais, au milieu d'un document français. On lit donc aussi le
// texte : mots-outils anglais ou portugais sans mot-outil français, ou
// alphabet arabe. Prudent dans le doute : un texte qui ne tranche pas garde
// la langue notée.
// « on », « as », « us » sont aussi français ou ambigus : écartés.
const MOTS_EN = new Set('the of and to in for with at by from is are was were after over says say into against amid his her their its that this be has have will not than more who while'.split(' '));
const MOTS_PT = new Set('o os da do das dos em com para uma pelo pela seu sua não são ao à no na nos nas foi e'.split(' '));
const MOTS_ES = new Set('el los las del contra sus por con establece una y'.split(' '));
const MOTS_FR = new Set('le la les des du de un une et en pour sur par dans au aux est sont qui que ce se sa son ses il elle ou à'.split(' '));
function langueTexte(texte, declaree) {
  if (LANGUES_ETRANGERES.has(declaree)) return declaree;
  const t = String(texte || '');
  // Arabe : quand l'alphabet arabe domine (un nom propre cité ne compte pas).
  if ((t.match(/[\u0600-\u06FF]/g) || []).length > (t.match(/[A-Za-zÀ-ÿ]/g) || []).length) return 'ar';
  const mots = t.toLowerCase().match(/[a-zà-ÿ']+/g) || [];
  let en = 0, pt = 0, fr = 0;
  for (const m of mots) { if (MOTS_EN.has(m)) en++; if (MOTS_PT.has(m)) pt++; if (MOTS_FR.has(m)) fr++; }
  if (/ção|ções|ões\b|ã[oe]?\b/i.test(t)) pt += 2;
  // Le génitif anglais (« Ghana’s ») n'existe pas en français.
  if (/[a-z][’']s\b/i.test(t)) en++;
  let es = 0;
  for (const m of mots) if (MOTS_ES.has(m)) es++;
  if (es >= 2 && es > fr) return 'es';
  // Titre d'agence sans mot-outil (« Bandits Break Peace Deal, Kill 2 »).
  if (!fr && !/[éèêàâçùûîï]/i.test(t) && /\b(kills?|killed|abducts?|abducted|gunmen|troops|says|warns|foils?|rescues?)\b/i.test(t)) return 'en';
  if (/[éèêàâçùûôîïë]/i.test(t) && !/ç[ãõ]|ção/i.test(t)) fr += 1;
  if (en >= 2 && en > fr) return 'en';
  // Un seul mot-outil anglais suffit sans aucun indice français (même règle
  // que ressembleAnglais, traduction-job.js).
  if (en >= 1 && fr === 0) return 'en';
  if (pt >= 3 && pt > fr + 1) return 'pt';
  return declaree || null;
}
function faitEnFrancais(f) {
  if (!f || f.titreFr) return true;
  const l = langueTexte(f.titre, f.langue);
  return !(LANGUES_ETRANGERES.has(l) || l === 'es');
}

module.exports = { ecrireChrono, estVieInterneOnu, langueTexte, faitEnFrancais, faitsNonTraduits, cheminCumul, cumuler, ecrireCumul, lireCumul, nettoyerTitre, regrouper, faitsDuMois, trier, reattribuer, reclasser, estSortiDuRadar, retirerDoublonsEntrePays };

  });
  definir("./redaction-p1", function (module, exports, require, __dirname) {
// Les « faits marquants » du rapport P1 : un texte rédigé par fait au lieu
// d'un titre (demande de YORO du 23/10/2026 : « je veux un rapport avec des
// textes détaillés pour présenter les actu marquantes avec des photos et pas
// un ensemble de titres »).
//
// CE QUI EST RÉDIGÉ, ET CE QUI NE L'EST PAS. Le module n'invente aucun fait :
// - « Contexte » est fait des données du fait (pays, ville quand le texte la
//   nomme, date, rubrique, nombre de médias) ;
// - « Ce que rapportent les sources » CITE le chapô de chaque média, entre
//   guillemets et attribué ; sans chapô, il le dit et renvoie à l'article ;
// - « Enjeux sûreté » est un repère par famille d'événement (attaque,
//   enlèvement, manifestation…), écrit pour un responsable sûreté
//   d'entreprise. C'est une grille, pas une analyse du fait : la page
//   d'ouverture du rapport le dit, et l'analyste la reprend dans le Word.
//
// Pur : ni réseau ni page. Testé par scripts/test/p1-marquants.test.js.
const { nettoyerTitre, langueTexte } = require('./faits-p1');

// Langues d'origine qu'un rapport en français ne cite jamais telles quelles.
const LANGUES_ETRANGERES = new Set(['en', 'pt', 'ar']);

// Combien de faits rédigés : quatre pour la Côte d'Ivoire (pays du groupe),
// un par pays de la sous-région. Les autres restent en liste, comme le modèle.
const MARQUANTS_CI = 4;
const MARQUANTS_PAYS = 1;
// Les faits rédigés sont les plus graves ; un fait seulement « modéré » ne
// tient une page entière que s'il n'y a rien de plus grave dans le pays.
const RANG = { crit: 0, high: 1, mod: 2 };

/** Partage les faits (déjà triés par gravité puis date) en rédigés / liste. */
function choisirMarquants(faits, n) {
  const liste = (faits || []).slice();
  const marquants = [];
  for (const f of liste) {
    if (marquants.length >= n) break;
    if (marquants.length && (RANG[f.niveau] ?? 3) > 1) break;
    marquants.push(f);
  }
  return { marquants, autres: liste.filter((f) => !marquants.includes(f)) };
}

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet',
  'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const RUBRIQUE = { politique: 'politique', humanitaire: 'sociale', securite: 'sécuritaire', economique: 'économique', economie: 'économique' };

// Familles d'événement, repères et « à surveiller » : web/js/reperes-surete.js,
// partagé avec la fiche de synthèse de la page (26/11/2026).
const { sansAccents, enjeuxSurete, SURVEILLER } = require('../../web/js/reperes-surete');

// L'ANALYSE APRÈS CHAQUE ACTU (demande de YORO du 24/11/2026 : « Présentation 1,
// réalise des analyses après chaque actu publiée »). Comme le reste de ce
// module, elle n'invente rien et n'appelle aucun modèle de langue :
// - « Lecture » dit ce que les données du mois établissent sur le fait : son
//   recoupement, et sa place
//   parmi les faits de même nature relevés dans le pays sur la période
//   (premier, ou n-ième, avec la date du précédent) ;
// - « Implications » reprend le repère par famille d'événement (ENJEUX) ;
// - « À surveiller » donne, par famille, les signaux qui feraient évoluer la
//   lecture — ce qu'un analyste chercherait dans les jours suivants.
// Ni gravité, ni niveau d'alerte, ni score : le modèle du rapport n'en a pas.
const FAMILLE_LIB = {
  coup: 'd\'instabilité institutionnelle', enlevement: 'd\'enlèvement', attaque: 'de violence armée',
  manifestation: 'de mobilisation sociale', criminalite: 'de criminalité', homicide: 'de violence criminelle', drame: 'de drame individuel', politique: 'politique',
  justice: 'judiciaire ou réglementaire', accident: 'accidentel', naturel: 'naturel ou sanitaire', frontiere: 'frontalier ou migratoire',
};
function dateBreve(ms) {
  const d = new Date(ms);
  return (d.getUTCDate() === 1 ? '1er' : d.getUTCDate()) + ' ' + MOIS[d.getUTCMonth()];
}

/**
 * L'analyse d'un fait : { lecture, implications, surveiller }. `faitsPays`
 * est la liste de tous les faits du pays sur la période (le fait compris) :
 * c'est elle qui situe le fait parmi ceux de même nature.
 */
// Option « sans source » (YORO, 19/12/2026 : « présente l'actu clairement et
// fait une analyse sans préciser la source (option) ») : ni nom de média, ni
// extrait cité, ni lien. Une citation devant nommer sa source, l'extrait du
// média disparaît avec elle : l'actu est présentée par son titre, sa date,
// son lieu et sa rubrique, puis analysée. Réglée par construire() et
// construireWord() à partir de donnees.sansSource.
const RENDU = { sansSource: false };
function reglerRendu(o) { RENDU.sansSource = !!(o && o.sansSource); return RENDU; }
function rendu() { return RENDU; }
// Sans source, le sigle d'agence en tête de titre (« AIP/ », « AIP-Fact-checking/ »)
// nommerait encore le média : il est retiré.
function sansMarqueMedia(t) {
  return RENDU.sansSource ? String(t || '').replace(/^\s*[A-Z][A-Za-z0-9.]{1,15}(?:-[A-Za-z-]{2,25})?\s*\/\s+/, '') : String(t || '');
}

const FAMILLES_INCIDENT = new Set(['coup', 'enlevement', 'attaque', 'manifestation', 'criminalite', 'accident', 'homicide', 'naturel', 'frontiere']);
function analyserFait(f, faitsPays) {
  const famille = enjeuxSurete(f, { sansFamillesDu22: true });
  const sources = (f.sources && f.sources.length ? f.sources : [f.source]).filter(Boolean);
  const morceaux = [];
  // « Fait rapporté par une seule source, à confirmer » n'est plus écrit
  // (YORO, 19/12/2026) : la cotation, sur la ligne du fait, le dit déjà.
  // Pas de mot de gravité : le niveau qu'attribue la veille à un article
  // (« crit » pour « 2 morts par jour sur les routes ») n'est pas une gravité
  // de terrain, et l'écrire ici l'aurait fait passer pour une.
  if (sources.length > 1) morceaux.push('Fait recoupé par ' + sources.length + ' médias distincts.');
  // La récurrence n'est lue que pour les incidents : « fait politique relevé
  // pour le 13e jour » ne dit rien qu'un lecteur ne sache, la politique fait
  // l'actualité tous les jours.
  if (FAMILLES_INCIDENT.has(famille.cle) && Array.isArray(faitsPays) && f.publieMs) {
    // Un même événement est souvent repris par plusieurs médias sous des
    // titres que le regroupement n'a pas réunis (le naufrage du lac Togo du
    // 9 novembre : deux fiches, qui se comptaient l'une l'autre et faisaient
    // une « série »). Les faits de même nature sont donc comptés par JOUR : un
    // jour avec ce type de fait compte une fois, et celui du fait ne compte pas.
    const jour = (ms) => Math.floor(ms / 86400000);
    const jf = jour(f.publieMs);
    const jours = new Map();
    for (const x of faitsPays) {
      if (!x || x === f || !x.publieMs || jour(x.publieMs) === jf || enjeuxSurete(x, { sansFamillesDu22: true }).cle !== famille.cle) continue;
      const j = jour(x.publieMs);
      if (!jours.has(j) || x.publieMs > jours.get(j)) jours.set(j, x.publieMs);
    }
    const avant = [...jours.entries()].filter(([j]) => j < jf).sort((a, b) => b[0] - a[0]).map(([, ms]) => ms);
    const apres = [...jours.keys()].filter((j) => j > jf).length;
    const lib = FAMILLE_LIB[famille.cle];
    if (!avant.length) {
      morceaux.push('Premier fait ' + lib + ' relevé dans le pays sur la période'
        + (apres ? ' ; d\'autres ont suivi sur ' + apres + ' jour' + (apres > 1 ? 's.' : '.') : '.'));
    } else {
      const n = avant.length + 1;
      // Trois jours en quatorze avec un fait de même nature : c'est une série,
      // pas un fait isolé — le mot qui change la lecture d'un responsable sûreté.
      const serie = n >= 3 && f.publieMs - avant[1] <= 14 * 86400000;
      morceaux.push('Fait ' + lib + ' relevé dans le pays pour le ' + n + 'e jour distinct sur la période (précédent : '
        + dateBreve(avant[0]) + ')' + (serie ? ' ; une série, pas un fait isolé.' : '.'));
    }
  }
  return { cle: famille.cle, lecture: morceaux.join(' '), implications: famille.texte, surveiller: 'À surveiller : ' + SURVEILLER[famille.cle] };
}

function dateRedigee(ms) {
  if (!ms) return null;
  const d = new Date(ms);
  return JOURS[d.getUTCDay()] + ' ' + (d.getUTCDate() === 1 ? '1er' : d.getUTCDate()) + ' ' + MOIS[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
}

// Une phrase de titre, pas des majuscules : « Le Burkina Faso rétablit… ».
// Un titre tout en capitales (« MALI : LE BILAN HUMAIN S'ALOURDIT… », Mali 24)
// crie au milieu de titres en casse de phrase : il y est ramené. Les noms
// propres sont ceux que le chapô écrit avec une capitale (« Guinée », « Kayes ») ;
// un sigle court (FAMa, ONU, AES) garde ses capitales.
function enCapitales(t) {
  const lettres = t.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, '');
  if (lettres.length < 12) return false;
  return lettres.replace(/[^A-ZÀ-ÖØ-Þ]/g, '').length / lettres.length > 0.8;
}
function casseDePhrase(t, f) {
  const propres = new Map();
  const texte = [f.resumeFr, f.resume].concat((f.extraits || []).map((e) => e && e.resume)).filter(Boolean).join(' ');
  for (const m of texte.matchAll(/(^|[^A-Za-zÀ-ÿ])([A-ZÀ-ÖØ-Þ][a-zà-öø-ÿ-]+)/g)) {
    // Sans « lookbehind » : ni en tête de phrase, ni au milieu d'un mot.
    const i = m.index + m[1].length;
    if (!/[.!?»]\s/.test(texte.slice(Math.max(0, i - 2), i))) propres.set(m[2].toLowerCase(), m[2]);
  }
  const sortie = t.replace(/[A-Za-zÀ-ÖØ-öø-ÿ-]+/g, (mot, pos) => {
    const bas = mot.toLowerCase();
    let r;
    if (propres.has(bas) && !MOTS_COURTS.has(bas)) r = propres.get(bas);
    else if (/^[A-ZÀ-ÖØ-Þ]{2,4}$/.test(mot) && !MOTS_COURTS.has(bas)) r = mot;
    else r = bas;
    return pos === 0 ? r.charAt(0).toUpperCase() + r.slice(1) : r;
  });
  // Après « : » le titre reprend souvent une phrase : « Mali : Le bilan… » non,
  // « Mali : le bilan… » oui (usage de la presse française).
  return sortie;
}
const MOTS_COURTS = new Set(['le', 'la', 'les', 'de', 'des', 'du', 'un', 'une', 'et', 'en', 'au', 'aux', 'par', 'pour', 'sur', 'dans', 'son', 'sa', 'ses', 'est', 'ont', 'qui', 'que', 'plus', 'mort', 'tue', 'tués', 'deux', 'onze', 'neuf', 'huit', 'sept', 'six', 'cinq', 'dix', 'the', 'and', 'of', 'in', 'to', 'for', 'on', 'at', 'by', 'with', 'from', 'two', 'dead', 'kill', 'lui', 'eux', 'nos', 'vos', 'leur', 'avec', 'sans', 'sous', 'vers', 'chez', 'face', 'mais', 'ou', 'où', 'ni', 'car', 'il', 'ils', 'elle', 'elles', 'on', 'se', 'ce', 'ces', 'cet', 'à', 'fin', 'an', 'ans', 'jour', 'mois', 'nord', 'sud', 'est', 'zone', 'camp', 'vie', 'loi', 'chef', 'roi', 'état', 'etat', 'pays', 'ville', 'bus', 'feu', 'armé', 'arme', 'bilan', 'aide', 'fête', 'fete', 'rue', 'port', 'or', 'riz', 'eau', 'pain', 'gaz', 'prix', 'taux', 'dette', 'vote', 'élu', 'elu', 'élus', 'elus', 'peur', 'deuil', 'drame', 'choc', 'raid', 'coup', 'tir', 'tirs', 'cas', 'mine', 'mines', 'crue', 'pont', 'voie', 'axe', 'poste', 'case', 'salon', 'match', 'club']);
function phraseDe(f) {
  let t = sansMarqueMedia(nettoyerTitre(f.titreFr || f.titre)).replace(/\s*[.!?…]+\s*$/, '');
  if (enCapitales(t)) t = casseDePhrase(t, f);
  return t.charAt(0).toUpperCase() + t.slice(1);
}

const EXTRAITS_MAX = 2;
// 420 caractères jusqu'au 25/11/2026. YORO : « donner plus de texte dans
// l'actu ». Le texte cité vient du début de l'article quand le job a pu le
// lire (`long`, texte-article.js), sinon du chapô du flux. Il reste une COURTE
// citation : entre guillemets, attribuée au média, avec le lien vers
// l'article et « © site » sur la photo — jamais l'article entier.
// Règle presse du 18/12/2026 (web/js/regle-presse.js) : un très court extrait
// du chapô publié dans le flux ; le début d'article (`long`) n'est plus lu ni
// cité, même s'il traîne dans un ancien cumul.
const reglePresse = require('../../web/js/regle-presse.js');
const EXTRAIT_MAX_CAR = reglePresse.EXTRAIT_PRESSE_MAX;
// Ce que les flux ajoutent au texte de l'article et qui n'en est pas : la
// mention WordPress « The post … appeared first on … » (vue le 27/11/2026 dans
// les extraits de Présentation 1, en anglais au milieu d'un document en
// français), la ligne d'en-tête « Source: … Please refer to the attached
// file. » de ReliefWeb, et le « […] » de coupe du flux.
// Mentions des flux et titre recopié : web/js/resume-propre.js, partagé avec
// la page depuis le 09/12/2026 (la version d'ici ne connaissait pas le pied
// WordPress en français : 136 fiches sur 4 715 le citaient).
const { sansMentionsDeFlux, resumeSansTitre, extraitEntier } = require('../../web/js/resume-propre');
function couper(t, max) {
  const s = nettoyerTitre(sansMentionsDeFlux(t));
  return extraitEntier(reglePresse.extraitPresse(s, max));
}

/**
 * Le texte d'un fait marquant : { titre, contexte, extraits[], sansExtrait,
 * enjeux, sources, liens[], cotation }. `nomPays` sert au contexte.
 */
function rediger(f, nomPays) {
  const sources = (f.sources && f.sources.length ? f.sources : [f.source]).filter(Boolean);
  const quand = dateRedigee(f.publieMs);
  // Pas de « concernant Côte d'Ivoire » : les noms de pays prennent un
  // article variable ; le lieu est donc donné tel quel, après « Lieu : ».
  const lieu = [f.ville, nomPays].filter(Boolean).join(', ');
  const rub = RUBRIQUE[f.cat] || 'diverse';
  const contexte = (quand ? 'Fait rapporté le ' + quand + '. ' : '')
    + (lieu ? 'Lieu : ' + lieu + '. ' : '') + 'Actualité ' + rub + '. '
    + (sources.length > 1
      ? 'Repris par ' + sources.length + ' médias distincts' + (RENDU.sansSource ? '' : ' (' + sources.join(', ') + ')') + ' : le fait est recoupé.'
      : '');
  // Un chapô par média, au plus deux, en français quand la traduction existe.
  const vus = new Set();
  const extraits = [];
  const candidats = (f.extraits && f.extraits.length ? f.extraits
    : (f.resume ? [{ source: f.source, resume: f.resumeFr || f.resume, url: f.url, langue: f.langue || null, fr: !!f.resumeFr,
      long: f.texteFr || f.texte || null, longFr: !!f.texteFr }] : []));
  for (const e of candidats) {
    if (!e || !(e.resume || e.long) || extraits.length >= EXTRAITS_MAX) continue;
    // Une seule langue par document (YORO, 19/11/2026) : un texte en langue
    // étrangère que le job n'a pas pu traduire n'est pas cité.
    // La langue se lit aussi dans le texte (27/11/2026, voir langueTexte) :
    // un extrait anglais noté « other » se citait tel quel.
    const etranger = (x) => { const l = langueTexte(x, e.langue); return LANGUES_ETRANGERES.has(l) || l === 'es'; };
    const chapo = e.resume && (e.fr || !etranger(e.resume)) ? e.resume : null;
    const long = null; // règle presse : jamais le début de l'article
    // Le début de l'article, quand il dit plus que le chapô (25/11/2026).
    const choisi = long && long.length > (chapo || '').length + 40 ? long : chapo;
    // Un extrait qui recopie le titre le faisait lire deux fois dans la fiche :
    // 328 fiches sur 4 715 en novembre-décembre (audit du 09/12/2026).
    const brut = choisi ? resumeSansTitre(choisi, (e.titres || []).concat([f.titreFr, f.titre]).filter(Boolean)) : '';
    if (!brut) continue;
    const k = sansAccents(brut).slice(0, 80);
    if (vus.has(k)) continue;
    vus.add(k);
    extraits.push({ source: e.source || 'la source', texte: couper(brut, EXTRAIT_MAX_CAR) });
  }
  const liens = (f.liens && f.liens.length ? f.liens : (f.url ? [{ source: f.source, url: f.url }] : []))
    .filter((l) => l && typeof l.url === 'string' && /^https?:\/\//.test(l.url));
  if (RENDU.sansSource) {
    return { titre: phraseDe(f), contexte: contexte.trim(), extraits: [], sansExtrait: '', enjeux: enjeuxSurete(f).texte, sources: [], liens: [], video: null };
  }
  return {
    titre: phraseDe(f),
    contexte: contexte.trim(),
    extraits,
    sansExtrait: extraits.length ? null : 'Les médias n\'en publient que le titre dans leur flux : le détail est à lire dans l\'article (lien ci-dessous).',
    enjeux: enjeuxSurete(f).texte,
    sources,
    liens,
    video: typeof f.video === 'string' && /^https:\/\//.test(f.video) ? f.video : null,
  };
}

// Le texte qui suit chaque citation n'est plus annoncé par « Analyse » (YORO,
// 25/11/2026 : « fait l'analyse en dessous de l'actu sans indiquer
// analyse ») ; ce qu'il est, et d'où il vient, reste dit ici une fois.
const NOTE_REDACTION = 'Faits marquants : textes établis à partir des médias cités, dont les extraits sont reproduits entre guillemets, en courte citation, avec le lien vers l\'article. '
  + 'Le paragraphe qui suit chaque citation situe le fait parmi ceux de même nature relevés dans le pays sur la période ; '
  + 'implications et points à surveiller sont des repères par type d\'événement, à valider et compléter avant diffusion.';
// Note de l'option « sans source » : les faits ne citent ni ne nomment les
// médias, la note ne peut donc pas annoncer d'extraits entre guillemets.
const NOTE_REDACTION_SANS_SOURCE = 'Faits marquants : faits relevés dans la presse et présentés par la veille, sans citation ni nom de média. '
  + 'Le paragraphe qui suit chaque fait le situe parmi ceux de même nature relevés dans le pays sur la période ; '
  + 'implications et points à surveiller sont des repères par type d\'événement, à valider et compléter avant diffusion.';
function noteRedaction() { return RENDU.sansSource ? NOTE_REDACTION_SANS_SOURCE : NOTE_REDACTION; }

module.exports = {
  reglerRendu, rendu, noteRedaction, NOTE_REDACTION_SANS_SOURCE, sansMarqueMedia,
  sansMentionsDeFlux, LANGUES_ETRANGERES, phraseDe, choisirMarquants, rediger, enjeuxSurete, analyserFait, SURVEILLER, MARQUANTS_CI, MARQUANTS_PAYS, NOTE_REDACTION, dateRedigee };

  });
  definir("./rapport-p1", function (module, exports, require, __dirname) {
// Rapport mensuel de sûreté (né pour la rencontre mensuelle d'un groupe de
// responsables sûreté ivoiriens, dont il garde la présentation) :
// « Faits marquants en Côte d'Ivoire » puis « Dynamiques régionales », dans la
// présentation du modèle d'octobre 2024 (couverture, table des matières,
// pages thématiques, pays numérotés avec drapeau, bandeau
// de pied).
//
// IL NE PORTE PLUS LE NOM NI LE LOGO DU GROUPE. Décision de YORO du 27/10/2026 :
// « supprime la mention P1 mais garde le modèle de présentation ». Le rapport
// porte l'identité d'envoi et le logo choisis (lireEmetteur, plus bas), à
// défaut SentiqS ; la mise en page est inchangée. Les noms de fichiers du code (rapport-p1.js…) sont restés
// pour ne pas casser l'historique : ils ne sont jamais vus par le lecteur.
//
// CE RAPPORT NE PARLE PAS LE LANGAGE DE L'APPLI. Demande du 21/10/2026 : il doit
// respecter la présentation transmise, pas s'adapter à l'outil qui fait ressortir
// des niveaux d'alerte : ni niveau coloré ni score. Depuis le 23/10/2026, à la
// demande de YORO, il porte la cotation de chaque fait et l'indice de confiance
// de chaque pays, et ses faits les plus graves sont RÉDIGÉS avec la photo de la
// source (redaction-p1.js, photos-p1.js) au lieu d'être une liste de titres.
//
// Le module ne touche ni au réseau ni à la page : il reçoit des données et
// renvoie un classeur pptxgenjs, ce qui le rend testable sans navigateur.
const fs = require('node:fs');
const path = require('node:path');
const { nettoyerTitre } = require('./faits-p1');
const redaction = require('./redaction-p1');
const reglePresse = require('../../web/js/regle-presse.js');
const chiffresCles = require('../../web/js/chiffres-cles.js');
const reperes = require('../../web/js/reperes-surete.js');

const ASSETS = path.join(__dirname, '..', 'assets', 'presentation-1');

// Les mêmes générateurs servent dans le navigateur depuis le 25/11/2026 (une
// Présentation 1 composée à la demande, web/js/presentation-1.js) : là, une
// image ne se lit pas sur le disque. `ressources` reçoit alors, par nom de
// fichier, ses octets ({ nom: Uint8Array }) ; dans le job il reste vide et les
// images sont lues dans scripts/assets/presentation-1.
const ressources = {};
function utiliserRessources(map) { Object.assign(ressources, map || {}); }
// Octets → base64, pour un Buffer (Node) comme pour un Uint8Array (navigateur).
function enBase64(data) {
  if (!data) return '';
  if (typeof Buffer !== 'undefined' && Buffer.isBuffer && Buffer.isBuffer(data)) return data.toString('base64');
  if (typeof data === 'string') return data;
  let t = '';
  const u = data instanceof Uint8Array ? data : new Uint8Array(data);
  for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
  return btoa(t);
}
const TYPE_IMAGE = (nom) => (/\.png$/i.test(nom) ? 'image/png' : 'image/jpeg');
/** Une image du modèle pour pptxgenjs : { path } dans le job, { data } ailleurs. */
function imageModele(nom) {
  return ressources[nom] ? { data: TYPE_IMAGE(nom) + ';base64,' + enBase64(ressources[nom]) } : { path: path.join(ASSETS, nom) };
}
/** Le logo de l'émetteur pour pptxgenjs : { path } ou, composé dans l'appli, { data }. */
function imageLogo(em) {
  return em.logoData ? { data: TYPE_IMAGE(em.logoType === 'png' ? 'x.png' : 'x.jpg') + ';base64,' + enBase64(em.logoData) } : { path: em.logo };
}

// L'émetteur du rapport : identité d'envoi et logo de l'organisation
// (demande de YORO du 27/10/2026, après le retrait du nom du groupe). Le job
// n'a pas accès aux réglages d'un navigateur (Paramètres > Personnalisation de
// marque vit dans le localStorage de l'utilisateur) : l'émetteur est donc un
// fichier du dépôt, scripts/config/rapport-mensuel.json, et son logo un
// fichier à côté. Sans fichier, ou avec un logo illisible, le rapport est
// signé SentiqS sans logo : jamais un rapport bloqué faute de logo.
const CONFIG_EMETTEUR = path.join(__dirname, '..', 'config', 'rapport-mensuel.json');
// Sans émetteur précisé, le pied ne porte que le nom (18/12/2026, rapports
// impersonnels) : plus de devise « veille de sûreté sur l'Afrique » imposée.
const EMETTEUR_DEFAUT = { identite: 'SentiqS', signature: '', logo: null, logoRatio: null };

// Largeur / hauteur d'un PNG ou d'un JPEG, lue dans l'en-tête : le logo est
// posé sans être déformé, quelle que soit sa forme.
function ratioImage(buf) {
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) return buf.readUInt32BE(16) / buf.readUInt32BE(20);
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const m = buf[i + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return buf.readUInt16BE(i + 7) / buf.readUInt16BE(i + 5);
      i += 2 + buf.readUInt16BE(i + 2);
    }
  }
  return null;
}

function lireEmetteur(chemin) {
  const fichier = chemin || CONFIG_EMETTEUR;
  let c = {};
  try { c = JSON.parse(fs.readFileSync(fichier, 'utf8')) || {}; } catch (e) { c = {}; }
  const texte = (v, d) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 80) : d);
  const em = {
    identite: texte(c.identite, EMETTEUR_DEFAUT.identite),
    signature: typeof c.signature === 'string' ? c.signature.trim().slice(0, 80) : EMETTEUR_DEFAUT.signature,
    logo: null, logoRatio: null,
  };
  if (typeof c.logo === 'string' && /\.(png|jpe?g)$/i.test(c.logo)) {
    const p = path.resolve(path.dirname(fichier), c.logo);
    try {
      const r = ratioImage(fs.readFileSync(p));
      if (r && r > 0.1 && r < 10) { em.logo = p; em.logoRatio = r; }
    } catch (e) { /* logo absent : rapport sans logo */ }
  }
  return em;
}

// L'identité d'envoi se précise À CHAQUE génération demandée (consigne de
// YORO du 14/11/2026 : « si aucune précision, le rapport sort sous le nom de
// SentiqS par défaut. Toujours demander la précision de l'identité d'envoi »).
// Le lancement manuel du workflow (collecte-planifiee.yml) porte trois champs,
// identite_envoi, signature_envoi, logo_envoi. Ce qu'on y saisit est retenu
// POUR LE MOIS dans web/rapports/mensuel/emetteur-AAAA-MM.json : le rapport du
// mois est réécrit chaque jour par le job, et sans cette trace la réécriture du
// lendemain le ramènerait sous le nom par défaut. Rien de saisi : le fichier de
// configuration, à défaut SentiqS.
const cheminEmetteurMois = (racine, mois) => path.join(racine, 'emetteur-' + mois + '.json');

/** Retient l'émetteur saisi pour un mois ; ne fait rien sans identité. */
function fixerEmetteurMois(racine, mois, saisie) {
  const t = (v) => (typeof v === 'string' ? v.trim().slice(0, 80) : '');
  const identite = t(saisie && saisie.identite);
  if (!identite) return null;
  const e = { identite, signature: t(saisie.signature), logo: t(saisie.logo), saisiLe: new Date().toISOString() };
  fs.mkdirSync(racine, { recursive: true });
  fs.writeFileSync(cheminEmetteurMois(racine, mois), JSON.stringify(e, null, 2) + '\n');
  return e;
}

/**
 * L'émetteur d'un mois : celui saisi pour ce mois s'il existe, sinon le
 * fichier de configuration, sinon SentiqS. `precise` dit si une identité a été
 * donnée pour ce mois (le journal du job le dit, pour qu'aucun rapport ne sorte
 * sous le nom par défaut sans que cela se voie).
 */
function emetteurDuMois(racine, mois, cheminConfig) {
  const base = lireEmetteur(cheminConfig);
  let m = null;
  try { m = JSON.parse(fs.readFileSync(cheminEmetteurMois(racine, mois), 'utf8')); } catch (e) { m = null; }
  if (!m || typeof m.identite !== 'string' || !m.identite.trim()) return Object.assign(base, { precise: false });
  const em = { identite: m.identite.trim().slice(0, 80), signature: typeof m.signature === 'string' ? m.signature.trim().slice(0, 80) : '', logo: null, logoRatio: null, precise: true };
  // Le logo est un fichier posé dans scripts/config (un champ de formulaire ne
  // transporte pas d'image) : on donne son nom, jamais un chemin hors du dossier.
  if (typeof m.logo === 'string' && /^[\w.-]+\.(png|jpe?g)$/i.test(m.logo)) {
    const p = path.join(path.dirname(cheminConfig || CONFIG_EMETTEUR), m.logo);
    try {
      const r = ratioImage(fs.readFileSync(p));
      if (r && r > 0.1 && r < 10) { em.logo = p; em.logoRatio = r; }
    } catch (e) { /* logo introuvable : rapport sans logo */ }
  }
  return em;
}

const piedTexte = (em) => em.identite + (em.signature ? ' — ' + em.signature : '');

// Le logo tient dans une boîte (pouces) sans être déformé.
function cadreLogo(ratio, wMax, hMax) {
  const w = Math.min(wMax, hMax * ratio);
  return { w, h: w / ratio };
}

const TITRE_COUVERTURE = ['RAPPORT MENSUEL', 'DE SÛRETÉ'];
// « Présentation 1 » : nom du modèle de présentation dans l'appli (YORO, 01/11/2026).
const NOM_MODELE = 'Présentation 1';
const TITRE_DOCUMENT = (jour) => NOM_MODELE + ' — Rapport mensuel de sûreté — ' + dateLongue(jour);

// Pays de la section « Dynamiques régionales », dans l'ordre de lecture du
// modèle (voisins du nord d'abord). Le Sénégal clôt, comme en 2024.
const PAYS_REGIONAUX = ['BF', 'ML', 'NE', 'GH', 'TG', 'BJ', 'GN', 'LR', 'SN'];

const VERT = '1F6B5E';       // titres et pastilles de section du modèle
const TEXTE = '1F2937';
const LEGERE = '6B7280';
const POLICE = 'Calibri';
// Le modèle de 2024 écrit ses titres dans une police étroite, soulignés, en
// vert et sans gras ; le corps reste en Calibri.
const POLICE_TITRE = 'Arial Narrow';

// Drapeaux simplifiés (bandes uniquement, sans étoile ni armoiries) pour le
// coin de page, comme le modèle qui affiche le drapeau du pays traité.
// `dir` : 'v' = bandes verticales, 'h' = horizontales ; 'bj' = le Bénin
// (bande verte à gauche, jaune et rouge à droite).
const DRAPEAUX = {
  CI: { dir: 'v', c: ['F77F00', 'FFFFFF', '009E60'] },
  BF: { dir: 'h', c: ['EF2B2D', '009E49'] },
  ML: { dir: 'v', c: ['14B53A', 'FCD116', 'CE1126'] },
  NE: { dir: 'h', c: ['E05206', 'FFFFFF', '0DB02B'] },
  GH: { dir: 'h', c: ['CE1126', 'FCD116', '006B3F'] },
  TG: { dir: 'h', c: ['006A4E', 'FFCE00', '006A4E', 'FFCE00', '006A4E'] },
  BJ: { dir: 'bj', c: ['008751', 'FCD116', 'E8112D'] },
  GN: { dir: 'v', c: ['CE1126', 'FCD116', '009460'] },
  LR: { dir: 'h', c: ['BF0A30', 'FFFFFF', 'BF0A30', 'FFFFFF', 'BF0A30'] },
  SN: { dir: 'v', c: ['00853F', 'FDEF42', 'E31B23'] },
};

// Rectangles (en proportion 0..1) d'un drapeau, partagés par le PowerPoint
// et le Word.
function rectsDrapeau(code) {
  const f = DRAPEAUX[code];
  if (!f) return [];
  if (f.dir === 'bj') return [[0, 0, 0.4, 1, f.c[0]], [0.4, 0, 0.6, 0.5, f.c[1]], [0.4, 0.5, 0.6, 0.5, f.c[2]]];
  const n = f.c.length;
  return f.c.map((c, i) => (f.dir === 'v' ? [i / n, 0, 1 / n, 1, c] : [0, i / n, 1, 1 / n, c]));
}

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet',
  'août', 'septembre', 'octobre', 'novembre', 'décembre'];

function dateLongue(jour) {
  const [a, m, j] = String(jour).split('-').map(Number);
  return j + ' ' + MOIS[m - 1] + ' ' + a;
}
// « Période du 1er au 23 octobre 2026 » : l'intervalle couvert, dit sur la
// couverture, parce que le rapport du mois en cours est réécrit chaque jour.
// `debut` (rapport composé dans l'appli sur 7 ou 14 jours, 25/11/2026) : la
// période réelle, jamais « du 1er » quand le rapport ne la couvre pas.
function libellePeriode(fin, debut) {
  const [a, m, j] = String(fin).split('-').map(Number);
  const jj = (x) => (x === 1 ? '1er' : String(x));
  if (debut && debut === fin) return 'Journée du ' + jj(j) + ' ' + MOIS[m - 1] + ' ' + a;
  if (debut && debut !== fin.slice(0, 7) + '-01') {
    const [a0, m0, j0] = String(debut).split('-').map(Number);
    const tete = jj(j0) + (m0 !== m || a0 !== a ? ' ' + MOIS[m0 - 1] + (a0 !== a ? ' ' + a0 : '') : '');
    return 'Période du ' + tete + ' au ' + jj(j) + ' ' + MOIS[m - 1] + ' ' + a;
  }
  return 'Période du 1er au ' + jj(j) + ' ' + MOIS[m - 1] + ' ' + a;
}
function dateCourte(jour) {
  const [a, m, j] = String(jour).split('-');
  return j + '/' + m + '/' + a.slice(2);
}

// Rangement des faits dans les rubriques du modèle. Le modèle a Politique,
// Social, Sécurité, Divers ; le flux de SentiqS ne connaît que quatre
// catégories, la rubrique Social n'existe donc pas à part : elle est lue
// dans « humanitaire ».
const RUBRIQUES = [
  { cle: 'politique', num: 'I', titre: 'POLITIQUE', cats: ['politique'] },
  { cle: 'humanitaire', num: 'II', titre: 'SOCIAL', cats: ['humanitaire'] },
  { cle: 'securite', num: 'III', titre: 'SÉCURITÉ', cats: ['securite'] },
  { cle: 'divers', num: 'IV', titre: 'DIVERS', cats: ['economique', 'economie', 'divers', null] },
];
// Deux fiches d'actu (texte + photo) par page depuis le 14/11/2026 (cinq
// titres auparavant).
const FAITS_PAR_PAGE = 2;
// Un mois de collecte donne des dizaines de faits par rubrique ; le groupe en
// lit dix, les plus graves d'abord (l'ordre vient de faits-p1.js).
const MAX_FAITS_RUBRIQUE = 10;

// LA RUBRIQUE SUIT LE FAIT, PAS SEULEMENT LA CATÉGORIE (21/12/2026). Captures
// de YORO sur la Présentation 1 de novembre : « À Abengourou, deux marchés
// touchés par des incendies », « Lutte contre l'orpaillage illégal : un
// détachement de la BSSI », « Mariages précoces et forcés : l'ONU alerte »
// étaient rangés sous « I - POLITIQUE » parce que le titre citait un maire,
// un ministère ou l'ONU. La famille d'événement reconnue dans le titre
// (js/reperes-surete.js, la même que l'analyse sous chaque fait) décide
// quand elle est claire ; la catégorie du flux ne sert qu'à défaut.
const FAMILLES_SECURITE = ['attaque', 'enlevement', 'coup', 'criminalite', 'trafic', 'homicide', 'accident', 'drame', 'animal'];
const FAMILLES_SOCIAL = ['manifestation', 'naturel', 'frontiere', 'societe'];
const OPERATION_SECURITE_RE = /\b(orpaillage illegal|orpailleurs? clandestins?|bssi|gendarmerie|police nationale|policiers?|forces de defense|fds|forces de l.ordre|militaires?|armee|patrouilles?|securisation|operation de securite|demantel\w*|saisie|interpell\w*)\b/;
function rubriqueDe(fait) {
  const cat = fait.cat || null;
  let fam = null;
  try { fam = redaction.enjeuxSurete({ titre: fait.titre, titreFr: fait.titreFr, cat }, { sansFamillesDu22: true }).cle; } catch (e) { fam = null; }
  if (FAMILLES_SECURITE.includes(fam)) return 'securite';
  // Une manifestation politique (« contre un 4e mandat ») reste en Politique.
  if (fam === 'manifestation' && cat === 'politique') return 'politique';
  if (FAMILLES_SOCIAL.includes(fam)) return 'humanitaire';
  if (fam === 'politique') return 'politique';
  if (fam === 'contexte' && OPERATION_SECURITE_RE.test(String([fait.titreFr, fait.titre].filter(Boolean).join(' ')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase())) return 'securite';
  return (RUBRIQUES.find((r) => r.cats.includes(cat)) || RUBRIQUES[3]).cle;
}

function faitsRubrique(ci, rub, max) {
  return (ci.faits || []).filter((f) => rubriqueDe(f) === rub.cle).slice(0, max || MAX_FAITS_RUBRIQUE);
}

function paginer(liste, n) {
  const pages = [];
  for (let i = 0; i < liste.length; i += n) pages.push(liste.slice(i, i + n));
  return pages;
}


function pied(s, ctx, numero) {
  const em = ctx.emetteur;
  if (em.logo) {
    const { w, h } = cadreLogo(em.logoRatio, 1.6, 0.6);
    s.addImage(Object.assign(imageLogo(em), { altText: 'Logo', x: 0.45, y: 6.6 + (0.6 - h) / 2, w, h }));
  }
  s.addText(piedTexte(em), { x: 3.4, y: 6.8, w: 6.0, h: 0.36, fontFace: POLICE, fontSize: 12, fit: 'shrink', color: TEXTE, align: 'center', valign: 'middle', line: { color: VERT, width: 0.75 } });
  s.addText('|  ' + dateCourte(ctx.jour) + '   |   ' + numero, { x: 10.3, y: 6.9, w: 2.7, h: 0.3, fontFace: POLICE, fontSize: 10, color: TEXTE, align: 'right' });
}

function taillePastille(num) {
  const n = String(num).length;
  return n <= 2 ? 24 : n === 3 ? 20 : 16;
}

function titrePage(s, num, titre, pays) {
  const souligne = /^- /.test(titre);
  // « VIII » à 24 pt ne tenait pas dans la pastille et passait sur deux lignes
  // (« VII » puis « I », rapport du 23/10/2026, page Liberia).
  s.addText(num, { x: 0.5, y: 0.3, w: 0.7, h: 0.6, fontFace: POLICE_TITRE, fontSize: taillePastille(num), fit: 'shrink', color: 'FFFFFF', fill: { color: VERT }, align: 'center', valign: 'middle' });
  s.addText(titre, { x: 1.35, y: 0.3, w: 9.8, h: 0.6, fontFace: POLICE_TITRE, fontSize: 28, underline: souligne, color: VERT, valign: 'middle' });
  if (pays && DRAPEAUX[pays]) {
    // Drapeau en coin de page, comme dans le modèle.
    rectsDrapeau(pays).forEach(([x, y, w, h, c]) => s.addShape('rect', { x: 11.9 + x * 0.99, y: 0.3 + y * 0.62, w: w * 0.99, h: h * 0.62, fill: { color: c }, line: { color: c, width: 0 } }));
    s.addShape('rect', { x: 11.9, y: 0.3, w: 0.99, h: 0.62, fill: { type: 'none' }, line: { color: TEXTE, width: 0.5 } });
  }
  s.addShape('line', { x: 0.5, y: 1.05, w: 12.35, h: 0, line: { color: 'A3A3A3', width: 0.5 } });
}


// Couverture sur fond blanc (YORO, 19/12/2026 : « réaliser le rapport sur un
// fond blanc modifiable ») : plus de photo pleine page ni de texte ombré,
// seulement des zones de texte que l'abonné peut retoucher.
function pageCouverture(pptx, ctx) {
  const s = pptx.addSlide();
  s.background = { color: 'FFFFFF' };
  let x = 0.8;
  if (ctx.emetteur.logo) {
    const { w, h } = cadreLogo(ctx.emetteur.logoRatio, 1.8, 1.1);
    s.addImage(Object.assign(imageLogo(ctx.emetteur), { altText: 'Logo', x: 0.8, y: 1.6 + (1.1 - h) / 2, w, h }));
    x = 0.8 + w + 0.4;
  }
  s.addText(ctx.emetteur.identite, { x, y: 1.55, w: 12.5 - x, h: 0.45, fontFace: POLICE, fontSize: 16, bold: true, color: LEGERE });
  s.addText(TITRE_COUVERTURE.join(' '), { x, y: 2.0, w: 12.5 - x, h: 1.0, fontFace: POLICE_TITRE, fontSize: 44, color: VERT, fit: 'shrink' });
  s.addShape('line', { x, y: 3.1, w: 12.5 - x, h: 0, line: { color: VERT, width: 2 } });
  if (ctx.libelle) s.addText(ctx.libelle, { x, y: 3.25, w: 12.5 - x, h: 0.5, fontFace: POLICE, fontSize: 20, bold: true, color: TEXTE, fit: 'shrink' });
  // « Période du 1er au 22 décembre 2026 · 22 décembre 2026 » se lisait comme une
  // période mal fermée (22/12/2026) : la seconde date est celle de l'édition.
  s.addText(libellePeriode(ctx.jour, ctx.debut) + '  ·  Édité le ' + dateLongue(ctx.jour), { x, y: ctx.libelle ? 3.8 : 3.3, w: 12.5 - x, h: 0.4, fontFace: POLICE, fontSize: 14, color: LEGERE });
  pied(s, ctx, ctx.numero());
}

// Constantes de gabarit du modèle.
const ROMAIN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const MAX_FAITS_PAYS = 10;

function dateFait(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  return d.getUTCDate() + ' ' + MOIS[d.getUTCMonth()] + ' ' + d.getUTCFullYear() + ', ' + d.getUTCHours() + ' h UTC';
}

function lienSur(f) {
  return typeof f.url === 'string' && /^https?:\/\//.test(f.url) ? f.url : null;
}

// pptxgenjs écrit l'adresse d'un lien telle quelle dans le fichier de
// relations (.rels), sans échapper « & ». Rapport de novembre, 14/11/2026 :
// une seule adresse à paramètres de suivi (« ?utm_source=rss&utm_medium=… »,
// Guinéematin) rendait slide33.xml.rels illisible, et PowerPoint refusait
// d'ouvrir le fichier ou demandait à le réparer. Toute adresse passe donc par
// ici avant d'atteindre un `hyperlink`.
function urlPptx(u) {
  if (typeof u !== 'string' || !/^https?:\/\//i.test(u)) return null;
  return u.replace(/&/g, '&amp;').replace(/</g, '%3C').replace(/>/g, '%3E').replace(/"/g, '%22').replace(/'/g, '%27');
}
const lienPptx = (u) => { const x = urlPptx(u); return x ? { url: x } : undefined; };

// « Fin octobre » / « Mi-octobre » / « Début octobre » : le modèle date ses
// pages par période, pas par jour.
function periode(jour) {
  const [, m, j] = String(jour).split('-').map(Number);
  const mois = MOIS[m - 1];
  return (j > 20 ? 'Fin ' : j > 10 ? 'Mi-' : 'Début ') + mois;
}

// Le titre traduit en français quand la source écrit dans une autre langue
// (une seule langue par document) ; à défaut, la langue d'origine est dite.
const LANGUE_ORIGINE = { en: 'EN', pt: 'PT', ar: 'AR' };
function titreDeFait(f) {
  const titre = redaction.sansMarqueMedia(nettoyerTitre(f.titreFr || f.titre)).toUpperCase();
  const marque = !f.titreFr && LANGUE_ORIGINE[f.langue] ? '(' + LANGUE_ORIGINE[f.langue] + ') ' : '';
  return marque + titre;
}

// Ce que le modèle écrit sous chaque titre ❑ : la source et la date. Rien
// d'autre — ni niveau, ni cotation, ni score : ce sont des notions de l'appli.
// Cotation client et indice de confiance : ajoutés au rapport à la demande de
// YORO le 23/10/2026 (« oui, go »), revenant sur le choix du 21/10 de s'en
// tenir au modèle de 2024. Mêmes règles que le bulletin : Confirmé = recoupé
// par une seconde source ; Probable = source unique capable d'alerter ; Non
// confirmé = le reste. La confiance qualifie le niveau du pays, pas un fait.
// L'indice de confiance a été RETIRÉ du rapport le 14/11/2026 (YORO : « les
// conf sont incompréhensibles, à supprimer »). `ligneConfiance` reste exportée
// pour qui voudrait la réafficher ; aucune page ne l'appelle plus.
// Espaces insécables : « Cotation : Non confirmé » ne se coupe jamais en fin
// de ligne (relecture du rapport de novembre, 14/11/2026 : « Cotation : » seul,
// « Probable » à la ligne suivante, sur une page sur trois).
const COTATION = { confirme: 'Confirmé', probable: 'Probable', non_confirme: 'Non\u00a0confirmé' };
const COTATION_LIB = 'Cotation\u00a0:\u00a0';
function ligneConfiance(d) {
  const c = d && d.confiance;
  if (!c || !c.libelle) return null;
  return 'Indice de confiance : ' + c.libelle + (c.motif ? ' (' + c.motif + ')' : '');
}

function faitTexte(f) {
  // Un fait repris par plusieurs médias est un seul fait, recoupé : ses
  // sources sont listées sur la même ligne (faits-p1.js, regrouper).
  const sources = (f.sources && f.sources.length ? f.sources : [f.source]).filter(Boolean);
  const quand = dateFait(f.publieMs);
  // Option « sans source » : la ligne du fait garde la date et la cotation.
  if (redaction.rendu().sansSource) {
    return { titre: titreDeFait(f), source: quand || '', etiquette: 'Publié : ', quand: '', url: null, cotation: COTATION[f.cotation] || null };
  }
  const source = sources.length ? sources.join(' · ') : 'Source non précisée';
  const etiquette = sources.length > 1 ? 'Sources : ' : 'Source : ';
  return { titre: titreDeFait(f), source, etiquette, quand, url: lienSur(f), cotation: COTATION[f.cotation] || null };
}

// Chaque actu du rapport est une FICHE : son titre, l'extrait cité de sa
// source, la ligne des sources (lien, date, cotation) et la photo de la source
// quand elle en publie une. Demande de YORO du 14/11/2026 : « toutes les actu
// doivent être présentées avec texte et image si disponible » — la liste de
// titres du modèle de 2024 (❑ titre, ▪ source) ne lui convenait plus. Sans
// photo, le texte prend la largeur : jamais d'image de remplacement. Deux
// fiches par page, pour que le texte reste lisible projeté en réunion.
// L'extrait passe de 360 à 300 caractères le 24/11/2026 pour laisser la place à
// l'analyse qui suit chaque actu (redaction.analyserFait) sans descendre le
// corps sous une taille lisible en projection.
// 650 depuis le 25/11/2026 (YORO : « donner plus de texte dans l'actu ») :
// le début de l'article quand le job l'a lu, sinon le chapô du flux. Une fiche
// trop longue pour une demi-page en prend une entière (paginerFiches).
// Ramené à la règle presse le 18/12/2026 (web/js/regle-presse.js) : un très
// court extrait du chapô publié dans le flux, jamais le début de l'article.
const FICHE_EXTRAIT_MAX = reglePresse.EXTRAIT_PRESSE_MAX;
// Second média d'un fait recoupé : même plafond.
const FICHE_EXTRAIT2_MAX = reglePresse.EXTRAIT_PRESSE_MAX;
function ficheTexte(f, faitsPays) {
  const r = redaction.rediger(f, '');
  const t = faitTexte(f);
  const marque = !f.titreFr && LANGUE_ORIGINE[f.langue] ? '(' + LANGUE_ORIGINE[f.langue] + ') ' : '';
  const e = r.extraits[0] || null;
  // Un extrait que le job n'a pas encore pu traduire garde sa langue, et le
  // dit, comme le titre : une seule langue par document, sinon on l'annonce.
  // Depuis le 19/11/2026, rediger() ne cite que des chapôs en français : plus
  // de marque de langue sur l'extrait.
  const marqueExtrait = '';
  const coupe = (t, max) => reglePresse.extraitPresse(t, max);
  const extrait = e ? { source: e.source, langue: marqueExtrait, texte: coupe(e.texte, FICHE_EXTRAIT_MAX) } : null;
  const e2 = r.extraits[1] || null;
  return {
    titre: marque + r.titre,
    extrait,
    extrait2: e2 ? { source: e2.source, texte: coupe(e2.texte, FICHE_EXTRAIT2_MAX) } : null,
    sansExtrait: extrait ? null : (redaction.rendu().sansSource ? r.contexte : 'La source n\'en publie que le titre dans son flux : le détail est dans l\'article.'),
    liens: r.liens.slice(0, 4),
    sources: r.sources,
    t,
    video: r.video,
    analyse: redaction.analyserFait(f, faitsPays),
  };
}
// L'analyse d'une fiche tient en un paragraphe : la lecture, les implications,
// les points à surveiller.
function texteAnalyse(a) {
  return [a.lecture, a.implications, a.surveiller].filter(Boolean).join(' ');
}

// Taille de corps qui fait tenir une fiche dans sa hauteur (pouces).
function tailleFiche(blocs, largeur, hauteur) {
  return [15, 14, 13, 12, 11, 10.5, 10].find((pt) => {
    // 0,55 em par caractère : l'italique et les capitales de la police sont
    // plus larges que la moyenne, et une estimation à 0,5 laissait le lien
    // « Voir la vidéo » chevaucher le pied de page (rapport de novembre, p. 73).
    const parLigne = Math.floor(largeur * 72 / (pt * 0.55));
    const lignes = blocs.reduce((n, b) => n + Math.ceil((b.length || 1) / parLigne), 0);
    return lignes * pt * 1.3 / 72 + 0.2 <= hauteur;
  }) || 9.5;
}

// Ce qu'une fiche écrit, dans l'ordre, et sa largeur de texte : partagé par
// le dessin (ficheSlide) et la mise en page (paginerFiches), pour que la
// taille calculée soit celle qui sera dessinée.
const LARGE_PHOTO_FICHE = 3.85;
// Option « sans source » : pas de photo, son crédit nommerait le média.
function photoDe(f) {
  return f && f.photo && f.photo.data && !redaction.rendu().sansSource ? f.photo : null;
}
function largeurFiche(f) {
  return photoDe(f) ? 12.15 - LARGE_PHOTO_FICHE - 0.25 : 12.15;
}
function blocsFiche(c) {
  const ligneSources = c.t.etiquette + c.sources.join(' · ') + (c.t.quand ? ' — ' + c.t.quand : '') + (c.t.cotation ? ' · Cotation : ' + c.t.cotation : '');
  const extraitTxt = c.extrait ? c.extrait.source + ' : « ' + c.extrait.texte + ' »' : c.sansExtrait;
  // Le titre est écrit 2 pt plus grand que le corps : compté en conséquence.
  return [c.titre + ' '.repeat(Math.ceil(c.titre.length / 5)), extraitTxt]
    .concat(c.extrait2 ? [c.extrait2.source + ' : « ' + c.extrait2.texte + ' »'] : [])
    .concat([texteAnalyse(c.analyse), ligneSources], c.video ? ['Voir la vidéo de la source'] : []);
}
// Hauteur utile d'une page de fiches (pouces) et écart entre deux fiches.
const FICHES_Y0 = 1.3;
const FICHES_ECART = 0.25;
const hauteurFiche = (n) => (6.5 - FICHES_Y0 - FICHES_ECART * (n - 1)) / n;
// Plus petit corps accepté pour mettre deux fiches sur une page : en dessous,
// une fiche prend la page entière plutôt que d'être illisible projetée.
const CORPS_MIN_DEUX_FICHES = 10;
const FICHES_MAX_PAGE = 3;
// Trois fiches : 10,5 pt au moins (YORO, 19/12/2026, pages réduites au plus
// juste). Le seuil de deux fiches reste à 11 pt.
const CORPS_MIN_TROIS_FICHES = 9.5;
/**
 * Les fiches d'une rubrique ou d'un pays, rangées par page : deux par page
 * quand chacune tient en demi-page à CORPS_MIN_DEUX_FICHES pt au moins, sinon
 * une. Avant le 25/11/2026 toujours deux (FAITS_PAR_PAGE) : le texte plus long
 * demandé par YORO serait descendu à 9 pt.
 */
function paginerFiches(liste, faitsPays) {
  const tient = (f, n) => tailleFiche(blocsFiche(ficheTexte(f, faitsPays)), largeurFiche(f), hauteurFiche(n)) >= (n >= 3 ? CORPS_MIN_TROIS_FICHES : CORPS_MIN_DEUX_FICHES);
  const pages = [];
  let i = 0;
  // YORO, 19/12/2026 : « réduire au max le nombre de pages ». Trois fiches
  // par page quand les trois restent lisibles au même corps minimal, sinon
  // deux, sinon une.
  while (i < liste.length) {
    const n = [FICHES_MAX_PAGE, FAITS_PAR_PAGE].find((k) => i + k <= liste.length && liste.slice(i, i + k).every((f) => tient(f, k))) || 1;
    pages.push(liste.slice(i, i + n));
    i += n;
  }
  return pages;
}

// L'analyse suit la citation sans libellé (YORO, 25/11/2026 : « fait l'analyse
// en dessous de l'actu sans indiquer analyse ») : un paragraphe en romain,
// après l'extrait en italique et entre guillemets. La citation et ce qui la
// commente restent distincts à l'œil ; la note de l'intercalaire dit ce
// qu'est ce paragraphe.
function ficheSlide(s, f, x0, y, hauteur, faitsPays) {
  const c = ficheTexte(f, faitsPays);
  const photo = photoDe(f);
  const LARGE_PHOTO = LARGE_PHOTO_FICHE;
  const largeur = largeurFiche(f);
  const taille = tailleFiche(blocsFiche(c), largeur, hauteur);
  const corps = [{ text: c.titre, options: { bold: true, color: VERT, fontSize: taille + 2, breakLine: true } }];
  if (c.extrait) {
    corps.push({ text: c.extrait.source + ' : ' + c.extrait.langue, options: { bold: true, paraSpaceBefore: 4 } },
      { text: '« ' + c.extrait.texte + ' »', options: { italic: true, breakLine: true } });
  } else corps.push({ text: c.sansExtrait, options: { italic: true, color: LEGERE, breakLine: true, paraSpaceBefore: 4 } });
  if (c.extrait2) {
    corps.push({ text: c.extrait2.source + ' : ', options: { bold: true, paraSpaceBefore: 2 } },
      { text: '« ' + c.extrait2.texte + ' »', options: { italic: true, breakLine: true } });
  }
  corps.push({ text: texteAnalyse(c.analyse), options: { breakLine: true, paraSpaceBefore: 6 } });
  corps.push({ text: c.t.etiquette, options: { bold: true, fontSize: taille - 1, paraSpaceBefore: 4 } });
  if (c.liens.length) {
    c.liens.forEach((l, i) => corps.push({ text: (i ? ' · ' : '') + (l.source || 'article'), options: { color: VERT, fontSize: taille - 1, hyperlink: lienPptx(l.url) } }));
    const restants = c.sources.filter((x) => !c.liens.some((l) => l.source === x));
    if (restants.length) corps.push({ text: ' · ' + restants.join(' · '), options: { fontSize: taille - 1 } });
  } else corps.push({ text: c.t.source, options: { fontSize: taille - 1 } });
  corps.push({ text: (c.t.quand ? ' — ' + c.t.quand : '') + (c.t.cotation ? '   ·   ' + COTATION_LIB + c.t.cotation : ''), options: { fontSize: taille - 1, bold: !!c.t.cotation, breakLine: !!c.video } });
  if (c.video) corps.push({ text: 'Voir la vidéo de la source', options: { color: VERT, fontSize: taille - 1, hyperlink: lienPptx(c.video) } });
  s.addText(corps, { x: x0, y, w: largeur, h: hauteur, fontFace: POLICE, fontSize: taille, color: TEXTE, valign: 'top', paraSpaceAfter: 2, margin: 0 });
  if (photo) {
    const xp = x0 + 12.15 - LARGE_PHOTO;
    const b = boiteImage(photo, xp, y, LARGE_PHOTO, hauteur - 0.3);
    s.addImage({ data: 'image/' + (photo.type === 'png' ? 'png' : 'jpeg') + ';base64,' + enBase64(photo.data), altText: 'Photo : ' + (photo.credit || 'source'), x: b.x, y: b.y, w: b.w, h: b.h, hyperlink: lienPptx(photo.lien) });
    s.addText([{ text: 'Photo : © ' + (photo.credit || 'source'), options: photo.lien ? { hyperlink: lienPptx(photo.lien), color: VERT } : {} }],
      { x: xp, y: b.y + b.h + 0.02, w: LARGE_PHOTO, h: 0.24, fontFace: POLICE, fontSize: 9, color: LEGERE, align: 'right', margin: 0 });
  }
}

function pageFaits(pptx, ctx, titreNum, titre, faits, pays, vide, confiance, faitsPays) {
  const s = pptx.addSlide();
  titrePage(s, titreNum, titre, pays);
  if (confiance) s.addText(confiance, { x: 0.7, y: 1.1, w: 12.0, h: 0.32, fontFace: POLICE, fontSize: 11, italic: true, color: LEGERE });
  const y0 = confiance ? 1.5 : FICHES_Y0;
  if (!faits.length) {
    s.addText(vide || 'Aucun fait marquant relevé sur la période.', { x: 0.7, y: y0, w: 12.0, h: 0.5, fontFace: POLICE, fontSize: 13, italic: true, color: LEGERE });
  } else {
    const ecart = FICHES_ECART;
    // Une fiche seule sur sa page (paginerFiches) en prend toute la hauteur.
    const h = (6.5 - y0 - ecart * (faits.length - 1)) / faits.length;
    faits.forEach((f, i) => {
      const y = y0 + i * (h + ecart);
      if (i) s.addShape('line', { x: 0.7, y: y - ecart / 2, w: 12.15, h: 0, line: { color: 'D1D5DB', width: 0.75 } });
      ficheSlide(s, f, 0.7, y, h, faitsPays);
    });
  }
  pied(s, ctx, ctx.numero());
}

// Un fait marquant rédigé, une page (demande du 23/10/2026) : le titre en
// phrase, puis Contexte, Ce que rapportent les sources (chapôs cités), Enjeux
// sûreté, et la ligne des sources avec la cotation. La photo de la source à
// droite, avec son crédit et le lien vers l'article ; sans photo, le texte
// prend toute la largeur — jamais d'image de remplacement.
function boiteImage(photo, x, y, wMax, hMax) {
  const r = photo.w / photo.h;
  let w = wMax, h = wMax / r;
  if (h > hMax) { h = hMax; w = hMax * r; }
  return { x: x + (wMax - w) / 2, y, w, h };
}

function pageMarquant(pptx, ctx, titreNum, titre, f, pays, nomPays, confiance, faitsPays) {
  const s = pptx.addSlide();
  titrePage(s, titreNum, titre, pays);
  let y = 1.12;
  if (confiance) { s.addText(confiance, { x: 0.7, y, w: 12.0, h: 0.3, fontFace: POLICE, fontSize: 11, italic: true, color: LEGERE }); y += 0.3; }
  const r = redaction.rediger(f, nomPays);
  const a = redaction.analyserFait(f, faitsPays);
  const photo = photoDe(f);
  const largeurTexte = photo ? 7.45 : 12.0;
  // Un titre de trois lignes chevauchait « Contexte » dans une boîte de 0,75 po
  // (rapport de novembre, Liberia, p. 65) : la boîte suit le nombre de lignes,
  // et le corps descend à 18 pt au-delà de deux lignes.
  const tailleTitre = r.titre.length > 2 * Math.floor(12.0 * 72 / (22 * 0.55)) ? 18 : 22;
  const lignesTitre = Math.ceil(r.titre.length / Math.floor(12.0 * 72 / (tailleTitre * 0.55)));
  const hTitre = lignesTitre * tailleTitre * 1.2 / 72 + 0.1;
  s.addText([{ text: r.titre, options: { bold: true, color: VERT, fontSize: tailleTitre, fontFace: POLICE_TITRE } }],
    { x: 0.7, y, w: 12.0, h: hTitre, valign: 'top', margin: 0 });
  y += hTitre + 0.08;
  const t = faitTexte(f);
  const hauteur = 6.45 - y;
  // Le plus grand corps qui tient dans la page (14 pt, puis 13, 12, 11) :
  // le texte est lu en réunion, projeté, et ne doit jamais déborder sur le pied.
  const blocs = [r.contexte, ...r.extraits.map((e) => e.source + ' : « ' + e.texte + ' »'), r.sansExtrait || '', a.lecture, r.enjeux, a.surveiller, t.etiquette + r.sources.join(' · ') + ' — ' + t.quand + ' · Cotation : ' + (t.cotation || '')].filter(Boolean);
  const taille = [14, 13, 12, 11].find((pt) => {
    const parLigne = Math.floor(largeurTexte * 72 / (pt * 0.5));
    const lignes = blocs.reduce((n, b) => n + Math.ceil(b.length / parLigne), 0) + 3;
    return lignes * pt * 1.25 / 72 + 4 * 0.12 <= hauteur;
  }) || 10.5;
  // Le texte coule sous le titre, sans intertitre (YORO, 25/11/2026 : « fait
  // l'analyse en dessous de l'actu sans indiquer analyse ») : le contexte, les
  // citations des médias en italique et entre guillemets, puis ce qui les
  // commente — la lecture du fait dans son mois, les implications, les points
  // à surveiller — en romain. Jusqu'au 24/11 : « Contexte », « Ce que
  // rapportent les sources », « Analyse sûreté », « Implications : ».
  const corps = [{ text: r.contexte, options: { breakLine: true, color: LEGERE } }];
  if (r.extraits.length) {
    r.extraits.forEach((e) => corps.push(
      { text: e.source + ' : ', options: { bold: true, paraSpaceBefore: 6 } },
      { text: '« ' + e.texte + ' »', options: { italic: true, breakLine: true } }));
  } else corps.push({ text: r.sansExtrait, options: { italic: true, color: LEGERE, breakLine: true, paraSpaceBefore: 6 } });
  corps.push({ text: [a.lecture, r.enjeux].filter(Boolean).join(' '), options: { breakLine: true, paraSpaceBefore: 8 } },
    { text: a.surveiller, options: { breakLine: true, paraSpaceBefore: 4 } });
  corps.push({ text: t.etiquette, options: { bold: true, paraSpaceBefore: 8 } });
  if (r.liens.length) {
    r.liens.slice(0, 4).forEach((l, i) => corps.push({ text: (i ? ' · ' : '') + (l.source || 'article'), options: { color: VERT, hyperlink: lienPptx(l.url) } }));
    const restants = r.sources.filter((x) => !r.liens.slice(0, 4).some((l) => l.source === x));
    if (restants.length) corps.push({ text: ' · ' + restants.join(' · '), options: {} });
  } else corps.push({ text: t.source, options: {} });
  corps.push({ text: (t.quand ? ' — ' + t.quand : '') + (t.cotation ? '   ·   ' + COTATION_LIB + t.cotation : ''), options: { bold: !!t.cotation, breakLine: true } });
  if (r.video) corps.push({ text: 'Voir la vidéo de la source', options: { color: VERT, hyperlink: lienPptx(r.video), breakLine: true } });
  s.addText(corps, { x: 0.7, y, w: largeurTexte, h: hauteur, fontFace: POLICE, fontSize: taille, color: TEXTE, valign: 'top', paraSpaceAfter: 3 });
  if (photo) {
    const b = boiteImage(photo, 8.35, y + 0.05, 4.5, 4.0);
    s.addImage({ data: 'image/' + (photo.type === 'png' ? 'png' : 'jpeg') + ';base64,' + enBase64(photo.data), altText: 'Photo : ' + (photo.credit || 'source'), x: b.x, y: b.y, w: b.w, h: b.h, hyperlink: lienPptx(photo.lien) });
    s.addText([{ text: 'Photo : © ' + (photo.credit || 'source'), options: photo.lien ? { hyperlink: lienPptx(photo.lien), color: VERT } : {} }],
      { x: 8.35, y: b.y + b.h + 0.04, w: 4.5, h: 0.28, fontFace: POLICE, fontSize: 9, color: LEGERE, align: 'right' });
  }
  pied(s, ctx, ctx.numero());
}


const LIGNES_SOMMAIRE = 24;
// Casse de phrase et titre entier (28/12/2026 : plus rien de coupé). Un titre
// long prend deux ou trois lignes : on met alors moins d'entrées, pour ne pas
// dépasser LIGNES_SOMMAIRE lignes par cadre (débordement de novembre).
function entreeSommaire(f) {
  const marque = !f.titreFr && LANGUE_ORIGINE[f.langue] ? '(' + LANGUE_ORIGINE[f.langue] + ') ' : '';
  const t = marque + redaction.phraseDe(f);
  return t;
}
/**
 * Les deux cadres de la table des matières, partagés par le PowerPoint et le
 * Word : [{ titre, lignes: [{ t, titre? , puce? }] }]. Le modèle : à gauche
 * les rubriques du pays principal, à droite un fait par pays du groupe. Un
 * rapport filtré sans pays principal répartit ses pays sur les deux cadres ;
 * un rapport sur un seul pays dit son périmètre à droite.
 */
function cadresSommaire(P) {
  const principal = P.principal;
  const lignesPays = (liste) => liste.flatMap((d) => [{ t: d.nom.toUpperCase(), titre: true }]
    .concat((d.faits || []).slice(0, 1).map((f) => ({ t: entreeSommaire(f), puce: true }))));
  const cadres = [];
  if (principal) {
    const d = principal.d;
    const gauche = [];
    const rubriquesPleines = RUBRIQUES.filter((r) => faitsRubrique(d, r, P.max).length).length || 1;
    const parRubrique = Math.max(2, Math.min(6, Math.floor((LIGNES_SOMMAIRE - 1.5 * rubriquesPleines) / rubriquesPleines)));
    for (const r of RUBRIQUES) {
      const faits = faitsRubrique(d, r, P.max);
      if (!faits.length) continue;
      gauche.push({ t: r.titre, titre: true });
      let lignes = 0;
      faits.slice(0, parRubrique).forEach((f, i) => {
        const t = entreeSommaire(f);
        lignes += Math.ceil(t.length / 68);
        if (!i || lignes <= parRubrique) gauche.push({ t, puce: true });
      });
    }
    cadres.push({ titre: principal.sommaire, lignes: gauche });
    if (P.groupe && P.groupe.pays.length) cadres.push({ titre: P.groupe.sommaire, lignes: lignesPays(P.groupe.pays) });
    else cadres.push({ titre: 'PÉRIMÈTRE DU RAPPORT', lignes: lignesPerimetre(P) });
  } else {
    const pays = (P.groupe && P.groupe.pays) || [];
    const moitie = Math.ceil(pays.length / 2);
    cadres.push({ titre: P.groupe ? P.groupe.sommaire : 'PAYS', lignes: lignesPays(pays.slice(0, moitie)) });
    cadres.push(pays.length > 1
      ? { titre: (P.groupe ? P.groupe.sommaire : 'PAYS') + ' (SUITE)', lignes: lignesPays(pays.slice(moitie)).concat(P.absents && P.absents.length ? [{ t: 'Sans fait retenu sur la période', titre: true }, { t: P.absents.join(', ') }] : []) }
      : { titre: 'PÉRIMÈTRE DU RAPPORT', lignes: lignesPerimetre(P) });
  }
  cadres.forEach((c) => { if (!c.lignes.length) c.lignes.push({ t: 'Aucun fait marquant relevé sur la période.', vide: true }); });
  return cadres;
}
function lignesPerimetre(P) {
  const l = (P.criteres || []).map((c) => ({ t: c, puce: true }));
  if (P.absents && P.absents.length) l.push({ t: 'Sans fait retenu sur la période', titre: true }, { t: P.absents.join(', ') });
  return l;
}
function pageSommaire(pptx, ctx, P) {
  const s = pptx.addSlide();
  titrePage(s, '0', '- TABLE DES MATIÈRES');
  const bloc = (x, titre, lignes) => {
    const h = ctx.noteSommaire ? 4.3 : 5.2;
    s.addShape('rect', { x, y: 1.25, w: 6.05, h, fill: { color: 'FFFFFF' }, line: { color: TEXTE, width: 0.75 } });
    s.addText(titre, { x, y: 1.3, w: 6.05, h: 0.4, fontFace: POLICE_TITRE, fontSize: 15, color: VERT, align: 'center' });
    s.addText(lignes, { x: x + 0.2, y: 1.8, w: 5.65, h: h - 0.65, fontFace: POLICE, fontSize: 10, color: TEXTE, valign: 'top', paraSpaceAfter: 2, fit: 'shrink' });
  };
  const runs = (lignes) => lignes.map((l) => (l.titre ? { text: l.t, options: { bold: true, color: VERT, breakLine: true, paraSpaceBefore: 6 } }
    : l.puce ? { text: l.t, options: { bullet: { code: '25C6' }, breakLine: true } }
      : { text: l.t, options: { italic: !!l.vide, breakLine: true } }));
  const [g, d] = cadresSommaire(P);
  bloc(0.5, g.titre, runs(g.lignes));
  bloc(6.8, d.titre, runs(d.lignes));
  if (ctx.noteSommaire) s.addText(ctx.noteSommaire, { x: 0.5, y: 5.65, w: 12.35, h: 0.85, fontFace: POLICE, fontSize: 10, italic: true, color: LEGERE, valign: 'top', fit: 'shrink' });
  pied(s, ctx, ctx.numero());
}


// Numéros romains des pays : le modèle s'arrête à X, un rapport filtré sur
// une région d'Afrique en compte plus (Afrique de l'Ouest : seize pays).
function romain(n) {
  if (n <= 10) return ROMAIN[n];
  const t = [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let r = '';
  for (const [v, l] of t) while (n >= v) { r += l; n -= v; }
  return r;
}

/**
 * Le PÉRIMÈTRE d'un rapport (25/11/2026, YORO : « Revise Présentation 1 avec
 * des filtres pays, régional d'un pays, région ouest ou est Afrique… pour
 * avoir des options de contenus selon les besoins »). Le modèle de 2024 en est
 * un cas : la Côte d'Ivoire en pays principal (rubriques, faits rédigés), puis
 * les neuf pays de la sous-région. Un rapport composé dans l'appli
 * (presentation-perimetre.js) passe le sien ; le job, jamais.
 *  { libelle, criteres[], principal: { d, titre, sommaire, image } | null,
 *    groupe: { titre, sommaire, image, pays[] } | null, absents[], max }
 */
function perimetreModele(ci, regionaux) {
  return {
    libelle: null, criteres: [], absents: [], max: null,
    principal: ci ? { d: ci, titre: 'FAITS MARQUANTS EN CÔTE D\'IVOIRE', sommaire: 'FAITS MARQUANTS EN CÔTE D\'IVOIRE', image: 'carte-ci.jpg' } : null,
    groupe: { titre: 'DYNAMIQUES RÉGIONALES', sommaire: 'DYNAMIQUES SOUS-RÉGIONALES', image: 'afrique.png', pays: regionaux || [] },
  };
}
function perimetreDe(donnees) {
  return donnees.perimetre || perimetreModele(donnees.ci, donnees.regionaux);
}

// SYNTHÈSE EN UNE PAGE (27/12/2026, YORO : « les rendus des rapports sont
// plats et pauvres ») : quatre chiffres, deux graphiques et les cinq faits
// les plus graves, avant le détail. Mêmes données pour le PowerPoint, le Word
// et la version à imprimer.
const RANG_GRAVITE = { crit: 0, high: 1, mod: 2 };
// Rumeurs démenties, hommages, campagnes et prises de parole : ce ne sont pas
// des faits à retenir, même classés graves par le flux.
const PAS_UN_FAIT_RE = /\b(d[ée]ment\w*|rumeurs?|intox|infox|fake|n.est attest[ée]|prise? au s[ée]rieux|condamne|sensibilis\w*|deuil|savoure|hommage|comm[ée]mor\w*|journ[ée]e (mondiale|internationale)|salue|exhorte|appelle [àa])/i;
function syntheseRapport(P) {
  const paquets = (P.principal ? [P.principal.d] : []).concat((P.groupe && P.groupe.pays) || []);
  const tous = paquets.flatMap((d) => (d.faits || []).map((f) => ({ f, d })));
  const compter = (cle) => {
    const n = {};
    tous.forEach((x) => { const k = cle(x); if (k) n[k] = (n[k] || 0) + 1; });
    return Object.entries(n).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr')).map(([nom, nombre]) => ({ nom, nombre }));
  };
  const parRubrique = {};
  tous.forEach(({ f }) => { const k = rubriqueDe(f); parRubrique[k] = (parRubrique[k] || 0) + 1; });
  const unSeulPays = paquets.length === 1;
  const lieux = compter(unSeulPays ? (x) => x.f.ville : (x) => x.d.nom);
  const retenir = tous.filter((x) => !PAS_UN_FAIT_RE.test(ficheTexte(x.f, x.d.faits).titre))
    // La sûreté d'abord, puis la gravité : sinon une statistique de santé ou
    // un bilan de fourrière passe devant un affrontement.
    .sort((a, b) => (rubriqueDe(a.f) === 'securite' ? 0 : 1) - (rubriqueDe(b.f) === 'securite' ? 0 : 1)
      || (RANG_GRAVITE[a.f.niveau] ?? 3) - (RANG_GRAVITE[b.f.niveau] ?? 3)
      || (b.f.publieMs || 0) - (a.f.publieMs || 0))
    .slice(0, 5)
    .map(({ f, d }) => ({
      date: f.publieMs ? new Date(f.publieMs).getUTCDate() + ' ' + MOIS[new Date(f.publieMs).getUTCMonth()] : '',
      lieu: [f.ville, unSeulPays ? null : d.nom].filter(Boolean).join(', '),
      titre: ficheTexte(f, d.faits).titre,
      grave: f.niveau === 'crit',
    }));
  // Agir (01/01/2027, boucle OODA) : trois actions au plus, d'après les faits
  // graves de la période.
  const poids = {};
  tous.filter((x) => x.f.niveau === 'crit' || x.f.niveau === 'high').forEach(({ f, d }) => {
    const k = reperes.enjeuxSurete({ titre: ficheTexte(f, d.faits).titre, cat: f.cat }).cle;
    if (reperes.ACTIONS[k]) poids[k] = (poids[k] || 0) + (f.niveau === 'crit' ? 2 : 1);
  });
  const faire = Object.keys(poids).sort((a, b) => poids[b] - poids[a]).slice(0, 3).map((k) => reperes.ACTIONS[k]);
  return {
    faire,
    chiffres: [
      { n: tous.length, nom: 'faits suivis' },
      { n: parRubrique.securite || 0, nom: 'faits de sécurité' },
      { n: tous.filter((x) => x.f.niveau === 'crit' || x.f.niveau === 'high').length, nom: 'faits graves' },
      { n: lieux.length, nom: unSeulPays ? 'localités touchées' : 'pays concernés' },
    ],
    rubriques: RUBRIQUES.map((r) => ({ nom: r.titre.charAt(0) + r.titre.slice(1).toLowerCase(), nombre: parRubrique[r.cle] || 0 })),
    lieux: lieux.slice(0, 6),
    titreLieux: unSeulPays ? 'Où (localités citées)' : 'Où (pays)',
    retenir,
  };
}
// Chiffres clés, mots clés et analyse appuyée sur les faits (chiffres-cles.js) :
// les mêmes en PowerPoint, Word et page imprimable.
function appuiRapport(P, sansSource) {
  const paquets = (P.principal ? [P.principal.d] : []).concat((P.groupe && P.groupe.pays) || []);
  const faits = paquets.flatMap((d) => (d.faits || []).map((f) => ({ titre: ficheTexte(f, d.faits).titre, resume: f.resume, ts: f.publieMs, pays: d.nom, ville: f.ville,
    niveau: f.niveau, sources: Array.isArray(f.sources) && f.sources.length ? f.sources : undefined, media: f.source })))
    .filter((f) => !PAS_UN_FAIT_RE.test(f.titre));
  return faits.length ? chiffresCles.analyser(faits, { sources: !sansSource, perimetre: paquets.length === 1 ? 'pays' : '' }) : null;
}
const metaPreuve = (x) => [x.date, x.pays, x.source].filter(Boolean).join(' · ');
function pageAppui(pptx, ctx, P, sansSource) {
  const A = appuiRapport(P, sansSource);
  if (!A) return;
  const s = pptx.addSlide();
  titrePage(s, '★', '- CHIFFRES CLÉS, MOTS CLÉS ET ANALYSE');
  // Une seule diapo (27/12/2026, pages réduites) : chiffres à gauche, analyse à droite.
  A.chiffres.forEach((k, j) => {
    s.addText([{ text: k.nom + ' : ', options: { bold: true } }, { text: k.valeur, options: { bold: true, color: VERT, breakLine: true } }, { text: k.base, options: { color: LEGERE, fontSize: 8 } }],
      { x: 0.5, y: 1.18 + j * 0.46, w: 4.9, h: 0.44, fontFace: POLICE, fontSize: 11, color: TEXTE, valign: 'middle', fit: 'shrink', margin: 0 });
  });
  const y = 1.24 + A.chiffres.length * 0.46;
  s.addText(A.lignesMots.concat(A.methode).map((t, i) => ({ text: t, options: { breakLine: true, fontSize: i < A.lignesMots.length ? 9.5 : 8, italic: i >= A.lignesMots.length, paraSpaceAfter: 2 } })),
    { x: 0.5, y, w: 4.9, h: Math.max(0.6, 6.85 - y), fontFace: POLICE, color: TEXTE, valign: 'top', fit: 'shrink', margin: 0 });
  const runs = [];
  A.points.forEach((pt) => {
    runs.push({ text: pt.titre, options: { bold: true, fontSize: 12, color: VERT, breakLine: true, paraSpaceBefore: 6 } });
    runs.push({ text: pt.texte, options: { fontSize: 10, breakLine: true } });
    pt.preuves.forEach((x) => runs.push({ text: x.titre + ' (' + metaPreuve(x) + ')', options: { bullet: true, fontSize: 9, breakLine: true } }));
  });
  if (runs.length) s.addText(runs, { x: 5.75, y: 1.18, w: 7.1, h: 5.7, fontFace: POLICE, color: TEXTE, valign: 'top', fit: 'shrink', margin: 0 });
  pied(s, ctx, ctx.numero());
}
function pageSynthese(pptx, ctx, P) {
  const y = syntheseRapport(P);
  if (!y.chiffres[0].n) return;
  const s = pptx.addSlide();
  titrePage(s, '★', '- L\'ESSENTIEL EN UNE PAGE');
  y.chiffres.forEach((c, i) => {
    const x = 0.5 + i * 3.12;
    s.addShape('rect', { x, y: 1.25, w: 2.98, h: 1.05, fill: { color: 'F3F7F6' }, line: { color: 'F3F7F6', width: 0 } });
    s.addShape('rect', { x, y: 1.25, w: 0.09, h: 1.05, fill: { color: VERT }, line: { color: VERT, width: 0 } });
    s.addText(String(c.n), { x: x + 0.2, y: 1.28, w: 2.7, h: 0.6, fontFace: POLICE_TITRE, fontSize: 34, bold: true, color: VERT, valign: 'middle' });
    s.addText(c.nom, { x: x + 0.2, y: 1.86, w: 2.7, h: 0.36, fontFace: POLICE, fontSize: 13, color: TEXTE });
  });
  const barres = (yHaut, titre, lignes) => {
    s.addText(titre, { x: 0.5, y: yHaut, w: 4.6, h: 0.36, fontFace: POLICE_TITRE, fontSize: 16, color: VERT });
    const max = Math.max(1, ...lignes.map((l) => l.nombre));
    lignes.forEach((l, i) => {
      const yy = yHaut + 0.42 + i * 0.3;
      s.addText(l.nom, { x: 0.5, y: yy, w: 1.75, h: 0.28, fontFace: POLICE, fontSize: 11, color: TEXTE, valign: 'middle', fit: 'shrink' });
      const w = 2.3 * l.nombre / max;
      if (w > 0) s.addShape('rect', { x: 2.3, y: yy + 0.05, w, h: 0.18, fill: { color: VERT }, line: { color: VERT, width: 0 } });
      s.addText(String(l.nombre), { x: 2.36 + w, y: yy, w: 0.6, h: 0.28, fontFace: POLICE, fontSize: 11, bold: true, color: TEXTE, valign: 'middle' });
    });
    return yHaut + 0.42 + lignes.length * 0.3;
  };
  const bas = barres(2.5, 'Par rubrique', y.rubriques);
  if (y.lieux.length) barres(bas + 0.2, y.titreLieux, y.lieux);
  s.addText('À retenir', { x: 5.6, y: 2.5, w: 7.2, h: 0.36, fontFace: POLICE_TITRE, fontSize: 16, color: VERT });
  y.retenir.forEach((r, i) => {
    const yy = 2.9 + i * 0.55;
    s.addShape('rect', { x: 5.6, y: yy + 0.05, w: 0.07, h: 0.43, fill: { color: r.grave ? 'B91C1C' : 'D97706' }, line: { width: 0, color: r.grave ? 'B91C1C' : 'D97706' } });
    s.addText([
      { text: [r.date, r.lieu].filter(Boolean).join(' · '), options: { fontSize: 10, color: LEGERE, breakLine: true } },
      { text: r.titre, options: { fontSize: 13, bold: true, color: TEXTE } },
    ], { x: 5.75, y: yy, w: 7.1, h: 0.52, fontFace: POLICE, valign: 'middle', fit: 'shrink', margin: 0 });
  });
  if (y.faire.length) {
    s.addText('À faire', { x: 5.6, y: 5.68, w: 7.2, h: 0.3, fontFace: POLICE_TITRE, fontSize: 15, color: VERT });
    s.addText(y.faire.map((t) => ({ text: t, options: { bullet: true, breakLine: true } })), { x: 5.6, y: 6.0, w: 7.2, h: 0.78, fontFace: POLICE, fontSize: 11, color: TEXTE, valign: 'top', fit: 'shrink', margin: 0 });
  }
  pied(s, ctx, ctx.numero());
}

// Construit le classeur. `ci` et chaque élément de `regionaux` ont la forme
// de `donneesBulletinPays` ; seuls leurs faits (titre, source, date, lien) sont
// lus. Le niveau d'alerte, la confiance, le score et la cotation de l'appli
// n'apparaissent PAS : le modèle du groupe n'en a pas, et le rapport doit
// respecter sa présentation (demande du 21/10/2026).
function construire(PptxGenJS, donnees) {
  // Avant toute page : le sommaire écrit déjà les titres.
  redaction.reglerRendu({ sansSource: donnees.sansSource });
  const { jour, emetteur } = donnees;
  const P = perimetreDe(donnees);
  const em = emetteur || lireEmetteur();
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.title = TITRE_DOCUMENT(jour) + (P.libelle ? ' — ' + P.libelle : '');
  pptx.author = em.identite;
  let n = 0;
  const ctx = { jour, emetteur: em, numero: () => ++n, libelle: P.libelle, debut: P.debut || null };

  // Pages d'intercalaire et page MERCI retirées (YORO, 19/12/2026 : « réduire
  // au max le nombre de pages ») : la note de rédaction et la liste des pays
  // sans fait passent en bas de la table des matières.
  const absents = P.absents && P.absents.length ? 'Sans fait retenu sur la période : ' + P.absents.join(', ') + '.' : null;
  ctx.noteSommaire = [redaction.noteRedaction(), absents].filter(Boolean).join('\n');
  pageCouverture(pptx, ctx);
  pageSynthese(pptx, ctx, P);
  pageSommaire(pptx, ctx, P);
  pageAppui(pptx, ctx, P, donnees.sansSource);
  const plan = planPerimetre(P);
  if (P.principal) {
    const d = P.principal.d;
    for (const { rub, marquants, liste } of plan.principal) {
      marquants.forEach((f) => pageMarquant(pptx, ctx, rub.num, '- ' + rub.titre, f, d.cy, d.nom || 'Côte d\'Ivoire', null, d.faits));
      paginerFiches(liste, d.faits).forEach((p) => pageFaits(pptx, ctx, rub.num, '- ' + rub.titre, p, d.cy, null, null, d.faits));
    }
  }
  // Le modèle garde toujours son intercalaire régional ; un rapport composé
  // sur un seul pays n'en a pas.
  if (P.groupe && (P.groupe.pays.length || !P.principal || !P.libelle)) {
    plan.groupe.forEach(({ d, marquants, liste }, i) => {
      const titre0 = i === 0 ? d.nom + ' : situation ' + periode(jour) : d.nom;
      let k = 0;
      marquants.forEach((f) => { pageMarquant(pptx, ctx, romain(i + 1), k ? d.nom : titre0, f, d.cy, d.nom, null, d.faits); k++; });
      const pages = paginerFiches(liste, d.faits);
      if (!pages.length && !k) pages.push([]);
      pages.forEach((p) => { pageFaits(pptx, ctx, romain(i + 1), k ? d.nom : titre0, p, d.cy, null, null, d.faits); k++; });
    });
  }
  return pptx;
}

// Ce que le rapport montre, partagé par le PowerPoint et le Word : pour le
// pays principal (la Côte d'Ivoire dans le modèle), les MARQUANTS_CI faits les
// plus graves sont rédigés (chacun dans sa rubrique), le reste de chaque
// rubrique en fiches ; pour chaque pays du groupe, MARQUANTS_PAYS fait rédigé
// puis les fiches. Un fait n'est jamais à la fois rédigé et en fiche.
function planPerimetre(P) {
  const max = P.max || null;
  let planP = [];
  if (P.principal) {
    const d = P.principal.d;
    const choix = redaction.choisirMarquants(d.faits || [], redaction.MARQUANTS_CI).marquants;
    planP = RUBRIQUES.map((rub) => {
      const faits = faitsRubrique(d, rub, max);
      const tous = (d.faits || []).filter((f) => rubriqueDe(f) === rub.cle);
      const marquants = tous.filter((f) => choix.includes(f));
      return { rub, marquants, liste: faits.filter((f) => !marquants.includes(f)) };
    }).filter((x) => x.marquants.length || x.liste.length);
  }
  const planG = ((P.groupe && P.groupe.pays) || []).map((d) => {
    const faits = (d.faits || []).slice(0, max || MAX_FAITS_PAYS);
    const { marquants, autres } = redaction.choisirMarquants(faits, redaction.MARQUANTS_PAYS);
    return { d, marquants, liste: autres };
  });
  return { principal: planP, groupe: planG };
}
function planRapport(ci, regionaux) {
  const p = planPerimetre(perimetreModele(ci, regionaux));
  return { ci: p.principal, regionaux: p.groupe };
}
/** Tous les faits rédigés du rapport. */
function faitsMarquants(ci, regionaux) {
  const p = planRapport(ci, regionaux);
  return p.ci.flatMap((x) => x.marquants).concat(p.regionaux.flatMap((x) => x.marquants));
}
/**
 * Tous les faits que le rapport montre, ceux que le job illustre et dont il
 * traduit l'extrait : les rédigés d'abord (ils comptent le plus quand le
 * budget du passage s'épuise), puis les fiches, dans l'ordre des pages.
 */
function faitsIllustres(ci, regionaux) {
  const p = planRapport(ci, regionaux);
  return faitsMarquants(ci, regionaux)
    .concat(p.ci.flatMap((x) => x.liste), p.regionaux.flatMap((x) => x.liste));
}

function cheminRapport(racine, jour) {
  return path.join(racine, jour.slice(0, 7) + '.pptx');
}

// Le rapport du mois est TOUJOURS disponible et à jour sur sa période
// (demande de YORO du 23/10/2026 : « P1 doit toujours être disponible
// selon l'intervalle de la période désignée »). Jusque-là un seul rapport
// par mois, écrit au premier passage à partir du 24, puis figé : celui
// d'octobre 2026, forcé le 21, serait resté le rapport officiel.
//
// Désormais :
// - période = du 1er du mois au jour du rapport (`fin`) ;
// - le rapport du mois en cours est réécrit au premier passage de chaque
//   jour, sur le cumul du mois (faits-p1.js) ;
// - le mois écoulé est réécrit une dernière fois le lendemain de sa fin,
//   période complète (1er → dernier jour), puis ne bouge plus.
// `jour` écrit dans l'index est la fin de la période couverte.
function dernierJourMois(mois) {
  const [a, m] = String(mois).split('-').map(Number);
  return mois + '-' + String(new Date(Date.UTC(a, m, 0)).getUTCDate()).padStart(2, '0');
}
function moisPrecedent(jour) {
  const [a, m] = String(jour).split('-').map(Number);
  return m === 1 ? (a - 1) + '-12' : a + '-' + String(m - 1).padStart(2, '0');
}
function entreeIndex(racine, mois) {
  try {
    return (JSON.parse(fs.readFileSync(path.join(racine, 'index.json'), 'utf8')).rapports || []).find((r) => r.mois === mois) || null;
  } catch (e) { return null; }
}
/** Les rapports à (ré)écrire aujourd'hui : [{ mois, fin }]. */
function rapportsAActualiser(racine, aujourdhui) {
  const out = [];
  const prec = moisPrecedent(aujourdhui);
  const finPrec = dernierJourMois(prec);
  const ep = entreeIndex(racine, prec);
  const genereP = ep && ep.genere ? String(ep.genere).slice(0, 10) : null;
  // Le mois écoulé : une dernière fois, s'il n'a pas encore été écrit après sa fin.
  if (ep && !(ep.jour === finPrec && genereP && genereP > finPrec)) out.push({ mois: prec, fin: finPrec });
  const mois = String(aujourdhui).slice(0, 7);
  const e = entreeIndex(racine, mois);
  // Le fichier du mois en cours n'est plus dans le dépôt depuis le 22/11/2026
  // (servi par une release, voir publier-rapport-release.js) : une entrée qui
  // porte `base` est publiée, elle ne se réécrit pas une seconde fois le même jour.
  const publie = fs.existsSync(cheminRapport(racine, aujourdhui)) || !!(e && e.base);
  if (!e || e.jour !== aujourdhui || !publie) out.push({ mois, fin: aujourdhui });
  return out;
}

async function ecrire(racine, PptxGenJS, donnees) {
  const pptx = construire(PptxGenJS, donnees);
  fs.mkdirSync(racine, { recursive: true });
  const chemin = cheminRapport(racine, donnees.jour);
  await pptx.writeFile({ fileName: chemin });
  majIndex(racine, chemin, donnees.jour);
  return chemin;
}

/**
 * Reconstruit index.json à partir des fichiers présents (AAAA-MM.pptx / .docx /
 * .pdf) : Pages ne liste pas un dossier, et sans index le rapport existait mais
 * personne ne pouvait le retrouver (signalement du 21/10/2026). Partir des
 * fichiers plutôt que d'un état ajouté au fil de l'eau : le PDF est produit
 * par une étape ultérieure du workflow, et l'index doit le voir sans que le
 * job de collecte ne le sache. La date de génération déjà écrite est conservée.
 */
function reconstruireIndex(racine, maintenant) {
  const fIndex = path.join(racine, 'index.json');
  let avant = [];
  try { avant = JSON.parse(fs.readFileSync(fIndex, 'utf8')).rapports || []; } catch (e) { /* premier rapport */ }
  const parMois = {};
  for (const f of fs.readdirSync(racine)) {
    const m = /^(\d{4}-\d{2})\.(pptx|docx|pdf)$/.exec(f);
    if (m) (parMois[m[1]] = parMois[m[1]] || []).push(m[2]);
  }
  const ordre = ['pptx', 'docx', 'pdf'];
  // Un mois servi par une release (champ `base`) n'a plus ses fichiers dans
  // le dépôt : son entrée est gardée telle quelle. Un mois dont les fichiers
  // sont là (version finale commitée, ou release en échec) est servi par Pages.
  const publies = avant.filter((r) => r && r.base && !parMois[r.mois] && baseValide(r.base));
  const rapports = publies.concat(Object.keys(parMois).map((mois) => {
    const ancien = avant.find((r) => r.mois === mois) || {};
    const st = fs.statSync(path.join(racine, mois + '.' + parMois[mois][0]));
    return {
      mois,
      formats: parMois[mois].sort((a, b) => ordre.indexOf(a) - ordre.indexOf(b)),
      jour: ancien.jour || null,
      genere: ancien.genere || (maintenant || st.mtime).toISOString(),
    };
  })).sort((a, b) => (a.mois < b.mois ? 1 : a.mois > b.mois ? -1 : 0));
  fs.writeFileSync(fIndex, JSON.stringify({ rapports }, null, 1) + '\n');
  return rapports;
}

/**
 * Versions quotidiennes servies par une release GitHub — choix de YORO du
 * 22/11/2026 (« version finale seule dans Git »). Le rapport du mois en cours
 * (~24 Mo) était recommité chaque jour et chaque version restait dans
 * l'historique : ~700 Mo par mois, la première limite que le dépôt aurait
 * atteinte. Désormais seule la version finale d'un mois clos est commitée ;
 * le mois en cours est déposé (et remplacé chaque jour) dans la release
 * `rapport-AAAA-MM`. Les assets d'une release ne pèsent pas sur le dépôt et
 * n'ont pas d'historique.
 */
const PREFIXE_TAG = 'rapport-';
function tagRelease(mois) { return PREFIXE_TAG + mois; }
function nomAsset(mois, ext) { return 'Presentation-1-' + mois + '.' + ext; }
function baseRelease(depot, mois) {
  return 'https://github.com/' + depot + '/releases/download/' + tagRelease(mois) + '/';
}
// Seule une adresse de release GitHub est acceptée : l'index est servi au
// navigateur, qui en fait des liens de téléchargement.
function baseValide(b) {
  return /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/releases\/download\/rapport-\d{4}-\d{2}\/$/.test(String(b || ''));
}
/** Pose `base` sur l'entrée du mois (après dépôt réussi dans la release). */
function marquerRelease(racine, mois, base, formats) {
  if (!baseValide(base)) throw new Error('adresse de release invalide : ' + base);
  const fIndex = path.join(racine, 'index.json');
  const d = JSON.parse(fs.readFileSync(fIndex, 'utf8'));
  const r = (d.rapports || []).find((x) => x.mois === mois);
  if (!r) throw new Error('mois absent de l\'index : ' + mois);
  r.base = base;
  if (formats && formats.length) r.formats = formats.slice();
  fs.writeFileSync(fIndex, JSON.stringify(d, null, 1) + '\n');
  return r;
}

/**
 * Index, appelé après l'écriture du fichier du mois. Plus de copie « dernier.* »
 * depuis le 20/11/2026 (choix de YORO) : réécrites chaque jour, elles doublaient
 * le poids du rapport dans le dépôt (~26 Mo par jour), et l'appli lit l'index.
 */
function majIndex(racine, chemin, jour, maintenant) {
  const rapports = reconstruireIndex(racine, maintenant);
  const r = rapports.find((x) => x.mois === String(jour).slice(0, 7));
  if (r) {
    r.jour = jour;
    r.genere = (maintenant || new Date()).toISOString();
    fs.writeFileSync(path.join(racine, 'index.json'), JSON.stringify({ rapports }, null, 1) + '\n');
  }
}

module.exports = {
  urlPptx,
  tagRelease, nomAsset, baseRelease, baseValide, marquerRelease,
  PAYS_REGIONAUX, syntheseRapport, appuiRapport, construire, planRapport, planPerimetre, perimetreModele, perimetreDe, cadresSommaire, paginerFiches, romain, utiliserRessources, ressources, enBase64, imageModele, faitsMarquants, faitsIllustres, ficheTexte, texteAnalyse, rapportsAActualiser, dernierJourMois, moisPrecedent, libellePeriode, ecrire, majIndex, reconstruireIndex, cheminRapport, rubriqueDe, RUBRIQUES,
  // partagés avec la version Word (rapport-p1-word.js)
  ASSETS, NOM_MODELE, EMETTEUR_DEFAUT, CONFIG_EMETTEUR, lireEmetteur, fixerEmetteurMois, emetteurDuMois, cheminEmetteurMois, piedTexte, cadreLogo, ratioImage, TITRE_COUVERTURE, TITRE_DOCUMENT, VERT, TEXTE, LEGERE, POLICE, POLICE_TITRE, DRAPEAUX, rectsDrapeau,
  dateLongue, dateCourte, paginer, faitTexte, ligneConfiance, COTATION, LANGUE_ORIGINE, faitsRubrique, MAX_FAITS_RUBRIQUE, FAITS_PAR_PAGE, ROMAIN, MAX_FAITS_PAYS, periode, titreDeFait, taillePastille,
};

  });
  definir("./rapport-p1-word", function (module, exports, require, __dirname) {
// Rapport mensuel de sûreté en Word (.docx) : mêmes pages, mêmes couleurs, même
// ordre que la version PowerPoint (voir rapport-p1.js), mais en VRAIS
// textes, tableaux et images que l'on peut modifier — jamais une page aplatie
// en image. Une page Word = une diapositive (page 16:9 en paysage).
//
// La bibliothèque `docx` est injectée comme pptxgenjs l'est : le module se
// teste sans elle, avec un faux qui enregistre ce qu'on lui demande.
const fs = require('node:fs');
const path = require('node:path');
const g = require('./rapport-p1.js');
const redaction = require('./redaction-p1');

// Comme le PowerPoint, il respecte la présentation du modèle du groupe : pas de
// niveau d'alerte, de confiance, de score ni de cotation (notions de l'appli).
// L'indice de confiance, ajouté le 23/10/2026, a été retiré le 14/11/2026 à la
// demande de YORO (« incompréhensible ») ; la cotation reste.
//
// Page 16:9 du modèle (954 × 540 pt), en vingtièmes de point.
const LARGEUR = 19080;
const HAUTEUR = 10800;
const MARGE = 700;
const UTILE = LARGEUR - 2 * MARGE;

function construireWord(D, donnees) {
  // Avant toute page : le sommaire écrit déjà les titres.
  redaction.reglerRendu({ sansSource: donnees.sansSource });
  const { jour, emetteur } = donnees;
  const P = g.perimetreDe(donnees);
  const em = emetteur || g.lireEmetteur();
  const {
    Document, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType, AlignmentType,
    BorderStyle, ImageRun, Footer, PageNumber, PageOrientation, HeightRule, VerticalAlign,
    HorizontalPositionRelativeFrom, VerticalPositionRelativeFrom, TextWrappingType, ExternalHyperlink,
  } = D;
  // Composé dans l'appli (25/11/2026) : les images du modèle et le logo
  // arrivent en octets (g.ressources, em.logoData) au lieu du disque.
  const img = (f) => g.ressources[f] || fs.readFileSync(path.join(g.ASSETS, f));
  const logo = () => em.logoData || fs.readFileSync(em.logo);
  const AUCUNE = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const SANS_BORDURE = { top: AUCUNE, bottom: AUCUNE, left: AUCUNE, right: AUCUNE };
  const FILET = (c) => ({ style: BorderStyle.SINGLE, size: 6, color: c || g.TEXTE });
  const CADRE = { top: FILET(), bottom: FILET(), left: FILET(), right: FILET() };

  const run = (t, o) => new TextRun(Object.assign({ text: t, font: g.POLICE, size: 19, color: g.TEXTE }, o || {}));
  const par = (enfants, o) => new Paragraph(Object.assign({ children: Array.isArray(enfants) ? enfants : [enfants] }, o || {}));
  let premiere = true;
  // Chaque « diapositive » commence sur une nouvelle page, sauf la première.
  const debutPage = () => { const r = !premiere; premiere = false; return r; };

  // Drapeau : un petit tableau de bandes, modifiable comme le reste.
  function drapeau(code) {
    const f = g.DRAPEAUX[code];
    if (!f) return par(run(''), { keepNext: true });
    const cel = (c, o) => new TableCell(Object.assign({ shading: { type: ShadingType.CLEAR, fill: c, color: 'auto' }, borders: CADRE, children: [par(run('', { size: 2 }), { keepNext: true })] }, o || {}));
    let lignes;
    if (f.dir === 'bj') {
      lignes = [new TableRow({ height: { value: 300, rule: HeightRule.EXACT }, children: [cel(f.c[0], { rowSpan: 2, width: { size: 480, type: WidthType.DXA } }), cel(f.c[1], { width: { size: 720, type: WidthType.DXA } })] }),
        new TableRow({ height: { value: 300, rule: HeightRule.EXACT }, children: [cel(f.c[2], { width: { size: 720, type: WidthType.DXA } })] })];
    } else if (f.dir === 'v') {
      const w = Math.round(1200 / f.c.length);
      lignes = [new TableRow({ height: { value: 600, rule: HeightRule.EXACT }, children: f.c.map((c) => cel(c, { width: { size: w, type: WidthType.DXA } })) })];
    } else {
      lignes = f.c.map((c) => new TableRow({ height: { value: Math.round(600 / f.c.length), rule: HeightRule.EXACT }, children: [cel(c, { width: { size: 1200, type: WidthType.DXA } })] }));
    }
    return new Table({ width: { size: 1200, type: WidthType.DXA }, columnWidths: f.dir === 'v' ? f.c.map(() => Math.round(1200 / f.c.length)) : f.dir === 'bj' ? [480, 720] : [1200], rows: lignes });
  }

  // En-tête de page : pastille verte numérotée, titre souligné, drapeau.
  function entete(num, titre, pays) {
    const cell = (enfants, w, o) => new TableCell(Object.assign({ borders: SANS_BORDURE, width: { size: w, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER, children: enfants }, o || {}));
    const tableau = new Table({
      width: { size: UTILE, type: WidthType.DXA }, columnWidths: [1000, UTILE - 1000 - 1500, 1500],
      rows: [new TableRow({ children: [
        cell([par(run(num, { font: g.POLICE_TITRE, size: g.taillePastille(num) * 2 - 4, color: 'FFFFFF' }), { alignment: AlignmentType.CENTER, keepNext: true })], 1000, { shading: { type: ShadingType.CLEAR, fill: g.VERT, color: 'auto' } }),
        cell([par(run(titre, Object.assign({ font: g.POLICE_TITRE, size: 40, color: g.VERT }, /^- /.test(titre) ? { underline: {} } : {})), { indent: { left: 200 }, keepNext: true })], UTILE - 1000 - 1500),
        cell([drapeau(pays)], 1500),
      ] })],
    });
    // Document continu sur fond blanc (YORO, 19/12/2026 : « réduire au max le
    // nombre de pages ») : plus de saut de page avant chaque en-tête.
    return [new Paragraph({ children: [], keepNext: true, spacing: { after: 0, before: 160 }, run: { size: 2 } }), tableau, par(run('', { size: 12 }), { keepNext: true, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: 'A3A3A3', space: 1 } } })];
  }

  // Une fiche par actu (demande de YORO du 14/11/2026), même contenu que le
  // PowerPoint (g.ficheTexte) : titre, extrait cité, sources, photo de la
  // source à droite avec son crédit ; sans photo, le texte prend la largeur.
  function ficheWord(f, derniere, faitsPays) {
    const c = g.ficheTexte(f, faitsPays);
    const texte = [par(run(c.titre, { bold: true, color: g.VERT, size: 19 }), { spacing: { before: 80, after: 40 } })];
    texte.push(c.extrait
      ? par([run(c.extrait.source + ' : ' + c.extrait.langue, { bold: true, size: 19 }), run('« ' + c.extrait.texte + ' »', { italics: true, size: 17 })], { spacing: { after: 40 } })
      : par(run(c.sansExtrait, { italics: true, color: g.LEGERE, size: 19 }), { spacing: { after: 40 } }));
    if (c.extrait2) texte.push(par([run(c.extrait2.source + ' : ', { bold: true, size: 19 }), run('« ' + c.extrait2.texte + ' »', { italics: true, size: 17 })], { spacing: { after: 40 } }));
    // L'analyse après chaque actu (24/11/2026), même texte que le PowerPoint,
    // sans libellé depuis le 25/11/2026 (YORO : « sans indiquer analyse »).
    texte.push(par(run(g.texteAnalyse(c.analyse), { size: 19 }), { spacing: { before: 40, after: 40 } }));
    const restants = c.sources.filter((x) => !c.liens.some((l) => l.source === x));
    texte.push(par([
      run(c.t.etiquette, { bold: true, size: 19 }),
      ...c.liens.flatMap((l, i) => [run(i ? ' · ' : '', { size: 19 }), new ExternalHyperlink({ link: l.url, children: [run(l.source || 'article', { color: g.VERT, size: 19, underline: {} })] })]),
      ...(c.liens.length ? [] : [run(c.t.source, { size: 17 })]),
      run((restants.length && c.liens.length ? ' · ' + restants.join(' · ') : '') + (c.t.quand ? ' \u2014 ' + c.t.quand : ''), { size: 19 }),
      ...(c.t.cotation ? [run('   \u00B7   Cotation\u00A0:\u00A0' + c.t.cotation, { size: 19, bold: true })] : []),
    ]));
    if (c.video) texte.push(par(new ExternalHyperlink({ link: c.video, children: [run('Voir la vidéo de la source', { color: g.VERT, size: 19, underline: {} })] })));
    const photo = f.photo && f.photo.data && !redaction.rendu().sansSource ? f.photo : null;
    const bas = derniere ? AUCUNE : { style: BorderStyle.SINGLE, size: 4, color: 'D1D5DB' };
    const bordures = { top: AUCUNE, left: AUCUNE, right: AUCUNE, bottom: bas };
    const LARGE_PHOTO = 5200;
    const cellules = [new TableCell({ borders: bordures, width: { size: photo ? UTILE - LARGE_PHOTO : UTILE, type: WidthType.DXA }, margins: { right: 200, bottom: 80 }, children: texte })];
    if (photo) {
      // Pixels à 96 ppp : 330 px de large au plus, 190 de haut.
      let w = 330, h = Math.round(330 * photo.h / photo.w);
      if (h > 190) { h = 190; w = Math.round(190 * photo.w / photo.h); }
      const credit = photo.lien
        ? new ExternalHyperlink({ link: photo.lien, children: [run('Photo : \u00A9 ' + (photo.credit || 'source'), { size: 16, color: g.VERT, underline: {} })] })
        : run('Photo : \u00A9 ' + (photo.credit || 'source'), { size: 16, color: g.LEGERE });
      cellules.push(new TableCell({ borders: bordures, width: { size: LARGE_PHOTO, type: WidthType.DXA }, margins: { bottom: 120 }, children: [
        par(new ImageRun({ data: photo.data, transformation: { width: w, height: h } }), { alignment: AlignmentType.CENTER, spacing: { before: 120 } }),
        par(credit, { alignment: AlignmentType.RIGHT }),
      ] }));
    }
    return new Table({ width: { size: UTILE, type: WidthType.DXA }, columnWidths: photo ? [UTILE - LARGE_PHOTO, LARGE_PHOTO] : [UTILE], rows: [new TableRow({ cantSplit: true, children: cellules })] });
  }
  function lignesFaits(faits, faitsPays) {
    return faits.map((f, i) => ficheWord(f, i === faits.length - 1, faitsPays));
  }

  // Un fait marquant rédigé (demande du 23/10/2026) : même texte que la page
  // PowerPoint (redaction-p1.js), photo de la source à droite avec son
  // crédit et le lien ; sans photo, le texte prend toute la largeur.
  function faitMarquant(f, nomPays, faitsPays) {
    const r = redaction.rediger(f, nomPays);
    const a = redaction.analyserFait(f, faitsPays);
    const t = g.faitTexte(f);
    // Le texte coule sous le titre, sans intertitre (25/11/2026), comme le
    // PowerPoint : contexte, citations, puis ce qui les commente.
    const texte = [
      par(run(r.titre, { bold: true, color: g.VERT, size: 28, font: g.POLICE_TITRE }), { spacing: { before: 100, after: 40 } }),
      par(run(r.contexte, { size: 19, color: g.LEGERE }), { spacing: { after: 40 } }),
      ...(r.extraits.length
        ? r.extraits.map((e) => par([run(e.source + ' : ', { bold: true, size: 19 }), run('« ' + e.texte + ' »', { italics: true, size: 17 })], { spacing: { after: 40 } }))
        : [par(run(r.sansExtrait, { italics: true, color: g.LEGERE, size: 19 }))]),
      par(run([a.lecture, r.enjeux].filter(Boolean).join(' '), { size: 19 }), { spacing: { before: 60, after: 40 } }),
      par(run(a.surveiller, { size: 19 })),
    ];
    const liens = r.liens.slice(0, 4);
    const restants = r.sources.filter((x) => !liens.some((l) => l.source === x));
    texte.push(par([
      run(t.etiquette, { bold: true, size: 19 }),
      ...liens.flatMap((l, i) => [run(i ? ' · ' : '', { size: 19 }), new ExternalHyperlink({ link: l.url, children: [run(l.source || 'article', { color: g.VERT, size: 19, underline: {} })] })]),
      ...(liens.length ? [] : [run(t.source, { size: 17 })]),
      run((restants.length && liens.length ? ' · ' + restants.join(' · ') : '') + (t.quand ? ' \u2014 ' + t.quand : ''), { size: 19 }),
      ...(t.cotation ? [run('   \u00B7   Cotation\u00A0:\u00A0' + t.cotation, { size: 19, bold: true })] : []),
    ], { spacing: { before: 60 } }));
    if (r.video) texte.push(par(new ExternalHyperlink({ link: r.video, children: [run('Voir la vidéo de la source', { color: g.VERT, size: 19, underline: {} })] })));
    const photo = f.photo && f.photo.data && !redaction.rendu().sansSource ? f.photo : null;
    if (!photo) return texte;
    // Pixels à 96 ppp : 400 px de large au plus, 300 de haut.
    let w = 400, h = Math.round(400 * photo.h / photo.w);
    if (h > 300) { h = 300; w = Math.round(300 * photo.w / photo.h); }
    const credit = photo.lien
      ? new ExternalHyperlink({ link: photo.lien, children: [run('Photo : \u00A9 ' + (photo.credit || 'source'), { size: 16, color: g.VERT, underline: {} })] })
      : run('Photo : \u00A9 ' + (photo.credit || 'source'), { size: 16, color: g.LEGERE });
    const LARGE_PHOTO = 6400;
    return [new Table({
      width: { size: UTILE, type: WidthType.DXA }, columnWidths: [UTILE - LARGE_PHOTO, LARGE_PHOTO],
      rows: [new TableRow({ children: [
        new TableCell({ borders: SANS_BORDURE, width: { size: UTILE - LARGE_PHOTO, type: WidthType.DXA }, margins: { right: 200 }, children: texte }),
        new TableCell({ borders: SANS_BORDURE, width: { size: LARGE_PHOTO, type: WidthType.DXA }, children: [
          par(new ImageRun({ data: photo.data, transformation: { width: w, height: h } }), { alignment: AlignmentType.CENTER, spacing: { before: 200 } }),
          par(credit, { alignment: AlignmentType.RIGHT }),
        ] }),
      ] })],
    })];
  }

  const corps = [];

  // — Couverture sur fond blanc (YORO, 19/12/2026 : « fond blanc modifiable ») :
  // titre, émetteur, date et période en texte modifiable, sans photo de fond ;
  // la table des matières suit sur la même page.
  premiere = false;
  corps.push(par(run(g.TITRE_COUVERTURE[0] + ' ' + g.TITRE_COUVERTURE[1], { font: g.POLICE_TITRE, size: 56, color: g.VERT }), { alignment: AlignmentType.LEFT, spacing: { before: 0 }, border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: g.VERT, space: 4 } } }));
  const logoPx = (wMax, hMax) => { const w = Math.round(Math.min(wMax, hMax * em.logoRatio)); return { width: w, height: Math.round(w / em.logoRatio) }; };
  const ligneCouv = [run(em.identite, { font: g.POLICE_TITRE, size: 30, color: g.TEXTE, bold: true }), run('   \u00B7   ' + g.dateLongue(jour), { size: 19, color: g.TEXTE }), run('   \u00B7   ' + g.libellePeriode(jour, P.debut), { size: 22, color: g.LEGERE })];
  if (em.logo) corps.push(par(new ImageRun({ data: logo(), transformation: logoPx(120, 50) }), { spacing: { before: 120 } }));
  corps.push(par(ligneCouv, { spacing: { before: 80 } }));
  if (P.libelle) corps.push(par(run(P.libelle, { bold: true, size: 22, color: g.VERT }), { spacing: { before: 40 } }));

  // — L'essentiel en une page (27/12/2026), mêmes chiffres que le PowerPoint.
  const syn = g.syntheseRapport(P);
  if (syn.chiffres[0].n) {
    corps.push(...entete('\u2605', "- L'ESSENTIEL EN UNE PAGE"));
    const quart = Math.floor(UTILE / 4);
    corps.push(new Table({ width: { size: quart * 4, type: WidthType.DXA }, columnWidths: [quart, quart, quart, quart], rows: [new TableRow({ children: syn.chiffres.map((c) => new TableCell({
      borders: SANS_BORDURE, width: { size: quart, type: WidthType.DXA }, shading: { type: ShadingType.CLEAR, fill: 'F3F7F6', color: 'auto' }, margins: { top: 80, bottom: 80, left: 120 },
      children: [par(run(String(c.n), { font: g.POLICE_TITRE, size: 56, bold: true, color: g.VERT })), par(run(c.nom, { size: 20 }))],
    })) })] }));
    const barres = (titre, lignes) => {
      const max = Math.max(1, ...lignes.map((l) => l.nombre));
      corps.push(par(run(titre, { font: g.POLICE_TITRE, size: 28, color: g.VERT }), { spacing: { before: 160, after: 40 }, keepNext: true }));
      lignes.forEach((l) => corps.push(par([run(l.nom + '\t', { size: 20 }), run('\u2588'.repeat(Math.round(24 * l.nombre / max)) + ' ', { size: 16, color: g.VERT }), run(String(l.nombre), { size: 20, bold: true })], { tabStops: [{ type: 'left', position: 2600 }] })));
    };
    barres('Par rubrique', syn.rubriques);
    if (syn.lieux.length) barres(syn.titreLieux, syn.lieux);
    corps.push(par(run('\u00C0 retenir', { font: g.POLICE_TITRE, size: 28, color: g.VERT }), { spacing: { before: 160 }, keepNext: true }));
    syn.retenir.forEach((r) => corps.push(par([run([r.date, r.lieu].filter(Boolean).join(' \u00B7 ') + '  ', { size: 18, color: g.LEGERE }), run(r.titre, { size: 22, bold: true })], { spacing: { before: 60 }, border: { left: { style: BorderStyle.SINGLE, size: 24, color: r.grave ? 'B91C1C' : 'D97706', space: 8 } } })));
    if (syn.faire.length) {
      corps.push(par(run('\u00C0 faire', { font: g.POLICE_TITRE, size: 28, color: g.VERT }), { spacing: { before: 160 }, keepNext: true }));
      syn.faire.forEach((t) => corps.push(par(run('\u2022 ' + t, { size: 20 }), { spacing: { before: 40 } })));
    }
  }

  // — Table des matières : deux cadres, comme le modèle.
  corps.push(...entete('0', '- TABLE DES MATIÈRES'));
  {
    // Mêmes cadres que le sommaire du PowerPoint (g.cadresSommaire).
    const lignes = (l) => l.map((x) => (x.titre ? par(run(x.t, { bold: true, color: g.VERT, size: 20 }), { spacing: { before: 100 } })
      : x.puce ? par([run('\u25C6  ', { size: 16, color: '9D732E' }), run(x.t, { size: 18 })], { indent: { left: 240 } })
        : par(run(x.t, { italics: !!x.vide, size: 18 }))));
    const [cg, cd] = g.cadresSommaire(P);
    const bloc = (titre, enfants) => new TableCell({
      borders: CADRE, width: { size: Math.floor(UTILE / 2) - 100, type: WidthType.DXA }, margins: { top: 100, left: 150, right: 150 },
      children: [par(run(titre, { font: g.POLICE_TITRE, color: g.VERT, size: 30 }), { alignment: AlignmentType.CENTER }), ...enfants],
    });
    corps.push(par(run('', { size: 12 })));
    corps.push(new Table({
      width: { size: UTILE, type: WidthType.DXA }, columnWidths: [Math.floor(UTILE / 2), UTILE - Math.floor(UTILE / 2)],
      rows: [new TableRow({ children: [bloc(cg.titre, lignes(cg.lignes)), bloc(cd.titre, lignes(cd.lignes))] })],
    }));
  }

  // Plus de page ni d'intertitre intercalaire (19/12/2026, pages réduites) :
  // la note de rédaction et les pays sans fait suivent la table des matières,
  // comme dans le PowerPoint.
  const plan = g.planPerimetre(P);
  const absents = P.absents && P.absents.length ? 'Sans fait retenu sur la période : ' + P.absents.join(', ') + '.' : null;
  [redaction.noteRedaction(), absents].filter(Boolean).forEach((x) => corps.push(par(run(x, { italics: true, size: 18, color: g.LEGERE }), { spacing: { before: 60, after: 40 } })));
  // — Chiffres clés, mots clés et analyse étayée, comme le PowerPoint.
  const appui = g.appuiRapport(P, donnees.sansSource);
  if (appui) {
    corps.push(...entete('\u2605', '- CHIFFRES CLÉS, MOTS CLÉS ET ANALYSE'));
    appui.chiffres.forEach((k) => corps.push(par([run(k.nom + ' : ', { size: 16, bold: true }), run(k.valeur, { size: 16, bold: true, color: g.VERT }), run('   ' + k.base, { size: 14, color: g.LEGERE })], { spacing: { before: 40 } })));
    appui.lignesMots.forEach((t) => corps.push(par(run(t, { size: 16 }), { spacing: { before: 20 } })));
    corps.push(par(run(appui.methode, { italics: true, size: 16, color: g.LEGERE }), { spacing: { before: 80 } }));
    if (appui.points.length) corps.push(par(run('Analyse étayée', { font: g.POLICE_TITRE, size: 22, color: g.VERT }), { spacing: { before: 80 }, keepNext: true }));
    appui.points.forEach((pt) => {
      corps.push(par(run(pt.titre, { bold: true, size: 18, color: g.VERT }), { spacing: { before: 60 }, keepNext: true }));
      corps.push(par(run(pt.texte, { size: 16 }), { keepNext: !!pt.preuves.length }));
      pt.preuves.forEach((x) => corps.push(par([run('\u2022  ' + x.titre, { size: 15 }), run('  (' + [x.date, x.pays, x.source].filter(Boolean).join(' \u00B7 ') + ')', { size: 13, color: g.LEGERE })], { indent: { left: 240 } })));
    });
  }

  // — Pays principal (la Côte d'Ivoire dans le modèle) : rubriques, faits
  // rédigés d'abord, puis les fiches.
  if (P.principal) {
    const d = P.principal.d;
    for (const { rub, marquants, liste } of plan.principal) {
      if (!marquants.length && !liste.length) continue;
      corps.push(...entete(rub.num, '- ' + rub.titre, d.cy));
      marquants.forEach((f) => corps.push(...faitMarquant(f, d.nom || 'Côte d\'Ivoire', d.faits)));
      if (liste.length) corps.push(...lignesFaits(liste, d.faits));
    }
  }

  // — Groupe de pays (dynamiques régionales du modèle) : une rubrique
  // numérotée par pays, avec son drapeau.
  // Le modèle garde toujours son intercalaire régional ; un rapport composé
  // sur un seul pays n'en a pas.
  if (P.groupe && (P.groupe.pays.length || !P.principal || !P.libelle)) {
    plan.groupe.forEach(({ d, marquants, liste }, i) => {
      const titre0 = i === 0 ? d.nom + ' : situation ' + g.periode(jour) : d.nom;
      corps.push(...entete(g.romain(i + 1), titre0, d.cy));
      marquants.forEach((f) => corps.push(...faitMarquant(f, d.nom, d.faits)));
      if (liste.length) corps.push(...lignesFaits(liste, d.faits));
      else if (!marquants.length) corps.push(par(run('Aucun fait marquant relevé sur la période.', { italics: true, color: g.LEGERE, size: 20 }), { spacing: { before: 80 } }));
    });
  }

  // Plus de page « MERCI » (19/12/2026) : une page de moins.

  // Pied de page : logo et identité de l'émetteur encadrée, date et numéro —
  // comme le modèle, sans le nom ni le logo du groupe (27/10/2026).
  const pied = new Footer({ children: [new Table({
    width: { size: UTILE, type: WidthType.DXA }, columnWidths: [1500, UTILE - 1500 - 3000, 3000],
    rows: [new TableRow({ children: [
      new TableCell({ borders: SANS_BORDURE, width: { size: 1500, type: WidthType.DXA }, children: [par(em.logo ? new ImageRun({ data: logo(), transformation: logoPx(90, 40) }) : run(''))] }),
      new TableCell({ borders: CADRE, verticalAlign: VerticalAlign.CENTER, width: { size: UTILE - 4500, type: WidthType.DXA }, children: [par(run(g.piedTexte(em), { size: 22 }), { alignment: AlignmentType.CENTER })] }),
      new TableCell({ borders: SANS_BORDURE, verticalAlign: VerticalAlign.CENTER, width: { size: 3000, type: WidthType.DXA }, children: [par([run('|  ' + g.dateCourte(jour) + '   |   ', { size: 20 }), new TextRun({ children: [PageNumber.CURRENT], font: g.POLICE, size: 20, color: g.TEXTE })], { alignment: AlignmentType.RIGHT })] }),
    ] })],
  })] });

  return new Document({
    creator: em.identite,
    title: g.TITRE_DOCUMENT(jour) + (P.libelle ? ' — ' + P.libelle : ''),
    sections: [{
      properties: { page: { size: { width: HAUTEUR, height: LARGEUR, orientation: PageOrientation.LANDSCAPE }, margin: { top: 500, bottom: 700, left: MARGE, right: MARGE, header: 300, footer: 250 } } },
      footers: { default: pied },
      children: corps,
    }],
  });
}

function cheminWord(racine, jour) {
  return path.join(racine, String(jour).slice(0, 7) + '.docx');
}

async function ecrireWord(racine, D, donnees) {
  const doc = construireWord(D, donnees);
  fs.mkdirSync(racine, { recursive: true });
  const chemin = cheminWord(racine, donnees.jour);
  fs.writeFileSync(chemin, await D.Packer.toBuffer(doc));
  g.reconstruireIndex(racine);
  return chemin;
}

module.exports = { construireWord, ecrireWord, cheminWord };

  });
  racine.SentiqPresentation1 = { faits: exiger('./faits-p1'), redaction: exiger('./redaction-p1'), rapport: exiger('./rapport-p1'), word: exiger('./rapport-p1-word'), horsSurete: exiger('./hors-surete') };
}(typeof self !== 'undefined' ? self : this));

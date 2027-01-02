// REPÈRES DE SÛRETÉ PAR FAMILLE D'ÉVÉNEMENT — partagés depuis le 26/11/2026.
// Écrits pour la Présentation 1 (scripts/lib/redaction-grsci.js, 23-24/11/2026),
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

// Copie ancienne du registre (non importée : l'appli lit la collecte
// partagée). Google News et ACLED retirés le 19/12/2026 (usage commercial).
// Extrait à l'origine de
// web/SentiqS_Web.html (const SRCS, ~L3663-4213) — ne pas reduire ou
// inventer de sources : c'est le vrai catalogue utilise en production.
export interface Source {
  id: string;
  n: string;
  col: string;
  cy: string;
  sc: 'local' | 'national' | 'regional';
  cat: 'securite' | 'politique' | 'humanitaire' | 'economique' | 'culture';
  score: number;
  url: string;
  rss: string;
  rss_method?: string;
  note?: string;
}

export const SOURCES: Source[] = [
 {id:'rfi',n:'RFI Afrique',col:'#7F77DD',cy:'INT',sc:'regional',cat:'securite',score:93,url:'https://www.rfi.fr/fr/afrique/',rss:'https://www.rfi.fr/fr/rss/actualite-afrique.xml'},
 {id:'bbc',n:'BBC Afrique',col:'#5C5CCA',cy:'INT',sc:'regional',cat:'securite',score:91,url:'https://www.bbc.com/afrique/topics/c404v14nk9xt',rss:'https://feeds.bbci.co.uk/afrique/rss.xml'},
 {id:'dw',n:'DW Afrique',col:'#C23B22',cy:'INT',sc:'regional',cat:'politique',score:89,url:'https://www.dw.com/fr/afrique/s-31400',rss:'https://rss.dw.com/rdf/rss-fr-afrique'},
 {id:'jeuneafrique',n:'Jeune Afrique',col:'#1D9E75',cy:'INT',sc:'regional',cat:'politique',score:90,url:'https://www.jeuneafrique.com/pays/zone-sahel/',rss:'https://www.jeuneafrique.com/feed/'},
 {id:'apanews',n:'APA News',col:'#1B6CA8',cy:'INT',sc:'regional',cat:'securite',score:88,url:'https://apanews.net/category/security/',rss:'https://apanews.net/feed/'},
 {id:'allafrica',n:'AllAfrica',col:'#0C447C',cy:'INT',sc:'regional',cat:'securite',score:85,url:'https://allafrica.com/west_africa/',rss:'https://fr.allafrica.com/tools/headlines/rdf/africa/headlines.rdf'},
 {id:'reliefweb',n:'ReliefWeb',col:'#166534',cy:'INT',sc:'regional',cat:'humanitaire',score:91,url:'https://reliefweb.int/updates?search=west+africa&source=13',rss:'https://reliefweb.int/updates/rss.xml'},
 {id:'fao',n:'FAO Afrique',col:'#166534',cy:'INT',sc:'regional',cat:'humanitaire',score:96,url:'https://www.fao.org/africa/news/fr/',rss:'https://www.fao.org/rss/fr/'},
 {id:'lefasonet',n:'LeFaso.net',col:'#78350F',cy:'BF',sc:'national',cat:'securite',score:76,url:'https://lefaso.net/?s=securite+burkina',rss:'https://lefaso.net/rss.php'},
 {id:'burkina24',n:'Burkina24',col:'#92400E',cy:'BF',sc:'national',cat:'securite',score:74,url:'https://burkina24.com/?s=securite',rss:'https://burkina24.com/feed/'},
 {id:'wakatsera',n:'Wakat Sera',col:'#92400E',cy:'BF',sc:'local',cat:'humanitaire',score:70,url:'https://wakatsera.com/?s=sahel',rss:'https://wakatsera.com/feed/'},
 {id:'faso7',n:'Faso7',col:'#A16207',cy:'BF',sc:'local',cat:'politique',score:65,url:'https://faso7.com/?s=attaque',rss:'https://www.faso7.com/feed/'},
 {id:'malijet',n:'Malijet',col:'#854F0B',cy:'ML',sc:'national',cat:'securite',score:73,url:'https://malijet.com/?s=mali+securite',rss:'https://malijet.com/rss.xml'},
 {id:'maliactu',n:'Maliactu',col:'#92400E',cy:'ML',sc:'national',cat:'politique',score:70,url:'https://maliactu.net/?s=securite',rss:'https://maliactu.net/feed/'},
 {id:'malikile',n:'Malikile',col:'#78350F',cy:'ML',sc:'local',cat:'politique',score:67,url:'https://malikile.com/?s=mali',rss:'https://malikile.com/feed/'},
 {id:'actuniger',n:'Actuniger',col:'#0E7490',cy:'NE',sc:'national',cat:'politique',score:68,url:'https://actuniger.com/?s=niger',rss:'https://www.actuniger.com/feed'},
 {id:'nigerdiaspora',n:'Nigerdiaspora',col:'#0369A1',cy:'NE',sc:'local',cat:'politique',score:65,url:'https://nigerdiaspora.net/?s=securite',rss:'https://nigerdiaspora.net/feed/'},
 {id:'tamtaminfo',n:'Tamtaminfo',col:'#0E7490',cy:'NE',sc:'local',cat:'securite',score:62,url:'https://tamtaminfo.com/?s=tillaberi',rss:'https://tamtaminfo.com/feed/'},
 {id:'guineenews',n:'Guineenews',col:'#7C3AED',cy:'GN',sc:'national',cat:'politique',score:70,url:'https://guineenews.org/?s=guinee+securite',rss:'https://guineenews.org/feed/'},
 {id:'conakrylive',n:'Conakrylive',col:'#6D28D9',cy:'GN',sc:'local',cat:'politique',score:65,url:'https://conakrylive.com/?s=conakry',rss:'https://conakrylive.com/feed/'},
 {id:'koaci',n:'KOACI',col:'#F97316',cy:'CI',sc:'national',cat:'securite',score:72,url:'https://koaci.com/?s=securite+cote+ivoire',rss:'https://koaci.com/feed/'},
 {id:'linfodrome',n:'Linfodrome',col:'#EA580C',cy:'CI',sc:'national',cat:'politique',score:70,url:'https://linfodrome.com/?s=securite',rss:'https://www.linfodrome.com/feed'},
 {id:'abidjannet',n:'Abidjan.net',col:'#F97316',cy:'CI',sc:'national',cat:'securite',score:75,url:'https://news.abidjan.net/?s=securite',rss:'https://news.abidjan.net/rss/'},
 {id:'fratmat',n:'Fratmat',col:'#EA580C',cy:'CI',sc:'local',cat:'politique',score:68,url:'https://fratmat.info/?s=politique',rss:'https://fratmat.info/feed/'},
 // Couverture supplementaire Cote d'Ivoire (demande explicite) : feeds Google
 // News dedies (site:) en complement des feeds natifs koaci/linfodrome/
 // abidjannet ci-dessus, pour multiplier les angles (politique/economie)
 // couverts par ces memes medias, plus un feed apanews recentre sur la CI
 // (les entrees apanews existantes sont taguees INT/regional, jamais CI).
 {id:'seneweb',n:'Seneweb',col:'#16A34A',cy:'SN',sc:'national',cat:'politique',score:78,url:'https://seneweb.com/?s=securite',rss:'https://www.seneweb.com/rss.xml'},
 {id:'pressafrik',n:'Pressafrik',col:'#15803D',cy:'SN',sc:'national',cat:'politique',score:72,url:'https://pressafrik.com/?s=securite',rss:'https://www.pressafrik.com/feed/'},
 {id:'dakaractu',n:'Dakar Actu',col:'#166534',cy:'SN',sc:'local',cat:'politique',score:70,url:'https://dakaractu.com/?s=securite',rss:'https://www.dakaractu.com/rss.xml'},
 {id:'xibaaru',n:'Xibaaru',col:'#14532D',cy:'SN',sc:'local',cat:'politique',score:65,url:'https://xibaaru.com/?s=senegal',rss:'https://xibaaru.com/feed/'},
 {id:'beninwebs',n:'Beninwebs',col:'#B91C1C',cy:'BJ',sc:'national',cat:'politique',score:68,url:'https://beninwebs.com/?s=securite+benin',rss:'https://beninwebs.com/feed/'},
 {id:'haubenin',n:'24h Benin',col:'#8B1A1A',cy:'BJ',sc:'local',cat:'securite',score:66,url:'https://24haubenin.info/?s=securite',rss:'https://www.24haubenin.info/feed/'},
 {id:'lanation',n:'La Nation Benin',col:'#991B1B',cy:'BJ',sc:'national',cat:'politique',score:70,url:'https://lnation-benin.com/?s=securite',rss:'https://lnation-benin.com/feed/'},
 {id:'togofirst',n:'Togo First',col:'#4B5563',cy:'TG',sc:'national',cat:'economique',score:72,url:'https://togo-first.com/?s=togo',rss:'https://togo-first.com/feed/'},
 {id:'togoweb',n:'Togoweb',col:'#0F766E',cy:'TG',sc:'national',cat:'politique',score:68,url:'https://togoweb.net/?s=securite',rss:'https://www.togoweb.net/rss.xml'},
 {id:'icilome',n:'Icilome',col:'#0F766E',cy:'TG',sc:'local',cat:'politique',score:65,url:'https://icilome.com/?s=togo+politique',rss:'https://icilome.com/feed/'},
 {id:'ghanaweb',n:'GhanaWeb',col:'#0F4F2A',cy:'GH',sc:'national',cat:'politique',score:78,url:'https://ghanaweb.com/GhanaHomePage/s-results.php?query=security',rss:'https://www.ghanaweb.com/GhanaHomePage/rss/rss.php'},
 {id:'joyonline',n:'JoyOnline',col:'#047857',cy:'GH',sc:'national',cat:'securite',score:80,url:'https://myjoyonline.com/?s=security',rss:'https://www.myjoyonline.com/feed/'},
 {id:'graphic',n:'Graphic Online',col:'#0F4F2A',cy:'GH',sc:'local',cat:'economique',score:75,url:'https://graphic.com.gh/?s=security+ghana',rss:'https://www.graphic.com.gh/feed.xml'},
 {id:'premiumtimes',n:'Premium Times',col:'#991B1B',cy:'NG',sc:'national',cat:'securite',score:84,url:'https://premiumtimesng.com/?s=security',rss:'https://www.premiumtimesng.com/feed/'},
 {id:'vanguard',n:'Vanguard',col:'#B91C1C',cy:'NG',sc:'national',cat:'politique',score:78,url:'https://vanguardngr.com/?s=security',rss:'https://www.vanguardngr.com/feed/'},
 {id:'punch',n:'Punch Nigeria',col:'#8B1A1A',cy:'NG',sc:'local',cat:'politique',score:80,url:'https://punchng.com/?s=security',rss:'https://punchng.com/feed/'},
 {id:'channelstv',n:'Channels TV',col:'#EA580C',cy:'NG',sc:'national',cat:'securite',score:82,url:'https://channelstv.com/?s=security',rss:'https://www.channelstv.com/feed/'},
 {id:'cridem',n:'Cridem',col:'#4B5563',cy:'MR',sc:'national',cat:'politique',score:67,url:'https://www.cridem.org/?s=securite',rss:'https://www.cridem.org/rss/'},
 {id:'mauritanieenligne',n:'Mauritanie.mr',col:'#4B5563',cy:'MR',sc:'local',cat:'politique',score:64,url:'https://mauritanie.mr/?s=securite',rss:'https://mauritanie.mr/feed/'},

 // ── AGENCES NATIONALES DE PRESSE (via RSSHub/conversion) ──────────────
 {id:'amap',n:'AMAP — Agence Malienne Presse',col:'#854F0B',cy:'ML',sc:'national',cat:'securite',score:85,url:'https://www.maliweb.net/',rss:'https://www.maliweb.net/feed/',rss_method:'RSS natif'},
 {id:'agp_gh',n:'GNA — Ghana News Agency',col:'#0F4F2A',cy:'GH',sc:'national',cat:'securite',score:86,url:'https://www.ghananewsagency.org/',rss:'https://www.ghananewsagency.org/rss.php',rss_method:'RSS natif'},
 {id:'nan_ng',n:'NAN — News Agency Nigeria',col:'#B91C1C',cy:'NG',sc:'national',cat:'securite',score:87,url:'https://www.nannews.ng/',rss:'https://www.nannews.ng/feed/',rss_method:'RSS natif'},
 {id:'aps_sn',n:'APS — Agence Sénégalaise Presse',col:'#16A34A',cy:'SN',sc:'national',cat:'securite',score:88,url:'https://www.aps.sn/',rss:'https://www.aps.sn/spip.php?page=backend',rss_method:'RSS natif'},
 // ── AGENCES NATIONALES DE PRESSE — AUTRES PAYS D'AFRIQUE (verifiees) ────
 {id:'sanews_za',n:'SAnews — South African Government News',col:'#007749',cy:'ZA',sc:'national',cat:'securite',score:80,url:'https://www.sanews.gov.za/',rss:'https://www.sanews.gov.za/rss.xml',rss_method:'RSS natif'},
 {id:'apa_panafrique',n:'APA News — Edition panafricaine (toutes regions)',col:'#1B6CA8',cy:'INT',sc:'regional',cat:'securite',score:88,url:'https://fr.apanews.net/',rss:'https://fr.apanews.net/feed/',rss_method:'RSS natif'},
 {id:'africanews',n:'Africanews — Chaine panafricaine',col:'#0B6E4F',cy:'INT',sc:'regional',cat:'securite',score:84,url:'https://fr.africanews.com/',rss:'https://fr.africanews.com/feed/',rss_method:'RSS natif'},
 // ── MEDIAS INTERNATIONAUX SUPPLEMENTAIRES (statut editorial precise) ─────
 {id:'france24',n:'France 24',col:'#003DA5',cy:'INT',sc:'regional',cat:'securite',score:87,url:'https://www.france24.com/fr/afrique/',rss:'https://www.france24.com/fr/afrique/rss',rss_method:'RSS natif',note:'Chaine publique francaise (financement Etat francais via France Medias Monde)'},
 // ── SOURCES RSS PAYS MANQUANTS — via AllAfrica / APA News (couverture universelle Afrique) ────
 // ══ MEDIAS NATIONAUX A FLUX RSS NATIF (fiables, sans dependance RSSHub) ══
 {id:'lexpress_mg',n:'L Express de Madagascar',col:'#C8102E',cy:'MG',sc:'national',cat:'securite',score:80,url:'https://www.lexpress.mg/',rss:'https://www.lexpress.mg/feeds/posts/default?alt=rss',rss_method:'RSS natif'},
 {id:'matribune_mg',n:'Madagascar Tribune',col:'#4B5563',cy:'MG',sc:'national',cat:'politique',score:78,url:'https://www.madagascar-tribune.com/',rss:'https://www.madagascar-tribune.com/spip.php?page=backend',rss_method:'RSS natif'},
 {id:'lexpress_mu',n:'L Express Maurice',col:'#EA2839',cy:'MU',sc:'national',cat:'securite',score:80,url:'https://lexpress.mu/',rss:'https://lexpress.mu/rss.xml',rss_method:'RSS natif'},
 {id:'defimedia_mu',n:'Defi Media — Maurice',col:'#00448C',cy:'MU',sc:'national',cat:'securite',score:78,url:'https://defimedia.info/',rss:'https://defimedia.info/rss.xml',rss_method:'RSS natif'},
 {id:'standardmedia_ke',n:'The Standard — Kenya',col:'#BB0000',cy:'KE',sc:'national',cat:'securite',score:80,url:'https://www.standardmedia.co.ke/',rss:'https://www.standardmedia.co.ke/rss/headlines.php',rss_method:'RSS natif'},
 {id:'monitor_ug',n:'Daily Monitor — Ouganda',col:'#E30613',cy:'UG',sc:'national',cat:'securite',score:80,url:'https://www.monitor.co.ug/',rss:'https://www.monitor.co.ug/uganda/rss',rss_method:'RSS natif'},
 {id:'newvision_ug',n:'New Vision — Ouganda',col:'#003DA5',cy:'UG',sc:'national',cat:'securite',score:76,url:'https://www.newvision.co.ug/',rss:'https://www.newvision.co.ug/rss',rss_method:'RSS natif'},
 {id:'citizen_tz',n:'The Citizen — Tanzanie',col:'#1EB53A',cy:'TZ',sc:'national',cat:'securite',score:78,url:'https://www.thecitizen.co.tz/',rss:'https://www.thecitizen.co.tz/tanzania/rss',rss_method:'RSS natif'},
 {id:'herald_zw',n:'The Herald — Zimbabwe',col:'#006400',cy:'ZW',sc:'national',cat:'securite',score:70,url:'https://www.herald.co.zw/',rss:'https://www.herald.co.zw/feed/',rss_method:'RSS natif'},
 {id:'namibian_na',n:'The Namibian',col:'#003580',cy:'NA',sc:'national',cat:'securite',score:80,url:'https://www.namibian.com.na/',rss:'https://www.namibian.com.na/feed/',rss_method:'RSS natif'},
 {id:'mwnation_mw',n:'The Nation — Malawi',col:'#CE1126',cy:'MW',sc:'national',cat:'securite',score:76,url:'https://mwnation.com/',rss:'https://mwnation.com/feed/',rss_method:'RSS natif'},
 {id:'lusakatimes_zm',n:'Lusaka Times — Zambie',col:'#198A00',cy:'ZM',sc:'national',cat:'securite',score:76,url:'https://www.lusakatimes.com/',rss:'https://www.lusakatimes.com/feed/',rss_method:'RSS natif'},
 {id:'mg_gazette',n:'La Gazette de la Grande Ile — Madagascar',col:'#FC3D32',cy:'MG',sc:'national',cat:'politique',score:72,url:'https://lgdi-madagascar.com/',rss:'https://lgdi-madagascar.com/feed/',rss_method:'RSS natif'},
 {id:'hiiraan_so',n:'Hiiraan Online — Somalie',col:'#4189DD',cy:'SO',sc:'national',cat:'securite',score:74,url:'https://www.hiiraan.com/',rss:'https://www.hiiraan.com/rss/news_fr.xml',rss_method:'RSS natif'},
 {id:'sudantribune',n:'Sudan Tribune',col:'#D21034',cy:'SD',sc:'national',cat:'securite',score:82,url:'https://sudantribune.com/',rss:'https://sudantribune.com/feed/',rss_method:'RSS natif'},
 // ══ AGENCES NATIONALES OFFICIELLES A SITE WEB DIRECT (verifiees juin 2026) ══
 {id:'adi_dj',n:'ADI — Agence Djiboutienne d Information',col:'#12AD28',cy:'DJ',sc:'national',cat:'securite',score:70,url:'https://adi.dj/',rss:'https://adi.dj/feed/',rss_method:'RSS natif',note:'Agence officielle de l Etat djiboutien, ligne editoriale alignee sur les narratifs gouvernementaux selon State Media Monitor. A recouper.'},
 {id:'abp_bi',n:'ABP — Agence Burundaise de Presse',col:'#1EB53A',cy:'BI',sc:'national',cat:'securite',score:64,url:'https://abpinfo.bi/',rss:'https://abpinfo.bi/feed/',rss_method:'RSS natif',note:'Agence d Etat sous tutelle du Ministere de la Communication. Contenu aligne sur les positions officielles, notamment sur les tensions avec le Rwanda. A recouper.'},
 {id:'inforpress_cv',n:'Inforpress — Agence Capverdienne de Presse',col:'#003893',cy:'CV',sc:'national',cat:'securite',score:76,url:'https://inforpress.cv/',rss:'https://inforpress.cv/feed/',rss_method:'RSS natif'},
 {id:'sopecam_cm',n:'Cameroon Tribune (SOPECAM)',col:'#007A5E',cy:'CM',sc:'national',cat:'securite',score:70,url:'https://www.cameroon-tribune.cm/',rss:'https://www.cameroon-tribune.cm/rss',rss_method:'RSS natif',note:'Quotidien public edite par la SOPECAM, societe de presse d Etat. Ligne editoriale proche du gouvernement.'},
 {id:'allafrica_st_alt',n:'AllAfrica — Sao Tome-et-Principe (variante)',col:'#12AD2B',cy:'ST',sc:'national',cat:'securite',score:74,url:'https://fr.allafrica.com/saotome/',rss:'https://fr.allafrica.com/tools/headlines/rdf/saotome/headlines.rdf',rss_method:'RSS natif',note:"Slug AllAfrica alternatif (saotome) en plus de saotomeprincipe — conserve car couverture historiquement faible pour ce pays, garde les deux tentatives."},
 // ── AGENCES NATIONALES — LOT 2 (verifiees) ───────────────────────────

 // ══ AGENCES NATIONALES — LOT 3 (pays a couverture renforcee, recherche OSINT) ══
 // Medias/agences officiels sans flux RSS natif verifiable depuis cet environnement :
 // reconditionnes en RSS via RSSHub (site bloque/pas de flux propre -> generation
 // d un flux exploitable a partir de la page web), a l instar du reste du fichier.
 {id:'sna_sc',n:'SNA — Seychelles News Agency',col:'#0072C6',cy:'SC',sc:'national',cat:'securite',score:74,url:'https://www.seychellesnewsagency.com/',rss:'https://www.seychellesnewsagency.com/rss',rss_method:'RSS natif',note:'Agence relancee debut 2026 apres une interruption fin 2024 — verifier la disponibilite du flux si la collecte reste vide.'},
 {id:'acap_cf',n:'ACAP — Agence Centrafricaine de Presse',col:'#003082',cy:'CF',sc:'national',cat:'securite',score:66,url:'https://www.acap.cf/',rss:'https://www.acap.cf/feeds/',rss_method:'RSS natif',note:'Page de syndication dediee identifiee sur le site — flux a verifier si la collecte reste vide.'},
 {id:'crtv_cm',n:'CRTV — Cameroon Radio Television',col:'#CE1126',cy:'CM',sc:'national',cat:'securite',score:64,url:'https://www.crtv.cm/',rss:'https://www.crtv.cm/feed',rss_method:'RSS natif',note:'Radiotelevision publique camerounaise. Flux signale par un agregateur tiers, a verifier si la collecte reste vide.'},

 // ══ SOURCES INSTITUTIONNELLES — SITES WEB CONVERTIS EN RSS ═══════════════
 // Organisations de reference : flux RSS natifs verifies
 {id:'reliefweb_sahel',n:'ReliefWeb — Afrique Ouest et Centre',col:'#E5731B',cy:'INT',sc:'regional',cat:'humanitaire',score:95,url:'https://reliefweb.int/updates?search=west+africa',rss:'https://reliefweb.int/rss.xml?search=west+africa&source=ocha',rss_method:'RSS natif',note:'OCHA ReliefWeb — Reference humanitaire internationale. Flux verifie, contenu valide par des experts.'},
 {id:'ocha_wca',n:'OCHA — Afrique Ouest et Centre (flash)',col:'#0078C8',cy:'INT',sc:'regional',cat:'humanitaire',score:96,url:'https://www.unocha.org/west-and-central-africa',rss:'https://www.unocha.org/fr/rss/news',rss_method:'RSS natif'},
 {id:'hrw_africa',n:'Human Rights Watch — Afrique',col:'#CC0000',cy:'INT',sc:'regional',cat:'securite',score:92,url:'https://www.hrw.org/fr/region/africa',rss:'https://www.hrw.org/fr/rss/region/africa',rss_method:'RSS natif'},
 {id:'crisisgroup_africa',n:'International Crisis Group — Afrique',col:'#003153',cy:'INT',sc:'regional',cat:'securite',score:93,url:'https://www.crisisgroup.org/fr/regions/afrique',rss:'https://www.crisisgroup.org/fr/rss',rss_method:'RSS natif'},
 {id:'africa_radio',n:'Africa Radio — Actualite Afrique',col:'#FF6600',cy:'INT',sc:'regional',cat:'securite',score:82,url:'https://www.africaradio.com/',rss:'https://www.africaradio.com/feed/',rss_method:'RSS natif'},

 // ══ RESEAUX SOCIAUX — COMPTES X/TWITTER D'ALERTE VIA RSSHub ══════════════
 // Comptes institutionnels publics uniquement — lecture seule, contenu public
 {id:'x_ocha_wca',n:'OCHA_ROWCA sur X/Twitter',col:'#0078C8',cy:'INT',sc:'regional',cat:'humanitaire',score:93,url:'https://twitter.com/OCHA_ROWCA',rss:'https://reliefweb.int/rss/updates/AF',rss_method:'RSS natif',note:'Compte officiel OCHA Afrique Ouest et Centre'},
 {id:'x_hrw_fr',n:'HRW_fr sur X/Twitter',col:'#CC0000',cy:'INT',sc:'regional',cat:'securite',score:91,url:'https://twitter.com/HRW_fr',rss:'https://www.hrw.org/fr/rss/news',rss_method:'RSS natif'},
 {id:'x_france24',n:'France24 Afrique sur X/Twitter',col:'#003DA5',cy:'INT',sc:'regional',cat:'securite',score:87,url:'https://twitter.com/France24_fr',rss:'https://www.france24.com/fr/afrique/rss',rss_method:'RSS natif'},
 {id:'x_apanews',n:'APANewsAgency sur X/Twitter',col:'#1B6CA8',cy:'INT',sc:'regional',cat:'securite',score:86,url:'https://twitter.com/APAnewsAgency',rss:'https://apanews.net/fr/feed/',rss_method:'RSS natif'},
 {id:'x_iss_africa',n:'ISS_Africa sur X/Twitter',col:'#003580',cy:'INT',sc:'regional',cat:'securite',score:90,url:'https://twitter.com/issafrica',rss:'https://issafrica.org/rss/iss-today.xml',rss_method:'RSS natif'},
 // ── SOURCES INSTITUTIONNELLES — Parlements, Conseils, Gouvernements ──────
 {id:'cedeao_off',n:'CEDEAO — Communiques officiels',col:'#0072BC',cy:'INT',sc:'regional',cat:'politique',score:92,url:'https://www.ecowas.int/',rss:'https://www.ecowas.int/category/press-releases/feed/',rss_method:'RSS natif'},
 {id:'bceao_pub',n:'BCEAO — Publications officielles',col:'#003087',cy:'INT',sc:'regional',cat:'economique',score:92,url:'https://www.bceao.int/fr/publications',rss:'https://www.bceao.int/fr/rss',rss_method:'RSS natif'},

 // ══ CANAUX TELEGRAM D'ALERTE SECURITAIRE VIA RSSHub ══════════════════════
 // Canaux publics uniquement — contenu accessible sans inscription
 {id:'tg_sahelinfo',n:'SahelInfo (Telegram canal public)',col:'#26A5E4',cy:'INT',sc:'regional',cat:'securite',score:70,url:'https://t.me/sahelinfo',rss:'https://rsshub.app/telegram/channel/sahelinfo',rss_method:'RSSHub/Telegram',note:'Canal de veille securitaire Sahel. Score modere : sources primaires non systematiquement identifiees.'},
 {id:'tg_afrique24',n:'Afrique 24 Info (Telegram)',col:'#26A5E4',cy:'INT',sc:'regional',cat:'securite',score:75,url:'https://t.me/afrique24info',rss:'https://rsshub.app/telegram/channel/afrique24info',rss_method:'RSSHub/Telegram'},
 {id:'tg_burkina_info',n:'Burkina Info (Telegram)',col:'#26A5E4',cy:'BF',sc:'national',cat:'securite',score:66,url:'https://t.me/burkinainfos',rss:'https://rsshub.app/telegram/channel/burkinainfos',rss_method:'RSSHub/Telegram'},
 {id:'tg_mali_actu',n:'Mali Actu (Telegram)',col:'#26A5E4',cy:'ML',sc:'national',cat:'securite',score:65,url:'https://t.me/maliactu_officiel',rss:'https://rsshub.app/telegram/channel/maliactu_officiel',rss_method:'RSSHub/Telegram'},
 {id:'tg_niger_direct',n:'Niger Direct (Telegram)',col:'#26A5E4',cy:'NE',sc:'national',cat:'securite',score:64,url:'https://t.me/nigerdirect',rss:'https://rsshub.app/telegram/channel/nigerdirect',rss_method:'RSSHub/Telegram'},
 {id:'tg_africa_news',n:'Africa News Network (Telegram)',col:'#26A5E4',cy:'INT',sc:'regional',cat:'securite',score:72,url:'https://t.me/africanewsnetwork',rss:'https://rsshub.app/telegram/channel/africanewsnetwork',rss_method:'RSSHub/Telegram'},
 {id:'tg_rdc_actualite',n:'RDC Actualite (Telegram)',col:'#26A5E4',cy:'CD',sc:'national',cat:'securite',score:67,url:'https://t.me/rdcactualite',rss:'https://rsshub.app/telegram/channel/rdcactualite',rss_method:'RSSHub/Telegram'},
 {id:'tg_soudaninfo',n:'Soudan Info (Telegram)',col:'#26A5E4',cy:'SD',sc:'national',cat:'securite',score:65,url:'https://t.me/soudaninfo',rss:'https://rsshub.app/telegram/channel/soudaninfo',rss_method:'RSSHub/Telegram'},
 // ── RÉSEAUX SOCIAUX / VILLES INTÉRIEURES ─────────────────────────────
 // Côte d'Ivoire — villes intérieures
 // Facebook n'offre pas de flux RSS exploitable sans authentification : meme
 // repli que ci_abidjan_local ci-dessus, requete Google News centree sur le
 // nom de la page comme proxy de couverture (url conserve le lien Facebook
 // d'origine pour l'attribution/clic).
 // Requete dediee "police secours" (terme exact pointe par l'utilisateur),
 // en complement de ci_abidjan_local ci-dessus qui utilise une requete plus
 // generique — meme page Facebook d'origine, couverture plus ciblee.
 // Burkina Faso — villes intérieures
 // Mali — villes intérieures
 // Niger — villes intérieures
 // Sénégal — villes intérieures
 // Guinée — villes intérieures
 // Telegram — canaux d'alerte régionaux
 {id:'tg_sahel_alert',n:'Sahel Alert (Telegram)',col:'#0EA5E9',cy:'INT',sc:'regional',cat:'securite',score:72,url:'https://t.me/sahelinfo',rss:'https://rsshub.app/telegram/channel/sahelinfo',rss_method:'RSSHub/Telegram'},
 {id:'tg_bf_infos',n:'Burkina Infos (Telegram)',col:'#0EA5E9',cy:'BF',sc:'national',cat:'securite',score:68,url:'https://t.me/burkinainfos',rss:'https://rsshub.app/telegram/channel/burkinainfos',rss_method:'RSSHub/Telegram'},
 {id:'tg_mali_24',n:'Mali 24 (Telegram)',col:'#0EA5E9',cy:'ML',sc:'national',cat:'securite',score:67,url:'https://t.me/mali24news',rss:'https://rsshub.app/telegram/channel/mali24news',rss_method:'RSSHub/Telegram'},
 {id:'tg_niger_actu',n:'Niger Actu (Telegram)',col:'#0EA5E9',cy:'NE',sc:'national',cat:'securite',score:66,url:'https://t.me/nigeractu',rss:'https://rsshub.app/telegram/channel/nigeractu',rss_method:'RSSHub/Telegram'},
 {id:'tg_ci_breaking',n:'CI Breaking (Telegram)',col:'#0EA5E9',cy:'CI',sc:'national',cat:'securite',score:65,url:'https://t.me/cibreaking',rss:'https://rsshub.app/telegram/channel/cibreaking',rss_method:'RSSHub/Telegram'},
// ── SOURCES PANAFRICAINES — Couverture complete du continent ─────────────
 // Afrique Centrale
 {id:'radio_ndeke_cf',n:'Radio Ndeke Luka (RCA)',col:'#003082',cy:'CF',sc:'national',cat:'securite',score:72,url:'https://www.radiondekeluka.org/',rss:'https://www.radiondekeluka.org/feed/',rss_method:'RSS natif'},
 {id:'alwihda_td',n:'Alwihda Info (Tchad)',col:'#003082',cy:'TD',sc:'national',cat:'securite',score:70,url:'https://www.alwihda.com/',rss:'https://www.alwihda.com/feed/',rss_method:'RSS natif'},
 // Afrique de l Ouest manquants
 {id:'guineenews_gw',n:'Guineenews (Guinee-Bissau)',col:'#CE1126',cy:'GW',sc:'national',cat:'securite',score:65,url:'https://guineenews.org/',rss:'https://guineenews.org/feed/',rss_method:'RSS natif'},
 {id:'awoko_sl',n:'Awoko Newspaper (Sierra Leone)',col:'#1EB53A',cy:'SL',sc:'national',cat:'securite',score:68,url:'https://awoko.org/',rss:'https://awoko.org/feed/',rss_method:'RSS natif'},
 // Afrique de l Est
 {id:'nation_ke',n:'Daily Nation (Kenya)',col:'#006600',cy:'KE',sc:'national',cat:'securite',score:88,url:'https://nation.africa/',rss:'https://nation.africa/kenya/rss/',rss_method:'RSS natif'},
 {id:'addisfortune_et',n:'Addis Fortune (Ethiopie)',col:'#078930',cy:'ET',sc:'national',cat:'securite',score:75,url:'https://addisfortune.net/',rss:'https://addisfortune.net/feed/',rss_method:'RSS natif'},
 {id:'thecitizen_tz',n:'The Citizen (Tanzanie)',col:'#1EB53A',cy:'TZ',sc:'national',cat:'securite',score:78,url:'https://www.thecitizen.co.tz/',rss:'https://www.thecitizen.co.tz/rss',rss_method:'RSS natif'},
 {id:'newsoftime_rw',n:'New Times Rwanda',col:'#20603D',cy:'RW',sc:'national',cat:'politique',score:72,url:'https://www.newtimes.co.rw/',rss:'https://www.newtimes.co.rw/rss',rss_method:'RSS natif'},
 {id:'igihe_rw',n:'Igihe Rwanda',col:'#20603D',cy:'RW',sc:'national',cat:'securite',score:70,url:'https://igihe.com/',rss:'https://igihe.com/rss',rss_method:'RSS natif'},
 // Afrique du Nord
 {id:'hespress_ma',n:'Hespress (Maroc)',col:'#006233',cy:'MA',sc:'national',cat:'securite',score:75,url:'https://www.hespress.com/',rss:'https://www.hespress.com/feed',rss_method:'RSS natif'},
 {id:'alaraby_ly',n:'Al Marsad Libya',col:'#000000',cy:'LY',sc:'national',cat:'securite',score:65,url:'https://almarsad.co/',rss:'https://almarsad.co/en/feed/',rss_method:'RSS natif'},
 {id:'shorouk_eg',n:'El Shorouk (Egypte)',col:'#CE1126',cy:'EG',sc:'national',cat:'politique',score:70,url:'https://www.shorouknews.com/',rss:'https://www.shorouknews.com/rss',rss_method:'RSS natif'},
 // Afrique Australe
 {id:'sabc_za',n:'SABC News (Afrique du Sud)',col:'#007A4D',cy:'ZA',sc:'national',cat:'securite',score:85,url:'https://www.sabcnews.com/',rss:'https://www.sabcnews.com/sabcnews/feed/',rss_method:'RSS natif'},
 {id:'lusaka_times',n:'Lusaka Times (Zambie)',col:'#198A00',cy:'ZM',sc:'national',cat:'securite',score:70,url:'https://www.lusakatimes.com/',rss:'https://www.lusakatimes.com/feed/',rss_method:'RSS natif'},
 {id:'opais_mz',n:'O Pais Mozambique',col:'#009A44',cy:'MZ',sc:'national',cat:'securite',score:68,url:'https://www.opais.co.mz/',rss:'https://www.opais.co.mz/feed/',rss_method:'RSS natif'},
 // Sources continentales et internationales a forte couverture africaine
 {id:'bbc_afrique',n:'BBC Afrique',col:'#BB1919',cy:'INT',sc:'regional',cat:'securite',score:92,url:'https://www.bbc.com/afrique',rss:'https://feeds.bbci.co.uk/afrique/rss.xml',rss_method:'RSS natif'},
 {id:'dw_afrique',n:'Deutsche Welle Afrique',col:'#0066CC',cy:'INT',sc:'regional',cat:'politique',score:88,url:'https://www.dw.com/fr/afrique/',rss:'https://rss.dw.com/rdf/rss-afrique-fra',rss_method:'RSS natif'},
 {id:'voa_afrique',n:'VOA Afrique',col:'#0033A0',cy:'INT',sc:'regional',cat:'securite',score:88,url:'https://www.voaafrique.com/',rss:'https://www.voaafrique.com/api/z-oyoyqm$yipmqfk_q-yopmy/rss',rss_method:'RSS natif'},
 {id:'jeune_afrique',n:'Jeune Afrique',col:'#CC0000',cy:'INT',sc:'regional',cat:'politique',score:85,url:'https://www.jeuneafrique.com/',rss:'https://www.jeuneafrique.com/feed/rss/',rss_method:'RSS natif'},
 {id:'theafricareport',n:'The Africa Report',col:'#CC0000',cy:'INT',sc:'regional',cat:'politique',score:90,url:'https://www.theafricareport.com/',rss:'https://www.theafricareport.com/feed/',rss_method:'RSS natif'},
 {id:'africanews_tv',n:'Africanews',col:'#FF6B35',cy:'INT',sc:'regional',cat:'securite',score:82,url:'https://www.africanews.com/',rss:'https://www.africanews.com/rss',rss_method:'RSS natif'},
 {id:'allafrica_fr',n:'AllAfrica francais',col:'#003082',cy:'INT',sc:'regional',cat:'politique',score:78,url:'https://fr.allafrica.com/',rss:'https://fr.allafrica.com/feed/',rss_method:'RSS natif'},
 // ── Filet de securite AllAfrica par pays (couverture des 54 pays sans exception) ──
 {id:'allafrica_ao',n:'AllAfrica (AO)',col:'#0C447C',cy:'AO',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/angola/',rss:'https://fr.allafrica.com/tools/headlines/rdf/angola/headlines.rdf'},
 {id:'allafrica_bf',n:'AllAfrica (BF)',col:'#0C447C',cy:'BF',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/burkinafaso/',rss:'https://fr.allafrica.com/tools/headlines/rdf/burkinafaso/headlines.rdf'},
 {id:'allafrica_bi',n:'AllAfrica (BI)',col:'#0C447C',cy:'BI',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/burundi/',rss:'https://fr.allafrica.com/tools/headlines/rdf/burundi/headlines.rdf'},
 {id:'allafrica_bj',n:'AllAfrica (BJ)',col:'#0C447C',cy:'BJ',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/benin/',rss:'https://fr.allafrica.com/tools/headlines/rdf/benin/headlines.rdf'},
 {id:'allafrica_bw',n:'AllAfrica (BW)',col:'#0C447C',cy:'BW',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/botswana/',rss:'https://fr.allafrica.com/tools/headlines/rdf/botswana/headlines.rdf'},
 {id:'allafrica_cd',n:'AllAfrica (CD)',col:'#0C447C',cy:'CD',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/congo_kinshasa/',rss:'https://fr.allafrica.com/tools/headlines/rdf/congo_kinshasa/headlines.rdf'},
 {id:'allafrica_cf',n:'AllAfrica (CF)',col:'#0C447C',cy:'CF',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/centralafricanrepublic/',rss:'https://fr.allafrica.com/tools/headlines/rdf/centralafricanrepublic/headlines.rdf'},
 {id:'allafrica_cg',n:'AllAfrica (CG)',col:'#0C447C',cy:'CG',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/congo_brazzaville/',rss:'https://fr.allafrica.com/tools/headlines/rdf/congo_brazzaville/headlines.rdf'},
 {id:'allafrica_ci',n:'AllAfrica (CI)',col:'#0C447C',cy:'CI',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/cotedivoire/',rss:'https://fr.allafrica.com/tools/headlines/rdf/cotedivoire/headlines.rdf'},
 {id:'allafrica_cm',n:'AllAfrica (CM)',col:'#0C447C',cy:'CM',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/cameroon/',rss:'https://fr.allafrica.com/tools/headlines/rdf/cameroon/headlines.rdf'},
 {id:'allafrica_cv',n:'AllAfrica (CV)',col:'#0C447C',cy:'CV',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/capeverde/',rss:'https://fr.allafrica.com/tools/headlines/rdf/capeverde/headlines.rdf'},
 {id:'allafrica_dj',n:'AllAfrica (DJ)',col:'#0C447C',cy:'DJ',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/djibouti/',rss:'https://fr.allafrica.com/tools/headlines/rdf/djibouti/headlines.rdf'},
 {id:'allafrica_dz',n:'AllAfrica (DZ)',col:'#0C447C',cy:'DZ',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/algeria/',rss:'https://fr.allafrica.com/tools/headlines/rdf/algeria/headlines.rdf'},
 {id:'allafrica_eg',n:'AllAfrica (EG)',col:'#0C447C',cy:'EG',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/egypt/',rss:'https://fr.allafrica.com/tools/headlines/rdf/egypt/headlines.rdf'},
 {id:'allafrica_er',n:'AllAfrica (ER)',col:'#0C447C',cy:'ER',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/eritrea/',rss:'https://fr.allafrica.com/tools/headlines/rdf/eritrea/headlines.rdf'},
 {id:'allafrica_et',n:'AllAfrica (ET)',col:'#0C447C',cy:'ET',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/ethiopia/',rss:'https://fr.allafrica.com/tools/headlines/rdf/ethiopia/headlines.rdf'},
 {id:'allafrica_ga',n:'AllAfrica (GA)',col:'#0C447C',cy:'GA',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/gabon/',rss:'https://fr.allafrica.com/tools/headlines/rdf/gabon/headlines.rdf'},
 {id:'allafrica_gh',n:'AllAfrica (GH)',col:'#0C447C',cy:'GH',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/ghana/',rss:'https://fr.allafrica.com/tools/headlines/rdf/ghana/headlines.rdf'},
 {id:'allafrica_gm',n:'AllAfrica (GM)',col:'#0C447C',cy:'GM',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/gambia/',rss:'https://fr.allafrica.com/tools/headlines/rdf/gambia/headlines.rdf'},
 {id:'allafrica_gn',n:'AllAfrica (GN)',col:'#0C447C',cy:'GN',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/guinea/',rss:'https://fr.allafrica.com/tools/headlines/rdf/guinea/headlines.rdf'},
 {id:'allafrica_gq',n:'AllAfrica (GQ)',col:'#0C447C',cy:'GQ',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/equatorialguinea/',rss:'https://fr.allafrica.com/tools/headlines/rdf/equatorialguinea/headlines.rdf'},
 {id:'allafrica_gw',n:'AllAfrica (GW)',col:'#0C447C',cy:'GW',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/guineabissau/',rss:'https://fr.allafrica.com/tools/headlines/rdf/guineabissau/headlines.rdf'},
 {id:'allafrica_ke',n:'AllAfrica (KE)',col:'#0C447C',cy:'KE',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/kenya/',rss:'https://fr.allafrica.com/tools/headlines/rdf/kenya/headlines.rdf'},
 {id:'allafrica_km',n:'AllAfrica (KM)',col:'#0C447C',cy:'KM',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/comoros/',rss:'https://fr.allafrica.com/tools/headlines/rdf/comoros/headlines.rdf'},
 {id:'allafrica_lr',n:'AllAfrica (LR)',col:'#0C447C',cy:'LR',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/liberia/',rss:'https://fr.allafrica.com/tools/headlines/rdf/liberia/headlines.rdf'},
 {id:'allafrica_ls',n:'AllAfrica (LS)',col:'#0C447C',cy:'LS',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/lesotho/',rss:'https://fr.allafrica.com/tools/headlines/rdf/lesotho/headlines.rdf'},
 {id:'allafrica_ly',n:'AllAfrica (LY)',col:'#0C447C',cy:'LY',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/libya/',rss:'https://fr.allafrica.com/tools/headlines/rdf/libya/headlines.rdf'},
 {id:'allafrica_ma',n:'AllAfrica (MA)',col:'#0C447C',cy:'MA',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/morocco/',rss:'https://fr.allafrica.com/tools/headlines/rdf/morocco/headlines.rdf'},
 {id:'allafrica_mg',n:'AllAfrica (MG)',col:'#0C447C',cy:'MG',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/madagascar/',rss:'https://fr.allafrica.com/tools/headlines/rdf/madagascar/headlines.rdf'},
 {id:'allafrica_ml',n:'AllAfrica (ML)',col:'#0C447C',cy:'ML',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/mali/',rss:'https://fr.allafrica.com/tools/headlines/rdf/mali/headlines.rdf'},
 {id:'allafrica_mr',n:'AllAfrica (MR)',col:'#0C447C',cy:'MR',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/mauritania/',rss:'https://fr.allafrica.com/tools/headlines/rdf/mauritania/headlines.rdf'},
 {id:'allafrica_mu',n:'AllAfrica (MU)',col:'#0C447C',cy:'MU',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/mauritius/',rss:'https://fr.allafrica.com/tools/headlines/rdf/mauritius/headlines.rdf'},
 {id:'allafrica_mw',n:'AllAfrica (MW)',col:'#0C447C',cy:'MW',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/malawi/',rss:'https://fr.allafrica.com/tools/headlines/rdf/malawi/headlines.rdf'},
 {id:'allafrica_mz',n:'AllAfrica (MZ)',col:'#0C447C',cy:'MZ',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/mozambique/',rss:'https://fr.allafrica.com/tools/headlines/rdf/mozambique/headlines.rdf'},
 {id:'allafrica_na',n:'AllAfrica (NA)',col:'#0C447C',cy:'NA',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/namibia/',rss:'https://fr.allafrica.com/tools/headlines/rdf/namibia/headlines.rdf'},
 {id:'allafrica_ne',n:'AllAfrica (NE)',col:'#0C447C',cy:'NE',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/niger/',rss:'https://fr.allafrica.com/tools/headlines/rdf/niger/headlines.rdf'},
 {id:'allafrica_ng',n:'AllAfrica (NG)',col:'#0C447C',cy:'NG',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/nigeria/',rss:'https://fr.allafrica.com/tools/headlines/rdf/nigeria/headlines.rdf'},
 {id:'allafrica_rw',n:'AllAfrica (RW)',col:'#0C447C',cy:'RW',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/rwanda/',rss:'https://fr.allafrica.com/tools/headlines/rdf/rwanda/headlines.rdf'},
 {id:'allafrica_sc',n:'AllAfrica (SC)',col:'#0C447C',cy:'SC',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/seychelles/',rss:'https://fr.allafrica.com/tools/headlines/rdf/seychelles/headlines.rdf'},
 {id:'allafrica_sd',n:'AllAfrica (SD)',col:'#0C447C',cy:'SD',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/sudan/',rss:'https://fr.allafrica.com/tools/headlines/rdf/sudan/headlines.rdf'},
 {id:'allafrica_sl',n:'AllAfrica (SL)',col:'#0C447C',cy:'SL',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/sierraleone/',rss:'https://fr.allafrica.com/tools/headlines/rdf/sierraleone/headlines.rdf'},
 {id:'allafrica_sn',n:'AllAfrica (SN)',col:'#0C447C',cy:'SN',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/senegal/',rss:'https://fr.allafrica.com/tools/headlines/rdf/senegal/headlines.rdf'},
 {id:'allafrica_so',n:'AllAfrica (SO)',col:'#0C447C',cy:'SO',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/somalia/',rss:'https://fr.allafrica.com/tools/headlines/rdf/somalia/headlines.rdf'},
 {id:'allafrica_ss',n:'AllAfrica (SS)',col:'#0C447C',cy:'SS',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/southsudan/',rss:'https://fr.allafrica.com/tools/headlines/rdf/southsudan/headlines.rdf'},
 {id:'allafrica_st',n:'AllAfrica (ST)',col:'#0C447C',cy:'ST',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/saotomeprincipe/',rss:'https://fr.allafrica.com/tools/headlines/rdf/saotomeprincipe/headlines.rdf'},
 {id:'allafrica_sz',n:'AllAfrica (SZ)',col:'#0C447C',cy:'SZ',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/swaziland/',rss:'https://fr.allafrica.com/tools/headlines/rdf/swaziland/headlines.rdf'},
 {id:'allafrica_td',n:'AllAfrica (TD)',col:'#0C447C',cy:'TD',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/chad/',rss:'https://fr.allafrica.com/tools/headlines/rdf/chad/headlines.rdf'},
 {id:'allafrica_tg',n:'AllAfrica (TG)',col:'#0C447C',cy:'TG',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/togo/',rss:'https://fr.allafrica.com/tools/headlines/rdf/togo/headlines.rdf'},
 {id:'allafrica_tn',n:'AllAfrica (TN)',col:'#0C447C',cy:'TN',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/tunisia/',rss:'https://fr.allafrica.com/tools/headlines/rdf/tunisia/headlines.rdf'},
 {id:'allafrica_tz',n:'AllAfrica (TZ)',col:'#0C447C',cy:'TZ',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/tanzania/',rss:'https://fr.allafrica.com/tools/headlines/rdf/tanzania/headlines.rdf'},
 {id:'allafrica_ug',n:'AllAfrica (UG)',col:'#0C447C',cy:'UG',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/uganda/',rss:'https://fr.allafrica.com/tools/headlines/rdf/uganda/headlines.rdf'},
 {id:'allafrica_za',n:'AllAfrica (ZA)',col:'#0C447C',cy:'ZA',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/southafrica/',rss:'https://fr.allafrica.com/tools/headlines/rdf/southafrica/headlines.rdf'},
 {id:'allafrica_zm',n:'AllAfrica (ZM)',col:'#0C447C',cy:'ZM',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/zambia/',rss:'https://fr.allafrica.com/tools/headlines/rdf/zambia/headlines.rdf'},
 {id:'allafrica_zw',n:'AllAfrica (ZW)',col:'#0C447C',cy:'ZW',sc:'national',cat:'securite',score:80,url:'https://fr.allafrica.com/zimbabwe/',rss:'https://fr.allafrica.com/tools/headlines/rdf/zimbabwe/headlines.rdf'},

 // ── Renfort de couverture : Google News RSS par pays sous-representes ──
 // (49 pays hors Afrique de l'Ouest deja bien couverte ; genere programmatiquement)
];

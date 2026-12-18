'use strict';
// Médias candidats, nommés pays par pays (09/12/2026).
//
// La méthode qui a payé le 07/09/2026 (CLAUDE.md, « Chercher un média local :
// la méthode qui marche ») : sonder nominativement les grands titres connus
// de chaque pays plutôt que de ramasser des annuaires. Cette liste est faite
// à la main, à partir des titres de presse générale, des agences et des
// radios d'information connus de chaque pays ; ceux déjà au registre sont
// écartés par le domaine au moment de la sonde (scripts/sonde-decouverte.js).
//
// Une entrée n'est qu'une adresse à sonder : rien n'entre au registre sans
// que son flux ait été lu depuis GitHub et ses titres relus.
//
// Priorité aux pays les plus minces du registre (au plus quatre flux natifs
// au 09/12/2026) ; les grands pays n'ont que quelques titres de plus.
const CANDIDATS = {
  ER: [['Shabait (ministère de l Information)', 'https://shabait.com/'], ['TesfaNews', 'https://www.tesfanews.net/'],
    ['Eritrea Hub', 'https://eritreahub.org/'], ['Radio Erena', 'https://erena.org/'], ['Asmarino Independent', 'https://asmarino.com/'],
    ['Madote', 'https://www.madote.com/'], ['Eritrean Press', 'https://www.eritreanpress.com/']],
  SC: [['Seychelles Nation', 'https://www.nation.sc/'], ['Today in Seychelles', 'https://www.today.sc/'],
    ['Seychelles News Agency', 'http://www.seychellesnewsagency.com/'], ['Seychelles Weekly', 'https://seychellesweekly.com/'],
    ['Le Seychellois Hebdo', 'https://www.leseychelloishebdo.com/']],
  KM: [['Al-Watwan', 'https://alwatwan.net/'], ['La Gazette des Comores', 'https://lagazettedescomores.com/'],
    ['Comores Infos', 'https://www.comoresinfos.net/'], ['HZK-Presse', 'https://www.hzk-presse.com/'],
    ['Habari za Comores', 'https://habarizacomores.com/'], ['Masiwa', 'https://www.masiwa.fr/']],
  AO: [['Jornal de Angola', 'https://www.jornaldeangola.ao/'], ['ANGOP', 'https://www.angop.ao/'], ['Novo Jornal', 'https://novojornal.co.ao/'],
    ['Ver Angola', 'https://www.verangola.net/'], ['O País (Angola)', 'https://opais.co.ao/'], ['Club-K', 'https://club-k.net/'],
    ['Maka Angola', 'https://www.makaangola.org/'], ['Expansão', 'https://expansao.co.ao/']],
  GQ: [['Guinea Ecuatorial Press', 'https://www.guineaecuatorialpress.com/'], ['Real Equatorial Guinea', 'https://realequatorialguinea.com/'],
    ['ASODEGUE', 'https://www.asodegue.org/'], ['Radio Macuto', 'https://www.radiomacuto.net/'], ['Ahora EG', 'https://www.ahoraeg.com/']],
  GW: [['O Democrata', 'https://www.odemocratagb.com/'], ['Conosaba do Porto', 'https://conosaba.blogspot.com/'],
    ['e-Global (Guiné-Bissau)', 'https://e-global.pt/'], ['Rádio Sol Mansi', 'https://www.radiosolmansi.net/'],
    ['Bissau Digital', 'https://bissaudigital.com/']],
  ET: [['Addis Standard', 'https://addisstandard.com/'], ['The Reporter Ethiopia', 'https://www.thereporterethiopia.com/'],
    ['Fana Broadcasting (anglais)', 'https://www.fanabc.com/english/'], ['ENA (anglais)', 'https://www.ena.et/web/eng'],
    ['Borkena', 'https://borkena.com/'], ['Ethiopia Insight', 'https://www.ethiopia-insight.com/'], ['Walta Info', 'https://waltainfo.com/'],
    ['Capital Ethiopia', 'https://www.capitalethiopia.com/'], ['EBC (anglais)', 'https://www.ebc.et/'], ['Ethiopian Monitor', 'https://ethiopianmonitor.com/'],
    ['Addis Insight', 'https://www.addisinsight.net/']],
  EG: [['Ahram Online', 'https://english.ahram.org.eg/'], ['Egypt Independent', 'https://www.egyptindependent.com/'],
    ['Daily News Egypt', 'https://www.dailynewsegypt.com/'], ['Mada Masr (anglais)', 'https://www.madamasr.com/en/'],
    ['Egypt Today', 'https://www.egypttoday.com/'], ['SIS (anglais)', 'https://www.sis.gov.eg/'], ['Egyptian Streets', 'https://egyptianstreets.com/']],
  SO: [['Garowe Online', 'https://www.garoweonline.com/'], ['Somali Guardian', 'https://somaliguardian.com/'],
    ['Goobjoog (anglais)', 'https://goobjoog.com/english/'], ['Radio Dalsan', 'https://www.radiodalsan.com/en/'],
    ['SONNA (anglais)', 'https://sonna.so/en/'], ['Horseed Media', 'https://horseedmedia.net/'], ['Somali Dispatch', 'https://www.somalidispatch.com/'],
    ['Horn Observer', 'https://hornobserver.com/'], ['Somaliland Standard', 'https://somalilandstandard.com/'],
    ['Somaliland Chronicle', 'https://somalilandchronicle.com/'], ['Mustaqbal Media', 'https://mustaqbalmedia.net/en/'],
    ['Halqabsi', 'https://halqabsi.com/']],
  MU: [['Defimedia', 'https://defimedia.info/'], ['Le Mauricien', 'https://www.lemauricien.com/'], ['ION News', 'https://ionnews.mu/'],
    ['Inside News', 'https://www.insidenews.mu/'], ['News Moris', 'https://newsmoris.com/'], ['MBC', 'https://mbc.intnet.mu/']],
  ZM: [['Lusaka Times', 'https://www.lusakatimes.com/'], ['Zambia Monitor', 'https://www.zambiamonitor.com/'], ['News Diggers', 'https://diggers.news/'],
    ['Mwebantu', 'https://www.mwebantu.com/'], ['Zambia Daily Mail', 'https://www.daily-mail.co.zm/'], ['Times of Zambia', 'https://www.times.co.zm/'],
    ['Zambian Observer', 'https://zambianobserver.com/'], ['Zambia Reports', 'https://zambiareports.news/'], ['ZNBC', 'https://www.znbc.co.zm/']],
  CV: [['Expresso das Ilhas', 'https://expressodasilhas.cv/'], ['A Nação', 'https://anacao.cv/'], ['Balai', 'https://www.balai.cv/'],
    ['Santiago Magazine', 'https://santiagomagazine.cv/'], ['RTC', 'https://www.rtc.cv/'], ['Inforpress', 'https://inforpress.cv/']],
  BJ: [['La Nouvelle Tribune', 'https://lanouvelletribune.info/'], ['Banouto', 'https://www.banouto.bj/'], ['Bénin Web TV', 'https://beninwebtv.com/'],
    ['Fraternité', 'https://www.fraternitebj.info/'], ['Matin Libre', 'https://matinlibre.com/'], ['L Événement Précis', 'https://levenementprecis.com/'],
    ['ORTB', 'https://ortb.bj/'], ['Bip Radio', 'https://www.bipradio.bj/']],
  LR: [['Liberian Observer', 'https://www.liberianobserver.com/'], ['The New Dawn', 'https://thenewdawnliberia.com/'],
    ['The Analyst', 'https://analystliberiaonline.com/'], ['Liberia News Agency', 'https://www.liberianewsagency.com/'],
    ['The Bush Chicken', 'https://bushchicken.com/'], ['Smart News Liberia', 'https://smartnewsliberia.com/']],
  TN: [['La Presse de Tunisie', 'https://lapresse.tn/'], ['Business News', 'https://www.businessnews.com.tn/'], ['Webdo', 'https://www.webdo.tn/'],
    ['Réalités', 'https://www.realites.com.tn/'], ['Tunisie Numérique', 'https://www.tunisienumerique.com/'], ['Espace Manager', 'https://www.espacemanager.com/'],
    ['Leaders', 'https://www.leaders.com.tn/']],
  SS: [['Eye Radio', 'https://www.eyeradio.org/'], ['Sudans Post', 'https://www.sudanspost.com/'], ['City Review', 'https://cityreviewss.com/'],
    ['Juba Echo', 'https://jubaecho.com/'], ['The Radio Community', 'https://theradiocommunity.org/'], ['No. 1 Citizen', 'https://no1citizen.com/']],
  DJ: [['La Nation (Djibouti)', 'https://www.lanation.dj/'], ['Human Village', 'https://human-village.org/'], ['RTD', 'https://www.rtd.dj/']],
  CG: [['La Semaine Africaine', 'https://www.lasemaineafricaine.net/'], ['Les Échos du Congo-Brazzaville', 'https://lesechos-congobrazza.com/'],
    ['Congopage', 'https://www.congopage.com/'], ['Brazza News', 'https://www.brazzanews.fr/'], ['Vox Congo', 'https://www.voxcongo.cg/']],
  CD: [['Actualite.cd', 'https://actualite.cd/'], ['7sur7.cd', 'https://7sur7.cd/'], ['Mediacongo', 'https://www.mediacongo.net/'],
    ['Politico.cd', 'https://www.politico.cd/'], ['Zoom Eco', 'https://zoom-eco.net/'], ['Opinion-info', 'https://opinion-info.cd/'],
    ['Kivu Morning Post', 'https://kivumorningpost.com/'], ['Kis24', 'https://kis24.info/']],
  SL: [['Awoko', 'https://awokonewspaper.sl/'], ['Sierraloaded', 'https://www.sierraloaded.sl/'], ['Politico SL', 'https://politicosl.com/'],
    ['Sierra Express Media', 'https://sierraexpressmedia.com/'], ['The Calabash', 'https://thecalabashnewspaper.com/'], ['AYV News', 'https://ayvnews.com/'],
    ['Standard Times', 'https://standardtimespress.org/'], ['Sierraleone Live', 'https://www.sierraleonelive.com/']],
  CF: [['Radio Ndeke Luka', 'https://www.radiondekeluka.org/'], ['Oubangui Médias', 'https://oubanguimedias.com/'],
    ['Corbeau News Centrafrique', 'https://corbeaunews-centrafrique.org/'], ['Centrafrique Presse', 'https://www.centrafrique-presse.info/'],
    ['Ndjoni Sango', 'https://ndjonisango.com/'], ['Centrafrique Le Défi', 'https://centrafriqueledefi.com/']],
  NA: [['The Namibian', 'https://www.namibian.com.na/'], ['New Era', 'https://neweralive.na/'], ['Windhoek Observer', 'https://www.observer24.com.na/'],
    ['Namibian Sun', 'https://www.namibiansun.com/'], ['Informanté', 'https://www.informante.web.na/'], ['NBC', 'https://nbcnews.na/'],
    ['Future Media News', 'https://futuremedianews.com.na/']],
  SD: [['Sudans Post (Soudan)', 'https://www.sudanspost.com/'], ['Ayin Network', 'https://3ayin.com/en/'], ['Darfur24', 'https://www.darfur24.com/en/'],
    ['Sudan Tribune (anglais)', 'https://sudantribune.com/']],
  MW: [['Nyasa Times', 'https://www.nyasatimes.com/'], ['The Nation Online', 'https://mwnation.com/'], ['Times 360 Malawi', 'https://times.mw/'],
    ['Malawi24', 'https://malawi24.com/'], ['Zodiak Online', 'https://www.zodiakmalawi.com/'], ['MANA', 'https://www.manaonline.gov.mw/']],
  BI: [['Iwacu', 'https://www.iwacu-burundi.org/'], ['Burundi Eco', 'https://www.burundi-eco.com/'], ['Ikiriho', 'https://www.ikiriho.org/'],
    ['Radio Isanganiro', 'https://www.isanganiro.org/'], ['RPA', 'https://www.rpa.bi/'], ['Burundi Daily', 'https://burundidaily.net/']],
  ST: [['Jornal Tropical', 'https://jornaltropical.st/'], ['O Parvo', 'https://oparvo.st/'], ['STP Digital', 'https://stpdigital.net/']],
  RW: [['The New Times', 'https://www.newtimes.co.rw/'], ['The Chronicles', 'https://www.chronicles.rw/'], ['RBA', 'https://www.rba.co.rw/'],
    ['Rwanda Dispatch', 'https://rwandadispatch.com/']],
  TZ: [['Daily News (TSN)', 'https://dailynews.co.tz/'], ['IPP Media', 'https://www.ippmedia.com/'], ['The Chanzo', 'https://thechanzo.com/'],
    ['Habari Leo', 'https://habarileo.co.tz/']],
  SZ: [['Swaziland News', 'https://www.swazilandnews.co.za/'], ['Eswatini News', 'https://eswatininews.co.sz/'], ['Eswatini Positive News', 'https://eswatinipositivenews.online/']],
  MZ: [['Club of Mozambique', 'https://clubofmozambique.com/'], ['Zitamar News', 'https://www.zitamar.com/'], ['O País (Moçambique)', 'https://opais.co.mz/'],
    ['Jornal Notícias', 'https://www.jornalnoticias.co.mz/'], ['Carta de Moçambique', 'https://cartamz.com/'], ['Pinnacle News', 'https://pinnaclenews.net/']],
  GA: [['Gabonreview', 'https://www.gabonreview.com/'], ['Gabon Media Time', 'https://gabonmediatime.com/'], ['Gabonactu', 'https://gabonactu.com/'],
    ['Info241', 'https://www.info241.com/'], ['L Union', 'https://www.union.sonapresse.com/']],
  MA: [['Le360', 'https://fr.le360.ma/'], ['Hespress FR', 'https://fr.hespress.com/'], ['Médias24', 'https://medias24.com/'], ['TelQuel', 'https://telquel.ma/'],
    ['Le Matin', 'https://lematin.ma/'], ['Yabiladi', 'https://www.yabiladi.com/'], ['Morocco World News', 'https://www.moroccoworldnews.com/'],
    ['H24info', 'https://www.h24info.ma/']],
  LS: [['Lesotho Times', 'https://lestimes.com/'], ['Public Eye', 'https://publiceyenews.com/'], ['Newsday Lesotho', 'https://newsdayonline.co.ls/'],
    ['MoAfrika', 'https://www.moafrikaonline.com/']],
  LY: [['Libya Observer', 'https://libyaobserver.ly/'], ['Libya Review', 'https://libyareview.com/'], ['Libya Update', 'https://libyaupdate.com/'],
    ['Al Wasat (anglais)', 'https://en.alwasat.ly/']],
  BW: [['Mmegi', 'https://www.mmegi.bw/'], ['Sunday Standard', 'https://www.sundaystandard.info/'], ['The Voice Botswana', 'https://news.thevoicebw.com/'],
    ['Botswana Gazette', 'https://www.thegazette.news/'], ['Daily News Botswana', 'https://dailynews.gov.bw/'], ['Botswana Guardian', 'https://www.botswanaguardian.co.bw/']],
  GN: [['Guinéenews', 'https://guineenews.org/'], ['Africaguinee', 'https://www.africaguinee.com/'], ['Guinéematin', 'https://guineematin.com/'],
    ['Mosaïque Guinée', 'https://mosaiqueguinee.com/'], ['Vision Guinée', 'https://www.visionguinee.info/'], ['Ledjely', 'https://www.ledjely.com/'],
    ['Guinée360', 'https://www.guinee360.com/'], ['Mediaguinee', 'https://mediaguinee.com/']],
  MR: [['Cridem', 'https://cridem.org/'], ['Le Calame', 'https://lecalame.info/'], ['Sahara Medias (français)', 'https://fr.saharamedias.net/'],
    ['Kassataya', 'https://kassataya.com/'], ['Al Akhbar (français)', 'https://fr.alakhbar.info/']],
  DZ: [['El Watan', 'https://elwatan-dz.com/'], ['Le Soir d Algérie', 'https://www.lesoirdalgerie.com/'], ['L Expression', 'https://www.lexpressiondz.com/'],
    ['Algérie 360', 'https://www.algerie360.com/'], ['Le Quotidien d Oran', 'https://www.lequotidien-oran.com/'], ['Algérie Patriotique', 'https://www.algeriepatriotique.com/']],
  GM: [['Foroyaa', 'https://foroyaa.net/'], ['The Standard (Gambie)', 'https://standard.gm/'], ['The Alkamba Times', 'https://alkambatimes.com/'],
    ['Askanwi', 'https://askanwi.com/']],
  CM: [['Journal du Cameroun', 'https://www.journalducameroun.com/'], ['Actu Cameroun', 'https://actucameroun.com/'], ['Cameroon Tribune', 'https://www.cameroon-tribune.cm/'],
    ['Mimi Mefo Info', 'https://mimimefoinfos.com/'], ['The Guardian Post', 'https://theguardianpostcameroon.com/'], ['Le Bled Parle', 'https://www.lebledparle.com/'],
    ['Cameroon News Agency', 'https://cameroonnewsagency.com/']],
  TG: [['République togolaise', 'https://www.republicoftogo.com/'], ['iciLomé', 'https://www.icilome.com/'], ['27avril', 'https://www.27avril.com/'],
    ['Lomé Infos', 'https://lomeinfos.com/'], ['Focus Infos', 'https://www.focusinfos.tg/']],
  NE: [['ActuNiger', 'https://www.actuniger.com/'], ['Niamey et les 2 Jours', 'https://www.niameyetles2jours.com/'], ['Le Sahel', 'https://www.lesahel.org/'],
    ['Tamtaminfo', 'https://www.tamtaminfo.com/'], ['Aïr Info', 'https://airinfoagadez.com/'], ['Studio Kalangou', 'https://www.studiokalangou.org/'],
    ['Sahelien', 'https://sahelien.com/']],
  KE: [['The Standard', 'https://www.standardmedia.co.ke/'], ['The Star', 'https://www.the-star.co.ke/'], ['Capital FM', 'https://www.capitalfm.co.ke/'],
    ['Citizen Digital', 'https://www.citizen.digital/'], ['Kenyans.co.ke', 'https://www.kenyans.co.ke/'], ['KBC', 'https://www.kbc.co.ke/'],
    ['People Daily', 'https://www.pd.co.ke/']],
  ZA: [['News24', 'https://www.news24.com/'], ['IOL', 'https://www.iol.co.za/'], ['TimesLIVE', 'https://www.timeslive.co.za/'],
    ['Daily Maverick', 'https://www.dailymaverick.co.za/'], ['Mail & Guardian', 'https://mg.co.za/'], ['SABC News', 'https://www.sabcnews.com/'],
    ['GroundUp', 'https://groundup.org.za/'], ['EWN', 'https://ewn.co.za/'], ['The Citizen', 'https://www.citizen.co.za/']],
  ZW: [['NewsDay', 'https://www.newsday.co.zw/'], ['ZimLive', 'https://www.zimlive.com/'], ['New Zimbabwe', 'https://www.newzimbabwe.com/'],
    ['Bulawayo24', 'https://bulawayo24.com/'], ['The Chronicle', 'https://www.chronicle.co.zw/']],
  TD: [['Tchadinfos', 'https://tchadinfos.com/'], ['Tchad One', 'https://tchadone.com/'], ['Ialtchad Presse', 'https://ialtchad.com/'],
    ['Journal du Tchad', 'https://www.journaldutchad.com/']],
  MG: [['L Express de Madagascar', 'https://lexpress.mg/'], ['Midi Madagasikara', 'https://midi-madagasikara.mg/'], ['Newsmada', 'https://newsmada.com/'],
    ['Madagascar Tribune', 'https://www.madagascar-tribune.com/'], ['2424.mg', 'https://www.2424.mg/'], ['La Vérité', 'https://laverite.mg/']],
  UG: [['New Vision', 'https://www.newvision.co.ug/'], ['ChimpReports', 'https://chimpreports.com/'], ['Nile Post', 'https://nilepost.co.ug/'],
    ['The Independent', 'https://www.independent.co.ug/'], ['The Observer', 'https://observer.ug/']],
  ML: [['Malijet', 'https://malijet.com/'], ['Studio Tamani', 'https://www.studiotamani.org/'], ['Bamada', 'https://bamada.net/'],
    ['Mali Actu', 'https://maliactu.net/'], ['Journal du Mali', 'https://www.journaldumali.com/'], ['aBamako', 'https://www.abamako.com/']],
  GH: [['MyJoyOnline', 'https://www.myjoyonline.com/'], ['Citi Newsroom', 'https://citinewsroom.com/'], ['GhanaWeb', 'https://www.ghanaweb.com/'],
    ['GNA', 'https://gna.org.gh/'], ['Modern Ghana', 'https://www.modernghana.com/'], ['3news', 'https://3news.com/'], ['Ghanaian Times', 'https://ghanaiantimes.com.gh/']],
  CI: [['Fratmat', 'https://www.fratmat.info/'], ['Afrique-sur7', 'https://www.afrique-sur7.ci/'], ['Connection ivoirienne', 'https://www.connectionivoirienne.net/'],
    ['Lebanco', 'https://www.lebanco.net/'], ['Imatin', 'https://www.imatin.net/']],
  SN: [['Seneweb', 'https://www.seneweb.com/'], ['Senego', 'https://senego.com/'], ['Le Soleil', 'https://lesoleil.sn/'], ['PressAfrik', 'https://www.pressafrik.com/'],
    ['Senenews', 'https://www.senenews.com/'], ['Leral', 'https://www.leral.net/'], ['APS', 'https://aps.sn/'], ['Emedia', 'https://emedia.sn/'], ['Seneplus', 'https://www.seneplus.com/']],
  NG: [['Premium Times', 'https://www.premiumtimesng.com/'], ['Vanguard', 'https://www.vanguardngr.com/'], ['Daily Trust', 'https://dailytrust.com/'],
    ['The Guardian Nigeria', 'https://guardian.ng/'], ['Channels TV', 'https://www.channelstv.com/'], ['Sahara Reporters', 'https://saharareporters.com/'],
    ['HumAngle', 'https://humanglemedia.com/'], ['TheCable', 'https://www.thecable.ng/'], ['Daily Post', 'https://dailypost.ng/'], ['Leadership', 'https://leadership.ng/']],
  BF: [['Burkina24', 'https://burkina24.com/'], ['Sidwaya', 'https://www.sidwaya.info/'], ['Wakat Séra', 'https://www.wakatsera.com/'],
    ['L Observateur Paalga', 'https://www.lobservateur.bf/'], ['Omega Médias', 'https://www.omegabf.info/'], ['Faso7', 'https://faso7.com/'], ['LeFaso.net', 'https://lefaso.net/']],
};

// 18/12/2026 — usage commercial : Google News et ACLED retirés du registre.
// À sonder pour leur flux natif : (1) les médias que la veille lisait par une
// requête Google News « site: » ; (2) l'agence de presse nationale ou le
// média public de chaque pays qui n'en a pas encore au registre. Adresses
// d'accueil seulement : la sonde cherche elle-même le flux déclaré.
const EX_GOOGLE_NEWS = {"INT": [["APA News", "https://apanews.net/"], ["APA News — Edition panafricaine (toutes regions)", "https://fr.apanews.net/"], ["i24NEWS (FR)", "https://i24news.tv/"], ["RT France (archive)", "https://rtfrance.fr/"], ["Anadolu Agency (FR)", "https://aa.com.tr/"], ["Xinhua (edition Afrique, FR)", "https://french.news.cn/"], ["ACLED — Africa Overview (mensuel)", "https://acleddata.com/"], ["ISS Africa — Analyses securite", "https://issafrica.org/"], ["International Crisis Group — Afrique", "https://crisisgroup.org/"], ["Africa Inside — Analyses geopolitiques", "https://africainside.net/"], ["APANewsAgency sur X/Twitter", "https://apanews.net/"]], "CI": [["KOACI — Politique (Google News)", "https://koaci.com/"], ["KOACI — Economie (Google News)", "https://koaci.com/"], ["Linfodrome — Securite (Google News)", "https://linfodrome.com/"], ["Linfodrome — Economie (Google News)", "https://linfodrome.com/"], ["Abidjan.net — Politique (Google News)", "https://abidjan.net/"], ["Abidjan.net — Economie (Google News)", "https://abidjan.net/"], ["APA News — Cote d\\", "https://apanews.net/"]], "GH": [["Graphic Online", "https://graphic.com.gh/"]], "NG": [["Punch Nigeria", "https://punchng.com/"]], "BJ": [["ABP — Agence Bénin Presse", "https://agencebeninpresse.info/"]], "GN": [["AGP — Agence Guinéenne Presse", "https://aguinee.com/"]], "MA": [["MAP — Maghreb Arabe Presse (Maroc)", "https://mapnews.ma/"]], "TN": [["TAP — Tunis Afrique Presse (Tunisie)", "https://tap.info.tn/"]], "EG": [["MENA — Middle East News Agency (Egypte)", "https://mena.org.eg/"]], "ET": [["ENA — Ethiopian News Agency", "https://ena.et/"]], "AO": [["ANGOP — Agencia Angola Press", "https://angop.ao/"]], "NA": [["NAMPA — Namibia Press Agency", "https://nampa.org/"]], "SD": [["SUNA — Sudan News Agency", "https://suna-sd.net/"], ["Sudan Tribune", "https://sudantribune.com/"]], "SS": [["SSNA — South Sudan News Agency", "https://southsudannewsagency.com/"], ["SSBC — South Sudan Broadcasting Corporation", "https://ssbc.gov.ss/"]], "MU": [["L Express Maurice", "https://lexpress.mu/"]], "ZW": [["The Herald — Zimbabwe", "https://herald.co.zw/"]], "DZ": [["APS — Algerie Presse Service", "https://aps.dz/"]], "RW": [["RBA — Rwanda Broadcasting Agency", "https://rba.co.rw/"], ["Igihe Rwanda", "https://igihe.com/"]], "CG": [["ACI — Agence Congolaise d Information (Congo-Brazzaville)", "https://aci.cg/"]], "ZM": [["ZANIS — Zambia News and Information Services", "https://zanis.gov.zm/"]], "TZ": [["TBC — Tanzania Broadcasting Corporation", "https://tbc.go.tz/"]], "CD": [["ACP — Agence Congolaise de Presse (RD Congo)", "https://acp.cd/"]], "ER": [["Ministere de l Information / Eri-TV (Erythree)", "https://shabait.com/"]], "GM": [["GRTS — Gambia Radio and Television Services", "https://grts.gm/"]], "GQ": [["Guinea Ecuatorial Press (portail gouvernemental)", "https://guineaecuatorialpress.com/"], ["RTVGE — Radio Television de Guinee equatoriale", "https://rtvge.online/"]], "KM": [["Al-Watwan (Comores)", "https://alwatwan.net/"], ["ORTC — Office de Radio et Television des Comores", "https://ortc.km/"]], "LS": [["LNBS — Lesotho National Broadcasting Service", "https://lnbs.gov.ls/"]], "SC": [["SNA — Seychelles News Agency", "https://seychellesnewsagency.com/"]], "ST": [["Gouvernement de Sao Tome-et-Principe — Actualites", "https://stp.gov.st/"]], "SZ": [["EBIS — Eswatini Broadcasting and Information Service", "https://ebis.co.sz/"]], "LY": [["LANA — Libyan News Agency", "https://lana.gov.ly/"]], "LR": [["LINA — Liberia News Agency", "https://liberianewsagency.net/"]], "SL": [["SLENA — Sierra Leone News Agency", "https://slena.gov.sl/"]], "BW": [["BOPA — Botswana Press Agency", "https://dailynews.gov.bw/"]], "KE": [["Daily Nation (Kenya)", "https://nation.africa/"]]};
const AGENCES = {"DZ": [["APS Algérie", "https://www.aps.dz/"]], "MA": [["MAP", "https://www.mapexpress.ma/"]], "TN": [["TAP", "https://www.tap.info.tn/"]], "EG": [["MENA", "https://www.mena.org.eg/"]], "LY": [["LANA", "https://lana.gov.ly/"]], "SD": [["SUNA", "https://suna-sd.net/"]], "SO": [["SONNA", "https://sonna.so/"]], "RW": [["RBA", "https://www.rba.co.rw/"]], "CD": [["ACP", "https://acp.cd/"]], "CF": [["ACAP", "https://www.acap.cf/"]], "CM": [["Cameroon Tribune", "https://www.cameroon-tribune.cm/"], ["CRTV", "https://www.crtv.cm/"]], "ZM": [["ZNBC", "https://www.znbc.co.zm/"]], "ZW": [["New Ziana", "https://newziana.co.zw/"]], "MZ": [["AIM Mozambique", "https://aimnews.org/"]], "NA": [["NAMPA", "https://www.nampa.org/"]], "BW": [["Daily News Botswana", "https://dailynews.gov.bw/"]], "MU": [["GIS Maurice", "https://gis.govmu.org/"]], "GN": [["AGP Guinée", "https://agpguinee.com/"]], "SL": [["SLENA", "https://slena.gov.sl/"]], "GM": [["GRTS", "https://grts.gm/"]], "BJ": [["ABP Bénin", "https://www.abp.bj/"]], "TZ": [["Daily News Tanzania", "https://dailynews.co.tz/"]], "UG": [["New Vision", "https://www.newvision.co.ug/"]], "MW": [["MBC Malawi", "https://www.mbc.mw/"]], "MG": [["Midi Madagasikara", "https://midi-madagasikara.mg/"]], "LR": [["Liberian Observer", "https://www.liberianobserver.com/"]], "SZ": [["Eswatini Observer", "https://new.observer.org.sz/"]], "SS": [["Radio Tamazuj", "https://www.radiotamazuj.org/"]], "CG": [["ADIAC", "https://www.adiac-congo.com/"]], "ET": [["ENA", "https://www.ena.et/"]], "KE": [["KBC", "https://www.kbc.co.ke/"]]};
for (const lot of [EX_GOOGLE_NEWS, AGENCES]) {
  for (const [cy, liste] of Object.entries(lot)) {
    const deja = new Set((CANDIDATS[cy] || []).map(([, u]) => u.replace(/^https?:\/\/(www\.)?/, '')));
    CANDIDATS[cy] = (CANDIDATS[cy] || []).concat(liste.filter(([, u]) => !deja.has(u.replace(/^https?:\/\/(www\.)?/, ''))));
  }
}

module.exports = { CANDIDATS };

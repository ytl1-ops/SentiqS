// ============================================================
// SentiqS — bulletin quotidien d'un pays pilote.
//
// POURQUOI CE FICHIER EXISTE
//
// Décision du 20/10/2026 : le profil pilote est le responsable sûreté
// d'entreprise, la Côte d'Ivoire est le pays pilote n° 1, et la diffusion
// attendue est un bulletin par jour en début de matinée (7 h GMT), plus un
// flash dès qu'un pays franchit un seuil (voir alerte-sortante.js). Jusqu'ici
// le produit montrait un écran : rien ne partait vers quelqu'un qui ne
// l'ouvre pas.
//
// TROIS CHOIX QUI EXPLIQUENT LA FORME DU CODE
//
// 1. Les données viennent de la page (donneesBulletinPays, dans
//    SentiqS_Web.html), interrogée par le job APRÈS sa collecte. Rien n'est
//    recalculé ici : le niveau, la confiance, la cotation et les angles morts
//    sont ceux que voit l'utilisateur à l'écran au même instant.
//
// 2. Le bulletin est une page HTML statique écrite sous web/bulletins/, donc
//    servie par Pages comme l'archive des niveaux : une adresse stable par
//    jour, imprimable en PDF depuis n'importe quel navigateur, lisible sans
//    compte ni Supabase. Le PDF généré côté serveur viendra après, s'il le faut.
//
// 3. Un bulletin par jour, écrit par le premier passage du job à partir de
//    HEURE_BULLETIN_UTC. La collecte planifiée tourne en réalité toutes les
//    3 h 24 à 5 h 51 (voir CLAUDE.md) : le bulletin part donc entre 6 h et
//    midi GMT selon le passage, pas à 7 h pile. C'est dit dans la page.
//    Comme pour l'archive, le refus d'écraser EST le mécanisme « un par jour ».
//
// Ton : coller au réel, sans alarmisme (consigne de l'éditeur). Aucune phrase
// n'est écrite qui ne soit pas portée par une donnée de la page ; un fait non
// recoupé est dit tel, et ce que l'outil ignore a son propre bloc.
// ============================================================

const fs = require('fs');
const path = require('path');
const { tendanceNiveaux } = require('../../web/js/noyau.js');

const URL_SITE = 'https://sentiqs-235ce.web.app/';
// Adresse canonique des pages publiques pour les moteurs de recherche
// (14/11/2026, voir web/js/domaine-canonique.js). Les liens des messages
// gardent URL_SITE : la page y renvoie d'elle-même vers ce domaine.
const SITE_CANONIQUE = 'https://sentiqs.com/';

/**
 * Tête de référencement d'un bulletin. Seul « dernier.html » (et l'index des
 * 54 pays) est indexable : c'est l'adresse stable que l'on cherche
 * (« sécurité Mali aujourd'hui »). Les bulletins datés restent hors index —
 * des milliers de pages quasi identiques, périmées le lendemain.
 */
// Données structurées d'une page indexable (19/12/2026) : la page et son fil
// d'Ariane (Accueil › Bulletins › pays), pour que Google affiche le chemin
// plutôt que l'adresse brute. Rien d'autre : pas de date ni d'auteur inventés.
function donneesStructurees({ titre, description, chemin, pays }) {
  const fil = [{ '@type': 'ListItem', position: 1, name: 'Accueil', item: SITE_CANONIQUE },
    { '@type': 'ListItem', position: 2, name: 'Bulletins', item: SITE_CANONIQUE + 'bulletins/index.html' }];
  if (pays) fil.push({ '@type': 'ListItem', position: 3, name: pays, item: SITE_CANONIQUE + chemin });
  const page = { '@type': 'WebPage', name: titre, description, url: SITE_CANONIQUE + chemin, inLanguage: 'fr',
    isPartOf: { '@type': 'WebSite', name: 'SentiqS', url: SITE_CANONIQUE } };
  if (pays) page.about = { '@type': 'Country', name: pays };
  const graphe = { '@context': 'https://schema.org', '@graph': [page, { '@type': 'BreadcrumbList', itemListElement: fil }] };
  // Un « </script> » dans un nom de pays fermerait le bloc.
  return '<script type="application/ld+json">' + JSON.stringify(graphe).replace(/</g, '\\u003c') + '</script>';
}

function teteSeo({ titre, description, chemin, indexable, pays }) {
  return '<meta name="robots" content="' + (indexable ? 'index, follow, max-snippet:-1' : 'noindex, follow') + '">'
    + '<meta name="description" content="' + esc(description) + '">'
    + (indexable ? '<link rel="canonical" href="' + SITE_CANONIQUE + chemin + '">'
      + '<meta property="og:type" content="article"><meta property="og:site_name" content="SentiqS">'
      + '<meta property="og:title" content="' + esc(titre) + '"><meta property="og:description" content="' + esc(description) + '">'
      + '<meta property="og:url" content="' + SITE_CANONIQUE + chemin + '">'
      + '<meta property="og:image" content="' + SITE_CANONIQUE + 'assets/partage-fr.png"><meta property="og:locale" content="fr_FR">'
      + '<meta name="twitter:card" content="summary_large_image">'
      + donneesStructurees({ titre, description, chemin, pays }) : '')
    + '<script src="' + '../'.repeat(chemin.split('/').length - 1) + 'js/domaine-canonique.js"></script>';
}
const HEURE_BULLETIN_UTC = 6;

// Conseils officiels aux voyageurs, pour les 54 pays. Des liens, jamais un
// résumé : le contenu de ces avis change sans prévenir et le recopier ici
// figerait une consigne périmée sous l'en-tête du jour.
//
// 13/11/2026 : demande de YORO, « que chaque pays autre que la Côte d'Ivoire
// ait des rapports également ». Le bulletin couvrait le seul pays pilote ; il
// couvre désormais les 54 pays suivis. Chaque ligne : [nom affiché, adresse
// FCDO, adresse Département d'État, adresse France Diplomatie] — les trois
// administrations n'écrivent pas le même nom de la même façon (« congo » au
// FCDO, « republic-of-the-congo » au Département d'État ; « cape-verde » et
// « cabo-verde »). Ces adresses ont été écrites sans réseau :
// scripts/verifier-conseils-voyageurs.js les interroge depuis GitHub.
const CONSEILS = {
  AO: ['Angola', 'angola', 'angola', 'angola'],
  BF: ['Burkina Faso', 'burkina-faso', 'burkina-faso', 'burkina-faso'],
  BI: ['Burundi', 'burundi', 'burundi', 'burundi'],
  BJ: ['Bénin', 'benin', 'benin', 'benin'],
  BW: ['Botswana', 'botswana', 'botswana', 'botswana'],
  CD: ['RD Congo', 'democratic-republic-of-the-congo', 'democratic-republic-of-the-congo', 'republique-democratique-du-congo'],
  CF: ['Centrafrique', 'central-african-republic', 'central-african-republic', 'republique-centrafricaine'],
  CG: ['Congo-Brazzaville', 'congo', 'republic-of-the-congo', 'congo'],
  // France Diplomatie : l'ancienne adresse de la Côte d'Ivoire répond 404
  // depuis GitHub (vérifié le 13/11/2026) ; le site a déplacé ce pays sous
  // /information-par-pays/. Une adresse complète remplace alors le nom.
  CI: ['Côte d\'Ivoire', 'cote-d-ivoire', 'cote-d-ivoire', 'https://www.diplomatie.gouv.fr/fr/information-par-pays/cote-d-ivoire/conseils-aux-voyageurs-securite'],
  CM: ['Cameroun', 'cameroon', 'cameroon', 'cameroun'],
  CV: ['Cap-Vert', 'cape-verde', 'cabo-verde', 'cap-vert'],
  DJ: ['Djibouti', 'djibouti', 'djibouti', 'djibouti'],
  DZ: ['Algérie', 'algeria', 'algeria', 'algerie'],
  EG: ['Égypte', 'egypt', 'egypt', 'egypte'],
  ER: ['Érythrée', 'eritrea', 'eritrea', 'erythree'],
  ET: ['Éthiopie', 'ethiopia', 'ethiopia', 'ethiopie'],
  GA: ['Gabon', 'gabon', 'gabon', 'gabon'],
  GH: ['Ghana', 'ghana', 'ghana', 'ghana'],
  GM: ['Gambie', 'the-gambia', 'the-gambia', 'gambie'],
  GN: ['Guinée', 'guinea', 'guinea', 'guinee'],
  GQ: ['Guinée équatoriale', 'equatorial-guinea', 'equatorial-guinea', 'guinee-equatoriale'],
  GW: ['Guinée-Bissau', 'guinea-bissau', 'guinea-bissau', 'guinee-bissao'], // « Bissao » chez France Diplomatie
  KE: ['Kenya', 'kenya', 'kenya', 'kenya'],
  KM: ['Comores', 'comoros', 'comoros', 'comores'],
  LR: ['Liberia', 'liberia', 'liberia', 'liberia'],
  LS: ['Lesotho', 'lesotho', 'lesotho', 'lesotho'],
  LY: ['Libye', 'libya', 'libya', 'libye'],
  MA: ['Maroc', 'morocco', 'morocco', 'maroc'],
  MG: ['Madagascar', 'madagascar', 'madagascar', 'madagascar'],
  ML: ['Mali', 'mali', 'mali', 'mali'],
  MR: ['Mauritanie', 'mauritania', 'mauritania', 'mauritanie'],
  MU: ['Maurice', 'mauritius', 'mauritius', 'maurice'],
  MW: ['Malawi', 'malawi', 'malawi', 'malawi'],
  MZ: ['Mozambique', 'mozambique', 'mozambique', 'mozambique'],
  NA: ['Namibie', 'namibia', 'namibia', 'namibie'],
  NE: ['Niger', 'niger', 'niger', 'niger'],
  NG: ['Nigeria', 'nigeria', 'nigeria', 'nigeria'],
  RW: ['Rwanda', 'rwanda', 'rwanda', 'rwanda'],
  SC: ['Seychelles', 'seychelles', 'seychelles', 'seychelles'],
  SD: ['Soudan', 'sudan', 'sudan', 'soudan'],
  SL: ['Sierra Leone', 'sierra-leone', 'sierra-leone', 'sierra-leone'],
  SN: ['Sénégal', 'senegal', 'senegal', 'senegal'],
  SO: ['Somalie', 'somalia', 'somalia', 'somalie'],
  SS: ['Soudan du Sud', 'south-sudan', 'south-sudan', 'soudan-du-sud'],
  ST: ['Sao Tomé-et-Principe', 'sao-tome-and-principe', 'sao-tome-and-principe', 'sao-tome-et-principe'],
  SZ: ['Eswatini', 'eswatini', 'eswatini', 'eswatini'],
  TD: ['Tchad', 'chad', 'chad', 'tchad'],
  TG: ['Togo', 'togo', 'togo', 'togo'],
  TN: ['Tunisie', 'tunisia', 'tunisia', 'tunisie'],
  TZ: ['Tanzanie', 'tanzania', 'tanzania', 'tanzanie'],
  UG: ['Ouganda', 'uganda', 'uganda', 'ouganda'],
  ZA: ['Afrique du Sud', 'south-africa', 'south-africa', 'afrique-du-sud'],
  ZM: ['Zambie', 'zambia', 'zambia', 'zambie'],
  ZW: ['Zimbabwe', 'zimbabwe', 'zimbabwe', 'zimbabwe'],
};

// Le pays pilote garde son annonce individuelle sur le canal ; les 53 autres
// sont annoncés en UNE ligne par jour qui renvoie à l'index. Cinquante-quatre
// messages chaque matin feraient le canal que plus personne ne lit (règle de
// la sortie d'alerte, CLAUDE.md).
const PAYS_PILOTES = ['CI'];

const PAYS_BULLETIN = {};
Object.keys(CONSEILS).forEach((cy) => {
  const [nom, fcdo, etat, fr] = CONSEILS[cy];
  PAYS_BULLETIN[cy] = {
    nom,
    pilote: PAYS_PILOTES.includes(cy),
    conseils: [
      { nom: 'Royaume-Uni — FCDO', url: 'https://www.gov.uk/foreign-travel-advice/' + fcdo },
      { nom: 'États-Unis — Département d\'État', url: 'https://travel.state.gov/content/travel/en/traveladvisories/traveladvisories/' + etat + '-travel-advisory.html' },
      { nom: 'France — Conseils aux voyageurs', url: /^https:\/\//.test(fr) ? fr : 'https://www.diplomatie.gouv.fr/fr/conseils-aux-voyageurs/conseils-par-pays-destination/' + fr + '/' },
    ],
  };
});

/** Ordre d'écriture : le pays pilote d'abord, puis l'alphabet des codes. */
// « 2026-10 » se lit « octobre 2026 » dans un document client.
const MOIS_REVU = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
function moisRevu(r) {
  const m = /^(\d{4})-(\d{2})/.exec(String(r));
  return m && MOIS_REVU[+m[2] - 1] ? MOIS_REVU[+m[2] - 1] + ' ' + m[1] : String(r);
}

function paysAEcrire() {
  return PAYS_PILOTES.concat(Object.keys(PAYS_BULLETIN).filter((cy) => !PAYS_PILOTES.includes(cy)).sort());
}

const NIVEAU_ARTICLE = { crit: 'critique', high: 'élevé', mod: 'modéré' };
// Les couleurs de NIV (SentiqS_Web.html). Le jaune porte un texte foncé :
// le blanc sur #CA8A04 tombe à 2,9:1.
const COULEUR_NIVEAU = { vert: '#0F4F2A', jaune: '#CA8A04', orange: '#7C4A00', marron: '#78350F', rouge: '#8B1A1A' };
const TEXTE_SUR_NIVEAU = { jaune: '#1F2937' };
const SENS_TENDANCE = (c) => (c > 0 ? 'en hausse de ' + c + ' cran' + (c > 1 ? 's' : '')
  : c < 0 ? 'en baisse de ' + (-c) + ' cran' + (c < -1 ? 's' : '') : 'stable');

function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Un seul fichier par pays (02/01/2027, YORO : « les rendus ne doivent pas
// alourdir l'appli ») : les copies datées pesaient 25 Mo et grossissaient
// chaque jour. Les anciennes restent dans l'historique Git.
function cheminBulletin(racine, cy) {
  return path.join(racine, cy, 'dernier.html');
}

/** Faut-il écrire le bulletin de ce jour ? Heure atteinte et pas déjà écrit. */
function doitEcrire(racine, cy, jour, maintenantMs) {
  if (!PAYS_BULLETIN[cy]) return false;
  if (new Date(maintenantMs).getUTCHours() < HEURE_BULLETIN_UTC) return false;
  const f = cheminBulletin(racine, cy);
  return !fs.existsSync(f) || !fs.readFileSync(f, 'utf8').includes('Bulletin du ' + esc(dateFr(jour)) + '</div>');
}

// La tendance compare le niveau AFFICHÉ dans ce bulletin au début de la
// fenêtre archivée. L'instantané du jour peut avoir été écrit par un passage
// antérieur, avec un autre niveau : le prendre tel quel ferait annoncer une
// baisse vers un niveau qui n'est pas celui imprimé juste à côté.
function tendanceDuJour(serie, d, jour) {
  const points = ((serie && serie.pays && serie.pays[d.cy]) || []).filter((p) => p[0] !== jour);
  return tendanceNiveaux(points.concat([[jour, d.niveau]]), 30);
}

function dateFr(jour) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(jour || '');
  return m ? m[3] + '/' + m[2] + '/' + m[1] : String(jour || '');
}

function heureUTC(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  return String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCMonth() + 1).padStart(2, '0')
    + ' ' + String(d.getUTCHours()).padStart(2, '0') + 'h' + String(d.getUTCMinutes()).padStart(2, '0');
}

/** La phrase d'ouverture : uniquement ce que les données portent. */
function phraseEnBref(d, t) {
  const confirmes = d.faits.filter((f) => f.cotation && f.cotation.cle === 'confirme').length;
  const parts = [];
  parts.push('Niveau ' + d.libelle + ' (' + d.sous.toLowerCase() + ')'
    + (t ? ', ' + SENS_TENDANCE(t.crans) + ' depuis le ' + dateFr(t.depuis) : '') + '.');
  if (!d.faitsNotables) {
    parts.push('Aucun fait notable publié sur les ' + d.fenetreH + ' dernières heures'
      + (d.articlesDuJour ? ' (' + d.articlesDuJour + ' article' + (d.articlesDuJour > 1 ? 's' : '') + ' sans incidence sur la sûreté)' : '')
      + ' : cela ne veut pas dire qu\'il ne s\'est rien passé, voir « Limites de la veille ».');
  } else {
    parts.push(d.faitsNotables + ' fait' + (d.faitsNotables > 1 ? 's' : '') + ' notable' + (d.faitsNotables > 1 ? 's' : '')
      + ' sur les ' + d.fenetreH + ' dernières heures, '
      // « dont 0 recoupé » ne s'écrit pas (relecture du 14/11/2026).
      + (confirmes ? 'dont ' + confirmes + ' recoupé' + (confirmes > 1 ? 's' : '') + ' par une seconde source.'
        : (d.faitsNotables > 1 ? 'aucun' : 'non') + ' recoupé par une seconde source.'));
  }
  if (t && t.crans) parts.push('Cette évolution est celle du niveau affiché : elle peut tenir à une revue du socle autant qu\'à la situation.');
  // L'indice de confiance n'est plus imprimé (YORO, 14/11/2026) : il reste à l'écran.
  return parts.join(' ');
}

function lignesAngleMort(am, d) {
  const l = [];
  if (am.muet) l.push('Aucune actualité publiée sur ce pays dans la fenêtre : le silence n\'est pas le calme.');
  else if (am.horsAlerte) l.push('Du flux existe, mais aucune source capable d\'alerter n\'a publié : le niveau ne peut pas monter sur la collecte du jour.');
  if (am.sourceUnique) l.push('Une seule source capable d\'alerter (' + am.sourcesAlerte + ') : si elle se tait, le pays devient aveugle.');
  else l.push(am.sourcesAlerte + ' sources capables d\'alerter suivent ce pays.');
  if (am.socleAncien) {
    const age = d.confiance && d.confiance.ageSocleJ;
    l.push('Le dernier incident vérifié du socle date de ' + (age == null ? 'une date inconnue' : age + ' jours')
      + ' : le niveau repose en partie sur un contexte qui n\'a pas été revu récemment.');
  }
  return l;
}

/**
 * Le bulletin, en HTML autonome (aucune ressource externe, imprimable).
 * `d` : donneesBulletinPays(cy) ; `serie` : web/historique/serie.json.
 */
// Le bulletin public reste gratuit et complet sur l'essentiel (consigne de
// YORO du 14/11/2026 : « un motif pour s'abonner dans le respect de la
// gratuité »). Rien n'y est retiré ni flouté ; ce bloc dit seulement ce que
// l'abonnement ajoute, et chaque ligne décrit une fonction qui existe dans
// l'application (un test le vérifie : pas de promesse sans fonction).
const OFFRE_ABONNEMENT = [
  ['Assistant de veille', 'posez vos questions en langage courant (« la situation au Mali cette semaine ») ; réponses tirées de la base, cotées et sourcées.'],
  ['Bulletins programmés', 'les pays de votre choix, à l\'heure de votre choix, par e-mail, Telegram ou WhatsApp.'],
  ['Alertes', 'le changement de niveau d\'un pays, sans attendre le bulletin du lendemain.'],
  ['Rapports à votre nom', 'Word, PDF et PowerPoint signés de votre organisation et de son logo.'],
  ['Agenda des 54 pays', 'jours fériés officiels, grandes fêtes et rassemblements annoncés à l\'avance.'],
];
function blocAbonnement() {
  return '<aside class="offre" aria-labelledby="offre-t"><h2 id="offre-t">Ce bulletin est gratuit. Pour aller plus loin</h2>'
    + '<p class="meta">Le bulletin quotidien reste gratuit et complet : niveau, faits cotés, ce qui porte le niveau, angles morts, avis officiels. L\'abonnement ajoute :</p><ul>'
    + OFFRE_ABONNEMENT.map(([t, d]) => '<li><strong>' + esc(t) + '</strong> : ' + esc(d) + '</li>').join('')
    + '</ul><p><a class="cta" href="' + SITE_CANONIQUE + 'index.html#tarifs">Essai gratuit 7 jours — votre e-mail suffit</a></p>'
    + '<p class="meta">Sans carte bancaire ; l\'essai s\'arrête de lui-même.</p></aside>';
}
const CSS_OFFRE = '.offre{margin-top:28px;padding:4px 16px 12px;border:1px solid #D9CBB4;border-left:4px solid #7A4A12;background:#FAF8F5}'
  + '.offre h2{border:0;padding-top:8px;margin-top:8px}'
  + '.cta{display:inline-block;padding:9px 16px;background:#0B1B3F;color:#fff;font-weight:700;border-radius:4px;text-decoration:none}'
  + '.cta:hover{background:#7A4A12}.cta:focus-visible{outline:2px solid #7A4A12;outline-offset:2px}'
  + '@media print{.offre{display:none}}';

/** « Ce que ça change pour vous » : les consignes du niveau, celles de la fiche pays. */
function blocConsignes(m) {
  if (!m) return '';
  return '<div class="consignes"><strong>Ce que ça change pour vous</strong>'
    + [['expatries', 'Expatriés'], ['locaux', 'Personnel local'], ['installations', 'Sites'], ['vehicules', 'Véhicules']]
      .filter(([k]) => m[k] && m[k].length)
      .map(([k, n]) => '<p><strong>' + n + ' :</strong> ' + esc(m[k][0]) + '</p>').join('') + '</div>';
}

function rendre(d, { jour, genereMs, serie, dernier = false } = {}) {
  const cfg = PAYS_BULLETIN[d.cy] || { conseils: [] };
  const t = tendanceDuJour(serie, d, jour);
  const col = COULEUR_NIVEAU[d.niveau] || '#1F2937';
  const am = d.angleMort || {};

  const faits = d.faits.length
    ? '<ol class="faits">' + d.faits.map((f) => '<li><span class="cot cot-' + esc(f.cotation.cle) + '">' + esc(f.cotation.libelle) + '</span> '
      + (f.url ? '<a href="' + esc(f.url) + '" rel="noopener">' + esc(f.titre) + '</a>' : esc(f.titre))
      // Résumé court (18/12/2026) : un extrait du chapô de la source, entre
      // guillemets, pour comprendre le fait sans ouvrir l'article.
      + (f.resume ? '<p class="resume">« ' + esc(f.resume) + ' »</p>' : '')
      + (f.autres ? '<p class="meta">' + (f.autres + 1) + ' articles sur le même événement.' + (f.bilans ? ' ' + esc(f.bilans) + '.' : '') + '</p>' : '')
      + '<div class="meta">' + esc(f.source) + ' · ' + esc(heureUTC(f.publieMs)) + ' GMT · gravité estimée ' + esc(NIVEAU_ARTICLE[f.niveau] || f.niveau) + '</div></li>').join('') + '</ol>'
      + (d.faitsNotables > d.faits.length ? '<p class="meta">' + (d.faitsNotables - d.faits.length) + ' autre(s) fait(s) notable(s) dans l\'application.</p>' : '')
    : '<p>Aucun fait notable publié sur la fenêtre.</p>';

  const socle = d.socle.slice(0, 5).map((e) => '<li>' + esc(e.titre) + '<div class="meta">' + esc(e.date)
    + (e.ageJ != null ? ' (il y a ' + e.ageJ + ' j)' : '') + (e.src ? ' · ' + esc(e.src) : '') + '</div></li>').join('');
  const facteurs = d.facteurs.map((f) => '<li>' + esc(f.label) + '<div class="meta">'
    + (f.revu ? 'revu en ' + esc(moisRevu(f.revu)) : 'non daté') + '</div></li>').join('');

  return '<!doctype html>\n<html lang="fr"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + teteSeo({ titre: d.nom + ' — bulletin sécurité et sûreté du ' + dateFr(jour) + ' | SentiqS',
      // Moins de 160 caractères (19/12/2026) : Google coupe au-delà.
      description: d.nom + ' au ' + dateFr(jour) + ' : niveau d\'alerte ' + d.libelle + ', '
        + (d.faitsNotables || 0) + ' fait(s) notable(s) sur 36 h, cotés et sourcés. Bulletin quotidien SentiqS.',
      chemin: 'bulletins/' + d.cy + '/' + (dernier ? 'dernier' : jour) + '.html', indexable: dernier, pays: d.nom })
    + '<title>' + esc(d.nom) + ' — bulletin sécurité et sûreté du ' + esc(dateFr(jour)) + ' | SentiqS</title><style>'
    + ':root{color-scheme:light}body{margin:0;background:#F7F5F2;color:#1F2937;font:15px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}'
    + 'main{max-width:760px;margin:0 auto;padding:24px 16px 40px;background:#fff}'
    + 'h1{font:700 26px/1.2 Georgia,"Source Serif 4",serif;margin:4px 0 6px}h2{font:700 18px/1.3 Georgia,serif;margin:28px 0 8px;padding-top:12px;border-top:1px solid #E5E0D8}'
    + '.tag{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#4B5563}.meta{font-size:13px;color:#4B5563}'
    + '.tete{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:3px solid #171A2B;padding-bottom:8px}.tete h1{margin:0}'
    + '.une{font-size:19px;font-weight:700;line-height:1.35;margin:4px 0 8px}.consignes{background:#EFE7CF;border-radius:10px;padding:10px 14px}.consignes p{margin:4px 0}'
    + '.partage{display:block;text-align:center;padding:13px;border-radius:26px;background:#171A2B;color:#fff;font-weight:700;text-decoration:none}@media print{.partage{display:none}}'
    + '.niv{display:inline-block;padding:3px 10px;border-radius:4px;color:' + (TEXTE_SUR_NIVEAU[d.niveau] || '#fff') + ';font-weight:700;background:' + col + '}'
    + '.bref{font-size:16px;border-left:4px solid ' + col + ';padding:8px 12px;background:#FAF8F5}'
    + '.resume{margin:4px 0 3px;font-size:15px;line-height:1.5;color:#374151}ol,ul{padding-left:20px}li{margin:0 0 14px}a{color:#7A4A12}a:focus-visible{outline:2px solid #7A4A12;outline-offset:2px}'
    + '.cot{display:inline-block;font-size:12px;font-weight:700;padding:1px 7px;border-radius:3px;border:1px solid}'
    + '.cot-confirme{color:#065F46;border-color:#065F46}.cot-probable{color:#854D0E;border-color:#854D0E}.cot-non_confirme{color:#4B5563;border-color:#4B5563}'
    + '@media print{body{background:#fff}main{padding:0}a{color:#1F2937}h2{break-after:avoid}li,.bref{break-inside:avoid}}'
    + CSS_OFFRE
    + '</style></head><body><main>'
    + '<div class="tag">SentiqS · Bulletin du ' + esc(dateFr(jour)) + '</div>'
    + '<div class="tete"><h1>' + esc(d.nom) + '</h1><span class="niv">' + esc(d.libelle) + '</span></div>'
    + '<p class="meta">Établi le ' + esc(heureUTC(genereMs)) + ' GMT à partir de la collecte la plus récente. '
    + 'Diffusion visée : 7 h GMT ; le passage réel de la collecte peut la décaler jusqu\'à la mi-journée.</p>'
    + '<h2>1. L\'essentiel</h2>'
    + (d.faits.length && d.faits[0].niveau !== 'mod' ? '<p class="une">' + esc(d.faits[0].titre) + '</p>' : '')
    + '<p class="bref">' + esc(phraseEnBref(d, t)) + '</p>'
    + (d.motifPlafond ? '<p class="meta">' + esc(d.motifPlafond) + '.</p>' : '')
    + blocConsignes(d.consignes)
    + '<h2>2. Faits des ' + esc(d.fenetreH) + ' dernières heures</h2>' + faits
    + (d.nonTraduits ? '<p class="meta">' + d.nonTraduits + ' article(s) en langue étrangère en attente de traduction, non affiché(s) : voir les sources ou l\'application.</p>' : '')
    + '<p class="meta">Cotation : <strong>Confirmé</strong> = recoupé par une seconde source distincte (pas une confirmation officielle) ; '
    + '<strong>Probable</strong> = une seule source jugée fiable ; <strong>Non confirmé</strong> = une seule source, sous le seuil de fiabilité. '
    + 'La gravité est estimée automatiquement sur le titre.</p>'
    + '<h2>3. À venir (7 jours)</h2>'
    + ((d.aVenir || []).length ? '<ul>' + d.aVenir.map((e) => '<li><strong>' + esc(e.date.slice(8, 10) + '/' + e.date.slice(5, 7)) + '</strong> ' + esc(e.titre) + '</li>').join('') + '</ul>' : '<p>Rien d\'annoncé à l\'agenda.</p>')
    + '<h2>4. Ce qui porte le niveau</h2>'
    + (socle ? '<p>Incidents vérifiés les plus récents :</p><ul>' + socle + '</ul>' : '<p>Aucun incident vérifié au socle.</p>')
    + (facteurs ? '<p>Facteurs structurels :</p><ul>' + facteurs + '</ul>' : '')
    + '<h2>5. Limites de la veille</h2><ul>' + lignesAngleMort(am, d).map((l) => '<li>' + esc(l) + '</li>').join('') + '</ul>'
    + '<h2>6. Conseils officiels aux voyageurs</h2>'
    + (cfg.conseils.length ? '<ul>' + cfg.conseils.map((c) => '<li><a href="' + esc(c.url) + '" rel="noopener">' + esc(c.nom) + '</a></li>').join('') + '</ul>'
      + '<p class="meta">Liens vers les avis en vigueur, à consulter à la source : ils ne sont pas résumés ici pour ne jamais en reproduire une version périmée.</p>' : '')
    + '<p><a class="partage" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(d.nom + ' — niveau ' + d.libelle + ' — bulletin SentiqS du ' + dateFr(jour) + ' : ' + urlPublique(d.cy)) + '">Partager sur WhatsApp</a></p>'
    + blocAbonnement()
    + '<p class="meta"><a href="' + URL_SITE + 'SentiqS_Web.html">Ouvrir SentiqS</a> · <a href="../index.html">Bulletins des 54 pays</a> · Outil d\'aide à la décision : '
    + 'il ne remplace pas l\'appréciation de situation du responsable sûreté.</p>'
    + '</main></body></html>\n';
}

/** Écrit le bulletin du pays (il remplace celui de la veille). Retourne le chemin. */
function ecrire(racine, d, opts) {
  fs.mkdirSync(path.join(racine, d.cy), { recursive: true });
  const cible = cheminBulletin(racine, d.cy);
  fs.writeFileSync(cible, rendre(d, Object.assign({}, opts, { dernier: true })));
  return cible;
}

function urlPublique(cy) {
  return URL_SITE + 'bulletins/' + cy + '/dernier.html';
}

/** Le message court qui annonce le bulletin sur le canal (un par jour). */
function messageAnnonce(d, jour) {
  return { text: 'SentiqS — Bulletin ' + d.nom + ' du ' + dateFr(jour) + ' : niveau ' + d.libelle
    + ', '
    + d.faitsNotables + ' fait(s) notable(s).\n' + urlPublique(d.cy) };
}

// ── INDEX DES 54 BULLETINS ────────────────────────────────────────
// Pages ne liste pas un dossier : sans index, un bulletin de Mauritanie
// n'existerait que pour qui connaît son adresse. L'index est reconstruit à
// chaque écriture à partir d'index.json, qui garde le résumé du DERNIER
// bulletin de chaque pays (un pays non réécrit ce jour-là garde sa ligne et
// sa date : on voit qu'elle est ancienne au lieu de la perdre).

const RANG_NIVEAU = { rouge: 0, marron: 1, orange: 2, jaune: 3, vert: 4 };

function lireIndex(racine) {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(racine, 'index.json'), 'utf8'));
    if (j && j.pays && typeof j.pays === 'object') return j;
  } catch (e) { /* absent ou illisible : on repart d'un index vide */ }
  return { pays: {} };
}

/** Résumé d'un bulletin pour l'index : ce que la page imprime, rien de plus. */
function resumeBulletin(d, jour, genereMs) {
  return {
    nom: d.nom, niveau: d.niveau, libelle: d.libelle, sous: d.sous,
    faitsNotables: d.faitsNotables || 0,
    confirmes: (d.faits || []).filter((f) => f.cotation && f.cotation.cle === 'confirme').length,
    muet: !!(d.angleMort && d.angleMort.muet),
    jour, genere: genereMs ? new Date(genereMs).toISOString() : null,
  };
}

function rendreIndex(index) {
  const lignes = Object.keys(index.pays).map((cy) => Object.assign({ cy }, index.pays[cy]))
    .sort((a, b) => ((PAYS_PILOTES.includes(b.cy) ? 1 : 0) - (PAYS_PILOTES.includes(a.cy) ? 1 : 0))
      || ((RANG_NIVEAU[a.niveau] ?? 9) - (RANG_NIVEAU[b.niveau] ?? 9))
      || String(a.nom).localeCompare(String(b.nom), 'fr'));
  const recent = lignes.reduce((m, l) => (l.jour > m ? l.jour : m), '');
  const corps = lignes.map((l) => {
    const col = COULEUR_NIVEAU[l.niveau] || '#1F2937';
    return '<tr><td><a href="' + esc(l.cy) + '/dernier.html">' + esc(l.nom) + '</a>'
      + (PAYS_PILOTES.includes(l.cy) ? ' <span class="meta">(pays pilote)</span>' : '') + '</td>'
      + '<td><span class="niv" style="background:' + col + ';color:' + (TEXTE_SUR_NIVEAU[l.niveau] || '#fff') + '">' + esc(l.libelle) + '</span></td>'
      + '<td><span class="lbl">Faits notables : </span>' + (l.muet ? '<span class="meta">aucune actualité</span>' : esc(l.faitsNotables) + (l.confirmes ? ' <span class="meta">(' + esc(l.confirmes) + ' recoupé' + (l.confirmes > 1 ? 's' : '') + ')</span>' : '')) + '</td>'
      + '<td' + (l.jour !== recent ? ' class="ancien"' : '') + '><span class="lbl">du </span>' + esc(dateFr(l.jour)) + '</td></tr>';
  }).join('');
  return '<!doctype html>\n<html lang="fr"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + teteSeo({ titre: 'Bulletins sécurité et sûreté des 54 pays d\'Afrique | SentiqS',
      description: 'Le bulletin quotidien de veille sûreté des 54 pays d\'Afrique : niveau d\'alerte, faits des 36 dernières heures cotés et sourcés, conseils aux voyageurs.',
      chemin: 'bulletins/index.html', indexable: true })
    + '<title>Bulletins sécurité et sûreté — 54 pays d\'Afrique</title><style>'
    + ':root{color-scheme:light}body{margin:0;background:#F7F5F2;color:#1F2937;font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}'
    + 'main{max-width:900px;margin:0 auto;padding:24px 16px 40px;background:#fff}'
    + 'h1{font:700 26px/1.2 Georgia,"Source Serif 4",serif;margin:4px 0 6px}.tag{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#4B5563}'
    + '.meta{font-size:13px;color:#4B5563}table{width:100%;border-collapse:collapse;margin-top:16px}'
    + 'th,td{text-align:left;padding:8px 6px;border-bottom:1px solid #E5E0D8;vertical-align:top}th{font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:#4B5563}'
    + '.niv{display:inline-block;padding:2px 8px;border-radius:4px;font-weight:700;font-size:13px}.ancien{color:#9A3412}.lbl{display:none}'
    + 'a{color:#7A4A12}a:focus-visible{outline:2px solid #7A4A12;outline-offset:2px}'
    + '@media (max-width:560px){thead{display:none}tr{display:block;padding:8px 0;border-bottom:1px solid #E5E0D8}td{display:inline-block;border:0;padding:2px 8px 2px 0}td:first-child{display:block;font-weight:700}.lbl{display:inline;color:#4B5563}}'
    + '@media print{body{background:#fff}main{padding:0}a{color:#1F2937}}'
    + CSS_OFFRE
    + '</style></head><body><main>'
    + '<div class="tag">SentiqS · Bulletins quotidiens · 54 pays</div>'
    + '<h1>Bulletins sûreté du ' + esc(dateFr(recent)) + '</h1>'
    + '<p class="meta">Un bulletin par pays et par jour, établi à partir de la collecte la plus récente. '
    + 'Le pays pilote d\'abord, puis du niveau le plus grave au plus calme. Une date en couleur signale un bulletin qui n\'a pas été réécrit ce jour-là.</p>'
    + '<p class="meta">« Aucune actualité » ne veut pas dire « calme » : c\'est un pays sur lequel l\'outil ne voit rien dans la fenêtre. Chaque bulletin le précise dans « Limites de la veille ».</p>'
    + '<table><thead><tr><th>Pays</th><th>Niveau</th><th>Faits notables</th><th>Bulletin du</th></tr></thead><tbody>'
    + corps + '</tbody></table>'
    + blocAbonnement()
    + '<p class="meta"><a href="' + URL_SITE + 'SentiqS_Web.html">Ouvrir SentiqS</a> · Outil d\'aide à la décision : '
    + 'il ne remplace pas l\'appréciation de situation du responsable sûreté.</p>'
    + '</main></body></html>\n';
}

/** Ajoute le bulletin du jour à l'index et réécrit index.json + index.html. */
function mettreAJourIndex(racine, d, jour, genereMs) {
  const index = lireIndex(racine);
  index.pays[d.cy] = resumeBulletin(d, jour, genereMs);
  index.genere = genereMs ? new Date(genereMs).toISOString() : null;
  fs.mkdirSync(racine, { recursive: true });
  fs.writeFileSync(path.join(racine, 'index.json'), JSON.stringify(index, null, 1) + '\n');
  fs.writeFileSync(path.join(racine, 'index.html'), rendreIndex(index));
  return index;
}

/** Une seule ligne par jour pour les pays hors pilote, avec les plus graves nommés. */
function messageResume(resumes, jour) {
  if (!resumes.length) return null;
  const graves = resumes.filter((r) => r.niveau === 'rouge' || r.niveau === 'marron')
    .map((r) => r.nom + ' (' + r.libelle + ')');
  return { text: 'SentiqS — ' + resumes.length + ' bulletin' + (resumes.length > 1 ? 's' : '') + ' pays du ' + dateFr(jour)
    + (graves.length ? ' ; marron ou rouge : ' + graves.join(', ') : '') + '.\n' + URL_SITE + 'bulletins/index.html' };
}

module.exports = {
  OFFRE_ABONNEMENT, blocAbonnement,
  URL_SITE, SITE_CANONIQUE, teteSeo, HEURE_BULLETIN_UTC, PAYS_BULLETIN, PAYS_PILOTES, paysAEcrire,
  cheminBulletin, doitEcrire, tendanceDuJour, rendre, ecrire, urlPublique, messageAnnonce, phraseEnBref, moisRevu,
  lireIndex, resumeBulletin, rendreIndex, mettreAJourIndex, messageResume,
};

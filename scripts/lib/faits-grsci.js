// Matière du rapport mensuel GRSCI : cumul du mois, nettoyage, regroupement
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
        // d'un fait marquant (redaction-grsci.js).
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

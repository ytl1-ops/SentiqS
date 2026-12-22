// ═══════════════════════════════════════════════════════════════════════════
//  SentiqS — PARTAGE DE L'AGENDA (18/12/2026)
//
//  Demande de YORO : « Insère des modalités et formats de partage d'agenda ».
//  L'agenda partait déjà en Word, Excel, PDF, PowerPoint, image et message,
//  mais seulement depuis Rapports, avec le périmètre des Rapports. Ce module
//  ajoute ce qui manquait à un responsable sûreté :
//
//  - un fichier calendrier (.ics, norme RFC 5545) que Google Agenda, Outlook
//    et l'iPhone importent : les échéances arrivent dans SON agenda ;
//  - un classeur Excel (.xlsx) et un tableau CSV, mêmes colonnes ;
//  - un message texte groupé par date, pour WhatsApp, Telegram ou un mail ;
//  - un lien « Ajouter à Google Agenda » pour un seul événement ;
//  - le choix de la période (7 jours, 30 jours, 3 mois, tout) sur ce que
//    l'écran Agenda montre (zone, pays, type, statut).
//
//  Les entrées reçues sont déjà mises en forme par la page (titre lu dans la
//  langue de l'interface, nom du pays) : ce module ne traduit rien et
//  n'invente rien. Logique PURE (ni DOM, ni réseau), double export navigateur
//  / CommonJS. Testé par scripts/test/partage-agenda.test.js.
// ═══════════════════════════════════════════════════════════════════════════
(function (global) {
'use strict';

var JOUR = 86400000;
var MOIS_IDX = { Jan: 0, Fev: 1, 'Fév': 1, Feb: 1, Mar: 2, Avr: 3, Apr: 3, Mai: 4, May: 4, Jun: 5, Jui: 5, Jul: 6, Aou: 7, 'Aoû': 7, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11, 'Déc': 11 };
var MOIS_FR = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
var MOIS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
var MOIS_LONG_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
var MOIS_LONG_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
var JOURS_FR = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
var JOURS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Périodes proposées dans le menu de partage. null = tout ce qui vient.
var PERIODES = [
  { k: '7', jours: 7, fr: '7 jours', en: '7 days' },
  { k: '30', jours: 30, fr: '30 jours', en: '30 days' },
  { k: '90', jours: 90, fr: '3 mois', en: '3 months' },
  { k: 'tout', jours: null, fr: 'Tout', en: 'All' },
];
var PERIODE_DEFAUT = '30';
var TEXTE_MAX = 3500;       // un message WhatsApp reste lisible en dessous
var RECO_MAX = 160;         // une recommandation par ligne, pas un paragraphe
var DETAILS_LIEN_MAX = 900; // un lien Google Agenda trop long est refusé

function periode(k) {
  for (var i = 0; i < PERIODES.length; i++) if (PERIODES[i].k === String(k)) return PERIODES[i];
  return periode(PERIODE_DEFAUT);
}

// ── Dates ────────────────────────────────────────────────────────────────
// Le jour affiché à l'écran (day / month / year) fait foi ; à défaut, le jour
// UTC de _ts. La fin vient de _finMs (événement de plusieurs jours).
function jourUtc(ms) { return Math.floor(ms / JOUR) * JOUR; }
function debutJour(e) {
  var y = parseInt(e && e.year, 10), d = parseInt(e && e.day, 10);
  var m = e && e.month != null ? MOIS_IDX[String(e.month).slice(0, 3)] : undefined;
  if (m === undefined && e && e.month != null) m = MOIS_IDX[String(e.month)];
  if (y > 1900 && d >= 1 && d <= 31 && m !== undefined) return Date.UTC(y, m, d);
  if (e && typeof e._ts === 'number' && isFinite(e._ts)) return jourUtc(e._ts);
  return null;
}
function finJour(e) {
  var d = debutJour(e);
  if (d == null) return null;
  var f = e && Number(e._finMs);
  return (f && isFinite(f) && jourUtc(f) > d) ? jourUtc(f) : d;
}
// « 14:30 », « 14h30 » ; « 00:00 » veut dire « pas d'heure » dans l'agenda.
function heure(e) {
  var m = String((e && e.hour) || '').trim().match(/^(\d{1,2})\s*[:h]\s*(\d{2})$/i);
  if (!m) return null;
  var h = parseInt(m[1], 10), mi = parseInt(m[2], 10);
  if (h > 23 || mi > 59 || (h === 0 && mi === 0)) return null;
  return (h < 10 ? '0' : '') + h + (mi < 10 ? '0' : '') + mi;
}
function aaaammjj(ms) {
  var d = new Date(ms);
  var m = d.getUTCMonth() + 1, j = d.getUTCDate();
  return d.getUTCFullYear() + (m < 10 ? '0' : '') + m + (j < 10 ? '0' : '') + j;
}
function isoJour(ms) { var s = aaaammjj(ms); return s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6, 8); }

// ── Période ──────────────────────────────────────────────────────────────
// Garde ce qui n'est pas fini aujourd'hui et commence avant la fin de la
// période ; un événement achevé ne se partage pas comme une échéance. Ordre
// chronologique : c'est l'ordre d'un agenda que l'on transmet.
function filtrerPeriode(liste, jours, maintenant) {
  var auj = jourUtc(maintenant || Date.now());
  var limite = (jours == null) ? Infinity : auj + jours * JOUR;
  return (liste || []).filter(function (e) {
    if (!e || e.status === 'acheve') return false;
    var d = debutJour(e), f = finJour(e);
    if (d == null) return false;
    return f >= auj && d < limite;
  }).sort(function (a, b) {
    return (debutJour(a) - debutJour(b)) || String(heure(a) || '').localeCompare(String(heure(b) || ''))
      || String(a.title || '').localeCompare(String(b.title || ''));
  });
}

// ── Libellés ─────────────────────────────────────────────────────────────
function libelleDate(e, lang) {
  var en = lang === 'en', d = debutJour(e), f = finJour(e);
  if (d == null) return '';
  var D = new Date(d), F = new Date(f);
  var mois = en ? MOIS_EN : MOIS_FR, jours = en ? JOURS_EN : JOURS_FR;
  var h = heure(e), hTxt = h ? ' · ' + h.slice(0, 2) + ':' + h.slice(2) : '';
  if (f === d) return jours[D.getUTCDay()] + ' ' + D.getUTCDate() + ' ' + mois[D.getUTCMonth()] + hTxt;
  var memeMois = D.getUTCMonth() === F.getUTCMonth() && D.getUTCFullYear() === F.getUTCFullYear();
  return D.getUTCDate() + (memeMois ? '' : ' ' + mois[D.getUTCMonth()]) + ' → ' + F.getUTCDate() + ' ' + mois[F.getUTCMonth()];
}
function libelleJourLong(ms, lang) {
  var D = new Date(ms);
  return D.getUTCDate() + ' ' + (lang === 'en' ? MOIS_LONG_EN : MOIS_LONG_FR)[D.getUTCMonth()] + ' ' + D.getUTCFullYear();
}
function libellePeriode(k, lang) { var p = periode(k); return lang === 'en' ? p.en : p.fr; }
function libellePerimetre(o) {
  var en = o.lang === 'en';
  var p = periode(o.periode);
  var per = p.jours == null ? (en ? 'all upcoming' : 'tout ce qui vient') : (en ? 'next ' + p.en : p.fr + ' à venir');
  var n = o.nombre || 0;
  return (o.zone || (en ? 'All zones' : 'Toutes zones')) + ' · ' + per + ' · ' + n + ' ' + (en ? (n > 1 ? 'events' : 'event') : (n > 1 ? 'événements' : 'événement'));
}
function couper(t, max) {
  t = String(t || '').replace(/\s+/g, ' ').trim();
  return t.length > max ? t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : t;
}
// Une mention mise à la place d'un texte resté dans une autre langue n'est
// pas un texte : règle de YORO (19/12/2026), une actu qu'on ne peut pas
// traduire ne s'affiche pas. Le 21/12/2026, sept événements importés dans son
// Google Agenda s'intitulaient « Texte en anglais — traduction indisponible
// pour le moment (Namibie) ». Un événement sans titre lisible ne sort plus.
var MENTION_NON_TRADUIT_RE = /^(?:Traduction en cours|Translating)|(?:traduction indisponible|translation unavailable|non traduit, voir la source|not translated, see the source)/i;
function lisible(t) { return !!t && !MENTION_NON_TRADUIT_RE.test(String(t)); }
function partageables(liste) { return (liste || []).filter(function (e) { return e && lisible(e.title); }); }

// ── Sécurité (19/12/2026, YORO : « Sécurise ») ──────────────────────────
// Les titres et extraits viennent de médias tiers : rien de ce qu'ils
// contiennent ne doit agir chez le destinataire.
// - caractères de contrôle et d'inversion d'écriture retirés : un titre ne
//   peut ni casser une ligne d'un fichier, ni maquiller un texte ;
// - une cellule de tableur qui commence par = + - @ serait lue comme une
//   formule par Excel (injection de formule) : elle part précédée d'une
//   apostrophe, qu'Excel n'affiche pas ;
// - un lien n'est gardé que s'il est http(s) et d'un seul tenant.
function nettoyer(t) {
  return String(t == null ? '' : t).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '');
}
function celluleSure(v) {
  var t = nettoyer(v).replace(/^[\t\r]+/, '');
  return /^[=+\-@]/.test(t) ? "'" + t : t;
}
function lienSur(u) {
  u = String(u || '').trim();
  return (/^https?:\/\/[^\s<>"]+$/i.test(u) && !/[\u0000-\u001F\u007F]/.test(u)) ? u : '';
}

// ── Message texte ────────────────────────────────────────────────────────
// o : { lang, marque, zone, periode, maintenant, signature }
// Une ligne par événement, chacun suivi de sa recommandation quand elle
// existe ; ce qui ne tient pas est compté, jamais coupé en silence.
function message(liste, o) {
  o = o || {};
  liste = partageables(liste);
  var en = o.lang === 'en';
  var entete = (o.marque || 'SentiqS') + ' — ' + (en ? 'Security agenda' : 'Agenda sûreté') + '\n'
    + libellePerimetre({ lang: o.lang, zone: o.zone, periode: o.periode, nombre: liste.length }) + '\n'
    + (en ? 'As of ' : 'Au ') + libelleJourLong(jourUtc(o.maintenant || Date.now()), o.lang);
  if (!liste.length) {
    return entete + '\n\n' + (en ? 'No upcoming event on this scope and period.' : 'Aucun événement à venir sur ce périmètre et cette période.') + (o.signature || '');
  }
  var blocs = [], taille = entete.length, n = 0;
  for (var i = 0; i < liste.length; i++) {
    var e = liste[i];
    var l = '📅 ' + libelleDate(e, o.lang) + (e.pays ? ' — ' + (e.drapeau ? e.drapeau + ' ' : '') + e.pays : '')
      + (e.typeLibelle ? ' · ' + e.typeLibelle : '') + '\n' + nettoyer(e.title).trim();
    if (lisible(e.reco)) l += '\n→ ' + couper(nettoyer(e.reco), RECO_MAX);
    if (taille + l.length + 2 > TEXTE_MAX && n > 0) break;
    blocs.push(l); taille += l.length + 2; n++;
  }
  var reste = liste.length - n;
  var pied = reste > 0
    ? (en ? '+ ' + reste + ' more event' + (reste > 1 ? 's' : '') + ': send the calendar file or the table for the full list.'
          : '+ ' + reste + ' autre' + (reste > 1 ? 's' : '') + ' événement' + (reste > 1 ? 's' : '') + ' : envoyez le fichier calendrier ou le tableau pour la liste complète.')
    : '';
  return entete + '\n\n' + blocs.join('\n\n') + (pied ? '\n\n' + pied : '') + (o.signature || '');
}

// ── Fichier calendrier (.ics) ────────────────────────────────────────────
function echapperIcs(t) {
  return nettoyer(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');
}
// Lignes de 75 octets au plus (RFC 5545, 3.1), sans couper un caractère.
function plierIcs(ligne) {
  var out = [], cur = '', octets = 0, max = 75;
  for (var i = 0; i < ligne.length; i++) {
    var c = ligne[i];
    var code = ligne.charCodeAt(i);
    if (code >= 0xD800 && code <= 0xDBFF && i + 1 < ligne.length) { c += ligne[i + 1]; i++; }
    var n = 0;
    for (var k = 0; k < c.length; k++) {
      var cc = c.charCodeAt(k);
      n += cc < 0x80 ? 1 : cc < 0x800 ? 2 : (cc >= 0xD800 && cc <= 0xDFFF) ? 2 : 3;
    }
    if (octets + n > max) { out.push(cur); cur = ' ' + c; octets = 1 + n; }
    else { cur += c; octets += n; }
  }
  out.push(cur);
  return out.join('\r\n');
}
// Identifiant stable : réimporter le même événement le met à jour au lieu de
// le doubler dans l'agenda du destinataire.
function empreinte(t) {
  var h = 2166136261;
  t = String(t);
  for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(36);
}
function uid(e) {
  var base = e.id ? 'id:' + e.id : 't:' + String(e.title || '') + '|' + debutJour(e) + '|' + (e.pays || '');
  return 'sentiqs-' + empreinte(base) + '-' + aaaammjj(debutJour(e)) + '@sentiqs.com';
}
function descriptionEvenement(e, o) {
  var en = o.lang === 'en', l = [];
  if (lisible(e.desc)) l.push(String(e.desc).trim());
  var meta = [];
  if (e.typeLibelle) meta.push((en ? 'Type: ' : 'Type : ') + e.typeLibelle);
  if (e.impact) meta.push((en ? 'Impact: ' : 'Impact : ') + String(e.impact).toUpperCase());
  if (e.statutLibelle) meta.push((en ? 'Status: ' : 'Statut : ') + e.statutLibelle);
  if (meta.length) l.push(meta.join(' · '));
  if (lisible(e.reco)) l.push((en ? 'Recommendation: ' : 'Recommandation : ') + String(e.reco).trim());
  if (o.sources && e.src) l.push((en ? 'Source: ' : 'Source : ') + e.src + (lienSur(e.lien) ? ' — ' + lienSur(e.lien) : ''));
  l.push((o.marque || 'SentiqS') + ' — ' + (en ? 'Security agenda' : 'Agenda sûreté'));
  return l.join('\n\n');
}
function horodatageUtc(ms) {
  var d = new Date(ms), p = function (n) { return (n < 10 ? '0' : '') + n; };
  return d.getUTCFullYear() + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + 'T' + p(d.getUTCHours()) + p(d.getUTCMinutes()) + p(d.getUTCSeconds()) + 'Z';
}
// o : { lang, marque, zone, periode, maintenant, sources }
// Journée entière par défaut ; l'heure n'est mise que quand l'agenda la
// donne. Heure « flottante » (sans fuseau) : c'est l'heure locale annoncée
// dans le pays de l'événement, qu'aucun fuseau du destinataire ne doit
// décaler.
function ics(liste, o) {
  liste = partageables(liste);
  o = o || {};
  var en = o.lang === 'en';
  var maintenant = o.maintenant || Date.now();
  var nom = (o.marque || 'SentiqS') + ' — ' + (en ? 'Security agenda' : 'Agenda sûreté') + (o.zone ? ' — ' + o.zone : '');
  var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SentiqS//Agenda surete//' + (en ? 'EN' : 'FR'),
    'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + echapperIcs(nom)];
  // Abonnement : délai de relecture conseillé (Outlook et l'iPhone le
  // suivent ; Google Agenda relit à son propre rythme).
  if (o.rafraichirHeures) {
    L.push('REFRESH-INTERVAL;VALUE=DURATION:PT' + o.rafraichirHeures + 'H', 'X-PUBLISHED-TTL:PT' + o.rafraichirHeures + 'H');
  }
  (liste || []).forEach(function (e) {
    var d = debutJour(e);
    if (d == null) return;
    var f = finJour(e), h = heure(e);
    var titre = String(e.title || '').trim() + (e.pays ? ' (' + e.pays + ')' : '');
    L.push('BEGIN:VEVENT');
    L.push('UID:' + uid(e));
    L.push('DTSTAMP:' + horodatageUtc(maintenant));
    if (h && f === d) {
      L.push('DTSTART:' + aaaammjj(d) + 'T' + h + '00');
      L.push('DTEND:' + aaaammjj(d) + 'T' + h + '00');
    } else {
      L.push('DTSTART;VALUE=DATE:' + aaaammjj(d));
      L.push('DTEND;VALUE=DATE:' + aaaammjj(f + JOUR));
    }
    L.push('SUMMARY:' + echapperIcs(titre));
    if (e.pays) L.push('LOCATION:' + echapperIcs(e.pays));
    L.push('DESCRIPTION:' + echapperIcs(descriptionEvenement(e, o)));
    if (e.typeLibelle) L.push('CATEGORIES:' + echapperIcs(e.typeLibelle));
    if (o.sources && lienSur(e.lien)) L.push('URL:' + lienSur(e.lien));
    L.push('TRANSP:TRANSPARENT');
    L.push('END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.map(plierIcs).join('\r\n') + '\r\n';
}

// ── Tableau : mêmes colonnes en Excel (.xlsx, construit par la page) et en
// CSV. Point-virgule pour le CSV en français : c'est le séparateur qu'Excel
// attend sur un poste réglé en français ; la virgule en anglais.
function lignesTableau(liste, o) {
  liste = partageables(liste);
  o = o || {};
  var en = o.lang === 'en';
  var tete = en
    ? ['Start', 'End', 'Time', 'Country', 'Type', 'Status', 'Impact', 'Event', 'Description', 'Recommendation']
    : ['Début', 'Fin', 'Heure', 'Pays', 'Type', 'Statut', 'Impact', 'Événement', 'Description', 'Recommandation'];
  if (o.sources) tete = tete.concat(en ? ['Source', 'Link'] : ['Source', 'Lien']);
  var lignes = [];
  (liste || []).forEach(function (e) {
    var d = debutJour(e);
    if (d == null) return;
    var h = heure(e);
    var c = [e.pays || '', e.typeLibelle || '', e.statutLibelle || '', e.impact ? String(e.impact).toUpperCase() : '',
      String(e.title || '').trim(), lisible(e.desc) ? String(e.desc) : '', lisible(e.reco) ? String(e.reco) : ''];
    if (o.sources) c = c.concat([e.src || '', lienSur(e.lien)]);
    lignes.push([isoJour(d), isoJour(finJour(e)), h ? h.slice(0, 2) + ':' + h.slice(2) : ''].concat(c.map(celluleSure)));
  });
  return { tete: tete, lignes: lignes };
}
function csv(liste, o) {
  o = o || {};
  var sep = o.lang === 'en' ? ',' : ';';
  var q = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
  var t = lignesTableau(liste, o);
  return '\uFEFF' + [t.tete].concat(t.lignes).map(function (c) { return c.map(q).join(sep); }).join('\r\n') + '\r\n';
}

// ── Un seul événement : lien Google Agenda ───────────────────────────────
function lienGoogleAgenda(e, o) {
  o = o || {};
  var d = debutJour(e);
  if (d == null) return '';
  var f = finJour(e), h = heure(e);
  var dates = (h && f === d)
    ? aaaammjj(d) + 'T' + h + '00/' + aaaammjj(d) + 'T' + h + '00'
    : aaaammjj(d) + '/' + aaaammjj(f + JOUR);
  var p = [
    'action=TEMPLATE',
    'text=' + encodeURIComponent(nettoyer(e.title).trim() + (e.pays ? ' (' + e.pays + ')' : '')),
    'dates=' + dates,
    'details=' + encodeURIComponent(couper(descriptionEvenement(e, o), DETAILS_LIEN_MAX)),
  ];
  if (e.pays) p.push('location=' + encodeURIComponent(e.pays));
  return 'https://calendar.google.com/calendar/render?' + p.join('&');
}

// Nom de fichier : marque, périmètre, période, date du jour.
function nomFichier(o, ext) {
  var b = (String(o.zone || '').normalize ? String(o.zone || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '') : String(o.zone || ''))
    .replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  var p = periode(o.periode);
  return 'SentiqS_Agenda' + (b ? '_' + b : '') + '_' + (p.jours == null ? 'tout' : p.jours + 'j') + '_' + isoJour(jourUtc(o.maintenant || Date.now())) + '.' + ext;
}

// ── Abonnement « Synchroniser avec Google Agenda » (19/12/2026) ──────────
// YORO : « une case à cocher pour actualiser Google Agenda en permanence à
// partir du rendu du module Agenda », pays au choix (tous, un ou plusieurs).
// Le fichier d'abonnement vit à une adresse secrète propre au compte (jeton
// de 128 bits), refaite par le job ; Google Agenda, Outlook ou l'iPhone le
// relisent d'eux-mêmes. Rien n'est versionné dans le dépôt public.
var JETON_RE = /^[a-f0-9]{32}$/;
var CODE_PAYS_RE = /^[A-Z]{2}$/;
var ABONNEMENT_PASSE_J = 30;   // un événement fini reste 30 jours dans l'agenda abonné
var ABONNEMENT_MAX_PAYS = 54;
function jetonValide(j) { return JETON_RE.test(String(j || '')); }
// Les pays choisis : codes de deux lettres, sans doublon ; liste vide = tous.
function paysAbonnement(liste) {
  var vus = {};
  return (Array.isArray(liste) ? liste : []).map(function (c) { return String(c || '').toUpperCase(); })
    .filter(function (c) { if (!CODE_PAYS_RE.test(c) || vus[c]) return false; vus[c] = 1; return true; })
    .slice(0, ABONNEMENT_MAX_PAYS);
}
// Entrées du rendu de l'Agenda gardées pour un abonnement : pays choisis,
// à venir ou finies depuis moins de 30 jours. Les sources ne sortent jamais.
function entreesAbonnement(rendu, pays, maintenant) {
  var choix = paysAbonnement(pays), tous = !choix.length;
  var seuil = jourUtc(maintenant || Date.now()) - ABONNEMENT_PASSE_J * JOUR;
  return (rendu || []).filter(function (e) {
    if (!e || !lisible(e.title)) return false;
    // « Tous les pays » garde aussi les événements régionaux, sans pays unique.
    var code = String(e.code || '').toUpperCase();
    if (!tous && (!CODE_PAYS_RE.test(code) || choix.indexOf(code) === -1)) return false;
    var d = debutJour(e);
    return d != null && finJour(e) >= seuil;
  }).map(function (e) {
    var c = {};
    for (var k in e) if (k !== 'src' && k !== 'lien' && k !== 'surl') c[k] = e[k];
    return c;
  }).sort(function (a, b) { return debutJour(a) - debutJour(b) || String(a.title).localeCompare(String(b.title)); });
}
function fluxAbonnement(rendu, o) {
  o = o || {};
  var liste = entreesAbonnement(rendu, o.pays, o.maintenant);
  return { nombre: liste.length, ics: ics(liste, { lang: o.lang, marque: o.marque, zone: o.zone, maintenant: o.maintenant, sources: false, rafraichirHeures: o.rafraichirHeures || 3 }) };
}
// Adresse d'abonnement d'un jeton, à côté de la page qui l'a créé.
function cheminFlux(jeton) { return jetonValide(jeton) ? 'agenda/flux/' + jeton + '.ics' : ''; }
// Lien qui ouvre Google Agenda sur « Ajouter cet agenda » avec l'adresse.
function lienAbonnementGoogle(urlHttps) {
  var u = String(urlHttps || '');
  if (!/^https:\/\/[^\s]+\.ics$/.test(u)) return '';
  return 'https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(u.replace(/^https:/, 'webcal:'));
}

var API = {
  PERIODES: PERIODES, PERIODE_DEFAUT: PERIODE_DEFAUT, TEXTE_MAX: TEXTE_MAX,
  periode: periode, debutJour: debutJour, finJour: finJour, heure: heure,
  filtrerPeriode: filtrerPeriode, libelleDate: libelleDate, libellePeriode: libellePeriode, libellePerimetre: libellePerimetre,
  message: message, ics: ics, csv: csv, lignesTableau: lignesTableau, lienGoogleAgenda: lienGoogleAgenda, nomFichier: nomFichier,
  echapperIcs: echapperIcs, plierIcs: plierIcs, uid: uid, nettoyer: nettoyer, celluleSure: celluleSure, lienSur: lienSur,
  jetonValide: jetonValide, paysAbonnement: paysAbonnement, entreesAbonnement: entreesAbonnement, fluxAbonnement: fluxAbonnement,
  cheminFlux: cheminFlux, lienAbonnementGoogle: lienAbonnementGoogle, ABONNEMENT_PASSE_J: ABONNEMENT_PASSE_J,
};
if (typeof module !== 'undefined' && module.exports) module.exports = API;
else global.SentiqPartageAgenda = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);

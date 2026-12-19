// Domaine canonique des pages publiques (référencement, 14/11/2026).
//
// Le même dossier web/ est servi à trois adresses : GitHub Pages
// (ytl1-ops.github.io/SentiqS), Firebase (sentiqs-235ce.web.app) et son alias
// sentiqs-235ce.firebaseapp.com. Pour un moteur de recherche, ce sont trois
// copies du même site qui se concurrencent. Le domaine retenu est
// sentiqs-235ce.web.app : c'est une racine (robots.txt et sitemap.xml y sont
// lus, ce que GitHub Pages ne permet pas sous /SentiqS/), il porte les
// en-têtes HTTP de firebase.json, et l'application Android l'ouvre déjà.
//
// Chargé par les pages publiques ET, depuis le 19/12/2026, par l'application
// et abonnement.html : les règles de GitHub Pages interdisent d'y faire
// tourner un service vendu sur abonnement. GitHub Pages ne sert plus que de
// renvoi (et des fichiers de données, .ics d'abonnement compris).
//
// Les réglages locaux (marque, logo, identités, préférences) vivent dans le
// navigateur, par adresse. Pour ne pas les perdre au renvoi, l'ancienne
// adresse les confie à window.name, qui suit l'onglet d'une adresse à
// l'autre ; la nouvelle ne les reprend que si la page précédente était
// ytl1-ops.github.io (referrer), que pour des clés SentiqS hors session et
// caches, et sans écraser une clé déjà posée chez elle.
(function (racine) {
  'use strict';
  var CANONIQUE = 'https://sentiqs-235ce.web.app';

  // Adresse canonique d'une adresse servie, ou null si elle l'est déjà ou si
  // elle n'est pas une copie connue (poste local, banc de test).
  function adresseCanonique(loc) {
    var h = String(loc.hostname || '').toLowerCase(), chemin = loc.pathname || '/';
    if (h === 'ytl1-ops.github.io') {
      if (!/^\/SentiqS(\/|$)/.test(chemin)) return null;
      chemin = chemin.replace(/^\/SentiqS/, '') || '/';
    } else if (h !== 'sentiqs-235ce.firebaseapp.com') {
      return null;
    }
    if (/^\/__\//.test(chemin)) return null; // pages internes de Firebase Auth
    return CANONIQUE + chemin + (loc.search || '') + (loc.hash || '');
  }

  var PREFIXE_TRANSFERT = 'SENTIQS_REGLAGES:';
  var TRANSFERT_MAX = 3 * 1024 * 1024;
  // Clés qu'on transporte : préférences et réglages, jamais la session ni les
  // caches (ils se refont seuls) ni les données d'administration.
  function cleTransferable(k) {
    k = String(k || '');
    if (!/^(sentinel_|sentiq_|sentiqs_)/.test(k)) return false;
    // notif_offre (19/12/2026) : l'autorisation des notifications vaut pour
    // une seule adresse. Reprise telle quelle, « Activer » touché sur l'ancienne
    // adresse cachait sept jours l'offre sur la nouvelle, où l'autorisation
    // repart de zéro : plus aucune notification d'écran verrouillé.
    if (/notif_offre/i.test(k)) return false;
    return !/(auth|session|cache|snapshot|health|lastcollect|traffic|users_v1|pending|paiements|src_health|proxy)/i.test(k);
  }
  function paquetReglages(stockage) {
    var out = {}, taille = 0;
    try {
      for (var i = 0; i < stockage.length; i++) {
        var k = stockage.key(i);
        if (!cleTransferable(k)) continue;
        var v = stockage.getItem(k);
        if (typeof v !== 'string') continue;
        if (taille + k.length + v.length > TRANSFERT_MAX) continue;
        out[k] = v; taille += k.length + v.length;
      }
    } catch (_) {}
    return out;
  }
  // Reprise côté adresse canonique : renvoie le nombre de clés posées.
  function reprendreReglages(nom, referrer, stockage) {
    if (typeof nom !== 'string' || nom.indexOf(PREFIXE_TRANSFERT) !== 0) return 0;
    if (!/^https:\/\/ytl1-ops\.github\.io\//.test(String(referrer || ''))) return 0;
    var paquet; try { paquet = JSON.parse(nom.slice(PREFIXE_TRANSFERT.length)); } catch (_) { return 0; }
    if (!paquet || typeof paquet !== 'object') return 0;
    var n = 0;
    Object.keys(paquet).forEach(function (k) {
      if (!cleTransferable(k) || typeof paquet[k] !== 'string') return;
      try { if (stockage.getItem(k) === null) { stockage.setItem(k, paquet[k]); n++; } } catch (_) {}
    });
    return n;
  }

  var api = { CANONIQUE: CANONIQUE, adresseCanonique: adresseCanonique, cleTransferable: cleTransferable,
              paquetReglages: paquetReglages, reprendreReglages: reprendreReglages, PREFIXE_TRANSFERT: PREFIXE_TRANSFERT };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  racine.SentiqDomaine = api;
  try {
    // Un navigateur piloté (job, bancs de mesure) ne doit jamais partir.
    if (racine.navigator && racine.navigator.webdriver) return;
    var nom = racine.name;
    if (nom && String(nom).indexOf(PREFIXE_TRANSFERT) === 0) {
      reprendreReglages(nom, racine.document && racine.document.referrer, racine.localStorage);
      racine.name = '';
    }
    var cible = adresseCanonique(racine.location);
    if (cible) {
      try {
        var paquet = paquetReglages(racine.localStorage);
        if (Object.keys(paquet).length) racine.name = PREFIXE_TRANSFERT + JSON.stringify(paquet);
      } catch (_) {}
      racine.location.replace(cible);
    }
  } catch (_) {}
})(typeof window !== 'undefined' ? window : globalThis);

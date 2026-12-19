// SentiqS — © 2026 l'éditeur de SentiqS, tous droits réservés.
// Reproduction, réhébergement ou réutilisation du code interdits sans accord
// écrit (voir LICENSE et web/legal/mentions-legales.html).
//
// Origine officielle (19/12/2026, protection contre la copie).
//
// Le code d'une application web est servi au navigateur : on ne peut pas
// empêcher quelqu'un de l'enregistrer. Ce qu'on peut faire, c'est qu'une copie
// mise en ligne ailleurs se signale d'elle-même. Hors des adresses officielles,
// la page affiche un bandeau qui renvoie vers la version officielle. Ce
// n'est pas un verrou (un copieur peut retirer ce fichier) : le vrai verrou
// est côté Firebase (domaines autorisés de la connexion, règles Firestore),
// qui refuse la connexion et les données à une copie hébergée ailleurs.
//
// Ne bloque rien, ne redirige pas : un bandeau seulement, pour ne jamais
// gêner un usage légitime (traduction Google, poste local, bancs de test).
(function (racine) {
  'use strict';
  var OFFICIELLE = 'https://sentiqs-235ce.web.app/';

  // Adresses où SentiqS est chez lui. Les canaux d'aperçu Firebase
  // (sentiqs-235ce--nom-xxxx.web.app) servent les versions d'essai.
  function hoteOfficiel(hote) {
    var h = String(hote || '').toLowerCase().replace(/\.$/, '');
    if (h === '' || h === 'localhost' || h === '127.0.0.1' || h === '[::1]') return true;
    if (h === 'sentiqs-235ce.web.app' || h === 'sentiqs-235ce.firebaseapp.com') return true;
    if (/^sentiqs-235ce--[a-z0-9-]+\.web\.app$/.test(h)) return true;
    if (h === 'ytl1-ops.github.io') return true;
    if (h === 'sentiqs.com' || /\.sentiqs\.com$/.test(h)) return true;
    // Traduction de page par Google : la page reste la nôtre.
    if (/\.translate\.goog$/.test(h)) return true;
    return false;
  }

  var api = { OFFICIELLE: OFFICIELLE, hoteOfficiel: hoteOfficiel };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  racine.SentiqOrigine = api;
  try {
    if (racine.navigator && racine.navigator.webdriver) return;
    if (hoteOfficiel(racine.location.hostname)) return;
    var poser = function () {
      if (document.getElementById('sentiqsCopieNonOfficielle')) return;
      var b = document.createElement('div');
      b.id = 'sentiqsCopieNonOfficielle';
      b.setAttribute('role', 'alert');
      b.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:2147483647;padding:10px 14px;'
        + 'background:#8B1A1A;color:#fff;font:600 14px/1.4 system-ui,sans-serif;text-align:center';
      b.appendChild(document.createTextNode('Copie non officielle de SentiqS. La version officielle est sur '));
      var a = document.createElement('a');
      a.href = OFFICIELLE;
      a.textContent = 'sentiqs-235ce.web.app';
      a.style.cssText = 'color:#fff;text-decoration:underline';
      a.rel = 'noopener';
      b.appendChild(a);
      b.appendChild(document.createTextNode('.'));
      document.body.appendChild(b);
    };
    if (document.body) poser(); else document.addEventListener('DOMContentLoaded', poser);
  } catch (_) {}
})(typeof window !== 'undefined' ? window : globalThis);

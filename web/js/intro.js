// ═══════════════════════════════════════════════════════════════════════════
//  SentiqS — PAGE DE GARDE (animation d'ouverture)
//
//  Une seule logique pour les deux endroits où l'animation de marque joue
//  avant qu'on puisse saisir un mot de passe :
//    · web/index.html       — plein écran, avant le contenu de la page ;
//    · web/SentiqS_Web.html — dans #authOverlay, avant la carte de connexion.
//
//  Elle ne joue QU'UNE FOIS PAR ONGLET : le drapeau de sessionStorage est
//  partagé (même origine), donc l'enchaînement accueil → connexion ne rejoue
//  jamais l'animation. Le bouton « Passer » (ou Échap) l'arrête à tout moment.
//
//  Et UNE FOIS PAR JOUR ET PAR APPAREIL (localStorage, 19/12/2026) : le
//  raccourci de l'écran d'accueil du téléphone ouvre un onglet neuf à chaque
//  lancement, donc une session vide, et les 7 s d'animation passaient avant
//  chaque consultation. Stockage de l'appareil refusé : seule la règle par
//  onglet s'applique, rien ne bloque.
//
//  Elle s'efface au lieu de gêner dès que quelque chose cloche :
//    · stockage de session refusé (navigation privée stricte) ;
//    · préférence « réduire les animations » ;
//    · économiseur de données / connexion 2G ;
//    · lecture automatique refusée, fichier illisible, ou démarrage trop lent.
//  Dans tous ces cas la page apparaît immédiatement, comme avant.
//
//  Pendant la lecture, tout le reste de la page est rendu inerte (clavier et
//  lecteurs d'écran) : on ne peut pas tabuler dans les champs masqués par la
//  vidéo.
//
//  Ne touche jamais au chemin automatisé : la collecte planifiée ouvre
//  SentiqS_Web.html avec #collecteur-<JETON> ; checkCollectorSession() la
//  traite avant tout appel à lancer(), qui n'est donc jamais atteint.
//
//  Module à injection : l'environnement (stockage, préférences, connexion,
//  adresse) se passe en paramètre, ce qui le rend testable sans navigateur.
// ═══════════════════════════════════════════════════════════════════════════
(function (global) {
  'use strict';

  var CLE = 'sentinel_intro_vue';
  var CLE_JOUR = 'sentinel_intro_jour';

  // Date locale de l'appareil (AAAA-MM-JJ) : « une fois par jour » se compte
  // sur le jour que voit l'utilisateur, pas en UTC.
  function jourLocal(d) {
    d = d || new Date();
    var deux = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate());
  }
  var DELAI_DEMARRAGE_MS = 6000;

  // Lit l'environnement réel. Chaque accès est protégé : sessionStorage lève
  // une exception (et non une valeur nulle) quand le navigateur le refuse.
  function envNavigateur(w) {
    w = w || global;
    var stockage = null;
    try { stockage = w.sessionStorage; } catch (_) { stockage = null; }
    var appareil = null;
    try { appareil = w.localStorage || null; } catch (_) { appareil = null; }
    var mouvementReduit = false;
    try {
      mouvementReduit = !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (_) {}
    var connexionLente = false;
    try {
      var c = w.navigator && (w.navigator.connection || w.navigator.mozConnection || w.navigator.webkitConnection);
      connexionLente = !!(c && (c.saveData || /(^|-)2g$/.test(String(c.effectiveType || ''))));
    } catch (_) {}
    // Requête média (cadrage portrait / paysage) : protégée, un navigateur sans
    // matchMedia lit simplement la variante paysage.
    var media = function (q) {
      try { return !!(w.matchMedia && w.matchMedia(q).matches); } catch (_) { return false; }
    };
    var hash = '', referrer = '', origine = '';
    try { hash = w.location.hash || ''; } catch (_) {}
    try { referrer = w.document.referrer || ''; } catch (_) {}
    try { origine = w.location.origin || ''; } catch (_) {}
    return { stockage: stockage, appareil: appareil, jour: jourLocal(), mouvementReduit: mouvementReduit, connexionLente: connexionLente,
             hash: hash, referrer: referrer, origine: origine, media: media };
  }

  // Renvoie le motif pour lequel il ne faut PAS jouer l'animation, ou null.
  // options.ignorerNavigationInterne : sur la page d'accueil, un lien profond
  // (#tarifs) ou un clic depuis une autre page du site n'est pas une « arrivée ».
  function raisonDeSaut(env, options) {
    if (!env || !env.stockage) return 'stockage';
    try {
      if (env.stockage.getItem(CLE) === '1') return 'deja-vue';
    } catch (_) { return 'stockage'; }
    if (env.appareil && env.jour) {
      try { if (env.appareil.getItem(CLE_JOUR) === env.jour) return 'deja-vue-aujourdhui'; } catch (_) {}
    }
    if (env.mouvementReduit) return 'mouvement-reduit';
    if (env.connexionLente) return 'connexion-lente';
    if (options && options.ignorerNavigationInterne) {
      if (env.hash && env.hash !== '#') return 'ancre';
      if (env.referrer && env.origine && env.referrer.indexOf(env.origine) === 0) return 'navigation-interne';
    }
    return null;
  }

  // Garde, avant la première lecture, les seules variantes faites pour l'écran.
  // Chaque <source> qui porte un attribut media (la variante portrait, cadrée
  // sur le logo) est retirée si l'écran ne lui correspond pas ; les sources sans
  // media (paysage) restent en repli. Le navigateur lit ensuite la première
  // source qu'il sait décoder (AV1 avant H.264).
  //
  // Pourquoi ne pas se fier au seul attribut media : tous les navigateurs ne
  // l'appliquent pas aux <video>, et ceux qui l'ignorent prendraient la
  // variante portrait sur un ordinateur. Incident du 15/11/2026 : la vidéo
  // 16:9 en « cover » ne montrait, sur un téléphone en portrait, que 26 % de sa
  // largeur — « SentiQs » et la devise étaient coupés des deux côtés.
  // Renvoie le nombre de sources retirées.
  function choisirSources(video, env) {
    var retirees = 0;
    var correspond = env && typeof env.media === 'function' ? env.media : function () { return false; };
    var liste = [];
    try { liste = Array.prototype.slice.call(video.querySelectorAll('source')); } catch (_) { return 0; }
    liste.forEach(function (s) {
      var q = s.getAttribute && s.getAttribute('media');
      if (q && !correspond(q)) {
        try { s.parentNode.removeChild(s); retirees++; } catch (_) {}
      }
    });
    if (retirees && typeof video.load === 'function') { try { video.load(); } catch (_) {} }
    return retirees;
  }

  function marquerVue(env) {
    try { env.stockage.setItem(CLE, '1'); } catch (_) {}
    if (env.appareil && env.jour) { try { env.appareil.setItem(CLE_JOUR, env.jour); } catch (_) {} }
  }

  // els : { overlay, video, skip }. options : { env, delaiMs, ignorerNavigationInterne,
  // onFin(motif) } — onFin est appelée exactement une fois, qu'on ait joué ou non.
  // Renvoie true si l'animation est en cours de lecture.
  function lancer(els, options) {
    options = options || {};
    var onFin = typeof options.onFin === 'function' ? options.onFin : function () {};
    var env = options.env || envNavigateur();
    var raison = raisonDeSaut(env, options);
    if (raison || !els || !els.overlay || !els.video) {
      onFin(raison || 'absente');
      return false;
    }

    var overlay = els.overlay, video = els.video, skip = els.skip || null;
    var doc = overlay.ownerDocument;
    var racine = doc.documentElement;
    var fini = false;
    var minuteur = null;
    var inertes = [];

    function surTouche(e) { if (e && e.key === 'Escape') fin('passee'); }
    function surFin() { fin('terminee'); }
    function surErreur() { fin('erreur'); }
    // Première image : la vidéo apparaît en fondu depuis le noir (classe
    // intro-joue, voir la feuille de style) au lieu de surgir d'un coup.
    function surLecture() {
      if (minuteur) { clearTimeout(minuteur); minuteur = null; }
      overlay.classList.add('intro-joue');
    }
    function surClic() { fin('passee'); }
    // Barre de progression : la duree restante se lit sans chiffre.
    function surTemps() {
      try { if (video.duration > 0) overlay.style.setProperty('--p', String(Math.min(1, video.currentTime / video.duration))); } catch (_) {}
    }

    choisirSources(video, env);
    var sources = [];
    try { sources = Array.prototype.slice.call(video.querySelectorAll('source')); } catch (_) {}

    function fin(motif) {
      if (fini) return;
      fini = true;
      if (minuteur) { clearTimeout(minuteur); minuteur = null; }
      doc.removeEventListener('keydown', surTouche);
      doc.removeEventListener('DOMContentLoaded', rendreInerte);
      video.removeEventListener('ended', surFin);
      video.removeEventListener('error', surErreur);
      video.removeEventListener('playing', surLecture);
      video.removeEventListener('timeupdate', surTemps);
      sources.forEach(function (s) { s.removeEventListener('error', surErreur); });
      if (skip) skip.removeEventListener('click', surClic);
      // Sortie en fondu (options.fondu, en ms) : la page se revele sous
      // l'animation au lieu de surgir d'un coup. Seulement quand l'animation a
      // vraiment joue ; un saut (mouvement reduit, erreur...) reste immediat.
      var fondu = Number(options.fondu) || 0;
      if (fondu > 0 && (motif === 'terminee' || motif === 'passee')) {
        overlay.classList.add('intro-sortie');
        setTimeout(function () { overlay.classList.add('hidden'); overlay.classList.remove('intro-sortie'); overlay.classList.remove('intro-joue'); }, fondu);
      } else {
        overlay.classList.add('hidden');
        overlay.classList.remove('intro-joue');
      }
      racine.classList.remove('intro-actif');
      inertes.forEach(function (e) { e.inert = false; });
      inertes = [];
      try { video.pause(); } catch (_) {}
      if (skip && doc.activeElement === skip) { try { skip.blur(); } catch (_) {} }
      marquerVue(env);
      onFin(motif);
    }

    overlay.classList.remove('hidden');
    racine.classList.add('intro-actif');
    // Le reste de la page devient inerte tant que la vidéo couvre l'écran. Sur la
    // page d'accueil l'overlay est le premier élément du <body> : ses voisins ne
    // sont pas encore analysés au moment du lancement, d'où le second passage.
    function rendreInerte() {
      if (fini) return;
      try {
        Array.prototype.forEach.call(overlay.parentNode.children, function (e) {
          if (e === overlay || e.inert || /^(SCRIPT|STYLE|LINK|NOSCRIPT)$/.test(e.tagName)) return;
          e.inert = true;
          inertes.push(e);
        });
      } catch (_) {}
    }
    rendreInerte();
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', rendreInerte);

    video.addEventListener('ended', surFin);
    video.addEventListener('error', surErreur);
    video.addEventListener('playing', surLecture);
    video.addEventListener('timeupdate', surTemps);
    sources.forEach(function (s) { s.addEventListener('error', surErreur); });
    if (skip) skip.addEventListener('click', surClic);
    doc.addEventListener('keydown', surTouche);
    minuteur = setTimeout(function () { fin('delai'); }, options.delaiMs || DELAI_DEMARRAGE_MS);
    if (skip) { try { skip.focus({ preventScroll: true }); } catch (_) {} }

    try {
      var p = video.play();
      if (p && typeof p.catch === 'function') p.catch(function () { fin('autoplay-refuse'); });
    } catch (_) { fin('autoplay-refuse'); }
    return !fini;
  }

  var api = { CLE: CLE, CLE_JOUR: CLE_JOUR, DELAI_DEMARRAGE_MS: DELAI_DEMARRAGE_MS,
              envNavigateur: envNavigateur, raisonDeSaut: raisonDeSaut,
              choisirSources: choisirSources, lancer: lancer };
  global.SentiqIntro = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

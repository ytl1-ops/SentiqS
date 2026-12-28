// ═══════════════════════════════════════════════════════════════════════════
//  SentiqS — configuration web PUBLIQUE du projet Firebase
//
//  Firebase est le seul fournisseur depuis le 15/11/2026 (Supabase retiré) :
//  connexion, comptes, journal des connexions, cache d'actus, agenda,
//  configuration, paiements déclarés (voir web/js/firebase.js et FIREBASE.md).
//  Remettre null ici rend l'application « service indisponible ».
//
//  Ces valeurs ne sont PAS des secrets : Firebase les destine à être lues par
//  n'importe quel navigateur (« Paramètres du projet > Vos applications >
//  Configuration du SDK »). La protection des données est portée par les
//  règles Firestore (firebase/firestore.rules), jamais par ces valeurs. Le
//  compte de service des workflows, lui, est un secret : il ne vit que dans
//  les secrets GitHub Actions, jamais ici.
// ═══════════════════════════════════════════════════════════════════════════
//
//  Projet « SentiqS » (sentiqs-235ce), créé le 21/10/2026, plan Spark.
window.SENTIQ_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCig0xMaVB0YOv4zuYeQeGfTgCuw3ETR4c',
  authDomain: 'sentiqs-235ce.firebaseapp.com',
  projectId: 'sentiqs-235ce',
  appId: '1:281714171549:web:c15bb3211bd6e2d9cdfe74',
  // Numéro du projet, public lui aussi (il figure dans appId) : exigé par le
  // module de notifications (alertes appli fermée, 20/12/2026).
  messagingSenderId: '281714171549',
};

// Servie par Firebase Hosting (sentiqs-235ce.web.app), la page fait passer la
// connexion Google par son PROPRE domaine (/__/auth/handler, fourni par
// Hosting). Avec firebaseapp.com, Chrome cloisonne le stockage entre les deux
// domaines : une connexion par redirection (fenêtre surgissante bloquée)
// revient sans session, et l'écran de connexion réapparaît sans message
// (01/11/2026, compte administrateur). Sur GitHub Pages, rien ne change.
//
// SUSPENDU le 18/11/2026 : Google refuse alors la connexion (« Accès bloqué :
// la demande de cette appli n'est pas valide », redirect_uri_mismatch), parce
// que https://sentiqs-235ce.web.app/__/auth/handler n'est pas dans les URI de
// redirection du client OAuth « Web client (auto created by Google Service) »
// (console Google Cloud > API et services > Identifiants). Aucune API ne
// permet de l'y ajouter. Tant qu'il n'y est pas, la connexion passe par
// firebaseapp.com : la fenêtre Google (signInWithPopup) fonctionne, seul le
// repli par redirection, quand le navigateur bloque la fenêtre, peut revenir
// sans session. L'URI ajoutée, passer DOMAINE_AUTH_HOSTING à true.
// « Continuer avec Microsoft » (28/12/2026) : bouton caché tant que le
// fournisseur Microsoft n'est pas activé dans la console Firebase (avec
// l'identifiant et le secret de l'application inscrite chez Microsoft Entra,
// jamais dans ce dépôt). Une fois activé et essayé, passer à true.
var CONNEXION_MICROSOFT = false;
var DOMAINE_AUTH_HOSTING = false;
(function () {
  var c = window.SENTIQ_FIREBASE_CONFIG;
  var h = typeof location !== 'undefined' ? String(location.hostname || '') : '';
  if (DOMAINE_AUTH_HOSTING && c && (h === c.projectId + '.web.app' || h === c.projectId + '.firebaseapp.com')) c.authDomain = h;
})();

// Bouton « Payer maintenant » : l'accès s'ouvre tout seul après le paiement.
// Le navigateur ne décide rien : il demande la page de paiement au serveur
// (serveur/paiement/), qui seul confirme et ouvre l'accès.
(function (global) {
  'use strict';
  // url : adresse https du serveur de paiement (vide = bouton absent, et
  // l'ajouter au connect-src de la CSP). essai : seul l'administrateur le voit.
  var CONFIG = { url: '', essai: true };
  function visible(cfg, admin) { return /^https:\/\//.test(cfg.url || '') && (!cfg.essai || !!admin); }
  function referenceRetour(recherche) {
    var m = /[?&]reference=(sq-[0-9a-f-]{36})(&|$)/.exec(String(recherche || ''));
    return m ? m[1] : '';
  }
  async function appeler(cfg, chemin, jeton, corps, fetchFn) {
    var r = await (fetchFn || global.fetch)(cfg.url + chemin, {
      method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + jeton }, body: JSON.stringify(corps),
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  var API = { CONFIG: CONFIG, visible: visible, referenceRetour: referenceRetour, appeler: appeler };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.SentiqPaiementAuto = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);

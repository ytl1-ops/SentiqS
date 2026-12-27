// ============================================================
// SentiqS — poids des incidents vérifiés automatiquement
// (scripts/lib/incidents-verifies.js, web/historique/incidents-verifies.json).
//
// Ils s'ajoutent au dossier saisi à la main, sans jamais rien en retrancher :
// poids dégressif avec l'âge (comme tout incident daté) et plafonné par pays.
// Ils n'ouvrent pas à eux seuls le rouge (le verrou reste le dossier humain).
// ============================================================
(function (racine, fabrique) {
  const api = fabrique();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else Object.assign(racine, api);
})(typeof self !== 'undefined' ? self : this, function () {
  const FENETRE_JOURS = 90;
  const POIDS_AUTO_MAX = 4;

  // poidsDe : poidsVerifie du noyau (décroissance selon la date).
  function poidsIncidentsAuto(incidents, poidsDe, maintenant) {
    const somme = (incidents || []).reduce((s, e) => s + poidsDe(e, maintenant).poids, 0);
    return Math.round(Math.min(POIDS_AUTO_MAX, somme) * 10) / 10;
  }

  // Remplace dans la liste les incidents automatiques par ceux du fichier.
  function fusionnerIncidentsAuto(liste, fichier) {
    if (!fichier || !fichier.pays) return false;
    for (let i = liste.length - 1; i >= 0; i--) if (liste[i].auto) liste.splice(i, 1);
    for (const l of Object.values(fichier.pays)) for (const e of l) liste.push(Object.assign({ auto: true }, e));
    return true;
  }

  return { FENETRE_JOURS, POIDS_AUTO_MAX, poidsIncidentsAuto, fusionnerIncidentsAuto };
});

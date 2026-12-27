'use strict';
// « À venir » des bulletins pays : un complément, jamais bloquant (27/12/2026).
// Depuis son ajout le 25/12, l'appel attendait l'agenda et sa traduction sans
// limite : le passage de collecte dépassait ses 20 min chaque jour après 6 h GMT
// (26/12 : 17 bulletins sur 54 ; 27/12 : 10), et tout ce qui suit était sauté.
// Au-delà du délai par pays ou du budget du passage, le bulletin part sans
// cette rubrique.
function aVenirBorne({ delaiMs = 20000, budgetMs = 3 * 60 * 1000, maintenant = Date.now, avertir = console.warn } = {}) {
  let depense = 0;
  return async function (pays, appel) {
    if (depense >= budgetMs) return [];
    const debut = maintenant();
    let minuterie;
    let coupe = 0; // délai accordé, compté en entier s'il est épuisé
    const accorde = Math.min(delaiMs, budgetMs - depense);
    const delai = new Promise((resolve) => { minuterie = setTimeout(resolve, accorde, null); });
    try {
      const liste = await Promise.race([Promise.resolve().then(appel), delai]);
      if (liste === null) coupe = accorde;
      if (liste === null) avertir('  Bulletin ' + pays + ' : « À venir » trop long, bulletin écrit sans.');
      return Array.isArray(liste) ? liste : [];
    } catch (_) {
      return [];
    } finally {
      clearTimeout(minuterie);
      // Une minuterie peut sonner 1 ms tôt : le budget restait ouvert.
      depense += Math.max(maintenant() - debut, coupe);
    }
  };
}
module.exports = { aVenirBorne };

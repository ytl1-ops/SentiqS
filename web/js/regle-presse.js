// Règle presse de SentiqS (18/12/2026).
//
// YORO : « Conforme la collecte au cadre juridique pour éviter toutes plaintes
// d'organe de presse. »
//
// Ce que SentiqS reprend d'un article, partout (écran, cache partagé, cumul
// mensuel, rapports Word, PDF et PowerPoint, Présentation 1, Veille active) :
//   · le titre, le nom du média, la date et le lien vers l'article ;
//   · au plus EXTRAIT_PRESSE_MAX caractères du chapô que le média publie
//     lui-même dans son flux, entre guillemets, attribué : un très court
//     extrait, ce que le droit voisin des éditeurs de presse laisse libre
//     (France, CPI art. L. 211-3-1 et L. 218-2 ; directive UE 2019/790,
//     art. 15) et ce que permet la courte citation (Berne, art. 10) ;
//   · rien d'autre : la page de l'article n'est jamais lue pour en tirer du
//     texte ou une image, aucune photo d'un média n'est copiée dans un
//     document, et une image n'est montrée à l'écran que si le média la
//     publie dans son propre flux, depuis son adresse, avec son lien.
// Un média qui demande son retrait est retiré sous trois jours ouvrés
// (node scripts/regle-presse.js --retirer DOMAINE, mentions légales
// « Éditeurs de presse » et « Signalement »).
//
// Pur, sans dépendance : chargé par la page et par le job (double export).

(function (racine) {
  'use strict';

  const EXTRAIT_PRESSE_MAX = 200;
  // Seule une phrase d'au moins ce nombre de caractères sert de point de
  // coupe : un point plus tôt est souvent une abréviation (« M. », « E.U. »).
  const PHRASE_MIN = 40;

  function extraitPresse(texte, max) {
    const limite = Math.min(Number(max) || EXTRAIT_PRESSE_MAX, EXTRAIT_PRESSE_MAX);
    if (!texte) return '';
    const t = String(texte).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    if (t.length <= limite) return t;
    const zone = t.slice(0, limite);
    const fins = [...zone.matchAll(/[.!?](?=["'»)]?(?:\s|$))/g)];
    if (fins.length) {
      const fin = fins[fins.length - 1].index + 1;
      if (fin >= PHRASE_MIN) return t.slice(0, fin).trim();
    }
    const espace = zone.lastIndexOf(' ', limite - 1);
    return (espace > PHRASE_MIN ? zone.slice(0, espace) : zone.slice(0, limite - 1)).trim() + '…';
  }

  // Champs d'un fait qui ne passent jamais dans un fichier public ni un
  // document : le début d'article lu sur la page (texte, texteFr) et l'image.
  const CHAMPS_RETIRES = ['texte', 'texteFr', 'img', 'image', 'photo'];

  /** Un fait du cumul ramené à la règle (nouvel objet). */
  function faitConforme(f) {
    if (!f || typeof f !== 'object') return f;
    const o = Object.assign({}, f);
    CHAMPS_RETIRES.forEach((k) => { delete o[k]; });
    ['resume', 'resumeFr'].forEach((k) => { if (o[k]) o[k] = extraitPresse(o[k]); });
    return o;
  }

  const api = { EXTRAIT_PRESSE_MAX, extraitPresse, faitConforme, CHAMPS_RETIRES,
    // Aucune photo d'un média n'est copiée dans un document exporté.
    PHOTOS_DANS_DOCUMENTS: false,
    // Aucune page d'article n'est lue (ni texte ni image).
    LECTURE_PAGE_ARTICLE: false,
    DELAI_RETRAIT_JOURS_OUVRES: 3 };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else racine.SentiqSRegle = api;
})(typeof window !== 'undefined' ? window : globalThis);

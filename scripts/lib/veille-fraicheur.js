// ============================================================
// SentiqS — seuils minimum de la veille (27/12/2026).
//
// YORO : « maintenir un niveau acceptable en matière de veille ». Deux seuils,
// signalés au même canal que le flash (ticket GitHub à défaut de webhook),
// une seule fois par changement d'état :
//  - les avis officiels, base des niveaux, lus depuis moins de 48 h (au-delà
//    de 7 jours la page revient à l'ancien calcul) ;
//  - au plus PAYS_MUETS_MAX pays sans aucun fait relevé depuis 72 h.
// ============================================================
'use strict';
const AVIS_MAX_H = 48;
const PAYS_MUETS_MAX = 5;
const SILENCE_MAX_H = 72;

function mesurer({ avisLu, faitsParPays, pays, maintenant = Date.now() }) {
  const manques = [];
  const ms = Date.parse(avisLu || '');
  if (!isFinite(ms) || maintenant - ms > AVIS_MAX_H * 3600000) {
    manques.push({ cle: 'avis', texte: 'avis officiels non relevés depuis plus de ' + AVIS_MAX_H + ' h : la base des niveaux vieillit' });
  }
  const muets = (pays || []).filter((cy) => !((faitsParPays || {})[cy] || [])
    .some((f) => maintenant - f.publieMs <= SILENCE_MAX_H * 3600000)).sort();
  if (muets.length > PAYS_MUETS_MAX) {
    manques.push({ cle: 'muets', texte: muets.length + ' pays sans aucun fait depuis ' + SILENCE_MAX_H + ' h : ' + muets.join(', ') });
  }
  return { manques, muets };
}

// null tant que l'état (les seuils franchis) ne change pas.
function construireMessage(mesure, etatPrecedent) {
  const cle = mesure.manques.map((m) => m.cle).join(',');
  if (cle === ((etatPrecedent && etatPrecedent.cle) || '')) return null;
  return { text: cle
    ? ['SentiqS — veille sous le seuil', '', ...mesure.manques.map((m) => '• ' + m.texte)].join('\n')
    : 'SentiqS — veille revenue au-dessus des seuils.' };
}

module.exports = { AVIS_MAX_H, PAYS_MUETS_MAX, SILENCE_MAX_H, mesurer, construireMessage };

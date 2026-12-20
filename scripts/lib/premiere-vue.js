// SentiqS — heure de première vue de chaque actu (20/12/2026).
//
// Audit face aux grands outils (19/12/2026) : la vitesse est un écart fort
// (Dataminr, Crisis24 annoncent quelques minutes ; SentiqS relève toutes les
// 30 min, souvent retardé par GitHub). Avant de l'améliorer, il faut le
// MESURER et le dire au client. Le job note donc dans chaque actu du cache
// partagé l'heure où SentiqS l'a vue pour la première fois (champ `vu`, en
// ms). Une actu déjà vue garde sa première heure, passage après passage ; une
// actu du cache d'avant cette mesure n'en reçoit pas (on ne sait pas quand
// elle est arrivée). La page en tire le délai médian entre publication et
// arrivée dans SentiqS (noyau.delaiCollecte), affiché en tête du Flux.
'use strict';

function marquerPremiereVue(articles, existants, maintenantMs) {
  const now = maintenantMs || Date.now();
  const avant = new Map();
  (existants || []).forEach((a) => { if (a && a.id) avant.set(a.id, a); });
  let nouveaux = 0;
  (articles || []).forEach((a) => {
    if (!a || !a.id) return;
    const e = avant.get(a.id);
    if (e && typeof e.vu === 'number') { a.vu = e.vu; return; }
    if (e) return; // présent avant la mesure : heure d'arrivée inconnue
    if (typeof a.vu !== 'number') { a.vu = now; nouveaux++; }
  });
  return nouveaux;
}

module.exports = { marquerPremiereVue };

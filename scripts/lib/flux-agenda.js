// Flux d'abonnement de l'Agenda (19/12/2026) — logique pure, testée par
// scripts/test/flux-agenda.test.js.
//
// YORO : « une case à cocher pour actualiser Google Agenda en permanence à
// partir du rendu du module Agenda », pays au choix. La page enregistre
// l'abonnement (agenda_abonnements/{uid} : pays, jeton secret, actif) ; le job
// de collecte publie le rendu de l'Agenda (collecte_partagee, clé
// « agenda_rendu ») ; ce module fait, pour chaque abonnement valide, le
// fichier calendrier servi à l'adresse secrète agenda/flux/<jeton>.ics.
//
// Règles de sûreté :
//   - abonnement réservé aux forfaits payants, relu dans le PROFIL (le
//     navigateur ne peut pas réécrire son forfait) ; un compte suspendu, un
//     accès échu ou un abonnement coupé ne produit plus de fichier, et le
//     fichier disparaît au déploiement suivant (rien n'est versionné) ;
//   - aucune source ni lien dans le fichier ;
//   - un jeton mal formé ou un uid qui ne correspond pas : ignoré.
'use strict';

const P = require('../../web/js/partage-agenda.js');
const { droitsProfil } = require('./envoi-bulletins');

const RAFRAICHIR_HEURES = 3;

function preparer({ rendu, abonnements, profils, maintenant }) {
  const now = maintenant || Date.now();
  const fichiers = [];
  const etats = [];
  const vusJetons = new Set();
  for (const ab of abonnements || []) {
    const d = (ab && ab.data) || {};
    const uid = ab && ab.id;
    if (!uid || d.uid !== uid || d.id !== uid) continue;
    const etat = { id: uid, uid, maj: new Date(now).toISOString(), pret: false, nombre: 0, jeton: null, raison: null };
    if (d.actif !== true) { etat.raison = 'inactif'; etats.push(etat); continue; }
    if (!P.jetonValide(d.jeton) || vusJetons.has(d.jeton)) { etat.raison = 'jeton'; etats.push(etat); continue; }
    const droits = droitsProfil(profils && profils[uid], now);
    if (!droits.limite) { etat.raison = droits.raison || 'forfait'; etats.push(etat); continue; }
    vusJetons.add(d.jeton);
    const pays = P.paysAbonnement(d.pays);
    const f = P.fluxAbonnement(rendu || [], {
      pays, maintenant: now, lang: 'fr', marque: 'SentiqS', rafraichirHeures: RAFRAICHIR_HEURES,
      zone: pays.length ? pays.join(', ') : 'Tous les pays',
    });
    fichiers.push({ chemin: P.cheminFlux(d.jeton), contenu: f.ics });
    Object.assign(etat, { pret: true, nombre: f.nombre, jeton: d.jeton, raison: null });
    etats.push(etat);
  }
  return { fichiers, etats };
}

module.exports = { preparer, RAFRAICHIR_HEURES };

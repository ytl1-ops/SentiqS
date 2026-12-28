#!/usr/bin/env node
'use strict';
// Applique les durées de conservation écrites dans legal/confidentialite.html
// (27/12/2026) : le journal des connexions d'un compte supprimé part sous
// trente jours, les messages de contact après douze mois.
// Sans PURGE_REELLE=1, rien n'est supprimé : le job compte seulement.
const ecriture = require('./lib/cache-firestore-ecriture');
const firestoreRest = require('./lib/firestore-rest');

const JOUR = 86400000;
const PLAFOND = 100000;

// Entrées du journal dont l'adresse n'a plus de compte. Le délai de grâce
// d'un jour évite d'effacer la connexion d'un compte en train de naître.
function connexionsAPurger(journal, profils, maintenant) {
  const comptes = new Set(profils.map((p) => String(p.data.email || '').toLowerCase()).filter(Boolean));
  if (!comptes.size) return []; // aucun compte lu : on ne touche à rien
  return journal.filter((e) => {
    const t = Date.parse(e.data.created_at || '');
    return !comptes.has(String(e.data.email || '').toLowerCase()) && t < maintenant - JOUR;
  });
}

function messagesAPurger(messages, maintenant) {
  return messages.filter((m) => Date.parse(m.data.at || '') < maintenant - 365 * JOUR);
}

async function principal() {
  const compte = ecriture.lireCompte(process.env.FIREBASE_SERVICE_ACCOUNT);
  if (!compte) { console.log('FIREBASE_SERVICE_ACCOUNT absent : rien à purger.'); return; }
  const fsc = firestoreRest.client(compte.project_id, await ecriture.jetonAcces(compte, fetch), fetch);
  const reelle = process.env.PURGE_REELLE === '1';
  const [profils, journal, messages] = await Promise.all(
    ['profiles', 'connexions_log', 'messages_contact'].map((c) => fsc.lister(c, PLAFOND)));
  if (profils.length >= PLAFOND) throw new Error('Liste des comptes tronquée : purge abandonnée.');
  const maintenant = Date.now();
  const lots = [['connexions_log', connexionsAPurger(journal, profils, maintenant)], ['messages_contact', messagesAPurger(messages, maintenant)]];
  for (const [collection, lot] of lots) {
    console.log(collection + ' : ' + lot.length + ' entrée(s) ' + (reelle ? 'supprimée(s)' : 'à supprimer (essai, rien touché)'));
    if (reelle) for (const e of lot) await fsc.supprimer(collection + '/' + encodeURIComponent(e.id));
  }
}

module.exports = { connexionsAPurger, messagesAPurger };
if (require.main === module) principal().catch((e) => { console.error(e.message); process.exit(1); });

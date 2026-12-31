#!/usr/bin/env node
'use strict';
// Applique les durées de conservation écrites dans legal/confidentialite.html
// (27/12/2026) : le journal des connexions d'un compte supprimé part sous
// trente jours, les messages de contact après douze mois. Depuis le
// 31/12/2026, ce qu'un compte supprimé aurait laissé (bulletins programmés,
// identifiants d'envoi, lien d'agenda, appareils d'alerte) part aussi.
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

// Un document par compte, rangé sous son identifiant. Les noms commençant par
// « _ » (bulletins_etat/_canaux) sont des réglages du site, jamais un compte.
const PAR_COMPTE = ['bulletins_programmes', 'bulletins_etat', 'agenda_abonnements',
  'agenda_abonnements_etat', 'whatsapp_comptes', 'smtp_comptes', 'alertes_push'];

function orphelinsAPurger(documents, profils) {
  if (!profils.length) return []; // aucun compte lu : on ne touche à rien
  const comptes = new Set(profils.map((p) => p.id));
  return documents.filter((d) => d.id && d.id[0] !== '_' && !comptes.has(d.id));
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
  for (const collection of PAR_COMPTE) {
    const lot = orphelinsAPurger(await fsc.lister(collection, PLAFOND), profils);
    console.log(collection + ' : ' + lot.length + ' sans compte ' + (reelle ? 'supprimé(s)' : 'à supprimer (essai, rien touché)'));
    if (reelle) for (const e of lot) await fsc.supprimer(collection + '/' + encodeURIComponent(e.id));
  }
}

module.exports = { connexionsAPurger, messagesAPurger, orphelinsAPurger, PAR_COMPTE };
if (require.main === module) principal().catch((e) => { console.error(e.message); process.exit(1); });

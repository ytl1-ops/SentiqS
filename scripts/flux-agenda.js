#!/usr/bin/env node
// Écrit les fichiers d'abonnement de l'Agenda (agenda/flux/<jeton>.ics) dans
// le dossier publié, juste avant chaque déploiement (gh-pages-deploy.yml, à
// chaque push sur main et toutes les trois heures). Voir
// scripts/lib/flux-agenda.js. Les fichiers ne sont jamais commités : ils
// n'existent que dans le site déployé. Le journal ne montre ni jeton ni
// compte, seulement des comptes.
//
//   node scripts/flux-agenda.js web
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const cacheFirestore = require('./lib/cache-firestore-ecriture');
const FR = require('./lib/firestore-rest');
const { preparer } = require('./lib/flux-agenda');

async function principal() {
  const racine = path.resolve(process.argv[2] || 'web');
  const compte = cacheFirestore.lireCompte(process.env.FIREBASE_SERVICE_ACCOUNT);
  if (!compte) { console.log('Flux d\'agenda : pas de compte de service, aucun fichier.'); return; }
  const jeton = await cacheFirestore.jetonAcces(compte, fetch);
  const db = FR.client(compte.project_id, jeton, fetch);
  const abonnements = await db.lister('agenda_abonnements', 5000);
  const actifs = abonnements.filter((a) => a.data && a.data.actif === true);
  if (!abonnements.length) { console.log('Flux d\'agenda : aucun abonnement.'); return; }
  const lu = await cacheFirestore.lireCache(compte, fetch, { cle: 'agenda_rendu', jeton });
  if (!lu || !lu.articles.length) {
    console.log('::warning::Flux d\'agenda : rendu de l\'Agenda illisible, aucun fichier ce passage (les abonnés gardent le précédent jusqu\'au prochain).');
    return;
  }
  const profils = {};
  for (const a of actifs) {
    try { profils[a.id] = await db.lire('profiles/' + a.id); } catch (_) { profils[a.id] = null; }
  }
  const { fichiers, etats } = preparer({ rendu: lu.articles, abonnements, profils, maintenant: Date.now() });
  for (const f of fichiers) {
    const cible = path.join(racine, f.chemin);
    fs.mkdirSync(path.dirname(cible), { recursive: true });
    fs.writeFileSync(cible, f.contenu);
  }
  let ecrits = 0;
  for (const e of etats) {
    try { await db.ecrire('agenda_abonnements_etat/' + e.id, e); ecrits++; } catch (err) { console.warn('::warning::État d\'abonnement non écrit : ' + err.message.replace(/[a-f0-9]{32}/g, '…')); }
  }
  const raisons = {};
  etats.filter((e) => !e.pret).forEach((e) => { raisons[e.raison] = (raisons[e.raison] || 0) + 1; });
  console.log('Flux d\'agenda : ' + fichiers.length + ' fichier(s) sur ' + abonnements.length + ' abonnement(s), rendu du '
    + lu.updated_at + ' (' + lu.articles.length + ' entrées). Non servis : ' + JSON.stringify(raisons) + '. États écrits : ' + ecrits + '.');
}

principal().catch((e) => {
  // Un échec ici ne doit jamais empêcher la publication du site.
  console.warn('::warning::Flux d\'agenda non produit : ' + String((e && e.message) || e).replace(/[a-f0-9]{32}/g, '…'));
});

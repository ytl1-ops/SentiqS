#!/usr/bin/env node
'use strict';
// Échantillon du cache partagé (18/12/2026), pour relire les rapports avec de
// vraies actus depuis le bac à sable, qui n'atteint pas Firestore. Écrit sur
// la branche de travail seulement, et retiré après la relecture.
const fs = require('fs');
const cacheFirestore = require('./lib/cache-firestore-ecriture');
(async () => {
  const compte = cacheFirestore.lireCompte(process.env.FIREBASE_SERVICE_ACCOUNT || '');
  if (!compte) { console.log('FIREBASE_SERVICE_ACCOUNT absent.'); return; }
  const lu = await cacheFirestore.lireCache(compte, fetch);
  const sortie = { date: new Date().toISOString(), meta: Object.assign({}, lu, { articles: undefined }), articles: (lu && lu.articles) || [] };
  fs.writeFileSync(process.env.SORTIE || 'scripts/config/echantillon-cache.json', JSON.stringify(sortie));
  console.log('Articles : ' + sortie.articles.length);
})();

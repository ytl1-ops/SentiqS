#!/usr/bin/env node
// Écrit web/historique/incidents-verifies.json depuis le cumul des mois.
// Lancé à chaque passage par collecte-planifiee.yml. --essai n'écrit rien.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { construire, lireCumuls } = require('./lib/incidents-verifies');

const RACINE = path.join(__dirname, '..', 'web');
const SORTIE = path.join(RACINE, 'historique', 'incidents-verifies.json');

const pays = construire(lireCumuls(path.join(RACINE, 'rapports', 'mensuel')));
const n = Object.values(pays).reduce((s, l) => s + l.length, 0);
console.log('Incidents vérifiés : ' + n + ' dans ' + Object.keys(pays).length + ' pays');
if (process.argv.includes('--essai')) {
  for (const [cy, l] of Object.entries(pays)) for (const e of l) console.log(cy, e.date, e.weight, e.title.slice(0, 90), '|', e.src);
} else {
  let avant = null;
  try { avant = JSON.parse(fs.readFileSync(SORTIE, 'utf8')); } catch (e) { /* premier passage */ }
  // Rien de neuf : pas de réécriture, donc pas de commit pour rien.
  if (!avant || JSON.stringify(avant.pays) !== JSON.stringify(pays)) {
    fs.writeFileSync(SORTIE, JSON.stringify({ genere: new Date().toISOString(), pays }, null, 1) + '\n');
  }
}

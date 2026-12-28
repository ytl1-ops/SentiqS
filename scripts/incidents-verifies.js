#!/usr/bin/env node
// Écrit web/historique/incidents-verifies.json depuis le cumul des mois.
// Lancé à chaque passage par collecte-planifiee.yml. --essai n'écrit rien.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { construire, signaler, mesurerActualite, recenser, lireCumuls } = require('./lib/incidents-verifies');
const { paysAEcrire } = require('./lib/bulletin');

const RACINE = path.join(__dirname, '..', 'web');
const SORTIE = path.join(RACINE, 'historique', 'incidents-verifies.json');

const cumuls = lireCumuls(path.join(RACINE, 'rapports', 'mensuel'));
const pays = construire(cumuls);
const signalements = signaler(cumuls, pays);
console.log('Signalements à source unique (non comptés) : ' + Object.keys(signalements).length + ' pays');
const n = Object.values(pays).reduce((s, l) => s + l.length, 0);
console.log('Incidents vérifiés : ' + n + ' dans ' + Object.keys(pays).length + ' pays');
const actualite = mesurerActualite(cumuls, paysAEcrire());
const carte = recenser(cumuls, paysAEcrire());
console.log('Évènements recensés : ' + Object.keys(carte).length + ' pays');
// Le jour du calcul fait partie du fichier : la page refuse une mesure périmée.
const calcule = new Date().toISOString().slice(0, 10);
if (process.argv.includes('--essai')) {
  for (const [cy, l] of Object.entries(pays)) for (const e of l) console.log(cy, e.date, e.weight, e.title.slice(0, 90), '|', e.src);
} else {
  let avant = null;
  try { avant = JSON.parse(fs.readFileSync(SORTIE, 'utf8')); } catch (e) { /* premier passage */ }
  // Rien de neuf : pas de réécriture, donc pas de commit pour rien.
  if (!avant || JSON.stringify([avant.pays, avant.signalements, avant.actualite, avant.carte, avant.calcule]) !== JSON.stringify([pays, signalements, actualite, carte, calcule])) {
    fs.writeFileSync(SORTIE, JSON.stringify({ genere: new Date().toISOString(), calcule, pays, signalements, actualite, carte }, null, 1) + '\n');
  }
}

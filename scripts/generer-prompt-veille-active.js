#!/usr/bin/env node
// Écrit docs/veille-active/prompt-systeme.md : le prompt système de l'agent
// « Veille active » (YORO, 18/12/2026), tiré des mêmes fiches que le widget
// (web/js/veille-active-savoir.js) et des forfaits affichés sur la page
// d'accueil (PLANS_DEFAUT de web/index.html). Aucune clé, aucun secret.
// Usage : node scripts/generer-prompt-veille-active.js [--verifier]
'use strict';
const fs = require('fs');
const path = require('path');
const racine = path.join(__dirname, '..');
const { promptSystemeVeilleActive } = require(path.join(racine, 'web/js/veille-active-savoir.js'));

function forfaitsAccueil() {
  const html = fs.readFileSync(path.join(racine, 'web/index.html'), 'utf8');
  const m = html.match(/const PLANS_DEFAUT = (\[[\s\S]*?\n\]);/);
  if (!m) throw new Error('PLANS_DEFAUT introuvable dans web/index.html');
  // Littéral de données seulement (texte du dépôt), évalué sans accès au reste.
  return new Function('return ' + m[1])();
}

const sortie = path.join(racine, 'docs/veille-active/prompt-systeme.md');
const texte = promptSystemeVeilleActive(forfaitsAccueil());
if (process.argv.includes('--verifier')) {
  const actuel = fs.existsSync(sortie) ? fs.readFileSync(sortie, 'utf8') : '';
  if (actuel !== texte) { console.error('docs/veille-active/prompt-systeme.md n\'est pas à jour : lancez node scripts/generer-prompt-veille-active.js'); process.exit(1); }
  console.log('Prompt système à jour.');
} else {
  fs.writeFileSync(sortie, texte);
  console.log('Écrit : ' + path.relative(racine, sortie) + ' (' + texte.length + ' caractères)');
}
module.exports = { forfaitsAccueil };

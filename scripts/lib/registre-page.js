'use strict';
// Lit, dans une version de la page, ce que les scripts de mesure doivent
// partager avec elle : le registre des sources (SRCS), le seuil d'alerte et
// les noms des pays. Rien n'est recopié : un registre recopié se périme à la
// première source ajoutée, et la mesure porterait sur un registre qui
// n'existe plus.
const fs = require('node:fs');
const vm = require('node:vm');

function trancheLitterale(html, debut, fin) {
  const i = html.indexOf(debut);
  if (i === -1) throw new Error('marqueur introuvable : ' + debut);
  const j = html.indexOf(fin, i);
  if (j === -1) throw new Error('fin introuvable après : ' + debut);
  return html.slice(i, j + fin.length);
}

function evaluer(code, nom) {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(code + '\nthis.' + nom + ' = ' + nom + ';', ctx);
  return ctx[nom];
}

// lireRegistre(html) : { srcs, seuil, noms: { CY: { fr, en } } }
function lireRegistre(html) {
  const texte = String(html || '');
  const srcs = evaluer(trancheLitterale(texte, 'const SRCS=[', '\n];'), 'SRCS');
  const m = /\(a\.score \|\| 0\) >= (\d+)/.exec(texte);
  const seuil = m ? Number(m[1]) : 70;
  const info = evaluer(trancheLitterale(texte, 'const PAYS_INFO = {', '\n};'), 'PAYS_INFO');
  const en = evaluer(trancheLitterale(texte, 'const PAYS_EN = {', '\n};'), 'PAYS_EN');
  const noms = {};
  Object.keys(info).filter((cy) => cy !== 'INT').forEach((cy) => { noms[cy] = { fr: info[cy].name, en: en[cy] || info[cy].name }; });
  return { srcs, seuil, noms };
}

function lireRegistreFichier(chemin) {
  return lireRegistre(fs.readFileSync(chemin, 'utf8'));
}

module.exports = { lireRegistre, lireRegistreFichier };

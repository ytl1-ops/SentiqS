#!/usr/bin/env node
'use strict';
// Applique la règle presse (web/js/regle-presse.js) aux fichiers publics du
// site, et retire un média qui le demande.
//
//   node scripts/regle-presse.js                  ramène chaque cumul mensuel
//                                                  (web/rapports/mensuel/faits-*.json)
//                                                  à la règle : extraits de 200
//                                                  caractères, ni image ni
//                                                  début d'article ;
//   node scripts/regle-presse.js --retirer DOMAINE  en plus, retire de ces
//                                                  fichiers tous les faits de
//                                                  ce média et liste ses
//                                                  sources au registre (SRCS)
//                                                  à supprimer de la page.
//
// Procédure de retrait d'un éditeur (72 h, mentions légales) : lancer avec
// --retirer, supprimer les lignes listées dans SRCS, pousser. Le cache
// partagé se vide de lui-même : un article n'y reste que 36 heures.

const fs = require('node:fs');
const path = require('node:path');
const regle = require('../web/js/regle-presse.js');

const RACINE = path.join(__dirname, '..', 'web');
const DOSSIER = path.join(RACINE, 'rapports', 'mensuel');

function domaineRacine(h) {
  const p = String(h || '').toLowerCase().replace(/^www\./, '').split('.');
  return p.length > 2 && p[p.length - 2].length <= 3 ? p.slice(-3).join('.') : p.slice(-2).join('.');
}
function domaineDe(url) {
  try { return domaineRacine(new URL(url).hostname); } catch (_) { return ''; }
}

function appliquer(opts) {
  const retirer = opts.retirer ? domaineRacine(opts.retirer) : '';
  const bilan = { fichiers: 0, faits: 0, retires: 0, coupes: 0, images: 0 };
  for (const nom of fs.readdirSync(DOSSIER).filter((n) => /^faits-\d{4}-\d{2}\.json$/.test(n)).sort()) {
    const chemin = path.join(DOSSIER, nom);
    const c = JSON.parse(fs.readFileSync(chemin, 'utf8'));
    for (const cy of Object.keys(c.pays || {})) {
      c.pays[cy] = (c.pays[cy] || []).filter((f) => {
        if (retirer && f && domaineDe(f.url) === retirer) { bilan.retires++; return false; }
        return true;
      }).map((f) => {
        bilan.faits++;
        if (f && regle.CHAMPS_RETIRES.some((k) => f[k])) bilan.images++;
        if (f && ['resume', 'resumeFr'].some((k) => f[k] && f[k].length > regle.EXTRAIT_PRESSE_MAX)) bilan.coupes++;
        return regle.faitConforme(f);
      });
    }
    fs.writeFileSync(chemin, JSON.stringify(c) + '\n');
    // Le fichier léger de la chronologie suit : un média retiré en sort aussi.
    if (c.mois) require('./lib/faits-grsci').ecrireChrono(DOSSIER, c);
    bilan.fichiers++;
  }
  if (retirer) {
    const html = fs.readFileSync(path.join(RACINE, 'SentiqS_Web.html'), 'utf8');
    bilan.registre = html.split('\n').map((l, i) => ({ l, i: i + 1 }))
      .filter(({ l }) => /\burl\s*:/.test(l) && l.toLowerCase().includes(retirer)).map(({ l, i }) => i + ' : ' + l.trim().slice(0, 140));
  }
  return bilan;
}

if (require.main === module) {
  const i = process.argv.indexOf('--retirer');
  const b = appliquer({ retirer: i > 0 ? process.argv[i + 1] : '' });
  console.log(b.fichiers + ' cumuls, ' + b.faits + ' faits gardés, ' + b.coupes + ' extraits raccourcis, '
    + b.images + ' faits sans image ni début d\'article désormais' + (b.retires ? ', ' + b.retires + ' faits du média retirés' : '') + '.');
  if (b.registre) {
    console.log(b.registre.length ? 'Sources de ce média au registre (SRCS, à supprimer) :\n  ' + b.registre.join('\n  ') : 'Aucune source de ce média au registre.');
  }
}

module.exports = { appliquer, domaineRacine };

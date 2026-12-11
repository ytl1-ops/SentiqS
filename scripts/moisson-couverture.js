#!/usr/bin/env node
'use strict';
// Moisson des flux d'une ou plusieurs versions du registre (09/12/2026).
//
// Lit UNE fois chaque flux natif des registres donnés et range la réponse
// brute dans un répertoire, pour que deux versions de la page soient
// rejouées sur LE MÊME jeu de données (scripts/couverture-pays.js) : la
// comparaison avant/après ne dépend alors ni de l'heure ni de la saturation
// du réseau, seulement de ce qui a changé dans la page.
//
// Mesure au passage la santé de chaque flux, comme le font Inoreader et
// Feedly pour décider de leur cadence : statut, nombre d'articles, âge du plus
// récent, articles de moins de 36 h, et ceux que le plafond de douze articles
// par flux de parseRSS ferait perdre à une collecte toutes les 30 minutes.
//
// Les requêtes Google News ne sont pas moissonnées : la page les écarte par
// construction (sourceDateNonFiable), elles ne produisent aucune actualité.
// Les canaux Telegram par rsshub non plus (instance publique morte).
//
//   node scripts/moisson-couverture.js <repertoire> <registre.json> [<registre.json>...]
//
// Un registre est un tableau de sources (SRCS), tel que l'écrit
// `node scripts/couverture-pays.js --registre <page.html> <sortie.json>`.
// À lancer depuis GitHub : le bac à sable n'atteint aucun site de presse.

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { estRequeteGoogleNews } = require('./lib/capacite-alerte');
const { creerLecteur, analyserFlux, limiter, ACCEPT_FLUX } = require('./lib/sonde-flux');

const cleFlux = (rss) => crypto.createHash('sha1').update(String(rss)).digest('hex').slice(0, 16);
const estSocial = (s) => /rsshub|t\.me\//i.test(s.rss || '') || /telegram|twitter|facebook/i.test(s.rss_method || '');

async function moissonner(repertoire, registres, o) {
  const opt = Object.assign({ parallele: 16, maintenant: Date.now() }, o || {});
  fs.mkdirSync(repertoire, { recursive: true });
  const parFlux = new Map();
  for (const reg of registres) {
    for (const s of reg) {
      if (!s || !s.rss || estRequeteGoogleNews(s) || estSocial(s)) continue;
      const e = parFlux.get(s.rss) || { rss: s.rss, ids: [], cy: s.cy, score: s.score };
      if (!e.ids.includes(s.id)) e.ids.push(s.id);
      parFlux.set(s.rss, e);
    }
  }
  const lecteur = opt.lecteur || creerLecteur({ ecartMs: 800, delaiMs: 25000 });
  const file = limiter(opt.parallele);
  const sante = [];
  await Promise.all([...parFlux.values()].map((e) => file(async () => {
    const r = await lecteur.lire(e.rss, ACCEPT_FLUX);
    const a = r.ok ? analyserFlux(r.texte, opt.maintenant) : null;
    const lisible = a && ['rss', 'atom', 'rdf', 'plan-actus'].includes(a.type);
    if (r.ok && lisible) fs.writeFileSync(path.join(repertoire, cleFlux(e.rss) + '.xml'), r.texte);
    sante.push({
      rss: e.rss, ids: e.ids, cy: e.cy, score: e.score, cle: cleFlux(e.rss),
      ok: Boolean(r.ok && lisible), statut: r.statut || 0, raison: r.raison || (r.ok && !lisible ? 'réponse ' + (a ? a.type : '?') : null),
      ms: r.ms || 0, type: a ? a.type : null, n: a ? a.n : 0, frais12h: a ? a.frais12h : 0, frais36h: a ? a.frais36h : 0,
      dernierH: a ? a.dernierH : null, sous30min: a ? a.sous30min : 0, perteAuPlafond: a ? a.perteAuPlafond : 0,
    });
  })));
  sante.sort((x, y) => String(x.cy).localeCompare(String(y.cy)) || x.rss.localeCompare(y.rss));
  fs.writeFileSync(path.join(repertoire, 'sante.json'), JSON.stringify({ le: new Date(opt.maintenant).toISOString(), flux: sante }, null, 1));
  return { sante, requetes: lecteur.stats };
}

// Un « 200 » qui n'est pas un flux (page HTML, consentement) se dit par ce
// qu'il est, pas par son code : c'est une adresse à réparer, pas un refus.
function motif(s) {
  if (s.statut === 200 && s.raison) return s.raison;
  return s.statut ? 'HTTP ' + s.statut : (s.raison || '?');
}

function resumer(sante) {
  const ok = sante.filter((s) => s.ok);
  const raisons = {};
  sante.filter((s) => !s.ok).forEach((s) => { const k = motif(s); raisons[k] = (raisons[k] || 0) + 1; });
  const lignes = [];
  lignes.push('Flux natifs moissonnés : ' + sante.length + ' ; lisibles : ' + ok.length + ' ; frais sous 36 h : '
    + ok.filter((s) => s.frais36h > 0).length + ' ; muets depuis plus de 30 jours : ' + ok.filter((s) => s.dernierH === null || s.dernierH > 720).length);
  lignes.push('Échecs par motif : ' + JSON.stringify(raisons));
  const perte = ok.filter((s) => s.perteAuPlafond > 0);
  lignes.push('Flux qui perdraient des articles au plafond de 12 (à 30 min) : ' + perte.length
    + (perte.length ? ' — ' + perte.map((s) => s.ids[0] + ' (' + s.perteAuPlafond + ')').join(', ') : ''));
  return lignes;
}

if (require.main === module) {
  const [repertoire, ...fichiers] = process.argv.slice(2);
  if (!repertoire || !fichiers.length) {
    console.error('usage : node scripts/moisson-couverture.js <repertoire> <registre.json> [...]');
    process.exit(2);
  }
  const registres = fichiers.map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
  const t0 = Date.now();
  moissonner(repertoire, registres).then(({ sante, requetes }) => {
    resumer(sante).forEach((l) => console.log(l));
    console.log('Requêtes : ' + requetes.requetes + ' (dont ' + requetes.interdites + ' refusées par robots.txt), '
      + Math.round((Date.now() - t0) / 1000) + ' s.');
    console.log('\nFlux en échec ou muets (pays, source, motif) :');
    sante.filter((s) => !s.ok || s.dernierH === null || s.dernierH > 720)
      .forEach((s) => console.log('  ' + s.cy + ' ' + s.ids.join('/') + ' (' + s.score + ') → '
        + (s.ok ? 'muet, dernier article à ' + (s.dernierH === null ? '?' : Math.round(s.dernierH / 24) + ' j') : motif(s)) + ' — ' + s.rss));
  }).catch((e) => { console.error('✗ ' + (e && e.message || e)); process.exit(1); });
}

module.exports = { moissonner, resumer, cleFlux };

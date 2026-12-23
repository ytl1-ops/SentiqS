'use strict';
// Résumé léger du « panorama de veille » (23/12/2026, YORO : « plantages, appli
// pas fluide ») : l'ouverture téléchargeait les cumuls mensuels entiers (6 Mo,
// ~10 000 faits) pour ne compter que des faits récents. Ce fichier ne garde que
// ce que compte faitsVeilleDepuisCumuls : pays, niveau, date, clé de doublon,
// sur 16 jours (la plus longue comparaison : 7 jours et les 7 d'avant).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const JOUR = 86400000;
function resumer(cumuls, maintenant) {
  const pays = {};
  for (const c of cumuls) for (const [cy, liste] of Object.entries((c && c.pays) || {})) for (const f of liste || []) {
    const ms = Number(f.publieMs) || 0;
    if (ms < maintenant - 16 * JOUR || !['crit', 'high', 'mod'].includes(f.niveau)) continue;
    if (f.cat === 'sport' || f.cat === 'culture') continue;
    const url = crypto.createHash('sha1').update(f.url || cy + '|' + f.titre).digest('base64').slice(0, 10);
    (pays[cy] = pays[cy] || []).push({ publieMs: ms, niveau: f.niveau, url });
  }
  return { genere: maintenant, pays };
}
function ecrire(dossier, maintenant = Date.now()) {
  const cles = [...new Set([maintenant - 16 * JOUR, maintenant].map((ms) => new Date(ms).toISOString().slice(0, 7)))];
  const cumuls = cles.map((c) => path.join(dossier, 'faits-' + c + '.json')).filter((f) => fs.existsSync(f))
    .map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
  fs.writeFileSync(path.join(dossier, 'veille.json'), JSON.stringify(resumer(cumuls, maintenant)) + '\n');
}
module.exports = { resumer, ecrire };
if (require.main === module) ecrire(path.join(__dirname, '..', '..', 'web', 'rapports', 'mensuel'));

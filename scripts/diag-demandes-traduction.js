'use strict';
// TEMPORAIRE (22/12/2026, à retirer) : diagnostic EN LECTURE SEULE des
// demandes de traduction des navigateurs (« 300 lues, 0 traduite » à chaque
// passage). N'écrit ni n'efface rien dans Firestore.
const cacheFirestore = require('./lib/cache-firestore-ecriture');
const { jetonAcces } = require('./lib/cache-firestore-ecriture');
const { demarrerTraducteurLocal } = require('./lib/traducteur-local');
const TP = require('../web/js/traductions-partagees.js');
const { detecterLangues } = require('./traduire-cache');

(async () => {
  const compte = cacheFirestore.lireCompte(process.env.FIREBASE_SERVICE_ACCOUNT || '');
  if (!compte) { console.log('compte absent'); return; }
  const jeton = await jetonAcces(compte, fetch);
  const base = 'https://firestore.googleapis.com/v1/projects/' + compte.project_id + '/databases/(default)/documents/';
  const ent = { Authorization: 'Bearer ' + jeton };
  let docs = [], tok = '';
  for (let i = 0; i < 10; i++) {
    const r = await fetch(base + TP.COLLECTION_DEMANDES + '?pageSize=300' + (tok ? '&pageToken=' + encodeURIComponent(tok) : ''), { headers: ent });
    const j = await r.json();
    docs = docs.concat(j.documents || []);
    if (!j.nextPageToken) break; tok = j.nextPageToken;
  }
  const v = (f, n) => (f && f[n] && f[n].stringValue) || '';
  const parLangue = {}, ages = [];
  docs.forEach((d) => { const f = d.fields || {}; const k = v(f, 'l') + '>' + v(f, 'c'); parLangue[k] = (parLangue[k] || 0) + 1; if (f.at) ages.push(f.at.timestampValue); });
  ages.sort();
  console.log('Demandes en attente : ' + docs.length + ' ; par langue : ' + JSON.stringify(parLangue) + ' ; plus ancienne ' + ages[0] + ', plus récente ' + ages[ages.length - 1]);
  const prem = docs.slice(0, 300);
  const p2 = {}; prem.forEach((d) => { const f = d.fields || {}; const k = v(f, 'l') + '>' + v(f, 'c'); p2[k] = (p2[k] || 0) + 1; });
  console.log('Les 300 lues par le job : ' + JSON.stringify(p2));
  const local = await demarrerTraducteurLocal();
  console.log('Local : ' + (local ? local.paires.join(',') : 'absent'));
  // Après correctif : langue relue par la page (langueSure), sans rien écrire.
  const textes = [...new Set(prem.map((d) => v(d.fields || {}, 's')).filter(Boolean))];
  const lu = await detecterLangues(textes);
  const { langueProbable } = require('../web/js/noyau.js');
  const relue = new Map(textes.map((t, i) => [t, lu.langues[i] && lu.langues[i] !== 'other' ? lu.langues[i] : (langueProbable(t) || 'other')]));
  const bilan = { traduites: 0, dejaDansLaLangue: 0, toujoursInconnue: 0, echecModele: 0 };
  const exemples = [];
  for (const d of prem) {
    const f = d.fields || {}; const s = v(f, 's'), l = v(f, 'l'), c = v(f, 'c');
    let source = TP.LANGUES_SOURCE.indexOf(l) !== -1 && l !== 'other' ? l : 'auto';
    if (source === 'auto' && relue.get(s) && relue.get(s) !== 'other') source = relue.get(s);
    if (source === c) { bilan.dejaDansLaLangue++; continue; }
    if (source === 'auto') { bilan.toujoursInconnue++; if (exemples.length < 60) exemples.push('INCONNUE | ' + s.slice(0, 120)); continue; }
    const r = local ? await local([s], source, c).catch(() => null) : null;
    if (r && r[0] && r[0].trim() && r[0].trim() !== s.trim()) { bilan.traduites++; if (exemples.length < 60) exemples.push(source + '>' + c + ' | ' + s.slice(0, 110) + '\n      → ' + r[0].slice(0, 130)); }
    else bilan.echecModele++;
  }
  console.log('APRÈS CORRECTIF (simulation, rien écrit) sur les 300 : ' + JSON.stringify(bilan));
  exemples.forEach((e) => console.log('- ' + e));
  if (local) local.arreter();
})();

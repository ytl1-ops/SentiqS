'use strict';
// TEMPORAIRE (22/12/2026, à retirer) : diagnostic EN LECTURE SEULE des
// demandes de traduction des navigateurs (« 300 lues, 0 traduite » à chaque
// passage). N'écrit ni n'efface rien dans Firestore.
const cacheFirestore = require('./lib/cache-firestore-ecriture');
const { jetonAcces } = require('./lib/cache-firestore-ecriture');
const { demarrerTraducteurLocal } = require('./lib/traducteur-local');
const TP = require('../web/js/traductions-partagees.js');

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
  for (const d of prem.slice(0, 40)) {
    const f = d.fields || {}; const s = v(f, 's'), l = v(f, 'l'), c = v(f, 'c');
    const source = TP.LANGUES_SOURCE.indexOf(l) !== -1 && l !== 'other' ? l : 'auto';
    let r = null;
    if (local && source !== 'auto') r = await local([s], source, c).catch(() => null);
    console.log('- [' + l + '>' + c + ' ' + (f.at ? f.at.timestampValue.slice(0, 16) : '') + '] ' + s.slice(0, 140).replace(/\s+/g, ' ') + '\n    → ' + (source === 'auto' ? '(langue inconnue : pas de modèle local)' : JSON.stringify(r && r[0]).slice(0, 160)));
  }
  if (local) local.arreter();
})();

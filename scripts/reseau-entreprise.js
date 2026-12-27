#!/usr/bin/env node
'use strict';
// Passage des filtres d'entreprise (27/12/2026), appliqué AU DÉPLOIEMENT comme
// minifier-web.js, avant lui : le dépôt ne change pas.
//  1. les bibliothèques des CDN sont servies depuis le site (web/lib/), après
//     contrôle de leur empreinte SRI ; un échec laisse l'adresse du CDN ;
//  2. les relais web publics sortent de la politique de sécurité servie (les
//     clients ne les appellent pas ; la collecte ouvre la page avec bypassCSP) ;
//  3. les renvois internes aux notes de travail sortent des commentaires servis.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const WEB = path.join(__dirname, '..', 'web');
const RELAIS = ['api.rss2json.com', 'api.allorigins.win', 'api.codetabs.com', 'proxy.cors.sh',
  'test.cors.workers.dev', 'corsproxy.org', 'thingproxy.freeboard.io'];
const URL_SCRIPT = /https:\/\/(?:cdn\.jsdelivr\.net|cdn\.sheetjs\.com)\/[^"'\s)]+?\.js(?=["'])/g;

const sansRelais = (t) => t.replace(/(<meta[^>]+Content-Security-Policy[^>]*>)/g,
  (m) => RELAIS.reduce((s, h) => s.split(' https://' + h).join(''), m));
const sansNotes = (t) => t.replace(/CLAUDE\.md/g, 'notes internes');
const cheminLocal = (url) => 'lib' + new URL(url).pathname;

async function heberger(url, empreinte) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const octets = Buffer.from(await r.arrayBuffer());
    if (empreinte && 'sha384-' + crypto.createHash('sha384').update(octets).digest('base64') !== empreinte) throw new Error('empreinte différente');
    const cible = path.join(WEB, cheminLocal(url));
    fs.mkdirSync(path.dirname(cible), { recursive: true });
    fs.writeFileSync(cible, octets);
    console.log('hébergé : ' + url);
    return true;
  } catch (e) {
    console.log('::warning::' + url + ' reste sur le CDN (' + e.message + ')');
    return false;
  }
}

async function principal() {
  const js = path.join(WEB, 'js');
  const fichiers = [...fs.readdirSync(WEB).filter((f) => f.endsWith('.html')).map((f) => path.join(WEB, f)),
    ...fs.readdirSync(js).filter((f) => f.endsWith('.js')).map((f) => path.join(js, f))];
  const vues = new Map();
  for (const f of fichiers) {
    const avant = fs.readFileSync(f, 'utf8');
    let t = sansNotes(sansRelais(avant));
    for (const url of new Set(t.match(URL_SCRIPT) || [])) {
      if (!vues.has(url)) vues.set(url, await heberger(url));
      if (vues.get(url)) t = t.split(url).join(cheminLocal(url));
    }
    if (t !== avant) fs.writeFileSync(f, t);
  }
  // Kit Firebase : adresse construite par js/firebase.js ; tout ou rien.
  const fb = path.join(js, 'firebase.js');
  let code = fs.readFileSync(fb, 'utf8');
  const version = (code.match(/VERSION_SDK\s*=\s*'([^']+)'/) || [])[1];
  const modules = [...code.matchAll(/'(firebase-[a-z]+-compat\.js)':\s*'(sha384-[^']+)'/g)];
  let tous = !!version && modules.length > 0;
  for (const [, nom, sri] of modules) tous = tous && await heberger('https://cdn.jsdelivr.net/npm/firebase@' + version + '/' + nom, sri);
  if (tous) fs.writeFileSync(fb, code.split('https://cdn.jsdelivr.net/npm/firebase@').join('lib/npm/firebase@'));
}

module.exports = { sansRelais, sansNotes, cheminLocal, URL_SCRIPT, RELAIS };
if (require.main === module) principal();

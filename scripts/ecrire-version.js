#!/usr/bin/env node
'use strict';
// Écrit web/version.json au déploiement (Pages et Firebase) : la signature du
// code de SentiqS_Web.html (voir scripts/lib/signature-page.js) et l'heure du
// déploiement. Jamais commité : il décrit ce qui est servi, pas le dépôt.
const fs = require('fs');
const path = require('path');
const { signaturePage } = require('./lib/signature-page');

/** Ajoute ?v=<marque> aux <script src="js/….js"> locaux sans paramètre. */
function versionnerScripts(html, marque) {
  return String(html).replace(/(<script\b[^>]*\bsrc=")(js\/[A-Za-z0-9_\-\/.]+\.js)(")/g, (m, a, src, b) => a + src + '?v=' + marque + b);
}
if (require.main !== module) { module.exports = { versionnerScripts }; return; }
const web = path.join(__dirname, '..', 'web');
const html = fs.readFileSync(path.join(web, 'SentiqS_Web.html'), 'utf8');
const v = { signature: signaturePage(html), deploye: new Date().toISOString(), commit: process.env.GITHUB_SHA || null };
fs.writeFileSync(path.join(web, 'version.json'), JSON.stringify(v) + '\n');
// Scripts locaux marqués de la version déployée (23/12/2026) : js/** est servi
// avec stale-while-revalidate, si bien qu'après un rechargement le téléphone
// pouvait garder l'ancien js/identifiants-envoi.js avec la nouvelle page (« le
// lien n'est pas à jour »). « ?v=… » force la copie du jour. La signature
// ci-dessus ne lit que les scripts intégrés : elle ne change pas.
const marque = String(process.env.GITHUB_SHA || v.deploye).replace(/[^A-Za-z0-9]/g, '').slice(0, 12);
const marquee = versionnerScripts(html, marque);
if (marquee !== html) fs.writeFileSync(path.join(web, 'SentiqS_Web.html'), marquee);

console.log('version.json : ' + v.signature + ' (' + v.deploye + ')');

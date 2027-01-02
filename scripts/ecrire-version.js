#!/usr/bin/env node
'use strict';
// Écrit web/version.json au déploiement (Pages et Firebase) : la signature du
// code de SentiqS_Web.html (voir scripts/lib/signature-page.js) et l'heure du
// déploiement. Jamais commité : il décrit ce qui est servi, pas le dépôt.
const fs = require('fs');
const path = require('path');
const { signaturePage } = require('./lib/signature-page');

/** Ajoute ?v=<marque> aux <script src="js/….js"> locaux sans paramètre.
 *  marque : texte, ou fonction (src) -> empreinte du fichier. */
function versionnerScripts(html, marque) {
  const m = (src) => (typeof marque === 'function' ? marque(src) : marque);
  return String(html).replace(/(<script\b[^>]*\bsrc=")(js\/[A-Za-z0-9_\-\/.]+\.js)(")/g, (x, a, src, b) => { const v = m(src); return v ? a + src + '?v=' + v + b : x; });
}
/** Empreinte du contenu d'un fichier de web/ (10 caractères), '' s'il manque. */
function empreinteFichier(web, src) {
  try { return require('crypto').createHash('sha256').update(fs.readFileSync(path.join(web, src))).digest('hex').slice(0, 10); } catch (_) { return ''; }
}
/** Empreinte du module d'export chargé à la demande, lue par la page dans
 *  <meta name="sentiqs-v-exports">. */
function versionnerExports(html, v) {
  return String(html).replace(/(<meta name="sentiqs-v-exports" content=")[A-Za-z0-9]*(")/, (x, a, b) => a + (v || '') + b);
}
/** Empreinte commune des modules chargés à la demande (chargerModule). */
const MODULES_A_DEMANDE = ['veille-active-savoir', 'assistant', 'contact', 'google-pay', 'bulletin-message', 'identifiants-envoi', 'partage-agenda'];
function versionnerModules(html, web) {
  const v = require('crypto').createHash('sha256').update(MODULES_A_DEMANDE.map((m) => empreinteFichier(web, 'js/' + m + '.js')).join('')).digest('hex').slice(0, 10);
  return String(html).replace(/(<meta name="sentiqs-v-modules" content=")[A-Za-z0-9]*(")/, (x, a, b) => a + v + b);
}
if (require.main !== module) { module.exports = { versionnerScripts, versionnerExports, versionnerModules, empreinteFichier }; return; }
const web = path.join(__dirname, '..', 'web');
const html = fs.readFileSync(path.join(web, 'SentiqS_Web.html'), 'utf8');
const v = { signature: signaturePage(html), deploye: new Date().toISOString(), commit: process.env.GITHUB_SHA || null };
fs.writeFileSync(path.join(web, 'version.json'), JSON.stringify(v) + '\n');
// Scripts locaux marqués de leur empreinte (23/12/2026) : js/** est servi
// avec stale-while-revalidate, si bien qu'après un rechargement le téléphone
// pouvait garder l'ancien js/identifiants-envoi.js avec la nouvelle page (« le
// lien n'est pas à jour »). « ?v=… » force la nouvelle copie. L'empreinte est
// celle du CONTENU de chaque fichier, pas du déploiement : marqués du numéro de
// déploiement, les 25 scripts étaient retéléchargés à chaque archive des
// niveaux d'alerte (tous les quarts d'heure), 80 s avant de pouvoir cliquer sur
// une connexion lente (mesure sur le PC de YORO, 23/12/2026 22 h). La signature
// ci-dessus ne lit que les scripts intégrés : elle ne change pas.
let marquee = versionnerScripts(html, (src) => empreinteFichier(web, src));
marquee = versionnerExports(marquee, empreinteFichier(web, 'js/exports-documents.js'));
marquee = versionnerModules(marquee, web);
if (marquee !== html) fs.writeFileSync(path.join(web, 'SentiqS_Web.html'), marquee);

console.log('version.json : ' + v.signature + ' (' + v.deploye + ')');

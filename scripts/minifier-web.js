#!/usr/bin/env node
'use strict';
// Allègement du site servi (22/12/2026) : compresse le code AU DÉPLOIEMENT,
// jamais dans le dépôt. Le dépôt garde le code lisible et commenté ; seul le
// dossier web/ du poste de déploiement est réécrit, juste avant
// ecrire-version.js (la signature est donc calculée sur le code servi, et la
// page calcule la même sur ce qu'elle a reçu).
//
// Mesure du 21/12/2026 : le script en ligne de SentiqS_Web.html pesait
// 1,94 Mo (589 Ko compressé en gzip), 1,15 Mo une fois compacté (337 Ko).
//
// Prudence : les noms globaux ne sont jamais renommés (les onclick="…" du
// HTML les appellent), ni les noms de fonctions (keep_fnames). Un fichier que
// terser refuse est laissé tel quel : ce script n'empêche jamais un
// déploiement. Dépendances installées par le workflow, sans package.json :
//   npm install --no-save terser@5 csso@5
const fs = require('fs');
const path = require('path');

const WEB = path.join(__dirname, '..', 'web');
const OPTS_JS = {
  compress: { passes: 1 },
  mangle: true,               // variables locales seulement (toplevel: false)
  keep_fnames: true,
  keep_classnames: true,
  format: { comments: false, inline_script: true, ascii_only: false },
};

async function compacterJs(code, nom) {
  const { minify } = require('terser');
  try {
    const r = await minify(code, OPTS_JS);
    if (!r || typeof r.code !== 'string' || !r.code.length) throw new Error('résultat vide');
    return r.code;
  } catch (e) {
    console.log('::warning::' + nom + ' laissé tel quel (' + (e.message || e) + ')');
    return null;
  }
}

function compacterCss(css, nom) {
  try {
    // restructure: false — aucune règle déplacée ni fusionnée : l'ordre de la
    // cascade reste celui du dépôt.
    return require('csso').minify(css, { restructure: false, comments: false }).css;
  } catch (e) {
    console.log('::warning::' + nom + ' (CSS) laissé tel quel (' + (e.message || e) + ')');
    return null;
  }
}

async function page(fichier) {
  const p = path.join(WEB, fichier);
  if (!fs.existsSync(p)) return;
  let html = fs.readFileSync(p, 'utf8');
  const avant = Buffer.byteLength(html);
  // Scripts en ligne sans src ni type particulier (JSON-LD, modèles… exclus).
  const morceaux = [];
  const re = /<script(\s[^>]*)?>([\s\S]*?)<\/script\s*>/gi;
  let m;
  while ((m = re.exec(html))) {
    const attrs = m[1] || '';
    if (/\bsrc\s*=/i.test(attrs)) continue;
    if (/\btype\s*=/i.test(attrs) && !/\btype\s*=\s*["']?(text\/javascript|module)["']?/i.test(attrs)) continue;
    if (m[2].length < 20000) continue; // petits blocs : gain nul, risque inutile
    morceaux.push({ debut: m.index + m[0].indexOf('>') + 1, code: m[2] });
  }
  for (const k of morceaux.reverse()) {
    const c = await compacterJs(k.code, fichier + ' (script en ligne)');
    if (c !== null) html = html.slice(0, k.debut) + c + html.slice(k.debut + k.code.length);
  }
  html = html.replace(/<style(\s[^>]*)?>([\s\S]*?)<\/style\s*>/gi, (tout, attrs, css) => {
    if (css.length < 20000) return tout;
    const c = compacterCss(css, fichier);
    return c === null ? tout : '<style' + (attrs || '') + '>' + c + '</style>';
  });
  fs.writeFileSync(p, html);
  console.log(fichier + ' : ' + avant + ' → ' + Buffer.byteLength(html) + ' octets');
}

async function scriptsExternes() {
  const dir = path.join(WEB, 'js');
  let avant = 0, apres = 0;
  // firebase-config.js reste tel quel : les workflows et plusieurs scripts y
  // lisent projectId avec une expression régulière (guillemets simples).
  const GARDES = new Set(['firebase-config.js']);
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js') && !GARDES.has(x))) {
    const p = path.join(dir, f);
    const code = fs.readFileSync(p, 'utf8');
    const c = await compacterJs(code, 'js/' + f);
    avant += Buffer.byteLength(code);
    if (c !== null) { fs.writeFileSync(p, c); apres += Buffer.byteLength(c); } else apres += Buffer.byteLength(code);
  }
  console.log('js/*.js : ' + avant + ' → ' + apres + ' octets');
}

(async () => {
  try { require.resolve('terser'); require.resolve('csso'); }
  catch (_) { console.log('::notice::terser ou csso absent : rien n\'est compacté.'); return; }
  await page('SentiqS_Web.html');
  await scriptsExternes();
})().catch((e) => { console.log('::warning::allègement interrompu : ' + (e.message || e)); });

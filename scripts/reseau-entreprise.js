#!/usr/bin/env node
'use strict';
// Passage des filtres d'entreprise (27/12/2026), appliqué AU DÉPLOIEMENT comme
// minifier-web.js, avant lui : le dépôt ne change pas.
//  1. les bibliothèques des CDN sont servies depuis le site (web/lib/), après
//     contrôle de leur empreinte SRI ; un échec laisse l'adresse du CDN ;
//  2. les relais web publics sortent de la politique de sécurité servie (les
//     clients ne les appellent pas ; la collecte ouvre la page avec bypassCSP) ;
//  3. les renvois internes aux notes de travail sortent des commentaires servis ;
//  4. les polices Google des pages d'accueil et pays sont servies depuis le site
//     (licence OFL), et les CDN devenus inutiles sortent de la politique de sécurité.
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

const URL_POLICES = /https:\/\/fonts\.googleapis\.com\/css2\?[^"']+/g;
// Sans « cdn.sheetjs », « cdn.jsdelivr » ni Google Fonts dans les directives de
// chargement ; connect-src reste tel quel (taux de change).
const sansCdn = (t) => t.replace(/<meta[^>]+Content-Security-Policy[^>]*>/g, (m) => m.replace(/(script-src|style-src|font-src)([^;"]*)/g,
  (x, d, v) => d + v.replace(/ https:\/\/(?:cdn\.jsdelivr\.net|cdn\.sheetjs\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)(?![^ ])/g, '')));
const sansPreconnexion = (t) => t.replace(/[ \t]*<link rel="preconnect" href="https:\/\/(?:cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)\/?"[^>]*>\n?/g, '');

const pagesDe = (dossier) => fs.readdirSync(dossier, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dossier, e.name);
  if (e.isDirectory()) return e.name === 'lib' ? [] : pagesDe(p);
  return e.name.endsWith('.html') ? [p] : [];
});

// Feuille de police et fichiers .woff2 copiés dans web/lib/polices/ : tout ou rien.
async function hebergerPolices(url) {
  const lire = async (u) => {
    // Agent « navigateur récent » : Google n'envoie le format woff2 qu'à lui.
    const r = await fetch(u, { signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return Buffer.from(await r.arrayBuffer());
  };
  try {
    const dossier = path.join(WEB, 'lib', 'polices');
    fs.mkdirSync(dossier, { recursive: true });
    let css = (await lire(url.replace(/&amp;/g, '&'))).toString('utf8');
    const fichiers = new Set(css.match(/https:\/\/fonts\.gstatic\.com\/[^)'"]+\.woff2/g) || []);
    if (!fichiers.size) throw new Error('aucun fichier woff2');
    for (const f of fichiers) {
      const nom = new URL(f).pathname.replace(/^\/s\//, '').replace(/\//g, '-');
      fs.writeFileSync(path.join(dossier, nom), await lire(f));
      css = css.split(f).join(nom);
    }
    const feuille = 'polices-' + crypto.createHash('sha256').update(url).digest('hex').slice(0, 10) + '.css';
    fs.writeFileSync(path.join(dossier, feuille), css);
    console.log('hébergé : polices (' + fichiers.size + ' fichiers)');
    return path.join(dossier, feuille);
  } catch (e) {
    console.log('::warning::les polices restent chez Google (' + e.message + ')');
    return null;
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

  const toutServi = tous && [...vues.values()].every(Boolean);
  const feuilles = new Map();
  for (const page of pagesDe(WEB)) {
    const avant = fs.readFileSync(page, 'utf8');
    let p = avant;
    for (const url of new Set(p.match(URL_POLICES) || [])) {
      if (!feuilles.has(url)) feuilles.set(url, await hebergerPolices(url));
      const feuille = feuilles.get(url);
      if (feuille) p = p.split(url).join(path.relative(path.dirname(page), feuille).split(path.sep).join('/'));
    }
    const policesServies = [...feuilles.values()].every(Boolean);
    if (toutServi && policesServies) p = sansPreconnexion(sansCdn(p));
    if (p !== avant) fs.writeFileSync(page, p);
  }
}

module.exports = { sansRelais, sansNotes, sansCdn, sansPreconnexion, cheminLocal, URL_SCRIPT, URL_POLICES, RELAIS };
if (require.main === module) principal();

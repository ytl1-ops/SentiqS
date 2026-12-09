#!/usr/bin/env node
'use strict';
// Couverture des 54 pays, mesurée sur la vraie page (09/12/2026).
//
// Rejoue une moisson de flux (scripts/moisson-couverture.js) dans une version
// de la page, sans réseau, exactement comme le fait une collecte : parseRSS
// sur chaque flux, puis la fenêtre d'actualité (estRecentReel), puis le
// dédoublonnage (dedupliquerArticles), puis la règle commune des modules
// (actusModules). Rien n'est réimplémenté : c'est la page qui décide du pays,
// du niveau, de la fenêtre et des doublons.
//
// Pour chaque pays : actus de la fenêtre, sources actives (dont presse du
// pays, agrégateur, presse étrangère ou régionale), sources capables
// d'alerter, âge de la dernière actu, et le niveau d'alerte calculé par
// calcAlertScore. Rejouée avec la page de main puis celle de la PR sur la
// MÊME moisson, la comparaison dit ce qu'un changement du registre apporte,
// et quels niveaux il fait bouger (à relire avant toute fusion).
//
//   node scripts/couverture-pays.js --registre <page.html> <sortie.json>
//   SENTINEL_HTML_PATH=<page.html> node scripts/couverture-pays.js <moisson> <sortie.json>
//   node scripts/couverture-pays.js --diff <avant.json> <apres.json>
//
// La page doit être chargée DEPUIS son répertoire web/ (elle y trouve
// js/noyau.js) : une copie isolée planterait en silence et la mesure
// conclurait « zéro » (piège du 06/09/2026, voir CLAUDE.md).

const fs = require('node:fs');
const path = require('node:path');
const { peutAlerter } = require('./lib/capacite-alerte');
const { lireRegistreFichier } = require('./lib/registre-page');

const { typeSourcePays } = require('../web/js/noyau.js');

const HEURE = 3600000;

// typeSource(s, cy) : presse du pays, agrégateur, ou presse étrangère et
// régionale. La règle de l'écran (typeSourcePays, noyau), pas une copie.
const typeSource = typeSourcePays;

async function rejouer(repertoire, cheminPage) {
  const { srcs, seuil } = lireRegistreFichier(cheminPage);
  const sante = JSON.parse(fs.readFileSync(path.join(repertoire, 'sante.json'), 'utf8'));
  const parRss = new Map(sante.flux.filter((f) => f.ok).map((f) => [f.rss, f.cle]));
  const instant = Date.parse(sante.le) || Date.now();
  const aRejouer = srcs.filter((s) => parRss.has(s.rss));
  const { chromium } = require('playwright');
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox'] });
  try {
    const ctx = await nav.newContext();
    // L'horloge de la page est figée à l'instant de la moisson : deux
    // versions rejouées à quelques minutes d'écart voient la même fenêtre.
    if (ctx.clock && ctx.clock.setFixedTime) await ctx.clock.setFixedTime(new Date(instant));
    const page = await ctx.newPage();
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e && e.message || e).slice(0, 160)));
    await page.route('**/*', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
    await page.goto('file://' + path.resolve(cheminPage), { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof parseRSS === 'function' && typeof dedupliquerArticles === 'function'
      && typeof estRecentReel === 'function' && typeof calcAlertScore === 'function' && typeof actusModules === 'function', { timeout: 60000 });
    await page.evaluate(() => { window.__fresh = {}; });
    let lus = 0;
    for (let i = 0; i < aRejouer.length; i += 20) {
      const lot = aRejouer.slice(i, i + 20).map((s) => ({ src: s, xml: fs.readFileSync(path.join(repertoire, parRss.get(s.rss) + '.xml'), 'utf8') }));
      lus += await page.evaluate((lot) => {
        let n = 0;
        for (const { src, xml } of lot) {
          try { (parseRSS(xml, src) || []).forEach((a) => { window.__fresh[a.id] = a; n++; }); } catch (_) {}
        }
        return n;
      }, lot);
    }
    const r = await page.evaluate(() => {
      const fresh = window.__fresh;
      if (typeof reconcilierDatesPremiereVue === 'function') reconcilierDatesPremiereVue(fresh);
      ALL = dedupliquerArticles(Object.values(fresh).filter((a) => estRecentReel(a)));
      const mods = actusModules(ALL);
      const parId = new Map(ALL.map((a) => [a.id, a]));
      const maintenant = Date.now();
      const pays = {};
      for (const a of mods) {
        if (!a.cy || a.cy === 'INT') continue;
        const p = pays[a.cy] || (pays[a.cy] = { actus: 0, actus12h: 0, recoupees: 0, ids: {}, derniere: 0 });
        p.actus++;
        // Même règle que cotationArticle (noyau) : « Confirmé » = recoupé par
        // une seconde source. Une source ajoutée peut recouper un fait et
        // changer sa cotation : la mesure doit le montrer, pas le taire.
        if (a.verified === true || (Array.isArray(a._fusionnes) && a._fusionnes.length > 0)) {
          p.recoupees++;
          (p.recoupeesDetail || (p.recoupeesDetail = [])).push({ titre: String(a.title || '').slice(0, 110), niveau: a.level || null, srcs: a.srcs || [a.primary] });
        }
        if (maintenant - a.pubDate < 12 * 3600000) p.actus12h++;
        (Array.isArray(a.srcs) && a.srcs.length ? a.srcs : [a.primary]).forEach((id) => { p.ids[id] = (p.ids[id] || 0) + 1; });
        p.derniere = Math.max(p.derniere, a.pubDate || 0);
      }
      const niveaux = {};
      Object.keys(PAYS_INFO).filter((cy) => cy !== 'INT').forEach((cy) => {
        const s = calcAlertScore(cy);
        niveaux[cy] = { key: s.key, total: Math.round((s.total || 0) * 10) / 10,
          live: (s.events || []).filter((e) => e.live).map((e) => {
            const a = parId.get(e.id) || {};
            return { titre: String(e.title || '').slice(0, 120), niveau: a.level || null, src: a.primary || null, srcs: a.srcs || null };
          }) };
      });
      return { articles: ALL.length, modules: mods.length, pays, niveaux };
    });
    const parId = new Map(srcs.map((s) => [s.id, s]));
    const pays = {};
    Object.keys(r.niveaux).sort().forEach((cy) => {
      const p = r.pays[cy] || { actus: 0, actus12h: 0, recoupees: 0, ids: {}, derniere: 0 };
      const ids = Object.keys(p.ids);
      const compte = (t) => ids.filter((id) => typeSource(parId.get(id), cy) === t).length;
      pays[cy] = {
        actus36h: p.actus, actus12h: p.actus12h, recoupees: p.recoupees || 0, recoupeesDetail: p.recoupeesDetail || [], sources: ids.length,
        locales: compte('locale'), agregateurs: compte('agregateur'), etrangeres: compte('etrangere'),
        alerte: ids.filter((id) => parId.get(id) && peutAlerter(parId.get(id), seuil)).length,
        derniereH: p.derniere ? Math.round(((instant - p.derniere) / HEURE) * 10) / 10 : null,
        niveau: r.niveaux[cy].key, total: r.niveaux[cy].total, live: r.niveaux[cy].live,
        sourcesActives: ids,
      };
    });
    return { page: cheminPage, le: sante.le, registre: srcs.length, rejouees: aRejouer.length, articlesLus: lus,
      articles: r.articles, actus: r.modules, erreursPage: erreurs.slice(0, 5), pays };
  } finally {
    await nav.close();
  }
}

function resume(m) {
  const P = Object.values(m.pays);
  return {
    actus: P.reduce((s, p) => s + p.actus36h, 0),
    recoupees: P.reduce((s, p) => s + (p.recoupees || 0), 0),
    paysAvecActu: P.filter((p) => p.actus36h > 0).length,
    paysAvecActu12h: P.filter((p) => p.actus12h > 0).length,
    paysAvecLocale: P.filter((p) => p.locales > 0).length,
    paysDeuxSources: P.filter((p) => p.sources >= 2).length,
    paysAlerte: P.filter((p) => p.alerte > 0).length,
    sourcesActives: new Set(P.flatMap((p) => p.sourcesActives)).size,
  };
}

function comparer(avant, apres) {
  const lignes = [];
  const A = resume(avant), B = resume(apres);
  const fl = (a, b) => (a === b ? String(a) : a + ' → ' + b);
  lignes.push('Même moisson (' + apres.le + '), page de main puis page de la PR.');
  lignes.push('');
  lignes.push('| Mesure | Avant | Après |');
  lignes.push('|---|---:|---:|');
  lignes.push('| Actus de la fenêtre (54 pays) | ' + A.actus + ' | ' + B.actus + ' |');
  lignes.push('| Dont recoupées par une seconde source (cotées Confirmé) | ' + A.recoupees + ' | ' + B.recoupees + ' |');
  lignes.push('| Sources actives | ' + A.sourcesActives + ' | ' + B.sourcesActives + ' |');
  lignes.push('| Pays avec au moins une actu (36 h) | ' + A.paysAvecActu + ' | ' + B.paysAvecActu + ' |');
  lignes.push('| Pays avec une actu de moins de 12 h | ' + A.paysAvecActu12h + ' | ' + B.paysAvecActu12h + ' |');
  lignes.push('| Pays lus par leur propre presse | ' + A.paysAvecLocale + ' | ' + B.paysAvecLocale + ' |');
  lignes.push('| Pays lus par au moins deux sources | ' + A.paysDeuxSources + ' | ' + B.paysDeuxSources + ' |');
  lignes.push('| Pays avec une source capable d alerter active | ' + A.paysAlerte + ' | ' + B.paysAlerte + ' |');
  lignes.push('');
  lignes.push('| Pays | Actus 36 h | Recoupées | Sources | Presse du pays | Agrégateur | Étrangère | Niveau |');
  lignes.push('|---|---:|---:|---:|---:|---:|---:|---|');
  Object.keys(apres.pays).sort().forEach((cy) => {
    const a = avant.pays[cy] || {}, b = apres.pays[cy];
    const change = ['actus36h', 'recoupees', 'sources', 'locales', 'agregateurs', 'etrangeres', 'niveau'].some((k) => a[k] !== b[k]);
    if (!change) return;
    lignes.push('| ' + cy + ' | ' + fl(a.actus36h, b.actus36h) + ' | ' + fl(a.recoupees, b.recoupees) + ' | ' + fl(a.sources, b.sources) + ' | ' + fl(a.locales, b.locales)
      + ' | ' + fl(a.agregateurs, b.agregateurs) + ' | ' + fl(a.etrangeres, b.etrangeres) + ' | ' + fl(a.niveau, b.niveau) + ' |');
  });
  // Les faits qui deviennent « Confirmé » grâce à la nouvelle version : à
  // relire un par un (un recoupement faux est une cotation fausse).
  const nouveauxRecoupes = [];
  Object.keys(apres.pays).sort().forEach((cy) => {
    const deja = new Set(((avant.pays[cy] || {}).recoupeesDetail || []).map((e) => e.titre));
    ((apres.pays[cy] || {}).recoupeesDetail || []).filter((e) => !deja.has(e.titre))
      .forEach((e) => nouveauxRecoupes.push('  ' + cy + ' [' + e.niveau + '] ' + e.titre + ' — ' + e.srcs.join(', ')));
  });
  lignes.push('');
  lignes.push('Faits nouvellement recoupés : ' + (nouveauxRecoupes.length || 'aucun'));
  nouveauxRecoupes.forEach((l) => lignes.push(l));
  const bougent = Object.keys(apres.pays).filter((cy) => avant.pays[cy] && avant.pays[cy].niveau !== apres.pays[cy].niveau);
  lignes.push('');
  lignes.push('Niveaux qui changent : ' + (bougent.length ? bougent.length : 'aucun'));
  for (const cy of bougent) {
    const anciens = new Set((avant.pays[cy].live || []).map((e) => e.titre));
    lignes.push('  ' + cy + ' ' + avant.pays[cy].niveau + ' (' + avant.pays[cy].total + ') → ' + apres.pays[cy].niveau + ' (' + apres.pays[cy].total + ')');
    (apres.pays[cy].live || []).filter((e) => !anciens.has(e.titre))
      .forEach((e) => lignes.push('    + [' + e.niveau + '] ' + e.titre + ' — ' + (e.srcs || [e.src]).join(', ')));
  }
  return lignes;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args[0] === '--registre') {
    const { srcs } = lireRegistreFichier(args[1]);
    fs.writeFileSync(args[2], JSON.stringify(srcs));
    console.log('✓ ' + srcs.length + ' sources écrites dans ' + args[2]);
  } else if (args[0] === '--diff') {
    const avant = JSON.parse(fs.readFileSync(args[1], 'utf8'));
    const apres = JSON.parse(fs.readFileSync(args[2], 'utf8'));
    const lignes = comparer(avant, apres);
    console.log(lignes.join('\n'));
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '## Couverture des 54 pays\n\n' + lignes.join('\n') + '\n');
  } else if (args.length >= 2) {
    const page = process.env.SENTINEL_HTML_PATH || path.join(__dirname, '..', 'web', 'SentiqS_Web.html');
    rejouer(args[0], page).then((m) => {
      fs.writeFileSync(args[1], JSON.stringify(m, null, 1));
      const r = resume(m);
      console.log('Page : ' + page + ' ; sources rejouées : ' + m.rejouees + '/' + m.registre + ' ; articles lus : ' + m.articlesLus
        + ' ; retenus : ' + m.articles + ' ; actus : ' + m.actus + ' ; recoupées : ' + r.recoupees);
      console.log('Pays avec actu (36 h) : ' + r.paysAvecActu + ' ; sous 12 h : ' + r.paysAvecActu12h + ' ; lus par leur presse : '
        + r.paysAvecLocale + ' ; deux sources ou plus : ' + r.paysDeuxSources + ' ; sources actives : ' + r.sourcesActives);
      // Le détail par pays va dans le journal : les artefacts d'Actions ne se
      // téléchargent pas depuis tous les postes, le journal se lit partout.
      const liste = (f) => Object.keys(m.pays).filter((cy) => f(m.pays[cy])).sort().join(' ') || 'aucun';
      console.log('Sans actu (36 h) : ' + liste((p) => p.actus36h === 0));
      console.log('Lus sans leur presse : ' + liste((p) => p.actus36h > 0 && p.locales === 0));
      console.log('Une seule source : ' + liste((p) => p.sources === 1));
      console.log('Sans source capable d alerter active : ' + liste((p) => p.alerte === 0));
      if (m.erreursPage.length) console.log('Erreurs de la page : ' + m.erreursPage.join(' | '));
    }).catch((e) => { console.error('✗ ' + (e && e.message || e)); process.exit(1); });
  } else {
    console.error('usage : voir l en-tête du script');
    process.exit(2);
  }
}

module.exports = { rejouer, resume, comparer, typeSource };

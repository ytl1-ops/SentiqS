'use strict';
// Veille du moment et filtres du Flux (15/12/2026) : l'ordre de lecture des
// captures de YORO (faits graves, panorama 24 h / 7 j, évolution des niveaux,
// à anticiper ; importance en pastilles, rappel des filtres). Rien n'est
// recalculé à côté, et le niveau d'alerte n'en dépend pas.
const test = require('node:test');
const assert = require('node:assert');
const vm = require('vm');
const { HTML, tranche, bac, exposer } = require('./_bac');
const Perimetre = require('../../web/js/presentation-perimetre.js');

const DEBUT = '// ═══ VEILLE DU MOMENT — 15/12/2026';
const FIN = '// Dessine la trajectoire dans #panoCourbe';
const NIV = { vert: { f: 0, label: 'VERT' }, jaune: { f: 25, label: 'JAUNE' }, orange: { f: 50, label: 'ORANGE' }, marron: { f: 75, label: 'MARRON' }, rouge: { f: 100, label: 'ROUGE' } };
const PAYS_INFO = { CI: { name: "Côte d'Ivoire", flag: '' }, ML: { name: 'Mali', flag: '' }, KE: { name: 'Kenya', flag: '' }, INT: { name: 'International' } };

function veille() {
  const c = bac(tranche(DEBUT, FIN));
  Object.assign(c, { NIV, PAYS_INFO, LANG: 'fr' });
  return exposer(c, 'REGIONS_TABLEAU');
}

test('la tranche contient bien le code visé', () => {
  const t = tranche(DEBUT, FIN);
  for (const f of ['function faitsVeilleDepuisCumuls', 'function panoramaVeille', 'function evolutionNiveaux', 'function veilleDashboard', 'async function remplirVeilleMoment']) assert.ok(t.includes(f), f);
  assert.ok(t.length < 30000, 'tranche trop large : ' + t.length);
});

test('les régions du tableau de bord sont celles de l\'UA, comme la Présentation 1', () => {
  const c = veille();
  const ua = Perimetre.REGIONS.filter((r) => r.type === 'ua').map((r) => [r.id, r.pays.slice().sort()]);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(c.REGIONS_TABLEAU.map((r) => [r.id, r.pays.slice().sort()]))), ua);
  assert.strictEqual(new Set(c.REGIONS_TABLEAU.flatMap((r) => r.pays)).size, 54);
});

test('le panorama compte les faits du relevé, une adresse une fois, sans sport', () => {
  const c = veille();
  const H = 3600000, T = Date.UTC(2026, 11, 15, 12);
  const cumul = { pays: {
    CI: [{ niveau: 'crit', url: 'u1', publieMs: String(T - 2 * H) }, { niveau: 'high', url: 'u1', publieMs: String(T - 2 * H) }, { niveau: 'mod', url: 'u2', publieMs: String(T - 30 * H) }, { niveau: 'high', url: 'u7', publieMs: String(T - 47 * H) }, { niveau: 'high', url: 'u3', cat: 'sport', publieMs: String(T - H) }],
    KE: [{ niveau: 'high', url: 'u4', publieMs: String(T - 3 * H) }, { niveau: 'ok', url: 'u5', publieMs: String(T - H) }],
    INT: [{ niveau: 'crit', url: 'u6', publieMs: String(T - H) }],
  } };
  const faits = c.faitsVeilleDepuisCumuls([cumul, cumul]);
  assert.strictEqual(faits.length, 4);
  const p = c.panoramaVeille(faits, '24h', T);
  assert.deepStrictEqual([p.n, p.pays, p.parImp.crit, p.parImp.high, p.parImp.mod], [2, 2, 1, 1, 0]);
  assert.strictEqual(p.nPrec, 2, 'le relevé couvre les 24 h précédentes : écart calculé');
  assert.strictEqual(p.paysPrec, 1);
  assert.strictEqual(p.parRegion.find((r) => r.id === 'ouest').parPays.CI, 1);
  assert.strictEqual(p.parRegion.find((r) => r.id === 'est').n, 1);
  // Sur 7 jours, le relevé ne couvre pas la semaine précédente : pas d'écart inventé.
  const p7 = c.panoramaVeille(faits, '7j', T);
  assert.strictEqual(p7.nPrec, null);
  assert.strictEqual(p7.paysPrec, null);
});

test('l\'évolution lit l\'archive telle quelle, les changements les plus récents d\'abord', () => {
  const c = veille();
  const serie = { pays: {
    CI: [['2026-12-01', 'jaune'], ['2026-12-02', 'orange'], ['2026-12-03', 'orange'], ['2026-12-10', 'jaune']],
    ML: [['2026-12-01', 'rouge'], ['2026-12-05', 'rouge']],
    KE: [['2026-12-04', 'vert'], ['2026-12-06', 'jaune']],
  } };
  const e = c.evolutionNiveaux(serie, 6);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(e.map((x) => [x.cy, x.jour, x.de, x.a, x.hausse]))), [
    ['CI', '2026-12-10', 'orange', 'jaune', false],
    ['KE', '2026-12-06', 'vert', 'jaune', true],
    ['CI', '2026-12-02', 'jaune', 'orange', true],
  ]);
  assert.strictEqual(c.evolutionNiveaux(null).length, 0);
});

test('le bloc est placé juste après le résumé et rempli après le rendu', () => {
  const i = HTML.indexOf('${resumeDashboard(scores');
  const j = HTML.indexOf('${veilleDashboard(artsActifs', i);
  assert.ok(j > i && j - i < 400, 'la veille suit le résumé');
  assert.ok(j < HTML.indexOf('<!-- KPI globaux -->', i));
  assert.match(HTML, /dessinerCourbePano\(k => scoreColor\(\{key:k\}\)\);\n\s*remplirVeilleMoment\(\);/);
});

test('le niveau d\'alerte et les documents exportés n\'en dépendent pas', () => {
  for (const f of ['function calcAlertScore', 'function getLiveAlertEvents', 'function getExportData', 'function exportWord', 'function exportPDF', 'function exportPPTX', 'function _apPageWrap']) {
    const a = HTML.indexOf(f);
    assert.ok(a > 0, f);
    const corps = HTML.slice(a, HTML.indexOf('\n}\n', a));
    assert.doesNotMatch(corps, /veilleDashboard|panoramaVeille|evolutionNiveaux|faitsVeilleDepuisCumuls|fImp/, f);
  }
  assert.doesNotMatch(tranche(DEBUT, FIN), /calcAlertScore|indiceConfiance|marqueConfiance/);
});

test('aucune couleur de gravité écrite dans le bloc CSS', () => {
  const css = tranche('/* ═══ VEILLE DU MOMENT ET FILTRES DU FLUX', '/* ═══ INDIGO ENCRE ET LUEUR');
  assert.doesNotMatch(css, /#[0-9a-f]{3,6}\b(?!\))/i, 'pas de couleur en dur');
  assert.doesNotMatch(css, /var\(--(r|a|m|j|g)\)/, 'pas de jeton de gravité');
  // Parité mobile : chaque règle forcée a sa jumelle « écran étroit ».
  const forcees = [...css.matchAll(/^html\.force-mobile ([^{]+)\{/gm)].map((m) => m[1].trim());
  for (const sel of forcees) assert.ok(css.includes('html:not(.force-web) ' + sel.split(',')[0].trim()), sel);
});

function contexteFlux() {
  const rendus = [];
  const c = bac();
  const boutons = [];
  Object.assign(c, {
    LANG: 'fr', PAYS_INFO, escHtml: (s) => String(s),
    renderFeed: () => rendus.push('renderFeed'), majChipPastille() {},
    moduleAffiche: () => true,
    document: { getElementById: () => null, querySelectorAll: () => boutons, addEventListener() {} },
    balisesArticle: () => [],
  });
  vm.runInContext("var fCat='all', fImp='all', fCy='all', fPastille=null;", c);
  vm.runInContext(tranche('// ═══ IMPORTANCE ET RAPPEL DES FILTRES DU FLUX — 15/12/2026 ═══', "document.addEventListener('click', ev =>"), c);
  return { c, rendus };
}

test('l\'importance se combine avec le thème et le rappel dit ce qui filtre', () => {
  const { c } = contexteFlux();
  assert.strictEqual(c.filtresFluxActifs().length, 0);
  c.setImp('high');
  vm.runInContext("fCy='ML'", c);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(c.filtresFluxActifs())), [['Pays', 'Mali'], ['Importance', 'Élevée']]);
  c.setImp('high');
  assert.strictEqual(vm.runInContext('fImp', c), 'all', 'un second clic retire l\'importance');
  // Un renvoi vers un thème repart d'une importance libre.
  c.setImp('crit');
  c.filtrerFluxPar('politique');
  assert.deepStrictEqual(JSON.parse(vm.runInContext('JSON.stringify([fImp, fCat])', c)), ['all', 'politique']);
});

test('le Flux applique l\'importance et la ligne du HTML est câblée', () => {
  assert.match(HTML, /if\(fImp!=='all'\) a=a\.filter\(x=>x\.level===fImp\);/);
  assert.match(HTML, /return \[fCat, fImp, fCy,/);
  assert.match(HTML, /<div class="flux-recap" id="fluxRecap" role="status" hidden><\/div>/);
  for (const k of ['all', 'crit', 'high', 'mod', 'ok']) assert.ok(HTML.includes('data-imp="' + k + '"'), k);
  // Les anciennes puces « Critique » / « Élevé » ne sont plus mêlées aux thèmes.
  assert.doesNotMatch(HTML, /setCat\(this,&#39;crit&#39;\)/);
});

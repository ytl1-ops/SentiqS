// Qui couvre un pays — voir couvertureMediatique (web/js/noyau.js) et
// ligneSourcesPays (web/SentiqS_Web.html), 09/12/2026.
//
// Demande de YORO : s'inspirer des grands agrégateurs. Ground News montre la
// répartition des médias qui couvrent un fait, Google Actualités signale la
// « source locale ». Transposé à un pays : parmi les sources qui ont publié
// sur lui, sa propre presse, un agrégateur (AllAfrica), une presse étrangère.
// Un pays lu sans sa propre presse paraissait aussi couvert qu'un autre.
const test = require('node:test');
const assert = require('node:assert');
const vm = require('node:vm');
const { HTML, noyau, tranche, bac, exposer } = require('./_bac.js');

const REGISTRE = [
  { id: 'koaci', cy: 'CI', score: 72, url: 'https://www.koaci.com' },
  { id: 'aip_ci', cy: 'CI', score: 70, url: 'https://www.aip.ci' },
  { id: 'allafrica_er', cy: 'ER', score: 70, rss: 'https://allafrica.com/tools/headlines/rdf/eritrea/headlines.rdf' },
  { id: 'rfi_afrique', cy: 'INT', score: 90, url: 'https://www.rfi.fr' },
  { id: 'gn_er', cy: 'ER', score: 85, rss: 'https://news.google.com/rss/search?q=Eritrea' },
  { id: 'blog_er', cy: 'ER', score: 60, url: 'https://blog.test' },
];
const parId = new Map(REGISTRE.map((s) => [s.id, s]));

test('la répartition compte chaque source une fois, fusions comprises', () => {
  const c = noyau.couvertureMediatique([
    { cy: 'CI', primary: 'koaci', srcs: ['koaci', 'rfi_afrique'], pubDate: 5 },
    { cy: 'CI', primary: 'koaci', pubDate: 9 },
    { cy: 'CI', primary: 'aip_ci', pubDate: 2 },
    { cy: 'INT', primary: 'rfi_afrique', pubDate: 7 },
  ], (id) => parId.get(id), 70);
  assert.deepStrictEqual(Object.keys(c), ['CI'], 'l international n est pas un pays');
  assert.deepStrictEqual(c.CI, { actus: 3, sources: 3, locales: 2, agregateurs: 0, etrangeres: 1, alerte: 3, derniereMs: 9 });
});

test('AllAfrica est un agrégateur, une recherche Google News ne peut pas alerter, une source inconnue est étrangère', () => {
  const c = noyau.couvertureMediatique([
    { cy: 'ER', primary: 'allafrica_er', pubDate: 1 },
    { cy: 'ER', primary: 'gn_er', pubDate: 1 },
    { cy: 'ER', primary: 'blog_er', pubDate: 1 },
    { cy: 'ER', primary: 'inconnue', pubDate: 1 },
  ], (id) => parId.get(id), 70).ER;
  assert.strictEqual(c.agregateurs, 1);
  assert.strictEqual(c.locales, 2, 'gn_er et blog_er sont rattachés à l Érythrée');
  assert.strictEqual(c.etrangeres, 1, 'une source absente du registre n est pas la presse du pays');
  assert.strictEqual(c.alerte, 1, 'seul AllAfrica (70) peut faire bouger le niveau');
});

function bacFiche(articles, lang) {
  const ctx = bac(tranche('const FENETRE_ACTUALITE_MS =', 'function estimeEvenementAncien'),
    tranche('// ── SILENCE N\'EST PAS CALME', '// Rendu compact'));
  vm.runInContext('var ALL = ' + JSON.stringify(articles) + ';'
    + 'var SRCS = ' + JSON.stringify(REGISTRE) + ';'
    + 'var LANG = ' + JSON.stringify(lang || 'fr') + ';'
    + 'function actusModules(a) { return a; }'
    + 'function actusToutes(a) { return a; }'
    + 'function escHtml(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }', ctx);
  return exposer(ctx, 'ligneSourcesPays', 'couverturePaysCourante');
}

test('un pays lu sans sa propre presse le dit, sans couleur d alerte', () => {
  const ctx = bacFiche([
    { cy: 'ER', primary: 'allafrica_er', pubDate: Date.now() },
    { cy: 'ER', primary: 'rfi_afrique', pubDate: Date.now() },
  ]);
  const html = ctx.ligneSourcesPays('ER');
  assert.match(html, /Lu par 2 sources/);
  assert.match(html, /agrégateur\u00a01 · presse étrangère\u00a01/);
  assert.match(html, /aucune presse du pays/);
  assert.match(html, /data-locales="0"/);
  // Même parti pris que marqueSilence : un pays mal couvert n'est pas un pays
  // dangereux. Aucune couleur de gravité.
  assert.doesNotMatch(html, /var\(--(r|a|m|j|g)\)|#8B1A1A|#78350F|#7C4A00|#CA8A04|#DC2626/);
});

test('un pays lu par sa presse ne porte pas la mention, un pays sans actu ne porte rien', () => {
  const ctx = bacFiche([
    { cy: 'CI', primary: 'koaci', pubDate: Date.now() },
    { cy: 'CI', primary: 'aip_ci', pubDate: Date.now() },
  ]);
  const html = ctx.ligneSourcesPays('CI');
  assert.match(html, /Lu par 2 sources : presse du pays\u00a02/);
  assert.doesNotMatch(html, /aucune presse/);
  // Le pays muet a déjà sa marque (marqueSilence) : ne rien redire.
  assert.strictEqual(ctx.ligneSourcesPays('TD'), '');
});

test('en anglais, une seule langue', () => {
  const ctx = bacFiche([{ cy: 'ER', primary: 'rfi_afrique', pubDate: Date.now() }], 'en');
  const html = ctx.ligneSourcesPays('ER');
  assert.match(html, /Read by 1 source: foreign press\u00a01/);
  assert.match(html, /no national press/);
  assert.doesNotMatch(html.replace(/title="[^"]*"/, ''), /presse|aucune|Lu par/);
});

test('la fiche d alerte affiche la ligne, et la répartition suit la règle commune des modules', () => {
  const fiche = tranche('async function renderAlertCard(score) {', '// TRI DU TABLEAU DES ALERTES');
  assert.match(fiche, /const ligneSources = ligneSourcesPays\(score\.cy\);/);
  assert.match(fiche, /\$\{ligneVerifiee\}\s*\$\{ligneSources\}/);
  // Les mêmes actus que le Flux et le tableau de bord (estActuModule) : la
  // fiche ne doit pas compter ce que le Flux écarte.
  const calcul = tranche('function couverturePaysCourante(cy) {', 'function ligneSourcesPays(cy) {');
  assert.match(calcul, /couvertureMediatique\(actusToutes\(ALL\)/);
  assert.ok(HTML.indexOf('function couverturePaysCourante') !== -1);
});

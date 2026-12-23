'use strict';
// Design fluide (19/12/2026) : ce qui pèse et ce qui se voit, sans toucher aux
// chiffres. Le panorama du tableau de bord ne charge le relevé du mois
// précédent que s'il sert, et il compte exactement pareil sans lui ; les
// relevés attendent que l'écran de connexion se ferme ; l'accueil est le
// premier module de la barre ; la connexion porte la marque.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { HTML, tranche, bac, exposer } = require('./_bac');

const PAYS_INFO = {};
for (const cy of ['DZ','AO','BJ','BW','BF','BI','CV','CM','CF','TD','KM','CG','CD','CI','DJ','EG','GQ','ER','SZ','ET','GA','GM','GH','GN','GW','KE','LS','LR','LY','MG','MW','ML','MR','MU','MA','MZ','NA','NE','NG','RW','ST','SN','SC','SL','SO','ZA','SS','SD','TZ','TG','TN','UG','ZM','ZW']) PAYS_INFO[cy] = { name: cy, flag: '' };

function veille() {
  const c = bac(tranche('// ═══ VEILLE DU MOMENT — 15/12/2026', '// Dessine la trajectoire dans #panoCourbe'));
  Object.assign(c, { PAYS_INFO, LANG: 'fr' });
  return exposer(c, 'REGIONS_TABLEAU');
}
const lire = (m) => JSON.parse(fs.readFileSync(path.join(__dirname, '../../web/rapports/mensuel/faits-' + m + '.json'), 'utf8'));

test('le mois précédent n\'est demandé que tant que le panorama le lit', () => {
  const c = veille();
  assert.deepStrictEqual(Array.from(c.moisVeille(Date.UTC(2026, 11, 19, 1))), ['2026-12']);
  assert.deepStrictEqual(Array.from(c.moisVeille(Date.UTC(2026, 11, 10, 12))), ['2026-11', '2026-12']);
  assert.deepStrictEqual(Array.from(c.moisVeille(Date.UTC(2026, 11, 15, 23))), ['2026-11', '2026-12']);
  assert.deepStrictEqual(Array.from(c.moisVeille(Date.UTC(2027, 0, 2, 8))), ['2026-12', '2027-01']);
});

test('sans le mois précédent, le panorama donne exactement les mêmes chiffres', () => {
  const c = veille();
  const nov = lire('2026-11'), dec = lire('2026-12');
  // Les heures où le seul mois en cours est chargé : du 16 au dernier fait.
  const dernier = Math.max(...Object.values(dec.pays).flat().map((f) => Number(f.publieMs) || 0));
  const deux = c.faitsVeilleDepuisCumuls([nov, dec]), un = c.faitsVeilleDepuisCumuls([dec]);
  let vus = 0;
  for (let t = Date.UTC(2026, 11, 16, 1); t <= dernier; t += 6 * 3600000) {
    assert.deepStrictEqual(Array.from(c.moisVeille(t)), ['2026-12']);
    for (const per of ['24h', '7j']) {
      assert.deepStrictEqual(JSON.parse(JSON.stringify(c.panoramaVeille(un, per, t))), JSON.parse(JSON.stringify(c.panoramaVeille(deux, per, t))), per + ' au ' + new Date(t).toISOString());
      vus++;
    }
  }
  assert.ok(vus >= 10, 'comparaisons faites : ' + vus);
});

test('les relevés attendent la fermeture de l\'écran de connexion', () => {
  const f = tranche('async function remplirVeilleMoment', '\n}');
  assert.match(f, /await apresConnexion\(\);\s*_veilleFaits = faitsVeilleDepuisCumuls/);
  const a = tranche('function apresConnexion()', '\n}');
  assert.match(a, /classList\.contains\('hidden'\)/);
  assert.match(a, /MutationObserver/);
});

test('le tableau de bord ouvre la barre des modules, suivi des Alertes', () => {
  const nav = tranche('<div class="nav" id="navTabs"', '<button class="nav-arrow nav-arrow-r"');
  const vues = [...nav.matchAll(/data-view="([a-z]+)"/g)].map((m) => m[1]);
  assert.deepStrictEqual(vues.slice(0, 2), ['dashboard', 'alertes']);
  for (const v of ['flux', 'recherche', 'analyse', 'agenda', 'geopolitique', 'rapports', 'params']) assert.ok(vues.includes(v), v);
});

test('la connexion porte l\'or de la marque et ne montre plus de tirets à un premier visiteur', () => {
  const box = tranche('<div class="auth-logo-ico">', '</svg>');
  assert.doesNotMatch(box, /#5B8CAD/, 'le logo reprend la couleur de l\'icône (currentColor)');
  assert.match(HTML, /\.auth-logo-ico\{color:var\(--sig\)\}/);
  const f = tranche('function renderAuthStats', '\nfunction construireBulletinPublicHTML');
  assert.match(f, /atouts\.hidden = !!snap/);
  for (const k of ['auth_promesse', 'auth_atout_1', 'auth_atout_2', 'auth_atout_3']) assert.strictEqual(HTML.split(k + ':').length - 1, 2, k + ' en français et en anglais');
});

test('les composeurs de la vue Rapports ne se montent pas avant son ouverture', () => {
  const html = require('fs').readFileSync(require('path').join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');
  const i = html.indexOf('function updateDLCounts(){');
  const corps = html.slice(i, html.indexOf('const donnees=getExportData();', i));
  assert.match(corps, /if \(moduleAffiche\('rapports'\)\) \{[\s\S]*initComposerP1\(\)[\s\S]*initComposerNote\(\)/);
  assert.doesNotMatch(corps.replace(/if \(moduleAffiche\('rapports'\)\) \{[\s\S]*?\n  \}/, ''), /initComposer/);
  assert.match(html, /if\(name==='rapports'\) \{\n    peuplerFiltresRapports\(\);\n    if \(typeof initComposerP1 === 'function'\) initComposerP1\(\);/);
});

test("l'animation part avant la page de connexion, jamais pour le collecteur ni hors ligne", () => {
  const html = fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');
  const ov = html.indexOf('id="introVideoOverlay"');
  const carte = html.indexOf('<div class="skyline-scene"', ov);
  const entre = html.slice(ov, carte);
  assert.match(entre, /<script>[\s\S]*SentiqIntro\.lancer\(/, 'lancée dès que son cadre existe, avant la carte de connexion');
  assert.match(entre, /if \(location\.hash \|\| window\.SENTIQ_HORS_LIGNE/, 'pas avec une ancre (#collecteur-…) ni hors ligne');
  assert.match(entre, /classList\.add\('intro-plein-ecran'\)/);
  // Le module se charge avant (en tête de page).
  assert.ok(html.indexOf('<script src="js/intro.js"></script>') < ov);
});

test('modules : glyphes du résumé à la couleur du niveau, pas de « undefined% » sans score', () => {
  const html = fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');
  const a = html.indexOf('function resumeDashboard(');
  const f = html.slice(a, html.indexOf('\n}\n', a));
  assert.strictEqual((f.match(/glypheCouleur\(/g) || []).length, 2);
  assert.match(html, /function glypheCouleur\(n, col\) \{\n  return glypheNiveau\(n\)\.replace/);
  // 23/12/2026 : plus aucun score sur la carte, seulement la cotation.
  assert.doesNotMatch(html, /<span class="score-bar"|'Fiabilité source '/);
});

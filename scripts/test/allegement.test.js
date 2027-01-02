// Allègement du 22/12/2026 (YORO : « les modules et les rapports sont
// pléthoriques, les mêmes erreurs reviennent »).
//
// Ces tests sont le garde-fou de ce choix. Ils échouent si quelqu'un remet
// un module en onglet, un format de document retiré, ou un contenu de
// document recalculé à part dans un seul format (cause racine des erreurs
// qui revenaient : un fait corrigé dans le PDF restait faux dans le Word).
const test = require('node:test');
const assert = require('node:assert');
const { HTML, tranche, bac, exposer } = require('./_bac');

const ongletsVisibles = () => [...HTML.matchAll(/<div class="ntab[^"]*"[^>]*data-view="([a-z]+)"[^>]*>/g)]
  .filter((m) => !/style="display:none"/.test(m[0]))
  .map((m) => m[1]);

test('quatre onglets seulement : Situation, Flux, Agenda, Rapports', () => {
  assert.deepStrictEqual(ongletsVisibles(), ['dashboard', 'flux', 'agenda', 'rapports']);
  assert.match(HTML, /data-view="dashboard"[^>]*>.*?data-i18n="nav_situation">Situation</);
});

test('les vues fusionnées restent joignables par un sous-onglet de leur groupe', () => {
  const ctx = exposer(bac(tranche('var GROUPE_VUE = {', 'function rendreSousOnglets(name) {')), 'GROUPE_VUE', 'SOUS_ONGLETS');
  for (const [vue, groupe] of Object.entries(ctx.GROUPE_VUE)) {
    assert.ok(ctx.SOUS_ONGLETS[groupe].some(([v]) => v === vue), vue + ' absent des sous-onglets de ' + groupe);
    assert.ok(HTML.includes('id="v-' + vue + '"'), 'vue introuvable : ' + vue);
  }
  assert.match(tranche('function switchView(name,el){', '// ── Module en plein ecran'), /rendreSousOnglets\(name\)/);
});

test('la barre du bas du téléphone suit les mêmes groupes', () => {
  const barre = HTML.slice(HTML.indexOf('id="barreBas"'), HTML.indexOf('</nav>', HTML.indexOf('id="barreBas"')));
  assert.deepStrictEqual([...barre.matchAll(/data-vue="([a-z]+)"/g)].map((m) => m[1]), ['dashboard', 'flux', 'agenda', 'rapports', 'plus']);
  assert.match(HTML, /function majBarreBas\(v\) \{\n  v = \(typeof GROUPE_VUE !== 'undefined' && GROUPE_VUE\[v\]\) \|\| v;/);
});

test('trois documents et deux tableaux : plus d image, de CSV ni de PowerPoint du jour', () => {
  const ctx = exposer(bac('var LANG="fr";\n' + tranche('const RAPPORT_TYPES = {', 'const RAPPORT_TITRES = {')), 'RAPPORT_TYPES');
  for (const [type, cfg] of Object.entries(ctx.RAPPORT_TYPES)) {
    for (const f of ['image', 'csv', 'pptx']) assert.ok(!cfg.formats.includes(f), type + ' propose encore ' + f);
  }
  // 01/01/2027 : YORO redemande la carte Alertes pays (« Oui »).
  assert.ok(/toggleShareMenuRapport\(event,'alertes'\)/.test(HTML), 'carte Alertes pays absente');
  assert.ok(!HTML.includes('data-p1-format="docx"'), 'Rapport mensuel : PowerPoint et PDF seulement');
  assert.ok(!HTML.includes('data-note-format="pptx"'), 'Note de risques : PDF, Word et message');
  assert.ok(!/exportCSV\(&#39;flux&#39;\)/.test(HTML));
  assert.ok(!/exportPDF\(&#39;agenda&#39;\)|exportWord\(&#39;agenda&#39;\)/.test(HTML));
});

test('le Bulletin quotidien a un seul contenu, mis en page par le PDF et le Word', () => {
  const pdf = tranche('async function exportPDF(type) {', 'async function exportWord(type){');
  const word = HTML.slice(HTML.indexOf('async function exportWord(type){'), HTML.indexOf('async function exportWord(type){') + 60000);
  for (const [nom, src] of [['PDF', pdf], ['Word', word]]) {
    assert.match(src, /niveauxBulletin\(\)/, nom + ' : niveaux recalculés à part');
    assert.match(src, /syntheseRedigee\(arts\)/, nom + ' : synthèse recalculée à part');
  }
  assert.match(HTML, /titres_rapport:\{synthese:'Bulletin quotidien'/);
  // L'aperçu d'impression et le message texte reprennent le même contenu.
  assert.match(tranche('function _buildRapportSyntheseHTMLBrut(arts) {', '// ── '), /niveauxBulletin\(\)/);
  assert.match(tranche('function texteRapportPartage(type) {', '// _envoyerRapportTexte'), /_texteDuBulletin\(_modeleMessage\.m\)/);
});

test('les corrélations entre pays sont la partie II, jamais une seconde lettre F', () => {
  assert.ok(!/['>]F\. Corr[ée]lations|'F\. Cross-Country/.test(HTML), 'lettre F en dur : elle doublait la rubrique F');
  assert.match(HTML, /II\. Corrélations entre pays/);
});

test('téléphone : une seule fenêtre d alerte à la fois (elles couvraient 80 % de l écran)', () => {
  const P = require('../../web/js/alertes-popup.js');
  const a = (id, level) => ({ id, level, cy: 'SN', title: 't' + id });
  const g = { flash: [a(1, 'crit'), a(2, 'crit'), a(3, 'crit')], alerte: [a(4, 'high')], infos: [a(5, 'mod')] };
  assert.ok(P.planifier(g, {}).length > 1, 'grand écran : plusieurs cartes');
  const tel = P.planifier(g, { telephone: true });
  assert.strictEqual(tel.length, 1);
  assert.strictEqual(tel[0].type, 'synthese');
  assert.strictEqual(tel[0].flash.length + tel[0].alerte.length, 4);
  assert.match(HTML, /length >= \(_alertesSurTelephone\(\) \? 1 : 3\)\) return;/);
});

test('Flash info : le pays porte son nom accentué de l écran', () => {
  assert.match(tranche('async function majFlashInfo(force) {', 'flashinfoScroll'), /paysR\(a\.cy\)\.name/);
});

// Rendu plus rapide, 09/12/2026 : sélecteurs [style*=…] compilés en classes,
// date de survenance mémorisée, mesures de mise en page regroupées.
// Mesure (banc Chromium, faits réels de décembre, téléphone ralenti ×4) :
// tableau de bord 1 642 → 337 ms jusqu'à l'affichage, Alertes 892 → 285 ms.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { tranche, bac, exposer } = require('./_bac.js');
const sr = require('../../web/js/styles-rapides.js');
const HTML = (fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'js/exports-documents.js'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'SentiqS_Web.html'), 'utf8'));

test('un sélecteur d\'attribut style devient une classe, la casse suivie', () => {
  const motifs = [], index = {};
  const s = sr.reecrireSelecteur('html[data-theme="dark"] body [style*="color:#78350F" i]:not(svg *)', motifs, index);
  assert.strictEqual(s, 'html[data-theme="dark"] body .sxr-0:not(svg *)');
  assert.deepStrictEqual(motifs[0], { op: '*', v: 'color:#78350f', i: true });
  // Le même motif réutilise la même classe ; un autre opérateur en crée une.
  assert.strictEqual(sr.reecrireSelecteur('[style*="color:#78350F" i]', motifs, index), '.sxr-0');
  assert.strictEqual(sr.reecrireSelecteur('[style^="color:#16A34A" i]', motifs, index), '.sxr-1');
  assert.strictEqual(sr.reecrireSelecteur('.art .atit', motifs, index), null);
});

test('la correspondance suit la règle CSS de chaque opérateur', () => {
  const style = 'Color:#78350F;font-size:9px';
  const min = style.toLowerCase();
  assert.ok(sr.correspond({ op: '*', v: 'color:#78350f', i: true }, style, min));
  assert.ok(!sr.correspond({ op: '*', v: 'color:#78350f', i: false }, style, min), 'sensible à la casse');
  assert.ok(sr.correspond({ op: '^', v: 'color:#78350f', i: true }, style, min));
  assert.ok(!sr.correspond({ op: '^', v: 'font-size', i: true }, style, min));
  assert.ok(sr.correspond({ op: '$', v: 'font-size:9px', i: true }, style, min));
  assert.ok(sr.correspond({ op: '', v: min, i: true }, style, min));
});

test('le compilateur est chargé juste après la feuille principale, en script local', () => {
  const fin = HTML.indexOf('</style>');
  const balise = HTML.indexOf('<script src="js/styles-rapides.js"></script>');
  assert.ok(balise > fin && balise - fin < 300, 'doit suivre la première feuille de style');
  // La version hors ligne recopie les scripts locaux de cette forme exacte.
  assert.match(HTML, /<script src="js\/styles-rapides\.js"><\/script>/);
});

test('la date de survenance est mémorisée et recalculée quand le texte change', () => {
  const ctx = exposer(bac(tranche('const JOURS_SEMAINE_FR', 'function antiHalluFilter')), 'extraireDateSurvenance');
  const pub = Date.parse('2026-12-09T10:00:00Z');
  const a = { title: 'Attaque hier soir à Kaya', analysis: 'Des hommes armés ont attaqué un poste.', pubDate: pub };
  const r1 = ctx.extraireDateSurvenance(a);
  assert.strictEqual(r1.label, 'hier');
  assert.strictEqual(ctx.extraireDateSurvenance(a), r1, 'même objet tant que rien ne change');
  a.title = 'Attaque ce matin à Kaya';
  const r2 = ctx.extraireDateSurvenance(a);
  assert.notStrictEqual(r2, r1);
  assert.strictEqual(r2.label, "aujourd'hui");
});

test('les polices ne bloquent plus le premier affichage', () => {
  // 19/12/2026 : plus aucune police Google ; Arial, police du système, sur
  // l'écran comme dans les documents.
  assert.doesNotMatch(HTML, /<link[^>]+fonts\.googleapis\.com/);
  assert.match(HTML, /--font-body:"SentiqS Inter",Arial,/);
  // 28/12/2026 : Inter hébergée avec la page, jamais chez un tiers.
  assert.match(HTML, /url\(assets\/polices\/inter-latin-wght-normal\.woff2\)/);
});

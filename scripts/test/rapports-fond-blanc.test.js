// Rapports et notes, 19/12/2026 (YORO) : « Rapport, ne plus insérer fait
// rapporté par une seule source. Présente l'actu clairement et fait une
// analyse sans préciser la source (option) », puis « Indique l'identité
// d'envoi précisée dans les paramètres. Réaliser le rapport sur un fond blanc
// modifiable et finalise le rendu en réduisant au max et optimales le nombre
// de pages », et « À appliquer dans tous rapports et notes ».
// Chacun de ces tests a été vu échouer sur le code d'avant.
const test = require('node:test');
const assert = require('node:assert');
const NR = require('../../web/js/note-risques.js');
const redaction = require('../lib/redaction-grsci.js');
const g = require('../lib/rapport-grsci.js');
const { HTML, tranche } = require('./_bac');

const J = 86400000;
const NOW = Date.parse('2026-12-18T09:00:00Z');
const fait = (titre, x) => Object.assign({ titre, titreLu: titre, resume: '', url: 'https://ex.org/a', source: 'Abidjan.net', nSources: 1, cy: 'CI', pays: "Côte d'Ivoire", ville: 'Bouna', niveau: 'high', cat: 'securite', ts: NOW - J, cotation: 'non_confirme' }, x);
const FAITS = [fait('AIP / Attaque armée à Bouna - Abidjan.net'), fait('Grève des transporteurs', { cat: 'humanitaire', niveau: 'mod', cotation: 'probable' })];
const note = (o) => NR.construire(FAITS, Object.assign({ maintenantMs: NOW, debutMs: NOW - 7 * J, finMs: NOW, sourcesVisibles: true }, o));

test('note : plus de « source unique » ni de « source seule »', () => {
  const n = note();
  const tout = JSON.stringify(n) + NR.html(n) + NR.texte(n, 99999);
  assert.doesNotMatch(tout, /source unique|source seule/i);
});

test('note, option sans source : ni nom de média, ni lien, ni « AIP / » dans le titre', () => {
  const n = note({ sansSource: true });
  const tout = NR.html(n) + NR.texte(n, 99999) + JSON.stringify(n.marquants) + JSON.stringify(n.signaux);
  assert.doesNotMatch(tout, /Abidjan\.net|ex\.org|AIP \//);
  assert.ok(n.marquants.some((m) => m.titre === 'Attaque armée à Bouna'));
  assert.strictEqual(NR.plan(n).pop().titre, 'Annexe · Méthode');
  // Sans l'option, la source reste citée.
  assert.match(NR.html(note()), /Abidjan\.net/);
});

test('note : couverture sur fond blanc en HTML, Word et PowerPoint', () => {
  const src = require('fs').readFileSync(require.resolve('../../web/js/note-risques.js'), 'utf8');
  assert.doesNotMatch(NR.html(note()), /background:#071431/);
  assert.doesNotMatch(src, /fill: NUIT/);
  assert.doesNotMatch(src, /background = \{ color: NUIT \}/);
});

test('rapport : sans source, aucune photo (son crédit nommerait le média)', () => {
  const f = { titre: 'Attaque à Bouna', cat: 'securite', niveau: 'high', source: 'KOACI', publieMs: 1, photo: { data: Buffer.from('x'), credit: 'KOACI', type: 'jpeg' } };
  redaction.reglerRendu({ sansSource: false });
  const avec = g.paginerFiches([f], [f]);
  assert.strictEqual(avec.length, 1);
  const src = require('fs').readFileSync(require.resolve('../lib/rapport-grsci.js'), 'utf8');
  assert.match(src, /function photoDe\(f\) \{\n  return f && f\.photo && f\.photo\.data && !redaction\.rendu\(\)\.sansSource/);
  const w = require('fs').readFileSync(require.resolve('../lib/rapport-grsci-word.js'), 'utf8');
  assert.strictEqual((w.match(/!redaction\.rendu\(\)\.sansSource \? f\.photo : null/g) || []).length, 2);
});

test('rapport : jusqu\'à trois fiches courtes par page', () => {
  redaction.reglerRendu({ sansSource: false });
  const fiches = Array.from({ length: 6 }, (_, i) => ({ titre: 'Fait court ' + i, cat: 'securite', niveau: 'mod', source: 'KOACI', publieMs: 1 }));
  assert.deepStrictEqual(g.paginerFiches(fiches, fiches).map((p) => p.length), [3, 3]);
});

test('Word du rapport : document continu, sans saut de page avant chaque en-tête ni page MERCI', () => {
  const w = require('fs').readFileSync(require.resolve('../lib/rapport-grsci-word.js'), 'utf8');
  assert.doesNotMatch(w, /pageBreakBefore: true/);
  assert.doesNotMatch(w, /'MERCI'/);
});

test('PDF de tous les rapports et notes : en-tête et encadrés sur fond blanc', () => {
  const t = tranche('    bulletinHeader(titre, dateGenStr, creneauStr, syntheseTxt) {', '    // Bandeau de statistiques cle');
  assert.doesNotMatch(t, /color:NUIT/);
  const box = tranche('    box(titleText, lines, opts={}) {', '    divider() {');
  assert.doesNotMatch(box, /color:BOXBG/);
});

test('version page du rapport : ni page intercalaire grise, ni MERCI, ni couverture bleu nuit', () => {
  const t = tranche('function htmlImpressionP1(S, donnees) {', '//  NOTE DE RISQUES SÛRETÉ');
  assert.doesNotMatch(t, /<h2 class="inter">MERCI/);
  assert.doesNotMatch(t, /background:#CDCDCD|background:#0B1E3F/);
});

test('l\'identité d\'envoi part de celle choisie dans Paramètres (rapport et note)', () => {
  assert.match(HTML, /function p1IdentiteParametres\(\) \{[\s\S]{0,400}identitesModulesMarquePerso\(m\)[\s\S]{0,40}\.rapport_complet/);
  const rap = tranche("    const sel = document.getElementById('p1Identite');", '  p1MajZones(Per);');
  assert.match(rap, /p1IdentiteParametres\(\)/);
  const n = tranche('function noteRemplirIdentites() {', 'function noteIdentiteChoisie() {');
  assert.match(n, /p1IdentiteParametres\(\)/);
});

test('les sources : un seul réglage, dans le partage comme dans la note et le mensuel', () => {
  assert.match(HTML, /rangee\('Sources', src\)/);
  ['p1SansSource', 'noteSansSource'].forEach((id) => assert.ok(HTML.includes('id="' + id + '"\'') && HTML.includes('reglerSourcesMasquees(this.checked)')));
  assert.match(HTML, /sansSource: sourcesMasquees\(\)/);
  const vm = require('node:vm');
  const ctx = { SRCS: [{ n: 'Jeune Afrique' }] };
  vm.runInNewContext(tranche('function sansMention(t) {', '// sourcesVisibles() :') + ';this.s = sansMention;', ctx);
  assert.strictEqual(ctx.s("Côte d'Ivoire-AIP/ Le bilan passe à trois morts"), 'Le bilan passe à trois morts');
  assert.strictEqual(ctx.s('Abidjan, 26 déc (AIP) – Un accident'), 'Abidjan, 26 déc Un accident');
  assert.strictEqual(ctx.s('Attaque meurtrière au Sahel - Jeune Afrique'), 'Attaque meurtrière au Sahel');
});

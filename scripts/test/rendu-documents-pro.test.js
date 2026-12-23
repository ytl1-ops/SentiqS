// Rendu des documents, sobre et professionnel — 19/12/2026.
// YORO : « Et les rendus, rapports et notes, tu les as améliorés ? »
// puis « Occupe-toi de ça maintenant ». Choix gardés ici : couverture au titre
// du document, pied sobre, pas de pastilles pleines, pas de police de code ni
// de drapeau emoji, pas de jargon « anti-hallucination » dans un document.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const HTML = (fs.readFileSync(path.join(__dirname, '../../web/js/exports-documents.js'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8'));
const NOTE = fs.readFileSync(path.join(__dirname, '../../web/js/note-risques.js'), 'utf8');
const entre = (a, b) => { const i = HTML.indexOf(a); assert.ok(i >= 0, a); const j = HTML.indexOf(b, i + a.length); assert.ok(j > i, b); return HTML.slice(i, j); };

test('PDF : pied sobre et en-tête courant, plus de ruban plein ni de logo radar dessiné', () => {
  const t = entre('    newPage() {', '    ensure(h) {');
  assert.doesNotMatch(t, /drawEllipse/);
  assert.doesNotMatch(t, /drawRectangle\(\{x:0, y:0, width:W/);
  assert.match(t, /b\.titreCourant/);
});

test('PDF : la couverture porte le titre du document, l emetteur en petite ligne', () => {
  const t = entre('    bulletinHeader(titre', '    statsGrid(items)');
  assert.doesNotMatch(t, /fontSerif\.widthOfTextAtSize\(brandTxt/);
  assert.match(t, /b\.titreDocument \|\| titre/);
});

test('PDF : titres de section sans pastille, chiffres cles a l encre', () => {
  const h = entre('    heading(text) {', '    sub(text, color) {');
  assert.doesNotMatch(h, /drawRectangle/);
  const s = entre('    statsGrid(items) {', '    bulletinSection(text) {');
  assert.doesNotMatch(s, /color:it\.color/);
  assert.doesNotMatch(s, /label\.toUpperCase\(\)/);
});

test('Word et PowerPoint : Arial, pas de police a chasse fixe, pas de drapeau emoji', () => {
  const w = entre('async function exportWord(type){', 'exportWord = enDocument(exportWord);');
  assert.doesNotMatch(w, /'(IBM Plex|Source Serif)/);
  assert.doesNotMatch(w, /lp\.flag\?lp\.flag/);
  assert.doesNotMatch(w, /'\['\+lvlFr\(a\.level\)\+'\] '/);
  const p = entre('async function exportPPTX(type) {', '// Pied sobre');
  assert.doesNotMatch(p, /'(IBM Plex|Source Serif)/);
});

test('aucun document ne parle de « filtre anti-hallucination »', () => {
  const w = entre('async function exportWord(type){', 'exportWord = enDocument(exportWord);');
  assert.doesNotMatch(w, /children\.push\(para\([^)]*anti-hallucination/);
  assert.doesNotMatch(entre("    s = newSlide('FFFFFF');\n    s.addText('Méthodologie'", '    // ', ), /anti-hallucination/);
});

test('note de risques : Arial, numéros de section sans pastille, probabilité et impact sans pastille pleine', () => {
  assert.match(NOTE, /const SANS = 'Arial', SERIF = 'Arial'/);
  assert.doesNotMatch(NOTE, /h2 \.num\{display:inline-flex[^}]*background/);
  assert.doesNotMatch(NOTE, /class="tag" style="background/);
  const pdf = entre('async function notePdfOctets', 'async function genererNoteRisques');
  assert.doesNotMatch(pdf, /drawRectangle\(\{ x, y: b\.y - 2\.5/);
});

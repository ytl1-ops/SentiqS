// Moteurs Word, PDF et PowerPoint chargés au premier export (23/12/2026,
// YORO : « pas fluide pour les débits faibles ou téléphone/PC à RAM faible »).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const PAGE = fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');
const EXP = fs.readFileSync(path.join(__dirname, '../../web/js/exports-documents.js'), 'utf8');
const HL = require('../../web/js/hors-ligne.js');
const NOMS = ['exportPPTX', 'genererModeEmploiPDF', 'exportPDF', 'exportWord'];

test('la page ne contient plus les moteurs, seulement leurs fonctions d attente', () => {
  for (const n of NOMS) {
    assert.ok(!PAGE.includes('async function ' + n + '(type'), n + ' est encore dans la page');
    assert.ok(PAGE.includes('async function ' + n + '(...args) {'), n + ' : fonction d attente absente');
    assert.ok(EXP.includes('window._' + n + 'Reel = ' + n + ';'), n + ' non exposé par le module');
  }
  assert.ok(!/<script[^>]*src="js\/exports-documents\.js/.test(PAGE), 'le module ne doit pas être chargé à l ouverture');
  assert.match(PAGE, /exportWord = enDocument\(exportWord\);/);
});

test('le fichier autonome hors ligne lit les scripts versionnés et embarque le module d export', () => {
  assert.deepStrictEqual(HL.scriptsLocaux('<script src="js/noyau.js?v=abc123"></script><script src="js/a.js"></script>'), ['js/noyau.js', 'js/a.js']);
  const html = '<html><head><meta charset="utf-8"><script src="js/hors-ligne.js?v=1"></script></head><body><p>x</p>'
    + '<script>/* js/exports-documents.js */</script></body></html>';
  const out = HL.construire(html, { 'js/hors-ligne.js': '/*hl*/', 'js/exports-documents.js': 'window._exportWordReel=1;' }, { le: 0 });
  assert.ok(out.indexOf('data-src="js/exports-documents.js"') > out.indexOf('<p>x</p>'), 'module embarqué en fin de page');
});

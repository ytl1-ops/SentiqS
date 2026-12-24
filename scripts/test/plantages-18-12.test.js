// Plantages signalés par YORO le 18/12/2026 après la mise en ligne de 10:48 :
// la page restait figée 28 à 30 s à chaque arrivée des actus (Chrome propose
// alors de fermer l'onglet). Cause : le repli des doublons des documents
// (dedoublonnerPourDocument) comparait ~1 400 actus deux à deux en
// redécoupant les deux titres à chaque paire, et la vue Rapports le relançait
// deux fois à chaque mise à jour de l'écran.
const test = require('node:test');
const assert = require('node:assert');
const noyau = require('../../web/js/noyau.js');
const { tranche } = require('./_bac');

const PAYS = ['CI', 'NG', 'ML', 'BF', 'SN', 'CD', 'INT'];
const MOTS = ['attaque', 'village', 'armee', 'rebelles', 'election', 'manifestation', 'inondation', 'pluies', 'marche', 'prison', 'evasion', 'police', 'douane', 'frontiere', 'grève', 'enseignants', 'carburant', 'penurie', 'hopital', 'epidemie'];
function actus(n) {
  const out = [];
  let g = 7;
  const alea = () => { g = (g * 48271) % 2147483647; return g; };
  for (let i = 0; i < n; i++) {
    const mots = Array.from({ length: 8 }, () => MOTS[alea() % MOTS.length]);
    out.push({ id: i, title: mots.join(' ') + ' ' + (alea() % 500), cy: PAYS[i % 3 === 0 ? 6 : alea() % 6], level: ['crit', 'high', 'mod'][alea() % 3], pubDate: Date.now() - (alea() % 48) * 3600e3, srcs: ['s' + (alea() % 40)] });
  }
  return out;
}

test('1 400 actus se replient en moins de 3 s (plus de 25 s avant)', () => {
  const arts = actus(1400);
  const d = Date.now();
  const out = noyau.dedoublonnerPourDocument(arts, { titreLu: (a) => a.title.toUpperCase() });
  const ms = Date.now() - d;
  assert.ok(out.length > 0 && out.length <= arts.length);
  assert.ok(ms < 3000, ms + ' ms');
});

test('les calculs par titre gardés en mémoire rendent le même résultat', () => {
  const t = 'Attaque meurtrière contre une caserne : « immeuble de la mort », 25 tués';
  assert.deepStrictEqual(noyau.motsSignificatifs(t), noyau.motsSignificatifs(t));
  assert.strictEqual(noyau.motsSignificatifs(t), noyau.motsSignificatifs(t), 'même objet : pas de recalcul');
  assert.deepStrictEqual([...noyau.nombresDuTitre(t)], [25]);
  assert.strictEqual(noyau.titreNormalise(null), '');
  assert.ok(noyau.articlesSontDoublons({ title: 'Bus crash kills 25 in Fogo' }, { title: '25 tués dans un accident de bus à Fogo' }));
});

test('vue Rapports : le repli est calculé une fois et gardé tant que les actus ne changent pas', () => {
  const corps = tranche('let _dedupExportMemo = null;', 'function getExportData(){');
  assert.match(corps, /_dedupExportMemo\.cle !== cle/);
  const compteurs = tranche('function updateDLCounts(){', '// ════');
  assert.doesNotMatch(compteurs, /getExportData\(\)/, 'pas de calcul dans la mise à jour elle-même');
  const differe = tranche('function compterFluxExportable(){', 'function updateDLCounts(){');
  assert.match(differe, /if \(!moduleAffiche\('rapports'\)\) return;/);
  assert.strictEqual((differe.match(/getExportData\(\)/g) || []).length, 1, 'un seul calcul par mise à jour');
});

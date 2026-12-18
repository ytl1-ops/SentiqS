// Socle ancien contredit par un avis officiel (règle validée par YORO le
// 18/12/2026) : un incident saisi à la main de plus d'un an ne compte plus
// quand un avis officiel récent dit le pays plus calme que son niveau.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const n = require('../../web/js/noyau.js');

const NOW = Date.UTC(2026, 11, 18, 12);
const jours = (j) => new Date(NOW - j * 86400000).toISOString();

test('un avis « aucune restriction » est plus calme qu\'un pays marron ; « grande prudence » ne l\'est pas', () => {
  const lus = n.lectureTemoinsOfficiels({ statuts: [], revu: jours(31), temoins: [{ source: 'Canada', degre: 'prudence', revu: jours(16) }] }, 'marron', NOW);
  const t = n.avisPlusCalme(lus, 'marron');
  assert.ok(t && t.source === 'FCDO' && t.degre === 'aucun');
  assert.strictEqual(n.avisPlusCalme(lus.filter((x) => x.source === 'Canada'), 'marron'), null);
});

test('un avis plus sévère ne retire rien (Érythrée : Canada « non essentiels » sur un pays jaune)', () => {
  const lus = n.lectureTemoinsOfficiels({ statuts: ['avoid_all_travel_to_parts'], revu: jours(38), temoins: [{ source: 'Canada', degre: 'aabe_total', revu: jours(57) }] }, 'jaune', NOW);
  assert.strictEqual(n.avisPlusCalme(lus, 'jaune'), null);
});

test('seuls les incidents datés de plus d\'un an sont écartés', () => {
  const ev = [
    { date: '14/10/2025', weight: 3 },   // 14 mois : écarté
    { date: 'Octobre 2025', weight: 2 }, // au mois près, 14 mois : écarté
    { date: 'Juin 2026', weight: 1 },    // 6 mois : gardé
    { date: '2025-2026', weight: 2 },    // à l'année près : gardé
    { date: '', weight: 2 },             // sans date : gardé
  ];
  const lus = [{ source: 'FCDO', degre: 'aucun', ageJ: 31, compatible: false }];
  const r = n.socleContreditParAvis(ev, lus, 'marron', NOW);
  assert.deepStrictEqual(r.incidents.map((e) => e.weight), [3, 2]);
  // Pas d'avis plus calme : rien n'est écarté.
  assert.strictEqual(n.socleContreditParAvis(ev, [{ source: 'FCDO', degre: 'aucun', ageJ: 31, compatible: true }], 'jaune', NOW), null);
  // Avis trop ancien : lectureTemoinsOfficiels ne le lit pas, rien n'est écarté.
  const vieux = n.lectureTemoinsOfficiels({ statuts: [], revu: jours(200) }, 'marron', NOW);
  assert.strictEqual(n.socleContreditParAvis(ev, vieux, 'marron', NOW), null);
});

test('la page applique la règle dans calcAlertScore et l\'affiche', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'SentiqS_Web.html'), 'utf8');
  assert.match(html, /function calcAlertScore\(cy\) \{\s*const plein = calcAlertScoreBrut\(cy, null\);/);
  assert.match(html, /socleContreditParAvis\(verifies, lectureTemoinsOfficiels\(avis, plein\.key, maintenant\), plein\.key, maintenant\)/);
  assert.match(html, /escHtml\(score\.socleEcarte\.motif\)/);
});

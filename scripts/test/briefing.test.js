// Briefing du Bulletin et des Alertes pays (27/12/2026) et menu de partage
// unique. YORO : « rendus plats et pauvres », « uniformise le mode de partage ».
const test = require('node:test');
const assert = require('node:assert');
const B = require('../../web/js/briefing.js');
const { HTML } = require('./_bac');

const J = 86400000, NOW = Date.parse('2026-12-27T10:00:00Z');
const fait = (i, x) => Object.assign({ id: 'a' + i, cy: 'ML', pays: 'Mali', zone: 'Sahel', ville: 'Gao', niveau: 'crit', theme: 'securite', famille: 'attaque', ts: NOW - i * 1000, date: '27 déc.', titre: 'Fait ' + i, implique: 'Rester vigilant.' }, x);
const donnees = (x) => Object.assign({
  lang: 'fr', type: 'synthese', titre: 'Bulletin quotidien', perimetre: 'Afrique', date: '27 décembre 2026', emetteur: 'SentiqS',
  faits: [fait(1), fait(2), fait(3, { cy: 'CI', pays: "Côte d'Ivoire", niveau: 'high', ville: '', famille: 'categorie' })],
  pays: [{ cy: 'CI', nom: "Côte d'Ivoire", niveau: 'jaune', score: 15.4 }, { cy: 'ML', nom: 'Mali', niveau: 'rouge', score: 85.3 }],
  familles: { attaque: ['attaque armée', 'attaques armées', 'armed attack', 'armed attacks'] },
  themes: [{ cle: 'securite', nom: 'Sécurité', col: '8B1A1A' }],
  agenda: [{ ts: NOW + J, jour: '28 déc.', pays: 'Mali', titre: 'Festival local', region: 'Afrique de l\'Ouest' }, { ts: NOW + 2 * J, jour: '29 déc.', pays: 'Mali', titre: 'Élection présidentielle', region: 'Afrique de l\'Ouest' }],
}, x);

test('briefing : une entrée par pays à la une, chiffres comptés sur les faits', () => {
  const m = B.construire(donnees());
  assert.deepStrictEqual(m.retenir.map((f) => f.pays), ['Mali', "Côte d'Ivoire"]);
  assert.deepStrictEqual(m.kpis.map((k) => k.n), [3, 2, 1, 2, 1]);
  assert.strictEqual(m.fiches[0].accroche, '2 faits, dont 2 critiques : 2 attaques armées.');
  assert.strictEqual(m.top[0].nom, 'Mali');
});

test('briefing : l\'aperçu montre la carte des pays, les fiches et l\'agenda', () => {
  const h = B.html(B.construire(donnees()));
  ['À retenir', 'Tableau de bord', 'Pays à surveiller', 'Agenda sûreté par région', 'Méthode et limites'].forEach((t) => assert.ok(h.includes(t), t));
  assert.strictEqual((B.GRILLE.join(' ').match(/\b[A-Z]{2}\b/g) || []).length, 0 + B.GRILLE.flat().filter((c) => c !== '..').length);
  assert.strictEqual(B.GRILLE.flat().filter((c) => c !== '..').length, 54);
  // Fond blanc (demande du 19/12/2026).
  assert.doesNotMatch(h, /header\{background/);
});

test('briefing en anglais : aucun libellé français', () => {
  const h = B.html(B.construire(donnees({ lang: 'en', faits: [], agenda: [], titre: 'Daily bulletin', date: '27 December 2026', perimetre: 'Africa', pays: [] })));
  assert.doesNotMatch(h.replace(/<style>[\s\S]*<\/style>/, ''), /retenir|Tableau|surveiller|Méthode|Aucun/);
});

test('partage : un seul menu, mêmes destinations pour chaque module', () => {
  for (const nom of ['toggleShareMenu', 'toggleShareMenuAlerte', 'toggleShareMenuRapport', 'toggleShareMenuAgenda', 'toggleShareMenuDocument']) {
    const i = HTML.indexOf('function ' + nom + '(');
    const corps = HTML.slice(i, HTML.indexOf('\n}\n', i));
    assert.match(corps, /ouvrirMenuPartage\(/, nom);
    assert.match(corps, /canauxPartage\(/, nom);
  }
});

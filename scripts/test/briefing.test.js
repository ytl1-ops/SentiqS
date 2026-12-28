// Briefing du Bulletin et des Alertes pays (27/12/2026) et menu de partage
// unique. YORO : « rendus plats et pauvres », « uniformise le mode de partage ».
const test = require('node:test');
const assert = require('node:assert');
const B = require('../../web/js/briefing.js');
const { HTML } = require('./_bac');

const J = 86400000, NOW = Date.parse('2026-12-27T10:00:00Z');
const fait = (i, x) => Object.assign({ id: 'a' + i, cy: 'ML', pays: 'Mali', region: 'Sahel', ville: 'Gao', niveau: 'crit', famille: 'attaque', incident: false, ts: NOW - i * 1000, date: '27 déc.', titre: 'Attaque numéro ' + i + ' près de la localité ' + 'abcdefgh'[i], resume: '', implique: 'Rester vigilant.', media: 'RFI' }, x);
const donnees = (x) => Object.assign({
  lang: 'fr', type: 'synthese', titre: 'Bulletin quotidien', perimetre: 'Afrique', date: '27 décembre 2026', emetteur: 'SentiqS', maintenant: NOW,
  faits: [fait(1, { titre: 'Attaque armée contre un convoi à Gao' }), fait(2, { titre: 'Enlèvement de commerçants près de Mopti', famille: 'enlevement' }),
    fait(3, { cy: 'CI', pays: "Côte d'Ivoire", niveau: 'high', ville: '', famille: 'manifestation', titre: 'Manifestation dispersée à Abidjan' }),
    fait(4, { titre: 'Football : la ligue condamne les supporters' })],
  pays: [{ cy: 'CI', nom: "Côte d'Ivoire", niveau: 'jaune', score: 15.4, facteurs: [] }, { cy: 'ML', nom: 'Mali', niveau: 'rouge', score: 85.3, facteurs: ['Insurrection active'], nbVerifies: 4, exemples: [] }],
  agenda: [{ ts: NOW + J, jour: '28 déc.', cy: 'ML', pays: 'Mali', titre: 'Festival local' }, { ts: NOW + 2 * J, jour: '29 déc.', cy: 'ML', pays: 'Mali', titre: 'Élection présidentielle' }],
}, x);
const textes = (m) => JSON.stringify(m.blocs);

test('briefing : le hors-sujet, les déclarations et les doublons sont écartés', () => {
  assert.ok(B.pertinent(donnees().faits[0]));
  assert.ok(!B.pertinent(donnees().faits[3]));
  assert.ok(!B.pertinent(fait(5, { titre: 'Le gouvernement condamne l’attaque de Gao' })));
  const m = B.construire(donnees({ faits: [fait(1, { titre: 'Boko Haram tue 56 soldats à Kirawa' }), fait(2, { cy: 'NG', pays: 'Nigeria', titre: 'Nigeria : 56 soldats tués par Boko Haram à Kirawa' })] }));
  assert.strictEqual(m.blocs.filter((b) => b.t === 'fait').length, 1);
});

test('briefing : le Bulletin dit les faits et ce qui arrive, sans niveaux ni consignes', () => {
  const m = B.construire(donnees());
  const s = textes(m);
  assert.strictEqual(m.blocs.filter((b) => b.t === 'fait').length, 2); // un par pays à la une
  assert.ok(!m.blocs.some((b) => b.t === 'carte' || b.t === 'pays'));
  assert.ok(s.includes('Élection présidentielle') && !s.includes('Festival local') && !s.includes('Football'));
});

test('briefing : les Alertes pays disent le niveau, pourquoi et quoi faire', () => {
  const m = B.construire(donnees({ type: 'alertes', titre: 'Alertes pays', consignes: { rouge: { expatries: ['Départ'], locaux: ['Télétravail'], installations: ['Fermer'], vehicules: ['Limiter'] } } }));
  assert.ok(m.blocs.some((b) => b.t === 'carte'));
  const fiche = m.blocs.find((b) => b.t === 'pays');
  assert.strictEqual(fiche.nom, 'Mali');
  assert.ok(textes(m).includes('Insurrection active') && textes(m).includes('Télétravail'));
  assert.ok(!m.blocs.some((b) => b.t === 'fait'));
});

test('briefing : aperçu à fond blanc, carte des 54 pays, aucun libellé français en anglais', () => {
  const h = B.html(B.construire(donnees()));
  assert.doesNotMatch(h, /header\{background/);
  assert.strictEqual(B.GRILLE.flat().filter((c) => c !== '..').length, 54);
  for (const type of ['synthese', 'alertes']) {
    const en = B.html(B.construire(donnees({ lang: 'en', type, faits: [], agenda: [], titre: 'Daily bulletin', date: '27 December 2026', perimetre: 'Africa', pays: [] })));
    assert.doesNotMatch(en.replace(/<style>[\s\S]*<\/style>/, ''), /retenir|surveiller|Méthode|Aucun|Consignes/);
  }
});

test('rapport mensuel : une page de synthèse, sans les rumeurs démenties', () => {
  const R = require('../lib/rapport-grsci.js');
  const f = (i, x) => Object.assign({ titre: 'Fait ' + i, niveau: 'high', cat: 'securite', publieMs: NOW - i, ville: 'Man', sources: ['RFI'], liens: [], extraits: [] }, x);
  const y = R.syntheseRapport({ principal: { d: { cy: 'CI', nom: "Côte d'Ivoire", faits: [f(1, { titre: 'Attaque armée à Man' }), f(2, { niveau: 'crit', titre: 'Le ministère dément la rumeur d’une attaque' })] } }, groupe: null });
  assert.strictEqual(y.chiffres[0].n, 2);
  assert.strictEqual(y.retenir.length, 1);
});

test('partage : un seul menu, mêmes destinations pour chaque module', () => {
  for (const nom of ['toggleShareMenu', 'toggleShareMenuAlerte', 'toggleShareMenuRapport', 'toggleShareMenuAgenda', 'toggleShareMenuDocument']) {
    const i = HTML.indexOf('function ' + nom + '(');
    const corps = HTML.slice(i, HTML.indexOf('\n}\n', i));
    assert.match(corps, /ouvrirMenuPartage\(/, nom);
    assert.match(corps, /canauxPartage\(/, nom);
  }
});

// Maquettes du 25/12/2026 : tri du bulletin, événements regroupés, bilans.
const test = require('node:test');
const assert = require('node:assert');
const V = require('../../web/js/v3.js');
const B = require('../lib/bulletin');

const art = (title, o) => Object.assign({ title, cy: 'CD', level: 'crit', pubDate: Date.UTC(2026, 11, 25) }, o);

test('hors sûreté écarté, sauf si le titre dit une atteinte', () => {
  assert.ok(V.horsBulletin('Calculs du rein : quand consulter avant l\'urgence ?'));
  assert.ok(V.horsBulletin('Daloa : 200 enfants de gendarmes bénéficient de l’arbre de Noël'));
  assert.ok(!V.horsBulletin('Arbre de Noël : une attaque fait 3 morts'));
});

test('même aléa au même lieu : un seul événement, sans mêler deux villes', () => {
  const r = V.regrouperEvenements([
    art('Kinshasa : 81 morts et 15 disparus après de fortes pluies'),
    art('RDC: à Kinshasa, des inondations meurtrières font plus d’une centaine de morts'),
    art('Inondations à Uvira : 4 morts'),
    art('Kinshasa : attaque d’un commissariat'),
  ]);
  assert.strictEqual(r.length, 3);
  assert.strictEqual(r[0]._groupe.length, 1);
});

test('pluies à « Kinshassa » et « Kinshasa » : le même événement ; « à retenir » exige une atteinte', () => {
  const r = V.regrouperEvenements([art('RDC: 115 morts, bilan des pluies torrentielles à Kinshassa'), art('Kinshasa : 81 morts et 15 disparus après de fortes pluies')]);
  assert.strictEqual(r.length, 1);
  assert.ok(V.estGrave('Kaduna : 6 personnes enlevées'));
  assert.ok(!V.estGrave('Mali : les militaires auront droit à une indemnité de départ à la retraite'));
});

test('les bilans ne s\'affichent que s\'ils divergent', () => {
  assert.strictEqual(V.bilans(['81 morts à Kinshasa', 'au moins 115 morts']), 'Bilans annoncés : de 81 à 115 morts');
  assert.strictEqual(V.bilans(['81 morts', '81 morts']), '');
});

test('un fait illisible dans la langue n\'entre pas au bulletin', () => {
  const r = V.trierFaits([art('At least 30 civilians killed'), art('Au moins 30 civils tués')], 'CD', {
    titreLu: (a) => a.title, lisible: (a) => !/civilians/.test(a.title), horsSujet: () => false,
  });
  assert.deepStrictEqual(r.map((a) => a.title), ['Au moins 30 civils tués']);
});

test('la carte compte 54 pays, chacun une fois', () => {
  const c = V.GRILLE.flat().filter((x) => x !== '..');
  assert.strictEqual(c.length, 54);
  assert.strictEqual(new Set(c).size, 54);
});

test('le bulletin dit les consignes du niveau, l\'agenda et le partage', () => {
  const html = B.rendre({ cy: 'CI', nom: "Côte d'Ivoire", niveau: 'jaune', libelle: 'JAUNE', sous: 'Modéré', fenetreH: 36, faitsNotables: 0, faits: [], socle: [], facteurs: [], angleMort: {},
    consignes: { expatries: ['Éviter les rassemblements'], locaux: [], installations: ['Contrôles habituels'], vehicules: [] },
    aVenir: [{ date: '2027-01-01', titre: 'Jour de l\'An' }] }, { jour: '2026-12-25', genereMs: Date.now() });
  assert.match(html, /Ce que ça change pour vous/);
  assert.match(html, /<strong>01\/01<\/strong> Jour de l/);
  assert.match(html, /wa\.me\/\?text=/);
});

test('lieu : localité puis ville, sans répétition', () => {
  assert.strictEqual(V.nomLieu({ locality: 'Cocody', city: 'Abidjan' }), 'Cocody, Abidjan');
  assert.strictEqual(V.nomLieu({ locality: 'Bouaké', city: 'Bouaké' }), 'Bouaké');
  assert.strictEqual(V.nomLieu({}), '');
});

test('une fête commune à plusieurs pays tient sur une ligne', () => {
  const r = V.fusionnerVenir([
    { date: '2026-12-31', titre: 'Saint-Sylvestre', cy: 'GN' },
    { date: '2026-12-25', titre: 'Noël', cy: 'CI' },
    { date: '2026-12-25', titre: 'Noël', cy: 'GH' },
  ]);
  assert.deepStrictEqual(r.map((e) => [e.titre, e.cys]), [['Noël', ['CI', 'GH']], ['Saint-Sylvestre', ['GN']]]);
});

test('le bloc suit l’heure', () => {
  assert.deepStrictEqual([5, 9, 14, 20, 23, 2].map((h) => V.periode(h).titre),
    ['Mon début de journée', 'Ma matinée', 'Mon après-midi', 'Ma soirée', 'Ma nuit', 'Ma nuit']);
});

test('autour de moi : tout ce qui touche la sûreté, le plus grave d’abord', () => {
  assert.strictEqual(V.themeProche('Carburant : le prix du gasoil baisse à la pompe'), 'Carburant');
  assert.strictEqual(V.themeProche('Coupures de courant à Cocody ce soir'), 'Électricité et eau');
  assert.strictEqual(V.themeProche('Trafic de drogue : deux suspects arrêtés'), '');
  assert.strictEqual(V.themeProche('L’écrivain remporte le prix Ivoire'), '');
  const r = V.trierImpact([
    art('Grève des transporteurs à Bouaké', { level: 'ok', pubDate: 3 }),
    art('Le prix du carburant reste inchangé', { level: 'ok', pubDate: 2 }),
    art('Cocody : la circulation fermée sur le boulevard', { level: 'ok', pubDate: 1 }),
    art('Un colloque sur la paix', { level: 'ok', pubDate: 4 }),
    art('Attaque à Korhogo : 3 morts', { level: 'crit', pubDate: 0 }),
  ], ['Cocody', 'Abidjan']);
  assert.strictEqual(r[0].theme, 'Critique');
  assert.strictEqual(r[1].a.title.slice(0, 6), 'Cocody');
  assert.strictEqual(r.length, 4);
  // Aucune limite de nombre.
  assert.strictEqual(V.trierImpact(Array.from({ length: 30 }, (_, i) => art('Coupure de courant ' + i, { level: 'mod' })), []).length, 30);
});

test('carburant : la dernière annonce reste jusqu’à la suivante', () => {
  const a = (title, jour, cy) => ({ title, cy: cy || 'CI', url: 'https://exemple.ci/' + jour, pubDate: Date.UTC(2026, 11, jour) });
  let m = V.majCarburant({}, [a('Prix du carburant : le super à 905 F', 1)]);
  m = V.majCarburant(m, [a('Trafic de drogue : saisie', 20), a('Un camion de carburant prend feu', 21)]);
  assert.strictEqual(m.CI.date, '2026-12-01');
  m = V.majCarburant(m, [a('Carburant : le prix du gasoil baisse à la pompe', 31)]);
  assert.strictEqual(m.CI.date, '2026-12-31');
  assert.strictEqual(V.majCarburant(m, [a('Prix du carburant ancien', 2)]).CI.date, '2026-12-31');
});

test('montants : lus dans la monnaie du pays, convertis en FCFA et en dollars', () => {
  const m = V.extraireMontants('En décembre, le Gasoil à 725 F, le Super SP à 905 F', 'CI');
  assert.deepStrictEqual(m.map((x) => [x.produit, x.valeur, x.code]), [['Gasoil', 725, 'XOF'], ['Super', 905, 'XOF']]);
  const n = V.extraireMontants('Petrol price rises to N1,050 per litre', 'NG');
  assert.deepStrictEqual(n.map((x) => [x.valeur, x.code]), [[1050, 'NGN']]);
  assert.deepStrictEqual(V.extraireMontants('Énergie : 322,5 millions de dollars', 'CI').map((x) => [x.valeur, x.code]), [[322500000, 'USD']]);
  assert.deepStrictEqual(V.extraireMontants('Tunisie : le litre à 2,525 dinars', 'TN').map((x) => x.valeur), [2.525]);
  assert.deepStrictEqual(V.extraireMontants('2 morts, 56 blessés en 2026', 'CI'), []);
  assert.deepStrictEqual(V.extraireMontants('Le naira recule : 500 nairas', 'CI'), []);
  const c = V.convertir({ valeur: 1000, code: 'NGN' }, 'NG', { ngn: 2000, xof: 600 });
  assert.deepStrictEqual(c, [['NGN', 1000], ['XOF', 300], ['USD', 0.5]]);
});

// 25/12/2026 : le Flux relisait les titres à chaque comparaison (plus d'une minute sur téléphone).
test('le regroupement lit chaque titre une seule fois', () => {
  let lus = 0;
  V.regrouperEvenements(Array.from({ length: 200 }, (_, i) => art('Inondations à Uvira : ' + i + ' morts')), (a) => { lus++; return a.title; });
  assert.strictEqual(lus, 200);
});

// Capture du 25/12/2026 : le concert de Himra à Ebimpé figurait deux fois sous « Demain et après ».
test('un même rendez-vous annoncé par deux articles n’est listé qu’une fois', () => {
  const rdv = (title, type) => ({ title, type: type || 'concert', cy: 'CI', _ts: Date.UTC(2026, 11, 26) });
  const r = V.dedoublonnerAgenda([
    rdv('Concert d’Ebimpé : Téné Birahima Ouattara reçoit Himra et l’appelle à être un exemple'),
    rdv('Concert de Himra à Ebimpé : Une seule catégorie de billets encore disponible à huit jours'),
    rdv('Côte d’Ivoire-AIP/ Bondoukou : l’artiste Lamté la Merveille annonce un concert live'),
    rdv('Concert de DJ Arafat à Abidjan'),
    rdv('Concert de Josey à Abidjan'),
  ]);
  assert.strictEqual(r.length, 4);
  assert.strictEqual(r[0].title.slice(0, 26), 'Concert de Himra à Ebimpé ');
});

test('titre court : sans la rubrique, coupé après une accroche qui dit l’essentiel', () => {
  assert.strictEqual(V.titreCourt('Concert de Himra à Ebimpé : Une seule catégorie de billets'), 'Concert de Himra à Ebimpé');
  assert.strictEqual(V.titreCourt('Côte d’Ivoire-AIP/ Bondoukou : l’artiste Lamté annonce un concert'), 'Bondoukou : l’artiste Lamté annonce un concert');
  assert.strictEqual(V.titreCourt('Culture : Davido et Niska au Mother Africa Festival'), 'Davido et Niska au Mother Africa Festival');
});

// Rapports audités le 22/12/2026 sur le cache partagé réel (5 016 actus),
// après le message de YORO : « Trop d'erreurs dans les rapports, des
// mauvaises traductions et autres me bloquent dans la mise en ligne de mon
// appli. » Chaque cas est un titre réel imprimé dans un rapport ce matin-là ;
// chaque garde porte le cas voisin qui doit garder son niveau.
const test = require('node:test');
const assert = require('node:assert');
const { HTML, tranche, bac, exposer, noyau } = require('./_bac.js');
const Reperes = require('../../web/js/reperes-surete.js');
const Resume = require('../../web/js/resume-propre.js');

const { classify } = exposer(bac(tranche('const CK_CRIT', '//  FIABILITÉ & ANTI-HALLUCINATION')), 'classify');
const niv = (t, cy) => classify(t, { cy: cy || 'NG', cat: 'securite' }, t).lvl;

test('accident de la route ou effondrement décrit en anglais : ÉLEVÉ, pas CRITIQUE', () => {
  assert.strictEqual(niv('Couple, son killed as truck crushes car on Lagos bridge'), 'high');
  assert.strictEqual(niv('Sudan: 35 miners killed in Kassala shaft collapse', 'SD'), 'high');
  // Gardes : un convoi attaqué, des hommes armés qui tuent restent CRITIQUES.
  assert.strictEqual(niv('Gunmen attack bus on Abuja-Kaduna road, kill five passengers'), 'crit');
});

test('une déclaration sur des violences n’est pas une violence', () => {
  assert.strictEqual(niv('‘All this is nonsense’: Roelf Meyer slams Trump’s white genocide claims, links them to apartheid', 'ZA'), 'mod');
  assert.strictEqual(niv('MRA warns of attacks on female journalists, calls for urgent action'), 'mod');
  // Garde : une condamnation qui nomme des victimes garde le niveau du fait.
  assert.strictEqual(niv('Tinubu condemns attack that killed 10 soldiers in Borno'), 'crit');
});

test('un drame familial est une violence localisée : ÉLEVÉ au plus, repère « violence criminelle »', () => {
  assert.strictEqual(niv('Limpopo massacre: Man kills girlfriend, sister and two kids, then himself', 'ZA'), 'high');
  assert.strictEqual(Reperes.enjeuxSurete({ titre: 'Limpopo massacre: Man kills girlfriend, sister and two kids, then himself', cat: 'securite' }).cle, 'homicide');
  // Gardes : des bandits ou des hommes armés qui tuent une famille restent une attaque.
  assert.strictEqual(niv('Bandits kill farmer, his wife and children in Zamfara'), 'crit');
  assert.strictEqual(Reperes.enjeuxSurete({ titre: 'Bandits kill 12 including children in Katsina', cat: 'securite' }).cle, 'attaque');
  assert.strictEqual(Reperes.enjeuxSurete({ titre: 'Gunmen kill farmer and his wife in Zamfara', cat: 'securite' }).cle, 'attaque');
});

test('sommet et passation ne sont pas des incidents ; « siège institutionnel » est une figure', () => {
  assert.notStrictEqual(niv('Présidence AES : le Général d’armée Abdourahamane Tiani prendra le témoin au sommet de Ouagadougou', 'BF'), 'high');
  assert.notStrictEqual(niv('Nigeria’s democracy under institutional siege'), 'high');
  // Garde : une attaque pendant un sommet reste une attaque.
  assert.strictEqual(niv('Attaque contre le convoi d’un ministre en marge du sommet de Niamey : deux morts', 'NE'), 'crit');
});

test('le résumé ne garde ni « lire la suite » ni la mention de fin traduite', () => {
  const a = 'Le Nigeria approche d’une autre élection générale avec un déficit de confiance lire la suite La démocratie nigériane sous …';
  assert.strictEqual(Resume.sansMentionsDeFlux(a), 'Le Nigeria approche d’une autre élection générale avec un déficit de confiance …');
  const b = 'Au moins 1 500 producteurs agricoles bénéficieront d’intrants... Le contenu CAPO DELGADO: 1500 agriculteurs reçoivent...';
  assert.strictEqual(Resume.sansMentionsDeFlux(b), 'Au moins 1 500 producteurs agricoles bénéficieront d’intrants …');
  // Garde : « la suite » dans une phrase ordinaire reste.
  assert.strictEqual(Resume.sansMentionsDeFlux('La suite des travaux est prévue en janvier.'), 'La suite des travaux est prévue en janvier.');
});

test('un document ne garde que les faits modérés à critiques qui concernent l’Afrique', () => {
  const ctx = bac('var _docEnCours = 1; var LANG = "fr"; const PAYS_INFO = { ML: { name: "Mali", capital: "Bamako" }, CI: { name: "Côte d\'Ivoire", capital: "Yamoussoukro" } }; const PAYS_EN = { ML: "Mali", CI: "Ivory Coast" };\n'
    + tranche('let _docTableur = 0;', '// ════'));
  exposer(ctx, 'filtrerPorteeDocument', 'notePorteeDocument', 'concerneAfrique');
  const arts = [
    { cy: 'ML', level: 'crit', title: 'Attaque à Djibo' },
    { cy: 'ML', level: 'ok', title: 'Le Mali signe un accord minier' },
    { cy: 'INT', level: 'crit', title: 'Ukraine Stages New Attack On Russia’s Crimea Bridge' },
    { cy: 'INT', level: 'crit', title: 'La junte malienne interdit les ONG critiques des autorités' },
    { cy: 'INT', level: 'high', title: 'Sahel : l’Union européenne relance sa stratégie sécuritaire' },
  ];
  const garde = ctx.filtrerPorteeDocument(arts).map((a) => a.title);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(garde)), ['Attaque à Djibo', 'La junte malienne interdit les ONG critiques des autorités', 'Sahel : l’Union européenne relance sa stratégie sécuritaire']);
  assert.match(ctx.notePorteeDocument(), /1 actu\(s\) de niveau normal et 1 actu\(s\) internationale\(s\) sans lien avec l'Afrique/);
});

test('le tableau Excel ou CSV du Flux garde toutes les actus', () => {
  assert.match(HTML, /exportExcel = async function \(\) \{ _docTableur\+\+;/);
  assert.match(HTML, /if \(!\(_docEnCours > 0\) \|\| _docTableur > 0\) return arts;/);
});

test('Rapport complet retiré, Flux en tableau seulement (choix de YORO, 22/12/2026)', () => {
  assert.ok(!/toggleShareMenuRapport\(event,'rapport_complet'\)/.test(HTML));
  assert.ok(!/apercuRapport\('flux'\)/.test(HTML));
  assert.ok(!/exportWord\(&#39;flux&#39;\)|exportPDF\(&#39;flux&#39;\)/.test(HTML));
  const ctx = exposer(bac('var LANG="fr";\n' + tranche('const RAPPORT_TYPES = {', 'const RAPPORT_TITRES = {')), 'RAPPORT_TYPES');
  assert.ok(!('rapport_complet' in ctx.RAPPORT_TYPES));
  assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.RAPPORT_TYPES.flux.formats)), ['texte', 'excel', 'csv']);
});

test('l’analyse sûreté passe-partout n’est plus imprimée', () => {
  const i = HTML.indexOf('function analyseSureteActu(a) {');
  assert.ok(HTML.slice(i, i + 2500).includes("if (rep.cle === 'categorie') { implique = ''; surveiller = ''; }"));
});

test('« kill » au présent est un mot de gravité, sauf pour un projet de loi', () => {
  assert.strictEqual(niv('Bandits kill five in Zamfara'), 'crit');
  assert.notStrictEqual(niv('Senate moves to kill controversial bill'), 'crit');
});

test('l’Agenda exporté suit les statuts de l’écran et ne garde que ce qui vient', () => {
  const i = HTML.indexOf('function getExportAgenda() {');
  const src = HTML.slice(i, HTML.indexOf('\n}\n', i));
  assert.match(src, /agendaAJour\(\[\.\.\.AGENDA, \.\.\.detectesExp\]\)/);
  assert.match(src, /e\.status !== 'acheve'/);
});

test('le lieu d’un fait déjà versé est relu avec la règle courante (note, Présentation 1, cumul)', () => {
  const i = HTML.indexOf('async function p1CumulPeriode(Per, debut, fin) {');
  assert.match(HTML.slice(i, i + 1500), /detectGeo\(cy, \(f\.titre \|\| ''\) \+ ' ' \+ \(f\.resume \|\| ''\), f\.titre \|\| ''\)/);
  assert.match(HTML, /ville: \(\(\) => \{ try \{ const g = detectGeo\(cy, f\.titre \+ ' ' \+ \(f\.resume \|\| ''\), f\.titre\);/);
  const job = require('fs').readFileSync(require('path').join(__dirname, '..', 'collecte-planifiee.js'), 'utf8');
  assert.match(job, /lieu\(x\) de survenance relu\(s\)/);
});

test('une mesure de sécurité routière n’est pas du « climat politique »', () => {
  assert.strictEqual(Reperes.enjeuxSurete({ titre: 'Fêtes de fin d’année : Le ministre menace les conducteurs indisciplinés de sanctions fermes', cat: 'politique' }).cle, 'accident');
  // Garde : une décision du ministre sur les élections reste politique.
  assert.strictEqual(Reperes.enjeuxSurete({ titre: 'Le ministre annonce le calendrier des élections municipales', cat: 'politique' }).cle, 'politique');
});

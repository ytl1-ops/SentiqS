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
  assert.match(ctx.notePorteeDocument(), /1 actu de niveau normal et 1 actu internationale sans lien avec l'Afrique/);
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
  assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.RAPPORT_TYPES.flux.formats)), ['excel']);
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

test('le nom du Conseil de sécurité de l’ONU ne fait pas un fait de sûreté', () => {
  // Repris sous 18 pays dans le Rapport complet du 22/12/2026, MODÉRÉ et même ÉLEVÉ en anglais.
  assert.strictEqual(niv('ONU : le Conseil de sécurité recommande Catherine Pollard pour un intérim de deux mois', 'SN'), 'ok');
  assert.strictEqual(niv('UN security council recommends Catherine Pollard for caretaker secretary-general following a deadlock', 'KE'), 'ok');
  // Gardes : ce que le Conseil condamne garde ses mots ; le conseil national de sécurité d'un pays reste un signal.
  assert.strictEqual(niv('UN Security Council condemns attack that killed 20 soldiers in Mali', 'ML'), 'crit');
  assert.strictEqual(niv('Conseil de sécurité : le Tchad met en garde le Soudan et invoque son droit à la légitime défense', 'TD'), 'mod');
  assert.strictEqual(niv('Le Conseil national de sécurité se réunit après l’attaque de Djibo', 'BF'), 'crit');
});

test('un compte rendu au passé avec un jour nommé n’est pas un rendez-vous à venir', () => {
  const C = require('../../web/js/calendrier-foules.js');
  const lundi = Date.UTC(2026, 11, 21, 12); // lundi 21/12/2026
  // Imprimés « PLANIFIÉ » au samedi ou au dimanche suivants dans l'Agenda exporté du 22/12/2026.
  assert.strictEqual(C.annonceAgenda('Vance calls out hecklers as he’s booed at conservative conference', 'US Vice-President JD Vance was booed and heckled repeatedly during remarks he made at a conservative conference in Arizona on Saturday.', lundi, 'gouvernemental'), null);
  assert.strictEqual(C.annonceAgenda('Tigresses show their claws in derby triumph', 'Tigresses delivered a ruthless display of attacking brilliance to crush city rivals Thunder Queens 52-39 in a Blantyre derby on Sunday.', lundi, 'sportif'), null);
  assert.strictEqual(C.annonceAgenda('Tindouf : les milices du Polisario dispersent par la force une manifestation', 'Ce week-end, des éléments du Front Polisario ont dispersé par la force un rassemblement d’habitants des camps de Tindouf devant un point de passage.', lundi, 'manifestation'), null);
  // Gardes : une annonce garde son jour.
  const d = C.annonceAgenda('Concert de Meiway ce samedi au Palais de la culture', 'Le chanteur se produira ce samedi à Abidjan.', lundi, 'concert');
  assert.ok(d && new Date(d.debutMs).getUTCDate() === 26);
  const m = C.annonceAgenda('Lagos: residents to protest on Saturday over power cuts', 'Residents will gather on Saturday at the council secretariat.', lundi, 'manifestation');
  assert.ok(m && new Date(m.debutMs).getUTCDate() === 26);
});

test('la mention de pied coupée après « … » sort de la description', () => {
  assert.strictEqual(Resume.sansMentionsDeFlux('Le spectacle pourrait être annulé... The post Boss LAJ’s January 6 Concert in Limbo...'), 'Le spectacle pourrait être annulé …');
  assert.ok(/descAgendaDoc\(e\)/.test(HTML) && !/L\(e\.desc, true\)/.test(HTML));
});

test('« tués dans un accident » en anglais : ÉLEVÉ ; « sœur » imprimée en PDF ; mention traduite retirée', () => {
  assert.strictEqual(niv('Limpopo Premier mourns 14 people killed in crash', 'ZA'), 'high');
  assert.strictEqual(niv('Gunmen kill 5 in attack, 3 others killed in crash while fleeing'), 'crit');
  assert.strictEqual(niv('Market crash kills investor confidence'), 'ok');
  const { _pdfSafe } = exposer(bac('const trRapport = t => t;\n' + tranche('function _pdfSafe(text)', '// Numéros de section')), '_pdfSafe');
  assert.strictEqual(_pdfSafe('sa sœur, une œuvre, 12 €'), 'sa sœur, une œuvre, 12 €');
  assert.strictEqual(Resume.sansMentionsDeFlux('Des civils ont été tués. Le gouvernement condamne la frappe de drones est apparu en premier sur Radio Tamazuj.'), 'Des civils ont été tués.');
  assert.strictEqual(Resume.sansMentionsDeFlux('La famine menace trois comtés, avec The post IP met en garde contre la famine est apparu en …'), 'La famine menace trois comtés, avec …');
});

test('un titre resté en anglais dont seul le résumé a été traduit ne s’imprime pas en français', () => {
  const src = 'var LANG = "fr"; var _trTexteAffichable = t => t; var langueSure = () => null;\n'
    + tranche('const MOTS_OUTILS_LANGUE', 'function actuLisible');
  const { titreCourtEtranger } = exposer(bac(src), 'titreCourtEtranger');
  const tr = { fr: { s: 'Le motif de la fusillade est inconnu à ce stade.' } };
  assert.strictEqual(titreCourtEtranger({ title: 'Police probe deadly mall shooting', analysis: 'The motive is unknown.', tr }), true);
  // Gardes : un titre français, ou traduit, reste affiché.
  assert.strictEqual(titreCourtEtranger({ title: 'Abidjan : fusillade dans un centre commercial', analysis: 'x', tr }), false);
  assert.strictEqual(titreCourtEtranger({ title: 'Police probe deadly mall shooting', analysis: 'x', tr: { fr: { t: 'La police enquête', s: 'x' } } }), false);
  assert.strictEqual(titreCourtEtranger({ title: 'Kinshasa : accalmie à Sange', analysis: 'x', tr }), false);
});

test('analyse : libération d’otages, opération des forces et violence politique ont leur propre enjeu, sans toucher au niveau', () => {
  const fam = (t) => Reperes.enjeuxSurete({ titre: t, cat: 'securite' }).cle;
  assert.strictEqual(fam('Six otages chinois enlevés au Mali ont été remis aux autorités algériennes'), 'liberation');
  assert.strictEqual(fam('Police, military kill suspected bandits in Zamfara battle'), 'operation');
  assert.strictEqual(fam('2027: Thugs attack Peter Obi supporters in Lagos'), 'violence_politique');
  // Gardes : un appel à libérer n'est pas une libération ; des bandits qui tuent des soldats restent une attaque.
  assert.strictEqual(fam('Ndume begs FG to rescue abducted Borno schoolboys before Christmas'), 'enlevement');
  assert.strictEqual(fam('Bandits kill five soldiers in ambush'), 'attaque');
  // Le niveau d'alerte du pays se lit sur les familles d'avant.
  assert.strictEqual(Reperes.compteDansNiveau({ titre: 'Police, military kill suspected bandits in Zamfara battle', cat: 'securite' }), true);
  assert.strictEqual(Reperes.enjeuxSurete({ titre: 'Police, military kill suspected bandits in Zamfara battle', cat: 'securite' }, { sansFamillesDu22: true }).cle, 'attaque');
});

test('document : enjeu dit une fois par pays, ville estimée non imprimée', () => {
  assert.ok(/_docImplVues\.get\(k\)/.test(HTML) && /Même enjeu que plus haut pour ce pays\./.test(HTML));
  assert.ok(/const ville = villeNom && !geo\.estime \? villeNom : '';/.test(HTML));
});

test('la Synthèse est rédigée par thème et ne répète plus les fiches des Alertes', () => {
  assert.ok(/function syntheseRedigee\(arts\)/.test(HTML));
  const n = (HTML.match(/syntheseRedigee\(arts\)/g) || []).length;
  assert.ok(n >= 4, 'PDF, Word et aperçu passent par syntheseRedigee (' + n + ')');
  // Alertes pays retiré (22/12/2026) : le renvoi pointe vers la Note de risques.
  assert.ok(/Pour le détail d\\'un pays, composez sa Note de risques\./.test(HTML));
  assert.ok(!/dans le rapport Alertes pays\./.test(HTML));
});

test('traduction : une traduction française de l’ancien moteur reste affichée et repart après ce qui manque', async () => {
  const { traduireActus } = require('../lib/traduction-actus.js');
  const arts = [
    { id: 'a', level: 'crit', title: 'Germany warns of power vacuum after Guterres leaves UN', tr: { fr: { t: 'L\'Allemagne met en garde contre le vide énergétique' } } },
    { id: 'b', level: 'high', title: 'Bandits kill four in Zamfara village raid' },
    { id: 'c', level: 'mod', title: 'Police arrest suspects after Kano market fire', tr: { fr: { t: 'La police arrête des suspects après l\'incendie du marché de Kano', mt: 'tcbig1' } } },
  ];
  const langues = new Map(arts.map((a) => [a.title, 'en']));
  const vus = [];
  // Sans chiffre : un chiffre absent de l'original rend la traduction infidèle (22/12/2026).
  const fr = (l) => 'Version française de la ligne ' + String(l.length).replace(/\d/g, (d) => 'abcdefghij'[d]);
  const local = async (lignes, source, cible) => { vus.push(...lignes.map((l) => cible + ':' + l)); return lignes.map((l) => cible === 'fr' ? fr(l) : 'EN ' + l); };
  const st = await traduireActus(arts, { langues, pauseMs: 0, fetchFn: async () => { throw new Error('hors ligne'); }, traducteurLocal: local, moteurFr: 'tcbig1' });
  assert.strictEqual(arts[0].tr.fr.t, fr(arts[0].title));
  assert.strictEqual(arts[0].tr.fr.mt, 'tcbig1');
  assert.strictEqual(arts[1].tr.fr.mt, 'tcbig1');
  // Déjà faite par le moteur courant : reprise telle quelle, jamais renvoyée.
  assert.ok(!vus.includes('fr:' + arts[2].title));
  assert.strictEqual(st.rafraichis, 1);
  // Ce qui manquait passe avant les retraductions.
  assert.ok(vus.indexOf('fr:' + arts[1].title) < vus.indexOf('fr:' + arts[0].title));
});

test('« panic attack » n’est pas une attaque', () => {
  assert.strictEqual(niv('Having a hacking panic attack? Pause and follow these top tips to protect your money', 'ZA'), 'ok');
  assert.strictEqual(niv('Gunmen attack police station in Zamfara, kill two officers'), 'crit');
});

test('les familles du 22/12 ont leur « À surveiller » en français et en anglais', () => {
  ['liberation', 'operation', 'violence_politique'].forEach((c) => {
    assert.ok(Reperes.SURVEILLER[c] && Reperes.SURVEILLER_EN[c] && Reperes.IMPLICATIONS_EN[c], c);
  });
});

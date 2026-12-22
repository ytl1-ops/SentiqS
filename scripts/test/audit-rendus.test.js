// Audit des rendus des rapports, 22/12/2026. YORO : « Audit les rendus des
// rapports, nombre de page, design pro, traduction... ». Chaque garde vient
// d'un défaut vu dans les documents générés ce jour-là sur le cache réel.
const test = require('node:test');
const assert = require('node:assert');
const { HTML, tranche, bac, exposer } = require('./_bac.js');

const { classify } = exposer(bac(tranche('const CK_CRIT', '//  FIABILITÉ & ANTI-HALLUCINATION')), 'classify');
const niv = (t, cy) => classify(t, { cy: cy || 'EG', cat: 'securite' }, t).lvl;

test('le décès naturel d’une personnalité n’est pas un fait critique', () => {
  assert.strictEqual(niv('Icône de la pop égyptienne, «El-King» Mohamed Mounir est mort à l\'âge de 72 ans'), 'mod');
  assert.notStrictEqual(niv('Veteran Nollywood actor dies aged 81', 'NG'), 'crit');
  // Gardes : une mort violente garde son niveau.
  assert.strictEqual(niv('Gunmen kill traditional ruler, 72, in Kogi attack', 'NG'), 'crit');
  assert.notStrictEqual(niv('Un chef coutumier tué par des hommes armés à 72 ans', 'BF'), 'mod');
});

test('aucune section « Corrélations entre pays » dans un document', () => {
  assert.match(HTML, /const RAPPORT_CORRELATIONS = false;/);
  const libres = HTML.split('\n').filter(l => /typeof _corrBuildSignaux === 'function'/.test(l) && !/RAPPORT_CORRELATIONS &&/.test(l));
  assert.deepStrictEqual(libres, []);
});

const outils = exposer(bac('let LANG = "fr";\n' + tranche('// Score composite écrit à la française', 'function lvlFr(l){')), 'fmtScore100');
test('le score composite s’écrit avec une virgule en français', () => {
  assert.strictEqual(outils.fmtScore100(88.5), '88,5');
  assert.strictEqual(outils.fmtScore100(63), '63');
});

const ag = exposer(bac(tranche('const AGENDA_TYPES_HORS_SURETE', 'function getExportAgenda() {')), 'agendaUtileSurete');
test('l’Agenda sûreté exporté écarte les loisirs détectés sans enjeu, garde le reste', () => {
  assert.strictEqual(ag.agendaUtileSurete({ _detecteAuto: true, type: 'sportif', impact: 'faible' }), false);
  assert.strictEqual(ag.agendaUtileSurete({ _detecteAuto: true, type: 'ceremonie', impact: 'faible' }), false);
  assert.strictEqual(ag.agendaUtileSurete({ _detecteAuto: true, type: 'concert', impact: 'moyen' }), true);
  assert.strictEqual(ag.agendaUtileSurete({ _detecteAuto: true, type: 'election', impact: 'faible' }), true);
  assert.strictEqual(ag.agendaUtileSurete({ type: 'festival', impact: 'faible' }), true); // saisi à la main
});

const mois = exposer(bac('let LANG = "fr";\n' + tranche('// Mois écrit dans un document ou un message', 'function _agendaTs(e)')), 'moisAgendaAff');
test('le mois de l’Agenda s’écrit en français dans un document', () => {
  assert.strictEqual(mois.moisAgendaAff('Dec'), 'déc.');
  assert.strictEqual(mois.moisAgendaAff('Fev'), 'févr.');
  assert.strictEqual(mois.moisAgendaAff('Aou'), 'août');
});

test('le PowerPoint d’un rapport prend les mêmes faits que son PDF', () => {
  assert.match(HTML, /const memeFenetre = type !== 'rapport_complet' && type !== 'flux';/);
  assert.match(HTML, /const redigeePptx = type==='synthese' \? syntheseRedigee\(arts\) : \[\];/);
});

test('rétrospective, démenti, avis au public et arrestation ne sont pas des faits critiques', () => {
  assert.strictEqual(niv('Eastern DR Congo: Thirty Years of Ignored Persecution Against Congolese Tutsi. Massacres and drone strikes killed many.', 'CD'), 'mod');
  assert.strictEqual(niv('Le Burundi rejette les affirmations des rebelles concernant les attaques de drones dans l\'est de la RDC', 'BI'), 'mod');
  assert.strictEqual(niv('CSA alerts public to ongoing Microsoft server attacks', 'GH'), 'mod');
  assert.strictEqual(niv('Hawks nab three suspects after KuGompo City man kidnapped for ransom', 'ZA'), 'high');
  // Gardes : l'attaque elle-même, et l'enlèvement, restent critiques.
  assert.strictEqual(niv('FRN says it shot down drone from Burundi amid renewed fighting', 'BI'), 'crit');
  assert.strictEqual(niv('Gunmen kidnap 12 worshippers in Kaduna church attack', 'NG'), 'crit');
});

const pays = exposer(bac(tranche('const PAYS_DETECT', 'function classify')), '_detecterPaysCoeur');
test('Heiban et les monts Nuba sont au Soudan, même publiés au Soudan du Sud', () => {
  assert.strictEqual(pays._detecterPaysCoeur('Nuba Mountains Observatory reports 605 suspected malnutrition-related deaths in Heiban', '', 'SS').cy, 'SD');
  assert.strictEqual(pays._detecterPaysCoeur('Juba: South Sudan bans airport receptions', '', 'SS').cy, 'SS');
});

test('la vie interne de l’ONU n’est pas un fait du pays dans la Présentation 1', () => {
  const F = require('../lib/faits-grsci.js');
  assert.strictEqual(F.estVieInterneOnu({ titre: 'ONU : Catherine Pollard désignée SG intérimaire après 11 scrutins sans vainqueur' }, 'Côte d\'Ivoire'), true);
  assert.strictEqual(F.estVieInterneOnu({ titre: 'UN Security Council Extends MONUSCO’s Mandate to December 2027' }, 'RD Congo'), false);
  assert.strictEqual(F.estVieInterneOnu({ titre: 'UN Secretary-General António Guterres warns: ‘19m face famine in Sudan’' }, 'Soudan'), false);
});

test('un correctif de logiciel et la visite d’un mémorial ne sont pas des faits critiques', () => {
  assert.strictEqual(niv('Apple corrige une faille critique sur iPhone, potentiellement exploitée dans des attaques', 'SN'), 'mod');
  assert.strictEqual(niv('Sri Lankan Foreign Minister Visits Kigali Genocide Memorial', 'RW'), 'mod');
  assert.strictEqual(niv('Apple fixes iPhone flaw it says may have been exploited in targeted attacks', 'GH'), 'mod');
  // Garde : une attaque réelle reste critique.
  assert.strictEqual(niv('Des hommes armés attaquent un marché et tuent 12 civils à Kidal', 'ML'), 'crit');
});

test('un reportage « vie et mort » n’est pas un fait critique, une victime entre la vie et la mort l’est', () => {
  assert.strictEqual(niv('RDC : à Mbuji-Mayi, vie et mort des diamantaires', 'CD'), 'mod');
  assert.strictEqual(niv('Un homme entre la vie et la mort après une attaque à la machette à Bouaké', 'CI'), 'crit');
});

test('un fait déjà enregistré en critique est relu avec la règle des non-événements', () => {
  const { niveauRejoue } = exposer(bac(tranche('const CK_CRIT', '//  FIABILITÉ & ANTI-HALLUCINATION')), 'niveauRejoue');
  assert.strictEqual(niveauRejoue('RDC : à Mbuji-Mayi, vie et mort des diamantaires', '', 'crit', 'CD', 'securite'), 'mod');
  assert.strictEqual(niveauRejoue('Des hommes armés tuent 24 personnes à Zamfara', '', 'crit', 'NG', 'securite'), 'crit');
});

test('le rejeu du cumul mensuel ne remonte jamais un fait', () => {
  const { reclasserCumul } = require('../reclasser-cumul.js');
  const cumul = { mois: '2026-12', pays: { NG: [{ id: 'a', titre: 'Kano police rescue abducted 7-year-old boy, arrest suspect', resume: '', niveau: 'mod', cat: 'securite' }] } };
  reclasserCumul(cumul);
  assert.strictEqual(cumul.pays.NG[0].niveau, 'mod');
});

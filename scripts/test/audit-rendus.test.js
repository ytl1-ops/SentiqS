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

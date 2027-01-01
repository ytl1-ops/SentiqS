// Rapports et partage (18/12/2026, demande de YORO) : actus en double dans
// les rapports, aucune analyse après les actus, rapports sans message texte,
// agenda sans partage. Ces tests fixent les corrections.
const test = require('node:test');
const assert = require('node:assert');
const { HTML, noyau, tranche, bac, exposer } = require('./_bac');

const H = 3600 * 1000;
const T0 = Date.parse('2026-12-18T08:00:00Z');
const art = (id, extra) => Object.assign({ id, cy: 'SN', level: 'mod', score: 50, pubDate: T0, primary: 'p' + id, srcs: ['p' + id] }, extra);

test('un même fait cité entre guillemets n’apparaît qu’une fois', () => {
  const arts = [
    art(1, { title: 'Grand-Yoff : l’« immeuble de la mort » évacué par les pompiers', level: 'mod' }),
    art(2, { title: 'Effondrement à Dakar : « immeuble de la mort », le bilan s’alourdit', level: 'high', pubDate: T0 + 2 * H }),
    art(3, { title: 'Le maire réagit après le drame de l’« immeuble de la mort »', level: 'mod', pubDate: T0 + 5 * H }),
    art(4, { title: 'Football : le Sénégal bat le Mali en amical', level: 'ok' }),
  ];
  const out = noyau.dedoublonnerPourDocument(arts, { titreLu: (a) => a.title });
  assert.deepStrictEqual(out.map((a) => a.id).sort(), [2, 4]);
  const garde = out.find((a) => a.id === 2);
  assert.strictEqual(garde._versionsRepliees, 2);
  assert.deepStrictEqual(garde._idsRepliees.sort(), [1, 3]);
  assert.strictEqual(new Set(garde.srcs).size, 3);
  assert.strictEqual(arts[1].srcs.length, 1, 'l’article d’origine n’est pas modifié');
});

test('un titre identique venu de deux pays est replié, deux faits distincts restent', () => {
  const arts = [
    art(5, { cy: 'GH', title: 'Trump signs order on Epstein files release today', level: 'mod' }),
    art(6, { cy: 'UG', title: 'Trump signs order on Epstein files release today', level: 'mod' }),
    art(7, { cy: 'SN', title: 'Inondations à Kaolack : 300 familles sinistrées' }),
    art(8, { cy: 'SN', title: 'Grève des enseignants prolongée jusqu’à lundi' }),
  ];
  const out = noyau.dedoublonnerPourDocument(arts, { titreLu: (a) => a.title });
  assert.strictEqual(out.length, 3);
  assert.ok(out.some((a) => a.id === 7) && out.some((a) => a.id === 8));
});

test('deux faits du même pays éloignés de plus de 72 h ne sont pas fusionnés', () => {
  const arts = [
    art(9, { title: 'Attaque contre un poste de police à Kidal, deux morts' }),
    art(10, { title: 'Attaque contre un poste de police à Kidal, deux morts', pubDate: T0 + 100 * H, cy: 'ML' }),
  ];
  arts[0].cy = 'ML';
  // Titre identique : toujours fusionné (étape 1, tous pays).
  assert.strictEqual(noyau.dedoublonnerPourDocument(arts, { titreLu: (a) => a.title }).length, 1);
  const proches = [
    art(11, { cy: 'ML', title: 'Kidal : attaque contre un poste de police, deux morts' }),
    art(12, { cy: 'ML', title: 'Deux morts dans une attaque contre la police de Kidal', pubDate: T0 + 100 * H }),
  ];
  assert.strictEqual(noyau.dedoublonnerPourDocument(proches, { titreLu: (a) => a.title }).length, 2);
});

test('expressionsCitees ignore les citations d’un seul mot', () => {
  assert.strictEqual([...noyau.expressionsCitees('Il dit « non » au projet')].length, 0);
  assert.strictEqual([...noyau.expressionsCitees('Le « grand dialogue national » s’ouvre')].length, 1);
});

test('le rapport complet ne répète pas en agenda une actu déjà montrée', () => {
  const ctx = exposer(bac(tranche('function agendaSansDoublonFlux(agenda, arts) {', 'function getExportAgenda() {')), 'agendaSansDoublonFlux');
  const arts = [{ id: 'a1' }, { id: 'a2', _idsRepliees: ['a3'] }];
  const agenda = [
    { id: 'a1', _detecteAuto: true, title: 'détecté et déjà au flux' },
    { id: 'a3', _detecteAuto: true, title: 'version repliée' },
    { id: 'a9', _detecteAuto: true, title: 'détecté hors flux' },
    { title: 'Élection présidentielle (agenda tenu à la main)' },
  ];
  assert.deepStrictEqual(ctx.agendaSansDoublonFlux(agenda, arts).map((e) => e.title), ['détecté hors flux', 'Élection présidentielle (agenda tenu à la main)']);
});

test('chaque rapport partageable propose un message texte, sauf la matrice des sources', () => {
  const ctx = exposer(bac('var LANG="fr";\n' + tranche('const RAPPORT_TYPES = {', 'const RAPPORT_TITRES = {')), 'RAPPORT_TYPES', 'RAPPORT_FORMAT_LABELS');
  for (const [type, cfg] of Object.entries(ctx.RAPPORT_TYPES)) {
    // Tableaux seuls depuis l'allègement du 22/12/2026 : Flux, Agenda, sources.
    // 01/01/2027 : l'Agenda a aussi un message, avec « Agir · 7 prochains jours ».
    if (['sources', 'flux'].includes(type)) assert.deepStrictEqual([...cfg.formats], ['excel']);
    else assert.strictEqual(cfg.formats[0], 'texte', type);
  }
  assert.strictEqual(ctx.RAPPORT_FORMAT_LABELS.texte, 'Message');
  assert.match(HTML, /if \(format === 'texte'\) \{ await _envoyerRapportTexte\(type, canal\); return; \}/);
});

test('le message texte d’un rapport est construit sans attente', () => {
  const src = tranche('function texteRapportPartage(type) {', '// _envoyerRapportTexte');
  assert.ok(!/\bawait\b/.test(src), 'le message doit rester synchrone (geste utilisateur)');
  assert.match(src, /analyseSureteActu|_ligneActuRapportTexte/);
});

test('l’analyse sûreté suit l’actu partout où elle est rendue', () => {
  // Faits critiques et élevés seulement depuis le 22/12/2026.
  assert.match(HTML, /analyse: \(typeof analyseSureteActu === 'function' && \(a\.level === 'crit' \|\| a\.level === 'high'\)\) \? analyseSureteActu\(a\)/, 'détail du rapport');
  assert.match(HTML, /_apAnalyseActu\(d\.analyse\)/, 'aperçu');
  assert.match(tranche('function construireContenuPartage(a, format) {', '// whatsappMessageActu'), /an\.texte/, 'message partagé');
});

test('chaque événement de l’agenda a un bouton Partager', () => {
  const src = tranche('function ligneAgendaHtml(e, i, SL, IC, TYP) {', '// ── Vue Calendrier');
  assert.match(src, /partagerEvenementAgenda/);
  assert.match(src, /toggleShareMenu\(event/);
});

test('des frappes aériennes contre al-Shabab sont une menace armée, pas un fait divers', () => {
  const R = require('../../web/js/reperes-surete.js');
  const E = (R && R.enjeuxSurete) || global.SentiqReperes.enjeuxSurete;
  assert.strictEqual(E({ titre: 'Six militants al-Shabab tués dans des frappes aériennes en Somalie' }).cle, 'attaque');
  assert.strictEqual(E({ titre: 'Condoléances aux soldats de la paix tués dans le Golan' }).cle, 'attaque');
  assert.strictEqual(E({ titre: 'Un homme tué à la machette à Daloa' }).cle, 'homicide');
});

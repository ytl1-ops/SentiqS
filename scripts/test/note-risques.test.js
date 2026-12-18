// Note de risques sûreté à la demande (18/12/2026, demande de YORO) : sur le
// modèle de sa note « succession présidentielle en Côte d'Ivoire », par pays,
// région, sujet, type de risque, période, importance et cotation, en PDF,
// Word, PowerPoint et message. Ces tests fixent ce que la note promet :
// rien d'inventé, des estimations dites comme telles, un plan constant.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const NR = require('../../web/js/note-risques.js');
const { HTML } = require('./_bac');

const J = 86400000;
const NOW = Date.parse('2026-12-18T09:00:00Z');
let n = 0;
const fait = (titre, extra) => Object.assign({ titre, titreLu: titre, resume: '', url: 'https://ex.org/' + (++n), source: 'Média ' + (n % 3), nSources: 1, cy: 'CI', pays: "Côte d'Ivoire", ville: 'Abidjan', niveau: 'high', cat: 'securite', ts: NOW - J, cotation: 'probable' }, extra);

const FAITS = [
  fait('Des hommes armés attaquent un poste de police à Téhini', { niveau: 'crit', cotation: 'confirme', nSources: 3, ville: 'Téhini' }),
  fait('Embuscade jihadiste près de la frontière nord', { niveau: 'crit', cotation: 'non_confirme', ts: NOW - 2 * J }),
  fait('Présidentielle : l’opposition conteste la succession du président', { cat: 'politique', niveau: 'high' }),
  fait('Élection présidentielle : la CEI publie le calendrier', { cat: 'politique', niveau: 'mod', cotation: 'confirme', nSources: 2 }),
  fait('Grève des transporteurs à Abidjan', { cat: 'humanitaire', niveau: 'mod' }),
  fait('Un séminaire sur la cohésion sociale à Bouaké', { cat: 'divers', niveau: 'mod' }),
  fait('Attaque armée au Mali voisin', { cy: 'ML', pays: 'Mali', niveau: 'crit' }),
  fait('Ancienne attaque hors période', { niveau: 'crit', ts: NOW - 40 * J }),
  fait('Rumeur démentie d’un coup d’État', { niveau: 'crit', cotation: 'infirme' }),
];
const CRIT = { pays: ['CI'], debutMs: NOW - 30 * J, finMs: NOW };

test('le filtre garde le pays, la période et écarte les faits démentis', () => {
  const g = NR.filtrer(FAITS, CRIT);
  assert.ok(g.every((f) => f.cy === 'CI'));
  assert.ok(!g.some((f) => /hors période|démentie/.test(f.titre)));
  assert.strictEqual(g.length, 6);
});

test('le sujet se cherche sans accents ni majuscules, par termes séparés par des virgules', () => {
  const g = NR.filtrer(FAITS, Object.assign({ sujet: 'ELECTION, succession' }, CRIT));
  assert.deepStrictEqual(g.map((f) => f.titre).sort(), [FAITS[2].titre, FAITS[3].titre].sort());
  assert.strictEqual(NR.filtrer(FAITS, Object.assign({ sujet: 'zzz' }, CRIT)).length, 0);
});

test('importance, cotation et type de risque filtrent', () => {
  assert.ok(NR.filtrer(FAITS, Object.assign({ niveauMin: 'crit' }, CRIT)).every((f) => f.niveau === 'crit'));
  assert.ok(NR.filtrer(FAITS, Object.assign({ cotationMin: 'confirme' }, CRIT)).every((f) => f.cotation === 'confirme'));
  const att = NR.filtrer(FAITS, Object.assign({ familles: ['attaque'] }, CRIT));
  assert.strictEqual(att.length, 2);
});

test('un même fait vu dans le flux et dans le cumul ne compte qu’une fois', () => {
  const double = FAITS.concat([Object.assign({}, FAITS[0], { source: 'Autre' })]);
  assert.strictEqual(NR.filtrer(double, CRIT).length, 6);
});

test('la note suit le plan du modèle et n’invente aucun fait', () => {
  const g = NR.filtrer(FAITS, CRIT);
  const note = NR.construire(g, { pays: [{ cy: 'CI', nom: "Côte d'Ivoire", niveau: 'orange', libelle: 'ORANGE' }], debutMs: CRIT.debutMs, finMs: NOW, maintenantMs: NOW });
  assert.match(note.titre, /^Note de risques sûreté : Côte d'Ivoire/);
  assert.match(note.resume.join(' '), /6 faits/);
  assert.match(note.resume.join(' '), /ORANGE/);
  const titres = new Set(g.map((f) => f.titre));
  note.marquants.forEach((m) => assert.ok(titres.has(m.titre), m.titre));
  note.etat.forEach((e) => assert.ok(titres.has(e.fait), e.fait));
  assert.strictEqual(note.risques[0].cle, 'attaque');
  assert.ok(!note.risques.some((r) => ['contexte', 'categorie', 'drame'].includes(r.cle)));
  assert.match(note.noteProbabilite, /estim/i);
  assert.strictEqual(note.veille, 'Renforcé');
  assert.ok(note.recommandations.some((r) => /trois niveaux/.test(r)));
  assert.ok(note.recommandations.some((r) => /Revoir cette note le/.test(r)));
  assert.deepStrictEqual([...new Set(note.etat.map((e) => e.statut))], ['Confirmé', 'Probable', 'Non confirmé']);
});

test('un pays au rouge propose le niveau de crise', () => {
  const note = NR.construire(NR.filtrer(FAITS, CRIT), { pays: [{ cy: 'CI', nom: "Côte d'Ivoire", niveau: 'rouge', libelle: 'ROUGE' }], maintenantMs: NOW });
  assert.strictEqual(note.veille, 'Crise');
});

test('les liens des sources ne sortent que si le compte voit les sources', () => {
  const g = NR.filtrer(FAITS, CRIT);
  assert.ok(NR.construire(g, { maintenantMs: NOW }).marquants.every((m) => !m.url));
  assert.ok(NR.construire(g, { maintenantMs: NOW, sourcesVisibles: true }).marquants.some((m) => m.url));
});

test('message court, page imprimable complète et échappée', () => {
  const g = NR.filtrer(FAITS.concat([fait('<script>alert(1)</script> attaque', { niveau: 'crit' })]), CRIT);
  const note = NR.construire(g, { maintenantMs: NOW, sujet: 'test' });
  assert.ok(NR.texte(note, 800).length <= 800);
  const h = NR.html(note);
  ['Risques classés', 'Ce qui est confirmé', 'Signaux faibles à surveiller', 'Recommandations pour le responsable sûreté', 'Sources'].forEach((s) => assert.ok(h.includes(s), s));
  assert.ok(!h.includes('<script>alert'));
  assert.match(NR.nomFichier(note, 'docx'), /^Note-risques-test-afrique-\d{4}-\d{2}-\d{2}\.docx$/);
});

test('la page propose la note dans les Rapports, en PDF, Word, PowerPoint et message', () => {
  assert.ok(HTML.includes('id="rpNote"'));
  assert.ok(HTML.includes("chargerScriptLocal('js/note-risques.js', 'SentiqNoteRisques')"));
  assert.match(HTML, /rapports: \(\) => \{[^\n]*initComposerNote\(\)/);
  ['pdf', 'docx', 'pptx', 'texte'].forEach((f) => assert.ok(HTML.includes('data-note-format="' + f + '"'), f));
  assert.ok(fs.existsSync(path.join(__dirname, '../../web/js/note-risques.js')));
});

test('le risque principal du résumé est celui en tête du tableau', () => {
  const NR = require('../../web/js/note-risques.js');
  const maint = Date.UTC(2026, 11, 18, 12);
  const f = (i, titre, niveau) => ({ titre, titreFr: titre, url: 'https://ex.test/' + i, source: 'S' + i, niveau, cotation: 'probable', publieMs: maint - i * 3600e3 });
  const faits = [];
  for (let i = 0; i < 12; i++) faits.push(f(i, 'Le parti au pouvoir désigne son candidat à la présidentielle ' + i, 'high'));
  faits.push(f(40, 'Grève des enseignants à Abidjan', 'mod'));
  const n = NR.construire(faits, { pays: [{ cy: 'CI', nom: "Côte d'Ivoire", niveau: 'jaune', libelle: 'JAUNE' }], debutMs: maint - 30 * 864e5, finMs: maint, maintenantMs: maint });
  const ligne = n.resume.find((l) => l.startsWith('Risque principal'));
  assert.ok(ligne, 'résumé sans risque principal');
  assert.ok(ligne.toLowerCase().includes(n.risques[0].nom.toLowerCase()), ligne + ' / tête : ' + n.risques[0].nom);
});

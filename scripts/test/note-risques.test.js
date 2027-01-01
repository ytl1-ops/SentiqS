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
  assert.ok(note.actions.lignes.some((l) => /Revoir cette note/.test(l[1])));
  // 24/12/2026 : un fait n'est écrit qu'une fois. Les statuts se lisent sur
  // les faits marquants, les autres faits prennent la suite sans les redire.
  assert.deepStrictEqual([...new Set(note.marquants.map((m) => m.cotation))].sort(), ['Confirmé', 'Non confirmé', 'Probable']);
  const court = NR.construire(g, { maintenantMs: NOW, maxFaits: 2 });
  assert.ok(court.etat.length);
  court.etat.forEach((e) => assert.ok(!court.marquants.some((m) => m.titre === e.fait), e.fait));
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
  const h = NR.html(NR.construire(g, { maintenantMs: NOW, sujet: 'test', maxFaits: 2 }));
  ['Risques classés', 'Autres faits relevés', 'Signaux faibles à surveiller', 'Recommandations pour le responsable sûreté', 'Sources'].forEach((s) => assert.ok(h.includes(s), s));
  assert.ok(!h.includes('<script>alert'));
  assert.match(NR.nomFichier(note, 'docx'), /^SentiqS_Note-de-risques_test-afrique_\d{4}-\d{2}-\d{2}\.docx$/);
});

test('la page propose la note dans les Rapports, en PDF, Word et message (allègement 22/12/2026)', () => {
  assert.ok(HTML.includes('id="rpNote"'));
  assert.ok(HTML.includes("chargerScriptLocal('js/note-risques.js', 'SentiqNoteRisques')"));
  assert.match(HTML, /rapports: \(\) => \{[^\n]*initComposerNote\(\)/);
  ['pdf', 'docx', 'texte'].forEach((f) => assert.ok(HTML.includes('data-note-format="' + f + '"'), f));
  assert.ok(!HTML.includes('data-note-format="pptx"'), 'plus de PowerPoint pour la note');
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

// YORO, 18/12/2026 : « ameliorer le rendu de la note de risque sans afficher
// mon nom yoro, mais laisser la possibilité d'ajouter l'identité d'envoi »,
// puis « ameliore comme les rapport habituels ».
test('par défaut la note ne porte aucun nom de personne', () => {
  const note = NR.construire(NR.filtrer(FAITS, CRIT), { pays: [{ cy: 'CI', nom: "Côte d'Ivoire", niveau: 'jaune', libelle: 'JAUNE' }], maintenantMs: NOW, debutMs: CRIT.debutMs, finMs: NOW });
  assert.strictEqual(note.signe, '');
  assert.strictEqual(note.emetteur, 'SentiqS');
  const t = NR.texte(note);
  assert.ok(!/·\s*$/m.test(t.split('\n')[1]), 'ligne de date sans signature vide : ' + t.split('\n')[1]);
  assert.ok(!/YORO/i.test(t + NR.html(note)));
});

test('une identité d\'envoi choisie signe la couverture et le pied de page', () => {
  const note = NR.construire(NR.filtrer(FAITS, CRIT), { maintenantMs: NOW, debutMs: CRIT.debutMs, finMs: NOW, signe: '  Direction sûreté  ' });
  assert.strictEqual(note.signe, 'Direction sûreté');
  assert.strictEqual(note.emetteur, 'Direction sûreté');
  const h = NR.html(note);
  assert.ok(/class="emet">Direction sûreté</.test(h));
  assert.ok(/class="pied"><b>Direction sûreté</.test(h));
  assert.ok(NR.texte(note).split('\n')[1].endsWith('· Direction sûreté'));
});

test('la note a la présentation des rapports habituels', () => {
  const note = NR.construire(NR.filtrer(FAITS, CRIT), { maintenantMs: NOW, debutMs: CRIT.debutMs, finMs: NOW });
  const h = NR.html(note);
  // Couverture sur fond blanc à filet or (YORO, 19/12/2026 : « fond blanc
  // modifiable », pour tous les rapports et notes), titre du document,
  // chiffres clés à l'encre, sections numérotées.
  assert.ok(/\.couv\{background:#fff[^}]*border-bottom:3px solid #E6BA6E/.test(h));
  assert.ok(!/background:#071431/.test(h));
  assert.ok(h.includes('<p class="titdoc">Note de risques sûreté</p>'));
  assert.strictEqual((h.match(/<div class="kpi">(<div><b>\d+<\/b><span>[^<]+<\/span><\/div>){4}<\/div>/g) || []).length, 1);
  assert.ok(!/<b style="color:#[0-9A-F]{6}">\d+<\/b>/.test(h));
  const p = NR.plan(note);
  assert.deepStrictEqual(p.slice(0, 4).map((s) => s.num + ' ' + s.cle), ['I resume', 'II marquants', 'III inconnus', 'IV risques']);
  assert.strictEqual(p[p.length - 1].cle, 'sources');
  assert.strictEqual((h.match(/<span class="num">/g) || []).length, p.length);
  assert.deepStrictEqual(NR.chiffres(note).map((k) => k.val), [note.total, note.compte.crit + note.compte.high, note.nConfirmes, note.risques.length]);
});

test('la page propose « Aucune » identité par défaut et construit le PDF comme exportPDF', () => {
  const html = (fs.readFileSync(path.join(__dirname, '../../web/js/exports-documents.js'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8'));
  assert.ok(!html.includes("champ('noteIdentite', 'Signé par'"));
  assert.ok(/opt\('', 'Aucune \(pas de nom\)', true\)/.test(html));
  const pdf = html.slice(html.indexOf('async function notePdfOctets'), html.indexOf('async function genererNoteRisques'));
  ['_pdfBuilder(', 'b.bulletinHeader(', 'b.statsGrid(', 'b.heading(', 'b.surtitre'].forEach((k) => assert.ok(pdf.includes(k), k));
  // Le logo de l'organisation n'apparaît qu'avec une identité choisie.
  assert.ok(/function noteLogo\(note\) \{ return note && note\.signe &&/.test(html));
  assert.ok(!/signatureEnvoiActuelle\('rapports'\)[^\n]*note/.test(html.slice(html.indexOf('async function genererNoteRisques'), html.indexOf('// Bulletins quotidiens'))));
});

// Méthode ISO 31000 / 31030 en boucle OODA (01/01/2027, demande de YORO).
test('la note se lit : décider, observer, orienter, agir, annexes', () => {
  const note = NR.construire(NR.filtrer(FAITS, CRIT), { maintenantMs: NOW, debutMs: CRIT.debutMs, finMs: NOW });
  const phases = NR.plan(note).map((s) => s.titre.split(' · ')[0]);
  assert.deepStrictEqual(phases.filter((p, i) => p !== phases[i - 1]), ['Décider', 'Observer', 'Orienter', 'Décider', 'Agir', 'Annexe']);
  assert.ok(note.resume.some((p) => p.startsWith('Décision proposée')));
  assert.strictEqual(note.exposition.lignes.length, 4);
  assert.ok(note.actions.lignes.some((l) => l[0] === 'Sous 24 h'));
  assert.ok(note.inconnus.length >= 1);
  const h = NR.html(note);
  NR.plan(note).forEach((s) => assert.ok(h.includes(s.titre.replace(/'/g, '&#39;')), s.titre));
  const ordre = NR.plan(note).map((s) => h.indexOf(s.titre.replace(/'/g, '&#39;')));
  assert.deepStrictEqual(ordre, ordre.slice().sort((x, y) => x - y));
});

test('un risque grave probable et fort relève la veille, sans toucher le niveau du pays', () => {
  const F = [1, 2, 3, 4].map((i) => fait('Des hommes armés attaquent le village ' + ['Kafolo', 'Téhini', 'Tougbo', 'Doropo'][i - 1], { niveau: 'crit', ts: NOW - i * J }));
  const note = NR.construire(F, { maintenantMs: NOW, pays: [{ cy: 'CI', nom: "Côte d'Ivoire", niveau: 'jaune', libelle: 'jaune' }] });
  assert.strictEqual(note.veille, 'Renforcé');
  assert.match(note.resume.join(' '), /Côte d'Ivoire jaune.*relevé à cause du risque/s);
});

test('conseils pratiques et démentis ne sont pas des faits de sûreté', () => {
  const F = [fait('Riz couché : une étude révèle les risques d’intoxication', {}), fait('Impression de l’ECO : non, aucun affrontement à Abuja n’est attesté', {}), fait('Des hommes armés attaquent un poste à Téhini', { niveau: 'crit' })];
  const note = NR.construire(NR.filtrer(F, CRIT), { maintenantMs: NOW });
  assert.deepStrictEqual(note.marquants.map((m) => m.titre), [F[2].titre]);
});

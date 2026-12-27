// Audit de Louis, 16/12/2026 (YORO : « trop limité »). Banc sur la vraie page
// et les faits de décembre : une ville, un groupe armé, une date écrite, une
// région de l'UA, une salutation ou « quels pays se dégradent » renvoyaient
// tous le même panorama des 54 pays, sans rapport avec la question. Chaque
// test ci-dessous a été vu échouer sur l'ancien web/js/assistant.js.
const test = require('node:test');
const assert = require('node:assert');
const A = require('../../web/js/assistant.js');

const PAYS = [
  { cy: 'CI', noms: ["Côte d'Ivoire", 'Ivory Coast'] }, { cy: 'ML', noms: ['Mali'] }, { cy: 'BF', noms: ['Burkina Faso'] },
  { cy: 'NE', noms: ['Niger'] }, { cy: 'NG', noms: ['Nigeria'] }, { cy: 'GN', noms: ['Guinée', 'Guinea'] },
  { cy: 'CD', noms: ['RD Congo', 'DR Congo'] }, { cy: 'CG', noms: ['Congo-Brazzaville', 'Congo'] },
  { cy: 'CM', noms: ['Cameroun', 'Cameroon'] }, { cy: 'TD', noms: ['Tchad', 'Chad'] }, { cy: 'GH', noms: ['Ghana'] },
  { cy: 'TG', noms: ['Togo'] }, { cy: 'BJ', noms: ['Bénin', 'Benin'] }, { cy: 'SO', noms: ['Somalie', 'Somalia'] },
  { cy: 'CV', noms: ['Cap-Vert', 'Cape Verde'] },
];
const MAINTENANT = Date.parse('2026-12-16T14:00:00Z');
const JOUR = 86400000;
const ctx = { maintenant: MAINTENANT, pays: PAYS, fenetreMs: 36 * 3600000 };
const q = (t) => A.interpreterQuestion(t, ctx);

test('une ville ou une région administrative désigne son pays et filtre les faits', () => {
  const i = q('Quoi de neuf à Bouaké ?');
  assert.deepStrictEqual(i.pays, ['CI']);
  assert.deepStrictEqual(i.lieux.map((l) => l.nom), ['bouake']);
  assert.deepStrictEqual(q('Kidnappings in Kano').pays, ['NG']);
  assert.deepStrictEqual(q('Cap Vert').pays, ['CV']);
  const d = {
    pays: { CI: { nom: "Côte d'Ivoire", niveau: 'jaune', angleMort: {} } },
    classement: [{ cy: 'CI', nom: "Côte d'Ivoire", niveau: 'jaune', total100: 30 }],
    faits: [
      { id: 'a', titre: 'Bouaké : un braquage sur le marché central', cy: 'CI', niveau: 'high', publieMs: MAINTENANT - 3 * JOUR, source: 'AIP', url: 'https://a/1', cotation: 'probable' },
      { id: 'b', titre: 'Abidjan : grève des transporteurs', cy: 'CI', niveau: 'mod', publieMs: MAINTENANT - 3600000, source: 'AIP', url: 'https://b/1', cotation: 'probable' },
    ],
    couverture: { fenetreH: 36 }, bulletinsBase: 'bulletins/',
  };
  const r = A.composerReponse(i, d, 'fr');
  const titres = r.blocs.filter((b) => b.t === 'faits').flatMap((b) => b.faits.map((f) => f.titre));
  assert.deepStrictEqual(titres, ['Bouaké : un braquage sur le marché central'], 'seul le fait de Bouaké, sur 30 jours');
  assert.match(JSON.stringify(r.blocs), /30 derniers jours/);
});

test('un groupe armé se cherche par mot-clé dans tous les pays', () => {
  const i = q('Que fait le JNIM ?');
  assert.deepStrictEqual(i.sujets.map((s) => s.cle), ['jnim']); // sujet précis depuis le 26/12/2026 (synonymes GSIM)
  const d = {
    pays: {}, classement: [],
    faits: [
      { id: 'a', titre: 'Le JNIM revendique une attaque près de Kayes', cy: 'ML', niveau: 'crit', publieMs: MAINTENANT - 5 * JOUR, source: 'RFI', url: 'https://a/1', cotation: 'probable' },
      { id: 'b', titre: 'Burkina : le JNIM frappe un convoi', cy: 'BF', niveau: 'crit', publieMs: MAINTENANT - 2 * JOUR, source: 'AIB', url: 'https://b/1', cotation: 'probable' },
      { id: 'c', titre: 'Mali : hausse du prix du riz', cy: 'ML', niveau: 'mod', publieMs: MAINTENANT - JOUR, source: 'X', url: 'https://c/1', cotation: 'probable' },
    ],
    couverture: { fenetreH: 36 }, bulletinsBase: 'bulletins/',
  };
  const r = A.composerReponse(i, d, 'fr');
  const titres = r.blocs.filter((b) => b.t === 'faits').flatMap((b) => b.faits.map((f) => f.titre));
  assert.strictEqual(titres.length, 2);
  assert.ok(titres.every((t) => /JNIM/.test(t)));
  const rien = A.composerReponse(q('Que fait Ansaru ?'), d, 'fr');
  assert.match(JSON.stringify(rien.blocs), /Aucun fait de la base ne mentionne « ansaru »/);
});

test('une date écrite fixe la période au lieu des 36 dernières heures', () => {
  const p = q('Situation au Tchad depuis le 1er décembre').periode;
  assert.strictEqual(p.cle, 'date');
  assert.strictEqual(new Date(p.depuis).getDate(), 1);
  assert.strictEqual(new Date(p.depuis).getMonth(), 11);
  const n = q('Mali en novembre').periode;
  assert.strictEqual(new Date(n.depuis).getMonth(), 10);
  assert.strictEqual(new Date(n.jusqua - 1).getMonth(), 10);
});

test('régions de l\'UA, et « golfe de Guinée » n\'ajoute pas la Guinée', () => {
  assert.deepStrictEqual(q('Afrique centrale').regions.map((r) => r.cle), ['centrale']);
  assert.deepStrictEqual(q("Pays de l'UEMOA").regions.map((r) => r.cle), ['uemoa']);
  const g = q('Piraterie golfe de Guinée');
  assert.ok(!g.pays.includes('GN'), 'la Guinée n\'est pas dans la question');
  assert.notStrictEqual(g.intention, 'comparer');
});

test('salutation, demande d\'aide et nom ambigu ont leur réponse', () => {
  assert.strictEqual(q('Bonjour').intention, 'salut');
  assert.strictEqual(q('Que sais-tu faire ?').intention, 'aide');
  const c = q('Le Congo');
  assert.strictEqual(c.intention, 'ambigu');
  const r = A.composerReponse(c, { pays: {}, classement: [], faits: [], couverture: { fenetreH: 36 } }, 'fr');
  assert.match(JSON.stringify(r.blocs), /Deux pays/);
  assert.deepStrictEqual(q('RD Congo').pays, ['CD']);
});

test('« quels pays se dégradent » lit l\'archive des niveaux', () => {
  const i = q('Quels pays se dégradent ?');
  assert.strictEqual(i.intention, 'evolution');
  const serie = (n) => Array.from({ length: 7 }, (_, k) => ['2026-12-' + String(10 + k).padStart(2, '0'), k < 3 ? n[0] : n[1]]);
  const d = {
    pays: {}, faits: [], couverture: { fenetreH: 36 },
    classement: [
      { cy: 'NE', nom: 'Niger', niveau: 'rouge', total100: 80, serie: serie(['marron', 'rouge']) },
      { cy: 'GH', nom: 'Ghana', niveau: 'jaune', total100: 20, serie: serie(['jaune', 'jaune']) },
    ],
  };
  const r = A.composerReponse(i, d, 'fr');
  const s = JSON.stringify(r.blocs);
  assert.match(s, /Niveau en hausse/);
  assert.match(s, /Niger/);
  assert.doesNotMatch(s, /Ghana/);
});

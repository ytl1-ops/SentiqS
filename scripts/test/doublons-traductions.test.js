// Le même fait, lu dans la langue de l'écran (19/12/2026).
// Mesure sur le cache partagé du 19/12/2026 : aucune paire en double sur les
// titres d'origine, mais une centaine une fois les titres traduits (a.tr) —
// ceux que l'utilisateur lit. Et une version anglaise classée « normale »
// pouvait avaler la version française classée « critique ».
const test = require('node:test');
const assert = require('node:assert');
const { noyau, tranche, bac } = require('./_bac.js');
const { articlesSontDoublonsLus, titreLuUtilisable } = noyau;

const tr = (fr, en) => ({ ...(fr ? { fr: { t: fr } } : {}), ...(en ? { en: { t: en } } : {}) });

test('deux titres de langues différentes, identiques une fois traduits : même fait', () => {
  const a = { title: 'Les inondations font cinq morts à Dar es-Salaam', tr: tr(null, 'Floods kill five in Dar es Salaam') };
  const b = { title: 'Floods kill five in Dar es Salaam as heavy rains pound the city', tr: tr('Les inondations font cinq morts à Dar es Salaam alors que de fortes pluies frappent la ville', null) };
  assert.ok(articlesSontDoublonsLus(a, b));
  const c = { title: 'EPL: Arsenal look to pile misery on Man Utd', tr: tr('EPL: Arsenal chercher à empiler la misère sur Man Utd', null) };
  const d = { title: 'Arsenal look to pile misery on Manchester United', tr: tr('Arsenal chercher à empiler la misère sur Manchester United', null) };
  assert.ok(articlesSontDoublonsLus(c, d));
});

test('une traduction ratée ne rapproche rien', () => {
  assert.strictEqual(titreLuUtilisable('N'), false);
  assert.strictEqual(titreLuUtilisable('Traduction en cours…'), false);
  const a = { title: 'N’Djaména : Des conseils pour se protéger face au changement de temps', tr: tr(null, 'N') };
  const b = { title: 'N’zérékoré : Protestants et catholiques à pied d’œuvre pour fêter Noël', tr: tr(null, 'N') };
  assert.strictEqual(articlesSontDoublonsLus(a, b), false);
});

test('la règle n’est pas assouplie : titres traduits voisins, faits distincts', () => {
  const a = { title: 'Nigeria: Plateau violence death toll rises to 80', tr: tr('Nigeria : le bilan des violences dans l’État du Plateau passe à 80 morts', null) };
  const b = { title: 'Nigeria : une nouvelle vague de violences meurtrières endeuille l\'État du Plateau' };
  assert.strictEqual(articlesSontDoublonsLus(a, b), false);
});

test('le repli garde la version la plus grave, puis la source la mieux notée', () => {
  const ctx = bac(tranche('function dedupliquerArticles(arts) {', '\nfunction attachConfidenceScores'));
  const crit = { id: 'fr1', cy: 'TZ', primary: 'jornal', score: 60, level: 'crit', title: 'Les inondations font cinq morts à Dar es-Salaam', tr: tr(null, 'Floods kill five in Dar es Salaam') };
  const ok = { id: 'en1', cy: 'TZ', primary: 'thecitizen', score: 90, level: 'ok', title: 'Floods kill five in Dar es Salaam as heavy rains pound the city', tr: tr('Les inondations font cinq morts à Dar es Salaam alors que de fortes pluies frappent la ville', null) };
  const r = ctx.dedupliquerArticles([ok, crit]);
  assert.strictEqual(r.length, 1);
  assert.strictEqual(r[0].id, 'fr1', 'le fait critique reste à l’écran');
  assert.deepStrictEqual([...r[0].srcs].sort(), ['jornal', 'thecitizen']);
  assert.strictEqual(r[0].verified, true);
  // Même gravité : la source la mieux notée, comme avant.
  const x = { id: 'x', cy: 'GH', primary: 's1', score: 50, level: 'ok', title: 'Parliament approves GH¢421bn expenditure for 2027', tr: tr('Le Parlement approuve les dépenses de GH 421 milliards pour 2027', null) };
  const y = { id: 'y', cy: 'GH', primary: 's2', score: 80, level: 'ok', title: 'Parliament approves 2027 expenditure of GH¢421 billion', tr: tr('Le Parlement approuve les dépenses de l\'exercice 2027 pour un montant de 421 milliards de GH', null) };
  const r2 = ctx.dedupliquerArticles([x, y]);
  assert.strictEqual(r2.length, 1);
  assert.strictEqual(r2[0].id, 'y');
});

test('le job replie aussi les doublons APRÈS la traduction, avant de publier', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const job = fs.readFileSync(path.join(__dirname, '..', 'collecte-planifiee.js'), 'utf8');
  const iTrad = job.indexOf('await traduireActus(fusionnes');
  const iRepli = job.indexOf('dedupliquerArticles(arts)', iTrad);
  const iPub = job.indexOf('ecrireCache(compteFirebase, fusionnes, fetch)');
  assert.ok(iTrad > 0 && iPub > 0, 'repères du job introuvables');
  assert.ok(iRepli > iTrad && iRepli < iPub, 'le second repli doit venir entre la traduction et la publication');
});

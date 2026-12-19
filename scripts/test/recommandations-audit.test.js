// Recommandations de l'audit des avis — 19/12/2026.
//
// YORO : « Met en œuvre les recommandations de l'audit pour améliorer. »
// (replica/fixes.md, points 2 à 7). Aucun de ces réglages ne touche aux
// faits, aux niveaux ni aux cotations : ils décident de ce qui s'ouvre en
// fenêtre et de ce que le Flux d'un compte affiche.
const test = require('node:test');
const assert = require('node:assert');
const noyau = require('../../web/js/noyau.js');
const P = require('../../web/js/alertes-popup.js');
const { HTML } = require('./_bac');

const base = { estRecent: () => true, faitNiveau: () => true, dejaVu: () => false };
const A = (id, level, cy, extra) => Object.assign({ id, level, cy, cat: 'securite', title: 'Fait ' + id }, extra || {});

test('2. pays d\'alerte : un fait hors de mes pays, FLASH compris, rejoint la carte INFOS', () => {
  assert.strictEqual(noyau.paysAlerteOk({ cy: 'ML' }, []), true, 'aucun pays coché = les 54');
  assert.strictEqual(noyau.paysAlerteOk({ cy: 'ML' }, ['CI', 'BF']), false);
  assert.strictEqual(noyau.paysAlerteOk({ cy: 'CI' }, ['CI', 'BF']), true);
  const g = P.trier([A('a', 'crit', 'ML'), A('b', 'high', 'CI'), A('c', 'crit', 'CI')],
    Object.assign({ dansMesPays: (a) => noyau.paysAlerteOk(a, ['CI']) }, base));
  assert.deepStrictEqual(g.flash.map(a => a.id), ['c']);
  assert.deepStrictEqual(g.alerte.map(a => a.id), ['b']);
  assert.deepStrictEqual(g.infos.map(a => a.id), ['a'], 'rien ne disparaît : le fait reste annoncé dans INFOS');
});

test('3. « Pas pertinent pour moi » et source masquée : aucune carte, et retiré du Flux du compte seulement', () => {
  const m = { faits: ['b'], sources: ['src-x'] };
  assert.strictEqual(noyau.estMasquePourCompte({ id: 'b' }, m), true);
  assert.strictEqual(noyau.estMasquePourCompte({ id: 'z', primary: 'src-x' }, m), true);
  assert.strictEqual(noyau.estMasquePourCompte({ id: 'z', primary: 'src-y' }, m), false);
  assert.strictEqual(noyau.estMasquePourCompte({ id: 'z' }, null), false);
  const g = P.trier([A('a', 'high', 'CI'), A('b', 'high', 'CI')], Object.assign({ masque: (a) => noyau.estMasquePourCompte(a, m) }, base));
  assert.deepStrictEqual(g.alerte.map(a => a.id), ['a']);
  assert.match(HTML, /if \(_masques && \(_masques\.faits\.length \|\| _masques\.sources\.length\)\) a = a\.filter\(x => !estMasquePourCompte\(x, _masques\)\)/, 'filtre du Flux');
  assert.match(HTML, /masquerFaitPourMoi\(\\''\+a\.id\+'\\'\)/, 'bouton sur la carte du Flux');
  assert.match(HTML, /sourcesVisibles\(\) && a\.primary \? '<button[^']*masquerSourcePourMoi/, 'masquer une source : seulement là où les sources sont visibles');
  // Les niveaux ne lisent jamais les masques du compte.
  const calc = HTML.slice(HTML.indexOf('function calcAlertScore'), HTML.indexOf('function calcAlertScore') + 4000);
  assert.doesNotMatch(calc, /masques|estMasquePourCompte/);
});

test('4. suite d\'un fait : une montée de cotation fait une mise à jour, une première lecture non', () => {
  const o = { compte: () => true, cotation: (a) => ({ cle: a.cot }), maintenant: 1000 };
  let r = P.suitesCotation([{ id: 'x', cot: 'non_confirme' }], {}, o);
  assert.deepStrictEqual(r.majs, [], 'première lecture : on note sans annoncer');
  r = P.suitesCotation([{ id: 'x', cot: 'confirme' }], r.memoire, o);
  assert.strictEqual(r.majs.length, 1);
  assert.deepStrictEqual([r.majs[0].avant, r.majs[0].apres], ['non_confirme', 'confirme']);
  assert.deepStrictEqual(r.memoire.x, { c: 'confirme', a: 'non_confirme', t: 1000 });
  const r2 = P.suitesCotation([{ id: 'x', cot: 'confirme' }], r.memoire, o);
  assert.deepStrictEqual(r2.majs, [], 'pas d\'annonce deux fois');
  assert.strictEqual(r2.memoire.x.a, 'non_confirme', 'la carte garde « Mise à jour »');
  const r3 = P.suitesCotation([{ id: 'x', cot: 'probable' }], r2.memoire, o);
  assert.deepStrictEqual(r3.majs, [], 'une baisse n\'est pas annoncée');
  const r4 = P.suitesCotation([{ id: 'y', cot: 'infirme' }], { y: { c: 'probable' } }, o);
  assert.strictEqual(r4.majs.length, 1, 'un démenti de l\'analyste est annoncé');
  assert.ok(P.TYPES.maj && P.TYPES.resume);
});

test('5. offres lisibles : tableau dans Mon abonnement, « Professionnel » sans changer les prix', () => {
  assert.match(HTML, /\{key:'pro',\s+nom:'Professionnel',\s+prix:39000,/);
  assert.match(HTML, /\{key:'standard',\s+nom:'Particulier',\s+prix:9000,/);
  assert.match(HTML, /\{key:'entreprise',nom:'Institution \/ International', prix:250000,/);
  assert.match(HTML, /function _tableauOffres\(\)/);
  assert.match(HTML, /Pas de prélèvement automatique : vous arrêtez à tout moment en ne renouvelant pas votre paiement/);
  const fs = require('fs'), path = require('path');
  for (const f of ['index.html', 'en.html']) {
    const t = fs.readFileSync(path.join(__dirname, '../../web', f), 'utf8');
    assert.match(t, /\{key:'pro',\s+nom:'Professionnel',\s+prix:39000,/, f);
  }
});

test('6. résumé matin et soir : FLASH tout de suite, ALERTES au créneau de 8 h ou 18 h', () => {
  assert.strictEqual(noyau.rythmeAlertes({}, 'surete'), 'direct');
  assert.strictEqual(noyau.rythmeAlertes({}, 'finance'), 'resume');
  assert.strictEqual(noyau.rythmeAlertes({}, 'autres'), 'resume');
  assert.strictEqual(noyau.rythmeAlertes({}, null), 'direct', 'sans profil : comme avant');
  assert.strictEqual(noyau.rythmeAlertes({ rythmeAlertes: 'direct' }, 'finance'), 'direct', 'le choix du compte prime');
  const h = (j, hh, mm) => new Date(2026, 11, j, hh, mm || 0).getTime();
  assert.strictEqual(P.creneauResume(h(19, 9), 0), 0, 'premier appel : on part de maintenant');
  assert.strictEqual(P.creneauResume(h(19, 9), h(19, 7)), h(19, 8));
  assert.strictEqual(P.creneauResume(h(19, 9), h(19, 8, 30)), 0, 'déjà fait');
  assert.strictEqual(P.creneauResume(h(19, 18, 5), h(19, 9)), h(19, 18));
  assert.strictEqual(P.creneauResume(h(20, 9), h(19, 12)), h(20, 8), 'le dernier créneau passé, pas tous');
  assert.match(HTML, /if \(resume && groupes\.alerte\.length\) \{ _ajouterAuResume\(groupes\.alerte\); groupes\.alerte = \[\]; \}/);
  assert.match(HTML, /\(a\.level === 'crit' \|\| rythmeAlertesActuel\(\) !== 'resume'\)/, 'notifications système : même règle');
});

test('7. fraîcheur visible en tête du Flux', () => {
  assert.match(HTML, /<div class="maj-flux" id="majDonneesFlux" role="status" hidden><\/div>\s*<div class="feed" id="feed">/);
  assert.match(HTML, /'Actus mises à jour il y a ' \+ age/);
});

test('réglages : écrits sur le compte, champs non commerciaux', () => {
  const regles = require('fs').readFileSync(require('path').join(__dirname, '../../firebase/firestore.rules'), 'utf8');
  for (const champ of ['paysAlerte', 'faitsMasques', 'sourcesMasquees', 'rythmeAlertes']) {
    assert.doesNotMatch(regles, new RegExp(champ), champ + ' ne doit pas être un champ verrouillé');
  }
  assert.match(HTML, /function _majReglageCompte\(champ, valeur\)[\s\S]{0,700}_majUnProfil\(u\)/);
});

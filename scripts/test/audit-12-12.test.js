// Audit du 12/12/2026 : 93 critiques des 40 dernières heures relus un par un
// (faits de décembre repassés par la vraie parseRSS). Des faits étrangers
// sortaient au pays de la source, et des non-incidents (cyberattaques,
// verdicts, rétrospectives, statistiques) sortaient CRITIQUES. Mesure sur les
// 7 942 faits d'octobre à décembre : 115 niveaux baissent, aucun ne monte ;
// 28 faits changent de pays (vers INT ou vers le Nigeria « Nigéria »).
// Chaque test porte aussi le cas qui doit garder son niveau ou son pays.
const test = require('node:test');
const assert = require('node:assert');
const { tranche, bac, exposer } = require('./_bac.js');

const { classify } = exposer(bac(tranche('const CK_CRIT', '//  FIABILITÉ & ANTI-HALLUCINATION')), 'classify');
const { _detecterPaysCoeur } = exposer(bac(tranche('const PAYS_DETECT', 'function classify')), '_detecterPaysCoeur');
const niv = (titre, cy) => classify(titre, { cy: cy || 'SN' }, titre).lvl;
const pays = (titre, src, corps) => _detecterPaysCoeur(titre, corps || '', src).cy;

test('un fait de Gaza, de Milwaukee ou des Maldives n\'est pas au pays de la source', () => {
  assert.strictEqual(pays('Gaza : trois Palestiniens tués dans des frappes israéliennes', 'SN'), 'INT');
  assert.strictEqual(pays('Gaza - Quatre morts dans des effondrements provoqués par les fortes pluies', 'TN'), 'INT');
  assert.strictEqual(pays('Multiple feared injured in shooting at Milwaukee mosque', 'NG'), 'INT');
  assert.strictEqual(pays('Maldives : L\'état de catastrophe déclaré alors que le cyclone Kaani frappe l\'archipel', 'MU'), 'INT');
});

test('Gaza reste une province du Mozambique, et un pays africain nommé garde le fait', () => {
  assert.strictEqual(pays('Govenador de Gaza admite risco de vida por falta de medicamentos', 'MZ'), 'MZ');
  assert.strictEqual(pays('Uganda tipped for January Gaza peacekeeping deployment', 'UG'), 'UG');
  // « Florida » est aussi un lieu de Maurice : le corps ne doit pas exporter le fait.
  assert.strictEqual(pays('Hit and run mortel à Baie-du-Tombeau : le suspect en détention', 'MU', 'Florida, Baie-du-Tombeau'), 'MU');
});

test('« Nigéria » avec accent désigne le Nigeria', () => {
  assert.strictEqual(pays('Nigéria : Vingt-cinq lycéens enlevés et un enseignant tué dans l\'État de Kogi', 'ML'), 'NG');
});

test('cyberattaques et attaques verbales ne sont pas des incidents de sûreté', () => {
  assert.strictEqual(niv('NIS cyber attack: We fixed data leaks, built centre to prevent recurrence', 'NG'), 'ok');
  assert.strictEqual(niv('DHQ moves to tackle phishing, impersonation attacks', 'NG'), 'ok');
  assert.strictEqual(niv('APC to Atiku: Miami anti-Tinubu campaign an attack on Nigeria\'s sovereignty', 'NG'), 'ok');
  assert.strictEqual(niv('Gunmen attack Ebonyi NDC senatorial candidate', 'NG'), 'crit');
});

test('un verdict plafonne au modéré, même précédé d\'un lieu ou au féminin', () => {
  assert.strictEqual(niv('Labé : une femme condamnée à 10 ans de prison pour avoir tué son enfant', 'GN'), 'mod');
  assert.strictEqual(niv('Togo : 15 ans de réclusion pour deux femmes après la mort d\'une fillette', 'TG'), 'mod');
  assert.strictEqual(niv('24-year sentence for Kavango East man who killed mother', 'NA'), 'mod');
  assert.strictEqual(niv('Togo : deux femmes tuées par balle à Lomé', 'TG'), 'crit');
});

test('rétrospectives, statistiques et peine de mort ne sont pas des faits du jour', () => {
  assert.strictEqual(niv('Burundi / Génocide de 1972 : L\'ONPGH réclame une reconnaissance internationale', 'BI'), 'mod');
  assert.strictEqual(niv('Les victimes des massacres de Kabambare réclament justice, plus de vingt ans après', 'CD'), 'mod');
  assert.strictEqual(niv('Tabagisme au Sénégal : 4 500 morts par an et un âge d\'initiation tombé à 7 ans', 'SN'), 'ok');
  assert.strictEqual(niv('Dr Niasse appelle à rétablir la peine de mort', 'SN'), 'ok');
  assert.strictEqual(niv('Massacre de karités protégés : coup de filet contre des fonderies clandestines', 'ML'), 'ok');
  assert.strictEqual(niv('Au moins 25 civils tués en une semaine à Rutshuru', 'CD'), 'crit');
});

test('une menace de mort reste une menace, pas un mort', () => {
  assert.strictEqual(niv('Polémique : le PDG de Balafon Media menacé de mort', 'CM'), 'high');
  assert.notStrictEqual(niv('Menaces de mort contre une directrice', 'SN'), 'crit');
});

test('un chavirement ou un car renversé est un accident : élevé, pas critique', () => {
  assert.strictEqual(niv('Kébémer : Le bilan du chavirement d\'une pirogue passe de 21 à 34 morts', 'SN'), 'high');
  assert.strictEqual(niv('Three Killed, Five Injured as Bus Carrying Passengers Overturns', 'KE'), 'high');
  assert.strictEqual(niv('Pirogue attaquée par des hommes armés : 5 morts', 'SN'), 'crit');
});

test('le taekwondo est du sport', () => {
  assert.strictEqual(niv('Fédération ivoirienne de taekwondo : Malgré les attaques, Jean Marc Yacé à 24 heures d\'un nouveau sacre ?', 'CI'), 'ok');
});

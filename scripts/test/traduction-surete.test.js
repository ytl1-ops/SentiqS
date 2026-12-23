'use strict';
// Skill « traduction-surete » (22/12/2026). Cas tirés du cache partagé du
// 22/12/2026 (5 966 actus, 12 417 traductions rangées), lus un par un.
const test = require('node:test');
const assert = require('node:assert');
const { traductionInfidele, texteATraduire, langueProbable } = require('../../web/js/noyau.js');
const { traduireActus } = require('../lib/traduction-actus.js');

const T = { titre: true };

test('traduction infidèle : chiffres abîmés, inventés ou perdus', () => {
  assert.strictEqual(traductionInfidele('Syrian Arab Republic — Population Mobility and Baseline Assessment — Round 21 (01–31 October 2026)',
    'République arabe syrienne Mobilité de la population et évaluation de référence Round 21 (013131 octobre 2026)', T), 'chiffres');
  assert.strictEqual(traductionInfidele('Age 2023 voters D. 70+ 5,294,748 7,261,794 Total 93,469,008 100,679,324',
    'Âge 2023 électeurs D. 70+ 5 294 748 7 261 794 Total 93 469 098 100 679 324'), 'chiffres');
  assert.strictEqual(traductionInfidele('STORM KILLS CHILD, AFFECTS 177 HOUSEHOLDS', 'LES ENFANTS, LES ENFANTS ET LES MÉNAGES', T), 'chiffres');
  assert.strictEqual(traductionInfidele('Appeals Court to rule within two days on Ruto\'s bid to revive Sh208bn US health deal',
    'La Cour d\'appel se prononcera dans les deux jours sur la tentative de Ruto de relancer l\'accord sur la santé aux États-Unis', T), 'chiffres');
  assert.strictEqual(traductionInfidele('Rap’Adio au « Soldaaru Mbed Show » à Paris le 16 janvier 2027', 'Rap', T), 'chiffres');
});

test('traduction infidèle : autre écriture, boucle, coupure', () => {
  assert.strictEqual(traductionInfidele('Incendie à N’Zérékoré : le journaliste Alexis Kolié et ses voisins perdent tout dans les flammes',
    'Fire at N的Zérékoré: journalist Alexis Kolié and his neighbors lose everything in flames', T), 'ecriture');
  assert.strictEqual(traductionInfidele('Nigeria spent N422.32 billion importing milk and cream in the third quarter of 2026',
    'Au troisième trimestre de 2026, le Nigeria a dépensé N422.32 milliards de N422.32 millions de N422 milliards de N422 milliards N422 milliards N422 milliards N422 milliards'), 'boucle');
  assert.strictEqual(traductionInfidele('Météo | Des pluies éparses annoncées à l’extrême nord', 'Weather', T), 'coupee');
  assert.strictEqual(traductionInfidele('Pasteur Simon Haba à N’Zérékoré : « Personne ne doit transformer l’Église en un lieu de commerce »', 'Pastor Simon Haba in N', T), 'coupee');
});

test('traduction fidèle : nombres en lettres, unités, heures, milliers, arabe', () => {
  const ok = [
    ['Immigration irrégulière : Libreville notifie à dix-huit missions diplomatiques la mesure d\'éloignement', 'Irregular immigration: Libreville notifies 18 diplomatic missions of removal order'],
    ['Kaffrine : une cinquantaine de femmes formées aux techniques de transformation des céréales', 'Kaffrine: 50 women trained in cereal processing techniques'],
    ['Mornag - 2 millions de m³ d\'eau pour recharger la nappe phréatique', 'Mornag - 2 million m3 of water to recharge the water table'],
    ['Fiscalité automobile : une réforme indexée sur le CO₂ se prépare', 'Car taxation: CO2-indexed reform prepares'],
    ['NDLEA Arrests 4, Seizes 1,081kg Of Cannabis In Edo', 'NDLEA arrête 4 personnes et saisit 1 081 kg de cannabis à Edo'],
    ['Cuanza-Sul comercializa mais de 30 mil toneladas de combustíveis no III trimestre de 2026', 'Cuanza-South markets more than 30,000 tonnes of fuels in the third quarter of 2026'],
    ['Rodrigues : un avertissement de fortes pluies en vigueur jusqu’à 19 heures', 'Rodrigues: a heavy rain warning in effect until 7 p.m.'],
    ['Big spenders: University of Venda spends R108m on lawyers', 'Gros dépensiers : l\'Université de Venda dépense 108 millions de rands en avocats'],
    ['قضاء لبنان يطارد 3 وزراء سابقين', 'Le Liban poursuit trois anciens ministres.'],
    ['L’accès au site minier de Mandena a été rétabli après douze jours de blocage.', 'Access to the Mandena mine site was restored after 12 days of blocking.'],
  ];
  ok.forEach(([s, d]) => assert.strictEqual(traductionInfidele(s, d, T), '', s));
  // Un chapô a pu être borné à l'envoi : un chiffre perdu ne lui est pas reproché.
  assert.strictEqual(traductionInfidele('Le ministre a reçu 12 maires, puis 40 chefs de canton à Kara.', 'The minister received 12 mayors.'), '');
  // Un chiffre ajouté, si.
  assert.strictEqual(traductionInfidele('Le ministre a reçu les maires.', 'The minister received 12 mayors.'), 'chiffres');
});

test('texte envoyé au traducteur : apostrophes, guillemets, barre, capitales', () => {
  assert.strictEqual(texteATraduire('Rap’Adio au « Soldaaru Mbed Show » à Paris le 16 janvier 2027', 'fr'), 'Rap\'Adio au "Soldaaru Mbed Show" à Paris le 16 janvier 2027');
  assert.strictEqual(texteATraduire('Météo | Des pluies éparses annoncées à l’extrême nord', 'fr'), 'Météo : Des pluies éparses annoncées à l\'extrême nord');
  assert.strictEqual(texteATraduire('Ziguinchor : clôture du projet ‘’Kayré mousso’’', 'fr'), 'Ziguinchor : clôture du projet "Kayré mousso"');
  assert.strictEqual(texteATraduire('STORM KILLS CHILD, AFFECTS 177 HOUSEHOLDS', 'en'), 'Storm Kills Child, Affects 177 Households');
  assert.strictEqual(texteATraduire('VP WITBOOI COMFORTS BEREAVED FAMILIES', 'en'), 'VP Witbooi Comforts Bereaved Families');
  // Vers le français (tc-big), apostrophes et guillemets restent typographiques.
  assert.strictEqual(texteATraduire('Mahama’s ‘switch on your phones’ appeal', 'en'), 'Mahama’s ‘switch on your phones’ appeal');
  // Des sigles côte à côte restent des sigles.
  assert.strictEqual(texteATraduire('RDC : la MONUSCO, les FARDC et la SADC'), 'RDC : la MONUSCO, les FARDC et la SADC');
  assert.strictEqual(texteATraduire('NCA@30: Ghana’s telecom growth', 'en'), 'NCA 30: Ghana’s telecom growth');
});

test('job : le texte part normalisé, une traduction infidèle n\'est ni rangée ni reprise', async () => {
  const arts = [
    { id: 'a', level: 'high', title: 'Incendie à N’Zérékoré : des familles perdent tout dans les flammes' },
    { id: 'b', level: 'mod', title: 'Météo | Des pluies éparses annoncées à l’extrême nord' },
    // Traduction infidèle déjà rangée par un passage précédent.
    { id: 'c', level: 'crit', title: 'Storm kills child, affects 177 households in Manhiça', tr: { fr: { t: 'Une tempête tue des enfants à Manhiça', mt: 'tcbig1' } } },
  ];
  const langues = new Map([[arts[0].title, 'fr'], [arts[1].title, 'fr'], [arts[2].title, 'en']]);
  const vus = [];
  const local = async (lignes, source, cible) => {
    vus.push(...lignes);
    return lignes.map((l) => {
      if (/Zérékoré/.test(l)) return 'Fire at N的Zérékoré: families lose everything in flames';
      if (/^Météo/.test(l)) return 'Weather: scattered rains announced in the far north';
      return null;
    });
  };
  const st = await traduireActus(arts, { langues, pauseMs: 0, fetchFn: async () => { throw new Error('hors ligne'); }, traducteurLocal: local, moteurFr: 'tcbig1' });
  assert.ok(vus.includes('Météo : Des pluies éparses annoncées à l\'extrême nord'), 'envoyé normalisé');
  assert.ok(vus.some((l) => l.indexOf('N\'Zérékoré') !== -1), 'apostrophe droite');
  assert.ok(!(arts[0].tr && arts[0].tr.en && arts[0].tr.en.t), 'écriture étrangère refusée');
  assert.strictEqual(arts[1].tr.en.t, 'Weather: scattered rains announced in the far north');
  assert.ok(!(arts[2].tr.fr && arts[2].tr.fr.t), 'infidèle retirée du cache (177 perdu)');
  assert.ok(st.infideles >= 1 && st.infidelesRetirees === 1);
});

test('langue probable d\'un titre court que langueSure laisse sans langue', () => {
  assert.strictEqual(langueProbable('Police probe deadly mall shooting'), 'en');
  assert.strictEqual(langueProbable('Truck overturns onto minibus near Noé, killing 14'), 'en');
  assert.strictEqual(langueProbable('Operations militaires renforcees Etat Zamfara'), 'fr');
  assert.strictEqual(langueProbable('Refondation : Madagascar s’inspire du Dialogue national inclusif gabonais'), 'fr');
  // Espagnol : jamais pris pour du français.
  assert.notStrictEqual(langueProbable('Un accidente de tráfico en la carretera Luba-Malabo deja un fallecido'), 'fr');
  // Rien de sûr : aucune langue devinée.
  assert.strictEqual(langueProbable('Afghanistan: Humanitarian Access Snapshot (November 2026)'), 'en');
  assert.strictEqual(langueProbable('Sao Tomé-et-Principe'), null);
  assert.strictEqual(langueProbable('قضاء لبنان يطارد 3 وزراء سابقين'), null);
});

test('titre anglais en casse de titre : envoyé en casse de phrase, traduction mot à mot refusée', () => {
  // Cache du 22/12/2026 : « Gunmen Kidnap Woman, Son, One Other In Ondo Community »
  // affiché « Gunmen Enlèvement Femme, Fils, Un Autre Dans Ondo Communauté ».
  const src = '\u200eGunmen Kidnap Woman, Son, One Other In Ondo Community \u200e';
  const opt = { casseDePhrase: true, contexte: 'Gunmen abducted a woman in Ondo State.' };
  assert.strictEqual(texteATraduire(src, 'en', opt), 'Gunmen kidnap woman, son, one other in Ondo community');
  assert.strictEqual(texteATraduire('Kenya Railways Suspends Commuter Trains Linking 5 Routes', 'en', { casseDePhrase: true }), 'Kenya Railways suspends commuter trains linking 5 routes');
  // Premier envoi : le titre part tel quel (noms propres intacts).
  assert.strictEqual(texteATraduire('Itumeleng Khune Speaks On Kaizer Chiefs Farewell Match', 'en'), 'Itumeleng Khune Speaks On Kaizer Chiefs Farewell Match');
  assert.strictEqual(traductionInfidele(src, 'Gunmen Enlèvement Femme, Fils, Un Autre Dans Ondo Communauté', { titre: true }), 'casse');
  assert.strictEqual(traductionInfidele(src, 'Des hommes armés enlèvent une femme, son fils et une autre personne dans une communauté d’Ondo', { titre: true }), '');
  // Un titre court aux noms propres n'est pas visé.
  assert.strictEqual(traductionInfidele('Kenya Railways Suspends Trains', 'Kenya Railways suspend les trains', { titre: true }), '');
});

test('job : titre rendu mot à mot, second essai en casse de phrase', async () => {
  const titre = 'Gunmen Kidnap Woman, Son, One Other In Ondo Community';
  const arts = [{ id: 'x', title: titre, analysis: 'Gunmen abducted a woman, her son and another resident in Ondo State.', level: 'crit' }];
  const vus = [];
  const local = async (lignes) => lignes.map((l) => { vus.push(l);
    return l === titre ? 'Gunmen Enlèvement Femme, Fils, Un Autre Dans Ondo Communauté'
      : (l === 'Gunmen kidnap woman, son, one other in Ondo community' ? 'Des hommes armés enlèvent une femme, son fils et une autre personne à Ondo' : null); });
  const st = await traduireActus(arts, { langues: new Map([[titre, 'en']]), pauseMs: 0, fetchFn: async () => { throw new Error('hors ligne'); }, traducteurLocal: local, moteurFr: 'tcbig1' });
  assert.strictEqual(arts[0].tr.fr.t, 'Des hommes armés enlèvent une femme, son fils et une autre personne à Ondo');
  assert.strictEqual(st.casseCorrigee, 1);
});

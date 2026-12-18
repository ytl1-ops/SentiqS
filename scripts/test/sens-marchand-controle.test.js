// Erreur relevée par YORO le 18/12/2026 : une note de risques sur la Côte
// d'Ivoire concluait au « risque d'enlèvement des personnels en mission » à
// partir d'une affaire de chèques de la filière cacao (« opération
// d'enlèvement des stocks résiduels »). Même audit : florilèges Seneweb
// « 5 infos à ne pas manquer » classés CRITIQUE, revue de presse AllAfrica,
// tribunes « (Par …) », et « … peacekeepers killed in the Golan » rattaché
// au Soudan du Sud. Ces tests tiennent la règle sur les vrais titres.
const test = require('node:test');
const assert = require('node:assert');
const { tranche, bac, exposer, noyau } = require('./_bac.js');
const Reperes = require('../../web/js/reperes-surete.js');
const NR = require('../../web/js/note-risques.js');
const H = require('../lib/hors-surete.js');

const { classify } = exposer(bac(tranche('const CK_CRIT', '//  FIABILITÉ & ANTI-HALLUCINATION')), 'classify');
const { _detecterPaysCoeur } = exposer(bac(tranche('const PAYS_DETECT', 'function classify')), '_detecterPaysCoeur');
const neut = (t) => noyau.neutraliserSensMarchand(noyau.normaliserAccents(t.toLowerCase()));
const niv = (t, cy, cat) => classify(t, { cy, cat: cat || 'securite' }, t).lvl;

test('le sens marchand d\'« enlèvement » est retiré, une personne enlevée reste', () => {
  for (const t of ['opération d\'enlèvement des stocks résiduels de cacao', 'Enlèvement d\'un lot de cacao au port',
    'tonnes de riz enlevées', 'Enlèvement des marchandises au PAA', 'rapt de bétail à la frontière']) {
    assert.ok(!/enlev|rapt/.test(neut(t)), t);
  }
  for (const t of ['Enlèvement de quatre enseignants à San', 'un planteur de cacao enlevé par des hommes armés',
    'Enlèvement d\'un exportateur de café', 'un docker enlevé par des inconnus', 'Côte d\'Ivoire : enlèvement d\'un commerçant']) {
    assert.ok(/enlev/.test(neut(t)), t);
  }
});

test('classify : la filière cacao n\'est plus critique, un vrai enlèvement le reste', () => {
  assert.notStrictEqual(niv('Filière cacao / La Lidopa exige la publication des chèques de l\'opération d\'enlèvement des stocks résiduels', 'CI', 'economique'), 'crit');
  assert.notStrictEqual(niv('Mali : Opération d\'enlèvement des plantes aquatiques envahissantes', 'ML'), 'crit');
  assert.strictEqual(niv('Enlèvement de quatre enseignants à San', 'ML'), 'crit');
  assert.strictEqual(niv('Des hommes armés enlèvent un planteur de cacao à Soubré', 'CI'), 'crit');
});

test('classify : florilèges, revue de presse et tribunes ne sont pas des incidents', () => {
  for (const t of ['La police écrit à Tik Tok, nouvelles révélations sur l\'assassinat du maire d\'Oulampane : 5 infos à ne pas',
    'Blé Goudé sermonne Ousmane Sonko et Diomaye Faye : 5 inf', 'Afrique: Revue de presse de l\'Afrique Francophone du 8 décembre 2026',
    'Migration Irrégulière : Du désespoir au rendez-vous avec la mort (Par Seydina Mouhamadou Malal DIALLO)']) {
    assert.strictEqual(niv(t, 'SN'), 'ok', t);
  }
  assert.strictEqual(niv('Attaque jihadiste à Djibo : 12 soldats tués', 'BF'), 'crit');
});

test('attribution : un fait du Golan ou d\'Iran n\'est pas celui d\'un pays africain', () => {
  assert.strictEqual(_detecterPaysCoeur('World: UN Secretary-General expresses condolences for Nepalese peacekeepers killed in the Golan', 'UN mission in South Sudan, Juba', 'SS').cy, 'INT');
  assert.strictEqual(_detecterPaysCoeur('Une blogueuse iranienne condamnée à mort', '', 'SN').cy, 'INT');
  assert.strictEqual(_detecterPaysCoeur('Soudan du Sud : attaque à Juba', '', 'SS').cy, 'SS');
  assert.strictEqual(H.themeHorsSurete({ titre: 'World: UN Secretary-General expresses condolences for Nepalese peacekeepers killed in the Golan' }, 'SS'), 'autre_pays');
  assert.strictEqual(H.themeHorsSurete({ titre: 'La police écrit à Tik Tok, … : 5 infos à ne pas' }, 'SN'), 'presse_opinion');
  assert.strictEqual(H.themeHorsSurete({ titre: 'Enlèvement de quatre enseignants à San' }, 'ML'), null);
});

test('repères : le chapô marchand ne donne plus la famille « enlèvement »', () => {
  const f = { titre: 'Cacao « Où sont passés les 291 milliards FCFA ? » : La CNMA-CI dénonce', resume: 'La CNMA-CI dénonce la gestion de l\'opération d\'enlèvement des stocks résiduels de cacao', cat: 'economique' };
  assert.notStrictEqual(Reperes.enjeuxSurete(f).cle, 'enlevement');
});

test('note : aucune conclusion grave sans fait qui la décrit', () => {
  const now = Date.UTC(2026, 11, 18), J = 86400000;
  const base = { cy: 'CI', pays: 'Côte d\'Ivoire', cotation: 'non_confirme', ts: now - 2 * J };
  // Un chapô qui parle d'enlèvement, un titre qui n'en parle pas : pas de risque d'enlèvement.
  const n = NR.construire([Object.assign({}, base, { titre: 'Filière cacao : la gestion des fonds en question', resume: 'Des personnes ont été enlevées selon des rumeurs', cat: 'economique', niveau: 'crit' })], { maintenantMs: now });
  assert.ok(!n.risques.some((r) => r.cle === 'enlevement'));
  assert.strictEqual(n.controle.revus, 1);
  assert.ok(!n.resume.some((l) => /enl[eè]vement/i.test(l)));
  // Fait d'un autre pays (posé par la page) et revue de presse : écartés.
  const n2 = NR.construire([Object.assign({}, base, { titre: 'Attaque près du Golan', niveau: 'crit', cat: 'securite', ecarte: 'pays' }),
    Object.assign({}, base, { titre: 'Afrique: Revue de presse du 8 décembre', niveau: 'mod', cat: 'politique' })], { maintenantMs: now });
  assert.strictEqual(n2.total, 0);
  assert.strictEqual(n2.controle.ecartes, 2);
  // Un vrai enlèvement reste le risque principal.
  const n3 = NR.construire([Object.assign({}, base, { cy: 'ML', pays: 'Mali', titre: 'Enlèvement de quatre enseignants à San', niveau: 'crit', cat: 'securite' })], { maintenantMs: now });
  assert.strictEqual(n3.risques[0].cle, 'enlevement');
  assert.strictEqual(n3.risques[0].impact, 'Fort');
});

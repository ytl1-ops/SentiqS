// Une seule langue à l'écran, aussi pour les titres que la détection
// prenait pour la langue choisie.
//
// Consigne de YORO du 19/12/2026 : « Ne pas afficher les actu dans une langue
// autre que celle choisie pour exploiter l'appli. Si traduction bloquée ou
// impossible, ne pas afficher. » Le masquage existait depuis le 19/11/2026,
// mais detectLangue ne connaissait pas l'espagnol et prenait des titres
// portugais et anglais pour du français : ils s'affichaient tels quels
// (57 titres sur le cache du 19/12/2026 à 18 h 17). Ces tests exercent la
// vraie langueSure(), la vraie actuLisible() et la vraie L(), extraites du
// fichier de production.
const test = require('node:test');
const assert = require('node:assert');
const vm = require('node:vm');
const { tranche, bac } = require('./_bac.js');

function monte(lang) {
  const c = bac();
  Object.assign(c, {
    LANG: lang, TR_CACHE: {}, setTimeout, EXTRAIT_MAX_CARACTERES: 300, _docEnCours: 0,
    _trTexteAffichable: (t) => t, _trTexteTraduisible: (t) => t, _trDecodeEntities: (t) => t,
    redessinerVuesOuvertes() {}, async _traduireParLots() {},
    TR_AGENT_PROVIDERS: [async () => { throw new Error('hors ligne'); }],
  });
  vm.runInContext(tranche('const AR_RANGE', '// _trTexteAffichable(texte)'), c);
  vm.runInContext(tranche('const SOC_STOPWORDS', '// ── Sentiment'), c);
  vm.runInContext(tranche('// ── Une seule langue a l\'ecran', '// retraduireActu(id)'), c);
  vm.runInContext(tranche('function L(texte) {', '// Un document exporté est figé'), c);
  return c;
}

// Titres réels du cache du 19/12/2026.
const ESPAGNOL = 'Un accidente de microbús en Niefang deja un fallecido y al conductor gravemente herido';
const PORTUGAIS = 'O Acordo Ortográfico e a ortografia em Angola: entre a tradição e a evolução';
const ANGLAIS = 'Hawks on the hunt for a man accused of defrauding a woman of R2.4m to start farming business';

test('en français, un titre espagnol, portugais ou anglais pris pour du français est masqué', () => {
  const fr = monte('fr');
  for (const t of [ESPAGNOL, PORTUGAIS, ANGLAIS]) {
    assert.notStrictEqual(fr.langueSure(t), 'fr', t);
    assert.strictEqual(fr.actuLisible({ title: t }), false, t);
    assert.notStrictEqual(fr.L(t), t, 'jamais le texte source : ' + t);
  }
  assert.strictEqual(fr.langueSure(ESPAGNOL), 'es');
  assert.strictEqual(fr.langueSure(PORTUGAIS), 'pt');
  assert.strictEqual(fr.langueSure(ANGLAIS), 'en');
});

test('sa traduction arrive : l\'actu réapparaît, traduite', () => {
  const fr = monte('fr');
  fr.TR_CACHE['fr:' + ESPAGNOL] = 'Un accident de minibus à Niefang fait un mort et blesse gravement le chauffeur';
  assert.strictEqual(fr.actuLisible({ title: ESPAGNOL }), true);
  assert.strictEqual(fr.L(ESPAGNOL), 'Un accident de minibus à Niefang fait un mort et blesse gravement le chauffeur');
});

test('un titre bien dans la langue choisie reste affiché tel quel', () => {
  const fr = monte('fr');
  for (const t of [
    'Burkina Faso : vaste réseau de trafic de cocaïne démantelé à Ouagadougou',
    'Koungheul : 30 machines à coudre offertes à des artisans locaux',
    'El Niño toujours puissant : La chaleur persiste au Sénégal en décembre',
    'Frappes de précision des FAMa : dépôt de munitions touché à Dogofri, position neutralisée à Tonka',
  ]) {
    assert.strictEqual(fr.actuLisible({ title: t }), true, t);
    assert.strictEqual(fr.L(t), t, t);
  }
  const en = monte('en');
  for (const t of [
    'Two Nigerian directors face money laundering charges in S’Africa',
    'NERSA approves 8.83% Eskom tariff hike as businesses face mounting cost pressures',
  ]) {
    assert.strictEqual(en.actuLisible({ title: t }), true, t);
    assert.strictEqual(en.L(t), t, t);
  }
  assert.strictEqual(en.actuLisible({ title: 'Primeira-Dama promove Natal Solidário' }), false, 'titre portugais, en anglais');
  // Un nom court garde son texte : on ne masque pas sur une détection hasardeuse.
  assert.strictEqual(en.L('Côte d\'Ivoire'), 'Côte d\'Ivoire');
});

test('un chapô pas encore traduit n\'affiche rien sous un titre lisible', () => {
  const fr = monte('fr');
  const chapo = 'Há cerca de três meses, testemunhei uma cena que, à primeira vista, me pareceu corriqueira.';
  assert.strictEqual(fr.L(chapo, true), '');
  assert.match(fr.L(chapo), /^Traduction en cours/, 'un texte principal garde sa mention');
});

test('un titre bantou, portugais ou français n\'est pas pris pour de l\'espagnol', () => {
  const fr = monte('fr');
  for (const t of [
    'Mitengo ya chimanga ikukwera: Kodi DPP inatidyetsa chimanga chamawa?',
    'Ya Shiindi a ningwa mwene womukunda',
    'Hospitais centrais suspendem cirurgias electivas durante a quadra festiva',
    'Quelimane quer afirmar-se como referência turística',
    'James Eto’o veut quitter le CSKA Sofia',
    'PRRM-TIM - La fracture politique se confirme',
  ]) assert.notStrictEqual(fr.langueSure(t), 'es', t);
});

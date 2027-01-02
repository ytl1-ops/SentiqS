// Anomalies relevées par YORO sur onze captures (21/12/2026) : « des
// anomalies qui décrédibilisent gravement l'appli ». Chaque cas est le titre
// réel vu à l'écran ; chaque garde porte aussi le cas qui doit garder son
// niveau, sa famille ou son pays (un test de garde doit exercer les deux
// vocabulaires à la fois, voir CLAUDE.md).
const test = require('node:test');
const assert = require('node:assert');
const { tranche, bac, exposer, noyau } = require('./_bac.js');
const Reperes = require('../../web/js/reperes-surete.js');
const Note = require('../../web/js/note-risques.js');
const rapport = require('../lib/rapport-grsci.js');

const { classify } = exposer(bac(tranche('const CK_CRIT', '//  FIABILITÉ & ANTI-HALLUCINATION')), 'classify');
const cls = (titre, corps, cy) => { const r = classify(titre + ' ' + (corps || ''), { cy: cy || 'CI' }, titre); return { lvl: r.lvl, cat: r.cat }; };

test('un accident de la route sans le mot « accident » ne passe pas CRITIQUE', () => {
  const r = cls('Tragédie sur l’axe Aboisso-Noé : Un camion écrase 2 véhicules et fait plusieurs morts à Sanhouman',
    'Un camion remorque en provenance de Noé pour Aboisso a fait un grave accident de la circulation dans la soirée du samedi 19 décembre 2026, à Sanhouman.');
  assert.strictEqual(r.lvl, 'high');
  assert.strictEqual(cls('Touba : Un camion de transport de marchandises fait une sortie de route et tue un couple dans le village de Fouenan').lvl, 'high');
  // Garde : un camion attaqué par des hommes armés reste une attaque.
  assert.strictEqual(cls('Un camion attaqué par des hommes armés sur l’axe Bouna-Doropo : deux morts').lvl, 'crit');
  // Garde : la « route des Canaries » est une route migratoire, pas une route.
  assert.strictEqual(cls('Hécatombe sur la route des Canaries : plus de 250 morts et disparus en une semaine entre la Gambie, Nouadhibou et Dakhla', '', 'MR').lvl, 'crit');
});

test('une attaque numérique ou verbale n’est pas une attaque armée', () => {
  assert.strictEqual(cls('Attaque numérique des femmes : WIMSAL signale 133 cas de violence numérique', '', 'SL').lvl, 'ok');
  assert.strictEqual(cls('Tensions au RHDP dans le Gôh : Yssouf Diabaté attaque, la réaction d’Abel Djohoré').lvl, 'ok');
  // Gardes : des hommes armés qui attaquent un élu, un domicile.
  assert.strictEqual(cls('Des hommes armés attaquent le domicile du maire de Kong').lvl, 'crit');
  assert.strictEqual(cls('Gunmen attack Ebonyi NDC senatorial candidate', '', 'NG').lvl, 'crit');
});

test('sport et loisirs dans le titre : niveau normal, rubrique dédiée, sauf incident', () => {
  assert.deepStrictEqual(cls('Football L2 / L’Africa cale à Yakro face à Don Koff mais reste un sérieux candidat à la montée'), { lvl: 'ok', cat: 'sport' });
  assert.deepStrictEqual(cls('Concert Tiakola à Abidjan : comment l’un des concerts les plus attendus à viré au fiasco'), { lvl: 'ok', cat: 'culture' });
  assert.deepStrictEqual(cls('Attécoubé : Le Festival Bonne Année revient les 8 et 9 janvier 2027, autour de la santé mentale'), { lvl: 'ok', cat: 'culture' });
  // Gardes : une bousculade au concert, des violences au stade restent des faits.
  assert.notStrictEqual(cls('Bousculade au concert de Tiakola à Abidjan : trois morts et des dizaines de blessés').lvl, 'ok');
  assert.notStrictEqual(cls('Football : affrontements entre supporters au stade de Yamoussoukro, un mort').lvl, 'ok');
  // « de concert avec » n'est pas un concert.
  assert.notStrictEqual(cls('L’armée agit de concert avec les chasseurs dozos contre les jihadistes à Kafolo').cat, 'culture');
});

test('un rapport sur les mariages précoces est un fait social, pas un fait politique élevé', () => {
  const r = cls('Mariages précoces et forcés : L’ONU alerte sur 650 millions de femmes et de filles concernées');
  assert.deepStrictEqual({ lvl: r.lvl, cat: r.cat }, { lvl: 'mod', cat: 'humanitaire' });
});

test('la famille d’événement suit le sens du titre (note de risques, Présentation 1, fiche)', () => {
  const fam = (titre, cat, resume) => Reperes.enjeuxSurete({ titre, cat, resume }).cle;
  assert.strictEqual(fam('Afrique: Mettre fin à la violence de genre en Afrique - 5 points à retenir du dialogue des 16 jours d’activisme', 'politique', 'Le gouvernement et le président de la commission ont salué…'), 'societe');
  assert.strictEqual(fam('Touba : Un camion de transport de marchandises fait une sortie de route et tue un couple dans le village de Fouenan'), 'accident');
  assert.strictEqual(fam('Tragédie sur l’axe Aboisso-Noé : Un camion écrase 2 véhicules et fait plusieurs morts à Sanhouman'), 'accident');
  assert.notStrictEqual(fam('Tensions au RHDP dans le Gôh : Yssouf Diabaté attaque, la réaction d’Abel Djohoré', 'politique'), 'attaque');
  assert.notStrictEqual(fam('Filière cacao / La Lidopa exige la publication des chèques de l’opération d’enlèvement des stocks résiduels', 'economique'), 'enlevement');
  assert.strictEqual(fam('Vavoua : Trafic de tramadol, exploitation des mineurs et soupçon de corruption, l’alerte est donnée'), 'trafic');
  assert.strictEqual(fam('« 15 bébés morts en 4 mois à Biantouo 2 » : Le ministère de la Santé dément la rumeur', 'humanitaire', 'épidémie sanitaire'), 'contexte');
  // Gardes : un vrai braquage, une vraie attaque, un vrai homicide.
  assert.strictEqual(fam('Braquage d’un transfert de fonds à Yopougon : deux blessés'), 'criminalite');
  assert.strictEqual(fam('Des hommes armés attaquent un poste de police à Téhini'), 'attaque');
  assert.strictEqual(fam('Un instituteur tué à la machette à Daloa'), 'homicide');
  // Le niveau du pays ne compte ni la querelle politique ni la violence numérique.
  assert.strictEqual(Reperes.compteDansNiveau({ titre: 'Tensions au RHDP dans le Gôh : Yssouf Diabaté attaque, la réaction d’Abel Djohoré' }), false);
  assert.strictEqual(Reperes.compteDansNiveau({ titre: 'Attaque numérique des femmes : WIMSAL signale 133 cas de violence numérique' }), false);
  assert.strictEqual(Reperes.compteDansNiveau({ titre: 'Des hommes armés attaquent un poste de police à Téhini' }), true);
});

test('Présentation 1 : la rubrique suit le fait, pas le maire ou le ministère cité', () => {
  const rub = (titre, cat) => rapport.rubriqueDe({ titre, cat });
  assert.strictEqual(rub('À Abengourou, deux marchés touchés par des incendies en trois jours, le maire envisage une plainte', 'politique'), 'securite');
  assert.strictEqual(rub('Lutte contre l’orpaillage illégal à Bondoukou : Le ministère des Eaux et Forêts installe un détachement de la BSSI', 'politique'), 'securite');
  assert.strictEqual(rub('Mariages précoces et forcés : L’ONU alerte sur 650 millions de femmes et de filles concernées', 'politique'), 'humanitaire');
  // Gardes : la politique reste en Politique.
  assert.strictEqual(rub('PDCI-RDA : La guerre ouverte de succession, le PPA-CI poursuit son offensive', 'politique'), 'politique');
  assert.strictEqual(rub('Manifestation anti 4e mandat', 'politique'), 'politique');
});

test('le lieu de survenance est un mot entier ou le lieu que le titre nomme', () => {
  assert.strictEqual(noyau.nomPresentDans('Man', 'Un camion fait plusieurs morts à Sanhouman'), false);
  assert.strictEqual(noyau.nomPresentDans('Man', 'Attaque d’un poste de police à Man'), true);
  assert.strictEqual(noyau.nomPresentDans('Kaya', 'Manifestation à Kayanza'), false);
  assert.strictEqual(noyau.nomPresentDans('Bouaké', 'incendie à bouake hier'), true);
  assert.strictEqual(noyau.lieuDuTitre('Tragédie sur l’axe Aboisso-Noé : Un camion écrase 2 véhicules et fait plusieurs morts à Sanhouman'), 'Sanhouman');
  assert.strictEqual(noyau.lieuDuTitre('Touba : Un camion de transport de marchandises fait une sortie de route'), 'Touba');
  // Gardes : un sigle, un pays, une personne ne sont pas des lieux.
  assert.strictEqual(noyau.lieuDuTitre('PDCI-RDA : La guerre ouverte de succession'), '');
  assert.strictEqual(noyau.lieuDuTitre('Afrique: Mettre fin à la violence de genre'), '');
  assert.strictEqual(noyau.lieuDuTitre('Hommage à Tidjane Thiam'), '');

  const ctx = bac(tranche('const VILLES_COMMUNES', '// ── Fenêtres d\'alerte'));
  ctx.PAYS_INFO = { CI: { capital: 'Yamoussoukro' } };
  const geo = (titre, corps) => ctx.detectGeo('CI', titre + ' ' + (corps || ''), titre);
  assert.strictEqual(geo('Tragédie sur l’axe Aboisso-Noé : Un camion écrase 2 véhicules et fait plusieurs morts à Sanhouman', 'Un camion remorque en provenance de Noé pour Aboisso a fait un grave accident').ville, 'Sanhouman');
  assert.strictEqual(geo('Attaque à Man : deux blessés').ville, 'Man');
  // Rien dans le texte : la capitale reste ESTIMÉE (la fiche ne l'affiche pas comme lieu).
  assert.strictEqual(geo('Côte d’Ivoire : la justice annule l’élection de Tidjane Thiam').estime, true);
});

test('même média republié, même montant au même lieu : un seul fait', () => {
  assert.strictEqual(noyau.republicationMemeSource(
    { title: 'Concert Tiakola à Abidjan : comment l’un des concerts les plus attendus à viré au fiasco' },
    { title: 'Tiakola à Abidjan : comment l’un des concerts les plus attendus a viré au fiasco' }), true);
  assert.strictEqual(noyau.republicationMemeSource(
    { title: 'Tragédie sur l’axe Aboisso-Noé : Un camion écrase deux véhicules et fait plusieurs morts à Sanhouman' },
    { title: 'Tragédie sur l’axe Aboisso-Noé : Un camion écrase 2 véhicules et fait plusieurs morts à Sanhouman' }), true);
  // Garde (règle du 26/11/2026) : une reformulation garde ses deux articles.
  assert.strictEqual(noyau.republicationMemeSource(
    { title: 'Attaque meurtrière contre un convoi militaire près de Tombouctou' },
    { title: 'Attaque meurtrière visant un convoi militaire près de Tombouctou' }), false);
  assert.strictEqual(noyau.articlesSontDoublons(
    { title: 'Homme mozambicain arrêté avec R3m de "fausses chaussures" à Mpumalanga' },
    { title: 'La police saisit de fausses baskets suspectées d’une valeur de R3m à Mpumalanga' }), true);
  // Garde : un autre montant, un autre fait.
  assert.strictEqual(noyau.articlesSontDoublons(
    { title: 'SAPS saisit R124m en fumées, produits contrefaits' },
    { title: 'La police saisit de fausses baskets suspectées d’une valeur de R3m à Mpumalanga' }), false);

  const { dedupliquerArticles } = exposer(bac(tranche('function dedupliquerArticles', '\nfunction attachConfidenceScores')), 'dedupliquerArticles');
  const art = (id, title) => ({ id, title, primary: 'linfodrome', score: 70, cy: 'CI', srcs: ['linfodrome'], crosses: ['linfodrome'], url: 'https://linfodrome/' + id });
  const out = dedupliquerArticles([
    art('a', 'Concert Tiakola à Abidjan : comment l’un des concerts les plus attendus à viré au fiasco'),
    art('b', 'Tiakola à Abidjan : comment l’un des concerts les plus attendus a viré au fiasco'),
  ]);
  assert.strictEqual(out.length, 1);
  assert.notStrictEqual(out[0].verified, true, 'une source ne se corrobore pas elle-même');
});

test('une traduction restée à moitié anglaise ne s’affiche pas', () => {
  assert.strictEqual(noyau.traductionInachevee('Kono Drug Abuse Crisis: Les victimes de Kush prennent dans les rues Amid Rehab Centre Fermeture', 'fr'), true);
  assert.strictEqual(noyau.traductionInachevee('Sierra Leone: Armoiries sur le plancher de la maison d’État Sparks Critique', 'fr'), true);
  // Gardes : des titres français avec un nom propre ou « police ».
  assert.strictEqual(noyau.traductionInachevee('Le président Joseph Sannoh appelé au barreau, admis comme avocat', 'fr'), false);
  assert.strictEqual(noyau.traductionInachevee('Rafles à Abidjan : La Police nationale répond à Mike Mignon et ouvre une enquête', 'fr'), false);
  assert.strictEqual(noyau.traductionInachevee('Mozambican man arrested', 'en'), false, 'la règle ne vise que le français');
});

test('note de risques : « Confirmé » à une seule source dit pourquoi', () => {
  const t0 = Date.UTC(2026, 11, 18, 12);
  const faits = [
    { titre: 'Côte d’Ivoire - Mise à jour des messages clés : la contraction des revenus agricoles', cy: 'CI', niveau: 'mod', cat: 'economique', ts: t0, cotation: 'confirme', nSources: 1, source: 'FEWS NET' },
    { titre: 'Côte d’Ivoire : la justice annule l’élection de Tidjane Thiam à la tête du PDCI-RDA', cy: 'CI', niveau: 'high', cat: 'politique', ts: t0, cotation: 'confirme', nSources: 9, source: 'AIP' },
  ];
  const n = Note.construire(faits, { pays: [{ cy: 'CI', nom: 'Côte d’Ivoire', niveau: 'jaune', libelle: 'JAUNE' }], debutMs: t0 - 6 * 86400000, finMs: t0, maintenantMs: t0 });
  // 24/12/2026 : un fait n'est écrit qu'une fois ; les deux sont ici marquants.
  assert.strictEqual(n.marquants.find((e) => /messages clés/.test(e.titre)).sources, 'source officielle');
  // 02/01/2027, YORO : « ne plus citer le nombre de sources ».
  assert.strictEqual(n.marquants.find((e) => /Thiam/.test(e.titre)).sources, '');
  assert.strictEqual(n.etat.length, 0);
});

test('note de risques : les exemples des captures ne portent plus un risque qui n’est pas le leur', () => {
  const t0 = Date.UTC(2026, 11, 18, 12);
  const f = (titre, niveau, cat, resume) => ({ titre, resume, cy: 'CI', niveau, cat, ts: t0, cotation: 'probable', nSources: 1 });
  const n = Note.construire([
    f('Afrique: Mettre fin à la violence de genre en Afrique - 5 points à retenir du dialogue des 16 jours d’activisme', 'high', 'politique', 'Le gouvernement a salué…'),
    f('Touba : Un camion de transport de marchandises fait une sortie de route et tue un couple dans le village de Fouenan', 'high', 'securite'),
    f('Tensions au RHDP dans le Gôh : Yssouf Diabaté attaque, la réaction d’Abel Djohoré', 'high', 'politique'),
    f('Filière cacao / La Lidopa exige la publication des chèques de l’opération d’enlèvement des stocks résiduels', 'mod', 'economique'),
    f('Vavoua : Trafic de tramadol, exploitation des mineurs et soupçon de corruption, l’alerte est donnée', 'mod', 'securite'),
    f('« 15 bébés morts en 4 mois à Biantouo 2 » : Le ministère de la Santé dément la rumeur', 'high', 'humanitaire', 'Une épidémie sanitaire…'),
  ], { pays: [{ cy: 'CI', nom: 'Côte d’Ivoire', niveau: 'jaune', libelle: 'JAUNE' }], debutMs: t0 - 6 * 86400000, finMs: t0, maintenantMs: t0 });
  const cles = n.risques.map((r) => r.cle);
  for (const k of ['attaque', 'enlevement', 'homicide', 'naturel', 'criminalite', 'politique']) assert.ok(!cles.includes(k), 'risque « ' + k + ' » tiré d’un exemple qui n’en est pas un');
  assert.ok(cles.includes('accident') && cles.includes('trafic'));
});

test('fiche pays : sport, loisirs et bilans d’institution ne sont pas listés, un incident l’est', () => {
  const ctx = bac(tranche('const SINISTRE_RE', 'function estActiviteInstitutionnelle'),
    tranche('const BILAN_INSTITUTIONNEL_RE', 'function antiHalluFilter'));
  vm_agression(ctx);
  const hs = (title, level, cat) => ctx.horsSujetSurete({ title, level: level || 'ok', cat: cat || 'divers' });
  assert.strictEqual(hs('Football L2 / L’Africa cale à Yakro face à Don Koff'), true);
  assert.strictEqual(hs('Les concerts, une économie ivoirienne qui se porte bien pendant les fêtes'), true);
  assert.strictEqual(hs('Toulépleu : Le Conseil régional du Cavally affiche un taux de réalisation de 92% de ses engagements'), true);
  assert.strictEqual(hs('SLFA lance une recherche nationale de talents de football féminin U17', 'ok', 'sport'), true);
  // Gardes.
  assert.strictEqual(hs('Rafles à Abidjan : La Police nationale répond à Mike Mignon et ouvre une enquête', 'ok', 'securite'), false);
  assert.strictEqual(hs('Bousculade au concert : trois morts', 'high', 'securite'), false);
});
function vm_agression(ctx) {
  // AGRESSION_RE vit plus haut dans la page, avec ACCIDENT_RE.
  const src = tranche('const AGRESSION_RE', 'function estAccident');
  require('node:vm').runInContext(src + '\nthis.AGRESSION_RE = AGRESSION_RE;', ctx);
}

// ── Chronologie 30 jours de la fiche pays (banc du 21/12/2026) ──────────────
// Après les corrections, la chronologie montrait encore « Critique » pour
// l'accident de Sanhouman, deux fois (« 2 véhicules » / « deux véhicules »),
// et pour une question d'opinion de Lebanco : elle relit le cumul mensuel,
// versé avec les niveaux d'avant.
test('le rejeu du cumul applique les nouveaux plafonds, et seulement eux', () => {
  const c = exposer(bac(tranche('const CK_CRIT', '//  FIABILITÉ & ANTI-HALLUCINATION')), 'niveauRejoue');
  const sanhouman = 'Tragédie sur l’axe Aboisso-Noé : Un camion écrase deux véhicules et fait plusieurs morts à Sanhouman';
  assert.strictEqual(c.niveauRejoue(sanhouman, '', 'crit', 'CI', 'securite'), 'high');
  assert.strictEqual(c.niveauRejoue('Immigration clandestine : et si le pillage de nos richesses poussait nos jeunes vers la mort ?', '', 'crit', 'CI'), 'ok');
  assert.strictEqual(c.niveauRejoue('Attaque numérique des femmes : WIMSAL signale 133 cas de violence numérique', '', 'crit', 'SL'), 'ok');
  // Le cumul garde le titre d'origine, en anglais (Sierraloaded).
  assert.notStrictEqual(c.niveauRejoue('Women Under Digital Attack: WIMSAL Flags 133 Cases of Digital Abuse', 'Women in the Media Sierra Leone (WIMSAL) has raised concerns over the growing prevalence of technology-facilitated gender-based violence', 'crit', 'SL'), 'crit');
  assert.strictEqual(c.niveauRejoue('Gunmen attack Ebonyi NDC senatorial candidate', '', 'crit', 'NG'), 'crit');
  // Une cyberattaque contre des banques garde son niveau versé.
  assert.strictEqual(c.niveauRejoue('Six arrested over cyber attacks on Ghana’s digital banking systems', '', 'crit', 'GH'), 'crit');
  assert.strictEqual(c.niveauRejoue('AIP /Violences conjugales en Côte d’Ivoire : la présidente de l’ONG Vivre Sans Violence appelle les femmes à briser le silence', '', 'high', 'CI'), 'mod');
  assert.strictEqual(c.niveauRejoue('Guiglo : Les 1ères pierres du siège du Conseil régional et de la Maison des Arts et de la Culture du Cavally posées', '', 'high', 'CI'), 'mod');
  // Gardes : une vraie attaque, un vrai trafic gardent leur niveau versé.
  assert.strictEqual(c.niveauRejoue('Des hommes armés attaquent le domicile du maire de Kong', '', 'crit', 'CI'), 'crit');
  assert.strictEqual(c.niveauRejoue('Vavoua : Trafic de tramadol, exploitation des mineurs et soupçon de corruption, l’alerte est donnée', '', 'high', 'CI'), 'high');
  // Le rejeu ne fait jamais monter : un fait versé MODÉRÉ reste MODÉRÉ.
  assert.strictEqual(c.niveauRejoue(sanhouman, '', 'mod', 'CI'), 'mod');
});

test('la chronologie ne liste qu’une fois la même dépêche reprise sous un titre à peine différent', () => {
  const CHRONO = tranche("// CHRONOLOGIE 30 JOURS D'UN PAYS", '// FIN CHRONOLOGIE 30 JOURS');
  const TRI = tranche('// TRI DU TABLEAU DES ALERTES', 'async function renderAlertTable(scores) {');
  const c = exposer(bac(TRI, CHRONO), 'chronologie30Jours');
  const maintenant = Date.UTC(2026, 11, 21, 9);
  const faits = [
    { titre: 'Tragédie sur l’axe Aboisso-Noé : Un camion écrase deux véhicules et fait plusieurs morts à Sanhouman', niveau: 'high', publieMs: Date.UTC(2026, 11, 20, 7), url: 'https://l.ci/a' },
    { titre: 'Tragédie sur l’axe Aboisso-Noé : Un camion écrase 2 véhicules et fait plusieurs morts à Sanhouman', niveau: 'high', publieMs: Date.UTC(2026, 11, 20, 8), url: 'https://l.ci/b' },
    // Garde : deux faits distincts du même jour restent deux.
    { titre: 'Bouna : deux morts dans une attaque contre un poste de gendarmerie', niveau: 'crit', publieMs: Date.UTC(2026, 11, 20, 9), url: 'https://l.ci/c' },
  ];
  const r = c.chronologie30Jours([], faits, maintenant);
  assert.strictEqual(r.nbFaits, 2);
});

test('« et si … ? » est une question d’opinion ; une première pierre, une cérémonie', () => {
  assert.strictEqual(cls('Immigration clandestine : et si le pillage de nos richesses poussait nos jeunes vers la mort ?').lvl, 'ok');
  assert.strictEqual(cls('Guiglo : Les 1ères pierres du siège du Conseil régional et de la Maison des Arts et de la Culture du Cavally posées').lvl, 'mod');
  // Gardes : « et si » sans point d'interrogation, une attaque contre un siège.
  assert.strictEqual(cls('Kong : et si les assaillants revenaient, les habitants fuient après l’attaque qui a fait trois morts').lvl, 'crit');
  assert.ok(['crit', 'high'].includes(cls('Des individus armés incendient le siège du Conseil régional à Guiglo').lvl));
});

// ── Agenda partagé et abonnement Google Agenda (22/12/2026) ─────────────────
// Sept événements importés le 21/12 dans le Google Agenda de YORO portaient
// pour titre « Texte en anglais — traduction indisponible pour le moment
// (Namibie) ». Règle de YORO : une actu qu'on ne peut pas traduire ne
// s'affiche pas.
test('agenda partagé : un titre non traduit ne sort ni dans le fichier, ni dans le message, ni dans l’abonnement', () => {
  const P = require('../../web/js/partage-agenda.js');
  const ev = (title, extra) => Object.assign({ title, day: '25', month: 'Déc', year: '2026', pays: 'Malawi', code: 'MW', status: 'planifie' }, extra || {});
  const liste = [
    ev('Texte en anglais — traduction indisponible pour le moment'),
    ev('English text — translation unavailable right now'),
    ev('Traduction en cours…'),
    ev('Rassemblement de campagne de l’APC à Kano', { desc: 'Texte en anglais — traduction indisponible pour le moment', code: 'NG', pays: 'Nigeria' }),
  ];
  const o = { lang: 'fr', marque: 'SentiqS', maintenant: Date.UTC(2026, 11, 22) };
  const ics = P.ics(liste, o);
  assert.strictEqual((ics.match(/BEGIN:VEVENT/g) || []).length, 1);
  assert.ok(!/indisponible|unavailable|Traduction en cours/.test(ics));
  assert.ok(ics.includes('Kano'));
  assert.strictEqual(P.lignesTableau(liste, o).lignes.length, 1);
  assert.ok(!/indisponible/.test(P.message(liste, o)));
  assert.strictEqual(P.fluxAbonnement(liste, { maintenant: Date.UTC(2026, 11, 22) }).nombre, 1);
});

test('l’écran de l’Agenda et son partage écartent un titre non traduit', () => {
  const { HTML } = require('./_bac.js');
  const i = HTML.indexOf('await preTraduireRapport(filt.filter(e => !e._calendrier)');
  assert.ok(i > 0);
  assert.ok(HTML.slice(i, i + 600).includes("filt = filt.filter(e => e._calendrier || actuLisible({ title: e.title }))"));
  const j = HTML.indexOf('function _entreePartageAgenda(e)');
  assert.ok(HTML.slice(j, j + 900).includes("lisibleIci(e.title)"));
});

// Agenda : seulement des rendez-vous programmés, dans le pays.
// Audit du 18/12/2026 (YORO : « l'agenda de SentiqS est erroné et relate des
// actus non programmées qui n'ont pas leur place dans l'agenda »). Les titres
// ci-dessous sont ceux du tableau de bord public le soir du 18/12/2026.
// Chaque test a été vu échouer sur le code d'avant.
const test = require('node:test');
const assert = require('node:assert');
const { tranche, bac } = require('./_bac');
const C = require('../../web/js/calendrier-foules.js');

const PUB = Date.UTC(2026, 11, 18, 10);
const jour = (ms) => new Date(ms).toISOString().slice(0, 10);

function monterDetection() {
  const ctx = bac(
    "function normaliserAccents(s){return String(s||'').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');}",
    tranche('const EVENT_PLANIFIE_KW', '// ═══'),
    tranche('const _MOTS_AGENDA_RE', '// ═══'),
    'this.T = typeEvenementDetecte; this.A = estAnnonceAgenda;'
  );
  ctx.SentiqCalendrier = C;
  // Même condition que la page pour poser a._estAgenda.
  return (titre, corps) => ctx.T(titre + ' ' + (corps || ''), titre) !== null && ctx.A(titre, corps, PUB);
}

test('un mot d’agenda sans date écrite reste une actu du Flux', () => {
  const agenda = monterDetection();
  assert.strictEqual(agenda("Tunisie: Bizerte ouvre les portes de son festival pour l'enfance - Le théâtre devient un terrain de jeu",
    'Le festival accueille depuis hier les écoles de la ville.'), false);
  assert.strictEqual(agenda('Zimbabwe: Diaspora Insurance Headlines Zimbabwe Diaspora Homecoming Celebration Awards',
    'The insurer announced it will sponsor the awards.'), false);
});

test('un rendez-vous tenu à l’étranger n’entre pas à l’agenda du pays', () => {
  const agenda = monterDetection();
  assert.strictEqual(agenda('Madagascar: Foire de Noël ART et Gastronomie - Edenia fera rayonner le chocolat malgache à Paris',
    'La marque sera présente du 19 au 21 décembre.'), false);
  assert.strictEqual(agenda('Madagascar: Savoir-faire - Edenia mise en vitrine à la Foire de Noël ART et Gastronomie',
    'Rendez-vous le 19 décembre à Paris.'), false);
  assert.strictEqual(C.lieuEtranger('Festival à Porto-Novo le 20 décembre'), false, 'Porto-Novo est au Bénin');
  assert.strictEqual(C.lieuEtranger('Le chef de canton intronisé le 20 décembre'), false);
  assert.strictEqual(C.lieuEtranger('Forum des investisseurs en France le 20 décembre'), true);
});

test('un rendez-vous daté dans le pays entre à l’agenda, à sa date', () => {
  const agenda = monterDetection();
  assert.strictEqual(agenda('Togo: Festival de mode en décembre', 'Lomé accueillera le 19 décembre un festival de mode.'), true);
  assert.strictEqual(jour(C.annonceAgenda('Togo: Festival de mode en décembre', 'Lomé accueillera le 19 décembre un festival de mode.', PUB).debutMs), '2026-12-19');
  assert.strictEqual(agenda('Infirmiers : un rassemblement national prévu le 5 janvier à Rabat', ''), true);
});

test('la date de la dépêche et le compte rendu d’un fait passé ne datent pas un rendez-vous', () => {
  assert.strictEqual(C.annonceAgenda('Grand concert de fin d’année', 'Lomé, 18 déc. (ATOP) - Le public a répondu présent.', PUB), null);
  assert.strictEqual(C.annonceAgenda('Grand concert de fin d’année', 'Dakar, le 18 décembre 2026 — Le public a répondu présent.', PUB), null);
  assert.strictEqual(C.annonceAgenda('Le festival s’est tenu le 12 décembre au stade', '', PUB), null);
  const d = C.annonceAgenda('Sommet régional', 'Lomé, 18 déc. (ATOP) - Le sommet se tiendra le 22 décembre à Lomé.', PUB);
  assert.strictEqual(jour(d.debutMs), '2026-12-22');
  const enCours = C.annonceAgenda('Biennale de Dakar', 'Du 19 novembre au 19 décembre 2026.', PUB);
  assert.ok(enCours, 'un événement en cours à la parution reste à l’agenda');
});

test('les lignes déjà partagées sans rendez-vous daté sortent aussi de l’agenda affiché', () => {
  const ctx = bac(
    tranche('const MOIS_IDX = {', 'function _agendaSortKey('),
    tranche('const AGENDA_INCIDENT_RE', '// Familles lues aussi dans le CORPS'),
    tranche('function agendaAJour(', 'function fermerAccesRapide('),
    'this.agendaAJour = agendaAJour;'
  );
  ctx.normaliserAccents = require('../../web/js/noyau.js').normaliserAccents;
  ctx.SentiqCalendrier = C;
  ctx.resolveAgendaCy = (cy) => cy;
  const ligne = (id, title, desc, extra) => Object.assign({ id, _detecteAuto: true, _ts: PUB, day: '18', month: 'Dec', year: '2026',
    hour: '10:00', status: 'planifie', cy: 'TG', title, desc }, extra || {});
  const liste = ctx.agendaAJour([
    ligne('bizerte', "Tunisie: Bizerte ouvre les portes de son festival pour l'enfance", ''),
    ligne('edenia', 'Madagascar: Foire de Noël ART et Gastronomie - Edenia fera rayonner le chocolat malgache à Paris', 'Le 19 décembre.'),
    ligne('mode', 'Togo: Festival de mode en décembre', 'Lomé accueillera le 19 décembre un festival de mode.'),
    ligne('agent-paris', 'Forum de la diaspora', 'Le 20 décembre à Paris.', { _agent: true, _finMs: PUB + 2 * 86400000, _ts: PUB + 2 * 86400000 }),
    { id: 'saisie', day: '24', month: 'Dec', year: '2026', title: 'Réveillon — saisie manuelle', desc: '', status: 'planifie', cy: 'CI' },
  ], PUB);
  assert.deepStrictEqual(liste.map((e) => e.id), ['mode', 'saisie']);
  assert.strictEqual(liste[0].day + liste[0].month, '19Dec');
});

// 18/12/2026, 22 h (YORO : « je ne vois pas le concert de Meiway qui a lieu
// demain à Abidjan »). Article de Linfodrome du 17/11/2026, 08:55.
const MEIWAY = 'Concerts : Meiwey annonce «Le bal impérial» qui va faire vibrer Abidjan les 12 et 19 décembre';
const PUB_MEIWAY = Date.UTC(2026, 10, 17, 8, 55);
const SOIR = Date.UTC(2026, 11, 18, 22);

test('« Concerts » au pluriel et « le bal » font un événement', () => {
  const ctx = bac(
    "function normaliserAccents(s){return String(s||'').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');}",
    tranche('const EVENT_PLANIFIE_KW', '// ═══'),
    tranche('const _MOTS_AGENDA_RE', '// ═══'),
    'this.T = typeEvenementDetecte;'
  );
  assert.strictEqual(ctx.T(MEIWAY, MEIWAY), 'concert');
  assert.strictEqual(ctx.T('Le grand bal de la Saint-Sylvestre au Plateau', 'Le grand bal de la Saint-Sylvestre au Plateau'), 'concert');
  assert.strictEqual(ctx.T('Le gouvernement ouvre une concertation', 'Le gouvernement ouvre une concertation'), null);
});

test('« les 12 et 19 décembre » : deux soirs, et la veille du second c’est le 19', () => {
  const d = C.annonceAgenda(MEIWAY, '', PUB_MEIWAY);
  assert.deepStrictEqual(d.jours.map(jour), ['2026-12-12', '2026-12-19']);
  assert.strictEqual(jour(C.prochainJour(d, SOIR).debutMs), '2026-12-19');
  assert.strictEqual(jour(C.prochainJour(d, Date.UTC(2026, 11, 1)).debutMs), '2026-12-12');
  const suite = C.dateAnnoncee('Forum les 25 et 26 novembre', PUB_MEIWAY);
  assert.ok(!suite.jours, 'deux jours qui se suivent restent une durée');
});

test('une annonce faite un mois avant reste à l’agenda jusqu’à la date', () => {
  assert.strictEqual(C.encoreAVenir(MEIWAY, '', PUB_MEIWAY, SOIR), true);
  assert.strictEqual(C.encoreAVenir(MEIWAY, '', PUB_MEIWAY, Date.UTC(2026, 11, 21)), false, 'passé le 19, elle sort');
  const { fusionnerAgenda } = require('../lib/agenda-firestore.js');
  const lignes = [
    { id: 'meiway', title: MEIWAY, texte: '', pub_date: new Date(PUB_MEIWAY).toISOString(), updated_at: new Date(PUB_MEIWAY).toISOString() },
    { id: 'vieux', title: 'Festival de mode le 20 novembre', texte: '', pub_date: new Date(PUB_MEIWAY).toISOString(), updated_at: new Date(PUB_MEIWAY).toISOString() },
  ];
  assert.deepStrictEqual(fusionnerAgenda(lignes, [], SOIR, 7 * 86400000).map((l) => l.id), ['meiway']);
});

test('les 54 pays : jour annoncé, « demain », week-end, ouverture du jour et routes fermées', () => {
  const vendredi = Date.UTC(2026, 11, 18, 9);
  const d = (t, e, type) => { const r = C.annonceAgenda(t, e || '', vendredi, type); return r && jour(r.debutMs); };
  assert.strictEqual(d('Tinubu’s campaign rally in Kano shifted to Saturday'), '2026-12-19');
  assert.strictEqual(d('Zanzibar girls’ football tournament kicks off on Saturday'), '2026-12-19');
  assert.strictEqual(d('Grand meeting de l’opposition demain à Conakry'), '2026-12-19');
  assert.strictEqual(d('Dancehall artist Ce’cile in Nairobi ahead of weekend concert'), '2026-12-19');
  assert.strictEqual(d('Tebboune inaugure la 34e édition de la Foire de la production algérienne'), '2026-12-18');
  assert.strictEqual(d('KURA Announces Closure of Three Nairobi Roads', '', 'travaux'), '2026-12-18');
  assert.strictEqual(d('KURA Announces Closure of Three Nairobi Roads'), null, 'hors travaux, pas de date devinée');
  assert.strictEqual(d('Le concert a eu lieu samedi dernier à Lomé'), null);
  assert.strictEqual(d('Hoziana Choir to host end-of-year concert'), null, 'à venir sans date : on ne devine pas');
});

test('banc des 54 pays : les rendez-vous datés que la détection ignorait', () => {
  const ctx = bac(
    "function normaliserAccents(s){return String(s||'').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');}",
    tranche('const EVENT_PLANIFIE_KW', '// ═══'),
    tranche('const _MOTS_AGENDA_RE', '// ═══'),
    'this.T = typeEvenementDetecte;'
  );
  const T = (x) => ctx.T(x, x);
  assert.strictEqual(T('2027: Opposition Parties to Hold Joint Rally in Kano'), 'meeting');
  assert.strictEqual(T('HoR session to be held next Monday and Tuesday (21-22 December) in Benghazi'), 'gouvernemental');
  assert.strictEqual(T('Rodrigues : les élections régionales fixées au 7 février 2027'), 'election');
  assert.strictEqual(T('American Rapper Rick Ross Set to Storm Freetown for First-Ever Sierra Leone Show'), 'concert');
  assert.strictEqual(T('Cotonou accueillera les Journées africaines de l’intelligence économique'), 'colloque');
  assert.strictEqual(T('Data shows inflation rising'), null);
  assert.strictEqual(T('Stocks rally as oil rises'), null);
});

// Vérification minutieuse du 18/12/2026 : relecture des 106 lignes retenues
// par le banc des 54 pays. Titres et extraits réels.
const VEN = Date.UTC(2026, 11, 18, 9), JEU = Date.UTC(2026, 11, 17, 9);
const date = (t, e, p, ty) => { const d = C.annonceAgenda(t, e, p, ty); return d ? jour(d.debutMs) : null; };

test('un compte rendu du jour même, au passé, n’est pas un rendez-vous', () => {
  assert.strictEqual(date('Conference in connection with National Law Week',
    'Asmara, 18 December 2026 – A conference organized by the Ministry of Justice was held today, 18 December, at', VEN), null);
  assert.strictEqual(date('Journée nationale Femme et Sport : les femmes veulent passer de la pratique aux postes de décision',
    'Conakry – La 16e édition de la Journée nationale Femme et Sport a été célébrée ce vendredi 18 décembre', VEN), null);
  assert.strictEqual(date('TOURNOI INTER-SERVICES DE LA PRÉSIDENCE DU FASO : l’Équipe n°7 remporte le trophée pour la 2e fois',
    '(Ouagadougou, 18 décembre 2026). La finale de la 2e édition du tournoi', VEN), null);
  assert.strictEqual(date('Communiqué du conseil des ministres du vendredi 18 décembre 2026',
    'Le Conseil des Ministres s’est réuni en session ordinaire, le vendredi 18 décembre 2026', VEN), null);
  assert.strictEqual(date('Finale du tournoi TBO à Diawala : les cadres restent mobilisés malgré le report du match',
    'Initialement prévue le vendredi 18 décembre 2026 au stade municipal de Diawala, la grande finale', VEN), null);
  // Annoncé la veille, au présent ou au futur : reste.
  assert.strictEqual(date('Le Niger célèbre, le vendredi 18 décembre, le 68ème anniversaire de la proclamation de la République',
    'Niamey, 17 déc (ANP) – Le Niger célèbre ce 18 décembre', JEU), '2026-12-18');
  assert.strictEqual(date('Thiès : La marche pacifique des aviculteurs, ce 18 décembre, finalement autorisée',
    'La marche pacifique, prévue ce vendredi', JEU), '2026-12-18');
});

test('« a annoncé ce jeudi » est le jeudi passé, pas le jeudi suivant', () => {
  assert.strictEqual(date('CAN 2025 : le TAS rejette le recours du Maroc contre un arbitre',
    'Le Tribunal arbitral du sport (TAS) a annoncé ce jeudi le rejet du recours déposé', VEN), null);
  assert.strictEqual(date('AFCON 2025: ICAS dismisses Morocco’s challenge against CAS arbitrator',
    'The ICAS Challenge Commission dismissed on Thursday the Royal Moroccan Football Federation', VEN), null);
  assert.strictEqual(date('Gabon/Assemblée nationale : les députés adoptent cinq projets de loi',
    'LIBREVILLE, 17 décembre 2026 (AGP) – Les députés ont adopté, ce jeudi, cinq projets de loi', VEN), null);
  assert.strictEqual(date('O Governo da Guiné-Bissau aprovou esta terça-feira (15/12) em Conselho de Ministros o Projeto', '', VEN), null);
  assert.strictEqual(date('Échecs - Championnat du pays - bronze historique',
    'Le championnat de Madagascar a rendu son verdict ce week-end', Date.UTC(2026, 11, 15, 9)), null);
  // « ce vendredi » écrit un vendredi : le jour même, pas la semaine suivante.
  assert.strictEqual(date('Compensation salariale 2027 : à quoi les salariés peuvent-ils s’attendre ?',
    'Le Conseil des ministres mauricien examinera ce vendredi la compensation salariale', VEN), '2026-12-18');
  // Au futur, le jour annoncé reste à venir.
  assert.strictEqual(date('Star to be laid to rest Thursday', 'He will be laid to rest on Thursday at BCA in Blantyre.', VEN), '2026-12-24');
  assert.strictEqual(date('Concert de X', 'Les organisateurs ont annoncé que le concert aura lieu ce samedi au stade', JEU), '2026-12-19');
});

test('l’ouverture racontée au passé d’un salon ou festival en cours le garde en cours', () => {
  assert.strictEqual(date('Gabon/Culture : ouverture de la 11e édition du Festival gabonais de la bande dessinée',
    'LIBREVILLE, 17 décembre 2026 (AGP) – La 11e édition du Festival s’est ouverte, ce jeudi', VEN), '2026-12-18');
  assert.strictEqual(date('Luanda accueille un Salon de l’innovation et de l’entrepreneuriat',
    '[ANGOP] Luanda -- Un Salon a ouvert ses portes ce jeudi à Luanda', VEN), '2026-12-18');
});

test('une ligne sans pays ou tenue dans un autre pays africain sort de l’agenda du pays', () => {
  assert.strictEqual(C.lieuAutrePays('Match Espérance – Petro Atlético : restrictions de circulation à Radès', 'AO'), true);
  assert.strictEqual(C.lieuAutrePays('Le Mali participe au Forum de la diaspora guinéenne à Conakry', 'ML'), true);
  assert.strictEqual(C.lieuAutrePays('Concert de Himra à Ebimpé', 'CI'), false);
  assert.strictEqual(C.lieuAutrePays('Après une date à Dakar, Himra en concert à Abidjan', 'CI'), false);
  const ctx = bac(
    tranche('const MOIS_IDX = {', 'function _agendaSortKey('),
    tranche('const AGENDA_INCIDENT_RE', '// Familles lues aussi dans le CORPS'),
    tranche('function agendaAJour(', 'function fermerAccesRapide('),
    'this.agendaAJour = agendaAJour;'
  );
  ctx.normaliserAccents = require('../../web/js/noyau.js').normaliserAccents;
  ctx.SentiqCalendrier = C;
  ctx.resolveAgendaCy = (cy) => (cy === 'INT' ? null : cy);
  const ligne = (id, cy, title, desc) => ({ id, _detecteAuto: true, _ts: VEN, day: '18', month: 'Dec', year: '2026',
    hour: '10:00', status: 'planifie', cy, title, desc });
  const lignes = ctx.agendaAJour([
    ligne('pl', 'INT', 'Premier League Matchday 15 Preview', 'Matches on Sunday, December 20, 2026'),
    ligne('rades', 'AO', 'Match Espérance – Petro Atlético : restrictions de circulation à Radès', 'Le match se joue le vendredi 18 décembre 2026'),
    ligne('himra', 'CI', 'Concert de Himra à Ebimpé', 'le samedi 26 décembre 2026, au stade'),
  ], VEN);
  assert.deepStrictEqual(lignes.map((e) => e.id), ['himra']);
});

test('une date d’effet, une échéance ou un report ne datent pas un rendez-vous', () => {
  assert.strictEqual(date('Compensation salariale 2027 : un soulagement, selon Suttyhudeo Tengur',
    'Le Conseil des ministres mauricien a approuvé une compensation salariale de 1 000 roupies entrant en vigueur le 1er janvier 2027', VEN), null);
  assert.strictEqual(date('Finale du tournoi TBO à Diawala : les cadres restent mobilisés malgré le report du match',
    'Initialement prévue le vendredi 18 décembre 2026 au stade municipal de Diawala, la finale se jouera à une date ultérieure', VEN), null);
  assert.strictEqual(date('Tchad - Festival Dary : derniers préparatifs et sécurité renforcée avant l’ouverture de la 8e édition',
    'À 48 heures de l’ouverture de la 8e édition du Festival Dary, les autorités ont validé les derniers dispositifs', JEU), null);
  // « Report: » en tête d'un titre anglais n'est pas un report.
  assert.strictEqual(date('Report: Burna Boy concert set for Lagos on December 26', '', VEN), '2026-12-26');
});

test('le temps se lit près de la date : le marqueur le plus proche l’emporte', () => {
  assert.strictEqual(date('Sport adapté - Mehmet Kiskaç dirigera la sélection lors du Championnat d’Afrique 2027',
    'Kiskaç restera à la tête de l’équipe pour le Championnat d’Afrique de la discipline, prévu en 2027, a annoncé ce mercredi à Luanda le Comité paralympique', VEN), null);
  assert.strictEqual(date('Algeria withdraws from hosting 2028 AFCON tournaments',
    'President Tebboune made the announcement during an interview with Algerian television on Wednesday.', VEN), null);
  assert.strictEqual(date('Kindia : le PEV renforce les capacités des formateurs sur les bonnes pratiques de vaccination',
    'La Coordination nationale du PEV a clôturé ce vendredi, 18 décembre 2026, un atelier de formation qui sera suivi d’autres', VEN), null);
  assert.strictEqual(date('A preparação do 13.º Congresso da Frelimo', 'O balanço positivo da visita à província de Sofala, apresentado no domingo,…', VEN), null);
  assert.strictEqual(date('Commune urbaine de Toliara - Une cérémonie d’investiture du PDS',
    'Le PDS de la commune urbaine de Toliara sera investi officiellement samedi prochain.', VEN), '2026-12-19');
});

test('« le premier salon méditerranéen du livre … ouvre ses portes » entre à l’agenda', () => {
  const agenda = monterDetection();
  assert.strictEqual(agenda('Sfax : le premier salon méditerranéen du livre et de l’édition ouvre ses portes [Vidéo]', ''), true);
});

test('un article qui explique (« Pourquoi célèbre-t-on Noël ? ») n’entre pas à l’agenda', () => {
  const agenda = monterDetection();
  assert.strictEqual(agenda('Pourquoi célèbre-t-on Noël ?', 'La fête est célébrée ce 25 décembre 2026.'), false);
});

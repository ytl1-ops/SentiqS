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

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

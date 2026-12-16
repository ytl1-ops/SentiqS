// Seules les actus qui peuvent réellement toucher la sûreté d'un pays font
// monter son niveau (demande de YORO du 15/12/2026). Voir compteDansNiveau
// (web/js/reperes-surete.js) et actuFaitLeNiveau / getLiveAlertEvents (page).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const R = require('../../web/js/reperes-surete.js');
const HTML = fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');

const COMPTENT = [
  'Des hommes armés tuent au moins 50 personnes dans le centre du Nigeria',
  'Un camion saute sur un engin explosif, dix personnes tuées près de Sévaré',
  'Kogi School Attack: Police confirm 25 students abducted',
  'Mob kills two, burns police vehicle in Kaduna',
  'Combats FRN-FARDC dans la Ruzizi : des milliers de déplacés',
  'Sénégal : ouverture d’une enquête après la mort d’un manifestant tué par balle à Yoff',
  'Braquage de 10 millions de FCFA à Sans-Fil',
  'Ataques terroristas deixam rasto de destruição em Nipepe',
  'Trois enfants tués, 280 bovins volés dans le raid de Rubkona',
  'Zambie : Évasion spectaculaire de 29 détenus',
  'Tentative de coup d’État à Cotonou : des tirs entendus',
];
const NE_COMPTENT_PAS = [
  'Accident à Bouira : deux morts et quatre blessés',
  'Naufrage au large de la Mauritanie : plus de 100 morts',
  'Alerte météo : 31 provinces en vigilance mardi',
  'Massacre de Thiaroye : la commémoration à Thiès',
  'Cinq Tanzaniens condamnés à mort pour le meurtre d’une fillette',
  'Le président ordonne une enquête sur les cyberattaques contre les banques',
  'Préavis de grève dans le transport routier : le ministre convoque les syndicats',
  'Noël - Pâtissiers et traiteurs en embuscade',
  'Biodiversité - Le trafic menace la survie des lémuriens',
  'UN warns drug money is fuelling violence across Africa',
  'Arrêt sur images : le combat contre le sida',
  'Gabon : une attaque d’éléphant coûte la vie à une employée',
  'Fédération de taekwondo : malgré les attaques, un nouveau sacre',
  'Bénin : un an après la tentative de putsch, où en est la procédure ?',
];

test('un incident de sûreté réel compte dans le niveau', () => {
  for (const t of COMPTENT) assert.strictEqual(R.compteDansNiveau({ titre: t }), true, t);
});

test('accident, procès, commémoration, météo, grève annoncée ou sens figuré ne comptent pas', () => {
  for (const t of NE_COMPTENT_PAS) assert.strictEqual(R.compteDansNiveau({ titre: t }), false, t);
});

test('la traduction française du titre suffit (titre source en arabe ou en anglais)', () => {
  assert.strictEqual(R.compteDansNiveau({ titre: 'هجوم مسلح', titreFr: 'Des hommes armés attaquent un poste de police' }), true);
  assert.strictEqual(R.compteDansNiveau({ titre: '', titreFr: '' }), false);
});

test('getLiveAlertEvents ne retient que les actus qui font le niveau', () => {
  const debut = HTML.indexOf('function getLiveAlertEvents(cy)');
  const bloc = HTML.slice(debut, HTML.indexOf('\n}\n', debut));
  assert.ok(bloc.length > 500 && bloc.includes('const candidats'), 'tranche vide');
  const filtre = bloc.slice(bloc.indexOf('const candidats'), bloc.indexOf(');', bloc.indexOf('const candidats')));
  assert.match(filtre, /actuFaitLeNiveau\(a\)/);
});

test('module absent : on compte comme avant, jamais une baisse silencieuse', () => {
  const debut = HTML.indexOf('function actuFaitLeNiveau(a)');
  assert.ok(debut > 0);
  const corps = HTML.slice(debut, HTML.indexOf('\n}\n', debut) + 2);
  const f = new Function('a', 'SentiqReperes', corps + '\nreturn actuFaitLeNiveau(a);');
  assert.strictEqual(f({ title: 'Accident : deux morts' }, undefined), true);
  assert.strictEqual(f({ title: 'Accident : deux morts' }, R), false);
});

test('les places comptées vont d’abord aux faits qui pèsent, puis au plus récent', () => {
  const debut = HTML.indexOf('function getLiveAlertEvents(cy)');
  const bloc = HTML.slice(debut, HTML.indexOf('\n}\n', debut));
  const tri = bloc.slice(bloc.indexOf('.sort('), bloc.indexOf('.slice(0, MAX_LIVE_EVENTS_PAR_PAYS)'));
  assert.match(tri, /WEIGHT_PAR_LEVEL_LIVE\[b\.level\]/);
  const cmp = eval('(function(){const WEIGHT_PAR_LEVEL_LIVE={crit:1,high:1,mod:0};return ' + tri.replace(/^\.sort\(/, '').replace(/\)\s*$/, '') + ';})()');
  const l = [{ level: 'mod', pubDate: 5 }, { level: 'crit', pubDate: 1 }, { level: 'high', pubDate: 3 }].sort(cmp);
  assert.deepStrictEqual(l.map(x => x.level), ['high', 'crit', 'mod']);
});

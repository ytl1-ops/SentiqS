'use strict';
// Partage de l'agenda (18/12/2026) : fichier calendrier, tableau, message,
// période, et branchement dans la page.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../../web/js/partage-agenda.js');

const J = 86400000;
const MAINTENANT = Date.UTC(2026, 11, 18, 23, 0); // 18 déc. 2026, 23 h UTC
const ev = (o) => Object.assign({ status: 'planifie', title: 'Événement', pays: 'Côte d\'Ivoire', drapeau: '🇨🇮', typeLibelle: 'Concert / Spectacle' }, o);

test('la date affichée fait foi, la fin vient de _finMs', () => {
  const e = { day: '19', month: 'Dec', year: '2026', _ts: Date.UTC(2026, 10, 17) };
  assert.strictEqual(P.debutJour(e), Date.UTC(2026, 11, 19));
  assert.strictEqual(P.finJour(e), Date.UTC(2026, 11, 19));
  const f = { day: '18', month: 'Dec', year: '2026', _finMs: Date.UTC(2026, 11, 23, 22) };
  assert.strictEqual(P.finJour(f), Date.UTC(2026, 11, 23));
  assert.strictEqual(P.debutJour({ _ts: Date.UTC(2027, 1, 7, 15) }), Date.UTC(2027, 1, 7));
});

test("« 00:00 » n'est pas une heure ; « 20h30 » en est une", () => {
  assert.strictEqual(P.heure({ hour: '00:00' }), null);
  assert.strictEqual(P.heure({ hour: '' }), null);
  assert.strictEqual(P.heure({ hour: '20h30' }), '2030');
  assert.strictEqual(P.heure({ hour: '9:05' }), '0905');
});

test('la période garde ce qui vient, écarte le passé et l\'achevé, dans l\'ordre des dates', () => {
  const liste = [
    ev({ title: 'Dans 40 jours', day: '27', month: 'Jan', year: '2027' }),
    ev({ title: 'Demain', day: '19', month: 'Dec', year: '2026' }),
    ev({ title: 'Hier', day: '17', month: 'Dec', year: '2026' }),
    ev({ title: 'En cours depuis lundi', day: '15', month: 'Dec', year: '2026', _finMs: Date.UTC(2026, 11, 20) }),
    ev({ title: 'Achevé', day: '20', month: 'Dec', year: '2026', status: 'acheve' }),
    ev({ title: 'Dans 6 jours', day: '24', month: 'Dec', year: '2026' }),
  ];
  assert.deepStrictEqual(P.filtrerPeriode(liste, 7, MAINTENANT).map(e => e.title), ['En cours depuis lundi', 'Demain', 'Dans 6 jours']);
  assert.deepStrictEqual(P.filtrerPeriode(liste, 30, MAINTENANT).map(e => e.title), ['En cours depuis lundi', 'Demain', 'Dans 6 jours']);
  assert.deepStrictEqual(P.filtrerPeriode(liste, null, MAINTENANT).map(e => e.title), ['En cours depuis lundi', 'Demain', 'Dans 6 jours', 'Dans 40 jours']);
});

test('le fichier calendrier suit la norme : journée entière, fin exclusive, lignes pliées, CRLF', () => {
  const e = ev({ id: 'x1', title: 'Concert de Meiway, Palais de la Culture; Treichville', day: '19', month: 'Dec', year: '2026',
    desc: 'Le bal impérial.\nDeuxième ligne', reco: 'Anticiper les embouteillages autour du Palais de la Culture de Treichville en soirée, prévoir des itinéraires de repli et des horaires décalés pour les équipes.', impact: 'moyen' });
  const t = P.ics([e], { lang: 'fr', maintenant: MAINTENANT, zone: 'Côte d\'Ivoire' });
  assert.ok(t.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'));
  assert.ok(t.endsWith('END:VCALENDAR\r\n'));
  assert.ok(t.includes('DTSTART;VALUE=DATE:20261219\r\n'));
  assert.ok(t.includes('DTEND;VALUE=DATE:20261220\r\n'), 'la fin d\'un événement d\'un jour est le lendemain (exclusive)');
  assert.ok(!/[^\r]\n/.test(t), 'pas de saut de ligne nu');
  for (const ligne of t.split('\r\n')) assert.ok(Buffer.byteLength(ligne, 'utf8') <= 75, 'ligne trop longue : ' + ligne);
  // Le dépliage rend le texte exact.
  const deplie = t.replace(/\r\n /g, '');
  assert.ok(deplie.includes('SUMMARY:Concert de Meiway\\, Palais de la Culture\\; Treichville (Côte d\'Ivoire)'));
  assert.ok(deplie.includes('Recommandation : Anticiper les embouteillages autour du Palais de la Culture de Treichville en soirée'));
  assert.ok(deplie.includes('Le bal impérial.\\nDeuxième ligne'));
});

test('un événement de plusieurs jours couvre jusqu\'à son dernier jour inclus', () => {
  const t = P.ics([ev({ title: 'Festival', day: '18', month: 'Dec', year: '2026', _finMs: Date.UTC(2026, 11, 23) })], { maintenant: MAINTENANT });
  assert.ok(t.includes('DTSTART;VALUE=DATE:20261218'));
  assert.ok(t.includes('DTEND;VALUE=DATE:20261224'));
});

test("une heure annoncée donne un événement à l'heure locale, sans fuseau inventé", () => {
  const t = P.ics([ev({ title: 'Meeting', day: '22', month: 'Dec', year: '2026', hour: '15:00' })], { maintenant: MAINTENANT });
  assert.ok(t.includes('DTSTART:20261222T150000\r\n'));
  assert.ok(!/DTSTART[^\r]*Z\r/.test(t), 'pas de Z : heure flottante');
});

test('le même événement garde le même identifiant (réimport = mise à jour, pas doublon)', () => {
  const a = ev({ id: 'agent-abc', day: '19', month: 'Dec', year: '2026' });
  assert.strictEqual(P.uid(a), P.uid(Object.assign({}, a, { title: 'Autre titre traduit' })));
  assert.notStrictEqual(P.uid(a), P.uid(ev({ id: 'agent-abd', day: '19', month: 'Dec', year: '2026' })));
});

test('la source et son lien ne sortent que pour qui a le droit de les voir', () => {
  const e = ev({ day: '19', month: 'Dec', year: '2026', src: 'Linfodrome', lien: 'https://www.linfodrome.com/x' });
  assert.ok(!P.ics([e], { maintenant: MAINTENANT }).includes('linfodrome'));
  assert.ok(!P.csv([e], {}).includes('Linfodrome'));
  assert.ok(P.ics([e], { maintenant: MAINTENANT, sources: true }).includes('URL:https://www.linfodrome.com/x'));
  assert.ok(P.csv([e], { sources: true }).includes('Linfodrome'));
});

test('le tableau s\'ouvre dans Excel en français : BOM, point-virgule, guillemets doublés', () => {
  const t = P.csv([ev({ title: 'Il a dit "non"; fin', day: '19', month: 'Dec', year: '2026', impact: 'faible', statutLibelle: 'Planifié' })], { lang: 'fr' });
  assert.ok(t.startsWith('\uFEFF"Début";"Fin";"Heure";"Pays"'));
  assert.ok(t.includes('"2026-12-19";"2026-12-19";"";"Côte d\'Ivoire";"Concert / Spectacle";"Planifié";"FAIBLE";"Il a dit ""non""; fin"'));
  assert.ok(P.csv([], { lang: 'en' }).startsWith('\uFEFF"Start","End"'));
});

test('le message groupe par date, garde la recommandation et compte ce qui ne tient pas', () => {
  const liste = [];
  for (let i = 0; i < 60; i++) liste.push(ev({ title: 'Événement numéro ' + i + ' avec un titre assez long pour remplir', day: '19', month: 'Dec', year: '2026', reco: 'Prévoir des itinéraires de repli.' }));
  const m = P.message(liste, { lang: 'fr', marque: 'SentiqS', zone: 'Côte d\'Ivoire', periode: '30', maintenant: MAINTENANT, signature: '\n— Équipe sûreté' });
  assert.ok(m.startsWith('SentiqS — Agenda sûreté\nCôte d\'Ivoire · 30 jours à venir · 60 événements\nAu 18 décembre 2026'));
  assert.ok(m.includes('📅 sam. 19 déc. — 🇨🇮 Côte d\'Ivoire · Concert / Spectacle\nÉvénement numéro 0'));
  assert.ok(m.includes('→ Prévoir des itinéraires de repli.'));
  assert.ok(m.length <= P.TEXTE_MAX + 200);
  assert.match(m, /\+ \d+ autres événements : envoyez le fichier calendrier ou le tableau pour la liste complète\./);
  assert.ok(m.endsWith('— Équipe sûreté'));
  const vide = P.message([], { lang: 'fr', maintenant: MAINTENANT });
  assert.ok(vide.includes('Aucun événement à venir sur ce périmètre et cette période.'));
});

test("un texte pas encore traduit ne part pas comme recommandation", () => {
  const m = P.message([ev({ day: '19', month: 'Dec', year: '2026', reco: 'Traduction en cours…' })], { maintenant: MAINTENANT });
  assert.ok(!m.includes('Traduction en cours'));
});

test('le lien Google Agenda porte les bonnes dates et reste court', () => {
  const u = P.lienGoogleAgenda(ev({ title: 'Concert de Meiway', day: '19', month: 'Dec', year: '2026', desc: 'x'.repeat(5000) }), { lang: 'fr' });
  assert.ok(u.startsWith('https://calendar.google.com/calendar/render?action=TEMPLATE&text=Concert%20de%20Meiway'));
  assert.ok(u.includes('&dates=20261219/20261220'));
  assert.ok(u.length < 2000, 'longueur ' + u.length);
});

test('nom de fichier lisible : périmètre, période, date', () => {
  assert.strictEqual(P.nomFichier({ zone: '🇨🇮 Côte d\'Ivoire', periode: '30', maintenant: MAINTENANT }, 'ics'), 'SentiqS_Agenda_Cote-d-Ivoire_30j_2026-12-18.ics');
  assert.strictEqual(P.nomFichier({ periode: 'tout', maintenant: MAINTENANT }, 'csv'), 'SentiqS_Agenda_tout_2026-12-18.csv');
});

test('la page charge le module à la demande et branche le partage sur ce que l\'Agenda affiche', () => {
  const html = fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');
  assert.ok(html.includes("agenda: [['js/partage-agenda.js', 'SentiqPartageAgenda']]"), 'chargé à la première visite de l’Agenda');
  assert.ok(html.includes("chargerModule('agenda').then(() => renderAgenda())"));
  assert.ok(/async function agendaRenduPourAbonnements\(\) \{\n  await chargerModule\('agenda'\);/.test(html), 'la collecte le charge aussi');
  assert.ok(html.includes('onclick="toggleShareMenuAgenda(event)"'), 'bouton Partager dans la barre de l\'Agenda');
  assert.ok(/_agendaAffiche = \{ liste: filt, zone: libelleZone \};/.test(html), 'renderAgenda retient la liste filtrée');
  assert.ok(html.includes('toggleMenuAjoutAgenda(event,'), 'chaque événement a « Ajouter à mon agenda »');
  for (const f of ['function toggleShareMenuAgenda(', 'function envoyerAgendaCanal(', 'function ajouterEvenementAgendaPerso(', 'function _entreePartageAgenda(']) {
    assert.ok(html.includes(f), f);
  }
  // Les sources restent soumises au même droit que partout ailleurs.
  assert.ok(/sources: sourcesVisibles\(\)/.test(html));
});

test('les icônes du partage de l\'agenda existent dans le sous-ensemble servi', () => {
  const html = fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '../../web/css/icones.css'), 'utf8');
  const debut = html.indexOf('PARTAGE DE L\'AGENDA DEPUIS LE MODULE AGENDA');
  const fin = html.indexOf('// ── Vue Calendrier de l\'Agenda', debut);
  assert.ok(debut > 0 && fin > debut);
  const icones = new Set((html.slice(debut, fin).match(/ti-[a-z0-9-]+/g) || []));
  icones.add('ti-share-2');
  for (const i of icones) assert.ok(css.includes('.' + i + ':'), 'icône absente du sous-ensemble : ' + i);
});

test('Excel et CSV partagent les mêmes colonnes et les mêmes lignes', () => {
  const liste = [ev({ title: 'A', day: '19', month: 'Dec', year: '2026', hour: '20h30' }), ev({ title: 'B', day: '24', month: 'Dec', year: '2026', _finMs: Date.UTC(2026, 11, 26) })];
  const t = P.lignesTableau(liste, { lang: 'fr' });
  assert.deepStrictEqual(t.tete.slice(0, 4), ['Début', 'Fin', 'Heure', 'Pays']);
  assert.deepStrictEqual(t.lignes.map(l => l.slice(0, 3)), [['2026-12-19', '2026-12-19', '20:30'], ['2026-12-24', '2026-12-26', '']]);
  assert.strictEqual(P.csv(liste, { lang: 'fr' }).trim().split('\r\n').length, 1 + t.lignes.length);
});

test('le menu de partage de l\'Agenda propose Message, Excel, Google Agenda / Outlook et CSV', () => {
  const html = fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');
  // Depuis le 27/12/2026, la liste passe par la fenêtre de partage unique.
  for (const f of ["const formatsAgenda = ['texte', 'xlsx', 'ics', 'csv']", "xlsx: 'Excel'", "'Google Agenda / Outlook'", "csv: 'CSV'"]) assert.ok(html.includes(f), f);
  assert.ok(/chargerBibliotheque\('xlsx'\)[\s\S]{0,400}P\.lignesTableau\(liste, o\)/.test(html), 'le classeur Excel part des mêmes lignes que le CSV');
});

test('sécurité : une cellule qui commence comme une formule ne peut pas s\'exécuter dans Excel', () => {
  const piege = ev({ title: '=HYPERLINK("http://x.test","Cliquez")', desc: '+cmd|\' /C calc\'!A0', reco: '@SUM(1)', day: '19', month: 'Dec', year: '2026' });
  const t = P.lignesTableau([piege], { lang: 'fr' });
  assert.strictEqual(t.lignes[0][7], '\'=HYPERLINK("http://x.test","Cliquez")');
  assert.strictEqual(t.lignes[0][8], '\'+cmd|\' /C calc\'!A0');
  assert.strictEqual(t.lignes[0][9], '\'@SUM(1)');
  assert.ok(P.csv([piege], {}).includes('"\'=HYPERLINK(""http://x.test"",""Cliquez"")"'));
  assert.strictEqual(t.lignes[0][0], '2026-12-19', 'les dates restent des dates');
  assert.strictEqual(P.celluleSure('-5 % de trafic'), '\'-5 % de trafic');
  assert.strictEqual(P.celluleSure('Concert'), 'Concert');
});

test('sécurité : un titre piégé ne casse pas le fichier calendrier ni le message', () => {
  const piege = ev({ title: 'Fête\r\nEND:VEVENT\r\nBEGIN:VEVENT\u202Egnp.exe', day: '19', month: 'Dec', year: '2026' });
  const t = P.ics([piege], { maintenant: MAINTENANT });
  const lignes = t.split('\r\n');
  assert.strictEqual(lignes.filter(l => l === 'BEGIN:VEVENT').length, 1, 'un seul événement, l\'injection reste du texte');
  assert.strictEqual(lignes.filter(l => l === 'END:VEVENT').length, 1);
  assert.ok(!t.includes('\u202E'), 'caractère d\'inversion d\'écriture retiré');
  assert.ok(!P.message([piege], { maintenant: MAINTENANT }).includes('\u202E'));
});

test('sécurité : un lien de source douteux n\'entre pas dans les fichiers', () => {
  assert.strictEqual(P.lienSur('javascript:alert(1)'), '');
  assert.strictEqual(P.lienSur('https://a.test/x\r\nURL:https://b.test'), '');
  assert.strictEqual(P.lienSur('https://www.linfodrome.com/x'), 'https://www.linfodrome.com/x');
  const e = ev({ day: '19', month: 'Dec', year: '2026', src: 'X', lien: 'javascript:alert(1)' });
  assert.ok(!P.ics([e], { sources: true, maintenant: MAINTENANT }).includes('javascript'));
  assert.ok(!P.csv([e], { sources: true }).includes('javascript'));
});

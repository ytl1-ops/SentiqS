'use strict';
// Abonnement « Synchroniser avec Google Agenda » (19/12/2026) : fichier
// d'abonnement par compte, pays choisis, forfait payant relu dans le profil,
// aucune source, rien dans le dépôt public.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../../web/js/partage-agenda.js');
const { preparer, RAFRAICHIR_HEURES } = require('../lib/flux-agenda.js');

const RACINE = path.join(__dirname, '..', '..');
const MAINTENANT = Date.UTC(2026, 11, 19, 12, 0);
const JETON_A = 'a1'.repeat(16);
const JETON_B = 'b2'.repeat(16);
const ev = (o) => Object.assign({ status: 'planifie', title: 'Événement', pays: 'Côte d\'Ivoire', code: 'CI', typeLibelle: 'Concert', src: 'Abidjan.net', lien: 'https://exemple.org/a', surl: 'https://exemple.org/s' }, o);
const RENDU = [
  ev({ title: 'Festival à Abidjan', day: '27', month: 'Dec', year: '2026' }),
  ev({ title: 'Élection au Mali', code: 'ML', pays: 'Mali', day: '10', month: 'Jan', year: '2027' }),
  ev({ title: 'Marché à Dakar', code: 'SN', pays: 'Sénégal', day: '22', month: 'Dec', year: '2026' }),
  ev({ title: 'Fini il y a deux mois', day: '10', month: 'Oct', year: '2026' }),
  ev({ title: 'Fini la semaine passée', day: '12', month: 'Dec', year: '2026' }),
  ev({ title: 'Sans pays', code: '', day: '24', month: 'Dec', year: '2026' }),
];
const profil = (plan, x) => Object.assign({ status: 'active', role: 'user', data: { plan, createdAt: '2026-10-01T00:00:00Z' } }, x || {});
const ab = (uid, x) => ({ id: uid, data: Object.assign({ id: uid, uid, actif: true, pays: [], jeton: JETON_A }, x || {}) });

test('jeton : 32 caractères hexadécimaux, rien d\'autre', () => {
  assert.ok(P.jetonValide(JETON_A));
  assert.ok(!P.jetonValide('abc'));
  assert.ok(!P.jetonValide(JETON_A.toUpperCase()));
  assert.ok(!P.jetonValide('../' + JETON_A.slice(3)));
  assert.strictEqual(P.cheminFlux(JETON_A), 'agenda/flux/' + JETON_A + '.ics');
  assert.strictEqual(P.cheminFlux('../../index'), '');
});

test('pays : codes de deux lettres, sans doublon, liste vide = tous', () => {
  assert.deepStrictEqual(P.paysAbonnement(['ci', 'ML', 'CI', 'xx1', '', null, 'Mali']), ['CI', 'ML']);
  assert.deepStrictEqual(P.paysAbonnement('CI'), []);
  assert.strictEqual(P.paysAbonnement(Array.from({ length: 80 }, (_, i) => String.fromCharCode(65 + (i % 26)) + String.fromCharCode(65 + Math.floor(i / 26)))).length, 54);
});

test('entrées : pays choisis (tous = régionaux compris), à venir ou finies depuis moins de 30 jours, sans source', () => {
  const tous = P.entreesAbonnement(RENDU, [], MAINTENANT).map((e) => e.title);
  assert.deepStrictEqual(tous, ['Fini la semaine passée', 'Marché à Dakar', 'Sans pays', 'Festival à Abidjan', 'Élection au Mali']);
  const deux = P.entreesAbonnement(RENDU, ['CI', 'ML'], MAINTENANT).map((e) => e.title);
  assert.deepStrictEqual(deux, ['Fini la semaine passée', 'Festival à Abidjan', 'Élection au Mali']);
  P.entreesAbonnement(RENDU, [], MAINTENANT).forEach((e) => {
    assert.ok(!('src' in e) && !('lien' in e) && !('surl' in e));
  });
});

test('fichier d\'abonnement : délai de relecture, aucune source ni lien', () => {
  const f = P.fluxAbonnement(RENDU, { pays: ['SN'], maintenant: MAINTENANT, zone: 'SN', rafraichirHeures: 3 });
  assert.strictEqual(f.nombre, 1);
  const texte = f.ics.replace(/\r\n[ \t]/g, '');
  assert.match(texte, /\r\nREFRESH-INTERVAL;VALUE=DURATION:PT3H\r\n/);
  assert.match(texte, /\r\nX-PUBLISHED-TTL:PT3H\r\n/);
  assert.match(texte, /Marché à Dakar/);
  assert.ok(!/exemple\.org|Abidjan\.net/.test(texte), 'ni lien ni source');
  // Le partage ponctuel n'a pas d'en-tête de relecture.
  assert.ok(!/REFRESH-INTERVAL/.test(P.ics(RENDU, { maintenant: MAINTENANT })));
});

test('lien Google Agenda : adresse https en .ics seulement', () => {
  const u = 'https://sentiqs-235ce.web.app/agenda/flux/' + JETON_A + '.ics';
  assert.strictEqual(P.lienAbonnementGoogle(u), 'https://calendar.google.com/calendar/r?cid=' + encodeURIComponent('webcal://sentiqs-235ce.web.app/agenda/flux/' + JETON_A + '.ics'));
  assert.strictEqual(P.lienAbonnementGoogle('javascript:alert(1)//.ics'), '');
  assert.strictEqual(P.lienAbonnementGoogle('http://exemple.org/a.ics'), '');
});

test('job : un fichier par abonnement payant actif, à son adresse secrète', () => {
  const r = preparer({
    rendu: RENDU, maintenant: MAINTENANT,
    abonnements: [ab('paye', { pays: ['ML'] })],
    profils: { paye: profil('pro') },
  });
  assert.strictEqual(r.fichiers.length, 1);
  assert.strictEqual(r.fichiers[0].chemin, 'agenda/flux/' + JETON_A + '.ics');
  assert.match(r.fichiers[0].contenu, /Élection au Mali/);
  assert.ok(!/Festival/.test(r.fichiers[0].contenu));
  assert.match(r.fichiers[0].contenu, new RegExp('REFRESH-INTERVAL;VALUE=DURATION:PT' + RAFRAICHIR_HEURES + 'H'));
  assert.deepStrictEqual(r.etats.map((e) => [e.id, e.pret, e.nombre]), [['paye', true, 1]]);
});

test('job : forfait gratuit, compte suspendu, accès échu ou case décochée ne produisent rien', () => {
  const r = preparer({
    rendu: RENDU, maintenant: MAINTENANT,
    abonnements: [ab('gratuit', { jeton: '01'.repeat(16) }), ab('suspendu', { jeton: '02'.repeat(16) }), ab('echu', { jeton: '03'.repeat(16) }), ab('off', { actif: false, jeton: '04'.repeat(16) }), ab('sansprofil', { jeton: '05'.repeat(16) })],
    profils: {
      gratuit: profil('gratuit'),
      suspendu: profil('pro', { status: 'suspended' }),
      echu: profil('pro', { data: { plan: 'pro', accesJusquau: '2026-12-01' } }),
      off: profil('pro'),
    },
  });
  assert.strictEqual(r.fichiers.length, 0);
  assert.deepStrictEqual(r.etats.map((e) => [e.id, e.pret, e.raison]), [
    ['gratuit', false, 'forfait'], ['suspendu', false, 'compte_inactif'], ['echu', false, 'acces_expire'],
    ['off', false, 'inactif'], ['sansprofil', false, 'profil_absent'],
  ]);
});

test('job : jeton mal formé, jeton déjà pris ou document au nom d\'un autre sont écartés', () => {
  const r = preparer({
    rendu: RENDU, maintenant: MAINTENANT,
    abonnements: [ab('a'), ab('b'), ab('c', { jeton: '../etc' }), { id: 'd', data: { id: 'd', uid: 'a', actif: true, jeton: JETON_B } }],
    profils: { a: profil('pro'), b: profil('pro'), c: profil('pro'), d: profil('pro') },
  });
  assert.deepStrictEqual(r.fichiers.map((f) => f.chemin), ['agenda/flux/' + JETON_A + '.ics']);
  assert.deepStrictEqual(r.etats.map((e) => [e.id, e.pret, e.raison]), [['a', true, null], ['b', false, 'jeton'], ['c', false, 'jeton']]);
});

test('rien dans le dépôt public : dossier ignoré, robots, en-têtes, publication planifiée', () => {
  assert.match(fs.readFileSync(path.join(RACINE, '.gitignore'), 'utf8'), /^web\/agenda\/flux\/$/m);
  assert.match(fs.readFileSync(path.join(RACINE, 'web', 'robots.txt'), 'utf8'), /^Disallow: \/agenda\/flux\/$/m);
  const cfg = JSON.parse(fs.readFileSync(path.join(RACINE, 'firebase.json'), 'utf8'));
  const h = cfg.hosting.headers.find((x) => x.source === '/agenda/flux/**');
  assert.ok(h, 'en-têtes du flux');
  assert.ok(h.headers.some((x) => x.key === 'X-Robots-Tag' && /noindex/.test(x.value)));
  const wf = fs.readFileSync(path.join(RACINE, '.github', 'workflows', 'gh-pages-deploy.yml'), 'utf8');
  assert.match(wf, /schedule:\s*\n\s*- cron: '17 \*\/3 \* \* \*'/);
  assert.strictEqual((wf.match(/node scripts\/flux-agenda\.js web/g) || []).length, 2, 'Pages et Firebase');
  assert.match(wf, /indexnow\.js/);
  assert.match(wf, /github\.event_name != 'schedule'[\s\S]*indexnow\.js/);
});

test('règles Firestore : abonnement activable par un forfait payant seulement, état écrit par le job seul', () => {
  const regles = fs.readFileSync(path.join(RACINE, 'firebase', 'firestore.rules'), 'utf8');
  assert.match(regles, /match \/agenda_abonnements\/\{uid\}/);
  assert.match(regles, /request\.resource\.data\.actif == false \|\| limiteBulletins\(\) > 0/);
  assert.match(regles, /d\.jeton\.matches\('\^\[a-f0-9\]\{32\}\$'\)/);
  assert.match(regles, /match \/agenda_abonnements_etat\/\{id\} \{[\s\S]*?allow write: if false;/);
});

test('page : case, choix des pays et branchement', () => {
  const html = fs.readFileSync(path.join(RACINE, 'web', 'SentiqS_Web.html'), 'utf8');
  assert.match(html, /id="agSyncCase"[^>]*onchange="basculerSyncAgenda\(this\.checked\)"/);
  assert.match(html, /toggleMenuPaysSync\(event\)/);
  assert.match(html, /function agendaRenduPourAbonnements\(/);
  assert.match(html, /from\('agenda_abonnements'\)\.upsert/);
  const job = fs.readFileSync(path.join(RACINE, 'scripts', 'collecte-planifiee.js'), 'utf8');
  assert.match(job, /agendaRenduPourAbonnements/);
  assert.match(job, /cle: 'agenda_rendu'/);
});

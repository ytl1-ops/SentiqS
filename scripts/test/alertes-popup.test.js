// Fenêtres d'alerte « vue pro » — 19/12/2026 (YORO : « Révise et donne une
// vue pro des pop-up d'alerte info ou de flash info »).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../../web/js/alertes-popup.js');

const H = Date.now();
const art = (id, level, cy, titre, h) => ({ id, level, cy, title: titre || ('Titre ' + id), pubDate: H - (h || 1) * 3600e3 });
const opts = (vus, surete) => ({
  estRecent: (a) => H - a.pubDate < 36 * 3600e3,
  faitNiveau: (a) => (surete ? surete(a) : true),
  dejaVu: (id) => (vus || new Set()).has(id),
});

test('seuls les faits de sûreté critiques ou élevés s’annoncent un par un', () => {
  const g = P.trier([
    art('a', 'crit', 'CI', 'Attaque armée à Kafolo'),
    art('b', 'high', 'BF', 'Enlèvement près de Djibo'),
    art('c', 'crit', 'SN', 'Naufrage au large de Dakar'),
    art('d', 'mod', 'ML', 'Réunion ministérielle'),
  ], opts(null, (a) => a.id !== 'c'));
  assert.deepStrictEqual(g.flash.map((a) => a.id), ['a']);
  assert.deepStrictEqual(g.alerte.map((a) => a.id), ['b']);
  assert.deepStrictEqual(g.infos.map((a) => a.id).sort(), ['c', 'd']);
});

test('un fait déjà annoncé, ancien ou en double ne revient pas', () => {
  const g = P.trier([
    art('a', 'crit', 'CI', 'Même titre'), art('b', 'crit', 'CI', 'même  titre'),
    art('c', 'crit', 'CI', 'Vieux', 48), art('d', 'crit', 'CI', 'Vu'),
  ], opts(new Set(['d'])));
  assert.deepStrictEqual(g.flash.map((a) => a.id), ['a']);
});

test('à l’ouverture : une seule carte de synthèse, pas un déferlement', () => {
  const g = P.trier([art('a', 'crit', 'CI'), art('b', 'high', 'BF'), art('c', 'mod', 'ML')], opts());
  const c = P.planifier(g, { premiere: true });
  assert.strictEqual(c.length, 1);
  assert.strictEqual(c[0].type, 'synthese');
  assert.strictEqual(P.planifier({ flash: [], alerte: [], infos: [art('c', 'mod', 'ML')] }, { premiere: true }).length, 0);
});

test('ensuite : trois cartes au plus, le reste en synthèse, les infos en une carte', () => {
  const liste = [1, 2, 3, 4, 5].map((i) => art('f' + i, i < 3 ? 'crit' : 'high', 'CI', 'Fait ' + i, i))
    .concat([art('i1', 'mod', 'ML', 'Info 1'), art('i2', 'mod', 'SN', 'Info 2')]);
  const c = P.planifier(P.trier(liste, opts()), {});
  assert.deepStrictEqual(c.map((x) => x.type), ['flash', 'flash', 'alerte', 'synthese', 'infos']);
  assert.strictEqual(c[3].alerte.length, 2);
  assert.strictEqual(c[4].infos.length, 2);
});

test('la carte échappe le texte des sources et ne montre ni image ni drapeau', () => {
  const h = P.carteHtml({ type: 'flash', pays: 'Côte d’Ivoire', heure: '11:05', titre: '<img src=x onerror=alert(1)>', ligne: 'Média', cotation: { cle: 'confirme', libelle: 'Confirmé' }, lien: 'Voir', lang: 'fr' });
  assert.doesNotMatch(h, /<img/);
  assert.match(h, /&lt;img/);
  assert.match(h, /class="ap-type">FLASH</);
  assert.match(h, /ap-cot-confirme">Confirmé/);
  assert.match(h, /class="notif-fermer ap-fermer" data-ap-fermer aria-label="Fermer"/);
  assert.match(P.carteHtml({ type: 'alerte', lang: 'en', titre: 't' }), />ALERT</);
});

test('la page charge le module et n’annonce plus une carte par actu et par source', () => {
  const page = fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');
  assert.match(page, /<script src="js\/alertes-popup\.js"><\/script>/);
  assert.doesNotMatch(page, /forEach\(a => pushToast\(a\)\)/);
  assert.strictEqual((page.match(/annoncerAlertes\(ALL\)/g) || []).length, 2, 'collecte et cache partagé');
});

// « Les pop-up doivent laisser un aperçu sur l'écran de verrouillage
// également » (YORO, 19/12/2026) : sur Android, seule une notification
// affichée par un service worker atteint l'écran de verrouillage.
test('les notifications système passent par un service worker qui ne met rien en cache', () => {
  const sw = fs.readFileSync(path.join(__dirname, '../../web/sw-notifications.js'), 'utf8');
  assert.doesNotMatch(sw, /addEventListener\('fetch'/);
  assert.doesNotMatch(sw, /caches\./);
  assert.match(sw, /notificationclick/);
  const page = fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');
  const i = page.indexOf('async function notifierSysteme(');
  const corps = page.slice(i, page.indexOf('\n}\n', i));
  assert.ok(corps.indexOf('showNotification') > 0 && corps.indexOf('showNotification') < corps.indexOf('new Notification'), 'service worker d’abord');
  assert.doesNotMatch(page, /new Notification\(`/);
  const j = page.indexOf('function notifierAlertesCritiquesWeb(');
  assert.match(page.slice(j, page.indexOf('\n}\n', j)), /actuFaitLeNiveau/);
  assert.match(page, /navigator\.serviceWorker\.register\('sw-notifications\.js'\)/);
});

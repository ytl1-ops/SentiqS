// Alertes appli fermée et Mes sites (20/12/2026, audit face aux grands outils).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const noyau = require('../../web/js/noyau.js');
const push = require('../lib/alertes-push.js');

const H = 3600 * 1000;
const MAINTENANT = Date.UTC(2026, 11, 20, 10, 0, 0);
const al = (id, x) => Object.assign({
  id, cy: 'CI', level: 'high', cat: 'securite', title: 'Attaque à Yopougon', analysis: '',
  primary: 'src1', pubDate: MAINTENANT - H,
  titres: { fr: 'Attaque à Yopougon', en: 'Attack in Yopougon' },
  pays: { fr: 'Côte d\'Ivoire', en: 'Ivory Coast' }, cotations: { fr: 'Confirmé', en: 'Confirmed' },
}, x || {});

test('Mes sites : mot entier, sans accents ni casse', () => {
  assert.strictEqual(noyau.siteConcerne({ title: 'ABIDJAN : barrage à Yopougon' }, ['San-Pédro', 'Yopougon']), 'Yopougon');
  assert.strictEqual(noyau.siteConcerne({ title: 'Attaque près de San Pedro' }, ['San-Pédro']), 'San-Pédro');
  assert.strictEqual(noyau.siteConcerne({ title: 'Les Abidjanais votent' }, ['Abidjan']), null);
  assert.strictEqual(noyau.siteConcerne({ title: 'Rien', analysis: 'Incident sur l\'axe Abidjan-Bouaké' }, ['Bouaké']), 'Bouaké');
  assert.deepStrictEqual(noyau.sitesDuCompte({ sitesAlerte: [' Abidjan ', 'abidjan', 'x', '', null, 'Bouaké'] }), ['Abidjan', 'Bouaké']);
  assert.strictEqual(noyau.sitesDuCompte({ sitesAlerte: Array(40).fill(0).map((_, i) => 'Site ' + i) }).length, noyau.SITES_MAX);
});

test('Mes sites seulement : les FLASH passent toujours, une ALERTE doit nommer un site', () => {
  const sites = ['Yopougon'];
  assert.strictEqual(noyau.alerteOuvrePourSites({ level: 'high', title: 'Grève à Korhogo' }, sites, true), false);
  assert.strictEqual(noyau.alerteOuvrePourSites({ level: 'high', title: 'Grève à Yopougon' }, sites, true), true);
  assert.strictEqual(noyau.alerteOuvrePourSites({ level: 'crit', title: 'Coup d\'État' }, sites, true), true);
  assert.strictEqual(noyau.alerteOuvrePourSites({ level: 'high', title: 'Grève à Korhogo' }, sites, false), true);
  assert.strictEqual(noyau.alerteOuvrePourSites({ level: 'high', title: 'Grève à Korhogo' }, [], true), true);
});

test('Alertes poussées : mêmes réglages que les fenêtres de la page', () => {
  const liste = [al('a'), al('b', { cy: 'ML' }), al('c', { level: 'crit' }), al('d', { primary: 'masquee' }), al('e', { level: 'mod' })];
  const ids = (r) => noyau.alertesPushPourCompte(liste, r).map((a) => a.id).sort();
  assert.deepStrictEqual(ids({}), ['a', 'b', 'c', 'd'], 'sans réglage : FLASH et ALERTES, jamais MODÉRÉ');
  assert.deepStrictEqual(ids({ paysAlerte: ['CI'] }), ['a', 'c', 'd'], 'pays d\'alerte');
  assert.deepStrictEqual(ids({ sourcesMasquees: ['masquee'], faitsMasques: ['a'] }), ['b', 'c'], 'masques');
  assert.deepStrictEqual(ids({ rythmeAlertes: 'resume' }), ['c'], 'résumé matin et soir : FLASH seuls');
  assert.deepStrictEqual(ids({ profilUsage: 'finance' }), ['c'], 'Finance : résumé par défaut');
  assert.deepStrictEqual(ids({ profilUsage: 'finance', rythmeAlertes: 'direct' }), ['c'], 'Finance : une ALERTE sûreté reste hors métier');
  assert.deepStrictEqual(ids({ sitesAlerte: ['Plateau'], alertesSitesSeulement: true }), ['c'], 'seulement près de mes sites');
});

test('Accès : compte actif, forfait payant ou essai en cours', () => {
  const j = (n) => new Date(MAINTENANT - n * 86400000).toISOString().slice(0, 10);
  assert.strictEqual(noyau.accesAlertesPush(null, MAINTENANT), false);
  assert.strictEqual(noyau.accesAlertesPush({ status: 'suspended', data: { plan: 'pro' } }, MAINTENANT), false);
  assert.strictEqual(noyau.accesAlertesPush({ status: 'active', data: { plan: 'pro' } }, MAINTENANT), true);
  assert.strictEqual(noyau.accesAlertesPush({ status: 'active', data: { plan: 'gratuit', createdAt: j(1) } }, MAINTENANT), true);
  assert.strictEqual(noyau.accesAlertesPush({ status: 'active', data: { plan: 'gratuit', createdAt: j(10) } }, MAINTENANT), false);
  assert.strictEqual(noyau.accesAlertesPush({ status: 'active', data: { plan: 'pro', accesJusquau: j(2) } }, MAINTENANT), false, 'coupure de l\'admin');
  assert.strictEqual(noyau.accesAlertesPush({ status: 'active', role: 'admin', data: {} }, MAINTENANT), true);
});

test('Messages : un fait seul ou un groupe, jamais dans une autre langue', () => {
  const un = noyau.messagesPush([al('a', { level: 'crit' })], 'fr');
  assert.deepStrictEqual(un.map((m) => m.titre), ['FLASH · Côte d\'Ivoire']);
  assert.strictEqual(un[0].corps, 'Attaque à Yopougon\nConfirmé');
  assert.strictEqual(un[0].tag, 'sentiqs-a', 'même tag que la notification de la page ouverte');
  const groupe = noyau.messagesPush([al('a'), al('b', { cy: 'ML', pays: { fr: 'Mali', en: 'Mali' } }), al('c')], 'en');
  assert.strictEqual(groupe.length, 1);
  assert.strictEqual(groupe[0].titre, '3 ALERTS · Ivory Coast, Mali');
  assert.strictEqual(groupe[0].vue, 'alertes');
  assert.deepStrictEqual(noyau.messagesPush([al('a', { titres: { fr: 'Attaque', en: null } })], 'en'), [], 'pas de traduction : pas de notification');
});

// Faux Firestore et faux FCM.
function banc(docs) {
  const store = Object.assign({}, docs);
  const envois = [];
  const fsc = {
    async lire(ch) { return store[ch] ? JSON.parse(JSON.stringify(store[ch])) : null; },
    async ecrire(ch, o) { store[ch] = JSON.parse(JSON.stringify(o)); return true; },
    async lister(col) { return Object.keys(store).filter((k) => k.startsWith(col + '/')).map((k) => ({ id: k.split('/')[1], data: store[k] })); },
  };
  const fetchFn = async (url, o) => {
    const b = JSON.parse(o.body);
    envois.push(b);
    if (b.message.token === 'mort') return { ok: false, status: 404, json: async () => ({ error: { status: 'NOT_FOUND', details: [{ errorCode: 'UNREGISTERED' }] } }) };
    return { ok: true, status: 200, json: async () => ({ name: 'projects/p/messages/1' }) };
  };
  return { store, envois, fsc, fetchFn };
}
const profilPaye = { status: 'active', role: 'user', data: { plan: 'pro', paysAlerte: ['CI'] } };

test('Envoi : premier passage sans rien envoyer, puis seulement le neuf', async () => {
  const b = banc({ 'alertes_push/u1': { id: 'u1', actif: true, jetons: ['j1'], langue: 'fr', maj: 'x' }, 'profiles/u1': profilPaye });
  const o = { fsc: b.fsc, projet: 'p', jetonFcm: 't', fetchFn: b.fetchFn, maintenantMs: MAINTENANT };
  const r1 = await push.envoyer(Object.assign({ alertes: [al('a')] }, o));
  assert.strictEqual(r1.premiere, true);
  assert.strictEqual(b.envois.length, 0);
  const r2 = await push.envoyer(Object.assign({ alertes: [al('a'), al('b'), al('c', { cy: 'ML' })] }, o));
  assert.strictEqual(r2.nouvelles, 2);
  assert.strictEqual(b.envois.length, 1, 'b seul : a déjà vu, c hors des pays d\'alerte');
  assert.strictEqual(b.envois[0].message.data.id, 'b');
  assert.strictEqual(b.envois[0].message.token, 'j1');
  const r3 = await push.envoyer(Object.assign({ alertes: [al('a'), al('b')] }, o));
  assert.strictEqual(r3.nouvelles, 0);
  assert.strictEqual(b.envois.length, 1, 'rien n\'est poussé deux fois');
});

test('Envoi : fait périmé, essai échu, jeton mort', async () => {
  const b = banc({
    'alertes_push_etat/_envoyes': { ids: [] },
    'alertes_push/u1': { id: 'u1', actif: true, jetons: ['mort', 'j2'], langue: 'fr', maj: 'x' },
    'profiles/u1': profilPaye,
    'alertes_push/u2': { id: 'u2', actif: true, jetons: ['j3'], langue: 'fr', maj: 'x' },
    'profiles/u2': { status: 'active', data: { plan: 'gratuit', createdAt: '2026-11-01' } },
  });
  const r = await push.envoyer({ fsc: b.fsc, projet: 'p', jetonFcm: 't', fetchFn: b.fetchFn, maintenantMs: MAINTENANT,
    alertes: [al('vieux', { pubDate: MAINTENANT - 8 * H }), al('neuf')] });
  assert.strictEqual(r.nouvelles, 1, 'plus de 6 h : jamais poussé');
  assert.deepStrictEqual(b.envois.map((e) => e.message.token), ['mort', 'j2'], 'essai échu (u2) : rien');
  assert.deepStrictEqual(b.store['alertes_push/u1'].jetons, ['j2'], 'jeton mort retiré, l\'autre gardé');
  assert.ok(b.store['alertes_push_etat/_envoyes'].ids.indexOf('vieux') >= 0, 'le fait périmé est noté pour ne jamais partir');
});

test('Page et service worker branchés', () => {
  const html = (fs.readFileSync(path.join(__dirname, '../../web/js/exports-documents.js'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8'));
  const sw = fs.readFileSync(path.join(__dirname, '../../web/sw-notifications.js'), 'utf8');
  const collecte = fs.readFileSync(path.join(__dirname, '../collecte-planifiee.js'), 'utf8');
  assert.match(html, /function alertesPourPush\(\)/);
  assert.match(html, /function activerAlertesPush\(/);
  assert.match(html, /await retirerAppareilAlertesPush\(\);\s*\n\s*if \(client\) \{ try \{ await client\.auth\.signOut/, 'déconnexion : l\'appareil se retire avant de perdre le droit d\'écrire');
  assert.match(sw, /addEventListener\('push'/);
  assert.match(sw, /visibilityState === 'visible'/, 'page à l\'écran : pas de doublon');
  assert.match(collecte, /alertesPourPush\(\)/);
  assert.match(collecte, /require\('\.\/lib\/alertes-push'\)/);
  const cfg = fs.readFileSync(path.join(__dirname, '../../web/js/firebase-config.js'), 'utf8');
  assert.match(cfg, /messagingSenderId: '281714171549'/);
  const fb = require('../../web/js/firebase.js');
  assert.ok(fb.INTEGRITE_SDK['firebase-messaging-compat.js'], 'module de notifications sous empreinte SRI');
  assert.strictEqual(typeof fb.chargerMessagerie, 'function');
});

test('Délai de collecte : médiane sur 24 h, première vue gardée', () => {
  const { marquerPremiereVue } = require('../lib/premiere-vue.js');
  const existants = [{ id: 'ancien' }, { id: 'deja', vu: MAINTENANT - 2 * H }];
  const arts = [{ id: 'ancien' }, { id: 'deja' }, { id: 'neuf' }];
  assert.strictEqual(marquerPremiereVue(arts, existants, MAINTENANT), 1);
  assert.strictEqual(arts[0].vu, undefined, 'arrivé avant la mesure : heure inconnue');
  assert.strictEqual(arts[1].vu, MAINTENANT - 2 * H, 'première heure gardée');
  assert.strictEqual(arts[2].vu, MAINTENANT);
  const mk = (n, ecartMin) => Array.from({ length: n }, (_, i) => ({ id: 'x' + i, vu: MAINTENANT - H, pubDate: MAINTENANT - H - ecartMin * 60000 }));
  assert.strictEqual(noyau.delaiCollecte(mk(9, 30), MAINTENANT), null, 'moins de 10 actus : rien');
  assert.deepStrictEqual(noyau.delaiCollecte(mk(10, 30).concat(mk(1, 90)), MAINTENANT), { medianeMin: 30, n: 11 });
  const futur = mk(10, -20);
  assert.strictEqual(noyau.delaiCollecte(futur, MAINTENANT).medianeMin, 0, 'date dans le futur : zéro');
  assert.strictEqual(noyau.delaiCollecte(mk(10, 30 * 60), MAINTENANT), null, 'écart de plus de 24 h écarté');
});

test('Service worker : une alerte poussée s\'affiche appli fermée, pas en double appli ouverte', async () => {
  const vm = require('node:vm');
  const code = fs.readFileSync(path.join(__dirname, '../../web/sw-notifications.js'), 'utf8');
  const monter = (visible) => {
    const ecouteurs = {}, affichees = [];
    const self = {
      addEventListener: (n, f) => { ecouteurs[n] = f; },
      skipWaiting() {}, clients: { claim: async () => {}, matchAll: async () => (visible ? [{ visibilityState: 'visible' }] : []) },
      registration: { scope: 'https://x/', showNotification: async (t, o) => { affichees.push({ t, o }); } },
    };
    vm.runInNewContext(code, { self, URL, console });
    return { ecouteurs, affichees };
  };
  const evenement = () => {
    let attente = null;
    return { data: { json: () => ({ data: { titre: 'FLASH · Mali', corps: 'Attaque\nConfirmé', tag: 'sentiqs-a1', id: 'a1', vue: '', crit: '1' }, from: '1' }) },
      waitUntil: (p) => { attente = p; }, attendre: () => attente };
  };
  const ferme = monter(false);
  const e1 = evenement(); ferme.ecouteurs.push(e1); await e1.attendre();
  assert.strictEqual(ferme.affichees.length, 1);
  assert.strictEqual(ferme.affichees[0].t, 'FLASH · Mali');
  assert.strictEqual(ferme.affichees[0].o.tag, 'sentiqs-a1');
  assert.strictEqual(ferme.affichees[0].o.requireInteraction, true, 'FLASH : reste affiché');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(ferme.affichees[0].o.data)), { id: 'a1', vue: null });
  const ouvert = monter(true);
  const e2 = evenement(); ouvert.ecouteurs.push(e2); await e2.attendre();
  assert.strictEqual(ouvert.affichees.length, 0, 'SentiqS à l\'écran : sa propre fenêtre suffit');
});

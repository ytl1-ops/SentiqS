#!/usr/bin/env node
// Version de travail seulement (19/12/2026) : vérifie dans la VRAIE page la
// case « Synchroniser avec Google Agenda » et le choix des pays, avec un
// compte simulé (aucun accès à Firestore), puis fabrique le fichier
// d'abonnement à partir du rendu de l'Agenda comme le fera le job.
// Sortie : captures, rendu et fichier .ics dans le dossier passé en argument.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { preparer } = require('./lib/flux-agenda');

const RACINE = path.join(__dirname, '..', 'web');
const SORTIE = path.resolve(process.argv[2] || 'verif-sync-agenda');
const PORT = 8743;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css' };
fs.mkdirSync(SORTIE, { recursive: true });
const serveur = http.createServer((req, res) => {
  const rel = decodeURIComponent(String(req.url).split('?')[0]);
  const f = path.join(RACINE, rel);
  if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
const echecs = [];
const verifie = (ok, msg) => { console.log((ok ? '✓ ' : '✗ ') + msg); if (!ok) echecs.push(msg); };
const etape = (m) => console.log('· ' + m);
setTimeout(() => { console.error('✗ délai dépassé (5 min)'); process.exit(3); }, 300000).unref();

// Compte simulé : un client en mémoire qui imite _clientPaiement().
function simulerCompte(payant) {
  window.__store = { agenda_abonnements: {}, agenda_abonnements_etat: {} };
  window.__payant = payant;
  const client = {
    from(coll) {
      const q = {
        _id: null,
        select() { return q; },
        eq(_, v) { q._id = v; return q; },
        async maybeSingle() { const d = (window.__store[coll] || {})[q._id]; return { data: d ? JSON.parse(JSON.stringify(d)) : null, error: null }; },
        async upsert(obj) {
          // Même contrôle que la règle Firestore : activer demande un forfait payant.
          if (obj.actif && !window.__payant) return { data: null, error: { message: 'droits insuffisants' } };
          window.__store[coll][obj.id] = JSON.parse(JSON.stringify(obj));
          return { data: [obj], error: null };
        },
      };
      return q;
    },
  };
  window._clientPaiement = () => client;
  window._utilisateurPaiement = async () => ({ id: 'compte-essai', email: 'essai@exemple.org' });
  window.fonctionnalitePayante = () => !!window.__payant;
  _SYNC.charge = false; _SYNC.uid = null; _SYNC.doc = null; _SYNC.etat = null; _SYNC.paysBrouillon = null;
}

(async () => {
  await new Promise((r) => serveur.listen(PORT, r));
  const base = 'http://localhost:' + PORT;
  const nav = await chromium.launch({ args: ['--no-sandbox'] });
  const ctx = await nav.newContext({ viewport: { width: 1400, height: 900 }, locale: 'fr-FR', timezoneId: 'Africa/Abidjan' });
  const page = await ctx.newPage();
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(String((e && e.message) || e)));
  page.on('dialog', (d) => { console.log('· boîte de dialogue : ' + d.message().slice(0, 90)); d.accept().catch(() => {}); });
  page.setDefaultTimeout(15000);
  await page.route('**', (r) => {
    const u = r.request().url();
    if (u.startsWith(base) || /fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net\/npm\/@tabler/.test(u)) return r.continue();
    return r.abort();
  });
  await page.addInitScript(() => { window.__ouverts = []; window.open = (u) => { window.__ouverts.push(String(u)); return null; }; });
  etape('chargement');
  await page.goto(base + '/SentiqS_Web.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(3000);
  await page.evaluate(() => {
    document.querySelectorAll('#authOverlay, .intro-ov, [id^="intro"]').forEach((el) => el.remove());
    // La vidéo d'accueil rend le reste de la page inerte : on le rétablit.
    document.querySelectorAll('[inert]').forEach((el) => { el.inert = false; });
    window.preTraduireRapport = async () => {};
    const t = document.querySelector('.ntab[data-view=agenda]');
    if (typeof switchView === 'function') switchView('agenda', t);
  });
  await page.waitForTimeout(3000);

  etape('sans compte');
  verifie(!(await page.isVisible('#agSync')), 'sans compte, la case n\'apparaît pas');

  etape('forfait gratuit');
  await page.evaluate(simulerCompte, false);
  await page.evaluate(() => chargerSyncAgenda(true));
  await page.waitForTimeout(500);
  verifie(await page.isVisible('#agSync'), 'avec un compte, la case apparaît dans l\'en-tête de l\'Agenda');
  await page.click('#agSyncCase');
  await page.waitForTimeout(600);
  verifie(!(await page.isChecked('#agSyncCase')), 'forfait gratuit : la case se décoche');
  verifie(/forfaits payants/.test(await page.evaluate(() => document.body.innerText)), 'forfait gratuit : message « compris dans les forfaits payants »');
  verifie(await page.evaluate(() => !window.__store.agenda_abonnements['compte-essai']), 'forfait gratuit : rien d\'enregistré');

  etape('forfait payant');
  await page.evaluate(simulerCompte, true);
  await page.evaluate(() => chargerSyncAgenda(true));
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(SORTIE, '1-case.png'), clip: { x: 0, y: 0, width: 1400, height: 420 } });
  await page.click('#agSync button[onclick^="toggleMenuPaysSync"]');
  await page.waitForTimeout(400);
  const nbPays = await page.$$eval('#shareMenuGlobal .ag-sync-cy', (l) => l.length);
  verifie(nbPays >= 50, 'menu déroulant : ' + nbPays + ' pays à cocher');
  verifie(await page.isChecked('#agSyncTous'), '« Tous les pays » coché par défaut');
  await page.check('#shareMenuGlobal .ag-sync-cy[value="CI"]');
  await page.check('#shareMenuGlobal .ag-sync-cy[value="ML"]');
  verifie(!(await page.isChecked('#agSyncTous')), 'cocher un pays décoche « Tous les pays »');
  await page.screenshot({ path: path.join(SORTIE, '2-menu-pays.png') });
  await page.click('#shareMenuGlobal button:has-text("Appliquer")');
  await page.waitForTimeout(400);
  verifie((await page.textContent('#agSyncPaysLbl')).trim() === '2 pays', 'libellé : « ' + (await page.textContent('#agSyncPaysLbl')).trim() + ' »');
  await page.click('#agSyncCase');
  await page.waitForTimeout(600);
  const doc = await page.evaluate(() => window.__store.agenda_abonnements['compte-essai']);
  verifie(doc && doc.actif === true, 'case cochée : abonnement enregistré et actif');
  verifie(doc && JSON.stringify(doc.pays) === '["CI","ML"]', 'pays enregistrés : ' + JSON.stringify(doc && doc.pays));
  verifie(doc && /^[a-f0-9]{32}$/.test(doc.jeton), 'jeton secret de 32 caractères');
  verifie(doc && Object.keys(doc).sort().join(',') === 'actif,id,jeton,maj,pays,uid', 'champs enregistrés conformes à la règle : ' + Object.keys(doc || {}).sort().join(','));
  verifie(/se prépare/.test(await page.textContent('#agSyncPanneau')), 'avant la première mise à jour : « se prépare, prêt sous 3 h »');
  await page.screenshot({ path: path.join(SORTIE, '3-en-preparation.png'), clip: { x: 0, y: 0, width: 1400, height: 460 } });

  etape('lien prêt');
  await page.evaluate(() => {
    const d = window.__store.agenda_abonnements['compte-essai'];
    window.__store.agenda_abonnements_etat['compte-essai'] = { id: 'compte-essai', pret: true, nombre: 12, jeton: d.jeton, maj: new Date().toISOString() };
  });
  await page.evaluate(() => chargerSyncAgenda(true));
  await page.waitForTimeout(500);
  verifie(/prêt : 12 événements/.test(await page.textContent('#agSyncPanneau')), 'lien prêt : nombre d\'événements affiché');
  await page.click('#agSyncPanneau button:has-text("Ajouter à Google Agenda")');
  const ouvert = await page.evaluate(() => window.__ouverts[window.__ouverts.length - 1] || '');
  const jeton = doc.jeton;
  verifie(ouvert.startsWith('https://calendar.google.com/calendar/r?cid=') && decodeURIComponent(ouvert).includes('webcal://localhost:' + PORT + '/agenda/flux/' + jeton + '.ics'), 'Google Agenda s\'ouvre sur « Ajouter cet agenda » avec le lien privé');
  await page.screenshot({ path: path.join(SORTIE, '4-lien-pret.png'), clip: { x: 0, y: 0, width: 1400, height: 460 } });
  await page.click('#agSyncPanneau button:has-text("Changer de lien")');
  await page.waitForTimeout(600);
  const doc2 = await page.evaluate(() => window.__store.agenda_abonnements['compte-essai']);
  verifie(doc2.jeton !== jeton && /^[a-f0-9]{32}$/.test(doc2.jeton), '« Changer de lien » crée un nouveau jeton (l\'ancien lien ne sera plus servi)');
  verifie(/se prépare/.test(await page.textContent('#agSyncPanneau')), 'après changement : le nouveau lien se prépare');
  await page.click('#agSyncCase');
  await page.waitForTimeout(600);
  verifie(await page.evaluate(() => window.__store.agenda_abonnements['compte-essai'].actif === false), 'case décochée : abonnement arrêté');

  etape('langue anglaise');
  await page.evaluate(() => { _SYNC.paysBrouillon = ['CI', 'ML']; setLang('en'); });
  await page.waitForTimeout(500);
  verifie((await page.textContent('#agSyncPaysLbl')).trim() === '2 countries', 'en anglais, le libellé garde le choix : « ' + (await page.textContent('#agSyncPaysLbl')).trim() + ' »');
  await page.evaluate(() => setLang('fr'));

  etape('rendu publié par le job et fichier d\'abonnement');
  const rendu = await page.evaluate(() => agendaRenduPourAbonnements());
  fs.writeFileSync(path.join(SORTIE, 'rendu.json'), JSON.stringify(rendu, null, 1));
  verifie(rendu.length > 20, 'rendu de l\'Agenda : ' + rendu.length + ' entrées');
  verifie(rendu.every((e) => !('src' in e) && !('lien' in e) && !('surl' in e)), 'rendu sans source ni lien');
  const sansCode = rendu.filter((e) => !/^[A-Z]{2}$/.test(e.code)).length;
  verifie(sansCode < rendu.length / 4, 'entrées rattachées à un pays : ' + (rendu.length - sansCode) + '/' + rendu.length);
  const maintenant = Date.now();
  const r = preparer({
    rendu, maintenant,
    abonnements: [
      { id: 'tous', data: { id: 'tous', uid: 'tous', actif: true, pays: [], jeton: 'c3'.repeat(16) } },
      { id: 'deux', data: { id: 'deux', uid: 'deux', actif: true, pays: ['CI', 'ML'], jeton: 'd4'.repeat(16) } },
      { id: 'gratuit', data: { id: 'gratuit', uid: 'gratuit', actif: true, pays: [], jeton: 'e5'.repeat(16) } },
    ],
    profils: { tous: { status: 'active', role: 'user', data: { plan: 'pro' } }, deux: { status: 'active', role: 'user', data: { plan: 'standard' } }, gratuit: { status: 'active', role: 'user', data: { plan: 'gratuit' } } },
  });
  verifie(r.fichiers.length === 2, '2 fichiers pour 2 abonnements payants, aucun pour le gratuit');
  r.fichiers.forEach((f, i) => fs.writeFileSync(path.join(SORTIE, ['abonnement-tous-les-pays.ics', 'abonnement-CI-ML.ics'][i], ), f.contenu));
  const [tous, deux] = r.etats;
  verifie(tous.nombre > deux.nombre && deux.nombre > 0, 'tous les pays : ' + tous.nombre + ' événements ; Côte d\'Ivoire et Mali : ' + deux.nombre);
  const ics = r.fichiers[0].contenu;
  verifie(ics.startsWith('BEGIN:VCALENDAR\r\n') && /REFRESH-INTERVAL;VALUE=DURATION:PT3H/.test(ics), 'fichier calendrier bien formé, avec délai de relecture de 3 h');
  verifie(ics.split('\r\n').every((l) => Buffer.byteLength(l, 'utf8') <= 75), 'lignes de 75 octets au plus');
  verifie(!/https?:\/\//.test(ics), 'aucun lien dans le fichier');

  verifie(!erreurs.length, 'aucune erreur JavaScript' + (erreurs.length ? ' : ' + erreurs.slice(0, 3).join(' | ') : ''));
  await nav.close(); serveur.close();
  fs.writeFileSync(path.join(SORTIE, 'resultat.txt'), (echecs.length ? 'ÉCHECS :\n' + echecs.join('\n') : 'Tout est vérifié.') + '\n');
  console.log(echecs.length ? '\n' + echecs.length + ' échec(s)' : '\nTout est vérifié.');
  process.exit(echecs.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

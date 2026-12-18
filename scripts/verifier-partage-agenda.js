#!/usr/bin/env node
// Vérifie le partage de l'agenda dans la VRAIE page (18/12/2026) : bouton
// Partager de l'Agenda, fichier calendrier, tableau, message, et « Ajouter à
// mon agenda » sur un événement. Hors réseau : l'agenda vient des saisies de
// la page et des dates calculées (fêtes, jours fériés), pas de la collecte.
// Sortie : captures et fichiers téléchargés dans le dossier passé en argument.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const RACINE = path.join(__dirname, '..', 'web');
const SORTIE = path.resolve(process.argv[2] || 'verif-partage-agenda');
const PORT = 8742;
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

// Garde-fou : une étape bloquée ne fait pas tourner le job sans fin.
setTimeout(() => { console.error('✗ délai dépassé (4 min)'); process.exit(3); }, 240000).unref();
const etape = m => console.log('· ' + m);
const sousDelai = (p, ms, quoi) => Promise.race([p, new Promise((_, ko) => setTimeout(() => ko(new Error('délai dépassé : ' + quoi)), ms))]);

(async () => {
  await new Promise(r => serveur.listen(PORT, r));
  const base = 'http://localhost:' + PORT;
  const nav = await chromium.launch({ args: ['--no-sandbox'] });
  global.__nav = nav;
  const ctx = await nav.newContext({ acceptDownloads: true, viewport: { width: 1400, height: 900 }, locale: 'fr-FR', timezoneId: 'Africa/Abidjan' });
  const page = await ctx.newPage();
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(String(e && e.message || e)));
  page.on('dialog', d => { console.log('· boîte de dialogue : ' + d.message().slice(0, 80)); d.dismiss().catch(() => {}); });
  page.setDefaultTimeout(15000);
  // Polices et icônes autorisées (rendu lisible des captures), rien d'autre.
  await page.route('**', r => {
    const u = r.request().url();
    if (u.startsWith(base) || /fonts\.(googleapis|gstatic)\.com|cdn\.sheetjs\.com|cdn\.jsdelivr\.net\/npm\/@tabler/.test(u)) return r.continue();
    return r.abort();
  });
  await page.addInitScript(() => {
    window.__ouverts = [];
    window.open = (u) => { window.__ouverts.push(String(u)); return null; };
  });
  etape('chargement de la page');
  await page.goto(base + '/SentiqS_Web.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(3000);
  etape('ouverture de l\'Agenda');
  await sousDelai(page.evaluate(() => {
    document.querySelectorAll('#authOverlay, .intro-ov, [id^="intro"]').forEach(el => el.remove());
    const t = document.querySelector('.ntab[data-view=agenda]');
    if (typeof switchView === 'function') switchView('agenda', t);
  }), 20000, 'ouverture de l\'Agenda');
  await page.waitForTimeout(4000);
  etape('rendu de l\'Agenda');
  // Hors réseau, la traduction automatique attendrait des services coupés.
  await sousDelai(page.evaluate(() => { window.preTraduireRapport = async () => {}; if (typeof renderAgenda === 'function') renderAgenda(); return true; }), 20000, 'renderAgenda');
  await page.waitForSelector('#agTl .ev', { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(1500);
  verifie(await page.isVisible('#agPartagerBtn'), 'le bouton Partager est visible sans rien déplier');
  const nb = await page.evaluate(() => (window._agendaAffiche && _agendaAffiche.liste.length) || 0);
  verifie(nb > 0, 'l\'Agenda affiche ' + nb + ' événement(s) et le partage les connaît');
  await page.screenshot({ path: path.join(SORTIE, '1-agenda.png') });

  etape('menu Partager');
  // Menu Partager de la barre.
  await page.click('#agPartagerBtn');
  await page.waitForTimeout(400);
  const perim30 = await page.textContent('#agPartagePerimetre');
  verifie(/30 jours à venir · \d+ événement/.test(perim30 || ''), 'périmètre affiché : « ' + perim30 + ' »');
  await page.screenshot({ path: path.join(SORTIE, '2-menu-partager.png') });
  await page.click('#shareMenuGlobal .share-per-btn:has-text("3 mois")');
  const perim90 = await page.textContent('#agPartagePerimetre');
  verifie(perim90 !== perim30 || /3 mois/.test(perim90), 'la période change le périmètre : « ' + perim90 + ' »');

  const telecharger = async (formatTexte, nomFichier) => {
    if (!(await page.$('#shareMenuGlobal'))) { await page.click('#agPartagerBtn'); await page.waitForTimeout(300); }
    if (formatTexte) await page.click('#shareMenuGlobal .share-fmt:has-text("' + formatTexte + '")');
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.click('#shareMenuGlobal .share-mi:has-text("Télécharger le fichier")')]);
    const p = path.join(SORTIE, nomFichier || dl.suggestedFilename());
    await dl.saveAs(p);
    return { nom: dl.suggestedFilename(), texte: fs.readFileSync(p, 'utf8') };
  };

  const ics = await telecharger('Google Agenda / Outlook', 'agenda.ics');
  const nbEv = (ics.texte.match(/BEGIN:VEVENT/g) || []).length;
  verifie(/^SentiqS_Agenda_.*_90j_\d{4}-\d{2}-\d{2}\.ics$/.test(ics.nom), 'nom du fichier calendrier : ' + ics.nom);
  verifie(ics.texte.startsWith('BEGIN:VCALENDAR\r\n') && ics.texte.trim().endsWith('END:VCALENDAR'), 'fichier calendrier bien formé');
  verifie(nbEv > 0 && nbEv === (ics.texte.match(/END:VEVENT/g) || []).length, nbEv + ' événement(s) dans le fichier calendrier');
  verifie(ics.texte.split('\r\n').every(l => Buffer.byteLength(l, 'utf8') <= 75), 'toutes les lignes du calendrier font 75 octets au plus');
  verifie(!/[^\r]\n/.test(ics.texte), 'fins de ligne CRLF partout');
  verifie(!/Traduction en cours/.test(ics.texte), 'aucun texte « Traduction en cours » dans le calendrier');

  const xl = await (async () => {
    if (!(await page.$('#shareMenuGlobal'))) { await page.click('#agPartagerBtn'); await page.waitForTimeout(300); }
    await page.click('#shareMenuGlobal .share-fmt:has-text("Excel")');
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.click('#shareMenuGlobal .share-mi:has-text("Télécharger le fichier")')]);
    const p = path.join(SORTIE, 'agenda.xlsx'); await dl.saveAs(p);
    return { nom: dl.suggestedFilename(), octets: fs.readFileSync(p) };
  })();
  verifie(/^SentiqS_Agenda_.*\.xlsx$/.test(xl.nom) && xl.octets.slice(0, 2).toString() === 'PK' && xl.octets.length > 2000, 'classeur Excel : ' + xl.nom + ' (' + xl.octets.length + ' octets)');

  const csv = await telecharger('CSV', 'agenda.csv');
  const lignes = csv.texte.replace(/^\uFEFF/, '').trim().split('\r\n');
  verifie(lignes[0].startsWith('"Début";"Fin";"Heure";"Pays"'), 'en-tête du tableau : ' + lignes[0].slice(0, 60));
  verifie(lignes.length - 1 === nbEv, 'le tableau a autant de lignes que le calendrier (' + (lignes.length - 1) + ')');

  const msg = await telecharger('Message', 'agenda-message.txt');
  verifie(msg.texte.startsWith('SentiqS — Agenda sûreté\n') || /— Agenda sûreté\n/.test(msg.texte), 'message : en-tête');
  verifie(/📅 /.test(msg.texte), 'message : événements datés');

  // WhatsApp sans contact : WhatsApp s'ouvre avec le message prêt.
  etape('WhatsApp');
  await page.keyboard.press('Escape');
  await page.screenshot({ path: path.join(SORTIE, '2b-avant-whatsapp.png') });
  await page.click('#agPartagerBtn'); await page.waitForTimeout(300);
  await page.click('#shareMenuGlobal .share-fmt:has-text("Message")');
  await page.click('#shareMenuGlobal .share-mi:has-text("WhatsApp")');
  const ouverts = await page.evaluate(() => window.__ouverts.slice());
  verifie(ouverts.some(u => u.startsWith('https://wa.me/?text=SentiqS')), 'WhatsApp s\'ouvre avec le message de l\'agenda');

  // Sur un événement : « Ajouter à mon agenda ».
  await page.evaluate(() => { const v = document.getElementById('v-agenda'); if (v) v.scrollTop = 0; });
  const btnAjout = await page.$('#agTl button[title="Ajouter à mon agenda"]');
  verifie(!!btnAjout, 'chaque événement porte « Ajouter à mon agenda »');
  if (btnAjout) {
    await btnAjout.scrollIntoViewIfNeeded();
    await btnAjout.click(); await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SORTIE, '3-ajouter-a-mon-agenda.png') });
    await page.click('#shareMenuGlobal .share-mi:has-text("Google Agenda")');
    const g = await page.evaluate(() => window.__ouverts.slice(-1)[0]);
    verifie(/^https:\/\/calendar\.google\.com\/calendar\/render\?action=TEMPLATE&text=.+&dates=\d{8}(T\d{6})?\/\d{8}(T\d{6})?/.test(g || ''), 'lien Google Agenda : ' + String(g).slice(0, 110));
    await btnAjout.click(); await page.waitForTimeout(300);
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.click('#shareMenuGlobal .share-mi:has-text("fichier .ics")')]);
    const p = path.join(SORTIE, 'un-evenement.ics'); await dl.saveAs(p);
    const t1 = fs.readFileSync(p, 'utf8');
    verifie((t1.match(/BEGIN:VEVENT/g) || []).length === 1, 'un seul événement dans son fichier .ics (' + dl.suggestedFilename() + ')');
  }
  verifie(!erreurs.length, 'aucune erreur JavaScript' + (erreurs.length ? ' : ' + erreurs.slice(0, 3).join(' | ') : ''));
  fs.writeFileSync(path.join(SORTIE, 'resultat.txt'), (echecs.length ? 'ÉCHECS :\n' + echecs.join('\n') : 'Tout est passé.') + '\n');
  await nav.close(); serveur.close();
  process.exit(echecs.length ? 1 : 0);
})().catch(async e => {
  console.error(e);
  try { const ps = (await Promise.resolve(global.__nav && global.__nav.contexts()[0].pages())) || []; if (ps[0]) await ps[0].screenshot({ path: path.join(SORTIE, 'echec.png') }); } catch (_) {}
  try { fs.writeFileSync(path.join(SORTIE, 'resultat.txt'), 'ARRÊT : ' + (e && e.message || e) + '\n' + echecs.join('\n') + '\n'); } catch (_) {}
  try { serveur.close(); } catch (_) {} process.exit(2);
});

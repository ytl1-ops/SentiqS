// TEMPORAIRE (25/12/2026) — « Envoyer à mon équipe » : menu, puis chaque format,
// sur le cache réel. Rien ne part : partage et ouverture de messagerie sont interceptés.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { webkit, devices } = require('playwright');
const CACHE = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).articles || []; const OUT = process.argv[3];
const racine = path.resolve(__dirname, '..', 'web'); const J = []; const dire = (...a) => { console.log(...a); J.push(a.join(' ')); };
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
(async () => {
  await new Promise((ok) => http.createServer((q, r) => { const f = path.join(racine, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8741, ok));
  const jeton = fs.readFileSync('web/SentiqS_Web.html', 'utf8').match(/COLLECTOR_TOKEN *= *'([^']+)'/)[1];
  const nav = await webkit.launch();
  const ctx = await nav.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1.5, locale: 'fr-FR', timezoneId: 'Africa/Abidjan' });
  // Tout envoi vers une messagerie est bloqué au réseau, en plus des interceptions.
  await ctx.route(/^https:\/\/(wa\.me|t\.me|api\.whatsapp)/, (r) => r.abort());
  const page = await ctx.newPage();
  page.on('pageerror', (e) => dire('ERREUR ' + e.message.split('\n')[0]));
  page.on('console', (m) => { if (m.type() === 'error') dire('console ' + m.text().slice(0, 200)); });
  await page.addInitScript(() => { try { localStorage.setItem('sentiqs_mes_pays', JSON.stringify(['CI', 'BF', 'ML', 'GN'])); sessionStorage.setItem('sentinel_intro_vue', '1'); } catch (_) {} });
  await page.goto('http://localhost:8741/SentiqS_Web.html#collecteur-' + jeton, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(5000);
  await page.evaluate((arts) => { try { doCollect = async () => {}; lireCollectePartagee = async () => null; lireTetePartagee = async () => null; } catch (_) {} rehydrateArticles(arts); _appliquerArticlesPartages(arts); }, CACHE);
  await page.evaluate(() => {
    document.querySelectorAll('[id*="Overlay"],[id*="opup"]').forEach((e) => { e.style.display = 'none'; });
    fonctionnalitePayante = () => true;
    identitesMarquePerso = () => ({ identite1: 'Direction Sûreté', identite2: 'Cellule de crise', identite3: '', active: 1 });
    window.__envois = [];
    window.open = (u) => { __envois.push({ ouvert: String(u) }); return null; };
    Object.defineProperty(navigator, 'canShare', { configurable: true, writable: true, value: () => true });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { __envois.push({ copie: t }); }, write: async () => { __envois.push({ copie: '[image]' }); } } });
    Object.defineProperty(navigator, 'share', { configurable: true, writable: true, value: async (d) => { const f = d.files && d.files[0]; const e = { partage: d.title, texte: d.text }; if (f) { e.nom = f.name; e.type = f.type; const o = new Uint8Array(await f.arrayBuffer()); let s = ''; for (let i = 0; i < o.length; i += 8192) s += String.fromCharCode(...o.subarray(i, i + 8192)); e.b64 = btoa(s); } __envois.push(e); } });
    switchView('dashboard', document.querySelector('[data-view=dashboard]'));
  });
  await page.waitForSelector('#v3Matinee button.v3-principal:has-text("Envoyer à mon équipe")', { timeout: 60000 });
  await page.waitForTimeout(8000);
  const bouton = () => page.locator('#v3Matinee button.v3-principal', { hasText: 'Envoyer à mon équipe' });
  const ouvrir = async () => { await bouton().scrollIntoViewIfNeeded(); await bouton().click(); await page.waitForSelector('#shareMenuGlobal[data-actid=equipe]', { timeout: 15000 }); };
  await ouvrir();
  await page.screenshot({ path: path.join(OUT, 'menu.png') });
  dire('MENU\n' + await page.locator('#shareMenuGlobal').innerText());
  dire('menu ' + JSON.stringify(await page.locator('#shareMenuGlobal').boundingBox()));
  await bouton().click(); await page.waitForTimeout(500);
  dire('second toucher ferme : ' + (await page.locator('#shareMenuGlobal').count() === 0));
  const envoyer = async (format, canal, identite) => {
    await ouvrir();
    await page.locator('#shareMenuGlobal .share-fmt', { hasText: new RegExp('^' + format + '$') }).click();
    if (identite) await page.locator('#shareMenuGlobal .share-id-btn[title="' + identite + '"]').click();
    await page.waitForTimeout(2500);
    const avant = await page.evaluate(() => __envois.length);
    await page.locator('#shareMenuGlobal .share-mi', { hasText: canal }).click();
    await page.waitForFunction((n) => __envois.length > n, avant, { timeout: 30000 }).catch(() => dire('RIEN ENVOYÉ ' + format + ' ' + canal));
  };
  const chrono = async (format, canal) => {
    const t = Date.now(); await envoyer(format, canal, 'Cellule de crise'); dire('OK ' + format + ' ' + canal + ' ' + (Date.now() - t) + ' ms (dont 2,5 s d\'attente du banc)');
  };
  await chrono('Message', 'WhatsApp');
  await chrono('Message \\+ liens', 'Telegram');
  await chrono('Message', 'Copier');
  for (const f of ['Image', 'PDF', 'Word', 'Excel']) await chrono(f, 'Autres');
  await chrono('PDF', 'WhatsApp');
  // En anglais : une seule langue dans ce qui part.
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'EN'); if (b) b.click(); });
  await page.waitForTimeout(25000);
  const en = page.locator('#v3Matinee button.v3-principal').last();
  await en.scrollIntoViewIfNeeded(); await en.click();
  await page.waitForSelector('#shareMenuGlobal[data-actid=equipe]');
  await page.screenshot({ path: path.join(OUT, 'menu-en.png') });
  dire('MENU EN\n' + await page.locator('#shareMenuGlobal').innerText());
  await page.locator('#shareMenuGlobal .share-fmt', { hasText: /^Image$/ }).click();
  const m = await page.evaluate(() => __envois.length);
  await page.evaluate(() => { navigator.canShare = () => true; });
  await page.locator('#shareMenuGlobal .share-mi', { hasText: 'Other apps' }).click();
  await page.waitForFunction((k) => __envois.length > k, m, { timeout: 30000 }).catch(() => dire('RIEN IMAGE EN'));
  const img = await page.evaluate(() => __envois[__envois.length - 1]);
  if (img && img.b64) fs.writeFileSync(path.join(OUT, 'image-en.png'), Buffer.from(img.b64, 'base64'));
  await page.evaluate(() => __envois.pop());
  await en.scrollIntoViewIfNeeded(); await en.click();
  await page.waitForSelector('#shareMenuGlobal[data-actid=equipe]');
  dire('ACCUEIL EN français restant : ' + await page.evaluate(() => (document.getElementById('v3Matinee').innerText.match(/.*(translation unavailable|Tout voir|de mes pays|JAUNE|ROUGE).*/g) || []).slice(0, 8).join(' | ')));
  const n = await page.evaluate(() => __envois.length);
  await page.locator('#shareMenuGlobal .share-mi', { hasText: 'Copy' }).click();
  await page.waitForFunction((k) => __envois.length > k, n, { timeout: 30000 }).catch(() => dire('RIEN EN'));
  for (const e of await page.evaluate(() => __envois)) {
    if (e.b64) { fs.writeFileSync(path.join(OUT, e.nom), Buffer.from(e.b64, 'base64')); dire('FICHIER ' + e.nom + ' ' + e.type + ' ' + Math.round(e.b64.length * 0.75 / 1024) + ' Ko | ' + e.partage + ' | ' + e.texte.replace(/\n/g, ' / ')); }
    else if (e.copie) dire('COPIE\n' + e.copie.slice(0, 1200));
    else if (e.ouvert) dire('OUVERT ' + decodeURIComponent(e.ouvert).slice(0, 1500));
    else dire('PARTAGE ' + e.partage + '\n' + e.texte);
  }
  await nav.close(); fs.writeFileSync(path.join(OUT, 'journal.txt'), J.join('\n')); process.exit(0);
})().catch((e) => { console.error(e); fs.writeFileSync(path.join(OUT, 'journal.txt'), J.join('\n') + '\n' + e.stack); process.exit(1); });

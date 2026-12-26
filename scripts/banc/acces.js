// Banc : la page d'accès sur téléphone, avec un faux service de connexion (rien n'est envoyé).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const WEB = process.cwd() + '/essai/web', OUT = '/tmp/m';
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
const FAUX = `
(function(){
  const S = () => window.__s || {};
  const rep = (cle, ok) => Promise.resolve(S()[cle] ? { data: { user: null, session: null }, error: S()[cle] } : ok);
  const note = (x) => { (window.__appels = window.__appels || []).push(x); };
  const chaine = () => { const q = { select: () => q, eq: () => q, order: () => q, limit: () => q, maybeSingle: () => Promise.resolve({ data: null, error: S().profil || null }), single: () => q.maybeSingle(), insert: () => q, update: () => q, upsert: () => q, delete: () => q, then: (a, b) => Promise.resolve({ data: [], error: null }).then(a, b) }; return q; };
  const client = { fournisseur: 'firebase', from: chaine, maintenant: () => new Date(), auth: {
    parLien: true, pret: () => Promise.resolve(), jeton: () => Promise.resolve(null),
    getSession: () => Promise.resolve({ data: { session: null }, error: null }),
    lienEnAttente: () => false, resultatRedirection: () => Promise.resolve(null),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signInWithPassword: () => { note('mdp'); return rep('mdp', { data: { user: null }, error: { message: 'invalid credential' } }); },
    signUp: () => { note('inscription'); return rep('inscription', { data: { user: null }, error: { message: 'User already registered' } }); },
    signInWithOtp: () => { note('lien'); return rep('lien', { data: {}, error: null }); },
    signInWithOAuth: () => { note('google'); return rep('google', { data: { user: null }, error: null }); },
    resetPasswordForEmail: () => { note('oubli'); return Promise.resolve({ data: {}, error: null }); },
    signOut: () => Promise.resolve({ error: null }) } };
  window.SentiqFirebase = { actif: () => true, charger: () => Promise.resolve(), client: () => client, clientEphemere: () => client, chargerMessagerie: () => Promise.resolve(null) };
})();`;
const SNAP = () => JSON.stringify({ ts: Date.now() - 60000, pays: 54, actus24h: 4364, paysAlerte: 32, topPays: [{ cy: 'BF', name: 'Burkina Faso', flag: '', nivKey: 'rouge', nivLabel: 'ROUGE', nivCol: '#B9302B' }], topArts: [] });
(async () => {
  const b = await chromium.launch();
  const journal = [];
  const dire = (x) => { journal.push(x); console.log(x); };
  for (const [nom, ua, connu] of [['habitue', null, true], ['nouveau', null, false], ['appli-facebook', 'Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/129 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/490]', true]]) {
    const p = await b.newPage(Object.assign({ viewport: { width: 360, height: 720 }, isMobile: true, hasTouch: true }, ua ? { userAgent: ua } : {}));
    p.on('pageerror', (e) => dire('ERREUR PAGE ' + e.message.slice(0, 200)));
    p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(m.text())) dire('console ' + m.text().slice(0, 160)); });
    await p.route('**/*', (r) => {
      const u = new URL(r.request().url());
      if (u.hostname !== 'app.local') return r.abort();
      if (u.pathname === '/js/firebase.js') return r.fulfill({ status: 200, contentType: 'application/javascript', body: FAUX });
      const f = path.join(WEB, decodeURIComponent(u.pathname));
      if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return r.fulfill({ status: 404, body: '' });
      r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    });
    if (connu) await p.addInitScript((s) => { if (!localStorage.getItem('sentinel_theme_choix')) { localStorage.setItem('sentinel_theme_choix', 'light'); localStorage.setItem('sentinel_public_snapshot_v1', s); } }, SNAP());
    await p.goto('http://app.local/SentiqS_Web.html');
    await p.waitForTimeout(2500);
    await p.getByRole('button', { name: 'Passer' }).click({ timeout: 1500 }).catch(() => {});
    await p.waitForTimeout(1200);
    const etat = () => p.evaluate(() => {
      const vis = (id) => { const e = document.getElementById(id); return !!e && e.offsetParent !== null; };
      const txt = (id) => { const e = document.getElementById(id); return e && e.offsetParent !== null ? e.textContent.trim().slice(0, 140) : ''; };
      return ['loginForm', 'otpForm', 'registerForm', 'forgotPasswordForm', 'loginPassBloc'].filter(vis).join('+')
        + ' | ' + ['loginErr', 'otpErr', 'registerErr', 'forgotPasswordErr', 'forgotPasswordMsg'].map(txt).filter(Boolean).join(' / ')
        + (['publicPanel', 'contactPanel'].map((id) => { const e = document.getElementById(id); return e && !e.classList.contains('hidden') && e.offsetParent !== null || (e && getComputedStyle(e).display !== 'none') ? ' [' + id + ' ouvert]' : ''; }).join(''))
        + ' appels=' + (window.__appels || []).join(',');
    });
    const shot = (n) => p.screenshot({ path: OUT + '/' + nom + '-' + n + '.jpg', type: 'jpeg', quality: 50, fullPage: true });
    const agir = async (lib, fn) => {
      try { await fn(); await p.waitForTimeout(500); dire(nom + ' · ' + lib + ' -> ' + await etat()); }
      catch (e) { dire(nom + ' · ' + lib + ' !! ' + e.message.split('\n').filter((l) => /intercepts|not visible|not enabled|Timeout|strict/.test(l)).slice(0, 2).join(' ').slice(0, 220)); }
    };
    const t = (sel) => p.click(sel, { timeout: 2500 });
    const retour = () => p.evaluate(() => { window.__s = {}; showLoginForm(); document.querySelectorAll('.auth-err').forEach((e) => e.classList.remove('show')); });
    await shot('accueil');
    dire(nom + ' · départ -> ' + await etat());
    dire(nom + ' · texte : ' + await p.evaluate(() => document.querySelector('.auth-box').innerText.replace(/\n+/g, ' · ').slice(0, 900)));
    await agir('Google (annulé)', async () => { await p.evaluate(() => { window.__s = { google: { message: 'popup closed by user' } }; }); await t('#googleBtn'); });
    await agir('Google (refusé)', async () => { await p.evaluate(() => { window.__s = { google: { message: 'auth/unauthorized-domain', code: 'auth/unauthorized-domain' } }; }); await t('#googleBtn'); });
    await agir('Google (hors réseau)', async () => { await p.evaluate(() => { window.__s = { google: { message: 'auth/network-request-failed', code: 'auth/network-request-failed' } }; }); await t('#googleBtn'); });
    await retour();
    await agir('Lien sans adresse', () => t('#otpSendBtn'));
    await agir('Lien adresse fausse', async () => { await p.fill('#loginEmail', 'abc@'); await t('#otpSendBtn'); });
    await agir('Lien envoyé', async () => { await p.fill('#loginEmail', 'essai@exemple.org'); await t('#otpSendBtn'); });
    await shot('lien');
    await agir('Renvoyer (trop tôt)', () => t('#otpRenvoi'));
    await agir('Changer d’adresse', () => t('#otpForm [data-i18n="otp_change"]'));
    await agir('Lien puis mot de passe', async () => { await t('#otpSendBtn'); await t('#otpVersMdp'); });
    await retour();
    await agir('Utiliser un mot de passe', async () => { if (!(await p.isVisible('#loginPassBloc'))) await t('#modeConnexionLien'); });
    await agir('Se connecter vide', async () => { await p.fill('#loginEmail', ''); await p.fill('#loginPass', ''); await t('#loginBtn'); });
    await agir('Mauvais mot de passe', async () => { await p.fill('#loginEmail', 'essai@exemple.org'); await p.fill('#loginPass', 'faux'); await t('#loginBtn'); });
    await agir('Retour au lien', () => t('#modeConnexionLien'));
    await retour();
    await agir('Créer un compte', () => t('[data-i18n="login_request_access"]'));
    await shot('inscription');
    dire(nom + ' · texte : ' + await p.evaluate(() => document.querySelector('#registerForm').innerText.replace(/\n+/g, ' · ').slice(0, 600)));
    await agir('Inscription vide', () => t('#registerBtn'));
    await agir('Inscription adresse déjà prise', async () => { await p.fill('#regName', 'Essai'); await p.fill('#regEmail', 'essai@exemple.org'); await p.fill('#regOrg', 'Essai'); await p.fill('#regPass', 'Abcdef123!x'); await p.fill('#regPassConfirm', 'Abcdef123!x'); await t('#registerBtn'); });
    await agir('Retour', () => t('[data-i18n="register_back"]'));
    await retour();
    await agir('Mot de passe oublié', async () => { await p.fill('#loginEmail', 'essai@exemple.org'); await t('[data-i18n="login_reset"]'); });
    dire(nom + ' · adresse reprise : « ' + await p.inputValue('#fpEmail') + ' »');
    await agir('Envoyer réinitialisation vide', async () => { await p.fill('#fpEmail', ''); await t('#forgotPasswordBtn'); });
    await agir('Envoyer réinitialisation', async () => { await p.fill('#fpEmail', 'essai@exemple.org'); await t('#forgotPasswordBtn'); });
    await agir('Retour', () => t('#forgotPasswordForm [role=button]'));
    await retour();
    await agir('Options zone', async () => { await t('.auth-options summary'); dire(nom + ' · zones : ' + await p.evaluate(() => document.getElementById('loginZonePrioritaire').options.length)); });
    await agir('Bulletin public', () => t('[data-i18n="public_bulletin"]'));
    await shot('bulletin');
    dire(nom + ' · bulletin : ' + await p.evaluate(() => document.getElementById('publicPanelBody').innerText.replace(/\n+/g, ' · ').slice(0, 400)));
    for (const s of ['copierBulletinTexte', 'partagerBulletinWhatsapp']) await agir(s, async () => { await p.evaluate(() => { window.open = () => { (window.__appels = window.__appels || []).push('ouvre'); return null; }; }); await t('#publicPanelShare [onclick^="' + s + '"]'); });
    await agir('Fermer bulletin', () => t('#publicPanel .admin-close'));
    await agir('Méthodologie', () => t('[data-i18n="public_methodo"]'));
    await shot('methodo');
    await agir('Fermer méthodologie', () => t('#publicPanel .admin-close'));
    await agir('Contact', () => t('[data-i18n="public_contact"]'));
    await shot('contact');
    await agir('Contact envoyer vide', () => t('#contactEnvoyer'));
    await agir('Fermer contact', () => t('#contactPanel .admin-close'));
    await agir('Entrée sur lien clavier', async () => { await p.focus('[data-i18n="public_methodo"] >> xpath=..'); await p.keyboard.press('Enter'); });
    await p.evaluate(() => { try { fermerPublicPanel(); } catch (_) {} });
    await agir('EN', () => t('.auth-box [data-lang="en"]'));
    await shot('en');
    await p.evaluate(() => { document.getElementById('authOverlay').scrollTop = 0; });
    dire(nom + ' · haut atteignable : ' + await p.evaluate(() => { const b = document.querySelector('.auth-box [data-lang="fr"]').getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight ? 'oui' : 'NON ' + Math.round(b.top); }));
    for (const [lib, f] of [['bulletin', 'ouvrirBulletinPublic()'], ['méthodo', 'ouvrirMethodologiePublique()']]) {
      await p.evaluate((f) => eval(f), f); await p.waitForTimeout(700);
      dire(nom + ' · EN panneau ' + lib + ' : ' + await p.evaluate(() => document.getElementById('publicPanel').innerText.replace(/\n+/g, ' · ').slice(0, 1500)));
      await p.evaluate(() => fermerPublicPanel());
    }
    for (const [lib, f] of [['accueil', 'showLoginForm()'], ['inscription', 'showRegisterForm()'], ['oubli', 'showForgotPasswordForm()']]) {
      await p.evaluate((f) => eval(f), f); await p.waitForTimeout(400);
      dire(nom + ' · EN ' + lib + ' : ' + await p.evaluate(() => document.querySelector('.auth-box').innerText.replace(/\n+/g, ' · ').slice(0, 900)));
    }
    await p.close();
  }
  fs.writeFileSync(OUT + '/acces.txt', journal.join('\n'));
  await b.close();
})().catch((e) => { console.log('ECHEC', e.message); process.exit(0); });

// Surveillance du site en ligne (25/12/2026) : la page s'ouvre, l'accueil
// s'affiche, aucune erreur de script. Deux essais avant de signaler.
const { chromium } = require('playwright');
const URL_SITE = process.env.URL_SITE || 'https://sentiqs-235ce.web.app/SentiqS_Web.html';
async function essai(nav) {
  const page = await nav.newPage({ viewport: { width: 412, height: 915 }, isMobile: true, locale: 'fr-FR' });
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  try {
    await page.goto(URL_SITE, { waitUntil: 'load', timeout: 60000 });
    await page.waitForSelector('#v3Matinee h2', { state: 'attached', timeout: 90000 });
    await page.waitForTimeout(15000);
  } catch (e) { erreurs.push('accueil non affiché : ' + e.message.split('\n')[0]); }
  await page.close();
  return erreurs;
}
(async () => {
  const nav = await chromium.launch({ args: ['--no-sandbox'] });
  let erreurs = await essai(nav);
  if (erreurs.length) erreurs = await essai(nav);
  await nav.close();
  if (erreurs.length) { console.error('::error::SentiqS en panne : ' + erreurs.join(' | ')); process.exit(1); }
  console.log('Site en bon état.');
})();

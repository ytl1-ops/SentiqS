// Borne le nombre de versions gardées par Firebase Hosting (06/12/2026).
//
// Pourquoi : depuis le 06/12/2026 vers 15 h UTC, chaque déploiement Hosting
// échoue en HTTP 429 « You have exceeded the Hosting storage quota ». Le plan
// gratuit Spark donne 10 Go de stockage Hosting, et par défaut Firebase garde
// TOUTES les versions publiées. Le job firebase de gh-pages-deploy.yml publie
// web/ (~30 Mo, bulletins et rapports compris) plusieurs fois par jour : en
// trois mois, l'historique a rempli le quota. Le miroir
// https://sentiqs-235ce.web.app ne se met plus à jour (Pages, lui, continue).
//
// Le réglage « versions conservées » de la console (Hosting > historique des
// publications) est exposé par l'API REST : sites.config.maxVersions. Au-delà,
// Firebase supprime lui-même les plus anciennes. On n'efface rien à la main.
const ecr = require('./lib/cache-firestore-ecriture');
const { projetDeLaPage } = require('./publier-regles-firestore');

const PORTEE = 'https://www.googleapis.com/auth/cloud-platform';
const VERSIONS_GARDEES = 10;

async function bornerVersions(compte, projet, max, fetchFn) {
  const jeton = await ecr.jetonAcces(compte, fetchFn, PORTEE);
  const url = 'https://firebasehosting.googleapis.com/v1beta1/projects/' + projet +
    '/sites/' + projet + '/config?updateMask=maxVersions';
  const r = await fetchFn(url, {
    method: 'PATCH',
    headers: { authorization: 'Bearer ' + jeton, 'content-type': 'application/json' },
    body: JSON.stringify({ maxVersions: String(max) }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('HTTP ' + r.status + ' : ' + ((d.error && d.error.message) || ''));
  return Number(d.maxVersions || max);
}

async function main() {
  const compte = ecr.lireCompte(process.env.FIREBASE_SERVICE_ACCOUNT || '');
  if (!compte) { console.error('FIREBASE_SERVICE_ACCOUNT absent ou illisible.'); process.exit(1); }
  const projet = projetDeLaPage();
  try {
    const n = await bornerVersions(compte, projet, VERSIONS_GARDEES, fetch);
    console.log('✓ Firebase Hosting : ' + n + ' versions conservées au plus sur ' + projet + '.');
  } catch (e) {
    console.error('✗ Réglage des versions Hosting refusé (' + e.message + ').');
    console.error('  → Console Firebase > Hosting > Historique des publications > ⋮ > Paramètres de conservation : garder ' + VERSIONS_GARDEES + ' versions.');
    process.exit(1);
  }
}

if (require.main === module) main();
module.exports = { bornerVersions, VERSIONS_GARDEES };

// Relie sentiqs.com à Firebase Hosting (demande de YORO, 27/12/2026).
// Idempotent. N'affiche que des informations déjà publiques (DNS, domaines) :
// le journal Actions d'un dépôt public est lisible par tous.
'use strict';
const ecr = require('./lib/cache-firestore-ecriture');
const { projetDeLaPage } = require('./publier-regles-firestore');

const PORTEE = 'https://www.googleapis.com/auth/cloud-platform';
const DOMAINES = [['sentiqs.com', {}], ['www.sentiqs.com', { redirectTarget: 'sentiqs.com' }]];

async function main() {
  const compte = ecr.lireCompte(process.env.FIREBASE_SERVICE_ACCOUNT || '');
  if (!compte) throw new Error('FIREBASE_SERVICE_ACCOUNT absent ou illisible');
  const projet = projetDeLaPage();
  const jeton = await ecr.jetonAcces(compte, fetch, PORTEE);
  async function api(url, methode, corps) {
    const r = await fetch(url, { method: methode || 'GET', headers: { authorization: 'Bearer ' + jeton, 'content-type': 'application/json' }, body: corps && JSON.stringify(corps) });
    const d = await r.json().catch(() => ({}));
    return { ok: r.ok, statut: r.status, d, erreur: (d.error && d.error.message) || '' };
  }
  const base = 'https://firebasehosting.googleapis.com/v1beta1/projects/' + projet + '/sites/' + projet + '/customDomains';
  for (const [nom, corps] of DOMAINES) {
    let r = await api(base + '/' + nom);
    if (r.statut === 404) {
      const c = await api(base + '?customDomainId=' + nom, 'POST', corps);
      console.log(nom + ' : ajout ' + (c.ok ? 'demandé' : 'refusé HTTP ' + c.statut + ' ' + c.erreur));
      if (!c.ok) { process.exitCode = 1; continue; }
    } else console.log(nom + ' : déjà présent (HTTP ' + r.statut + ' ' + r.erreur + ')');
    for (let i = 0; i < 18; i++) {
      r = await api(base + '/' + nom);
      if (r.ok && r.d.requiredDnsUpdates && r.d.requiredDnsUpdates.desired) break;
      await new Promise((ok) => setTimeout(ok, 10000));
    }
    console.log(JSON.stringify({ nom, propriete: r.d.ownershipState, hote: r.d.hostState, certificat: r.d.cert && r.d.cert.state, dns: r.d.requiredDnsUpdates, verification: r.d.cert && r.d.cert.verification, alertes: r.d.issues }, null, 1));
  }
  // Connexion : le domaine doit figurer parmi les domaines autorisés.
  const cfg = 'https://identitytoolkit.googleapis.com/admin/v2/projects/' + projet + '/config';
  const lu = await api(cfg);
  if (!lu.ok) { console.log('Domaines autorisés illisibles : HTTP ' + lu.statut + ' ' + lu.erreur); process.exitCode = 1; return; }
  const avant = lu.d.authorizedDomains || [];
  const ajout = DOMAINES.map((x) => x[0]).filter((n) => !avant.includes(n));
  if (ajout.length) {
    const p = await api(cfg + '?updateMask=authorizedDomains', 'PATCH', { authorizedDomains: avant.concat(ajout) });
    if (!p.ok) { console.log('Ajout aux domaines autorisés refusé : HTTP ' + p.statut + ' ' + p.erreur); process.exitCode = 1; return; }
  }
  console.log('Domaines autorisés : ' + avant.concat(ajout).join(', '));
  // Lecture seule : la clé web est-elle limitée à certaines adresses ?
  const cles = await api('https://apikeys.googleapis.com/v2/projects/' + projet + '/keys');
  console.log('Restrictions des clés : ' + (cles.ok
    ? JSON.stringify((cles.d.keys || []).map((k) => ({ nom: k.displayName, adresses: (k.restrictions && k.restrictions.browserKeyRestrictions && k.restrictions.browserKeyRestrictions.allowedReferrers) || 'aucune limite' })))
    : 'non lisibles (HTTP ' + cles.statut + ')'));
}
main().catch((e) => { console.error('Échec : ' + e.message); process.exit(1); });

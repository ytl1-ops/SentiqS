// OUTIL TEMPORAIRE (20/12/2026) : vérifie, sans rien afficher à personne, que
// le compte de service de la collecte peut envoyer par Firebase Cloud
// Messaging (API activée, droit d'envoi). FCM « validate_only » sur un jeton
// fictif : 400 INVALID_ARGUMENT = API et droits en place ; 403 = API
// désactivée ou droit manquant. Rien n'est écrit dans Firestore.
'use strict';
const cache = require('../lib/cache-firestore-ecriture');
const push = require('../lib/alertes-push');
(async () => {
  const compte = cache.lireCompte(process.env.FIREBASE_SERVICE_ACCOUNT);
  if (!compte) { console.log('FIREBASE_SERVICE_ACCOUNT absent'); process.exit(1); }
  const jeton = await cache.jetonAcces(compte, fetch, push.PORTEE_FCM);
  const corps = push.corpsMessage('jeton-fictif-banc', { titre: 'Banc', corps: 'Essai', tag: 'banc', id: '', vue: '', crit: false }, true);
  const r = await fetch('https://fcm.googleapis.com/v1/projects/' + compte.project_id + '/messages:send', {
    method: 'POST', headers: { Authorization: 'Bearer ' + jeton, 'Content-Type': 'application/json' }, body: JSON.stringify(corps),
  });
  const j = await r.json().catch(() => ({}));
  const e = j.error || {};
  console.log('FCM validate_only : HTTP ' + r.status + ' ' + (e.status || '') + ' ' + String(e.message || '').slice(0, 160));
  if (r.status === 400 && e.status === 'INVALID_ARGUMENT') { console.log('✓ API FCM activée et compte de service autorisé (le jeton fictif est refusé, comme prévu).'); return; }
  if (r.ok) { console.log('✓ Accepté en validation seule.'); return; }
  process.exit(1);
})().catch((e) => { console.log('Erreur : ' + (e && e.message)); process.exit(1); });

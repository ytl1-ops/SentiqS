// SentiqS — alertes appli fermée (20/12/2026).
//
// Audit face aux grands outils (Dataminr, Crisis24, Everbridge), 19/12/2026 :
// le premier écart était qu'aucune alerte n'arrivait quand l'appli était
// fermée. La page ne notifie que tant qu'elle est ouverte ; un responsable
// sûreté ne garde pas un onglet ouvert la nuit. YORO : « Appliquées
// recommandations Audit possible dans l'immédiat ».
//
// Le job de collecte appelle envoyer() après chaque passage, avec les FLASH
// et ALERTES du moment (alertesPourPush(), dans la page). Pour chaque appareil
// inscrit (alertes_push/{uid}, écrit par la page quand l'utilisateur autorise
// les notifications), il applique les mêmes réglages que les fenêtres de la
// page (noyau.alertesPushPourCompte) et envoie par Firebase Cloud Messaging,
// API HTTP v1, avec le compte de service déjà utilisé par la collecte : ni
// clé ni service payant en plus.
//
// Trois choix qui expliquent la forme du code :
//  1. Un fait n'est poussé qu'UNE fois, toutes personnes confondues : l'état
//     (alertes_push_etat/_envoyes) garde les ids déjà traités. La toute
//     première fois, rien ne part : on note ce qui existe, sinon chaque
//     abonné recevrait d'un coup les 36 dernières heures.
//  2. Un fait vieux de plus de 6 h n'est jamais poussé (collecte en retard,
//     panne) : une notification périmée sur l'écran verrouillé trompe.
//  3. Un jeton refusé par FCM (appareil désinscrit) est retiré du document,
//     sans toucher aux autres appareils du compte.
'use strict';

const noyau = require('../../web/js/noyau.js');

const PORTEE_FCM = 'https://www.googleapis.com/auth/firebase.messaging';
const AGE_MAX_MS = 6 * 3600 * 1000;
const IDS_GARDES = 3000;
const ETAT = 'alertes_push_etat/_envoyes';

// Erreurs FCM qui veulent dire « ce jeton ne sert plus » (doc FCM v1,
// ErrorCode) : UNREGISTERED (404), ou INVALID_ARGUMENT portant sur le jeton.
function jetonMort(statut, corps) {
  const t = JSON.stringify(corps || {});
  return statut === 404 || /UNREGISTERED/.test(t)
    || (statut === 400 && /registration token|INVALID_ARGUMENT/.test(t) && /token/i.test(t));
}

function corpsMessage(jeton, m, validationSeule) {
  // Message de DONNÉES seulement : le service worker de la page
  // (web/sw-notifications.js) construit la notification, avec le même tag
  // que celles de la page ouverte (pas de doublon), et ouvre l'actu au
  // toucher. Les valeurs de data doivent être des chaînes.
  const corps = {
    message: {
      token: jeton,
      data: { titre: m.titre, corps: m.corps, tag: m.tag, id: m.id || '', vue: m.vue || '', crit: m.crit ? '1' : '0' },
      webpush: { headers: { Urgency: m.crit ? 'high' : 'normal', TTL: '21600' } },
    },
  };
  if (validationSeule) corps.validate_only = true;
  return corps;
}

async function pousser(fetchFn, projet, jetonAcces, jeton, m, validationSeule) {
  const r = await fetchFn('https://fcm.googleapis.com/v1/projects/' + projet + '/messages:send', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + jetonAcces, 'Content-Type': 'application/json' },
    body: JSON.stringify(corpsMessage(jeton, m, validationSeule)),
  });
  let corps = null;
  try { corps = await r.json(); } catch (_) { corps = null; }
  return { ok: r.ok, statut: r.status, corps };
}

/**
 * @param {object} o
 *   o.fsc          client Firestore (scripts/lib/firestore-rest.js)
 *   o.projet       identifiant du projet Firebase
 *   o.jetonFcm     jeton d'accès OAuth, portée firebase.messaging
 *   o.alertes      faits du moment (alertesPourPush de la page)
 *   o.fetchFn      fetch
 *   o.maintenantMs horloge (tests)
 *   o.journal      (ligne) => void
 *   o.validationSeule  true : FCM vérifie sans rien afficher (banc d'essai)
 */
async function envoyer(o) {
  const journal = o.journal || (() => {});
  const now = o.maintenantMs || Date.now();
  const bilan = { nouvelles: 0, comptes: 0, notifications: 0, echecs: 0, jetonsRetires: 0, premiere: false };
  const alertes = (o.alertes || []).filter((a) => a && a.id && (a.level === 'crit' || a.level === 'high'));
  const etat = await o.fsc.lire(ETAT).catch(() => null);
  const deja = new Set(etat && Array.isArray(etat.ids) ? etat.ids : []);
  const ecrireEtat = (ids) => o.fsc.ecrire(ETAT, { ids: Array.from(ids).slice(-IDS_GARDES), maj: new Date(now).toISOString() });

  if (!etat) {
    alertes.forEach((a) => deja.add(a.id));
    await ecrireEtat(deja);
    bilan.premiere = true;
    journal('  Alertes appli fermée : premier passage, ' + alertes.length + ' fait(s) noté(s) sans envoi.');
    return bilan;
  }
  const nouvelles = alertes.filter((a) => !deja.has(a.id));
  nouvelles.forEach((a) => deja.add(a.id));
  const fraiches = nouvelles.filter((a) => a.pubDate && now - a.pubDate <= AGE_MAX_MS && a.pubDate <= now + 3600000);
  bilan.nouvelles = fraiches.length;
  if (!fraiches.length) {
    if (nouvelles.length) await ecrireEtat(deja);
    journal('  Alertes appli fermée : aucun nouveau FLASH ni ALERTE à pousser.');
    return bilan;
  }

  const inscrits = await o.fsc.lister('alertes_push', 1000).catch(() => []);
  for (const doc of inscrits) {
    const d = doc.data || {};
    const jetons = Array.isArray(d.jetons) ? d.jetons.filter((j) => typeof j === 'string' && j) : [];
    if (d.actif === false || !jetons.length) continue;
    const profil = await o.fsc.lire('profiles/' + doc.id).catch(() => null);
    if (!noyau.accesAlertesPush(profil, now)) continue;
    const pourLui = noyau.alertesPushPourCompte(fraiches, profil.data || {});
    const messages = noyau.messagesPush(pourLui, d.langue === 'en' ? 'en' : 'fr');
    if (!messages.length) continue;
    bilan.comptes++;
    const morts = new Set();
    for (const jeton of jetons) {
      for (const m of messages) {
        let r;
        try { r = await pousser(o.fetchFn, o.projet, o.jetonFcm, jeton, m, o.validationSeule); } catch (e) { r = { ok: false, statut: 0, corps: { erreur: String(e && e.message || e) } }; }
        if (r.ok) { bilan.notifications++; continue; }
        if (jetonMort(r.statut, r.corps)) { morts.add(jeton); break; }
        bilan.echecs++;
        journal('  Alertes appli fermée : échec FCM ' + r.statut + ' ' + JSON.stringify(r.corps || {}).slice(0, 200));
      }
    }
    if (morts.size && !o.validationSeule) {
      const restants = jetons.filter((j) => !morts.has(j));
      await o.fsc.ecrire('alertes_push/' + doc.id, Object.assign({}, d, { jetons: restants, maj: new Date(now).toISOString() })).catch(() => {});
      bilan.jetonsRetires += morts.size;
    }
  }
  if (!o.validationSeule) await ecrireEtat(deja);
  journal('  Alertes appli fermée : ' + bilan.nouvelles + ' fait(s) neuf(s), ' + bilan.notifications + ' notification(s) vers '
    + bilan.comptes + ' compte(s), ' + bilan.echecs + ' échec(s), ' + bilan.jetonsRetires + ' appareil(s) retiré(s).');
  return bilan;
}

module.exports = { envoyer, corpsMessage, jetonMort, PORTEE_FCM, AGE_MAX_MS, ETAT };

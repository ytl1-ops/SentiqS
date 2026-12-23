// Écriture du cache d'actus partagé sur Firestore, par le job de collecte.
//
// Pas de dépendance (firebase-admin pèse plus de 100 Mo pour trois appels) :
// le compte de service signe un JWT (RS256, module crypto de Node), l'échange
// contre un jeton OAuth2, puis l'API REST de Firestore reçoit les documents.
// Un compte de service passe par IAM et n'est donc pas soumis aux règles
// Firestore : c'est ce qui permet de garder `allow write: if false` pour tous
// les navigateurs (firebase/firestore.rules).
//
// Le format (annonce + morceaux gzip/base64 sur deux emplacements) est décrit
// dans web/js/cache-firestore.js, qui porte aussi la lecture.
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const commun = require('../../web/js/cache-firestore.js');

const URL_JETON = 'https://oauth2.googleapis.com/token';
const PORTEE = 'https://www.googleapis.com/auth/datastore';

function b64url(x) {
  return Buffer.from(x).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

// Le secret GitHub contient le JSON du compte de service ; on accepte aussi
// ce même JSON encodé en base64 (certains copier-coller préfèrent une ligne).
function lireCompte(brut) {
  const texte = String(brut || '').trim();
  if (!texte) return null;
  let j = null;
  try { j = JSON.parse(texte); } catch (_) {
    try { j = JSON.parse(Buffer.from(texte, 'base64').toString('utf8')); } catch (__) { j = null; }
  }
  if (!j || typeof j.client_email !== 'string' || typeof j.private_key !== 'string' || !j.project_id) return null;
  return { client_email: j.client_email, private_key: j.private_key, project_id: j.project_id };
}

function signerJwt(compte, maintenantS, portee) {
  const iat = maintenantS || Math.floor(Date.now() / 1000);
  const corps = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.'
    + b64url(JSON.stringify({ iss: compte.client_email, scope: portee || PORTEE, aud: URL_JETON, iat, exp: iat + 3600 }));
  const signature = crypto.createSign('RSA-SHA256').update(corps).sign(compte.private_key);
  return corps + '.' + b64url(signature);
}

async function jetonAcces(compte, fetchFn, portee) {
  const r = await fetchAvecReessai(fetchFn, URL_JETON, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')
      + '&assertion=' + encodeURIComponent(signerJwt(compte, null, portee)),
  });
  const d = await r.json().catch(() => null);
  if (!r.ok || !d || !d.access_token) {
    throw new Error('jeton Google refusé (HTTP ' + r.status + (d && d.error ? ' ' + d.error : '') + ')');
  }
  return d.access_token;
}

function encoder(articles) {
  return zlib.gzipSync(Buffer.from(JSON.stringify(articles), 'utf8'), { level: 9 }).toString('base64');
}

// Coupures réseau passagères (audit du 12/12/2026) : deux passages de la
// collecte sur 48 en 24 h (n° 2100 et 2108) ont échoué en « publication
// Firestore a echoue : fetch failed », collecte faite, cache non publié. Une
// écriture PATCH est idempotente : on la rejoue deux fois, après 2 puis 6 s,
// sur une coupure réseau ou une réponse 429/5xx. Un refus 4xx (droits,
// format) ne se rejoue pas : il ne passerait pas mieux la seconde fois.
const PAUSES_REESSAI_MS = [2000, 6000];
async function fetchAvecReessai(fetchFn, url, init, pauses) {
  const attentes = pauses || PAUSES_REESSAI_MS;
  for (let essai = 0; ; essai++) {
    let r = null; let erreur = null;
    try { r = await fetchFn(url, init); } catch (e) { erreur = e; }
    const passager = erreur || (r && (r.status === 429 || r.status >= 500));
    if (!passager || essai >= attentes.length) {
      if (erreur) throw erreur;
      return r;
    }
    await new Promise((ok) => setTimeout(ok, attentes[essai]));
  }
}

async function ecrireDocument(cfg, fetchFn, jeton, id, champs, pauses) {
  const r = await fetchAvecReessai(fetchFn, commun.racine(cfg) + '/' + id, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + jeton },
    body: JSON.stringify({ fields: champs }),
  }, pauses);
  if (!r.ok) {
    const d = await r.json().catch(() => null);
    throw new Error('écriture de ' + id + ' refusée (HTTP ' + r.status + (d && d.error && d.error.message ? ' : ' + d.error.message : '') + ')');
  }
}

// Lecture authentifiée : le job relit le cache qu'il s'apprête à remplacer
// pour le fusionner, sans dépendre de la lecture publique.
async function lireCache(compte, fetchFn, options) {
  const o = options || {};
  const jeton = o.jeton || await jetonAcces(compte, fetchFn);
  const cfg = { projectId: compte.project_id, apiKey: '', cle: o.cle };
  // Avec un jeton, la clé d'API n'est pas requise : on la retire de l'adresse.
  const lire = (url) => fetchFn(url.replace(/\?key=$/, ''), { headers: { Authorization: 'Bearer ' + jeton } });
  const enveloppe = (url, entetes) => lire(url);
  const annonce = await commun.lireAnnonce(cfg, enveloppe);
  if (!annonce) return null;
  // `copie` (scripts/lib/copie-cache.js) : la version gardée du passage
  // précédent évite de retélécharger 3,3 Mo quand elle suffit.
  const copie = o.copie || null;
  const c = await commun.contenu(cfg, enveloppe, annonce, copie ? copie.lire() : null);
  if (copie && c.mode !== 'copie') {
    copie.garder({ updated_at: annonce.updated_at, emplacement: annonce.emplacement, v: annonce.v, donnees: c.donnees });
  }
  if (copie) console.log('Cache partagé relu : ' + c.mode + '.');
  // `donnees` : le contenu tel que publié, avant que l'appelant ne le modifie ;
  // c'est la base de la différence à la prochaine écriture.
  return { articles: Array.isArray(c.articles) ? c.articles : [], updated_at: annonce.updated_at, annonce, donnees: c.donnees };
}

// Différence avec la publication précédente. Rend la liste à annoncer ; vide
// (lecture complète chez tous) au moindre doute. Ne fait jamais échouer
// l'écriture du cache.
async function publierDifference(cfg, fetchFn, jeton, cle, courant, precedent, articles, v) {
  try {
    const avant = precedent && precedent.annonce;
    if (!avant || !courant || !courant.v || courant.v !== avant.v) return [];
    const diff = commun.difference(await commun.decoder(precedent.donnees), articles);
    if (!diff) return [];
    const b64 = encoder(diff);
    if (b64.length > commun.PARTIE_MAX) return [];
    const liste = (courant.deltas || []).slice(-(commun.NB_DELTAS - 1));
    const s = liste.length ? (liste[liste.length - 1].s + 1) % commun.NB_DELTAS : 0;
    await ecrireDocument(cfg, fetchFn, jeton, commun.idDelta(cle, s),
      { d: { stringValue: b64 }, de: { stringValue: courant.v }, v: { stringValue: v } });
    console.log('Différence publiée : ' + diff.m.length + ' actu(s) neuve(s) ou changée(s), ' + diff.r.length
      + ' retirée(s), ' + Math.round(b64.length / 1024) + ' Ko.');
    return liste.concat({ de: courant.v, v, s, o: b64.length });
  } catch (e) {
    console.warn('::warning::Différence du cache non publiée : ' + ((e && e.message) || e));
    return [];
  }
}

// Publie `articles`. Remplit l'emplacement non annoncé, puis bascule
// l'annonce : l'annonce est écrite en DERNIER, un échec en route laisse donc
// l'ancien cache intact et lisible.
async function ecrireCache(compte, articles, fetchFn, options) {
  const o = options || {};
  const jeton = o.jeton || await jetonAcces(compte, fetchFn);
  const cle = o.cle || commun.ID_ANNONCE;
  const cfg = { projectId: compte.project_id };
  let courant = null;
  try {
    const a = await commun.lireAnnonce({ projectId: compte.project_id, apiKey: '', cle }, (url) =>
      fetchFn(url.replace(/\?key=$/, ''), { headers: { Authorization: 'Bearer ' + jeton } }));
    courant = a;
  } catch (_) { courant = null; }
  const emplacement = courant && courant.emplacement === 'a' ? 'b' : 'a';
  const v = Date.now().toString(36) + crypto.randomBytes(4).toString('hex');
  // Différences pour le seul cache d'actus, et seulement si l'appelant donne la
  // version qu'il a relue (`precedent`, rendu par lireCache).
  const deltas = cle === commun.ID_ANNONCE
    ? await publierDifference(cfg, fetchFn, jeton, cle, courant, o.precedent, articles, v) : [];
  const b64 = encoder(articles);
  const morceaux = commun.decouper(b64);
  for (let n = 0; n < morceaux.length; n++) {
    await ecrireDocument(cfg, fetchFn, jeton, commun.idPartie(emplacement, n, cle), { d: { stringValue: morceaux[n] } });
  }
  const maintenant = (o.maintenant ? new Date(o.maintenant) : new Date()).toISOString();
  await ecrireDocument(cfg, fetchFn, jeton, cle, {
    updated_at: { stringValue: maintenant },
    parts: { integerValue: String(morceaux.length) },
    emplacement: { stringValue: emplacement },
    nb: { integerValue: String(articles.length) },
    v: { stringValue: v },
    o: { integerValue: String(b64.length) },
    deltas: { stringValue: JSON.stringify(deltas) },
  });
  return { ok: true, nbArticles: articles.length, parts: morceaux.length, octets: b64.length, emplacement, updated_at: maintenant };
}

module.exports = { lireCompte, signerJwt, jetonAcces, encoder, ecrireCache, lireCache, ecrireDocument, fetchAvecReessai };

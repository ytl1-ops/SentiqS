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

const dormir = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function avecRelances(nom, operation, options) {
  const o = options || {};
  const tentatives = Number.isFinite(o.tentatives) ? o.tentatives : 3;
  const pauseMs = Number.isFinite(o.pauseMs) ? o.pauseMs : 500;
  let derniere;
  for (let n = 1; n <= tentatives; n++) {
    try {
      return await operation(n);
    } catch (e) {
      derniere = e;
      const message = e && e.message ? e.message : String(e);
      const status = e && e.status;
      const transient = /fetch failed|network|ECONNRESET|ETIMEDOUT|EAI_AGAIN|socket hang up/i.test(message)
        || /HTTP (?:429|500|502|503|504)/.test(message)
        || [429, 500, 502, 503, 504].includes(status);
      if (!transient || n >= tentatives) break;
      const delai = pauseMs * (n === 1 ? 1 : 2);
      console.warn(nom + ' — nouvelle tentative ' + (n + 1) + '/' + tentatives + ' dans ' + delai + ' ms (' + message + ')');
      await dormir(delai);
    }
  }
  throw derniere;
}

async function jetonAcces(compte, fetchFn, portee, options) {
  return avecRelances('Jeton OAuth Google', async () => {
    let r;
    try {
      r = await fetchFn(URL_JETON, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')
          + '&assertion=' + encodeURIComponent(signerJwt(compte, null, portee)),
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined,
      });
    } catch (e) {
      throw e;
    }
    const d = await r.json().catch(() => null);
    if (!r.ok || !d || !d.access_token) {
      const erreur = new Error('jeton Google refusé (HTTP ' + r.status + (d && d.error ? ' ' + d.error : '') + ')');
      erreur.status = r.status;
      throw erreur;
    }
    return d.access_token;
  }, options);
}

function encoder(articles) {
  return zlib.gzipSync(Buffer.from(JSON.stringify(articles), 'utf8'), { level: 9 }).toString('base64');
}

async function ecrireDocument(cfg, fetchFn, jeton, id, champs, options) {
  await avecRelances('Écriture Firestore ' + id, async () => {
    let r;
    try {
      r = await fetchFn(commun.racine(cfg) + '/' + id, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + jeton },
        body: JSON.stringify({ fields: champs }),
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined,
      });
    } catch (e) {
      throw e;
    }
    if (!r.ok) {
      const d = await r.json().catch(() => null);
      const erreur = new Error('écriture de ' + id + ' refusée (HTTP ' + r.status + (d && d.error && d.error.message ? ' : ' + d.error.message : '') + ')');
      erreur.status = r.status;
      throw erreur;
    }
  }, options);
}

// Lecture authentifiée : le job relit le cache qu'il s'apprête à remplacer
// pour le fusionner, sans dépendre de la lecture publique.
async function lireCache(compte, fetchFn, options) {
  const o = options || {};
  const jeton = o.jeton || await jetonAcces(compte, fetchFn, undefined, o);
  const cfg = { projectId: compte.project_id, apiKey: '', cle: o.cle };
  const lire = (url) => avecRelances('Lecture Firestore', async () => {
    let r;
    try {
      r = await fetchFn(url.replace(/\?key=$/, ''), {
        headers: { Authorization: 'Bearer ' + jeton },
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined,
      });
    } catch (e) {
      throw e;
    }
    if (!r.ok) {
      const d = await r.json().catch(() => null);
      const erreur = new Error('lecture Firestore refusée (HTTP ' + r.status + (d && d.error && d.error.message ? ' : ' + d.error.message : '') + ')');
      erreur.status = r.status;
      throw erreur;
    }
    return r;
  }, o);
  const enveloppe = (url, entetes) => lire(url);
  const annonce = await commun.lireAnnonce(cfg, enveloppe);
  if (!annonce) return null;
  const b64 = await commun.lireMorceaux(cfg, enveloppe, annonce);
  const articles = await commun.decoder(b64);
  return { articles: Array.isArray(articles) ? articles : [], updated_at: annonce.updated_at, annonce };
}

// Publie `articles`. Remplit l'emplacement non annoncé, puis bascule
// l'annonce : l'annonce est écrite en DERNIER, un échec en route laisse donc
// l'ancien cache intact et lisible.
async function ecrireCache(compte, articles, fetchFn, options) {
  const o = options || {};
  const jeton = o.jeton || await jetonAcces(compte, fetchFn, undefined, o);
  const cle = o.cle || commun.ID_ANNONCE;
  const cfg = { projectId: compte.project_id };
  let courant = null;
  try {
    const a = await commun.lireAnnonce({ projectId: compte.project_id, apiKey: '', cle }, (url) =>
      avecRelances('Lecture annonce Firestore', async () => {
        let r;
        try {
          r = await fetchFn(url.replace(/\?key=$/, ''), { headers: { Authorization: 'Bearer ' + jeton }, signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined });
        } catch (e) {
          throw e;
        }
        if (!r.ok) {
          const erreur = new Error('lecture annonce refusée (HTTP ' + r.status + ')');
          erreur.status = r.status;
          throw erreur;
        }
        return r;
      }, o));
    courant = a && a.emplacement;
  } catch (_) { courant = null; }
  const emplacement = courant === 'a' ? 'b' : 'a';
  const b64 = encoder(articles);
  const morceaux = commun.decouper(b64);
  for (let n = 0; n < morceaux.length; n++) {
    await ecrireDocument(cfg, fetchFn, jeton, commun.idPartie(emplacement, n, cle), { d: { stringValue: morceaux[n] } }, o);
  }
  const maintenant = (o.maintenant ? new Date(o.maintenant) : new Date()).toISOString();
  await ecrireDocument(cfg, fetchFn, jeton, cle, {
    updated_at: { stringValue: maintenant },
    parts: { integerValue: String(morceaux.length) },
    emplacement: { stringValue: emplacement },
    nb: { integerValue: String(articles.length) },
  }, o);
  return { ok: true, nbArticles: articles.length, parts: morceaux.length, octets: b64.length, emplacement, updated_at: maintenant };
}

module.exports = { lireCompte, signerJwt, jetonAcces, encoder, ecrireCache, lireCache, ecrireDocument, avecRelances };

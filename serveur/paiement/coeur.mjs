// Accès automatique après paiement (24/12/2026) — logique serveur, sans
// dépendance. Règle unique : l'accès n'est ouvert QUE sur la réponse de
// Paystack à notre propre question (« cette transaction a-t-elle réussi ? »),
// jamais sur ce que dit le navigateur ou le corps d'un appel reçu.

// Doit rester égal à PRICING_DEFAUT de la page (un test le vérifie).
export const TARIFS = {
  standard: { nom: 'Particulier', prix: 9000 },
  pro: { nom: 'Professionnel', prix: 39000 },
  entreprise: { nom: 'Institution / International', prix: 250000 },
};

// Comme la page : l'année se paie 10 mois, Particulier et Professionnel seuls.
export function montant(forfait, periode) {
  const t = Object.hasOwn(TARIFS, forfait) ? TARIFS[forfait] : null;
  if (!t) return null;
  if (periode === 'an') return forfait === 'entreprise' ? null : t.prix * 10;
  return periode === 'mois' || !periode ? t.prix : null;
}

export function finAbonnement(data, forfait, maintenant, mois = 1) {
  const iso = (d) => d.toISOString().slice(0, 10);
  let base = new Date(maintenant);
  if (data && data.accesJusquau && data.plan === forfait && data.accesJusquau >= iso(base)) base = new Date(data.accesJusquau + 'T12:00:00Z');
  const fin = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + mois, 1, 12));
  fin.setUTCDate(Math.min(base.getUTCDate(), new Date(Date.UTC(fin.getUTCFullYear(), fin.getUTCMonth() + 1, 0)).getUTCDate()));
  return iso(fin);
}

const enc = new TextEncoder();
const b64u = (octets) => btoa(String.fromCharCode(...new Uint8Array(octets))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const RS256 = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };

// Jeton de connexion Firebase du client : signature Google, bon projet, non
// expiré, adresse vérifiée.
export async function verifierJeton(jeton, projet, fetchFn, maintenant) {
  const [t, c, s] = String(jeton || '').split('.');
  if (!s) return null;
  let tete, corps;
  try { tete = JSON.parse(new TextDecoder().decode(deB64u(t))); corps = JSON.parse(new TextDecoder().decode(deB64u(c))); } catch (_) { return null; }
  const sec = Math.floor(maintenant / 1000);
  if (tete.alg !== 'RS256' || corps.aud !== projet || corps.iss !== 'https://securetoken.google.com/' + projet) return null;
  if (!(corps.exp > sec) || !(corps.iat <= sec + 60) || !corps.sub || !corps.email || corps.email_verified !== true) return null;
  const r = await fetchFn('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
  const cle = ((await r.json()).keys || []).find((k) => k.kid === tete.kid);
  if (!cle) return null;
  const pub = await crypto.subtle.importKey('jwk', cle, RS256, false, ['verify']);
  const ok = await crypto.subtle.verify(RS256, pub, deB64u(s), enc.encode(t + '.' + c));
  return ok ? { uid: corps.sub, email: String(corps.email).toLowerCase() } : null;
}

async function hmac512(secret, texte) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-512' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(texte)))].map((o) => o.toString(16).padStart(2, '0')).join('');
}
function egal(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
// Signature d'un appel de Paystack (en-tête daté, ou l'ancien).
export async function signatureValide(entetes, corps, env, maintenant) {
  const nouvelle = entetes.get('paystack-signature');
  if (nouvelle && env.PAYSTACK_WEBHOOK_SECRET) {
    const parts = nouvelle.split(',').map((p) => p.trim());
    const t = (parts.find((p) => p.startsWith('t=')) || '').slice(2);
    if (!t || Math.abs(maintenant / 1000 - Number(t)) > 300) return false;
    const attendu = await hmac512(env.PAYSTACK_WEBHOOK_SECRET, t + '.' + corps);
    return parts.filter((p) => p.startsWith('v1=')).some((p) => egal(p.slice(3).split(':').pop(), attendu));
  }
  const ancienne = entetes.get('x-paystack-signature');
  return !!ancienne && egal(ancienne, await hmac512(env.PAYSTACK_SECRET_KEY, corps));
}

async function paystack(chemin, env, fetchFn, corps) {
  const r = await fetchFn('https://api.paystack.co' + chemin, {
    method: corps ? 'POST' : 'GET',
    headers: { authorization: 'Bearer ' + env.PAYSTACK_SECRET_KEY, 'content-type': 'application/json' },
    body: corps ? JSON.stringify(corps) : undefined,
  });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || !j.status) throw new Error('paystack ' + r.status);
  return j.data;
}

const enEssai = (env) => !String(env.PAYSTACK_SECRET_KEY || '').startsWith('sk_live_');
// En essai, un « paiement » ne coûte rien : il n'ouvre l'accès qu'aux adresses
// d'essai désignées, jamais à un inconnu.
const autorise = (env, email) => !enEssai(env)
  || String(env.EMAILS_ESSAI || '').toLowerCase().split(/[,\s]+/).includes(email);

export async function demarrer({ utilisateur, forfait, periode, env, fetchFn }) {
  const prix = montant(forfait, periode);
  if (!prix) return { code: 400, erreur: 'forfait' };
  if (!autorise(env, utilisateur.email)) return { code: 403, erreur: 'essai' };
  const reference = 'sq-' + crypto.randomUUID();
  const d = await paystack('/transaction/initialize', env, fetchFn, {
    email: utilisateur.email, amount: prix * 100, currency: 'XOF', reference,
    channels: ['mobile_money', 'card'], callback_url: env.SITE + '/SentiqS_Web.html',
    metadata: { uid: utilisateur.uid, forfait, periode: periode === 'an' ? 'an' : 'mois' },
  });
  return { code: 200, url: d.authorization_url, reference };
}

// ── Firestore (compte de service) ────────────────────────────────────────
async function jetonService(env, fetchFn, maintenant) {
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT.trim().startsWith('{') ? env.FIREBASE_SERVICE_ACCOUNT : atob(env.FIREBASE_SERVICE_ACCOUNT));
  const sec = Math.floor(maintenant / 1000);
  const non = b64u(enc.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))) + '.' + b64u(enc.encode(JSON.stringify({
    iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: sec, exp: sec + 3600,
  })));
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----|\s/g, '')), (c) => c.charCodeAt(0));
  const k = await crypto.subtle.importKey('pkcs8', der, RS256, false, ['sign']);
  const jwt = non + '.' + b64u(await crypto.subtle.sign(RS256, k, enc.encode(non)));
  const r = await fetchFn('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + jwt,
  });
  const j = await r.json();
  if (!j.access_token) throw new Error('jeton de service');
  return j.access_token;
}
const S = (v) => ({ stringValue: String(v) });

// Confirme UNE transaction : demande à Paystack, puis écrit d'un seul bloc le
// forfait et la trace (paiements_declares/<référence>, qui ne peut naître
// qu'une fois : le même paiement ne donne jamais deux mois).
export async function confirmer({ reference, env, fetchFn, maintenant, uidAttendu }) {
  if (!/^sq-[0-9a-f-]{36}$/.test(String(reference))) return { etat: 'inconnu' };
  const tx = await paystack('/transaction/verify/' + reference, env, fetchFn);
  let meta = tx.metadata;
  if (typeof meta === 'string') { try { meta = JSON.parse(meta); } catch (_) { meta = null; } }
  if (!meta || !meta.uid || !/^[\w-]{1,128}$/.test(meta.uid)) return { etat: 'inconnu' };
  if (uidAttendu && meta.uid !== uidAttendu) return { etat: 'inconnu' };
  // « abandoned » peut précéder un mobile money encore en cours : on attend.
  if (tx.status !== 'success') return { etat: ['failed', 'reversed'].includes(tx.status) ? 'echec' : 'attente' };

  const racine = `projects/${env.PROJET}/databases/(default)/documents`;
  const base = 'https://firestore.googleapis.com/v1/' + racine;
  const jeton = await jetonService(env, fetchFn, maintenant);
  const H = { authorization: 'Bearer ' + jeton, 'content-type': 'application/json' };
  const lire = async (chemin) => { const r = await fetchFn(base + '/' + chemin, { headers: H }); if (r.status === 404) return null; if (!r.ok) throw new Error('firestore ' + r.status); return r.json(); };

  for (let essai = 0; essai < 3; essai++) {
    const trace = await lire('paiements_declares/' + reference);
    if (trace) return { etat: trace.fields.statut.stringValue === 'confirme' ? 'actif' : 'a_verifier' };
    const profil = await lire('profiles/' + meta.uid);
    const f = (profil && profil.fields && profil.fields.data && profil.fields.data.mapValue.fields) || {};
    const data = { plan: f.plan && f.plan.stringValue, accesJusquau: f.accesJusquau && f.accesJusquau.stringValue };
    const email = String((profil && profil.fields.email && profil.fields.email.stringValue) || (tx.customer && tx.customer.email) || '').toLowerCase();
    const tarif = Object.hasOwn(TARIFS, meta.forfait) ? TARIFS[meta.forfait] : null;
    const prix = montant(meta.forfait, meta.periode);
    const conforme = prix && tx.currency === 'XOF' && tx.amount === prix * 100 && tx.reference === reference
      && tx.domain === (enEssai(env) ? 'test' : 'live') && profil && profil.fields.status.stringValue === 'active' && autorise(env, email);
    const iso = new Date(maintenant).toISOString();
    const writes = [{
      update: { name: racine + '/paiements_declares/' + reference, fields: {
        uid: S(meta.uid), email: S(email), nom: S(''), planKey: S(meta.forfait), plan: S(tarif ? tarif.nom : meta.forfait),
        montant: { integerValue: String(Math.round(tx.amount / 100)) }, moyen: S('Paystack' + (enEssai(env) ? ' (essai)' : '')),
        reference: S(reference), note: S(conforme ? '' : 'Reçu mais non activé : à vérifier à la main'),
        statut: S(conforme ? 'confirme' : 'a_verifier'), date: S(iso), ...(conforme ? { traitePar: S('automatique'), traiteLe: S(iso) } : {}),
      } },
      currentDocument: { exists: false },
    }];
    if (conforme) {
      const fin = finAbonnement(data, meta.forfait, maintenant, meta.periode === 'an' ? 12 : 1);
      const [a, m, j] = fin.split('-');
      writes.push({
        update: { name: racine + '/profiles/' + meta.uid, fields: { data: { mapValue: { fields: {
          plan: S(meta.forfait), paiement: S('a_jour'), accesJusquau: S(fin), echeance: S(`${j}/${m}/${a}`) } } } } },
        // Seuls ces champs changent : le reste du profil n'est pas touché.
        updateMask: { fieldPaths: ['data.plan', 'data.paiement', 'data.accesJusquau', 'data.echeance'] },
        currentDocument: { updateTime: profil.updateTime },
      });
    }
    const r = await fetchFn(base + ':commit', { method: 'POST', headers: H, body: JSON.stringify({ writes }) });
    if (r.ok) return { etat: conforme ? 'actif' : 'a_verifier' };
  }
  throw new Error('écriture refusée');
}

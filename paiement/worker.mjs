// Webhook Paystack → accès SentiqS (Cloudflare Worker, offre gratuite).
// Secrets du Worker (jamais dans le dépôt) : PAYSTACK_SECRET_KEY,
// FIREBASE_SERVICE_ACCOUNT. AUTORISER_TEST="1" : accepte les paiements de test.

// Montant payé (FCFA) → forfait et durée. Institution : sur devis, à la main.
export const GRILLE = {
  9000: ['standard', 1], 90000: ['standard', 12],
  39000: ['pro', 1], 390000: ['pro', 12],
};

// Même calcul que finAbonnement() de la page (un test les compare).
export function finAbonnement(u, planKey, aujourdhui, mois = 1) {
  const deux = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate());
  let base = new Date(aujourdhui);
  if (u && u.accesJusquau && u.plan === planKey && u.accesJusquau >= iso(base)) base = new Date(u.accesJusquau + 'T12:00:00');
  const fin = new Date(base.getFullYear(), base.getMonth() + mois, 1, 12);
  fin.setDate(Math.min(base.getDate(), new Date(fin.getFullYear(), fin.getMonth() + 1, 0).getDate()));
  return iso(fin);
}

const octets = (t) => new TextEncoder().encode(t);
const b64url = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export async function signatureValide(corps, signature, secret) {
  if (!secret || !/^[0-9a-f]{128}$/.test(signature || '')) return false;
  const cle = await crypto.subtle.importKey('raw', octets(secret), { name: 'HMAC', hash: 'SHA-512' }, false, ['verify']);
  const sig = Uint8Array.from(signature.match(/../g), (h) => parseInt(h, 16));
  return crypto.subtle.verify('HMAC', cle, sig, octets(corps));
}

async function jeton(compte, f) {
  const pem = compte.private_key.replace(/-----[^-]+-----|\s/g, '');
  const cle = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), (c) => c.charCodeAt(0)),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const iat = Math.floor(Date.now() / 1000);
  const tete = [{ alg: 'RS256', typ: 'JWT' }, {
    iss: compte.client_email, scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 3600,
  }].map((o) => b64url(octets(JSON.stringify(o)))).join('.');
  const jwt = tete + '.' + b64url(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', cle, octets(tete)));
  const r = await f('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + jwt,
  });
  const d = await r.json();
  if (!d.access_token) throw new Error('jeton Google refusé');
  return d.access_token;
}

const texte = (v) => ({ stringValue: v });

/** Active le forfait. Une référence ne sert qu'une fois (écriture atomique). */
export async function activer({ email, plan, mois, reference }, env, f = fetch, maintenant = new Date()) {
  const compte = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
  const docs = 'projects/' + compte.project_id + '/databases/(default)/documents';
  const api = 'https://firestore.googleapis.com/v1/' + docs;
  const h = { Authorization: 'Bearer ' + await jeton(compte, f), 'content-type': 'application/json' };
  const r = await f(api + ':runQuery', { method: 'POST', headers: h, body: JSON.stringify({ structuredQuery: {
    from: [{ collectionId: 'profiles' }], limit: 2,
    where: { fieldFilter: { field: { fieldPath: 'email' }, op: 'EQUAL', value: texte(email) } },
  } }) });
  if (!r.ok) throw new Error('recherche du compte refusée ' + r.status);
  const trouves = (await r.json()).filter((x) => x.document);
  if (trouves.length !== 1) return trouves.length ? 'compte en double' : 'aucun compte';
  const doc = trouves[0].document;
  const data = doc.fields.data?.mapValue?.fields || {};
  const fin = finAbonnement({ plan: data.plan?.stringValue, accesJusquau: data.accesJusquau?.stringValue }, plan, maintenant, mois);
  const maj = {
    plan: texte(plan), accesJusquau: texte(fin), paiement: texte('a_jour'),
    echeance: texte(fin.split('-').reverse().join('/')), dernierPaiement: texte('paystack:' + reference),
  };
  const c = await f(api + ':commit', { method: 'POST', headers: h, body: JSON.stringify({ writes: [
    { update: { name: docs + '/paiements_paystack/' + encodeURIComponent(reference), fields: {
      email: texte(email), plan: texte(plan), fin: texte(fin), date: texte(maintenant.toISOString()),
    } }, currentDocument: { exists: false } },
    { update: { name: doc.name, fields: { data: { mapValue: { fields: maj } } } },
      updateMask: { fieldPaths: Object.keys(maj).map((k) => 'data.' + k) },
      currentDocument: { updateTime: doc.updateTime } },
  ] }) });
  if (c.ok) return 'activé jusqu’au ' + fin;
  const deja = await f(api + '/paiements_paystack/' + encodeURIComponent(reference), { headers: h });
  if (deja.ok) return 'déjà traité';
  throw new Error('activation refusée ' + c.status); // Paystack renverra
}

export async function traiter(request, env, f = fetch) {
  if (request.method !== 'POST') return new Response('SentiqS paiement', { status: 200 });
  const corps = await request.text();
  if (!await signatureValide(corps, request.headers.get('x-paystack-signature'), env.PAYSTACK_SECRET_KEY)) {
    return new Response('signature refusée', { status: 401 });
  }
  const { event, data } = JSON.parse(corps);
  const ignorer = (raison) => { console.log('ignoré : ' + raison + ' ' + (data?.reference || '')); return new Response('ignoré'); };
  if (event !== 'charge.success' || data?.status !== 'success') return ignorer('événement');
  if (data.domain !== 'live' && env.AUTORISER_TEST !== '1') return ignorer('paiement de test');
  if (data.currency !== 'XOF') return ignorer('devise');
  const offre = GRILLE[data.amount / 100];
  if (!offre) return ignorer('montant hors grille');
  const resultat = await activer({ email: String(data.customer?.email || '').toLowerCase(), plan: offre[0], mois: offre[1], reference: data.reference }, env, f);
  console.log(data.reference + ' : ' + resultat);
  return new Response(resultat);
}

export default { fetch: (request, env) => traiter(request, env).catch((e) => { console.log(e.message); return new Response('erreur', { status: 500 }); }) };

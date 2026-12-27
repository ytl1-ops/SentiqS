// Petit serveur de paiement (Cloudflare Workers, offre gratuite).
//   POST /payer     { forfait, periode }    client connecté → page de paiement Paystack
//   POST /verifier  { reference }  au retour du paiement
//   POST /webhook                  appel signé de Paystack
import { verifierJeton, signatureValide, demarrer, confirmer } from './coeur.mjs';

export async function traiter(req, env, fetchFn = fetch, maintenant = Date.now()) {
  const origine = req.headers.get('origin') || '';
  const cors = String(env.ORIGINES || '').split(',').includes(origine)
    ? { 'access-control-allow-origin': origine, 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'POST', vary: 'origin' } : {};
  const dire = (code, corps) => new Response(JSON.stringify(corps), { status: code, headers: { 'content-type': 'application/json', ...cors } });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return dire(405, {});
  const chemin = new URL(req.url).pathname;
  const texte = await req.text();
  if (texte.length > 20000) return dire(413, {});
  try {
    let corps = {};
    try { corps = JSON.parse(texte || '{}'); } catch (_) { return dire(400, {}); }
    if (chemin === '/webhook') {
      if (!(await signatureValide(req.headers, texte, env, maintenant))) return dire(401, {});
      if (corps.event === 'charge.success') await confirmer({ reference: corps.data && corps.data.reference, env, fetchFn, maintenant });
      return dire(200, {});
    }
    const u = await verifierJeton((req.headers.get('authorization') || '').replace(/^Bearer /, ''), env.PROJET, fetchFn, maintenant);
    if (!u) return dire(401, { erreur: 'session' });
    if (chemin === '/payer') {
      const r = await demarrer({ utilisateur: u, forfait: corps.forfait, periode: corps.periode, env, fetchFn });
      return dire(r.code, r);
    }
    if (chemin === '/verifier') return dire(200, await confirmer({ reference: corps.reference, env, fetchFn, maintenant, uidAttendu: u.uid }));
    return dire(404, {});
  } catch (e) {
    console.log('paiement : ' + e.message);
    // 500 : Paystack rappellera.
    return dire(500, { erreur: 'indisponible' });
  }
}
export default { fetch: (req, env) => traiter(req, env) };

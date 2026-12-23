#!/usr/bin/env node
'use strict';
// Passage « résumés rédigés » (18/12/2026), lancé par
// .github/workflows/resumes-actus.yml. Lit le cache partagé, fait écrire
// deux phrases fidèles par article (scripts/lib/resume-ia.js), les plus
// graves d'abord, et réécrit le cache en gardant sa date de publication.
// Sans GEMINI_API_KEY, il ne fait rien : la page garde l'extrait de la source.

const cacheFirestore = require('./lib/cache-firestore-ecriture');
const { resumerLot, aResumeAJour, LOT, MODELE_DEFAUT } = require('./lib/resume-ia');

// Essai (RESUMES_ESSAI=1) : quelques articles, résultat écrit dans un fichier
// à relire, et le cache partagé n'est pas touché.
const ESSAI = process.env.RESUMES_ESSAI === '1';
const MAX_ARTICLES = ESSAI ? 12 : Number(process.env.RESUMES_MAX || 400);
const PAUSE_MS = Number(process.env.RESUMES_PAUSE_MS || 5000);
const RANG = { crit: 0, high: 1, mod: 2 };

function aResumer(articles) {
  return (articles || [])
    .filter((a) => a && a.id && typeof a.analysis === 'string' && a.analysis.trim().length >= 80 && !aResumeAJour(a))
    .sort((x, y) => ((RANG[x.level] ?? 3) - (RANG[y.level] ?? 3)) || ((y.pubDate || 0) - (x.pubDate || 0)))
    .slice(0, MAX_ARTICLES);
}

function reporter(cible, resumes) {
  let n = 0;
  (cible || []).forEach((a) => {
    const r = a && resumes.get(a.id);
    if (r && r.s === a.analysis) { a.ria = r; n++; }
  });
  return n;
}

async function principal() {
  const cle = process.env.GEMINI_API_KEY || '';
  if (!cle) { console.log('GEMINI_API_KEY absente : aucun résumé rédigé, la page garde les extraits.'); return; }
  const compte = cacheFirestore.lireCompte(process.env.FIREBASE_SERVICE_ACCOUNT || '');
  if (!compte) { console.log('FIREBASE_SERVICE_ACCOUNT absent ou illisible.'); return; }
  const copie = require('./lib/copie-cache').copieCache(compte);
  const lu = await cacheFirestore.lireCache(compte, fetch, { copie });
  if (!lu || !lu.articles.length) { console.log('Cache partagé vide.'); return; }
  const liste = aResumer(lu.articles);
  const modele = process.env.GEMINI_MODELE || MODELE_DEFAUT;
  const resumes = new Map();
  let rejets = 0;
  for (let i = 0; i < liste.length; i += LOT) {
    try {
      const r = await resumerLot(liste.slice(i, i + LOT), { cle, modele, fetchFn: fetch });
      r.forEach((v, id) => { if (v) resumes.set(id, v); else rejets++; });
    } catch (e) {
      console.warn('::warning::Lot non résumé : ' + ((e && e.message) || e));
      if (/ 4(01|03)$/.test(String(e && e.message))) break;
    }
    if (i + LOT < liste.length) await new Promise((r) => setTimeout(r, PAUSE_MS));
  }
  console.log('Résumés rédigés : ' + resumes.size + ' gardé(s), ' + rejets + ' rejeté(s) par les garde-fous, sur ' + liste.length + ' article(s) (' + modele + ').');
  [...resumes.entries()].slice(0, 5).forEach(([id, r]) => console.log('  ' + id + ' → ' + (r.fr || r.en)));
  if (ESSAI) {
    const parId = new Map(liste.map((a) => [a.id, a]));
    const sortie = { date: new Date().toISOString(), modele, demandes: liste.length, gardes: resumes.size, rejets,
      exemples: [...resumes.entries()].map(([id, r]) => ({ titre: (parId.get(id) || {}).title || '', source: String((parId.get(id) || {}).analysis || '').slice(0, 400), fr: r.fr, en: r.en })) };
    require('fs').writeFileSync(process.env.RESUMES_ESSAI_SORTIE || 'essai-resumes.json', JSON.stringify(sortie, null, 1));
    console.log('Essai : cache partagé laissé tel quel.');
    return;
  }
  if (!resumes.size) return;
  const frais = await cacheFirestore.lireCache(compte, fetch, { copie });
  const cible = frais && frais.articles.length ? frais : lu;
  const n = reporter(cible.articles, resumes);
  const pub = await cacheFirestore.ecrireCache(compte, cible.articles, fetch, { maintenant: cible.updated_at, precedent: cible });
  console.log('Cache réécrit : ' + n + ' résumé(s) posé(s) sur ' + pub.nbArticles + ' articles.');
}

if (require.main === module) {
  principal().catch((e) => console.warn('::warning::Passage des résumés non terminé : ' + ((e && e.message) || e)));
}

module.exports = { aResumer, reporter };

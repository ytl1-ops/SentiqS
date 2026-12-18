'use strict';
// Résumés courts rédigés (18/12/2026). Demande de YORO : « on ne voudrait pas
// que ça se limite à des titres… quelque chose de succinct qui permet de
// comprendre l'actualité ». Un modèle Gemini (clé GEMINI_API_KEY, côté GitHub
// seulement, jamais dans la page) écrit deux phrases au plus par article, en
// français et en anglais, d'après le SEUL titre et chapô de la source.
//
// Garde-fous, testés par scripts/test/resume-ia.test.js :
//   - la consigne interdit tout fait absent du texte et autorise une réponse vide ;
//   - validerResume() rejette un résumé qui contient un chiffre, une adresse web
//     ou un nom propre absents de la source, ou qui dépasse deux phrases ;
//   - un rejet ne casse rien : la page garde l'extrait de la source.

const MODELE_DEFAUT = 'gemini-3.1-flash-lite';
const LOT = 20;
const RESUME_MAX = 320;

const CONSIGNE = [
  'Tu résumes des dépêches pour une veille de sûreté.',
  'Pour chaque article, écris au plus deux phrases courtes en français (champ "fr") et leur équivalent en anglais (champ "en").',
  'Dis seulement qui, quoi, où et quand, d\'après le titre et le texte fournis, et rien d\'autre.',
  'N\'ajoute aucun fait, chiffre, nom, date, lieu, cause ou conséquence absent du texte. Pas d\'opinion, pas de conseil.',
  'Garde le sens exact des mots ambigus : « enlèvement des stocks », « rapt de bétail », « saisie de marchandises » ou « prendre en otage les usagers » parlent de biens ou d\'une image, pas de personnes enlevées. N\'écris « enlèvement » ou « otage » que si le texte dit qu\'une personne a été enlevée.',
  'Si le texte ne suffit pas pour un résumé fidèle, rends des chaînes vides.',
  'Réponds uniquement par un tableau JSON d\'objets {"id","fr","en"}, dans l\'ordre reçu.',
].join(' ');

function texteSource(a) {
  return [a && a.title, a && a.analysis].filter((t) => typeof t === 'string' && t).join('\n');
}

function normaliser(t) {
  return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// Chiffres : « 1 200 », « 1.200 », « 1,200 » et « 1200 » sont un même nombre.
function nombres(t) {
  return (String(t || '').match(/\d[\d\s.,]*\d|\d/g) || []).map((n) => n.replace(/[\s.,]/g, ''));
}

// Mots à majuscule hors début de phrase : noms de personnes, villes, groupes.
function nomsPropres(t) {
  const out = [];
  String(t || '').split(/(?<=[.!?])\s+/).forEach((phrase) => {
    phrase.split(/\s+/).slice(1).forEach((m) => {
      // Possessif anglais ôté (18/12/2026) : « Somalia's » rejetait un résumé
      // dont la source écrivait « Somalia’s ».
      const w = m.replace(/^[«"“'(]+|[»"”'),.;:!?]+$/g, '').replace(/['’]s$/, '');
      if (/^\p{Lu}[\p{L}'’-]{2,}$/u.test(w)) out.push(w);
    });
  });
  return out;
}

// Noms anglais ↔ français courants, que la traduction a le droit de changer.
const EQUIVALENTS = {
  ivory: 'ivoire', coast: 'ivoire', guinea: 'guinee', cameroon: 'cameroun', chad: 'tchad', senegal: 'senegal',
  nigeria: 'nigeria', niger: 'niger', mali: 'mali', burkina: 'burkina', faso: 'faso', ghana: 'ghana', togo: 'togo',
  benin: 'benin', liberia: 'liberia', morocco: 'maroc', algeria: 'algerie', tunisia: 'tunisie', egypt: 'egypte',
  ethiopia: 'ethiopie', somalia: 'somalie', sudan: 'soudan', kenya: 'kenya', congo: 'congo', africa: 'afrique',
  african: 'africain', france: 'france', french: 'francais', united: 'unies', nations: 'nations', european: 'europeenne',
  union: 'union', president: 'president', army: 'armee', police: 'police', government: 'gouvernement',
  // Ajoutés le 18/12/2026 après l'essai réel : « Inde » rejetait le résumé
  // français d'un article anglais sur l'Inde.
  india: 'inde', saudi: 'saoudite', arabia: 'arabie', china: 'chine', russia: 'russie', libya: 'libye',
  uganda: 'ouganda', tanzania: 'tanzanie', zambia: 'zambie', namibia: 'namibie', mauritania: 'mauritanie',
  eritrea: 'erythree', comoros: 'comores', gambia: 'gambie', mozambique: 'mozambique', rwanda: 'rwanda',
  south: 'sud', sudanese: 'soudanais', nigerian: 'nigerian', somali: 'somalien', yemen: 'yemen', israel: 'israel',
  states: 'etats', state: 'etat', republic: 'republique', democratic: 'democratique', central: 'centrafrique',
};

function validerResume(resume, a) {
  const r = String(resume || '').replace(/\s+/g, ' ').trim();
  if (!r) return '';
  if (r.length < 40 || r.length > RESUME_MAX) return '';
  if (/https?:\/\/|www\./i.test(r)) return '';
  if ((r.match(/[.!?](\s|$)/g) || []).length > 2) return '';
  const src = texteSource(a);
  const srcNombres = new Set(nombres(src));
  if (nombres(r).some((n) => !srcNombres.has(n))) return '';
  const srcNorm = normaliser(src);
  const inconnu = nomsPropres(r).some((nom) => {
    const n = normaliser(nom);
    if (srcNorm.includes(n)) return false;
    return !Object.keys(EQUIVALENTS).some((k) => (EQUIVALENTS[k] === n || k === n) && (srcNorm.includes(k) || srcNorm.includes(EQUIVALENTS[k])));
  });
  return inconnu ? '' : r;
}

function demande(lot) {
  const corps = lot.map((a) => ({ id: a.id, titre: a.title, texte: a.analysis }));
  return {
    systemInstruction: { parts: [{ text: CONSIGNE }] },
    contents: [{ role: 'user', parts: [{ text: JSON.stringify(corps) }] }],
    generationConfig: { temperature: 0, responseMimeType: 'application/json' },
  };
}

function lireReponse(json) {
  const t = json && json.candidates && json.candidates[0] && json.candidates[0].content
    && (json.candidates[0].content.parts || []).map((p) => p.text || '').join('');
  try { const v = JSON.parse(t || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
}

async function resumerLot(lot, { cle, modele, fetchFn }) {
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(modele || MODELE_DEFAUT) + ':generateContent';
  const rep = await fetchFn(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': cle },
    body: JSON.stringify(demande(lot)),
  });
  if (!rep.ok) throw new Error('Gemini a répondu ' + rep.status);
  const parId = new Map(lot.map((a) => [a.id, a]));
  const out = new Map();
  lireReponse(await rep.json()).forEach((r) => {
    const a = r && parId.get(r.id);
    if (!a) return;
    const fr = validerResume(r.fr, a);
    const en = validerResume(r.en, a);
    out.set(a.id, fr || en ? { fr, en, s: a.analysis } : null);
  });
  return out;
}

// Un résumé n'est repris que s'il a été écrit pour le même chapô.
function aResumeAJour(a) {
  return !!(a && a.ria && a.ria.s === a.analysis && (a.ria.fr || a.ria.en));
}

module.exports = { CONSIGNE, MODELE_DEFAUT, LOT, validerResume, demande, lireReponse, resumerLot, aResumeAJour, nombres, nomsPropres };

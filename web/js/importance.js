// ============================================================
// SentiqS — importance d'un fait : la grille des « Dépêches » (Majeur,
// Important, Notable, Information), une seule règle pour l'écran et les
// bulletins.
// ============================================================
(function (racine, fabrique) {
  const api = fabrique();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else racine.SentiqImportance = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const RANG = { crit: 0, high: 1, mod: 2, ok: 3 };
  const rangFait = (f) => (RANG[f.niveau] !== undefined ? RANG[f.niveau] : 3);
  const sansAccents = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // ─── Importance, nature et sources (27/12/2026, d'après « Les Dépêches ») ──
  // Règle FIXE, dite au lecteur : coup d'État ou fait critique d'au moins dix
  // victimes = Majeur ; autre fait critique = Important ; élevé = Notable ;
  // le reste = Information. Une rumeur, une opinion ou un démenti ne dépasse
  // jamais Notable.
  const IMPORTANCE = {
    majeur: { r: 0, col: 'B91C1C', fr: 'Majeur', en: 'Major' },
    important: { r: 1, col: 'C2620A', fr: 'Important', en: 'Important' },
    notable: { r: 2, col: '8A7400', fr: 'Notable', en: 'Notable' },
    information: { r: 3, col: '6B7280', fr: 'Information', en: 'Information' },
  };
  const MARQUES = { dementi: { fr: 'DÉMENTI', en: 'DENIED' }, rumeur: { fr: 'RUMEUR', en: 'RUMOUR' }, opinion: { fr: 'OPINION', en: 'OPINION' } };
  const VICTIMES = '(?:morts?|tue(?:e?s)?|victimes|enleve(?:e?s)?|kidnappe(?:e?s)?|otages|blesse(?:e?s)?|disparus?|dead|killed|abducted|kidnapped|injured|missing)';
  // Ni un âge ni des bêtes : « 91 ans tué », « 29 bovins tués ».
  const BILAN = [new RegExp('(\\d{1,3}(?:[ .,]\\d{3})*|\\d+)\\s+(?!(?:ans|annees?|years?|mois|jours|bovins|tetes|betail|cattle|cows|sheep|goats|moutons|chevres|animaux|animals|anes|donkeys)\\b)(?:[a-z\']+\\s+){0,2}?' + VICTIMES + '\\b', 'g'),
    /\b(?:tue|tuent|enleve|enlevent|kills?|abducts?|kidnaps?)\s+(?:au moins\s+|pres de\s+|plus de\s+|at least\s+)?(\d+)\b(?!\s+(?:bovins|tetes|betail|cattle|cows|sheep|goats|moutons|chevres|animaux|animals|anes|donkeys)\b)/g];
  function bilan(f) {
    const s = sansAccents(f.titre + ' ' + (f.resume || '')).toLowerCase();
    let max = 0;
    // « 36 journalistes tués depuis le début de la guerre » : un cumul, pas ce fait.
    if (/\b(depuis|since)\b/.test(sansAccents(f.titre).toLowerCase())) return 0;
    BILAN.forEach((re) => { re.lastIndex = 0; let m; while ((m = re.exec(s))) { const n = Number(m[1].replace(/\D/g, '')); if (n > max && !(n >= 1900 && n <= 2100)) max = n; } });
    return max;
  }
  function marque(f) {
    const s = sansAccents(f.titre).toLowerCase().replace(/’/g, "'");
    if (/\b(dement|dementi|infirme|intox|infox|fake news|fact.?check|debunk\w*|denies|denied)\b|fausse (information|rumeur|alerte)|n'est pas atteste|n'est atteste/.test(s)) return 'dementi';
    if (/\b(rumeurs?|rumou?rs?|non confirme\w*|unconfirmed)\b/.test(s)) return 'rumeur';
    if (/^(tribune|opinion|edito(rial)?|chronique|point de vue|lettre ouverte|op-?ed|analyse|analysis)\b|\btribune\s*:|\[(tribune|opinion)\]/.test(s)) return 'opinion';
    return '';
  }
  function importance(f) {
    const m = marque(f);
    const b = bilan(f);
    let k = rangFait(f) === 0 ? (f.famille === 'coup' || b >= 10 ? 'majeur' : 'important') : rangFait(f) === 1 ? (b >= 10 ? 'important' : 'notable') : 'information';
    if (m === 'dementi' || m === 'opinion') k = 'information';
    else if (m === 'rumeur' && IMPORTANCE[k].r < 2) k = 'notable';
    return k;
  }
  return { IMPORTANCE, MARQUES, bilan, marque, importance };
});

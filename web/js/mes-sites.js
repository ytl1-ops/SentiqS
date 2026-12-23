// « Mes sites critiques » (23/12/2026) : par site nommé dans le compte, les
// faits récents qui le citent et les rassemblements annoncés. Rien n'est
// calculé sur le niveau d'un pays : c'est une autre lecture des mêmes actus.
// Le rapprochement se fait sur le NOM du site, pas sur des coordonnées.
(function (racine) {
  'use strict';
  const RANG = { crit: 0, high: 1, mod: 2 };
  const rang = (n) => (n in RANG ? RANG[n] : 3);
  const PAR_SITE = 3;

  // concerne(article, sites) : noyau.siteConcerne. Un fait qui nomme deux
  // sites figure sous les deux.
  function lignesSites(sites, actus, concerne) {
    return (sites || []).map((site) => {
      const faits = (actus || []).filter((a) => concerne(a, [site]))
        .sort((a, b) => rang(a.level) - rang(b.level) || (b.pubDate || 0) - (a.pubDate || 0));
      return { site, faits: faits.slice(0, PAR_SITE), total: faits.length, pire: faits.length ? faits[0].level : null };
    }).sort((a, b) => (a.total ? rang(a.pire) : 9) - (b.total ? rang(b.pire) : 9) || b.total - a.total);
  }

  // Prochain événement d'agenda (30 jours) qui nomme le site.
  function evenementSite(site, agenda, concerne, maintenant, tsDe) {
    const debut = new Date(maintenant); debut.setHours(0, 0, 0, 0);
    const t0 = debut.getTime(), fin = t0 + 30 * 86400000;
    return (agenda || []).filter((e) => e && e.status !== 'acheve'
        && concerne({ title: e.title, analysis: [e.lieu, e.desc].filter(Boolean).join(' ') }, [site]))
      .map((e) => ({ e, ts: tsDe(e) }))
      .filter((x) => Math.max(x.ts, Number(x.e._finMs) || x.ts) >= t0 && x.ts <= fin)
      .sort((a, b) => a.ts - b.ts)[0] || null;
  }

  const api = { lignesSites, evenementSite, PAR_SITE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.SentiqMesSites = api;
})(typeof window !== 'undefined' ? window : globalThis);

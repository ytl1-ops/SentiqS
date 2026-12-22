// Fenêtres d'alerte de SentiqS (FLASH, ALERTE, INFOS, NIVEAU) — 19/12/2026.
//
// YORO : « Révise et donne une vue pro des pop-up d'alerte info ou de flash
// info. » Modèle : les consoles d'alerte des services de veille (Dataminr,
// Crisis24, Factal) plutôt que les notifications d'un journal grand public :
//   · une fenêtre ne s'ouvre seule que pour ce qui touche la sûreté :
//       FLASH  = fait critique qui compte dans le niveau du pays ;
//       ALERTE = fait élevé qui compte dans le niveau du pays ;
//     le reste des actus fraîches est regroupé en UNE carte « INFOS » ;
//   · une carte dit, dans l'ordre où on la lit : le type, le pays, l'heure de
//     publication, le titre (deux lignes au plus), puis la source et sa
//     cotation (Confirmé, Probable, Non confirmé) ;
//   · ni photo de média (règle presse du 18/12/2026), ni drapeau emoji, ni
//     point qui clignote ; une fine barre dit le temps qui reste, et la carte
//     reste ouverte tant que le pointeur ou le doigt est dessus ;
//   · trois cartes au plus à l'écran ; au-delà, une carte de synthèse.
// À l'ouverture de l'appli, les faits déjà publiés ne déferlent pas : une
// seule carte de synthèse (« Depuis votre dernière visite », ou « Ces 36
// dernières heures » à la toute première).
//
// Pur, sans dépendance au DOM : chargé par la page (window.SentiqAlertesPopup)
// et par les tests (module.exports).

(function (racine) {
  'use strict';

  const TYPES = {
    flash: { fr: 'FLASH', en: 'FLASH', couleur: 'var(--r)', duree: 15000 },
    alerte: { fr: 'ALERTE', en: 'ALERT', couleur: 'var(--a)', duree: 11000 },
    infos: { fr: 'INFOS', en: 'NEWS', couleur: 'var(--gr)', duree: 8000 },
    niveau: { fr: 'NIVEAU', en: 'LEVEL', couleur: 'var(--gr)', duree: 10000 },
    synthese: { fr: 'SYNTHÈSE', en: 'SUMMARY', couleur: 'var(--gr)', duree: 12000 },
    maj: { fr: 'MISE À JOUR', en: 'UPDATE', couleur: 'var(--g)', duree: 11000 },
    resume: { fr: 'RÉSUMÉ', en: 'DIGEST', couleur: 'var(--gr)', duree: 14000 },
    ok: { fr: '', en: '', couleur: 'var(--g)', duree: 2600 },
  };
  // Cartes visibles en même temps ; au-delà, une carte de synthèse.
  const CARTES_MAX = 3;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }

  /**
   * Répartit les actus pas encore annoncées.
   * @param {object[]} articles
   * @param {{ estRecent:(a)=>boolean, faitNiveau:(a)=>boolean, dejaVu:(id)=>boolean, pourProfil?:(a)=>boolean }} o
   * @returns {{ flash:object[], alerte:object[], infos:object[] }}
   */
  function trier(articles, o) {
    const r = { flash: [], alerte: [], infos: [] };
    const titres = new Set();
    (articles || []).forEach((a) => {
      if (!a || !a.id || o.dejaVu(a.id) || !o.estRecent(a)) return;
      // Fait masqué par le compte (« Pas pertinent pour moi ») : aucune carte.
      if (typeof o.masque === 'function' && o.masque(a)) return;
      const t = String(a.title || '').toLowerCase().replace(/\s+/g, ' ').trim();
      if (!t || titres.has(t)) return;
      titres.add(t);
      const surete = (a.level === 'crit' || a.level === 'high') && o.faitNiveau(a);
      // Profil du compte (19/12/2026) : un FLASH s'ouvre toujours ; une
      // ALERTE hors du métier choisi rejoint la carte INFOS (voir
      // alerteOuvrePourProfil, noyau). Le fait reste dans le Flux.
      const pourProfil = typeof o.pourProfil !== 'function' || o.pourProfil(a);
      // Pays d'alerte du compte (19/12/2026) : un fait d'un autre pays,
      // FLASH compris, rejoint la carte INFOS ; il reste dans le Flux.
      const mesPays = typeof o.dansMesPays !== 'function' || o.dansMesPays(a);
      if (!mesPays) r.infos.push(a);
      else if (surete && a.level === 'crit') r.flash.push(a);
      else if (surete && pourProfil) r.alerte.push(a);
      else r.infos.push(a);
    });
    const recent = (x, y) => (y.pubDate || 0) - (x.pubDate || 0);
    r.flash.sort(recent); r.alerte.sort(recent); r.infos.sort(recent);
    return r;
  }

  /**
   * Ce qui s'affiche après un rafraîchissement.
   * Première annonce de la session : une synthèse, pas un déferlement.
   * Ensuite : les FLASH puis les ALERTES une à une (CARTES_MAX au plus),
   * le reste dans une synthèse, et les infos en une seule carte.
   * @returns {object[]} descriptions de cartes, dans l'ordre d'affichage
   */
  function planifier(groupes, o) {
    const cartes = [];
    const { flash, alerte, infos } = groupes;
    if (o && o.premiere) {
      if (flash.length || alerte.length) cartes.push({ type: 'synthese', flash, alerte, infos: infos.length });
      return cartes;
    }
    const prio = flash.concat(alerte);
    prio.slice(0, CARTES_MAX).forEach((a) => cartes.push({ type: a.level === 'crit' ? 'flash' : 'alerte', article: a }));
    const reste = prio.slice(CARTES_MAX);
    if (reste.length) cartes.push({ type: 'synthese', flash: reste.filter((a) => a.level === 'crit'), alerte: reste.filter((a) => a.level !== 'crit'), infos: 0, suite: true });
    if (infos.length) cartes.push({ type: 'infos', infos });
    // Téléphone (22/12/2026, YORO : les fenêtres empilées couvraient 80 % de
    // l'écran) : une seule carte, la synthèse de tout ce qui précède.
    if (o && o.telephone && cartes.length > 1) {
      return [{ type: 'synthese', flash: prio.filter((a) => a.level === 'crit'), alerte: prio.filter((a) => a.level !== 'crit'), infos: infos.length, suite: true }];
    }
    return cartes;
  }

  // ── Suite d'un fait (19/12/2026, audit : « des alertes qui semblent
  // critiques, sans suite », Dataminr) ──────────────────────────────────────
  // memoire : { id: { c: cle de cotation, a: cle d'avant ou null, t: heure du
  // changement } }. Seule une MONTÉE (non confirmé → probable → confirmé →
  // validé) ou un démenti de l'analyste (infirmé) fait une mise à jour ; la
  // première fois qu'un fait est vu, on le note sans rien annoncer.
  const RANG_COTATION = { non_confirme: 0, probable: 1, confirme: 2, valide: 3 };
  function suitesCotation(articles, memoire, o) {
    const avant = memoire || {};
    const apres = {};
    const majs = [];
    const maintenant = (o && o.maintenant) || Date.now();
    (articles || []).forEach((a) => {
      if (!a || !a.id || !o.compte(a)) return;
      const cot = o.cotation(a);
      if (!cot || !cot.cle) return;
      const m = avant[a.id];
      if (m && m.c && m.c !== cot.cle) {
        const monte = (RANG_COTATION[cot.cle] || 0) > (RANG_COTATION[m.c] || 0);
        if (monte || cot.cle === 'infirme') {
          majs.push({ article: a, avant: m.c, apres: cot.cle });
          apres[a.id] = { c: cot.cle, a: m.c, t: maintenant };
          return;
        }
      }
      apres[a.id] = m && m.c === cot.cle ? m : { c: cot.cle, a: (m && m.a) || null, t: (m && m.t) || 0 };
    });
    // On garde aussi les faits vus récemment qui ne sont plus dans la liste,
    // dans la limite de MEMOIRE_MAX (les plus récents d'abord).
    Object.keys(avant).forEach((id) => { if (!apres[id]) apres[id] = avant[id]; });
    const ids = Object.keys(apres);
    if (ids.length > MEMOIRE_MAX) {
      ids.sort((x, y) => (apres[y].t || 0) - (apres[x].t || 0)).slice(MEMOIRE_MAX).forEach((id) => { delete apres[id]; });
    }
    return { majs, memoire: apres };
  }
  const MEMOIRE_MAX = 800;

  // ── Résumé matin et soir (19/12/2026) ────────────────────────────────────
  // Rend l'heure du créneau de résumé (8 h ou 18 h, heure de l'appareil) passé
  // depuis le dernier résumé, ou 0 s'il n'y en a pas. Au tout premier appel
  // (dernier = 0), aucun résumé : on part de maintenant.
  const HEURES_RESUME = [8, 18];
  function creneauResume(maintenant, dernier) {
    if (!dernier) return 0;
    const d = new Date(maintenant);
    const candidats = [];
    for (let j = 0; j <= 1; j++) {
      HEURES_RESUME.forEach((h) => {
        const c = new Date(d.getFullYear(), d.getMonth(), d.getDate() - j, h, 0, 0, 0).getTime();
        if (c <= maintenant && c > dernier) candidats.push(c);
      });
    }
    return candidats.length ? Math.max.apply(null, candidats) : 0;
  }

  function nomsPays(liste, nomDe, max) {
    const vus = [];
    liste.forEach((a) => { const n = nomDe(a.cy); if (n && !vus.includes(n)) vus.push(n); });
    const k = max || 3;
    return vus.length > k ? vus.slice(0, k).join(', ') + ' +' + (vus.length - k) : vus.join(', ');
  }

  /**
   * HTML d'une carte. Tout texte venu d'une source est échappé ici.
   * c : { id, type, pays, heure, titre, ligne, cotation:{cle,libelle}, lien, lang }
   */
  function carteHtml(c) {
    const T = TYPES[c.type] || TYPES.infos;
    const en = c.lang === 'en';
    const etiquette = c.etiquette || (en ? T.en : T.fr);
    const fermer = en ? 'Close' : 'Fermer';
    const cot = c.cotation && c.cotation.libelle
      ? '<span class="ap-cot ap-cot-' + esc(c.cotation.cle || '') + '">' + esc(c.cotation.libelle) + '</span>' : '';
    return '<div class="ap-tete">'
        + (etiquette ? '<span class="ap-type">' + esc(etiquette) + '</span>' : '')
        + (c.pays ? '<span class="ap-pays">' + esc(c.pays) + '</span>' : '')
        + '<span class="ap-heure">' + esc(c.heure || '') + '</span>'
        + '<button type="button" class="notif-fermer ap-fermer" data-ap-fermer aria-label="' + fermer + '"><span aria-hidden="true">✕</span></button>'
      + '</div>'
      + (c.titre ? '<div class="ap-titre">' + esc(c.titre) + '</div>' : '')
      + ((c.ligne || cot || c.lien)
        ? '<div class="ap-pied">' + (c.ligne ? '<span class="ap-ligne">' + esc(c.ligne) + '</span>' : '') + cot
          + (c.lien ? '<span class="ap-voir">' + esc(c.lien) + ' ›</span>' : '') + '</div>'
        : '')
      + '<div class="ap-temps" aria-hidden="true"><span style="animation-duration:' + (c.duree || T.duree) + 'ms"></span></div>';
  }

  const api = { TYPES, CARTES_MAX, trier, planifier, nomsPays, carteHtml, esc, suitesCotation, creneauResume, RANG_COTATION, HEURES_RESUME };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else racine.SentiqAlertesPopup = api;
})(typeof window !== 'undefined' ? window : globalThis);

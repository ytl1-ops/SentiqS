// NOTE DE RISQUES SÛRETÉ — 18/12/2026.
// Demande de YORO : « Dans les rapports configure de création de notes de
// risque sûreté via des sélections pays, sujet ou autres paramètres », sur le
// modèle de sa note « succession présidentielle en Côte d'Ivoire », puis « en
// version pdf, word et powerpoint ».
// Plan repris de ce modèle : résumé, risques classés (probabilité, impact,
// effets), ce qui est confirmé et ce qui ne l'est pas, signaux faibles,
// recommandations au responsable sûreté, sources.
// Rien n'est inventé ni généré par un modèle de langue : chaque ligne vient
// des faits collectés par SentiqS sur le périmètre choisi et des repères de
// js/reperes-surete.js (familles d'événements, implications, signaux). La
// probabilité est une estimation par la fréquence des faits relevés, et la
// note le dit. Module pur : la page lui passe les faits déjà normalisés, il
// rend la note et ses trois sorties (page imprimable, Word, PowerPoint) et
// le message texte. Testé en Node (scripts/test/note-risques.test.js).
(function (racine, fabrique) {
  if (typeof module === 'object' && module.exports) module.exports = fabrique(require('./reperes-surete.js'));
  else racine.SentiqNoteRisques = fabrique(racine.SentiqReperes);
})(typeof self !== 'undefined' ? self : this, function (Reperes) {
  'use strict';

  const JOUR = 86400000;
  const RANG = { crit: 4, high: 3, mod: 2, ok: 1 };
  const NIVEAU_FAIT = { crit: 'Critique', high: 'Élevé', mod: 'Modéré', ok: 'Faible' };
  const COTATION = { confirme: 'Confirmé', valide: 'Confirmé (validé par l\'analyste)', probable: 'Probable', non_confirme: 'Non confirmé', infirme: 'Démenti' };
  const RANG_COT = { infirme: 0, non_confirme: 1, probable: 2, confirme: 3, valide: 3 };

  // Familles d'événements de js/reperes-surete.js, dites comme un risque.
  const FAMILLES = {
    attaque: { nom: 'Attaques armées et terrorisme', scenario: 'Nouvelles attaques armées sur les axes et localités de la zone' },
    enlevement: { nom: 'Enlèvements', scenario: 'Nouveaux enlèvements visant des civils, des personnels ou des visiteurs' },
    coup: { nom: 'Instabilité institutionnelle', scenario: 'Coup de force, mutinerie ou crise au sommet de l\'État' },
    manifestation: { nom: 'Manifestations et grèves', scenario: 'Mobilisations, grèves ou troubles à l\'ordre public' },
    criminalite: { nom: 'Criminalité', scenario: 'Braquages, vols et criminalité visant les personnes et les biens' },
    homicide: { nom: 'Violences criminelles', scenario: 'Violences meurtrières localisées' },
    politique: { nom: 'Climat politique', scenario: 'Tensions autour des échéances et décisions politiques' },
    justice: { nom: 'Cadre juridique et judiciaire', scenario: 'Décisions de justice ou nouvelles règles ayant un effet sur la sûreté' },
    accident: { nom: 'Accidents et incendies', scenario: 'Accidents graves, incendies ou explosions' },
    naturel: { nom: 'Risques naturels et sanitaires', scenario: 'Inondations, épidémies ou crise sanitaire' },
    frontiere: { nom: 'Frontières et déplacements de population', scenario: 'Fermeture de frontières ou afflux de déplacés' },
    animal: { nom: 'Risques sanitaires de terrain', scenario: 'Morsures, piqûres ou cas sanitaires sur le terrain' },
    drame: { nom: 'Drames individuels', scenario: 'Drames individuels sans lien établi avec la sûreté' },
    contexte: { nom: 'Faits de contexte', scenario: 'Décisions, procédures ou déclarations qui éclairent la situation' },
    categorie: { nom: 'Autres faits', scenario: 'Autres faits relevés par la veille' },
  };
  // Une mesure par famille, pour les recommandations : ce que le responsable
  // sûreté peut faire, pas une redite de l'implication.
  const MESURES = {
    attaque: 'Revoir les déplacements terrestres dans la zone : trajets de jour uniquement, convois si nécessaire, itinéraires de repli et points de contact définis à l\'avance.',
    enlevement: 'Limiter et tracer les déplacements des expatriés et des visiteurs, varier horaires et itinéraires, relire la procédure de crise en cas d\'enlèvement.',
    coup: 'Vérifier le plan d\'évacuation et de continuité : réserves d\'eau, de carburant et de liquidités, moyens de communication de secours, points de regroupement.',
    manifestation: 'Éviter les lieux de rassemblement, prévoir horaires décalés ou télétravail les jours d\'appel à manifester, informer les personnels la veille.',
    criminalite: 'Renforcer la sécurité des sites, des véhicules et des transferts de fonds, et rappeler les consignes sur les arrêts et les trajets de nuit.',
    homicide: 'Rappeler la vigilance aux personnels de la zone et éviter les déplacements isolés dans les localités touchées.',
    politique: 'Caler la veille et les déplacements sur le calendrier politique : éviter les déplacements non essentiels les jours sensibles (annonces, scrutins, décisions).',
    justice: 'Intégrer les nouvelles règles à la sensibilisation des personnels expatriés et locaux.',
    accident: 'Rappeler les consignes de sécurité routière et incendie, et vérifier l\'exposition des sites et des prestataires.',
    naturel: 'Préparer les mesures sanitaires et logistiques : stocks, consignes d\'hygiène, état des routes, centres de soins de référence.',
    frontiere: 'Vérifier avant chaque passage l\'état des points de frontière et des zones d\'accueil sur les itinéraires utilisés.',
    animal: 'Rappeler les gestes de premiers secours et l\'emplacement des centres de soins disposant de sérums ou de vaccins.',
  };
  // Familles qui ne sont pas des risques en soi : rangées après les autres,
  // jamais citées comme signal ni comme risque principal.
  const FAIBLES = ['categorie', 'contexte', 'drame'];
  const FAMILLES_GRAVES = ['coup', 'attaque', 'enlevement', 'manifestation', 'criminalite', 'homicide'];
  // Niveau d'alerte du pays (rouge … vert) vers le niveau de veille du modèle.
  const VEILLE = {
    rouge: { nom: 'Crise', texte: 'cellule de crise activée, déplacements limités au strict nécessaire, point de situation quotidien' },
    marron: { nom: 'Renforcé', texte: 'déplacements soumis à autorisation, contacts d\'urgence vérifiés, point de situation au moins tous les deux jours' },
    orange: { nom: 'Renforcé', texte: 'déplacements soumis à autorisation, contacts d\'urgence vérifiés, point de situation au moins tous les deux jours' },
    jaune: { nom: 'Vigilance', texte: 'veille quotidienne, rappel des consignes aux personnels, déplacements maintenus avec prudence' },
    vert: { nom: 'Vigilance', texte: 'veille quotidienne, rappel des consignes aux personnels, déplacements maintenus avec prudence' },
  };

  function sansAccents(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function nettoyer(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function maj1(s) { s = nettoyer(s); return s.charAt(0).toUpperCase() + s.slice(1); }
  function pluriel(n, mot, motPl) { return n + ' ' + (n > 1 ? (motPl || mot + 's') : mot); }
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  function dateLongue(ms) { const d = new Date(ms); return d.getUTCDate() + (d.getUTCDate() === 1 ? 'er' : '') + ' ' + MOIS[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); }
  function dateCourte(ms) { const d = new Date(ms); return String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCMonth() + 1).padStart(2, '0'); }

  // Le sujet : des termes séparés par des virgules ; un fait est retenu s'il
  // contient l'un d'eux (titre ou résumé, sans accents ni majuscules). Un
  // terme de plusieurs mots est cherché tel quel (« succession présidentielle »).
  function termesSujet(sujet) {
    return String(sujet || '').split(/[,;\n]+/).map((t) => sansAccents(nettoyer(t))).filter((t) => t.length >= 2);
  }
  function correspondSujet(f, termes) {
    if (!termes.length) return true;
    const txt = ' ' + sansAccents([f.titre, f.titreLu, f.resume].filter(Boolean).join(' ')).replace(/[^a-z0-9]+/g, ' ') + ' ';
    return termes.some((t) => {
      const m = t.replace(/[^a-z0-9]+/g, ' ').trim();
      return m && txt.indexOf(' ' + m) !== -1;
    });
  }

  function familleDe(f) {
    if (f.famille) return f.famille;
    if (!Reperes) return 'categorie';
    return Reperes.enjeuxSurete({ titre: f.titre, titreFr: f.titreLu, resume: f.resume, cat: f.cat }).cle;
  }
  function implicationDe(f) {
    if (!Reperes) return '';
    return Reperes.enjeuxSurete({ titre: f.titre, titreFr: f.titreLu, resume: f.resume, cat: f.cat }).texte;
  }
  function estIncident(f) {
    return !!(Reperes && typeof Reperes.compteDansNiveau === 'function' && Reperes.compteDansNiveau({ titre: f.titre, titreFr: f.titreLu, cat: f.cat }));
  }

  // Filtre les faits normalisés selon les critères. Un même fait vu deux
  // fois (flux du jour et cumul du mois) n'est gardé qu'une fois.
  function filtrer(faits, c) {
    c = c || {};
    const cys = c.pays && c.pays.length ? new Set(c.pays) : null;
    const rubs = c.rubriques && c.rubriques.length ? new Set(c.rubriques) : null;
    const termes = termesSujet(c.sujet);
    const fams = c.familles && c.familles.length ? new Set(c.familles) : null;
    const nivMin = RANG[c.niveauMin] || 0;
    const cotMin = c.cotationMin ? RANG_COT[c.cotationMin] : -1;
    const vus = new Set(), garde = [];
    (faits || []).forEach((f) => {
      if (!f || !f.titre) return;
      if (cys && !cys.has(f.cy)) return;
      if (rubs && !rubs.has(f.cat)) return;
      if (c.debutMs && f.ts && f.ts < c.debutMs) return;
      if (c.finMs && f.ts && f.ts > c.finMs) return;
      if ((RANG[f.niveau] || 0) < nivMin) return;
      if (f.cotation === 'infirme') return;
      if (cotMin >= 0 && (RANG_COT[f.cotation] == null ? 1 : RANG_COT[f.cotation]) < cotMin) return;
      if (!correspondSujet(f, termes)) return;
      if (fams && !fams.has(familleDe(f))) return;
      const cle = (f.url || '') + '|' + sansAccents(f.titreLu || f.titre).replace(/[^a-z0-9]+/g, '').slice(0, 80);
      const cleT = 't|' + sansAccents(f.titreLu || f.titre).replace(/[^a-z0-9]+/g, '').slice(0, 80);
      const cleU = f.url ? 'u|' + f.url : null;
      if (vus.has(cleT) || (cleU && vus.has(cleU))) return;
      vus.add(cleT); if (cleU) vus.add(cleU); vus.add(cle);
      garde.push(f);
    });
    return garde;
  }

  function ordreGravite(a, b) {
    return (RANG[b.niveau] || 0) - (RANG[a.niveau] || 0)
      || (RANG_COT[b.cotation] || 0) - (RANG_COT[a.cotation] || 0)
      || (b.nSources || 1) - (a.nSources || 1)
      || (b.ts || 0) - (a.ts || 0);
  }

  // Probabilité estimée qu'un fait de la même famille se reproduise dans la
  // période qui vient : par le nombre de faits relevés, rapporté à la durée
  // observée, et par leur confirmation. Une estimation, dite comme telle.
  function probabilite(n, nConf, jours) {
    const parSemaine = n * 7 / Math.max(1, jours);
    if (parSemaine >= 3 || (nConf >= 2 && parSemaine >= 1.5)) return { cle: 3, nom: 'Élevée' };
    if (parSemaine >= 1 || nConf >= 1) return { cle: 2, nom: 'Moyenne' };
    return { cle: 1, nom: 'Faible' };
  }
  function impact(fam, rangMax) {
    let r = rangMax >= 4 ? 3 : rangMax >= 3 ? 2 : 1;
    if (['drame', 'contexte', 'categorie', 'justice'].includes(fam)) r = Math.min(r, 1);
    if (['accident', 'politique', 'frontiere', 'animal'].includes(fam)) r = Math.min(r, 2);
    if (['coup', 'attaque', 'enlevement'].includes(fam) && rangMax >= 3) r = 3;
    return { cle: r, nom: ['', 'Faible', 'Moyen', 'Fort'][r] };
  }

  function libelleFait(f) { return nettoyer(f.titreLu || f.titre); }
  function lieuFait(f) { return [f.ville, f.pays].filter(Boolean).join(', '); }

  // opts : { pays: [{cy, nom, niveau: 'rouge'…, libelle}], sujet, debutMs,
  //   finMs, maintenantMs, signe, agenda: [{ts, titre, pays}], sourcesVisibles,
  //   libellePerimetre }
  function construire(faits, opts) {
    opts = opts || {};
    const maintenant = opts.maintenantMs || Date.now();
    const debut = opts.debutMs || (faits.length ? Math.min.apply(null, faits.map((f) => f.ts || maintenant)) : maintenant);
    const fin = Math.min(opts.finMs || maintenant, maintenant);
    const jours = Math.max(1, Math.round((fin - debut) / JOUR));
    const tries = faits.slice().sort(ordreGravite);
    const sujet = nettoyer(opts.sujet);
    const perim = opts.libellePerimetre || (opts.pays || []).map((p) => p.nom).join(', ') || 'Afrique';
    const titre = 'Note de risques sûreté : ' + (sujet ? sujet + ' — ' + perim : perim);

    const nb = { crit: 0, high: 0, mod: 0, ok: 0 };
    tries.forEach((f) => { nb[f.niveau] = (nb[f.niveau] || 0) + 1; });
    const nConf = tries.filter((f) => RANG_COT[f.cotation] >= 3).length;
    // « Non confirmé » : la cotation de SentiqS (source seule, non recoupée).
    const nUnique = tries.filter((f) => !f.cotation || f.cotation === 'non_confirme').length;

    // Risques classés, par famille d'événement.
    const parFam = {};
    tries.forEach((f) => {
      const k = familleDe(f);
      (parFam[k] = parFam[k] || []).push(f);
    });
    const risquesTous = Object.keys(parFam).map((k) => {
      const l = parFam[k];
      const nc = l.filter((f) => RANG_COT[f.cotation] >= 3).length;
      const p = probabilite(l.length, nc, jours);
      const im = impact(k, Math.max.apply(null, l.map((f) => RANG[f.niveau] || 0)));
      return {
        cle: k,
        nom: (FAMILLES[k] || FAMILLES.categorie).nom,
        scenario: (FAMILLES[k] || FAMILLES.categorie).scenario,
        probabilite: p.nom, impact: im.nom, score: p.cle * im.cle,
        effets: implicationDe(l[0]),
        n: l.length, nConfirmes: nc,
        exemple: libelleFait(l[0]) + (l[0].ts ? ' (' + dateCourte(l[0].ts) + ')' : ''),
      };
    }).sort((a, b) => b.score - a.score || b.n - a.n);
    // Le tableau garde les vrais risques ; les faits de contexte, drames
    // individuels et autres faits sont comptés à part (horsRisques).
    const horsRisques = risquesTous.filter((r) => FAIBLES.includes(r.cle)).reduce((t, r) => t + r.n, 0);
    const risques = risquesTous.filter((r) => !FAIBLES.includes(r.cle)).slice(0, 8);

    // Niveau du pays et niveau de veille proposé.
    const paysNiv = (opts.pays || []).filter((p) => p.niveau);
    const ordreNiv = ['vert', 'jaune', 'orange', 'marron', 'rouge'];
    const pire = paysNiv.slice().sort((a, b) => ordreNiv.indexOf(b.niveau) - ordreNiv.indexOf(a.niveau))[0] || null;
    const veille = VEILLE[pire ? pire.niveau : 'vert'];

    // Résumé, comme l'ouverture du modèle : ce qui est rapporté, ce qui ne
    // l'est pas encore, le risque principal pour les entreprises.
    // Le risque principal est celui qui vient en tête du tableau ; à score
    // égal, une famille grave passe devant, pour que le résumé et le tableau
    // disent la même chose.
    const tete = risques.length ? risques[0].score : 0;
    const principal = risques.find((r) => r.score === tete && FAMILLES_GRAVES.includes(r.cle)) || risques[0] || null;
    const resume = [];
    if (tries.length) {
      resume.push('Du ' + dateLongue(debut) + ' au ' + dateLongue(fin) + ', SentiqS a relevé ' + pluriel(tries.length, 'fait')
        + (sujet ? ' sur « ' + sujet + ' »' : '') + ' (périmètre : ' + perim + ')'
        + (nb.crit || nb.high ? ', dont ' + [nb.crit ? pluriel(nb.crit, 'critique') : '', nb.high ? pluriel(nb.high, 'élevé') : ''].filter(Boolean).join(' et ') : '') + '.');
      if (paysNiv.length && paysNiv.length <= 3) resume.push('Niveau d\'alerte SentiqS : ' + paysNiv.map((p) => p.nom + ' ' + p.libelle).join(', ') + '.');
      else if (paysNiv.length) {
        // Une région : les pays les plus exposés d'abord, les autres en nombre.
        const hauts = paysNiv.filter((p) => ordreNiv.indexOf(p.niveau) >= 2).sort((a, b) => ordreNiv.indexOf(b.niveau) - ordreNiv.indexOf(a.niveau));
        const reste = paysNiv.length - hauts.length;
        resume.push(hauts.length
          ? 'Niveaux d\'alerte SentiqS les plus hauts : ' + hauts.map((p) => p.nom + ' ' + p.libelle).join(', ') + (reste ? ' ; ' + pluriel(reste, 'autre pays', 'autres pays') + ' en jaune ou en vert.' : '.')
          : 'Niveau d\'alerte SentiqS : ' + pluriel(paysNiv.length, 'pays', 'pays') + ' en jaune ou en vert.');
      }
      resume.push('Cotation : ' + [nConf ? pluriel(nConf, 'fait confirmé', 'faits confirmés') : '', tries.length - nConf - nUnique ? pluriel(tries.length - nConf - nUnique, 'probable') : '',
        nUnique ? pluriel(nUnique, 'non confirmé', 'non confirmés') + ' (source seule, à vérifier)' : ''].filter(Boolean).join(', ') + '.');
      if (principal) resume.push('Risque principal pour les entreprises : ' + principal.nom.toLowerCase() + '. ' + maj1(String(principal.effets).replace(/^[^:]{3,60} : /, '')));
    } else {
      resume.push('Aucun fait ne correspond à ces critères du ' + dateLongue(debut) + ' au ' + dateLongue(fin) + '.');
    }

    // Ce qui est confirmé, ce qui ne l'est pas.
    const statut = (f) => (RANG_COT[f.cotation] >= 3 ? 'Confirmé' : f.cotation === 'probable' ? 'Probable' : 'Non confirmé');
    // Les plus graves de chaque statut : 4 confirmés, 3 probables, 3 non
    // confirmés au plus, pour que la section dise les trois.
    const parStatut = (st, k) => tries.filter((f) => statut(f) === st).slice(0, k);
    const etat = parStatut('Confirmé', 4).concat(parStatut('Probable', 3), parStatut('Non confirmé', 3)).map((f) => ({
      statut: statut(f), fait: libelleFait(f), lieu: lieuFait(f), date: f.ts ? dateCourte(f.ts) : '',
      sources: f.nSources > 1 ? f.nSources + ' sources' : 'source unique',
    })).sort((a, b) => ['Confirmé', 'Probable', 'Non confirmé'].indexOf(a.statut) - ['Confirmé', 'Probable', 'Non confirmé'].indexOf(b.statut));

    // Signaux faibles : ce qui ferait évoluer la lecture (repères par
    // famille) et les faits sérieux encore non recoupés.
    const signaux = [];
    risques.slice(0, 4).forEach((r) => {
      const s = Reperes && Reperes.SURVEILLER[r.cle];
      if (s) signaux.push(r.nom + ' : ' + s);
    });
    tries.filter((f) => (RANG[f.niveau] || 0) >= 3 && RANG_COT[f.cotation] < 3).slice(0, 4)
      .forEach((f) => signaux.push('À recouper : ' + libelleFait(f) + ' (' + [f.source, f.cotation === 'probable' ? 'probable' : 'non confirmé'].filter(Boolean).join(', ') + ')'));

    // Recommandations pour le responsable sûreté.
    const reco = [];
    reco.push('Tenir une veille à trois niveaux (vigilance, renforcé, crise). Niveau proposé aujourd\'hui : ' + veille.nom.toLowerCase()
      + (pire ? ', d\'après le niveau ' + pire.libelle + ' de ' + pire.nom : '') + ' : ' + veille.texte + '.');
    const declencheur = risques.filter((r) => ['coup', 'attaque', 'enlevement'].includes(r.cle))[0];
    reco.push('Passer au niveau supérieur dès qu\'un fait critique est confirmé' + (declencheur ? ' (en particulier : ' + declencheur.nom.toLowerCase() + ')' : '') + ', et non sur une rumeur.');
    reco.push('Distinguer rumeur et fait confirmé : ne déclencher une mesure lourde que sur un fait confirmé ou recoupé par plusieurs sources' + (nUnique ? ' (' + pluriel(nUnique, 'fait non confirmé', 'faits non confirmés') + ' dans cette note)' : '') + '.');
    risques.filter((r) => MESURES[r.cle]).slice(0, 4).forEach((r) => reco.push(MESURES[r.cle]));
    reco.push('Tester la chaîne d\'appel et mettre à jour la liste des contacts d\'urgence des personnels présents' + (perim ? ' (' + perim + ')' : '') + '.');
    const revue = veille.nom === 'Crise' ? 1 : veille.nom === 'Renforcé' ? 3 : 7;
    reco.push('Revoir cette note le ' + dateLongue(maintenant + revue * JOUR) + ', ou plus tôt si un fait critique est confirmé.');

    // Faits marquants, avec leur analyse.
    const marquants = tries.slice(0, opts.maxFaits || 8).map((f) => ({
      titre: libelleFait(f), lieu: lieuFait(f), date: f.ts ? dateCourte(f.ts) : '',
      niveau: NIVEAU_FAIT[f.niveau] || 'Info', cotation: COTATION[f.cotation] || 'Non confirmé',
      sources: f.nSources > 1 ? f.nSources + ' sources' : 'source unique',
      source: f.source || '', url: opts.sourcesVisibles ? (f.url || '') : '',
      implication: implicationDe(f),
      surveiller: Reperes && Reperes.SURVEILLER[familleDe(f)] ? maj1(Reperes.SURVEILLER[familleDe(f)]) : '',
    }));

    // Agenda à venir sur le périmètre.
    const agenda = (opts.agenda || []).filter((e) => e && e.ts && e.ts >= maintenant - JOUR).sort((a, b) => a.ts - b.ts).slice(0, 8)
      .map((e) => ({ date: dateLongue(e.ts), titre: nettoyer(e.titre), pays: e.pays || '' }));

    // Sources : noms des médias et nombre de faits ; les liens seulement si
    // ce compte voit les sources (même règle que les autres documents).
    const parSource = {};
    tries.forEach((f) => { if (f.source) parSource[f.source] = (parSource[f.source] || 0) + 1; });
    const sources = Object.keys(parSource).sort((a, b) => parSource[b] - parSource[a]).map((s) => s + ' (' + parSource[s] + ')');

    return {
      titre, sujet, perimetre: perim,
      date: dateLongue(maintenant), signe: opts.signe || 'SentiqS',
      periode: 'Du ' + dateLongue(debut) + ' au ' + dateLongue(fin),
      total: tries.length, compte: nb, horsRisques, nConfirmes: nConf, nSourceUnique: nUnique,
      resume, risques, etat, signaux, recommandations: reco, marquants, agenda, sources,
      veille: veille.nom,
      noteProbabilite: (horsRisques ? pluriel(horsRisques, 'fait de contexte ou divers', 'faits de contexte ou divers') + ' ne sont pas classés comme risques. ' : '') + 'Probabilité estimée d\'après la fréquence des faits relevés sur la période et leur confirmation ; impact d\'après le fait le plus grave. Estimations non vérifiées, à valider par l\'analyste.',
      methode: 'Note établie à partir des faits collectés par SentiqS dans les médias, agences et institutions suivis, filtrés selon les critères choisis. Implications, signaux et mesures : repères automatiques par type d\'événement, à valider par l\'analyste. Aucun texte n\'est produit par une intelligence artificielle.',
    };
  }

  // ─── Sorties ────────────────────────────────────────────────────────────
  const VERT = '0F4F2A', NUIT = '0B1E3F', GRIS = '6B7280', OR = 'B7791F';
  const COUL_PROBA = { 'Élevée': 'B91C1C', Moyenne: 'B45309', Faible: '15803D' };
  const COUL_IMPACT = { Fort: 'B91C1C', Moyen: 'B45309', Faible: '15803D' };
  const COUL_STATUT = { 'Confirmé': '15803D', Probable: 'B45309', 'Non confirmé': 'B91C1C' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }

  // Message texte (WhatsApp, Telegram, courriel) : l'essentiel, court.
  function texte(n, max) {
    const l = [];
    l.push('🛡️ ' + n.titre.toUpperCase());
    l.push(n.date + ' · ' + n.signe);
    l.push('');
    l.push(n.resume.join(' '));
    if (n.risques.length) {
      l.push(''); l.push('RISQUES CLASSÉS');
      n.risques.slice(0, 4).forEach((r, i) => l.push((i + 1) + '. ' + r.scenario + ' — probabilité ' + r.probabilite.toLowerCase() + ', impact ' + r.impact.toLowerCase()));
    }
    if (n.signaux.length) { l.push(''); l.push('À SURVEILLER'); n.signaux.slice(0, 3).forEach((s) => l.push('• ' + s)); }
    l.push(''); l.push('RECOMMANDATIONS');
    n.recommandations.slice(0, 4).forEach((r, i) => l.push((i + 1) + '. ' + r));
    l.push(''); l.push('(' + n.noteProbabilite + ')');
    let t = l.join('\n');
    max = max || 3500;
    if (t.length > max) t = t.slice(0, max - 2).replace(/\s+\S*$/, '') + ' …';
    return t;
  }

  // Page imprimable (PDF par « Enregistrer en PDF »), au format A4.
  function html(n) {
    const tag = (txt, coul) => '<span class="tag" style="background:#' + coul + '">' + esc(txt) + '</span>';
    const sect = (t) => '<h2>' + esc(t) + '</h2>';
    let h = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>' + esc(n.titre) + '</title><style>'
      + '@page{size:A4;margin:16mm 15mm}*{box-sizing:border-box}body{margin:0;background:#9CA3AF;font-family:Calibri,Carlito,Arial,sans-serif;color:#1F2937;font-size:11.5pt;line-height:1.4}'
      + '.barre{position:sticky;top:0;background:#1E2530;color:#fff;padding:10px 16px;display:flex;gap:10px;align-items:center;justify-content:flex-end;font-size:13px}.barre span{margin-right:auto}.barre button{padding:7px 14px;border:0;border-radius:6px;background:#0F4F2A;color:#fff;font-weight:700;cursor:pointer}'
      + '.feuille{max-width:210mm;margin:16px auto;background:#fff;padding:16mm 15mm}'
      + 'h1{font-size:20pt;color:#0B1E3F;margin:0 0 4px}.meta{color:#6B7280;margin:0 0 14px}.bandeau{border-left:4px solid #0F4F2A;background:#F0FDF4;padding:8px 12px;margin:0 0 12px}'
      + 'h2{font-size:13.5pt;color:#0F4F2A;border-bottom:1.5px solid #0F4F2A;padding-bottom:3px;margin:18px 0 8px;break-after:avoid}'
      + 'table{width:100%;border-collapse:collapse;font-size:10pt}th{background:#0B1E3F;color:#fff;text-align:left;padding:5px 6px}td{border-bottom:1px solid #E5E7EB;padding:5px 6px;vertical-align:top}tr{break-inside:avoid}'
      + '.tag{display:inline-block;color:#fff;border-radius:4px;padding:1px 6px;font-size:9pt;font-weight:700;white-space:nowrap}.leg{color:#6B7280;font-size:9.5pt;font-style:italic}'
      + 'ul,ol{margin:0 0 6px;padding-left:20px}li{margin:0 0 4px}.fait{border:1px solid #E5E7EB;border-left:4px solid #0B1E3F;padding:6px 10px;margin:0 0 8px;break-inside:avoid}.fait b.t{color:#0B1E3F}.fait p{margin:3px 0}a{color:#0F4F2A}'
      + '@media print{body{background:#fff}.barre{display:none}.feuille{margin:0;padding:0;max-width:none}}'
      + '</style></head><body><div class="barre"><span>' + esc(n.titre) + '</span><button onclick="window.print()">Imprimer / Enregistrer en PDF</button></div><div class="feuille">';
    h += '<h1>' + esc(n.titre) + '</h1><p class="meta">' + esc(n.date) + ' · ' + esc(n.signe) + ' · ' + esc(n.periode) + '</p>';
    h += '<div class="bandeau">' + n.resume.map((p) => '<p style="margin:0 0 4px">' + esc(p) + '</p>').join('') + '</div>';
    if (n.risques.length) {
      h += sect('Risques classés') + '<table><tr><th>Risque</th><th>Probabilité</th><th>Impact sûreté</th><th>Effets possibles sur les opérations</th></tr>'
        + n.risques.map((r) => '<tr><td><b>' + esc(r.scenario) + '</b><br><span class="leg">' + esc(pluriel(r.n, 'fait relevé', 'faits relevés')) + (r.nConfirmes ? ', dont ' + r.nConfirmes + ' confirmé' + (r.nConfirmes > 1 ? 's' : '') : '') + '. Ex. : ' + esc(r.exemple) + '</span></td><td>' + tag(r.probabilite, COUL_PROBA[r.probabilite]) + '</td><td>' + tag(r.impact, COUL_IMPACT[r.impact]) + '</td><td>' + esc(r.effets) + '</td></tr>').join('')
        + '</table><p class="leg">' + esc(n.noteProbabilite) + '</p>';
    }
    if (n.etat.length) {
      h += sect('Ce qui est confirmé au ' + n.date) + '<ul>' + n.etat.map((e) => '<li>' + tag(e.statut, COUL_STATUT[e.statut]) + ' ' + esc(e.fait) + ' <span class="leg">(' + esc([e.lieu, e.date, e.sources].filter(Boolean).join(' · ')) + ')</span></li>').join('') + '</ul>';
    }
    if (n.signaux.length) h += sect('Signaux faibles à surveiller') + '<ul>' + n.signaux.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul>';
    h += sect('Recommandations pour le responsable sûreté') + '<ol>' + n.recommandations.map((r) => '<li>' + esc(r) + '</li>').join('') + '</ol>';
    if (n.marquants.length) {
      h += sect('Faits marquants et analyse') + n.marquants.map((m) => '<div class="fait"><b class="t">' + esc(m.titre) + '</b>'
        + '<p class="leg">' + esc([m.lieu, m.date, 'niveau ' + m.niveau.toLowerCase(), m.cotation, m.sources].filter(Boolean).join(' · ')) + '</p>'
        + (m.implication ? '<p><b>Ce que ça implique :</b> ' + esc(m.implication) + '</p>' : '')
        + (m.surveiller ? '<p><b>À surveiller :</b> ' + esc(m.surveiller) + '</p>' : '')
        + (m.url ? '<p class="leg"><a href="' + esc(m.url) + '" rel="noopener">' + esc(m.source || 'Source') + '</a></p>' : (m.source ? '<p class="leg">Source : ' + esc(m.source) + '</p>' : '')) + '</div>').join('');
    }
    if (n.agenda.length) h += sect('À venir') + '<ul>' + n.agenda.map((a) => '<li><b>' + esc(a.date) + '</b> — ' + esc(a.titre) + (a.pays ? ' <span class="leg">(' + esc(a.pays) + ')</span>' : '') + '</li>').join('') + '</ul>';
    h += sect('Sources') + '<p>' + (n.sources.length ? esc(n.sources.slice(0, 40).join(' · ')) + (n.sources.length > 40 ? ' · …' : '') : 'Aucune source pour ce périmètre.') + '</p><p class="leg">' + esc(n.methode) + '</p>';
    return h + '</div></body></html>';
  }

  // Word (bibliothèque docx 8.x, passée par la page).
  function word(D, n) {
    const T = (t, o) => new D.TextRun(Object.assign({ text: String(t == null ? '' : t), font: 'Calibri' }, o || {}));
    const P = (enfants, o) => new D.Paragraph(Object.assign({ children: Array.isArray(enfants) ? enfants : [enfants], spacing: { after: 100 } }, o || {}));
    const H = (t) => new D.Paragraph({ children: [T(t, { bold: true, size: 28, color: VERT })], spacing: { before: 280, after: 120 }, border: { bottom: { style: D.BorderStyle.SINGLE, size: 8, color: VERT, space: 2 } }, keepNext: true });
    const cell = (enfants, o) => new D.TableCell(Object.assign({ children: Array.isArray(enfants) ? enfants : [enfants], margins: { top: 60, bottom: 60, left: 80, right: 80 } }, o || {}));
    const corps = [];
    corps.push(P(T(n.titre, { bold: true, size: 36, color: NUIT })));
    corps.push(P(T(n.date + ' · ' + n.signe + ' · ' + n.periode, { color: GRIS, size: 20 }), { spacing: { after: 200 } }));
    n.resume.forEach((p) => corps.push(P(T(p, { size: 22 }), { shading: { type: D.ShadingType.CLEAR, fill: 'F0FDF4', color: 'auto' }, border: { left: { style: D.BorderStyle.SINGLE, size: 24, color: VERT, space: 6 } } })));
    if (n.risques.length) {
      corps.push(H('Risques classés'));
      const entete = ['Risque', 'Probabilité', 'Impact sûreté', 'Effets possibles sur les opérations'].map((t) => cell(P(T(t, { bold: true, color: 'FFFFFF', size: 19 })), { shading: { type: D.ShadingType.CLEAR, fill: NUIT, color: 'auto' } }));
      const lignes = n.risques.map((r) => new D.TableRow({ cantSplit: true, children: [
        cell([P(T(r.scenario, { bold: true, size: 19 })), P(T(pluriel(r.n, 'fait relevé', 'faits relevés') + (r.nConfirmes ? ', dont ' + r.nConfirmes + ' confirmé' + (r.nConfirmes > 1 ? 's' : '') : '') + '. Ex. : ' + r.exemple, { italics: true, color: GRIS, size: 16 }))]),
        cell(P(T(r.probabilite, { bold: true, color: COUL_PROBA[r.probabilite], size: 19 }))),
        cell(P(T(r.impact, { bold: true, color: COUL_IMPACT[r.impact], size: 19 }))),
        cell(P(T(r.effets, { size: 18 }))),
      ] }));
      corps.push(new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, columnWidths: [3000, 1300, 1300, 3800], rows: [new D.TableRow({ tableHeader: true, children: entete })].concat(lignes) }));
      corps.push(P(T(n.noteProbabilite, { italics: true, color: GRIS, size: 17 }), { spacing: { before: 80, after: 100 } }));
    }
    if (n.etat.length) {
      corps.push(H('Ce qui est confirmé au ' + n.date));
      n.etat.forEach((e) => corps.push(P([T(e.statut + ' : ', { bold: true, color: COUL_STATUT[e.statut], size: 20 }), T(e.fait, { size: 20 }), T(' (' + [e.lieu, e.date, e.sources].filter(Boolean).join(' · ') + ')', { color: GRIS, size: 17 })], { bullet: { level: 0 } })));
    }
    if (n.signaux.length) { corps.push(H('Signaux faibles à surveiller')); n.signaux.forEach((s) => corps.push(P(T(s, { size: 20 }), { bullet: { level: 0 } }))); }
    corps.push(H('Recommandations pour le responsable sûreté'));
    n.recommandations.forEach((r, i) => corps.push(P([T((i + 1) + '. ', { bold: true, color: VERT, size: 20 }), T(r, { size: 20 })], { indent: { left: 300, hanging: 300 } })));
    if (n.marquants.length) {
      corps.push(H('Faits marquants et analyse'));
      n.marquants.forEach((m) => {
        corps.push(P(T(m.titre, { bold: true, color: NUIT, size: 21 }), { keepNext: true, spacing: { before: 120, after: 40 } }));
        corps.push(P(T([m.lieu, m.date, 'niveau ' + m.niveau.toLowerCase(), m.cotation, m.sources].filter(Boolean).join(' · '), { color: GRIS, size: 17 }), { keepNext: true, spacing: { after: 40 } }));
        if (m.implication) corps.push(P([T('Ce que ça implique : ', { bold: true, size: 19 }), T(m.implication, { size: 19 })], { spacing: { after: 40 } }));
        if (m.surveiller) corps.push(P([T('À surveiller : ', { bold: true, size: 19 }), T(m.surveiller, { size: 19 })], { spacing: { after: 40 } }));
        if (m.url && D.ExternalHyperlink) corps.push(P(new D.ExternalHyperlink({ link: m.url, children: [T(m.source || 'Source', { color: VERT, underline: {}, size: 17 })] })));
        else if (m.source) corps.push(P(T('Source : ' + m.source, { color: GRIS, size: 17 })));
      });
    }
    if (n.agenda.length) { corps.push(H('À venir')); n.agenda.forEach((a) => corps.push(P([T(a.date + ' — ', { bold: true, size: 20 }), T(a.titre + (a.pays ? ' (' + a.pays + ')' : ''), { size: 20 })], { bullet: { level: 0 } }))); }
    corps.push(H('Sources'));
    corps.push(P(T(n.sources.length ? n.sources.slice(0, 40).join(' · ') + (n.sources.length > 40 ? ' · …' : '') : 'Aucune source pour ce périmètre.', { size: 18 })));
    corps.push(P(T(n.methode, { italics: true, color: GRIS, size: 17 })));
    return new D.Document({
      creator: n.signe, title: n.titre,
      sections: [{
        properties: { page: { margin: { top: 1000, bottom: 1000, left: 1000, right: 1000 } } },
        footers: { default: new D.Footer({ children: [new D.Paragraph({ alignment: D.AlignmentType.CENTER, children: [T(n.signe + ' · ' + n.titre + ' · page ', { size: 16, color: GRIS }), new D.TextRun({ children: [D.PageNumber.CURRENT], size: 16, color: GRIS, font: 'Calibri' })] })] }) },
        children: corps,
      }],
    });
  }

  // PowerPoint (pptxgenjs 3.x, passé par la page) : 16:9, une idée par diapo.
  function powerpoint(PptxGenJS, n) {
    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE';
    pptx.title = n.titre; pptx.author = n.signe;
    const W = 13.33, M = 0.5;
    let num = 0;
    const pied = (s) => { num++; s.addText(n.signe + ' · ' + n.date, { x: M, y: 7.05, w: 9, h: 0.3, fontSize: 10, color: GRIS, fontFace: 'Calibri' }); s.addText(String(num), { x: W - M - 1, y: 7.05, w: 1, h: 0.3, fontSize: 10, color: GRIS, align: 'right', fontFace: 'Calibri' }); };
    const diapo = (titre) => {
      const s = pptx.addSlide();
      s.addText(titre, { x: M, y: 0.3, w: W - 2 * M, h: 0.6, fontSize: 24, bold: true, color: VERT, fontFace: 'Calibri' });
      s.addShape(pptx.ShapeType ? pptx.ShapeType.line : 'line', { x: M, y: 0.95, w: W - 2 * M, h: 0, line: { color: VERT, width: 1.5 } });
      pied(s);
      return s;
    };
    const puces = (s, items, o) => s.addText(items.map((t) => (typeof t === 'string' ? { text: t, options: { bullet: true, breakLine: true } } : t)), Object.assign({ x: M, y: 1.15, w: W - 2 * M, h: 5.7, fontSize: 15, color: '1F2937', valign: 'top', fontFace: 'Calibri', paraSpaceAfter: 6, fit: 'shrink' }, o || {}));

    // Couverture.
    const c = pptx.addSlide();
    c.background = { color: NUIT };
    c.addText('NOTE DE RISQUES SÛRETÉ', { x: M, y: 1.6, w: W - 2 * M, h: 0.6, fontSize: 20, bold: true, color: 'E6BA6E', align: 'center', fontFace: 'Calibri' });
    c.addText(n.sujet ? n.sujet : n.perimetre, { x: M, y: 2.3, w: W - 2 * M, h: 1.4, fontSize: 36, bold: true, color: 'FFFFFF', align: 'center', fontFace: 'Calibri', fit: 'shrink' });
    if (n.sujet) c.addText(n.perimetre, { x: M, y: 3.7, w: W - 2 * M, h: 0.6, fontSize: 22, color: 'FFFFFF', align: 'center', fontFace: 'Calibri' });
    c.addText(n.date + ' · ' + n.signe + '\n' + n.periode, { x: M, y: 5.3, w: W - 2 * M, h: 0.9, fontSize: 16, color: 'D1D5DB', align: 'center', fontFace: 'Calibri' });
    num++;

    puces(diapo('En résumé'), n.resume.map((p) => ({ text: p, options: { breakLine: true, paraSpaceAfter: 10 } })), { fontSize: 17 });

    if (n.risques.length) {
      const s = diapo('Risques classés');
      const ent = ['Risque', 'Probabilité', 'Impact sûreté', 'Effets possibles sur les opérations'].map((t) => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: NUIT } } }));
      const rows = [ent].concat(n.risques.slice(0, 6).map((r) => [
        { text: r.scenario + '\n(' + pluriel(r.n, 'fait', 'faits') + (r.nConfirmes ? ', ' + r.nConfirmes + ' confirmé' + (r.nConfirmes > 1 ? 's' : '') : '') + ')', options: { bold: true } },
        { text: r.probabilite, options: { bold: true, color: COUL_PROBA[r.probabilite] } },
        { text: r.impact, options: { bold: true, color: COUL_IMPACT[r.impact] } },
        { text: r.effets },
      ]));
      s.addTable(rows, { x: M, y: 1.15, w: W - 2 * M, colW: [3.6, 1.5, 1.5, W - 2 * M - 6.6], fontSize: 11, fontFace: 'Calibri', color: '1F2937', border: { type: 'solid', pt: 0.5, color: 'D1D5DB' }, valign: 'top', autoPage: false });
      s.addText(n.noteProbabilite, { x: M, y: 6.55, w: W - 2 * M, h: 0.45, fontSize: 10, italic: true, color: GRIS, fontFace: 'Calibri' });
    }
    if (n.etat.length) {
      puces(diapo('Ce qui est confirmé au ' + n.date), n.etat.slice(0, 8).map((e) => ({ text: '', options: {} })).length ? n.etat.slice(0, 8).reduce((acc, e) => acc.concat([
        { text: e.statut + ' : ', options: { bold: true, color: COUL_STATUT[e.statut], bullet: true } },
        { text: e.fait, options: {} },
        { text: ' (' + [e.lieu, e.date, e.sources].filter(Boolean).join(' · ') + ')', options: { color: GRIS, fontSize: 12, breakLine: true } },
      ]), []) : [], { fontSize: 14 });
    }
    if (n.signaux.length) puces(diapo('Signaux faibles à surveiller'), n.signaux.slice(0, 8), { fontSize: 15 });
    puces(diapo('Recommandations pour le responsable sûreté'), n.recommandations.map((r) => ({ text: r, options: { bullet: { type: 'number' }, breakLine: true } })), { fontSize: 14 });
    // Faits marquants : deux par diapo, pour rester lisible.
    for (let i = 0; i < Math.min(n.marquants.length, 6); i += 2) {
      const s = diapo('Faits marquants et analyse' + (n.marquants.length > 2 ? ' (' + (i / 2 + 1) + '/' + Math.ceil(Math.min(n.marquants.length, 6) / 2) + ')' : ''));
      n.marquants.slice(i, i + 2).forEach((m, j) => {
        const y = 1.15 + j * 2.9;
        s.addText([
          { text: m.titre, options: { bold: true, color: NUIT, fontSize: 15, breakLine: true } },
          { text: [m.lieu, m.date, 'niveau ' + m.niveau.toLowerCase(), m.cotation, m.sources].filter(Boolean).join(' · '), options: { color: GRIS, fontSize: 11, breakLine: true } },
          m.implication ? { text: 'Ce que ça implique : ', options: { bold: true, fontSize: 12 } } : null,
          m.implication ? { text: m.implication, options: { fontSize: 12, breakLine: true } } : null,
          m.surveiller ? { text: 'À surveiller : ', options: { bold: true, fontSize: 12 } } : null,
          m.surveiller ? { text: m.surveiller, options: { fontSize: 12, breakLine: true } } : null,
          m.url ? { text: m.source || 'Source', options: { fontSize: 11, color: VERT, hyperlink: { url: m.url } } } : (m.source ? { text: 'Source : ' + m.source, options: { fontSize: 11, color: GRIS } } : null),
        ].filter(Boolean), { x: M, y, w: W - 2 * M, h: 2.75, valign: 'top', fontFace: 'Calibri', color: '1F2937', fit: 'shrink', line: { color: 'E5E7EB', width: 0.75 }, margin: 6 });
      });
    }
    if (n.agenda.length) puces(diapo('À venir'), n.agenda.map((a) => a.date + ' — ' + a.titre + (a.pays ? ' (' + a.pays + ')' : '')), { fontSize: 15 });
    const s = diapo('Sources et méthode');
    s.addText(n.sources.length ? n.sources.slice(0, 30).join(' · ') + (n.sources.length > 30 ? ' · …' : '') : 'Aucune source pour ce périmètre.', { x: M, y: 1.15, w: W - 2 * M, h: 3.8, fontSize: 13, color: '1F2937', valign: 'top', fontFace: 'Calibri', fit: 'shrink' });
    s.addText(n.methode, { x: M, y: 5.2, w: W - 2 * M, h: 1.4, fontSize: 12, italic: true, color: GRIS, valign: 'top', fontFace: 'Calibri' });
    return pptx;
  }

  function nomFichier(n, ext) {
    const s = sansAccents((n.sujet ? n.sujet + '-' : '') + n.perimetre).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
    return 'Note-risques-' + (s || 'surete') + '-' + new Date().toISOString().slice(0, 10) + '.' + ext;
  }

  return { FAMILLES, MESURES, VEILLE, termesSujet, correspondSujet, filtrer, construire, texte, html, word, powerpoint, nomFichier, familleDe, probabilite };
});

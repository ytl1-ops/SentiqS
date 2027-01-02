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
  if (typeof module === 'object' && module.exports) module.exports = fabrique(require('./reperes-surete.js'), require('./chiffres-cles.js'));
  else racine.SentiqNoteRisques = fabrique(racine.SentiqReperes, racine.SentiqChiffres);
})(typeof self !== 'undefined' ? self : this, function (Reperes, Chiffres) {
  'use strict';

  const JOUR = 86400000;
  const repli = typeof dedoublonnerPourDocument === 'function' ? dedoublonnerPourDocument
    : (() => { try { return require('./noyau.js').dedoublonnerPourDocument; } catch (_) { return null; } })();
  const RANG = { crit: 4, high: 3, mod: 2, ok: 1 };
  const NIVEAU_FAIT = { crit: 'Critique', high: 'Élevé', mod: 'Modéré', ok: 'Faible' };
  const MENTION_DEFAUT = 'USAGE RESTREINT — RESPONSABLES SÛRETÉ';
  const COTATION = { confirme: 'Confirmé', valide: 'Confirmé (validé par l\'analyste)', probable: 'Probable', non_confirme: 'Non confirmé', infirme: 'Démenti' };
  const RANG_COT = { infirme: 0, non_confirme: 1, probable: 2, confirme: 3, valide: 3 };

  // Familles d'événements de js/reperes-surete.js, dites comme un risque.
  const FAMILLES = {
    attaque: { nom: 'Attaques armées et terrorisme', scenario: 'Nouvelles attaques armées sur les axes et localités de la zone' },
    enlevement: { nom: 'Enlèvements', scenario: 'Nouveaux enlèvements visant des civils, des personnels ou des visiteurs' },
    coup: { nom: 'Instabilité institutionnelle', scenario: 'Coup de force, mutinerie ou crise au sommet de l\'État' },
    manifestation: { nom: 'Manifestations et grèves', scenario: 'Mobilisations, grèves ou troubles à l\'ordre public' },
    criminalite: { nom: 'Criminalité', scenario: 'Braquages, vols et criminalité visant les personnes et les biens' },
    trafic: { nom: 'Trafics et criminalité organisée', scenario: 'Trafics (drogue, médicaments, contrefaçons) et criminalité organisée' },
    societe: { nom: 'Faits de société', scenario: 'Faits de société qui éclairent le contexte social' },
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
    trafic: 'Vérifier les prestataires et les approvisionnements sensibles, et signaler aux personnels les zones de trafic connues.',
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
  const FAIBLES = ['categorie', 'contexte', 'drame', 'societe'];
  const FAMILLES_GRAVES = ['coup', 'attaque', 'enlevement', 'manifestation', 'criminalite', 'homicide'];
  // Niveau d'alerte du pays (rouge … vert) vers le niveau de veille du modèle.
  const VEILLE = {
    rouge: { nom: 'Crise', texte: 'cellule de crise activée, déplacements limités au strict nécessaire, point de situation quotidien' },
    marron: { nom: 'Renforcé', texte: 'déplacements soumis à autorisation, contacts d\'urgence vérifiés, point de situation au moins tous les deux jours' },
    orange: { nom: 'Renforcé', texte: 'déplacements soumis à autorisation, contacts d\'urgence vérifiés, point de situation au moins tous les deux jours' },
    jaune: { nom: 'Vigilance', texte: 'veille quotidienne, rappel des consignes aux personnels, déplacements maintenus avec prudence' },
    vert: { nom: 'Vigilance', texte: 'veille quotidienne, rappel des consignes aux personnels, déplacements maintenus avec prudence' },
  };

  // MÉTHODE (01/01/2027, demande de YORO) : la note suit la boucle OODA
  // (Observer, Orienter, Décider, Agir) et l'appréciation du risque des normes
  // ISO 31000 / 31030 (identifier, analyser, évaluer, traiter, surveiller).
  // Rien n'est ajouté aux faits : ce sont les mêmes, ordonnés pour décider.
  const CIBLES = [
    { nom: 'Personnel', familles: ['attaque', 'enlevement', 'coup', 'manifestation', 'criminalite', 'homicide', 'accident', 'naturel', 'animal'] },
    { nom: 'Déplacements', familles: ['attaque', 'enlevement', 'coup', 'manifestation', 'criminalite', 'accident', 'naturel', 'frontiere', 'politique'] },
    { nom: 'Sites et biens', familles: ['attaque', 'coup', 'manifestation', 'criminalite', 'accident', 'naturel', 'trafic'] },
    { nom: 'Activité et approvisionnement', familles: ['coup', 'manifestation', 'politique', 'justice', 'frontiere', 'trafic', 'naturel'] },
  ];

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

  // CONTRÔLE AVANT AFFICHAGE (18/12/2026). Erreur relevée par YORO : une
  // note sur la Côte d'Ivoire concluait au « risque d'enlèvement des
  // personnels en mission » à partir d'une affaire de chèques de la filière
  // cacao, parce que son chapô parlait de « l'enlèvement des stocks ». Une
  // famille grave (attaque, enlèvement, coup de force, violences) n'est donc
  // retenue que si le TITRE la porte : lue dans le seul chapô, elle ne peut
  // pas faire une conclusion. Le chapô reste utile pour les familles sans
  // gravité (naturel, frontière…).
  function _enjeu(f) {
    if (!Reperes) return { cle: 'categorie', texte: '' };
    const complet = Reperes.enjeuxSurete({ titre: f.titre, titreFr: f.titreLu, resume: f.resume, cat: f.cat }, { sansFamillesDu22: true });
    if (FAMILLES_GRAVES.indexOf(complet.cle) === -1) return complet;
    const titreSeul = Reperes.enjeuxSurete({ titre: f.titre, titreFr: f.titreLu, cat: f.cat }, { sansFamillesDu22: true });
    return titreSeul.cle === complet.cle ? complet : titreSeul;
  }
  function familleDe(f) {
    if (f.famille) return f.famille;
    return _enjeu(f).cle;
  }
  function implicationDe(f) {
    if (f.famille === 'contexte' && Reperes && Reperes.CONTEXTE) return Reperes.CONTEXTE.texte;
    return _enjeu(f).texte;
  }

  // Formats qui ne relatent pas un fait : revue de presse (même après un
  // préfixe « Afrique: »), florilège « 5 infos à ne pas manquer » (souvent
  // coupé en « 5 inf »), tribune signée « (Par Untel) », éditorial.
  const FORMAT_RE = /^(?:revue de (?:la )?presse|editorial|edito|chronique|billet|tribune|lu pour vous)\b|(?:^|[:\-–|]\s*)revue de (?:la )?presse\b|\b\d+\s+inf(?:os?)?(?:\s+a\s+ne\s+pas(?:\s+\w+)?)?\s*(?:\.{3}|…)?\s*$|\(\s*par\s+[^)]{3,60}\)\s*$/;
  // controler(faits) : ce que la note peut affirmer. Écarte les faits
  // rattachés à un autre pays (f.ecarte, posé par la page) et les formats de
  // presse ; ramène à « modéré » un fait critique ou élevé dont le titre ne
  // décrit aucun événement (famille de contexte ou « autres faits ») ;
  // range en contexte un fait d'attaque, d'enlèvement ou de coup de force
  // qui n'est pas un incident sur le terrain (procès, mise en garde,
  // commémoration). Rend des copies : le fait de la page n'est pas modifié.
  // Conseils et vie pratique : pas un fait de sûreté (vu dans la note Côte
  // d'Ivoire du 22/12 : « Cuisson des aliments… », « Riz couché… »).
  const CONSEIL_RE = /idees recues|une etude revele|voici comment|comment (?:eviter|reagir|se proteger|conserver)|cuisson|recette|bienfaits|astuces?\b|bons gestes/;
  // Un démenti (« Non, aucun affrontement… n'est attesté ») n'est pas un
  // incident : il était en tête de la note Côte d'Ivoire du 22/12.
  const DEMENTI_RE = /(?:^|:\s*)non,\s|n'est (?:pas )?(?:atteste|confirme|avere)|\bfake news\b|\bintox\b/;
  function controler(faits) {
    const garde = []; let ecartes = 0, revus = 0;
    (faits || []).forEach((f) => {
      if (!f) return;
      const titre = sansAccents(f.titreLu || f.titre).replace(/[’‘`]/g, "'").trim();
      if (f.ecarte || (CONSEIL_RE.test(titre) && !estIncident(f)) || DEMENTI_RE.test(titre) || FORMAT_RE.test(titre) || FORMAT_RE.test(sansAccents(f.titre).trim())) { ecartes++; return; }
      const g = Object.assign({}, f);
      const fam = familleDe(g);
      if (['coup', 'attaque', 'enlevement'].indexOf(fam) !== -1 && !estIncident(g)) { g.famille = 'contexte'; }
      const famFin = g.famille || fam;
      if ((RANG[g.niveau] || 0) >= 3 && (famFin === 'contexte' || famFin === 'categorie')) { g.niveau = 'mod'; g.niveauRevu = true; revus++; }
      garde.push(g);
    });
    return { faits: garde, ecartes, revus };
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
    return regrouper(garde);
  }

  // Un même événement raconté par plusieurs titres n'est qu'un fait
  // (noyau.js, même règle que les autres documents) ; deux médias distincts
  // le recoupent.
  function regrouper(faits) {
    if (!repli) return faits;
    const arts = faits.map((f, i) => ({
      title: f.titre, pubDate: f.ts || 0, level: f.niveau, cy: f.cy, score: RANG_COT[f.cotation] || 0,
      srcs: [f.source || ('#' + i)], i,
    }));
    return repli(arts, { titreLu: (a) => faits[a.i].titreLu || '' }).map((o) => {
      const f = faits[o.i];
      if (!o._versionsRepliees) return f;
      const n = Math.max(f.nSources || 1, o.srcs.filter((s) => s[0] !== '#').length);
      return Object.assign({}, f, { nSources: n }, n > 1 && (RANG_COT[f.cotation] || 0) < 3 ? { cotation: 'confirme' } : null);
    });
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
    if (['drame', 'contexte', 'categorie', 'justice', 'societe'].includes(fam)) r = Math.min(r, 1);
    if (['accident', 'politique', 'frontiere', 'animal', 'trafic'].includes(fam)) r = Math.min(r, 2);
    if (['coup', 'attaque', 'enlevement'].includes(fam) && rangMax >= 3) r = 3;
    return { cle: r, nom: ['', 'Faible', 'Moyen', 'Fort'][r] };
  }

  // Option « sans source » (YORO, 19/12/2026) : ni nom de média, ni lien,
  // ni « AIP / » en tête de titre ; le fait est présenté et analysé seul.
  let sansSource = false;
  function sansMarque(t, f) {
    if (!sansSource) return t;
    t = t.replace(/^\s*[A-Z][A-Za-z0-9.]{1,15}(?:-[A-Za-z-]{2,25})?\s*\/\s+/, '');
    const src = f && f.source ? String(f.source).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '';
    return src ? t.replace(new RegExp('\\s+[-–—|:]\\s*' + src + '\\s*$', 'i'), '') : t;
  }
  // « Confirmé » à une seule source (captures de YORO, 21/12/2026) : depuis
  // le 18/12/2026 une source officielle capable d'alerter confirme seule
  // (cotationArticle). La ligne doit le dire, sinon « Confirmé » et « source
  // unique » se contredisent sous les yeux du lecteur.
  function mentionSources(f) {
    if (sansSource) return RANG_COT[f.cotation] >= 3 && !(f.nSources > 1) ? 'source officielle' : '';
    if (f.nSources > 1) return ''; // la cotation « Confirmé » le dit (02/01/2027)
    if (f.cotation === 'valide') return 'validé par l\'analyste';
    if (RANG_COT[f.cotation] >= 3) return 'source officielle';
    return '';
  }
  function libelleFait(f) { return sansMarque(nettoyer(f.titreLu || f.titre), f); }
  function lieuFait(f) { return [f.ville, f.pays].filter(Boolean).join(', '); }

  // opts : { pays: [{cy, nom, niveau: 'rouge'…, libelle}], sujet, debutMs,
  //   finMs, maintenantMs, signe, agenda: [{ts, titre, pays}], sourcesVisibles,
  //   libellePerimetre }
  function construire(faits, opts) {
    opts = opts || {};
    sansSource = !!opts.sansSource;
    const ctl = controler(faits);
    faits = ctl.faits;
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
      let im = impact(k, Math.max.apply(null, l.map((f) => RANG[f.niveau] || 0)));
      // Une famille grave sans aucun incident sur le terrain (grève sans
      // trouble, trafic sans violence) ne peut pas porter un impact fort.
      const soutenu = l.some(estIncident);
      if (!soutenu && im.cle > 2) im = { cle: 2, nom: 'Moyen' };
      return {
        cle: k,
        nom: (FAMILLES[k] || FAMILLES.categorie).nom,
        scenario: (FAMILLES[k] || FAMILLES.categorie).scenario,
        probabilite: p.nom, impact: im.nom, score: p.cle * im.cle,
        effets: implicationDe(l[0]),
        n: l.length, nConfirmes: nc, soutenu,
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
    let veille = VEILLE[pire ? pire.niveau : 'vert'];

    // Résumé, comme l'ouverture du modèle : ce qui est rapporté, ce qui ne
    // l'est pas encore, le risque principal pour les entreprises.
    // Le risque principal est celui qui vient en tête du tableau ; à score
    // égal, une famille grave passe devant, pour que le résumé et le tableau
    // disent la même chose.
    const tete = risques.length ? risques[0].score : 0;
    const principal = risques.find((r) => r.score === tete && FAMILLES_GRAVES.includes(r.cle) && r.soutenu) || risques[0] || null;
    // Un risque grave, décrit par des titres, probable et fort, ne peut pas
    // laisser la posture à « vigilance » parce que le niveau du pays est bas :
    // la note propose « renforcé » et dit pourquoi (ISO 31000 : évaluer avant
    // de traiter). Le niveau d'alerte du pays, lui, ne change pas.
    const grave = veille.nom === 'Vigilance' ? risques.find((r) => r.score >= 6 && r.soutenu && ['coup', 'attaque', 'enlevement'].includes(r.cle)) : null;
    if (grave) veille = VEILLE.orange;

    const resume = [];
    if (tries.length) {
      resume.push('Du ' + dateLongue(debut) + ' au ' + dateLongue(fin) + ', ' + pluriel(tries.length, 'fait relevé', 'faits relevés')
        + (sujet ? ' sur « ' + sujet + ' »' : '') + ' (périmètre : ' + perim + ')'
        + (nb.crit || nb.high ? ', dont ' + [nb.crit ? pluriel(nb.crit, 'critique') : '', nb.high ? pluriel(nb.high, 'élevé') : ''].filter(Boolean).join(' et ') : '') + '.');
      if (paysNiv.length && paysNiv.length <= 3) resume.push('Niveau d\'alerte : ' + paysNiv.map((p) => p.nom + ' ' + p.libelle).join(', ') + '.');
      else if (paysNiv.length) {
        // Une région : les pays les plus exposés d'abord, les autres en nombre.
        const hauts = paysNiv.filter((p) => ordreNiv.indexOf(p.niveau) >= 2).sort((a, b) => ordreNiv.indexOf(b.niveau) - ordreNiv.indexOf(a.niveau));
        const reste = paysNiv.length - hauts.length;
        resume.push(hauts.length
          ? 'Niveaux d\'alerte les plus hauts : ' + hauts.map((p) => p.nom + ' ' + p.libelle).join(', ') + (reste ? ' ; ' + pluriel(reste, 'autre pays', 'autres pays') + ' en jaune ou en vert.' : '.')
          : 'Niveau d\'alerte : ' + pluriel(paysNiv.length, 'pays', 'pays') + ' en jaune ou en vert.');
      }
      resume.push('Cotation : ' + [nConf ? pluriel(nConf, 'fait confirmé', 'faits confirmés') : '', tries.length - nConf - nUnique ? pluriel(tries.length - nConf - nUnique, 'probable') : '',
        nUnique ? pluriel(nUnique, 'non confirmé', 'non confirmés') + ' (à vérifier)' : ''].filter(Boolean).join(', ') + '.');
      if (principal) resume.push('Risque principal pour les entreprises : ' + principal.nom.toLowerCase() + '.');
    } else {
      resume.push('Aucun fait ne correspond à ces critères du ' + dateLongue(debut) + ' au ' + dateLongue(fin) + '.');
    }

    // Un responsable sûreté lit d'abord les incidents sur le terrain : ils
    // passent devant les annonces et les déclarations, puis la gravité.
    const lecture = tries.slice().sort((a, b) => (estIncident(b) ? 1 : 0) - (estIncident(a) ? 1 : 0) || ordreGravite(a, b));

    // Ce qui est confirmé, ce qui ne l'est pas.
    const statut = (f) => (RANG_COT[f.cotation] >= 3 ? 'Confirmé' : f.cotation === 'probable' ? 'Probable' : 'Non confirmé');
    // Les plus graves de chaque statut : 4 confirmés, 3 probables, 3 non
    // confirmés au plus, pour que la section dise les trois.
    const enTete = new Set(lecture.slice(0, opts.maxFaits || 8));
    const parStatut = (st, k) => lecture.filter((f) => !FAIBLES.includes(familleDe(f))).filter((f) => statut(f) === st && !enTete.has(f)).slice(0, k);
    const etat = parStatut('Confirmé', 4).concat(parStatut('Probable', 3), parStatut('Non confirmé', 3)).map((f) => ({
      statut: statut(f), fait: libelleFait(f), lieu: lieuFait(f), date: f.ts ? dateCourte(f.ts) : '',
      sources: mentionSources(f),
    })).sort((a, b) => ['Confirmé', 'Probable', 'Non confirmé'].indexOf(a.statut) - ['Confirmé', 'Probable', 'Non confirmé'].indexOf(b.statut));

    // Signaux faibles : ce qui ferait évoluer la lecture (repères par
    // famille) et les faits sérieux encore non recoupés.
    const signaux = [];
    risques.slice(0, 4).forEach((r) => {
      const s = Reperes && Reperes.SURVEILLER[r.cle];
      if (s) signaux.push(r.nom + ' : ' + s);
    });

    // Décider : le traitement, risque par risque.
    const reco = [];
    reco.push('Tenir une veille à trois niveaux (vigilance, renforcé, crise). Niveau proposé aujourd\'hui : ' + veille.nom.toLowerCase()
      + (grave ? ', relevé au-dessus du niveau du pays à cause du risque « ' + grave.nom.toLowerCase() + ' »' : pire ? ', d\'après le niveau ' + pire.libelle + ' de ' + pire.nom : '') + ' : ' + veille.texte + '.');
    const declencheur = risques.filter((r) => ['coup', 'attaque', 'enlevement'].includes(r.cle) && r.soutenu)[0];
    reco.push('Ne déclencher une mesure lourde que sur un fait confirmé ou recoupé, jamais sur une rumeur' + (nUnique ? ' (' + pluriel(nUnique, 'fait non confirmé', 'faits non confirmés') + ' dans cette note)' : '') + '.');
    risques.filter((r) => MESURES[r.cle]).slice(0, 4).forEach((r) => reco.push(r.nom + ' : ' + MESURES[r.cle]));
    const revue = veille.nom === 'Crise' ? 1 : veille.nom === 'Renforcé' ? 3 : 7;

    // Orienter : ce qui est exposé (ISO 31030 : personnes, déplacements,
    // sites, activité), avec le numéro des risques du tableau.
    const exposition = !risques.length ? null : {
      entete: ['Ce qui est exposé', 'Risques en cause (n° du tableau)', 'Probabilité', 'Impact'],
      largeurs: [2300, 4300, 1300, 1300],
      lignes: CIBLES.map((c) => {
        const l = risques.map((r, i) => ({ r, i })).filter((x) => c.familles.includes(x.r.cle));
        if (!l.length) return [c.nom, 'Aucun risque relevé sur la période (ce n\'est pas une absence de risque)', '—', '—'];
        const pire = l.slice().sort((x, y) => y.r.score - x.r.score)[0].r;
        return [c.nom, l.map((x) => (x.i + 1) + '. ' + x.r.nom).join(' ; '), pire.probabilite, pire.impact];
      }),
    };

    // Agir : qui fait quoi, quand, et ce qui fait changer de posture.
    const plan_action = {
      entete: ['Quand', 'Action', 'Qui'],
      largeurs: [2000, 5200, 2000],
      lignes: [
        ['Sous 24 h', 'Diffuser l\'essentiel et le niveau de veille « ' + veille.nom.toLowerCase() + ' » aux équipes concernées', 'Responsable sûreté'],
        ['Sous 24 h', 'Tester la chaîne d\'appel et les contacts d\'urgence des personnels présents', 'Responsable sûreté, RH'],
        ['Sous 7 jours', reco.length > 2 ? 'Mettre en œuvre les mesures de la section « Décider » et désigner un responsable pour chacune' : 'Rappeler les consignes aux personnels', 'Chefs de site'],
        ['Dès un fait critique confirmé', 'Passer au niveau de veille supérieur' + (() => { const d = risques.find((r) => ['coup', 'attaque', 'enlevement'].includes(r.cle) && r.soutenu); return d ? ' (en particulier : ' + d.nom.toLowerCase() + ')' : ''; })(), 'Direction'],
        ['Le ' + dateLongue(maintenant + revue * JOUR), 'Revoir cette note, ou plus tôt si un fait critique est confirmé', 'Responsable sûreté'],
      ],
    };

    // Observer : ce qu'on ne sait pas (ISO 31000 : dire l'incertitude).
    const inconnus = [];
    if (tries.length) {
      if (nUnique) inconnus.push(pluriel(nUnique, 'fait n\'est rapporté', 'faits ne sont rapportés') + ' que par une source, sans recoupement.');
      const seuls = risques.filter((r) => r.n === 1).map((r) => r.nom.toLowerCase());
      if (seuls.length) inconnus.push('Tendance non établie (un seul fait) : ' + seuls.join(', ') + '.');
      const sansLieu = tries.filter((f) => !f.ville).length;
      if (sansLieu) inconnus.push(pluriel(sansLieu, 'fait sans localité précise', 'faits sans localité précise') + ' : leur proximité avec vos sites n\'est pas établie.');
    } else inconnus.push('Aucun fait retenu : la veille ne permet pas de conclure au calme.');
    inconnus.push('La note ne connaît ni vos sites, ni vos trajets, ni vos effectifs : l\'exposition réelle est à confirmer par le responsable sûreté.');

    // La décision proposée, dès la première section.
    if (tries.length) resume.push('Décision proposée : niveau de veille « ' + veille.nom.toLowerCase() + ' » (' + veille.texte + ')' + (grave ? ', relevé à cause du risque « ' + grave.nom.toLowerCase() + ' »' : '') + '. Prochaine revue le ' + dateLongue(maintenant + revue * JOUR) + '.');

    // Faits marquants, avec leur analyse.
    const marquants = lecture.slice(0, opts.maxFaits || 8).map((f) => ({
      titre: libelleFait(f), lieu: lieuFait(f), date: f.ts ? dateCourte(f.ts) : '',
      niveau: NIVEAU_FAIT[f.niveau] || 'Info', cotation: COTATION[f.cotation] || 'Non confirmé',
      sources: mentionSources(f),
      source: sansSource ? '' : (f.source || ''), url: !sansSource && opts.sourcesVisibles ? (f.url || '') : '',
    }));

    // Agenda à venir sur le périmètre.
    const agenda = (opts.agenda || []).filter((e) => e && e.ts && e.ts >= maintenant - JOUR).sort((a, b) => a.ts - b.ts).slice(0, 8)
      .map((e) => ({ date: dateLongue(e.ts), titre: nettoyer(e.titre), pays: e.pays || '' }));

    // Sources : noms des médias et nombre de faits ; les liens seulement si
    // ce compte voit les sources (même règle que les autres documents).
    const parSource = {};
    if (!sansSource) tries.forEach((f) => { if (f.source) parSource[f.source] = (parSource[f.source] || 0) + 1; });
    const sources = Object.keys(parSource).sort((a, b) => parSource[b] - parSource[a]);

    // Chiffres, mots clés et analyse appuyée sur les faits (chiffres-cles.js).
    const appui = Chiffres && tries.length ? Chiffres.analyser(tries.map((f) => ({ titre: libelleFait(f), resume: f.resume, ts: f.ts, pays: f.pays, ville: f.ville, niveau: f.niveau,
      sources: f.nSources || 1, media: f.source, marque: f.cotation === 'infirme' ? 'dementi' : '' })), { sources: !sansSource, perimetre: (opts.pays || []).length === 1 ? 'pays' : '' }) : null;

    // Un fait n'est écrit qu'une fois : la preuve renvoie à sa section.
    if (appui) appui.points.forEach((pt) => pt.preuves.forEach((x) => {
      if (marquants.some((m) => m.titre === x.titre)) x.titre = 'Détail dans « Faits marquants »';
      else if (etat.some((e) => e.fait === x.titre)) x.titre = 'Détail dans « Autres faits relevés »';
    }));

    return {
      appui,
      titre, sujet, perimetre: perim,
      // Identité d'envoi : vide par défaut (YORO, 18/12 : « sans afficher mon
      // nom ») ; la note est alors signée du seul nom de l'outil.
      date: dateLongue(maintenant), signe: nettoyer(opts.signe), emetteur: nettoyer(opts.signe) || 'SentiqS',
      // Mention de diffusion au choix de l'abonné (18/12 : rapports impersonnels) ;
      // chaîne vide = aucune mention ; non précisée = la mention historique.
      mention: typeof opts.mention === 'string' ? nettoyer(opts.mention).slice(0, 60) : MENTION_DEFAUT,
      titreCourt: sujet ? sujet + ' — ' + perim : perim,
      chiffres: { faits: tries.length, graves: nb.crit + nb.high, confirmes: nConf, sources: Object.keys(parSource).length },
      periode: 'Du ' + dateLongue(debut) + ' au ' + dateLongue(fin),
      total: tries.length, compte: nb, horsRisques, nConfirmes: nConf, nSourceUnique: nUnique,
      resume, risques, etat, signaux, recommandations: reco, marquants, agenda, sources, sansSource,
      exposition, actions: plan_action, inconnus,
      veille: veille.nom,
      noteProbabilite: (horsRisques ? pluriel(horsRisques, 'fait de contexte ou divers', 'faits de contexte ou divers') + ' ne sont pas classés comme risques. ' : '') + 'Probabilité estimée d\'après la fréquence des faits relevés sur la période et leur confirmation ; impact d\'après le fait le plus grave. Estimations non vérifiées, à valider avant diffusion.',
      controle: { ecartes: ctl.ecartes, revus: ctl.revus },
      methode: 'Note établie à partir des faits relevés dans les médias, agences et institutions suivis, filtrés selon les critères choisis. Contrôle automatique avant édition : un risque grave n\'est retenu que si le titre d\'un fait le décrit'
        + (ctl.ecartes ? ' ; ' + pluriel(ctl.ecartes, 'fait écarté', 'faits écartés') + ' (autre pays, revue de presse, tribune, démenti ou conseil pratique)' : '')
        + (ctl.revus ? ' ; ' + pluriel(ctl.revus, 'niveau ramené', 'niveaux ramenés') + ' à modéré faute d\'événement décrit' : '')
        + (sansSource ? '. Les médias à l\'origine des faits ne sont pas nommés dans ce document' : '')
        + '. Implications, signaux et mesures : repères automatiques par type d\'événement, à valider avant diffusion. Aucun texte n\'est produit par une intelligence artificielle.',
    };
  }

  // ─── Sorties ────────────────────────────────────────────────────────────
  // Même présentation que les rapports habituels de SentiqS (YORO, 18/12 :
  // « ameliore comme les rapport habituels ») : couverture bleu nuit à filet
  // or, surtitre or, nom de l'émetteur en serif, bandeau de chiffres clés,
  // sections numérotées en chiffres romains, ruban bleu nuit en pied de page.
  const NAVY = '0D1B2A', NUIT = '071431', OR = 'E6BA6E', CLAIR = 'CBD9EE', BLEU = '1B5FA8', ROUGE = '8B1A1A', VERT = '0F4F2A',
    ENCRE = '0B1621', GRIS = '6B7280', FILET = 'D1D9E0', FOND = 'F7F9FB';
  // 19/12/2026 (« moins générique, plus professionnel ») : Arial partout,
  // installée chez tous les lecteurs ; le bronze (or de la marque, foncé)
  // numérote les sections.
  const SANS = 'Arial', SERIF = 'Arial', BRONZE = '9D732E';
  const COUL_PROBA = { 'Élevée': 'B91C1C', Moyenne: 'B45309', Faible: '15803D' };
  const COUL_IMPACT = { Fort: 'B91C1C', Moyen: 'B45309', Faible: '15803D' };
  const COUL_STATUT = { 'Confirmé': '15803D', Probable: 'B45309', 'Non confirmé': 'B91C1C' };
  const SURTITRE = 'NOTE DE RISQUES SÛRETÉ';
  const ROMAINS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

  // Plan commun aux quatre sorties : une section n'apparaît que si elle a
  // du contenu, et la numérotation suit les sections présentes.
  function plan(n) {
    const s = [{ cle: 'resume', titre: 'Décider · L\'essentiel' }];
    const ajoute = (oui, cle, titre) => { if (oui) s.push({ cle, titre }); };
    ajoute(n.marquants.length, 'marquants', 'Observer · Faits marquants');
    ajoute(n.etat.length, 'etat', 'Observer · Autres faits relevés au ' + n.date);
    ajoute(n.inconnus && n.inconnus.length, 'inconnus', 'Observer · Ce que nous ne savons pas');
    ajoute(n.risques.length, 'risques', 'Orienter · Risques classés');
    ajoute(n.exposition, 'exposition', 'Orienter · Ce qui est exposé');
    ajoute(n.appui && n.appui.points.length, 'analyse', 'Orienter · Analyse étayée');
    ajoute(true, 'reco', 'Décider · Recommandations pour le responsable sûreté');
    ajoute(n.actions, 'actions', 'Agir · Plan d\'action');
    ajoute(n.signaux.length, 'signaux', 'Agir · Signaux faibles à surveiller');
    ajoute(n.agenda.length, 'agenda', 'Agir · À venir');
    ajoute(n.appui, 'chiffres', 'Annexe · Chiffres et mots clés');
    s.push({ cle: 'sources', titre: n.sansSource ? 'Annexe · Méthode' : 'Annexe · Sources et méthode' });
    const R = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII'];
    return s.map((x, i) => Object.assign(x, { num: R[i] || String(i + 1) }));
  }
  function chiffres(n) {
    const c = n.chiffres || {};
    return [
      { val: c.faits || 0, lib: 'Faits relevés', coul: NAVY },
      { val: c.graves || 0, lib: 'Critiques ou élevés', coul: ROUGE },
      { val: c.confirmes || 0, lib: 'Confirmés', coul: VERT },
      { val: n.risques.length, lib: 'Types de risque', coul: BLEU },
    ];
  }
  function chapeau(n) { return n.periode + '. Niveau de veille proposé : ' + n.veille.toLowerCase() + '.'; }
  // Matrice des risques : l'impact en lignes, la probabilité en colonnes, chaque
  // risque désigné par son numéro dans la liste classée.
  const PROBAS = ['Faible', 'Moyenne', 'Élevée'], IMPACTS = ['Fort', 'Moyen', 'Faible'];
  function matrice(n) {
    return IMPACTS.map((im, y) => ({ impact: im, cases: PROBAS.map((p, x) => {
      const poids = (3 - y) * (x + 1);
      return { proba: p, fond: poids >= 6 ? 'F5C6C6' : poids >= 3 ? 'FBE3B5' : 'D5ECDA',
        numeros: n.risques.map((r, i) => (r.probabilite === p && r.impact === im ? i + 1 : 0)).filter(Boolean) };
    }) }));
  }
  function legendeRisque(r) { return pluriel(r.n, 'fait relevé', 'faits relevés') + (r.nConfirmes ? ', dont ' + r.nConfirmes + ' confirmé' + (r.nConfirmes > 1 ? 's' : '') : '') + '.'; }
  function metaFait(m) { return [m.lieu, m.date, 'niveau ' + m.niveau.toLowerCase(), m.cotation, m.sources].filter(Boolean).join(' · '); }
  function listeSources(n, max) { if (n.sansSource) return ''; return n.sources.length ? n.sources.slice(0, max).join(' · ') + (n.sources.length > max ? ' · …' : '') : 'Aucune source pour ce périmètre.'; }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }

  // Message texte (WhatsApp, Telegram, courriel) : l'essentiel, court.
  function texte(n, max) {
    const l = [];
    l.push('🛡️ ' + n.titre.toUpperCase());
    l.push(n.date + (n.signe ? ' · ' + n.signe : ''));
    l.push('');
    l.push(n.resume.join(' '));
    if (n.risques.length) {
      l.push(''); l.push('RISQUES CLASSÉS');
      n.risques.slice(0, 4).forEach((r, i) => l.push((i + 1) + '. ' + r.scenario + ' — probabilité ' + r.probabilite.toLowerCase() + ', impact ' + r.impact.toLowerCase()));
    }
    if (n.actions) { l.push(''); l.push('À FAIRE'); n.actions.lignes.slice(0, 4).forEach((a) => l.push('• ' + a[0] + ' : ' + a[1])); }
    if (n.signaux.length) { l.push(''); l.push('À SURVEILLER'); n.signaux.slice(0, 3).forEach((s) => l.push('• ' + s)); }
    l.push(''); l.push('MESURES');
    n.recommandations.slice(0, 4).forEach((r, i) => l.push((i + 1) + '. ' + r));
    l.push(''); l.push('(' + n.noteProbabilite + ')');
    let t = l.join('\n');
    max = max || 3500;
    if (t.length > max) t = t.slice(0, max - 2).replace(/\s+\S*$/, '') + ' …';
    return t;
  }

  // Page imprimable (aperçu, et PDF par « Enregistrer en PDF » si besoin).
  // o.logo : data URL du logo de l'identité d'envoi (facultatif).
  function html(n, o) {
    o = o || {};
    const tag = (lib, val, coul) => '<span class="tag">' + esc(lib) + ' <b style="color:#' + coul + '">' + esc(val) + '</b></span>';
    const sections = plan(n);
    const sect = (cle) => { const x = sections.find((y) => y.cle === cle); return '<h2><span class="num">' + x.num + '</span>' + esc(x.titre) + '</h2>'; };
    let h = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>' + esc(n.titre) + '</title><style>'
      + '@page{size:A4;margin:14mm 14mm 16mm}*{box-sizing:border-box}body{margin:0;background:#9CA3AF;font-family:Arial,"Liberation Sans",Helvetica,sans-serif;color:#' + ENCRE + ';font-size:10.5pt;line-height:1.45}'
      + '.barre{position:sticky;top:0;z-index:2;background:#1E2530;color:#fff;padding:10px 16px;display:flex;gap:10px;align-items:center;justify-content:flex-end;font-size:13px}.barre span{margin-right:auto}.barre button{padding:7px 14px;border:0;border-radius:6px;background:#' + BLEU + ';color:#fff;font-weight:700;cursor:pointer}'
      + '.feuille{max-width:210mm;margin:16px auto;background:#fff;padding:0 0 12mm}'
      + '.couv{background:#fff;color:#' + NAVY + ';padding:10mm 14mm 6mm;border-bottom:3px solid #' + OR + '}'
      + '.couv .meta{display:flex;justify-content:space-between;gap:12px;font-size:7.5pt;color:#' + GRIS + ';border-bottom:1px solid #' + FILET + ';padding-bottom:5px;margin-bottom:14px}.couv .meta b{color:#' + ROUGE + '}'
      + '.couv .bloc{display:flex;gap:18px;align-items:center}.couv .logo{padding:0}.couv .logo img{display:block;max-height:46px;max-width:140px}'
      + '.emet{font-size:8pt;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#' + BRONZE + ';margin:0 0 8px}.titdoc{font-weight:700;font-size:22pt;line-height:1.15;margin:0}'
      + '.tit{font-size:11pt;color:#' + GRIS + ';margin:6px 0 0}'
      + '.corps{padding:0 14mm}.chap{color:#' + GRIS + ';margin:12px 0 10px}'
      + '.kpi{display:flex;border-top:1px solid #' + FILET + ';border-bottom:1px solid #' + FILET + ';margin:0 0 14px}.kpi div{flex:1;text-align:center;padding:8px 4px}.kpi div+div{border-left:1px solid #' + FILET + '}.kpi b{display:block;font-size:18pt;line-height:1.1;color:#' + NAVY + '}.kpi span{font-size:7.5pt;color:#' + GRIS + '}'
      + 'h2{display:flex;align-items:center;gap:10px;font-size:13.5pt;color:#' + NAVY + ';margin:18px 0 10px;padding-bottom:7px;border-bottom:1px solid #' + FILET + ';break-after:avoid}h2 .num{min-width:24px;color:#' + BRONZE + '}'
      + '.boite{border-left:3px solid #' + OR + ';padding:4px 12px}.boite p{margin:0 0 5px}.boite p:last-child{margin:0}'
      + '.risque{padding:4px 0 6px;margin:0 0 8px;border-bottom:1px solid #' + FILET + ';break-inside:avoid}.risque .s{font-weight:700;color:#' + NAVY + '}.leg{color:#' + GRIS + ';font-size:9pt}'
      + '.tag{display:inline-block;font-size:8.5pt;color:#' + GRIS + ';white-space:nowrap;margin-right:12px}.tag b{font-weight:700}'
      + 'h3{font-size:10.5pt;margin:10px 0 4px;padding-bottom:2px}ul,ol{margin:0 0 6px;padding-left:20px}li{margin:0 0 4px}ol li::marker{color:#' + NAVY + ';font-weight:700}'
      + '.fait{padding:4px 0 6px;margin:0 0 8px;border-bottom:1px solid #' + FILET + ';break-inside:avoid}.fait b.t{color:#' + NAVY + '}.fait p{margin:3px 0}a{color:#' + BLEU + '}'
      + '.pied{margin:16px 14mm 0;border-top:1px solid #' + FILET + ';color:#' + GRIS + ';font-size:8pt;padding:6px 0;display:flex;justify-content:space-between}.pied b{color:#' + NAVY + '}'
      + '@media print{body{background:#fff}.barre{display:none}.feuille{margin:0;max-width:none}}'
      + '</style></head><body><div class="barre"><span>' + esc(n.titre) + '</span><button onclick="window.print()">Imprimer / Enregistrer en PDF</button></div><div class="feuille">';
    h += '<div class="couv"><div class="meta"><span>Généré le ' + esc(n.date) + '</span><b>' + esc(String(n.mention || '').toUpperCase()) + '</b></div><div class="bloc">'
      + (o.logo ? '<div class="logo"><img src="' + esc(o.logo) + '" alt=""></div>' : '')
      + '<div><p class="emet">' + esc(n.emetteur) + '</p><p class="titdoc">' + esc(SURTITRE.charAt(0) + SURTITRE.slice(1).toLowerCase()) + '</p><p class="tit">' + esc(n.titreCourt) + '</p></div></div></div>';
    h += '<div class="corps"><p class="chap">' + esc(chapeau(n)) + '</p>';
    h += '<div class="kpi">' + chiffres(n).map((k) => '<div><b>' + k.val + '</b><span>' + esc(k.lib.charAt(0).toUpperCase() + k.lib.slice(1).toLowerCase()) + '</span></div>').join('') + '</div>';
    const A = n.appui, B = {};
    const meta = (x) => [x.date, x.pays, x.source].filter(Boolean).join(' · ');
    const tableau = (t) => '<table style="width:100%;border-collapse:collapse;font-size:9.5pt;margin:2px 0 10px"><tr>' + t.entete.map((c) => '<th style="text-align:left;color:#' + NAVY + ';border-bottom:1.5px solid #' + NAVY + ';padding:3px 6px 3px 0">' + esc(c) + '</th>').join('') + '</tr>'
      + t.lignes.map((l) => '<tr style="break-inside:avoid">' + l.map((c, i) => '<td style="vertical-align:top;border-bottom:1px solid #' + FILET + ';padding:4px 6px 4px 0' + (i ? '' : ';font-weight:700') + '">' + esc(c) + '</td>').join('') + '</tr>').join('') + '</table>';
    B.resume = () => {
    h += sect('resume') + '<div class="boite">' + n.resume.map((p) => '<p>' + esc(p) + '</p>').join('') + '</div>';
    };
    B.risques = () => {
    if (n.risques.length) {
      h += sect('risques') + '<table style="border-collapse:separate;border-spacing:3px;margin:4px 0 12px;font-size:11px;text-align:center">' + matrice(n).map((l) => '<tr><th style="font-weight:700;text-align:right;padding-right:6px">Impact ' + esc(l.impact.toLowerCase()) + '</th>' + l.cases.map((k) => '<td style="width:92px;height:34px;background:#' + k.fond + ';font-weight:700;-webkit-print-color-adjust:exact;print-color-adjust:exact">' + k.numeros.join(' · ') + '</td>').join('') + '</tr>').join('')
        + '<tr><th></th>' + PROBAS.map((p) => '<td style="color:#6B7280">Probabilité ' + p.toLowerCase() + '</td>').join('') + '</tr></table>'
        + n.risques.map((r, i) => '<div class="risque"><div class="s">' + (i + 1) + '. ' + esc(r.scenario) + '</div>'
        + '<div>' + tag('Probabilité', r.probabilite.toLowerCase(), COUL_PROBA[r.probabilite]) + tag('Impact', r.impact.toLowerCase(), COUL_IMPACT[r.impact]) + '</div>'
        + '<div><b>Effets possibles :</b> ' + esc(r.effets) + '</div><div class="leg">' + esc(legendeRisque(r)) + '</div></div>').join('')
        + '<p class="leg">' + esc(n.noteProbabilite) + '</p>';
    }
    };
    B.chiffres = () => {
    if (A) {
      h += sect('chiffres') + '<table style="width:100%;border-collapse:collapse;font-size:9.5pt">' + A.chiffres.map((k) => '<tr><td style="border-bottom:1px solid #' + FILET + ';padding:3px 6px 3px 0;font-weight:700">' + esc(k.nom) + '</td><td style="border-bottom:1px solid #' + FILET + ';padding:3px 6px;font-weight:700;color:#' + NAVY + '">' + esc(k.valeur) + '</td><td style="border-bottom:1px solid #' + FILET + ';padding:3px 0;color:#' + GRIS + '">' + esc(k.base) + '</td></tr>').join('') + '</table>'
        + A.lignesMots.map((t) => '<p style="margin:5px 0">' + esc(t) + '</p>').join('') + '<p class="leg">' + esc(A.methode) + '</p>';
    }
    };
    B.analyse = () => {
    if (A && A.points.length) {
      h += sect('analyse') + A.points.map((pt) => '<h3>' + esc(pt.titre) + '</h3><p style="margin:2px 0 4px">' + esc(pt.texte) + '</p>' + (pt.preuves.length ? '<ul>' + pt.preuves.map((x) => '<li>' + esc(x.titre) + ' <span class="leg">(' + esc(meta(x)) + ')</span></li>').join('') + '</ul>' : '')).join('')
        + A.manques.map((t) => '<p class="leg">' + esc(t) + '</p>').join('');
    }
    };
    B.etat = () => {
    if (n.etat.length) {
      h += sect('etat');
      ['Confirmé', 'Probable', 'Non confirmé'].forEach((st) => {
        const l = n.etat.filter((e) => e.statut === st);
        if (l.length) h += '<h3 style="color:#' + NAVY + ';border-bottom:1px solid #' + FILET + '"><span style="display:inline-block;width:8px;height:8px;margin-right:7px;background:#' + COUL_STATUT[st] + ';-webkit-print-color-adjust:exact;print-color-adjust:exact"></span>' + esc(st) + '</h3><ul>' + l.map((e) => '<li>' + esc(e.fait) + ' <span class="leg">(' + esc([e.lieu, e.date, e.sources].filter(Boolean).join(' · ')) + ')</span></li>').join('') + '</ul>';
      });
    }
    };
    B.signaux = () => {
    if (n.signaux.length) h += sect('signaux') + '<ul>' + n.signaux.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul>';
    };
    B.reco = () => {
    h += sect('reco') + '<ol>' + n.recommandations.map((r) => '<li>' + esc(r) + '</li>').join('') + '</ol>';
    };
    B.marquants = () => {
    if (n.marquants.length) {
      h += sect('marquants') + n.marquants.map((m) => '<div class="fait"><b class="t">' + esc(m.titre) + '</b>'
        + '<p class="leg">' + esc(metaFait(m)) + '</p>'
        + (m.implication ? '<p><b>Ce que ça implique :</b> ' + esc(m.implication) + '</p>' : '')
        + (m.surveiller ? '<p><b>À surveiller :</b> ' + esc(m.surveiller) + '</p>' : '')
        + (m.url ? '<p class="leg"><a href="' + esc(m.url) + '" rel="noopener">' + esc(m.source || 'Source') + '</a></p>' : (m.source ? '<p class="leg">Source : ' + esc(m.source) + '</p>' : '')) + '</div>').join('');
    }
    };
    B.agenda = () => {
    if (n.agenda.length) h += sect('agenda') + '<ul>' + n.agenda.map((a) => '<li><b>' + esc(a.date) + '</b> — ' + esc(a.titre) + (a.pays ? ' <span class="leg">(' + esc(a.pays) + ')</span>' : '') + '</li>').join('') + '</ul>';
    };
    B.sources = () => {
    h += sect('sources') + (n.sansSource ? '' : '<p>' + esc(listeSources(n, 40)) + '</p>') + '<p class="leg">' + esc(n.methode) + '</p>';
    };
    B.inconnus = () => { h += sect('inconnus') + '<ul>' + n.inconnus.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul>'; };
    B.exposition = () => { h += sect('exposition') + tableau(n.exposition); };
    B.actions = () => { h += sect('actions') + tableau(n.actions); };
    sections.forEach((x) => B[x.cle] && B[x.cle]());
    h += '</div>';
    h += '<div class="pied"><b>' + esc(n.emetteur) + '</b><span>' + esc(n.date + '  ·  ' + n.perimetre) + '</span></div>';
    return h + '</div></body></html>';
  }

  // Word (bibliothèque docx 8.x, passée par la page).
  // o.logo : { data: Uint8Array, ratio } (facultatif).
  function word(D, n, o) {
    o = o || {};
    // Corps un peu plus petit (27/12/2026, pages réduites) : 92 % des tailles voulues.
    const T = (t, x) => new D.TextRun(Object.assign({ text: String(t == null ? '' : t), font: SANS }, x || {}, x && x.size ? { size: Math.round(x.size * 0.92) } : { size: 19 }));
    const P = (enfants, x) => new D.Paragraph(Object.assign({ children: Array.isArray(enfants) ? enfants : [enfants], spacing: { after: 60 } }, x || {}));
    const AUCUN = { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' };
    const SANS_BORD = { top: AUCUN, bottom: AUCUN, left: AUCUN, right: AUCUN, insideHorizontal: AUCUN, insideVertical: AUCUN };
    const cell = (enfants, x) => new D.TableCell(Object.assign({ children: Array.isArray(enfants) ? enfants : [enfants], margins: { top: 40, bottom: 40, left: 90, right: 90 } }, x || {}));
    const sections = plan(n);
    const H = (cle) => {
      const s = sections.find((y) => y.cle === cle);
      return new D.Paragraph({ keepNext: true, spacing: { before: 220, after: 100 }, border: { bottom: { style: D.BorderStyle.SINGLE, size: 6, color: FILET, space: 4 } },
        children: [T(s.num + '.', { bold: true, color: BRONZE, size: 26 }), T('   ' + s.titre, { bold: true, color: NAVY, size: 26 })] });
    };
    const corps = [];
    // Bandeau méta, puis couverture bleu nuit à filet or (logo à gauche).
    corps.push(new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, borders: SANS_BORD, rows: [new D.TableRow({ children: [
      cell(P(T('Généré le ' + n.date, { size: 15, color: GRIS })), { borders: SANS_BORD }),
      cell(P(T(String(n.mention || '').toUpperCase(), { bold: true, size: 15, color: ROUGE }), { alignment: D.AlignmentType.RIGHT }), { borders: SANS_BORD }),
    ] })] }));
    const bordCouv = { top: AUCUN, left: AUCUN, right: AUCUN, bottom: { style: D.BorderStyle.SINGLE, size: 18, color: OR } };
    const cellules = [];
    let logoRun = null;
    if (o.logo && D.ImageRun) {
      try { const w = Math.round(Math.min(56 * o.logo.ratio, 150)); logoRun = new D.ImageRun({ data: o.logo.data, transformation: { width: w, height: Math.round(w / o.logo.ratio) } }); } catch (e) { logoRun = null; }
    }
    if (logoRun) cellules.push(cell(P(logoRun, { alignment: D.AlignmentType.CENTER }), { width: { size: 1800, type: D.WidthType.DXA }, shading: { type: D.ShadingType.CLEAR, fill: 'FFFFFF', color: 'auto' }, verticalAlign: D.VerticalAlign.CENTER, borders: bordCouv }));
    cellules.push(cell([
      P(T(String(n.emetteur).toUpperCase(), { bold: true, size: 16, color: BRONZE }), { spacing: { after: 60 } }),
      P(T(SURTITRE.charAt(0) + SURTITRE.slice(1).toLowerCase(), { bold: true, size: 40, color: NAVY }), { spacing: { after: 40 } }),
      P(T(n.titreCourt, { size: 22, color: GRIS }), { spacing: { after: 0 } }),
    ], { width: { size: logoRun ? 7200 : 9000, type: D.WidthType.DXA }, borders: bordCouv, margins: { top: 120, bottom: 160, left: 120, right: 120 } }));
    corps.push(new D.Table({ width: { size: 9000, type: D.WidthType.DXA }, columnWidths: logoRun ? [1800, 7200] : [9000], borders: SANS_BORD, rows: [new D.TableRow({ cantSplit: true, children: cellules })] }));
    corps.push(P(T(chapeau(n), { size: 20, color: GRIS }), { spacing: { before: 160, after: 160 }, border: { bottom: { style: D.BorderStyle.SINGLE, size: 4, color: FILET, space: 4 } } }));
    // Bandeau de chiffres clés.
    const bordKpi = { top: { style: D.BorderStyle.SINGLE, size: 6, color: FILET }, bottom: { style: D.BorderStyle.SINGLE, size: 6, color: FILET }, left: AUCUN, right: AUCUN, insideHorizontal: AUCUN, insideVertical: { style: D.BorderStyle.SINGLE, size: 4, color: FILET } };
    corps.push(new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, borders: bordKpi, rows: [new D.TableRow({ children: chiffres(n).map((k) => cell([
      P(T(String(k.val), { bold: true, size: 36, color: NAVY }), { alignment: D.AlignmentType.CENTER, spacing: { after: 0 } }),
      P(T(k.lib.charAt(0).toUpperCase() + k.lib.slice(1).toLowerCase(), { size: 15, color: GRIS }), { alignment: D.AlignmentType.CENTER, spacing: { after: 0 } }),
    ], { width: { size: 25, type: D.WidthType.PERCENTAGE } })) })] }));
    const A = n.appui, B = {};
    const puce = (t) => corps.push(P(T(t, { size: 20 }), { bullet: { level: 0 } }));
    const tableau = (t) => {
      const bas = (c, e) => ({ top: AUCUN, left: AUCUN, right: AUCUN, bottom: { style: D.BorderStyle.SINGLE, size: e, color: c } });
      const ligne = (l, tete) => new D.TableRow({ cantSplit: true, tableHeader: tete, children: l.map((c, i) => cell(P(T(c, { bold: tete || !i, color: tete ? NAVY : ENCRE, size: 18 }), { spacing: { after: 0 } }), { width: { size: t.largeurs[i], type: D.WidthType.DXA }, borders: tete ? bas(NAVY, 10) : bas(FILET, 4) })) });
      corps.push(new D.Table({ width: { size: t.largeurs.reduce((a, b) => a + b, 0), type: D.WidthType.DXA }, columnWidths: t.largeurs, borders: SANS_BORD, rows: [ligne(t.entete, true)].concat(t.lignes.map((l) => ligne(l, false))) }), P(T('')));
    };
    B.resume = () => {
    // I. L'essentiel, dans un encadré.
    corps.push(H('resume'));
    n.resume.forEach((p) => corps.push(P(T(p, { size: 20 }), { border: { left: { style: D.BorderStyle.SINGLE, size: 18, color: OR, space: 8 } }, indent: { left: 160 }, spacing: { after: 60 } })));
    };
    B.risques = () => {
    if (n.risques.length) {
      corps.push(H('risques'));
      const entete = ['Risque', 'Probabilité', 'Impact sûreté', 'Effets possibles sur les opérations'].map((t) => cell(P(T(t, { bold: true, color: NAVY, size: 18 })), { borders: { top: AUCUN, left: AUCUN, right: AUCUN, bottom: { style: D.BorderStyle.SINGLE, size: 10, color: NAVY } } }));
      const blanc = { style: D.BorderStyle.SINGLE, size: 16, color: 'FFFFFF' };
      const casier = (t, fond, larg, x) => cell(P(T(t, Object.assign({ size: 16 }, x || {})), { alignment: D.AlignmentType.CENTER, spacing: { before: 40, after: 40 } }), { width: { size: larg, type: D.WidthType.DXA }, shading: fond ? { type: D.ShadingType.CLEAR, fill: fond, color: 'auto' } : undefined, borders: { top: blanc, bottom: blanc, left: blanc, right: blanc } });
      corps.push(new D.Table({ columnWidths: [1500, 1700, 1700, 1700], width: { size: 6600, type: D.WidthType.DXA }, borders: SANS_BORD, rows: matrice(n).map((l) => new D.TableRow({ children: [casier('Impact ' + l.impact.toLowerCase(), '', 1500, { bold: true })].concat(l.cases.map((k) => casier(k.numeros.join(' · '), k.fond, 1700, { bold: true, size: 20 }))) }))
        .concat(new D.TableRow({ children: [casier('', '', 1500)].concat(PROBAS.map((p) => casier('Probabilité ' + p.toLowerCase(), '', 1700, { color: GRIS }))) })) }), P(T('')));
      const lignes = n.risques.map((r, i) => new D.TableRow({ cantSplit: true, children: [
        cell([P(T((i + 1) + '. ' + r.scenario, { bold: true, size: 19 })), P(T(legendeRisque(r), { italics: true, color: GRIS, size: 16 }))]),
        cell(P(T(r.probabilite, { bold: true, color: COUL_PROBA[r.probabilite], size: 19 }))),
        cell(P(T(r.impact, { bold: true, color: COUL_IMPACT[r.impact], size: 19 }))),
        cell(P(T(r.effets, { size: 18 }))),
      ] }));
      const bordT = { top: AUCUN, left: AUCUN, right: AUCUN, bottom: { style: D.BorderStyle.SINGLE, size: 4, color: FILET }, insideHorizontal: { style: D.BorderStyle.SINGLE, size: 4, color: FILET }, insideVertical: AUCUN };
      corps.push(new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, columnWidths: [3000, 1300, 1300, 3800], borders: bordT, rows: [new D.TableRow({ tableHeader: true, children: entete })].concat(lignes) }));
      corps.push(P(T(n.noteProbabilite, { italics: true, color: GRIS, size: 16 }), { spacing: { before: 80, after: 100 } }));
    }
    };
    B.chiffres = () => {
    if (A) {
      corps.push(H('chiffres'));
      const bas = { top: AUCUN, left: AUCUN, right: AUCUN, bottom: { style: D.BorderStyle.SINGLE, size: 4, color: FILET } };
      const moitie = Math.ceil(A.chiffres.length / 2);
      const paire = (k) => (k ? [cell([P(T(k.nom, { bold: true, size: 15 }), { spacing: { after: 0 } }), P(T(k.base, { color: GRIS, size: 12 }), { spacing: { after: 0 } })], { borders: bas }), cell(P(T(k.valeur, { bold: true, color: NAVY, size: 18 }), { spacing: { after: 0 } }), { borders: bas })]
        : [cell(P(T('')), { borders: bas }), cell(P(T('')), { borders: bas })]);
      corps.push(new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, columnWidths: [3100, 1600, 3100, 1600], borders: SANS_BORD, rows: Array.from({ length: moitie }, (_, i) => new D.TableRow({ cantSplit: true, children: paire(A.chiffres[i]).concat(paire(A.chiffres[i + moitie])) })) }));
      A.lignesMots.forEach((t) => corps.push(P(T(t, { size: 17 }), { spacing: { before: 40, after: 0 } })));
      corps.push(P(T(A.methode, { italics: true, color: GRIS, size: 16 }), { spacing: { before: 80 } }));
    }
    };
    B.analyse = () => {
    if (A && A.points.length) {
      corps.push(H('analyse'));
      A.points.forEach((pt) => {
        corps.push(P(T(pt.titre, { bold: true, color: NAVY, size: 18 }), { keepNext: true, spacing: { before: 60, after: 0 } }));
        corps.push(P(T(pt.texte, { size: 16 }), { keepNext: !!pt.preuves.length, spacing: { after: 0 } }));
        pt.preuves.forEach((x) => corps.push(P([T(x.titre, { size: 15 }), T(' (' + [x.date, x.pays, x.source].filter(Boolean).join(' · ') + ')', { color: GRIS, size: 13 })], { bullet: { level: 0 }, spacing: { after: 0 } })));
      });
      A.manques.forEach((t) => corps.push(P(T(t, { italics: true, color: GRIS, size: 16 }))));
    }
    };
    B.etat = () => {
    if (n.etat.length) {
      corps.push(H('etat'));
      ['Confirmé', 'Probable', 'Non confirmé'].forEach((st) => {
        const l = n.etat.filter((e) => e.statut === st);
        if (!l.length) return;
        corps.push(P([T('■  ', { size: 18, color: COUL_STATUT[st] }), T(st, { bold: true, size: 22, color: NAVY })], { keepNext: true, spacing: { before: 120, after: 60 }, border: { bottom: { style: D.BorderStyle.SINGLE, size: 4, color: FILET, space: 2 } } }));
        l.forEach((e) => corps.push(P([T(e.fait, { size: 20 }), T(' (' + [e.lieu, e.date, e.sources].filter(Boolean).join(' · ') + ')', { color: GRIS, size: 17 })], { bullet: { level: 0 } })));
      });
    }
    };
    B.signaux = () => {
    if (n.signaux.length) { corps.push(H('signaux')); n.signaux.forEach((s) => corps.push(P(T(s, { size: 20 }), { bullet: { level: 0 } }))); }
    };
    B.reco = () => {
    corps.push(H('reco'));
    n.recommandations.forEach((r, i) => corps.push(P([T((i + 1) + '. ', { bold: true, color: NAVY, size: 20 }), T(r, { size: 20 })], { indent: { left: 300, hanging: 300 } })));
    };
    B.marquants = () => {
    if (n.marquants.length) {
      corps.push(H('marquants'));
      const bordFait = {};
      n.marquants.forEach((m) => {
        corps.push(P(T(m.titre, { bold: true, color: NAVY, size: 21 }), { keepNext: true, spacing: { before: 100, after: 20 }, border: bordFait }));
        corps.push(P(T(metaFait(m), { color: GRIS, size: 16 }), { keepNext: true, spacing: { after: 30 }, border: bordFait }));
        if (m.implication) corps.push(P([T('Ce que ça implique : ', { bold: true, size: 19 }), T(m.implication, { size: 19 })], { spacing: { after: 30 }, border: bordFait }));
        if (m.surveiller) corps.push(P([T('À surveiller : ', { bold: true, size: 19 }), T(m.surveiller, { size: 19 })], { spacing: { after: 30 }, border: bordFait }));
        if (m.url && D.ExternalHyperlink) corps.push(P(new D.ExternalHyperlink({ link: m.url, children: [T(m.source || 'Source', { color: BLEU, underline: {}, size: 16 })] }), { border: bordFait }));
        else if (m.source) corps.push(P(T('Source : ' + m.source, { color: GRIS, size: 16 }), { border: bordFait }));
      });
    }
    };
    B.agenda = () => {
    if (n.agenda.length) { corps.push(H('agenda')); n.agenda.forEach((a) => corps.push(P([T(a.date + ' — ', { bold: true, size: 20 }), T(a.titre + (a.pays ? ' (' + a.pays + ')' : ''), { size: 20 })], { bullet: { level: 0 } }))); }
    };
    B.sources = () => {
    corps.push(H('sources'));
    if (!n.sansSource) corps.push(P(T(listeSources(n, 40), { size: 18 })));
    corps.push(P(T(n.methode, { italics: true, color: GRIS, size: 16 })));
    };
    B.inconnus = () => { corps.push(H('inconnus')); n.inconnus.forEach(puce); };
    B.exposition = () => { corps.push(H('exposition')); tableau(n.exposition); };
    B.actions = () => { corps.push(H('actions')); tableau(n.actions); };
    sections.forEach((x) => B[x.cle] && B[x.cle]());
    // Pied sobre (19/12/2026) : un filet fin, émetteur, date et périmètre, page.
    const FIL = { top: { style: D.BorderStyle.SINGLE, size: 4, color: FILET }, bottom: AUCUN, left: AUCUN, right: AUCUN };
    const pied = new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, borders: SANS_BORD, rows: [new D.TableRow({ children: [
      cell(P(T(n.emetteur, { bold: true, size: 15, color: NAVY }), { spacing: { after: 0 } }), { borders: FIL, width: { size: 35, type: D.WidthType.PERCENTAGE } }),
      cell(P(T(n.date + '  ·  ' + n.perimetre, { size: 14, color: GRIS }), { alignment: D.AlignmentType.CENTER, spacing: { after: 0 } }), { borders: FIL, width: { size: 45, type: D.WidthType.PERCENTAGE } }),
      cell(P([T('Page ', { size: 14, color: GRIS }), new D.TextRun({ children: [D.PageNumber.CURRENT], size: 14, color: GRIS, font: SANS })], { alignment: D.AlignmentType.RIGHT, spacing: { after: 0 } }), { borders: FIL, width: { size: 20, type: D.WidthType.PERCENTAGE } }),
    ] })] });
    return new D.Document({
      creator: n.emetteur, title: n.titre,
      styles: { default: { document: { run: { font: SANS } } } },
      sections: [{
        properties: { page: { margin: { top: 720, bottom: 760, left: 850, right: 850, footer: 280 } } },
        footers: { default: new D.Footer({ children: [pied] }) },
        children: corps,
      }],
    });
  }

  // PowerPoint (pptxgenjs 3.x, passé par la page) : 16:9, une idée par diapo.
  // o.logo : { data: data URL, ratio } (facultatif).
  function powerpoint(PptxGenJS, n, o) {
    o = o || {};
    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE';
    pptx.title = n.titre; pptx.author = n.emetteur;
    const W = 13.33, M = 0.6, FORME = (k) => (pptx.ShapeType || pptx.shapes || {})[k] || k;
    const sections = plan(n);
    let num = 0;
    const ruban = (s) => {
      num++;
      // Pied sobre (19/12/2026) : filet fin et texte gris.
      s.addShape(FORME('line'), { x: M, y: 7.08, w: W - 2 * M, h: 0, line: { color: FILET, width: 0.75 } });
      s.addText(n.emetteur, { x: M, y: 7.1, w: 4.5, h: 0.3, fontSize: 9, bold: true, color: NAVY, fontFace: SANS, valign: 'middle' });
      s.addText(n.date + '  ·  ' + n.perimetre, { x: 4.2, y: 7.1, w: 5, h: 0.3, fontSize: 9, color: GRIS, fontFace: SANS, valign: 'middle', align: 'center' });
      s.addText('Page ' + num, { x: W - M - 1.25, y: 7.1, w: 1.25, h: 0.3, fontSize: 9, color: GRIS, fontFace: SANS, valign: 'middle', align: 'right' });
    };
    const diapo = (cle, suite) => {
      const x = sections.find((y) => y.cle === cle);
      const s = pptx.addSlide();
      s.background = { color: 'FFFFFF' };
      s.addText(x.num + '.', { x: M, y: 0.38, w: 0.75, margin: 0, h: 0.6, fontSize: 20, bold: true, color: BRONZE, valign: 'middle', fontFace: SANS });
      s.addText(x.titre + (suite || ''), { x: M + 0.7, y: 0.38, w: W - 2 * M - 0.7, h: 0.6, fontSize: 24, bold: true, color: ENCRE, valign: 'middle', fontFace: SANS, fit: 'shrink' });
      s.addShape(FORME('line'), { x: M, y: 1.08, w: W - 2 * M, h: 0, line: { color: FILET, width: 1 } });
      ruban(s);
      return s;
    };
    const puces = (s, items, x) => s.addText(items.map((t) => (typeof t === 'string' ? { text: t, options: { bullet: true, breakLine: true } } : t)), Object.assign({ x: M, y: 1.25, w: W - 2 * M, h: 5.7, fontSize: 15, color: ENCRE, valign: 'top', fontFace: SANS, paraSpaceAfter: 6, fit: 'shrink' }, x || {}));

    // Couverture sur fond blanc (YORO, 19/12/2026 : « fond blanc
    // modifiable ») : textes en zones de texte, filet or, logo à gauche.
    const c = pptx.addSlide();
    c.background = { color: 'FFFFFF' };
    c.addText('Généré le ' + n.date, { x: M, y: 0.3, w: 6, h: 0.3, fontSize: 9, color: GRIS, fontFace: SANS });
    if (n.mention) c.addText(String(n.mention).toUpperCase(), { x: W - M - 6, y: 0.3, w: 6, h: 0.3, fontSize: 9, bold: true, color: ROUGE, align: 'right', fontFace: SANS });
    c.addShape(FORME('line'), { x: M, y: 0.68, w: W - 2 * M, h: 0, line: { color: FILET, width: 0.75 } });
    let tx = M;
    if (o.logo && o.logo.data) {
      const lh = 0.9, lw = Math.min(lh * o.logo.ratio, 3);
      c.addImage({ data: o.logo.data, x: M + 0.1, y: 2.45, w: lw, h: lh });
      tx = M + lw + 0.6;
    }
    // 19/12/2026 : le titre du document en grand, l'émetteur au-dessus.
    c.addText(String(n.emetteur).toUpperCase(), { x: tx, y: 2.0, w: W - tx - M, h: 0.4, fontSize: 12, bold: true, color: BRONZE, fontFace: SANS, charSpacing: 1 });
    c.addText(SURTITRE.charAt(0) + SURTITRE.slice(1).toLowerCase(), { x: tx, y: 2.45, w: W - tx - M, h: 1.1, fontSize: 40, bold: true, color: NAVY, fontFace: SANS, fit: 'shrink' });
    c.addShape(FORME('rect'), { x: tx, y: 3.7, w: 0.6, h: 0.04, fill: { color: OR }, line: { color: OR } });
    c.addText(n.titreCourt, { x: tx, y: 3.9, w: W - tx - M, h: 0.7, fontSize: 22, color: GRIS, fontFace: SANS, fit: 'shrink' });
    c.addText(chapeau(n), { x: tx, y: 4.65, w: W - tx - M, h: 0.5, fontSize: 13, color: GRIS, fontFace: SANS });
    // Chiffres clés en bas de couverture.
    const k = chiffres(n), kw = (W - 2 * M) / k.length;
    k.forEach((x, i) => {
      c.addText(String(x.val), { x: M + i * kw, y: 5.55, w: kw, h: 0.6, fontSize: 30, bold: true, color: NAVY, align: 'center', fontFace: SANS });
      c.addText(x.lib.charAt(0).toUpperCase() + x.lib.slice(1).toLowerCase(), { x: M + i * kw, y: 6.15, w: kw, h: 0.3, fontSize: 11, color: GRIS, align: 'center', fontFace: SANS });
    });
    c.addShape(FORME('line'), { x: M, y: 5.4, w: W - 2 * M, h: 0, line: { color: FILET, width: 0.75 } });
    ruban(c);

    // Diapos regroupées (YORO, 18/12/2026 : « trop de place vide, regroupe
    // pour réduire le nombre de pages ») : deux sections courtes partagent une
    // diapo, chacune avec son numéro ; quatre faits marquants par diapo.
    const sousTitre = (s, cle, x, y, w) => {
      const z = sections.find((v) => v.cle === cle);
      s.addText(z.num + '.', { x, y, w: 0.56, h: 0.42, margin: 0, fontSize: 16, bold: true, color: BRONZE, valign: 'middle', fontFace: SANS });
      s.addText(z.titre, { x: x + 0.56, y, w: w - 0.56, h: 0.42, fontSize: 16, bold: true, color: ENCRE, valign: 'middle', fontFace: SANS, fit: 'shrink' });
    };
    const L2 = (W - 2 * M - 0.4) / 2;

    // L'essentiel et la décision proposée, seuls sur leur diapo.
    puces(diapo('resume'), n.resume.map((p) => ({ text: p, options: { breakLine: true, paraSpaceAfter: 8 } })), { fontSize: 17 });
    const tableau = (s, t, y) => s.addTable([t.entete.map((c) => ({ text: c, options: { bold: true, color: NAVY } }))].concat(t.lignes.map((l) => l.map((c, i) => ({ text: c, options: { bold: !i } })))),
      { x: M, y, w: W - 2 * M, colW: t.largeurs.map((v) => v * (W - 2 * M) / t.largeurs.reduce((a, b) => a + b, 0)), fontSize: 12, fontFace: SANS, color: ENCRE, border: { type: 'solid', pt: 0.5, color: FILET }, valign: 'top', margin: 0.06, autoPage: false });
    // Observer : faits marquants, autres faits, ce qu'on ignore.
    // Faits marquants : six sur une diapo, en deux colonnes.
    const nbM = Math.min(n.marquants.length, 6), HB = 1.6, LM = (W - 2 * M - 0.3) / 2;
    if (nbM) {
      const s = diapo('marquants');
      n.marquants.slice(0, nbM).forEach((m, j) => {
        const x = M + (j % 2) * (LM + 0.3), y = 1.22 + Math.floor(j / 2) * (HB + 0.07);
        if (j > 1) s.addShape(FORME('line'), { x, y: y - 0.04, w: LM, h: 0, line: { color: FILET, width: 0.75 } });
        s.addText([
          { text: m.titre, options: { bold: true, color: NAVY, fontSize: 11, breakLine: true } },
          { text: metaFait(m), options: { color: GRIS, fontSize: 8.5, breakLine: true } },
          m.implication ? { text: 'Ce que ça implique : ', options: { bold: true, fontSize: 9 } } : null,
          m.implication ? { text: m.implication, options: { fontSize: 9, breakLine: true } } : null,
          m.surveiller ? { text: 'À surveiller : ', options: { bold: true, fontSize: 9 } } : null,
          m.surveiller ? { text: m.surveiller, options: { fontSize: 9, breakLine: true } } : null,
          m.url ? { text: m.source || 'Source', options: { fontSize: 8.5, color: BLEU, hyperlink: { url: m.url } } } : (m.source ? { text: 'Source : ' + m.source, options: { fontSize: 8.5, color: GRIS } } : null),
        ].filter(Boolean), { x, y, w: LM, h: HB, valign: 'top', fontFace: SANS, color: ENCRE, fit: 'shrink', margin: 3 });
      });
    }
    {
      const lignesEtat = n.etat.slice(0, 8).reduce((acc, e) => acc.concat([
        { text: e.statut + ' : ', options: { bold: true, color: COUL_STATUT[e.statut], bullet: true } },
        { text: e.fait, options: {} },
        { text: ' (' + [e.lieu, e.date, e.sources].filter(Boolean).join(' · ') + ')', options: { color: GRIS, fontSize: 10, breakLine: true } },
      ]), []);
      if (n.etat.length) {
        const s = diapo('etat');
        puces(s, lignesEtat, { w: L2 + 1.2, fontSize: 12, paraSpaceAfter: 4 });
        const x = M + L2 + 1.6, w = W - M - x;
        sousTitre(s, 'inconnus', x, 1.2, w);
        puces(s, n.inconnus, { x, y: 1.7, w, h: 5.25, fontSize: 12, paraSpaceAfter: 4 });
      } else puces(diapo('inconnus'), n.inconnus, { fontSize: 15 });
    }
    // Orienter : risques classés, ce qui est exposé, analyse.
    if (n.risques.length) {
      const s = diapo('risques');
      const ent = ['Risque', 'Probabilité', 'Impact sûreté', 'Effets possibles sur les opérations'].map((t) => ({ text: t, options: { bold: true, color: NAVY } }));
      const rows = [ent].concat(n.risques.slice(0, 6).map((r, i) => [
        { text: (i + 1) + '. ' + r.scenario + ' (' + pluriel(r.n, 'fait', 'faits') + (r.nConfirmes ? ', ' + r.nConfirmes + ' confirmé' + (r.nConfirmes > 1 ? 's' : '') : '') + ')', options: { bold: true } },
        { text: r.probabilite, options: { bold: true, color: COUL_PROBA[r.probabilite] } },
        { text: r.impact, options: { bold: true, color: COUL_IMPACT[r.impact] } },
        { text: r.effets },
      ]));
      s.addTable(rows, { x: M, y: 1.25, w: W - 2 * M, colW: [3.6, 1.2, 1.2, W - 2 * M - 6], fontSize: 11, fontFace: SANS, color: ENCRE, border: { type: 'solid', pt: 0.5, color: FILET }, valign: 'top', margin: 0.05, autoPage: false });
      s.addText(n.noteProbabilite, { x: M, y: 6.72, w: W - 2 * M, h: 0.38, fontSize: 8, italic: true, color: GRIS, fontFace: SANS });
    }
    if (n.exposition) tableau(diapo('exposition'), n.exposition, 1.3);
    if (n.appui && n.appui.points.length) {
      const runs = [];
      n.appui.points.forEach((pt) => {
        runs.push({ text: pt.titre, options: { bold: true, fontSize: 13, color: NAVY, breakLine: true, paraSpaceBefore: 6 } });
        runs.push({ text: pt.texte, options: { fontSize: 11, breakLine: true } });
        pt.preuves.forEach((v) => runs.push({ text: v.titre + ' (' + [v.date, v.pays, v.source].filter(Boolean).join(' · ') + ')', options: { bullet: true, fontSize: 10, color: ENCRE, breakLine: true } }));
      });
      diapo('analyse').addText(runs, { x: M, y: 1.25, w: W - 2 * M, h: 5.75, valign: 'top', fontFace: SANS, color: ENCRE, fit: 'shrink', margin: 0 });
    }
    // Décider.
    puces(diapo('reco'), n.recommandations.map((r) => ({ text: r, options: { bullet: { type: 'number' }, breakLine: true } })), { fontSize: 14, paraSpaceAfter: 6 });
    // Agir : plan d'action, puis signaux et rendez-vous.
    if (n.actions) tableau(diapo('actions'), n.actions, 1.3);
    if (n.signaux.length && n.agenda.length) {
      const s = diapo('signaux');
      puces(s, n.signaux.slice(0, 8), { w: L2, fontSize: 12 });
      sousTitre(s, 'agenda', M + L2 + 0.4, 1.2, L2);
      puces(s, n.agenda.map((a) => a.date + ' — ' + a.titre + (a.pays ? ' (' + a.pays + ')' : '')), { x: M + L2 + 0.4, y: 1.7, w: L2, h: 5.25, fontSize: 11 });
    } else if (n.signaux.length) puces(diapo('signaux'), n.signaux.slice(0, 8), { fontSize: 15 });
    else if (n.agenda.length) puces(diapo('agenda'), n.agenda.map((a) => a.date + ' — ' + a.titre + (a.pays ? ' (' + a.pays + ')' : '')), { fontSize: 13 });
    // Annexe : chiffres et mots clés, sources et méthode.
    if (n.appui) {
      const A = n.appui, s = diapo('chiffres');
      s.addTable(A.chiffres.map((k) => [{ text: [{ text: k.nom, options: { bold: true, breakLine: true } }, { text: k.base, options: { color: GRIS, fontSize: 7.5 } }] }, { text: k.valeur, options: { bold: true, color: NAVY, fontSize: 12 } }]),
        { x: M, y: 1.25, w: 6, colW: [4.5, 1.5], fontSize: 9.5, fontFace: SANS, color: ENCRE, border: { type: 'solid', pt: 0.5, color: FILET }, valign: 'middle', rowH: 0.42, margin: 0.03, autoPage: false });
      s.addText(A.lignesMots.concat(A.methode).map((t, i) => ({ text: t, options: { breakLine: true, fontSize: i < A.lignesMots.length ? 11 : 9, italic: i >= A.lignesMots.length, color: i < A.lignesMots.length ? ENCRE : GRIS, paraSpaceAfter: 4 } })),
        { x: M + 6.4, y: 1.25, w: W - 2 * M - 6.4, h: 5.7, valign: 'top', fontFace: SANS, fit: 'shrink', margin: 0 });
    }
    {
      const s = diapo('sources');
      if (!n.sansSource) s.addText(listeSources(n, 30), { x: M, y: 1.25, w: W - 2 * M, h: 3.8, fontSize: 13, color: ENCRE, valign: 'top', fontFace: SANS, fit: 'shrink' });
      s.addText(n.methode, { x: M, y: 5.25, w: W - 2 * M, h: 1.4, fontSize: 12, italic: true, color: GRIS, valign: 'top', fontFace: SANS });
    }
    return pptx;
  }

  function nomFichier(n, ext) {
    const s = sansAccents((n.sujet ? n.sujet + '-' : '') + n.perimetre).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
    return 'SentiqS_Note-de-risques_' + (s || 'surete') + '_' + new Date().toISOString().slice(0, 10) + '.' + ext;
  }

  return { FAMILLES, MESURES, VEILLE, COUL_PROBA, COUL_IMPACT, COUL_STATUT, SURTITRE, termesSujet, correspondSujet, filtrer, construire, plan, chiffres, chapeau, legendeRisque, metaFait, listeSources, texte, html, word, powerpoint, matrice, nomFichier, familleDe, probabilite, controler };
});

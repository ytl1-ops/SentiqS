// Briefing SentiqS (27/12/2026). Demande de YORO : « les rendus des rapports
// sont plats et pauvres ». Un document se construit UNE fois (construire), puis
// trois mises en page le dessinent : PDF (pdf-lib), Word (docx) et aperçu.
// Aucun mot inventé : tout vient des faits, niveaux et événements reçus.
(function (racine) {
  'use strict';

  const ORDRE = ['rouge', 'marron', 'orange', 'jaune', 'vert'];
  const NIVEAU = {
    rouge: { col: 'B9302B', txt: 'FFFFFF', fr: 'Rouge', en: 'Red' },
    marron: { col: '80451A', txt: 'FFFFFF', fr: 'Marron', en: 'Brown' },
    orange: { col: 'E0821E', txt: '111111', fr: 'Orange', en: 'Orange' },
    jaune: { col: 'E8C11C', txt: '111111', fr: 'Jaune', en: 'Yellow' },
    vert: { col: '207A45', txt: 'FFFFFF', fr: 'Vert', en: 'Green' },
  };
  const FAIT = {
    crit: { col: 'B91C1C', fr: 'Critique', en: 'Critical', r: 0 },
    high: { col: 'C2620A', fr: 'Élevé', en: 'High', r: 1 },
    mod: { col: '8A7400', fr: 'Modéré', en: 'Moderate', r: 2 },
    ok: { col: '15803D', fr: 'Faible', en: 'Low', r: 3 },
  };
  // Disposition schématique des 54 pays, la même que la carte de l'appli.
  const GRILLE = [
    '.. .. MA DZ TN LY EG .. ..',
    'CV MR ML NE TD SD ER DJ ..',
    'SN GM BF GH TG BJ SS ET SO',
    'GW GN CI NG CM CF UG KE ..',
    '.. SL LR GQ CG CD RW TZ SC',
    '.. .. ST GA AO ZM BI MW KM',
    '.. .. .. NA BW ZW MZ MG MU',
    '.. .. .. .. ZA LS SZ .. ..',
  ].map((l) => l.split(' '));

  const NAVY = '0D1B2A', OR = 'E6BA6E', BRONZE = '9D732E', ENCRE = '0B1621', GRIS = '6B7280', FILET = 'D9DFE7', FOND = 'F4F6F9', CLAIR = 'CBD9EE';

  const MOTS = {
    fr: {
      chiffresCles: 'Chiffres clés', indicateur: 'Indicateur', valeur: 'Valeur', baseCalcul: 'Base de calcul', motsCles: 'Mots clés (nombre de faits)', motsVerifies: 'Mots clés des incidents vérifiés, 30 jours', analyse: 'Analyse étayée', chiffresPays: (n, g) => 'Sur la période : ' + n + (n > 1 ? ' faits' : ' fait') + ', dont ' + g + (g > 1 ? ' graves' : ' grave') + '.', motsPays: ' Mots clés : ',
      retenir: 'Observer · À retenir', regions: 'Observer · Les autres incidents, région par région', surveiller7: 'Agir · À anticiper dans les 7 prochains jours',
      decider: 'Décider · En 30 secondes', dAbord: 'Pays à traiter d\'abord', domine: 'Ce qui domine', faire: 'À faire aujourd\'hui', inconnus: 'Observer · Ce que nous ne savons pas',
      seuls: (n, t) => n + ' fait' + (n > 1 ? 's' : '') + ' sur ' + t + ' : une seule source, à recouper avant toute mesure lourde.', sansLieu: (n, t) => n + ' fait' + (n > 1 ? 's' : '') + ' sur ' + t + ' sans localité précise : la proximité avec vos sites n\'est pas établie.', vosSites: 'Vos sites, trajets et effectifs ne sont pas connus : l\'exposition réelle est à confirmer.',
      crise: 'Crise', renforce: 'Veille renforcée', vigilance: 'Vigilance', autresPays: (n) => n + ' autre' + (n > 1 ? 's' : '') + ' pays : veille courante.',
      role: { synthese: 'Ce qui s\'est passé et ce qui arrive. Les niveaux et les consignes par pays sont dans les Alertes pays.', alertes: 'Où est le risque, pourquoi et quoi faire. L\'actualité du jour est dans le Bulletin quotidien.' },
      incidents: 'Incidents retenus', majeurs: 'Majeurs', importants: 'Importants', concernes: 'Pays concernés',
      lire: 'Comment lire', lecture: 'Majeur : coup d\'État, ou fait critique d\'au moins 10 victimes. Important : autre fait critique. Notable : fait élevé. [RUMEUR], [OPINION], [DÉMENTI] disent la nature. Chaque bouton ouvre l\'article d\'un média.',
      carte: 'Orienter · Niveau d\'alerte des 54 pays', mouvements: 'Ce qui a changé sur 7 jours', stable: 'Aucun pays n\'a changé de niveau.', sansArchive: 'Historique indisponible : évolution non mesurée.',
      classement: 'Pays en orange ou plus', colPays: 'Pays', colNiveau: 'Niveau', colScore: 'Score', colEvol: '7 jours', colFaits: 'Faits 36 h', colVerif: 'Dernier incident vérifié',
      fiches: 'Fiches pays : rouge et marron', pourquoi: 'Pourquoi ce niveau', derniers: 'Faits des dernières 36 h', aucunFait: 'Aucun incident publié sur la période : le niveau repose sur les éléments ci-dessus.',
      verifies: (n) => n + ' incident' + (n > 1 ? 's' : '') + ' vérifié' + (n > 1 ? 's' : ''), aucunVerif: 'Aucun incident vérifié daté.',
      consignes: 'Agir · Consignes par niveau', cExp: 'Expatriés', cLoc: 'Personnel local', cIns: 'Sites', cVeh: 'Véhicules',
      implique: 'Ce que ça implique', suivre: 'À suivre', source: 'Source', sources: (n) => n + ' sources', autres: (n) => n + ' autre' + (n > 1 ? 's' : '') + ' incident' + (n > 1 ? 's' : '') + ' de la région dans le Flux de l\'appli.',
      methode: 'Méthode et limites', rien: 'Aucun incident marquant sur ce périmètre.', rienAg: 'Aucun rendez-vous sensible annoncé sur les 7 prochains jours.', page: 'Page', egal: '=',
      noteBulletin: 'Sont retenus les faits critiques ou élevés qui touchent la sûreté (attaques, enlèvements, violences, manifestations, criminalité, accidents graves). Sport, culture, société et déclarations sans incident sont écartés. L\'agenda complet est dans le module Agenda. Implications : repères automatiques, à valider avant diffusion.',
      noteAlertes: 'Niveau d\'un pays : incidents vérifiés et facteurs aggravants, sur 100. Les consignes sont des repères généraux par niveau, à adapter à vos sites. Une absence de fait n\'est pas une absence de risque.',
      legende: 'Carte schématique : une case par pays.',
    },
    en: {
      chiffresCles: 'Key figures', indicateur: 'Indicator', valeur: 'Value', baseCalcul: 'Basis', motsCles: 'Keywords (number of facts)', motsVerifies: 'Keywords from verified incidents, 30 days', analyse: 'Supported analysis', chiffresPays: (n, g) => 'Over the period: ' + n + (n > 1 ? ' facts' : ' fact') + ', ' + g + ' serious.', motsPays: ' Keywords: ',
      retenir: 'Observe · Key points', regions: 'Observe · Other incidents, region by region', surveiller7: 'Act · To anticipate over the next 7 days',
      decider: 'Decide · In 30 seconds', dAbord: 'Countries to handle first', domine: 'What dominates', faire: 'To do today', inconnus: 'Observe · What we do not know',
      seuls: (n, t) => n + ' of ' + t + ' items: single source, to corroborate before any heavy measure.', sansLieu: (n, t) => n + ' of ' + t + ' items without a precise location: proximity to your sites is not established.', vosSites: 'Your sites, routes and staff are not known: actual exposure is to be confirmed.',
      crise: 'Crisis', renforce: 'Heightened watch', vigilance: 'Watch', autresPays: (n) => n + ' other ' + (n > 1 ? 'countries' : 'country') + ': routine watch.',
      role: { synthese: 'What happened and what is coming. Country levels and guidance are in Country alerts.', alertes: 'Where the risk is, why, and what to do. The day\'s news is in the Daily bulletin.' },
      incidents: 'Incidents retained', majeurs: 'Major', importants: 'Important', concernes: 'Countries affected',
      lire: 'How to read', lecture: 'Major: coup, or critical item with at least 10 casualties. Important: other critical item. Notable: high item. [RUMOUR], [OPINION], [DENIED] tell its nature. Each button opens one outlet\'s article.',
      carte: 'Orient · Alert level of the 54 countries', mouvements: 'What changed over 7 days', stable: 'No country changed level.', sansArchive: 'History unavailable: change not measured.',
      classement: 'Countries orange or above', colPays: 'Country', colNiveau: 'Level', colScore: 'Score', colEvol: '7 days', colFaits: 'Items 36 h', colVerif: 'Latest verified incident',
      fiches: 'Country sheets: red and brown', pourquoi: 'Why this level', derniers: 'Items from the last 36 h', aucunFait: 'No incident published over the period: the level rests on the elements above.',
      verifies: (n) => n + ' verified incident' + (n > 1 ? 's' : ''), aucunVerif: 'No dated verified incident.',
      consignes: 'Act · Guidance by level', cExp: 'Expatriates', cLoc: 'Local staff', cIns: 'Sites', cVeh: 'Vehicles',
      implique: 'What it means', suivre: 'To watch', source: 'Source', sources: (n) => n + ' sources', autres: (n) => n + ' other incident' + (n > 1 ? 's' : '') + ' in this region in the app feed.',
      methode: 'Method and limits', rien: 'No significant incident on this scope.', rienAg: 'No sensitive event announced for the next 7 days.', page: 'Page', egal: '=',
      noteBulletin: 'Retained: critical or high items with a security impact (attacks, kidnappings, violence, protests, crime, serious accidents). Sport, culture, social topics and statements without an incident are left out. The full agenda is in the Agenda module. Implications: automatic markers, to be validated before release.',
      noteAlertes: 'Country level: verified incidents and aggravating factors, out of 100. Guidance is generic per level, to be adapted to your sites. No item does not mean no risk.',
      legende: 'Schematic map: one square per country.',
    },
  };

  const net = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  const couper = (s, n) => { s = net(s); if (s.length <= n) return s; const c = s.slice(0, n - 1); return (c.lastIndexOf(' ') > n * 0.6 ? c.slice(0, c.lastIndexOf(' ')) : c).replace(/[,;:.\s]+$/, '') + '…'; };
  // Jamais de phrase coupée dans un rapport : extraits entiers, noms de média courts.
  const entier = typeof module !== 'undefined' && module.exports ? require('./resume-propre.js').extraitEntier : racine.SentiqResume.extraitEntier;
  const extrait = (s) => { const t = entier(s); return t.length <= 420 ? t : entier(couper(t, 420)); };
  const nomCourt = (n) => net(n).split(/\s+[-–—|]\s+|\s*:\s+/)[0] || net(n);
  const rangFait = (f) => (FAIT[f.niveau] || FAIT.ok).r;
  const ordreFaits = (a, b) => rangFait(a) - rangFait(b) || (b.poids || 0) - (a.poids || 0) || (b.ts || 0) - (a.ts || 0);
  // Dans l'agenda, ce qui peut toucher la sûreté passe avant le reste.
  const ENJEU_AGENDA = /(élection|election|scrutin|référendum|grève|greve|strike|manifestation|protest|marche|rassemblement|sommet|summit|fête|noël|noel|nouvel an|christmas|new year|travaux|fermeture|closure|circulation|traffic|couvre-feu|curfew|procès|trial|anniversaire|commémoration|investiture|inauguration|pèlerinage|festival|concert)/i;
  const poidsAgenda = (e) => (e.urgent ? 2 : 0) + (ENJEU_AGENDA.test(e.titre) ? 1 : 0);
  const parEnjeu = (l, n) => l.slice().sort((a, b) => poidsAgenda(b) - poidsAgenda(a) || (a.ts || 0) - (b.ts || 0)).slice(0, n).sort((a, b) => (a.ts || 0) - (b.ts || 0));
  const rangPays = (k) => { const i = ORDRE.indexOf(k); return i < 0 ? ORDRE.length : i; };

  // Ce qui touche la sûreté : sport, culture, société et déclarations sans
  // incident n'entrent dans aucun des deux documents (YORO, 27/12/2026 :
  // « des informations non pertinentes »).
  const FAMILLES_RETENUES = ['enlevement', 'attaque', 'manifestation', 'violence_politique', 'operation', 'liberation', 'criminalite', 'coup'];
  const FAMILLES_SI_CRITIQUE = ['accident', 'homicide', 'naturel', 'frontiere'];
  const HORS_SUJET = /\b(lamb|lutte senegalaise|combat royal|football|footballeur|match|championnat|tournoi|ligue des champions|supporters?|athlete|festival|concert|necrologie|chanteur|rappeur|miss|cinema)\b/i;
  const sansAccents = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // Une réaction, un texte de loi ou une « attaque » en paroles n'est pas un incident.
  const DECLARATION = /(\bcondamne|\bcondemns?\b|solidarite|condoleances|projet de loi|\btaxe\b|\bfisc\b|\bpacte\b|\bsalue\b|stigmatisation|\bexhorte|\bappelle (a|au|aux)\b|\bsupplie|rend visite|ligue professionnelle|\bjoueurs\b|s'attaque (a|au|aux)\b|attaque (la majorite|le gouvernement|l'opposition|sur les reseaux)|majorite de)/i;
  function pertinent(f) {
    if (rangFait(f) > 1) return false;
    const titre = sansAccents(f.titre).replace(/’/g, "'");
    if (HORS_SUJET.test(titre) || DECLARATION.test(titre)) return false;
    if (f.incident) return true;
    if (FAMILLES_RETENUES.indexOf(f.famille) >= 0) return true;
    return f.niveau === 'crit' && FAMILLES_SI_CRITIQUE.indexOf(f.famille) >= 0;
  }
  const RENDEZ_VOUS = /(election|scrutin|referendum|greve|strike|manifestation|protest|marche |rassemblement|meeting|sommet|summit|fete|noel|nouvel an|christmas|new year|holiday|ferie|couvre-feu|curfew|fermeture|closure|travaux|circulation|traffic|proces|trial|verdict|investiture|commemoration|independance|independence|pelerinage)/i;
  const PAS_UN_RENDEZ_VOUS = /(football|match|tournoi|championnat|can 20|festival|concert|foire|salon du livre|book fair|league|judo|karate|trophee|lutte|reclame|exhorte)/i;
  const rendezVous = (e) => { const t = sansAccents(e.titre); return (e.urgent || RENDEZ_VOUS.test(t)) && !PAS_UN_RENDEZ_VOUS.test(t); };
  // Un même événement repris par plusieurs médias (ou rangé dans deux pays) ne
  // paraît qu'une fois : mots communs des titres, ou même bilan chiffré.
  const VIDES = /^(apres|avec|dans|pour|sont|plus|moins|leur|leurs|cette|selon|deux|trois|quatre|cinq|president|armee|attaque|attaques|tues|morts|blesses|hommes|armes|after|with|from|over)$/;
  const mots = (t) => new Set(sansAccents(t).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 4 || /^\d{2,}$/.test(w)));
  const signature = (f) => ({ titre: mots(f.titre), tout: mots(f.titre + ' ' + String(f.resume || '').slice(0, 220)) });
  function memeFait(a, b) {
    let communs = 0, rares = 0;
    a.titre.forEach((w) => { if (b.titre.has(w)) { communs++; if (!VIDES.test(w)) rares++; } });
    const union = a.titre.size + b.titre.size - communs;
    if ((rares >= 2 && communs / union >= 0.35) || communs / union >= 0.6) return true;
    // Même bilan chiffré et mêmes noms propres, titres différents.
    let nombre = false, partages = 0;
    a.tout.forEach((w) => { if (b.tout.has(w)) { if (/^\d{2,}$/.test(w) && !/^20\d\d$/.test(w)) nombre = true; else if (!VIDES.test(w) && !/^\d+$/.test(w)) partages++; } });
    return nombre && partages >= 3;
  }
  function sansDoublon(liste) {
    const vus = [], gardes = [];
    liste.forEach((f) => {
      const s = signature(f);
      const i = vus.findIndex((v) => memeFait(v, s));
      if (i < 0) { vus.push(s); gardes.push(Object.assign({}, f, { sources: sourcesDe(f) })); } else gardes[i].sources = unirSources(gardes[i].sources, sourcesDe(f));
    });
    return gardes;
  }
  // Signature et ligne de date d'agence en tête d'un résumé : sans intérêt ici.
  const sansSignature = (t) => net(t).replace(/^(Par|By) [^,]{3,40},\s*/, '').replace(/^[^–—]{0,60}\((AIM|AFP|APS|ACP|MAP|AIP|ANP)\)\s*[–—-]\s*/i, '').replace(/^./, (c) => c.toUpperCase());
  const virgule = (n, lang) => (n == null ? '' : String(n).replace('.', lang === 'fr' ? ',' : '.'));

  // Importance et nature : la même règle qu'à l'écran (importance.js).
  const Reperes = () => (typeof module !== 'undefined' && module.exports ? require('./reperes-surete.js') : racine.SentiqReperes);
  // Méthode (01/01/2027) : boucle OODA et appréciation ISO 31000 / 31030.
  // Décider en tête ; Observer, Orienter, Agir ; chiffres en annexe.
  function blocsDecisionJour(faits, M, lang) {
    const parPays = {};
    faits.forEach((f) => { const p = parPays[f.pays] = parPays[f.pays] || { nom: f.pays, n: 0, graves: 0 }; p.n++; if (f.imp === 'majeur' || f.imp === 'important') p.graves++; });
    const tete = Object.values(parPays).filter((p) => p.nom).sort((a, b) => b.graves - a.graves || b.n - a.n).slice(0, 3);
    const R = Reperes(), actions = R ? (lang === 'en' ? R.ACTIONS_EN : R.ACTIONS) : {};
    const poids = {};
    faits.forEach((f) => { if (actions[f.famille]) poids[f.famille] = (poids[f.famille] || 0) + 1 + (f.imp === 'majeur' ? 2 : f.imp === 'important' ? 1 : 0); });
    const faire = Object.keys(poids).sort((a, b) => poids[b] - poids[a]).slice(0, 3).map((k) => actions[k]);
    const rangs = [[{ t: M.dAbord, gras: true }, { t: tete.map((p) => p.nom + ' (' + p.n + ')').join(', ') }],
      [{ t: M.domine, gras: true }, { t: compte(faits, lang) }]];
    faire.forEach((t, i) => rangs.push([{ t: i ? '' : M.faire, gras: true }, { t }]));
    return [{ t: 'titre', texte: M.decider }, { t: 'table', sansTete: true, cols: [['', 24], ['', 76]], rangs }];
  }
  function inconnusJour(faits, M) {
    const seuls = faits.filter((f) => (f.sources || []).length < 2).length, sansLieu = faits.filter((f) => !f.ville).length;
    return { t: 'methode', titre: M.inconnus, lignes: [seuls ? M.seuls(seuls, faits.length) : '', sansLieu ? M.sansLieu(sansLieu, faits.length) : '', M.vosSites].filter(Boolean) };
  }
  function blocPosture(pays, M, lang) {
    const groupes = [[M.crise, ['rouge'], 'rouge'], [M.renforce, ['marron', 'orange'], 'marron'], [M.vigilance, ['jaune', 'vert'], 'vert']];
    const rangs = groupes.map((g) => {
      const l = pays.filter((p) => g[1].indexOf(p.niveau) >= 0);
      const noms = g[2] === 'vert' ? M.autresPays(l.length) : l.map((p) => p.nom).join(', ');
      return l.length ? [{ t: g[0], gras: true, fond: NIVEAU[g[2]].col, col: NIVEAU[g[2]].txt }, { t: noms }] : null;
    }).filter(Boolean);
    return [{ t: 'titre', texte: M.decider }, { t: 'table', sansTete: true, cols: [['', 24], ['', 76]], rangs }];
  }

  const { IMPORTANCE, MARQUES, marque, importance } = typeof module !== 'undefined' && module.exports ? require('./importance.js') : racine.SentiqImportance;

  // Familles regroupées pour le compte en tête du document.
  const RUBRIQUES = [
    { fr: 'Attaques et combats', en: 'Attacks and fighting', f: ['attaque', 'violence_politique', 'operation'] },
    { fr: 'Enlèvements', en: 'Kidnappings', f: ['enlevement', 'liberation'] },
    { fr: 'Manifestations', en: 'Protests', f: ['manifestation'] },
    { fr: 'Criminalité', en: 'Crime', f: ['criminalite', 'homicide'] },
    { fr: 'Accidents et catastrophes', en: 'Accidents and disasters', f: ['accident', 'naturel'] },
  ];
  function compte(faits, lang) {
    const n = RUBRIQUES.map(() => 0).concat(0);
    faits.forEach((f) => { const i = RUBRIQUES.findIndex((x) => x.f.indexOf(f.famille) >= 0); n[i < 0 ? RUBRIQUES.length : i]++; });
    return RUBRIQUES.map((x) => x[lang]).concat(lang === 'en' ? 'Other' : 'Autres').map((nom, i) => (n[i] ? nom + ' : ' + n[i] : '')).filter(Boolean).join('  ·  ').replace(/ : /g, lang === 'en' ? ': ' : ' : ');
  }
  // Seules les adresses web deviennent des boutons.
  const urlWeb = (u) => (/^https?:\/\/[^\s"<>]+$/i.test(String(u || '')) ? String(u) : '');
  const sourcesDe = (f) => (f.sources || (f.media ? [{ nom: f.media, url: '' }] : [])).filter((x) => x && net(x.nom)).map((x) => Object.assign({}, x, { nom: nomCourt(x.nom) }));
  function unirSources(a, b) {
    const l = a.map((x) => Object.assign({}, x));
    b.forEach((x) => { const y = l.find((z) => z.nom === x.nom); if (!y) l.push(Object.assign({}, x)); else if (!y.url) y.url = x.url; });
    return l;
  }

  const Chiffres = () => (typeof module !== 'undefined' && module.exports ? require('./chiffres-cles.js') : racine.SentiqChiffres);
  // Indicateurs avec leur base, puis mots clés (chiffres-cles.js).
  function blocsChiffres(A, M) {
    const l = [{ t: 'titre', texte: M.chiffresCles }];
    l.push({ t: 'table', grille: true, cols: [[M.indicateur, 30], [M.valeur, 20], [M.baseCalcul, 50]], rangs: A.chiffres.map((k) => [{ t: k.nom, gras: true }, { t: k.valeur, gras: true, col: NAVY }, { t: k.base, col: GRIS }]) });
    if (A.lignesMots.length) l.push({ t: 'methode', titre: A.titreMots || M.motsCles, lignes: A.lignesMots });
    return l;
  }
  // Alertes pays : les chiffres parlent des NIVEAUX et des incidents vérifiés,
  // pas de l'actualité du jour (c'est le rôle du Bulletin).
  function analyseAlertes(d, pays, faits, C, lang) {
    const M = MOTS[lang], en = lang === 'en', T = (fr, an) => (en ? an : fr);
    const verif = (d.verifies30 || []).slice().sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const mv = d.mouvements, hausse = mv ? mv.hausse : [], baisse = mv ? mv.baisse : [];
    const hauts = pays.filter((p) => p.niveau === 'rouge' || p.niveau === 'marron');
    const parPays = {};
    verif.forEach((v) => (parPays[v.cy] = parPays[v.cy] || []).push(v));
    const touche = Object.values(parPays).sort((a, b) => b.length - a.length)[0];
    const x = C.analyser(verif, { lang, sources: false });
    const nomNiv = (k) => NIVEAU[k][lang].toLowerCase();
    const date = (v) => (v.ts ? new Date(v.ts).toLocaleDateString(en ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '');
    const preuve = (v) => ({ date: date(v), pays: v.pays, titre: v.titre, source: T('incident vérifié', 'verified incident') });
    const chiffres = [
      { nom: T('Pays en rouge ou marron', 'Countries red or brown'), valeur: hauts.length + ' (' + Math.round(100 * hauts.length / (pays.length || 1)) + (en ? '%)' : ' %)'), base: T('sur ' + pays.length + ' pays du périmètre', 'out of ' + pays.length + ' countries in scope') },
      { nom: T('Changements de niveau, 7 jours', 'Level changes, 7 days'), valeur: mv ? T(hausse.length + ' en hausse, ' + baisse.length + ' en baisse', hausse.length + ' up, ' + baisse.length + ' down') : '—', base: mv ? T('comparaison avec l’archive des niveaux', 'compared with the level archive') : M.sansArchive },
      { nom: T('Incidents vérifiés, 30 jours', 'Verified incidents, 30 days'), valeur: String(verif.length), base: T('recoupés et datés, dans ' + Object.keys(parPays).length + ' pays', 'corroborated and dated, in ' + Object.keys(parPays).length + ' countries') },
    ];
    if (touche) chiffres.push({ nom: T('Pays le plus touché, 30 jours', 'Most affected country, 30 days'), valeur: touche[0].pays, base: T(touche.length + ' incidents vérifiés sur ' + verif.length, touche.length + ' of ' + verif.length + ' verified incidents') });
    if (pays[0] && pays[0].score != null) chiffres.push({ nom: T('Score le plus élevé', 'Highest score'), valeur: virgule(pays[0].score, lang) + ' / 100', base: pays[0].nom });
    chiffres.push({ nom: T('Faits d’actualité graves retenus', 'Serious news facts kept'), valeur: String(faits.length), base: T('sur la période du document (détail dans le Bulletin)', 'over the document period (details in the Bulletin)') });

    const points = [];
    const dernier = (cy) => (parPays[cy] || [])[0];
    const tete = pays.slice().sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 3).filter((p) => p.score != null);
    if (tete.length) points.push({ titre: T('Où le risque est le plus élevé', 'Where the risk is highest'),
      texte: tete.map((p) => p.nom + ' (' + virgule(p.score, lang) + ', ' + nomNiv(p.niveau) + ')').join(', ') + T(' : les scores les plus élevés sur 100.', ': the highest scores out of 100.'),
      preuves: tete.map((p) => dernier(p.cy)).filter(Boolean).map(preuve) });
    const changes = hausse.concat(baisse);
    if (changes.length) points.push({ titre: T('Ce qui a changé sur 7 jours', 'What changed in 7 days'),
      texte: changes.map((p) => p.nom + ' : ' + nomNiv(p.de) + ' → ' + nomNiv(p.a)).join(' ; ') + '.' + (changes.some((p) => !dernier(p.cy)) ? T(' Sans incident vérifié daté des 30 derniers jours, un changement tient à d’autres facteurs du score.', ' Where no verified incident is dated in the last 30 days, the change comes from other score factors.') : ''),
      preuves: changes.map((p) => dernier(p.cy)).filter(Boolean).slice(0, 4).map(preuve) });
    if (touche && touche.length > 1) points.push({ titre: T('Le plus d’incidents vérifiés : ', 'Most verified incidents: ') + touche[0].pays,
      texte: T(touche.length + ' incidents vérifiés en 30 jours, sur ' + verif.length + ' au total.', touche.length + ' verified incidents in 30 days, out of ' + verif.length + ' in total.'), preuves: touche.slice(0, 3).map(preuve) });
    const th = x.motsCles.themes[0];
    if (th && verif.length >= 3) points.push({ titre: T('Ce qui revient dans les incidents vérifiés : ', 'What recurs in verified incidents: ') + th.mot,
      texte: T('« ' + th.mot + ' » dans ' + th.n + ' incidents vérifiés sur ' + verif.length + ' en 30 jours.', '“' + th.mot + '” in ' + th.n + ' of ' + verif.length + ' verified incidents over 30 days.'), preuves: [] });
    const manques = verif.length ? [] : [T('Aucun incident vérifié daté sur les 30 derniers jours : mots clés non calculés.', 'No verified incident dated in the last 30 days: no keywords computed.')];
    return { chiffres, lignesMots: x.lignesMots, points, manques, methode: T('Chiffres des niveaux et mots clés calculés automatiquement ; les mots clés portent sur les incidents vérifiés des 30 derniers jours, le nombre est celui des incidents qui citent le mot.', 'Level figures and keywords computed automatically; keywords cover verified incidents of the last 30 days, the number is how many incidents mention the word.') };
  }

  // Chaque affirmation calculée est suivie des faits datés qui la fondent.
  function blocsAnalyse(A, M) {
    const l = [{ t: 'titre', texte: M.analyse }];
    A.points.forEach((p) => {
      l.push({ t: 'sous', texte: p.titre });
      l.push({ t: 'texte', texte: p.texte });
      const avec = p.preuves.some((x) => x.source);
      // 01/01/2027 : un incident saisi en français sortait « French text — not
      // translated » dans le document anglais. Illisible = non affiché.
      const preuves = p.preuves.filter((x) => !/not translated|non traduit/i.test(x.titre || ''));
      if (preuves.length) l.push({ t: 'table', sansTete: true, petit: true, cols: avec ? [['', 9], ['', 15], ['', 56], ['', 20]] : [['', 9], ['', 17], ['', 74]],
        rangs: preuves.map((x) => [{ t: x.date, col: BRONZE, gras: true }, { t: x.pays, gras: true }, { t: x.titre }].concat(avec ? [{ t: x.source, col: GRIS }] : [])) });
    });
    A.manques.forEach((t) => l.push({ t: 'vide', texte: t }));
    return l;
  }

  // d : { lang, type ('synthese'|'alertes'), titre, perimetre, periode, date,
  //   heure, emetteur, mention, maintenant, faits, pays, mouvements, agenda,
  //   consignes, limites, regions }
  // Rend { lang, type, titre…, blocs } : les trois mises en page dessinent les
  // mêmes blocs.
  function construire(d) {
    const lang = d.lang === 'en' ? 'en' : 'fr';
    const M = MOTS[lang];
    const type = d.type === 'alertes' ? 'alertes' : 'synthese';
    const faits = sansDoublon((d.faits || []).filter(pertinent).sort(ordreFaits));
    faits.forEach((f) => { f.imp = importance(f); f.marque = marque(f); });
    faits.sort((a, b) => IMPORTANCE[a.imp].r - IMPORTANCE[b.imp].r || ordreFaits(a, b));
    const I = (f) => IMPORTANCE[f.imp];
    const titreDe = (f) => (f.marque ? '[' + MARQUES[f.marque][lang] + '] ' : '') + f.titre;
    const pays = (d.pays || []).slice().sort((a, b) => rangPays(a.niveau) - rangPays(b.niveau) || (b.score || 0) - (a.score || 0) || net(a.nom).localeCompare(net(b.nom), lang));
    const blocs = [];
    const limites = [type === 'alertes' ? M.noteAlertes : M.noteBulletin].concat((type === 'alertes' && d.limites) || []).map(net).filter(Boolean);
    const F = (k) => FAIT[k] || FAIT.ok;
    const parCy = {};
    faits.forEach((f) => { if (f.cy) (parCy[f.cy] = parCy[f.cy] || []).push(f); });
    const C = Chiffres();
    let A = null;
    if (C && type === 'alertes') A = Object.assign(analyseAlertes(d, pays, faits, C, lang), { titreMots: M.motsVerifies });
    else if (C && faits.length) A = C.analyser(faits, { lang, sources: !d.sansSources, paysSuivis: pays.length, incidents: d.incidents, perimetre: pays.length === 1 ? 'pays' : '' });

    if (type === 'synthese') {
      blocs.push({ t: 'chiffres', items: [
        [faits.length, M.incidents, NAVY], [faits.filter((f) => f.imp === 'majeur').length, M.majeurs, IMPORTANCE.majeur.col],
        [faits.filter((f) => f.imp === 'important').length, M.importants, IMPORTANCE.important.col], [Object.keys(parCy).length, M.concernes, '1B5FA8'],
      ].map((k) => ({ n: k[0], nom: k[1], col: k[2] })) });
      if (faits.length) blocs.push(...blocsDecisionJour(faits, M, lang));
      const vus = {};
      const retenir = faits.filter((f) => { const k = f.cy || f.pays; if (vus[k]) return false; vus[k] = 1; return true; }).slice(0, 6);
      blocs.push({ t: 'titre', texte: M.retenir });
      if (!retenir.length) blocs.push({ t: 'vide', texte: M.rien });
      // La même consigne ne se répète pas d'un fait à l'autre.
      const dites = new Set();
      retenir.forEach((f) => blocs.push({ t: 'fait', id: f.id, pays: f.pays, lieu: [f.ville, f.date].filter(Boolean).join(' · '), col: I(f).col, niveau: I(f)[lang], titre: titreDe(f),
        texte: extrait(sansSignature(f.resume)), lignes: f.implique && !dites.has(f.implique) && dites.add(f.implique) ? [[M.implique, f.implique]] : [], sources: f.sources }));
      if (faits.length) blocs.push(inconnusJour(faits, M));
      if (A) blocs.push(...blocsAnalyse(A, M));
      const deja = new Set(retenir.map((f) => f.id));
      const reste = faits.filter((f) => !deja.has(f.id));
      const regions = [];
      reste.forEach((f) => {
        if (!f.region) return;
        let r = regions.find((x) => x.nom === f.region);
        if (!r) regions.push(r = { nom: f.region, faits: [] });
        r.faits.push(f);
      });
      regions.sort((a, b) => b.faits.length - a.faits.length);
      if (regions.length) blocs.push({ t: 'titre', texte: M.regions });
      regions.forEach((r) => {
        // Deux faits au plus par pays, pour que la région ne soit pas un seul pays.
        const n = {}, montres = r.faits.filter((f) => { n[f.cy] = (n[f.cy] || 0) + 1; return n[f.cy] <= 2; }).slice(0, 5);
        blocs.push({ t: 'sous', texte: r.nom, droite: r.faits.length + ' ' + (lang === 'en' ? 'incidents' : (r.faits.length > 1 ? 'incidents' : 'incident')) });
        montres.forEach((f) => blocs.push({ t: 'ligne', col: I(f).col, pays: f.pays, lieu: [f.ville, f.date].filter(Boolean).join(' · '), niveau: I(f)[lang], titre: titreDe(f), texte: extrait(sansSignature(f.resume)), sources: f.sources }));
        if (r.faits.length > montres.length) blocs.push({ t: 'vide', texte: M.autres(r.faits.length - montres.length) });
      });
      const limite = (d.maintenant || Date.now()) + 7 * 86400000;
      const evts = (d.agenda || []).filter((e) => (e.ts || 0) <= limite && rendezVous(e)).sort((a, b) => (a.ts || 0) - (b.ts || 0)).slice(0, 20);
      blocs.push({ t: 'titre', texte: M.surveiller7 });
      if (!evts.length) blocs.push({ t: 'vide', texte: M.rienAg });
      else blocs.push({ t: 'table', cols: [['Date', 12], [M.colPays, 18], [lang === 'en' ? 'Event' : 'Rendez-vous', 70]], sansTete: true,
        rangs: evts.map((e) => [{ t: e.jour, gras: true, col: BRONZE }, { t: e.pays, gras: true }, { t: e.titre }]) });
      // Annexe : les chiffres et la façon de lire, après ce qui sert à décider.
      if (A) blocs.push(...blocsChiffres(A, M));
      if (faits.length) blocs.push({ t: 'methode', titre: M.lire, lignes: [M.lecture] });
    } else {
      const n = (k) => pays.filter((p) => p.niveau === k).length;
      blocs.push({ t: 'chiffres', items: [[n('rouge'), NIVEAU.rouge[lang], NIVEAU.rouge.col], [n('marron'), NIVEAU.marron[lang], NIVEAU.marron.col], [n('orange'), NIVEAU.orange[lang], 'C2620A'], [n('jaune') + n('vert'), lang === 'en' ? 'Yellow / green' : 'Jaune / vert', NIVEAU.vert.col]].map((k) => ({ n: k[0], nom: k[1], col: k[2] })) });
      const niveauDe = {};
      pays.forEach((p) => { niveauDe[p.cy] = p.niveau; });
      blocs.push(...blocPosture(pays, M, lang));
      blocs.push({ t: 'titre', texte: M.carte });
      blocs.push({ t: 'carte', niveauDe, compte: ORDRE.map((k) => ({ n: n(k), nom: NIVEAU[k][lang], col: NIVEAU[k].col, txt: NIVEAU[k].txt })), legende: M.legende });
      const mv = d.mouvements;
      const change = {};
      if (mv) { mv.hausse.forEach((p) => { change[p.cy] = { p, sens: 1 }; }); mv.baisse.forEach((p) => { change[p.cy] = { p, sens: -1 }; }); }
      blocs.push({ t: 'sous', texte: M.mouvements });
      if (!mv) blocs.push({ t: 'vide', texte: M.sansArchive });
      else if (!Object.keys(change).length) blocs.push({ t: 'vide', texte: M.stable });
      else blocs.push({ t: 'table', cols: [[M.colPays, 40], ['', 60]], sansTete: true,
        rangs: mv.hausse.concat(mv.baisse).map((p) => [{ t: p.nom, gras: true }, { t: NIVEAU[p.de][lang] + ' → ' + NIVEAU[p.a][lang], col: change[p.cy].sens > 0 ? 'B91C1C' : '15803D', gras: true }]) });
      const graves = pays.filter((p) => ['rouge', 'marron', 'orange'].indexOf(p.niveau) >= 0);
      const evol = (p) => (!mv ? { t: '' } : change[p.cy] ? { t: change[p.cy].sens > 0 ? (lang === 'en' ? 'up' : 'hausse') : (lang === 'en' ? 'down' : 'baisse'), col: change[p.cy].sens > 0 ? 'B91C1C' : '15803D', gras: true } : { t: M.egal, col: GRIS });
      blocs.push({ t: 'titre', texte: M.classement });
      blocs.push({ t: 'table', petit: true, cols: [[M.colPays, 30], [M.colNiveau, 14], [M.colScore, 10], [M.colEvol, 10], [M.colFaits, 12], [M.colVerif, 24]],
        rangs: graves.map((p) => [{ t: p.nom, gras: true }, { t: NIVEAU[p.niveau][lang], fond: NIVEAU[p.niveau].col, col: NIVEAU[p.niveau].txt, gras: true }, { t: virgule(p.score, lang) }, evol(p), { t: String((parCy[p.cy] || []).length || '–') }, { t: p.dernierVerifie || '–' }]) });
      if (A) blocs.push(...blocsAnalyse(A, M), ...blocsChiffres(A, M));
      const fiches = pays.filter((p) => ['rouge', 'marron'].indexOf(p.niveau) >= 0);
      if (fiches.length) blocs.push({ t: 'titre', texte: M.fiches, saut: true });
      fiches.forEach((p) => {
        const pourquoi = (p.facteurs || []).filter((x) => !/not translated|non traduit/i.test(x)).slice(0, 3).map((x) => ({ t: x }));
        const dits = (p.exemples || []).some((x) => !/not translated|non traduit/i.test(x.titre || ''));
        pourquoi.push({ t: p.nbVerifies ? M.verifies(p.nbVerifies) + (dits ? (lang === 'en' ? ', latest:' : ', dont :') : '.') : M.aucunVerif });
        (p.exemples || []).filter((x) => !/not translated|non traduit/i.test(x.titre || '')).slice(0, 2).forEach((x) => pourquoi.push({ t: x.titre, meta: x.date }));
        const ici = parCy[p.cy] || [];
        if (C && ici.length) {
          const x = C.analyser(ici, { lang, perimetre: 'pays' });
          pourquoi.push({ t: M.chiffresPays(x.total, ici.filter((f) => rangFait(f) <= 1).length) + (x.motsCles.themes.length ? M.motsPays + x.motsCles.themes.slice(0, 4).map((k) => k.mot + ' (' + k.n + ')').join(', ') : '') });
        }
        const derniers = (parCy[p.cy] || []).slice(0, 3).map((f) => ({ t: titreDe(f), meta: [I(f)[lang], f.ville, f.date].filter(Boolean).join(' · '), col: I(f).col, sources: f.sources }));
        blocs.push({ t: 'pays', nom: p.nom, niveau: p.niveau, droite: NIVEAU[p.niveau][lang].toUpperCase() + (p.score == null ? '' : '  ' + virgule(p.score, lang)),
          sections: [{ titre: M.pourquoi, lignes: pourquoi, pied: '' }, { titre: M.derniers, lignes: derniers, pied: derniers.length ? '' : M.aucunFait }] });
      });
      const c = d.consignes;
      if (c) {
        blocs.push({ t: 'titre', texte: M.consignes });
        blocs.push({ t: 'table', cols: [[M.colNiveau, 12], [M.cExp, 22], [M.cLoc, 22], [M.cIns, 22], [M.cVeh, 22]],
          rangs: ['rouge', 'marron', 'orange'].filter((k) => c[k]).map((k) => [{ t: NIVEAU[k][lang], fond: NIVEAU[k].col, col: NIVEAU[k].txt, gras: true }]
            .concat(['expatries', 'locaux', 'installations', 'vehicules'].map((x) => ({ t: (c[k][x] || []).join(' · ') })))) });
      }
    }
    blocs.push({ t: 'methode', titre: M.methode, lignes: limites.concat(A ? A.methode : []) });
    // Sources masquées : ni bouton ni nom de média ; les comptes restent.
    if (d.sansSources) blocs.forEach((b) => {
      if (b.sources) b.sources = [];
      (b.sections || []).forEach((s) => s.lignes.forEach((l) => { if (l.sources) l.sources = []; }));
    });
    return { lang, type, M, titre: net(d.titre), role: M.role[type], perimetre: net(d.perimetre), periode: [net(d.periode), net(d.signature) && net(d.signature) !== net(d.emetteur) ? (lang === 'en' ? 'Signed: ' : 'Signé : ') + net(d.signature) : ''].filter(Boolean).join('  ·  '), date: net(d.date), heure: net(d.heure), emetteur: net(d.emetteur), signature: net(d.signature) && net(d.signature) !== net(d.emetteur) ? net(d.signature) : '', mention: net(d.mention), blocs };
  }

  // Grille de la carte : les cases présentes, avec leur niveau (ou rien).
  function cases(niveauDe) {
    const l = [];
    GRILLE.forEach((r, y) => r.forEach((cy, x) => { if (cy !== '..') l.push({ cy, x, y, niveau: niveauDe[cy] || null }); }));
    return l;
  }

  // ─── PDF (pdf-lib, A4) ──────────────────────────────────────────────────
  // o : { net(texte) → texte dessinable, logo: {png, octets}, vignettes: Map(id → {octets, ratio}) }
  async function pdf(PDFLib, m, o) {
    o = o || {};
    const { PDFDocument, StandardFonts, rgb } = PDFLib;
    const doc = await PDFDocument.create();
    const R = await doc.embedFont(StandardFonts.Helvetica), B = await doc.embedFont(StandardFonts.HelveticaBold), I = await doc.embedFont(StandardFonts.HelveticaOblique);
    const W = 595.28, H = 841.89, MG = 34, LARG = W - 2 * MG, BAS = 44;
    const M = m.M;
    const c = (h) => rgb(parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255);
    const sur = (s) => {
      const brut = String(s == null ? '' : s).replace(/→/g, '>');
      const t = net(o.net ? o.net(brut) : brut);
      try { R.widthOfTextAtSize(t, 10); return t; } catch (_) {
        return Array.from(t).map((ch) => { try { R.widthOfTextAtSize(ch, 10); return ch; } catch (e) { return ch.normalize('NFD').replace(/[^\x20-\x7e]/g, ''); } }).join('');
      }
    };
    let page = null, y = 0;
    // Un bouton par média ; il ouvre l'article quand son adresse est connue.
    // pdf-lib 1.4 n'a pas d'aide pour les liens : l'annotation est posée à la main.
    const { PDFName, PDFString } = PDFLib;
    const lien = (x, yy, w, h, url) => {
      let annots = page.node.Annots();
      if (!annots) { annots = doc.context.obj([]); page.node.set(PDFName.of('Annots'), annots); }
      annots.push(doc.context.register(doc.context.obj({ Type: 'Annot', Subtype: 'Link', Rect: [x, yy, x + w, yy + h], Border: [0, 0, 0], A: { Type: 'Action', S: 'URI', URI: PDFString.of(url.replace(/[^\x21-\x7e]+/g, encodeURIComponent).replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/\\/g, '%5C')) } })));
    };
    // Rangées de boutons : rend leur disposition ; dessinée ensuite à (x, yy).
    const boutons = (sources, w) => {
      const l = [];
      let x = 0, rang = 0;
      (sources || []).slice(0, 5).forEach((s) => {
        const url = urlWeb(s.url), txt = lignes(s.nom, 6.6, B, 110, 1)[0] + (url ? ' ›' : '');
        const lw = largeur(txt, 6.6, B) + 10;
        if (x && x + lw > w) { x = 0; rang++; }
        l.push({ x, rang, w: lw, txt, url });
        x += lw + 4;
      });
      return { l, h: l.length ? (rang + 1) * 13 : 0 };
    };
    const poser = (b, x, yy) => b.l.forEach((s) => {
      const bx = x + s.x, by = yy - 3 - s.rang * 13;
      page.drawRectangle({ x: bx, y: by, width: s.w, height: 11, color: c(s.url ? 'EAF1FB' : 'F1F2F4'), borderColor: c(s.url ? '1B5FA8' : 'D1D5DB'), borderWidth: 0.5 });
      ecrire(s.txt, bx + 5, by + 3, 6.6, B, s.url ? '1B5FA8' : GRIS);
      if (s.url) lien(bx, by, s.w, 11, s.url);
    });
    const rect = (x, yy, w, h, col) => page.drawRectangle({ x, y: yy, width: w, height: h, color: c(col) });
    const trait = (yy, x1, x2, col, ep) => page.drawLine({ start: { x: x1, y: yy }, end: { x: x2, y: yy }, thickness: ep || 0.4, color: c(col || FILET) });
    const ecrire = (s, x, yy, size, f, col) => page.drawText(sur(s), { x, y: yy, size, font: f || R, color: c(col || ENCRE) });
    const largeur = (s, size, f) => (f || R).widthOfTextAtSize(sur(s), size);
    const lignes = (s, size, f, w, max) => {
      const mots = sur(s).split(' ').filter(Boolean), l = [];
      let cur = '';
      mots.forEach((mot) => {
        const essai = cur ? cur + ' ' + mot : mot;
        if ((f || R).widthOfTextAtSize(essai, size) <= w || !cur) cur = essai; else { l.push(cur); cur = mot; }
      });
      if (cur) l.push(cur);
      if (max && l.length > max) { l.length = max; l[max - 1] = l[max - 1].replace(/[,;:.\s]*$/, '') + '…'; while ((f || R).widthOfTextAtSize(l[max - 1], size) > w) l[max - 1] = l[max - 1].slice(0, -2) + '…'; }
      return l;
    };
    const paragraphe = (l, x, yy, size, f, col, pas) => l.forEach((t, i) => ecrire(t, x, yy - i * pas, size, f, col));
    const nouvelle = (sansTete) => {
      page = doc.addPage([W, H]);
      if (sansTete) return;
      ecrire(m.emetteur.toUpperCase(), MG, H - 24, 8, B, BRONZE);
      const t = m.titre + '  ·  ' + m.date;
      ecrire(t, W - MG - largeur(t, 8), H - 24, 8, R, GRIS);
      trait(H - 30, MG, W - MG, OR, 1.2);
      y = H - 54;
    };
    const place = (h) => { if (y - h < BAS) { nouvelle(); return true; } return false; };

    // En-tête de la première page.
    nouvelle(true);
    rect(0, H - 6, W, 6, m.type === 'alertes' ? NIVEAU.rouge.col : NAVY);
    if (o.logo) {
      try {
        const img = o.logo.png ? await doc.embedPng(o.logo.octets) : await doc.embedJpg(o.logo.octets);
        const h = 36, w = Math.min(110, h * (img.width / img.height));
        page.drawImage(img, { x: W - MG - w, y: H - 60, width: w, height: h });
      } catch (_) { /* logo illisible : sans */ }
    }
    ecrire(m.emetteur.toUpperCase(), MG, H - 38, 9, B, BRONZE);
    ecrire(m.titre, MG, H - 68, 26, B, NAVY);
    ecrire([m.perimetre, m.date + (m.heure ? ' ' + m.heure : ''), m.periode].filter(Boolean).join('  ·  '), MG, H - 86, 9, R, GRIS);
    paragraphe(lignes(m.role, 9, I, LARG, 2), MG, H - 101, 9, I, NAVY, 11);
    if (m.mention) ecrire(m.mention.toUpperCase(), MG, H - 124, 7, B, '8B1A1A');
    trait(H - 132, MG, W - MG, OR, 1.5);
    y = H - 146;

    // Table : largeurs en pour cent, cellules sur plusieurs lignes.
    // Chiffres clés : quatre par rangée (valeur, nom, base de calcul).
    const grille = (b) => {
      const kw = (LARG - 3 * 7) / 4;
      for (let i = 0; i < b.rangs.length; i += 4) {
        const cases4 = b.rangs.slice(i, i + 4).map(([nom, val, base]) => ({ v: lignes(val.t, 11.5, B, kw - 12, 2), n: lignes(nom.t, 7.4, B, kw - 12, 2), b: lignes(base.t, 6.6, R, kw - 12, 3) }));
        const h = Math.max(...cases4.map((k) => k.v.length * 13 + k.n.length * 9 + k.b.length * 8)) + 8;
        place(h + 5);
        cases4.forEach((k, j) => {
          const x = MG + j * (kw + 7);
          rect(x, y - h + 11, kw, h, FOND);
          let yy = y - 1;
          paragraphe(k.v, x + 6, yy, 11.5, B, NAVY, 13); yy -= k.v.length * 13 - 2;
          paragraphe(k.n, x + 6, yy, 7.4, B, ENCRE, 9); yy -= k.n.length * 9;
          paragraphe(k.b, x + 6, yy, 6.6, R, GRIS, 8);
        });
        y -= h + 5;
      }
      y -= 4;
    };
    const table = (b) => {
      if (b.grille) return grille(b);
      const corps = b.petit ? 7.8 : 8.3, pas = b.petit ? 9.3 : 10;
      const tot = b.cols.reduce((s, x) => s + x[1], 0), ws = b.cols.map((x) => LARG * x[1] / tot);
      const tete = () => {
        rect(MG, y - 4, LARG, 14, FOND);
        let x = MG; b.cols.forEach((col, i) => { ecrire(col[0], x + 4, y, 7.5, B, GRIS); x += ws[i]; });
        y -= 17;
      };
      // L'en-tête reste avec sa première ligne.
      const haut = (r) => Math.max.apply(null, r.map((k, i) => lignes(k.t, corps, k.gras ? B : R, ws[i] - 8, 8).length)) * pas + 4;
      if (!b.sansTete) { place(Math.max(40, 17 + (b.rangs[0] ? haut(b.rangs[0]) : 0))); tete(); }
      b.rangs.forEach((r) => {
        const cel = r.map((k, i) => lignes(k.t, corps, k.gras ? B : R, ws[i] - 8, 8));
        const h = Math.max.apply(null, cel.map((l) => l.length)) * pas + 4;
        if (place(h) && !b.sansTete) tete();
        let x = MG;
        r.forEach((k, i) => {
          if (k.fond) rect(x + 1, y - h + 10, ws[i] - 3, h - 2, k.fond);
          paragraphe(cel[i], x + 4, y, corps, k.gras ? B : R, k.col, pas);
          x += ws[i];
        });
        y -= h;
        trait(y + 8.5, MG, W - MG);
      });
      y -= 8;
    };

    let colonnes = null; // fiches pays sur trois colonnes
    const finColonnes = () => { if (colonnes) { y = colonnes.bas; colonnes = null; y -= 4; } };
    for (let i = 0; i < m.blocs.length; i++) {
      const b = m.blocs[i];
      if (b.t !== 'pays') finColonnes();
      if (b.t === 'chiffres') {
        const kw = (LARG - (b.items.length - 1) * 8) / b.items.length;
        place(52);
        b.items.forEach((k, j) => {
          const x = MG + j * (kw + 8);
          rect(x, y - 36, kw, 44, FOND); rect(x, y + 5, kw, 3, k.col);
          ecrire(String(k.n), x + 9, y - 17, 19, B, k.col);
          ecrire(lignes(k.nom, 7.5, R, kw - 14, 1)[0] || '', x + 9, y - 30, 7.5, R, GRIS);
        });
        y -= 58;
      } else if (b.t === 'titre') {
        // Nouvelle page seulement s'il reste moins de la moitié : pas de page presque vide.
        if (b.saut && y < H * 0.45) nouvelle(); else place(90);
        rect(MG, y - 3, 4, 15, OR);
        ecrire(b.texte, MG + 11, y, 13, B, NAVY);
        trait(y - 9, MG, W - MG);
        y -= 23;
      } else if (b.t === 'sous') {
        place(70);
        rect(MG, y - 4, LARG, 15, FOND);
        ecrire(b.texte, MG + 7, y, 10, B, NAVY);
        if (b.droite) ecrire(b.droite, W - MG - 7 - largeur(b.droite, 8), y, 8, R, GRIS);
        y -= 18;
      } else if (b.t === 'texte') {
        const l = lignes(b.texte, 8.4, R, LARG, 24);
        place(l.length * 10.4 + 22);
        paragraphe(l, MG, y, 8.4, R, ENCRE, 10.4);
        y -= l.length * 10.4 + 4;
      } else if (b.t === 'vide') {
        const l = lignes(b.texte, 8.5, I, LARG, 12);
        place(l.length * 11 + 4);
        paragraphe(l, MG, y, 8.5, I, GRIS, 11);
        y -= l.length * 11 + 6;
      } else if (b.t === 'fait') {
        const vig = o.vignettes && o.vignettes.get(b.id);
        const wt = LARG - 108 - (vig ? 68 : 0);
        const lt = lignes(b.titre, 9.8, B, wt, 8), lr = b.texte ? lignes(b.texte, 8.2, R, wt, 20) : [];
        const li = b.lignes.map(([k, v]) => lignes(k + (m.lang === 'fr' ? ' : ' : ': ') + v, 7.8, I, wt, 12));
        const bt = boutons(b.sources, wt);
        const h = Math.max(lt.length * 12 + lr.length * 10 + li.reduce((s, x) => s + x.length * 9.6 + 2, 0) + bt.h + 6, 40);
        place(h);
        const haut = y;
        rect(MG, haut - h + 12, 3, h - 6, b.col);
        ecrire(lignes(b.pays, 9.5, B, 92, 1)[0] || '', MG + 10, haut, 9.5, B, NAVY);
        ecrire(lignes(b.lieu, 7.5, R, 92, 1)[0] || '', MG + 10, haut - 11, 7.5, R, GRIS);
        ecrire(b.niveau.toUpperCase(), MG + 10, haut - 23, 7, B, b.col);
        let k = haut;
        paragraphe(lt, MG + 108, k, 9.8, B, ENCRE, 12); k -= lt.length * 12;
        paragraphe(lr, MG + 108, k, 8.2, R, '374151', 10); k -= lr.length * 10 + 1;
        li.forEach((l) => { paragraphe(l, MG + 108, k, 7.8, I, NAVY, 9.6); k -= l.length * 9.6 + 2; });
        poser(bt, MG + 108, k);
        if (vig) { try { const img = await doc.embedJpg(vig.octets); page.drawImage(img, { x: W - MG - Math.min(60, 40 * vig.ratio), y: haut - 34, width: Math.min(60, 40 * vig.ratio), height: 40 }); } catch (_) { /* image refusée */ } }
        y -= h + 2;
      } else if (b.t === 'ligne') {
        // Deux faits côte à côte : même contenu, moitié moins de pages.
        const g = (LARG - 14) / 2, wt = g - 10;
        const paire = [b];
        if (m.blocs[i + 1] && m.blocs[i + 1].t === 'ligne') paire.push(m.blocs[++i]);
        const cel = paire.map((f) => {
          const lt = lignes(f.titre, 8.8, B, wt, 8), lr = f.texte ? lignes(f.texte, 7.7, R, wt, 20) : [], bt = boutons(f.sources, wt);
          return { f, lt, lr, bt, h: 10 + lt.length * 10.6 + lr.length * 9.3 + bt.h + 6 };
        });
        const h = Math.max(...cel.map((x) => x.h));
        place(h);
        cel.forEach(({ f, lt, lr, bt }, k) => {
          const x = MG + k * (g + 14);
          rect(x, y - 1, 4, 7, f.col);
          const niv = String(f.niveau || '').toUpperCase();
          ecrire(lignes([f.pays, f.lieu].filter(Boolean).join(' · '), 7.4, B, wt - largeur(niv, 6.4, B) - 8, 1)[0] || '', x + 9, y, 7.4, B, NAVY);
          ecrire(niv, x + g - largeur(niv, 6.4, B), y, 6.4, B, f.col);
          paragraphe(lt, x + 9, y - 11, 8.8, B, ENCRE, 10.6);
          paragraphe(lr, x + 9, y - 11 - lt.length * 10.6, 7.7, R, '4B5563', 9.3);
          poser(bt, x + 9, y - 11 - lt.length * 10.6 - lr.length * 9.3);
        });
        y -= h;
        trait(y + 7, MG, W - MG);
      } else if (b.t === 'table') {
        table(b);
      } else if (b.t === 'carte') {
        const pas = 30, cote = 27.5;
        place(8 * pas + 12);
        const y0 = y + 8;
        cases(b.niveauDe).forEach((k) => {
          const n = k.niveau && NIVEAU[k.niveau];
          const x = MG + k.x * pas, yy = y0 - (k.y + 1) * pas;
          rect(x, yy, cote, cote, n ? n.col : 'E5E7EB');
          ecrire(k.cy, x + (cote - largeur(k.cy, 8, B)) / 2, yy + 10, 8, B, n ? n.txt : '9CA3AF');
        });
        const xl = MG + 9 * pas + 30;
        let yl = y0 - 24;
        b.compte.forEach((k) => {
          rect(xl, yl - 7, 28, 21, k.col);
          ecrire(String(k.n), xl + (28 - largeur(String(k.n), 11, B)) / 2, yl, 11, B, k.txt);
          ecrire(k.nom, xl + 36, yl, 9.5, R);
          yl -= 27;
        });
        paragraphe(lignes(b.legende, 7.5, I, W - MG - xl, 3), xl, yl, 7.5, I, GRIS, 10);
        y = y0 - 8 * pas - 22;
      } else if (b.t === 'pays') {
        const g = (LARG - 2 * 10) / 3;
        const n = NIVEAU[b.niveau] || NIVEAU.vert;
        const el = [];
        el.push({ h: 22, d: (x, yy) => { rect(x, yy - 6, g, 17, n.col); ecrire(lignes(b.nom, 9.5, B, g - 62, 1)[0], x + 5, yy - 1, 9.5, B, n.txt); ecrire(b.droite, x + g - 5 - largeur(b.droite, 6.4, B), yy, 6.4, B, n.txt); } });
        b.sections.forEach((s) => {
          el.push({ h: 12, d: (x, yy) => ecrire(s.titre.toUpperCase(), x + 2, yy, 7, B, BRONZE) });
          s.lignes.forEach((a) => {
            const lt = lignes(a.t, 7.5, R, g - 14, 16), meta = a.meta ? lignes(a.meta, 6.2, R, g - 14, 1)[0] : '';
            const bt = boutons(a.sources, g - 14);
            el.push({ h: lt.length * 9 + (meta ? 8 : 0) + bt.h + 2, d: (x, yy) => { rect(x + 3, yy + 1, 3.5, 3.5, a.col || GRIS); paragraphe(lt, x + 10, yy, 7.5, R, ENCRE, 9); if (meta) ecrire(meta, x + 10, yy - lt.length * 9 + 1, 6.2, R, GRIS); poser(bt, x + 10, yy - lt.length * 9 - (meta ? 8 : 0)); } });
          });
          if (s.pied) { const l = lignes(s.pied, 7.2, I, g - 6, 10); el.push({ h: l.length * 9 + 4, d: (x, yy) => paragraphe(l, x + 2, yy, 7.2, I, GRIS, 9) }); }
        });
        const total = el.reduce((s, x) => s + x.h, 0) + 10;
        // Chaque fiche va dans la colonne la moins remplie : colonnes
        // équilibrées, pas de page presque vide avant les consignes.
        if (!colonnes) colonnes = { ys: [y, y, y], bas: y };
        let k = colonnes.ys.indexOf(Math.max(...colonnes.ys));
        if (colonnes.ys[k] - total < BAS) { nouvelle(); colonnes = { ys: [y, y, y], bas: y }; k = 0; }
        el.forEach((e) => { e.d(MG + k * (g + 10), colonnes.ys[k]); colonnes.ys[k] -= e.h; });
        colonnes.ys[k] -= 10;
        colonnes.bas = Math.min(colonnes.bas, colonnes.ys[k]);
      } else if (b.t === 'methode') {
        const l = [].concat(...b.lignes.map((t) => lignes(t, 7.2, R, LARG - 20)));
        place(l.length * 9 + 30);
        rect(MG, y - l.length * 9 - 11, LARG, l.length * 9 + 23, FOND);
        ecrire(b.titre.toUpperCase(), MG + 10, y, 7.2, B, BRONZE);
        paragraphe(l, MG + 10, y - 11, 7.2, R, '374151', 9);
        y -= l.length * 9 + 29;
      }
    }

    const pages = doc.getPages();
    pages.forEach((p, i) => {
      page = p;
      trait(30, MG, W - MG);
      ecrire(m.emetteur, MG, 18, 7.5, B, NAVY);
      if (m.mention) ecrire(m.mention.toUpperCase(), (W - largeur(m.mention.toUpperCase(), 7, B)) / 2, 18, 7, B, '8B1A1A');
      const t = M.page + ' ' + (i + 1) + ' / ' + pages.length;
      ecrire(t, W - MG - largeur(t, 7.5), 18, 7.5, R, GRIS);
    });
    return doc.save();
  }

  // ─── Word (docx) ────────────────────────────────────────────────────────
  // o : { logo: {data, ratio} }
  function word(D, m, o) {
    o = o || {};
    const L = 10200; // largeur utile en twips
    const T = (t, x) => new D.TextRun(Object.assign({ text: String(t == null ? '' : t), font: 'Arial' }, x || {}));
    const P = (e, x) => new D.Paragraph(Object.assign({ children: Array.isArray(e) ? e : [e], spacing: { after: 40 } }, x || {}));
    const AUCUN = { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' };
    const BLANC = { style: D.BorderStyle.SINGLE, size: 12, color: 'FFFFFF' };
    const FIN = { style: D.BorderStyle.SINGLE, size: 4, color: FILET };
    const sans = { top: AUCUN, bottom: AUCUN, left: AUCUN, right: AUCUN, insideHorizontal: AUCUN, insideVertical: AUCUN };
    const fond = (col) => (col ? { type: D.ShadingType.CLEAR, fill: col, color: 'auto' } : undefined);
    const cell = (enfants, w, col, bords) => new D.TableCell({ children: Array.isArray(enfants) ? enfants : [enfants], width: { size: Math.round(w), type: D.WidthType.DXA }, shading: fond(col), margins: { top: 50, bottom: 50, left: 90, right: 90 }, borders: bords || { top: AUCUN, bottom: AUCUN, left: AUCUN, right: AUCUN } });
    const table = (ws, rangs, opts) => new D.Table({ columnWidths: ws.map(Math.round), width: { size: Math.round(ws.reduce((a, b) => a + b, 0)), type: D.WidthType.DXA }, layout: D.TableLayoutType.FIXED, borders: sans, rows: rangs.map((r, i) => new D.TableRow({ cantSplit: true, tableHeader: !!(opts && opts.tete && i === 0), children: r })) });
    const corps = [];
    if (o.logo && D.ImageRun) {
      try { const w = Math.round(Math.min(44 * o.logo.ratio, 130)); corps.push(P(new D.ImageRun({ data: o.logo.data, transformation: { width: w, height: Math.round(w / o.logo.ratio) } }))); } catch (_) { /* logo illisible : sans */ }
    }
    corps.push(P(T(m.emetteur.toUpperCase(), { bold: true, size: 17, color: BRONZE }), { border: { top: { style: D.BorderStyle.SINGLE, size: 36, color: m.type === 'alertes' ? NIVEAU.rouge.col : NAVY, space: 8 } } }),
      P(T(m.titre, { bold: true, size: 48, color: NAVY })),
      P(T([m.perimetre, m.date + (m.heure ? ' ' + m.heure : ''), m.periode].filter(Boolean).join('  ·  '), { size: 17, color: GRIS })),
      P(T(m.role, { italics: true, size: 18, color: NAVY })));
    corps.push(P(T(m.mention.toUpperCase(), { bold: true, size: 14, color: '8B1A1A' }), { border: { bottom: { style: D.BorderStyle.SINGLE, size: 12, color: OR, space: 6 } }, spacing: { after: 160 } }));
    // Boutons des médias : un lien chacun quand l'article est connu.
    const liens = (sources, taille) => {
      const e = [];
      (sources || []).slice(0, 5).forEach((s) => {
        const url = urlWeb(s.url), style = { size: taille || 14, bold: true, color: url ? '1B5FA8' : GRIS, shading: fond(url ? 'EAF1FB' : 'F1F2F4') };
        e.push(url && D.ExternalHyperlink ? new D.ExternalHyperlink({ link: url, children: [T(' ' + s.nom + ' › ', style)] }) : T(' ' + s.nom + ' ', style), T('  ', { size: taille || 14 }));
      });
      return e;
    };
    // Fiches pays sur trois colonnes, incidents des régions sur deux.
    let paires = [], nCol = 3;
    const vider = () => {
      if (!paires.length) return;
      const w = L / nCol, rangs = [];
      for (let i = 0; i < paires.length; i += nCol) rangs.push(Array.from({ length: nCol }, (_, j) => cell(paires[i + j] || [P(T(''))], w)));
      corps.push(table(Array(nCol).fill(w), rangs));
      paires = [];
    };
    m.blocs.forEach((b) => {
      if (b.t !== 'pays' && b.t !== 'ligne') vider();
      if (b.t === 'chiffres') {
        const w = L / b.items.length;
        corps.push(table(b.items.map(() => w), [b.items.map((k) => cell([P(T(k.n, { bold: true, size: 40, color: k.col }), { spacing: { after: 0 } }), P(T(k.nom, { size: 15, color: GRIS }))], w, FOND, { top: { style: D.BorderStyle.SINGLE, size: 24, color: k.col }, left: BLANC, right: BLANC, bottom: AUCUN }))]));
      } else if (b.t === 'titre') {
        corps.push(new D.Paragraph({ keepNext: true, pageBreakBefore: !!b.saut, spacing: { before: 240, after: 120 }, border: { left: { style: D.BorderStyle.SINGLE, size: 24, color: OR, space: 8 } }, children: [T(b.texte, { bold: true, size: 26, color: NAVY })] }));
      } else if (b.t === 'sous') {
        corps.push(P([T(b.texte, { bold: true, size: 20, color: NAVY }), T(b.droite ? '   ' + b.droite : '', { size: 15, color: GRIS })], { keepNext: true, shading: fond(FOND), spacing: { before: 140, after: 80 } }));
      } else if (b.t === 'texte') {
        corps.push(P(T(b.texte, { size: 19 }), { spacing: { after: 100 } }));
      } else if (b.t === 'vide') {
        corps.push(P(T(b.texte, { italics: true, size: 16, color: GRIS })));
      } else if (b.t === 'ligne') {
        nCol = 2;
        const c = [P([T(String(b.niveau || '').toUpperCase() + '  ', { bold: true, size: 13, color: b.col }), T([b.pays, b.lieu].filter(Boolean).join(' · '), { bold: true, size: 14, color: NAVY })], { spacing: { after: 0 } }),
          P(T(b.titre, { bold: true, size: 16 }), { spacing: { after: 0 } })];
        if (b.texte) c.push(P(T(b.texte, { size: 14, color: '374151' }), { spacing: { after: 0 } }));
        if ((b.sources || []).length) c.push(P(liens(b.sources, 12)));
        paires.push(c);
      } else if (b.t === 'fait') {
        const grand = true;
        const g = [P(T(b.pays, { bold: true, size: grand ? 19 : 17, color: NAVY }), { spacing: { after: 0 } }), P(T(b.lieu || '', { size: 13, color: GRIS }), { spacing: { after: 0 } })];
        g.push(P(T(String(b.niveau || '').toUpperCase(), { bold: true, size: 13, color: b.col }), { spacing: { after: 0 } }));
        const d = [P(T(b.titre, { bold: true, size: grand ? 21 : 18 }))];
        if (b.texte) d.push(P(T(b.texte, { size: grand ? 18 : 16, color: '374151' })));
        (b.lignes || []).forEach(([k, v]) => d.push(P([T(k + (m.lang === 'fr' ? ' : ' : ': '), { bold: true, italics: true, size: 16, color: NAVY }), T(v, { italics: true, size: 16, color: NAVY })])));
        if ((b.sources || []).length) d.push(P(liens(b.sources)));
        corps.push(table([2100, L - 2100], [[cell(g, 2100, null, { top: AUCUN, right: AUCUN, bottom: grand ? AUCUN : FIN, left: { style: D.BorderStyle.SINGLE, size: 24, color: b.col } }), cell(d, L - 2100, null, { top: AUCUN, right: AUCUN, left: AUCUN, bottom: grand ? AUCUN : FIN })]]));
        if (grand) corps.push(P(T(''), { spacing: { after: 40 } }));
      } else if (b.t === 'table' && b.grille) {
        const w = L / 4, rangs = [];
        for (let i = 0; i < b.rangs.length; i += 4) rangs.push([0, 1, 2, 3].map((j) => {
          const r = b.rangs[i + j];
          return cell(r ? [P(T(r[1].t, { bold: true, size: 22, color: NAVY }), { spacing: { after: 0 } }), P(T(r[0].t, { bold: true, size: 14 }), { spacing: { after: 0 } }), P(T(r[2].t, { size: 12, color: GRIS }), { spacing: { after: 0 } })] : [P(T(''))], w, r ? FOND : null, { top: BLANC, bottom: BLANC, left: BLANC, right: BLANC });
        }));
        corps.push(table(Array(4).fill(w), rangs));
      } else if (b.t === 'table') {
        const tot = b.cols.reduce((s, x) => s + x[1], 0), ws = b.cols.map((x) => L * x[1] / tot);
        const bas = { top: AUCUN, left: AUCUN, right: AUCUN, bottom: FIN };
        const rangs = b.rangs.map((r) => r.map((k, i) => cell(P(T(k.t, { bold: !!k.gras, size: b.petit ? 14 : 15, color: k.col || ENCRE }), { spacing: { after: 0 } }), ws[i], k.fond, bas)));
        if (!b.sansTete) rangs.unshift(b.cols.map((col, i) => cell(P(T(col[0], { bold: true, size: 15, color: GRIS }), { spacing: { after: 0 } }), ws[i], FOND, bas)));
        corps.push(table(ws, rangs, { tete: !b.sansTete }));
      } else if (b.t === 'carte') {
        const cw = 540;
        corps.push(table(Array(9).fill(cw), GRILLE.map((r) => r.map((cy) => {
          if (cy === '..') return cell(P(T('')), cw);
          const n = b.niveauDe[cy] && NIVEAU[b.niveauDe[cy]];
          return cell(P(T(cy, { bold: true, size: 16, color: n ? n.txt : '9CA3AF' }), { alignment: D.AlignmentType.CENTER, spacing: { before: 50, after: 50 } }), cw, n ? n.col : 'E5E7EB', { top: BLANC, bottom: BLANC, left: BLANC, right: BLANC });
        }))));
        corps.push(P([].concat(...b.compte.map((k) => [T(' ' + k.n + ' ', { bold: true, size: 17, color: k.txt, shading: fond(k.col) }), T(' ' + k.nom + '    ', { size: 17 })])), { spacing: { before: 100 } }), P(T(b.legende, { italics: true, size: 14, color: GRIS })));
      } else if (b.t === 'pays') {
        nCol = 3;
        const n = NIVEAU[b.niveau] || NIVEAU.vert;
        const c = [P([T(b.nom + '   ', { bold: true, size: 21, color: n.txt }), T(b.droite, { bold: true, size: 15, color: n.txt })], { shading: fond(n.col), keepNext: true })];
        b.sections.forEach((s) => {
          c.push(P(T(s.titre.toUpperCase(), { bold: true, size: 13, color: BRONZE }), { keepNext: true }));
          s.lignes.forEach((a) => { c.push(P([T('▪ ', { size: 14, color: a.col || GRIS }), T(a.t, { size: 14 }), T(a.meta ? '  ' + a.meta : '', { size: 11, color: GRIS })], { spacing: { after: 10 } })); if ((a.sources || []).length) c.push(P(liens(a.sources, 11))); });
          if (s.pied) c.push(P(T(s.pied, { italics: true, size: 13, color: GRIS })));
        });
        paires.push(c);
      } else if (b.t === 'methode') {
        corps.push(P(T('')), table([L], [[cell([P(T(b.titre.toUpperCase(), { bold: true, size: 14, color: BRONZE }))].concat(b.lignes.map((t) => P(T(t, { size: 15, color: '374151' })))), L, FOND)]]));
      }
    });
    vider();
    return new D.Document({
      sections: [{
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 850, bottom: 850, left: 850, right: 850 } } },
        footers: D.Footer ? { default: new D.Footer({ children: [P([T(m.emetteur + '  ·  ' + m.titre + '  ·  ' + m.date, { size: 14, color: GRIS }), T(m.mention ? '  ·  ' + m.mention.toUpperCase() : '', { bold: true, size: 14, color: '8B1A1A' })])] }) } : undefined,
        children: corps,
      }],
    });
  }

  // ─── Aperçu à l'écran (HTML) ────────────────────────────────────────────
  // o : { barre: html de la barre d'outils, logo: html }
  function html(m, o) {
    o = o || {};
    const e = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const boutonsHtml = (sources) => {
      const l = (sources || []).slice(0, 5).map((s) => { const url = urlWeb(s.url); return url ? '<a class="src" href="' + e(url) + '" target="_blank" rel="noopener noreferrer">' + e(s.nom) + ' ›</a>' : '<span class="src">' + e(s.nom) + '</span>'; });
      return l.length ? '<p class="srcs">' + l.join('') + '</p>' : '';
    };
    let h = '<header style="border-top-color:#' + (m.type === 'alertes' ? NIVEAU.rouge.col : NAVY) + '">' + (o.logo || '') + '<p class="sur">' + e(m.emetteur) + '</p><h1>' + e(m.titre) + '</h1><p class="d">' + e([m.perimetre, m.date + (m.heure ? ' ' + m.heure : ''), m.periode].filter(Boolean).join('  ·  ')) + '</p><p class="role">' + e(m.role) + '</p>' + (m.mention ? '<p class="mention">' + e(m.mention) + '</p>' : '') + '</header>';
    let fiches = '', lignes2 = '';
    const vider = () => { if (fiches) { h += '<div class="fiches">' + fiches + '</div>'; fiches = ''; } };
    const viderLignes = () => { if (lignes2) { h += '<div class="lignes">' + lignes2 + '</div>'; lignes2 = ''; } };
    m.blocs.forEach((b) => {
      if (b.t !== 'pays') vider();
      if (b.t !== 'ligne') viderLignes();
      if (b.t === 'chiffres') h += '<div class="kpis">' + b.items.map((k) => '<div style="border-top-color:#' + k.col + '"><b style="color:#' + k.col + '">' + e(k.n) + '</b><span>' + e(k.nom) + '</span></div>').join('') + '</div>';
      else if (b.t === 'titre') h += '<h2>' + e(b.texte) + '</h2>';
      else if (b.t === 'sous') h += '<h3>' + e(b.texte) + (b.droite ? '<small>' + e(b.droite) + '</small>' : '') + '</h3>';
      else if (b.t === 'texte') h += '<p class="texte">' + e(b.texte) + '</p>';
      else if (b.t === 'vide') h += '<p class="vide">' + e(b.texte) + '</p>';
      else if (b.t === 'fait' || b.t === 'ligne') {
        const grand = b.t === 'fait';
        const art = '<article class="' + b.t + '" style="border-left-color:#' + b.col + '"><div class="qui"><b>' + e(b.pays) + '</b><small>' + e(b.lieu || '') + '</small><em style="color:#' + b.col + '">' + e(b.niveau || '') + '</em></div><div><strong>' + e(b.titre) + '</strong>' + (b.texte ? '<p>' + e(b.texte) + '</p>' : '')
          + (b.lignes || []).map(([k, v]) => '<p class="imp"><b>' + e(k) + (m.lang === 'fr' ? ' : ' : ': ') + '</b>' + e(v) + '</p>').join('') + boutonsHtml(b.sources) + '</div></article>';
        if (b.t === 'ligne') lignes2 += art; else h += art;
      } else if (b.t === 'table' && b.grille) {
        h += '<div class="grille4">' + b.rangs.map((r) => '<div><b>' + e(r[1].t) + '</b><em>' + e(r[0].t) + '</em><small>' + e(r[2].t) + '</small></div>').join('') + '</div>';
      } else if (b.t === 'table') {
        h += '<div class="deborde"><table>' + (b.sansTete ? '' : '<tr>' + b.cols.map((c) => '<th>' + e(c[0]) + '</th>').join('') + '</tr>')
          + b.rangs.map((r) => '<tr>' + r.map((k) => '<td style="' + (k.fond ? 'background:#' + k.fond + ';' : '') + (k.col ? 'color:#' + k.col + ';' : '') + (k.gras ? 'font-weight:700' : '') + '">' + e(k.t) + '</td>').join('') + '</tr>').join('') + '</table></div>';
      } else if (b.t === 'carte') {
        h += '<div class="carte"><div class="grille">' + GRILLE.map((r) => r.map((cy) => { if (cy === '..') return '<i></i>'; const k = b.niveauDe[cy]; return '<i style="background:#' + (k ? NIVEAU[k].col : 'E5E7EB') + ';color:#' + (k ? NIVEAU[k].txt : '9CA3AF') + '">' + cy + '</i>'; }).join('')).join('') + '</div><div class="leg">' + b.compte.map((k) => '<p><span style="background:#' + k.col + ';color:#' + k.txt + '">' + k.n + '</span> ' + e(k.nom) + '</p>').join('') + '<p class="vide">' + e(b.legende) + '</p></div></div>';
      } else if (b.t === 'pays') {
        const n = NIVEAU[b.niveau] || NIVEAU.vert;
        fiches += '<section><h4 style="background:#' + n.col + ';color:#' + n.txt + '">' + e(b.nom) + '<small>' + e(b.droite) + '</small></h4>'
          + b.sections.map((s) => '<h5>' + e(s.titre) + '</h5>' + s.lignes.map((a) => '<p class="pt"><i style="background:#' + (a.col || GRIS) + '"></i>' + e(a.t) + (a.meta ? '<small>' + e(a.meta) + '</small>' : '') + '</p>' + boutonsHtml(a.sources)).join('') + (s.pied ? '<p class="vide">' + e(s.pied) + '</p>' : '')).join('') + '</section>';
      } else if (b.t === 'methode') h += '<div class="methode"><h5>' + e(b.titre) + '</h5>' + b.lignes.map((t) => '<p>' + e(t) + '</p>').join('') + '</div>';
    });
    vider(); viderLignes();
    const css = '.grille4{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.grille4 div{background:#F4F6F9;padding:6px 8px}.grille4 b{display:block;font-size:15px;color:#0D1B2A}.grille4 em{display:block;font-style:normal;font-weight:700;font-size:11px}.grille4 small{color:#6B7280;font-size:10px}'
      + '.lignes{display:grid;grid-template-columns:1fr 1fr;gap:0 16px}.lignes article.ligne{grid-template-columns:1fr;gap:2px}@media(max-width:640px){.lignes,.grille4{grid-template-columns:1fr}}@media print{.lignes{grid-template-columns:1fr 1fr!important}.grille4{grid-template-columns:repeat(4,1fr)!important}}'
      + '@page{size:A4;margin:10mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}html,body{margin:0;background:#E7EBEF;font-family:Arial,"Liberation Sans",Helvetica,sans-serif;color:#0B1621}'
      + '.feuille{max-width:820px;margin:16px auto;background:#fff;padding:28px;box-shadow:0 2px 14px rgba(0,0,0,.12)}@media(max-width:640px){.feuille{margin:0;padding:14px}}@media print{html,body{background:#fff}.feuille{box-shadow:none;max-width:none;margin:0;padding:0}.sentinel-toolbar{display:none!important}}'
      + 'header{border-top:5px solid;border-bottom:2px solid #E6BA6E;padding:12px 0}header p{margin:4px 0}header h1{color:#0D1B2A;font-size:28px;margin:6px 0}.sur{color:#9D732E;font-weight:700;text-transform:uppercase;font-size:11px}.d{font-size:11.5px;color:#6B7280}.role{font-size:12.5px;font-style:italic;color:#0D1B2A}.mention{color:#8B1A1A;font-weight:700;text-transform:uppercase;font-size:10px}'
      + '.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:12px 0}.kpis div{background:#F4F6F9;border-top:3px solid;padding:8px 10px}.kpis b{display:block;font-size:24px}.kpis span{font-size:10.5px;color:#6B7280}'
      + 'h2{color:#0D1B2A;font-size:17px;border-left:4px solid #E6BA6E;border-bottom:1px solid #D9DFE7;padding:2px 0 8px 10px;margin:24px 0 12px;break-after:avoid}h3{background:#F4F6F9;color:#0D1B2A;font-size:13.5px;padding:5px 10px;margin:14px 0 8px;display:flex;justify-content:space-between;break-after:avoid}h3 small{color:#6B7280;font-weight:400}'
      + 'article{display:grid;grid-template-columns:128px 1fr;gap:12px;border-left:4px solid;padding:2px 0 2px 10px;margin:0 0 12px;break-inside:avoid}article.ligne{border-bottom:1px solid #D9DFE7;padding-bottom:7px;margin-bottom:7px}article p{margin:3px 0;font-size:12.5px;color:#374151}article strong{font-size:14px}article.ligne strong{font-size:13px}.qui b{display:block;font-size:13px}.qui small{display:block;color:#6B7280;font-size:10.5px}.qui em{font-style:normal;font-weight:700;font-size:10px;text-transform:uppercase}article .imp{font-style:italic;color:#0D1B2A}article .src{font-size:10px;color:#6B7280}.srcs{display:flex;flex-wrap:wrap;gap:5px;margin:4px 0 0}a.src{color:#1B5FA8;background:#EAF1FB;border:1px solid #1B5FA8;border-radius:4px;padding:2px 7px;text-decoration:none;font-weight:700}span.src{background:#F1F2F4;border-radius:4px;padding:2px 7px}@media(max-width:520px){article{grid-template-columns:1fr;gap:2px}}'
      + '.texte{font-size:12.5px;margin:4px 0 8px}.vide{color:#6B7280;font-size:11.5px;font-style:italic;margin:4px 0 8px}.deborde{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:11.5px}th{background:#F4F6F9;color:#6B7280;text-align:left;font-size:10.5px;padding:5px 6px}td{border-bottom:1px solid #D9DFE7;padding:5px 6px;vertical-align:top}'
      + '.carte{display:flex;gap:20px;flex-wrap:wrap}.grille{display:grid;grid-template-columns:repeat(9,34px);gap:3px}.grille i{display:flex;align-items:center;justify-content:center;height:34px;font-size:10.5px;font-weight:700;font-style:normal}@media(max-width:420px){.grille{grid-template-columns:repeat(9,1fr);width:100%}}.leg p{margin:6px 0;font-size:12px}.leg span{display:inline-block;min-width:30px;text-align:center;font-weight:700;padding:2px 4px}'
      + '.fiches{columns:3;column-gap:14px;font-size:11px}@media(max-width:640px){.fiches{columns:1}}section{margin:0 0 14px;break-inside:avoid}h4{margin:0;padding:7px 10px;font-size:13.5px;display:flex;justify-content:space-between;align-items:center}h4 small{font-size:10px}h5{font-size:10px;text-transform:uppercase;color:#9D732E;margin:8px 0 4px}.pt{position:relative;padding-left:12px;font-size:12px;margin:0 0 5px}.pt i{position:absolute;left:0;top:5px;width:5px;height:5px}.pt small{display:block;color:#6B7280;font-size:10px}.methode{background:#F4F6F9;padding:6px 12px;margin-top:18px}.methode p{font-size:11px;color:#374151;margin:4px 0}';
    return '<!DOCTYPE html><html lang="' + m.lang + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + e(m.titre + ' — ' + m.date) + '</title><style>' + css + '</style></head><body>' + (o.barre || '') + '<div class="feuille">' + h + '</div></body></html>';
  }

  const api = { ORDRE, NIVEAU, GRILLE, MOTS, construire, pertinent, rendezVous, pdf, word, html, couper };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.SentiqBriefing = api;
})(typeof window !== 'undefined' ? window : globalThis);

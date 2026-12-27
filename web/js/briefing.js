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
      retenir: 'À retenir', regions: 'Les autres incidents, région par région', surveiller7: 'À surveiller dans les 7 prochains jours',
      role: { synthese: 'Ce qui s\'est passé et ce qui arrive. Les niveaux et les consignes par pays sont dans les Alertes pays.', alertes: 'Où est le risque, pourquoi et quoi faire. L\'actualité du jour est dans le Bulletin quotidien.' },
      incidents: 'Incidents retenus', crit: 'Critiques', eleves: 'Élevés', concernes: 'Pays concernés',
      carte: 'Niveau d\'alerte des 54 pays', mouvements: 'Ce qui a changé sur 7 jours', stable: 'Aucun pays n\'a changé de niveau.', sansArchive: 'Historique indisponible : évolution non mesurée.',
      classement: 'Pays en orange ou plus', colPays: 'Pays', colNiveau: 'Niveau', colScore: 'Score', colEvol: '7 jours', colFaits: 'Faits 36 h', colVerif: 'Dernier incident vérifié',
      fiches: 'Fiches pays : rouge et marron', pourquoi: 'Pourquoi ce niveau', derniers: 'Faits des dernières 36 h', aucunFait: 'Aucun incident publié sur la période : le niveau repose sur les éléments ci-dessus.',
      verifies: (n) => n + ' incident' + (n > 1 ? 's' : '') + ' vérifié' + (n > 1 ? 's' : ''), aucunVerif: 'Aucun incident vérifié daté.',
      consignes: 'Consignes par niveau', cExp: 'Expatriés', cLoc: 'Personnel local', cIns: 'Sites', cVeh: 'Véhicules',
      implique: 'Ce que ça implique', suivre: 'À suivre', source: 'Source', sources: (n) => n + ' sources', autres: (n) => n + ' autre' + (n > 1 ? 's' : '') + ' incident' + (n > 1 ? 's' : '') + ' de la région dans le Flux de l\'appli.',
      methode: 'Méthode et limites', rien: 'Aucun incident marquant sur ce périmètre.', rienAg: 'Aucun rendez-vous sensible annoncé sur les 7 prochains jours.', page: 'Page', egal: '=',
      noteBulletin: 'Sont retenus les faits critiques ou élevés qui touchent la sûreté (attaques, enlèvements, violences, manifestations, criminalité, accidents graves). Sport, culture, société et déclarations sans incident sont écartés. L\'agenda complet est dans le module Agenda. Implications : repères automatiques, à valider avant diffusion.',
      noteAlertes: 'Niveau d\'un pays : incidents vérifiés et facteurs aggravants, sur 100. Les consignes sont des repères généraux par niveau, à adapter à vos sites. Une absence de fait n\'est pas une absence de risque.',
      legende: 'Carte schématique : une case par pays.',
    },
    en: {
      retenir: 'Key points', regions: 'Other incidents, region by region', surveiller7: 'To watch over the next 7 days',
      role: { synthese: 'What happened and what is coming. Country levels and guidance are in Country alerts.', alertes: 'Where the risk is, why, and what to do. The day\'s news is in the Daily bulletin.' },
      incidents: 'Incidents retained', crit: 'Critical', eleves: 'High', concernes: 'Countries affected',
      carte: 'Alert level of the 54 countries', mouvements: 'What changed over 7 days', stable: 'No country changed level.', sansArchive: 'History unavailable: change not measured.',
      classement: 'Countries orange or above', colPays: 'Country', colNiveau: 'Level', colScore: 'Score', colEvol: '7 days', colFaits: 'Items 36 h', colVerif: 'Latest verified incident',
      fiches: 'Country sheets: red and brown', pourquoi: 'Why this level', derniers: 'Items from the last 36 h', aucunFait: 'No incident published over the period: the level rests on the elements above.',
      verifies: (n) => n + ' verified incident' + (n > 1 ? 's' : ''), aucunVerif: 'No dated verified incident.',
      consignes: 'Guidance by level', cExp: 'Expatriates', cLoc: 'Local staff', cIns: 'Sites', cVeh: 'Vehicles',
      implique: 'What it means', suivre: 'To watch', source: 'Source', sources: (n) => n + ' sources', autres: (n) => n + ' other incident' + (n > 1 ? 's' : '') + ' in this region in the app feed.',
      methode: 'Method and limits', rien: 'No significant incident on this scope.', rienAg: 'No sensitive event announced for the next 7 days.', page: 'Page', egal: '=',
      noteBulletin: 'Retained: critical or high items with a security impact (attacks, kidnappings, violence, protests, crime, serious accidents). Sport, culture, social topics and statements without an incident are left out. The full agenda is in the Agenda module. Implications: automatic markers, to be validated before release.',
      noteAlertes: 'Country level: verified incidents and aggravating factors, out of 100. Guidance is generic per level, to be adapted to your sites. No item does not mean no risk.',
      legende: 'Schematic map: one square per country.',
    },
  };

  const net = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  const couper = (s, n) => { s = net(s); if (s.length <= n) return s; const c = s.slice(0, n - 1); return (c.lastIndexOf(' ') > n * 0.6 ? c.slice(0, c.lastIndexOf(' ')) : c).replace(/[,;:.\s]+$/, '') + '…'; };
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
    const vus = [];
    return liste.filter((f) => { const s = signature(f); if (vus.some((v) => memeFait(v, s))) return false; vus.push(s); return true; });
  }
  // Signature et ligne de date d'agence en tête d'un résumé : sans intérêt ici.
  const sansSignature = (t) => net(t).replace(/^(Par|By) [^,]{3,40},\s*/, '').replace(/^[^–—]{0,60}\((AIM|AFP|APS|ACP|MAP|AIP|ANP)\)\s*[–—-]\s*/i, '').replace(/^./, (c) => c.toUpperCase());
  const virgule = (n, lang) => (n == null ? '' : String(n).replace('.', lang === 'fr' ? ',' : '.'));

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
    const pays = (d.pays || []).slice().sort((a, b) => rangPays(a.niveau) - rangPays(b.niveau) || (b.score || 0) - (a.score || 0) || net(a.nom).localeCompare(net(b.nom), lang));
    const blocs = [];
    const limites = [type === 'alertes' ? M.noteAlertes : M.noteBulletin].concat((type === 'alertes' && d.limites) || []).map(net).filter(Boolean);
    const F = (k) => FAIT[k] || FAIT.ok;
    const parCy = {};
    faits.forEach((f) => { if (f.cy) (parCy[f.cy] = parCy[f.cy] || []).push(f); });

    if (type === 'synthese') {
      blocs.push({ t: 'chiffres', items: [
        [faits.length, M.incidents, NAVY], [faits.filter((f) => f.niveau === 'crit').length, M.crit, FAIT.crit.col],
        [faits.filter((f) => f.niveau === 'high').length, M.eleves, FAIT.high.col], [Object.keys(parCy).length, M.concernes, '1B5FA8'],
      ].map((k) => ({ n: k[0], nom: k[1], col: k[2] })) });
      const vus = {};
      const retenir = faits.filter((f) => { const k = f.cy || f.pays; if (vus[k]) return false; vus[k] = 1; return true; }).slice(0, 6);
      blocs.push({ t: 'titre', texte: M.retenir });
      if (!retenir.length) blocs.push({ t: 'vide', texte: M.rien });
      // La même consigne ne se répète pas d'un fait à l'autre.
      const dites = new Set();
      retenir.forEach((f) => blocs.push({ t: 'fait', id: f.id, pays: f.pays, lieu: [f.ville, f.date].filter(Boolean).join(' · '), col: F(f.niveau).col, niveau: F(f.niveau)[lang], titre: f.titre,
        texte: couper(sansSignature(f.resume), 420), lignes: f.implique && !dites.has(f.implique) && dites.add(f.implique) ? [[M.implique, f.implique]] : [], meta: f.media ? M.source + (lang === 'fr' ? ' : ' : ': ') + f.media : '' }));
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
        montres.forEach((f) => blocs.push({ t: 'ligne', col: F(f.niveau).col, pays: f.pays, lieu: [f.ville, f.date].filter(Boolean).join(' · '), titre: f.titre, texte: couper(sansSignature(f.resume), 200), meta: f.media || '' }));
        if (r.faits.length > montres.length) blocs.push({ t: 'vide', texte: M.autres(r.faits.length - montres.length) });
      });
      const limite = (d.maintenant || Date.now()) + 7 * 86400000;
      const evts = (d.agenda || []).filter((e) => (e.ts || 0) <= limite && rendezVous(e)).sort((a, b) => (a.ts || 0) - (b.ts || 0)).slice(0, 20);
      blocs.push({ t: 'titre', texte: M.surveiller7 });
      if (!evts.length) blocs.push({ t: 'vide', texte: M.rienAg });
      else blocs.push({ t: 'table', cols: [['Date', 12], [M.colPays, 18], [lang === 'en' ? 'Event' : 'Rendez-vous', 70]], sansTete: true,
        rangs: evts.map((e) => [{ t: e.jour, gras: true, col: BRONZE }, { t: e.pays, gras: true }, { t: e.titre }]) });
    } else {
      const n = (k) => pays.filter((p) => p.niveau === k).length;
      blocs.push({ t: 'chiffres', items: [[n('rouge'), NIVEAU.rouge[lang], NIVEAU.rouge.col], [n('marron'), NIVEAU.marron[lang], NIVEAU.marron.col], [n('orange'), NIVEAU.orange[lang], 'C2620A'], [n('jaune') + n('vert'), lang === 'en' ? 'Yellow / green' : 'Jaune / vert', NIVEAU.vert.col]].map((k) => ({ n: k[0], nom: k[1], col: k[2] })) });
      const niveauDe = {};
      pays.forEach((p) => { niveauDe[p.cy] = p.niveau; });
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
      blocs.push({ t: 'table', cols: [[M.colPays, 30], [M.colNiveau, 14], [M.colScore, 10], [M.colEvol, 10], [M.colFaits, 12], [M.colVerif, 24]],
        rangs: graves.map((p) => [{ t: p.nom, gras: true }, { t: NIVEAU[p.niveau][lang], fond: NIVEAU[p.niveau].col, col: NIVEAU[p.niveau].txt, gras: true }, { t: virgule(p.score, lang) }, evol(p), { t: String((parCy[p.cy] || []).length || '–') }, { t: p.dernierVerifie || '–' }]) });
      const fiches = pays.filter((p) => ['rouge', 'marron'].indexOf(p.niveau) >= 0);
      if (fiches.length) blocs.push({ t: 'titre', texte: M.fiches, saut: true });
      fiches.forEach((p) => {
        const pourquoi = (p.facteurs || []).slice(0, 3).map((x) => ({ t: x }));
        pourquoi.push({ t: p.nbVerifies ? M.verifies(p.nbVerifies) + (lang === 'en' ? ', latest:' : ', dont :') : M.aucunVerif });
        (p.exemples || []).slice(0, 2).forEach((x) => pourquoi.push({ t: x.titre, meta: x.date }));
        const derniers = (parCy[p.cy] || []).slice(0, 3).map((f) => ({ t: f.titre, meta: [f.ville, f.date, F(f.niveau)[lang]].filter(Boolean).join(' · '), col: F(f.niveau).col }));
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
    blocs.push({ t: 'methode', titre: M.methode, lignes: limites });
    return { lang, type, M, titre: net(d.titre), role: M.role[type], perimetre: net(d.perimetre), periode: net(d.periode), date: net(d.date), heure: net(d.heure), emetteur: net(d.emetteur), mention: net(d.mention), blocs };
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
    const table = (b) => {
      const tot = b.cols.reduce((s, x) => s + x[1], 0), ws = b.cols.map((x) => LARG * x[1] / tot);
      const tete = () => {
        rect(MG, y - 4, LARG, 14, FOND);
        let x = MG; b.cols.forEach((col, i) => { ecrire(col[0], x + 4, y, 7.5, B, GRIS); x += ws[i]; });
        y -= 17;
      };
      if (!b.sansTete) { place(40); tete(); }
      b.rangs.forEach((r) => {
        const cel = r.map((k, i) => lignes(k.t, 8.5, k.gras ? B : R, ws[i] - 8, 8));
        const h = Math.max.apply(null, cel.map((l) => l.length)) * 10.5 + 5;
        if (place(h) && !b.sansTete) tete();
        let x = MG;
        r.forEach((k, i) => {
          if (k.fond) rect(x + 1, y - h + 10, ws[i] - 3, h - 2, k.fond);
          paragraphe(cel[i], x + 4, y, 8.5, k.gras ? B : R, k.col, 10.5);
          x += ws[i];
        });
        y -= h;
        trait(y + 8.5, MG, W - MG);
      });
      y -= 8;
    };

    let colonnes = null; // fiches pays sur deux colonnes
    const finColonnes = () => { if (colonnes) { y = colonnes.col === 0 ? Math.min(colonnes.y, colonnes.bas) : colonnes.bas; colonnes = null; y -= 4; } };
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
        if (b.saut && y < H - 80) nouvelle(); else place(90);
        rect(MG, y - 3, 4, 15, OR);
        ecrire(b.texte, MG + 11, y, 13, B, NAVY);
        trait(y - 9, MG, W - MG);
        y -= 27;
      } else if (b.t === 'sous') {
        place(70);
        rect(MG, y - 4, LARG, 15, FOND);
        ecrire(b.texte, MG + 7, y, 10, B, NAVY);
        if (b.droite) ecrire(b.droite, W - MG - 7 - largeur(b.droite, 8), y, 8, R, GRIS);
        y -= 21;
      } else if (b.t === 'vide') {
        const l = lignes(b.texte, 8.5, I, LARG, 3);
        place(l.length * 11 + 4);
        paragraphe(l, MG, y, 8.5, I, GRIS, 11);
        y -= l.length * 11 + 6;
      } else if (b.t === 'fait') {
        const vig = o.vignettes && o.vignettes.get(b.id);
        const wt = LARG - 108 - (vig ? 68 : 0);
        const lt = lignes(b.titre, 10.5, B, wt, 3), lr = b.texte ? lignes(b.texte, 8.8, R, wt, 6) : [];
        const li = b.lignes.map(([k, v]) => lignes(k + (m.lang === 'fr' ? ' : ' : ': ') + v, 8.3, I, wt, 4));
        const h = Math.max(lt.length * 13 + lr.length * 11 + li.reduce((s, x) => s + x.length * 10.5 + 3, 0) + (b.meta ? 11 : 0) + 8, 44);
        place(h);
        const haut = y;
        rect(MG, haut - h + 12, 3, h - 6, b.col);
        ecrire(lignes(b.pays, 9.5, B, 92, 1)[0] || '', MG + 10, haut, 9.5, B, NAVY);
        ecrire(lignes(b.lieu, 7.5, R, 92, 1)[0] || '', MG + 10, haut - 11, 7.5, R, GRIS);
        ecrire(b.niveau.toUpperCase(), MG + 10, haut - 23, 7, B, b.col);
        let k = haut;
        paragraphe(lt, MG + 108, k, 10.5, B, ENCRE, 13); k -= lt.length * 13;
        paragraphe(lr, MG + 108, k, 8.8, R, '374151', 11); k -= lr.length * 11 + 2;
        li.forEach((l) => { paragraphe(l, MG + 108, k, 8.3, I, NAVY, 10.5); k -= l.length * 10.5 + 3; });
        if (b.meta) ecrire(b.meta, MG + 108, k, 7, R, GRIS);
        if (vig) { try { const img = await doc.embedJpg(vig.octets); page.drawImage(img, { x: W - MG - Math.min(60, 40 * vig.ratio), y: haut - 34, width: Math.min(60, 40 * vig.ratio), height: 40 }); } catch (_) { /* image refusée */ } }
        y -= h + 4;
      } else if (b.t === 'ligne') {
        const wt = LARG - 108;
        const lt = lignes(b.titre, 9.2, B, wt, 2), lr = b.texte ? lignes(b.texte, 8.3, R, wt, 3) : [];
        const h = lt.length * 11.5 + lr.length * 10.3 + 9;
        place(h);
        rect(MG, y - 1, 5, 8, b.col);
        ecrire(lignes(b.pays, 8.8, B, 92, 1)[0] || '', MG + 10, y, 8.8, B, NAVY);
        ecrire(lignes([b.lieu, b.meta].filter(Boolean).join(' · '), 7, R, 92, 2)[0] || '', MG + 10, y - 10, 7, R, GRIS);
        paragraphe(lt, MG + 108, y, 9.2, B, ENCRE, 11.5);
        paragraphe(lr, MG + 108, y - lt.length * 11.5, 8.3, R, '4B5563', 10.3);
        y -= h;
        trait(y + 8, MG + 108, W - MG);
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
        const g = (LARG - 16) / 2;
        const n = NIVEAU[b.niveau] || NIVEAU.vert;
        const el = [];
        el.push({ h: 24, d: (x, yy) => { rect(x, yy - 7, g, 19, n.col); ecrire(lignes(b.nom, 11, B, g - 90, 1)[0], x + 7, yy - 1, 11, B, n.txt); ecrire(b.droite, x + g - 7 - largeur(b.droite, 8, B), yy, 8, B, n.txt); } });
        b.sections.forEach((s) => {
          el.push({ h: 12, d: (x, yy) => ecrire(s.titre.toUpperCase(), x + 2, yy, 7, B, BRONZE) });
          s.lignes.forEach((a) => {
            const lt = lignes(a.t, 8.3, R, g - 14, 3), meta = a.meta || '';
            el.push({ h: lt.length * 10.2 + (meta ? 9 : 0) + 3, d: (x, yy) => { rect(x + 3, yy + 1, 3.5, 3.5, a.col || GRIS); paragraphe(lt, x + 12, yy, 8.3, R, ENCRE, 10.2); if (meta) ecrire(meta, x + 12, yy - lt.length * 10.2 + 1, 6.8, R, GRIS); } });
          });
          if (s.pied) { const l = lignes(s.pied, 7.2, I, g - 6, 3); el.push({ h: l.length * 9 + 4, d: (x, yy) => paragraphe(l, x + 2, yy, 7.2, I, GRIS, 9) }); }
        });
        const total = el.reduce((s, x) => s + x.h, 0) + 10;
        if (!colonnes) colonnes = { col: 0, haut: y, y, bas: y };
        if (colonnes.y - total < BAS) {
          if (colonnes.col === 0 && colonnes.haut - total >= BAS) { colonnes.col = 1; colonnes.y = colonnes.haut; }
          else { nouvelle(); colonnes = { col: 0, haut: y, y, bas: y }; }
        }
        el.forEach((e) => { e.d(MG + colonnes.col * (g + 16), colonnes.y); colonnes.y -= e.h; });
        colonnes.y -= 10;
        colonnes.bas = Math.min(colonnes.bas, colonnes.y);
      } else if (b.t === 'methode') {
        const l = [].concat(...b.lignes.map((t) => lignes(t, 7.8, R, LARG - 20)));
        place(l.length * 10.5 + 34);
        rect(MG, y - l.length * 10.5 - 14, LARG, l.length * 10.5 + 28, FOND);
        ecrire(b.titre.toUpperCase(), MG + 10, y, 7.5, B, BRONZE);
        paragraphe(l, MG + 10, y - 13, 7.8, R, '374151', 10.5);
        y -= l.length * 10.5 + 34;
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
    let paires = [];
    const vider = () => {
      if (!paires.length) return;
      const w = L / 2, rangs = [];
      for (let i = 0; i < paires.length; i += 2) rangs.push([0, 1].map((j) => cell(paires[i + j] || [P(T(''))], w)));
      corps.push(table([w, w], rangs));
      paires = [];
    };
    m.blocs.forEach((b) => {
      if (b.t !== 'pays') vider();
      if (b.t === 'chiffres') {
        const w = L / b.items.length;
        corps.push(table(b.items.map(() => w), [b.items.map((k) => cell([P(T(k.n, { bold: true, size: 40, color: k.col }), { spacing: { after: 0 } }), P(T(k.nom, { size: 15, color: GRIS }))], w, FOND, { top: { style: D.BorderStyle.SINGLE, size: 24, color: k.col }, left: BLANC, right: BLANC, bottom: AUCUN }))]));
      } else if (b.t === 'titre') {
        corps.push(new D.Paragraph({ keepNext: true, pageBreakBefore: !!b.saut, spacing: { before: 240, after: 120 }, border: { bottom: { style: D.BorderStyle.SINGLE, size: 6, color: FILET, space: 4 }, left: { style: D.BorderStyle.SINGLE, size: 24, color: OR, space: 8 } }, children: [T(b.texte, { bold: true, size: 26, color: NAVY })] }));
      } else if (b.t === 'sous') {
        corps.push(P([T(b.texte, { bold: true, size: 20, color: NAVY }), T(b.droite ? '   ' + b.droite : '', { size: 15, color: GRIS })], { keepNext: true, shading: fond(FOND), spacing: { before: 140, after: 80 } }));
      } else if (b.t === 'vide') {
        corps.push(P(T(b.texte, { italics: true, size: 16, color: GRIS })));
      } else if (b.t === 'fait' || b.t === 'ligne') {
        const grand = b.t === 'fait';
        const g = [P(T(b.pays, { bold: true, size: grand ? 19 : 17, color: NAVY }), { spacing: { after: 0 } }), P(T([b.lieu, grand ? '' : b.meta].filter(Boolean).join(' · '), { size: 13, color: GRIS }), { spacing: { after: 0 } })];
        if (grand) g.push(P(T(b.niveau.toUpperCase(), { bold: true, size: 13, color: b.col })));
        const d = [P(T(b.titre, { bold: true, size: grand ? 21 : 18 }))];
        if (b.texte) d.push(P(T(b.texte, { size: grand ? 18 : 16, color: '374151' })));
        (b.lignes || []).forEach(([k, v]) => d.push(P([T(k + (m.lang === 'fr' ? ' : ' : ': '), { bold: true, italics: true, size: 16, color: NAVY }), T(v, { italics: true, size: 16, color: NAVY })])));
        if (grand && b.meta) d.push(P(T(b.meta, { size: 13, color: GRIS })));
        corps.push(table([2100, L - 2100], [[cell(g, 2100, null, { top: AUCUN, right: AUCUN, bottom: grand ? AUCUN : FIN, left: { style: D.BorderStyle.SINGLE, size: 24, color: b.col } }), cell(d, L - 2100, null, { top: AUCUN, right: AUCUN, left: AUCUN, bottom: grand ? AUCUN : FIN })]]));
        if (grand) corps.push(P(T(''), { spacing: { after: 40 } }));
      } else if (b.t === 'table') {
        const tot = b.cols.reduce((s, x) => s + x[1], 0), ws = b.cols.map((x) => L * x[1] / tot);
        const bas = { top: AUCUN, left: AUCUN, right: AUCUN, bottom: FIN };
        const rangs = b.rangs.map((r) => r.map((k, i) => cell(P(T(k.t, { bold: !!k.gras, size: 16, color: k.col || ENCRE }), { spacing: { after: 0 } }), ws[i], k.fond, bas)));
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
        const n = NIVEAU[b.niveau] || NIVEAU.vert;
        const c = [P([T(b.nom + '   ', { bold: true, size: 21, color: n.txt }), T(b.droite, { bold: true, size: 15, color: n.txt })], { shading: fond(n.col), keepNext: true })];
        b.sections.forEach((s) => {
          c.push(P(T(s.titre.toUpperCase(), { bold: true, size: 13, color: BRONZE }), { keepNext: true }));
          s.lignes.forEach((a) => c.push(P([T('▪ ', { size: 16, color: a.col || GRIS }), T(a.t, { size: 16 }), T(a.meta ? '  ' + a.meta : '', { size: 12, color: GRIS })], { spacing: { after: 30 } })));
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
    let h = '<header style="border-top-color:#' + (m.type === 'alertes' ? NIVEAU.rouge.col : NAVY) + '">' + (o.logo || '') + '<p class="sur">' + e(m.emetteur) + '</p><h1>' + e(m.titre) + '</h1><p class="d">' + e([m.perimetre, m.date + (m.heure ? ' ' + m.heure : ''), m.periode].filter(Boolean).join('  ·  ')) + '</p><p class="role">' + e(m.role) + '</p>' + (m.mention ? '<p class="mention">' + e(m.mention) + '</p>' : '') + '</header>';
    let fiches = '';
    const vider = () => { if (fiches) { h += '<div class="fiches">' + fiches + '</div>'; fiches = ''; } };
    m.blocs.forEach((b) => {
      if (b.t !== 'pays') vider();
      if (b.t === 'chiffres') h += '<div class="kpis">' + b.items.map((k) => '<div style="border-top-color:#' + k.col + '"><b style="color:#' + k.col + '">' + e(k.n) + '</b><span>' + e(k.nom) + '</span></div>').join('') + '</div>';
      else if (b.t === 'titre') h += '<h2>' + e(b.texte) + '</h2>';
      else if (b.t === 'sous') h += '<h3>' + e(b.texte) + (b.droite ? '<small>' + e(b.droite) + '</small>' : '') + '</h3>';
      else if (b.t === 'vide') h += '<p class="vide">' + e(b.texte) + '</p>';
      else if (b.t === 'fait' || b.t === 'ligne') {
        const grand = b.t === 'fait';
        h += '<article class="' + b.t + '" style="border-left-color:#' + b.col + '"><div class="qui"><b>' + e(b.pays) + '</b><small>' + e([b.lieu, grand ? '' : b.meta].filter(Boolean).join(' · ')) + '</small>' + (grand ? '<em style="color:#' + b.col + '">' + e(b.niveau) + '</em>' : '') + '</div><div><strong>' + e(b.titre) + '</strong>' + (b.texte ? '<p>' + e(b.texte) + '</p>' : '')
          + (b.lignes || []).map(([k, v]) => '<p class="imp"><b>' + e(k) + (m.lang === 'fr' ? ' : ' : ': ') + '</b>' + e(v) + '</p>').join('') + (grand && b.meta ? '<p class="src">' + e(b.meta) + '</p>' : '') + '</div></article>';
      } else if (b.t === 'table') {
        h += '<div class="deborde"><table>' + (b.sansTete ? '' : '<tr>' + b.cols.map((c) => '<th>' + e(c[0]) + '</th>').join('') + '</tr>')
          + b.rangs.map((r) => '<tr>' + r.map((k) => '<td style="' + (k.fond ? 'background:#' + k.fond + ';' : '') + (k.col ? 'color:#' + k.col + ';' : '') + (k.gras ? 'font-weight:700' : '') + '">' + e(k.t) + '</td>').join('') + '</tr>').join('') + '</table></div>';
      } else if (b.t === 'carte') {
        h += '<div class="carte"><div class="grille">' + GRILLE.map((r) => r.map((cy) => { if (cy === '..') return '<i></i>'; const k = b.niveauDe[cy]; return '<i style="background:#' + (k ? NIVEAU[k].col : 'E5E7EB') + ';color:#' + (k ? NIVEAU[k].txt : '9CA3AF') + '">' + cy + '</i>'; }).join('')).join('') + '</div><div class="leg">' + b.compte.map((k) => '<p><span style="background:#' + k.col + ';color:#' + k.txt + '">' + k.n + '</span> ' + e(k.nom) + '</p>').join('') + '<p class="vide">' + e(b.legende) + '</p></div></div>';
      } else if (b.t === 'pays') {
        const n = NIVEAU[b.niveau] || NIVEAU.vert;
        fiches += '<section><h4 style="background:#' + n.col + ';color:#' + n.txt + '">' + e(b.nom) + '<small>' + e(b.droite) + '</small></h4>'
          + b.sections.map((s) => '<h5>' + e(s.titre) + '</h5>' + s.lignes.map((a) => '<p class="pt"><i style="background:#' + (a.col || GRIS) + '"></i>' + e(a.t) + (a.meta ? '<small>' + e(a.meta) + '</small>' : '') + '</p>').join('') + (s.pied ? '<p class="vide">' + e(s.pied) + '</p>' : '')).join('') + '</section>';
      } else if (b.t === 'methode') h += '<div class="methode"><h5>' + e(b.titre) + '</h5>' + b.lignes.map((t) => '<p>' + e(t) + '</p>').join('') + '</div>';
    });
    vider();
    const css = '@page{size:A4;margin:10mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}html,body{margin:0;background:#E7EBEF;font-family:Arial,"Liberation Sans",Helvetica,sans-serif;color:#0B1621}'
      + '.feuille{max-width:820px;margin:16px auto;background:#fff;padding:28px;box-shadow:0 2px 14px rgba(0,0,0,.12)}@media(max-width:640px){.feuille{margin:0;padding:14px}}@media print{html,body{background:#fff}.feuille{box-shadow:none;max-width:none;margin:0;padding:0}.sentinel-toolbar{display:none!important}}'
      + 'header{border-top:5px solid;border-bottom:2px solid #E6BA6E;padding:12px 0}header p{margin:4px 0}header h1{color:#0D1B2A;font-size:28px;margin:6px 0}.sur{color:#9D732E;font-weight:700;text-transform:uppercase;font-size:11px}.d{font-size:11.5px;color:#6B7280}.role{font-size:12.5px;font-style:italic;color:#0D1B2A}.mention{color:#8B1A1A;font-weight:700;text-transform:uppercase;font-size:10px}'
      + '.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:12px 0}.kpis div{background:#F4F6F9;border-top:3px solid;padding:8px 10px}.kpis b{display:block;font-size:24px}.kpis span{font-size:10.5px;color:#6B7280}'
      + 'h2{color:#0D1B2A;font-size:17px;border-left:4px solid #E6BA6E;border-bottom:1px solid #D9DFE7;padding:2px 0 8px 10px;margin:24px 0 12px;break-after:avoid}h3{background:#F4F6F9;color:#0D1B2A;font-size:13.5px;padding:5px 10px;margin:14px 0 8px;display:flex;justify-content:space-between;break-after:avoid}h3 small{color:#6B7280;font-weight:400}'
      + 'article{display:grid;grid-template-columns:128px 1fr;gap:12px;border-left:4px solid;padding:2px 0 2px 10px;margin:0 0 12px;break-inside:avoid}article.ligne{border-bottom:1px solid #D9DFE7;padding-bottom:7px;margin-bottom:7px}article p{margin:3px 0;font-size:12.5px;color:#374151}article strong{font-size:14px}article.ligne strong{font-size:13px}.qui b{display:block;font-size:13px}.qui small{display:block;color:#6B7280;font-size:10.5px}.qui em{font-style:normal;font-weight:700;font-size:10px;text-transform:uppercase}article .imp{font-style:italic;color:#0D1B2A}article .src{font-size:10px;color:#6B7280}@media(max-width:520px){article{grid-template-columns:1fr;gap:2px}}'
      + '.vide{color:#6B7280;font-size:11.5px;font-style:italic;margin:4px 0 8px}.deborde{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:11.5px}th{background:#F4F6F9;color:#6B7280;text-align:left;font-size:10.5px;padding:5px 6px}td{border-bottom:1px solid #D9DFE7;padding:5px 6px;vertical-align:top}'
      + '.carte{display:flex;gap:20px;flex-wrap:wrap}.grille{display:grid;grid-template-columns:repeat(9,34px);gap:3px}.grille i{display:flex;align-items:center;justify-content:center;height:34px;font-size:10.5px;font-weight:700;font-style:normal}@media(max-width:420px){.grille{grid-template-columns:repeat(9,1fr);width:100%}}.leg p{margin:6px 0;font-size:12px}.leg span{display:inline-block;min-width:30px;text-align:center;font-weight:700;padding:2px 4px}'
      + '.fiches{columns:2;column-gap:18px}@media(max-width:640px){.fiches{columns:1}}section{margin:0 0 14px;break-inside:avoid}h4{margin:0;padding:7px 10px;font-size:13.5px;display:flex;justify-content:space-between;align-items:center}h4 small{font-size:10px}h5{font-size:10px;text-transform:uppercase;color:#9D732E;margin:8px 0 4px}.pt{position:relative;padding-left:12px;font-size:12px;margin:0 0 5px}.pt i{position:absolute;left:0;top:5px;width:5px;height:5px}.pt small{display:block;color:#6B7280;font-size:10px}.methode{background:#F4F6F9;padding:6px 12px;margin-top:18px}.methode p{font-size:11px;color:#374151;margin:4px 0}';
    return '<!DOCTYPE html><html lang="' + m.lang + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + e(m.titre + ' — ' + m.date) + '</title><style>' + css + '</style></head><body>' + (o.barre || '') + '<div class="feuille">' + h + '</div></body></html>';
  }

  const api = { ORDRE, NIVEAU, GRILLE, MOTS, construire, pertinent, rendezVous, pdf, word, html, couper };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.SentiqBriefing = api;
})(typeof window !== 'undefined' ? window : globalThis);

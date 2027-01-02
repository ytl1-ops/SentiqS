// Maquettes validées par YORO le 25/12/2026 : tri du bulletin, carte des 54 pays,
// événements regroupés, « Ma matinée », « Que faire » et mode crise.
// Lit les globales de la page à l'appel (PAYS_INFO, MESURES, ALL, NIV…).
'use strict';
(function (racine) {
  const JOUR = 86400000;
  const COULEURS = { rouge: ['#B9302B', '#fff'], marron: ['#80451A', '#fff'], orange: ['#E0821E', '#111'], jaune: ['#E8C11C', '#111'], vert: ['#207A45', '#fff'] };
  const RANG = { crit: 0, high: 1, mod: 2 };

  const sansAccents = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, ' ');
  const ech = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ── Hors sûreté vu dans les bulletins du 25/12 ; un mot d'atteinte garde le fait.
  const HORS = /\b(arbre de noel|repas de noel|journee de compassion|quand consulter|calculs? (du rein|renaux)|formes? aux?|beneficiaires formes|10 things|voici comment|ce qu il faut savoir)\b/;
  const ATTEINTE = /\b(tue[es]?|morts?|blesse|attaque|enlev|kidnap|incendi|inondation|manifest|emeute|braquage|killed|attack)/;
  // « À retenir » : le titre doit dire une atteinte, pas seulement un mot de sûreté.
  const GRAVE = /\b(tue[es]?|morts?|blesse|attaque|enlev|kidnap|otage|incendi|inondation|manifest|emeute|heurts|affrontement|braquage|explosion|fusillade|embuscade|assassin|couvre.feu|disparus?|frontiere|killed|attack)/;
  const estGrave = (titre) => GRAVE.test(sansAccents(titre));
  const horsBulletin = (titre) => { const t = sansAccents(titre); return HORS.test(t) && !ATTEINTE.test(t); };

  // ── Un même événement : même pays, même famille d'aléa, un même lieu, 48 h.
  const FAMILLES = [/inondation|flood|pluies/, /incendie|\bfire\b|\bblaze\b/, /effondrement|collapse|eboulement/, /naufrage|chavire|capsiz/, /accident|collision|\bcrash/];
  const PAS_UN_LIEU = new Set(('jakarta moto les des une dans pour avec apres selon plus deux trois cinq inondations inondation incendie accident effondrement naufrage fortes pluies morts bilan provisoire afrique drame grave nouveau violent terrible route floods flood fire killed dead heavy rains least').split(' '));
  // Six premières lettres : « Kinshassa » et « Kinshasa » sont le même lieu.
  const lieux = (titre) => (String(titre).match(/(?:^|[^\wÀ-ÿ])[A-ZÉÈ][a-zà-ÿ]{3,}/g) || []).map((m) => m.replace(/^[^A-ZÉÈ]+/, '')).map(sansAccents).filter((m) => !PAS_UN_LIEU.has(m)).map((m) => m.slice(0, 6));
  // Chaque titre est lu et analysé une fois : relire et retraduire les deux
  // titres à chaque comparaison bloquait le téléphone plus d'une minute à
  // l'ouverture du Flux (mesuré le 25/12/2026 sur 5 127 actus).
  function decrire(a, titre) {
    const n = sansAccents(titre);
    const fam = FAMILLES.find((f) => f.test(n));
    if (!fam) return null;
    const pays = sansAccents((typeof PAYS_INFO !== 'undefined' && PAYS_INFO[a.cy] && PAYS_INFO[a.cy].name) || '').split(' ');
    return { fam, n, lieux: lieux(titre).filter((l) => !pays.some((p) => p.startsWith(l))) };
  }
  const concorde = (a, da, b, db) => !!a.cy && a.cy === b.cy && !!da && !!db && Math.abs((a.pubDate || 0) - (b.pubDate || 0)) <= 2 * JOUR
    && da.fam.test(db.n) && da.lieux.some((l) => db.lieux.includes(l));
  const memeEvenement = (a, b, titreLu) => concorde(a, decrire(a, titreLu(a)), b, decrire(b, titreLu(b)));
  // ── Même fait dit avec d'autres mots (02/01/2027, YORO : « éviter les reprises
  // d'actu sur tous les modules »). Même pays, 36 h, mots rares en commun.
  // Seuils réglés sur 1 054 actus réelles du 22/12 ; des chiffres ou des jours
  // qui se contredisent interdisent le rapprochement.
  const VIDES = new Set('avec dans pour plus sont apres alors deux trois quatre cinq leur leurs entre contre selon sous etre cette ces aux des les une par sur son ses qui que est ont ete fait faire police presume presumes nouvelle nouveau pendant face ainsi lors tout tous moins vers chez depuis encore aussi sans dont mais the and for with after from'.split(' '));
  const NOMBRES = { deux: '2', trois: '3', quatre: '4', cinq: '5', sept: '7', huit: '8', neuf: '9', six: '6', dix: '10' };
  const JOURS = /\b(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\b/;
  const _mots = new Map();
  function mots(titre) {
    let m = _mots.get(titre);
    if (m) return m;
    const n = sansAccents(titre);
    const liste = [...new Set(n.split(/[^a-z0-9]+/).filter((w) => /^\d+$/.test(w) || (w.length > 2 && !VIDES.has(w)) || (NOMBRES[w] && w.length > 3)).map((w) => NOMBRES[w] || w.slice(0, 5)))];
    m = { liste, set: new Set(liste), nombres: liste.filter((w) => /^\d+$/.test(w)), jour: (n.match(JOURS) || [])[1] || '' };
    if (_mots.size > 20000) _mots.clear();
    _mots.set(titre, m);
    return m;
  }
  function memesMots(x, y, df, total) {
    if (x.jour && y.jour && x.jour !== y.jour) return false;
    if (x.nombres.length && y.nombres.length && !x.nombres.some((v) => y.set.has(v))) return false;
    const communs = x.liste.filter((w) => y.set.has(w));
    if (communs.length < 3) return false;
    const poids = (l) => l.reduce((t, w) => t + Math.log((total + 1) / (df.get(w) || 1)), 0);
    const part = poids(communs) / Math.max(1e-9, Math.min(poids(x.liste), poids(y.liste)));
    const rares = communs.filter((w) => (df.get(w) || 1) <= 3 && !/^\d+$/.test(w)).length;
    if (communs.length >= 4 && part >= 0.55) return true;
    if (rares >= 3 && part >= 0.4) return true;
    return communs.length === 3 && part >= 0.75 && rares >= 1;
  }

  // ── Même fait raconté autrement : titre et résumé ensemble (02/01/2027,
  // « vérifier minutieusement les répétitions d'actu citées par plusieurs
  // sources »). Seuils réglés sur des paires relues une à une : le même fait
  // dépasse 0,28 avec trois mots du titre en commun, les faits voisins non.
  const VIDES_RESUME = new Set('comme declare annonce indique affirme elle ils lui nous vous leur meme tres plusieurs cours jour jours annee annees mois semaine decembre janvier lundi mardi mercredi jeudi vendredi samedi dimanche'.split(' '));
  const racines = (t) => sansAccents(t).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !VIDES.has(w) && !VIDES_RESUME.has(w)).map((w) => w.slice(0, 6));
  const _textes = new Map();
  function texte(titre, resume) {
    const cle = titre + '\u0001' + resume;
    let v = _textes.get(cle);
    if (v) return v;
    const freq = new Map();
    racines(titre + ' ' + titre + ' ' + String(resume || '').slice(0, 300)).forEach((w) => freq.set(w, (freq.get(w) || 0) + 1));
    v = { freq, titre: new Set(racines(titre)) };
    if (_textes.size > 20000) _textes.clear();
    _textes.set(cle, v);
    return v;
  }
  function vecteurs(liste, titres, resumeLu) {
    const t = liste.map((a, i) => texte(titres[i], resumeLu(a)));
    const df = new Map();
    t.forEach((x) => x.freq.forEach((_, w) => df.set(w, (df.get(w) || 0) + 1)));
    // Avec peu d'actus, la rareté ne veut rien dire : on la calcule comme sur cent.
    const total = Math.max(liste.length, 100);
    return t.map((x) => {
      const v = new Map(); let n = 0;
      x.freq.forEach((c, w) => { const p = (1 + Math.log(c)) * Math.log(total / df.get(w)); v.set(w, p); n += p * p; });
      n = Math.sqrt(n) || 1;
      v.forEach((p, w) => v.set(w, p / n));
      return { v, titre: x.titre, communs: (y) => { let k = 0; x.titre.forEach((w) => { if (y.titre.has(w) && df.get(w) <= 40) k++; }); return k; } };
    });
  }
  const proximite = (x, y) => { let s = 0; x.v.forEach((p, w) => { const q = y.v.get(w); if (q) s += p * q; }); return s; };
  // Deux titres qui nomment chacun un autre lieu (« Thiès – … », « … à Kaolack »)
  // ne racontent pas le même fait, même avec les mêmes mots.
  const lieuCite = (t) => {
    const m = String(t).match(/^([A-ZÉÈ][\wÀ-ÿ-]{3,})\s*[:–—]/) || String(t).match(/(?:^|\s)à ([A-ZÉÈ][\wÀ-ÿ-]{3,})/);
    return m ? sansAccents(m[1]).slice(0, 6) : '';
  };
  const autreLieu = (a, b) => { const x = lieuCite(a), y = lieuCite(b); return !!x && !!y && x !== y; };

  function memeRecit(x, y, entrePays) {
    const k = x.communs(y);
    if (k < 2) return false;
    const c = proximite(x, y);
    if (entrePays) return (k >= 4 && c >= 0.46) || (k >= 3 && c >= 0.5) || c >= 0.55;
    return c >= 0.38 || (k >= 3 && c >= 0.3);
  }
  const resumeDefaut = (a) => (a.tr && a.tr.fr && a.tr.fr.s) || a.analysis || '';

  // La carte montrée est l'article le plus grave du groupe, jamais un plus
  // léger qui masquerait un critique et fausserait les comptes.
  const gravite = (a) => (RANG[a.level] === undefined ? 3 : RANG[a.level]);
  function carte(g) {
    if (!g.autres.length) return g.tete;
    const tous = [g.tete, ...g.autres];
    const tete = tous.reduce((m, x) => (gravite(x) < gravite(m) ? x : m));
    const autres = [...new Set([...(g.tete._groupe || []), ...(tete._groupe || []), ...tous.filter((x) => x !== tete)])];
    // Tous les médias du même fait sont cités, chacun avec le lien de SON article.
    const srcs = [], liens = {};
    [tete, ...autres].forEach((x) => (x.srcs && x.srcs.length ? x.srcs : [x.primary]).forEach((id) => {
      if (!id || srcs.includes(id)) return;
      srcs.push(id);
      if (id === x.primary && x.url) liens[id] = x.url;
    }));
    return Object.assign({}, tete, { _groupe: autres }, srcs.length ? { srcs, _liens: liens } : {});
  }

  // Un même fait rangé sous deux pays (succession, frontière, otages) : à
  // n'appliquer qu'à une vue de toute l'Afrique, sinon le pays le perdrait.
  function fusionnerEntrePays(arts, titreLu, resumeLu) {
    const lu = titreLu || ((a) => a.title);
    const liste = arts || [], titres = liste.map((a) => String(lu(a) || a.title || ''));
    const vec = vecteurs(liste, titres, resumeLu || resumeDefaut);
    const parMot = new Map(), groupes = [];
    liste.forEach((a, i) => {
      const proches = new Set();
      vec[i].titre.forEach((w) => (parMot.get(w) || []).forEach((g) => proches.add(g)));
      const g = [...proches].find((x) => x.tete.cy !== a.cy
        && Math.abs((x.tete.pubDate || 0) - (a.pubDate || 0)) <= 1.5 * JOUR && memeRecit(vec[x.i], vec[i], true));
      if (g) { g.autres.push(a, ...(a._groupe || [])); return; }
      const neuf = { tete: a, autres: [], i };
      groupes.push(neuf);
      vec[i].titre.forEach((w) => { let l = parMot.get(w); if (!l) parMot.set(w, l = []); l.push(neuf); });
    });
    return groupes.map(carte);
  }

  // Le représentant garde sa place dans la liste ; les autres se rangent sous lui.
  function regrouperEvenements(arts, titreLu, resumeLu) {
    const lu = titreLu || ((a) => a.title);
    const liste = arts || [], titres = liste.map((a) => String(lu(a) || a.title || ''));
    const vec = vecteurs(liste, titres, resumeLu || resumeDefaut);
    // Rareté d'un mot, pays par pays.
    const stats = new Map();
    liste.forEach((a, i) => {
      if (!a.cy) return;
      let st = stats.get(a.cy);
      if (!st) stats.set(a.cy, st = { total: 0, df: new Map() });
      st.total++;
      mots(titres[i]).liste.forEach((w) => st.df.set(w, (st.df.get(w) || 0) + 1));
    });
    const groupes = [], parPays = new Map();
    liste.forEach((a, i) => {
      const d = a.cy ? decrire(a, titres[i]) : null;
      const m = a.cy ? mots(titres[i]) : null;
      const tetes = a.cy ? parPays.get(a.cy) || parPays.set(a.cy, []).get(a.cy) : null;
      const g = tetes && tetes.find((x) => concorde(x.tete, x.d, a, d)
        || (Math.abs((x.tete.pubDate || 0) - (a.pubDate || 0)) <= 2 * JOUR && !autreLieu(titres[x.i], titres[i]) && memeRecit(vec[x.i], vec[i], false))
        || (Math.abs((x.tete.pubDate || 0) - (a.pubDate || 0)) <= 1.5 * JOUR && !autreLieu(titres[x.i], titres[i]) && memesMots(x.m, m, stats.get(a.cy).df, stats.get(a.cy).total)));
      if (g) { g.autres.push(a, ...(a._groupe || [])); return; }
      const neuf = { tete: a, autres: [], d, m, i };
      groupes.push(neuf);
      if (tetes) tetes.push(neuf);
    });
    return groupes.map(carte);
  }
  // Bilans annoncés : affichés seulement quand les titres divergent.
  function bilans(titres) {
    const n = [];
    (titres || []).forEach((t) => {
      const s = sansAccents(t);
      const m = s.match(/(\d{1,5})\s*(?:personnes\s+)?(?:morts?|tues?|victimes?|dead|killed|deces)\b/) || s.match(/(?:killed?|kills)\s+(?:at least\s+)?(\d{1,5})\b/);
      if (m) n.push(Number(m[1]));
      else if (/centaine de morts/.test(s)) n.push(100);
    });
    if (n.length < 2 || Math.min(...n) === Math.max(...n)) return '';
    return 'Bilans annoncés : de ' + Math.min(...n) + ' à ' + Math.max(...n) + ' morts';
  }

  // ── Ce qu'un bulletin ou « Ma matinée » retient : lisible, de sûreté, sans doublon.
  function trierFaits(arts, cy, outils) {
    const lu = outils.titreLu;
    const gardes = (arts || []).filter((a) => outils.lisible(a) && !outils.horsSujet(a) && !horsBulletin(lu(a)));
    const uniques = outils.dedoublonner ? outils.dedoublonner(gardes) : gardes;
    return regrouperEvenements(uniques, lu);
  }
  function outilsPage(cy) {
    const hs = racine.SentiqPresentation1 && racine.SentiqPresentation1.horsSurete;
    const titreLu = (a) => (LANG === 'fr' ? (titreLuPourDoublons(a) || a.title) : L(a.title));
    return {
      titreLu,
      lisible: actuLisible,
      horsSujet: (a) => horsSujetSurete(a) || !!(hs && hs.estHorsSurete({ titre: titreLu(a), extrait: '' }, cy)),
      dedoublonner: (l) => dedoublonnerPourDocument(l, { titreLu: titreLuPourDoublons }),
    };
  }
  function faitsPays(cy) {
    const notables = ALL.filter((a) => a && a.cy === cy && estRecentReel(a) && a.level in RANG)
      .sort((x, y) => (RANG[x.level] - RANG[y.level]) || ((y.pubDate || 0) - (x.pubDate || 0)));
    return trierFaits(notables, cy, outilsPage(cy));
  }
  async function aVenirPays(cy, jours) {
    let liste = [];
    try { liste = await agendaComplet(); } catch (_) { return []; }
    const debut = new Date(); debut.setHours(0, 0, 0, 0);
    const fin = debut.getTime() + (jours || 7) * JOUR;
    const vus = new Set();
    const proches = liste.filter((e) => e && e.status !== 'acheve' && ((e._pays && e._pays.includes(cy)) || agendaMatchesCy(e, cy)))
      .map((e) => ({ ts: _agendaTs(e), titre: e.title, type: e.type, url: e.surl || e.url, cal: e._calendrier }))
      .filter((e) => e.ts >= debut.getTime() && e.ts <= fin)
      .sort((a, b) => a.ts - b.ts);
    await preTraduireRapport(proches.map((e) => e.titre));
    // Comme à l'agenda : un titre pas encore dans la langue choisie ne s'affiche pas.
    return proches.filter((e) => e.cal || actuLisible({ title: e.titre })).map((e) => ({ date: new Date(e.ts).toISOString().slice(0, 10), titre: L(e.titre), type: e.type, url: e.url }))
      .filter((e) => { const c = e.date + e.titre; if (vus.has(c) || /^(Traduction en cours|Translating)|(translation unavailable right now|traduction indisponible pour le moment)$/i.test(e.titre)) return false; vus.add(c); return true; });
  }
  // La même date et le même titre chez plusieurs pays : une seule ligne.
  function fusionnerVenir(liste) {
    const par = new Map();
    liste.forEach((e) => {
      const c = e.date + e.titre;
      if (!par.has(c)) par.set(c, { date: e.date, titre: e.titre, type: e.type, url: e.url, cys: [] });
      if (!par.get(c).cys.includes(e.cy)) par.get(c).cys.push(e.cy);
    });
    return [...par.values()].sort((a, b) => a.date.localeCompare(b.date));
  }
  const court = (t) => (t.length > 90 ? t.slice(0, 87).replace(/\s+\S*$/, '') + '…' : t);
  // Titre d'un rendez-vous : sans la rubrique du média, et coupé aux deux-points
  // quand l'accroche dit déjà l'essentiel (quatre mots au moins).
  const RUBRIQUE = /^(c[oô]te d.ivoire(-aip)?|culture|soci[ée]t[ée]|musique|guin[ée]e[^:/]{0,12}|s[ée]n[ée]gal|mali|burkina( faso)?)\s*[:/]\s*/i;
  function titreCourt(titre) {
    const brut = String(titre || '').replace(RUBRIQUE, ''), t = brut.charAt(0).toUpperCase() + brut.slice(1);
    const tete = t.split(/\s+:\s+/)[0];
    return tete.split(/\s+/).length >= 4 ? tete : t;
  }
  // Un rendez-vous, une ligne. Même jour, même pays, et soit le même titre à
  // peu de chose près, soit (spectacles, sport, cérémonies) au moins deux noms
  // propres en commun : « Himra » et « Ebimpé ».
  const LOISIRS = ['concert', 'festival', 'foire', 'sportif', 'ceremonie'];
  const BANALS = new Set('concert festival spectacle culture cote ivoire edition grand grande journee noel soiree salon foire'.split(' '));
  const noms = (t) => new Set(lieux(String(t || '').replace(RUBRIQUE, '')).filter((m) => !BANALS.has(m) && ![...BANALS].some((b) => b.slice(0, 6) === m)));
  // Deux médias, un même rendez-vous, des titres différents : même jour, même
  // pays, même type et au moins deux mots parlants communs (25/12/2026 :
  // « Foire des produits forestiers », « Comrades Marathon »). Jamais pour les
  // travaux ni les manifestations, où chaque annonce compte.
  const PARLE = [...LOISIRS, 'religieux', 'gouvernemental'];
  const CREUX = new Set('concert festival spectacle culture ivoire edition grande journee premiere nouvelle prochain annonce organise accueille lance lancement international internationale national nationale decembre janvier abidjan dakar conakry bamako ouagadougou artistes public centre region prefecture conseil ministre ministres president presidence republique gouvernement session'.split(' '));
  const motsParlants = (t) => new Set(sansAccents(String(t || '').replace(RUBRIQUE, '')).split(/[^a-z]+/).filter((m) => m.length >= 6 && !CREUX.has(m)));
  function dedoublonnerAgenda(liste) {
    const vus = new Map(), sortie = [];
    (liste || []).forEach((e) => {
      if (!e || e._calendrier || e._horsAgenda) { sortie.push(e); return; }
      const cle = Math.floor((typeof _agendaTs === 'function' ? _agendaTs(e) : e._ts) / JOUR) + '|' + e.cy;
      const groupe = vus.get(cle) || vus.set(cle, []).get(cle);
      const n = noms(e.title), mots = motsParlants(e.title);
      const i = groupe.findIndex((g) => (typeof articlesSontDoublons === 'function' && articlesSontDoublons({ title: g.e.title }, { title: e.title }))
        || (LOISIRS.includes(e.type) && e.type === g.e.type && [...n].filter((m) => g.n.has(m)).length >= 2)
        || (PARLE.includes(e.type) && e.type === g.e.type && [...mots].filter((m) => g.mots.has(m)).length >= 2));
      if (i < 0) { groupe.push({ e, n, mots, place: sortie.length }); sortie.push(e); return; }
      // Des deux titres, on garde celui qui se raccourcit le mieux.
      const g = groupe[i];
      if (titreCourt(g.e.title) === g.e.title && titreCourt(e.title) !== e.title) { sortie[g.place] = e; g.e = e; g.n = n; g.mots = mots; }
    });
    return sortie;
  }
  const jourCourt = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7);
  const jourLong = (iso) => new Intl.DateTimeFormat(typeof LANG !== 'undefined' && LANG === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(iso + 'T12:00:00Z'));
  const pastille = (cle) => '<span class="v3-niv" style="background:' + COULEURS[cle][0] + ';color:' + COULEURS[cle][1] + '">' + ech(L(NIV[cle].label)) + '</span>';

  // ── Carte des 54 pays : disposition schématique, une case par pays.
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
  function htmlTuiles(scores) {
    const par = {};
    (scores || []).forEach((s) => { par[s.cy] = s; });
    const compte = {};
    Object.values(par).forEach((s) => { compte[s.key] = (compte[s.key] || 0) + 1; });
    const legende = ['rouge', 'marron', 'orange', 'jaune', 'vert'].map((k) => '<span><b style="background:' + COULEURS[k][0] + ';color:' + COULEURS[k][1] + '">' + (compte[k] || 0) + '</b> ' + ech(L(NIV[k].label)) + '</span>').join('');
    const cases = GRILLE.map((l) => l.map((cy) => {
      const s = par[cy];
      if (!s) return '<span></span>';
      return '<button type="button" class="v3-case" data-cy="' + cy + '" style="background:' + COULEURS[s.key][0] + ';color:' + COULEURS[s.key][1] + '" aria-label="' + ech(PAYS_INFO[cy].name + ', niveau ' + NIV[s.key].label) + '" onclick="SentiqV3.choisirPays(\'' + cy + '\')">' + cy + '</button>';
    }).join('')).join('');
    return '<div class="v3-legende">' + legende + '</div><div class="v3-grille">' + cases + '</div><div id="v3Choix" class="v3-bloc" hidden></div>';
  }
  async function choisirPays(cy) {
    const el = document.getElementById('v3Choix');
    if (!el) return;
    document.querySelectorAll('.v3-case').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cy === cy)));
    const s = calcAlertScore(cy);
    const faits = faitsPays(cy);
    const dernier = dateDernierIncident(s.events);
    const venir = await aVenirPays(cy, 7);
    const age = dernier ? Math.floor((Date.now() - (typeof dernier === 'number' ? dernier : dateEvenementMs(dernier).ms)) / JOUR) : null;
    el.hidden = false;
    el.innerHTML = '<div class="v3-tete"><strong>' + ech(PAYS_INFO[cy].name) + '</strong>' + pastille(s.key) + '</div><ul>'
      + '<li>' + faits.length + ' fait' + (faits.length > 1 ? 's' : '') + ' de sûreté sur ' + Math.round(FENETRE_ACTUALITE_MS / 3600000) + ' h</li>'
      + (age != null && age >= 0 ? '<li>Dernier incident vérifié : il y a ' + age + ' jours</li>' : '')
      + (venir[0] ? '<li>À venir : ' + jourCourt(venir[0].date) + ', ' + ech(court(venir[0].titre)) + '</li>' : '')
      + '</ul><button type="button" class="v3-principal" onclick="ouvrirVuePays(\'' + cy + '\')">Ouvrir la fiche pays</button>';
  }

  // ── Ma matinée : les pays choisis, trois faits, ce qui arrive.
  const CLE_PAYS = 'sentiqs_mes_pays';
  const MAX_PAYS = 10;
  function mesPays() {
    try {
      const v = JSON.parse(localStorage.getItem(CLE_PAYS) || '[]').filter((c) => PAYS_INFO[c]);
      if (v.length) return v.slice(0, MAX_PAYS);
    } catch (_) { /* stockage illisible : défaut */ }
    return ['CI', 'BF', 'ML'];
  }
  function choisirMesPays(cases) {
    const v = [...cases].filter((c) => c.checked).map((c) => c.value).slice(0, MAX_PAYS);
    try { localStorage.setItem(CLE_PAYS, JSON.stringify(v)); } catch (_) { /* choix non mémorisé */ }
    // Le choix suit le compte, pas seulement ce navigateur.
    if (typeof _persoModifie === 'function') _persoModifie(CLE_PAYS);
    remplirMatinee();
  }
  // ── Le bloc suit l'heure de l'appareil (25/12/2026, demande de YORO).
  function periode(h) {
    if (h >= 4 && h < 8) return { cle: 'reveil', titre: 'Mon début de journée' };
    if (h >= 8 && h < 12) return { cle: 'matin', titre: 'Ma matinée' };
    if (h >= 12 && h < 18) return { cle: 'apresMidi', titre: 'Mon après-midi' };
    if (h >= 18 && h < 22) return { cle: 'soir', titre: 'Ma soirée' };
    return { cle: 'nuit', titre: 'Ma nuit' };
  }

  // ── Autour de moi : les actus pratiques du pays où l'on se trouve.
  const THEMES_PROCHES = [
    ['Carburant', /carburants?|\bessence a\b|prix de l'essence|\bgasoil\b|\bgazole\b|super sans plomb|prix a la pompe|\bfuel\b|\bpetrol\b|gasoline|diesel/],
    ['Électricité et eau', /coupures? (de courant|d'electricite|d'eau)|delestages?|electricite|penurie d'eau|eau potable|sodeci|power (cut|outage)|blackout|water (shortage|supply)|electricity/],
    ['Transport', /circulation|embouteillage|trafic routier|transports?\b|transporteurs?|\btaxis?\b|gbaka|route (fermee|coupee|barree)|pont (ferme|coupe)|aeroport|vols? annules?|road closed|road traffic|flights? cancel/],
    ['Grève et manifestation', /\bgreves?\b|debrayage|manifestations?|marche de protestation|\bstrikes? (by|over|at)\b|protests?/],
    ['Prix', /prix (du|de la|de l'|des)|vie chere|cout de la vie|inflation|penurie|hausse des prix|price of|fuel price|food prices|cost of living/],
    ['Santé', /epidemie|cholera|dengue|\bmpox\b|vaccination|outbreak|epidemic/],
    ['Météo', /fortes pluies|pluies diluviennes|inondations?|\borages?\b|alerte meteo|\bflood(s|ing)?\b|heavy rain|\bstorm\b/],
  ];
  const simple = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/’/g, "'");
  const themeProche = (titre) => { const t = simple(titre); const r = THEMES_PROCHES.find(([, re]) => re.test(t)); return r ? r[0] : ''; };
  // ── Carburant : la dernière annonce de prix ou de pénurie d'un pays reste
  // affichée jusqu'à la suivante (YORO, 25/12/2026).
  const estCarburant = (titre) => themeProche(titre) === 'Carburant'
    && /prix|pompe|tarif|hausse|baisse|inchang|stable|augment|penurie|rupture|litre|fcfa|price|shortage|hike|cuts?\b|rise/.test(simple(titre));
  function majCarburant(ancien, arts) {
    const neuf = Object.assign({}, ancien);
    (arts || []).forEach((a) => {
      if (!a || !a.cy || a.cy === 'INT' || !/^https?:/.test(a.url || '') || !a.pubDate || !estCarburant(a.title)) return;
      const date = new Date(a.pubDate).toISOString().slice(0, 10);
      if (!neuf[a.cy] || date > neuf[a.cy].date) neuf[a.cy] = { titre: a.title, resume: String(a.analysis || '').slice(0, 200), url: a.url, media: a.media || '', date };
    });
    return neuf;
  }
  let carburant = null, carburantLu = 0;
  async function lireCarburant() {
    if (carburant && Date.now() - carburantLu < 600000) return carburant;
    try {
      const r = await fetch('historique/carburant.json', { cache: 'no-cache' });
      if (r.ok) { carburant = await r.json(); carburantLu = Date.now(); }
    } catch (_) { /* hors ligne : ce qui a déjà été lu reste */ }
    return carburant || {};
  }
  // Prix à la pompe vérifiés, datés et sourcés.
  let pompe = null;
  async function htmlPrix(cy) {
    try { if (!pompe) { const r = await fetch('historique/prix-pompe.json', { cache: 'no-cache' }); if (r.ok) pompe = await r.json(); } } catch (_) { /* hors ligne */ }
    const p = pompe && pompe[cy];
    if (!p || !/^https:/.test(p.url)) return '';
    return '<a class="v3-fait" style="border-left-color:' + COULEURS.jaune[0] + '" target="_blank" rel="noopener noreferrer" href="' + ech(p.url) + '"><small>'
      + ech(L('Prix à la pompe')) + ' · ' + jourCourt(p.date) + ' · ' + ech(p.media) + '</small><strong>' + ech(LANG === 'en' ? p.en : p.fr) + '</strong></a>';
  }
  async function htmlCarburant(cy) {
    const prix = await htmlPrix(cy);
    const avecMedia = ALL.filter((a) => a.cy === cy).map((a) => Object.assign({}, a, { media: nomMedia(a) }));
    const e = majCarburant(await lireCarburant(), avecMedia)[cy];
    if (e) await traduire([e.titre]);
    if (!e || !actuLisible({ title: e.titre })) return { url: '', html: prix || '<p class="v3-vide">' + ech(L('Carburant : aucune actu connue pour ce pays.')) + '</p>' };
    return { url: e.url, html: prix + '<a class="v3-fait" style="border-left-color:' + COULEURS.jaune[0] + '" target="_blank" rel="noopener noreferrer" href="' + ech(/^https?:/.test(e.url) ? e.url : '#') + '"><small>'
      + ech(L('Carburant')) + ' · ' + jourCourt(e.date) + (e.media ? ' · ' + ech(e.media) : '') + '</small><strong>' + ech(L(e.titre)) + '</strong>' + (htmlMontants(e.titre, cy) || htmlMontants(e.resume, cy)) + '</a>' };
  }

  // ── Montants cités : monnaie du pays, FCFA et dollars US (YORO, 25/12/2026).
  const MONNAIE = {};
  ('XOF BJ BF CI GW ML NE SN TG,XAF CM CF TD CG GQ GA,DZD DZ,AOA AO,BWP BW,BIF BI,CVE CV,KMF KM,CDF CD,DJF DJ,EGP EG,ERN ER,SZL SZ,ETB ET,GMD GM,GHS GH,GNF GN,'
    + 'KES KE,LSL LS,LRD LR,LYD LY,MGA MG,MWK MW,MRU MR,MUR MU,MAD MA,MZN MZ,NAD NA,NGN NG,RWF RW,STN ST,SCR SC,SLE SL,SOS SO,ZAR ZA,SSP SS,SDG SD,TZS TZ,TND TN,UGX UG,ZMW ZM,USD ZW')
    .split(',').forEach((g) => { const [code, ...pays] = g.split(' '); pays.forEach((cy) => { MONNAIE[cy] = code; }); });
  const NOMS_MONNAIE = { XOF: 'FCFA', XAF: 'FCFA', NGN: 'nairas', GHS: 'cedis', KES: 'shillings', TZS: 'shillings', UGX: 'shillings', ZAR: 'rands', DZD: 'dinars', TND: 'dinars', MAD: 'dirhams', ETB: 'birrs', USD: '$ US' };
  // Le mot lu dans le titre n'est converti que s'il désigne la monnaie du pays (ou FCFA, ou dollar).
  const MOTS_MONNAIE = [
    [/^(f ?cfa|francs? cfa)$/i, () => 'XOF'], [/^(us ?\$|usd|\$( us)?|dollars?)$/i, () => 'USD'],
    [/^(f|francs?)$/i, (m) => (['XOF', 'XAF', 'GNF', 'CDF', 'RWF', 'BIF', 'DJF', 'KMF'].includes(m) ? m : '')],
    [/^(nairas?|₦|n)$/i, (m) => (m === 'NGN' ? m : '')], [/^(cedis?|gh[₵¢])$/i, (m) => (m === 'GHS' ? m : '')],
    [/^(shillings?|k?sh|tsh|ugx)$/i, (m) => (['KES', 'TZS', 'UGX', 'SOS'].includes(m) ? m : '')], [/^(rands?|r)$/i, (m) => (['ZAR', 'NAD', 'LSL'].includes(m) ? m : '')],
    [/^dinars?$/i, (m) => (['DZD', 'TND', 'LYD'].includes(m) ? m : '')], [/^dirhams?$/i, (m) => (m === 'MAD' ? m : '')], [/^birrs?$/i, (m) => (m === 'ETB' ? m : '')],
  ];
  const NB = '(\\d{1,3}(?:[ \\u00a0\\u202f.,]\\d{3})+(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d+)?)';
  const MULT = '(?:\\s*(milliards?|billion|bn|millions?))?';
  const MOTS = 'f ?cfa|francs? cfa|francs?|f|nairas?|cedis?|shillings?|rands?|dinars?|dirhams?|birrs?|us ?\\$|usd|\\$(?: us)?|dollars?';
  const APRES = new RegExp(NB + MULT + '\\s*(?:de |d[\'’] ?)?(' + MOTS + ')(?![a-zà-ÿ])', 'gi');
  const AVANT = new RegExp('(us\\$|usd|\\$|₦|gh[₵¢]|ksh|tsh|ugx|r(?=\\d)|n(?=\\d))\\s?' + NB + MULT, 'gi');
  const PRODUIT = /gasoil|gazole|diesel|super|sans plomb|essence|petrol|kerosene|p[ée]trole lampant|butane/gi;
  function nombre(t, code) {
    let s = t.replace(/[\s\u00a0\u202f]/g, '');
    if (/^\d{1,3}([.,]\d{3})+([.,]\d{1,2})?$/.test(s) && !(['TND', 'LYD'].includes(code) && /^\d[.,]\d{3}$/.test(s))) s = s.replace(/[.,](?=\d{3}(\D|$))/g, '');
    return Number(s.replace(',', '.'));
  }
  function extraireMontants(texte, cy) {
    const local = MONNAIE[cy], t = String(texte || ''), lus = [];
    const lire = (chiffres, mult, mot, i) => {
      const regle = MOTS_MONNAIE.find(([re]) => re.test(mot));
      const code = regle ? regle[1](local) : '';
      if (!code) return;
      const f = /^(milliard|billion|bn)/i.test(mult || '') ? 1e9 : /^million/i.test(mult || '') ? 1e6 : 1;
      const produit = (t.slice(Math.max(0, i - 40), i).match(PRODUIT) || []).pop() || '';
      const valeur = nombre(chiffres, code) * f;
      if (valeur > 0) lus.push({ i, produit: produit && produit[0].toUpperCase() + produit.slice(1).toLowerCase(), valeur, code });
    };
    for (const m of t.matchAll(APRES)) lire(m[1], m[2], m[3], m.index);
    // Devise au début d'un mot seulement (sans « lookbehind »).
    let m; AVANT.lastIndex = 0;
    while ((m = AVANT.exec(t))) {
      if (/[a-zà-ÿ0-9]/i.test(t.charAt(m.index - 1) || ' ')) { AVANT.lastIndex = m.index + 1; continue; }
      lire(m[2], m[3], m[1], m.index);
    }
    const vus = new Set();
    return lus.sort((a, b) => a.i - b.i).filter((x) => { const c = x.code + x.valeur + x.produit; if (vus.has(c)) return false; vus.add(c); return true; }).slice(0, 3);
  }
  // taux : unités pour 1 dollar, clés en minuscules (format de la source).
  function convertir(m, cy, taux) {
    const local = MONNAIE[cy];
    const parDollar = (code) => (code === 'USD' ? 1 : taux && taux[(code === 'XAF' ? 'xof' : code.toLowerCase())]);
    const dollars = parDollar(m.code) ? m.valeur / parDollar(m.code) : null;
    const sortie = [[m.code, m.valeur]];
    if (dollars != null) {
      for (const c of [local, 'XOF', 'USD']) {
        if (!c || !parDollar(c) || sortie.some(([d]) => (NOMS_MONNAIE[d] || d) === (NOMS_MONNAIE[c] || c))) continue;
        sortie.push([c, dollars * parDollar(c)]);
      }
      sortie.sort((a, b) => [local, 'XOF', 'USD'].indexOf(a[0]) - [local, 'XOF', 'USD'].indexOf(b[0]));
    }
    return sortie;
  }
  function ecrireMontant(v, code) {
    const f = (x, d) => x.toLocaleString(LANG === 'en' ? 'en-GB' : 'fr-FR', { maximumFractionDigits: d });
    const n = v >= 1e9 ? f(v / 1e9, 1) + (LANG === 'en' ? ' billion' : ' milliards') : v >= 1e6 ? f(v / 1e6, 1) + ' millions' : f(v, v >= 100 ? 0 : 2);
    return n + ' ' + (NOMS_MONNAIE[code] || code);
  }
  let taux = null, tauxDate = '', tauxLu = 0;
  async function lireTaux() {
    if (taux && Date.now() - tauxLu < 6 * 3600000) return;
    try {
      // Taux quotidiens du domaine public (CC0), servis par jsDelivr.
      const r = await fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json', { signal: AbortSignal.timeout(6000) });
      const d = r.ok ? await r.json() : null;
      if (d && d.usd && d.usd.xof) { taux = d.usd; tauxDate = d.date; tauxLu = Date.now(); }
    } catch (_) { /* sans taux : le montant d'origine seul */ }
  }
  function htmlMontants(texte, cy) {
    return extraireMontants(texte, cy).map((m) => '<span class="v3-montants">' + (m.produit ? ech(L(m.produit)) + ' : ' : '')
      + ech(convertir(m, cy, taux).map(([c, v], i) => (i ? '≈ ' : '') + ecrireMontant(v, c)).join(' · ')) + '</span>').join('');
  }

  // « Sans exception » (YORO, 25/12/2026) : tout ce qui peut toucher la sûreté du
  // pays. Un fait à niveau, une décision à impact ou un thème pratique ; seuls le
  // sport, les loisirs et le hors-sujet évident sortent. Aucune limite de nombre.
  function aImpact(a) {
    if (!a || a._estAgenda || horsBulletin(a.title)) return false;
    if (a.cat === 'sport' || a.cat === 'culture' || a.cat === 'people') return !!(a.level in RANG && estGrave(a.title));
    const pratique = themeProche(a.title);
    if (pratique || (typeof impactSurete === 'function' && impactSurete(a))) return true;
    return a.level in RANG && !(typeof horsSujetSurete === 'function' && horsSujetSurete(a));
  }
  // Le plus grave d'abord, puis ce qui cite la localité, puis le plus récent.
  function trierImpact(arts, noms) {
    const lieux = (noms || []).map(simple).filter((n) => n.length > 3);
    const rang = (a) => (a.level in RANG ? RANG[a.level] : 3);
    return arts.filter(aImpact).map((a) => {
      const ici = lieux.some((n) => simple(a.title).includes(n));
      const theme = themeProche(a.title) || (a.level === 'crit' ? 'Critique' : a.level === 'high' ? 'Élevé' : 'À suivre');
      return { a, theme, ici };
    }).sort((x, y) => (rang(x.a) - rang(y.a)) || (y.ici - x.ici) || ((y.a.pubDate || 0) - (x.a.pubDate || 0)));
  }
  // Les premiers en vue, tout le reste derrière « Tout voir ».
  const repli = (cle, items, n, emballer) => {
    const boite = (l) => (l.length ? (emballer ? emballer(l.join('')) : l.join('')) : '');
    return boite(items.slice(0, n)) + (items.length > n
      ? '<details class="v3-plus" data-k="' + cle + '"><summary>' + ech(L('Tout voir')) + ' (' + items.length + ')</summary>' + boite(items.slice(n)) + '</details>' : '');
  };
  // La traduction ne doit pas retarder le bloc : au-delà de 8 s, on affiche ce qui est lisible.
  const traduire = (titres) => Promise.race([preTraduireRapport(titres).catch(() => {}), new Promise((ok) => setTimeout(ok, 8000))]);
  const nomMedia = (a) => (a.primary && typeof srcName === 'function' ? srcName(a.primary) : '');
  const titreEcran = (a) => (LANG === 'fr' ? (titreLuPourDoublons(a) || a.title) : L(a.title));
  const carteFait = (x) => '<a class="v3-fait" style="border-left-color:' + (x.a.level === 'crit' ? COULEURS.rouge[0] : x.a.level === 'high' ? COULEURS.orange[0] : 'var(--b)')
    + '" target="_blank" rel="noopener noreferrer" href="' + ech(/^https?:/.test(x.a.url) ? x.a.url : '#') + '"><small>' + ech(x.pays ? x.pays + ' · ' : '') + (x.theme ? '<span class="v3-tag">' + ech(L(x.theme)) + '</span>' : '')
    + (x.a.pubDate ? ' · ' + jourCourt(new Date(x.a.pubDate).toISOString()) : '') + (nomMedia(x.a) ? ' · ' + ech(nomMedia(x.a)) : '') + '</small><strong>' + ech(titreEcran(x.a)) + '</strong>' + htmlMontants(x.a.title, x.a.cy) + '</a>';
  async function htmlProches() {
    const tete = '<h3>Autour de moi</h3>';
    if (!lieu) return tete + '<p class="v3-vide">' + ech(L('Touchez « Afficher ma ville » ou choisissez votre pays.')) + '</p>';
    if (!PAYS_INFO[lieuPays]) return tete + '<p class="v3-vide">' + ech(L("Hors d'Afrique : pas d'actus locales ici.")) + '</p>';
    // Sept jours : le prix du carburant ou une coupure annoncée ne changent pas toutes les heures.
    const arts = ALL.filter((a) => a.cy === lieuPays && (a.pubDate || 0) > Date.now() - 7 * JOUR);
    const liste = trierImpact(regrouperEvenements(arts, (a) => titreLuPourDoublons(a) || a.title), lieu.split(', '));
    await traduire(liste.map((x) => x.a.title));
    const essence = await htmlCarburant(lieuPays);
    const lisibles = liste.filter((x) => actuLisible(x.a) && x.a.url !== essence.url);
    const age = typeof _majDonneesTs !== 'undefined' && _majDonneesTs ? _majDonneesTs : 0;
    return tete + '<div class="v3-date">' + ech(PAYS_INFO[lieuPays].name) + (age ? ' · <span id="v3Age">' + ech(texteAge(age)) + '</span>' : '') + '</div>'
      + essence.html
      + (lisibles.length ? repli('proches', lisibles.map(carteFait), 8) : '<p class="v3-vide">' + ech(L('Rien de publié sur la sûreté de ce pays en ce moment.')) + '</p>');
  }
  const texteAge = (ts) => {
    const min = Math.max(0, Math.round((Date.now() - ts) / 60000));
    return (LANG === 'en' ? 'updated ' + (min < 60 ? min + ' min' : Math.round(min / 60) + ' h') + ' ago' : 'actualisé il y a ' + (min < 60 ? min + ' min' : Math.round(min / 60) + ' h'));
  };

  // ── Heure et lieu : la position n'est lue qu'à la demande de l'utilisateur.
  let lieu = '', lieuPays = '', lieuEtat = '', autoFait = false, horloge = null, tirage = 0, periodeDessinee = '', lieuLu = 0;
  const CLE_LIEU = 'sentiqs_ville_ok';
  const heureLocale = () => new Intl.DateTimeFormat(LANG === 'en' ? 'en-GB' : 'fr-FR', { hour: '2-digit', minute: '2-digit' }).format(new Date());
  // À défaut de ville : région, pays.
  const nomLieu = (d) => [d && d.locality, d && d.city].filter((x, i, t) => x && t.indexOf(x) === i).join(', ')
    || (d && (d.principalSubdivision || d.countryName)) || '';
  // Dernier lieu gardé ; sinon choix du pays.
  const CLE_DERNIER = 'sentiqs_lieu';
  let lieuManuel = false, lieuChoix = false;
  function garderLieu() { try { localStorage.setItem(CLE_DERNIER, JSON.stringify({ lieu, pays: lieuPays, manuel: lieuManuel })); } catch (_) { /* redemandé */ } }
  try {
    const d = JSON.parse(localStorage.getItem(CLE_DERNIER) || 'null');
    if (d && d.lieu) { lieu = String(d.lieu); lieuPays = String(d.pays || ''); lieuManuel = !!d.manuel; }
  } catch (_) { /* rien de gardé */ }
  function htmlChoix() {
    const pays = Object.keys(PAYS_INFO).map((c) => [c, PAYS_INFO[c].name]).sort((x, y) => x[1].localeCompare(y[1], 'fr'));
    return ' · <select class="v3-lieu" aria-label="' + ech(L('Choisir mon pays')) + '" onchange="SentiqV3.choisirLieuPays(this.value)"><option value="">' + ech(L('Choisir mon pays')) + '</option>'
      + pays.map(([c, n]) => '<option value="' + c + '">' + ech(L(n)) + '</option>').join('') + '</select> <button type="button" class="v3-lieu" onclick="SentiqV3.localiser(true)">' + ech(L('Ma position')) + '</button>';
  }
  function htmlLieu() {
    if (lieuEtat === 'attente') return ' · …';
    if (lieuChoix || (!lieu && (lieuEtat === 'echec' || lieuEtat === 'refus'))) return htmlChoix();
    if (lieu) return ' · <button type="button" class="v3-lieu" onclick="SentiqV3.changerLieu()">' + ech(lieu) + '</button>';
    return ' · <button type="button" class="v3-lieu" onclick="SentiqV3.localiser(true)">' + ech(L('Afficher ma ville')) + '</button>';
  }
  function changerLieu() { lieuChoix = true; dessinerLieu(); }
  async function choisirLieuPays(cy) {
    if (!PAYS_INFO[cy]) return;
    lieu = PAYS_INFO[cy].name; lieuPays = cy; lieuManuel = true; lieuChoix = false; lieuEtat = ''; lieuLu = Date.now();
    garderLieu();
    dessinerLieu();
    await remplirMatinee();
  }
  const dessinerLieu = () => { const z = document.getElementById('v3Lieu'); if (z) z.innerHTML = htmlLieu(); };
  const position = (opts) => new Promise((ok, ko) => navigator.geolocation.getCurrentPosition(ok, ko, opts));
  async function localiser(demande) {
    if (!navigator.geolocation) { lieuEtat = 'echec'; dessinerLieu(); return; }
    lieuChoix = false;
    lieuEtat = 'attente';
    dessinerLieu();
    try {
      const p = await position({ timeout: 10000, maximumAge: 3600000 })
        .catch((e) => { if (e && e.code === 1) throw e; return position({ enableHighAccuracy: true, timeout: 20000, maximumAge: 3600000 }); });
      // Deux décimales (environ 1 km) : assez pour la localité, rien de plus fin ne sort de l'appareil.
      const r = await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' + p.coords.latitude.toFixed(2)
        + '&longitude=' + p.coords.longitude.toFixed(2) + '&localityLanguage=' + (LANG === 'en' ? 'en' : 'fr'));
      const d = r.ok ? await r.json() : null;
      const nom = d ? nomLieu(d) : '';
      if (!nom) throw new Error('lieu inconnu');
      lieu = nom; lieuPays = d.countryCode || ''; lieuManuel = false; lieuEtat = '';
      garderLieu();
      try { localStorage.setItem(CLE_LIEU, '1'); } catch (_) { /* redemandé la prochaine fois */ }
    } catch (e) {
      // Un lieu déjà connu reste affiché ; demandé d'un geste, on propose le choix.
      lieuEtat = e && e.code === 1 ? 'refus' : 'echec';
      lieuChoix = !!demande;
    }
    lieuLu = Date.now();
    dessinerLieu();
    if (lieu) await remplirMatinee();
  }
  // Déjà accordé lors d'une visite précédente : la ville revient sans rien redemander.
  async function localiserSiAccorde() {
    if (autoFait) return;
    autoFait = true;
    try {
      if (lieuManuel || localStorage.getItem(CLE_LIEU) !== '1') return;
      if ((await navigator.permissions.query({ name: 'geolocation' })).state === 'granted') await localiser();
    } catch (_) { /* pas d'API permissions : le bouton reste */ }
  }
  // Les thématiques de « Envoyer à mon équipe » (YORO, 25/12/2026).
  const THEME_FAIT = { 'Transport': 'routes', 'Grève et manifestation': 'manifs', 'Carburant': 'eco', 'Prix': 'eco', 'Électricité et eau': 'eco', 'Santé': 'sante', 'Météo': 'sante' };
  const themeEvenement = (type) => (type === 'travaux' ? 'routes' : type === 'manifestation' ? 'manifs' : 'evenements');
  let aEnvoyer = null;
  // Un rendez-vous touché ouvre son article ; sans article, l'agenda.
  function htmlRdv(e) {
    const lien = /^https?:/.test(e.url || '');
    const ou = e.cys.length > 2 ? e.cys.length + ' ' + L('de mes pays') : e.cys.map((c) => PAYS_INFO[c].name).join(', ');
    const dedans = '<strong>' + ech(titreCourt(e.titre)) + '</strong><small>' + ech(ou) + ' · <b>' + ech(L(lien ? 'Lire l\'article' : 'Voir à l\'agenda')) + ' ›</b></small>';
    return lien ? '<a class="v3-rdv" target="_blank" rel="noopener noreferrer" href="' + ech(e.url) + '">' + dedans + '</a>'
      : '<button type="button" class="v3-rdv" onclick="switchView(\'agenda\', document.querySelector(\'[data-view=agenda]\'))">' + dedans + '</button>';
  }
  const htmlPuce = (n) => '<button type="button" onclick="ouvrirVuePays(\'' + n.cy + '\')"><span>' + ech(PAYS_INFO[n.cy].name) + '</span>' + pastille(n.cle) + '</button>';
  // Les quatre chiffres du poste de commandement : toucher un chiffre déplie
  // juste dessous ce qu'il compte, chaque ligne cliquable (YORO, 25/12/2026).
  let postes = {}, posteOuvert = '';
  function htmlPoste(lus, niveaux, venir) {
    const dans48h = new Date(Date.now() + 2 * JOUR).toISOString().slice(0, 10);
    const bloc = (h) => (h ? '<div class="v3-bloc v3-venir">' + h + '</div>' : '');
    const critiques = lus.filter((x) => x.a.level === 'crit');
    const alerte = niveaux.filter((n) => n.cle === 'rouge' || n.cle === 'marron');
    const bientot = venir.filter((e) => e.date <= dans48h);
    const travaux = venir.filter((e) => e.type === 'travaux'), transport = lus.filter((x) => x.theme === 'Transport');
    const rdvs = (l) => bloc(l.map((e) => '<h4 class="v3-jour">' + ech(jourLong(e.date)) + '</h4>' + htmlRdv(e)).join(''));
    postes = {
      crit: ['Faits critiques', critiques.length, critiques.map(carteFait).join('')],
      alerte: ['Pays en alerte', alerte.length, alerte.length ? '<div class="v3-pays">' + alerte.map(htmlPuce).join('') + '</div>' : ''],
      h48: ['Événements 48 h', bientot.length, rdvs(bientot)],
      routes: ['Routes à suivre', travaux.length + transport.length, transport.map(carteFait).join('') + rdvs(travaux)],
    };
    const kpi = (cle, chaud) => '<button type="button" class="v3-kpi' + (chaud && postes[cle][1] ? ' chaud' : '') + '" data-poste="' + cle + '" aria-controls="v3Liste" aria-expanded="false" onclick="SentiqV3.voir(\'' + cle + '\')"><b>' + postes[cle][1] + '</b>' + ech(L(postes[cle][0])) + '</button>';
    return '<div class="v3-poste">' + kpi('crit', true) + kpi('alerte', true) + kpi('h48') + kpi('routes') + '</div><div id="v3Liste" class="v3-liste" hidden></div>';
  }
  function dessinerPoste() {
    const z = document.getElementById('v3Liste'), p = postes[posteOuvert];
    document.querySelectorAll('[data-poste]').forEach((b) => b.setAttribute('aria-expanded', String(b.dataset.poste === posteOuvert)));
    if (!z) return;
    z.hidden = !p;
    z.innerHTML = p ? '<div class="v3-tete"><strong>' + ech(L(p[0])) + ' (' + p[1] + ')</strong><button type="button" class="v3-lien" onclick="SentiqV3.voir(\'\')">' + ech(L('Fermer')) + '</button></div>'
      + (p[2] || '<p class="v3-vide">' + ech(L('Rien à signaler pour vos pays.')) + '</p>') : '';
  }
  function voir(cle) {
    posteOuvert = cle === posteOuvert ? '' : cle;
    dessinerPoste();
    const z = document.getElementById('v3Liste');
    if (posteOuvert && z) z.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  // Le menu d'envoi et ses formats ne sont chargés qu'au premier toucher.
  async function envoyerEquipe(ev) {
    ev.stopPropagation();
    const bouton = ev.currentTarget;
    try { (await chargerScriptLocal('js/envoi-equipe.js', 'SentiqEnvoi')).ouvrir(bouton, aEnvoyer); } catch (e) { console.error(e); _toastRapide(L('Envoi indisponible : vérifiez la connexion.'), 'ti-alert-triangle'); }
  }
  async function remplirMatinee() {
    const el = document.getElementById('v3Matinee');
    if (!el) return;
    try {
      await dessinerMatinee(el);
    } catch (e) {
      console.error('[Ma matinée]', e);
      el.innerHTML = '<p class="v3-vide">' + ech(L('Ce bloc n\'a pas pu s\'afficher.')) + '</p><button type="button" class="v3-principal" onclick="SentiqV3.remplirMatinee()">' + ech(L('Réessayer')) + '</button>';
    }
  }
  // OODA, « Décider » : trois actions au plus, tirées des seuls incidents graves.
  function decider(faits) {
    const R = window.SentiqReperes, ordre = new Map();
    if (!R) return [];
    faits.forEach(({ a }) => {
      if ((a.level !== 'crit' && a.level !== 'high') || (typeof actuFaitLeNiveau === 'function' && !actuFaitLeNiveau(a))) return;
      const tr = (a.tr && a.tr.fr) || {};
      const cle = R.enjeuxSurete({ titre: a.title, titreFr: tr.t, resume: a.analysis, resumeFr: tr.s, cat: a.cat }).cle;
      if (!R.ACTIONS[cle]) return;
      if (!ordre.has(cle)) ordre.set(cle, new Set());
      ordre.get(cle).add(a.cy);
    });
    return [...ordre].slice(0, 3).map(([cle, cys]) => ({ cys: [...cys], action: (LANG === 'en' ? R.ACTIONS_EN : R.ACTIONS)[cle] }));
  }
  function htmlDecider(actions, muets, calmes) {
    const en = LANG === 'en', noms = (cys) => cys.map((c) => paysPartage(c).name).join(', ');
    const parPays = new Map(); // un groupe de pays, une ligne
    actions.forEach((x) => { const k = noms(x.cys); parPays.set(k, (parPays.get(k) || []).concat(x.action)); });
    return '<h3>' + (en ? 'Decide: what to do now' : 'Décider : à faire maintenant') + '</h3>'
      + (actions.length ? '<ul class="v3-bloc">' + [...parPays].map(([k, l]) => '<li><b>' + ech(k) + '</b> : ' + ech(l.join(' ')) + '</li>').join('') + '</ul>' : '')
      + (calmes.length ? '<p class="v3-vide">' + ech(noms(calmes)) + (en ? ': no serious incident published. Keep your usual precautions.' : ' : aucun incident grave publié. Gardez vos précautions habituelles.') + '</p>' : '')
      + (muets.length ? '<p class="v3-vide">' + (en ? 'No recent news for ' : 'Aucune actu récente pour ') + ech(noms(muets)) + (en ? '. That does not mean it is calm.' : '. Cela ne veut pas dire que c’est calme.') + '</p>' : '');
  }

  async function dessinerMatinee(el) {
    const moi = ++tirage;
    await lireTaux();
    const moment = periode(new Date().getHours());
    periodeDessinee = moment.cle;
    const tard = moment.cle === 'soir' || moment.cle === 'nuit';
    const pays = mesPays();
    const depuis = Date.now() - FENETRE_ACTUALITE_MS;
    const faits = trierImpact(pays.flatMap((cy) => regrouperEvenements(ALL.filter((a) => a.cy === cy && (a.pubDate || 0) > depuis), (a) => titreLuPourDoublons(a) || a.title)));
    faits.forEach((x) => { x.pays = PAYS_INFO[x.a.cy].name; });
    await traduire(faits.map((x) => x.a.title));
    const lus = faits.filter((x) => actuLisible(x.a));
    // Le soir et la nuit, ce qui arrive commence demain.
    const aujourdhui = new Date().toISOString().slice(0, 10);
    const paysVenir = PAYS_INFO[lieuPays] && !pays.includes(lieuPays) ? pays.concat(lieuPays) : pays;
    const venir = fusionnerVenir((await Promise.all(paysVenir.map((cy) => aVenirPays(cy, 30).catch(() => []).then((l) => l.map((e) => Object.assign({ cy }, e)))))).flat())
      .filter((e) => !tard || e.date > aujourdhui);
    const proches = await htmlProches().catch((e) => { console.error(e); return ''; });
    const date = new Intl.DateTimeFormat(LANG === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
    const niveaux = pays.map((cy) => ({ cy, cle: calcAlertScore(cy).key }));
    const actions = decider(lus), muets = pays.filter((cy) => !faits.some((f) => f.a.cy === cy));
    const calmes = pays.filter((cy) => !muets.includes(cy) && !actions.some((x) => x.cys.includes(cy)));
    // Ce que « Envoyer à mon équipe » transmet : ce que l'accueil montre.
    aEnvoyer = {
      lang: typeof LANG !== 'undefined' && LANG === 'en' ? 'en' : 'fr', date,
      niveaux: niveaux.map((n) => ({ cy: n.cy, pays: paysPartage(n.cy).name, niveau: L(NIV[n.cle].label), fond: COULEURS[n.cle][0] })),
      faits: lus.slice(0, 40).map((f) => ({ cy: f.a.cy, theme: THEME_FAIT[f.theme] || 'securite', pays: paysPartage(f.a.cy).name, niveau: L(f.a.level === 'crit' ? 'Critique' : f.a.level === 'high' ? 'Élevé' : 'À suivre'), date: f.a.pubDate ? new Date(f.a.pubDate).toISOString().slice(0, 10) : '', titre: titreEcran(f.a), media: nomMedia(f.a), url: safeUrl(articleLienDirect(f.a), f.a.title) })),
      actions: actions.map((x) => ({ cys: x.cys, pays: x.cys.map((c) => paysPartage(c).name).join(', '), action: x.action })),
      venir: venir.slice(0, 80).map((e) => ({ date: e.date, titre: titreCourt(e.titre), theme: themeEvenement(e.type), cys: e.cys, pays: e.cys.map((c) => paysPartage(c).name).join(', ') })),
    };
    if (moi !== tirage) return; // un choix plus récent est en cours de dessin
    const options = Object.keys(PAYS_INFO).sort((a, b) => PAYS_INFO[a].name.localeCompare(PAYS_INFO[b].name, 'fr'))
      .map((c) => '<label><input type="checkbox" value="' + c + '"' + (pays.includes(c) ? ' checked' : pays.length >= MAX_PAYS ? ' disabled' : '') + '> ' + ech(PAYS_INFO[c].name) + '</label>').join('');
    // La liste reste ouverte, au même endroit, pendant qu'on coche plusieurs pays.
    const liste = el.querySelector('.v3-choix');
    const ouverte = !!(liste && liste.open), defile = ouverte ? liste.lastElementChild.scrollTop : 0;
    const depliees = [...el.querySelectorAll('details.v3-plus[open]')].map((d) => d.dataset.k);
    el.innerHTML = '<h2 class="v3-titre">' + ech(L(moment.titre)) + '</h2><div class="v3-date"><span>' + ech(date) + '</span> · <span id="v3Heure">' + heureLocale() + '</span><span id="v3Lieu">' + htmlLieu() + '</span></div>'
      + htmlPoste(lus, niveaux, venir)
      + '<div class="v3-actions"><button type="button" class="v3-principal" onclick="SentiqV3.envoyerEquipe(event)">Envoyer à mon équipe</button>'
      + '<button type="button" class="v3-action" onclick="switchView(\'agenda\', document.querySelector(\'[data-view=agenda]\'))">Agenda</button>'
      + '<button type="button" class="v3-action" onclick="switchView(\'flux\', document.querySelector(\'[data-view=flux]\'))">Flux</button></div>'
      + '<div class="v3-pays">' + niveaux.map(htmlPuce).join('') + '</div>'
      + '<details class="v3-choix"' + (ouverte ? ' open' : '') + '><summary>Choisir mes pays (10 au plus)</summary><div onchange="SentiqV3.choisirMesPays(this.querySelectorAll(\'input\'))">' + options + '</div></details>'
      + proches
      + htmlDecider(actions, muets, calmes)
      + '<h3>À retenir</h3>' + (lus.length ? repli('retenir', lus.map(carteFait), 5)
        : '<p class="v3-vide">Aucun fait publié pour ces pays dans la fenêtre. Ce n\'est pas forcément le calme.</p>')
      + (venir.length ? '<h3>' + (tard ? 'Demain et après' : 'À venir') + '</h3>' + repli('venir', venir.map((e, k) => (k && venir[k - 1].date === e.date ? '' : '<h4 class="v3-jour">' + ech(jourLong(e.date)) + '</h4>')
        + htmlRdv(e)), 5, (h) => '<div class="v3-bloc v3-venir">' + h + '</div>') : '')
      + (taux ? '<p class="v3-vide">' + ech(L('Conversions au taux indicatif du')) + ' ' + jourCourt(tauxDate) + '</p>' : '');
    dessinerPoste();
    if (ouverte) el.querySelector('.v3-choix').lastElementChild.scrollTop = defile;
    depliees.forEach((k) => { const d = el.querySelector('details.v3-plus[data-k="' + k + '"]'); if (d) d.open = true; });
    // Toutes les 30 s : l'heure et l'âge des données ; nouveau bloc quand le moment
    // de la journée change ; position relue toutes les 10 min si elle est accordée.
    if (!horloge) horloge = setInterval(() => {
      if (document.hidden) return;
      const h = document.getElementById('v3Heure');
      if (h) h.textContent = heureLocale();
      const age = document.getElementById('v3Age');
      if (age && typeof _majDonneesTs !== 'undefined' && _majDonneesTs) age.textContent = texteAge(_majDonneesTs);
      if (lieu && !lieuManuel && Date.now() - lieuLu > 600000) localiser();
      else if (periode(new Date().getHours()).cle !== periodeDessinee) remplirMatinee();
    }, 30000);
    localiserSiAccorde();
  }

  // ── Fiche pays : « Que faire ».
  function htmlQueFaire(cy, cle) {
    const m = MESURES[cle];
    if (!m) return '';
    const bloc = [['expatries', 'Expatriés'], ['locaux', 'Personnel local'], ['installations', 'Sites'], ['vehicules', 'Véhicules']]
      .map(([k, n]) => '<div class="v3-bloc"><strong>' + n + '</strong><ul>' + m[k].map((x) => '<li>' + ech(L(x)) + '</li>').join('') + '</ul></div>').join('');
    return bloc + '<button type="button" class="v3-crise-btn" onclick="SentiqV3.ouvrirModeCrise(\'' + cy + '\')"><i class="ti ti-urgent" aria-hidden="true"></i> Ouvrir le mode crise</button>';
  }

  // ── Mode crise : réflexes, appels, main courante. Tout reste sur l'appareil.
  const REFLEXES = ['Confirmer le fait (deuxième source ou témoin)', 'Rendre compte : qui, quoi, où, quand', 'Suspendre les sorties du personnel', 'Vérifier que chacun est en sécurité', 'Fermer les accès au site', 'Fixer le prochain point de situation'];
  const cleCrise = (cy) => 'sentiqs_crise_' + cy;
  const lireCrise = (cy) => { try { return Object.assign({ faits: [], notes: [] }, JSON.parse(localStorage.getItem(cleCrise(cy)) || '{}')); } catch (_) { return { faits: [], notes: [] }; } };
  const garderCrise = (cy, c) => { try { localStorage.setItem(cleCrise(cy), JSON.stringify(c)); } catch (_) { /* non mémorisé */ } };
  const heure = (ms) => new Date(ms).toISOString().slice(11, 16) + ' UTC';
  function texteCrise(cy) {
    const c = lireCrise(cy);
    return 'SentiqS — main courante, ' + PAYS_INFO[cy].name + '\n' + c.notes.map((n) => new Date(n.ms).toISOString().slice(0, 10) + ' ' + heure(n.ms) + ' — ' + n.texte).join('\n')
      + '\nRéflexes faits : ' + (c.faits.map((i) => REFLEXES[i]).join(' ; ') || 'aucun');
  }
  function dessinerCrise(cy) {
    const el = document.getElementById('v3Crise');
    if (!el) return;
    const c = lireCrise(cy);
    const secours = (typeof URGENCES_PAYS !== 'undefined' && URGENCES_PAYS[cy] && URGENCES_PAYS[cy].groupes[0]) || null;
    el.innerHTML = '<div class="v3-crise-tete"><strong>Mode crise · ' + ech(PAYS_INFO[cy].name) + '</strong><button type="button" onclick="SentiqV3.fermerModeCrise()" aria-label="Fermer">&times;</button></div><div class="v3-crise-corps">'
      + '<h3>Réflexes</h3>' + REFLEXES.map((r, i) => '<label class="v3-reflexe"><input type="checkbox"' + (c.faits.includes(i) ? ' checked' : '') + ' onchange="SentiqV3.cocher(\'' + cy + '\',' + i + ',this.checked)"><span>' + ech(r) + '</span></label>').join('')
      + '<h3>Appeler</h3>' + (secours ? '<div class="v3-appels">' + secours.lignes.map((l) => '<a href="tel:' + ech(l[2][0].replace(/ /g, '')) + '"><span>' + ech(l[0]) + '</span><b>' + ech(l[2][0]) + '</b></a>').join('') + '</div>' : '<p class="v3-vide">Pas encore de numéro d\'urgence vérifié pour ce pays.</p>')
      + '<button type="button" class="v3-securite" onclick="envoyerJeSuisEnSecurite(PAYS_INFO[\'' + cy + '\'].name)">« Je suis en sécurité »</button>'
      + '<h3>Main courante</h3><textarea id="v3Note" rows="2" maxlength="500" placeholder="Qui, quoi, où"></textarea><button type="button" class="v3-principal" onclick="SentiqV3.noter(\'' + cy + '\')">Noter avec l\'heure</button>'
      + (c.notes.length ? '<ol class="v3-bloc">' + c.notes.map((n) => '<li><b>' + heure(n.ms) + '</b> ' + ech(n.texte) + '</li>').join('') + '</ol>' : '<p class="v3-vide">Rien de noté.</p>')
      + '<a class="v3-principal" target="_blank" rel="noopener" onclick="this.href=\'https://wa.me/?text=\'+encodeURIComponent(SentiqV3.texteCrise(\'' + cy + '\'))" href="https://wa.me/">Envoyer la main courante</a>'
      + '<button type="button" class="v3-lien" onclick="SentiqV3.effacerCrise(\'' + cy + '\')">Nouvelle crise (effacer)</button></div>';
  }
  function ouvrirModeCrise(cy) {
    fermerModeCrise();
    const el = document.createElement('div');
    el.id = 'v3Crise'; el.className = 'v3-crise'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Mode crise');
    document.body.appendChild(el);
    dessinerCrise(cy);
    el.querySelector('button').focus();
  }
  const fermerModeCrise = () => { const el = document.getElementById('v3Crise'); if (el) el.remove(); };
  function cocher(cy, i, oui) {
    const c = lireCrise(cy);
    c.faits = c.faits.filter((x) => x !== i).concat(oui ? [i] : []);
    garderCrise(cy, c);
  }
  function noter(cy) {
    const t = (document.getElementById('v3Note').value || '').trim();
    if (!t) return;
    const c = lireCrise(cy);
    c.notes.push({ ms: Date.now(), texte: t.slice(0, 500) });
    garderCrise(cy, c);
    dessinerCrise(cy);
  }
  function effacerCrise(cy) {
    if (!confirm('Effacer la main courante et les réflexes cochés de ce pays ?')) return;
    garderCrise(cy, { faits: [], notes: [] });
    dessinerCrise(cy);
  }

  const api = { extraireMontants, convertir, estCarburant, majCarburant, periode, themeProche, aImpact, trierImpact, fusionnerVenir, titreCourt, dedoublonnerAgenda, envoyerEquipe, voir, mesPays, nomLieu, localiser, changerLieu, choisirLieuPays, estGrave, horsBulletin, memeEvenement, regrouperEvenements, fusionnerEntrePays, bilans, trierFaits, GRILLE, faitsPays, aVenirPays, htmlTuiles, choisirPays, remplirMatinee, choisirMesPays, htmlQueFaire, ouvrirModeCrise, fermerModeCrise, cocher, noter, effacerCrise, texteCrise };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.SentiqV3 = api;
})(typeof window !== 'undefined' ? window : globalThis);

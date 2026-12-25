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
  const PAS_UN_LIEU = new Set(('les des une dans pour avec apres selon plus deux trois cinq inondations inondation incendie accident effondrement naufrage fortes pluies morts bilan provisoire afrique drame grave nouveau violent terrible route floods flood fire killed dead heavy rains least').split(' '));
  // Six premières lettres : « Kinshassa » et « Kinshasa » sont le même lieu.
  const lieux = (titre) => (String(titre).match(/(?<![\wÀ-ÿ])[A-ZÉÈ][a-zà-ÿ]{3,}/g) || []).map(sansAccents).filter((m) => !PAS_UN_LIEU.has(m)).map((m) => m.slice(0, 6));
  function memeEvenement(a, b, titreLu) {
    if (!a.cy || a.cy !== b.cy || Math.abs((a.pubDate || 0) - (b.pubDate || 0)) > 2 * JOUR) return false;
    const ta = titreLu(a), tb = titreLu(b);
    const fam = FAMILLES.find((f) => f.test(sansAccents(ta)));
    if (!fam || !fam.test(sansAccents(tb))) return false;
    const pays = sansAccents((typeof PAYS_INFO !== 'undefined' && PAYS_INFO[a.cy] && PAYS_INFO[a.cy].name) || '');
    const lb = new Set(lieux(tb));
    return lieux(ta).some((l) => lb.has(l) && !pays.split(' ').some((p) => p.startsWith(l)));
  }
  // Le représentant garde sa place dans la liste ; les autres se rangent sous lui.
  function regrouperEvenements(arts, titreLu) {
    const lu = titreLu || ((a) => a.title);
    const groupes = [];
    (arts || []).forEach((a) => {
      const g = groupes.find((x) => memeEvenement(x.tete, a, lu));
      if (g) g.autres.push(a); else groupes.push({ tete: a, autres: [] });
    });
    return groupes.map((g) => (g.autres.length ? Object.assign({}, g.tete, { _groupe: g.autres }) : g.tete));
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
  // Annonces tirées de l'actu sans enjeu de sûreté (25/12/2026, demande de YORO).
  // Le calendrier (fêtes, jours fériés, grands rassemblements) reste entier.
  const TYPES_LOISIRS = ['concert', 'festival', 'foire', 'colloque', 'seminaire', 'sportif', 'ceremonie'];
  const MOTS_LOISIRS = /concert|festival|championnat|tournoi|\bmatch\b|judo|foot(ball)?\b|\bgala\b|spectacle|arbre de no[eë]l|c[eé]l[eè]bre la naissance/i;
  function aVenirUtile(e) {
    return !!e && (!!e._calendrier || (!TYPES_LOISIRS.includes(e.type) && !MOTS_LOISIRS.test(e.title || '')));
  }
  async function aVenirPays(cy, jours) {
    let liste = [];
    try { liste = await agendaComplet(); } catch (_) { return []; }
    const debut = new Date(); debut.setHours(0, 0, 0, 0);
    const fin = debut.getTime() + (jours || 7) * JOUR;
    const vus = new Set();
    const proches = liste.filter((e) => aVenirUtile(e) && e.status !== 'acheve' && ((e._pays && e._pays.includes(cy)) || agendaMatchesCy(e, cy)))
      .map((e) => ({ ts: _agendaTs(e), titre: e.title }))
      .filter((e) => e.ts >= debut.getTime() && e.ts <= fin)
      .sort((a, b) => a.ts - b.ts);
    await preTraduireRapport(proches.map((e) => e.titre));
    return proches.map((e) => ({ date: new Date(e.ts).toISOString().slice(0, 10), titre: L(e.titre) }))
      .filter((e) => { const c = e.date + e.titre; if (vus.has(c) || /^(Traduction en cours|Translating)/i.test(e.titre)) return false; vus.add(c); return true; })
      .slice(0, 4);
  }
  // La même date et le même titre chez plusieurs pays : une seule ligne.
  function fusionnerVenir(liste) {
    const par = new Map();
    liste.forEach((e) => {
      const c = e.date + e.titre;
      if (!par.has(c)) par.set(c, { date: e.date, titre: e.titre, cys: [] });
      if (!par.get(c).cys.includes(e.cy)) par.get(c).cys.push(e.cy);
    });
    return [...par.values()].sort((a, b) => a.date.localeCompare(b.date));
  }
  const court = (t) => (t.length > 90 ? t.slice(0, 87).replace(/\s+\S*$/, '') + '…' : t);
  const jourCourt = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7);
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
  // Les actus qui citent la localité d'abord, puis le carburant, puis le plus récent ;
  // deux par thème au plus, six en tout.
  function trierProches(arts, noms) {
    const lieux = (noms || []).map(simple).filter((n) => n.length > 3);
    const par = {};
    return arts.map((a) => {
      const t = simple(a.title);
      const ici = lieux.some((n) => t.includes(n));
      const theme = themeProche(a.title) || (a.level === 'crit' || a.level === 'high' ? 'Sécurité' : '') || (ici ? 'Sur place' : '');
      return { a, theme, ici };
    }).filter((x) => x.theme)
      .sort((x, y) => (y.ici - x.ici) || ((y.theme === 'Carburant') - (x.theme === 'Carburant')) || ((y.a.pubDate || 0) - (x.a.pubDate || 0)))
      .filter((x) => (par[x.theme] = (par[x.theme] || 0) + 1) <= 2)
      .slice(0, 6);
  }
  async function htmlProches() {
    const tete = '<h3>Autour de moi</h3>';
    if (!lieu) return tete + '<p class="v3-vide">' + ech(L('Touchez « Afficher ma ville » pour voir les actus autour de vous.')) + '</p>';
    if (!PAYS_INFO[lieuPays]) return tete + '<p class="v3-vide">' + ech(L("Hors d'Afrique : pas d'actus locales ici.")) + '</p>';
    // Sept jours : le prix du carburant ou une coupure annoncée ne changent pas toutes les heures.
    const arts = ALL.filter((a) => a.cy === lieuPays && !a._estAgenda && (a.pubDate || 0) > Date.now() - 7 * JOUR
      && a.cat !== 'sport' && a.cat !== 'culture' && !horsBulletin(a.title));
    const uniques = regrouperEvenements(arts, (a) => titreLuPourDoublons(a) || a.title);
    const liste = trierProches(uniques, lieu.split(', '));
    if (liste.length < 4) {
      const deja = new Set(liste.map((x) => x.a));
      // Le complément ne reprend ni fêtes, ni homélies, ni conseils de la maison.
      uniques.filter((a) => !deja.has(a) && !horsSujetSurete(a) && !/no[eë]l|r[ée]veillon|f[êe]tes? de fin|hom[ée]lie|\bmesse\b|les gestes|astuces|recette/i.test(a.title)).sort((a, b) => (b.pubDate || 0) - (a.pubDate || 0))
        .slice(0, 4 - liste.length).forEach((a) => liste.push({ a, theme: 'Actualité' }));
    }
    await preTraduireRapport(liste.map((x) => x.a.title));
    const lisibles = liste.filter((x) => actuLisible(x.a));
    const titre = (a) => (LANG === 'fr' ? (titreLuPourDoublons(a) || a.title) : L(a.title));
    const age = typeof _majDonneesTs !== 'undefined' && _majDonneesTs ? _majDonneesTs : 0;
    return tete + '<div class="v3-date">' + ech(PAYS_INFO[lieuPays].name) + (age ? ' · <span id="v3Age">' + ech(texteAge(age)) + '</span>' : '') + '</div>'
      + lisibles.map((x) => '<a class="v3-fait" style="border-left-color:var(--b)" target="_blank" rel="noopener noreferrer" href="' + ech(/^https?:/.test(x.a.url) ? x.a.url : '#') + '"><small>' + ech(L(x.theme)) + ' · ' + jourCourt(new Date(x.a.pubDate).toISOString()) + '</small><strong>' + ech(titre(x.a)) + '</strong></a>').join('')
      + (lisibles.some((x) => x.theme === 'Carburant') ? '' : '<p class="v3-vide">' + ech(L('Carburant : aucune actu publiée en ce moment.')) + '</p>');
  }
  const texteAge = (ts) => {
    const min = Math.max(0, Math.round((Date.now() - ts) / 60000));
    return (LANG === 'en' ? 'updated ' + (min < 60 ? min + ' min' : Math.round(min / 60) + ' h') + ' ago' : 'actualisé il y a ' + (min < 60 ? min + ' min' : Math.round(min / 60) + ' h'));
  };

  // ── Heure et lieu : la position n'est lue qu'à la demande de l'utilisateur.
  let lieu = '', lieuPays = '', lieuEtat = '', autoFait = false, horloge = null, tirage = 0, periodeDessinee = '', lieuLu = 0;
  const CLE_LIEU = 'sentiqs_ville_ok';
  const heureLocale = () => new Intl.DateTimeFormat(LANG === 'en' ? 'en-GB' : 'fr-FR', { hour: '2-digit', minute: '2-digit' }).format(new Date());
  const nomLieu = (d) => [d && d.locality, d && d.city].filter((x, i, t) => x && t.indexOf(x) === i).join(', ');
  function htmlLieu() {
    if (lieu) return ' · ' + ech(lieu);
    if (lieuEtat === 'attente') return ' · …';
    const bouton = ' · <button type="button" class="v3-lieu" onclick="SentiqV3.localiser()">';
    if (lieuEtat === 'refus') return ' · ' + ech(L('Localisation non autorisée'));
    return bouton + ech(L(lieuEtat === 'echec' ? 'Ville introuvable, réessayer' : 'Afficher ma ville')) + '</button>';
  }
  const dessinerLieu = () => { const z = document.getElementById('v3Lieu'); if (z) z.innerHTML = htmlLieu(); };
  async function localiser() {
    if (!navigator.geolocation) return;
    lieuEtat = 'attente';
    dessinerLieu();
    try {
      const p = await new Promise((ok, ko) => navigator.geolocation.getCurrentPosition(ok, ko, { timeout: 15000, maximumAge: 600000 }));
      // Deux décimales (environ 1 km) : assez pour la localité, rien de plus fin ne sort de l'appareil.
      const r = await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' + p.coords.latitude.toFixed(2)
        + '&longitude=' + p.coords.longitude.toFixed(2) + '&localityLanguage=' + (LANG === 'en' ? 'en' : 'fr'));
      const d = r.ok ? await r.json() : null;
      lieu = d ? nomLieu(d) : '';
      lieuPays = (d && d.countryCode) || '';
      lieuLu = Date.now();
      lieuEtat = lieu ? '' : 'echec';
      if (lieu) try { localStorage.setItem(CLE_LIEU, '1'); } catch (_) { /* redemandé la prochaine fois */ }
    } catch (e) {
      lieuEtat = e && e.code === 1 ? 'refus' : 'echec';
    }
    dessinerLieu();
    if (lieu) await remplirMatinee();
  }
  // Déjà accordé lors d'une visite précédente : la ville revient sans rien redemander.
  async function localiserSiAccorde() {
    if (autoFait) return;
    autoFait = true;
    try {
      if (localStorage.getItem(CLE_LIEU) !== '1') return;
      if ((await navigator.permissions.query({ name: 'geolocation' })).state === 'granted') await localiser();
    } catch (_) { /* pas d'API permissions : le bouton reste */ }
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
  async function dessinerMatinee(el) {
    const moi = ++tirage;
    const moment = periode(new Date().getHours());
    periodeDessinee = moment.cle;
    const tard = moment.cle === 'soir' || moment.cle === 'nuit';
    const pays = mesPays();
    const faits = pays.flatMap((cy) => faitsPays(cy).filter((a) => a.level !== 'mod' && estGrave(titreLuPourDoublons(a) || a.title)).slice(0, 3))
      .sort((x, y) => (RANG[x.level] - RANG[y.level]) || ((y.pubDate || 0) - (x.pubDate || 0))).slice(0, 3);
    await preTraduireRapport(faits.map((a) => a.title)).catch(() => {});
    // Le soir et la nuit, ce qui arrive commence demain.
    const aujourdhui = new Date().toISOString().slice(0, 10);
    const venir = fusionnerVenir((await Promise.all(pays.map((cy) => aVenirPays(cy, 7).catch(() => []).then((l) => l.map((e) => Object.assign({ cy }, e)))))).flat())
      .filter((e) => !tard || e.date > aujourdhui).slice(0, 3);
    const proches = await htmlProches().catch((e) => { console.error(e); return ''; });
    const titre = (a) => (LANG === 'fr' ? (titreLuPourDoublons(a) || a.title) : L(a.title));
    const date = new Intl.DateTimeFormat(LANG === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
    const niveaux = pays.map((cy) => ({ cy, cle: calcAlertScore(cy).key }));
    const message = 'SentiqS — ' + date + '\n' + niveaux.map((n) => PAYS_INFO[n.cy].name + ' : ' + NIV[n.cle].label).join('\n')
      + '\n\n' + faits.map((a, i) => (i + 1) + '. ' + PAYS_INFO[a.cy].name + ' — ' + titre(a)).join('\n');
    if (moi !== tirage) return; // un choix plus récent est en cours de dessin
    const options = Object.keys(PAYS_INFO).sort((a, b) => PAYS_INFO[a].name.localeCompare(PAYS_INFO[b].name, 'fr'))
      .map((c) => '<label><input type="checkbox" value="' + c + '"' + (pays.includes(c) ? ' checked' : pays.length >= MAX_PAYS ? ' disabled' : '') + '> ' + ech(PAYS_INFO[c].name) + '</label>').join('');
    // La liste reste ouverte, au même endroit, pendant qu'on coche plusieurs pays.
    const liste = el.querySelector('.v3-choix');
    const ouverte = !!(liste && liste.open), defile = ouverte ? liste.lastElementChild.scrollTop : 0;
    el.innerHTML = '<h2 class="v3-titre">' + ech(L(moment.titre)) + '</h2><div class="v3-date"><span>' + ech(date) + '</span> · <span id="v3Heure">' + heureLocale() + '</span><span id="v3Lieu">' + htmlLieu() + '</span></div>'
      + '<div class="v3-pays">' + niveaux.map((n) => '<button type="button" onclick="ouvrirVuePays(\'' + n.cy + '\')"><span>' + ech(PAYS_INFO[n.cy].name) + '</span>' + pastille(n.cle) + '</button>').join('') + '</div>'
      + '<details class="v3-choix"' + (ouverte ? ' open' : '') + '><summary>Choisir mes pays (10 au plus)</summary><div onchange="SentiqV3.choisirMesPays(this.querySelectorAll(\'input\'))">' + options + '</div></details>'
      + proches
      + '<h3>À retenir</h3>' + (faits.length ? faits.map((a) => '<button type="button" class="v3-fait" style="border-left-color:' + COULEURS[calcAlertScore(a.cy).key][0] + '" onclick="ouvrirVuePays(\'' + a.cy + '\')"><small>' + ech(PAYS_INFO[a.cy].name) + '</small><strong>' + ech(titre(a)) + '</strong></button>').join('')
        : '<p class="v3-vide">Aucun fait grave publié pour ces pays dans la fenêtre. Ce n\'est pas forcément le calme.</p>')
      + (venir.length ? '<h3>' + (tard ? 'Demain et après' : 'À venir') + '</h3><ul class="v3-bloc">' + venir.map((e) => '<li><b>' + jourCourt(e.date) + '</b> ' + ech(court(e.titre)) + ' · ' + ech(e.cys.length > 2 ? e.cys.length + ' ' + L('de mes pays') : e.cys.map((c) => PAYS_INFO[c].name).join(', ')) + '</li>').join('') + '</ul>' : '')
      + '<a class="v3-principal" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(message) + '">Envoyer à mon équipe</a>';
    if (ouverte) el.querySelector('.v3-choix').lastElementChild.scrollTop = defile;
    // Toutes les 30 s : l'heure et l'âge des données ; nouveau bloc quand le moment
    // de la journée change ; position relue toutes les 10 min si elle est accordée.
    if (!horloge) horloge = setInterval(() => {
      if (document.hidden) return;
      const h = document.getElementById('v3Heure');
      if (h) h.textContent = heureLocale();
      const age = document.getElementById('v3Age');
      if (age && typeof _majDonneesTs !== 'undefined' && _majDonneesTs) age.textContent = texteAge(_majDonneesTs);
      if (lieu && Date.now() - lieuLu > 600000) localiser();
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

  const api = { periode, themeProche, trierProches, fusionnerVenir, aVenirUtile, nomLieu, localiser, estGrave, horsBulletin, memeEvenement, regrouperEvenements, bilans, trierFaits, GRILLE, faitsPays, aVenirPays, htmlTuiles, choisirPays, remplirMatinee, choisirMesPays, htmlQueFaire, ouvrirModeCrise, fermerModeCrise, cocher, noter, effacerCrise, texteCrise };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.SentiqV3 = api;
})(typeof window !== 'undefined' ? window : globalThis);

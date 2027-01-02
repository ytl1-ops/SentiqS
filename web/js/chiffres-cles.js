/* Mots clés, chiffres clés et analyse étayée, communs à tous les rapports
   (27/12/2026). YORO : « rendus pas suffisamment étayés, absence de mots clés
   et de chiffres clés. Merci d'automatiser ces rendus. »
   Tout est calculé depuis les titres, résumés et champs des faits : rien n'est
   saisi ni inventé. Chaque chiffre porte sa base de calcul, chaque affirmation
   ses faits datés et sourcés, et ce qui manque est dit. */
(function (racine) {
  'use strict';

  const plat = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/’/g, "'");
  const net = (t) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
  const RANG = { crit: 0, high: 1, mod: 2, ok: 3 };

  // [libellé fr, libellé en, motif sur le texte sans accents]
  const THEMES = [
    ['Attaques', 'Attacks', /\battaqu|\bassaut|embuscade|\braid\b|\battacks?\b|ambush/],
    ['Affrontements', 'Clashes', /affrontement|\bcombats?\b|clashes|fighting/],
    ['Explosions et engins', 'Explosions', /engin explosif|\beei\b|explosion|\bbombes?\b|\bbombing|\bied\b|mine antipersonnel/],
    ['Frappes et drones', 'Strikes and drones', /\bdrones?\b|frappes? aerienne|bombardement|air ?strikes?/],
    ['Terrorisme', 'Terrorism', /terroris|d?jihadis/],
    ['Enlèvements', 'Kidnappings', /enlevement|\benlevee?s?\b|kidnapp|\botages?\b|\babduct|\bhostages?\b/],
    ['Massacres', 'Massacres', /massacre|tuerie/],
    ['Homicides', 'Homicides', /meurtre|assassin|abattue?\b|tuee? par balle|\bmurder|shot dead/],
    ['Braquages et vols', 'Robbery', /braquage|vol a main armee|cambriol|robbery|robbers/],
    ['Arrestations', 'Arrests', /arrestation|\barretee?s?\b|interpell|apprehende|\barrests?\b|arrested/],
    ['Opérations militaires', 'Military operations', /operations? militaires?|ratissage|offensive|neutralise|military operation/],
    ['Trafics', 'Trafficking', /\btrafic|\bdrogue|cocaine|cannabis|tramadol|contrebande|trafficking|smuggl/],
    ['Manifestations', 'Protests', /manifestants?\b|manifestations?\b(?! d.interet| culturelle)|emeute|\bprotest|\briots?\b/],
    ['Grèves', 'Walkouts', /\bgreves?\b|on strike|strike action|walkout/],
    ['Élections', 'Elections', /election|scrutin|presidentielle|legislatives?\b|referendum|\bpolls?\b|ballot/],
    ['Coups d’État et mutineries', 'Coups and mutinies', /coup d.etat|putsch|mutinerie|\bcoup\b|mutiny/],
    ['Couvre-feu et état d’urgence', 'Curfew and emergency', /couvre.?feu|etat d.urgence|loi martiale|curfew|state of emergency/],
    ['Frontières', 'Borders', /frontiere|\bborders?\b/],
    ['Réfugiés et déplacés', 'Refugees and displaced', /refugie|deplaces\b|refugee|displaced/],
    ['Épidémies', 'Epidemics', /epidemie|cholera|ebola|\bmpox\b|rougeole|\bdengue|meningite|outbreak|epidemic/],
    ['Inondations et pluies', 'Floods', /inondation|\bcrues?\b|pluies diluviennes|\bfloods?\b/],
    ['Incendies', 'Fires', /incendie|feu de brousse|\bfire\b|\bblaze/],
    ['Accidents de la route', 'Road crashes', /accident de la (route|circulation)|collision|carambolage|road (accident|crash)/],
    ['Naufrages', 'Shipwrecks', /naufrage|chavir|shipwreck|capsize/],
    ['Carburant et pénuries', 'Fuel and shortages', /carburant|\bgasoil\b|penurie|\bfuel\b|shortage/],
    ['Électricité et eau', 'Power and water', /coupures? d.(electricite|eau)|delestage|power (cut|outage)/],
    ['Prix et vie chère', 'Prices', /inflation|hausse des prix|vie chere|cost of living|price (rise|hike)/],
    ['Cybercriminalité', 'Cybercrime', /cyber|piratage|hackers?\b/],
  ];
  const ACTEURS = [
    ['Boko Haram', /boko haram/], ['ISWAP', /\biswap\b|etat islamique en afrique de l.ouest|islamic state west africa/],
    ['État islamique', /etat islamique(?! en afrique de l.ouest)|islamic state(?! west)|\bdaech\b|\beigs\b/],
    ['JNIM', /\bjnim\b|\bgsim\b|groupe de soutien a l.islam/], ['Al-Shabaab', /al.?shabaa?b|\bshebabs?\b/],
    ['AQMI', /\baqmi\b|\baqim\b/], ['ADF', /\badf\b|forces democratiques alliees/], ['M23', /\bm23\b/], ['FDLR', /\bfdlr\b/],
    ['CODECO', /\bcodeco\b/], ['Wazalendo', /wazalendo/], ['FSR (Soudan)', /\bfsr\b|\brsf\b|forces de soutien rapide|rapid support forces/],
    ['Lakurawa', /lakurawa/], ['IPOB / ESN', /\bipob\b|\besn\b/], ['Séparatistes anglophones', /ambazon|separatistes anglophones/],
    ['Africa Corps / Wagner', /africa corps|\bwagner\b/], ['VDP', /\bvdp\b|volontaires pour la defense/],
  ];

  // Victimes citées dans le TITRE. Les cumuls (« depuis », « en un an ») ne sont
  // pas le bilan d'un fait ; les chiffres ne sont jamais additionnés.
  const LETTRES = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10 };
  const N = '(\\d{1,3}(?:[ .\\u00a0\\u202f]\\d{3})+|\\d+|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix)';
  const AVANT = '(?:au moins\\s+|pres de\\s+|plus de\\s+|at least\\s+|over\\s+)?';
  const motif = (apres, avant) => [new RegExp('\\b' + N + '\\s+(?!(?:ans|annees?|years?|mois|jours?|heures?|h|km|bovins|tetes|betail|cattle|cows|sheep|goats|moutons|chevres|animaux|animals|anes|donkeys)\\b)(?:[a-z\']+\\s+){0,2}?(?:' + apres + ')\\b', 'g')]
    .concat(avant ? [new RegExp('\\b(?:' + avant + ')\\s+' + AVANT + N + '\\b(?!\\s*(?:ans|years|bovins|tetes|betail|cattle|cows|sheep|goats|moutons|chevres|animaux|animals|anes|donkeys))', 'g')] : []);
  const VICTIMES = [
    { cle: 'morts', fr: 'morts', en: 'dead', m: motif('morts?|tuee?s?|killed|dead', 'tue|tuent|tuant|kills?') },
    { cle: 'enleves', fr: 'personnes enlevées', en: 'kidnapped', m: motif('enlevee?s?|kidnappee?s?|otages|abducted|kidnapped', 'enleve|enlevent|abducts?|kidnaps?') },
    { cle: 'blesses', fr: 'blessés', en: 'injured', m: motif('blessee?s?|injured|wounded') },
  ];
  const CUMUL = /trimestre|semestre|quarter\b|en (janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)\b|in (january|february|march|april|may|june|july|august|september|october|november|december)\b|sur (les|nos) routes|on (the |our )?roads|l'annee|\bdepuis\b|\bsince\b|en (un|une|\d+|douze|deux|trois|quatre|cinq|six|sept|huit|neuf|dix) (an|ans|mois|annees?|semaines)\b|sur (un|\d+|douze) (an|ans|mois)\b|over (the )?(past |last )?(\w+ )?(months|years)|this year|cette annee|epidemie|epidemic|ebola|cholera|mpox|pandemie|plus meurtrier|en un an|depuis|au total|cumul|bilan annuel|en 20\d\d|chaque annee|millions?|milliers|since|in a year|annual/;
  function victimes(titre) {
    const s = plat(titre), r = {};
    if (CUMUL.test(s)) return r;
    VICTIMES.forEach((v) => {
      let max = 0;
      v.m.forEach((re) => {
        re.lastIndex = 0;
        let m;
        while ((m = re.exec(s))) {
          const x = LETTRES[m[1]] || Number(m[1].replace(/\D/g, ''));
          // Au-delà de 1 000, un titre parle presque toujours d'un cumul.
          if (x > max && x <= 1000) max = x;
        }
      });
      if (max) r[v.cle] = max;
    });
    return r;
  }

  const MOIS = { fr: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
  const jourDe = (ts, lang) => { if (!ts) return ''; const d = new Date(ts); return d.getUTCDate() + ' ' + MOIS[lang][d.getUTCMonth()]; };
  const pc = (n, total, lang) => (total ? Math.round(100 * n / total) : 0) + (lang === 'en' ? '%' : ' %');
  const nomsDe = (f) => (Array.isArray(f.medias) && f.medias.length ? f.medias.map(net) : Array.isArray(f.sources) ? f.sources.map((x) => net(x && (x.nom || x.source || x))) : [net(f.media || f.source)]).filter(Boolean);
  const nbDe = (f) => (typeof f.sources === 'number' ? f.sources : Math.max(nomsDe(f).length, 0));
  const grave = (f) => (RANG[f.niveau] ?? 3) <= 1;
  const ordre = (a, b) => (RANG[a.niveau] ?? 3) - (RANG[b.niveau] ?? 3) || nbDe(b) - nbDe(a) || (b.ts || 0) - (a.ts || 0);
  function compter(liste, cle) {
    const c = {};
    liste.forEach((x) => { const k = cle(x); if (k) c[k] = (c[k] || 0) + 1; });
    return Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr')).map(([mot, n]) => ({ mot, n }));
  }
  const liste = (l, n) => l.slice(0, n).map((x) => x.mot + ' (' + x.n + ')').join(', ');

  // faits : { titre, resume, ts, pays, ville, niveau, sources (tableau ou
  //   nombre), media, marque }
  // o : { lang, sources (false = ne pas nommer les médias), paysSuivis,
  //   incidents (nombre d'incidents vérifiés), perimetre ('pays' si un seul) }
  function analyser(faits, o) {
    o = o || {};
    const lang = o.lang === 'en' ? 'en' : 'fr';
    const en = lang === 'en';
    const nommer = o.sources !== false;
    const T = (fr, an) => (en ? an : fr);
    const tous = (faits || []).filter((f) => f && net(f.titre));
    const ecartes = tous.filter((f) => f.marque === 'dementi' || f.marque === 'opinion');
    const base = tous.filter((f) => !ecartes.includes(f)).map((f) => {
      const texte = plat(f.titre + ' ' + String(f.resume || '').slice(0, 220));
      return Object.assign({}, f, {
        themes: THEMES.filter((t) => t[2].test(texte)).map((t) => t[en ? 1 : 0]),
        acteurs: ACTEURS.filter((a) => a[1].test(texte)).map((a) => a[0]),
        victimes: victimes(f.titre),
      });
    });
    const total = base.length;
    const themes = compter(base.flatMap((f) => f.themes), (x) => x);
    const acteurs = compter(base.flatMap((f) => f.acteurs), (x) => x);
    const pays = compter(base, (f) => f.pays);
    const nomsPays = new Set(pays.map((p) => p.mot));
    const lieux = compter(base, (f) => (f.ville && !nomsPays.has(f.ville) ? f.ville : ''));
    const graves = base.filter(grave);
    const avecVictimes = base.filter((f) => Object.keys(f.victimes).length);
    const lourdDe = (cle) => avecVictimes.filter((f) => f.victimes[cle]).sort((a, b) => b.victimes[cle] - a.victimes[cle] || ordre(a, b))[0];
    const lourd = lourdDe('morts') || lourdDe('enleves') || null;
    const lourdCle = lourd ? (lourd.victimes.morts ? 'morts' : 'enleves') : '';
    const lourdNom = lourd ? lourd.victimes[lourdCle] + ' ' + VICTIMES.find((v) => v.cle === lourdCle)[lang] : '';
    const sourcesConnues = base.some((f) => nbDe(f) > 0);
    const recoupes = base.filter((f) => nbDe(f) >= 2);
    const medias = new Set(base.flatMap(nomsDe));
    const preuve = (f) => ({ date: jourDe(f.ts, lang), pays: f.pays || '', ville: f.ville || '', titre: net(f.titre), source: nommer ? nomsDe(f).slice(0, 2).join(', ') : '' });

    const dates = base.map((f) => f.ts).filter(Boolean).sort((a, b) => a - b);
    const periode = !dates.length ? '' : jourDe(dates[0], lang) === jourDe(dates[dates.length - 1], lang) ? T(' le ', ' on ') + jourDe(dates[0], lang)
      : T(' du ', ' from ') + jourDe(dates[0], lang) + T(' au ', ' to ') + jourDe(dates[dates.length - 1], lang);
    const chiffres = [
      { nom: T('Faits retenus', 'Facts kept'), valeur: String(total), base: (periode ? periode.trim() + ' ; ' : '') + T('sans doublons ni hors-sujet', 'duplicates and off-topic removed') + (ecartes.length ? T(' ; ' + ecartes.length + ' démentis ou tribunes non comptés', '; ' + ecartes.length + ' denials or op-eds not counted') : '') },
      { nom: T('Faits avec victimes chiffrées', 'Facts with victim figures'), valeur: avecVictimes.length + ' (' + pc(avecVictimes.length, total, lang) + ')', base: T('chiffre lu dans le titre, bilans cumulés exclus ; non additionnés', 'figure read in the headline, cumulative tolls excluded; not added up') },
    ];
    // Quand le document ne garde que des faits graves, « 100 % » n'apprend rien.
    if (graves.length < total) chiffres.splice(1, 0, { nom: T('Faits graves', 'Serious facts'), valeur: graves.length + ' (' + pc(graves.length, total, lang) + ')', base: T('niveaux critique et élevé, sur ' + total + ' faits', 'critical and high levels, out of ' + total + ' facts') });
    if (lourd) chiffres.push({ nom: T('Bilan le plus lourd cité', 'Heaviest toll quoted'), valeur: lourdNom, base: [lourd.pays, jourDe(lourd.ts, lang), nommer ? nomsDe(lourd)[0] : ''].filter(Boolean).join(', ') });
    if (sourcesConnues) {
      chiffres.push({ nom: T('Faits recoupés', 'Corroborated facts'), valeur: recoupes.length + ' (' + pc(recoupes.length, total, lang) + ')', base: T('rapportés par 2 médias ou plus, sur ' + total, 'reported by 2 outlets or more, out of ' + total) });
      if (medias.size) chiffres.push({ nom: T('Médias distincts', 'Distinct outlets'), valeur: String(medias.size), base: T('cités dans les faits retenus', 'quoted in the facts kept') });
    }
    if (o.perimetre !== 'pays' && pays.length) chiffres.push({ nom: T('Pays concernés', 'Countries concerned'), valeur: String(pays.length), base: o.paysSuivis ? T('sur ' + o.paysSuivis + ' suivis', 'out of ' + o.paysSuivis + ' monitored') : T('avec au moins un fait', 'with at least one fact') });
    if (o.incidents != null) chiffres.push({ nom: T('Incidents vérifiés', 'Verified incidents'), valeur: String(o.incidents), base: T('recoupés et datés, sur la période', 'corroborated and dated, over the period') });

    // ── Analyse : une affirmation calculée, puis les faits qui la fondent ──
    const points = [];
    const cites = new Set();
    const choisir = (l, n) => {
      const r = l.slice().sort(ordre).filter((f) => !cites.has(f)).slice(0, n);
      r.forEach((f) => cites.add(f));
      return r.map(preuve);
    };
    if (themes.length && total >= 3) {
      const th = themes[0], l = base.filter((f) => f.themes.includes(th.mot)), ou = (o.perimetre === 'pays' ? compter(l, (f) => f.ville) : compter(l, (f) => f.pays)).filter((x) => x.n > 1);
      points.push({ titre: T('Sujet le plus fréquent : ', 'Most frequent topic: ') + th.mot,
        texte: T('« ' + th.mot + ' » revient dans ' + th.n + ' faits sur ' + total + ' (' + pc(th.n, total, lang) + ')', '“' + th.mot + '” appears in ' + th.n + ' of ' + total + ' facts (' + pc(th.n, total, lang) + ')') + (ou.length ? T(', surtout : ', ', mostly: ') + liste(ou, 3) : '') + '.',
        preuves: choisir(l, 2) });
    }
    const zone = o.perimetre === 'pays' ? lieux : pays;
    if (zone.length >= 2 && total >= 5) {
      const z = zone[0], l = base.filter((f) => (o.perimetre === 'pays' ? f.ville : f.pays) === z.mot), th = compter(l.flatMap((f) => f.themes), (x) => x)[0];
      const g = l.filter(grave).length;
      points.push({ titre: T('Où se concentrent les faits : ', 'Where facts concentrate: ') + z.mot,
        texte: z.mot + T(' concentre ' + z.n + ' faits sur ' + total + ' (' + pc(z.n, total, lang) + ')', ' accounts for ' + z.n + ' of ' + total + ' facts (' + pc(z.n, total, lang) + ')') + (graves.length < total ? T(', dont ' + g + ' graves', ', ' + g + ' of them serious') : '') + (th ? T(' ; premier sujet sur place : ', '; main topic there: ') + th.mot.toLowerCase() + ' (' + th.n + ')' : '') + '.',
        preuves: choisir(l, 2) });
    }
    if (acteurs.length && acteurs[0].n >= 2) {
      const a = acteurs[0], l = base.filter((f) => f.acteurs.includes(a.mot));
      points.push({ titre: T('Acteur le plus cité : ', 'Most quoted actor: ') + a.mot,
        texte: T(a.mot + ' est cité dans ' + a.n + ' faits', a.mot + ' is quoted in ' + a.n + ' facts') + (o.perimetre === 'pays' ? '' : ' : ' + liste(compter(l, (f) => f.pays), 3)) + '.',
        preuves: choisir(l, 2) });
    }
    if (lourd && !cites.has(lourd)) {
      points.push({ titre: T('Le fait le plus lourd', 'The heaviest fact'), texte: T('Bilan le plus élevé cité dans un titre : ', 'Highest toll quoted in a headline: ') + lourdNom + '.', preuves: [preuve(lourd)] });
      cites.add(lourd);
    }
    if (sourcesConnues && total) {
      points.push({ titre: T('Solidité de l’information', 'How solid the information is'),
        texte: T(recoupes.length + ' faits sur ' + total + ' sont recoupés par 2 médias ou plus ; les ' + (total - recoupes.length) + ' autres reposent sur un seul média et restent à confirmer avant décision.',
          recoupes.length + ' of ' + total + ' facts are reported by 2 outlets or more; the other ' + (total - recoupes.length) + ' rest on a single outlet and should be confirmed before acting.'),
        preuves: [] });
    }

    const manques = [];
    if (!total) manques.push(T('Aucun fait retenu : ni chiffre ni analyse à présenter.', 'No fact kept: no figure or analysis to show.'));
    else if (total < 10) manques.push(T('Peu de faits (' + total + ') : les pourcentages sont indicatifs.', 'Few facts (' + total + '): percentages are indicative only.'));
    if (total && !themes.length) manques.push(T('Aucun mot clé reconnu dans les titres.', 'No keyword recognised in the headlines.'));
    const sansLieu = base.filter((f) => !f.ville).length;
    if (total && sansLieu) manques.push(T(sansLieu + ' faits sur ' + total + ' sans localité précise.', sansLieu + ' of ' + total + ' facts have no precise location.'));
    if (total && !avecVictimes.length) manques.push(T('Aucun titre ne chiffre de victimes.', 'No headline gives victim figures.'));
    if (!nommer || (total && !sourcesConnues)) manques.push(T('Médias non nommés dans ce document.', 'Outlets are not named in this document.'));

    const motsCles = { themes: themes.slice(0, 10), acteurs: acteurs.slice(0, 6), lieux: lieux.slice(0, 6) };
    const lignesMots = [
      motsCles.themes.length ? T('Thèmes : ', 'Topics: ') + liste(motsCles.themes, 10) : '',
      motsCles.acteurs.length ? T('Acteurs : ', 'Actors: ') + liste(motsCles.acteurs, 6) : '',
      motsCles.lieux.length ? T('Lieux : ', 'Places: ') + liste(motsCles.lieux, 6) : '',
    ].filter(Boolean);
    return { lang, total, chiffres, motsCles, lignesMots, points, manques,
      methode: T('Chiffres et mots clés calculés automatiquement sur les titres et résumés des faits retenus ; le nombre entre parenthèses est le nombre de faits qui citent le mot.',
        'Figures and keywords computed automatically from the headlines and summaries of the facts kept; the number in brackets is how many facts mention the word.') };
  }

  const api = { analyser, victimes, THEMES, ACTEURS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.SentiqChiffres = api;
})(typeof window !== 'undefined' ? window : globalThis);

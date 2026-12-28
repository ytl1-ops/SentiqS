/* Bilan de sûreté sur 3, 6, 9 ou 12 mois, en PowerPoint (27/12/2026).
   YORO : « insère cette présentation spécifiquement pour les rapports de 3, 6,
   9 et 12 mois en powerpoint ». Le plan suit ses deux modèles (bilan d'un pays
   ou d'une région : synthèse, chiffres clés, appréciation du risque, chapitres,
   chronologies, perspectives) ; les textes, l'habillage et les chiffres sont
   ceux de SentiqS. Rien n'est inventé : ce qui n'est pas collecté n'est pas
   écrit, et la période réellement couverte est affichée. */
(function (racine) {
  'use strict';

  const VERT = '1F6B5E', ENCRE = '1F2937', BRONZE = '9D732E', GRIS = '6B7280', PANNEAU = 'F3F6F7', FILET = 'D7DEE2';
  const NIVEAUX = { eleve: { nom: 'Élevé', col: 'B91C1C' }, moyen: { nom: 'Moyen', col: 'D97706' }, faible: { nom: 'Faible', col: '15803D' } };
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const DOMAINES = [{ cle: 'politique', nom: 'Politique' }, { cle: 'social', nom: 'Social' }, { cle: 'securite', nom: 'Sécurité' }, { cle: 'economie', nom: 'Économie' }];
  const TYPES = [
    { cle: 'attaques', nom: 'Attaques et violences armées', f: ['attaque', 'violence_politique', 'operation'] },
    { cle: 'enlevements', nom: 'Enlèvements', f: ['enlevement', 'liberation'] },
    { cle: 'criminalite', nom: 'Criminalité', f: ['criminalite', 'homicide', 'trafic'] },
    { cle: 'manifs', nom: 'Manifestations et grèves', f: ['manifestation'] },
    { cle: 'accidents', nom: 'Accidents et catastrophes', f: ['accident', 'naturel', 'drame'] },
    { cle: 'frontieres', nom: 'Frontières et déplacés', f: ['frontiere'] },
  ];
  const HORS_SUJET = /\b(football|footballeur|match|championnat|tournoi|supporters?|athlete|festival|concert|necrologie|chanteur|rappeur|miss|cinema|recette|cuisson|diplom\w*)\b/i;
  const DECLARATION = /(\bcondamne|\bcondamnent|solidarite|condoleances|\bsalue\b|\bexhorte|rend visite|\brumeurs?\b|\bdement\b|journee (mondiale|internationale)|hommage|sensibilis|prise? au serieux|savoure|\bdeuil\b|victoire)/i;
  // Drames intimes et bilans sanitaires annuels : pas des faits de sûreté.
  const PAS_SURETE = /(suicide|se donne la mort|s'est pendu|paludisme|cancer du)/i;
  // Démentis et vérifications de rumeurs, chiffres mondiaux, vie d'associations :
  // ce ne sont pas des faits du terrain.
  const PAS_UN_FAIT = /(\bfact.?check|\binfox\b|\bintox\b|n'est (pas )?(atteste|avere)|: non, |fausse (information|video|image|rumeur)|alerte sur \d[\d ,.]* millions|\bJCI\b|jeune chambre)/i;
  // Préfixe d'agence en tête de titre : « Côte d'Ivoire-AIP/ … ».
  const PREFIXE_AGENCE = /^(?:[^\/]{0,40}[-–]\s*)?(?:AIP|APS|MAP|ANP|AIM|ACP|APA)\s*\/\s*/;
  const RENDEZ_VOUS = /(election|scrutin|referendum|greve|manifestation|protest|marche |rassemblement|sommet|summit|fete|noel|nouvel an|ferie|couvre-feu|fermeture|closure|travaux|circulation|proces|verdict|investiture|commemoration|independance|pelerinage)/i;
  const sansAccents = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const net = (t) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
  const couper = (t, n) => { t = net(t); if (t.length <= n) return t; const c = t.slice(0, n - 1); return (c.lastIndexOf(' ') > n * 0.6 ? c.slice(0, c.lastIndexOf(' ')) : c).replace(/[,;:.\s]+$/, '') + '…'; };
  const ABREGES = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const dateCourte = (ts) => { const d = new Date(ts); return d.getUTCDate() + ' ' + ABREGES[d.getUTCMonth()]; };
  const dateLongue = (ts) => { const d = new Date(ts); return (d.getUTCDate() === 1 ? '1er' : d.getUTCDate()) + ' ' + MOIS[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };
  const RANG = { crit: 0, high: 1, mod: 2, ok: 3 };
  const parGravite = (a, b) => (RANG[a.niveau] ?? 3) - (RANG[b.niveau] ?? 3) || (b.sources || 1) - (a.sources || 1) || b.ts - a.ts;
  const parDate = (a, b) => a.ts - b.ts;

  function domaineDe(f) {
    const t = TYPES.find((x) => x.f.includes(f.famille));
    if (t && t.cle !== 'manifs' && t.cle !== 'accidents' && t.cle !== 'frontieres') return 'securite';
    if (t) return 'social';
    if (f.famille === 'coup' || f.famille === 'politique' || f.cat === 'politique') return 'politique';
    if (f.cat === 'economique' || f.cat === 'economie') return 'economie';
    if (f.cat === 'securite') return 'securite';
    return 'social';
  }
  function pertinent(f) {
    const titre = sansAccents(f.titre);
    if (HORS_SUJET.test(titre) || DECLARATION.test(titre) || PAS_SURETE.test(titre.replace(/’/g, "'")) || PAS_UN_FAIT.test(titre.replace(/’/g, "'"))) return false;
    if (TYPES.some((x) => x.f.includes(f.famille)) || f.famille === 'coup') return true;
    return (RANG[f.niveau] ?? 3) <= 2 && ['politique', 'economique', 'economie', 'securite', 'humanitaire'].includes(f.cat);
  }
  function topN(liste, cle, n) {
    const c = {};
    liste.forEach((x) => { const k = cle(x); if (k) c[k] = (c[k] || 0) + 1; });
    return Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr')).slice(0, n).map(([nom, nombre]) => ({ nom, nombre }));
  }
  // Évolution : la collecte s'étoffe d'un mois à l'autre, les volumes bruts ne
  // se comparent donc pas. On compare la PART du sujet parmi tous les faits,
  // entre la première et la seconde moitié de la période couverte (± 15 %).
  function parts(faits, tous, debut, fin) {
    const milieu = (debut + fin) / 2;
    const moitie = (l, seconde) => l.filter((f) => (f.ts >= milieu) === seconde).length;
    const ta = moitie(tous, false), tb = moitie(tous, true);
    return { a: ta ? moitie(faits, false) / ta : 0, b: tb ? moitie(faits, true) / tb : 0, ta, tb, n: faits.length };
  }
  function tendance(faits, tous, debut, fin) {
    const p = parts(faits, tous, debut, fin);
    if (fin - debut < 14 * 86400000 || p.n < 6 || p.ta < 20 || p.tb < 20) return { signe: '=', nom: 'Non mesurable', col: GRIS };
    if (p.b > p.a * 1.15) return { signe: '▲', nom: 'Part en hausse', col: 'B91C1C' };
    if (p.b < p.a * 0.85) return { signe: '▼', nom: 'Part en baisse', col: '15803D' };
    return { signe: '=', nom: 'Part stable', col: 'D97706' };
  }
  const NIVEAU_PAYS = { rouge: 'eleve', marron: 'eleve', orange: 'moyen', jaune: 'faible', vert: 'faible' };
  const niveauDomaine = (faits, cle, niveauPays) => {
    if (cle === 'securite' && niveauPays) return NIVEAU_PAYS[niveauPays] || 'faible';
    if (!faits.length) return 'faible';
    const part = faits.filter((f) => (RANG[f.niveau] ?? 3) <= 1).length / faits.length;
    return faits.length >= 5 && part > 0.4 ? 'eleve' : part > 0.15 ? 'moyen' : 'faible';
  };
  const pluriel = (n, un, plusieurs) => n + ' ' + (n > 1 ? plusieurs : un);
  const moisDe = (ts) => new Date(ts).toISOString().slice(0, 7);
  const nomMois = (m) => MOIS[Number(m.slice(5, 7)) - 1].replace(/^./, (c) => c.toUpperCase()) + ' ' + m.slice(2, 4);

  // d : { duree (3|6|9|12), fin (ms), debutDemande (ms), mode ('pays'|'region'),
  //   libelle, emetteur, pays: [{cy, nom, niveau, niveauDebut, faits}],
  //   incidents: [{cy, pays, ts, titre, niveau}], agenda: [{ts, pays, titre}],
  //   mesures (consignes du niveau du pays ou du plus élevé), niveauDepuis }
  function construire(d) {
    const paquets = (d.pays || []).map((p) => Object.assign({}, p, { faits: (p.faits || []).filter(pertinent).map((f) => Object.assign({}, f, { titre: net(f.titre).replace(PREFIXE_AGENCE, ''), domaine: domaineDe(f), pays: p.nom, cy: p.cy })) }));
    const faits = paquets.flatMap((p) => p.faits).sort(parDate);
    const incidents = (d.incidents || []).slice().sort(parDate);
    const fin = d.fin;
    const debutActus = faits.length ? faits[0].ts : null;
    const debutIncidents = incidents.length ? incidents[0].ts : null;
    const debut = debutActus == null ? d.debutDemande : Math.max(d.debutDemande, debutActus);
    const couverteIncomplete = debutActus == null || debutActus - d.debutDemande > 7 * 86400000;
    const mois = [...new Set(faits.map((f) => moisDe(f.ts)))].sort();
    const par = (cle) => faits.filter((f) => f.domaine === cle);
    return Object.assign({}, d, { paquets, faits, incidents, debut, debutActus, debutIncidents, couverteIncomplete, mois, par });
  }

  function periodeTexte(m) {
    const l = ['Période demandée : ' + m.duree + ' mois, du ' + dateLongue(m.debutDemande) + ' au ' + dateLongue(m.fin)];
    if (m.couverteIncomplete) l.push('Actus collectées à partir du ' + (m.debutActus ? dateLongue(m.debutActus) : '—') + (m.debutIncidents ? ' ; incidents vérifiés à partir du ' + dateLongue(m.debutIncidents) : ''));
    return l;
  }

  function powerpoint(PptxGenJS, m) {
    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE';
    const region = m.mode === 'region';
    const titreDoc = 'Bilan de sûreté ' + m.duree + ' mois — ' + m.libelle;
    pptx.title = titreDoc; pptx.author = m.emetteur;
    let n = 0;
    const page = () => {
      const s = pptx.addSlide();
      s.background = { color: 'FFFFFF' };
      n++;
      if (n > 1) {
        s.addShape('line', { x: 0.5, y: 7.05, w: 12.33, h: 0, line: { color: FILET, width: 0.75 } });
        s.addText(m.emetteur + '  ·  ' + titreDoc, { x: 0.5, y: 7.1, w: 11, h: 0.3, fontSize: 9, color: GRIS });
        s.addText(String(n), { x: 12.2, y: 7.1, w: 0.63, h: 0.3, fontSize: 9, color: GRIS, align: 'right' });
      }
      return s;
    };
    const entete = (titre, sous) => {
      const s = page();
      s.addShape('rect', { x: 0.5, y: 0.42, w: 0.12, h: 0.62, fill: { color: VERT } });
      s.addText(titre, { x: 0.75, y: 0.3, w: 12.1, h: 0.55, fontSize: 26, bold: true, color: ENCRE, fit: 'shrink' });
      if (sous) s.addText(sous, { x: 0.75, y: 0.86, w: 12.1, h: 0.32, fontSize: 13, italic: true, color: BRONZE, fit: 'shrink' });
      return s;
    };
    const boite = (s, x, y, w, h, titre, lignes, o) => {
      o = o || {};
      s.addShape('rect', { x, y, w, h, fill: { color: o.fond || PANNEAU }, line: { color: o.bord || FILET, width: 0.75 } });
      // Le texte entre en entier : le corps se réduit quand il dépasse la boîte.
      let taille = o.taille || 12;
      const hauteur = (c) => {
        const parLigne = Math.max(10, Math.floor((w - 0.45) * 72 / (c * 0.52)));
        const n = (lignes || []).reduce((s2, l) => s2 + Math.ceil(String(l && l.text != null ? l.text : l).length / parLigne || 1), 0);
        return (n * c * 1.2 + (lignes || []).length * 4 + (titre ? (c + 2) * 1.4 * Math.ceil(String(titre).length / parLigne || 1) : 0)) / 72 + 0.16;
      };
      while (taille > 8 && hauteur(taille) > h) taille -= 0.5;
      const runs = [];
      if (titre) runs.push({ text: titre, options: { bold: true, fontSize: taille < (o.taille || 12) ? taille + 2 : (o.taille ? o.taille + 2 : 15), color: o.couleurTitre || VERT, breakLine: true } });
      (lignes || []).forEach((l, i) => runs.push({ text: l, options: { fontSize: taille, color: ENCRE, breakLine: i < lignes.length - 1, bullet: o.puces === false ? false : true, paraSpaceBefore: 4 } }));
      if (runs.length) s.addText(runs, { x: x + 0.12, y: y + 0.08, w: w - 0.24, h: h - 0.16, valign: 'top', fit: 'shrink' });
    };
    const tableau = (s, tete, lignes, largeurs, y, o) => {
      o = o || {};
      const cell = (t, x) => ({ text: String(t == null ? '' : t), options: Object.assign({ fontSize: o.taille || 11, color: ENCRE, valign: 'middle' }, x || {}) });
      const rangs = [tete.map((t) => cell(t, { bold: true, color: 'FFFFFF', fill: { color: VERT } }))].concat(lignes.map((l, i) => l.map((c) => (c && typeof c === 'object' ? cell(c.t, c.o) : cell(c, i % 2 ? { fill: { color: PANNEAU } } : {})))));
      s.addTable(rangs, { x: 0.5, y, w: largeurs.reduce((a, b) => a + b, 0), colW: largeurs, border: { type: 'solid', color: FILET, pt: 0.75 }, rowH: o.rang || 0.34, margin: 0.05 });
    };
    const chronologie = (s, liste, y) => {
      if (!liste.length) { s.addText('Aucun fait retenu sur la période.', { x: 0.75, y, w: 11, h: 0.4, fontSize: 13, italic: true, color: GRIS }); return; }
      const w = 12.33 / liste.length;
      s.addShape('line', { x: 0.5, y: y + 0.62, w: 12.33, h: 0, line: { color: VERT, width: 1.5 } });
      liste.forEach((f, i) => {
        const x = 0.5 + i * w;
        s.addText(dateCourte(f.ts), { x, y, w: w - 0.08, h: 0.4, fontSize: 13, bold: true, color: BRONZE });
        s.addShape('ellipse', { x: x + 0.02, y: y + 0.53, w: 0.18, h: 0.18, fill: { color: (RANG[f.niveau] ?? 3) === 0 ? 'B91C1C' : VERT }, line: { color: 'FFFFFF', width: 1 } });
        s.addText([{ text: couper(f.titre, 300), options: { breakLine: true } }, { text: [f.ville, region ? f.pays : null].filter(Boolean).join(' · '), options: { color: GRIS, fontSize: 10 } }],
          { x, y: y + 0.85, w: w - 0.1, h: 1.9, fontSize: 11, color: ENCRE, valign: 'top', fit: 'shrink' });
      });
    };
    const chiffre = (s, x, y, w, h, valeur, nom, col) => {
      s.addShape('rect', { x, y, w, h, fill: { color: PANNEAU }, line: { color: FILET, width: 0.75 } });
      s.addShape('rect', { x, y, w, h: 0.08, fill: { color: col || VERT } });
      s.addText(String(valeur), { x, y: y + 0.15, w, h: h * 0.55, fontSize: 30, bold: true, color: col || VERT, align: 'center' });
      s.addText(nom, { x: x + 0.05, y: y + h * 0.65, w: w - 0.1, h: h * 0.33, fontSize: 11, color: ENCRE, align: 'center', valign: 'top', fit: 'shrink' });
    };
    // Plus de diapo intercalaire (27/12/2026 : « réduire le nombre de pages ») :
    // le sommaire donne déjà les chapitres.
    const intercalaire = () => {};

    const F = m.faits, P = m.par, trd = (l, tous) => tendance(l, tous || F, m.debut, m.fin);
    const ORDRE = ['vert', 'jaune', 'orange', 'marron', 'rouge'];
    const montes = m.paquets.filter((p) => p.niveauDebut && ORDRE.indexOf(p.niveau) > ORDRE.indexOf(p.niveauDebut));
    const baisses = m.paquets.filter((p) => p.niveauDebut && ORDRE.indexOf(p.niveau) < ORDRE.indexOf(p.niveauDebut));
    const niveauPays = region ? null : (m.paquets[0] || {}).niveau;
    const types = TYPES.map((t) => Object.assign({ faits: F.filter((f) => t.f.includes(f.famille)) }, t)).filter((t) => t.faits.length).sort((a, b) => b.faits.length - a.faits.length);
    const lieux = topN(F, region ? (f) => f.pays : (f) => f.ville, 8);
    const graves = F.filter((f) => (RANG[f.niveau] ?? 3) <= 1);
    // Mots clés, chiffres avec leur base et analyse appuyée (chiffres-cles.js).
    const Ch = typeof module !== 'undefined' && module.exports ? require('./chiffres-cles.js') : racine.SentiqChiffres;
    const appui = Ch && F.length ? Ch.analyser(F, { sources: F.some((f) => f.media), perimetre: region ? '' : 'pays', paysSuivis: region ? m.paquets.length : undefined, incidents: m.incidents.length }) : null;

    // ── Couverture ──
    {
      const s = page();
      s.addShape('rect', { x: 0, y: 0, w: 13.33, h: 0.18, fill: { color: VERT } });
      s.addText(m.emetteur.toUpperCase(), { x: 0.9, y: 0.9, w: 11.5, h: 0.4, fontSize: 14, bold: true, color: BRONZE });
      s.addText('BILAN DE SÛRETÉ ' + m.duree + ' MOIS', { x: 0.9, y: 1.8, w: 11.5, h: 0.9, fontSize: 44, bold: true, color: ENCRE, fit: 'shrink' });
      s.addText(m.libelle, { x: 0.9, y: 2.75, w: 11.5, h: 0.7, fontSize: 30, color: VERT, fit: 'shrink' });
      s.addText(region ? 'Dynamiques politiques, sécuritaires, sociales et économiques' : 'Situation sociopolitique, économique et sécuritaire', { x: 0.9, y: 3.5, w: 11.5, h: 0.4, fontSize: 16, color: GRIS });
      s.addShape('line', { x: 0.9, y: 4.25, w: 11.5, h: 0, line: { color: VERT, width: 2 } });
      s.addText(periodeTexte(m).join('\n'), { x: 0.9, y: 4.45, w: 11.5, h: 0.9, fontSize: 14, color: ENCRE, fit: 'shrink' });
      s.addText('Préparé par ' + m.emetteur + ' · édité le ' + dateLongue(m.fin), { x: 0.9, y: 6.3, w: 11.5, h: 0.4, fontSize: 12, color: GRIS });
    }
    // ── Méthode et sources ──
    {
      const s = entete('Méthodologie et sources', 'Comment lire cette présentation');
      const lignes = [
        ['Périmètre', m.libelle + (region ? ' : ' + m.paquets.map((p) => p.nom).join(', ') : '')],
        ['Période', periodeTexte(m).join('. ')],
        ['Sources', 'Actus publiques collectées par SentiqS (médias en accès libre), recoupées ; incidents vérifiés ; niveaux d’alerte SentiqS.'],
        ['Niveaux', 'Sécurité : niveau d’alerte du pays. Autres domaines : part des faits graves (Élevé au-delà de 40 %, Moyen au-delà de 15 %).'],
        ['Tendance', 'La collecte s’est étoffée au fil des mois : on compare la part du sujet parmi les faits, seconde moitié contre première (± 15 % = stable).'],
      ];
      tableau(s, ['Rubrique', 'Explication'], lignes, [2.3, 10.03], 1.5, { taille: 13, rang: 0.75 });
    }
    const chapitres = region
      ? [['I', 'Contexte régional', 'Évolution d’ensemble et faits les plus lourds'], ['II', 'Situation par pays', 'Chiffres, chronologie et lecture'], ['III', 'Enjeux transversaux', 'Comparatif et tendances'], ['IV', 'Perspectives', 'Scénarios, recommandations et signaux à suivre']]
      : [['I', 'Situation sociopolitique', 'Politique et social : chronologie, faits, lecture'], ['II', 'Situation économique', 'Faits économiques de la période'], ['III', 'Situation sécuritaire', 'Évolution, types de risque, localités, incidents vérifiés'], ['IV', 'Conclusion et perspectives', 'Bilan, échéances, signaux, scénarios, recommandations']];
    {
      const s = entete('Sommaire', 'Synthèse puis ' + chapitres.length + ' chapitres');
      const items = [['·', 'Synthèse', region ? 'Messages clés et tableau de bord' : 'Enseignements, chiffres clés, appréciation du risque']].concat(chapitres);
      items.forEach(([num, t, d], i) => {
        const y = 1.55 + i * 1.0;
        s.addShape('ellipse', { x: 0.75, y: y + 0.08, w: 0.6, h: 0.6, fill: { color: VERT } });
        s.addText(num, { x: 0.75, y: y + 0.08, w: 0.6, h: 0.6, fontSize: 14, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle' });
        s.addText([{ text: t, options: { bold: true, fontSize: 18, breakLine: true } }, { text: d, options: { fontSize: 12, color: GRIS } }], { x: 1.6, y, w: 11, h: 0.8, color: ENCRE, valign: 'middle' });
      });
    }

    // ── Synthèse ──
    const messages = [];
    if (types[0]) messages.push({ t: types[0].nom + ' en tête', x: types[0].faits.length + ' faits, ' + trd(types[0].faits).nom.toLowerCase() + ' sur la période.' });
    if (lieux[0]) messages.push({ t: (region ? 'Pays le plus touché : ' : 'Foyer principal : ') + lieux[0].nom, x: lieux[0].nombre + ' faits retenus' + (lieux[1] ? ', devant ' + lieux[1].nom + ' (' + lieux[1].nombre + ')' : '') + '.' });
    messages.push({ t: F.length + ' faits de sûreté retenus', x: 'Dont ' + graves.length + ' graves, sur la période couverte.' });
    if (region) messages.push({ t: montes.length ? 'Niveau relevé : ' + montes.map((p) => p.nom).slice(0, 4).join(', ') : 'Aucun niveau d’alerte relevé', x: baisses.length ? 'En baisse : ' + baisses.map((p) => p.nom).slice(0, 4).join(', ') + '.' : 'Aucune baisse sur la période de l’historique.' });
    if (!region && m.paquets[0] && m.paquets[0].niveau) {
      const p = m.paquets[0];
      messages.push({ t: 'Niveau d’alerte : ' + p.niveau.toUpperCase(), x: p.niveauDebut && p.niveauDebut !== p.niveau ? 'Il était ' + p.niveauDebut.toUpperCase() + ' au début de l’historique disponible.' : 'Inchangé depuis le début de l’historique disponible.' });
    }
    messages.push({ t: m.incidents.length + ' incident' + (m.incidents.length > 1 ? 's' : '') + ' vérifié' + (m.incidents.length > 1 ? 's' : ''), x: m.incidents.length ? 'Recoupés, datés ; voir la chronologie.' : 'Aucun incident vérifié sur la période.' });
    {
      const liste = messages.slice(0, region ? 4 : 6);
      const s = entete(region ? 'L’essentiel en ' + (liste.length === 4 ? 'quatre' : liste.length) + ' messages' : 'Les ' + liste.length + ' enseignements de la période', m.libelle);
      const h = liste.length > 4 ? 1.65 : 2.5;
      liste.forEach((x, i) => {
        const cx = 0.5 + (i % 2) * 6.25, cy = 1.45 + Math.floor(i / 2) * (h + 0.15);
        s.addShape('rect', { x: cx, y: cy, w: 6.08, h, fill: { color: PANNEAU }, line: { color: FILET, width: 0.75 } });
        s.addShape('ellipse', { x: cx + 0.15, y: cy + 0.18, w: 0.48, h: 0.48, fill: { color: BRONZE } });
        s.addText(String(i + 1), { x: cx + 0.15, y: cy + 0.18, w: 0.48, h: 0.48, fontSize: 14, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle' });
        s.addText([{ text: x.t, options: { bold: true, fontSize: 17, breakLine: true } }, { text: x.x, options: { fontSize: 13 } }], { x: cx + 0.8, y: cy + 0.1, w: 5.15, h: h - 0.2, color: ENCRE, valign: 'top', fit: 'shrink' });
      });
    }
    if (!region) {
      const s = entete('Chiffres clés', 'Du ' + dateLongue(m.debut) + ' au ' + dateLongue(m.fin));
      const nb = (cle) => { const t = types.find((x) => x.cle === cle); return t ? t.faits.length : 0; };
      const tuiles = [[F.length, 'faits de sûreté retenus'], [graves.length, 'faits graves', 'B91C1C'], [P('securite').length, 'faits de sécurité'], [P('politique').length, 'faits politiques'],
        [nb('attaques'), 'attaques et violences'], [nb('enlevements'), 'enlèvements'], [nb('criminalite'), 'faits de criminalité'], [nb('manifs'), 'manifestations et grèves'],
        [nb('accidents'), 'accidents et catastrophes'], [m.incidents.length, 'incidents vérifiés'], [lieux.length ? topN(F, (f) => f.ville, 999).length : 0, 'localités citées'], [P('economie').length, 'faits économiques']];
      tuiles.forEach(([v, nom, col], i) => chiffre(s, 0.5 + (i % 4) * 3.12, 1.45 + Math.floor(i / 4) * 1.82, 2.98, 1.68, v, nom, col));
    }
    if (!region) {
      const s = entete('Appréciation du risque', 'Niveau et tendance par domaine sur la période couverte');
      const lignes = DOMAINES.map((dm) => {
        const l = P(dm.cle), niv = NIVEAUX[niveauDomaine(l, dm.cle, niveauPays)], t = trd(l), top = l.slice().sort(parGravite)[0];
        return [{ t: dm.nom, o: { bold: true } }, { t: niv.nom, o: { bold: true, color: 'FFFFFF', fill: { color: niv.col }, align: 'center' } }, { t: t.signe + ' ' + t.nom, o: { color: t.col, bold: true } },
          { t: l.length ? l.length + ' faits. Le plus grave : ' + couper(top.titre, 300) : 'Aucun fait retenu sur la période.' }];
      });
      tableau(s, ['Domaine', 'Niveau', 'Tendance', 'Justification'], lignes, [2.0, 1.4, 1.9, 7.03], 1.45, { taille: 12, rang: 0.9 });
    }
    if (region) {
      const par10 = [];
      for (let i = 0; i < m.paquets.length; i += 10) par10.push(m.paquets.slice(i, i + 10));
      par10.forEach((lot, k) => {
        const s = entete('Tableau de bord régional' + (k ? ' (suite)' : ''), 'Niveau de risque par pays sur la période couverte');
        const cel = (p, cle) => { const niv = NIVEAUX[niveauDomaine(p.faits.filter((f) => f.domaine === cle), cle, p.niveau)]; return { t: niv.nom, o: { bold: true, color: 'FFFFFF', fill: { color: niv.col }, align: 'center' } }; };
        tableau(s, ['Pays', 'Politique', 'Sécurité', 'Social', 'Poids dans la région'], lot.map((p) => { const t = trd(p.faits); return [{ t: p.nom, o: { bold: true } }, cel(p, 'politique'), cel(p, 'securite'), cel(p, 'social'), { t: t.signe + ' ' + t.nom, o: { color: t.col, bold: true } }]; }), [3.3, 2.0, 2.0, 2.0, 3.03], 1.45, { rang: 0.45 });
      });
    } else {
      const s = entete('Introduction', 'Les quatre lignes de force de la période');
      DOMAINES.forEach((dm, i) => {
        const l = P(dm.cle).slice().sort(parGravite);
        boite(s, 0.5 + (i % 2) * 6.25, 1.45 + Math.floor(i / 2) * 2.72, 6.08, 2.57, dm.nom + ' : ' + l.length + ' faits, ' + trd(l).nom.toLowerCase(), l.slice(0, 3).map((f) => couper(f.titre, 110)));
      });
    }

    // ── Graphiques communs ──
    const moisListe = m.mois.length ? m.mois : [moisDe(m.fin)];
    const graphique = (s, series, x, y, w, h, o) => {
      s.addChart('bar', series, Object.assign({ x, y, w, h, barDir: 'col', barGrouping: 'clustered', showLegend: series.length > 1, legendPos: 'b', legendFontSize: 10, catAxisLabelFontSize: 10, valAxisLabelFontSize: 10, showValue: series.length === 1, dataLabelFontSize: 10, chartColors: [VERT, 'B91C1C', 'D97706', '1B5FA8', BRONZE, GRIS] }, o || {}));
    };
    const parMois = (nom, l) => ({ name: nom, labels: moisListe.map(nomMois), values: moisListe.map((mm) => l.filter((f) => moisDe(f.ts) === mm).length) });
    const lecture = (l) => { const x = l.slice().sort(parGravite).find((f) => f.implique); return x ? [x.implique] : []; };
    if (appui) {
      {
        // Chiffres avec leur base à gauche, mots clés à droite : une diapo.
        const s = entete('Chiffres clés et mots clés', 'Du ' + dateLongue(m.debut) + ' au ' + dateLongue(m.fin));
        tableau(s, ['Indicateur', 'Valeur', 'Base de calcul'], appui.chiffres.map((k) => [{ t: k.nom, o: { bold: true } }, { t: k.valeur, o: { bold: true, color: VERT } }, { t: k.base }]), [2.5, 1.6, 4.1], 1.45, { taille: 11, rang: 0.45 });
        const liste = (l, n) => l.slice(0, n).map((x) => x.mot + ' (' + x.n + ')').join(', ');
        const x = 8.95, w = 3.88;
        boite(s, x, 1.45, w, 2.3, 'Thèmes', appui.motsCles.themes.length ? [liste(appui.motsCles.themes, 10)] : ['Aucun mot clé reconnu dans les titres.'], { taille: 12, puces: false });
        boite(s, x, 3.85, w, 1.45, 'Acteurs cités', appui.motsCles.acteurs.length ? [liste(appui.motsCles.acteurs, 6)] : ['Aucun acteur armé reconnu dans les titres.'], { taille: 12, puces: false });
        boite(s, x, 5.4, w, 1.3, 'Lieux les plus cités', appui.motsCles.lieux.length ? [liste(appui.motsCles.lieux, 6)] : ['Localités non précisées.'], { taille: 12, puces: false });
        s.addText(appui.methode, { x: 0.5, y: 6.72, w: 12.33, h: 0.3, fontSize: 9, italic: true, color: GRIS });
      }
      if (appui.points.length) {
        // Tous les constats sur une diapo, en deux colonnes, chacun avec ses faits.
        const s = entete('Analyse étayée', 'Chaque constat, puis les faits datés qui le fondent');
        const moitie = Math.ceil(appui.points.length / 2);
        [appui.points.slice(0, moitie), appui.points.slice(moitie)].forEach((lot, c) => {
          const runs = [];
          lot.forEach((pt) => {
            runs.push({ text: pt.titre, options: { bold: true, fontSize: 13, color: VERT, breakLine: true, paraSpaceBefore: 8 } });
            runs.push({ text: pt.texte, options: { fontSize: 11, breakLine: true } });
            pt.preuves.forEach((x) => runs.push({ text: couper(x.titre, 300) + ' (' + [x.date, region ? x.pays : x.ville, x.source].filter(Boolean).join(' · ') + ')', options: { bullet: true, fontSize: 10, breakLine: true } }));
          });
          if (runs.length) s.addText(runs, { x: 0.5 + c * 6.27, y: 1.35, w: 6.06, h: 5.6, color: ENCRE, valign: 'top', fit: 'shrink', margin: 0 });
        });
      }
    }
    const surveiller = (l) => [...new Set(l.slice().sort(parGravite).map((f) => f.surveiller).filter(Boolean))].slice(0, 2);

    const slideDomaine = (titre, liste, sous, lectureFixe) => {
      const l = liste.slice().sort(parGravite).slice(0, 7).sort(parDate);
      const s = entete(titre, sous);
      if (!l.length) { s.addText('Aucun fait retenu sur la période.', { x: 0.75, y: 1.6, w: 11, h: 0.5, fontSize: 14, italic: true, color: GRIS }); return; }
      const avecSrc = l.some((f) => f.media);
      tableau(s, ['Date', region ? 'Pays · lieu' : 'Lieu', 'Fait'].concat(avecSrc ? ['Source'] : []), l.map((f) => [dateCourte(f.ts), [region ? f.pays : null, f.ville].filter(Boolean).join(' · ') || '—', couper(f.titre, 300)].concat(avecSrc ? [couper(String(f.media || '—').split(/\s+[-–—|]\s+|\s*:\s+/)[0], 40)] : [])), avecSrc ? [1.1, 2.0, 7.2, 2.03] : [1.1, 2.0, 9.23], 1.45, { rang: 0.5 });
      const lec = lectureFixe ? [lectureFixe] : lecture(liste);
      if (lec.length) boite(s, 0.5, 5.75, 12.33, 1.15, 'Lecture : ce que ça implique', lec.map((x) => couper(x, 600)), { puces: false, taille: 11 });
    };

    if (!region) {
      intercalaire('I', 'Situation sociopolitique', P('politique').length + ' faits politiques et ' + P('social').length + ' faits sociaux retenus.');
      {
        const s = entete('Chronologie sociopolitique', 'Les faits les plus lourds de la période, dans l’ordre');
        chronologie(s, P('politique').concat(P('social')).sort(parGravite).slice(0, 6).sort(parDate), 1.8);
        graphique(s, [parMois('Politique', P('politique')), parMois('Social', P('social'))], 0.5, 4.5, 12.33, 2.45);
      }
      slideDomaine('Vie politique', P('politique'), trd(P('politique')).nom + ' sur la période');
      slideDomaine('Front social', P('social'), 'Grèves, manifestations, accidents et catastrophes');
      intercalaire('II', 'Situation économique', P('economie').length + ' faits économiques à impact retenus.');
      slideDomaine('Économie et coût de la vie', P('economie'), trd(P('economie')).nom + ' sur la période', 'Surveiller les effets sur les prix, l’emploi et l’approvisionnement, et les tensions sociales qui peuvent toucher vos sites.');
      intercalaire('III', 'Situation sécuritaire', P('securite').length + ' faits de sécurité, ' + pluriel(m.incidents.length, 'incident vérifié', 'incidents vérifiés') + '.');
    } else {
      intercalaire('I', 'Contexte régional', F.length + ' faits de sûreté retenus dans ' + m.paquets.length + ' pays.');
    }
    {
      const s = entete('Évolution des risques', 'Faits retenus par mois et par type. La collecte s’étoffe : comparer les proportions, pas les volumes.');
      graphique(s, types.slice(0, 4).map((t) => parMois(t.nom, t.faits)).concat(types.length ? [] : [parMois('Faits', F)]), 0.5, 1.4, 8.6, 5.5);
      boite(s, 9.35, 1.4, 3.48, 5.5, 'À retenir', types.slice(0, 5).map((t) => t.nom + ' : ' + t.faits.length + ' faits, ' + trd(t.faits).nom.toLowerCase()), { taille: 12 });
    }
    {
      const s = entete(region ? 'Les pays les plus touchés' : 'Où se concentrent les faits', region ? 'Faits retenus par pays' : 'Localités les plus citées');
      if (lieux.length) graphique(s, [{ name: 'Faits', labels: lieux.map((x) => x.nom), values: lieux.map((x) => x.nombre) }], 0.5, 1.4, 6.6, 5.5, { barDir: 'bar', catAxisOrientation: 'maxMin', chartColors: [VERT] });
      tableau2(s, lieux);
    }
    function tableau2(s, l) {
      const rangs = [['Type de risque', 'Faits', 'Tendance']].concat(types.slice(0, 6).map((t) => [t.nom, String(t.faits.length), trd(t.faits).signe + ' ' + trd(t.faits).nom]));
      s.addTable(rangs.map((r, i) => r.map((c) => ({ text: c, options: { fontSize: 11, bold: !i, color: i ? ENCRE : 'FFFFFF', fill: { color: i ? (i % 2 ? 'FFFFFF' : PANNEAU) : VERT } } }))), { x: 7.35, y: 1.45, w: 5.48, colW: [3.0, 0.8, 1.68], rowH: 0.42, border: { type: 'solid', color: FILET, pt: 0.75 } });
      if (!l.length) s.addText('Aucune localité nommée.', { x: 0.75, y: 1.6, w: 6, h: 0.4, fontSize: 13, italic: true, color: GRIS });
    }

    if (!region) {
      types.slice(0, 4).forEach((t) => {
        const l = t.faits.slice().sort(parGravite);
        const s = entete(t.nom, t.faits.length + ' faits · ' + trd(t.faits).nom.toLowerCase());
        l.slice(0, 4).sort(parDate).forEach((f, i) => boite(s, 0.5 + (i % 2) * 4.2, 1.45 + Math.floor(i / 2) * 2.35, 4.05, 2.2, dateCourte(f.ts) + (f.ville ? ' · ' + f.ville : ''), [couper(f.titre, 130), f.media ? 'Source : ' + f.media : ''].filter(Boolean), { puces: false, taille: 11 }));
        boite(s, 9.0, 1.45, 3.83, 2.2, 'Ce que ça implique', lecture(l).map((x) => couper(x, 600)), { puces: false, taille: 11 });
        boite(s, 9.0, 3.8, 3.83, 2.2, 'À surveiller', surveiller(l).map((x) => couper(x, 400)), { taille: 11 });
      });
    } else {
      const s = entete('Les faits les plus lourds de la période', 'Dans l’ordre');
      chronologie(s, F.slice().sort(parGravite).slice(0, 6).sort(parDate), 2.2);
    }
    if (m.incidents.length) {
      const s = entete('Chronologie des incidents vérifiés', 'Recoupés ; les plus récents');
      tableau(s, ['Date', region ? 'Pays' : 'Niveau', 'Incident'], m.incidents.slice(-11).map((x) => [dateCourte(x.ts) + ' ' + new Date(x.ts).getUTCFullYear(), region ? x.pays : x.niveau.toUpperCase(), couper(x.titre, 140)]), [1.6, 2.0, 8.73], 1.45, { rang: 0.42 });
    }

    // ── Pays (région) ──
    if (region) {
      intercalaire('II', 'Situation par pays', 'Les pays les plus touchés, puis le comparatif de tous.');
      m.paquets.filter((p) => p.faits.length).slice().sort((a, b) => b.faits.length - a.faits.length).slice(0, 8).forEach((p) => {
        const dm = (cle) => p.faits.filter((f) => f.domaine === cle).sort(parGravite);
        const mc = Ch ? Ch.analyser(p.faits, { sources: false, perimetre: 'pays' }).motsCles.themes.slice(0, 3).map((x) => x.mot + ' (' + x.n + ')').join(', ') : '';
        const s = entete(p.nom, 'Niveau d’alerte : ' + (p.niveau || '—').toUpperCase() + ' · poids dans la région : ' + trd(p.faits).nom.toLowerCase() + (mc ? ' · mots clés : ' + mc : ''));
        s.addShape('rect', { x: 0.5, y: 1.45, w: 3.0, h: 5.4, fill: { color: PANNEAU }, line: { color: FILET, width: 0.75 } });
        s.addText('EN CHIFFRES', { x: 0.6, y: 1.55, w: 2.8, h: 0.35, fontSize: 11, bold: true, color: BRONZE });
        [[p.faits.length, 'faits retenus'], [p.faits.filter((f) => (RANG[f.niveau] ?? 3) <= 1).length, 'faits graves'], [m.incidents.filter((x) => x.cy === p.cy).length, 'incidents vérifiés'], [topN(p.faits, (f) => f.ville, 999).length, 'localités citées']]
          .forEach(([v, nom], i) => s.addText([{ text: String(v), options: { fontSize: 30, bold: true, color: VERT, breakLine: true } }, { text: nom, options: { fontSize: 11, color: ENCRE } }], { x: 0.6, y: 1.95 + i * 1.18, w: 2.8, h: 1.1 }));
        [['politique', 'Politique'], ['securite', 'Sécurité'], ['social', 'Social']].forEach(([cle, nom], i) => {
          const l = dm(cle);
          boite(s, 3.7, 1.45 + i * 1.82, 9.13, 1.7, nom + ' · ' + l.length + ' faits', l.length ? l.slice(0, 3).map((f) => dateCourte(f.ts) + ' : ' + couper(f.titre, 300)) : ['Aucun fait retenu.'], { taille: 11 });
        });
        const s2 = entete(p.nom + ' : chronologie et lecture', 'Faits marquants de la période');
        chronologie(s2, p.faits.slice().sort(parGravite).slice(0, 5).sort(parDate), 1.5);
        boite(s2, 0.5, 4.55, 6.08, 2.35, 'Ce que ça implique', lecture(p.faits.slice().sort(parGravite)).map((x) => couper(x, 600)), { puces: false });
        boite(s2, 6.75, 4.55, 6.08, 2.35, 'Points d’attention', surveiller(p.faits).map((x) => couper(x, 400)));
      });
      intercalaire('III', 'Enjeux transversaux', 'Évolution comparée et tendances communes.');
      {
        const s = entete('Comparatif pays par pays', 'Part de chaque pays dans la région : première → seconde moitié de la période couverte');
        const l = m.paquets.filter((p) => p.faits.length).sort((a, b) => b.faits.length - a.faits.length).slice(0, 12);
        const pc = (x) => Math.round(x * 100) + ' %';
        tableau(s, ['Pays', 'Sécurité', 'Politique', 'Social'], l.map((p) => [{ t: p.nom, o: { bold: true } }].concat(['securite', 'politique', 'social'].map((cle) => {
          const x = parts(p.faits.filter((f) => f.domaine === cle), P(cle), m.debut, m.fin);
          return { t: pc(x.a) + ' → ' + pc(x.b), o: { color: x.b > x.a * 1.15 ? 'B91C1C' : x.b < x.a * 0.85 ? '15803D' : ENCRE, align: 'center' } };
        }))), [4.33, 2.67, 2.67, 2.66], 1.45, { rang: 0.4 });
      }
      {
        const s = entete('Tendances régionales', 'Ce qui relie les pays');
        types.slice(0, 5).forEach((t, i) => {
          const pays = topN(t.faits, (f) => f.pays, 3).map((x) => x.nom).join(', ');
          s.addShape('rect', { x: 0.5, y: 1.45 + i * 1.08, w: 0.12, h: 0.9, fill: { color: BRONZE } });
          s.addText([{ text: t.nom + ' : ' + trd(t.faits).nom.toLowerCase(), options: { bold: true, fontSize: 16, breakLine: true } }, { text: t.faits.length + ' faits, surtout au ' + pays + '.', options: { fontSize: 12 } }], { x: 0.8, y: 1.45 + i * 1.08, w: 12, h: 0.9, color: ENCRE, valign: 'middle' });
        });
      }
    }

    // Rendez-vous qui touchent la sûreté seulement ; l'agenda complet reste dans son module.
    const agenda = (m.agenda || []).filter((e) => e.ts >= m.fin - 86400000 && RENDEZ_VOUS.test(sansAccents(e.titre)) && !HORS_SUJET.test(sansAccents(e.titre)) && !/manifestation d.interet|appel d.offres/i.test(sansAccents(e.titre)));
    // ── Perspectives ──
    intercalaire('IV', region ? 'Perspectives' : 'Conclusion et perspectives', 'Ce qui peut arriver, ce qu’il faut suivre et préparer.');
    if (!region) {
      const s = entete('Bilan', 'Les tendances de fond');
      [['politique', 'Sociopolitique'], ['securite', 'Sécurité'], ['economie', 'Économie']].forEach(([cle, nom], i) => {
        const l = cle === 'politique' ? P('politique').concat(P('social')) : P(cle), t = trd(l), x = 0.5 + i * 4.16;
        s.addShape('ellipse', { x: x + 1.7, y: 1.5, w: 0.55, h: 0.55, fill: { color: NIVEAUX[niveauDomaine(l, cle, niveauPays)].col } });
        boite(s, x, 2.2, 4.0, 4.5, nom + ' : ' + t.nom.toLowerCase(), l.slice().sort(parGravite).slice(0, 4).map((f) => couper(f.titre, 300)), { taille: 12 });
      });
    }
    if (agenda.length) {
      const s = entete('Échéances à surveiller', 'Rendez-vous annoncés dans la presse suivie');
      const jours = (e) => (e.ts - m.fin) / 86400000;
      [['Dans les 30 jours', (e) => jours(e) <= 30], ['De 1 à 3 mois', (e) => jours(e) > 30 && jours(e) <= 90], ['Au-delà', (e) => jours(e) > 90]].forEach(([t, garder], i) => {
        const l = agenda.filter(garder).sort(parDate).slice(0, 7);
        boite(s, 0.5 + i * 4.16, 1.45, 4.0, 5.45, t, l.length ? l.map((e) => dateCourte(e.ts) + (region ? ' · ' + e.pays : '') + ' : ' + couper(e.titre, 300)) : ['Aucun rendez-vous annoncé à ce jour.'], { taille: 11 });
      });
    }
    {
      const s = entete('Signaux d’alerte à suivre', 'Par type de risque');
      const l = types.slice(0, 4);
      tableau(s, ['Risque', 'Signaux à suivre', 'Tendance'], l.map((t) => [{ t: t.nom, o: { bold: true } }, couper(surveiller(t.faits).join(' ') || 'Suites données par les autorités et reprise par d’autres médias.', 260), { t: trd(t.faits).signe + ' ' + trd(t.faits).nom, o: { color: trd(t.faits).col, bold: true } }]), [3.0, 7.4, 1.93], 1.45, { taille: 12, rang: 1.0 });
    }
    {
      const s = entete('Scénarios', 'Hypothèses à valider, sans probabilité chiffrée');
      const t1 = types[0] ? types[0].nom.toLowerCase() : 'les risques';
      const lieu = lieux[0] ? lieux[0].nom : m.libelle;
      [['Central : poursuite', 'D97706', ['Le rythme actuel continue.', t1.replace(/^./, (c) => c.toUpperCase()) + ' reste le premier risque.', 'Foyer à suivre : ' + lieu + '.']],
        ['Dégradé : choc', 'B91C1C', ['Hausse marquée de ' + (types[0] ? t1 : 'la violence') + ' ou extension hors de ' + lieu + '.', 'Déclencheurs : échéance politique contestée, grève générale, fermeture d’axe ou de frontière.', 'Effet : restrictions de déplacement, fermetures de sites.']],
        ['Favorable : détente', '15803D', ['Baisse durable des faits graves sur deux mois consécutifs.', 'Signes : accords appliqués, axes rouverts, aucun incident vérifié nouveau.', 'Effet : retour progressif aux consignes du niveau inférieur.']]]
        .forEach(([t, col, lignes], i) => {
          const x = 0.5 + i * 4.16;
          s.addShape('rect', { x, y: 1.45, w: 4.0, h: 0.8, fill: { color: col } });
          s.addText(t, { x, y: 1.45, w: 4.0, h: 0.8, fontSize: 17, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle' });
          boite(s, x, 2.3, 4.0, 4.6, null, lignes, { taille: 13 });
        });
    }
    {
      const s = entete('Recommandations', region ? 'Selon le niveau le plus élevé de la zone : ' + String(m.niveauRecommande || '').toUpperCase() : 'Consignes du niveau ' + String(m.niveauRecommande || '').toUpperCase() + ', à adapter à vos sites');
      const c = m.mesures || {};
      [['Expatriés', c.expatries], ['Personnel local', c.locaux], ['Sites', c.installations], ['Véhicules et déplacements', c.vehicules]].forEach(([t, l], i) => {
        boite(s, 0.5 + (i % 2) * 6.25, 1.45 + Math.floor(i / 2) * 2.72, 6.08, 2.57, t, (l && l.length ? l : ['Vigilance habituelle.']).map((x) => couper(x, 400)), { taille: 13 });
      });
    }
    {
      const signaux = [types[0] && (types[0].nom + ' : ' + (surveiller(types[0].faits)[0] || 'suites des autorités.')),
        lieux[0] && ((region ? 'Pays ' : 'Localité ') + lieux[0].nom + ' : ' + lieux[0].nombre + ' faits sur la période, à suivre en premier.'),
        agenda.slice().sort(parDate)[0] && ('Prochaine échéance, le ' + dateCourte(agenda.slice().sort(parDate)[0].ts) + ' : ' + couper(agenda.slice().sort(parDate)[0].titre, 140))].filter(Boolean);
      const s = entete(signaux.length === 3 ? 'Trois signaux à suivre en priorité' : 'Signaux à suivre en priorité', m.libelle);
      (signaux.length ? signaux : ['Aucun signal dégagé des faits de la période.']).forEach((t, i) => {
        const y = 1.6 + i * 1.6;
        s.addText(String(i + 1), { x: 0.75, y, w: 0.9, h: 1.2, fontSize: 48, bold: true, color: BRONZE });
        s.addText(couper(t, 600), { x: 1.9, y: y + 0.1, w: 10.8, h: 1.1, fontSize: 18, color: ENCRE, valign: 'middle', fit: 'shrink' });
      });
    }
    return pptx;
  }

  const api = { construire, powerpoint, pertinent, domaineDe, tendance, parts, periodeTexte, TYPES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.SentiqBilan = api;
})(typeof window !== 'undefined' ? window : globalThis);

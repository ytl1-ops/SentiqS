// Rapport mensuel de sûreté en Word (.docx) : mêmes pages, mêmes couleurs, même
// ordre que la version PowerPoint (voir rapport-grsci.js), mais en VRAIS
// textes, tableaux et images que l'on peut modifier — jamais une page aplatie
// en image. Une page Word = une diapositive (page 16:9 en paysage).
//
// La bibliothèque `docx` est injectée comme pptxgenjs l'est : le module se
// teste sans elle, avec un faux qui enregistre ce qu'on lui demande.
const fs = require('node:fs');
const path = require('node:path');
const g = require('./rapport-grsci.js');
const redaction = require('./redaction-grsci');

// Comme le PowerPoint, il respecte la présentation du modèle du groupe : pas de
// niveau d'alerte, de confiance, de score ni de cotation (notions de l'appli).
// L'indice de confiance, ajouté le 23/10/2026, a été retiré le 14/11/2026 à la
// demande de YORO (« incompréhensible ») ; la cotation reste.
//
// Page 16:9 du modèle (954 × 540 pt), en vingtièmes de point.
const LARGEUR = 19080;
const HAUTEUR = 10800;
const MARGE = 700;
const UTILE = LARGEUR - 2 * MARGE;

function construireWord(D, donnees) {
  // Avant toute page : le sommaire écrit déjà les titres.
  redaction.reglerRendu({ sansSource: donnees.sansSource });
  const { jour, emetteur } = donnees;
  const P = g.perimetreDe(donnees);
  const em = emetteur || g.lireEmetteur();
  const {
    Document, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType, AlignmentType,
    BorderStyle, ImageRun, Footer, PageNumber, PageOrientation, HeightRule, VerticalAlign,
    HorizontalPositionRelativeFrom, VerticalPositionRelativeFrom, TextWrappingType, ExternalHyperlink,
  } = D;
  // Composé dans l'appli (25/11/2026) : les images du modèle et le logo
  // arrivent en octets (g.ressources, em.logoData) au lieu du disque.
  const img = (f) => g.ressources[f] || fs.readFileSync(path.join(g.ASSETS, f));
  const logo = () => em.logoData || fs.readFileSync(em.logo);
  const AUCUNE = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const SANS_BORDURE = { top: AUCUNE, bottom: AUCUNE, left: AUCUNE, right: AUCUNE };
  const FILET = (c) => ({ style: BorderStyle.SINGLE, size: 6, color: c || g.TEXTE });
  const CADRE = { top: FILET(), bottom: FILET(), left: FILET(), right: FILET() };

  const run = (t, o) => new TextRun(Object.assign({ text: t, font: g.POLICE, size: 19, color: g.TEXTE }, o || {}));
  const par = (enfants, o) => new Paragraph(Object.assign({ children: Array.isArray(enfants) ? enfants : [enfants] }, o || {}));
  let premiere = true;
  // Chaque « diapositive » commence sur une nouvelle page, sauf la première.
  const debutPage = () => { const r = !premiere; premiere = false; return r; };

  // Drapeau : un petit tableau de bandes, modifiable comme le reste.
  function drapeau(code) {
    const f = g.DRAPEAUX[code];
    if (!f) return par(run(''), { keepNext: true });
    const cel = (c, o) => new TableCell(Object.assign({ shading: { type: ShadingType.CLEAR, fill: c, color: 'auto' }, borders: CADRE, children: [par(run('', { size: 2 }), { keepNext: true })] }, o || {}));
    let lignes;
    if (f.dir === 'bj') {
      lignes = [new TableRow({ height: { value: 300, rule: HeightRule.EXACT }, children: [cel(f.c[0], { rowSpan: 2, width: { size: 480, type: WidthType.DXA } }), cel(f.c[1], { width: { size: 720, type: WidthType.DXA } })] }),
        new TableRow({ height: { value: 300, rule: HeightRule.EXACT }, children: [cel(f.c[2], { width: { size: 720, type: WidthType.DXA } })] })];
    } else if (f.dir === 'v') {
      const w = Math.round(1200 / f.c.length);
      lignes = [new TableRow({ height: { value: 600, rule: HeightRule.EXACT }, children: f.c.map((c) => cel(c, { width: { size: w, type: WidthType.DXA } })) })];
    } else {
      lignes = f.c.map((c) => new TableRow({ height: { value: Math.round(600 / f.c.length), rule: HeightRule.EXACT }, children: [cel(c, { width: { size: 1200, type: WidthType.DXA } })] }));
    }
    return new Table({ width: { size: 1200, type: WidthType.DXA }, columnWidths: f.dir === 'v' ? f.c.map(() => Math.round(1200 / f.c.length)) : f.dir === 'bj' ? [480, 720] : [1200], rows: lignes });
  }

  // En-tête de page : pastille verte numérotée, titre souligné, drapeau.
  function entete(num, titre, pays) {
    const cell = (enfants, w, o) => new TableCell(Object.assign({ borders: SANS_BORDURE, width: { size: w, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER, children: enfants }, o || {}));
    const tableau = new Table({
      width: { size: UTILE, type: WidthType.DXA }, columnWidths: [1000, UTILE - 1000 - 1500, 1500],
      rows: [new TableRow({ children: [
        cell([par(run(num, { font: g.POLICE_TITRE, size: g.taillePastille(num) * 2 - 4, color: 'FFFFFF' }), { alignment: AlignmentType.CENTER, keepNext: true })], 1000, { shading: { type: ShadingType.CLEAR, fill: g.VERT, color: 'auto' } }),
        cell([par(run(titre, Object.assign({ font: g.POLICE_TITRE, size: 40, color: g.VERT }, /^- /.test(titre) ? { underline: {} } : {})), { indent: { left: 200 }, keepNext: true })], UTILE - 1000 - 1500),
        cell([drapeau(pays)], 1500),
      ] })],
    });
    // Document continu sur fond blanc (YORO, 19/12/2026 : « réduire au max le
    // nombre de pages ») : plus de saut de page avant chaque en-tête.
    return [new Paragraph({ children: [], keepNext: true, spacing: { after: 0, before: 160 }, run: { size: 2 } }), tableau, par(run('', { size: 12 }), { keepNext: true, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: 'A3A3A3', space: 1 } } })];
  }

  // Une fiche par actu (demande de YORO du 14/11/2026), même contenu que le
  // PowerPoint (g.ficheTexte) : titre, extrait cité, sources, photo de la
  // source à droite avec son crédit ; sans photo, le texte prend la largeur.
  function ficheWord(f, derniere, faitsPays) {
    const c = g.ficheTexte(f, faitsPays);
    const texte = [par(run(c.titre, { bold: true, color: g.VERT, size: 19 }), { spacing: { before: 80, after: 40 } })];
    texte.push(c.extrait
      ? par([run(c.extrait.source + ' : ' + c.extrait.langue, { bold: true, size: 19 }), run('« ' + c.extrait.texte + ' »', { italics: true, size: 17 })], { spacing: { after: 40 } })
      : par(run(c.sansExtrait, { italics: true, color: g.LEGERE, size: 19 }), { spacing: { after: 40 } }));
    if (c.extrait2) texte.push(par([run(c.extrait2.source + ' : ', { bold: true, size: 19 }), run('« ' + c.extrait2.texte + ' »', { italics: true, size: 17 })], { spacing: { after: 40 } }));
    // L'analyse après chaque actu (24/11/2026), même texte que le PowerPoint,
    // sans libellé depuis le 25/11/2026 (YORO : « sans indiquer analyse »).
    texte.push(par(run(g.texteAnalyse(c.analyse), { size: 19 }), { spacing: { before: 40, after: 40 } }));
    const restants = c.sources.filter((x) => !c.liens.some((l) => l.source === x));
    texte.push(par([
      run(c.t.etiquette, { bold: true, size: 19 }),
      ...c.liens.flatMap((l, i) => [run(i ? ' · ' : '', { size: 19 }), new ExternalHyperlink({ link: l.url, children: [run(l.source || 'article', { color: g.VERT, size: 19, underline: {} })] })]),
      ...(c.liens.length ? [] : [run(c.t.source, { size: 17 })]),
      run((restants.length && c.liens.length ? ' · ' + restants.join(' · ') : '') + (c.t.quand ? ' \u2014 ' + c.t.quand : ''), { size: 19 }),
      ...(c.t.cotation ? [run('   \u00B7   Cotation\u00A0:\u00A0' + c.t.cotation, { size: 19, bold: true })] : []),
    ]));
    if (c.video) texte.push(par(new ExternalHyperlink({ link: c.video, children: [run('Voir la vidéo de la source', { color: g.VERT, size: 19, underline: {} })] })));
    const photo = f.photo && f.photo.data && !redaction.rendu().sansSource ? f.photo : null;
    const bas = derniere ? AUCUNE : { style: BorderStyle.SINGLE, size: 4, color: 'D1D5DB' };
    const bordures = { top: AUCUNE, left: AUCUNE, right: AUCUNE, bottom: bas };
    const LARGE_PHOTO = 5200;
    const cellules = [new TableCell({ borders: bordures, width: { size: photo ? UTILE - LARGE_PHOTO : UTILE, type: WidthType.DXA }, margins: { right: 200, bottom: 80 }, children: texte })];
    if (photo) {
      // Pixels à 96 ppp : 330 px de large au plus, 190 de haut.
      let w = 330, h = Math.round(330 * photo.h / photo.w);
      if (h > 190) { h = 190; w = Math.round(190 * photo.w / photo.h); }
      const credit = photo.lien
        ? new ExternalHyperlink({ link: photo.lien, children: [run('Photo : \u00A9 ' + (photo.credit || 'source'), { size: 16, color: g.VERT, underline: {} })] })
        : run('Photo : \u00A9 ' + (photo.credit || 'source'), { size: 16, color: g.LEGERE });
      cellules.push(new TableCell({ borders: bordures, width: { size: LARGE_PHOTO, type: WidthType.DXA }, margins: { bottom: 120 }, children: [
        par(new ImageRun({ data: photo.data, transformation: { width: w, height: h } }), { alignment: AlignmentType.CENTER, spacing: { before: 120 } }),
        par(credit, { alignment: AlignmentType.RIGHT }),
      ] }));
    }
    return new Table({ width: { size: UTILE, type: WidthType.DXA }, columnWidths: photo ? [UTILE - LARGE_PHOTO, LARGE_PHOTO] : [UTILE], rows: [new TableRow({ cantSplit: true, children: cellules })] });
  }
  function lignesFaits(faits, faitsPays) {
    return faits.map((f, i) => ficheWord(f, i === faits.length - 1, faitsPays));
  }

  // Un fait marquant rédigé (demande du 23/10/2026) : même texte que la page
  // PowerPoint (redaction-grsci.js), photo de la source à droite avec son
  // crédit et le lien ; sans photo, le texte prend toute la largeur.
  function faitMarquant(f, nomPays, faitsPays) {
    const r = redaction.rediger(f, nomPays);
    const a = redaction.analyserFait(f, faitsPays);
    const t = g.faitTexte(f);
    // Le texte coule sous le titre, sans intertitre (25/11/2026), comme le
    // PowerPoint : contexte, citations, puis ce qui les commente.
    const texte = [
      par(run(r.titre, { bold: true, color: g.VERT, size: 28, font: g.POLICE_TITRE }), { spacing: { before: 100, after: 40 } }),
      par(run(r.contexte, { size: 19, color: g.LEGERE }), { spacing: { after: 40 } }),
      ...(r.extraits.length
        ? r.extraits.map((e) => par([run(e.source + ' : ', { bold: true, size: 19 }), run('« ' + e.texte + ' »', { italics: true, size: 17 })], { spacing: { after: 40 } }))
        : [par(run(r.sansExtrait, { italics: true, color: g.LEGERE, size: 19 }))]),
      par(run([a.lecture, r.enjeux].filter(Boolean).join(' '), { size: 19 }), { spacing: { before: 60, after: 40 } }),
      par(run(a.surveiller, { size: 19 })),
    ];
    const liens = r.liens.slice(0, 4);
    const restants = r.sources.filter((x) => !liens.some((l) => l.source === x));
    texte.push(par([
      run(t.etiquette, { bold: true, size: 19 }),
      ...liens.flatMap((l, i) => [run(i ? ' · ' : '', { size: 19 }), new ExternalHyperlink({ link: l.url, children: [run(l.source || 'article', { color: g.VERT, size: 19, underline: {} })] })]),
      ...(liens.length ? [] : [run(t.source, { size: 17 })]),
      run((restants.length && liens.length ? ' · ' + restants.join(' · ') : '') + (t.quand ? ' \u2014 ' + t.quand : ''), { size: 19 }),
      ...(t.cotation ? [run('   \u00B7   Cotation\u00A0:\u00A0' + t.cotation, { size: 19, bold: true })] : []),
    ], { spacing: { before: 60 } }));
    if (r.video) texte.push(par(new ExternalHyperlink({ link: r.video, children: [run('Voir la vidéo de la source', { color: g.VERT, size: 19, underline: {} })] })));
    const photo = f.photo && f.photo.data && !redaction.rendu().sansSource ? f.photo : null;
    if (!photo) return texte;
    // Pixels à 96 ppp : 400 px de large au plus, 300 de haut.
    let w = 400, h = Math.round(400 * photo.h / photo.w);
    if (h > 300) { h = 300; w = Math.round(300 * photo.w / photo.h); }
    const credit = photo.lien
      ? new ExternalHyperlink({ link: photo.lien, children: [run('Photo : \u00A9 ' + (photo.credit || 'source'), { size: 16, color: g.VERT, underline: {} })] })
      : run('Photo : \u00A9 ' + (photo.credit || 'source'), { size: 16, color: g.LEGERE });
    const LARGE_PHOTO = 6400;
    return [new Table({
      width: { size: UTILE, type: WidthType.DXA }, columnWidths: [UTILE - LARGE_PHOTO, LARGE_PHOTO],
      rows: [new TableRow({ children: [
        new TableCell({ borders: SANS_BORDURE, width: { size: UTILE - LARGE_PHOTO, type: WidthType.DXA }, margins: { right: 200 }, children: texte }),
        new TableCell({ borders: SANS_BORDURE, width: { size: LARGE_PHOTO, type: WidthType.DXA }, children: [
          par(new ImageRun({ data: photo.data, transformation: { width: w, height: h } }), { alignment: AlignmentType.CENTER, spacing: { before: 200 } }),
          par(credit, { alignment: AlignmentType.RIGHT }),
        ] }),
      ] })],
    })];
  }

  const corps = [];

  // — Couverture sur fond blanc (YORO, 19/12/2026 : « fond blanc modifiable ») :
  // titre, émetteur, date et période en texte modifiable, sans photo de fond ;
  // la table des matières suit sur la même page.
  premiere = false;
  corps.push(par(run(g.TITRE_COUVERTURE[0] + ' ' + g.TITRE_COUVERTURE[1], { font: g.POLICE_TITRE, size: 56, color: g.VERT }), { alignment: AlignmentType.LEFT, spacing: { before: 0 }, border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: g.VERT, space: 4 } } }));
  const logoPx = (wMax, hMax) => { const w = Math.round(Math.min(wMax, hMax * em.logoRatio)); return { width: w, height: Math.round(w / em.logoRatio) }; };
  const ligneCouv = [run(em.identite, { font: g.POLICE_TITRE, size: 30, color: g.TEXTE, bold: true }), run('   \u00B7   ' + g.dateLongue(jour), { size: 19, color: g.TEXTE }), run('   \u00B7   ' + g.libellePeriode(jour, P.debut), { size: 22, color: g.LEGERE })];
  if (em.logo) corps.push(par(new ImageRun({ data: logo(), transformation: logoPx(120, 50) }), { spacing: { before: 120 } }));
  corps.push(par(ligneCouv, { spacing: { before: 80 } }));
  if (P.libelle) corps.push(par(run(P.libelle, { bold: true, size: 22, color: g.VERT }), { spacing: { before: 40 } }));

  // — L'essentiel en une page (27/12/2026), mêmes chiffres que le PowerPoint.
  const syn = g.syntheseRapport(P);
  if (syn.chiffres[0].n) {
    corps.push(...entete('\u2605', "- L'ESSENTIEL EN UNE PAGE"));
    const quart = Math.floor(UTILE / 4);
    corps.push(new Table({ width: { size: quart * 4, type: WidthType.DXA }, columnWidths: [quart, quart, quart, quart], rows: [new TableRow({ children: syn.chiffres.map((c) => new TableCell({
      borders: SANS_BORDURE, width: { size: quart, type: WidthType.DXA }, shading: { type: ShadingType.CLEAR, fill: 'F3F7F6', color: 'auto' }, margins: { top: 80, bottom: 80, left: 120 },
      children: [par(run(String(c.n), { font: g.POLICE_TITRE, size: 56, bold: true, color: g.VERT })), par(run(c.nom, { size: 20 }))],
    })) })] }));
    const barres = (titre, lignes) => {
      const max = Math.max(1, ...lignes.map((l) => l.nombre));
      corps.push(par(run(titre, { font: g.POLICE_TITRE, size: 28, color: g.VERT }), { spacing: { before: 160, after: 40 }, keepNext: true }));
      lignes.forEach((l) => corps.push(par([run(l.nom + '\t', { size: 20 }), run('\u2588'.repeat(Math.round(24 * l.nombre / max)) + ' ', { size: 16, color: g.VERT }), run(String(l.nombre), { size: 20, bold: true })], { tabStops: [{ type: 'left', position: 2600 }] })));
    };
    barres('Par rubrique', syn.rubriques);
    if (syn.lieux.length) barres(syn.titreLieux, syn.lieux);
    corps.push(par(run('\u00C0 retenir', { font: g.POLICE_TITRE, size: 28, color: g.VERT }), { spacing: { before: 160 }, keepNext: true }));
    syn.retenir.forEach((r) => corps.push(par([run([r.date, r.lieu].filter(Boolean).join(' \u00B7 ') + '  ', { size: 18, color: g.LEGERE }), run(r.titre, { size: 22, bold: true })], { spacing: { before: 60 }, border: { left: { style: BorderStyle.SINGLE, size: 24, color: r.grave ? 'B91C1C' : 'D97706', space: 8 } } })));
    if (syn.faire.length) {
      corps.push(par(run('\u00C0 faire', { font: g.POLICE_TITRE, size: 28, color: g.VERT }), { spacing: { before: 160 }, keepNext: true }));
      syn.faire.forEach((t) => corps.push(par(run('\u2022 ' + t, { size: 20 }), { spacing: { before: 40 } })));
    }
  }

  // — Table des matières : deux cadres, comme le modèle.
  corps.push(...entete('0', '- TABLE DES MATIÈRES'));
  {
    // Mêmes cadres que le sommaire du PowerPoint (g.cadresSommaire).
    const lignes = (l) => l.map((x) => (x.titre ? par(run(x.t, { bold: true, color: g.VERT, size: 20 }), { spacing: { before: 100 } })
      : x.puce ? par([run('\u25C6  ', { size: 16, color: '9D732E' }), run(x.t, { size: 18 })], { indent: { left: 240 } })
        : par(run(x.t, { italics: !!x.vide, size: 18 }))));
    const [cg, cd] = g.cadresSommaire(P);
    const bloc = (titre, enfants) => new TableCell({
      borders: CADRE, width: { size: Math.floor(UTILE / 2) - 100, type: WidthType.DXA }, margins: { top: 100, left: 150, right: 150 },
      children: [par(run(titre, { font: g.POLICE_TITRE, color: g.VERT, size: 30 }), { alignment: AlignmentType.CENTER }), ...enfants],
    });
    corps.push(par(run('', { size: 12 })));
    corps.push(new Table({
      width: { size: UTILE, type: WidthType.DXA }, columnWidths: [Math.floor(UTILE / 2), UTILE - Math.floor(UTILE / 2)],
      rows: [new TableRow({ children: [bloc(cg.titre, lignes(cg.lignes)), bloc(cd.titre, lignes(cd.lignes))] })],
    }));
  }

  // Plus de page ni d'intertitre intercalaire (19/12/2026, pages réduites) :
  // la note de rédaction et les pays sans fait suivent la table des matières,
  // comme dans le PowerPoint.
  const plan = g.planPerimetre(P);
  const absents = P.absents && P.absents.length ? 'Sans fait retenu sur la période : ' + P.absents.join(', ') + '.' : null;
  [redaction.noteRedaction(), absents].filter(Boolean).forEach((x) => corps.push(par(run(x, { italics: true, size: 18, color: g.LEGERE }), { spacing: { before: 60, after: 40 } })));
  // — Chiffres clés, mots clés et analyse étayée, comme le PowerPoint.
  const appui = g.appuiRapport(P, donnees.sansSource);
  if (appui) {
    corps.push(...entete('\u2605', '- CHIFFRES CLÉS, MOTS CLÉS ET ANALYSE'));
    appui.chiffres.forEach((k) => corps.push(par([run(k.nom + ' : ', { size: 16, bold: true }), run(k.valeur, { size: 16, bold: true, color: g.VERT }), run('   ' + k.base, { size: 14, color: g.LEGERE })], { spacing: { before: 40 } })));
    appui.lignesMots.forEach((t) => corps.push(par(run(t, { size: 16 }), { spacing: { before: 20 } })));
    corps.push(par(run(appui.methode, { italics: true, size: 16, color: g.LEGERE }), { spacing: { before: 80 } }));
    if (appui.points.length) corps.push(par(run('Analyse étayée', { font: g.POLICE_TITRE, size: 22, color: g.VERT }), { spacing: { before: 80 }, keepNext: true }));
    appui.points.forEach((pt) => {
      corps.push(par(run(pt.titre, { bold: true, size: 18, color: g.VERT }), { spacing: { before: 60 }, keepNext: true }));
      corps.push(par(run(pt.texte, { size: 16 }), { keepNext: !!pt.preuves.length }));
      pt.preuves.forEach((x) => corps.push(par([run('\u2022  ' + x.titre, { size: 15 }), run('  (' + [x.date, x.pays, x.source].filter(Boolean).join(' \u00B7 ') + ')', { size: 13, color: g.LEGERE })], { indent: { left: 240 } })));
    });
  }

  // — Pays principal (la Côte d'Ivoire dans le modèle) : rubriques, faits
  // rédigés d'abord, puis les fiches.
  if (P.principal) {
    const d = P.principal.d;
    for (const { rub, marquants, liste } of plan.principal) {
      if (!marquants.length && !liste.length) continue;
      corps.push(...entete(rub.num, '- ' + rub.titre, d.cy));
      marquants.forEach((f) => corps.push(...faitMarquant(f, d.nom || 'Côte d\'Ivoire', d.faits)));
      if (liste.length) corps.push(...lignesFaits(liste, d.faits));
    }
  }

  // — Groupe de pays (dynamiques régionales du modèle) : une rubrique
  // numérotée par pays, avec son drapeau.
  // Le modèle garde toujours son intercalaire régional ; un rapport composé
  // sur un seul pays n'en a pas.
  if (P.groupe && (P.groupe.pays.length || !P.principal || !P.libelle)) {
    plan.groupe.forEach(({ d, marquants, liste }, i) => {
      const titre0 = i === 0 ? d.nom + ' : situation ' + g.periode(jour) : d.nom;
      corps.push(...entete(g.romain(i + 1), titre0, d.cy));
      marquants.forEach((f) => corps.push(...faitMarquant(f, d.nom, d.faits)));
      if (liste.length) corps.push(...lignesFaits(liste, d.faits));
      else if (!marquants.length) corps.push(par(run('Aucun fait marquant relevé sur la période.', { italics: true, color: g.LEGERE, size: 20 }), { spacing: { before: 80 } }));
    });
  }

  // Plus de page « MERCI » (19/12/2026) : une page de moins.

  // Pied de page : logo et identité de l'émetteur encadrée, date et numéro —
  // comme le modèle, sans le nom ni le logo du groupe (27/10/2026).
  const pied = new Footer({ children: [new Table({
    width: { size: UTILE, type: WidthType.DXA }, columnWidths: [1500, UTILE - 1500 - 3000, 3000],
    rows: [new TableRow({ children: [
      new TableCell({ borders: SANS_BORDURE, width: { size: 1500, type: WidthType.DXA }, children: [par(em.logo ? new ImageRun({ data: logo(), transformation: logoPx(90, 40) }) : run(''))] }),
      new TableCell({ borders: CADRE, verticalAlign: VerticalAlign.CENTER, width: { size: UTILE - 4500, type: WidthType.DXA }, children: [par(run(g.piedTexte(em), { size: 22 }), { alignment: AlignmentType.CENTER })] }),
      new TableCell({ borders: SANS_BORDURE, verticalAlign: VerticalAlign.CENTER, width: { size: 3000, type: WidthType.DXA }, children: [par([run('|  ' + g.dateCourte(jour) + '   |   ', { size: 20 }), new TextRun({ children: [PageNumber.CURRENT], font: g.POLICE, size: 20, color: g.TEXTE })], { alignment: AlignmentType.RIGHT })] }),
    ] })],
  })] });

  return new Document({
    creator: em.identite,
    title: g.TITRE_DOCUMENT(jour) + (P.libelle ? ' — ' + P.libelle : ''),
    sections: [{
      properties: { page: { size: { width: HAUTEUR, height: LARGEUR, orientation: PageOrientation.LANDSCAPE }, margin: { top: 500, bottom: 700, left: MARGE, right: MARGE, header: 300, footer: 250 } } },
      footers: { default: pied },
      children: corps,
    }],
  });
}

function cheminWord(racine, jour) {
  return path.join(racine, String(jour).slice(0, 7) + '.docx');
}

async function ecrireWord(racine, D, donnees) {
  const doc = construireWord(D, donnees);
  fs.mkdirSync(racine, { recursive: true });
  const chemin = cheminWord(racine, donnees.jour);
  fs.writeFileSync(chemin, await D.Packer.toBuffer(doc));
  g.reconstruireIndex(racine);
  return chemin;
}

module.exports = { construireWord, ecrireWord, cheminWord };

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
    if (syn.lieux.length) barres(syn.titreLieux, syn.lieux);
    corps.push(par(run('\u00C0 retenir', { font: g.POLICE_TITRE, size: 28, color: g.VERT }), { spacing: { before: 160 }, keepNext: true }));
    syn.retenir.forEach((r) => corps.push(par([run([r.date, r.lieu].filter(Boolean).join(' \u00B7 ') + '  ', { size: 18, color: g.LEGERE }), run(r.titre, { size: 22, bold: true })], { spacing: { before: 60 }, border: { left: { style: BorderStyle.SINGLE, size: 24, color: r.grave ? 'B91C1C' : 'D97706', space: 8 } } })));
    if (syn.faire.length) {
      corps.push(par(run('\u00C0 faire', { font: g.POLICE_TITRE, size: 28, color: g.VERT }), { spacing: { before: 160 }, keepNext: true }));
      syn.faire.forEach((t) => corps.push(par(run('\u2022 ' + t, { size: 20 }), { spacing: { before: 40 } })));
    }
  }

  // — Matrice des risques puis une page par pays : le même plan que le
  // PowerPoint (g.planPages), depuis le 02/01/2027.
  const pages = g.planPages(P, jour);
  const filet = { style: BorderStyle.SINGLE, size: 4, color: 'D1D5DB' };
  const FINES = { top: filet, bottom: filet, left: filet, right: filet };
  const cellule = (enfants, w, o) => new TableCell(Object.assign({ borders: FINES, width: { size: w, type: WidthType.DXA }, margins: { top: 40, bottom: 40, left: 90, right: 90 }, children: enfants }, o || {}));
  const grille = (entetes, lignes, largeurs) => new Table({
    width: { size: largeurs.reduce((x, y) => x + y, 0), type: WidthType.DXA }, columnWidths: largeurs,
    rows: [new TableRow({ tableHeader: true, children: entetes.map((t, i) => cellule([par(run(t, { bold: true, color: 'FFFFFF' }))], largeurs[i], { shading: { type: ShadingType.CLEAR, fill: g.VERT, color: 'auto' } })) })]
      .concat(lignes.map((l) => new TableRow({ cantSplit: true, children: l.map((v, i) => cellule([par(run(v, { bold: i === 0 || !!g.COUL_NIVEAU[v], color: g.COUL_NIVEAU[v] || g.TEXTE }))], largeurs[i])) }))),
  });
  corps.push(new Paragraph({ children: [], pageBreakBefore: true, run: { size: 2 } }), ...entete('\u2605', '- MATRICE DES RISQUES : DÉCIDER'));
  corps.push(grille(['Pays', 'Risque prioritaire', 'Probabilité', 'Impact', 'Priorité', 'À faire'],
    g.matriceRisques(pages).map((l) => [l.pays, l.risque, l.probabilite, l.impact, l.priorite, l.action]),
    [2600, 3600, 1600, 1300, 1300, UTILE - 10400]));
  corps.push(par(run(g.noteMethode(P), { italics: true, size: 16, color: g.LEGERE }), { spacing: { before: 100 } }));

  const faitWord = (f) => [
    par([run([f.date, f.ville, f.cotation].filter(Boolean).join(' \u00B7 ') + (f.source ? ' \u00B7 ' : ''), { size: 15, color: f.grave ? 'B91C1C' : g.LEGERE }),
      ...(f.source ? [f.url ? new ExternalHyperlink({ link: f.url, children: [run(f.source, { size: 15, color: g.VERT, underline: {} })] }) : run(f.source, { size: 15, color: g.VERT })] : [])], { spacing: { before: 100 }, keepNext: true }),
    par(run(f.titre, { bold: true, size: 20 }), { keepNext: !!f.resume }),
    ...(f.resume ? [par(run(f.resume, { size: 17 }))] : []),
  ];
  const sous = (t) => par(run(t, { font: g.POLICE_TITRE, size: 26, color: g.VERT }), { spacing: { before: 80, after: 60 }, keepNext: true });
  const GAUCHE = Math.round(UTILE * 0.53), DROITE = UTILE - GAUCHE;
  const colonnes = (gauche, droite) => new Table({ width: { size: UTILE, type: WidthType.DXA }, columnWidths: [GAUCHE, DROITE], rows: [new TableRow({ children: [
    new TableCell({ borders: SANS_BORDURE, width: { size: GAUCHE, type: WidthType.DXA }, margins: { right: 300 }, children: gauche }),
    new TableCell({ borders: SANS_BORDURE, width: { size: DROITE, type: WidthType.DXA }, children: droite }),
  ] })] });
  const saut = () => new Paragraph({ children: [], pageBreakBefore: true, run: { size: 2 } });
  pages.forEach((p) => {
    corps.push(saut(), ...entete(p.num, p.nom, p.cy));
    const gauche = [sous('Observer : les faits')].concat(p.faits.length ? p.faits.flatMap(faitWord)
      : [par(run('Aucun fait publié sur la période. Ce n\'est pas forcément le calme.', { italics: true, color: g.LEGERE }))]);
    const droite = [sous('Orienter : les risques')];
    const w = DROITE - 300;
    if (p.risques.length) droite.push(grille(['Risque', 'Probabilité', 'Impact', 'Priorité'], p.risques.map((r) => [r.nom, r.probabilite, r.impact, r.priorite]), [w - 3900, 1600, 1100, 1200]));
    else droite.push(par(run('Aucun risque dégagé des faits publiés.')));
    const puces = (titre, lignes) => { if (lignes.length) droite.push(sous(titre), ...lignes.map((t) => par(run('\u2022 ' + t, { size: 18 }), { spacing: { after: 30 } }))); };
    puces('Décider : à faire', p.risques.map((r) => r.action).filter(Boolean).slice(0, 3));
    puces('Agir : à surveiller', p.risques.filter((r) => r.surveiller).slice(0, 2).map((r) => r.nom + ' : ' + r.surveiller));
    corps.push(colonnes(gauche, droite.concat(par(run('')))));
    if (p.suite.length) {
      corps.push(saut(), ...entete(p.num, p.nom + ' : autres faits', p.cy));
      const moitie = Math.ceil(p.suite.length / 2);
      corps.push(colonnes(p.suite.slice(0, moitie).flatMap(faitWord), p.suite.slice(moitie).flatMap(faitWord).concat(par(run('')))));
    }
  });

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

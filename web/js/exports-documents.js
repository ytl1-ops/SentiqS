// ═══════════════════════════════════════════════════════════════════════════
//  SentiqS — moteurs d'export Word, PDF et PowerPoint (23/12/2026)
//
//  Sortis de SentiqS_Web.html pour alléger l'ouverture (débits faibles,
//  téléphones et PC à faible mémoire) : la page ne les charge qu'au premier
//  export (chargerExportsDocuments). Script classique : il lit les fonctions
//  et constantes globales de la page et remplace, en se chargeant, les
//  fonctions d'attente du même nom. Ne rien y ajouter qui doive tourner à
//  l'ouverture.
// ═══════════════════════════════════════════════════════════════════════════
(function () {
async function exportPPTX(type) {
  if (await _verifierLimiteTelechargement('pptx')) return;
  type = type || 'rapport_complet';
  const btn = event?.target; btnSpin(btn);
  try {
    try { await chargerBibliotheque('pptx'); } catch (_) {}
    if (typeof PptxGenJS === 'undefined') throw new Error('pptxgenjs non chargé — verifiez la connexion internet');

    const TITRES_PPTX = {
      rapport_complet: rl('titres_rapport').rapport_complet.toUpperCase(),
      synthese: rl('titres_rapport').synthese.toUpperCase(),
      flux: rl('titres_rapport').flux.toUpperCase(),
      agenda: rl('titres_rapport').agenda.toUpperCase(),
      alertes: rl('titres_rapport').alertes.toUpperCase(),
      sources: rl('titres_rapport').sources.toUpperCase(),
    };
    const titrePPTX = TITRES_PPTX[type] || TITRES_PPTX.rapport_complet;

    const PERIODES = {
      hebdo:       {jours:7,  label:LANG==='en'?'Weekly':'Hebdomadaire'},
      mensuel:     {jours:30, label:LANG==='en'?'Monthly':'Mensuel'},
      trimestriel: {jours:90, label:LANG==='en'?'Quarterly':'Trimestriel'},
    };
    const periodeSel = (document.getElementById('rpPeriode')||{}).value || 'mensuel';
    let periode = PERIODES[periodeSel] || PERIODES.mensuel;
    // AUDIT DES RENDUS (22/12/2026). Le PowerPoint de la Synthèse, des
    // Alertes et de l'Agenda couvrait 30 jours (« mensuel ») et comptait
    // 5 292 actus, quand le PDF et le Word du même rapport en couvraient 36 h
    // et 611 : deux documents du même nom qui ne disaient pas la même chose.
    // Ces rapports prennent désormais, dans tous les formats, les mêmes faits
    // (getExportData : fenêtre d'actualité, portée du document).
    const memeFenetre = type !== 'rapport_complet' && type !== 'flux';
    if (memeFenetre) periode = { jours: FENETRE_ACTUALITE_MS / 86400000, label: (LANG === 'en' ? 'Last ' : 'Dernières ') + libelleFenetre() };

    const arts = memeFenetre ? getExportData() : getExportDataPeriode(periode.jours);
    // Images des sources (chargerImagesRapport), posees a droite du detail.
    const imagesPptx = await chargerImagesRapport(arts, 16);
    const perimetre = libellePerimetreRapport();
    const scopeCy = fRapportCy !== 'all' ? fRapportCy : null;
    const scopeZone = fRapportZone !== 'all' ? fRapportZone : null;

    const dateFin = new Date();
    const dateDebut = new Date(Date.now() - periode.jours*24*60*60*1000);
    const fmtD = d => d.toLocaleDateString(localeRapport(),{day:'2-digit',month:'long',year:'numeric'});

    // ── Palette : identité déjà établie par SentiqS, alignée sur le gabarit
    // imprimable (Claude Design) — mêmes hex que Word/PDF/l'aperçu HTML pour
    // une identité visuelle cohérente entre tous les formats d'export.
    const NAVY='0D1B2A', NAVY2='162840', BLUE='1B5FA8', SKY='7DD3FC';
    const RED='8B1A1A', MARRON='78350F', ORANGE='7C4A00', JAUNE='CA8A04', GREEN='0F4F2A';
    const INK='0B1622', MUTED='6B7280', PAPER='F5F8FB', LINE='E2E8EF';
    const LVL_COL = {crit:RED, high:ORANGE, mod:BLUE, ok:GREEN};

    // Identite d'envoi ("Signer en tant que") — meme correctif que Word/PDF/
    // l'apercu HTML : voir identiteRapportW dans exportWord. L'auteur du
    // fichier (metadonnee Proprietes de PowerPoint) est la personne qui
    // partage CE rapport, distincte de la marque/organisation (Societe).
    const identitePptx = (typeof identiteEnvoiActuelle==='function') ? identiteEnvoiActuelle(type) : '';
    const pres = new PptxGenJS();
    pres.layout = 'LAYOUT_WIDE';
    const emetteurP = emetteurRapport(type);
    pres.author = emetteurP;
    pres.company = nomMarqueActuelle();
    pres.title = titrePPTX + ' ' + periode.label + ' — ' + perimetre;

    const circle = (slide, x, y, d, color, opts={}) =>
      slide.addShape(pres.shapes.OVAL, {x, y, w:d, h:d, fill:{color}, line:{type:'none'}, ...opts});
    // Detail d'une actu sous son titre (voir detailRapportActu) : resume
    // coupe a la place disponible sur la diapositive, cotation et dates, lien
    // video cliquable. Renvoie la hauteur occupee, en pouces.
    const detailPptx = (slide, a, x, y, w, maxResume, sansImage) => {
      const d = detailRapportActu(a);
      let h = 0;
      // Analyse sûreté (voir analyseSureteActu) : la diapositive n'a pas la
      // place de trois lignes de plus sous chaque actu ; elles vont dans les
      // notes de la diapositive, lues par l'orateur et imprimables.
      if (d.analyse && d.analyse.lignes.length && typeof slide.addNotes === 'function') {
        // pptxgenjs 3.12 ajoute chaque appel aux notes existantes : un appel
        // par actu, la note de méthode une seule fois par diapositive.
        const premiere = !slide._notesSentiq;
        slide._notesSentiq = true;
        try { slide.addNotes((premiere ? '(' + d.analyse.note + ')\n\n' : '') + String(L(a.title) || '') + '\n' + d.analyse.texte + '\n\n'); } catch (_) {}
      }
      // Image a droite : le texte se retrecit d'autant, jamais l'inverse.
      const im = sansImage ? null : imagesPptx.get(a.id);
      const ih = 0.62, iw = Math.min(1.5, ih * (im ? im.ratio : 1));
      if (im) {
        try { slide.addImage({data: im.dataUrl.replace(/^data:/, ''), x: x + w - iw, y, w: iw, h: ih}); w -= iw + 0.1; }
        catch (_) {}
      }
      if (d.resume) {
        const hRes = sansImage ? 0.46 : 0.62;
        slide.addText(resumeCourt(d.resume, maxResume), {x, y, w, h:hRes, fontSize:10, color:'1F2937', fontFace:'Arial', valign:'top', fit:'shrink'});
        h += hRes + 0.02;
      }
      const infos = d.infos.filter(t => !/^Source/.test(t)).join('  ·  ');
      const runs = [];
      if (infos) runs.push({text:infos, options:{fontSize:8.5, color:MUTED, fontFace:'Arial'}});
      if (d.lienVideo) runs.push({text:(infos?'  ·  ':'')+'▶ '+d.libelleVideo, options:{fontSize:8.5, bold:true, color:'1B5FA8', underline:{style:'sng'}, fontFace:'Arial', hyperlink:{url:d.lienVideo}}});
      if (runs.length) { slide.addText(runs, {x, y:y+h, w, h:0.26}); h += 0.28; }
      return h;
    };

    // Ligne « donnees pays » d'une actu, EN GRAS au-dessus de son titre : pays,
    // ville, niveau du pays, heure (lignePaysArticle), puis la source cliquable.
    const ligneRunsPptx = (a, fs, mono) => {
      const lp = lignePaysArticle(a), ff = mono ? 'Arial' : 'Arial';
      const runs = [{text:lp.nom+(lp.ville?' — '+lp.ville:''), options:{fontSize:fs,bold:true,color:INK,fontFace:ff}}];
      if (lp.niveau) runs.push({text:'  ·  '+lp.niveau.texte, options:{fontSize:fs-0.5,bold:true,color:lp.niveau.couleur,fontFace:ff}});
      if (lp.quand) runs.push({text:'  ·  '+lp.quand, options:{fontSize:fs-0.5,bold:true,color:MUTED,fontFace:ff}});
      if (sourcesDoc()) runs.push({text:'  ·  '+srcName(a.primary), options:{fontSize:fs-0.5,color:'1B5FA8',underline:{style:'sng'},fontFace:ff,hyperlink:{url:safeUrl(articleLienDirect(a),srcName(a.primary))}}});
      return runs;
    };

    // Diapositive avec fond + ruban de pied de page systématique (bandeau
    // plein bord-a-bord bleu nuit : logo radar + marque + pagination, sur
    // chaque diapositive — pas d'adresse e-mail, usage interne uniquement).
    const newSlide = (bg) => {
      const sl = pres.addSlide();
      // Libelles fixes dans la langue du rapport (trRapport), titres d'actu intacts.
      const addTextBrut = sl.addText.bind(sl);
      sl.addText = (t, o) => addTextBrut(Array.isArray(t) ? t.map(r => (r && typeof r.text === 'string') ? {...r, text:trRapport(r.text)} : r) : trRapport(t), o);
      sl.background = {color:bg};
      // Pied sobre (19/12/2026) : filet fin et texte gris, plus de ruban
      // plein ni de pastille ronde.
      const ribbonY = 7.12, ribbonH = 0.3;
      const sombre = (() => { const h = String(bg || 'FFFFFF').replace('#', ''); const v = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) || 0); return (0.299 * v[0] + 0.587 * v[1] + 0.114 * v[2]) < 100; })();
      sl.addShape(pres.shapes.LINE, {x:0.6, y:ribbonY, w:12.13, h:0, line:{color:sombre ? '2A3A5C' : 'D1D9E0', width:0.75}});
      sl.addText(emetteurP, {x:0.6, y:ribbonY+0.02, w:5, h:ribbonH, fontSize:9, bold:true, color:sombre ? 'CBD9EE' : NAVY, fontFace:'Arial', valign:'middle'});
      sl.addText('Page ', {x:11.55, y:ribbonY+0.02, w:0.78, h:ribbonH, fontSize:9, color:sombre ? 'CBD9EE' : MUTED, fontFace:'Arial', valign:'middle', align:'right'});
      sl.slideNumber = {x:12.33, y:ribbonY+0.02, w:0.4, h:ribbonH, fontSize:9, color:sombre ? 'CBD9EE' : '6B7280', fontFace:'Arial', valign:'middle'};
      return sl;
    };

    // Titre de section numéroté (case colorée + chiffre romain), sur le
    // modèle des en-têtes de section du rapport mensuel — la numérotation ne compte que
    // les diapositives de contenu effectivement incluses dans ce rapport.
    let secN = 0;
    // `suite` : diapositive qui continue la section précédente. Elle garde
    // son numéro : le sommaire disait « III. Corrélations » quand la
    // diapositive « III. » était la suite des incidents (22/12/2026).
    const sectionHead = (sl, title, sub, suite) => {
      if (!suite || !secN) secN++;
      // Numéro et titre sur une ligne, un filet fin (19/12/2026) : plus de
      // pastille ronde ni de serif de gabarit.
      sl.addText(_toRoman(secN)+'.', {x:0.6,y:0.4,w:0.7,h:0.6,fontSize:22,bold:true,color:'9D732E',valign:'middle',fontFace:'Arial'});
      sl.addText(title, {x:1.3,y:0.4,w:10.9,h:0.6,fontSize:24,bold:true,color:INK,valign:'middle',fontFace:'Arial'});
      if (sub) sl.addText(sub, {x:1.3,y:0.98,w:11.2,h:0.35,fontSize:12,color:MUTED,fontFace:'Arial'});
      sl.addShape(pres.shapes.LINE, {x:0.6, y:1.38, w:12.13, h:0, line:{color:'D1D9E0', width:0.75}});
    };

    // Logo radar SentiqS (anneaux concentriques + point central), repris du
    // logo de l'application — formes vectorielles pptxgenjs, aucune image.
    const drawRadarPPTX = (sl, cx, cy0, r) => {
      sl.addShape(pres.shapes.OVAL, {x:cx-r, y:cy0-r, w:r*2, h:r*2, fill:{type:'none'}, line:{color:SKY, width:1.25}});
      sl.addShape(pres.shapes.OVAL, {x:cx-r*0.58, y:cy0-r*0.58, w:r*1.16, h:r*1.16, fill:{type:'none'}, line:{color:SKY, width:0.9}});
      circle(sl, cx-r*0.13, cy0-r*0.13, r*0.26, SKY);
    };

    // ── Slide 1 — Couverture (fond clair, mise en page scindée) ─────────
    // Sur le modele du gabarit de reference (SentiqS Modele PPTX) :
    // bloc de texte a gauche, panneau decoratif radar a droite (pas de
    // photo disponible dans cet export automatise, remplacee par le motif
    // radar de la marque plutot qu'un emplacement image vide).
    const EEF = 'EEF1F5', SLATE = '5B7290', DARK2 = '3D4C5E';
    // Couverture « bleu nuit » : fond plein, filet or, logo de l'organisation
    // sur une pastille blanche. Les couleurs de texte sont inversees.
    // YORO, 19/12/2026 : couverture sur fond blanc, texte modifiable.
    const NUIT_P = '071431', NUIT2_P = '0F2450', OR_P = 'E6BA6E', CLAIR_P = '5B6573', BRONZE_P = '9D732E';
    let s = newSlide('FFFFFF');
    // 19/12/2026 : l'émetteur en petite ligne, le titre du document en
    // grand ; plus de panneau décoratif à anneaux.
    s.addText(String(emetteurP).toUpperCase(),
      {x:0.6,y:2.0,w:11,h:0.4,fontSize:12,bold:true,color:BRONZE_P,fontFace:'Arial',charSpacing:1});
    // nomMarqueActuelle() plutot que 'SentiqS' en dur : seul endroit du
    // fichier ou la couverture PPTX ignorait une marque personnalisee alors
    // que Word/PDF/l'apercu HTML l'affichent tous correctement — un compte
    // avec une marque configuree voyait "SentiqS" s'afficher quand meme ici.
    // Logo de l'organisation (identite d'envoi), au-dessus du bloc de titre.
    const logoP = (typeof logoMarqueActuelle === 'function') ? logoMarqueActuelle() : null;
    if (logoP) {
      const lh = 0.9, lw = Math.min(lh * logoP.ratio, 3);
      s.addImage({data: logoP.dataUrl.replace(/^data:/, ''), x:0.75, y:0.7, w:lw, h:lw / logoP.ratio});
    }
    // Taille du nom ajustee a sa longueur : a 52 pt un nom de 19 caracteres
    // passait sur deux lignes et chevauchait le sous-titre.
    const nomCouv = titrePPTX.charAt(0)+titrePPTX.slice(1).toLowerCase();
    s.addText(nomCouv, {x:0.6,y:2.45,w:11,h:1.1,fontSize:40,bold:true,color:'0D1B2A',fontFace:'Arial',valign:'middle',fit:'shrink'});
    s.addShape(pres.shapes.RECTANGLE, {x:0.6,y:3.62,w:0.9,h:0.04,fill:{color:OR_P},line:{type:'none'}});
    s.addText(perimetre+'  ·  '+periode.label.toLowerCase(),
      {x:0.6,y:3.78,w:11,h:0.55,fontSize:19,color:CLAIR_P,fontFace:'Arial'});
    const nowPPTX = new Date();
    s.addText((LANG==='en'?'Generated on ':'Généré le ')+fmtDateCourteRapport(nowPPTX)+' '+(LANG==='en'?'at ':'à ')+fmtHeureRapport(nowPPTX)+'   ·   '+(LANG==='en'?'Slot ':'Créneau ')+fmtHeureRapport(nowPPTX),
      {x:0.6,y:4.35,w:7.2,h:0.4,fontSize:13,color:CLAIR_P,fontFace:'Arial'});
    s.addText(fmtD(dateDebut)+'  →  '+fmtD(dateFin), {x:0.6,y:4.72,w:7.2,h:0.35,fontSize:11.5,italic:true,color:CLAIR_P,fontFace:'Arial'});
    const mentionP = mentionDiffusionActuelle();
    if (mentionP) s.addShape(pres.shapes.RECTANGLE, {x:0.6,y:5.35,w:4.4,h:0.42,fill:{type:'none'},line:{color:OR_P,width:1}});
    if (mentionP) s.addText(mentionP,
      {x:0.6,y:5.35,w:4.4,h:0.42,fontSize:11,bold:true,color:'8B1A1A',fontFace:'Arial',charSpacing:1,align:'center',valign:'middle'});

    // Filet or en pied de couverture, comme le PDF et le Word.
    s.addShape(pres.shapes.RECTANGLE, {x:0,y:6.6,w:13.33,h:0.05,fill:{color:OR_P},line:{type:'none'}});

    // ── Calculs préalables — déterminent quelles sections seront réellement
    // incluses, pour que le Sommaire (slide 2) liste exactement ce qui suit.
    const nbCrit = arts.filter(a=>a.level==='crit').length;
    const nbHigh = arts.filter(a=>a.level==='high').length;
    const nbMod  = arts.filter(a=>a.level==='mod').length;
    const nbOk   = arts.filter(a=>a.level==='ok').length;
    // Exclut 'INT' (actualite internationale) du decompte "Pays couverts" —
    // meme correctif que le tableau de bord et les autres formats d'export.
    const nbPays = new Set(arts.filter(a=>a.cy && a.cy!=='INT').map(a=>a.cy)).size;
    const nbSrcs = new Set(arts.map(a=>a.primary)).size;

    const scoresSlide = (scopeCy ? [scopeCy] : Object.keys(PAYS_INFO).filter(cy => !scopeZone || CY_TO_ZONE[cy]===scopeZone))
      .map(cy => ({cy, pays:paysR(cy), sc:calcAlertScore(cy)}))
      .sort((a,b)=>b.sc.total-a.sc.total);
    const marquants = arts.filter(a=>a.level==='crit'||a.level==='high')
      .sort((a,b)=>(b.pubDate||0)-(a.pubDate||0)).slice(0,6);
    const socialArtsP = arts.filter(a=>a._isSocial);
    const postsPPTX = getPostsPrioritaires(socialArtsP, 5);
    const agendaBrut = (typeof getExportAgenda === 'function' ? getExportAgenda() : []);
    // L'Agenda en PowerPoint s'arrêtait aux 8 premiers événements quand le
    // PDF en donnait 22 (22/12/2026) : il les donne tous, 8 par diapositive.
    const agenda = (type==='rapport_complet' ? agendaSansDoublonFlux(agendaBrut, arts) : agendaBrut).slice(0, type==='agenda' ? 120 : 8);
    // Corrélations entre pays — memes signaux que le module Correlations de
    // l'interface (_corrBuildSignaux), pour aligner PPTX sur PDF/Word.
    const signauxPPTX = (RAPPORT_CORRELATIONS && typeof _corrBuildSignaux === 'function') ? _corrBuildSignaux(arts) : [];

    // Synthèse par catégorie (A-D) — même contenu détaillé article par
    // article (pastille de niveau + titre + lieu/heure) que la section
    // "I. Synthèse Analytique" du PDF/Word, réservée au Rapport complet
    // ("des détails pour les rapports complets") ; le type Synthèse seul
    // garde le digest condensé "Incidents marquants" ("des synthèses pour
    // les synthèses") plutôt que de dupliquer le même contenu exhaustif.
    const rangOrdrePptx = {crit:0, high:1, mod:2, ok:3};
    const cmpPptx = (x,y) => { const r=(rangOrdrePptx[x.level]??3)-(rangOrdrePptx[y.level]??3); if (r!==0) return r; return (y.pubDate||0)-(x.pubDate||0); };
    // Rubriques (Securite, Politique, Geopolitique, Economie, Humanitaire…) puis
    // pays : groupesRubriquePays, comme le Word, le PDF et l'apercu HTML. Les
    // actus d'une rubrique sont mises a plat dans l'ordre pays par pays ; la
    // ligne pays au-dessus de chaque titre (ligneRunsPptx) dit de quel pays
    // il s'agit.
    const CAT_DEFS_PPTX = groupesRubriquePays(arts, {max:8}).map((g, i) => ({
      k: g.rub.k, lettre: String.fromCharCode(65 + i), lb: g.libelle, col: g.rub.col,
      items: g.pays.flatMap(gp => gp.items),
    }));

    const incVue    = (type==='rapport_complet' || type==='synthese');
    const incAlerte = (type==='rapport_complet' || type==='alertes') && scoresSlide.length;
    // La Synthèse en PowerPoint suit la Synthèse rédigée du PDF et du Word
    // (22/12/2026) : elle montrait trois « incidents marquants » et des
    // « corrélations » de mots, un autre document sous le même nom.
    const redigeePptx = type==='synthese' ? syntheseRedigee(arts) : [];
    const incRedigee = redigeePptx.length > 0;
    const incMarq   = false;
    const incCatDetail = type==='rapport_complet' && CAT_DEFS_PPTX.length;
    const incSocial = (type==='rapport_complet' || type==='synthese') && postsPPTX.length;
    const incAgenda = (type==='rapport_complet' || type==='agenda') && agenda.length;
    const incCorrel = (type==='rapport_complet' || type==='synthese') && signauxPPTX.length;
    const evenementsFlux = groupesRubriquePays(arts).flatMap(g => g.pays.flatMap(gp => gp.items)).slice(0,60);
    const incFlux   = type==='flux' && evenementsFlux.length;
    const srcsPPTX  = getExportSources();
    // Matrice des sources reservee aux administrateurs (voir sourcesVisibles)
    const incSources = type==='sources' && srcsPPTX.length && sourcesDoc();

    // Traduction vers la langue active avant construction des diapositives —
    // aucune actu dans une autre langue que FR (ou EN) ne doit apparaitre.
    await preTraduireRapport([
      ...(incCatDetail ? CAT_DEFS_PPTX.flatMap(cd=>cd.items.map(a=>a.title)) : []),
      ...marquants.map(a=>a.title),
      ...postsPPTX.flatMap(p=>[p.resume, p.pays && p.pays.name]),
      ...agenda.map(e=>e.title),
      ...(incFlux ? evenementsFlux.map(a=>a.title) : []),
      ...arts.map(a=>a.title),
    ]);

    // ── Slide 2 — Sommaire ──────────────────────────────────────────────
    s = newSlide('FFFFFF');
    s.addText('Sommaire', {x:0.6,y:0.5,w:8,h:0.7,fontSize:28,bold:true,color:INK,fontFace:'Arial'});
    s.addText(perimetre+' · '+periode.label, {x:0.6,y:1.15,w:8,h:0.35,fontSize:12,color:MUTED,fontFace:'Arial'});
    const sommaireItems = [];
    if (incVue)     sommaireItems.push('Vue d\'ensemble');
    if (incAlerte)  sommaireItems.push('Niveau d\'alerte');
    if (incMarq)    sommaireItems.push('Incidents marquants');
    if (incRedigee) redigeePptx.forEach(r => sommaireItems.push(r.libelle));
    if (incCatDetail) CAT_DEFS_PPTX.forEach(cd => sommaireItems.push(cd.lettre+'. '+cd.lb));
    if (incFlux)    sommaireItems.push('Flux opérationnel');
    if (incSocial)  sommaireItems.push('Réseaux sociaux — publications prioritaires');
    if (incAgenda)  sommaireItems.push('Agenda & échéances');
    if (incCorrel)  sommaireItems.push('Corrélations entre pays');
    if (incSources) sommaireItems.push('Matrice des sources');
    sommaireItems.push('Méthodologie');
    // Au-delà de huit entrées, le sommaire passe sur deux colonnes : il
    // débordait sous le pied de page (19/12/2026).
    const parCol = sommaireItems.length > 8 ? Math.ceil(sommaireItems.length / 2) : sommaireItems.length;
    const pasSom = Math.min(0.6, 4.9 / Math.max(parCol, 1));
    sommaireItems.forEach((label,i)=>{
      const col = Math.floor(i / parCol), y = 1.9 + (i % parCol)*pasSom, x0 = 0.6 + col*6.2;
      s.addText(_toRoman(i+1)+'.', {x:x0,y:y,w:0.8,h:0.36,fontSize:14,bold:true,color:'9D732E',valign:'middle',fontFace:'Arial'});
      s.addText(label, {x:x0+0.85,y:y-0.02,w:5.2,h:0.4,fontSize:15,color:INK,fontFace:'Arial',valign:'middle'});
    });

    if (incVue) {
    s = newSlide('FFFFFF');
    sectionHead(s, 'Vue d\'ensemble', perimetre+' · '+periode.label.toLowerCase());

    const stat = (x, val, label, color) => {
      // Chiffres à l'encre (19/12/2026), libellé en casse de phrase.
      s.addText(String(val), {x, y:1.7, w:2.7, h:0.9, fontSize:44, bold:true, color:INK, fontFace:'Arial', align:'left'});
      s.addText(label, {x, y:2.55, w:2.7, h:0.4, fontSize:12, color:MUTED, fontFace:'Arial'});
    };
    stat(0.6, arts.length, 'Articles analysés', INK);
    stat(3.5, nbCrit,      'Critiques',        RED);
    stat(6.4, nbPays,      'Pays couverts',    BLUE);
    stat(9.3, nbSrcs,      'Sources actives',  GREEN);

    // Repartition par niveau — camembert natif (editable dans PowerPoint)
    if (arts.length) {
      s.addText('Répartition par niveau', {x:0.6,y:3.5,w:6,h:0.4,fontSize:13,bold:true,color:INK,fontFace:'Arial'});
      s.addChart(pres.charts.DOUGHNUT, [{
        name:'Niveau',
        labels:['Critique','Élevé','Modéré','Stable'],
        values:[nbCrit,nbHigh,nbMod,nbOk],
      }], {
        x:0.6, y:3.9, w:5.2, h:3.2,
        chartColors:[RED,ORANGE,'9CA3AF',GREEN],
        showLegend:true, legendPos:'r', showPercent:true, dataLabelColor:'FFFFFF',
      });
    }

    // Top pays par nombre d'articles (colonne droite)
    const parPays = {};
    arts.forEach(a=>{ parPays[a.cy] = (parPays[a.cy]||0)+1; });
    const topPays = Object.keys(parPays).map(cy=>({cy,n:parPays[cy],pays:PAYS_INFO[cy]?paysR(cy):null})).filter(x=>x.pays)
      .sort((a,b)=>b.n-a.n).slice(0,6);
    if (topPays.length) {
      s.addText('Pays les plus actifs', {x:6.2,y:3.5,w:6,h:0.4,fontSize:13,bold:true,color:INK,fontFace:'Arial'});
      topPays.forEach((p,i)=>{
        const y = 3.95 + i*0.5;
        // Une liste à filets (19/12/2026) : le disque teinté sous un drapeau
        // emoji sortait en pastille noire.
        s.addText(p.pays.name, {x:6.2,y:y-0.03,w:4.6,h:0.35,fontSize:12,color:INK,fontFace:'Arial',valign:'middle'});
        s.addText(String(p.n), {x:11.9,y:y-0.03,w:0.7,h:0.35,fontSize:12,bold:true,color:INK,fontFace:'Arial',align:'right',valign:'middle'});
        s.addShape(pres.shapes.LINE, {x:6.2, y:y+0.38, w:6.4, h:0, line:{color:'E5E7EB', width:0.5}});
      });
    }
    }

    // ── Slide — Niveau d'alerte (pays du perimetre ou zone) ────────────
    if (incAlerte) {
      s = newSlide('FFFFFF');
      sectionHead(s, 'Niveau d\'alerte', scopeCy ? scoresSlide[0].pays.name : (perimetre+' — classement par score composite'));

      if (scopeCy) {
        // Focus un seul pays : score + facteurs aggravants + mesures cles
        const sc = scoresSlide[0].sc;
        const col = NIV[sc.key] ? NIV[sc.key].col.replace('#','') : '4B5563';
        circle(s, 0.8, 1.9, 2.0, col);
        s.addText(String(sc.total100), {x:0.8,y:2.5,w:2.0,h:0.8,fontSize:34,bold:true,color:'FFFFFF',align:'center',fontFace:'Arial'});
        s.addText((NIV[sc.key]||{label:'—'}).label, {x:0.2,y:4.0,w:3.2,h:0.4,fontSize:13,bold:true,color:col.length===6?'#'+col:'#4B5563',align:'center',fontFace:'Arial'});
        const facteurs = (sc.specials||[]).slice(0,5);
        s.addText('Facteurs aggravants', {x:3.6,y:1.85,w:9,h:0.4,fontSize:14,bold:true,color:INK,fontFace:'Arial'});
        if (facteurs.length) {
          s.addText(facteurs.map(f=>({text:f.label+'  (+'+f.bonus+')', options:{bullet:true, breakLine:true}})), {x:3.6,y:2.3,w:9,h:2,fontSize:12,color:INK,fontFace:'Arial'});
        } else {
          s.addText('Aucun facteur aggravant particulier signalé pour ce pays.', {x:3.6,y:2.3,w:9,h:0.5,fontSize:12,italic:true,color:MUTED,fontFace:'Arial'});
        }
        const mes = (typeof MESURES !== 'undefined' && MESURES[sc.key]) ? MESURES[sc.key] : null;
        if (mes) {
          s.addText('Mesure clé — Expatriés / Étrangers', {x:3.6,y:4.5,w:9,h:0.35,fontSize:12,bold:true,color:BLUE,fontFace:'Arial'});
          s.addText(mes.expatries[0]||'', {x:3.6,y:4.9,w:9,h:0.5,fontSize:12,color:INK,fontFace:'Arial'});
          s.addText('Mesure clé — Installations', {x:3.6,y:5.5,w:9,h:0.35,fontSize:12,bold:true,color:BLUE,fontFace:'Arial'});
          s.addText(mes.installations[0]||'', {x:3.6,y:5.9,w:9,h:0.5,fontSize:12,color:INK,fontFace:'Arial'});
        }

        // Actualité nationale + régionale (pays limitrophes) — dossier pays,
        // sur une diapositive dédiée pour laisser la place nécessaire.
        const rangOrdreP = {crit:0, high:1, mod:2, ok:3};
        const artsP = (memeFenetre ? getExportData() : getExportDataPeriode(periode.jours)).slice().sort((x,y) => {
          const r = (rangOrdreP[x.level]??3)-(rangOrdreP[y.level]??3); if (r!==0) return r;
          return (y.pubDate||0)-(x.pubDate||0);
        });
        const dossierP = buildCountryDossier(scopeCy, artsP, new Set(), 4, 4);
        // Noms des pays limitrophes cites dans le dossier regional — connus
        // seulement une fois buildCountryDossier execute, donc non couverts
        // par la pre-traduction generale du haut de fonction (qui s'execute
        // avant que ces pays specifiques soient determines).
        await preTraduireRapport(dossierP.regional.map(a => paysR(a.cy).name));
        // Une diapositive par rubrique (nationale, regionale) : chaque actu
        // porte son resume et ses liens, ce qui ne tient plus a huit par page.
        const rubriquesP = [
          {items: dossierP.national, titre:'ACTUALITÉ NATIONALE', prefixe: () => ''},
          {items: dossierP.regional, titre:'ACTUALITÉ RÉGIONALE — PAYS LIMITROPHES', prefixe: a => '['+L(paysR(a.cy).name)+']  '},
        ];
        rubriquesP.forEach(r => {
          if (!r.items.length) return;
          s = newSlide('FFFFFF');
          sectionHead(s, 'Dossier pays — Actualité', scoresSlide[0].pays.name, true);
          s.addText(r.titre, {x:0.6,y:1.6,w:11.6,h:0.3,fontSize:11,bold:true,color:BLUE,fontFace:'Arial'});
          r.items.forEach((a, i) => {
            const yP = 1.95 + i*1.3;
            s.addText(ligneRunsPptx(a, 9.5), {x:0.6,y:yP-0.12,w:11.6,h:0.26});
            s.addText(L(a.title), {x:0.6,y:yP+0.14,w:11.6,h:0.3,fontSize:11.5,bold:true,color:INK,fontFace:'Arial'});
            detailPptx(s, a, 0.6, yP+0.46, 11.6, 260);
          });
        });
      } else {
        // Plusieurs pays : graphique en barres, score composite /100
        const top = scoresSlide.slice(0,10);
        s.addChart(pres.charts.BAR, [{
          name:'Score',
          labels: top.map(x=>x.pays.name),
          values: top.map(x=>x.sc.total100),
        }], {
          x:0.6, y:1.5, w:12.1, h:5.5, barDir:'bar',
          chartColors: top.map(x => (NIV[x.sc.key]||{col:'#4B5563'}).col.replace('#','')),
          showValue:true, valAxisTitle:'Score composite (/100)', showLegend:false,
          catAxisLabelFontSize:11, valAxisLabelFontSize:10,
        });
        // AUDIT DES RENDUS (22/12/2026) : les Alertes pays en PowerPoint
        // s'arrêtaient à ce graphique des dix premiers pays, quand le PDF
        // détaille les 54. Un tableau suit : pays, niveau, score, nombre de
        // faits retenus et le fait principal, 12 pays par diapositive.
        if (type === 'alertes') {
          const rangA = {crit:0, high:1, mod:2, ok:3};
          const parCyA = {};
          arts.forEach(a => { if (a.cy && a.cy !== 'INT') (parCyA[a.cy] = parCyA[a.cy] || []).push(a); });
          const enT = LANG === 'en';
          const entete = [enT ? 'Country' : 'Pays', enT ? 'Level' : 'Niveau', 'Score', enT ? 'Items' : 'Faits', enT ? 'Main item' : 'Fait principal']
            .map(t => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: NAVY } } }));
          const lignesA = scoresSlide.map(x => {
            const fa = (parCyA[x.cy] || []).slice().sort((p, q) => ((rangA[p.level] ?? 3) - (rangA[q.level] ?? 3)) || ((q.pubDate || 0) - (p.pubDate || 0)));
            const t = fa[0] ? String(L(fa[0].title) || '') : '';
            const col = (NIV[x.sc.key] || { col: '#4B5563' }).col.replace('#', '');
            return [
              { text: L(x.pays.name) },
              { text: rl('niv')[x.sc.key] || '—', options: { bold: true, color: col } },
              { text: fmtScore100(x.sc.total100) },
              { text: String(fa.length) },
              { text: t.length > 110 ? t.slice(0, 107).replace(/\s+\S*$/, '') + '…' : t },
            ];
          });
          for (let ci = 0; ci < lignesA.length; ci += 12) {
            s = newSlide('FFFFFF');
            sectionHead(s, 'Niveau d\'alerte', perimetre + (enT ? ' — all countries' : ' — tous les pays') + (ci ? (enT ? ' (continued)' : ' (suite)') : ''), true);
            s.addTable([entete, ...lignesA.slice(ci, ci + 12)], { x: 0.6, y: 1.55, w: 12.13, colW: [1.9, 1.15, 0.85, 0.75, 7.48], fontSize: 9.5, fontFace: 'Arial', color: INK, border: { type: 'solid', pt: 0.5, color: LINE }, rowH: 0.36, valign: 'middle', autoPage: false });
          }
        }
      }
    }

    // ── Slide — Incidents marquants de la periode ───────────────────────
    if (incMarq) {
      // Trois incidents par diapositive : chacun avec son resume et ses
      // liens (demande de l'editeur du 20/10/2026, plus seulement le titre).
      marquants.forEach((a,iTot)=>{
        const i = iTot % 3;
        if (i === 0) { s = newSlide('FFFFFF'); sectionHead(s, 'Incidents marquants', iTot===0 ? (periode.label+' — '+perimetre) : (perimetre+' (suite)'), iTot > 0); }
        const y = 1.55 + i*1.85;
        const pays = paysActu(a);
        const col = LVL_COL[a.level] || '9CA3AF';
        circle(s, 0.6, y+0.06, 0.16, col);
        s.addText(ligneRunsPptx(a, 10), {x:0.95,y:y-0.08,w:11.6,h:0.3});
        s.addText(L(a.title)||'', {x:0.95,y:y+0.18,w:11.6,h:0.55,fontSize:13,bold:true,color:INK,fontFace:'Arial'});
        detailPptx(s, a, 0.95, y+0.74, 11.6, 420);
      });
    }

    // ── Slides — Synthèse rédigée, un thème par diapositive (suite au-delà
    // de quatre pays), « Ce qu'il faut faire » en encadré, comme le PDF.
    if (incRedigee) {
      redigeePptx.forEach(r => {
        const lignes = r.pays;
        // Cinq lignes par diapositive : les six pays et la ligne « autres
        // pays » tiennent en deux diapositives au plus.
        const PAR = 5;
        for (let ci = 0; ci < Math.max(lignes.length, 1); ci += PAR) {
          s = newSlide('FFFFFF');
          sectionHead(s, r.libelle + ' (' + r.nb + ')', ci === 0 ? r.ouverture : (perimetre + (LANG === 'en' ? ' (continued)' : ' (suite)')), ci > 0);
          const morceau = lignes.slice(ci, ci + PAR);
          if (morceau.length) s.addText(morceau.map(t => ({ text: t, options: { bullet: true, breakLine: true, paraSpaceAfter: 8 } })),
            { x: 0.6, y: 1.55, w: 12.1, h: 3.7, fontSize: 13.5, color: INK, fontFace: 'Arial', valign: 'top' });
          if (ci + PAR >= lignes.length && r.aFaire.length) {
            s.addShape(pres.shapes.RECTANGLE, { x: 0.6, y: 5.35, w: 12.13, h: 1.3, fill: { color: PAPER }, line: { color: LINE, width: 0.75 } });
            s.addText(LANG === 'en' ? 'What to do' : 'Ce qu\'il faut faire', { x: 0.85, y: 5.42, w: 8, h: 0.3, fontSize: 12, bold: true, color: INK, fontFace: 'Arial' });
            s.addText(r.aFaire.map(t => ({ text: t, options: { bullet: true, breakLine: true } })), { x: 0.85, y: 5.74, w: 11.7, h: 0.85, fontSize: 11, color: '374151', fontFace: 'Arial', valign: 'top' });
          }
        }
      });
    }

    // ── Slides — Synthèse par catégorie A-D (Rapport complet uniquement) —
    // pastille de niveau + titre + lieu/heure par article, sur le même
    // modèle que la section "I. Synthèse Analytique" du PDF/Word (gabarit
    // de référence) : le contenu détaillé, article par article, propre au
    // Rapport complet — la Synthèse seule reste au digest "Incidents
    // marquants" ci-dessus.
    if (incCatDetail) {
      CAT_DEFS_PPTX.forEach(cd => {
        const chunkSizeCat = 3;
        for (let ci = 0; ci < cd.items.length; ci += chunkSizeCat) {
          const chunk = cd.items.slice(ci, ci+chunkSizeCat);
          s = newSlide('FFFFFF');
          sectionHead(s, cd.lettre+'. '+cd.lb, ci===0 ? (periode.label+' — '+perimetre) : (perimetre+' (suite)'), ci > 0);
          chunk.forEach((a,i)=>{
            const y = 1.55 + i*1.85;
            const pays = paysActu(a);
            const col = LVL_COL[a.level] || '9CA3AF';
            s.addText(ligneRunsPptx(a, 10), {x:0.6,y:y-0.12,w:12,h:0.28});
            s.addText(lvlFr(a.level), {x:0.6,y:y+0.24,w:1.05,h:0.28,fontSize:10,bold:true,color:col,valign:'middle',fontFace:'Arial'});
            s.addText(L(a.title)||'', {x:1.7,y:y+0.18,w:10.9,h:0.55,fontSize:12,bold:true,color:INK,fontFace:'Arial'});
            detailPptx(s, a, 1.7, y+0.8, 10.9, 400);
          });
        }
      });
    }

    // ── Slides — Flux opérationnel (type 'flux' seul, liste chronologique
    // paginée — ce type ne rentre pas dans les autres sections du rapport
    // consolidé, qui se contente d'un résumé via "Incidents marquants") ──
    if (incFlux) {
      const chunkSizeF = 4;
      for (let ci = 0; ci < evenementsFlux.length; ci += chunkSizeF) {
        const chunk = evenementsFlux.slice(ci, ci+chunkSizeF);
        s = newSlide('FFFFFF');
        sectionHead(s, 'Flux opérationnel', ci===0 ? (evenementsFlux.length+' événements des dernières '+libelleFenetre()+' — '+perimetre) : (perimetre+' (suite)'), ci > 0);
        chunk.forEach((a,i)=>{
          const y = 1.5 + i*1.36;
          // Carte : fond clair, barre de gravite a gauche, image de la source
          // a droite (le texte se retrecit d'autant).
          const imF = imagesPptx.get(a.id);
          const ihF = 1.05, iwF = imF ? Math.min(1.9, ihF * imF.ratio) : 0;
          const twF = 11.7 - (imF ? iwF + 0.2 : 0);
          s.addShape(pres.shapes.RECTANGLE, {x:0.6,y:y-0.1,w:12.13,h:1.3,fill:{color:PAPER},line:{color:LINE,width:0.5}});
          s.addShape(pres.shapes.RECTANGLE, {x:0.6,y:y-0.1,w:0.07,h:1.3,fill:{color:LVL_COL[a.level]||'9CA3AF'},line:{type:'none'}});
          if (imF) { try { s.addImage({data: imF.dataUrl.replace(/^data:/, ''), x:12.73-0.1-iwF, y:y-0.03, w:iwF, h:ihF}); } catch (_) {} }
          const pays = paysActu(a);
          const col = LVL_COL[a.level] || '9CA3AF';
          s.addText(ligneRunsPptx(a, 8.5, true), {x:0.85,y:y-0.04,w:twF,h:0.22});
          s.addText(L(a.title)||'', {x:0.85,y:y+0.17,w:twF,h:0.3,fontSize:11.5,bold:true,color:INK,fontFace:'Arial'});
          detailPptx(s, a, 0.85, y+0.47, twF, 300, true);
        });
      }
    }

    // ── Slide — Réseaux sociaux : publications prioritaires ─────────────
    if (incSocial) {
      s = newSlide('FFFFFF');
      sectionHead(s, 'Réseaux sociaux — publications prioritaires', periode.label+' — '+perimetre+' · sujets sensibles détectés (politique, insécurité, corruption, vie chère...)');
      postsPPTX.forEach((p,i)=>{
        const y = 1.55 + i*1.08;
        const sentCol = p.sentiment==='positif'?GREEN:p.sentiment==='negatif'?RED:'9CA3AF';
        circle(s, 0.6, y+0.08, 0.16, sentCol);
        s.addText(L(p.pays.name)+'  ·  '+p.sujets.map(x=>x.label).join(', ')+'  ·  '+p.date, {x:0.95,y:y-0.05,w:11.6,h:0.3,fontSize:10,bold:true,color:BLUE,fontFace:'Arial'});
        s.addText(L(p.resume, true) || '', {x:0.95,y:y+0.22,w:11.6,h:0.5,fontSize:10.5,color:INK,fontFace:'Arial'});
        s.addText((sourcesDoc() ? 'Source : '+p.source+' · ' : '')+'Fiabilité : '+p.fiabilite, {x:0.95,y:y+0.68,w:11.6,h:0.25,fontSize:8,italic:true,color:MUTED,fontFace:'Arial'});
      });
    }

    // ── Slide — Agenda / echeances du perimetre ─────────────────────────
    if (incAgenda) {
      agenda.forEach((e,iTot)=>{
        const i = iTot % 8;
        if (i === 0) { s = newSlide('FFFFFF'); sectionHead(s, 'Agenda & échéances', iTot === 0 ? perimetre : perimetre + (LANG === 'en' ? ' (continued)' : ' (suite)'), iTot > 0); }
        const col = i % 2 === 0 ? BLUE : NAVY2;
        const y = 1.6 + i*0.68;
        s.addText((e.day||'')+' '+moisAgendaAff(e.month), {x:0.6,y:y,w:1.3,h:0.5,fontSize:12,bold:true,color:col,fontFace:'Arial'});
        s.addText(L(e.title)||'', {x:2.05,y:y,w:10.6,h:0.5,fontSize:12,color:INK,fontFace:'Arial'});
      });
    }

    // ── Slide — Corrélations entre pays (signaux régionaux) ─────────────
    // Sur le modèle de la section F. du gabarit de référence (SentiqS
    // Modele PPTX) : encadré CONSTATATIONS + grille de cartes par thème.
    if (incCorrel) {
      s = newSlide('FFFFFF');
      sectionHead(s, 'Corrélations entre pays', 'Signaux régionaux — '+perimetre);
      s.addShape(pres.shapes.RECTANGLE, {x:0.6,y:1.55,w:12.13,h:0.9,fill:{color:PAPER},line:{color:LINE,width:0.75}});
      s.addText('Constatations', {x:0.85,y:1.68,w:4,h:0.3,fontSize:12,bold:true,color:INK,fontFace:'Arial'});
      s.addText(signauxPPTX.length+' thème'+(signauxPPTX.length>1?'s':'')+' détecté'+(signauxPPTX.length>1?'s':'')+' simultanément dans au moins 2 pays sur la période <'+libelleFenetreCourt()+' — une dynamique régionale qu\'une lecture pays par pays ne révèle pas isolément.',
        {x:0.85,y:1.98,w:11.6,h:0.45,fontSize:11,color:'374151',fontFace:'Arial'});

      const cartes = signauxPPTX.slice(0,8);
      const colW = 5.95, rowH = 1.55, gx = 0.6, gy = 2.75, gap = 0.23;
      cartes.forEach((sig,i)=>{
        const col = i % 2, row = Math.floor(i/2);
        const x = gx + col*(colW+gap), y = gy + row*(rowH+gap);
        s.addShape(pres.shapes.RECTANGLE, {x,y,w:colW,h:rowH,fill:{color:'FFFFFF'},line:{color:LINE,width:0.75}});
        const paysNoms = sig.pays.map(cy=>paysR(cy).name || cy).join(', ');
        s.addText('#'+sig.terme, {x:x+0.18,y:y+0.1,w:colW-2,h:0.3,fontSize:13,bold:true,color:'0B1A27',fontFace:'Arial'});
        s.addText(sig.pays.length+' pays · '+sig.articles.length+' art.', {x:x+colW-2,y:y+0.1,w:1.85,h:0.3,fontSize:10,bold:true,color:BLUE,fontFace:'Arial',align:'right'});
        s.addText(paysNoms, {x:x+0.18,y:y+0.44,w:colW-0.36,h:0.42,fontSize:9,color:MUTED,fontFace:'Arial'});
        s.addText(sig.articles.slice(0,2).map(a=>L(a.title)).join(' · '), {x:x+0.18,y:y+0.9,w:colW-0.36,h:0.58,fontSize:9.5,color:'374151',fontFace:'Arial'});
      });
    }

    // ── Slides — Matrice des sources (type 'sources' ou 'rapport_complet') ──
    // Plafonnée aux sources les plus fiables — une diapositive n'est pas le
    // bon format pour des centaines de lignes, la liste exhaustive reste
    // disponible via l'export Excel dédié.
    if (incSources) {
      const chunkSizeSr = 13, CAP_SOURCES_P = 60;
      const srcsSortedFull = srcsPPTX.slice().sort((a,z)=>(z.score||0)-(a.score||0));
      const srcsSorted = srcsSortedFull.slice(0, CAP_SOURCES_P);
      for (let ci = 0; ci < srcsSorted.length; ci += chunkSizeSr) {
        const chunk = srcsSorted.slice(ci, ci+chunkSizeSr);
        s = newSlide('FFFFFF');
        sectionHead(s, 'Matrice des sources', ci===0 ? (srcsSortedFull.length+' sources suivies — '+perimetre) : (perimetre+' (suite)'));
        chunk.forEach((sr,i)=>{
          const y = 1.55 + i*0.42;
          const paysSr = paysR(sr.cy) || {};
          s.addText((sr.n||''), {x:0.6,y,w:6.2,h:0.34,fontSize:10.5,bold:true,color:INK,fontFace:'Arial'});
          s.addText((paysSr.name||sr.cy||'')+' · '+(sr.sc||''), {x:6.9,y,w:3.3,h:0.34,fontSize:9.5,color:MUTED,fontFace:'Arial'});
          s.addText((sr.score||0)+'%', {x:10.3,y,w:0.9,h:0.34,fontSize:9.5,bold:true,color:BLUE,fontFace:'Arial',align:'right'});
          s.addText(sr.rss_method||'', {x:11.3,y,w:1.5,h:0.34,fontSize:8.5,color:MUTED,fontFace:'Arial',align:'right'});
        });
        if (ci+chunkSizeSr >= srcsSorted.length && srcsSortedFull.length > CAP_SOURCES_P) {
          s.addText('Top '+CAP_SOURCES_P+' sources sur '+srcsSortedFull.length+' — liste complète disponible via l\'export Excel.',
            {x:0.6,y:6.85,w:12.1,h:0.28,fontSize:8.5,italic:true,color:MUTED,fontFace:'Arial'});
        }
      }
    }

    // ── Slide finale — methodologie (fond blanc, YORO 19/12/2026) ───────
    s = newSlide('FFFFFF');
    s.addText('Méthodologie', {x:0.7,y:2.0,w:9,h:0.6,fontSize:24,bold:true,color:INK,fontFace:'Arial'});
    s.addText(
      LANG==='en'
        ? 'Data from a watch of '+nbSrcs+' open sources active over the period; only time-stamped, sourced articles are kept. Alert levels are computed automatically from verified incidents and feed signals, with a cap on uncorroborated signals.'
        : 'Données issues d\'une veille de '+nbSrcs+' sources ouvertes actives sur la période ; '+
      'seuls les articles horodatés et sourcés sont retenus. Niveaux d\'alerte calculés '+
      'automatiquement à partir des incidents vérifiés et des signaux de flux, avec plafonnement des '+
      'signaux non corroborés.',
      {x:0.7,y:2.7,w:11,h:1.6,fontSize:13,color:MUTED,fontFace:'Arial'}
    );

    // pres.write('blob') (plutot que pres.writeFile, qui declenche le
    // telechargement directement sans exposer de Blob) : passe par dlFile
    // comme les autres formats pour beneficier du bouton de partage
    // post-enregistrement.
    const pptxBlob = await pres.write('blob');
    dlFile(pptxBlob, nomFichierPartage(type, 'pptx'), type);
  } catch(e) {
    alert('Erreur PowerPoint: '+e.message);
  } finally {
    setTimeout(()=>btnReset(btn),600);
  }
}

async function genererModeEmploiPDF() {
  const btn = event?.target; if (typeof btnSpin === 'function') btnSpin(btn);
  try {
    try { await chargerBibliotheque('pdf'); } catch (_) {}
    if (typeof PDFLib === 'undefined') throw new Error('pdf-lib non chargé — vérifiez la connexion internet');
    const { PDFDocument, StandardFonts, rgb, degrees } = PDFLib;
    const doc = await PDFDocument.create();
    const fontReg   = await doc.embedFont(StandardFonts.Helvetica);
    const fontBold  = await doc.embedFont(StandardFonts.HelveticaBold);
    const fontSerif = await doc.embedFont(StandardFonts.TimesRomanBold);
    const b = _pdfBuilder(doc, fontReg, fontBold, fontSerif, rgb);
    const W = 595.28, H = 841.89, M = 50;
    const NAVY = rgb(0.141,0.259,0.373), BLUE = rgb(0.008,0.518,0.780),
          INK = rgb(0.043,0.086,0.129), MUTED = rgb(0.42,0.46,0.5),
          LINE = rgb(0.82,0.85,0.88), PAPER = rgb(0.906,0.922,0.937),
          WM_COL = rgb(0.7,0.74,0.78);

    const session = (typeof getSession === 'function') ? getSession() : {};
    const emailUtilisateur = session.email || 'utilisateur';
    const dateStr = new Date().toLocaleDateString('fr-FR', { day:'numeric', month:'long', year:'numeric' });
    const docId = _meIdDocument(emailUtilisateur);
    const brand = _pdfSafe(nomMarqueActuelle());

    // Filigrane anti-plagiat : lignes diagonales repetees, identifiant de
    // document + date (jamais l'email en clair — un document peut circuler
    // hors de l'organisation), dessinees APRES le contenu de chaque page
    // (voir chaque section ci-dessous) pour rester lisibles sans masquer le texte.
    function watermark() {
      const txt = _pdfSafe(docId + '  ·  ' + dateStr + '  ·  ' + brand);
      const size = 9;
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 3; col++) {
          b.page.drawText(txt, {
            x: -80 + col * 260, y: H - 60 - row * 130,
            size, font: fontReg, color: WM_COL, opacity: 0.35,
            rotate: degrees(-35),
          });
        }
      }
    }

    // Charge une capture depuis web/assets/ et l'embarque. Renvoie null si
    // elle est indisponible : l'export continue sans l'illustration plutot
    // que d'echouer (voir chargerImageModeEmploi).
    async function embedCapture(chemin) {
      const bytes = await chargerImageModeEmploi(chemin);
      if (!bytes) return null;
      try { return doc.embedJpg(bytes); }
      catch (e) { console.warn('SentiqS — capture illisible :', chemin); return null; }
    }

    // ── PAGE 1 — Couverture ────────────────────────────────────────────
    b.newPage();
    b.drawRadarLogo(W/2, H-150, 34);
    const t1 = 'SentiqS', t1size = 30;
    b.page.drawText(t1, { x:(W-fontSerif.widthOfTextAtSize(t1,t1size))/2, y:H-205, size:t1size, font:fontSerif, color:NAVY });
    const t2 = LANG==='en' ? 'User guide & feature overview' : "Mode d'emploi & présentation des fonctionnalités", t2size = 13;
    b.page.drawText(t2, { x:(W-fontBold.widthOfTextAtSize(t2,t2size))/2, y:H-228, size:t2size, font:fontBold, color:INK });
    b.page.drawLine({ start:{x:M,y:H-248}, end:{x:W-M,y:H-248}, thickness:0.8, color:LINE });

    b.y = H-280;
    const introTxt = LANG==='en'
      ? "SentiqS continuously cross-references hundreds of African media and agency sources (54 countries) to turn media noise into actionable security decisions, in real time: no article older than "+libelleFenetreCourt()+" is shown as current news."
      : "SentiqS croise en continu des centaines de sources africaines (presse, agences, institutions) sur 54 pays pour transformer le bruit médiatique en décisions de sûreté exploitables, en temps réel : aucune actu de plus de "+libelleFenetreCourt()+" n'est affichée comme actualité du jour.";
    b.wrap(introTxt, 10.5, fontReg, W-M*2).forEach(line => { b.page.drawText(line, {x:M,y:b.y,size:10.5,font:fontReg,color:INK}); b.y -= 15.5; });
    b.y -= 14;

    b.page.drawRectangle({ x:M, y:b.y-118, width:W-M*2, height:118, color:PAPER });
    let sy = b.y - 20;
    b.page.drawText(LANG==='en'?'CONTENTS':'SOMMAIRE', {x:M+16,y:sy,size:9,font:fontBold,color:BLUE}); sy -= 22;
    const sommaire = LANG==='en' ? [
      '1.  How it works — collection, classification, main modules',
      '2.  Sharing, custom branding & multiple send identities',
      '3.  Security, confidentiality & document protection',
    ] : [
      "1.  Fonctionnement — collecte, classification, modules principaux",
      "2.  Partage, personnalisation de marque & identités d'envoi multiples",
      "3.  Sécurité, confidentialité & protection des documents",
    ];
    sommaire.forEach(s => { b.page.drawText(_pdfSafe(s), {x:M+16,y:sy,size:10,font:fontReg,color:INK}); sy -= 19; });
    b.y = b.y - 118 - 20;

    const copyTxt = (LANG==='en'
      ? 'COPYRIGHT — SentiqS, its code, design and methodology are the exclusive property of its publisher. This document is confidential, generated on '
      : 'DROITS RÉSERVÉS — SentiqS, son code, son design et sa méthodologie sont la propriété exclusive de son éditeur. Ce document est confidentiel, généré le ')
      + dateStr + '. ' +
      (LANG==='en' ? 'Unauthorized reproduction, distribution or resale is prohibited. Document ID: ' : 'Toute reproduction, diffusion ou revente non autorisée est interdite. Identifiant : ') + docId + '.';
    b.wrap(copyTxt, 7.8, fontReg, W-M*2).forEach(line => { b.page.drawText(line, {x:M,y:b.y,size:7.8,font:fontReg,color:MUTED}); b.y -= 11; });
    watermark();

    // ── PAGE 2 — Fonctionnement & modules ───────────────────────────────
    b.footerPerimetre = LANG==='en' ? 'User guide' : 'Mode d\'emploi';
    b.footerDate = dateStr;
    b.newPage();
    b.y = H - M - 6;
    b.page.drawText(_pdfSafe(LANG==='en' ? '1. How it works' : '1. Comment ça marche'), {x:M,y:b.y,size:15,font:fontBold,color:NAVY});
    b.y -= 26;

    // Schema vectoriel : Sources -> Collecte -> Classification -> 4 modules
    const schemaTop = b.y, boxH = 30, gap = 10;
    const drawBox = (x, y, w, h, label, col, txtCol) => {
      b.page.drawRectangle({x,y:y-h,width:w,height:h,color:col,borderColor:NAVY,borderWidth:0.6});
      const lines = b.wrap(label, 8, fontBold, w-10);
      let ly = y - h/2 + (lines.length-1)*5 + 3;
      lines.forEach(l => { const lw=fontBold.widthOfTextAtSize(l,8); b.page.drawText(l,{x:x+w/2-lw/2,y:ly,size:8,font:fontBold,color:txtCol}); ly -= 10; });
    };
    const arrow = (x1,y1,x2,y2) => {
      b.page.drawLine({start:{x:x1,y:y1},end:{x:x2,y:y2},thickness:1,color:BLUE});
      b.page.drawLine({start:{x:x2,y:y2},end:{x:x2-4,y:y2+4},thickness:1,color:BLUE});
      b.page.drawLine({start:{x:x2,y:y2},end:{x:x2-4,y:y2-4},thickness:1,color:BLUE});
    };
    const rowW = W - M*2;
    drawBox(M, schemaTop, rowW, boxH, LANG==='en' ? 'RSS sources (press, agencies, institutions), 54 African countries' : 'Sources RSS (presse, agences, institutions), 54 pays africains', NAVY, rgb(1,1,1));
    arrow(M+rowW/2, schemaTop-boxH, M+rowW/2, schemaTop-boxH-16);
    drawBox(M, schemaTop-boxH-16-boxH, rowW, boxH, LANG==='en' ? 'Automatic collection <'+libelleFenetreCourt()+' — dated, sourced articles' : 'Collecte automatique <'+libelleFenetreCourt()+' — articles datés et sourcés', BLUE, rgb(1,1,1));
    arrow(M+rowW/2, schemaTop-2*boxH-16, M+rowW/2, schemaTop-2*boxH-32);
    drawBox(M, schemaTop-2*boxH-32-boxH, rowW, boxH, LANG==='en' ? 'Classification — real country of the content, severity, category' : 'Classification — pays réel du contenu, gravité, catégorie', PAPER, INK);
    const y4 = schemaTop-3*boxH-48;
    arrow(M+rowW/2, y4-boxH, M+rowW/2, y4-boxH-14);
    const bw4 = (rowW - gap*3)/4;
    const modules4 = ['FLUX','ALERTES', LANG==='en'?'DASHBOARD':'TABLEAU DE BORD','AGENDA'];
    modules4.forEach((m,i) => drawBox(M + i*(bw4+gap), y4-boxH-14-boxH, bw4, boxH, m, rgb(0.925,0.945,0.965), NAVY));
    b.y = y4-boxH-14-boxH-24;

    const modTxt = LANG==='en' ? [
      ['Flux', 'Live feed of the last '+libelleFenetreCourt()+', one card per article: content severity, the country\'s overall alert level, and — when relevant — an "impacts country score" badge showing this specific article counted toward the alert calculation.'],
      ['Alertes', "Risk level per country (5 tiers, green to red), computed from verified reference incidents plus corroborated live signals. Each card shows the last verified incident AND the latest tracked news, side by side."],
      ['Tableau de bord', 'Regional heatmap of all 54 countries by risk score, KPIs (active articles, critical/high counts, countries under tension).'],
      ['Agenda', 'Upcoming and ongoing planned events (official meetings, roadworks, closures) automatically detected and separated from breaking news.'],
    ] : [
      ['Flux', "Fil d'actualités des dernières "+libelleFenetre()+", une carte par article : gravité de l'actu, niveau d'alerte global du pays, et — quand pertinent — un badge « impacte le score pays » indiquant que cette actu précise compte dans le calcul du niveau d'alerte."],
      ['Alertes', "Niveau de risque par pays (5 paliers, du vert au rouge), calculé à partir d'incidents de référence vérifiés et de signaux live corroborés. Chaque carte affiche le dernier incident vérifié ET la dernière actu suivie, côte à côte."],
      ['Tableau de bord', "Carte thermique régionale des 54 pays par score de risque, indicateurs clés (articles actifs, critiques/élevés, pays en tension)."],
      ['Agenda', "Événements planifiés à venir ou en cours (réunions officielles, travaux, fermetures) détectés automatiquement et séparés de l'actualité factuelle."],
    ];
    modTxt.forEach(([titre, txt]) => {
      b.ensure(40);
      b.page.drawText(_pdfSafe(titre), {x:M,y:b.y,size:10,font:fontBold,color:BLUE}); b.y -= 13;
      b.wrap(txt, 9, fontReg, W-M*2).forEach(line => { b.page.drawText(_pdfSafe(line), {x:M,y:b.y,size:9,font:fontReg,color:INK}); b.y -= 12.5; });
      b.y -= 6;
    });

    b.ensure(210);
    const imgDash = await embedCapture(MODE_EMPLOI_IMG.dashboard);
    if (imgDash) {
      const imgW = W - M*2, imgH = imgW * (imgDash.height/imgDash.width);
      b.page.drawRectangle({x:M-2,y:b.y-imgH-2,width:imgW+4,height:imgH+4,borderColor:LINE,borderWidth:1});
      b.page.drawImage(imgDash, {x:M,y:b.y-imgH,width:imgW,height:imgH});
      b.y -= imgH + 10;
    }
    b.page.drawText(_pdfSafe(LANG==='en' ? 'Fig. 1 — Dashboard: regional risk heatmap and key indicators.' : 'Fig. 1 — Tableau de bord : carte thermique régionale et indicateurs clés.'), {x:M,y:b.y,size:8,font:fontReg,color:MUTED});
    watermark();

    // ── PAGE 3 — Partage, personnalisation, sécurité ────────────────────
    b.newPage();
    b.y = H - M - 6;
    b.page.drawText(_pdfSafe(LANG==='en' ? '2. Sharing & customization' : '2. Partage & personnalisation'), {x:M,y:b.y,size:15,font:fontBold,color:NAVY});
    b.y -= 22;
    const shareTxt = LANG==='en'
      ? "Every article has a Share button offering WhatsApp, Telegram, Email, Copy and native system sharing, in 3 formats (text+link, text only, image). Paid plans can replace the brand name in exports and configure up to 3 send identities — chosen right in the share menu, not buried in a separate settings screen — so different teams can sign their shares distinctly."
      : "Chaque actu dispose d'un bouton Partager proposant WhatsApp, Telegram, Email, Copier et le partage natif du système, en 3 formats (texte+lien, texte seul, image). Les plans payants peuvent remplacer le nom de marque dans les exports et configurer jusqu'à 3 identités d'envoi — choisies directement dans le menu de partage, pas dans un écran de paramètres séparé — pour que différentes équipes signent leurs partages distinctement.";
    b.wrap(shareTxt, 10, fontReg, W-M*2).forEach(line => { b.page.drawText(_pdfSafe(line), {x:M,y:b.y,size:10,font:fontReg,color:INK}); b.y -= 14.5; });
    b.y -= 10;

    b.ensure(220);
    const imgAlertes = await embedCapture(MODE_EMPLOI_IMG.alertes);
    if (imgAlertes) {
      const imgW2 = W - M*2, imgH2 = imgW2 * (imgAlertes.height/imgAlertes.width);
      b.page.drawRectangle({x:M-2,y:b.y-imgH2-2,width:imgW2+4,height:imgH2+4,borderColor:LINE,borderWidth:1});
      b.page.drawImage(imgAlertes, {x:M,y:b.y-imgH2,width:imgW2,height:imgH2});
      b.y -= imgH2 + 10;
    }
    b.page.drawText(_pdfSafe(LANG==='en' ? 'Fig. 2 — Alertes: per-country risk cards and protection measures.' : 'Fig. 2 — Alertes : cartes de risque par pays et mesures de protection.'), {x:M,y:b.y,size:8,font:fontReg,color:MUTED});
    b.y -= 22;

    b.ensure(90);
    b.page.drawText(_pdfSafe(LANG==='en' ? '3. Security & confidentiality' : '3. Sécurité & confidentialité'), {x:M,y:b.y,size:15,font:fontBold,color:NAVY});
    b.y -= 20;
    const secTxt = LANG==='en'
      ? "Access is restricted to authorized security officers (email + access code, admin-approved). Each active session displays a discreet on-screen watermark (account + timestamp) as a deterrent against unauthorized screenshots. This document follows the same principle: it is personalized and traceable, see the notice below."
      : "L'accès est restreint aux responsables sûreté autorisés (email + code d'accès, validé par l'administrateur). Chaque session active affiche un filigrane discret à l'écran (compte + horodatage) en dissuasion contre les captures d'écran non autorisées. Ce document suit le même principe : il est personnalisé et traçable, voir la mention ci-dessous.";
    b.wrap(secTxt, 9.5, fontReg, W-M*2).forEach(line => { b.page.drawText(_pdfSafe(line), {x:M,y:b.y,size:9.5,font:fontReg,color:INK}); b.y -= 13.5; });

    b.y -= 12;
    b.page.drawRectangle({ x:M, y:b.y-70, width:W-M*2, height:70, color:PAPER, borderColor:LINE, borderWidth:0.6 });
    let ly2 = b.y - 18;
    const legalTxt = (LANG==='en'
      ? 'INTELLECTUAL PROPERTY — This document and the SentiqS application (code, design, methodology) are protected. Unauthorized copy, redistribution or resale is prohibited and traceable to this copy.'
      : 'PROPRIÉTÉ INTELLECTUELLE — Ce document et l\'application SentiqS (code, design, méthodologie) sont protégés. Toute copie, redistribution ou revente non autorisée est interdite et traçable jusqu\'à cet exemplaire.')
      + (LANG==='en' ? ' Document ID: ' : ' Identifiant du document : ') + docId + (LANG==='en' ? ' — Generated on ' : ' — Généré le ') + dateStr + '.';
    b.wrap(legalTxt, 8, fontReg, W-M*2-24).forEach(line => { b.page.drawText(line, {x:M+12,y:ly2,size:8,font:fontReg,color:INK}); ly2 -= 11.5; });
    watermark();

    const blob = new Blob([await doc.save()], { type:'application/pdf' });
    // Mode d'emploi = document a CONSULTER, pas a telecharger : ouverture
    // directe dans un nouvel onglet (visionneuse PDF native du navigateur)
    // via une URL blob, sans passer par dlFile() (qui declenche un
    // telechargement automatique .pdf sur le disque).
    const url = URL.createObjectURL(blob);
    const w = window.open(url, '_blank');
    if (!w) {
      alert(LANG==='en'
        ? 'Please allow pop-ups to view the user guide.'
        : 'Autorisez les fenêtres pop-up pour consulter le mode d\'emploi.');
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) {
    alert((LANG==='en' ? 'Failed to generate the user guide: ' : 'Échec de la génération du mode d\'emploi : ') + (e && e.message ? e.message : e));
  } finally {
    setTimeout(()=>btnReset(btn),600);
  }
}

// Bulletin quotidien et Alertes pays (27/12/2026) : mis en page par
// js/briefing.js à partir du modèle unique (modeleBriefing).
async function _exportBriefingPDF(type) {
  const m = await modeleBriefing(type);
  const logo = (typeof logoMarqueActuelle === 'function') ? logoMarqueActuelle() : null;
  const vignettes = new Map();
  if (type === 'synthese') {
    try {
      const ids = new Set(m.blocs.filter(b => b.t === 'fait').map(b => b.id));
      const imgs = await chargerImagesRapport(getExportData().filter(a => ids.has(a.id)));
      for (const [id, im] of imgs) vignettes.set(id, { octets: im.octets(), ratio: im.ratio });
    } catch (e) { console.warn('SentiqS — images des actus indisponibles pour le PDF'); }
  }
  const octets = await window.SentiqBriefing.pdf(PDFLib, m, {
    net: _pdfSafe, vignettes,
    logo: logo ? { png: logo.png, octets: logoMarqueOctets(logo) } : null,
  });
  dlFile(new Blob([octets], { type: 'application/pdf' }), nomFichierPartage(type, 'pdf'), type);
}

async function exportPDF(type) {
  if (await _verifierLimiteTelechargement('pdf')) return;
  const btn = event?.target; btnSpin(btn);
  try {
    try { await chargerBibliotheque('pdf'); } catch (_) {}
    if (typeof PDFLib === 'undefined') throw new Error('pdf-lib non chargé — verifiez la connexion internet');
    if (type === 'synthese' || type === 'alertes') { await _exportBriefingPDF(type); return; }

    const { PDFDocument, StandardFonts, rgb, PDFName, PDFString } = PDFLib;

    const doc = await PDFDocument.create();
    const fontReg  = await doc.embedFont(StandardFonts.Helvetica);
    const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
    // Police serif pour le titre de marque du masthead (gabarit "Analyse
    // sécuritaire opérationnelle" — Source Serif 4 utilisée par Word/PPTX/
    // l'aperçu HTML, non disponible en police standard PDF ; Times-Bold est
    // la police serif la plus proche parmi les 14 polices standard PDF,
    // sans dépendance réseau pour charger une police custom).
    const fontSerif = await doc.embedFont(StandardFonts.TimesRomanBold);
    const b = _pdfBuilder(doc, fontReg, fontBold, fontSerif, rgb);

    const perimetre = libellePerimetreRapport();
    const dateStr = fmtDateLongueRapport(new Date());
    const titre = rl('titres_rapport')[type] || (LANG==='en'?'Report':'Rapport');

    b.footerPerimetre = perimetre;
    b.footerDate = fmtDateCourteRapport(new Date());
    b.emetteur = emetteurRapport(type);
    // Identite d'envoi propre au MODULE exporte (synthese/flux/agenda/...) :
    // voir identiteEnvoiActuelle(module). Lue par bulletinHeader.
    b.identiteEnvoi = (typeof identiteEnvoiActuelle==='function') ? identiteEnvoiActuelle(type) : '';
    // Logo de l'organisation (identite d'envoi) : embarque une fois, dessine
    // par bulletinHeader. Un logo illisible n'empeche jamais l'export.
    const logoPdf = (typeof logoMarqueActuelle === 'function') ? logoMarqueActuelle() : null;
    if (logoPdf) {
      try { b.logo = logoPdf.png ? await doc.embedPng(logoMarqueOctets(logoPdf)) : await doc.embedJpg(logoMarqueOctets(logoPdf)); }
      catch (e) { console.warn('SentiqS — logo illisible pour le PDF'); }
    }

    // Images des sources (chargerImagesRapport) : embarquees une fois, dessinees
    // sous le detail de chaque actu par articleItem. Une image refusee par le
    // PDF n'empeche jamais l'export.
    b.imagesActus = new Map();
    try {
      const imgs = await chargerImagesRapport(getExportData());
      for (const [id, im] of imgs) {
        try { b.imagesActus.set(id, { pdf: await doc.embedJpg(im.octets()), ratio: im.ratio }); } catch (_) {}
      }
    } catch (e) { console.warn('SentiqS — images des actus indisponibles pour le PDF'); }

    // En-tête façon "Bulletin de veille" — logo radar, date/heure de
    // génération, créneau — utilisée pour tous les types de rapport PDF.
    const now = new Date();
    const dateGenStr = fmtDateCourteRapport(now) + ' ' + now.toLocaleTimeString(localeRapport(),{hour:'2-digit',minute:'2-digit',second:'2-digit'});
    const creneauStr = fmtHeureRapport(now);

    if (type === 'synthese') {
      const arts = getExportData();
      // Traduction des titres/analyses vers la langue active avant construction
      // du PDF (page par page, synchrone) — aucune actu dans une autre langue
      // que FR (ou EN) ne doit apparaitre dans le document exporte.
      await preTraduireRapport(arts.flatMap(a => [a.title, a.analysis]));
      const nbSrcActifs = new Set(arts.map(a=>a.primary)).size;
      b.bulletinHeader(titre, dateGenStr, creneauStr,
        (LANG==='en'
          ? 'Impact summary on the regional security situation and disruption to state activities. Analysis of '+nbSrcActifs+' consolidated feeds.'
          : "Synthèse d'impact sur la situation sécuritaire régionale et la perturbation des activités étatiques. Analyse de "+nbSrcActifs+' flux consolidés.'));

      // Bandeau de statistiques cle (nombre d'articles / criticité / pays /
      // sources), sur le modele du masthead de reference.
      const nbCritiques = arts.filter(a => a.level === 'crit').length;
      const nbPaysCouverts = new Set(arts.filter(a => a.cy && a.cy !== 'INT').map(a => a.cy)).size;
      b.statsGrid([
        { value: arts.length,     label: LANG==='en'?'Articles':'Articles',   color: rgb(0.051,0.106,0.161) },
        { value: nbCritiques,     label: LANG==='en'?'Critical':'Critiques',  color: rgb(0.545,0.102,0.102) },
        { value: nbPaysCouverts,  label: LANG==='en'?'Countries':'Pays',      color: rgb(0.106,0.373,0.659) },
        { value: nbSrcActifs,     label: LANG==='en'?'Sources':'Sources',     color: rgb(0.059,0.310,0.165) },
      ]);

      const rangOrdreS = {crit:0, high:1, mod:2, ok:3};
      const cmpS = (x,y) => { const r=(rangOrdreS[x.level]??3)-(rangOrdreS[y.level]??3); if (r!==0) return r; return (y.pubDate||0)-(x.pubDate||0); };

      // Sections A-D par catégorie — même découpage/couleurs que le Word et
      // l'aperçu HTML (gabarit Claude Design), pour une lecture identique
      // quel que soit le format d'export.
      const nivP = niveauxBulletin();
      b.catHeading(nivP.titre, '#7C4A00');
      b.para(nivP.intro, {size:10});
      nivP.lignes.forEach(t => b.bullet(t, {size:9.5}));
      b.y -= 6;
      b.bulletinSection(LANG==='en'?'I. Analytical Summary — Regional Situation':'I. Synthèse analytique — situation régionale');
      // Synthèse rédigée (22/12/2026) : les fiches détaillées sont dans les
      // Alertes pays ; ici, par thème, combien, où, quoi et que faire.
      const redigeeP = syntheseRedigee(arts);
      redigeeP.forEach((r, i) => {
        b.catHeading(String.fromCharCode(65 + i) + '. ' + r.libelle + '  (' + r.nb + ')', '#' + r.rub.col);
        b.para(r.ouverture, {size:10});
        r.pays.forEach(t => b.bullet(t, {size:9.5}));
        if (r.aFaire.length) {
          b.para(LANG==='en'?'What to do':'Ce qu\'il faut faire', {bold:true, size:9.5});
          r.aFaire.forEach(t => b.bullet(t, {size:9.5}));
        }
        b.y -= 6;
      });
      if (!redigeeP.length) b.empty(LANG==='en'?'No article available for this scope over the period.':'Aucun article disponible pour ce périmètre sur la période.');
      else b.para(LANG==='en'?'For one country in detail, use the Risk note for that country.':'Pour le détail d\'un pays, composez sa Note de risques.', {size:8.5, color:rgb(0.42,0.46,0.5)});

      const socialArts = arts.filter(a=>a._isSocial);
      if (socialArts.length) {
        const TI_BLUE=rgb(0,0.4,1), TI_CYAN=rgb(0,0.525,0.627);
        let posP=0,negP=0;
        socialArts.forEach(a=>{const s=computeSentiment(a.title+' '+(a.analysis||''));if(s.label==='positif')posP++;else if(s.label==='negatif')negP++;});
        const termesP = extractTopTermes(socialArts,5);
        const chainesP = getChainesActives(socialArts,5);
        const postsPDF = getPostsPrioritaires(socialArts, 6);
        await preTraduireRapport(postsPDF.flatMap(p => [p.resume, p.pays && p.pays.name]));

        b.bulletinSection(LANG==='en'?'Social Networks':'Réseaux sociaux');
        b.sub('BUZZ — Volume & activité', TI_BLUE);
        b.para(socialArts.length+' publications — '+posP+' positives, '+negP+' négatives, '+(socialArts.length-posP-negP)+' neutres.', {size:9});
        if (sourcesDoc() && chainesP.length) b.para('Chaînes actives : '+chainesP.map(c=>c.nom+' ('+c.n+')').join(' · '), {size:8.5, color:rgb(0.42,0.46,0.5)});
        b.y -= 4;

        b.sub('TENDANCE — Thèmes émergents', TI_CYAN);
        b.para(termesP.length ? termesP.map(t=>t.terme).join(', ') : 'Pas assez de volume pour dégager une tendance.', {size:9});
        b.y -= 4;

        b.sub('RISQUE — Alertes & menaces', rgb(0.545,0.102,0.102));
        if (postsPDF.length) {
          postsPDF.forEach(p => {
            b.para(L(p.pays.name)+' — '+p.sujets.map(s=>s.label).join(', '), {bold:true, size:10});
            if (L(p.resume, true)) b.para(L(p.resume, true), {size:9});
            b.para(p.date+' · Sentiment : '+p.sentiment+' · Criticité : '+p.criticite+' · Fiabilité : '+p.fiabilite, {size:8, color:rgb(0.42,0.46,0.5)});
            b.para('Action recommandée : '+p.action, {size:8.5});
            b.y -= 3;
          });
        } else {
          b.para('Aucune publication à sujet prioritaire détectée sur la période.', {size:9, color:rgb(0.42,0.46,0.5)});
        }
      }

      // ── Corrélations entre pays — memes signaux que le module Correlations
      // de l'interface (_corrBuildSignaux), pour une lecture regionale en
      // plus de la lecture pays par pays ci-dessus.
      if (RAPPORT_CORRELATIONS && typeof _corrBuildSignaux === 'function') {
        const signauxP = _corrBuildSignaux(arts);
        if (signauxP.length) {
          b.bulletinSection(LANG==='en'?'II. Cross-Country Correlations — Regional Signals':'II. Corrélations entre pays — signaux régionaux');
          b.box('CONSTATATIONS', [signauxP.length+' thème'+(signauxP.length>1?'s':'')+' détecté'+(signauxP.length>1?'s':'')+' simultanément dans au moins 2 pays sur la période <'+libelleFenetreCourt()+' — une dynamique régionale qu\'une lecture pays par pays ne révèle pas isolément.']);
          b.correlationGrid(signauxP.slice(0,10));
        }
      }
    }

    else if (type === 'flux') {
      const arts = getExportData();
      // Inclut les noms des pays de regroupement (groupeArticlesParPays) —
      // sinon les en-tetes de section pays restent en francais dans un
      // rapport genere en anglais.
      await preTraduireRapport([...arts.flatMap(a => [a.title, a.analysis]), ...[...new Set(arts.map(a=>a.cy))].map(cy=>paysR(cy).name)]);
      const nbSrcActifsF = new Set(arts.map(a=>a.primary)).size;
      b.bulletinHeader(titre, dateGenStr, creneauStr,
        (LANG==='en'
          ? arts.length+' events collected over the last '+libelleFenetre()+', across '+nbSrcActifsF+' consolidated feeds.'
          : arts.length+' événements collectés sur les dernières '+libelleFenetre()+', à partir de '+nbSrcActifsF+' flux consolidés.'));
      b.bulletinSection(LANG==='en'?'Events of the Last '+libelleFenetre():'Événements des dernières '+libelleFenetre());
      // Classées par rubrique puis par pays (pays hors Afrique -> International),
      // donnees pays au-dessus du titre de chaque actu.
      const groupesFluxPDF = groupesRubriquePays(arts);
      if (groupesFluxPDF.length) {
        b.rubriques(groupesFluxPDF, false);
      } else {
        b.empty(LANG==='en'?'No article available for this scope over the period.':'Aucun article disponible pour ce périmètre sur la période.');
      }
    }

    else if (type === 'agenda') {
      const agenda = (typeof getExportAgenda === 'function') ? getExportAgenda() : [];
      await preTraduireRapport(agenda.flatMap(e => [e.title, e.desc, e.reco]));
      b.bulletinHeader(titre, dateGenStr, creneauStr,
        (LANG==='en' ? agenda.length+' ongoing or upcoming events.' : agenda.length+' événement'+(agenda.length>1?'s':'')+' en cours ou à venir.'));
      const nbUrgentA = agenda.filter(e=>e.status==='urgent').length;
      const nbEnCoursA = agenda.filter(e=>e.status==='en-cours').length;
      const nbPlanifieA = agenda.filter(e=>e.status==='planifie'||e.status==='surveillance').length;
      b.statsGrid([
        { value: agenda.length,  label: LANG==='en'?'Events':'Événements', color: rgb(0.051,0.106,0.161) },
        { value: nbUrgentA,      label: LANG==='en'?'Urgent':'Urgent',     color: rgb(0.545,0.102,0.102) },
        { value: nbEnCoursA,     label: LANG==='en'?'Ongoing':'En cours',  color: rgb(0.106,0.373,0.659) },
        { value: nbPlanifieA,    label: LANG==='en'?'Planned':'Planifié',  color: rgb(0.059,0.310,0.165) },
      ]);
      // Mots clés et répartition, calculés sur les événements listés.
      try {
        const Ch = await chargerScriptLocal('js/chiffres-cles.js', 'SentiqChiffres');
        const A = Ch.analyser(agenda.map(e => { const cy = resolveAgendaCy(e.cy) || e.cy; return { titre: String(L(e.title)||''), resume: String(e.desc ? L(e.desc) : ''), ts: _agendaTs(e), pays: (PAYS_INFO[cy]||{}).name || '', niveau: e.status==='urgent'?'high':'mod' }; }), { lang: LANG, sources: false });
        const top = {}; agenda.forEach(e => { const n = (PAYS_INFO[resolveAgendaCy(e.cy) || e.cy]||{}).name; if (n) top[n] = (top[n]||0)+1; });
        const pays = Object.entries(top).sort((a,b2)=>b2[1]-a[1]).slice(0,5).map(([n,k])=>n+' ('+k+')').join(', ');
        b.bulletinSection(LANG==='en'?'Key figures and keywords':'Chiffres et mots clés');
        if (pays) b.para((LANG==='en'?'Countries with most events: ':'Pays avec le plus d’événements : ')+pays+'.', {size:9.5});
        A.lignesMots.filter(t => !/^(Lieux|Places)/.test(t)).forEach(t => b.para(t, {size:9.5}));
        b.y -= 4;
      } catch (e) { console.warn('[export Agenda] mots clés indisponibles', e); }
      b.bulletinSection((LANG==='en'?'Security Agenda — ':'Agenda sûreté — ') + perimetre);
      const SL = {'en-cours':'EN COURS','urgent':'URGENT','planifie':'PLANIFIÉ','surveillance':'SURVEILLANCE','acheve':'ACHEVÉ'};
      // Mise en page resserrée (27/12/2026) : date et titre sur une ligne,
      // description en deux lignes au plus, une même consigne dite une fois.
      const dites = new Set();
      agenda.forEach(e=>{
        const tete = (e.day||'')+' '+moisAgendaAff(e.month)+' · '+(SL[e.status]||e.status||'').toUpperCase()+'  —  '+(L(e.title)||'');
        b.ensure(36);
        b.para(tete, {bold:true, size:8.8});
        const desc = e.desc ? String(descAgendaDoc(e)||'') : '';
        if (desc) { b.y += 2; b.para(desc.length > 210 ? desc.slice(0, 207).replace(/\s+\S*$/, '') + '…' : desc, {size:8}); }
        const reco = e.reco ? String(L(e.reco, true)||'') : '';
        if (reco && !dites.has(reco)) { dites.add(reco); b.y += 2; b.para('Recommandation : '+reco, {size:7.5, color:rgb(0.42,0.46,0.5)}); }
      });
      if (!agenda.length) b.empty('Aucun événement pour ce périmètre.');
    }

    else if (type === 'alertes') {
      const cys = fRapportCy!=='all' ? [fRapportCy] : Object.keys(PAYS_INFO).filter(cy => !fRapportZone || fRapportZone==='all' || CY_TO_ZONE[cy]===fRapportZone);
      const scores = cys.map(cy=>({cy, pays:paysR(cy), sc:calcAlertScore(cy)})).sort((a,b2)=>b2.sc.total-a.sc.total);
      // Ce que nous ne savons pas (20/10/2026) : avant les fiches pays.
      // Écrit après le guide de lecture (19/12/2026) : dessiné ici, avant la
      // couverture, il sortait seul sur une page 1 placée avant elle.
      const amPdf = angleMortPerimetre(cys);

      // Enrichissement par pays — actualité nationale + actualité régionale
      // (pays limitrophes, chacune étiquetée avec son pays d'origine), sans
      // jamais citer deux fois la même actu dans le rapport (usedKeys partagé
      // entre tous les pays du périmètre).
      const rangOrdreAl = {crit:0, high:1, mod:2, ok:3};
      const artsAl = getExportData().slice().sort((x,y) => {
        const r = (rangOrdreAl[x.level]??3)-(rangOrdreAl[y.level]??3); if (r!==0) return r;
        return (y.pubDate||0)-(x.pubDate||0);
      });
      const usedKeysAl = new Set();
      // Deux passes : le national de TOUS les pays est reserve avant que le
      // regional d'aucun pays ne soit rempli (sinon un pays a fort score,
      // traite en premier, pourrait "voler" comme actualite regionale des
      // articles qui restent l'actualite nationale d'un voisin traite plus
      // tard dans la boucle).
      scores.forEach(s => { if (s && s.cy) s.dossier = { national: pickNationalNews(s.cy, artsAl, usedKeysAl, 3), regional: [] }; });
      // AUDIT DES RENDUS (22/12/2026) : sur plusieurs pays, la rubrique
      // « Actualité régionale » rangeait le 4e fait du Soudan du Sud sous la
      // RD Congo, et le lecteur du Soudan du Sud ne le trouvait pas ; elle
      // faisait aussi 115 des 277 fiches (69 pages). Chaque fait reste sous
      // son pays ; la rubrique régionale ne sert plus qu'au rapport d'un pays.
      if (fRapportCy !== 'all') scores.forEach(s => { if (s && s.cy) s.dossier.regional = pickRegionalNews(s.cy, artsAl, usedKeysAl, 3); });

      // Traduction FR->EN des données dynamiques du rapport (noms de pays,
      // mesures de protection, titres d'actualité) si l'interface est
      // basculée en anglais. Les libellés fixes (ALERTES PAYS, Incidents,
      // ROUGE/RED...) passent par rl(), instantané ; seul le contenu
      // variable a besoin d'un aller-retour réseau, fait ici en une fois,
      // avant de construire le PDF page par page.
      const textesATraduire = [];
      scores.forEach(s=>{
        if (s && s.pays && s.pays.name) textesATraduire.push(s.pays.name);
        if (s && s.dossier) {
          s.dossier.national.forEach(a=>textesATraduire.push(a.title));
          s.dossier.regional.forEach(a=>textesATraduire.push(a.title));
        }
      });
      Object.values(MESURES).forEach(m=>{ textesATraduire.push(m.expatries[0], m.installations[0]); });
      await preTraduireRapport(textesATraduire);

      b.bulletinHeader(titre, dateGenStr, creneauStr, rl('pays_perimetre')(scores.length));
      const nbRougeAl = scores.filter(s=>s.sc && s.sc.key==='rouge').length;
      const nbMarronAl = scores.filter(s=>s.sc && (s.sc.key==='marron'||s.sc.key==='orange')).length;
      const nbVertAl = scores.filter(s=>s.sc && (s.sc.key==='jaune'||s.sc.key==='vert')).length;
      b.statsGrid([
        { value: scores.length, label: LANG==='en'?'Countries':'Pays',         color: rgb(0.051,0.106,0.161) },
        { value: nbRougeAl,     label: LANG==='en'?'Red':'Rouge',              color: rgb(0.545,0.102,0.102) },
        { value: nbMarronAl,    label: LANG==='en'?'Brown / orange':'Marron / orange', color: rgb(0.486,0.204,0.055) },
        { value: nbVertAl,      label: LANG==='en'?'Yellow / green':'Jaune / vert', color: rgb(0.059,0.310,0.165) },
      ]);
      b.bulletinSection(rl('alertes_titre') + ' — ' + perimetre);
      b.box(LANG==='en'?'READING GUIDE':'GUIDE DE LECTURE', [
        LANG==='en'
          ? 'Composite score = verified incidents + aggravating factors, out of 100. Levels: RED (severe), BROWN (critical), ORANGE (high), YELLOW (moderate), GREEN (stable).'
          : 'Score composite = incidents vérifiés + facteurs aggravants, sur 100. Niveaux : ROUGE (grave), MARRON (critique), ORANGE (élevé), JAUNE (modéré), VERT (stable).',
      ]);
      b.sub(rl('am_titre'), rgb(0.29,0.33,0.39));
      texteAngleMort(amPdf).forEach(l => b.para(l, {size:9}));
      if (!amPdf.vide) b.para(rl('am_note'), {size:8.5, color:rgb(0.42,0.46,0.5)});
      b.divider();
      let paysEnErreur = 0;
      scores.forEach(s=>{
        // Garde-fou : un pays dont les données sont incomplètes (score, pays
        // introuvable dans PAYS_INFO...) ne doit pas faire échouer tout le PDF —
        // il est simplement ignoré et compté, le reste du rapport continue.
        try {
          if (!s || !s.pays || !s.sc) { paysEnErreur++; return; }
          const nivLabel = rl('niv')[s.sc.key] || '—';
          b.sub(s.pays.flag+' '+L(s.pays.name)+'  —  '+nivLabel+'  ('+rl('score')+' '+fmtScore100(s.sc.total100)+'/100)', rgb(0.114,0.373,0.659));
          b.para(rl('incidents')+' : '+s.sc.baseScore+' '+rl('verifies')+' · '+rl('facteurs')+' : '+s.sc.specialScore, {size:8.5, color:rgb(0.42,0.46,0.5)});
          const mes = MESURES[s.sc.key];
          if (mes && mes.expatries && mes.expatries[0]) b.bullet(rl('expatries')+' : '+L(mes.expatries[0]));
          if (mes && mes.installations && mes.installations[0]) b.bullet(rl('installations')+' : '+L(mes.installations[0]));
          if (s.dossier && s.dossier.national.length) {
            b.para((LANG==='en'?'National news':'Actualité nationale'), {bold:true, size:9, color:rgb(0.114,0.373,0.659)});
            s.dossier.national.forEach(a => b.articleItem({...a, title:L(a.title)}));
          }
          if (s.dossier && s.dossier.regional.length) {
            b.para((LANG==='en'?'Regional news — neighbouring countries':'Actualité régionale — pays limitrophes'), {bold:true, size:9, color:rgb(0.114,0.373,0.659)});
            s.dossier.regional.forEach(a => b.articleItem({...a, title:L(a.title)}));
          }
          b.y -= 6;
        } catch(errPays) {
          paysEnErreur++;
          console.warn('SentiqS — pays ignoré dans le PDF Alertes (', (s&&s.cy)||'?', ') :', errPays);
        }
      });
      if (!scores.length) b.empty(rl('aucun_pays'));
      if (paysEnErreur) b.para(paysEnErreur+(LANG==='en'?' country/countries skipped due to incomplete data (see console).':' pays ignoré(s) suite à une donnée incomplète (voir console).'), {size:8, color:rgb(0.71,0.32,0.04)});
    }

    else if (type === 'rapport_complet') {
      // Rapport consolidé — synthèse (A-D + corrélations) puis flux puis
      // agenda, sur le même gabarit masthead/bandeau de stats/pastilles que
      // les autres types, pour une lecture identique à un rapport unique.
      const arts = getExportData();
      const agendaC = agendaSansDoublonFlux((typeof getExportAgenda === 'function') ? getExportAgenda() : [], arts);
      // Inclut les noms des pays de regroupement (groupeArticlesParPays,
      // section II Flux) — sinon les en-tetes de section pays restent en
      // francais dans un rapport genere en anglais.
      await preTraduireRapport([
        ...arts.flatMap(a => [a.title, a.analysis]),
        ...agendaC.flatMap(e => [e.title, e.desc, e.reco]),
        ...[...new Set(arts.map(a=>a.cy))].map(cy=>paysR(cy).name),
      ]);
      const nbSrcActifsC = new Set(arts.map(a=>a.primary)).size;
      b.bulletinHeader(titre, dateGenStr, creneauStr,
        (LANG==='en'
          ? 'Consolidated report — analytical summary, operational feed and agenda, across '+nbSrcActifsC+' consolidated feeds.'
          : 'Rapport consolidé — synthèse analytique, flux opérationnel et agenda, à partir de '+nbSrcActifsC+' flux consolidés.'));

      const nbCritiquesC = arts.filter(a => a.level === 'crit').length;
      const nbPaysCouvertsC = new Set(arts.filter(a => a.cy && a.cy !== 'INT').map(a => a.cy)).size;
      b.statsGrid([
        { value: arts.length,     label: LANG==='en'?'Articles':'Articles',   color: rgb(0.051,0.106,0.161) },
        { value: nbCritiquesC,    label: LANG==='en'?'Critical':'Critiques',  color: rgb(0.545,0.102,0.102) },
        { value: nbPaysCouvertsC, label: LANG==='en'?'Countries':'Pays',      color: rgb(0.106,0.373,0.659) },
        { value: nbSrcActifsC,    label: LANG==='en'?'Sources':'Sources',     color: rgb(0.059,0.310,0.165) },
      ]);

      // Dedup partagee entre les sections I et II : un article deja montre
      // en I (Synthese A-D) ne doit pas reapparaitre en II (Flux) — voir
      // _articleKey (url, ou pays|titre a defaut).
      const usedKeysC = new Set();

      // I. Synthèse analytique — mêmes sections A-D + corrélations que le
      // type 'synthese' seul.
      const rangOrdreC = {crit:0, high:1, mod:2, ok:3};
      const cmpC = (x,y) => { const r=(rangOrdreC[x.level]??3)-(rangOrdreC[y.level]??3); if (r!==0) return r; return (y.pubDate||0)-(x.pubDate||0); };
      b.bulletinSection(LANG==='en'?'I. Analytical Summary — Regional Situation':'I. Synthèse analytique — situation régionale');
      const groupesSC = groupesRubriquePays(arts, {max:8});
      b.rubriques(groupesSC, true, usedKeysC);
      if (!groupesSC.length) b.empty(LANG==='en'?'No article available for this scope over the period.':'Aucun article disponible pour ce périmètre sur la période.');

      if (RAPPORT_CORRELATIONS && typeof _corrBuildSignaux === 'function') {
        const signauxC = _corrBuildSignaux(arts);
        if (signauxC.length) {
          b.bulletinSection(LANG==='en'?'II. Cross-Country Correlations — Regional Signals':'II. Corrélations entre pays — signaux régionaux');
          b.box('CONSTATATIONS', [signauxC.length+' thème'+(signauxC.length>1?'s':'')+' détecté'+(signauxC.length>1?'s':'')+' simultanément dans au moins 2 pays sur la période <'+libelleFenetreCourt()+' — une dynamique régionale qu\'une lecture pays par pays ne révèle pas isolément.']);
          b.correlationGrid(signauxC.slice(0,10));
        }
      }

      // II. Flux opérationnel — classé par pays (International pour les
      // pays hors Afrique), sans répéter les articles déjà montrés en I.
      b.bulletinSection(LANG==='en'?'II. Operational Feed — Events of the Last '+libelleFenetre():'II. Flux opérationnel — événements des dernières '+libelleFenetre());
      const artsFluxC = arts.filter(a => !usedKeysC.has(_articleKey(a)));
      const groupesFluxC = groupesRubriquePays(artsFluxC);
      if (groupesFluxC.length) {
        b.rubriques(groupesFluxC, false);
      } else {
        b.empty(LANG==='en'?'No article available for this scope over the period.':'Aucun article disponible pour ce périmètre sur la période.');
      }

      // III. Agenda sûreté — événements en cours ou à venir.
      b.bulletinSection(LANG==='en'?'III. Security Agenda — Ongoing or Upcoming Events':'III. Agenda sûreté — événements en cours ou à venir');
      const SLC = {'en-cours':'EN COURS','urgent':'URGENT','planifie':'PLANIFIÉ','surveillance':'SURVEILLANCE','acheve':'ACHEVÉ'};
      agendaC.forEach(e=>{
        b.sub((e.day||'')+' '+moisAgendaAff(e.month)+'  —  '+(SLC[e.status]||e.status||'').toUpperCase(), rgb(0.114,0.373,0.659));
        b.para(L(e.title)||'', {bold:true, size:10.5});
        if (e.desc && descAgendaDoc(e)) b.para(descAgendaDoc(e), {size:9});
        if (e.reco && L(e.reco, true)) b.para('Recommandation : '+L(e.reco, true), {size:8.5, color:rgb(0.42,0.46,0.5)});
        b.y -= 4;
      });
      if (!agendaC.length) b.empty(LANG==='en'?'No event for this scope.':'Aucun événement pour ce périmètre.');
    }

    else if (type === 'sources') {
      const CAP_SOURCES = 60;
      const srcs = getExportSources().slice().sort((x,y)=>(y.score||0)-(x.score||0));
      const nbAlerteS = srcs.filter(s => peutAlerter(s, SEUIL_SOURCE_ALERTE)).length;
      const nbPaysS = new Set(srcs.map(s => s.cy).filter(c => c && c !== 'INT')).size;
      const avgFiabS = srcs.length ? Math.round(srcs.reduce((s2,x)=>s2+(x.score||0),0)/srcs.length) : 0;
      b.bulletinHeader(titre, dateGenStr, creneauStr,
        (LANG==='en'
          ? srcs.length+' sources tracked for this scope.'
          : srcs.length+' sources suivies pour ce périmètre.'));
      b.statsGrid([
        { value: srcs.length,   label: LANG==='en'?'Sources':'Sources',            color: rgb(0.051,0.106,0.161) },
        { value: nbAlerteS,     label: LANG==='en'?'Can raise an alert':'Capables d\'alerter', color: rgb(0.106,0.373,0.659) },
        { value: nbPaysS,       label: LANG==='en'?'Countries':'Pays',             color: rgb(0.059,0.310,0.165) },
        { value: avgFiabS+'%',  label: LANG==='en'?'Avg. reliability':'Fiabilité moy.', color: rgb(0.545,0.102,0.102) },
      ]);
      b.bulletinSection(LANG==='en'?'Sources Matrix':'Matrice des sources');
      srcs.slice(0, CAP_SOURCES).forEach(sr => {
        const paysS = paysR(sr.cy) || {};
        b.bullet((sr.n||'')+'  —  '+(paysS.name||sr.cy||'')+' · '+(sr.sc||'')+' · '+(LANG==='en'?'Reliability ':'Fiabilité ')+(sr.score||0)+'% · '+(sr.rss_method||''));
      });
      if (!srcs.length) b.empty(LANG==='en'?'No source for this scope.':'Aucune source pour ce périmètre.');
      else if (srcs.length > CAP_SOURCES) b.para((LANG==='en'
        ? 'Top '+CAP_SOURCES+' sources by reliability shown out of '+srcs.length+' — see the Excel export for the full list.'
        : 'Les '+CAP_SOURCES+' sources les plus fiables sur '+srcs.length+' — liste complète disponible via l\'export Excel.'), {size:8, color:rgb(0.42,0.46,0.5), italic:true});
    }

    const bytes = await doc.save();
    const blob = new Blob([bytes], {type:'application/pdf'});
    dlFile(blob, nomFichierPartage(type, 'pdf'), type);
  } catch(e) {
    console.error('SentiqS — Erreur export PDF ('+type+') :', e);
    alert('Erreur PDF ('+type+'): '+e.message+(e.stack?'\n\n'+e.stack.split('\n').slice(0,4).join('\n'):''));
  } finally {
    setTimeout(()=>btnReset(btn),600);
  }
}

async function _exportBriefingWord(type) {
  const m = await modeleBriefing(type);
  const logo = (typeof logoMarqueActuelle === 'function') ? logoMarqueActuelle() : null;
  const d = window.SentiqBriefing.word(docx, m, { logo: logo ? { data: logoMarqueOctets(logo), ratio: logo.ratio } : null });
  dlFile(await docx.Packer.toBlob(d), nomFichierPartage(type, 'docx'), type);
}

async function exportWord(type){
  if (await _verifierLimiteTelechargement('docx')) return;
  const btn=event?.target;btnSpin(btn);
  try{
    try { await chargerBibliotheque('docx'); } catch (_) {}
    if(typeof docx==='undefined') throw new Error('docx.js non chargé');
    if (type === 'synthese' || type === 'alertes') { await _exportBriefingWord(type); return; }
    const {Document,Paragraph,TextRun:TextRunDocx,HeadingLevel,Table,TableRow,TableCell,
           WidthType,AlignmentType,BorderStyle,ShadingType,Packer,
           Header,Footer,PageNumber,ExternalHyperlink,ImageRun,VerticalAlign}=docx;
    // TextRun qui dit ses libelles fixes dans la langue du rapport (trRapport) :
    // un titre d'article n'y est jamais touche.
    class TextRun extends TextRunDocx {
      constructor(o){ super(typeof o==='string' ? trRapport(o) : (o && typeof o.text==='string' ? {...o, text:trRapport(o.text)} : o)); }
    }
    // Lien source cliquable (docx.js ExternalHyperlink) — reutilise
    // articleLienDirect(a)/safeUrl deja utilises dans le Flux/Excel/CSV,
    // pour ne jamais dupliquer/diverger la logique primaire vs corroborante.
    // Reserve aux administrateurs (voir sourcesVisibles) : run vide sinon
    // (un ExternalHyperlink attend un tableau non vide de children).
    const lienSourceRun=(a)=> sourcesDoc() ? new ExternalHyperlink({
      link: safeUrl(articleLienDirect(a), srcName(a.primary)),
      children:[new TextRun({text:(LANG==='en'?'Source: ':'Source : ')+srcName(a.primary),size:16,italic:true,color:'1B5FA8',underline:{},font:FONT_SANS})],
    }) : new TextRun({text:''});
    // Detail d'une actu sous son titre (voir detailRapportActu) : resume,
    // cotation et dates, lien video cliquable. avecResume:false quand la
    // section imprime deja l'analyse elle-meme.
    // Image de la source, embarquee si elle l'autorise (chargerImagesRapport).
    let imagesActus=new Map();
    const detailWord=(a, avecResume=true)=>{
      const d=detailRapportActu(a), txt=[];
      const im=imagesActus.get(a.id);
      if(avecResume && d.resume) txt.push(new Paragraph({children:[new TextRun({text:d.resume,size:19,color:'1F2937',font:FONT_SANS})],spacing:{after:40}}));
      const infos=d.infos.filter(t=>!/^Source/.test(t));
      if(infos.length) txt.push(new Paragraph({children:[new TextRun({text:infos.join('   ·   '),size:16,color:'4B5563',font:FONT_SANS})],spacing:{after:d.lienVideo?20:80}}));
      if(d.lienVideo) txt.push(new Paragraph({children:[new ExternalHyperlink({link:d.lienVideo,children:[new TextRun({text:'▶ '+d.libelleVideo,size:17,bold:true,color:'1B5FA8',underline:{},font:FONT_SANS})]})],spacing:{after:80}}));
      // Analyse sûreté (voir analyseSureteActu) : titre puis trois lignes.
      if(d.analyse && d.analyse.lignes.length){
        txt.push(new Paragraph({keepNext:true,spacing:{before:20,after:10},indent:{left:120},children:[new TextRun({text:d.analyse.titre.charAt(0).toUpperCase()+d.analyse.titre.slice(1).toLowerCase(),bold:true,size:15,color:'6B7280',font:FONT_SANS})]}));
        d.analyse.lignes.forEach((l,i)=>txt.push(new Paragraph({spacing:{after:i===d.analyse.lignes.length-1?80:10},indent:{left:120},children:[
          new TextRun({text:l[0]+' : ',bold:true,size:17,color:'1F2937',font:FONT_SANS}),
          new TextRun({text:l[1],size:17,color:'1F2937',font:FONT_SANS})]})));
      }
      // Avec image : le texte a gauche, l'image de la source a droite (sous le
      // texte elle se lisait comme l'illustration de l'actu suivante).
      if(im && ImageRun && txt.length){
        try{
          const w=Math.round(Math.min(150, 100*im.ratio)), h=Math.round(w/im.ratio);
          const nb={style:BorderStyle.NONE,size:0,color:'FFFFFF'};
          const sans={top:nb,bottom:nb,left:nb,right:nb};
          return [new Table({
            width:{size:9000,type:WidthType.DXA}, columnWidths:[6700,2300],
            borders:{...sans,insideHorizontal:nb,insideVertical:nb},
            rows:[new TableRow({cantSplit:true,children:[
              new TableCell({width:{size:6700,type:WidthType.DXA},borders:sans,margins:{top:20,bottom:20,left:0,right:120},children:txt}),
              new TableCell({width:{size:2300,type:WidthType.DXA},borders:sans,margins:{top:40,bottom:20,left:60,right:0},children:[new Paragraph({alignment:AlignmentType.RIGHT,children:[new ImageRun({data:im.octets(),transformation:{width:w,height:h}})]})]}),
            ]})],
          }), new Paragraph({spacing:{after:60}})];
        }catch(e){ console.warn('SentiqS — image illisible pour Word'); }
      }
      return txt;
    };

    // Bloc d'une actu : LES DONNEES PAYS EN GRAS AU-DESSUS DU TITRE (pays, ville,
    // niveau du pays, heure), puis le titre, puis le detail. Le meme ordre dans
    // chaque section : plus de ligne pays qui se lit sous le resume.
    const articleBlocW=(a, avecResume=true)=>{
      const lp=lignePaysArticle(a), out=[];
      out.push(new Paragraph({keepNext:true,spacing:{before:160,after:20},children:[
        // Sans drapeau emoji : Word sous Windows l'affiche en deux lettres.
        new TextRun({text:lp.nom+(lp.ville?' — '+lp.ville:''),bold:true,size:19,color:'0B1A27',font:FONT_SANS}),
        ...(lp.niveau?[new TextRun({text:'   ·   '+lp.niveau.texte,bold:true,size:17,color:lp.niveau.couleur,font:FONT_SANS})]:[]),
        ...(lp.quand?[new TextRun({text:'   ·   '+lp.quand,bold:true,size:17,color:'4B5563',font:FONT_SANS})]:[]),
      ]}));
      out.push(new Paragraph({keepNext:true,spacing:{after:60},children:[
        new TextRun({text:lvlFr(a.level)+'   ',bold:true,size:16,color:lvlColor[a.level]||'1B5FA8',font:FONT_SANS}),
        new TextRun({text:L(a.title),bold:true,size:22,color:'111827',font:FONT_SANS}),
      ]}));
      out.push(...detailWord(a, avecResume));
      if(sourcesDoc()) out.push(new Paragraph({spacing:{after:60},children:[lienSourceRun(a)]}));
      return out;
    };
    // Rubrique (bandeau colore) puis pays (sous-titre), puis les actus.
    const rubriquesW=(groupes,numeroter)=>{
      const out=[]; let n=0;
      groupes.forEach(g=>{
        // Titre de rubrique à l'encre, la couleur de la rubrique dans un filet
        // fin (19/12/2026) ; pays sans drapeau.
        out.push(new Paragraph({heading:HeadingLevel.HEADING_2,keepNext:true,spacing:{before:240,after:100},
          border:{bottom:{style:BorderStyle.SINGLE,size:6,color:g.rub.col,space:3}},
          children:[new TextRun({text:(numeroter?String.fromCharCode(65+n++)+'. ':'')+g.libelle,bold:true,size:24,color:'0D1B2A',font:FONT_SANS}),new TextRun({text:'   '+g.nb,size:18,color:'6B7280',font:FONT_SANS})]}));
        g.pays.forEach(gp=>{
          out.push(new Paragraph({keepNext:true,spacing:{before:140,after:20},children:[new TextRun({text:gp.pays.name,bold:true,size:21,color:'0D1B2A',font:FONT_SANS}),new TextRun({text:'   '+gp.items.length,size:17,color:'6B7280',font:FONT_SANS})]}));
          gp.items.forEach(a=>out.push(...articleBlocW(a,true)));
        });
      });
      return out;
    };

    const arts=getExportData();
    const now=new Date();
    const dateStr=fmtDateLongueRapport(now);
    const emetteurW=emetteurRapport(type);
    imagesActus=await chargerImagesRapport(arts);

    // Traduction des titres/analyses/evenements vers la langue active avant
    // construction du document — aucune actu dans une autre langue que FR
    // (ou EN) ne doit apparaitre dans le rapport exporte, quel que soit le
    // type (synthese/flux/agenda/rapport_complet reunit les trois).
    await preTraduireRapport([
      ...arts.flatMap(a=>[a.title,a.analysis]),
      ...getPostsPrioritaires(arts.filter(a=>a._isSocial), 8).flatMap(p=>[p.resume, p.pays&&p.pays.name]),
      ...getExportAgenda().flatMap(e=>[e.title,e.desc,e.reco]),
    ]);

    // Helpers styles — polices du gabarit imprimable (Claude Design) : titre
    // masthead en Source Serif 4, corps en IBM Plex Sans, libellés/meta en
    // IBM Plex Mono. Word substitue une police proche si elles ne sont pas
    // installées sur le poste du lecteur, l'association reste dans le fichier.
    // 19/12/2026 : Arial partout. IBM Plex et Source Serif ne sont pas
    // installées chez les lecteurs (Word les remplaçait au hasard), et la
    // police à chasse fixe des métadonnées faisait outil technique.
    const FONT_SERIF='Arial', FONT_SANS='Arial', FONT_MONO='Arial';
    const lvlColor={crit:'8B1A1A',high:'7C4A00',mod:'1B5FA8',ok:'0F4F2A'};
    const heading=(text,lvl=1,color='0B1A27')=>new Paragraph({
      children:[new TextRun({text,bold:true,color,font:FONT_SANS,size:lvl===1?28:lvl===2?24:22})],
      heading:lvl===1?HeadingLevel.HEADING_1:lvl===2?HeadingLevel.HEADING_2:HeadingLevel.HEADING_3,
      spacing:{before:240,after:120},
      border: lvl===2 ? {bottom:{style:BorderStyle.SINGLE,size:8,color,space:4}} : undefined,
      run:{color,bold:true,font:FONT_SANS}
    });
    const para=(text,opts={})=>new Paragraph({
      children:[new TextRun({text,size:22,color:opts.color||'111827',bold:!!opts.bold,italic:!!opts.italic,font:opts.mono?FONT_MONO:FONT_SANS})],
      spacing:{after:80}
    });
    const divider=()=>new Paragraph({border:{bottom:{style:BorderStyle.SINGLE,size:1,color:'D1D9E0'}},spacing:{after:120}});

    // Bandeau de section principale (I./II./III.) — texte bleu nuit gras sur
    // fond blanc avec filet de soulignement, sur le modèle du gabarit de
    // référence (exportPDF bulletinSection) : PAS de bloc coloré plein texte
    // blanc (ancien style, abandonné). Conserve le style Titre 1 pour rester
    // repérable au Sommaire.
    const topBar=(text,color)=>new Paragraph({
      children:[new TextRun({text,bold:true,size:26,color:color||'0D1B2A',font:FONT_SANS})],
      heading:HeadingLevel.HEADING_1,
      spacing:{before:200,after:160},
      border:{bottom:{style:BorderStyle.SINGLE,size:10,color:color||'0D1B2A'}},
      run:{color:color||'0D1B2A',bold:true,size:24,font:FONT_SANS},
    });

    // Encadré de mise en avant (façon "CONSTATATIONS" du rapport mensuel) — synthèse à
    // isoler visuellement du reste du texte courant.
    const calloutBox=(titleTxt,bodyTxt,color)=>new Table({
      width:{size:100,type:WidthType.PERCENTAGE},
      rows:[new TableRow({children:[new TableCell({
        shading:{type:ShadingType.CLEAR,fill:'F5F7FA'},
        borders:{
          top:{style:BorderStyle.NONE,size:0,color:'FFFFFF'},
          bottom:{style:BorderStyle.NONE,size:0,color:'FFFFFF'},
          left:{style:BorderStyle.NONE,size:0,color:'FFFFFF'},
          right:{style:BorderStyle.NONE,size:0,color:'FFFFFF'},
        },
        margins:{top:120,bottom:120,left:160,right:160},
        children:[
          new Paragraph({children:[new TextRun({text:(titleTxt===String(titleTxt).toUpperCase()?String(titleTxt).charAt(0)+String(titleTxt).slice(1).toLowerCase():titleTxt),bold:true,size:18,color:'0D1B2A',font:FONT_SANS})],spacing:{after:60}}),
          new Paragraph({children:[new TextRun({text:bodyTxt,size:19,color:'374151',font:FONT_SANS})]}),
        ],
      })]})],
    });

    // Bandeau de KPI (chiffres clés) — même fonction que l'encadré "CHIFFRES
    // CLÉS" du PDF et la diapo "Vue d'ensemble" du PowerPoint, pour une
    // lecture cohérente entre les trois formats d'export.
    const kpiTable=(items)=>{
      const cell=(val,label,color)=>new TableCell({
        width:{size:Math.floor(100/items.length),type:WidthType.PERCENTAGE},
        borders:{top:{style:BorderStyle.NONE},bottom:{style:BorderStyle.NONE},left:{style:BorderStyle.NONE},right:{style:BorderStyle.NONE}},
        children:[
          new Paragraph({alignment:AlignmentType.CENTER,children:[new TextRun({text:String(val),bold:true,size:34,color:'0D1B2A',font:FONT_SANS})]}),
          new Paragraph({alignment:AlignmentType.CENTER,children:[new TextRun({text:label,size:15,color:'6B7280',font:FONT_SANS})]}),
        ],
      });
      return new Table({
        width:{size:100,type:WidthType.PERCENTAGE},
        borders:{
          top:{style:BorderStyle.SINGLE,size:1,color:'D1D9E0'}, bottom:{style:BorderStyle.SINGLE,size:1,color:'D1D9E0'},
          left:{style:BorderStyle.NONE}, right:{style:BorderStyle.NONE},
          insideHorizontal:{style:BorderStyle.NONE}, insideVertical:{style:BorderStyle.NONE},
        },
        rows:[new TableRow({children:items.map(it=>cell(it.val,it.label,it.color))})],
      });
    };

    // Grille 2 colonnes de cartes de corrélation (thème / pays / articles
    // concordants) — Table docx à bordures fines, sur le modèle des cartes
    // de la section F. du gabarit de référence.
    const correlationTable=(signaux)=>{
      const card=(s)=>new TableCell({
        width:{size:50,type:WidthType.PERCENTAGE},
        borders:{top:{style:BorderStyle.SINGLE,size:2,color:'D1D9E0'},bottom:{style:BorderStyle.SINGLE,size:2,color:'D1D9E0'},left:{style:BorderStyle.SINGLE,size:2,color:'D1D9E0'},right:{style:BorderStyle.SINGLE,size:2,color:'D1D9E0'}},
        margins:{top:100,bottom:100,left:140,right:140},
        children:[
          new Paragraph({children:[
            new TextRun({text:'#'+s.terme,bold:true,size:19,color:'0B1A27',font:FONT_SANS}),
            new TextRun({text:'   '+s.pays.length+' pays · '+s.articles.length+' art.',bold:true,size:16,color:'1B5FA8',font:FONT_MONO}),
          ],spacing:{after:40}}),
          new Paragraph({children:[new TextRun({text:s.pays.map(cy=>paysR(cy).name||cy).join(', '),size:15,color:'6B7280',font:FONT_SANS})],spacing:{after:40}}),
          new Paragraph({children:[new TextRun({text:s.articles.slice(0,3).map(a=>L(a.title)).join(' · '),size:16,color:'374151',font:FONT_SANS})]}),
        ],
      });
      const empty=()=>new TableCell({width:{size:50,type:WidthType.PERCENTAGE},borders:{top:{style:BorderStyle.NONE},bottom:{style:BorderStyle.NONE},left:{style:BorderStyle.NONE},right:{style:BorderStyle.NONE}},children:[new Paragraph({})]});
      const rows=[];
      for(let i=0;i<signaux.length;i+=2){
        rows.push(new TableRow({children:[card(signaux[i]), signaux[i+1]?card(signaux[i+1]):empty()]}));
      }
      return new Table({width:{size:100,type:WidthType.PERCENTAGE},borders:{top:{style:BorderStyle.NONE},bottom:{style:BorderStyle.NONE},left:{style:BorderStyle.NONE},right:{style:BorderStyle.NONE},insideHorizontal:{style:BorderStyle.NONE},insideVertical:{style:BorderStyle.NONE}},rows});
    };

    const children=[];

    // ── Masthead compact — reproduit exactement le gabarit de référence
    // (Claude Design / exportPDF bulletinHeader+statsGrid) : bandeau meta
    // (date/créneau à gauche, usage restreint à droite), bloc centré
    // (eyebrow "Rapport opérationnel — périmètre", titre serif "SentiqS
    // SÛRETÉ", sous-titre = libellé du rapport SELON LE TYPE, phrase de
    // synthèse), puis bandeau de statistiques clés — même structure et
    // mêmes couleurs que le PDF, pour une première page identique entre
    // les deux formats. Remplace l'ancienne page de couverture (logo +
    // Sommaire/TOC) qui ne correspondait plus au gabarit de référence.
    const perimetreW = libellePerimetreRapport();
    const titreRapportW = rl('titres_rapport')[type] || (LANG==='en'?'Report':'Rapport');
    const nbSrcActifsW = new Set(arts.map(a=>a.primary)).size;
    const nbCritiquesW = arts.filter(a=>a.level==='crit').length;
    const nbPaysCouvertsW = new Set(arts.filter(a=>a.cy && a.cy!=='INT').map(a=>a.cy)).size;

    // Phrase de synthèse + bandeau de stats — dynamiques selon le type,
    // miroir exact de chaque branche équivalente de exportPDF (une même
    // section produit la même phrase et les mêmes chiffres, quel que soit
    // le format d'export).
    let syntheseTxtW = '', statsItemsW = null;
    if (type==='synthese' || type==='rapport_complet') {
      syntheseTxtW = (type==='rapport_complet')
        ? (LANG==='en' ? 'Consolidated report — analytical summary, operational feed and agenda, across '+nbSrcActifsW+' consolidated feeds.'
                       : 'Rapport consolidé — synthèse analytique, flux opérationnel et agenda, à partir de '+nbSrcActifsW+' flux consolidés.')
        : (LANG==='en' ? 'Impact summary on the regional security situation and disruption to state activities. Analysis of '+nbSrcActifsW+' consolidated feeds.'
                       : "Synthèse d'impact sur la situation sécuritaire régionale et la perturbation des activités étatiques. Analyse de "+nbSrcActifsW+' flux consolidés.');
      statsItemsW = [
        {val:arts.length, label:LANG==='en'?'Articles':'Articles', color:'0D1B2A'},
        {val:nbCritiquesW, label:LANG==='en'?'Critical':'Critiques', color:'8B1A1A'},
        {val:nbPaysCouvertsW, label:LANG==='en'?'Countries':'Pays', color:'1B5FA8'},
        {val:nbSrcActifsW, label:LANG==='en'?'Sources':'Sources', color:'0F4F2A'},
      ];
    } else if (type==='flux') {
      syntheseTxtW = LANG==='en'
        ? arts.length+' events collected over the last '+libelleFenetre()+', across '+nbSrcActifsW+' consolidated feeds.'
        : arts.length+' événements collectés sur les dernières '+libelleFenetre()+', à partir de '+nbSrcActifsW+' flux consolidés.';
      // Pas de bandeau de stats pour ce type (cf. exportPDF) : une liste
      // chronologique n'appelle pas de lecture par indicateurs clés.
    } else if (type==='agenda') {
      const agendaMastW = getExportAgenda();
      syntheseTxtW = LANG==='en' ? agendaMastW.length+' ongoing or upcoming events.' : agendaMastW.length+' événement'+(agendaMastW.length>1?'s':'')+' en cours ou à venir.';
      statsItemsW = [
        {val:agendaMastW.length, label:LANG==='en'?'Events':'Événements', color:'0D1B2A'},
        {val:agendaMastW.filter(e=>e.status==='urgent').length, label:LANG==='en'?'Urgent':'Urgent', color:'8B1A1A'},
        {val:agendaMastW.filter(e=>e.status==='en-cours').length, label:LANG==='en'?'Ongoing':'En cours', color:'1B5FA8'},
        {val:agendaMastW.filter(e=>e.status==='planifie'||e.status==='surveillance').length, label:LANG==='en'?'Planned':'Planifié', color:'0F4F2A'},
      ];
    } else if (type==='alertes') {
      const cysMastW = fRapportCy!=='all' ? [fRapportCy] : Object.keys(PAYS_INFO).filter(cy => !fRapportZone || fRapportZone==='all' || CY_TO_ZONE[cy]===fRapportZone);
      const scoresMastW = cysMastW.map(cy=>({cy, sc:calcAlertScore(cy)}));
      syntheseTxtW = rl('pays_perimetre')(scoresMastW.length);
      statsItemsW = [
        {val:scoresMastW.length, label:LANG==='en'?'Countries':'Pays', color:'0D1B2A'},
        {val:scoresMastW.filter(s=>s.sc && s.sc.key==='rouge').length, label:LANG==='en'?'Red':'Rouge', color:'8B1A1A'},
        {val:scoresMastW.filter(s=>s.sc && (s.sc.key==='marron'||s.sc.key==='orange')).length, label:LANG==='en'?'Brown / orange':'Marron / orange', color:'7C4A00'},
        {val:scoresMastW.filter(s=>s.sc && (s.sc.key==='jaune'||s.sc.key==='vert')).length, label:LANG==='en'?'Yellow / green':'Jaune / vert', color:'0F4F2A'},
      ];
    } else if (type==='sources') {
      const srcsMastW = getExportSources();
      const nbAlerteMastW = srcsMastW.filter(s=>peutAlerter(s, SEUIL_SOURCE_ALERTE)).length;
      const nbPaysMastW = new Set(srcsMastW.map(s=>s.cy).filter(c=>c && c!=='INT')).size;
      const avgFiabMastW = srcsMastW.length ? Math.round(srcsMastW.reduce((s2,x)=>s2+(x.score||0),0)/srcsMastW.length) : 0;
      syntheseTxtW = LANG==='en'
        ? srcsMastW.length+' sources tracked for this scope.'
        : srcsMastW.length+' sources suivies pour ce périmètre.';
      statsItemsW = [
        {val:srcsMastW.length, label:LANG==='en'?'Sources':'Sources', color:'0D1B2A'},
        {val:nbAlerteMastW, label:LANG==='en'?'Can raise an alert':'Capables d\'alerter', color:'1B5FA8'},
        {val:nbPaysMastW, label:LANG==='en'?'Countries':'Pays', color:'0F4F2A'},
        {val:avgFiabMastW+'%', label:LANG==='en'?'Avg. reliability':'Fiabilité moy.', color:'8B1A1A'},
      ];
    }

    const mastheadMetaRow = new Table({
      width:{size:100,type:WidthType.PERCENTAGE},
      borders:{top:{style:BorderStyle.NONE},bottom:{style:BorderStyle.NONE},left:{style:BorderStyle.NONE},right:{style:BorderStyle.NONE},insideHorizontal:{style:BorderStyle.NONE},insideVertical:{style:BorderStyle.NONE}},
      rows:[new TableRow({children:[
        new TableCell({width:{size:60,type:WidthType.PERCENTAGE},borders:{top:{style:BorderStyle.NONE},bottom:{style:BorderStyle.NONE},left:{style:BorderStyle.NONE},right:{style:BorderStyle.NONE}},children:[
          new Paragraph({children:[new TextRun({text:(LANG==='en'?'Generated on: ':'Généré le : ')+dateStr+'   |   '+(LANG==='en'?'Slot: ':'Créneau : ')+fmtHeureRapport(now),size:16,color:'6B7280',font:FONT_MONO})]}),
        ]}),
        new TableCell({width:{size:40,type:WidthType.PERCENTAGE},borders:{top:{style:BorderStyle.NONE},bottom:{style:BorderStyle.NONE},left:{style:BorderStyle.NONE},right:{style:BorderStyle.NONE}},children:[
          new Paragraph({alignment:AlignmentType.RIGHT,children:[new TextRun({text:mentionDiffusionActuelle().toUpperCase(),bold:true,size:16,color:'8B1A1A',font:FONT_MONO})]}),
        ]}),
      ]})],
    });

    children.push(new Paragraph({spacing:{before:120},border:{top:{style:BorderStyle.SINGLE,size:8,color:'0D1B2A'}}}));
    children.push(mastheadMetaRow);
    children.push(new Paragraph({spacing:{after:160}}));
    // Couverture « bleu nuit » : un bloc plein, filet or en pied. Le logo de
    // l'organisation est dans une cellule blanche a gauche (un logo fonce
    // reste lisible), le surtitre, le nom et le libelle du rapport a droite.
    const logoW = (typeof logoMarqueActuelle === 'function') ? logoMarqueActuelle() : null;
    // YORO, 19/12/2026 : en-tête sur fond blanc, texte modifiable.
    const NUIT_W='071431', OR_W='E6BA6E', CLAIR_W='5B6573';
    const nbW={style:BorderStyle.NONE,size:0,color:'FFFFFF'};
    let logoRun=null;
    if (logoW && ImageRun) {
      try { logoRun=new ImageRun({data:logoMarqueOctets(logoW), transformation:{width:Math.round(Math.min(56*logoW.ratio, 150)), height:Math.round(Math.min(56*logoW.ratio, 150)/logoW.ratio)}}); }
      catch (e) { console.warn('SentiqS — logo illisible pour Word'); }
    }
    const celluleTitre=new TableCell({
      width:{size:logoRun?7200:9000,type:WidthType.DXA},
      borders:{top:nbW,left:nbW,right:nbW,bottom:{style:BorderStyle.SINGLE,size:18,color:OR_W}},
      margins:{top:120,bottom:160,left:120,right:120},
      children:[
        // 19/12/2026 : le titre du document en grand, l'émetteur en petite
        // ligne au-dessus, le périmètre dessous (comme le PDF).
        new Paragraph({spacing:{after:100},children:[new TextRun({text:String(emetteurW).toUpperCase(),bold:true,size:16,color:'9D732E',font:FONT_SANS})]}),
        new Paragraph({spacing:{after:60},children:[new TextRun({text:titreRapportW,bold:true,size:40,color:'0D1B2A',font:FONT_SANS})]}),
        new Paragraph({children:[new TextRun({text:perimetreW,size:22,color:CLAIR_W,font:FONT_SANS})]}),
      ],
    });
    const cellules=[];
    if (logoRun) cellules.push(new TableCell({
      width:{size:1800,type:WidthType.DXA},
      shading:{type:ShadingType.CLEAR,fill:'FFFFFF'},
      verticalAlign:VerticalAlign.CENTER,
      borders:{top:nbW,left:nbW,right:nbW,bottom:{style:BorderStyle.SINGLE,size:18,color:OR_W}},
      margins:{top:120,bottom:120,left:160,right:160},
      children:[new Paragraph({alignment:AlignmentType.CENTER,children:[logoRun]})],
    }));
    cellules.push(celluleTitre);
    children.push(new Paragraph({spacing:{after:80}}));
    children.push(new Table({
      width:{size:9000,type:WidthType.DXA}, columnWidths:logoRun?[1800,7200]:[9000],
      borders:{top:nbW,bottom:nbW,left:nbW,right:nbW,insideHorizontal:nbW,insideVertical:nbW},
      rows:[new TableRow({cantSplit:true,children:cellules})],
    }));
    children.push(new Paragraph({spacing:{after:140}}));
    if (syntheseTxtW) {
      children.push(new Paragraph({
        children:[new TextRun({text:syntheseTxtW,size:20,color:'6B7280',font:FONT_SANS})],
        spacing:{after:160},
        border:{bottom:{style:BorderStyle.SINGLE,size:4,color:'D1D9E0'}},
      }));
    }
    { const noteT = noteTraductionRapport();
      if (noteT) children.push(new Paragraph({children:[new TextRun({text:noteT,size:17,italics:true,color:'6B7280',font:FONT_SANS})],spacing:{after:120}})); }
    if (statsItemsW) {
      children.push(kpiTable(statsItemsW));
      children.push(new Paragraph({spacing:{after:200}}));
    } else {
      children.push(new Paragraph({spacing:{after:80}}));
    }

    // Dedup partagee entre les sections I (Synthese A-D) et II (Flux) d'un
    // Rapport complet : un article deja montre en I ne doit pas reapparaitre
    // en II — voir _articleKey (url, ou pays|titre a defaut).
    const usedKeysWDoc = new Set();

    if(type==='synthese'||type==='rapport_complet'){
      children.push(divider());
      children.push(topBar('I. Synthèse analytique — situation régionale'));

      // Rubriques puis pays (groupesRubriquePays) : 8 actus au plus par rubrique,
      // les plus graves d'abord ; chaque actu garde ses donnees pays au-dessus
      // de son titre. Les actus montrees ici ne reviennent pas dans le flux.
      if (type==='synthese') {
        // Synthèse rédigée (22/12/2026) : voir syntheseRedigee.
        const redigeeW = syntheseRedigee(arts);
        const puce = t => new Paragraph({children:[new TextRun({text:t,size:21,color:'111827',font:FONT_SANS})], bullet:{level:0}, spacing:{after:60}});
        const nivW = niveauxBulletin();
        children.push(heading(nivW.titre, 2, '7C4A00'));
        children.push(para(nivW.intro));
        nivW.lignes.forEach(t => children.push(puce(t)));
        redigeeW.forEach((r, i) => {
          children.push(heading(String.fromCharCode(65 + i) + '. ' + r.libelle + ' (' + r.nb + ')', 2, r.rub.col));
          children.push(para(r.ouverture));
          r.pays.forEach(t => children.push(puce(t)));
          if (r.aFaire.length) {
            children.push(para(LANG==='en'?'What to do':'Ce qu\'il faut faire', {bold:true}));
            r.aFaire.forEach(t => children.push(puce(t)));
          }
        });
        if (!redigeeW.length) children.push(para(LANG==='en'?'No article available for this scope over the period.':'Aucun article disponible pour ce périmètre sur la période.', {italic:true, color:'6B7280'}));
        else children.push(para(LANG==='en'?'For one country in detail, use the Risk note for that country.':'Pour le détail d\'un pays, composez sa Note de risques.', {italic:true, color:'6B7280'}));
      } else {
      const groupesSW=groupesRubriquePays(arts,{max:8});
      groupesSW.forEach(g=>g.pays.forEach(gp=>gp.items.forEach(a=>usedKeysWDoc.add(_articleKey(a)))));
      children.push(...rubriquesW(groupesSW,true));
      if(!groupesSW.length) children.push(para(LANG==='en'?'No article available for this scope over the period.':'Aucun article disponible pour ce périmètre sur la période.', {italic:true, color:'6B7280'}));
      }

      const socialArts=arts.filter(a=>a._isSocial);
      if(socialArts.length){
        children.push(heading('E. Réseaux sociaux — Buzz, tendance, risque',2,'4B5563'));
        let posW=0,negW=0;
        socialArts.forEach(a=>{const s=computeSentiment(a.title+' '+(a.analysis||''));if(s.label==='positif')posW++;else if(s.label==='negatif')negW++;});
        const termesW=extractTopTermes(socialArts,5);
        const plateformesW=[...new Set(socialArts.map(a=>getPlatformKey(a)))].map(p=>({twitter:'X/Twitter',telegram:'Telegram',facebook:'Facebook',autre:'Autre'}[p]||p));

        // Thème Tech Innovation (theme-factory) : bleu électrique / cyan néon
        // pour Buzz et Tendance. Le rouge de Risque reste inchangé — c'est
        // une convention de sûreté, pas une variable esthétique.
        const TI_BLUE='0D1B2A', TI_CYAN='0D1B2A';
        const sectionBar=(label,color)=>new Paragraph({
          shading:{type:ShadingType.CLEAR,fill:color},
          children:[new TextRun({text:'  '+label,bold:true,size:20,color:'FFFFFF'})],
          spacing:{before:160,after:80}
        });

        // ── BUZZ ──
        children.push(sectionBar('BUZZ — Volume & activité', TI_BLUE));
        children.push(para(socialArts.length+' publications analysées ('+(plateformesW.join(', ')||'Telegram')+') — '+posW+' positives, '+negW+' négatives, '+(socialArts.length-posW-negW)+' neutres.'));
        const chainesW = getChainesActives(socialArts, 5);
        if(sourcesDoc() && chainesW.length){
          children.push(para('Chaînes les plus actives : '+chainesW.map(c=>c.nom+' ('+c.n+' publication'+(c.n>1?'s':'')+(c.crit?', dont '+c.crit+' critique/élevé':'')+')').join(' · ')+'.', {color:'374151'}));
        }

        // ── TENDANCE ──
        children.push(sectionBar('TENDANCE — Thèmes émergents', TI_CYAN));
        children.push(para(termesW.length ? 'Thèmes dominants : '+termesW.map(t=>t.terme).join(', ')+'.' : 'Pas assez de volume pour dégager une tendance sur la période.'));

        // ── RISQUE ──
        children.push(sectionBar('RISQUE — Alertes & menaces', '8B1A1A'));
        const postsW = getPostsPrioritaires(socialArts, 8);
        if(postsW.length){
          for(const p of postsW){
            const sentCol = p.sentiment==='positif'?'166534':p.sentiment==='negatif'?'B91C1C':'6B7280';
            children.push(new Paragraph({
              children:[
                new TextRun({text:'▶ '+L(p.pays.name)+' — ', bold:true, size:19, color:'0B1A27'}),
                new TextRun({text:p.sujets.map(s=>s.label).join(', '), bold:true, size:19, color:'1B5FA8'}),
              ], spacing:{before:100,after:30}
            }));
            if (L(p.resume, true)) children.push(para(L(p.resume, true), {color:'374151'}));
            children.push(new Paragraph({
              children:[new TextRun({
                text:(sourcesDoc() ? 'Source : '+p.source+' · ' : '')+p.date+'  ·  Sentiment : '+p.sentiment+'  ·  Criticité : '+p.criticite+'  ·  Fiabilité : '+p.fiabilite,
                size:17, italic:true, color:'9CA3AF'
              })], spacing:{after:20}
            }));
            children.push(new Paragraph({
              children:[new TextRun({text:'Action recommandée : '+p.action, size:17, color:sentCol})],
              spacing:{after:100}
            }));
          }
        } else {
          children.push(para('Aucune publication correspondant aux sujets prioritaires (IA, politique, insécurité, incendie, attaque, vol, viol, corruption, blanchiment, vie chère...) sur la période.', {italic:true, color:'6B7280'}));
        }
      }

      // ── F. Corrélations entre pays ────────────────────────────────
      // Themes partages par plusieurs pays sur la fenetre <12h — memes
      // signaux que le module Correlations de l'interface (voir
      // _corrBuildSignaux), pour que le rapport reflete cette lecture
      // regionale et pas seulement une liste d'articles pays par pays.
      if (RAPPORT_CORRELATIONS && typeof _corrBuildSignaux === 'function') {
        const signauxW = _corrBuildSignaux(arts);
        children.push(heading('II. Corrélations entre pays — Signaux régionaux', 2, '4B5563'));
        if (signauxW.length) {
          children.push(calloutBox('CONSTATATIONS', signauxW.length+' thème'+(signauxW.length>1?'s':'')+' détecté'+(signauxW.length>1?'s':'')+' simultanément dans au moins 2 pays sur la période <'+libelleFenetreCourt()+' — une dynamique régionale qu\'une lecture pays par pays ne révèle pas isolément.', '4B5563'));
          children.push(new Paragraph({spacing:{after:160}}));
          children.push(correlationTable(signauxW.slice(0, 10)));
        } else {
          children.push(para('Aucun thème commun détecté entre plusieurs pays sur la période — pas de dynamique régionale identifiée dans le volume actuel.', {italic:true, color:'6B7280'}));
        }
      }
    }

    if(type==='flux'||type==='rapport_complet'){
      children.push(divider());
      children.push(topBar('II. Flux opérationnel — articles de moins de '+libelleFenetreCourt()));
      // « Filtre anti-hallucination » : jargon des modèles de langue, hors de
      // propos dans un document de sûreté (19/12/2026).
      children.push(para(arts.length+' articles collectés · '+SRCS.length+' sources suivies'));

      // Classé par rubrique puis par pays (International pour les pays hors
      // Afrique), sans répéter les articles déjà montrés en section I.
      const artsFluxW = arts.filter(a => !usedKeysWDoc.has(_articleKey(a)));
      const groupesFluxW = groupesRubriquePays(artsFluxW);
      if (groupesFluxW.length) {
        children.push(...rubriquesW(groupesFluxW,false));
      } else {
        children.push(para(LANG==='en'?'No article available for this scope over the period.':'Aucun article disponible pour ce périmètre sur la période.', {italic:true, color:'6B7280'}));
      }
    }

    if(type==='agenda'||type==='rapport_complet'){
      children.push(divider());
      children.push(topBar('III. Agenda sûreté — événements et échéances'));
      const agendaW=type==='rapport_complet' ? agendaSansDoublonFlux(getExportAgenda(), arts) : getExportAgenda();
      const SL={'en-cours':'EN COURS','urgent':'URGENT','planifie':'PLANIFIÉ','surveillance':'SURVEILLANCE','acheve':'ACHEVÉ'};
      for(const e of agendaW){
        children.push(new Paragraph({
          children:[
            new TextRun({text:e.day+' '+moisAgendaAff(e.month)+' — ',bold:true,size:22,color:'1B5FA8'}),
            new TextRun({text:'['+SL[e.status]+'] ',bold:true,size:20,color:e.status==='urgent'?'8B1A1A':e.status==='en-cours'?'0F4F2A':'1B5FA8'}),
            new TextRun({text:L(e.title),bold:true,size:22,color:'0B1A27'}),
          ],spacing:{before:100,after:40}
        }));
        children.push(para(descAgendaDoc(e)||''));
        if(e.reco && L(e.reco, true)) children.push(new Paragraph({
          children:[new TextRun({text:'▶ '+(L(e.reco, true)||''),size:20,italic:true,color:'1B5FA8'})],
          spacing:{after:80}
        }));
      }
    }

    if(type==='sources'){
      const CAP_SOURCES_W = 60;
      children.push(divider());
      children.push(topBar('Matrice des sources'));
      const srcsW = getExportSources().slice().sort((a,z)=>(z.score||0)-(a.score||0));
      // Plafonné aux sources les plus fiables — un document Word n'est pas
      // le bon format pour des centaines de lignes, la liste exhaustive
      // reste disponible via l'export Excel dédié.
      srcsW.slice(0, CAP_SOURCES_W).forEach(sr=>{
        const paysW=paysR(sr.cy)||{};
        children.push(para('▶ '+(sr.n||'')+'  —  '+(paysW.name||sr.cy||'')+' · '+(sr.sc||'')+' · Fiabilité '+(sr.score||0)+'% · '+(sr.rss_method||'')));
      });
      if(!srcsW.length) children.push(para('Aucune source pour ce périmètre.', {italic:true, color:'6B7280'}));
      else if(srcsW.length > CAP_SOURCES_W) children.push(para('Les '+CAP_SOURCES_W+' sources les plus fiables sur '+srcsW.length+' — liste complète disponible via l\'export Excel.', {italic:true, color:'6B7280'}));
    }

    if(type==='alertes'){
      children.push(divider());
      children.push(topBar('IV. Alertes pays — niveau composite et dossier régional'));
      const cysW = fRapportCy!=='all' ? [fRapportCy] : Object.keys(PAYS_INFO).filter(cy => !fRapportZone || fRapportZone==='all' || CY_TO_ZONE[cy]===fRapportZone);
      const scoresW = cysW.map(cy=>({cy, pays:paysR(cy), sc:calcAlertScore(cy)})).sort((a,b2)=>b2.sc.total-a.sc.total);
      // Ce que nous ne savons pas (20/10/2026) : apres le guide de lecture.
      const amW = angleMortPerimetre(cysW);
      // Noms de pays et mesures de protection non couverts par la
      // pre-traduction generale du haut de fonction (qui ne porte que sur
      // les actus/agenda) — sans ce complement, ils restent en francais
      // dans un rapport genere en anglais.
      await preTraduireRapport([
        ...scoresW.filter(s=>s&&s.pays&&s.pays.name).map(s=>s.pays.name),
        ...Object.values(MESURES).flatMap(m=>[m.expatries[0], m.installations[0]]),
      ]);
      children.push(para(rl('pays_perimetre')(scoresW.length), {color:'6B7280'}));
      children.push(calloutBox(LANG==='en'?'READING GUIDE':'GUIDE DE LECTURE',
        LANG==='en'
          ? 'Composite score = verified incidents + aggravating factors, out of 100. Levels: RED (severe), BROWN (critical), ORANGE (high), YELLOW (moderate), GREEN (stable).'
          : 'Score composite = incidents vérifiés + facteurs aggravants, sur 100. Niveaux : ROUGE (grave), MARRON (critique), ORANGE (élevé), JAUNE (modéré), VERT (stable).',
        '4B5563'));
      children.push(new Paragraph({spacing:{after:120}}));
      children.push(calloutBox(rl('am_titre').toUpperCase(),
        texteAngleMort(amW).join(' — ') + (amW.vide ? '' : ' ' + rl('am_note')), '4B5563'));
      children.push(new Paragraph({spacing:{after:120}}));

      const rangOrdreW = {crit:0, high:1, mod:2, ok:3};
      const artsW = getExportData().slice().sort((x,y) => {
        const r = (rangOrdreW[x.level]??3)-(rangOrdreW[y.level]??3); if (r!==0) return r;
        return (y.pubDate||0)-(x.pubDate||0);
      });
      const usedKeysW = new Set();
      // Deux passes (voir buildCountryDossier) : national de tous les pays
      // reservé avant que le regional d'aucun pays ne soit rempli.
      scoresW.forEach(s => { if (s && s.cy) s.dossier = { national: pickNationalNews(s.cy, artsW, usedKeysW, 3), regional: [] }; });
      // Sur plusieurs pays, chaque fait reste sous son pays (voir le PDF).
      if (fRapportCy !== 'all') scoresW.forEach(s => { if (s && s.cy) s.dossier.regional = pickRegionalNews(s.cy, artsW, usedKeysW, 3); });
      let paysEnErreurW = 0;
      for (const s of scoresW) {
        try {
          if (!s || !s.pays || !s.sc) { paysEnErreurW++; continue; }
          const nivLabel = rl('niv')[s.sc.key] || '—';
          children.push(heading((s.pays.flag||'')+' '+L(s.pays.name)+'  —  '+nivLabel+'  ('+rl('score')+' '+fmtScore100(s.sc.total100)+'/100)', 2, '1B5FA8'));
          children.push(para(rl('incidents')+' : '+s.sc.baseScore+' '+rl('verifies')+' · '+rl('facteurs')+' : '+s.sc.specialScore, {color:'6B7280'}));
          const mesW = MESURES[s.sc.key];
          if (mesW && mesW.expatries && mesW.expatries[0]) children.push(para('▶ '+rl('expatries')+' : '+L(mesW.expatries[0])));
          if (mesW && mesW.installations && mesW.installations[0]) children.push(para('▶ '+rl('installations')+' : '+L(mesW.installations[0])));

          // Item d'actualité façon gabarit de référence (pastille de niveau +
          // titre en gras, puis ligne meta lieu · heure) — même présentation
          // que les sections A-D de la Synthèse, pour un dossier pays
          // "détaillé" au sens du gabarit fourni, pas une simple liste à puces.
          const dossierArticleWordS = (a) => { children.push(...articleBlocW(a,true)); };
          const dossierW = s.dossier || {national:[],regional:[]};
          if (dossierW.national.length) {
            children.push(para(LANG==='en'?'National news':'Actualité nationale', {bold:true, color:'1B5FA8'}));
            dossierW.national.forEach(a => dossierArticleWordS(a));
          }
          if (dossierW.regional.length) {
            children.push(para(LANG==='en'?'Regional news — neighbouring countries':'Actualité régionale — pays limitrophes', {bold:true, color:'1B5FA8'}));
            dossierW.regional.forEach(a => dossierArticleWordS(a));
          }
          children.push(new Paragraph({spacing:{after:160}}));
        } catch(errPaysW) {
          paysEnErreurW++;
          console.warn('SentiqS — pays ignoré dans le Word Alertes (', (s&&s.cy)||'?', ') :', errPaysW);
        }
      }
      if (!scoresW.length) children.push(para(rl('aucun_pays'), {italic:true, color:'6B7280'}));
      if (paysEnErreurW) children.push(para(paysEnErreurW+(LANG==='en'?' country/countries skipped due to incomplete data (see console).':' pays ignoré(s) suite à une donnée incomplète (voir console).'), {color:'B45309'}));
    }

    // Pied de rapport — pas d'adresse e-mail (usage interne uniquement).
    // Identite d'envoi ("Signer en tant que", voir identiteEnvoiActuelle) —
    // le menu de partage du module Rapports la propose toujours, mais avant
    // le 21/09/2026 aucun format bureautique (Word/PDF/PowerPoint) ne la
    // reprenait nulle part dans le document genere : seul le format image
    // l'affichait (correctif du meme jour sur genererImageActuBlob/
    // genererImageRapportBlob). Ajoutee ici en suffixe, jamais a la place de
    // la marque.
    // Depuis le 21/10/2026 l'identite signe aussi la couverture, l'en-tete et
    // le pied (emetteurW) : le suffixe « Partage par » ne la repetait plus
    // qu'a cote d'une marque qui n'etait pas celle choisie.
    children.push(divider());
    children.push(new Paragraph({
      alignment:AlignmentType.CENTER,
      children:[new TextRun({text:emetteurW+' · '+dateStr+' '+libelleFuseau(now),size:18,italic:true,color:'9CA3AF'})],
    }));

    // En-tête/pied de page systématiques (marque + périmètre + numéro de
    // page), sur le modèle du bandeau du rapport mensuel présent sur chaque diapositive.
    const wordHeader=new Header({children:[new Paragraph({
      alignment:AlignmentType.RIGHT,
      children:[new TextRun({text:titreRapportW+' · '+libellePerimetreRapport()+'   ',size:15,color:'6B7280',font:FONT_SANS}),new TextRun({text:mentionDiffusionActuelle().toUpperCase(),bold:true,size:14,color:'8B1A1A',font:FONT_SANS})],
    })]});
    // Ruban de pied de page — bandeau plein bord-a-bord (pas d'encadre), sur
    // le modele du ruban de bas de page du site/du PDF.
    // Pied sobre (19/12/2026) : filet fin, texte gris, plus de bandeau plein.
    const footerCell=(children2,align)=>new TableCell({
      width:{size:50,type:WidthType.PERCENTAGE},
      borders:{top:{style:BorderStyle.SINGLE,size:4,color:'D1D9E0'},bottom:{style:BorderStyle.NONE},left:{style:BorderStyle.NONE},right:{style:BorderStyle.NONE}},
      margins:{top:60,bottom:0,left:0,right:0},
      children:[new Paragraph({alignment:align,children:children2})],
    });
    const wordFooter=new Footer({children:[new Table({
      width:{size:100,type:WidthType.PERCENTAGE},
      borders:{top:{style:BorderStyle.NONE},bottom:{style:BorderStyle.NONE},left:{style:BorderStyle.NONE},right:{style:BorderStyle.NONE},insideHorizontal:{style:BorderStyle.NONE},insideVertical:{style:BorderStyle.NONE}},
      rows:[new TableRow({children:[
        footerCell([new TextRun({text:emetteurW,bold:true,size:15,color:'0D1B2A',font:FONT_SANS})],AlignmentType.LEFT),
        footerCell([new TextRun({text:'Page ',size:15,color:'6B7280',font:FONT_SANS}),new TextRun({children:[PageNumber.CURRENT],size:15,color:'6B7280',font:FONT_SANS})],AlignmentType.RIGHT),
      ]})],
    })]});

    const doc=new Document({sections:[{
      properties:{},
      headers:{default:wordHeader},
      footers:{default:wordFooter},
      children,
    }]});

    const blob=await Packer.toBlob(doc);
    dlFile(blob, nomFichierPartage(type, 'docx'), type);

  }catch(e){
    console.error(e);
    alert('Erreur Word: '+e.message+'\n\nVérifiez que vous êtes connecté à internet (bibliothèque docx.js requise).');
  }finally{
    setTimeout(()=>btnReset(btn),1000);
  }
}

// Les fonctions d'attente de la page appellent ces versions-ci.
window._exportPPTXReel = exportPPTX;
window._genererModeEmploiPDFReel = genererModeEmploiPDF;
window._exportPDFReel = exportPDF;
window._exportWordReel = exportWord;
})();

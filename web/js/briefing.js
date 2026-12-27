// Briefing SentiqS (27/12/2026). Demande de YORO : « les rendus des rapports
// sont plats et pauvres ». Un document se construit UNE fois (construire), puis
// trois mises en page le dessinent : PDF (pdf-lib), Word (docx) et aperçu à
// l'écran (HTML). Ordre de lecture : la une (à retenir, niveaux qui bougent, à
// suivre), le tableau de bord (carte des 54 pays, zones, thèmes, pays les plus
// touchés), les fiches pays, l'agenda par région, la méthode.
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
      retenir: 'À retenir', suivre: 'À suivre', mouvements: 'Niveaux qui changent', hausse: 'En hausse', baisse: 'En baisse', aucun: 'Aucun',
      depuis: (j) => 'sur ' + j + ' jours', tableau: 'Tableau de bord', carte: 'Niveau d\'alerte des pays', zones: 'Faits par zone', themes: 'Faits par thème',
      top: 'Pays les plus touchés', fiches: 'Pays à surveiller', agenda: 'Agenda sûreté par région', classement: 'Classement des pays',
      faits: 'Faits retenus', crit: 'Critiques', eleves: 'Élevés', pays: 'Pays touchés', alerte: 'En orange ou plus', total: 'Pays suivis',
      surveiller: 'À surveiller', quefaire: 'Ce qu\'il faut faire', ailleurs: 'Sans lieu précis', autres: (n) => '+ ' + n + ' autre' + (n > 1 ? 's' : '') + ' fait' + (n > 1 ? 's' : ''),
      methode: 'Méthode et limites', rien: 'Aucun fait marquant sur ce périmètre.', rienAg: 'Aucun événement daté annoncé sur ce périmètre.',
      dont: 'dont', autresAg: (n) => '+ ' + n + ' autre' + (n > 1 ? 's' : '') + ' dans l\'Agenda sûreté', faitsMot: (n) => n + (n > 1 ? ' faits' : ' fait'), critMot: (n) => n + (n > 1 ? ' critiques' : ' critique'), page: 'Page', sources: 'Sources', score: 'Score',
      note: 'Niveau d\'un pays : incidents vérifiés et facteurs aggravants, sur 100. Niveau d\'un fait : son seul contenu. Implications et points à surveiller : repères automatiques par type d\'événement, à valider avant diffusion. Une absence de fait n\'est pas une absence de risque.',
      legende: 'Carte schématique : une case par pays.',
    },
    en: {
      retenir: 'Key points', suivre: 'Coming up', mouvements: 'Level changes', hausse: 'Rising', baisse: 'Falling', aucun: 'None',
      depuis: (j) => 'over ' + j + ' days', tableau: 'Dashboard', carte: 'Country alert levels', zones: 'Items by area', themes: 'Items by topic',
      top: 'Most affected countries', fiches: 'Countries to watch', agenda: 'Security agenda by region', classement: 'Country ranking',
      faits: 'Items retained', crit: 'Critical', eleves: 'High', pays: 'Countries affected', alerte: 'Orange or above', total: 'Countries tracked',
      surveiller: 'To watch', quefaire: 'What to do', ailleurs: 'No precise location', autres: (n) => '+ ' + n + ' other item' + (n > 1 ? 's' : ''),
      methode: 'Method and limits', rien: 'No significant item on this scope.', rienAg: 'No dated event announced on this scope.',
      dont: 'including', autresAg: (n) => '+ ' + n + ' more in the Security agenda', faitsMot: (n) => n + (n > 1 ? ' items' : ' item'), critMot: (n) => n + ' critical', page: 'Page', sources: 'Sources', score: 'Score',
      note: 'Country level: verified incidents and aggravating factors, out of 100. Item level: its own content only. Implications and watch points: automatic markers by event type, to be validated before release. No item does not mean no risk.',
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

  // d : { lang, type ('synthese'|'alertes'), titre, surtitre, perimetre, periode,
  //   date, heure, emetteur, mention, faits, pays, mouvements, agenda,
  //   familles, themes, regions }
  function construire(d) {
    const lang = d.lang === 'en' ? 'en' : 'fr';
    const M = MOTS[lang];
    const faits = (d.faits || []).slice().sort(ordreFaits);
    const pays = (d.pays || []).slice().sort((a, b) => rangPays(a.niveau) - rangPays(b.niveau) || (b.score || 0) - (a.score || 0) || net(a.nom).localeCompare(net(b.nom), lang));
    const parCy = {};
    faits.forEach((f) => { if (f.cy) (parCy[f.cy] = parCy[f.cy] || []).push(f); });
    const niveauDe = {};
    pays.forEach((p) => { niveauDe[p.cy] = p.niveau; });
    const compte = ORDRE.map((k) => ({ cle: k, n: pays.filter((p) => p.niveau === k).length, col: NIVEAU[k].col, txt: NIVEAU[k].txt, nom: NIVEAU[k][lang] }));

    const themes = (d.themes || []).map((t) => ({ cle: t.cle, nom: t.nom, col: t.col, n: faits.filter((f) => f.theme === t.cle).length })).filter((t) => t.n).sort((a, b) => b.n - a.n);
    const colTheme = {};
    (d.themes || []).forEach((t) => { colTheme[t.cle] = t.col; });

    const zonesMap = {};
    faits.forEach((f) => { const z = f.zone || ''; if (!z) return; (zonesMap[z] = zonesMap[z] || { nom: z, n: 0, crit: 0 }).n++; if (f.niveau === 'crit') zonesMap[z].crit++; });
    const zones = Object.keys(zonesMap).map((k) => zonesMap[k]).sort((a, b) => b.n - a.n);

    const dominant = (l) => { const c = {}; l.forEach((f) => { c[f.theme] = (c[f.theme] || 0) + 1; }); return Object.keys(c).sort((a, b) => c[b] - c[a])[0]; };
    const nomDe = (cy) => { const p = pays.find((x) => x.cy === cy); if (p) return p.nom; const f = (parCy[cy] || [])[0]; return f ? f.pays : cy; };
    const resume = (l) => {
      const c = {};
      l.forEach((f) => { if (f.famille && f.famille !== 'categorie' && d.familles && d.familles[f.famille]) c[f.famille] = (c[f.famille] || 0) + 1; });
      return Object.keys(c).sort((a, b) => c[b] - c[a]).slice(0, 3).map((k) => c[k] + ' ' + d.familles[k][(lang === 'en' ? 2 : 0) + (c[k] > 1 ? 1 : 0)]).join(', ');
    };
    const paysTouches = Object.keys(parCy).filter((cy) => niveauDe[cy]);
    const top = paysTouches.map((cy) => ({ cy, nom: nomDe(cy), n: parCy[cy].length, crit: parCy[cy].filter((f) => f.niveau === 'crit').length, niveau: niveauDe[cy], col: colTheme[dominant(parCy[cy])] || GRIS }))
      .sort((a, b) => b.n - a.n || b.crit - a.crit || a.nom.localeCompare(b.nom, lang)).slice(0, 10);

    // Une seule entrée par pays à la une : six pays, pas six fois le même.
    const vus = {};
    const retenir = faits.filter((f) => rangFait(f) <= 1).filter((f) => { const k = f.cy || f.pays; if (vus[k]) return false; vus[k] = 1; return true; }).slice(0, 6);

    const alertes = d.type === 'alertes';
    const candidats = alertes
      ? pays.filter((p) => ['rouge', 'marron', 'orange'].indexOf(p.niveau) >= 0).map((p) => p.cy)
      : paysTouches.filter((cy) => parCy[cy].some((f) => rangFait(f) <= 1))
        .sort((a, b) => parCy[b].filter((f) => f.niveau === 'crit').length - parCy[a].filter((f) => f.niveau === 'crit').length
          || rangPays(niveauDe[a]) - rangPays(niveauDe[b]) || parCy[b].length - parCy[a].length).slice(0, 10);
    const fiches = candidats.map((cy) => {
      const l = (parCy[cy] || []).slice().sort(ordreFaits);
      const montres = l.slice(0, alertes ? 3 : 4);
      const lieux = [];
      montres.forEach((f) => {
        const nom = f.ville || M.ailleurs;
        let g = lieux.find((x) => x.nom === nom);
        if (!g) lieux.push(g = { nom, faits: [] });
        g.faits.push(f);
      });
      lieux.sort((a, b) => (a.nom === M.ailleurs) - (b.nom === M.ailleurs));
      if (lieux.length === 1 && lieux[0].nom === M.ailleurs) lieux[0].nom = '';
      const crit = l.filter((f) => f.niveau === 'crit').length;
      const nature = resume(l);
      const p = pays.find((x) => x.cy === cy) || {};
      return {
        cy, nom: nomDe(cy), niveau: niveauDe[cy], score: p.score,
        accroche: l.length ? M.faitsMot(l.length) + (crit ? ', ' + M.dont + ' ' + M.critMot(crit) : '') + (nature ? (lang === 'en' ? ': ' : ' : ') + nature : '') + '.' : M.rien,
        lieux, reste: l.length - montres.length,
        aFaire: montres.map((f) => f.implique).filter(Boolean).slice(0, 1),
      };
    });

    const agenda = (d.agenda || []).slice().sort((a, b) => (a.ts || 0) - (b.ts || 0));
    const regions = [];
    agenda.forEach((e) => {
      let r = regions.find((x) => x.nom === e.region);
      if (!r) regions.push(r = { nom: e.region, evts: [] });
      r.evts.push(e);
    });
    regions.sort((a, b) => b.evts.length - a.evts.length);
    regions.forEach((r) => { r.total = r.evts.length; r.evts = parEnjeu(r.evts, 8); });

    const mv = d.mouvements && { jours: d.mouvements.jours, hausse: d.mouvements.hausse || [], baisse: d.mouvements.baisse || [] };
    const graves = pays.filter((p) => ['rouge', 'marron', 'orange'].indexOf(p.niveau) >= 0).length;
    const kpis = alertes
      ? [[pays.length, M.total, NAVY], [compte[0].n, NIVEAU.rouge[lang], NIVEAU.rouge.col], [compte[1].n, NIVEAU.marron[lang], NIVEAU.marron.col], [compte[2].n, NIVEAU.orange[lang], 'C2620A'], [compte[3].n + compte[4].n, lang === 'en' ? 'Yellow / green' : 'Jaune / vert', NIVEAU.vert.col]]
      : [[faits.length, M.faits, NAVY], [faits.filter((f) => f.niveau === 'crit').length, M.crit, FAIT.crit.col], [faits.filter((f) => f.niveau === 'high').length, M.eleves, FAIT.high.col], [paysTouches.length, M.pays, '1B5FA8'], [graves, M.alerte, BRONZE]];

    return {
      lang, M, type: d.type || 'synthese', titre: net(d.titre), surtitre: net(d.surtitre), perimetre: net(d.perimetre), periode: net(d.periode),
      date: net(d.date), heure: net(d.heure), emetteur: net(d.emetteur), mention: net(d.mention),
      limites: (d.limites || []).map(net).filter(Boolean),
      kpis: kpis.map((k) => ({ n: k[0], nom: k[1], col: k[2] })),
      retenir, mouvements: mv, aVenir: parEnjeu(agenda.filter((e) => !agenda.length || (e.ts || 0) <= (agenda[0].ts || 0) + 14 * 86400000), 6), compte, niveauDe, zones, themes, top, fiches, regions, pays,
    };
  }

  // Grille de la carte : les cases présentes, avec leur niveau (ou rien).
  function cases(m) {
    const l = [];
    GRILLE.forEach((r, y) => r.forEach((cy, x) => { if (cy !== '..') l.push({ cy, x, y, niveau: m.niveauDe[cy] || null }); }));
    return l;
  }

  // ─── PDF (pdf-lib, A4) ──────────────────────────────────────────────────
  // o : { net(texte) → texte dessinable, logo: {png|jpg octets} , vignettes: Map(id → {octets, ratio}) }
  async function pdf(PDFLib, m, o) {
    o = o || {};
    const { PDFDocument, StandardFonts, rgb } = PDFLib;
    const doc = await PDFDocument.create();
    const R = await doc.embedFont(StandardFonts.Helvetica), B = await doc.embedFont(StandardFonts.HelveticaBold), I = await doc.embedFont(StandardFonts.HelveticaOblique);
    const W = 595.28, H = 841.89, MG = 34, LARG = W - 2 * MG;
    const M = m.M;
    const c = (h) => rgb(parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255);
    const sur = (s) => {
      let t = net(o.net ? o.net(s) : s);
      try { R.widthOfTextAtSize(t, 10); return t; } catch (_) {
        return Array.from(t).map((ch) => { try { R.widthOfTextAtSize(ch, 10); return ch; } catch (e) { return ch.normalize('NFD').replace(/[^\x20-\x7e]/g, ''); } }).join('');
      }
    };
    let page = null, y = 0;
    const rect = (x, yy, w, h, col, opts) => page.drawRectangle(Object.assign({ x, y: yy, width: w, height: h, color: col ? c(col) : undefined }, opts || {}));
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
    const bloc = (s, x, yy, size, f, w, col, max, pas) => { const l = lignes(s, size, f, w, max); l.forEach((t, i) => ecrire(t, x, yy - i * (pas || size * 1.3), size, f, col)); return l.length * (pas || size * 1.3); };
    const ajuste = (s, size, f, w) => lignes(s, size, f, w, 1)[0] || '';
    const puce = (x, yy, texte, fond, encre, w) => { const l = w || largeur(texte, 7, B) + 10; rect(x, yy - 3, l, 12, fond); ecrire(texte, x + (l - largeur(texte, 7, B)) / 2, yy, 7, B, encre); return l; };

    const nouvelle = (sansTete) => {
      page = doc.addPage([W, H]);
      if (!sansTete) {
        rect(MG, H - 30, LARG, 1.5, OR);
        ecrire(m.emetteur.toUpperCase(), MG, H - 23, 8, B, BRONZE);
        const t = m.titre + '  ·  ' + m.date;
        ecrire(t, W - MG - largeur(t, 8), H - 23, 8, R, GRIS);
        y = H - 56;
      }
    };
    const place = (h) => { if (y - h < 46) nouvelle(); };
    const titreSection = (t, garde) => {
      place(30 + (garde || 60));
      rect(MG, y - 3, 4, 16, OR);
      ecrire(t, MG + 11, y, 14, B, NAVY);
      page.drawLine({ start: { x: MG, y: y - 10 }, end: { x: W - MG, y: y - 10 }, thickness: 0.6, color: c(FILET) });
      y -= 28;
    };

    // — La une —
    nouvelle(true);
    rect(0, H - 6, W, 6, NAVY); rect(MG, H - 135, LARG, 2, OR);
    let xt = MG;
    if (o.logo) {
      try {
        const img = o.logo.png ? await doc.embedPng(o.logo.octets) : await doc.embedJpg(o.logo.octets);
        const h = 40, w = Math.min(110, h * (img.width / img.height));
        page.drawImage(img, { x: W - MG - w - 4, y: H - 66, width: w, height: h });
      } catch (_) { xt = MG; }
    }
    ecrire(m.emetteur.toUpperCase(), xt, H - 40, 9, B, BRONZE);
    ecrire(ajuste(m.titre, 26, B, LARG - 120), xt, H - 72, 26, B, NAVY);
    ecrire(ajuste(m.perimetre, 11, R, LARG), xt, H - 93, 11, R);
    ecrire([m.date + (m.heure ? ' · ' + m.heure : ''), m.periode].filter(Boolean).join('  ·  '), xt, H - 110, 9, R, GRIS);
    if (m.mention) { const t = m.mention.toUpperCase(); ecrire(t, W - MG - largeur(t, 7.5, B), H - 122, 7.5, B, '8B1A1A'); }
    y = H - 150;
    const kw = (LARG - 4 * 8) / 5;
    m.kpis.forEach((k, i) => {
      const x = MG + i * (kw + 8);
      rect(x, y - 46, kw, 46, FOND); rect(x, y - 3, kw, 3, k.col);
      ecrire(String(k.n), x + 9, y - 25, 20, B, k.col);
      ecrire(ajuste(k.nom, 7.5, R, kw - 14), x + 9, y - 39, 7.5, R, GRIS);
    });
    y -= 70;

    if (m.type !== 'alertes') {
      titreSection(M.retenir);
      if (!m.retenir.length) { ecrire(M.rien, MG, y, 10, I, GRIS); y -= 18; }
      for (const f of m.retenir) {
        const vig = o.vignettes && o.vignettes.get(f.id);
        const wt = LARG - 112 - (vig ? 66 : 0);
        const lt = lignes(f.titre, 10, B, wt, 2), lr = f.resume ? lignes(f.resume, 8.5, R, wt, 2) : [];
        const h = Math.max(lt.length * 12.5 + lr.length * 11 + 14, vig ? 48 : 0);
        place(h);
        const haut = y;
        rect(MG, haut - h + 8, 3, h - 6, (FAIT[f.niveau] || FAIT.ok).col);
        ecrire(ajuste(f.pays, 9.5, B, 94), MG + 10, haut - 1, 9.5, B, NAVY);
        ecrire(ajuste([f.ville, f.date].filter(Boolean).join(' · '), 7.5, R, 94), MG + 10, haut - 12, 7.5, R, GRIS);
        puce(MG + 10, haut - 25, (FAIT[f.niveau] || FAIT.ok)[m.lang].toUpperCase(), (FAIT[f.niveau] || FAIT.ok).col, 'FFFFFF');
        lt.forEach((t, i) => ecrire(t, MG + 112, haut - 1 - i * 12.5, 10, B));
        lr.forEach((t, i) => ecrire(t, MG + 112, haut - 2 - lt.length * 12.5 - i * 11, 8.5, R, '3F4A59'));
        if (vig) { try { const img = await doc.embedJpg(vig.octets); const hh = 40, ww = Math.min(58, hh * vig.ratio); page.drawImage(img, { x: W - MG - ww, y: haut - 32, width: ww, height: hh }); } catch (_) {} }
        y -= h + 5;
      }
      y -= 6;
    }

    // Niveaux qui changent (gauche) et à suivre (droite).
    {
      const g = (LARG - 14) / 2;
      const mv = m.mouvements;
      const liste = (l) => (l.length ? l.slice(0, 6) : []);
      const hMv = mv ? 44 + 12 * (Math.max(1, liste(mv.hausse).length) + Math.max(1, liste(mv.baisse).length)) + 8 : 60;
      const evts = m.aVenir.map((e) => ({ e, l: lignes(e.titre, 8.5, R, g - 68, 2) }));
      const hAv = 30 + (evts.length ? evts.reduce((n, x) => n + x.l.length * 10.5 + 7, 0) : 16);
      const h = Math.max(hMv, hAv);
      place(h + 6);
      const haut = y + 8;
      rect(MG, haut - h, g, h, FOND); rect(MG + g + 14, haut - h, g, h, FOND);
      ecrire(M.mouvements, MG + 10, haut - 17, 11, B, NAVY);
      let yy = haut - 34;
      if (mv) {
        ecrire(M.depuis(mv.jours), MG + 10 + largeur(M.mouvements, 11, B) + 6, haut - 17, 7.5, R, GRIS);
        [[M.hausse, mv.hausse, 'B91C1C'], [M.baisse, mv.baisse, '15803D']].forEach(([nom, l, col]) => {
          ecrire(nom.toUpperCase(), MG + 10, yy, 7.5, B, col); yy -= 13;
          if (!l.length) { ecrire(M.aucun, MG + 10, yy, 8.5, R, GRIS); yy -= 12; }
          liste(l).forEach((p) => {
            ecrire(ajuste(p.nom, 8.5, R, g - 110), MG + 10, yy, 8.5);
            const x = MG + g - 92;
            puce(x, yy, NIVEAU[p.de][m.lang], NIVEAU[p.de].col, NIVEAU[p.de].txt, 36);
            ecrire('>', x + 40, yy, 8, B, GRIS);
            puce(x + 49, yy, NIVEAU[p.a][m.lang], NIVEAU[p.a].col, NIVEAU[p.a].txt, 36);
            yy -= 12;
          });
          if (l.length > 6) { ecrire('+ ' + (l.length - 6), MG + 10, yy, 8, R, GRIS); yy -= 12; }
          yy -= 4;
        });
      } else ecrire(M.aucun, MG + 10, yy, 8.5, R, GRIS);
      const xd = MG + g + 24;
      ecrire(M.suivre, xd, haut - 17, 11, B, NAVY);
      let ya = haut - 34;
      if (!evts.length) ecrire(ajuste(M.rienAg, 8, I, g - 20), xd, ya, 8, I, GRIS);
      evts.forEach(({ e, l }) => {
        ecrire(e.jour, xd, ya, 8, B, BRONZE);
        ecrire(ajuste(e.pays, 7, R, 46), xd, ya - 9.5, 7, R, GRIS);
        l.forEach((t, i) => ecrire(t, xd + 50, ya - i * 10.5, 8.5));
        ya -= l.length * 10.5 + 7;
      });
      y = haut - h - 26;
    }

    // — Tableau de bord — (les Alertes pays montrent la carte dès la une)
    if (m.type === 'alertes') place(360); else nouvelle();
    titreSection(M.tableau);
    {
      const pas = 34, cote = 31;
      const x0 = MG, y0 = y;
      ecrire(M.carte, x0, y0 + 2, 10, B, NAVY);
      cases(m).forEach((k) => {
        const n = k.niveau && NIVEAU[k.niveau];
        const x = x0 + k.x * pas, yy = y0 - 14 - (k.y + 1) * pas;
        rect(x, yy, cote, cote, n ? n.col : 'E5E7EB');
        ecrire(k.cy, x + (cote - largeur(k.cy, 8.5, B)) / 2, yy + 12, 8.5, B, n ? n.txt : '9CA3AF');
      });
      const xl = x0 + 9 * pas + 24;
      let yl = y0 - 30;
      m.compte.forEach((k) => {
        rect(xl, yl - 8, 30, 24, k.col);
        ecrire(String(k.n), xl + (30 - largeur(String(k.n), 12, B)) / 2, yl, 12, B, k.txt);
        ecrire(k.nom, xl + 38, yl, 10, R);
        yl -= 30;
      });
      bloc(M.legende, xl, yl - 2, 7.5, I, W - MG - xl, GRIS, 3);
      y = y0 - 14 - 8 * pas - 30;
    }
    const barres = (titre, lst, x, w, yy, lab) => {
      ecrire(titre, x, yy, 10, B, NAVY);
      const max = Math.max.apply(null, lst.map((l) => l.n).concat(1));
      let cy = yy - 17;
      lst.forEach((l) => {
        ecrire(ajuste(l.nom, 8, R, lab - 6), x, cy, 8);
        const lw = Math.max(2, (w - lab - 24) * l.n / max);
        rect(x + lab, cy - 2, lw, 9, l.col || '1B5FA8');
        ecrire(String(l.n), x + lab + lw + 4, cy, 8, B);
        cy -= 15;
      });
      if (!lst.length) ecrire(M.aucun, x, cy, 8, R, GRIS);
      return yy - 17 - Math.max(1, lst.length) * 15;
    };
    if (m.type !== 'alertes') {
      const g = (LARG - 24) / 2;
      const haut = y;
      const b1 = barres(M.top, m.top.map((t) => ({ nom: t.nom, n: t.n, col: t.col })), MG, g, haut, 92);
      let b2 = barres(M.themes, m.themes.map((t) => ({ nom: t.nom, n: t.n, col: t.col })), MG + g + 24, g, haut, 92);
      b2 = barres(M.zones, m.zones.map((z) => ({ nom: z.nom, n: z.n })), MG + g + 24, g, b2 - 14, 118);
      y = Math.min(b1, b2) - 20;
    } else {
      titreSection(M.classement, 40);
      const col = 3, lw = (LARG - (col - 1) * 14) / col, parCol = Math.ceil(m.pays.length / col);
      place(parCol * 13 + 6);
      const haut = y;
      m.pays.forEach((p, i) => {
        const x = MG + Math.floor(i / parCol) * (lw + 14), yy = haut - (i % parCol) * 13;
        rect(x, yy - 2, 8, 9, NIVEAU[p.niveau].col);
        ecrire(ajuste(p.nom, 8.5, R, lw - 44), x + 13, yy, 8.5);
        const s = p.score == null ? '' : String(p.score).replace('.', m.lang === 'fr' ? ',' : '.');
        ecrire(s, x + lw - largeur(s, 8, B), yy, 8, B, GRIS);
      });
      y = haut - parCol * 13 - 22;
    }

    // — Fiches pays, sur deux colonnes —
    if (m.fiches.length) {
      nouvelle();
      titreSection(M.fiches);
      const g = (LARG - 18) / 2;
      let col = 0, haut = y, yc = y;
      const suivante = () => {
        if (col === 0) { col = 1; yc = haut; } else { nouvelle(); col = 0; haut = y; yc = y; }
      };
      const elements = (f) => {
        const e = [];
        const n = NIVEAU[f.niveau] || NIVEAU.vert;
        e.push({ h: 24, tete: true, d: (x, yy) => { rect(x, yy - 8, g, 20, n.col); ecrire(ajuste(f.nom, 11.5, B, g - 80), x + 8, yy - 2, 11.5, B, n.txt); const t = n[m.lang].toUpperCase() + (f.score == null ? '' : '  ' + String(f.score).replace('.', m.lang === 'fr' ? ',' : '.')); ecrire(t, x + g - 8 - largeur(t, 8, B), yy - 1, 8, B, n.txt); } });
        const la = lignes(f.accroche, 8.5, B, g - 4, 3);
        e.push({ h: la.length * 11 + 5, d: (x, yy) => la.forEach((t, i) => ecrire(t, x + 2, yy - i * 11, 8.5, B, NAVY)) });
        f.lieux.forEach((l) => {
          if (l.nom) e.push({ h: 12, colle: true, d: (x, yy) => ecrire(ajuste(l.nom, 8, B, g), x + 2, yy, 8, B, '1B5FA8') });
          l.faits.forEach((a) => {
            const lt = lignes(a.titre, 8.5, R, g - 14, 3);
            const meta = [a.date, (FAIT[a.niveau] || FAIT.ok)[m.lang], a.media].filter(Boolean).join(' · ');
            e.push({ h: lt.length * 10.5 + 13, d: (x, yy) => { rect(x + 2, yy - 1, 5, 7, (FAIT[a.niveau] || FAIT.ok).col); lt.forEach((t, i) => ecrire(t, x + 12, yy - i * 10.5, 8.5)); ecrire(ajuste(meta, 7, R, g - 14), x + 12, yy - lt.length * 10.5, 7, R, GRIS); } });
          });
        });
        if (f.reste > 0) e.push({ h: 12, d: (x, yy) => ecrire(M.autres(f.reste), x + 12, yy, 7.5, I, GRIS) });
        if (f.aFaire.length) {
          const l = f.aFaire.map((t) => lignes(t, 8, R, g - 18, 4));
          const h = 16 + l.reduce((s, x) => s + x.length * 10, 0) + 4;
          e.push({ h: h + 6, d: (x, yy) => { rect(x, yy - h + 8, g, h, FOND); ecrire(M.quefaire.toUpperCase(), x + 8, yy - 2, 7, B, BRONZE); let k = yy - 13; l.forEach((tl) => { tl.forEach((t) => { ecrire(t, x + 8, k, 8, R, '374151'); k -= 10; }); }); } });
        }
        return e;
      };
      m.fiches.forEach((f) => {
        const e = elements(f);
        const total = e.reduce((s, x) => s + x.h, 0);
        // Une fiche tient dans une colonne : on ne la coupe pas.
        if (yc - (total <= 700 ? total : 110) < 40) suivante();
        e.forEach((el, i) => {
          const besoin = el.h + (el.colle && e[i + 1] ? e[i + 1].h : 0);
          if (yc - besoin < 40) {
            suivante();
            if (!el.tete) { const suite = f.nom + (m.lang === 'en' ? ' (cont.)' : ' (suite)'); ecrire(suite, MG + col * (g + 18) + 2, yc, 8.5, B, NAVY); yc -= 14; }
          }
          el.d(MG + col * (g + 18), yc);
          yc -= el.h;
        });
        yc -= 12;
      });
      y = col === 0 ? yc : Math.min(yc, 46);
    }

    // — Agenda par région —
    nouvelle();
    titreSection(M.agenda);
    if (!m.regions.length) { ecrire(M.rienAg, MG, y, 10, I, GRIS); y -= 20; }
    m.regions.forEach((r) => {
      place(44);
      rect(MG, y - 4, LARG, 17, FOND);
      ecrire(r.nom, MG + 8, y, 10.5, B, NAVY);
      y -= 22;
      r.evts.forEach((e) => {
        const l = lignes(e.titre, 9, R, LARG - 190, 2);
        place(l.length * 11.5 + 6);
        ecrire(e.jour, MG + 8, y, 9, B, BRONZE);
        ecrire(ajuste(e.pays, 8.5, B, 88), MG + 66, y, 8.5, B, NAVY);
        l.forEach((t, i) => ecrire(t, MG + 160, y - i * 11.5, 9));
        if (e.statut) ecrire(e.statut.toUpperCase(), W - MG - largeur(e.statut.toUpperCase(), 6.5, B), y, 6.5, B, e.urgent ? 'B91C1C' : GRIS);
        y -= l.length * 11.5 + 5;
        page.drawLine({ start: { x: MG + 8, y: y + 8 }, end: { x: W - MG, y: y + 8 }, thickness: 0.3, color: c(FILET) });
      });
      if (r.total > r.evts.length) { ecrire(M.autresAg(r.total - r.evts.length), MG + 8, y - 2, 8, I, GRIS); y -= 14; }
      y -= 8;
    });

    // — Méthode —
    const lm = [].concat(...[M.note].concat(m.limites).map((t) => lignes(t, 8, R, LARG - 20)));
    place(lm.length * 11 + 40);
    rect(MG, y - lm.length * 11 - 20, LARG, lm.length * 11 + 30, FOND);
    ecrire(M.methode.toUpperCase(), MG + 10, y - 3, 7.5, B, BRONZE);
    lm.forEach((t, i) => ecrire(t, MG + 10, y - 16 - i * 11, 8, R, '374151'));

    const pages = doc.getPages();
    pages.forEach((p, i) => {
      page = p;
      page.drawLine({ start: { x: MG, y: 30 }, end: { x: W - MG, y: 30 }, thickness: 0.6, color: c(FILET) });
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
    const M = m.M;
    const L = 10200; // largeur utile en twips (A4, marges 0,6 po)
    const T = (t, x) => new D.TextRun(Object.assign({ text: String(t == null ? '' : t), font: 'Arial' }, x || {}));
    const P = (e, x) => new D.Paragraph(Object.assign({ children: Array.isArray(e) ? e : [e], spacing: { after: 40 } }, x || {}));
    const AUCUN = { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' };
    const BLANC = { style: D.BorderStyle.SINGLE, size: 12, color: 'FFFFFF' };
    const sans = { top: AUCUN, bottom: AUCUN, left: AUCUN, right: AUCUN, insideHorizontal: AUCUN, insideVertical: AUCUN };
    const fond = (col) => (col ? { type: D.ShadingType.CLEAR, fill: col, color: 'auto' } : undefined);
    const cell = (enfants, w, col, x) => new D.TableCell(Object.assign({ children: Array.isArray(enfants) ? enfants : [enfants], width: { size: w, type: D.WidthType.DXA }, shading: fond(col), margins: { top: 50, bottom: 50, left: 90, right: 90 }, borders: { top: AUCUN, bottom: AUCUN, left: AUCUN, right: AUCUN } }, x || {}));
    const table = (largeurs, rangs, x) => new D.Table(Object.assign({ columnWidths: largeurs, width: { size: largeurs.reduce((a, b) => a + b, 0), type: D.WidthType.DXA }, layout: D.TableLayoutType.FIXED, borders: sans, rows: rangs.map((r) => new D.TableRow({ cantSplit: true, children: r })) }, x || {}));
    const espace = () => P(T(''), { spacing: { after: 60 } });
    const H = (t, saut) => new D.Paragraph({ keepNext: true, pageBreakBefore: !!saut, spacing: { before: 200, after: 120 }, border: { bottom: { style: D.BorderStyle.SINGLE, size: 6, color: FILET, space: 4 }, left: { style: D.BorderStyle.SINGLE, size: 24, color: OR, space: 8 } }, children: [T(t, { bold: true, size: 28, color: NAVY })] });
    const corps = [];

    const couv = [P(T(m.emetteur.toUpperCase(), { bold: true, size: 17, color: BRONZE })), P(T(m.titre, { bold: true, size: 48, color: NAVY })),
      P(T(m.perimetre, { size: 22 })), P(T([m.date + (m.heure ? ' · ' + m.heure : ''), m.periode].filter(Boolean).join('  ·  '), { size: 17, color: GRIS }))];
    if (m.mention) couv.push(P(T(m.mention.toUpperCase(), { bold: true, size: 15, color: '8B1A1A' })));
    if (o.logo && D.ImageRun) {
      try { const w = Math.round(Math.min(48 * o.logo.ratio, 130)); couv.unshift(P(new D.ImageRun({ data: o.logo.data, transformation: { width: w, height: Math.round(w / o.logo.ratio) } }))); } catch (_) {}
    }
    corps.push(table([L], [[cell(couv, L, null, { margins: { top: 40, bottom: 160, left: 0, right: 0 }, borders: { left: AUCUN, right: AUCUN, top: { style: D.BorderStyle.SINGLE, size: 36, color: NAVY }, bottom: { style: D.BorderStyle.SINGLE, size: 18, color: OR } } })]]));
    corps.push(espace());
    const kw = Math.floor(L / 5);
    corps.push(table([kw, kw, kw, kw, kw], [m.kpis.map((k) => cell([P(T(k.n, { bold: true, size: 40, color: k.col }), { spacing: { after: 0 } }), P(T(k.nom, { size: 15, color: GRIS }))], kw, FOND, { borders: { top: { style: D.BorderStyle.SINGLE, size: 24, color: k.col }, left: BLANC, right: BLANC, bottom: AUCUN } }))]));

    if (m.type !== 'alertes') {
      corps.push(H(M.retenir));
      if (!m.retenir.length) corps.push(P(T(M.rien, { italics: true, color: GRIS })));
      m.retenir.forEach((f) => {
        const n = FAIT[f.niveau] || FAIT.ok;
        corps.push(table([2200, L - 2200], [[
          cell([P(T(f.pays, { bold: true, size: 19, color: NAVY }), { spacing: { after: 0 } }), P(T([f.ville, f.date].filter(Boolean).join(' · '), { size: 14, color: GRIS }), { spacing: { after: 30 } }), P(T(' ' + n[m.lang].toUpperCase() + ' ', { bold: true, size: 13, color: 'FFFFFF', shading: fond(n.col) }))], 2200, null, { borders: { top: AUCUN, right: AUCUN, bottom: AUCUN, left: { style: D.BorderStyle.SINGLE, size: 24, color: n.col } } }),
          cell([P(T(f.titre, { bold: true, size: 20 }))].concat(f.resume ? [P(T(couper(f.resume, 240), { size: 17, color: '3F4A59' }))] : []), L - 2200),
        ]]));
        corps.push(espace());
      });
    }

    const mv = m.mouvements;
    const colMv = [P(T(M.mouvements, { bold: true, size: 22, color: NAVY }), { spacing: { after: 80 } })];
    if (mv) {
      [[M.hausse, mv.hausse, 'B91C1C'], [M.baisse, mv.baisse, '15803D']].forEach(([nom, l, col]) => {
        colMv.push(P(T((nom + ' · ' + M.depuis(mv.jours)).toUpperCase(), { bold: true, size: 14, color: col })));
        if (!l.length) colMv.push(P(T(M.aucun, { size: 16, color: GRIS })));
        l.slice(0, 6).forEach((p) => colMv.push(P([T(p.nom + '  ', { size: 17 }), T(' ' + NIVEAU[p.de][m.lang] + ' ', { size: 14, color: NIVEAU[p.de].txt, shading: fond(NIVEAU[p.de].col) }), T(' → ', { size: 16, color: GRIS }), T(' ' + NIVEAU[p.a][m.lang] + ' ', { size: 14, color: NIVEAU[p.a].txt, shading: fond(NIVEAU[p.a].col) })])));
        if (l.length > 6) colMv.push(P(T('+ ' + (l.length - 6), { size: 15, color: GRIS })));
      });
    } else colMv.push(P(T(M.aucun, { size: 16, color: GRIS })));
    const colAv = [P(T(M.suivre, { bold: true, size: 22, color: NAVY }), { spacing: { after: 80 } })];
    if (!m.aVenir.length) colAv.push(P(T(M.rienAg, { italics: true, size: 16, color: GRIS })));
    m.aVenir.forEach((e) => colAv.push(P([T(e.jour + '  ', { bold: true, size: 16, color: BRONZE }), T(e.pays + (e.pays ? '  ' : ''), { bold: true, size: 16, color: NAVY }), T(couper(e.titre, 120), { size: 17 })], { spacing: { after: 90 } })));
    corps.push(espace(), table([L / 2, L / 2], [[cell(colMv, L / 2, FOND, { margins: { top: 120, bottom: 120, left: 160, right: 160 } }), cell(colAv, L / 2, FOND, { margins: { top: 120, bottom: 120, left: 160, right: 160 } })]]));

    corps.push(H(M.tableau, true), P(T(M.carte, { bold: true, size: 20, color: NAVY })));
    const cw = 560;
    const grille = GRILLE.map((r) => r.map((cy) => {
      if (cy === '..') return cell(P(T('')), cw);
      const k = m.niveauDe[cy], n = k && NIVEAU[k];
      return cell(P(T(cy, { bold: true, size: 17, color: n ? n.txt : '9CA3AF' }), { alignment: D.AlignmentType.CENTER, spacing: { before: 60, after: 60 } }), cw, n ? n.col : 'E5E7EB', { borders: { top: BLANC, bottom: BLANC, left: BLANC, right: BLANC } });
    }));
    corps.push(table(Array(9).fill(cw), grille));
    corps.push(P([].concat(...m.compte.map((k) => [T(' ' + k.n + ' ', { bold: true, size: 17, color: k.txt, shading: fond(k.col) }), T(' ' + k.nom + '    ', { size: 17 })])), { spacing: { before: 100, after: 40 } }), P(T(M.legende, { italics: true, size: 14, color: GRIS })));

    const barres = (titre, lst) => {
      corps.push(P(T(titre, { bold: true, size: 20, color: NAVY }), { keepNext: true, spacing: { before: 220, after: 80 } }));
      const max = Math.max.apply(null, lst.map((l) => l.n).concat(1));
      if (!lst.length) { corps.push(P(T(M.aucun, { color: GRIS }))); return; }
      corps.push(table([2900, L - 2900], lst.map((l) => [cell(P(T(l.nom, { size: 16 }), { spacing: { after: 0 } }), 2900), cell(P([T('█'.repeat(Math.max(1, Math.round(40 * l.n / max))), { size: 14, color: l.col || '1B5FA8' }), T('  ' + l.n, { bold: true, size: 16 })], { spacing: { after: 0 } }), L - 2900)])));
    };
    if (m.type !== 'alertes') {
      barres(M.top, m.top); barres(M.themes, m.themes); barres(M.zones, m.zones);
    } else {
      corps.push(H(M.classement));
      const col = 3, parCol = Math.ceil(m.pays.length / col), w3 = Math.floor(L / 3);
      corps.push(table([w3, w3, w3], Array.from({ length: parCol }, (_, i) => [0, 1, 2].map((j) => {
        const p = m.pays[j * parCol + i];
        if (!p) return cell(P(T('')), w3);
        return cell(P([T('■ ', { color: NIVEAU[p.niveau].col, size: 18 }), T(p.nom, { size: 16 }), T(p.score == null ? '' : '  ' + String(p.score).replace('.', m.lang === 'fr' ? ',' : '.'), { bold: true, size: 15, color: GRIS })], { spacing: { after: 0 } }), w3);
      }))));
    }

    if (m.fiches.length) {
      corps.push(H(M.fiches, true));
      m.fiches.forEach((f) => {
        const n = NIVEAU[f.niveau] || NIVEAU.vert;
        corps.push(table([L - 2400, 2400], [[cell(P(T(f.nom, { bold: true, size: 24, color: n.txt }), { keepNext: true, spacing: { after: 0 } }), L - 2400, n.col), cell(P(T(n[m.lang].toUpperCase() + (f.score == null ? '' : '  ' + String(f.score).replace('.', m.lang === 'fr' ? ',' : '.')), { bold: true, size: 16, color: n.txt }), { alignment: D.AlignmentType.RIGHT, spacing: { after: 0 } }), 2400, n.col)]]));
        corps.push(P(T(f.accroche, { bold: true, size: 18, color: NAVY }), { keepNext: true, spacing: { before: 80, after: 60 } }));
        f.lieux.forEach((l) => {
          if (l.nom) corps.push(P(T(l.nom, { bold: true, size: 17, color: '1B5FA8' }), { keepNext: true, spacing: { after: 20 } }));
          l.faits.forEach((a) => corps.push(P([T('■ ', { color: (FAIT[a.niveau] || FAIT.ok).col, size: 16 }), T(a.titre, { size: 17 }), T('  ' + [a.date, (FAIT[a.niveau] || FAIT.ok)[m.lang], a.media].filter(Boolean).join(' · '), { size: 14, color: GRIS })], { indent: { left: 160 }, spacing: { after: 40 } })));
        });
        if (f.reste > 0) corps.push(P(T(M.autres(f.reste), { italics: true, size: 15, color: GRIS }), { indent: { left: 160 } }));
        if (f.aFaire.length) corps.push(table([L], [[cell([P(T(M.quefaire.toUpperCase(), { bold: true, size: 14, color: BRONZE }))].concat(f.aFaire.map((t) => P(T(t, { size: 16, color: '374151' })))), L, FOND)]]));
        corps.push(espace());
      });
    }

    corps.push(H(M.agenda, true));
    if (!m.regions.length) corps.push(P(T(M.rienAg, { italics: true, color: GRIS })));
    m.regions.forEach((r) => {
      corps.push(P(T(r.nom, { bold: true, size: 21, color: NAVY }), { keepNext: true, shading: fond(FOND), spacing: { before: 120, after: 60 } }));
      corps.push(table([1100, 1700, L - 2800], r.evts.map((e) => [cell(P(T(e.jour, { bold: true, size: 16, color: BRONZE })), 1100), cell(P(T(e.pays, { bold: true, size: 16, color: NAVY })), 1700), cell(P([T(e.titre, { size: 17 }), T(e.statut ? '  ' + e.statut.toUpperCase() : '', { bold: true, size: 12, color: e.urgent ? 'B91C1C' : GRIS })]), L - 2800)])));
      if (r.total > r.evts.length) corps.push(P(T(M.autresAg(r.total - r.evts.length), { italics: true, size: 15, color: GRIS })));
    });
    corps.push(espace(), table([L], [[cell([P(T(M.methode.toUpperCase(), { bold: true, size: 14, color: BRONZE }))].concat([M.note].concat(m.limites).map((t) => P(T(t, { size: 16, color: '374151' })))), L, FOND)]]));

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
    const M = m.M;
    const e = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const nv = (k, t) => '<span class="nv" style="background:#' + NIVEAU[k].col + ';color:#' + NIVEAU[k].txt + '">' + e(t || NIVEAU[k][m.lang]) + '</span>';
    const barres = (titre, l) => {
      const max = Math.max.apply(null, l.map((x) => x.n).concat(1));
      return '<div><h3>' + e(titre) + '</h3>' + (l.length ? l.map((x) => '<div class="barre"><span>' + e(x.nom) + '</span><i style="width:' + (100 * x.n / max).toFixed(1) + '%;background:#' + (x.col || '1B5FA8') + '"></i><b>' + x.n + '</b></div>').join('') : '<p class="vide">' + e(M.aucun) + '</p>') + '</div>';
    };
    let h = '<header>' + (o.logo || '') + '<p class="sur">' + e(m.emetteur) + '</p><h1>' + e(m.titre) + '</h1><p>' + e(m.perimetre) + '</p><p class="d">' + e([m.date + (m.heure ? ' · ' + m.heure : ''), m.periode].filter(Boolean).join('  ·  ')) + '</p>' + (m.mention ? '<p class="mention">' + e(m.mention) + '</p>' : '') + '</header>'
      + '<div class="kpis">' + m.kpis.map((k) => '<div style="border-top-color:#' + k.col + '"><b style="color:#' + k.col + '">' + e(k.n) + '</b><span>' + e(k.nom) + '</span></div>').join('') + '</div>';
    if (m.type !== 'alertes') {
      h += '<h2>' + e(M.retenir) + '</h2>' + (m.retenir.length ? m.retenir.map((f) => { const n = FAIT[f.niveau] || FAIT.ok; return '<article style="border-left-color:#' + n.col + '"><div class="qui"><b>' + e(f.pays) + '</b><small>' + e([f.ville, f.date].filter(Boolean).join(' · ')) + '</small><span class="nv" style="background:#' + n.col + ';color:#fff">' + e(n[m.lang]) + '</span></div><div><strong>' + e(f.titre) + '</strong>' + (f.resume ? '<p>' + e(couper(f.resume, 240)) + '</p>' : '') + '</div></article>'; }).join('') : '<p class="vide">' + e(M.rien) + '</p>');
    }
    const mv = m.mouvements;
    h += '<div class="deux"><div class="bloc"><h3>' + e(M.mouvements) + (mv ? ' <small>' + e(M.depuis(mv.jours)) + '</small>' : '') + '</h3>'
      + (mv ? [[M.hausse, mv.hausse], [M.baisse, mv.baisse]].map(([nom, l]) => '<h4>' + e(nom) + '</h4>' + (l.length ? l.slice(0, 6).map((p) => '<p class="mv"><span>' + e(p.nom) + '</span>' + nv(p.de) + ' → ' + nv(p.a) + '</p>').join('') + (l.length > 6 ? '<p class="vide">+ ' + (l.length - 6) + '</p>' : '') : '<p class="vide">' + e(M.aucun) + '</p>')).join('') : '<p class="vide">' + e(M.aucun) + '</p>')
      + '</div><div class="bloc"><h3>' + e(M.suivre) + '</h3>' + (m.aVenir.length ? m.aVenir.map((x) => '<p class="av"><b>' + e(x.jour) + '<small>' + e(x.pays) + '</small></b><span>' + e(x.titre) + '</span></p>').join('') : '<p class="vide">' + e(M.rienAg) + '</p>') + '</div></div>';
    h += '<h2>' + e(M.tableau) + '</h2><h3>' + e(M.carte) + '</h3><div class="carte"><div class="grille">' + GRILLE.map((r) => r.map((cy) => { if (cy === '..') return '<i></i>'; const k = m.niveauDe[cy]; return '<i style="background:#' + (k ? NIVEAU[k].col : 'E5E7EB') + ';color:#' + (k ? NIVEAU[k].txt : '9CA3AF') + '">' + cy + '</i>'; }).join('')).join('') + '</div><div class="leg">' + m.compte.map((k) => '<p><span class="nv" style="background:#' + k.col + ';color:#' + k.txt + '">' + k.n + '</span> ' + e(k.nom) + '</p>').join('') + '<p class="vide">' + e(M.legende) + '</p></div></div>';
    if (m.type !== 'alertes') h += '<div class="deux">' + barres(M.top, m.top) + '<div>' + barres(M.themes, m.themes) + barres(M.zones, m.zones) + '</div></div>';
    else h += '<h2>' + e(M.classement) + '</h2><div class="rang">' + m.pays.map((p) => '<p><i style="background:#' + NIVEAU[p.niveau].col + '"></i>' + e(p.nom) + '<b>' + e(p.score == null ? '' : String(p.score).replace('.', m.lang === 'fr' ? ',' : '.')) + '</b></p>').join('') + '</div>';
    if (m.fiches.length) {
      h += '<h2>' + e(M.fiches) + '</h2><div class="fiches">' + m.fiches.map((f) => {
        const n = NIVEAU[f.niveau] || NIVEAU.vert;
        return '<section><h3 style="background:#' + n.col + ';color:#' + n.txt + '">' + e(f.nom) + '<small>' + e(n[m.lang] + (f.score == null ? '' : ' ' + String(f.score).replace('.', m.lang === 'fr' ? ',' : '.'))) + '</small></h3><p class="accroche">' + e(f.accroche) + '</p>'
          + f.lieux.map((l) => (l.nom ? '<h4>' + e(l.nom) + '</h4>' : '') + l.faits.map((a) => '<p class="fait"><i style="background:#' + (FAIT[a.niveau] || FAIT.ok).col + '"></i>' + e(a.titre) + '<small>' + e([a.date, (FAIT[a.niveau] || FAIT.ok)[m.lang], a.media].filter(Boolean).join(' · ')) + '</small></p>').join('')).join('')
          + (f.reste > 0 ? '<p class="vide">' + e(M.autres(f.reste)) + '</p>' : '')
          + (f.aFaire.length ? '<div class="faire"><h4>' + e(M.quefaire) + '</h4>' + f.aFaire.map((t) => '<p>' + e(t) + '</p>').join('') + '</div>' : '') + '</section>';
      }).join('') + '</div>';
    }
    h += '<h2>' + e(M.agenda) + '</h2>' + (m.regions.length ? m.regions.map((r) => '<h3 class="region">' + e(r.nom) + '</h3>' + r.evts.map((x) => '<p class="ev"><b>' + e(x.jour) + '</b><em>' + e(x.pays) + '</em><span>' + e(x.titre) + (x.statut ? ' <small' + (x.urgent ? ' class="urg"' : '') + '>' + e(x.statut) + '</small>' : '') + '</span></p>').join('') + (r.total > r.evts.length ? '<p class="vide">' + e(M.autresAg(r.total - r.evts.length)) + '</p>' : '')).join('') : '<p class="vide">' + e(M.rienAg) + '</p>')
      + '<div class="faire"><h4>' + e(M.methode) + '</h4>' + [M.note].concat(m.limites).map((t) => '<p>' + e(t) + '</p>').join('') + '</div>';
    const css = '@page{size:A4;margin:10mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}html,body{margin:0;background:#E7EBEF;font-family:Arial,"Liberation Sans",Helvetica,sans-serif;color:#0B1621}'
      + '.feuille{max-width:820px;margin:16px auto;background:#fff;padding:28px;box-shadow:0 2px 14px rgba(0,0,0,.12)}@media(max-width:640px){.feuille{margin:0;padding:14px}}@media print{html,body{background:#fff}.feuille{box-shadow:none;max-width:none;margin:0;padding:0}.nepasimprimer{display:none}}'
      + 'header{border-top:5px solid #0D1B2A;border-bottom:2px solid #E6BA6E;padding:14px 0}header p{margin:4px 0;font-size:13px}header h1{color:#0D1B2A;font-size:28px;margin:6px 0}.sur{color:#9D732E;font-weight:700;text-transform:uppercase;font-size:11px!important}.d{font-size:11px!important}.mention{color:#8B1A1A;font-weight:700;text-transform:uppercase;font-size:10px!important}'
      + '.kpis{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:12px 0}.kpis div{background:#F4F6F9;border-top:3px solid;padding:8px 10px}.kpis b{display:block;font-size:24px}.kpis span{font-size:10.5px;color:#6B7280}@media(max-width:640px){.kpis{grid-template-columns:repeat(3,1fr)}}'
      + 'h2{color:#0D1B2A;font-size:18px;border-left:4px solid #E6BA6E;border-bottom:1px solid #D9DFE7;padding:2px 0 8px 10px;margin:26px 0 12px;break-after:avoid}h3{color:#0D1B2A;font-size:13.5px;margin:14px 0 8px}h3 small{color:#6B7280;font-weight:400}h4{font-size:11px;text-transform:uppercase;color:#1B5FA8;margin:8px 0 4px}'
      + 'article{display:grid;grid-template-columns:130px 1fr;gap:12px;border-left:4px solid;padding:2px 0 2px 10px;margin:0 0 10px;break-inside:avoid}article p{margin:3px 0;font-size:12.5px;color:#3F4A59}article strong{font-size:14px}.qui b{display:block;font-size:13px}.qui small{display:block;color:#6B7280;font-size:10.5px;margin:2px 0 4px}@media(max-width:520px){article{grid-template-columns:1fr;gap:2px}}'
      + '.nv{display:inline-block;font-size:10px;font-weight:700;padding:2px 6px;text-transform:uppercase}.deux{display:grid;grid-template-columns:1fr 1fr;gap:14px}@media(max-width:640px){.deux{grid-template-columns:1fr}}.bloc{background:#F4F6F9;padding:4px 14px 10px;break-inside:avoid}.nuit{}.mv{display:flex;gap:6px;align-items:center;font-size:12px;margin:4px 0}.mv span:first-child{flex:1}'
      + '.av{display:grid;grid-template-columns:62px 1fr;gap:8px;font-size:12px;margin:8px 0}.av b{color:#9D732E;font-size:11px}.av small{display:block;color:#6B7280;font-weight:400}.vide{color:#6B7280;font-size:11px;font-style:italic;margin:4px 0}'
      + '.carte{display:flex;gap:20px;flex-wrap:wrap}.grille{display:grid;grid-template-columns:repeat(9,34px);gap:3px}.grille i{display:flex;align-items:center;justify-content:center;height:34px;font-size:10.5px;font-weight:700;font-style:normal}@media(max-width:420px){.grille{grid-template-columns:repeat(9,1fr);width:100%}}.leg p{margin:6px 0;font-size:12px}.leg .nv{min-width:30px;text-align:center;font-size:13px}'
      + '.barre{display:grid;grid-template-columns:120px 1fr 30px;align-items:center;gap:6px;font-size:11.5px;margin:4px 0}.barre i{display:block;height:10px}.barre b{grid-column:3}.barre{position:relative}'
      + '.rang{columns:3;column-gap:16px}@media(max-width:640px){.rang{columns:2}}.rang p{display:flex;gap:6px;align-items:center;font-size:12px;margin:0 0 4px;break-inside:avoid}.rang i{width:9px;height:9px}.rang b{margin-left:auto;color:#6B7280;font-size:11px}'
      + '.fiches{columns:2;column-gap:18px}@media(max-width:640px){.fiches{columns:1}}section{margin:0 0 16px;break-inside:avoid}section h3{margin:0;padding:7px 10px;display:flex;justify-content:space-between;align-items:center}section h3 small{color:inherit;font-size:10px;font-weight:700;text-transform:uppercase}.accroche{font-weight:700;font-size:12px;color:#0D1B2A;margin:7px 0}'
      + '.fait{position:relative;padding-left:13px;font-size:12px;margin:0 0 6px}.fait i{position:absolute;left:0;top:3px;width:6px;height:8px}.fait small{display:block;color:#6B7280;font-size:10px}.faire{background:#F4F6F9;padding:6px 12px;margin-top:8px}.faire h4{color:#9D732E}.faire p{font-size:11.5px;color:#374151;margin:4px 0}'
      + '.region{background:#F4F6F9;padding:5px 10px}.ev{display:grid;grid-template-columns:62px 110px 1fr;gap:8px;font-size:12px;margin:0;padding:5px 10px;border-bottom:1px solid #D9DFE7;break-inside:avoid}.ev b{color:#9D732E}.ev em{font-style:normal;font-weight:700;color:#0D1B2A}.ev small{color:#6B7280;font-size:9.5px;font-weight:700;text-transform:uppercase}.ev small.urg{color:#B91C1C}@media(max-width:520px){.ev{grid-template-columns:56px 1fr}.ev span{grid-column:2}}';
    return '<!DOCTYPE html><html lang="' + m.lang + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + e(m.titre + ' — ' + m.date) + '</title><style>' + css + '</style></head><body>' + (o.barre || '') + '<div class="feuille">' + h + '</div></body></html>';
  }

  const api = { ORDRE, NIVEAU, GRILLE, MOTS, construire, pdf, word, html, couper };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.SentiqBriefing = api;
})(typeof window !== 'undefined' ? window : globalThis);

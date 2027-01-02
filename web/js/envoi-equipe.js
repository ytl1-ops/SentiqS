/* « Envoyer à mon équipe » (YORO, 25/12/2026) : les mêmes choix que les autres
   partages (message, liens, image, PDF, Word, Excel) et une identité d'envoi,
   écrite sur le document. Chargé seulement quand on touche le bouton ; rien ne
   part sans le geste de l'utilisateur (la messagerie s'ouvre, il envoie). */
(function (racine) {
  'use strict';
  const FORMATS = [['texte', 'Message'], ['liens', 'Message + liens'], ['image', 'Image'], ['pdf', 'PDF'], ['word', 'Word'], ['excel', 'Excel']];
  const CANAUX = [['whatsapp', 'ti-brand-whatsapp', 'WhatsApp'], ['telegram', 'ti-brand-telegram', 'Telegram'], ['email', 'ti-mail', 'Email'], ['copier', 'ti-copy', 'Copier'], ['natif', 'ti-share-2', 'Autres applications…']];
  const MOTS = {
    fr: { titre: 'Point de situation', de: 'Envoyé par', niveaux: 'Niveaux d’alerte', faits: 'À retenir', actions: 'À faire maintenant', venir: 'Demain et après', rien: 'Aucun fait publié pour ce choix dans la fenêtre.', joindre: 'Fichier enregistré : joignez-le depuis vos téléchargements.', col: ['Rubrique', 'Pays', 'Date', 'Niveau', 'Titre', 'Média', 'Lien'] },
    en: { titre: 'Situation update', de: 'Sent by', niveaux: 'Alert levels', faits: 'Key facts', actions: 'What to do now', venir: 'Tomorrow and after', rien: 'No fact published for this selection in the window.', joindre: 'File saved: attach it from your downloads.', col: ['Section', 'Country', 'Date', 'Level', 'Title', 'Outlet', 'Link'] },
  };
  // Les thématiques que l'expéditeur peut retenir (YORO, 25/12/2026).
  const THEMES = [['securite', 'Sécurité', 'Security'], ['manifs', 'Manifestations et grèves', 'Protests and strikes'], ['routes', 'Routes et transport', 'Roads and transport'], ['evenements', 'Événements', 'Events'], ['eco', 'Économie et prix', 'Economy and prices'], ['sante', 'Santé et météo', 'Health and weather']];
  const nomTheme = (cle, lang) => { const t = THEMES.find((x) => x[0] === cle); return t ? t[lang === 'en' ? 2 : 1] : ''; };
  // Ne garde que les pays (codes) et les thématiques choisis ; liste vide = tous.
  // Le choix est écrit dans chaque format, pour que l'équipe sache ce qu'elle lit.
  function filtrer(d, choix) {
    const pays = (choix && choix.pays) || [], themes = (choix && choix.themes) || [];
    const oui = (liste, v) => !liste.length || liste.includes(v);
    const noms = new Map((d.niveaux || []).map((n) => [n.cy, n.pays]));
    const tous = d.lang === 'en' ? 'all' : 'tous';
    const venir = [];
    (d.venir || []).forEach((e) => {
      const cys = (e.cys || []).filter((c) => oui(pays, c));
      if (!oui(themes, e.theme) || (pays.length && !cys.length)) return;
      venir.push(pays.length ? Object.assign({}, e, { pays: cys.map((c) => noms.get(c) || c).join(', ') }) : e);
    });
    return Object.assign({}, d, {
      niveaux: (d.niveaux || []).filter((n) => oui(pays, n.cy)),
      faits: (d.faits || []).filter((f) => oui(pays, f.cy) && oui(themes, f.theme)),
      actions: (d.actions || []).filter((x) => x.cys.some((c) => oui(pays, c)))
        .map((x) => (pays.length ? Object.assign({}, x, { pays: x.cys.filter((c) => pays.includes(c)).map((c) => noms.get(c) || c).join(', ') }) : x)),
      venir,
      choix: [
        (d.lang === 'en' ? 'Countries: ' : 'Pays : ') + (pays.length ? pays.map((c) => noms.get(c) || c).join(', ') : tous),
        (d.lang === 'en' ? 'Topics: ' : 'Thématiques : ') + (themes.length ? themes.map((t) => nomTheme(t, d.lang)).join(', ') : tous),
      ],
    });
  }
  const jour = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7);
  const deux = (c) => (c.lang === 'en' ? ': ' : ' : ');

  // c = { lang, marque, expediteur, date, niveaux:[{pays,niveau,fond,encre}],
  //       faits:[{pays,niveau,date,titre,media,url}], venir:[{date,titre,pays}] }
  function entete(c) {
    return [c.marque + ' — ' + MOTS[c.lang].titre, c.date].concat(c.expediteur ? [MOTS[c.lang].de + deux(c) + c.expediteur] : [], c.choix || []);
  }
  function texte(c, liens) {
    const m = MOTS[c.lang];
    const l = entete(c).concat('', c.niveaux.map((n) => n.pays + deux(c) + n.niveau));
    l.push('', m.faits.toUpperCase());
    if (!c.faits.length) l.push(m.rien);
    c.faits.slice(0, 5).forEach((f, i) => { l.push((i + 1) + '. ' + f.pays + ' — ' + f.titre); if (liens && f.url) l.push(f.url); });
    if ((c.actions || []).length) { l.push('', m.actions.toUpperCase()); c.actions.forEach((x) => l.push(x.pays + deux(c) + x.action)); }
    if (c.venir.length) { l.push('', m.venir.toUpperCase()); c.venir.slice(0, 5).forEach((e) => l.push(jour(e.date) + ' ' + e.titre + ' (' + e.pays + ')')); }
    return l.join('\n');
  }
  function lignesTableau(c) {
    const m = MOTS[c.lang];
    const l = [[entete(c)[0]], [c.date]].concat(c.expediteur ? [[m.de, c.expediteur]] : [], (c.choix || []).map((x) => [x]), [[]], [m.col]);
    c.niveaux.forEach((n) => l.push([m.niveaux, n.pays, '', n.niveau, '', '', '']));
    c.faits.forEach((f) => l.push([m.faits, f.pays, f.date ? jour(f.date) : '', f.niveau, f.titre, f.media, f.url]));
    (c.actions || []).forEach((x) => l.push([m.actions, x.pays, '', '', x.action, '', '']));
    c.venir.forEach((e) => l.push([m.venir, e.pays, jour(e.date), '', e.titre, '', '']));
    // Sans les sources (réservées, comme dans les rapports), les deux colonnes partent.
    return c.sansSources ? l.map((r) => r.slice(0, 5)) : l;
  }
  // Mise en page commune à l'image, au PDF et au Word : [style, texte, lien]
  function paragraphes(c) {
    const m = MOTS[c.lang];
    const p = [['titre', entete(c)[0]], ['petit', c.date]];
    if (c.expediteur) p.push(['fort', m.de + deux(c) + c.expediteur]);
    (c.choix || []).forEach((x) => p.push(['petit', x]));
    p.push(['rubrique', m.niveaux]);
    c.niveaux.forEach((n) => p.push(['niveau', n.pays + deux(c) + n.niveau, '', n]));
    p.push(['rubrique', m.faits]);
    if (!c.faits.length) p.push(['petit', m.rien]);
    c.faits.forEach((f, i) => p.push(['fort', (i + 1) + '. ' + f.titre], ['petit', [f.pays, f.niveau, f.date ? jour(f.date) : '', f.media].filter(Boolean).join(' · '), f.url]));
    if ((c.actions || []).length) { p.push(['rubrique', m.actions]); c.actions.forEach((x) => p.push(['corps', x.pays + deux(c) + x.action])); }
    if (c.venir.length) { p.push(['rubrique', m.venir]); c.venir.forEach((e) => p.push(['corps', jour(e.date) + '  ' + e.titre + ' (' + e.pays + ')'])); }
    return p;
  }
  const STYLES = { titre: [20, true, '#0F2450', 6], rubrique: [13, true, '#0F2450', 12], fort: [11, true, '#111111', 4], corps: [11, false, '#111111', 4], petit: [9, false, '#555555', 2], niveau: [11, true, '#111111', 4] };

  function couper(mesure, t, largeur) {
    const lignes = [''];
    String(t).split(/\s+/).forEach((mot) => {
      const i = lignes.length - 1, essai = lignes[i] ? lignes[i] + ' ' + mot : mot;
      if (mesure(essai) > largeur && lignes[i]) lignes.push(mot); else lignes[i] = essai;
    });
    return lignes;
  }
  function image(c) {
    const W = 1080, M = 60, k = 2.6, cv = document.createElement('canvas'), x = cv.getContext('2d');
    const police = (s) => (STYLES[s][1] ? '700 ' : '400 ') + Math.round(STYLES[s][0] * k) + 'px system-ui, Arial, sans-serif';
    // Une image se lit d'un coup d'œil : six faits et cinq rendez-vous au plus.
    const court = Object.assign({}, c, { faits: c.faits.slice(0, 6), venir: c.venir.slice(0, 5) });
    const plan = [];
    let y = M;
    paragraphes(court).forEach(([style, t, , n]) => {
      x.font = police(style);
      y += STYLES[style][3] * k;
      couper((s) => x.measureText(s).width, t, W - 2 * M - (n ? 30 : 0)).forEach((l) => { y += STYLES[style][0] * k * 1.35; plan.push([style, l, y, n]); });
    });
    cv.width = W; cv.height = Math.round(y + M);
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, cv.height);
    plan.forEach(([style, l, py, n]) => {
      if (n) { x.fillStyle = n.fond; x.fillRect(M, py - 22, 18, 22); }
      x.font = police(style); x.fillStyle = STYLES[style][2]; x.fillText(l, M + (n ? 30 : 0), py);
    });
    return new Promise((ok, ko) => cv.toBlob((b) => (b ? ok(b) : ko(new Error('image'))), 'image/png'));
  }
  async function pdf(c) {
    await chargerBibliotheque('pdf');
    const { PDFDocument, StandardFonts, rgb, PDFString, PDFName } = PDFLib;
    const doc = await PDFDocument.create();
    const normal = await doc.embedFont(StandardFonts.Helvetica), gras = await doc.embedFont(StandardFonts.HelveticaBold);
    // Les polices standard ne savent pas tout écrire : un signe inconnu est omis.
    const lisible = (s) => Array.from(String(s).replace(/≈/g, '~')).filter((ch) => { try { normal.encodeText(ch); return true; } catch (_) { return false; } }).join('');
    const teinte = (h) => rgb(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));
    const W = 595, H = 842, M = 50;
    let page = doc.addPage([W, H]), y = H - M;
    paragraphes(c).forEach(([style, t, lien, n]) => {
      const [taille, fort, couleur, avant] = STYLES[style], f = fort ? gras : normal, dx = n ? 14 : 0;
      y -= avant;
      couper((s) => f.widthOfTextAtSize(s, taille), lisible(t), W - 2 * M - dx).forEach((l) => {
        y -= taille * 1.35;
        if (y < M) { page = doc.addPage([W, H]); y = H - M - taille; }
        if (n) page.drawRectangle({ x: M, y: y - 1, width: 8, height: taille, color: teinte(n.fond) });
        page.drawText(l, { x: M + dx, y, size: taille, font: f, color: teinte(lien ? '#2C5AAE' : couleur) });
        if (lien) {
          // pdf-lib 1.4 : pas d'aide pour les liens, l'annotation est ajoutée à la page.
          const ref = doc.context.register(doc.context.obj({ Type: 'Annot', Subtype: 'Link', Rect: [M, y - 2, M + f.widthOfTextAtSize(l, taille), y + taille], Border: [0, 0, 0], A: { Type: 'Action', S: 'URI', URI: PDFString.of(lien) } }));
          const deja = page.node.Annots();
          if (deja) deja.push(ref); else page.node.set(PDFName.of('Annots'), doc.context.obj([ref]));
        }
      });
    });
    return new Blob([await doc.save()], { type: 'application/pdf' });
  }
  async function word(c) {
    await chargerBibliotheque('docx');
    const D = docx;
    const enfants = paragraphes(c).map(([style, t, lien, n]) => {
      const [taille, fort, couleur, avant] = STYLES[style];
      const run = (s, teinte) => new D.TextRun({ text: s, bold: fort, size: taille * 2, color: (teinte || (lien ? '#2C5AAE' : couleur)).slice(1) });
      // La couleur du niveau va sur un carré : un texte jaune sur blanc ne se lit pas.
      const enfants = lien ? [new D.ExternalHyperlink({ link: lien, children: [run(t)] })] : [run(t)];
      return new D.Paragraph({ spacing: { before: avant * 20 }, children: n ? [run('■ ', n.fond)].concat(enfants) : enfants });
    });
    return D.Packer.toBlob(new D.Document({ sections: [{ children: enfants }] }));
  }
  async function excel(c) {
    await chargerBibliotheque('xlsx');
    const wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(lignesTableau(c));
    ws['!cols'] = [16, 18, 8, 12, 80, 18, 50].map((wch) => ({ wch }));
    XLSX.utils.book_append_sheet(wb, ws, 'SentiqS');
    return new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  const FICHIERS = { image: [image, 'png'], pdf: [pdf, 'pdf'], word: [word, 'docx'], excel: [excel, 'xlsx'] };

  // ── Envoi ──
  function ouvrirCanal(canal, msg, sujet) {
    const en = LANG === 'en';
    if (canal === 'telecharger' || canal.indexOf('_groupe') > 0) { envoyerTextePartage(canal, msg, sujet, nomFichierPartage('equipe', 'txt')); return; }
    const copier = () => navigator.clipboard.writeText(msg).then(() => _toastRapide(en ? 'Copied to clipboard' : 'Copié dans le presse-papiers', 'ti-check')).catch(() => {});
    if (canal === 'whatsapp') window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank', 'noopener');
    else if (canal === 'telegram') window.open('https://t.me/share/url?url=' + encodeURIComponent('https://sentiqs-235ce.web.app/') + '&text=' + encodeURIComponent(msg), '_blank', 'noopener');
    else if (canal === 'email') window.location.href = construireMailtoSecurise('', sujet, msg);
    else if (canal === 'natif' && navigator.share) navigator.share({ title: sujet, text: msg }).catch((e) => { if (!(e && e.name === 'AbortError')) copier(); });
    else copier();
  }
  // Dans un fichier, média et lien suivent la règle des rapports (sourcesVisibles) ;
  // le message avec liens les donne, comme le partage d'une actu.
  function contenu(donnees, format, identite, sources) {
    let c;
    _partageIdentiteChoisie = identite || null;
    const exp = typeof _partageExpediteur === 'string' ? _partageExpediteur : '';
    try { c = Object.assign({ marque: nomMarqueActuelle(), expediteur: exp || identiteEnvoiActuelle() }, donnees); } finally { _partageIdentiteChoisie = null; }
    const sig = exp ? identiteEnvoiActuelle() : '';
    if (sig && sig !== exp) c.choix = (c.choix || []).concat((c.lang === 'en' ? 'Signed: ' : 'Signé : ') + sig);
    if ((format !== 'liens' && !sources) || (typeof sourcesMasquees === 'function' && sourcesMasquees())) {
      c.sansSources = true;
      c.faits = c.faits.map((f) => Object.assign({}, f, { media: '', url: '' }));
    }
    return c;
  }
  async function envoyer(donnees, format, canal, identite) {
    if (canal !== 'telecharger' && _verifierLimitePartage(canal.replace('_groupe', ''))) return;
    const c = contenu(donnees, format, identite, sourcesVisibles());
    const sujet = c.marque + ' — ' + MOTS[c.lang].titre + ' — ' + c.date;
    const compter = () => enregistrerPartage({ id: 'equipe' }, canal, format);
    // Aucun « await » avant l'ouverture : le téléphone refuse sinon la messagerie.
    if (format === 'texte' || format === 'liens') { compter(); ouvrirCanal(canal, texte(c, format === 'liens'), sujet); return; }
    if (format === 'pptx') return envoyerFiche(canal, format, MOTS[c.lang].titre, texte(c, true), 'equipe');
    if (await _verifierLimiteTelechargement(format)) return;
    let blob;
    try { blob = await FICHIERS[format][0](c); } catch (e) { console.error('[envoi équipe]', e); _toastRapide(c.lang === 'en' ? 'The file could not be created. Check your connection.' : 'Le fichier n’a pas pu être créé. Vérifiez la connexion.', 'ti-alert-triangle'); return; }
    compter();
    const nom = 'SentiqS_Point-equipe_Afrique_' + new Date().toISOString().slice(0, 10) + '.' + FICHIERS[format][1];
    const message = sujet + (c.expediteur ? '\n— ' + c.expediteur : '');
    if (canal === 'copier' && format === 'image') {
      try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); _toastRapide(c.lang === 'en' ? 'Image copied to clipboard' : 'Image copiée dans le presse-papiers', 'ti-check'); return; } catch (_) { /* enregistrée ci-dessous */ }
    }
    // La feuille de partage du téléphone est la seule à joindre le fichier.
    const fichier = new File([blob], nom, { type: blob.type });
    if (canal !== 'copier' && canal !== 'telecharger' && navigator.canShare && navigator.canShare({ files: [fichier] })) {
      try { await navigator.share({ title: sujet, text: message, files: [fichier] }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    // Sinon : fichier enregistré, message prêt, à joindre à la main.
    _suppressAfficherPartage = true;
    try { dlFile(blob, nom); } finally { _suppressAfficherPartage = false; }
    _toastRapide(MOTS[c.lang].joindre, 'ti-download');
    if (canal !== 'natif' && canal !== 'copier' && canal !== 'telecharger') ouvrirCanal(canal, message + '\n' + MOTS[c.lang].joindre, sujet);
  }

  // La bibliothèque d'un format est chargée dès qu'on le choisit : au moment
  // d'envoyer, le fichier est prêt assez vite pour la feuille de partage.
  function preparer(format) {
    const nom = { pdf: 'pdf', word: 'docx', excel: 'xlsx', pptx: 'pptx' }[format];
    if (nom) chargerBibliotheque(nom).catch(() => {});
  }

  let courant = null;
  function ouvrir(btn, donnees) {
    const deja = document.getElementById('shareMenuGlobal');
    const memeBouton = deja && deja.dataset.actid === 'equipe';
    closeShareMenu();
    if (memeBouton || !donnees) return;
    courant = donnees;
    const en = LANG === 'en';
    const menu = document.createElement('div');
    menu.id = 'shareMenuGlobal'; menu.className = 'share-menu'; menu.dataset.actid = 'equipe'; menu.dataset.format = 'texte';
    // Pays et thématiques : « Tous » tant que rien n'est coché.
    const puces = (groupe, titre, liste) => '<div class="share-id-lbl">' + titre + '</div><div class="share-fmt-row" data-groupe="' + groupe + '">'
      + [['', en ? 'All' : 'Tous']].concat(liste).map(([v, nom]) => '<button type="button" class="share-fmt' + (v ? '' : ' on') + '" style="min-height:32px;flex:0 1 auto;padding:4px 9px" data-v="' + _apEsc(v) + '" aria-pressed="' + !v + '" onclick="SentiqEnvoi.cocher(this)">' + _apEsc(nom) + '</button>').join('') + '</div>';
    menu.style.maxWidth = 'min(340px,94vw)';
    menu.innerHTML = (typeof titreMenuPartage === 'function' ? titreMenuPartage(en ? 'Team update' : 'Point d’équipe') : '') + puces('pays', en ? 'Countries' : 'Pays', (donnees.niveaux || []).map((n) => [n.cy, n.pays]))
      + puces('themes', en ? 'Topics' : 'Thématiques', THEMES.map((t) => [t[0], t[en ? 2 : 1]]))
      + (typeof champsPartage === 'function' ? champsPartage(menu, FORMATS.map((f) => f[0]).concat('pptx'), { apresFormat: 'SentiqEnvoi.preparer' }) : '')
      + (typeof canauxPartage === 'function' ? canauxPartage((c) => 'SentiqEnvoi.choisir(\'' + c + '\')') : CANAUX.map(([canal, icone, nom]) => '<button type="button" class="share-mi" style="border:0;background:none;width:100%;color:inherit;font:inherit;min-height:40px" onclick="SentiqEnvoi.choisir(\'' + canal + '\')"><i class="ti ' + icone + '" aria-hidden="true"></i>' + (en ? { copier: 'Copy', natif: 'Other apps…' }[canal] || nom : nom) + '</button>').join(''));
    menu.addEventListener('click', (ev) => ev.stopPropagation());
    document.body.appendChild(menu);
    placerMenuPartage(menu, btn);
    setTimeout(() => { document.addEventListener('click', _closeShareMenuOnOutsideClick); document.addEventListener('keydown', _closeShareMenuOnEscape); }, 0);
  }
  function cocher(btn) {
    const groupe = btn.parentNode, tous = groupe.querySelector('[data-v=""]');
    if (btn === tous) groupe.querySelectorAll('.share-fmt').forEach((b) => b.classList.toggle('on', b === tous));
    else {
      btn.classList.toggle('on');
      tous.classList.toggle('on', !groupe.querySelector('.share-fmt.on:not([data-v=""])'));
    }
    groupe.querySelectorAll('.share-fmt').forEach((b) => b.setAttribute('aria-pressed', String(b.classList.contains('on'))));
  }
  const coches = (groupe) => Array.from(document.querySelectorAll('#shareMenuGlobal [data-groupe="' + groupe + '"] .share-fmt.on')).map((b) => b.dataset.v).filter(Boolean);
  function choisir(canal) {
    const format = shareFormatCourant(), identite = shareIdentiteCourante();
    const choix = { pays: coches('pays'), themes: coches('themes') };
    closeShareMenu();
    return envoyer(filtrer(courant, choix), format, canal, identite);
  }

  const api = { THEMES, filtrer, texte, lignesTableau, paragraphes, contenu, ouvrir, cocher, choisir, preparer };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.SentiqEnvoi = api;
})(typeof window !== 'undefined' ? window : globalThis);

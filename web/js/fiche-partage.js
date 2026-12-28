/* Fiche à partager (27/12/2026) : un message (actu, alerte, agenda, bulletin…)
   mis en image, PDF, Word ou PowerPoint au moment de l'envoi, avec le nom de
   l'expéditeur en tête. Fond blanc ; rien d'ajouté au texte reçu. */
(function (racine) {
  'use strict';
  const net = (s) => String(s == null ? '' : s).replace(/\r/g, '');
  const urls = (s) => String(s).match(/https?:\/\/[^\s<>"]+/g) || [];
  // Lignes d'au plus w (mesure fournie) ; les mots trop longs sont coupés.
  function couper(mesure, texte, w) {
    const l = [];
    net(texte).split('\n').forEach((par) => {
      let cur = '';
      par.split(' ').forEach((mot) => {
        while (mesure(mot) > w && mot.length > 8) { let n = mot.length - 1; while (n > 8 && mesure(mot.slice(0, n)) > w) n--; if (cur) { l.push(cur); cur = ''; } l.push(mot.slice(0, n)); mot = mot.slice(n); }
        const essai = cur ? cur + ' ' + mot : mot;
        if (cur && mesure(essai) > w) { l.push(cur); cur = mot; } else cur = essai;
      });
      l.push(cur);
    });
    return l;
  }
  async function image(d) {
    const W = 1080, M = 60, cv = document.createElement('canvas'), x = cv.getContext('2d');
    x.font = '30px Arial';
    const corps = couper((t) => x.measureText(t).width, d.texte, W - 2 * M).slice(0, 60);
    x.font = 'bold 44px Arial';
    const titre = couper((t) => x.measureText(t).width, d.titre, W - 2 * M).slice(0, 4);
    cv.width = W; cv.height = 150 + titre.length * 54 + corps.length * 42 + M;
    x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, cv.width, cv.height);
    x.fillStyle = '#0D1B2A'; x.fillRect(0, 0, W, 12);
    x.fillStyle = '#9D732E'; x.font = 'bold 26px Arial'; x.fillText(d.expediteur.toUpperCase(), M, 76);
    let y = 140;
    x.fillStyle = '#0D1B2A'; x.font = 'bold 44px Arial'; titre.forEach((l) => { x.fillText(l, M, y); y += 54; });
    x.fillStyle = '#0B1621'; x.font = '30px Arial'; y += 10; corps.forEach((l) => { x.fillText(l, M, y); y += 42; });
    return new Promise((ok, ko) => cv.toBlob((b) => (b ? ok(b) : ko(new Error('image'))), 'image/png'));
  }
  async function pdf(d, libs) {
    const L = await libs.charger('pdf');
    const doc = await L.PDFDocument.create();
    const R = await doc.embedFont(L.StandardFonts.Helvetica), B = await doc.embedFont(L.StandardFonts.HelveticaBold);
    const W = 595.28, H = 841.89, M = 46, c = (h) => L.rgb(parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255);
    // Caractères hors de la police standard : remplacés plutôt que de tout perdre.
    const sur = (s) => Array.from(net(s)).map((ch) => { if (ch === '\n') return ch; try { R.widthOfTextAtSize(ch, 10); return ch; } catch (_) { return ch.normalize('NFD').replace(/[^\x20-\x7e]/g, ''); } }).join('');
    let page = doc.addPage([W, H]), y = H - 70;
    const ecrire = (t, f, s, col, pas) => {
      if (y < M) { page = doc.addPage([W, H]); y = H - M; }
      page.drawText(t, { x: M, y, size: s, font: f, color: c(col) });
      urls(t).forEach((u) => {
        const x = M + f.widthOfTextAtSize(t.slice(0, t.indexOf(u)), s), w = f.widthOfTextAtSize(u, s);
        let an = page.node.Annots();
        if (!an) { an = doc.context.obj([]); page.node.set(L.PDFName.of('Annots'), an); }
        an.push(doc.context.register(doc.context.obj({ Type: 'Annot', Subtype: 'Link', Rect: [x, y - 2, x + w, y + s], Border: [0, 0, 0], A: { Type: 'Action', S: 'URI', URI: L.PDFString.of(u.replace(/[()\\]/g, (k) => '%' + k.charCodeAt(0).toString(16))) } })));
      });
      y -= pas;
    };
    page.drawRectangle({ x: 0, y: H - 6, width: W, height: 6, color: c('0D1B2A') });
    ecrire(sur(d.expediteur).toUpperCase(), B, 9, '9D732E', 24);
    couper((t) => B.widthOfTextAtSize(t, 17), sur(d.titre), W - 2 * M).forEach((l) => ecrire(l, B, 17, '0D1B2A', 21));
    y -= 8;
    couper((t) => R.widthOfTextAtSize(t, 10.5), sur(d.texte), W - 2 * M).forEach((l) => ecrire(l, R, 10.5, '0B1621', 15));
    return new Blob([await doc.save()], { type: 'application/pdf' });
  }
  async function word(d, libs) {
    const D = await libs.charger('docx');
    const T = (t, o) => new D.TextRun(Object.assign({ text: t, font: 'Arial' }, o || {}));
    const P = (e, o) => new D.Paragraph(Object.assign({ children: e, spacing: { after: 80 } }, o || {}));
    const ligne = (l) => {
      const u = urls(l)[0];
      if (!u || !D.ExternalHyperlink) return P([T(l, { size: 21 })]);
      const i = l.indexOf(u);
      return P([T(l.slice(0, i), { size: 21 }), new D.ExternalHyperlink({ link: u, children: [T(u, { size: 21, color: '1B5FA8', underline: {} })] }), T(l.slice(i + u.length), { size: 21 })]);
    };
    const doc = new D.Document({ sections: [{ children: [P([T(d.expediteur.toUpperCase(), { bold: true, size: 17, color: '9D732E' })]), P([T(d.titre, { bold: true, size: 34, color: '0D1B2A' })])].concat(net(d.texte).split('\n').map(ligne)) }] });
    return D.Packer.toBlob(doc);
  }
  async function pptx(d, libs) {
    const G = await libs.charger('pptx');
    const p = new G(); p.layout = 'LAYOUT_WIDE';
    const lignes = couper((t) => t.length, d.texte, 105);
    const pages = [];
    for (let i = 0; i < lignes.length || !i; i += 17) pages.push(lignes.slice(i, i + 17).join('\n'));
    pages.forEach((corps, i) => {
      const s = p.addSlide(); s.background = { color: 'FFFFFF' };
      s.addText(d.expediteur.toUpperCase(), { x: 0.5, y: 0.25, w: 12.3, h: 0.35, fontSize: 12, bold: true, color: '9D732E' });
      s.addText(d.titre + (i ? ' (' + (i + 1) + ')' : ''), { x: 0.5, y: 0.65, w: 12.3, h: 0.9, fontSize: 24, bold: true, color: '0D1B2A', fit: 'shrink' });
      s.addText(corps, { x: 0.5, y: 1.65, w: 12.3, h: 5.5, fontSize: 14, color: '0B1621', valign: 'top', fit: 'shrink' });
    });
    return p.write({ outputType: 'blob' });
  }
  const FAIRE = { image, pdf, word, pptx };
  const api = { couper, creer: (format, d, libs) => FAIRE[format](d, libs) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.SentiqFiche = api;
})(typeof window !== 'undefined' ? window : globalThis);

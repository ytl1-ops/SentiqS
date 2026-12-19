// Habillage des exports — 20/10/2026.
//
// L'editeur a juge le rendu des exports « pas satisfaisant » : un bandeau gris
// plat en tete du PDF, une image posee SOUS le texte de l'actu (elle se lisait
// comme l'illustration du pays suivant), une couverture PowerPoint claire dont
// le titre chevauchait le sous-titre, des titres Word restes dans le bleu par
// defaut du style. Des documents reels ont ete generes (pdf-lib, docx,
// pptxgenjs servis en local), convertis en images et relus avant/apres.
//
// La plupart de ces gardes lisent le texte des generateurs, comme les autres
// tests de ce depot : un export Word ou PDF ne se rejoue pas ici sans les
// bibliotheques. Chacune a ete vue echouer sur le code d'avant.
const test = require('node:test');
const vm = require('node:vm');
const assert = require('node:assert');
const { tranche, bac, exposer } = require('./_bac');

const pdfEntete = () => tranche('    bulletinHeader(titre, dateGenStr, creneauStr, syntheseTxt) {', '    // Bandeau de statistiques cle');
const pdfCarte = () => tranche('    articleItem(a) {', '    // Grille 2 colonnes');

// 19/12/2026 (YORO : « réaliser le rapport sur un fond blanc modifiable »,
// « à appliquer dans tous rapports et notes ») : la couverture bleu nuit du
// 20/10 laisse place à un en-tête sur fond blanc, titre à l'encre, filet or.
test('PDF : en-tête sur fond blanc avec un filet or, ni bleu nuit ni bandeau gris', () => {
  const t = pdfEntete();
  assert.doesNotMatch(t, /color:NUIT\}/);
  assert.match(t, /color:OR\}\)/);
  assert.doesNotMatch(t, /color:PAPER/);
  assert.match(t, /color:NAVY\}\); ty -= tsize/);
});

test('PDF : le logo de l organisation est posé directement sur le blanc', () => {
  const t = pdfEntete();
  assert.match(t, /if \(b\.logo\)[\s\S]*drawImage\(b\.logo/);
  assert.doesNotMatch(t, /color:rgb\(1,1,1\)\}\)/);
});

test('PDF : la carte d actu mesure sa hauteur avant de dessiner, image A DROITE du texte', () => {
  const t = pdfCarte();
  assert.ok(t.indexOf('b.ensure(h + 12)') > 0 && t.indexOf('b.ensure(h + 12)') < t.indexOf('drawText(label'),
    'la carte doit tenir d un bloc : ensure() avant tout dessin');
  assert.match(t, /const ix = W - M - imgW/);
  // L'ancien code posait l'image sous le texte, a x = M.
  assert.doesNotMatch(t, /drawImage\(im\.pdf, \{x:M, y:b\.y - ih/);
});

test('Word : les titres portent leur couleur dans le texte, pas dans le style par defaut', () => {
  const t = tranche("    const heading=(text,lvl=1,color='0B1A27')=>new Paragraph({", '    const para=(text,opts={})');
  assert.match(t, /children:\[new TextRun\(\{text,bold:true,color/);
  const top = tranche('    const topBar=(text,color)=>new Paragraph({', '    // Encadré de mise en avant');
  assert.match(top, /children:\[new TextRun\(\{text,bold:true,size:26/);
});

test('Word : couverture sur fond blanc en cellules a largeur fixe (les % ne tiennent pas dans LibreOffice)', () => {
  const t = tranche("    const NUIT_W='071431'", "    if (syntheseTxtW) {");
  assert.doesNotMatch(t, /fill:NUIT_W/);
  assert.match(t, /columnWidths:logoRun\?\[1800,7200\]:\[9000\]/);
  assert.doesNotMatch(t, /PERCENTAGE/);
});

test('Word : avec une image, le texte est a gauche et l image a droite, dans une ligne qui ne se coupe pas', () => {
  const t = tranche('    const detailWord=(a, avecResume=true)=>{', '    const arts=getExportData();');
  assert.match(t, /new TableRow\(\{cantSplit:true/);
  assert.match(t, /alignment:AlignmentType\.RIGHT,children:\[new ImageRun/);
});

test('PowerPoint : couverture sur fond blanc, nom ajuste a sa longueur, plus de nom en double', () => {
  const t = tranche("    const NUIT_P = '071431'", '    // ── Calculs préalables');
  assert.match(t, /newSlide\('FFFFFF'\)/);
  assert.doesNotMatch(t, /newSlide\(NUIT_P\)/);
  // 19/12/2026 : le titre du document en grand, réduit à sa boîte s'il est long.
  assert.match(t, /s\.addText\(nomCouv, \{[^}]*fit:'shrink'/);
  assert.doesNotMatch(t, /drawRadarPPTX\(s/);
  // L'ancien code repetait le nom de marque dans le panneau de droite.
  assert.doesNotMatch(t, /const mots = nomMarqueActuelle\(\)\.split/);
});

test('PowerPoint : le titre de couverture tient sur sa ligne (plus de nom de 52 pt qui chevauchait le sous-titre)', () => {
  const t = tranche("    const nomCouv = ", '    s.addShape(pres.shapes.RECTANGLE, {x:0.6,y:3.62');
  assert.match(t, /w:11,h:1\.1,fontSize:40/);
  assert.match(t, /fit:'shrink'/);
});

test('PowerPoint : les actus du Flux sont des cartes, image a droite, texte retreci d autant', () => {
  const t = tranche('        chunk.forEach((a,i)=>{', '    // ── Slide — Réseaux sociaux');
  assert.match(t, /const twF = 11\.7 - \(imF \? iwF \+ 0\.2 : 0\)/);
  assert.match(t, /detailPptx\(s, a, 0\.85, y\+0\.47, twF, 300, true\)/);
});

test('PowerPoint : le mot « Page » ne recouvre plus le numero', () => {
  // « Page » finit (11,55 + 0,78 = 12,33) là où le numéro commence.
  const t = tranche('    const newSlide = (bg) => {', '    // Titre de section numéroté');
  assert.match(t, /sl\.addText\('Page ', \{x:11\.55, y:ribbonY\+0\.02, w:0\.78/);
  assert.match(t, /sl\.slideNumber = \{x:12\.33/);
});

test('apercu HTML : meme couverture bleu nuit que les autres formats', () => {
  const t = tranche('function _apPageWrap(', 'function _apStatsGrid(');
  // Bleu nuit en aplat depuis le 19/12/2026 (le dégradé faisait gabarit).
  assert.match(t, /background:#071431;border-bottom:3px solid #E6BA6E/);
  assert.match(t, /border-bottom:3px solid #E6BA6E/);
  // Imprime, un fond sans cette consigne sort blanc : texte blanc sur blanc.
  assert.match(t, /print-color-adjust:exact/);
});

function bacDetail(pub, surv) {
  const ctx = bac(tranche('const VISUEL_OGP_MAX', 'function parseRSS(xml, src) {'));
  exposer(ctx, 'RESUME_RAPPORT_MAX');
  Object.assign(ctx, { LANG: 'fr', infoPays: () => ({ flag: '', name: 'X' }), PAYS_INFO: {}, detectGeo: () => ({}),
    _cyNivTexteEtCouleur: () => null, nomMarqueActuelle: () => 'SentiqS', identiteEnvoiActuelle: () => '' });
  vm.runInContext(tranche('const PAYS_EN = {', '// ── UPDATE COMPTEURS DL'), ctx);
  Object.assign(ctx, {
    URL, LANG: 'fr', MEDIA_CACHE: {}, SEUIL_SOURCE_ALERTE: 70, CYS: [], escHtml: (s) => s, catFr: (c) => c,
    safeUrl: (u) => u, L: (t) => t, fmtAge: () => '2 h', fmtFull: () => pub,
    fmtSurvenance: () => ({ texte: surv, inconnue: false }), articleLienDirect: (a) => a.url,
    gs: () => ({ score: 80 }), lp: (l) => [l, l], srcName: () => 'X', sourcesVisibles: () => false,
    resolveOGP: () => new Promise(() => {}),
  });
  return ctx;
}
const unArticle = { id: 'x', cy: 'CI', cat: 'securite', level: 'high', title: 'Attaque', url: 'https://a.test/1', fiable: true, pubDate: 1, primary: 'p', srcs: ['p'], analysis: 'Un résumé.' };

test('la survenance n est pas redite quand elle tombe a la minute de la publication', () => {
  const memes = bacDetail('mar. 20 oct. 15:30', 'mar. 20 oct. 15:30').detailRapportActu(unArticle).infos;
  assert.ok(!memes.some((t) => /^Survenance/.test(t)), 'meme instant : une seule mention');
  const autres = bacDetail('mar. 20 oct. 15:30', 'lun. 19 oct. 09:00').detailRapportActu(unArticle).infos;
  assert.ok(autres.some((t) => /^Survenance/.test(t)), 'un autre instant doit rester dit');
});

// Partage, traduction et rendu des rapports — demande de YORO du 12/12/2026 :
// « Regarde les options de partage, traduction et le rendu des rapports, il y
// a toujours des bugs ». Mesures faites sur la vraie page (faits du cumul de
// décembre, bureau et 390 px, FR et EN) :
// - 25 % des titres sortaient 'other' de detectLangue : un titre anglais
//   s'affichait tel quel en français ;
// - le partage d'une actu anglaise en français envoyait « Traduction en
//   cours… » comme corps du message (WhatsApp, Telegram, e-mail, copie) ;
// - le sujet de l'e-mail restait en français en anglais (« MODÉRÉ ») ;
// - « Resume non disponible pour cette actualite. » s'imprimait dans les
//   exports, et l'agenda du Rapport complet anglais portait 35 fois « French
//   text — not translated, see the source ».
const test = require('node:test');
const assert = require('node:assert');
const { bac, exposer, tranche, HTML: html } = require('./_bac.js');
const resume = require('../../web/js/resume-propre.js');

const corpsDe = (debut, fin) => { const i = html.indexOf(debut); assert.ok(i >= 0, debut); const j = html.indexOf(fin, i + debut.length); assert.ok(j > i, fin); return html.slice(i, j); };

function langue() {
  const mocks = "var AR_RANGE = /[\\u0600-\\u06FF]/; function detectLangue() { return 'other'; }";
  return exposer(bac(mocks, tranche('const MOTS_TITRE', 'function texteEtranger')), 'langueSure');
}

test('un titre que detectLangue laisse incertain est reconnu par ses mots', () => {
  const ctx = langue();
  assert.strictEqual(ctx.langueSure('NRC Temporarily Suspends Warri-Itakpe Train Service After Derailment'), 'en');
  assert.strictEqual(ctx.langueSure("Mali : l'armée reçoit 7 avions et hélicoptères russes"), 'fr');
  assert.strictEqual(ctx.langueSure('Governo anuncia novas medidas de segurança em Luanda'), 'pt');
  // Sigles et noms propres : toujours incertain, le texte reste affiché.
  assert.strictEqual(ctx.langueSure('CEDEAO UEMOA AES BCEAO'), null);
  // Un nom de pays à accents n'est pas une langue (fiche São Tomé du 12/12).
  assert.strictEqual(ctx.langueSure('São Tomé and Príncipe'), null);
});

test('le partage n envoie jamais « Traduction en cours… » comme corps', () => {
  const corps = corpsDe('function texteCompletActuSync', '// construireContenuPartage');
  assert.match(corps, /texteEtranger\(brut\) && \(TR_CACHE\[/);
  assert.match(corps, /resumeSansTitre/);
});

test('le sujet de l e-mail suit la langue de l interface', () => {
  const corps = corpsDe('async function envoyerActuEmail(', 'try {');
  assert.match(corps, /libelleNiveauPartage\(a\.level\)/);
  assert.match(corps, /paysPartage\(a\.cy\)/);
});

test('le bouche-trou de parseRSS ne sort jamais dans un document', () => {
  assert.strictEqual(resume.sansMentionsDeFlux('Resume non disponible pour cette actualite.'), '');
  assert.strictEqual(resume.sansMentionsDeFlux('Résumé non disponible pour cette actualité'), '');
  // Une phrase qui le contient au milieu d'un texte réel n'est pas touchée.
  assert.match(resume.sansMentionsDeFlux('Le ministre a précisé que le résumé non disponible pour cette actualité sera publié.'), /ministre/);
});

test('un événement d agenda illisible dans la langue est écarté du document', () => {
  const corps = corpsDe('function getExportAgenda', 'function getExportSources');
  assert.match(corps, /_docEnCours > 0 && e && e\.title && !actuLisible\(\{ title: e\.title \}\)/);
});

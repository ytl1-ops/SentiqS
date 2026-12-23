// Rapports impersonnels — 18/12/2026, demande de YORO : « Audite les
// rapports pour rendre impersonnel et offrir la possibilité de préciser les
// identités d'envoi, logo… ». Ces tests fixent ce que l'audit a corrigé :
//   - la note de risques ne dit plus « SentiqS a relevé » ni « Niveau
//     d'alerte SentiqS », et ne renvoie plus à « l'analyste » ;
//   - la mention de diffusion se choisit (aucune, une liste, une saisie) et,
//     sans choix, reste la mention historique (documents inchangés) ;
//   - un compte jamais personnalisé ne signe plus « Direction de la Sûreté » ;
//   - la Présentation 1 se signe d'un nom libre dans toutes les formules, le
//     logo restant lié au nom choisi et à l'offre payante.
const test = require('node:test');
const assert = require('node:assert');
const NR = require('../../web/js/note-risques.js');
const { HTML, tranche, bac } = require('./_bac');

const J = 86400000;
const NOW = Date.parse('2026-12-18T09:00:00Z');
let n = 0;
const fait = (titre, extra) => Object.assign({ titre, titreLu: titre, resume: '', url: 'https://ex.org/' + (++n), source: 'Média ' + (n % 3), nSources: 1, cy: 'CI', pays: "Côte d'Ivoire", ville: 'Abidjan', niveau: 'high', cat: 'securite', ts: NOW - J, cotation: 'probable' }, extra);
const FAITS = [
  fait('Des hommes armés attaquent un poste de police à Téhini', { niveau: 'crit', cotation: 'confirme', nSources: 3 }),
  fait('Grève des transporteurs à Abidjan', { cat: 'humanitaire', niveau: 'mod' }),
];
const PAYS = [{ cy: 'CI', nom: "Côte d'Ivoire", niveau: 'orange', libelle: 'ORANGE' }];
const note = (opts) => NR.construire(NR.filtrer(FAITS, { pays: ['CI'], debutMs: NOW - 30 * J, finMs: NOW }), Object.assign({ pays: PAYS, maintenantMs: NOW }, opts));

test('la note ne parle pas au nom de SentiqS ni d un analyste', () => {
  const t = NR.texte(note({}), 100000) + ' ' + JSON.stringify(note({}));
  assert.ok(!/SentiqS a relevé|alerte SentiqS|collectés par SentiqS/.test(t), 'pas de SentiqS dans le récit');
  assert.ok(!/par l'analyste/.test(t), 'pas de renvoi à un analyste');
  assert.match(note({}).resume[0], /2 faits relevés/);
  assert.match(note({}).resume.join(' '), /Niveau d'alerte : Côte d'Ivoire ORANGE/);
});

test('la mention de diffusion de la note : historique par défaut, au choix sinon, absente si vide', () => {
  assert.strictEqual(note({}).mention, 'USAGE RESTREINT — RESPONSABLES SÛRETÉ');
  assert.strictEqual(note({ mention: 'Confidentiel' }).mention, 'Confidentiel');
  assert.strictEqual(note({ mention: '' }).mention, '');
  const h = NR.html(note({ mention: 'Diffusion restreinte' }), {});
  assert.ok(h.includes('DIFFUSION RESTREINTE') && !h.includes('USAGE RESTREINT'));
  assert.ok(!NR.html(note({ mention: '' }), {}).includes('USAGE RESTREINT'));
});

function bacMention(stocke) {
  const ctx = bac(tranche('// ── Mention de diffusion des documents', 'function logoMarqueHtml('));
  const mem = {}; if (stocke !== undefined) mem.sentiqs_mention_diffusion = stocke;
  ctx.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
  return ctx;
}

test('la mention de diffusion des rapports : défaut historique, aucune, ou saisie', () => {
  assert.strictEqual(bacMention().mentionDiffusionActuelle(), 'Usage restreint — responsables sûreté');
  assert.strictEqual(bacMention('').mentionDiffusionActuelle(), '');
  const c = bacMention();
  c.definirMentionDiffusion('  Diffusion   limitée au comité ');
  assert.strictEqual(c.mentionDiffusionActuelle(), 'Diffusion limitée au comité');
});

test('les rapports lisent la mention choisie, plus aucune mention figée', () => {
  // Moteurs d'export dans js/exports-documents.js (23/12/2026), _pdfBuilder resté dans la page.
  const exports = HTML.slice(HTML.indexOf('async function exportPPTX('), HTML.indexOf('window._exportPPTXReel'))
    + HTML.slice(HTML.indexOf('function _pdfBuilder('), HTML.indexOf('function _pdfBuilder(') + 30000);
  assert.ok(!/'USAGE RESTREINT — RESPONSABLES SÛRETÉ'|>Usage restreint — responsables sûreté</.test(exports), 'mention figée restante');
  assert.ok((exports.match(/mentionDiffusionActuelle\(\)/g) || []).length >= 4);
});

test('un compte jamais personnalisé ne signe plus au nom d une institution', () => {
  const ctx = bac(tranche('const MARQUE_PERSO_KEY', 'function saveMarquePerso('));
  ctx.localStorage = { getItem: () => null };
  assert.deepStrictEqual(Object.keys(ctx.getMarquePerso()), []);
  assert.ok(!HTML.includes("identite1: 'Direction de la Sûreté'"));
});

function bacP1(choix, libre, payant) {
  const ctx = bac(tranche('function p1Emetteur() {', 'function p1Tous('));
  const champs = { p1Identite: choix, p1IdentiteLibre: libre || '' };
  const mem = {};
  Object.assign(ctx, {
    _p1v: (id) => champs[id] || '', NOTE_IDENTITE_CLE: 'cle',
    localStorage: { setItem: (k, v) => { mem[k] = v; } },
    logoMarqueActuelle: () => (payant ? { dataUrl: 'data:image/png;base64,AA==', ratio: 2, png: true } : null),
    logoMarqueOctets: () => new Uint8Array([0]),
  });
  return { em: ctx.p1Emetteur(), mem };
}

test('Présentation 1 : aucun nom = SentiqS sans logo ; un nom libre signe, même en offre gratuite', () => {
  const sans = bacP1('', '', true).em;
  assert.strictEqual(sans.identite, 'SentiqS');
  assert.strictEqual(sans.logo, null, 'pas de logo sans nom choisi');
  const libre = bacP1('__autre', '  Direction   sûreté  ', false);
  assert.strictEqual(libre.em.identite, 'Direction sûreté');
  assert.strictEqual(libre.em.logo, null, 'offre gratuite : pas de logo');
  assert.strictEqual(libre.mem.cle, 'Direction sûreté', 'nom gardé pour la prochaine fois');
  const payant = bacP1('Cellule veille', '', true).em;
  assert.strictEqual(payant.identite, 'Cellule veille');
  assert.strictEqual(payant.logo, 'logo');
});

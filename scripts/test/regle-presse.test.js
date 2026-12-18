// Règle presse du 18/12/2026 : « conformer la collecte au cadre juridique
// pour éviter toute plainte d'un organe de presse ».
// Droit voisin des éditeurs de presse (directive 2019/790 art. 15, CPI
// L.211-3-1 et L.218-2) : un lien, quelques mots ou un très court extrait
// sont libres ; une reprise qui remplace la lecture de l'article ne l'est pas.
// Fouille de textes (art. 4) : l'opposition exprimée dans robots.txt est suivie.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const regle = require('../../web/js/regle-presse.js');
const { reglesRobots, cheminPermis } = require('../lib/fetch-respectueux.js');
const { urlGdelt } = require('../lib/agent-recherche.js');

const LONG = 'Des hommes armés ont attaqué un poste de gendarmerie dans la nuit de lundi à mardi, selon des sources locales. '
  + 'Deux gendarmes ont été blessés et évacués vers le centre hospitalier régional. Les assaillants ont pris la fuite vers la frontière. '
  + 'Le gouverneur s’est rendu sur place et a annoncé un renforcement du dispositif.';

test('un extrait de presse ne dépasse jamais 200 caractères', () => {
  assert.strictEqual(regle.EXTRAIT_PRESSE_MAX, 200);
  for (const t of [LONG, LONG.replace(/[.,]/g, ''), 'x'.repeat(900), 'Court.']) {
    const e = regle.extraitPresse(t);
    assert.ok(e.length <= 200, e.length + ' : ' + e);
  }
  assert.strictEqual(regle.extraitPresse('Court.'), 'Court.');
});

test('un fait conforme ne garde ni le texte de l’article ni la photo du média', () => {
  const f = regle.faitConforme({ titre: 'T', url: 'https://m.ci/a', resume: LONG, resumeFr: LONG, texte: LONG, texteFr: LONG, img: 'https://m.ci/p.jpg', image: 'x', photo: 'y' });
  for (const k of ['texte', 'texteFr', 'img', 'image', 'photo']) assert.ok(!(k in f), k + ' gardé');
  assert.ok(f.resume.length <= 200 && f.resumeFr.length <= 200);
  assert.strictEqual(f.url, 'https://m.ci/a');
});

test('ni lecture des pages d’articles ni photos dans les documents', () => {
  assert.strictEqual(regle.LECTURE_PAGE_ARTICLE, false);
  assert.strictEqual(regle.PHOTOS_DANS_DOCUMENTS, false);
  const page = fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');
  assert.match(page, /const EXTRAIT_MAX_CARACTERES = 200;/);
  assert.match(page, /const LECTURE_PAGE_ARTICLE = false;/);
});

test('les cumuls publics ne portent ni photo ni texte d’article', () => {
  const dir = path.join(__dirname, '../../web/rapports/mensuel');
  for (const n of fs.readdirSync(dir).filter((x) => /^faits-.*\.json$/.test(x))) {
    const c = JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8'));
    for (const liste of Object.values(c.pays || {})) {
      for (const f of liste) {
        assert.ok(!f.img && !f.texte && !f.texteFr, n + ' : ' + f.url);
        assert.ok(!f.resume || f.resume.length <= 200, n + ' : extrait trop long');
      }
    }
  }
});

test('robots.txt est suivi en entier, y compris « Disallow: / »', () => {
  const tout = reglesRobots('User-agent: *\nDisallow: /\n');
  assert.strictEqual(cheminPermis(tout, '/rss.xml'), false);
  const allow = reglesRobots('User-agent: *\nDisallow: /\nAllow: /flux/\n');
  assert.strictEqual(cheminPermis(allow, '/flux/une.xml'), true);
  const nous = reglesRobots('User-agent: *\nAllow: /\n\nUser-agent: SentiqSBot\nDisallow: /\n');
  assert.strictEqual(cheminPermis(nous, '/rss'), false);
  const autre = reglesRobots('User-agent: GPTBot\nDisallow: /\n');
  assert.strictEqual(cheminPermis(autre, '/rss'), true);
});

test('la recherche passe par GDELT (données ouvertes), plus par Bing', () => {
  const u = urlGdelt('"Côte d\'Ivoire" Bouaké', 'french', 30);
  assert.match(u, /^https:\/\/api\.gdeltproject\.org\//);
  assert.doesNotMatch(u, /bing\.com/);
  const src = fs.readFileSync(path.join(__dirname, '../lib/agent-recherche.js'), 'utf8');
  assert.doesNotMatch(src, /bing\.com\/news/);
});

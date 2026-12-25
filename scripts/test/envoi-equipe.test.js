'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const E = require('../../web/js/envoi-equipe.js');

const donnees = {
  lang: 'fr', date: 'vendredi 25 décembre',
  niveaux: [{ pays: 'Mali', niveau: 'Élevé', fond: '#B9302B' }],
  faits: [{ pays: 'Mali', niveau: 'Élevé', date: '2026-12-25', titre: 'Attaque sur la route de Ségou', media: 'Média A', url: 'https://exemple.test/a' }],
  venir: [{ date: '2026-12-26', titre: 'Concert au stade', pays: 'Mali' }],
};
const avec = (x) => Object.assign({ marque: 'SentiqS', expediteur: 'Direction Sûreté' }, donnees, x);

test('message : expéditeur en tête, liens seulement si demandés', () => {
  const sans = E.texte(avec(), false), liens = E.texte(avec(), true);
  assert.match(sans, /^SentiqS — Point de situation\nvendredi 25 décembre\nEnvoyé par : Direction Sûreté/);
  assert.ok(!sans.includes('https://'));
  assert.ok(liens.includes('https://exemple.test/a'));
  assert.ok(sans.includes('26/12 Concert au stade (Mali)'));
  assert.match(E.texte(avec({ lang: 'en' }), false), /\nSent by: Direction Sûreté\n/);
});

test('documents : même contenu et expéditeur ; sans sources, ni média ni lien', () => {
  const t = E.lignesTableau(avec());
  assert.ok(t.some((l) => l[0] === 'Envoyé par' && l[1] === 'Direction Sûreté'));
  assert.ok(t.some((l) => l.includes('https://exemple.test/a')));
  const caches = E.lignesTableau(avec({ sansSources: true }));
  assert.ok(caches.every((l) => l.length <= 5));
  assert.ok(E.paragraphes(avec()).some((p) => p[1] === 'Envoyé par : Direction Sûreté'));
});

test('le bouton de l’accueil ouvre les formats du partage, sans lien d’envoi direct', () => {
  const v3 = fs.readFileSync(path.join(__dirname, '../../web/js/v3.js'), 'utf8');
  assert.match(v3, /onclick="SentiqV3\.envoyerEquipe\(event\)">Envoyer à mon équipe/);
  assert.ok(!v3.includes("wa.me/?text=' + encodeURIComponent(message)"));
  const src = fs.readFileSync(path.join(__dirname, '../../web/js/envoi-equipe.js'), 'utf8');
  for (const f of ['texte', 'liens', 'image', 'pdf', 'word', 'excel']) assert.ok(src.includes("['" + f + "',"), f);
});

test('envoi ciblé : seuls les pays et thématiques choisis partent, et le choix est écrit', () => {
  const d = avec({
    niveaux: [{ cy: 'CI', pays: 'Côte d’Ivoire', niveau: 'Modéré', fond: '#E8C11C' }, { cy: 'ML', pays: 'Mali', niveau: 'Élevé', fond: '#B9302B' }],
    faits: [{ cy: 'CI', theme: 'routes', pays: 'Côte d’Ivoire', date: '2026-12-25', titre: 'Pont fermé à Abidjan' }, { cy: 'ML', theme: 'securite', pays: 'Mali', date: '2026-12-25', titre: 'Attaque près de Ségou' }],
    venir: [{ date: '2026-12-26', titre: 'Travaux au Plateau', theme: 'routes', cys: ['CI', 'ML'], pays: 'Côte d’Ivoire, Mali' }, { date: '2026-12-27', titre: 'Concert au stade', theme: 'evenements', cys: ['CI'], pays: 'Côte d’Ivoire' }],
  });
  const c = E.filtrer(d, { pays: ['CI'], themes: ['routes'] });
  const t = E.texte(c, false);
  assert.ok(t.includes('Pays : Côte d’Ivoire') && t.includes('Thématiques : Routes et transport'));
  assert.ok(t.includes('Pont fermé') && t.includes('26/12 Travaux au Plateau (Côte d’Ivoire)'));
  assert.ok(!t.includes('Mali') && !t.includes('Concert'));
  assert.ok(E.lignesTableau(c).some((l) => l[0] === 'Thématiques : Routes et transport'));
  assert.ok(E.paragraphes(c).some((p) => p[1] === 'Pays : Côte d’Ivoire'));
  assert.equal(E.filtrer(d, { pays: [], themes: [] }).faits.length, 2);
});

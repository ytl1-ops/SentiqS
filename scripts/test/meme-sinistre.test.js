'use strict';
const test = require('node:test');
const assert = require('node:assert');
const noyau = require('../../web/js/noyau.js');
const NR = require('../../web/js/note-risques.js');

// Note de risques Côte d'Ivoire du 24/12/2026 : un accident écrit trois fois.
const T = [
  'Tragédie sur l’axe Aboisso-Noé : Un camion écrase deux véhicules et fait plusieurs morts à Sanhouman',
  'Côte d’Ivoire : 14 morts dans un accident sur l’axe Aboisso-Noé, Amadou Koné présente les condoléances du gouvernement',
  'Côte d’Ivoire : une enquête technique ordonnée après un accident qui a fait 14 morts près d’Aboisso',
];
const AUTRE = 'Autoroute du Nord : deux morts et plusieurs blessés dans un accident d’un car UTT près de Bodo';
const ts = Date.UTC(2026, 11, 20);
const faits = T.concat(AUTRE, 'Transfusion sanguine : le CNTSCI se dote d’un nouveau siège sur 6 000 m² après douze mois de travaux',
  'Transfusion sanguine : le CNTSCI se dote d’un nouveau siège de 6 000 m² après douze mois de travaux')
  .map((titre, i) => ({ titre, titreLu: titre, cy: 'CI', pays: 'Côte d’Ivoire', niveau: 'high', cat: 'securite', ts: ts + i * 3600000, source: 'Média ' + i, cotation: 'non_confirme' }));

test('un même sinistre et un même titre ne font qu’un fait dans la note', () => {
  const g = NR.filtrer(faits, {});
  assert.strictEqual(g.length, 3);
  assert.strictEqual(g.filter((f) => /Aboisso/.test(f.titre)).length, 1);
});

test('deux accidents à des lieux différents, ou aux bilans différents, restent deux', () => {
  assert.ok(!noyau.memeSinistre(T[1], AUTRE));
  assert.ok(!noyau.memeSinistre(T[1], 'Accident à Aboisso : 3 morts'));
  assert.ok(!noyau.memeSinistre('Attaque armée à Aboisso', 'Nouvelle attaque armée à Aboisso'));
});

test('chaque fait n’est écrit qu’une fois dans la note', () => {
  const note = NR.construire(NR.filtrer(faits, {}), { pays: [{ cy: 'CI', nom: 'Côte d’Ivoire', niveau: 'jaune', libelle: 'JAUNE' }], maintenantMs: ts + 4 * 86400000 });
  const texte = NR.html(note);
  note.marquants.forEach((m) => assert.strictEqual(texte.split(m.titre.slice(0, 40).replace(/’/g, '’')).length, 2, m.titre));
});

test('deux accidents différents ne fusionnent pas sur un mot courant (essai sur le cumul réel, 24/12/2026)', () => {
  const N = require('../../web/js/noyau.js');
  assert.ok(!N.memeSinistre('Thiès – Accident : une moto Jakarta renversée par un 4x4', 'Tambacounda : un mort dans un carambolage de motos Jakarta'));
  assert.ok(!N.memeSinistre('Three Killed In Head-On Collision Between Zhongtong Bus And Tricycle In Chiredzi', 'Three Children Among Six Killed in Harare-Mukumbura Road Horror Crash'));
});

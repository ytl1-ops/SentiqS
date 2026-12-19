// Agent d'impact sûreté — 19/12/2026.
//
// YORO : « En ce qui concerne la finance, met en place un agent ia sûreté en
// charge d'analyser particulièrement toute actu pour vérifier si cette actu a
// un impact sur la sûreté pays pour les insérer dans la partie destinée aux
// responsables sûreté. » Titres réels relevés d'octobre à décembre 2026.
const test = require('node:test');
const assert = require('node:assert');
const noyau = require('../../web/js/noyau.js');
const { HTML } = require('./_bac');

const im = (cat, title) => noyau.impactSurete({ cat, title });

test('une actu économique ou politique qui pèse sur la sûreté est relevée, avec son motif', () => {
  assert.strictEqual(im('economique', 'Protests erupt in Port Sudan over rising living costs and fuel shortages').motif, 'manifestation ou émeute');
  assert.strictEqual(im('politique', 'Manifestation à Yoff : heurts avec les forces de l’ordre, un mort signalé').motif, 'violences');
  assert.strictEqual(im('economique', 'Mali : Le SNESUP maintient sa grève dans sa huitième semaine').motif, 'grève');
  assert.strictEqual(im('politique', 'Procès pour tentative de coup d’État à Conakry').motif, 'coup d\'État ou mutinerie');
  assert.strictEqual(im('politique', 'Delta govt. adjusts curfew hours in Ughelli North').motif, 'couvre-feu ou état d\'urgence');
  assert.strictEqual(im('economique', 'Côte d\'Ivoire - Délestage : Des perturbations signalées à Abidjan').motif, 'pénurie');
});

test('ce qui y ressemble sans en être : rien', () => {
  assert.strictEqual(im('economique', 'Fin de la grève des commerçants au Sankuru'), null);
  assert.strictEqual(im('economique', 'Cameroun : le gouvernement et les transporteurs trouvent un accord, la grève levée'), null);
  assert.strictEqual(im('economique', 'Avis d\'appel public à manifestation d\'intérêt N° 144'), null);
  assert.strictEqual(im('politique', 'CPP communicator describes Mahama third-term calls as ‘constitutional coup d’état’'), null);
  assert.strictEqual(im('politique', 'Soudan du Sud: l\'état d\'urgence levé dans quatre États'), null);
  assert.strictEqual(im('economique', 'Opération d\'enlèvement des stocks résiduels de cacao'), null, 'sens marchand');
  assert.strictEqual(im('economique', 'La BRVM termine la semaine en hausse'), null);
  assert.strictEqual(im('securite', 'Attaque armée près de la frontière'), null, 'déjà dans la Vue Sûreté par sa catégorie');
});

test('la Vue Sûreté reçoit ces actus ; catégorie, niveau et cotation ne changent pas', () => {
  const a = { cat: 'economique', level: 'mod', title: 'Grève des agents des collectivités : Grand-Bassam à l’arrêt' };
  const avant = JSON.stringify(a);
  assert.strictEqual(noyau.correspondProfil(a, 'surete'), true);
  assert.strictEqual(noyau.correspondProfil(a, 'finance'), true, 'reste aussi dans la Vue Finance');
  assert.strictEqual(noyau.correspondProfil({ cat: 'economique', title: 'BRVM' }, 'surete'), false);
  assert.strictEqual(JSON.stringify(a), avant, 'l\'actu n\'est pas modifiée');
  assert.match(HTML, /'Impact sûreté : '\+im\.motif/, 'le motif est écrit sur la carte du Flux');
});

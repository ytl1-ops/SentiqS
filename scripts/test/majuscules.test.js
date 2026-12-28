'use strict';
const test = require('node:test');
const assert = require('node:assert');
const N = require('../../web/js/noyau.js');

test('un titre crié devient une phrase : noms et sigles gardés', () => {
  const liste = [
    { title: 'SOLIDARITÉ : LE DIRECTEUR GÉNÉRAL DE LA POLICE NATIONALE AU CHEVET DES FAMILLES DES POLICIERS TOMBÉS AU COURS DES ATTAQUES TERRORISTES' },
    { title: 'CÔTE D’IVOIRE : LA CEDEAO ET LE MINISTRE DIALLO À BOBO-DIOULASSO. UNE VISITE', analysis: 'Le ministre Diallo est arrivé à Bobo-Dioulasso pour une visite.' },
    { title: 'Attaque à Djibo : la CEDEAO condamne' },
  ];
  assert.equal(N.casserMajuscules(liste), 2);
  assert.equal(liste[0].title, 'Solidarité : le directeur général de la police nationale au chevet des familles des policiers tombés au cours des attaques terroristes');
  assert.equal(liste[1].title, 'Côte d’Ivoire : la CEDEAO et le ministre Diallo à Bobo-Dioulasso. Une visite');
  assert.equal(liste[2].title, 'Attaque à Djibo : la CEDEAO condamne');
});

test('seule la partie criée change ; un titre normal ne change pas', () => {
  assert.equal(N.enPhrase('Burkina Faso : COMMUNIQUÉ DU CONSEIL DES MINISTRES', new Map()), 'Burkina Faso : communiqué du conseil des ministres');
  for (const t of ['Mali : la CEDEAO et l’UEMOA saluent le FMI', 'ONU : RDC, PAM', 'مالي: هجوم']) assert.equal(N.enPhrase(t, new Map()), t);
});

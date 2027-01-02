'use strict';
// OODA (02/01/2027) : l'accueil dit quoi faire et ce qu'on ne sait pas.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../web/js', f), 'utf8');

test('l’accueil propose des actions tirées des incidents graves et nomme les pays sans actu', () => {
  const v3 = lire('v3.js');
  assert.ok(v3.includes('htmlDecider(actions, muets, calmes)'));
  assert.ok(v3.includes("a.level !== 'crit' && a.level !== 'high'"));
  assert.ok(v3.includes('Cela ne veut pas dire que c’est calme.'));
});
test('le point envoyé à l’équipe porte les mêmes actions', () => {
  const E = lire('envoi-equipe.js');
  for (const mot of ['À faire maintenant', 'What to do now', 'c.actions.forEach', "l.push([m.actions"]) assert.ok(E.includes(mot), mot);
});

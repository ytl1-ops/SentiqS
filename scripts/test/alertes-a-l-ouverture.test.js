// Écran Alertes dessiné seulement quand on l'ouvre (23/12/2026, YORO :
// « appli pas encore fluide pour les débits faibles ou pc à ram faible »).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const PAGE = fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');
const debut = PAGE.indexOf('async function recalcAlertes(');
const corps = PAGE.slice(debut, PAGE.indexOf('\n}\n', debut));

test('recalcAlertes calcule toujours mais ne dessine que si la vue est ouverte', () => {
  const garde = corps.indexOf("!moduleAffiche('alertes')");
  assert.ok(garde > 0, 'garde de vue absente');
  assert.ok(corps.indexOf('sauvegarderInstantanePublic(scores)') < garde, 'instantané public doit rester calculé');
  assert.ok(corps.indexOf('pushAlerteChangementToast') < garde, 'les changements de niveau doivent rester signalés');
  assert.ok(garde < corps.indexOf('grid.innerHTML'), 'la grille ne doit pas être écrite vue fermée');
  assert.ok(/saveAlertesState\(\);\s*return;/.test(corps.slice(garde)), 'les niveaux doivent rester enregistrés');
});

test('ouvrir l onglet Alertes relance le dessin', () => {
  assert.match(PAGE, /if \(name === 'alertes'\) recalcAlertes\(\);/);
});

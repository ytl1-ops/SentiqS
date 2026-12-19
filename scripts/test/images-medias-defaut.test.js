// Images des médias coupées par défaut à l'écran (19/12/2026, revue juridique).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'SentiqS_Web.html'), 'utf8');

test('les images et vidéos des médias sont coupées par défaut, rallumables', () => {
  const ligne = html.split('\n').find((l) => l.includes("cle: 'sentinel_aff_images'"));
  assert.ok(ligne, 'réglage introuvable');
  assert.match(ligne, /defaut: 'non'/);
  assert.match(ligne, /valeurs: \['oui', 'non'\]/);
});

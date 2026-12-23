// Sobriété professionnelle (19/12/2026) : YORO jugeait le rendu « générique IA ».
// Plus de halos qui dérivent, de reflet sur la barre, de bulle en dégradé, de robot.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/../../web/SentiqS_Web.html', 'utf8');

test('le thème sombre n\'a plus de halo animé ni de reflet sur la barre du haut', () => {
  assert.doesNotMatch(html, /@keyframes lueurDerive/);
  assert.doesNotMatch(html, /@keyframes reflet\{/);
  assert.match(html, /html\[data-theme="dark"\] body\{background-image:none !important/);
});
test('la bulle Veille active est un aplat, sans dégradé ni anneau', () => {
  const css = html.slice(html.indexOf('.louis-bulle{'), html.indexOf('.louis-bulle:focus-visible'));
  assert.ok(css.length > 50, 'tranche vide');
  assert.doesNotMatch(css, /gradient/);
  assert.doesNotMatch(css, /0 0 0 [45]px/);
  assert.doesNotMatch(html, /louisHalo/);
});
test('aucun robot ni « IA » décoratif dans le badge d\'analyse', () => {
  assert.doesNotMatch(html, /🤖/);
  assert.doesNotMatch(html, /'✓ IA : '/);
});
test('le survol ne recolore jamais la bordure gauche (gravité) d\'une carte', () => {
  const bloc = html.slice(html.indexOf('INDIGO ENCRE ET LUEUR'), html.indexOf('FENÊTRES ET NOTIFICATIONS — 15/11/2026'));
  assert.doesNotMatch(bloc, /\.art:hover\{[^}]*border-(left-)?color/);
});

test('FLASH INFO : lent, s\'arrête au pointeur, au clavier et au doigt, rouge gardé', () => {
  assert.match(html, /const vitessePxParSeconde = 28;/);
  assert.match(html, /\.flashinfo-piste:hover \.flashinfo-list,\.flashinfo-piste:focus-within \.flashinfo-list,\.flashinfo-piste\.fi-arret \.flashinfo-list\{animation-play-state:paused(!important)?\}/);
  assert.match(html, /initFlashInfoArret/);
  assert.match(html, /\.flashinfo-label\{background:var\(--r\);/);
  assert.doesNotMatch(html, /\.flashinfo-label\{background:var\(--sig\)/);
});

// 23/12/2026 (YORO : « les actu du flash ne s'arrêtent pas ») : un ruban vide
// au démarrage posait « animation: none » en ligne, ce qui figeait
// animation-play-state à running et annulait l'arrêt au survol pour toujours.
test('FLASH INFO : jamais « animation » en ligne sur le ruban', () => {
  const H = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');
  assert.doesNotMatch(H, /piste\.style\.animation\s*=/);
});

// Fermer une alerte d'un glissement — 19/12/2026.
//
// YORO : « Ferme les alertes en glissant vers la gauche ou vers le haut. »
// Le geste vaut pour toutes les cartes du conteneur de notifications (FLASH,
// ALERTE, carte groupée, offre de notifications, confirmations brèves). Il ne
// ferme que la carte glissée : la croix garde sa règle (pause de 30 min).
// Un glissement trop court ou vers la droite / le bas ne ferme rien, et le
// clic qui suit un glissement n'ouvre pas l'alerte.
const test = require('node:test');
const assert = require('node:assert');
const vm = require('node:vm');
const { HTML } = require('./_bac');

function corps(nom) {
  const i = HTML.indexOf('function ' + nom + '(');
  assert.ok(i > 0, nom + ' introuvable');
  return HTML.slice(i, HTML.indexOf('\n}\n', i) + 2);
}

test('sens du glissement : gauche ou haut ferment, le reste non', () => {
  const ctx = {};
  vm.runInNewContext(corps('sensGlissementAlerte') + ';this.f=sensGlissementAlerte;', ctx);
  const f = ctx.f;
  assert.strictEqual(f(-90, 5, 360), 'gauche');
  assert.strictEqual(f(-130, -20, 360), 'gauche');
  assert.strictEqual(f(4, -50, 360), 'haut');
  assert.strictEqual(f(-20, -60, 360), 'haut');
  assert.strictEqual(f(-30, 0, 360), null, 'trop court');
  assert.strictEqual(f(0, -20, 360), null, 'trop court');
  assert.strictEqual(f(120, 0, 360), null, 'vers la droite');
  assert.strictEqual(f(0, 90, 360), null, 'vers le bas');
});

test('le geste est branché sur le conteneur, suit le doigt et bloque le clic qui suit', () => {
  const g = corps('initGlisserAlertes');
  assert.match(g, /toastContainer/);
  assert.match(g, /pointerdown/);
  assert.match(g, /pointermove/);
  assert.match(g, /pointerup/);
  assert.match(g, /'click'[\s\S]*true\)/, 'le clic après un glissement est arrêté en phase de capture');
  assert.match(g, /dismissToast\(/, 'une alerte d\'actu se ferme par dismissToast, sans pause de 30 min');
  assert.doesNotMatch(g, /dismissToastManual/, 'glisser ne coupe pas les alertes pendant 30 min');
  assert.match(HTML, /initGlisserAlertes\(\)/);
  assert.match(HTML, /\.alerte-pop\{[^}]*touch-action:none/);
});

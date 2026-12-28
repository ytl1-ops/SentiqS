// Indigo encre (10/12/2026) : le fond change, les cinq couleurs de gravite non,
// et les effets restent coupes sous mouvement reduit.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/../../web/SentiqS_Web.html', 'utf8');
const sombre = html.slice(html.indexOf('html[data-theme="dark"]{\n  --bleu-txt'), html.indexOf('*{box-sizing:border-box'));
const bloc = html.slice(html.indexOf('INDIGO ENCRE ET LUEUR'), html.indexOf('FENÊTRES ET NOTIFICATIONS — 15/11/2026'));

test('le theme sombre porte le fond indigo eclairci (28/12/2026) et le champagne', () => {
  assert.match(sombre, /--page-bg:#171F3D/);
  assert.match(sombre, /--w:#242F58/);
  assert.match(sombre, /--sig:#EBD9A8/);
  assert.doesNotMatch(sombre, /#E6BA6E/, "l'ancien or ne doit plus etre dans le sombre");
});
test('les couleurs de gravite du sombre sont inchangees', () => {
  for (const c of ['--r:#F87171', '--a:#F3AB3D', '--g:#4ADE80', '--m:#D9A85C', '--j:#FDE047']) assert.ok(sombre.includes(c), c);
});
test('les effets sont composites, differes et coupes sous mouvement reduit', () => {
  assert.ok(bloc.length > 200, 'bloc introuvable');
  assert.match(bloc, /prefers-reduced-motion:reduce/);
  assert.match(bloc, /hover:hover\) and \(pointer:fine/);
  assert.doesNotMatch(bloc, /animation:[^;}]*(width|height|top|left)\b/);
  assert.doesNotMatch(bloc, /#(8B1A1A|7C4A00|78350F|CA8A04|0F4F2A|F87171|F3AB3D|4ADE80|D9A85C|FDE047)/i, 'aucune couleur de gravite dans le bloc');
});

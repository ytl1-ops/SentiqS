// Contre-audit du 10/12/2026 : la notification d'actu (renderToast) ecrivait
// l'adresse d'image du flux telle quelle dans un attribut src. Depuis le
// 19/12/2026 (fenêtres d'alerte « vue pro », règle presse), la carte ne montre
// plus aucune image : plus d'attribut src du tout.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/../../web/SentiqS_Web.html', 'utf8');
const debut = html.indexOf('async function renderToast(c)');
const corps = html.slice(debut, html.indexOf('\n}\n', debut));

test('la fenêtre d’alerte est bien trouvée', () => {
  assert.ok(debut > 0);
});
test('la fenêtre d’alerte n’écrit aucune image de média', () => {
  assert.doesNotMatch(corps, /<img/);
  assert.doesNotMatch(corps, /_media/);
  const mod = fs.readFileSync(__dirname + '/../../web/js/alertes-popup.js', 'utf8');
  assert.doesNotMatch(mod, /<img/);
});

// Contre-audit du 10/12/2026 : la notification d'actu (renderToast) ecrivait
// l'adresse d'image du flux telle quelle dans un attribut src. Une miniature
// « https://x/a.jpg" onerror="..." » sortait de l'attribut ; la CSP autorise
// les scripts en ligne. Le visuel des cartes passait deja par urlImageSure.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/../../web/SentiqS_Web.html', 'utf8');
const debut = html.indexOf('async function renderToast(a)');
const tranche = html.slice(debut, html.indexOf('</div>', html.indexOf('const vignette', debut)) + 200);

test('la tranche vise bien la vignette de la notification', () => {
  assert.ok(debut > 0 && /const vignette/.test(tranche) && /<img src=/.test(tranche));
});
test("la vignette de la notification n'ecrit que une adresse validee", () => {
  assert.match(tranche, /urlImageSure\(/);
  assert.doesNotMatch(tranche, /'<img src="'\s*\+\s*a\._media\.img/);
});

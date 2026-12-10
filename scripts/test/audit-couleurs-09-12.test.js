const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const html = fs.readFileSync(require('path').join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');

test('« Recalculer » ne porte plus un gris en dur de 2,15:1 sur le thème clair', () => {
  const i = html.indexOf('data-i18n="btn_recalculer"');
  const bouton = html.slice(html.lastIndexOf('<button', i), i);
  assert.ok(bouton.length > 50, 'tranche vide');
  assert.doesNotMatch(bouton, /color:#9CA3AF/);
  assert.match(bouton, /color:var\(--t2\)/);
});

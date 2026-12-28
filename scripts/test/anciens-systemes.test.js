// Anciens iPhone et Mac (28/12/2026, YORO : « l'appli ne fonctionne pas sur
// certains systèmes »). Safari avant 16.4 ne lit pas les « lookbehind » : une
// seule écriture de ce genre et toute la page reste blanche.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const web = path.join(__dirname, '..', '..', 'web');
const fichiers = [web, path.join(web, 'js')].flatMap((d) => fs.readdirSync(d).filter((f) => /\.(js|html)$/.test(f)).map((f) => path.join(d, f)));

test('aucune expression illisible par Safari avant 16.4', () => {
  const fautifs = fichiers.filter((f) => /\(\?<[=!]/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.basename(f));
  assert.deepStrictEqual(fautifs, []);
});

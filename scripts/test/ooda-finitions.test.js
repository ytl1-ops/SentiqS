'use strict';
// 01/01/2027 : finitions demandées par YORO (« Oui et finalise »).
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const HTML = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'SentiqS_Web.html'), 'utf8');

test('Alertes pays a sa carte dans Rapports et l\'Agenda se partage en message', () => {
  assert.match(HTML, /toggleShareMenuRapport\(event,'alertes'\)/);
  assert.match(HTML, /apercuRapport\('alertes'\)/);
  assert.match(HTML, /agenda:\s+\{ formats: \['texte','excel'\] \}/);
});

test('une pièce de théâtre n\'est pas un fait critique, une fusillade sur scène le reste', () => {
  const ligne = (n) => HTML.match(new RegExp('const ' + n + ' = (/.*/);'))[1];
  const S = eval(ligne('SPECTACLE_RE')), A = eval(ligne('ATTEINTE_RE'));
  const ecarte = (t) => S.test(t) && !A.test(t);
  assert.ok(ecarte('les enfants kidnappes de borno, on vous le rappelle sur scene'));
  assert.ok(!ecarte('un chanteur abattu sur scene'));
  assert.ok(!ecarte('des hommes armes enlevent des enfants a borno'));
});

test('un export qui échoue n\'envoie pas le document précédent', () => {
  const i = HTML.indexOf('async function _envoyerRapportCanalInterne(');
  const f = HTML.slice(i, HTML.indexOf('await exportWord(type)', i));
  assert.match(f, /_dernierDocGenere = null;/);
});

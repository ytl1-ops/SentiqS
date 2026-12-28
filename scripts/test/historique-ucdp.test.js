'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { lireCsv, cumulateur, PAYS } = require('../historique-ucdp.js');

test('UCDP : décompte depuis 2015, sans doublon, CSV à guillemets', () => {
  const c = cumulateur(2026);
  lireCsv('id,year,country,type_of_violence,best,adm_1,latitude,longitude,date_start,note\n'
    + '1,2014,Mali,1,5,Gao state,16.27,0.05,2014-02-01,x\n'
    + '2,2015,Mali,1,4,Gao state,16.27,0.05,2015-03-01,"a, b\nc"\n'
    + '2,2015,Mali,1,4,Gao state,16.27,0.05,2015-03-01,x\n'
    + '3,2026,Mali,3,10,Mopti region,14.5,-4.2,2026-09-02,x\n', c.ajouter);
  const ml = c.bilan().ML;
  assert.deepStrictEqual(ml.annees, { 2015: [1, 4], 2026: [1, 10] });
  assert.deepStrictEqual(ml.regions, [['Mopti', 1, 10], ['Gao', 1, 4]]);
  assert.strictEqual(ml.dernier, '2026-09-02');
  assert.deepStrictEqual(ml.mois, { '2026-09': [1, 10] });
  assert.strictEqual(ml.points.length, 1);
  assert.strictEqual(ml.pointsAn.length, 1);
  assert.strictEqual(Object.keys(PAYS).length, 54);
});

// Word et PowerPoint sans entrées « dossier » (contrôle du 27/12/2026) : des
// services en ligne peuvent refuser une archive qui en contient.
const test = require('node:test');
const assert = require('node:assert');
const { HTML } = require('./_bac');

const debut = HTML.indexOf('async function sansDossiersZip');
const fin = HTML.indexOf('function nettoyerBibliotheque');
const sansDossiersZip = new Function(HTML.slice(debut, fin) + 'return sansDossiersZip;')();
const ZIP = Buffer.from('UEsDBBQAAAAAAPWWm10AAAAAAAAAAAAAAAAFAAAAd29yZC9QSwMEFAAAAAgA9ZabXYbOUxIQAAAADgAAABEAAAB3b3JkL2RvY3VtZW50LnhtbLNJtEvKz8vKLy2y0U+0AwBQSwMEFAAAAAAA9ZabXQAAAAAAAAAAAAAAAAkAAABkb2NQcm9wcy9QSwMEFAAAAAAA9ZabXU99PBsEAAAABAAAABMAAABbQ29udGVudF9UeXBlc10ueG1sPHQvPlBLAQIUAxQAAAAAAPWWm10AAAAAAAAAAAAAAAAFAAAAAAAAAAAAEAD9QQAAAAB3b3JkL1BLAQIUAxQAAAAIAPWWm12GzlMSEAAAAA4AAAARAAAAAAAAAAAAAACAASMAAAB3b3JkL2RvY3VtZW50LnhtbFBLAQIUAxQAAAAAAPWWm10AAAAAAAAAAAAAAAAJAAAAAAAAAAAAEAD9QWIAAABkb2NQcm9wcy9QSwECFAMUAAAAAAD1lptdT308GwQAAAAEAAAAEwAAAAAAAAAAAAAAgAGJAAAAW0NvbnRlbnRfVHlwZXNdLnhtbFBLBQYAAAAABAAEAOoAAAC+AAAAAAA=', 'base64');

// Noms lus dans l'index de l'archive, avec l'adresse de chaque entrée.
function lire(o) {
  const v = new DataView(o.buffer, o.byteOffset, o.length);
  let f = o.length - 22;
  while (v.getUint32(f, true) !== 0x06054b50) f--;
  const liste = [];
  for (let i = 0, p = v.getUint32(f + 16, true); i < v.getUint16(f + 10, true); i++) {
    const n = v.getUint16(p + 28, true), pos = v.getUint32(p + 42, true);
    liste.push({ nom: Buffer.from(o.subarray(p + 46, p + 46 + n)).toString(), entete: v.getUint32(pos, true) });
    p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return liste;
}

test('fichiers Office : les dossiers sont retirés et les adresses restent justes', async () => {
  const propre = new Uint8Array(await (await sansDossiersZip(new Blob([ZIP]))).arrayBuffer());
  const entrees = lire(propre);
  assert.deepStrictEqual(entrees.map((e) => e.nom), ['word/document.xml', '[Content_Types].xml']);
  assert.ok(entrees.every((e) => e.entete === 0x04034b50));
});

test('fichiers Office : un fichier qui n’est pas une archive est rendu tel quel', async () => {
  const b = new Blob(['pas une archive']);
  assert.strictEqual(await sansDossiersZip(b), b);
});

// Fuite du 23/12/2026 : un échec SMTP publiait le mot de passe (base64) dans
// le journal public du service d'envoi.
const { test } = require('node:test');
const assert = require('node:assert');
const { envoyer } = require('../lib/smtp.js');
const { nettoyer } = require('../lib/identifiants-envoi.js');

function faux(reponses) {
  let recevoir;
  const suivant = () => setImmediate(() => recevoir(Buffer.from(reponses.shift() + '\r\n')));
  return {
    on(e, f) { if (e === 'data') { recevoir = f; suivant(); } },
    removeListener() {}, setTimeout() {}, end() {}, destroy() {},
    write() { suivant(); },
  };
}

test('un mot de passe refusé n\'apparaît jamais dans l\'erreur', async () => {
  const motDePasse = 'secret-de-test';
  const b64 = Buffer.from(motDePasse).toString('base64');
  const socket = faux(['220 ok', '250 ok', '334 user', '334 pass', '534 5.7.9 Application-specific password required']);
  await assert.rejects(
    envoyer({ hote: 'smtp.example.com', port: 465, utilisateur: 'a@b.c', motDePasse, expediteur: 'a@b.c' }, [], { connecter: async () => socket }),
    (e) => !e.message.includes(b64) && /après identification/.test(e.message) && /mot de passe d'application/.test(e.message));
});

test('les anciens messages enregistrés sont nettoyés', () => {
  const b64 = Buffer.from('secret-de-test').toString('base64');
  assert.ok(!nettoyer('SMTP 534 après ' + b64 + ' : refus').includes(b64));
  assert.ok(!nettoyer('x ' + b64, 'secret-de-test').includes(b64));
  assert.strictEqual(nettoyer('SMTP 550 après RCPT : inconnu'), 'SMTP 550 après RCPT : inconnu');
});

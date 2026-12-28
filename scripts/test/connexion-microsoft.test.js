'use strict';
// « Continuer avec Microsoft » : caché tant que le fournisseur n'est pas
// configuré, et un refus de l'organisation dit clairement quoi faire.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const lire = (...p) => fs.readFileSync(path.join(__dirname, '..', '..', ...p), 'utf8');
const html = lire('web', 'SentiqS_Web.html');

test('le bouton Microsoft est caché par défaut', () => {
  assert.match(html, /id="msBtn" style="display:none"/);
  assert.match(html, /CONNEXION_MICROSOFT !== 'undefined' && CONNEXION_MICROSOFT/);
  assert.match(lire('web', 'js', 'firebase-config.js'), /var CONNEXION_MICROSOFT = false;/);
  assert.match(lire('web', 'js', 'firebase.js'), /new fb\.auth\.OAuthProvider\('microsoft\.com'\)/);
});

test('chaque refus Microsoft a son message', () => {
  const d = html.indexOf('function messageErreurMicrosoft');
  const ctx = { t: (k) => k, estErreurReseau: (e) => /network/.test(e.code || '') };
  vm.createContext(ctx);
  vm.runInContext(html.slice(d, html.indexOf('async function connexionMicrosoft', d)) + '\nthis.m = messageErreurMicrosoft;', ctx);
  assert.strictEqual(ctx.m({ code: 'auth/account-exists-with-different-credential' }), 'ms_compte');
  assert.strictEqual(ctx.m({ code: 'auth/invalid-credential', detail: 'AADSTS65001: consent required' }), 'ms_admin');
  assert.strictEqual(ctx.m({ code: 'auth/popup-closed-by-user', message: 'Popup closed' }), 'ms_ferme');
  assert.strictEqual(ctx.m({ code: 'auth/network-request-failed' }), 'err_reseau');
  assert.strictEqual(ctx.m({ code: 'auth/internal-error' }), 'ms_err (auth/internal-error)');
});

// Préparation de l'envoi au Play Store (18/12/2026) : l'appli Android ne doit
// inviter à aucun achat hors de Google Play, la synthèse ne doit plus afficher
// « 0 sources actives » à un client qui lit le cache partagé, et la fiche
// respecte les limites de la Play Console.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { tranche } = require('./_bac');

function i18nAvec(android) {
  const corps = tranche('const I18N = {', 'function t(cle)');
  const ctx = { window: { APPLI_ANDROID: android } };
  vm.createContext(ctx);
  vm.runInContext(corps.replace('const I18N = {', 'this.I18N = {').replace(/\bI18N\.(fr|en)\b/g, 'this.I18N.$1'), ctx);
  return ctx.I18N;
}

test('appli Android : plus d\'invitation à passer à un plan payant', () => {
  const site = i18nAvec(false); const appli = i18nAvec(true);
  assert.match(site.fr.err_trial_expired, /plan payant/, 'le site garde son texte');
  for (const lg of ['fr', 'en']) {
    for (const cle of ['register_trial_post', 'err_trial_expired']) {
      assert.doesNotMatch(appli[lg][cle], /plan payant|paid plan/i, lg + '.' + cle);
    }
  }
});

test('synthèse : les sources comptées sont celles qui ont publié, pas les flux lus par l\'appareil', () => {
  const corps = tranche("  const crit=perimetre.filter(a=>a.level==='crit').length;", "document.getElementById('sySrc')");
  const code = corps.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
  assert.doesNotMatch(code, /SRC_ST/, 'SRC_ST est vide chez un client qui lit le cache');
  assert.match(corps, /perimetre\.map\(a=>a\.primary\)/);
});

test('fiche Play Store : nom ≤ 30, description courte ≤ 80, longue ≤ 4000, aucun mot d\'achat', () => {
  const f = fs.readFileSync(path.join(__dirname, '..', '..', 'store', 'play', 'fiche.md'), 'utf8');
  const apres = (lib) => f.split(lib)[1].split('\n').find((l) => l.trim() && !l.startsWith('**')).trim();
  assert.ok(apres('**Nom de l\'application**').length <= 30);
  assert.ok(apres('**Description courte**').length <= 80);
  const longue = f.split('```text\n')[1].split('\n```')[0];
  assert.ok(longue.length <= 4000);
  assert.doesNotMatch(longue, /abonnement|prix|tarif|€|FCFA/i);
  for (const c of ['1-dashboard', '2-alertes', '3-analyse', '4-rapports']) {
    assert.ok(fs.existsSync(path.join(__dirname, '..', '..', 'store', 'play', 'captures', c + '.png')), c);
  }
});

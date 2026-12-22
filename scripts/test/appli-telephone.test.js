// Une appli sur téléphone — 22/12/2026.
//
// Capture de YORO : sur son téléphone, le rail d'ordinateur prenait la moitié
// de l'écran et le tableau de bord se tassait dans l'autre moitié, mots
// coupés. Cause : l'appareil avait gardé le format « Web » (Paramètres >
// Affichage), qui s'imposait quelle que soit la largeur. Ces gardes exigent
// qu'un écran de 760 px ou moins reste un téléphone, et que le téléphone se
// manie comme une appli (barre de navigation en bas).
const test = require('node:test');
const assert = require('node:assert');
const vm = require('node:vm');
const { HTML, tranche } = require('./_bac');

function bacAffichage(stocke, largeur) {
  const classes = new Set();
  const ctx = {
    console, window: { innerWidth: largeur }, LANG: 'fr',
    localStorage: { getItem: (k) => (k in stocke ? stocke[k] : null), setItem: (k, v) => { stocke[k] = String(v); } },
    document: {
      documentElement: { classList: { add: (c) => classes.add(c), remove: (...c) => c.forEach((x) => classes.delete(x)), contains: (c) => classes.has(c) } },
      querySelectorAll: () => [], getElementById: () => null,
    },
  };
  vm.createContext(ctx);
  vm.runInContext('const MODES_AFFICHAGE = [\'auto\', \'web\', \'tablette\', \'mobile\'];\n' + tranche('function setDisplayMode(mode) {', '// détecteLangue(texte)'), ctx);
  ctx._classes = classes;
  return ctx;
}

test('sur un téléphone, le format « Web » gardé par l appareil ne s impose plus', () => {
  for (const mode of ['web', 'tablette']) {
    const tel = bacAffichage({ sentinel_display_mode: mode }, 412);
    assert.ok(!tel._classes.has('force-' + mode), mode + ' ne doit pas s appliquer à 412 px');
    assert.ok(tel._classes.has('appli-tel'), 'un écran de 412 px est un téléphone');
  }
  const pc = bacAffichage({ sentinel_display_mode: 'web' }, 1440);
  assert.ok(pc._classes.has('force-web'), 'sur grand écran le choix « Web » reste respecté');
  assert.ok(!pc._classes.has('appli-tel'));
  const force = bacAffichage({ sentinel_display_mode: 'mobile' }, 1440);
  assert.ok(force._classes.has('appli-tel'), 'le format « Mobile » imposé donne l appli');
});

test('la classe appli-tel est posée dans l en-tête, avant le corps de la page', () => {
  const i = HTML.search(/^<body/m);
  const tete = HTML.slice(0, i);
  const script = tete.slice(tete.indexOf('// Appli sur téléphone (22/12/2026, voir CLAUDE.md)'));
  assert.ok(tete.includes('// Appli sur téléphone (22/12/2026, voir CLAUDE.md)'), 'script d en-tête introuvable');
  const src = script.slice(0, script.indexOf('</script>'));
  const lancer = (stocke, largeur) => {
    const classes = new Set();
    vm.runInNewContext(src, { window: { innerWidth: largeur }, localStorage: { getItem: (k) => stocke[k] ?? null }, document: { documentElement: { classList: { add: (c) => classes.add(c) } } } });
    return classes.has('appli-tel');
  };
  assert.strictEqual(lancer({ sentinel_display_mode: 'web' }, 390), true);
  assert.strictEqual(lancer({}, 1280), false);
  assert.strictEqual(lancer({ sentinel_display_mode: 'mobile' }, 1280), true);
});

test('la barre du bas mène aux vrais modules, et ne se montre que sur téléphone', () => {
  const nav = tranche('<nav class="barre-bas" id="barreBas"', '</nav>');
  const feuille = tranche('<div class="feuille-plus" id="feuillePlus"', '<div class="stbar">');
  const vues = [...(nav + feuille).matchAll(/data-vue="([a-z]+)"/g)].map((m) => m[1]).filter((v) => v !== 'plus');
  assert.ok(vues.length >= 8, 'modules dans la barre et la feuille : ' + vues.length);
  for (const v of vues) assert.ok(HTML.includes('class="ntab') && HTML.includes('data-view="' + v + '"'), 'onglet absent : ' + v);
  assert.match(HTML, /\.barre-bas,\.feuille-plus\{display:none\}/, 'masquée par défaut (ordinateur, tablette)');
  assert.match(HTML, /html\.appli-tel \.barre-bas\{display:flex;position:fixed/);
  assert.match(HTML, /html\.appli-tel \.nav-wrap\{display:none !important\}/, 'plus de rangée d onglets en haut sur téléphone');
});

test('sur téléphone, changer de module change d écran, sans fenêtre posée par-dessus', () => {
  const f = tranche('function ouvrirModulePleinEcran(name, el) {', 'function fermerModulePleinEcran()');
  const i = f.indexOf("classList.contains('appli-tel')");
  assert.ok(i > 0 && i < f.indexOf('createElement'), 'le téléphone doit sortir avant de créer la fenêtre plein écran');
  assert.match(tranche('function switchView(name,el){', '// ── Module en plein ecran'), /majBarreBas\(name\)/, 'la barre du bas suit le module affiché');
});

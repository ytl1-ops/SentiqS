// Page de garde (web/js/intro.js) : quand l'animation joue, quand elle s'efface,
// et surtout qu'elle ne peut jamais bloquer l'accès à la connexion.
//
// Le module est à injection d'environnement : on le teste ici avec un faux DOM
// minimal, sans navigateur. La lecture réelle (codec, plein écran, enchaînement
// accueil → connexion dans un même onglet) est vérifiée à part avec Playwright —
// voir la section « Page de garde » de CLAUDE.md.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const Intro = require('../../web/js/intro.js');

function elem(tag) {
  const classes = new Set(), ecouteurs = {};
  return {
    tagName: tag || 'DIV', inert: false, classes,
    classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c), contains: (c) => classes.has(c) },
    addEventListener(t, f) { (ecouteurs[t] = ecouteurs[t] || []).push(f); },
    removeEventListener(t, f) { ecouteurs[t] = (ecouteurs[t] || []).filter((x) => x !== f); },
    emettre(t, e) { (ecouteurs[t] || []).slice().forEach((f) => f(e)); },
    nbEcouteurs(t) { return (ecouteurs[t] || []).length; },
    querySelectorAll() { return []; },
    focus() { this.focused = true; }, blur() { this.focused = false; },
  };
}

// Un « document » avec un overlay, un voisin à rendre inerte et un script à ignorer.
function decor(opts = {}) {
  const doc = elem('DOC');
  doc.documentElement = elem('HTML');
  doc.readyState = opts.readyState || 'complete';
  doc.activeElement = null;
  const overlay = elem('DIV'); overlay.classes.add('hidden');
  const principal = elem('MAIN'), script = elem('SCRIPT');
  overlay.ownerDocument = doc;
  overlay.parentNode = { children: [overlay, principal, script] };
  const video = elem('VIDEO');
  video.joue = 0; video.pauses = 0;
  video.play = () => { video.joue++; return opts.refus ? Promise.reject(new Error('NotAllowedError'))
    : (opts.suspendu ? new Promise(() => {}) : Promise.resolve()); };
  video.pause = () => { video.pauses++; };
  const skip = elem('BUTTON');
  return { doc, overlay, principal, script, video, skip, els: { overlay, video, skip } };
}

function stockage(valeur) {
  const m = new Map(valeur ? [[Intro.CLE, valeur]] : []);
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, v); }, m };
}
const env = (o = {}) => Object.assign({ stockage: stockage(), mouvementReduit: false, connexionLente: false,
  hash: '', referrer: '', origine: 'https://ytl1-ops.github.io' }, o);

test('raisonDeSaut : joue seulement quand rien ne s\'y oppose', () => {
  assert.equal(Intro.raisonDeSaut(env()), null);
  assert.equal(Intro.raisonDeSaut(env({ stockage: stockage('1') })), 'deja-vue');
  assert.equal(Intro.raisonDeSaut(env({ stockage: null })), 'stockage');
  assert.equal(Intro.raisonDeSaut(env({ stockage: { getItem() { throw new Error('refusé'); } } })), 'stockage');
  assert.equal(Intro.raisonDeSaut(env({ mouvementReduit: true })), 'mouvement-reduit');
  assert.equal(Intro.raisonDeSaut(env({ connexionLente: true })), 'connexion-lente');
});

test('raisonDeSaut : un lien profond ou une navigation interne n\'est pas une arrivée (accueil seulement)', () => {
  const lien = env({ hash: '#tarifs' }), interne = env({ referrer: 'https://ytl1-ops.github.io/SentiqS/pays/ghana.html' });
  assert.equal(Intro.raisonDeSaut(lien), null, 'sans l\'option, l\'ancre ne compte pas (écran de connexion)');
  assert.equal(Intro.raisonDeSaut(lien, { ignorerNavigationInterne: true }), 'ancre');
  assert.equal(Intro.raisonDeSaut(interne, { ignorerNavigationInterne: true }), 'navigation-interne');
  assert.equal(Intro.raisonDeSaut(env({ referrer: 'https://www.google.com/' }), { ignorerNavigationInterne: true }), null);
  assert.equal(Intro.raisonDeSaut(env({ hash: '#' }), { ignorerNavigationInterne: true }), null);
});

test('envNavigateur : tolère un sessionStorage qui lève, lit économiseur de données et 2G', () => {
  const base = { matchMedia: () => ({ matches: false }), location: { hash: '', origin: 'https://x.test' }, document: { referrer: '' } };
  const refuse = Object.defineProperty(Object.assign({}, base), 'sessionStorage', { get() { throw new Error('SecurityError'); } });
  assert.equal(Intro.envNavigateur(refuse).stockage, null);
  assert.equal(Intro.raisonDeSaut(Intro.envNavigateur(refuse)), 'stockage');
  const eco = Object.assign({}, base, { sessionStorage: stockage(), navigator: { connection: { saveData: true, effectiveType: '4g' } } });
  assert.equal(Intro.envNavigateur(eco).connexionLente, true);
  const lente = Object.assign({}, base, { sessionStorage: stockage(), navigator: { connection: { saveData: false, effectiveType: 'slow-2g' } } });
  assert.equal(Intro.envNavigateur(lente).connexionLente, true);
  const bonne = Object.assign({}, base, { sessionStorage: stockage(), navigator: { connection: { saveData: false, effectiveType: '4g' } } });
  assert.equal(Intro.envNavigateur(bonne).connexionLente, false);
  const reduit = Object.assign({}, base, { sessionStorage: stockage(), matchMedia: () => ({ matches: true }) });
  assert.equal(Intro.envNavigateur(reduit).mouvementReduit, true);
});

test('lancer : affiche, rend le reste inerte (sauf les scripts), puis tout rend à la fin', () => {
  const d = decor(), e = env(), fins = [];
  assert.equal(Intro.lancer(d.els, { env: e, onFin: (m) => fins.push(m) }), true);
  assert.equal(d.overlay.classes.has('hidden'), false, 'overlay visible');
  assert.equal(d.doc.documentElement.classes.has('intro-actif'), true);
  assert.equal(d.principal.inert, true, 'le contenu est inerte pendant la lecture');
  assert.equal(d.script.inert, false, 'les scripts ne sont pas touchés');
  assert.equal(d.overlay.inert, false);
  assert.equal(d.video.joue, 1);
  assert.equal(d.skip.focused, true, 'focus sur Passer');
  assert.deepEqual(fins, []);
  d.video.emettre('ended');
  assert.deepEqual(fins, ['terminee']);
  assert.equal(d.overlay.classes.has('hidden'), true);
  assert.equal(d.doc.documentElement.classes.has('intro-actif'), false);
  assert.equal(d.principal.inert, false, 'inertie levée');
  assert.equal(e.stockage.m.get(Intro.CLE), '1', 'drapeau de session posé');
  assert.ok(d.video.pauses >= 1);
});

test('lancer : Passer et Échap arrêtent l\'animation, une seule fois', () => {
  for (const [declencheur, cible] of [['click', 'skip'], ['keydown', 'doc']]) {
    const d = decor(), fins = [];
    Intro.lancer(d.els, { env: env(), onFin: (m) => fins.push(m) });
    d[cible].emettre(declencheur, { key: 'Escape' });
    d.video.emettre('ended'); d.skip.emettre('click'); d.doc.emettre('keydown', { key: 'Escape' });
    assert.deepEqual(fins, ['passee'], declencheur);
  }
  const d = decor(), fins = [];
  Intro.lancer(d.els, { env: env(), onFin: (m) => fins.push(m) });
  d.doc.emettre('keydown', { key: 'Tab' });
  assert.deepEqual(fins, [], 'une autre touche n\'arrête rien');
});

test('lancer : nettoie ses écouteurs (aucune fuite après la fin)', () => {
  const d = decor();
  Intro.lancer(d.els, { env: env() });
  assert.ok(d.doc.nbEcouteurs('keydown') >= 1 && d.skip.nbEcouteurs('click') === 1);
  d.skip.emettre('click');
  assert.equal(d.doc.nbEcouteurs('keydown'), 0);
  assert.equal(d.skip.nbEcouteurs('click'), 0);
  assert.equal(d.video.nbEcouteurs('ended'), 0);
});

test('lancer : lecture refusée → on ouvre directement, sans bloquer', async () => {
  const d = decor({ refus: true }), fins = [], e = env();
  Intro.lancer(d.els, { env: e, onFin: (m) => fins.push(m) });
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(fins, ['autoplay-refuse']);
  assert.equal(d.overlay.classes.has('hidden'), true);
  assert.equal(d.principal.inert, false);
  assert.equal(e.stockage.m.get(Intro.CLE), '1', 'pas de nouvelle tentative dans cet onglet');
});

test('lancer : démarrage trop lent → abandon après le délai', async () => {
  const d = decor({ suspendu: true }), fins = [];
  Intro.lancer(d.els, { env: env(), delaiMs: 20, onFin: (m) => fins.push(m) });
  assert.deepEqual(fins, []);
  await new Promise((r) => setTimeout(r, 60));
  assert.deepEqual(fins, ['delai']);
  assert.equal(d.principal.inert, false);
});

test('lancer : « playing » désamorce le délai (une vidéo qui démarre n\'est pas coupée)', async () => {
  const d = decor({ suspendu: true }), fins = [];
  Intro.lancer(d.els, { env: env(), delaiMs: 20, onFin: (m) => fins.push(m) });
  d.video.emettre('playing');
  await new Promise((r) => setTimeout(r, 60));
  assert.deepEqual(fins, []);
  d.video.emettre('ended');
  assert.deepEqual(fins, ['terminee']);
});

test('lancer : fichier illisible → abandon', () => {
  const d = decor(), fins = [];
  Intro.lancer(d.els, { env: env(), onFin: (m) => fins.push(m) });
  d.video.emettre('error');
  assert.deepEqual(fins, ['erreur']);
});

test('lancer : motifs de saut → rien n\'est affiché ni lu, onFin prévient quand même', () => {
  const cas = [
    [{ stockage: stockage('1') }, 'deja-vue'], [{ mouvementReduit: true }, 'mouvement-reduit'],
    [{ connexionLente: true }, 'connexion-lente'], [{ stockage: null }, 'stockage'],
  ];
  for (const [surcharge, motif] of cas) {
    const d = decor(), fins = [], e = env(surcharge);
    assert.equal(Intro.lancer(d.els, { env: e, onFin: (m) => fins.push(m) }), false, motif);
    assert.deepEqual(fins, [motif]);
    assert.equal(d.video.joue, 0, motif + ' : aucune lecture');
    assert.equal(d.overlay.classes.has('hidden'), true, motif + ' : overlay masqué');
    assert.equal(d.principal.inert, false);
    if (e.stockage && motif !== 'deja-vue') assert.equal(e.stockage.m.has(Intro.CLE), false, motif + ' : drapeau non posé');
  }
});

test('lancer : éléments absents → on ne casse rien', () => {
  const fins = [];
  assert.equal(Intro.lancer({ overlay: null, video: null }, { env: env(), onFin: (m) => fins.push(m) }), false);
  assert.deepEqual(fins, ['absente']);
  assert.doesNotThrow(() => Intro.lancer(undefined, { env: env() }));
});

test('lancer : sur la page d\'accueil les voisins arrivent après le lancement', () => {
  const d = decor({ readyState: 'loading' }), fins = [];
  d.overlay.parentNode.children.length = 1; // seul l'overlay est analysé pour l'instant
  Intro.lancer(d.els, { env: env(), onFin: (m) => fins.push(m) });
  const tardif = elem('SECTION');
  d.overlay.parentNode.children.push(tardif);
  d.doc.emettre('DOMContentLoaded');
  assert.equal(tardif.inert, true, 'le contenu analysé plus tard est lui aussi inerte');
  d.skip.emettre('click');
  assert.equal(tardif.inert, false);
});

test('l\'enchaînement accueil → connexion partage le même drapeau de session', () => {
  const partage = stockage();
  const accueil = decor(), connexion = decor();
  Intro.lancer(accueil.els, { env: env({ stockage: partage }) });
  accueil.skip.emettre('click');
  const fins = [];
  assert.equal(Intro.lancer(connexion.els, { env: env({ stockage: partage }), onFin: (m) => fins.push(m) }), false);
  assert.deepEqual(fins, ['deja-vue']);
  assert.equal(connexion.video.joue, 0);
});

test('câblage des deux pages : même module, mêmes identifiants, aucune dépendance bloquante', () => {
  const racine = path.join(__dirname, '..', '..', 'web');
  const accueil = fs.readFileSync(path.join(racine, 'index.html'), 'utf8');
  const appli = fs.readFileSync(path.join(racine, 'SentiqS_Web.html'), 'utf8');
  for (const [nom, html] of [['index.html', accueil], ['SentiqS_Web.html', appli]]) {
    assert.match(html, /<script src="js\/intro\.js"><\/script>/, nom + ' charge js/intro.js');
    assert.match(html, /id="introVideoOverlay"[^>]*role="dialog"[^>]*aria-modal="true"[^>]*aria-label="[^"]+"/, nom + ' : overlay nommé');
    assert.match(html, /<video id="introVideoEl"[^>]*preload="none"[^>]*aria-hidden="true"/, nom + ' : la vidéo ne se télécharge qu\'à la lecture');
    assert.match(html, /id="introVideoSkip"/, nom + ' : bouton Passer');
  }
  // L'accueil : le diaporama des capitales ne télécharge que sa première
  // image avec la page ; les autres attendent la fin de l'intro (data-src).
  const diapos = [...accueil.matchAll(/<img class="diapo"([^>]*)>/g)].map((m) => m[1]);
  assert.ok(diapos.length >= 4, 'au moins quatre capitales');
  assert.match(diapos[0], /(^|\s)src="assets\/capitales\//);
  diapos.slice(1).forEach((d) => { assert.match(d, /data-src="assets\/capitales\//); assert.doesNotMatch(d, /(^|\s)src=/); });
  assert.doesNotMatch(accueil, /<video[^>]*class="scene-video"/, 'plus de vidéo de décor');
  // L'appli : plus de logique dupliquée, uniquement l'appel au module.
  assert.match(appli, /SentiqIntro\.lancer\(/);
  assert.doesNotMatch(appli, /sessionStorage\.getItem\('sentinel_intro_vue'\)/, 'plus de seconde copie de la logique');
});

test('l\'animation et le décor de l\'accueil restent légers, sans piste audio inutile', () => {
  const dossier = path.join(__dirname, '..', '..', 'web', 'assets');
  // Le décor vidéo de l'accueil (1,96 Mo) a cédé la place, le 20/10/2026,
  // aux photos de capitales de nuit : plafond sur leur poids total.
  const capitales = fs.readdirSync(path.join(dossier, 'capitales')).filter((f) => f.endsWith('.webp'))
    .reduce((t, f) => t + fs.statSync(path.join(dossier, 'capitales', f)).size, 0);
  assert.ok(capitales > 0 && capitales <= 6e5, `capitales : ${(capitales / 1e6).toFixed(2)} Mo > hors bornes (0 à 0,6 Mo)`);
  // 15/11/2026 : quatre variantes (portrait / paysage × AV1 / H.264). Un
  // navigateur n'en télécharge qu'une ; aucune ne doit dépasser l'ancienne
  // vidéo unique (0,77 Mo), et l'AV1 doit rester nettement plus léger.
  const plafonds = { 'intro-sentiqs.mp4': 0.78e6, 'intro-sentiqs-portrait.mp4': 0.78e6,
    'intro-sentiqs.webm': 0.6e6, 'intro-sentiqs-portrait.webm': 0.6e6 };
  for (const [f, max] of Object.entries(plafonds)) {
    const taille = fs.statSync(path.join(dossier, f)).size;
    assert.ok(taille <= max, `${f} : ${(taille / 1e6).toFixed(2)} Mo > plafond ${(max / 1e6).toFixed(2)} Mo`);
    // Pas de piste audio : l'élément est « muted », l'AAC ne servait à rien (~0,3 Mo).
    const octets = fs.readFileSync(path.join(dossier, f));
    assert.equal(octets.includes(Buffer.from('soun')) || octets.includes(Buffer.from('A_OPUS')) || octets.includes(Buffer.from('A_VORBIS')),
      false, f + ' ne doit pas contenir de piste audio');
  }
  assert.equal(fs.existsSync(path.join(dossier, 'intro-sentiqs-poster.jpg')), false,
    'plus d\'affiche : la vidéo apparaît en fondu depuis le noir, l\'affiche ne servait plus');
});

test('page d accueil : chaque photo du diaporama est creditee, et le pont d Abidjan alterne avec les capitales', () => {
  const accueil = fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'index.html'), 'utf8');
  const fichiers = [...accueil.matchAll(/<img class="diapo"[^>]*?(?:data-)?src="assets\/capitales\/([^"]+)\.webp"/g)].map((m) => m[1]);
  const legendes = [...accueil.matchAll(/<span class="diapo-legende"/g)].length;
  assert.strictEqual(legendes, fichiers.length, 'une legende par photo');
  const credits = accueil.slice(accueil.indexOf('id="credits-photos"'));
  const json = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'web', 'assets', 'capitales', 'credits.json'), 'utf8')).map((c) => c.fichier);
  fichiers.forEach((f) => assert.ok(json.includes('assets/capitales/' + f + '.webp'), f + ' absent de credits.json'));
  assert.strictEqual((credits.match(/image redimensionnée/g) || []).length >= fichiers.length, true, 'un credit en pied de page par photo');
  const pont = fichiers.map((f) => /^pont-haubans/.test(f));
  assert.ok(pont.filter(Boolean).length >= 3, 'le pont a haubans est dans la rotation');
  for (let i = 1; i < pont.length; i++) assert.ok(!(pont[i] && pont[i - 1]), 'deux vues du pont de suite : ' + fichiers[i]);
  // Les vues de jour sont assombries : le titre est mesure sur les pixels.
  fichiers.forEach((f, i) => { if (pont[i]) assert.match(accueil, new RegExp('data-diurne data-src="assets/capitales/' + f + '\\.webp"')); });
});

// ── 21/10/2026 : sortie en fondu et barre de progression ─────────────────────
test('lancer : avec « fondu », l\'overlay s\'efface en douceur puis se masque, et le reste de la page est libéré tout de suite', () => {
  const d = decor(), fins = [];
  const reels = global.setTimeout; const attentes = [];
  global.setTimeout = (f, ms) => { attentes.push([f, ms]); return attentes.length; };
  try {
    Intro.lancer(d.els, { env: env(), fondu: 500, onFin: (m) => fins.push(m) });
    attentes.length = 0; // on ignore le minuteur de démarrage
    d.video.emettre('ended');
  } finally { global.setTimeout = reels; }
  assert.deepEqual(fins, ['terminee']);
  assert.equal(d.overlay.classes.has('intro-sortie'), true, 'fondu enclenché');
  assert.equal(d.overlay.classes.has('hidden'), false, 'pas encore masqué : il s\'efface');
  assert.equal(d.principal.inert, false, 'la page est utilisable pendant le fondu');
  const fond = attentes.find(([, ms]) => ms === 500);
  assert.ok(fond, 'masquage différé de la durée du fondu');
  fond[0]();
  assert.equal(d.overlay.classes.has('hidden'), true);
  assert.equal(d.overlay.classes.has('intro-sortie'), false);
});

test('lancer : un saut (erreur, autoplay refusé) reste immédiat, même avec « fondu »', () => {
  const d = decor();
  Intro.lancer(d.els, { env: env(), fondu: 500 });
  d.video.emettre('error');
  assert.equal(d.overlay.classes.has('hidden'), true, 'une erreur ne doit jamais laisser un écran noir pendant un fondu');
  assert.equal(d.overlay.classes.has('intro-sortie'), false);
});

test('lancer : la barre de progression suit la lecture et ses écouteurs sont retirés', () => {
  const d = decor(); const vus = [];
  d.overlay.style = { setProperty: (k, v) => vus.push([k, v]) };
  d.video.duration = 10; d.video.currentTime = 2.5;
  Intro.lancer(d.els, { env: env() });
  d.video.emettre('timeupdate');
  assert.deepEqual(vus.pop(), ['--p', '0.25']);
  d.video.emettre('ended');
  assert.equal(d.video.nbEcouteurs('timeupdate'), 0);
});

test('les deux pages passent « fondu » et portent la barre de progression', () => {
  for (const f of ['index.html', 'SentiqS_Web.html']) {
    const html = fs.readFileSync(path.join(__dirname, '../../web', f), 'utf8');
    assert.match(html, /fondu: 500/, f);
    assert.match(html, /class="intro-progress"/, f);
    assert.match(html, /\.intro-video-overlay\.intro-sortie\{opacity:0/, f);
  }
});

// 15/11/2026 — capture d'un téléphone : en portrait, la vidéo 16:9 en « cover »
// coupait « SentiQs » et la devise des deux côtés. Les variantes portrait sont
// retirées avant lecture quand l'écran est en paysage, et inversement elles
// passent devant quand il est en portrait.
function sourcesDe(video, liste) {
  const enfants = liste.map(([media, src]) => ({
    src, getAttribute: (a) => (a === 'media' ? media : null),
    addEventListener() {}, removeEventListener() {},
  }));
  enfants.forEach((e) => { e.parentNode = { removeChild: (x) => enfants.splice(enfants.indexOf(x), 1) }; });
  video.querySelectorAll = () => enfants.slice();
  video.charges = 0; video.load = () => { video.charges++; };
  return enfants;
}
const VARIANTES = [['(max-aspect-ratio: 1/1)', 'portrait.webm'], ['(max-aspect-ratio: 1/1)', 'portrait.mp4'],
  [null, 'paysage.webm'], [null, 'paysage.mp4']];

test('choisirSources : portrait garde le cadrage portrait en tête, paysage le retire', () => {
  const p = decor(); const enP = sourcesDe(p.video, VARIANTES);
  assert.equal(Intro.choisirSources(p.video, env({ media: () => true })), 0);
  assert.deepEqual(enP.map((s) => s.src), ['portrait.webm', 'portrait.mp4', 'paysage.webm', 'paysage.mp4']);
  const l = decor(); const enL = sourcesDe(l.video, VARIANTES);
  assert.equal(Intro.choisirSources(l.video, env({ media: () => false })), 2);
  assert.deepEqual(enL.map((s) => s.src), ['paysage.webm', 'paysage.mp4']);
  assert.equal(l.video.charges, 1, 'la sélection est rechargée avant play()');
  // Sans matchMedia (env sans media) : paysage, jamais d'écran vide.
  const n = decor(); const enN = sourcesDe(n.video, VARIANTES);
  Intro.choisirSources(n.video, env());
  assert.deepEqual(enN.map((s) => s.src), ['paysage.webm', 'paysage.mp4']);
});

test('lancer : choisit les sources avant de lire, et révèle la vidéo à la première image', () => {
  const d = decor(); const enfants = sourcesDe(d.video, VARIANTES);
  let joueAvecSources = null;
  const play = d.video.play; d.video.play = () => { joueAvecSources = enfants.length; return play(); };
  Intro.lancer(d.els, { env: env({ media: () => false }) });
  assert.equal(joueAvecSources, 2, 'les variantes portrait sont retirées AVANT play()');
  assert.equal(d.overlay.classes.has('intro-joue'), false, 'pas de fondu tant que rien ne joue');
  d.video.emettre('playing');
  assert.equal(d.overlay.classes.has('intro-joue'), true);
  d.video.emettre('ended');
  assert.equal(d.overlay.classes.has('intro-joue'), false);
});

test('pages : quatre variantes dans le bon ordre (portrait puis paysage, AV1 puis H.264), bouton Passer accessible', () => {
  for (const f of ['index.html', 'en.html', 'SentiqS_Web.html']) {
    const html = fs.readFileSync(path.join(__dirname, '..', '..', 'web', f), 'utf8');
    const video = html.slice(html.indexOf('id="introVideoEl"'), html.indexOf('</video>', html.indexOf('id="introVideoEl"')));
    const srcs = [...video.matchAll(/src="assets\/([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(srcs, ['intro-sentiqs-portrait.webm', 'intro-sentiqs-portrait.mp4', 'intro-sentiqs.webm', 'intro-sentiqs.mp4'], f);
    assert.equal((video.match(/media="\(max-aspect-ratio: 1\/1\)"/g) || []).length, 2, f + ' : deux variantes portrait');
    assert.doesNotMatch(video, /poster=/, f);
    // Cible tactile de 44 px et hors des zones système (encoche, barre de geste).
    const css = html.slice(html.indexOf('.intro-video-skip{'), html.indexOf('}', html.indexOf('.intro-video-skip{')));
    assert.match(css, /min-height:44px/, f);
    assert.match(css, /safe-area-inset-bottom/, f);
    // En portrait, la vidéo tient en largeur : rien n'est rogné sur les côtés.
    assert.match(html, /@media \(max-aspect-ratio:1\/1\)\{\s*\.intro-video-el\{height:auto/, f);
  }
});

test('signature de l\'animation : « Security Analysis Point » nomme la fenêtre, l\'ancienne devise a disparu (15/11/2026)', () => {
  // La devise est incrustée dans l'image : le nom accessible de la fenêtre doit
  // dire la même chose que ce que l'œil lit, sinon un lecteur d'écran annonce
  // une autre signature que celle affichée.
  for (const f of ['index.html', 'en.html', 'SentiqS_Web.html']) {
    const html = fs.readFileSync(path.join(__dirname, '..', '..', 'web', f), 'utf8');
    assert.match(html, /id="introVideoOverlay"[^>]*aria-label="SentiqS — Security Analysis Point"|aria-label="SentiqS — Security Analysis Point"[^>]*>\s*[\s\S]{0,400}introVideo/, f);
    assert.ok(!/Expertise en sûreté et renseignement stratégique en Afrique/.test(html), f + ' : ancienne devise');
  }
});

// Raccourci de l'écran d'accueil du téléphone (19/12/2026) : chaque ouverture
// est un nouvel onglet, donc un sessionStorage vide, et l'animation de 7 s
// rejouait à chaque lancement. Elle joue désormais une fois par jour et par
// appareil (localStorage), en plus de la règle « une fois par onglet ».
test('raccourci du téléphone : l\'animation joue une fois par jour et par appareil', () => {
  const appareil = stockage();
  const premier = decor();
  Intro.lancer(premier.els, { env: env({ appareil, jour: '2026-12-19' }) });
  premier.skip.emettre('click');
  assert.equal(appareil.m.get(Intro.CLE_JOUR), '2026-12-19', 'le jour est retenu sur l\'appareil');
  // Nouveau lancement le même jour : onglet neuf (session vide), pas d'animation.
  const second = decor(), fins = [];
  assert.equal(Intro.lancer(second.els, { env: env({ appareil, jour: '2026-12-19' }), onFin: (m) => fins.push(m) }), false);
  assert.deepEqual(fins, ['deja-vue-aujourdhui']);
  assert.equal(second.video.joue, 0);
  // Le lendemain, elle rejoue une fois.
  assert.equal(Intro.raisonDeSaut(env({ appareil, jour: '2026-12-20' })), null);
  // Stockage de l'appareil refusé : on garde la règle par onglet, rien ne bloque.
  const refuse = { getItem() { throw new Error('refusé'); }, setItem() { throw new Error('refusé'); } };
  assert.equal(Intro.raisonDeSaut(env({ appareil: refuse, jour: '2026-12-19' })), null);
  // L'environnement réel lit localStorage et la date locale.
  const base = { matchMedia: () => ({ matches: false }), location: { hash: '', origin: '' }, document: { referrer: '' } };
  const reel = Intro.envNavigateur(Object.assign({}, base, { sessionStorage: stockage(), localStorage: appareil }));
  assert.equal(reel.appareil, appareil);
  assert.match(reel.jour, /^\d{4}-\d{2}-\d{2}$/);
});

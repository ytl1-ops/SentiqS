// Sélecteurs sur l'attribut style, compilés en classes — 09/12/2026.
//
// La feuille de style porte plus de 340 sélecteurs du type
// [style*="color:#78350F" i] ou [style^="color:#16A34A" i] (revue de
// présentation du 15/10/2026 : ils recolorent en thème sombre, et relèvent au
// plancher de 10 px, des styles écrits en dur dans les fonctions de rendu).
// Chromium range ces règles sous le seul nom d'attribut « style » : CHAQUE
// élément qui porte un style en ligne est confronté à toutes, par une
// recherche de sous-chaîne, à chaque recalcul de style.
//
// Mesure du 09/12/2026 (banc Chromium, faits réels de décembre, téléphone
// ralenti ×4) : ouvrir le tableau de bord coûtait 1 359 ms de recalcul de
// style, dont 695 ms pour 816 éléments. Les mêmes règles retirées : 116 ms.
// Les Alertes : 553 → 47 ms. C'était 90 % du temps d'un changement d'onglet.
//
// On ne réécrit pas les centaines de styles en ligne des fonctions de rendu :
// au chargement, chaque sélecteur d'attribut style est remplacé, dans la
// feuille (CSSOM), par une classe « sxr-N », et chaque élément reçoit les
// classes des motifs que son style contient. Les classes sont rangées par
// nom : un élément n'est confronté qu'aux règles de ses propres classes.
// La source CSS ne change pas (les tests qui la lisent non plus), la
// spécificité non plus (un attribut et une classe pèsent pareil), l'écran
// non plus — vérifié capture contre capture, neuf modules, deux thèmes,
// trois largeurs.
//
// Les éléments sont marqués aussitôt écrits : innerHTML et
// insertAdjacentHTML marquent de façon synchrone (une fonction de rendu qui
// mesure juste après avoir écrit, comme dessinerCourbePano, doit voir les
// styles définitifs), et un MutationObserver rattrape le reste (appendChild,
// el.style.x = …, setAttribute, className réécrit).
(function (racine) {
  'use strict';
  var RE_SEL = /\[style([*^$~|]?)="((?:[^"\\]|\\.)*)"(?:\s+([is]))?\]/g;

  // Un motif : opérateur, valeur, insensible à la casse.
  function correspond(p, style, styleMin) {
    var v = p.i ? styleMin : style;
    switch (p.op) {
      case '*': return v.indexOf(p.v) >= 0;
      case '^': return v.slice(0, p.v.length) === p.v;
      case '$': return p.v.length <= v.length && v.slice(v.length - p.v.length) === p.v;
      case '~': return (' ' + v.replace(/\s+/g, ' ') + ' ').indexOf(' ' + p.v + ' ') >= 0;
      case '|': return v === p.v || v.slice(0, p.v.length + 1) === p.v + '-';
      default: return v === p.v;
    }
  }

  // Réécrit un texte de sélecteur ; renvoie null s'il n'a rien à réécrire.
  function reecrireSelecteur(sel, motifs, index) {
    if (sel.indexOf('[style') < 0) return null;
    var change = false;
    var res = sel.replace(RE_SEL, function (_, op, val, drapeau) {
      var i = drapeau === 'i';
      var v = val.replace(/\\(.)/g, '$1');
      if (i) v = v.toLowerCase();
      var cle = op + '|' + (i ? 'i' : 's') + '|' + v;
      if (!(cle in index)) { index[cle] = motifs.length; motifs.push({ op: op, v: v, i: i }); }
      change = true;
      return '.sxr-' + index[cle];
    });
    return change ? res : null;
  }

  var api = { correspond: correspond, reecrireSelecteur: reecrireSelecteur };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (!racine || !racine.document || typeof racine.MutationObserver !== 'function') return;

  var doc = racine.document;
  var motifs = [], index = {}, feuillesVues = typeof WeakSet === 'function' ? new WeakSet() : null;
  var actif = false;

  function parcourir(regles) {
    for (var i = 0; i < regles.length; i++) {
      var r = regles[i];
      if (r.selectorText != null) {
        var n = reecrireSelecteur(r.selectorText, motifs, index);
        if (n) { try { r.selectorText = n; } catch (_) {} }
      }
      if (r.cssRules) { try { parcourir(r.cssRules); } catch (_) {} }
    }
  }
  function compilerFeuilles() {
    var avant = motifs.length;
    for (var i = 0; i < doc.styleSheets.length; i++) {
      var f = doc.styleSheets[i];
      if (feuillesVues) { if (feuillesVues.has(f)) continue; feuillesVues.add(f); }
      try { parcourir(f.cssRules); } catch (_) { /* feuille d'une autre origine */ }
    }
    if (motifs.length !== avant) marquerSous(doc.documentElement, true);
  }

  // Classes voulues pour un élément ; n'écrit que ce qui manque ou qui a
  // cessé de correspondre (une classe déjà là ne provoque pas de mutation).
  function marquer(el, forcer) {
    var s = el.getAttribute('style');
    if (!forcer && el.__sxStyle === s) {
      var deja = el.__sx;
      if (deja) for (var k = 0; k < deja.length; k++) if (!el.classList.contains(deja[k])) el.classList.add(deja[k]);
      return;
    }
    el.__sxStyle = s;
    var voulu = [];
    if (s) {
      var min = s.toLowerCase();
      for (var j = 0; j < motifs.length; j++) if (correspond(motifs[j], s, min)) voulu.push('sxr-' + j);
    }
    var avant = el.__sx || [];
    for (var a = 0; a < avant.length; a++) if (voulu.indexOf(avant[a]) < 0) el.classList.remove(avant[a]);
    for (var b = 0; b < voulu.length; b++) if (!el.classList.contains(voulu[b])) el.classList.add(voulu[b]);
    el.__sx = voulu.length ? voulu : null;
  }
  function marquerSous(noeud, forcer) {
    if (!noeud || noeud.nodeType !== 1 || !motifs.length) return;
    if (noeud.hasAttribute('style') || noeud.__sx) marquer(noeud, forcer);
    var l = noeud.querySelectorAll('[style]');
    for (var i = 0; i < l.length; i++) marquer(l[i], forcer);
  }

  var obs = new racine.MutationObserver(function (lot) {
    var feuilles = false;
    for (var i = 0; i < lot.length; i++) {
      var m = lot[i];
      if (m.type === 'attributes') {
        if (m.target.nodeType === 1 && (m.target.__sx || m.attributeName === 'style')) marquer(m.target, false);
        continue;
      }
      for (var j = 0; j < m.addedNodes.length; j++) {
        var n = m.addedNodes[j];
        if (n.nodeType !== 1) continue;
        if (n.nodeName === 'STYLE' || n.nodeName === 'LINK') { feuilles = true; if (n.nodeName === 'LINK') n.addEventListener('load', compilerFeuilles); }
        marquerSous(n, false);
      }
    }
    if (feuilles) compilerFeuilles();
  });

  // Écritures HTML marquées sur le champ : une mesure faite juste après
  // l'écriture voit les styles définitifs.
  function envelopper(proto, nom, apres) {
    try {
      var d = Object.getOwnPropertyDescriptor(proto, nom);
      if (!d) return;
      if (d.set) {
        Object.defineProperty(proto, nom, { configurable: true, enumerable: d.enumerable, get: d.get,
          set: function (v) { d.set.call(this, v); if (actif) apres(this); } });
      } else if (typeof d.value === 'function') {
        var f = d.value;
        proto[nom] = function (pos) { var r = f.apply(this, arguments); if (actif) apres(this, pos); return r; };
      }
    } catch (_) {}
  }
  envelopper(racine.Element.prototype, 'innerHTML', function (el) { marquerSous(el, false); });
  envelopper(racine.Element.prototype, 'insertAdjacentHTML', function (el, pos) {
    var p = /^(beforebegin|afterend)$/i.test(String(pos)) ? el.parentNode : el;
    if (p && p.nodeType === 1) marquerSous(p, false);
  });

  compilerFeuilles();
  actif = true;
  obs.observe(doc.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'class'] });
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', function () { compilerFeuilles(); marquerSous(doc.body, false); });
  else marquerSous(doc.body, false);
  api.nbMotifs = function () { return motifs.length; };
  racine.SentiqStylesRapides = api;
})(typeof window !== 'undefined' ? window : null);

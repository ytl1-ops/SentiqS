// Deux fonctions s'appelaient chargerHistorique dans la page : la seconde
// (archive serie.json) masquait la première (lecture IndexedDB de HISTORIQUE),
// qui n'était donc jamais appelée. Constaté le 17/11/2026, neutralisé le
// 16/12/2026 SANS changer le comportement : relire l'IndexedDB au démarrage
// ferait diverger l'écran de l'archive du job (au plus 0,5 point).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '../../web/SentiqS_Web.html'), 'utf8');

test('une seule fonction chargerHistorique est déclarée (l\'archive serie.json)', () => {
  const decl = html.match(/^\s*(?:async\s+)?function chargerHistorique\s*\(/gm) || [];
  assert.strictEqual(decl.length, 1);
  const i = html.indexOf('function chargerHistorique(');
  assert.match(html.slice(i, i + 400), /historique\/serie\.json/);
});

test('la lecture IndexedDB neutralisée garde un nom distinct et n\'est appelée nulle part', () => {
  assert.match(html, /function chargerHistoriqueLocal\s*\(/);
  const appels = html.match(/chargerHistoriqueLocal\s*\(/g) || [];
  assert.strictEqual(appels.length, 1, 'seule la déclaration, aucun appel');
});

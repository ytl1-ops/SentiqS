#!/usr/bin/env node
'use strict';
// OUTIL TEMPORAIRE (22/12/2026) : retraduit en français, avec le traducteur
// hors ligne et ses modèles tc-big, les faits modérés à critiques du cache
// figé du banc des rapports, par le même chemin que le job de traduction
// (traduireActus, moteurFr). La langue d'origine est devinée par les mots
// outils (le job la lit dans la vraie page) ; seuls l'anglais et le portugais
// sont pris. Écrit une copie du cache pour la version « après ».
const fs = require('fs');
const { traduireActus } = require('./lib/traduction-actus');
const { demarrerTraducteurLocal } = require('./lib/traducteur-local');
const [, , entree, sortie] = process.argv;
const PT = /\b(os|as|do|da|dos|das|em|para|com|no|na|uma|um|foi|são|pelo|pela)\b/gi;
const EN = /\b(the|of|and|to|in|for|on|with|after|over|from|at|by|is|are|as)\b/gi;
function langue(t) {
  const p = (String(t).match(PT) || []).length, e = (String(t).match(EN) || []).length;
  if (p >= 2 && p > e) return 'pt';
  if (e >= 1 && e >= p) return 'en';
  return null;
}
(async () => {
  const cache = JSON.parse(fs.readFileSync(entree, 'utf8'));
  const arts = cache.articles.filter((a) => a && ['crit', 'high', 'mod'].includes(a.level) && a.tr && a.tr.fr && a.tr.fr.t);
  const langues = new Map();
  arts.forEach((a) => { const l = langue(a.title + ' ' + (a.analysis || '')); if (l) { langues.set(a.title, l); if (a.analysis) langues.set(a.analysis, l); } });
  const local = await demarrerTraducteurLocal({ delaiDemarrageMs: 5 * 60 * 1000 });
  if (!local || !local.moteurs || !local.moteurs.fr) { console.log('::warning::Modèles tc-big absents : pas de retraduction.'); if (local) local.arreter(); return; }
  const debut = Date.now();
  const st = await traduireActus(arts, { existants: arts, langues, resumeMax: 400, echeance: debut + 14 * 60 * 1000, traducteurLocal: local, moteurFr: local.moteurs.fr });
  local.arreter();
  console.log('Retraduction tc-big : ' + JSON.stringify(st) + ' en ' + Math.round((Date.now() - debut) / 1000) + ' s');
  fs.writeFileSync(sortie, JSON.stringify(cache));
})().catch((e) => { console.log('::warning::' + e.message); process.exit(0); });

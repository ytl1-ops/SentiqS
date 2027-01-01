#!/usr/bin/env node
// Contrôle des rendus des rapports (22/12/2026). YORO : « si nécessaire créé
// un skills pour traiter en continu sans altérer la fluidité et la qualité de
// l'appli ». Lit les documents qu'a produits scripts/banc-rendus.js (tous
// formats, FR et EN) et vérifie, sans rien changer à l'appli, les défauts déjà
// rencontrés : pages, mots interdits, mélange de langues, mois anglais.
//   node scripts/controle-rendus.js <dossier du banc> [rapport.md]
// Sortie : un rapport Markdown court ; code 1 s'il y a un défaut.
// Outils : pdftotext / pdfinfo (poppler) et unzip, présents sur les runners.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const RAC = path.resolve(process.argv[2] || 'banc/apres');
const SORTIE = process.argv[3] || '';

// Plafonds de pages (PDF) : au-delà, le rapport ne se lit plus d'un coup.
const PAGES_MAX = { 'alertes-pdf.pdf': 45, 'synthese-pdf.pdf': 8, 'agenda-pdf.pdf': 6, 'note-CI-pdf.pdf': 8, 'note-ML-pdf.pdf': 8, 'note-NG-pdf.pdf': 8 };
// Chaque motif est un défaut déjà vu dans un document client (audit du 22/12/2026).
const INTERDITS = [
  [/#(?:security|mort|killed|attack|calls|warns|public)\b/i, 'section « Corrélations » faite de mots'],
  [/Corr[ée]lations entre pays|Cross-country correlations/i, 'section « Corrélations » revenue'],
  [/\bactu\(s\)|item\(s\)/i, 'pluriel « (s) »'],
  [/Confirm[ée] \(source unique\)|Confirmed \(single source\)/i, '« Confirmé (source unique) »'],
  [/rapport complet|full report/i, '« rapport complet » (retiré le 22/12)'],
  [/lire la suite|read more/i, '« lire la suite » dans un résumé'],
  [/traduction indisponible|not translated|Traduction en cours|Translating/i, 'texte non traduit'],
  [/\b\d+\.\d\/100\b/, 'score à point décimal (FR)', 'fr'],
  [/\b\d{1,2} (?:Dec|Fev|Aou|Avr|Mai|Jun|Jul)\b/, 'mois non traduit', 'fr'],
  [/\bmensuel\b|\bmonthly\b/i, 'PowerPoint sur 30 jours au lieu de la fenêtre du PDF'],
];
// Défauts connus et documentés (22/12/2026) : la Note de risques et la
// Présentation 1 n'existent qu'en français ; en anglais elles sortent en
// français. Signalés à part, sans faire échouer le contrôle.
const CONNUS = [[/^en\/(?:note-|presentation1-)/, 'autre langue', 'document écrit en français seulement']];
const MOTS = {
  en: new Set('the of and to in for with after against is are by from on as at says over amid'.split(' ')),
  fr: new Set('le la les des du une est pour dans sur avec aux qui que après contre selon'.split(' ')),
};

function texteDe(f) {
  try {
    if (f.endsWith('.pdf')) return execFileSync('pdftotext', ['-layout', f, '-'], { maxBuffer: 1 << 28 }).toString();
    if (f.endsWith('.docx')) return execFileSync('unzip', ['-p', f, 'word/document.xml'], { maxBuffer: 1 << 28 }).toString().replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '');
    if (f.endsWith('.pptx')) return execFileSync('sh', ['-c', 'unzip -p "$1" "ppt/slides/*.xml"', 'x', f], { maxBuffer: 1 << 28 }).toString().replace(/<\/a:p>/g, '\n').replace(/<[^>]+>/g, '');
    if (f.endsWith('.txt')) return fs.readFileSync(f, 'utf8');
  } catch (_) { /* fichier illisible : signalé plus bas */ }
  return null;
}
function pages(f) {
  try { return +(/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo', [f]).toString()) || [])[1] || 0; } catch (_) { return 0; }
}
// Une ligne de plus de six mots où la langue étrangère domine (titre mi-traduit…).
function lignesEtrangeres(t, lang) {
  const autre = lang === 'fr' ? 'en' : 'fr';
  return t.split('\n').filter((l) => {
    const w = l.toLowerCase().match(/[a-zà-ÿ']+/g) || [];
    if (w.length < 6) return false;
    const a = w.filter((x) => MOTS[autre].has(x)).length, b = w.filter((x) => MOTS[lang].has(x)).length;
    return a >= 2 && a > b;
  }).map((l) => l.trim().slice(0, 140));
}

const defauts = [], bilan = [], connus = [];
for (const lang of ['fr', 'en']) {
  const dir = path.join(RAC, lang);
  if (!fs.existsSync(dir)) { defauts.push(`${lang} : dossier absent (${dir})`); continue; }
  for (const nom of fs.readdirSync(dir).sort()) {
    const f = path.join(dir, nom);
    if (!/\.(pdf|docx|pptx|txt)$/.test(nom)) continue;
    const t = texteDe(f);
    if (t === null) { defauts.push(`${lang}/${nom} : illisible`); continue; }
    let ligne = `${lang}/${nom}`;
    if (nom.endsWith('.pdf')) {
      const p = pages(f); ligne += ` — ${p} p.`;
      const max = PAGES_MAX[nom];
      if (max && p > max) defauts.push(`${lang}/${nom} : ${p} pages (plafond ${max})`);
    }
    bilan.push(ligne);
    for (const [re, quoi, seul] of INTERDITS) {
      if (seul && seul !== lang) continue;
      if (/mensuel/.test(re.source) && (!nom.endsWith('.pptx') || /^presentation1/.test(nom))) continue;
      const m = t.match(re);
      if (m) defauts.push(`${lang}/${nom} : ${quoi} (« ${m[0]} »)`);
    }
    const etr = lignesEtrangeres(t, lang);
    if (etr.length > 2) {
      const d = `${lang}/${nom} : ${etr.length} lignes dans l'autre langue, ex. « ${etr[0]} »`;
      const connu = CONNUS.find(([re]) => re.test(`${lang}/${nom}`));
      (connu ? connus : defauts).push(connu ? `${lang}/${nom} : ${connu[2]}` : d);
    }
  }
}

const md = ['# Contrôle des rendus SentiqS', '', `Banc : ${RAC}`, '',
  defauts.length ? `## ${defauts.length} défaut(s)` : '## Aucun défaut', '', ...defauts.map((d) => '- ' + d), '',
  ...(connus.length ? ['## Connus, non bloquants', '', ...connus.map((d) => '- ' + d), ''] : []),
  '## Documents', '', ...bilan.map((b) => '- ' + b), ''].join('\n');
if (SORTIE) fs.writeFileSync(SORTIE, md);
console.log(md);
// 01/01/2027 : un document qui ne sort pas est le défaut le plus grave ; le
// contrôle ne lisait que les fichiers produits.
const JOURNAL = path.join(RAC, 'journal.txt');
const ratés = fs.existsSync(JOURNAL) ? fs.readFileSync(JOURNAL, 'utf8').split('\n').filter((l) => /ÉCHEC|erreur JS/.test(l)) : ['journal absent : le banc n\'a pas fini'];
if (ratés.length) {
  console.log('\n## Documents non produits\n' + ratés.map((l) => '- ' + l).join('\n'));
  if (SORTIE) fs.appendFileSync(SORTIE, '\n## Documents non produits\n' + ratés.map((l) => '- ' + l).join('\n') + '\n');
}
process.exit(defauts.length || ratés.length ? 1 : 0);

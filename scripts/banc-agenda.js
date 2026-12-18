#!/usr/bin/env node
// Banc de l'agenda (18/12/2026, YORO : « vérifie pour les autres pays pour ne
// rien manquer »). Rejoue, sur le cache réel et l'agenda partagé (Firestore),
// la règle d'agenda de main puis celle de la version de travail, pays par
// pays : ce qui entre, ce qui sort (et pourquoi), et les titres datés qui
// ressemblent à un événement sans être reconnus (les oublis à corriger).
//
//   node scripts/banc-agenda.js cache.json agenda.json main.html [travail.html]
//
// Informatif : n'écrit rien, n'échoue jamais.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const C = require('../web/js/calendrier-foules.js');
const noyau = require('../web/js/noyau.js');

const J = 86400000;
const MAINTENANT = Date.now();

function lire(f) {
  try {
    const b = JSON.parse(fs.readFileSync(f, 'utf8'));
    return Array.isArray(b) ? b : (b && Array.isArray(b.articles) ? b.articles : []);
  } catch (_) { return []; }
}
function detecteur(fichierHtml) {
  const html = fs.readFileSync(fichierHtml, 'utf8');
  const t = (a, b) => { const i = html.indexOf(a); const j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error('marqueur ' + a); return html.slice(i, j); };
  const ctx = Object.assign({ console, Date }, noyau);
  vm.createContext(ctx);
  vm.runInContext(t('const EVENT_PLANIFIE_KW', '// ═══'), ctx);
  vm.runInContext(t('const _MOTS_AGENDA_RE', '// ═══'), ctx);
  vm.runInContext('this.T = typeEvenementDetecte;', ctx);
  return (titre, corps) => ctx.T(String(titre || '') + ' ' + String(corps || ''), String(titre || ''));
}

const [fCache, fAgenda, fMain, fTravail] = process.argv.slice(2);
const avantType = detecteur(fMain);
const apresType = detecteur(fTravail || path.join(__dirname, '..', 'web', 'SentiqS_Web.html'));
const articles = lire(fCache).map((a) => ({ id: a.id, title: a.title, texte: a.analysis || '', pub: Number(a.pubDate) || 0, cy: a.cy || '?', src: 'cache' }));
const lignes = lire(fAgenda).map((l) => ({ id: l.id, title: l.title, texte: l.texte || '', pub: l.pub_date ? Date.parse(l.pub_date) : 0, cy: l.cy || '?', src: 'agenda' }));
const parId = new Map();
for (const x of [...lignes, ...articles]) if (x.id && x.title && !parId.has(x.id)) parId.set(x.id, x);
const tous = [...parId.values()];

const avant = (x) => avantType(x.title, x.texte) !== null && MAINTENANT - x.pub < 7 * J;
function apres(x) {
  const type = apresType(x.title, x.texte);
  if (type === null) return { ok: false, raison: 'pas un événement' };
  const recent = MAINTENANT - x.pub < 7 * J;
  if (!recent && !C.encoreAVenir(x.title, x.texte, x.pub, MAINTENANT, type)) return { ok: false, raison: 'annonce ancienne ou passée' };
  if (C.lieuEtranger(x.title + ' ' + x.texte)) return { ok: false, raison: 'à l’étranger' };
  if (x.cy === 'INT') return { ok: false, raison: 'sans pays (INT)' };
  if (C.lieuAutrePays(x.title + ' ' + x.texte, x.cy)) return { ok: false, raison: 'dans un autre pays africain' };
  const d = C.prochainJour(C.annonceAgenda(x.title, x.texte, x.pub, type), MAINTENANT);
  if (!d) {
    const brut = C.dateAnnoncee(x.title, x.pub) || C.dateAnnoncee(x.texte, x.pub);
    return { ok: false, raison: brut ? 'compte rendu (date passée à la parution)' : 'sans date écrite' };
  }
  if (d.finMs < Math.floor(MAINTENANT / J) * J) return { ok: false, raison: 'événement passé' };
  return { ok: true, type, date: new Date(d.debutMs).toISOString().slice(0, 10) };
}

// Le passage d'où vient la date, pour la vérifier à la relecture.
const DATE_INDICE = /\b(\d{1,2}(er)?\s+(janv|fevr|mars|avr|mai|juin|juil|aout|sept|oct|nov|dec|jan|feb|mar|apr|may|jun|jul|aug|sep)\w*|(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|monday|tuesday|wednesday|thursday|friday|saturday|sunday|segunda|terca|quarta|quinta|sexta|sabado|domingo)\b|demain|tomorrow|amanha|week-?end|fim de semana)/;
function origineDate(t) {
  const p = String(t).replace(/\s+/g, ' ');
  const n = p.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const m = DATE_INDICE.exec(n);
  if (!m) return '(aucune date écrite : en cours à la parution)';
  return p.slice(Math.max(0, m.index - 70), m.index + 50);
}
const parPays = {};
const entrees = [], sorties = [], oublis = [], retenus = [];
// Titres qui ressemblent à un rendez-vous sans être reconnus : un mot de
// rassemblement large ET une date écrite à venir.
const LARGE = /\b(concert|spectacle|show|festival|fete|soiree|bal|gala|match|tournoi|coupe|finale|marathon|course|election|scrutin|vote|referendum|greve|marche|sit-in|rassemblement|meeting|sommet|forum|conference|congres|salon|foire|expo|exposition|ceremonie|celebration|investiture|inauguration|pelerinage|messe|veillee|carnaval|defile|concours|miss|awards|nuit|journee|semaine|session|visite|tournee|rally|fair|summit|tournament|launch)\w*/;
for (const x of tous) {
  const p = (parPays[x.cy] = parPays[x.cy] || { avant: 0, apres: 0 });
  const a = avant(x), b = apres(x);
  if (a) p.avant++;
  if (b.ok) p.apres++;
  if (b.ok) retenus.push(b.date + ' · ' + x.cy + ' · ' + b.type + ' · ' + x.src + ' · ' + x.title + ' ¦ ' + String(x.texte).replace(/\s+/g, ' ').slice(0, 160) + '\n      date lue : « ' + origineDate(x.title + ' ¦ ' + x.texte) + ' »');
  if (b.ok && !a) entrees.push(x.cy + ' · ' + b.date + ' · ' + b.type + ' · ' + x.title);
  if (a && !b.ok) sorties.push(x.cy + ' · ' + b.raison + ' · ' + x.title);
  if (!b.ok && b.raison === 'pas un événement') {
    const t = noyau.normaliserAccents(String(x.title).toLowerCase());
    const d = C.annonceAgenda(x.title, x.texte, x.pub);
    if (LARGE.test(t) && d && d.finMs >= Math.floor(MAINTENANT / J) * J) oublis.push(x.cy + ' · ' + new Date(d.debutMs).toISOString().slice(0, 10) + ' · ' + x.title);
  }
}
console.log('Banc de l’agenda — ' + tous.length + ' titres (' + articles.length + ' du cache, ' + lignes.length + ' de l’agenda partagé).');
console.log('\nPar pays (avant → après) :');
Object.entries(parPays).filter(([, v]) => v.avant || v.apres).sort((a, b) => a[0].localeCompare(b[0]))
  .forEach(([cy, v]) => console.log('  ' + cy + ' : ' + v.avant + ' → ' + v.apres));
console.log('\nEntrent (' + entrees.length + ') :'); entrees.sort().forEach((l) => console.log('  + ' + l));
console.log('\nSortent (' + sorties.length + ') :'); sorties.sort().forEach((l) => console.log('  - ' + l));
console.log('\nOublis possibles : titre de rendez-vous daté non reconnu (' + oublis.length + ') :'); oublis.sort().forEach((l) => console.log('  ? ' + l));
console.log('\nRetenus, à relire (' + retenus.length + ') :'); retenus.sort().forEach((l) => console.log('  = ' + l));

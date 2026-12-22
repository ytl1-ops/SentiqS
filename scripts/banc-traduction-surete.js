'use strict';
// TEMPORAIRE (banc du skill « traduction-surete », 22/12/2026) : à retirer à
// la fusion. Traduit, avec les vrais modèles hors ligne, des titres du cache
// figé du 22/12/2026, envoyés tels quels (AVANT) puis normalisés par
// texteATraduire (APRÈS), et passe chaque sortie au contrôle de fidélité.
// Tout est imprimé dans le journal (le bac à sable ne lit pas les artefacts).
const fs = require('fs');
const { traductionInfidele, texteATraduire } = require('../web/js/noyau.js');
const { demarrerTraducteurLocal } = require('./lib/traducteur-local.js');

(async () => {
  const arts = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).articles;
  const cand = [];
  arts.forEach((a) => {
    const tr = a.tr || {};
    const fr = tr.fr && tr.fr.t, en = tr.en && tr.en.t;
    if (!a.title || /[\u0600-\u06ff]/.test(a.title)) return;
    if (fr && !en) cand.push({ a, source: 'en', cible: 'fr', stocke: fr });
    else if (en && !fr) cand.push({ a, source: 'fr', cible: 'en', stocke: en });
  });
  const signale = cand.filter((c) => traductionInfidele(c.a.title, c.stocke, { titre: true }));
  const typo = cand.filter((c) => !signale.includes(c) && texteATraduire(c.a.title, c.source) !== c.a.title);
  const autres = cand.filter((c) => !signale.includes(c) && !typo.includes(c));
  let g = 7; const hasard = () => { g = (g * 48271) % 2147483647; return g / 2147483647; };
  const tirer = (l, n) => l.map((x) => [hasard(), x]).sort((p, q) => p[0] - q[0]).slice(0, n).map((x) => x[1]);
  const lots = { signales: signale, typographie: tirer(typo, 200), temoins: tirer(autres, 200) };
  const local = await demarrerTraducteurLocal({ delaiDemarrageMs: 5 * 60 * 1000 });
  if (!local) { console.log('Traducteur hors ligne absent : banc impossible.'); process.exit(1); }
  console.log('Moteurs :', JSON.stringify(local.moteurs || {}));
  const trad = async (liste, norm) => {
    const out = [];
    for (const sens of [['en', 'fr'], ['fr', 'en']]) {
      const l = liste.filter((c) => c.source === sens[0]);
      for (let i = 0; i < l.length; i += 40) {
        const part = l.slice(i, i + 40);
        const r = await local(part.map((c) => norm ? texteATraduire(c.a.title, sens[0]) : c.a.title), sens[0], sens[1]) || [];
        part.forEach((c, k) => out.push({ c, t: r[k] || '' }));
      }
    }
    return out;
  };
  for (const [nom, liste] of Object.entries(lots)) {
    const av = await trad(liste, false), ap = await trad(liste, true);
    const ix = new Map(ap.map((x) => [x.c, x.t]));
    const raison = (c, t) => !t ? 'vide' : traductionInfidele(c.a.title, t, { titre: true });
    const n = { total: av.length, infidelesAvant: 0, infidelesApres: 0, changes: 0, corriges: 0, abimes: 0 };
    const ex = [];
    av.forEach(({ c, t }) => {
      const t2 = ix.get(c);
      const r1 = raison(c, t), r2 = raison(c, t2);
      if (r1) n.infidelesAvant++;
      if (r2) n.infidelesApres++;
      if (t !== t2) n.changes++;
      if (r1 && !r2) n.corriges++;
      if (!r1 && r2) n.abimes++;
      if (t !== t2 || r1 || r2) ex.push([c.source + '>' + c.cible, c.a.title, t, r1, t2, r2]);
    });
    console.log('\n===== Lot « ' + nom + ' » : ' + JSON.stringify(n));
    ex.slice(0, nom === 'temoins' ? 30 : 80).forEach(([s, o, t, r1, t2, r2]) => {
      console.log('- [' + s + '] ' + o + '\n    AVANT' + (r1 ? ' (' + r1 + ')' : '') + ' : ' + t + '\n    APRÈS' + (r2 ? ' (' + r2 + ')' : '') + ' : ' + t2);
    });
  }
  local.arreter();
})();

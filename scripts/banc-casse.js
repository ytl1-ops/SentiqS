'use strict';
// TEMPORAIRE (22/12/2026), à retirer : titres anglais en casse de titre,
// traduits par tc-big avec l'ancienne préparation (AVANT) puis la nouvelle
// (APRÈS, casse de phrase). Journal seulement, rien n'est écrit.
const fs = require('fs');
const neuf = require('../web/js/noyau.js');
const ancien = require('./_noyau-avant.js');
const { demarrerTraducteurLocal } = require('./lib/traducteur-local.js');
(async () => {
  const arts = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).articles;
  const tc = arts.filter((a) => a.tr && a.tr.fr && !(a.tr.en) && neuf.enCasseDeTitre(a.title || ''));
  const mauvais = tc.filter((a) => a.tr.fr.t && neuf.enCasseDeTitre(a.tr.fr.t, 5));
  let g = 11; const h = () => { g = (g * 48271) % 2147483647; return g / 2147483647; };
  const autres = tc.filter((a) => !mauvais.includes(a)).map((a) => [h(), a]).sort((p, q) => p[0] - q[0]).slice(0, 80).map((x) => x[1]);
  const local = await demarrerTraducteurLocal({ delaiDemarrageMs: 5 * 60 * 1000 });
  if (!local) { console.log('Traducteur absent'); process.exit(1); }
  const trad = async (l, f) => { const out = []; for (let i = 0; i < l.length; i += 40) { const p = l.slice(i, i + 40); const r = await local(p.map(f), 'en', 'fr') || []; out.push(...p.map((_, k) => r[k] || '')); } return out; };
  for (const [nom, l] of [['mauvais', mauvais], ['hasard', autres]]) {
    const av = await trad(l, (a) => neuf.texteATraduire(a.title, 'en'));
    // APRÈS = le job : envoi tel quel, puis second essai en casse de phrase si la sortie garde la casse de titre.
    const ap = av.slice();
    const re = l.map((a, i) => [a, i]).filter(([a, i]) => neuf.traductionInfidele(a.title, av[i], { titre: true }) === 'casse');
    const r2 = await trad(re.map((x) => x[0]), (a) => neuf.texteATraduire(a.title, 'en', { casseDePhrase: true, contexte: a.analysis }));
    re.forEach(([a, i], k) => { ap[i] = r2[k]; });
    const st = { total: l.length, casseAvant: 0, casseApres: 0, infideleApres: 0, changes: 0 };
    l.forEach((a, i) => {
      if (neuf.enCasseDeTitre(av[i], 5)) st.casseAvant++;
      if (neuf.enCasseDeTitre(ap[i], 5)) st.casseApres++;
      if (neuf.traductionInfidele(a.title, ap[i], { titre: true })) st.infideleApres++;
      if (av[i] !== ap[i]) { st.changes++; if (nom === 'mauvais' || st.changes <= 25) console.log(`[${nom}] ${a.title}\n   AVANT : ${av[i]}\n   APRÈS : ${ap[i]}`); }
    });
    console.log(nom.toUpperCase(), JSON.stringify(st));
  }
  process.exit(0);
})();

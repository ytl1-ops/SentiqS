#!/usr/bin/env node
// Statistiques de violence organisée depuis le 1er janvier 2015, par pays,
// d'après l'UCDP (Université d'Uppsala, licence CC BY 4.0) : GED (années
// closes) et Candidate Events (mois de l'année en cours). Un événement UCDP
// compte au moins un mort : ni les heurts sans mort, ni la délinquance n'y
// sont. Lancé par .github/workflows/historique-ucdp.yml.
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const DEBUT = 2015;
const JIHADISTES_RE = /\b(AQIM|JNIM|IS|Islamic State|Al-Shabaab|Jama'atu|Boko Haram|ISWAP|ADF|Ansar|Ansarul|MUJAO|al-Murabitun|Katiba|FLM)\b/;
const BASE = 'https://ucdp.uu.se/downloads';
const SORTIE = path.join(__dirname, '..', 'web', 'historique', 'ucdp.json');
const PAYS = {
  algeria: 'DZ', angola: 'AO', benin: 'BJ', botswana: 'BW', 'burkina faso': 'BF', burundi: 'BI', 'cape verde': 'CV', cameroon: 'CM',
  'central african republic': 'CF', chad: 'TD', comoros: 'KM', congo: 'CG', 'dr congo (zaire)': 'CD', 'ivory coast': 'CI', djibouti: 'DJ',
  egypt: 'EG', 'equatorial guinea': 'GQ', eritrea: 'ER', 'kingdom of eswatini (swaziland)': 'SZ', ethiopia: 'ET', gabon: 'GA', gambia: 'GM',
  ghana: 'GH', guinea: 'GN', 'guinea-bissau': 'GW', kenya: 'KE', lesotho: 'LS', liberia: 'LR', libya: 'LY', 'madagascar (malagasy)': 'MG',
  malawi: 'MW', mali: 'ML', mauritania: 'MR', mauritius: 'MU', morocco: 'MA', mozambique: 'MZ', namibia: 'NA', niger: 'NE', nigeria: 'NG',
  rwanda: 'RW', 'sao tome and principe': 'ST', senegal: 'SN', seychelles: 'SC', 'sierra leone': 'SL', somalia: 'SO', 'south africa': 'ZA',
  'south sudan': 'SS', sudan: 'SD', tanzania: 'TZ', togo: 'TG', tunisia: 'TN', uganda: 'UG', zambia: 'ZM', 'zimbabwe (rhodesia)': 'ZW',
};

// Lecture d'un CSV à guillemets, sans le charger d'un bloc en tableaux.
function lireCsv(texte, ligne) {
  let champ = '', champs = [], q = false, entetes = null;
  const finir = () => {
    champs.push(champ); champ = '';
    if (!entetes) entetes = champs;
    else if (champs.length > 1) ligne(Object.fromEntries(entetes.map((h, i) => [h, champs[i]])));
    champs = [];
  };
  for (let i = 0; i < texte.length; i++) {
    const c = texte[i];
    if (q) { if (c === '"') { if (texte[i + 1] === '"') { champ += '"'; i++; } else q = false; } else champ += c; }
    else if (c === '"') q = true;
    else if (c === ',') { champs.push(champ); champ = ''; }
    else if (c === '\n') finir();
    else if (c !== '\r') champ += c;
  }
  if (champ || champs.length) finir();
}

// Un événement UCDP tel qu'on le cite : date, camps, morts, source d'origine.
function detail(e, morts) {
  const court = (t, n) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  return [String(e.date_start || '').slice(0, 10), court([e.side_a, e.side_b].filter(Boolean).join(' / '), 70), morts, court(e.source_article || e.source_office, 90)];
}

function cumulateur(anneeEnCours = new Date().getUTCFullYear()) {
  const vus = new Set();
  const pays = {};
  let jusqua = '';
  const ajouter = (e) => {
    const cy = PAYS[String(e.country || '').toLowerCase()];
    const an = Number(e.year);
    if (!cy || an < DEBUT || vus.has(e.id)) return;
    vus.add(e.id);
    const morts = Number(e.best) || 0;
    const p = pays[cy] || (pays[cy] = { annees: {}, types: {}, regions: {}, points: {}, pointsAn: {}, mois: {}, jihad: [], dernier: '' });
    const plus = (o, k) => { const v = o[k] || (o[k] = [0, 0]); v[0]++; v[1] += morts; };
    plus(p.annees, an);
    plus(p.types, e.type_of_violence);
    if (e.adm_1) plus(p.regions, e.adm_1.replace(/ (state|region|province|district|governorate|wilayah)$/i, ''));
    const d = String(e.date_start || '').slice(0, 10);
    if (e.country_id) p.id = Number(e.country_id);
    const lat = Number(e.latitude), lon = Number(e.longitude);
    if (lat || lon) {
      const k = (Math.round(lon * 4) / 4) + ' ' + (Math.round(lat * 4) / 4);
      const o = an === anneeEnCours ? p.pointsAn : p.points;
      plus(o, k);
      (o[k][2] || (o[k][2] = [])).push(detail(e, morts));
    }
    if (d > p.dernier) p.dernier = d;
    // Attaques de groupes jihadistes, nommées (acteur codé par l'UCDP).
    if (JIHADISTES_RE.test(String(e.side_a || '') + ' / ' + String(e.side_b || ''))) {
      const lieu = String(e.where_coordinates || e.adm_2 || e.adm_1 || '').replace(/ (town|city|village|district|department|sub-prefecture|state|region|province)$/i, '');
      p.jihad.push([d, lieu, morts, lat, lon, detail(e, morts)]);
    }
    if (d > jusqua) jusqua = d;
    // Détail mensuel des deux dernières années : la matière des tendances.
    if (an >= anneeEnCours - 2) plus(p.mois, d.slice(0, 7));
  };
  const enPoints = (o) => Object.entries(o).sort((a, b) => b[1][0] - a[1][0]).slice(0, 120).map(([k, v]) => [...k.split(' ').map(Number), v[0], v[1], (v[2] || []).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 2)]);
  // Les plus récentes et les plus meurtrières, sans doublon.
  const choisir = (l) => {
    const recentes = l.slice().sort((a, b) => b[0].localeCompare(a[0])).slice(0, 10);
    const lourdes = l.slice().sort((a, b) => b[2] - a[2]).slice(0, 8);
    return [...new Set([...recentes, ...lourdes])].sort((a, b) => b[0].localeCompare(a[0]));
  };
  const bilan = () => Object.fromEntries(Object.entries(pays).sort().map(([cy, p]) => [cy, {
    id: p.id || null, annees: p.annees, types: p.types, dernier: p.dernier, mois: p.mois,
    regions: Object.entries(p.regions).sort((a, b) => b[1][1] - a[1][1]).slice(0, 8).map(([n, v]) => [n, v[0], v[1]]),
    jihad: choisir(p.jihad),
    points: enPoints(p.points),
    pointsAn: enPoints(p.pointsAn),
  }]));
  return { ajouter, bilan, jusqua: () => jusqua, anneeEnCours };
}

async function telecharger(url, vers) {
  const r = await fetch(url, { headers: { 'User-Agent': 'SentiqSBot (+https://sentiqs-235ce.web.app)' } });
  if (!r.ok) return false;
  fs.writeFileSync(vers, Buffer.from(await r.arrayBuffer()));
  return true;
}

async function principal() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ucdp-'));
  const annee = new Date().getUTCFullYear();
  const c = cumulateur();
  const sources = [];
  // Dernière édition annuelle publiée : GED « AA1 » couvre jusqu'à l'année AA-1.
  let close = null;
  for (let a = annee; a >= annee - 2 && !close; a--) {
    const v = String(a % 100) + '1';
    const zip = path.join(tmp, 'ged.zip');
    if (await telecharger(`${BASE}/ged/ged${v}-csv.zip`, zip)) {
      const dossier = path.join(tmp, 'ged');
      execFileSync('unzip', ['-o', '-q', zip, '-d', dossier]);
      for (const f of fs.readdirSync(dossier).filter((n) => n.endsWith('.csv'))) lireCsv(fs.readFileSync(path.join(dossier, f), 'utf8'), c.ajouter);
      sources.push('GED ' + String(a % 100) + '.1');
      close = a - 1;
    }
  }
  if (!close) throw new Error('GED introuvable : rien écrit');
  let dernierMois = null;
  for (let a = close + 1; a <= annee; a++) {
    for (let m = 1; m <= 12; m++) {
      const csv = path.join(tmp, 'c.csv');
      const nom = `GEDEvent_v${a % 100}_0_${m}.csv`;
      if (!await telecharger(`${BASE}/candidateged/${nom}`, csv)) continue;
      lireCsv(fs.readFileSync(csv, 'utf8'), c.ajouter);
      dernierMois = `${a % 100}.0.${m}`;
    }
  }
  if (dernierMois) sources.push('Candidate ' + dernierMois);
  const pays = c.bilan();
  fs.writeFileSync(SORTIE, JSON.stringify({
    source: 'UCDP ' + sources.join(' et ') + ' — Université d’Uppsala, CC BY 4.0', url: 'https://ucdp.uu.se/downloads/',
    debut: DEBUT + '-01-01', enCours: String(c.anneeEnCours), jusqua: c.jusqua(), pays,
  }) + '\n');
  console.log('UCDP : ' + sources.join(', ') + ' ; ' + Object.keys(pays).length + ' pays');
  for (const [cy, p] of Object.entries(pays)) console.log(cy, Object.values(p.annees).reduce((s, v) => s + v[0], 0), 'événements, dernier', p.dernier);
}

if (require.main === module) principal().catch((e) => { console.error(e.message); process.exit(1); });
module.exports = { lireCsv, cumulateur, PAYS };

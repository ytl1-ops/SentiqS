#!/usr/bin/env node
// Construit web/assets/cartes/XX.json (un fond par pays) à partir de Natural
// Earth (domaine public) : contours des régions et position des localités ;
// les petites villes viennent de GeoNames (paquet all-the-cities, CC BY 4.0),
// à installer dans le même dossier.
// Usage : node scripts/construire-cartes.js <dossier contenant
// ne_10m_admin_1_states_provinces.geojson et ne_10m_populated_places_simple.geojson>
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { paysAEcrire } = require('./lib/bulletin');
const src = process.argv[2];
const { lieuxConnus } = require('./lib/incidents-verifies');
if (!src) throw new Error('dossier source manquant');
const lire = (n) => JSON.parse(fs.readFileSync(path.join(src, n), 'utf8')).features;
const regions = lire('ne_10m_admin_1_states_provinces.geojson');
const villes = lire('ne_10m_populated_places_simple.geojson');
const geonames = require(path.resolve(src, 'node_modules', 'all-the-cities'));
const SORTIE = path.join(__dirname, '..', 'web', 'assets', 'cartes');
const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// Graphies françaises ou d'usage qui ne sont pas dans Natural Earth : nom
// affiché → noms à chercher (région, puis ville chef-lieu).
const ALIAS = {
  'Darfour': ['North Darfur', 'Southern Darfur', 'Western Darfur', 'Central Darfur', 'Eastern Darfur'],
  'Kordofan': ['North Kordufan', 'South Kordufan'], 'Niger State': ['Niger'], 'Extrême-Nord': ['Extreme-Nord', 'Far North'],
  'Lower Shabelle': ['Shabeellaha Hoose'], 'Middle Shabelle': ['Shabeellaha Dhexe'], 'Mogadiscio': ['Mogadishu'], 'Djouba': ['Juba'],
  'Lac Tchad': ['Bol'], 'Ituri': ['Bunia'], 'Tombouctou': ['Timbuktu'], "Fada N'Gourma": ["Fada Ngourma", 'Gourma'],
  'Tillabéri': ['Tillaberi'], 'North Kivu': ['Nord-Kivu'], 'South Kivu': ['Sud-Kivu'], 'Addis-Abeba': ['Addis Ababa'],
  'Plateau State': ['Plateau'], 'Delta State': ['Delta'], 'Rivers State': ['Rivers'], 'FCT': ['Federal Capital Territory'], 'Nasarawa': ['Nassarawa'],
  'Port-Soudan': ['Port Sudan'], "N'Zérékoré": ['Nzerekore'], 'Central Region': ['Central'], 'Eastern Region': ['Eastern'],
  'Western Region': ['Western'], 'Volta Region': ['Volta'], 'Atacora': ['Atakora'], 'Nord-Kivu': ['Nord-Kivu'], 'Sud-Kivu': ['Sud-Kivu'], 'Kivu': ['Nord-Kivu', 'Sud-Kivu'],
};

function simplifier(pts, tol) {
  if (pts.length < 4) return pts;
  const garde = new Uint8Array(pts.length); garde[0] = garde[pts.length - 1] = 1;
  const pile = [[0, pts.length - 1]];
  while (pile.length) {
    const [a, b] = pile.pop(); let dmax = 0, i = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
    for (let k = a + 1; k < b; k++) {
      const [x, y] = pts[k];
      const t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
      const d = Math.hypot(x - ax - t * dx, y - ay - t * dy);
      if (d > dmax) { dmax = d; i = k; }
    }
    if (dmax > tol) { garde[i] = 1; pile.push([a, i], [i, b]); }
  }
  return pts.filter((_, k) => garde[k]);
}

fs.mkdirSync(SORTIE, { recursive: true });
const MARGE = 190; // place des pays limitrophes autour du pays (sur 1000)
const duPays = (cy) => regions.filter((f) => f.properties.iso_a2 === cy || (cy === 'SO' && f.properties.adm0_a3 === 'SOL'));
const anneauxDe = (f) => { const g = f.geometry; return (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map((p) => p[0]); };
// Deux pays sont limitrophes quand leurs contours ont au moins deux sommets communs.
const sommets = new Map(paysAEcrire().map((cy) => [cy, new Set(duPays(cy).flatMap(anneauxDe).flat().map((p) => p[0].toFixed(2) + ' ' + p[1].toFixed(2)))]));
const limitrophes = (cy) => [...sommets.keys()].filter((v) => {
  if (v === cy) return false;
  let n = 0;
  for (const s of sommets.get(cy)) if (sommets.get(v).has(s) && ++n >= 2) return true;
  return false;
});
let total = 0;
for (const cy of paysAEcrire()) {
  const feats = regions.filter((f) => f.properties.iso_a2 === cy || (cy === 'SO' && f.properties.adm0_a3 === 'SOL'));
  if (!feats.length) { console.warn(cy + ' : aucun contour'); continue; }
  const anneaux = feats.map((f) => {
    const g = f.geometry;
    return (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map((p) => p[0]);
  });
  // Les îlots lointains (moins de 1 % de la plus grande surface) sortent du cadre.
  const aire = (r) => { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s); };
  const amax = Math.max(...anneaux.flat().map(aire));
  const utiles = anneaux.map((l) => l.filter((r) => aire(r) >= amax * 0.005));
  const tout = utiles.flat(2);
  const lons = tout.map((p) => p[0]), lats = tout.map((p) => p[1]);
  const o = Math.min(...lons), e = Math.max(...lons), s = Math.min(...lats), n = Math.max(...lats);
  const k = Math.cos((s + n) / 2 * Math.PI / 180);
  const ech = 1000 / Math.max((e - o) * k, n - s);
  const proj = ([lon, lat]) => [Math.round((lon - o) * k * ech), Math.round((n - lat) * ech)];
  const dRegion = utiles.map((l) => l.map((r) => 'M' + simplifier(r.map(proj), 2.5).map((p) => p.join(' ')).join('L') + 'Z').join(''));
  const lieux = {};
  const ajouter = (nom, lon, lat) => {
    const [x, y] = proj([lon, lat]);
    if (nom && !lieux[nom] && x >= -20 && y >= -20 && x <= 1020 && y <= 1020) lieux[nom] = [x, y];
  };
  const vs = villes.filter((v) => v.properties.iso_a2 === cy || (cy === 'SO' && v.properties.adm0_a3 === 'SOL'));
  vs.forEach((v) => ajouter(v.properties.name, v.geometry.coordinates[0], v.geometry.coordinates[1]));
  feats.forEach((f) => { if (f.properties.latitude != null) ajouter(f.properties.name, f.properties.longitude, f.properties.latitude); });
  for (const [nom, cibles] of Object.entries(ALIAS)) {
    const pts = cibles.map((c) => Object.keys(lieux).find((l) => norm(l) === norm(c))).filter(Boolean).map((l) => lieux[l]);
    if (pts.length && !lieux[nom]) lieux[nom] = [0, 1].map((i) => Math.round(pts.reduce((t, p) => t + p[i], 0) / pts.length));
  }
  // Localités des listes que Natural Earth n'a pas : GeoNames (CC BY 4.0).
  for (const { nom } of lieuxConnus(cy).values()) {
    if (Object.keys(lieux).some((l) => norm(l) === norm(nom))) continue;
    const v = geonames.filter((c) => c.country === cy && norm(c.name) === norm(nom)).sort((a, b) => b.population - a.population)[0];
    if (v) ajouter(nom, v.loc.coordinates[0], v.loc.coordinates[1]);
  }
  const l = Math.round((e - o) * k * ech), hh = Math.round((n - s) * ech);
  const voisins = limitrophes(cy).map((v) => {
    const rings = duPays(v).flatMap(anneauxDe).map((r) => r.map(proj))
      .filter((r) => r.some(([x, y]) => x > -MARGE && x < l + MARGE && y > -MARGE && y < hh + MARGE));
    // Étiquette au milieu de la partie visible, hors du pays représenté.
    const vus = rings.flat().filter(([x, y]) => x > -MARGE && x < l + MARGE && y > -MARGE && y < hh + MARGE);
    const moy = (i) => Math.round(vus.reduce((t, p) => t + p[i], 0) / (vus.length || 1));
    return { cy: v, d: rings.map((r) => 'M' + simplifier(r, 5).map((p) => p.join(' ')).join('L') + 'Z').join(''),
      x: Math.max(-MARGE + 60, Math.min(l + MARGE - 60, moy(0))), y: Math.max(-MARGE + 30, Math.min(hh + MARGE - 20, moy(1))) };
  });
  const json = JSON.stringify({ w: Math.round((e - o) * k * ech), h: Math.round((n - s) * ech), o, n, k, ech, voisins, regions: feats.map((f, i) => ({ n: f.properties.name, d: dRegion[i] })), lieux });
  fs.writeFileSync(path.join(SORTIE, cy + '.json'), json + '\n');
  total += json.length;
}
console.log('Cartes écrites : ' + fs.readdirSync(SORTIE).length + ', ' + Math.round(total / 1024) + ' Ko');

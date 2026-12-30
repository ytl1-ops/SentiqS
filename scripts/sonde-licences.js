'use strict';
// 30/12/2026 — droits des sources : relève, sur les pages de chaque éditeur,
// ce qu'il écrit sur la réutilisation (conditions, mentions légales, flux).
// Ne classe rien et ne touche pas au registre : relevé à relire.
const fs = require('node:fs');
const { lireRegistreFichier } = require('./lib/registre-page');
const { reglesRobots, cheminPermis } = require('./lib/fetch-respectueux');

const UA = 'SentiqSBot/1.0 (+https://sentiqs.com; verification des conditions de reutilisation)';
const LIEN = /mentions?[ -]l[eé]gales|conditions|terms|copyright|droits d|legal|termos|licen[cs]e|cgu\b|disclaimer|aviso legal|condiciones|reuse|r[eé]utilisation|republish|الشروط|حقوق/i;
const CLE = /commerci|comerci|reproduc|reprodu[cz]|redistribu|republi|r[ée]utilis|re-?use|creative ?commons|CC[ -]BY|droits? r[ée]serv|rights reserved|direitos reserv|syndicat|\bRSS\b|autorisation|permission|autoriza|personal use|usage (strictement )?(personnel|priv)|private use|public domain|domaine public|open (government )?licen|جميع الحقوق/i;

const texte = (h) => String(h).replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<\/(p|li|div|h\d|tr|section)>|<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;|&#160;/g, ' ').replace(/&copy;/g, '©').replace(/&amp;/g, '&')
  .replace(/&#8217;|&rsquo;|&#039;/g, "'").replace(/&eacute;/g, 'é').replace(/[ \t]+/g, ' ');

function phrases(t, max) {
  const vues = new Set(); const out = [];
  for (const p of t.split(/\n|(?<=[.!?])\s+/)) {
    const s = p.trim();
    if (s.length < 12 || !CLE.test(s) || vues.has(s)) continue;
    vues.add(s); out.push(s.slice(0, 320));
    if (out.length >= max) break;
  }
  return out;
}

const robots = new Map();
async function lire(url) {
  const u = new URL(url);
  if (!robots.has(u.origin)) {
    robots.set(u.origin, fetch(u.origin + '/robots.txt', { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(8000) })
      .then(async (r) => (r.ok ? reglesRobots(await r.text()) : [])).catch(() => []));
  }
  const regles = await robots.get(u.origin);
  if (regles.length && !cheminPermis(regles, u.pathname + u.search)) return { statut: 'robots' };
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html,application/xml;q=0.9,*/*;q=0.5' }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) return { statut: String(r.status) };
    return { statut: 'ok', url: r.url, corps: (await r.text()).slice(0, 1500000) };
  } catch (e) { return { statut: e.name === 'TimeoutError' ? 'delai' : 'reseau' }; }
}

async function examiner(domaine, sources, extra) {
  const res = { domaine, ids: sources.map((s) => s.id), pages: [], flux: null, accueil: null, pied: [] };
  const flux = sources.find((s) => s.rss);
  if (flux) {
    const f = await lire(flux.rss);
    res.flux = { statut: f.statut };
    if (f.corps) {
      res.flux.items = (f.corps.match(/<(item|entry)[\s>]/g) || []).length;
      const dates = [...f.corps.matchAll(/<(pubDate|dc:date|updated|published)>([^<]+)</g)].map((x) => Date.parse(x[2].trim())).filter(Boolean);
      res.flux.sur7j = dates.filter((t) => Date.now() - t < 7 * 864e5).length;
      const m = [...f.corps.slice(0, 6000).matchAll(/<(copyright|rights|dc:rights|creativeCommons:license)[^>]*>([\s\S]*?)<\/\1>/gi)];
      res.flux.droits = m.map((x) => x[2].replace(/<!\[CDATA\[|\]\]>/g, '').trim().slice(0, 300));
      res.flux.licenceCC = [...new Set(f.corps.match(/creativecommons\.org\/(licenses|publicdomain)\/[a-z0-9.\/-]+/gi) || [])].slice(0, 3);
    }
  }
  let racine;
  try { racine = new URL(extra || (sources[0].url || sources[0].rss)).origin; } catch { return res; }
  const a = await lire(extra || racine + '/');
  res.accueil = a.statut;
  if (!a.corps) return res;
  res.licenceCC = [...new Set(a.corps.match(/creativecommons\.org\/(licenses|publicdomain)\/[a-z0-9.\/-]+/gi) || [])].slice(0, 3);
  res.pied = phrases(texte(a.corps), 6);
  const liens = new Map();
  for (const m of a.corps.matchAll(/<a\b[^>]*?href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const lib = texte(m[2]).trim();
    if (!LIEN.test(lib) && !LIEN.test(m[1])) continue;
    if (lib.length > 80) continue;
    try { const h = new URL(m[1], a.url); if (/^https?:/.test(h.protocol)) liens.set(h.href, lib.slice(0, 60)); } catch { /* lien illisible */ }
  }
  for (const [url, lib] of [...liens].slice(0, 4)) {
    const p = await lire(url);
    const page = { url, lib, statut: p.statut };
    if (p.corps) {
      page.phrases = phrases(texte(p.corps), 14);
      page.licenceCC = [...new Set(p.corps.match(/creativecommons\.org\/(licenses|publicdomain)\/[a-z0-9.\/-]+/gi) || [])].slice(0, 3);
    }
    res.pages.push(page);
  }
  return res;
}

(async () => {
  const sortie = process.argv[2] || 'scripts/config/sonde-licences.json';
  const extra = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3], 'utf8')) : null;
  let lots;
  if (extra) lots = extra.map((e) => [e.domaine, [e], e.page]);
  else {
    const { srcs } = lireRegistreFichier('web/SentiqS_Web.html');
    const m = new Map();
    for (const s of srcs) {
      const h = new URL(s.rss || s.url).hostname.replace(/^www\./, '');
      if (!m.has(h)) m.set(h, []);
      m.get(h).push(s);
    }
    lots = [...m];
  }
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: 16 }, async () => {
    while (i < lots.length) {
      const [d, s, page] = lots[i++];
      try { out.push(await examiner(d, s, page)); } catch (e) { out.push({ domaine: d, erreur: String(e.message).slice(0, 100) }); }
    }
  }));
  out.sort((x, y) => x.domaine.localeCompare(y.domaine));
  fs.writeFileSync(sortie, JSON.stringify({ date: new Date().toISOString(), domaines: out }, null, 1));
  console.log(out.length, 'domaines,', out.filter((r) => r.accueil === 'ok').length, 'accueils lus');
  process.exit(0);
})();

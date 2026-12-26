// Banc : touche chaque bouton de chaque module sur téléphone et note ceux qui ne font rien.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const WEB = process.cwd() + '/essai/web', OUT = '/tmp/m';
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
const PAYS = ['BF', 'CI', 'GH', 'GN', 'LR', 'NE'];
const CIBLES = 'button,a[href],[onclick],[role=button],[data-filtre],summary,select,input[type=checkbox],input[type=radio]';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const erreurs = [];
  p.on('pageerror', (e) => erreurs.push(e.message.slice(0, 160)));
  p.on('console', (m) => { if (/^OUVRE/.test(m.text())) console.log(m.text().slice(0, 400)); });
  p.on('dialog', (d) => d.dismiss().catch(() => {}));
  await p.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'app.local') return r.abort();
    const f = path.join(WEB, decodeURIComponent(u.pathname));
    if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await p.addInitScript((pays) => {
    localStorage.setItem('sentinel_theme_choix', 'light'); localStorage.setItem('sentiqs_mes_pays', JSON.stringify(pays));
    window.__effets = [];
    window.open = () => { window.__effets.push('ouvre'); return null; };
    window.print = () => window.__effets.push('imprime');
    window.confirm = () => { window.__effets.push('confirme'); return false; };
    window.alert = () => window.__effets.push('alerte');
    navigator.share = async () => { window.__effets.push('partage'); };
    if (navigator.clipboard) navigator.clipboard.writeText = async () => { window.__effets.push('copie'); };
    document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href]'); if (a && !/^#?$/.test(a.getAttribute('href'))) { e.preventDefault(); window.__effets.push('lien'); } }, true);
    const c = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { window.__effets.push(this.download ? 'télécharge' : 'lien'); };
  }, PAYS);
  await p.goto('http://app.local/SentiqS_Web.html');
  await p.waitForTimeout(3000);
  await p.getByText('Passer').click({ timeout: 3000 }).catch(() => {});
  await p.waitForTimeout(1500);
  const srcs = await p.evaluate(() => SRCS.filter((s) => /^https:/.test(s.rss || '') && !/google|bing|gdelt|reliefweb/.test(s.rss)).sort((a, b) => b.score - a.score).slice(0, 140));
  const flux = await Promise.all(srcs.map(async (s) => {
    try { const r = await fetch(s.rss, { headers: { 'User-Agent': 'SentiqSBot/1.0 (+https://sentiqs-235ce.web.app; veille)' }, signal: AbortSignal.timeout(10000) }); return r.ok ? { s, xml: await r.text() } : null; } catch (_) { return null; }
  }));
  const charger = () => p.evaluate(async (liste) => {
    document.querySelectorAll('#authOverlay, #splash, .splash').forEach((e) => e.remove());
    document.body.classList.remove('auth-lock', 'locked');
    let tous = [];
    for (const { s, xml } of liste) { try { tous = tous.concat(parseRSS(xml, s).slice(0, 20)); } catch (_) {} }
    ALL = dedupliquerArticles(tous.filter((a) => estRecentReel(a)));
    try { marquerDoublonsEntrePays(ALL); renderFeed(); updStats(); await SentiqV3.remplirMatinee(); await renderDashboard(); } catch (e) { return 'erreur ' + e.message; }
    return ALL.length;
  }, flux.filter(Boolean));
  await p.evaluate(() => { for (const n of ['ouvrirAssistant', 'ouvrirAccesRapide']) { const f = window[n]; window[n] = function () { console.log('OUVRE ' + n + ' ' + (new Error().stack || '').split('\n').slice(2, 5).join(' <- ')); return f.apply(this, arguments); }; } });
  console.log('actus', await charger());
  console.log('au départ', await p.evaluate(() => JSON.stringify({ assistant: !!document.querySelector('#assistant.on'), voiles: [...document.querySelectorAll('.ar-voile,.as-voile')].map((e) => e.parentElement.id + '.' + e.parentElement.className + ' ' + getComputedStyle(e.parentElement).display) })));
  await p.screenshot({ path: OUT + '/depart.jpg', type: 'jpeg', quality: 50 });
  const bilan = { vues: {} };
  const ouvrir = async (v) => {
    await p.evaluate(() => { try { if (document.querySelector('#assistant.on')) fermerAssistant(true); if (document.querySelector('.ar-voile') && typeof fermerAccesRapide === 'function') fermerAccesRapide(true); } catch (_) {} });
    await p.evaluate((v) => {
      // ferme tout ce qu'un bouton précédent a ouvert
      document.querySelectorAll('.modal.on,.mo.on,.overlay.on,.on.drawer,#v3Crise,.share-menu,.env-menu,[role=dialog]').forEach((e) => { if (e.id === 'v3Crise') e.remove(); else { e.classList.remove('on', 'open'); e.style.display = 'none'; } });
      document.body.classList.remove('modal-open');
      switchView(v, document.querySelector('.ntab[data-view="' + v + '"]')); window.scrollTo(0, 0);
    }, v);
    await p.waitForTimeout(900);
  };
  for (const v of ['dashboard', 'alertes', 'flux', 'recherche', 'analyse', 'agenda', 'rapports', 'params']) {
    await p.goto('http://app.local/SentiqS_Web.html'); await p.waitForTimeout(1800);
    await p.getByText('Passer').click({ timeout: 800 }).catch(() => {});
    await charger(); await ouvrir(v);
    erreurs.length = 0;
    const liste = await p.evaluate((sel) => {
      const vus = {}, out = [];
      const sig = (e) => e.tagName + '.' + String(e.className).split(' ')[0] + '|' + (e.getAttribute('onclick') || e.getAttribute('data-filtre') || '').replace(/'[^']*'|\d+/g, '').slice(0, 60);
      let i = 0;
      for (const e of document.querySelectorAll(sel)) {
        const r = e.getBoundingClientRect();
        if (r.width < 2 || r.height < 2 || getComputedStyle(e).visibility === 'hidden') continue;
        const s = sig(e); vus[s] = (vus[s] || 0) + 1;
        if (vus[s] > 2) continue;
        e.setAttribute('data-banc', ++i);
        out.push({ i, s, txt: (e.getAttribute('aria-label') || e.textContent || e.title || '').replace(/\s+/g, ' ').trim().slice(0, 50), h: Math.round(r.height), w: Math.round(r.width) });
      }
      return out;
    }, CIBLES);
    // fonctions citées par un onclick mais absentes
    const absentes = await p.evaluate(() => {
      const out = new Set();
      document.querySelectorAll('[onclick]').forEach((e) => {
        const c = e.getAttribute('onclick').replace(/'(\\.|[^'])*'|"(\\.|[^"])*"/g, "''");
        for (const m of c.matchAll(/(?<![.\w$])([A-Za-z_$][\w$]*)\s*\(/g)) {
          if (['if', 'for', 'function', 'return', 'switch', 'while', 'catch'].includes(m[1])) continue;
          let ok; try { ok = eval('typeof ' + m[1]) === 'function'; } catch (_) { ok = false; }
          if (!ok) out.add(m[1]);
        }
      });
      return [...out];
    });
    const muets = [], couverts = [], pannes = [];
    for (const c of liste.slice(0, 90)) {
      const etat = await p.evaluate(async (i) => {
        const e = document.querySelector('[data-banc="' + i + '"]');
        if (!e) return 'disparu';
        e.scrollIntoView({ block: 'center', inline: 'center' });
        await new Promise((r) => setTimeout(r, 80));
        const r = e.getBoundingClientRect();
        const t = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 20));
        if (!t || !(e === t || e.contains(t) || (t.closest('label') && t.closest('label').contains(e)))) return 'couvert par ' + (t ? t.tagName + '.' + String(t.className).slice(0, 30) + '#' + t.id : 'rien');
        if (e.tagName === 'SELECT' || e.disabled) return 'ok';
        window.__effets = [];
        let n = 0;
        const mo = new MutationObserver((l) => { n += l.filter((m) => !(m.target.id === 'v3Heure' || m.target.id === 'v3Age' || String(m.target.className).includes('ticker'))).length; });
        mo.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
        const y = window.scrollY, h = location.href, f = document.activeElement;
        e.click();
        await new Promise((r) => setTimeout(r, 900));
        mo.disconnect();
        return (n || window.__effets.length || Math.abs(window.scrollY - y) > 5 || location.href !== h) ? 'ok' : 'muet';
      }, c.i).catch((e) => 'page: ' + e.message.slice(0, 80));
      if (etat === 'muet') muets.push(c.txt + ' [' + c.s + ']');
      else if (etat.startsWith('couvert')) couverts.push(c.txt + ' [' + c.s + '] ' + etat);
      else if (etat !== 'ok' && etat !== 'disparu') pannes.push(c.txt + ' ' + etat);
      if (erreurs.length) { pannes.push(c.txt + ' [' + c.s + '] ERREUR ' + erreurs.splice(0).join(' / ')); }
      if (etat !== 'disparu') await ouvrir(v);
      else await ouvrir(v);
      // les repères sont perdus si la vue a été redessinée : on les repose
      await p.evaluate(({ sel, liste }) => {
        if (document.querySelectorAll('[data-banc]').length >= liste.length) return;
        const vus = {}; let i = 0;
        const sig = (e) => e.tagName + '.' + String(e.className).split(' ')[0] + '|' + (e.getAttribute('onclick') || e.getAttribute('data-filtre') || '').replace(/'[^']*'|\d+/g, '').slice(0, 60);
        document.querySelectorAll('[data-banc]').forEach((e) => e.removeAttribute('data-banc'));
        for (const e of document.querySelectorAll(sel)) {
          const r = e.getBoundingClientRect();
          if (r.width < 2 || r.height < 2 || getComputedStyle(e).visibility === 'hidden') continue;
          const s = sig(e); vus[s] = (vus[s] || 0) + 1;
          if (vus[s] > 2) continue;
          e.setAttribute('data-banc', ++i);
        }
      }, { sel: CIBLES, liste });
    }
    bilan.vues[v] = { testes: liste.length, muets, couverts, pannes: pannes.slice(0, 20), absentes };
    console.log(v, JSON.stringify(bilan.vues[v]));
  }
  fs.writeFileSync(OUT + '/boutons.json', JSON.stringify(bilan, null, 1));
  console.log('fini');
  await b.close();
})().catch((e) => { console.log('ECHEC', e.message); process.exit(0); });

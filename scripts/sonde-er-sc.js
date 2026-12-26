const get = async u => { try { const r = await fetch(u, { headers:{'User-Agent':'SentiqS-veille'}, signal: AbortSignal.timeout(12000) }); return [r.status, await r.text()]; } catch (e) { return [0, e.message]; } };
(async () => {
  for (const u of ['https://crfimmadagascar.org/feed/','https://www.rcoc.sc/feed/','https://issafrica.org/rss','https://www.lexpress.mu/rss','https://rmifcenter.org/feed/']) {
    const [s,t] = await get(u);
    const it = [...t.matchAll(/<item[\s\S]*?<\/item>/g)].slice(0,8).map(m => ((m[0].match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/)||[])[1]||'') + ' @' + (((m[0].match(/<pubDate>([\s\S]*?)<\/pubDate>/)||[])[1])||'').slice(5,16));
    console.log('F|'+u+'|'+s+'|'+it.join(' // '));
  }
  for (const d of ['https://www.statehouse.gov.sc','https://awate.com','https://martinplaut.com','https://eritrea-focus.org','https://www.africanews.com']) {
    for (const p of ['/terms','/terms-of-use','/copyright','/disclaimer','/about','/']) {
      const [s,t] = await get(d+p); if (s !== 200) continue;
      const x = t.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
      const h = [...x.matchAll(/.{0,120}(all rights reserved|non-?commercial|personal use|creative commons|reproduc|republish|©|copyright).{0,160}/gi)].slice(0,3).map(m=>m[0]);
      if (h.length) console.log('T|'+d+p+'|'+h.join(' ~~ '));
    }
  }
})();

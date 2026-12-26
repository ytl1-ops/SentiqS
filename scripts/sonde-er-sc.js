'use strict';
// Sonde jetable : quels flux gratuits répondent pour l'Érythrée et les Seychelles (robots.txt suivi).
const { fetchRespectueux } = require('./lib/fetch-respectueux');
const U = ['https://seychellesnation.com/?s=police&feed=rss2', 'https://seychellesnation.com/category/national/feed/', 'https://seychellesnation.com/category/crime/feed/', 'https://www.sbc.sc/news/feed/', 'https://www.sbc.sc/category/news/feed/', 'https://www.sbc.sc/?s=police&feed=rss2', 'https://www.statehouse.gov.sc/news/rss',
  'https://eritreahub.org/?feed=rss2', 'https://martinplaut.com/feed/', 'https://martinplaut.com/?s=eritrea&feed=rss2', 'https://assenna.com/feed/', 'https://www.tesfanews.net/feed/', 'https://eritreanpress.com/feed/', 'https://awate.com/category/news/feed/', 'https://shabait.com/category/news/feed/', 'https://shabait.com/?s=security&feed=rss2', 'https://www.africanews.com/feed/rss?themes=news', 'https://www.capitalethiopia.com/?s=eritrea&feed=rss2'];
(async () => {
  for (const u of U) {
    const r = await fetchRespectueux(u);
    if (!r.ok) { console.log('S|' + u + '|' + r.raison); continue; }
    const items = r.texte.match(/<(item|entry)[\s>][\s\S]*?<\/(item|entry)>/gi) || [];
    const d = items.map((it) => Date.parse((/<(pubDate|updated|dc:date|published)>([^<]+)</i.exec(it) || [])[2] || '')).filter(Boolean).sort((a, b) => b - a);
    const t = items.slice(0, 3).map((it) => (/<title[^>]*>([\s\S]*?)<\/title>/i.exec(it) || [])[1] || '').join(' // ').replace(/<!\[CDATA\[|\]\]>/g, '').slice(0, 300);
    const liens = items.length ? '' : (r.texte.match(/href="[^"]*(rss|feed)[^"]*"/gi) || []).slice(0, 5).join(' ');
    console.log('S|' + u + '|ok ' + items.length + ' | dernier ' + (d[0] ? new Date(d[0]).toISOString().slice(0, 10) : '?') + ' | ' + t + liens);
  }
})();

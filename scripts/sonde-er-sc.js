'use strict';
// Sonde jetable : quels flux gratuits répondent pour l'Érythrée et les Seychelles (robots.txt suivi).
const { fetchRespectueux } = require('./lib/fetch-respectueux');
const U = ['https://www.seychellesnewsagency.com/rss', 'https://www.seychellesnewsagency.com/feed', 'https://www.seychellesnewsagency.com/rss.xml', 'https://www.seychellesnewsagency.com/',
  'https://seychellesnation.com/feed/', 'https://www.nation.sc/feed', 'https://www.nation.sc/rss', 'https://www.sbc.sc/feed/', 'https://www.statehouse.gov.sc/rss', 'https://thepeopleseychelles.com/feed/',
  'https://eritreatoday.com/feed', 'https://www.eritreatoday.com/rss.xml', 'https://awate.com/feed/', 'https://eritreahub.org/feed/', 'https://www.eritrea-focus.org/feed/', 'https://erena.org/feed/',
  'https://addisstandard.com/feed/', 'https://news.un.org/feed/subscribe/en/news/region/africa/feed/rss.xml', 'https://news.un.org/feed/subscribe/fr/news/region/africa/feed/rss.xml', 'https://shabait.com/feed/'];
(async () => {
  for (const u of U) {
    const r = await fetchRespectueux(u);
    if (!r.ok) { console.log('S|' + u + '|' + r.raison); continue; }
    const items = r.texte.match(/<(item|entry)[\s>][\s\S]*?<\/(item|entry)>/gi) || [];
    const d = items.map((it) => Date.parse((/<(pubDate|updated|dc:date|published)>([^<]+)</i.exec(it) || [])[2] || '')).filter(Boolean).sort((a, b) => b - a);
    const t = items.slice(0, 3).map((it) => (/<title[^>]*>([\s\S]*?)<\/title>/i.exec(it) || [])[1] || '').join(' // ').replace(/<!\[CDATA\[|\]\]>/g, '').slice(0, 220);
    const liens = items.length ? '' : (r.texte.match(/href="[^"]*(rss|feed)[^"]*"/gi) || []).slice(0, 5).join(' ');
    console.log('S|' + u + '|ok ' + items.length + ' | dernier ' + (d[0] ? new Date(d[0]).toISOString().slice(0, 10) : '?') + ' | ' + t + liens);
  }
})();

/**
 * The one piece of server code on www.jcady.org: /articles.json, the newest
 * articles on Jeff's Substack, for the scrolling strip on the home page.
 *
 * It reads the public feed, which only holds articles that are out, so a
 * scheduled article shows up by itself after it publishes and never before.
 * Every other address is a plain file and doesn't run this (run_worker_first
 * in wrangler.jsonc). If Substack can't be read, the page keeps the articles
 * written in index.html.
 */
const SITE = 'https://jeffreycady1.substack.com';
const KEEP = 12;        // articles in the strip
const MINUTES = 30;     // how long a copy of the feed is reused

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) => s.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|([a-z]+));/gi, (all, hex, dec, name) => {
  if (name) return NAMED[name.toLowerCase()] ?? all;
  const code = hex ? parseInt(hex, 16) : Number(dec);
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
});

function field(item, tag) {
  const m = item.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
  if (!m) return '';
  const cdata = m[1].match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  return decode(cdata ? cdata[1] : m[1]).replace(/\s+/g, ' ').trim();
}

export function readFeed(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, whole]) => {
    const item = whole.replace(/<content:encoded>[\s\S]*?<\/content:encoded>/g, ''); // the article itself isn't needed
    const time = Date.parse(field(item, 'pubDate'));
    return {
      title: field(item, 'title').slice(0, 160),
      subtitle: field(item, 'description').slice(0, 220),
      url: field(item, 'link'),
      date: Number.isNaN(time) ? '' : new Date(time).toISOString(),
    };
  }).filter((a) => a.title && /^https:\/\/jeffreycady1\.substack\.com\/p\/[\w-]+$/.test(a.url)).slice(0, KEEP);
}

const json = (body, status, cache) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff' },
});

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/articles.json') return env.ASSETS.fetch(request);
    if (request.method !== 'GET' && request.method !== 'HEAD') return json({ articles: [] }, 405, 'no-store');
    try {
      const feed = await fetch(`${SITE}/feed`, {
        headers: { Accept: 'application/rss+xml' },
        signal: AbortSignal.timeout(8000),
        cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': MINUTES * 60, '300-599': 0 } },
      });
      const articles = feed.ok ? readFeed(await feed.text()) : [];
      if (articles.length) return json({ articles }, 200, 'public, max-age=600');
      console.error(`Substack feed: status ${feed.status}, no articles read`);
    } catch (e) {
      console.error(`Substack feed: ${e.message}`);
    }
    return json({ articles: [] }, 502, 'no-store');
  },
};

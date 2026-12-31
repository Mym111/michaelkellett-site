// Fresh stories and current stream ids for /lookout. Reads public news feeds, keeps each headline, the feed's own
// short description, its picture and its link, and mixes the sources so no one of them takes over.
// Nothing about the visitor is used, stored or logged. Add ?check to see how each source is doing.
const SOURCES = [
  // name, feed address, how many stories to take
  // CBC's feed turns this server away (Dec 2026), so CTV stands in for it
  ['CTV News', 'https://www.ctvnews.ca/arc/outboundfeeds/rss/?outputType=xml', 3],
  ['Global News', 'https://globalnews.ca/feed/', 3],
  ['BBC News', 'https://feeds.bbci.co.uk/news/world/rss.xml', 3],
  ['The Guardian', 'https://www.theguardian.com/international/rss', 2],
  ['Polygon', 'https://www.polygon.com/feed/', 2],
  ['Eurogamer', 'https://www.eurogamer.net/feed', 1],
  ['Colossal', 'https://www.thisiscolossal.com/feed/', 1],
  ['Hyperallergic', 'https://hyperallergic.com/rss/', 1],
  ['NASA', 'https://www.nasa.gov/feed/', 1],
  ['Ars Technica', 'https://feeds.arstechnica.com/arstechnica/index', 1],
];
const CHANNELS = { cbc: '@CBCNewsToronto', aje: '@aljazeeraenglish', twn: '@weathernetwork' };
const KEEP = 600; // seconds
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; Lookout/1.0; +https://michaelkellett.com)', accept: 'application/rss+xml, application/xml, text/xml, text/html;q=0.8, */*;q=0.5' };

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…', eacute: 'é', egrave: 'è', ccedil: 'ç' };
const MARKS = { acute: '\u0301', grave: '\u0300', circ: '\u0302', uml: '\u0308', tilde: '\u0303', cedil: '\u0327', ring: '\u030a', caron: '\u030c' };
const decode = (s) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => {
  if (e[0] !== '#') { // letters with accents: &aacute; is a plus an acute
    const mark = e.match(/^([a-z])(acute|grave|circ|uml|tilde|cedil|ring|caron)$/i);
    return mark ? (mark[1] + MARKS[mark[2].toLowerCase()]).normalize('NFC') : NAMED[e.toLowerCase()] ?? m;
  }
  const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1);
  return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '';
});
const raw = (item, tag) => {
  const m = item.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'i'));
  return m ? m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim() : '';
};
const plain = (s) => decode(decode(s).replace(/<(script|style|figure)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const https = (u) => { try { const x = new URL(decode(u)); if (x.protocol === 'http:') x.protocol = 'https:'; return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };

const SKIP = /^APOD:|walkthrough|\b(all|every) .+ locations?\b|\bhow to (get|find|beat|unlock)\b|connections (hints|answers)|wordle|strands hints/i; // game guides and puzzle answers
function short(text) { // up to two sentences, and never a wall of text
  const s = text.replace(/\s*Do stories and artists like this matter to you\?.*$/i, '').replace(/\s*(The post .* appeared first on .*|Continue reading\.*|Read more\.*|\[…\]|\[\.\.\.\])\s*$/i, '').replace(/[\s*]+$/, '');
  if (s.length <= 165) return s;
  const end = Math.max(...['. ', '? ', '! '].map((p) => s.lastIndexOf(p, 164)));
  return end > 60 ? s.slice(0, end + 1) : s.slice(0, s.lastIndexOf(' ', 158)).replace(/[,;:–—-]$/, '') + '…';
}
const smaller = (u) => u.replace(/(ctvnews\.ca\/resizer\/.*[?&]width=)\d+&height=\d+/, '$1480&height=360').replace(/(nasa\.gov\/.*[?&]w=)\d+/, '$1480').replace(/(polygonimages\.com\/[^?]+)$/, '$1?fit=crop&w=480&h=360');
function picture(item) {
  const found = [];
  for (const [tag] of item.matchAll(/<(?:media:content|media:thumbnail|enclosure)\b[^>]*>/gi)) {
    const url = tag.match(/\burl=["']([^"']+)/i)?.[1];
    if (!url || /(video|audio)\//i.test(tag) || /medium=["']video/i.test(tag)) continue;
    found.push([+(tag.match(/\bwidth=["'](\d+)/i)?.[1] || 400), url]);
  }
  if (found.length) return https(found.sort((a, b) => Math.abs(a[0] - 480) - Math.abs(b[0] - 480))[0][1]);
  const img = decode(item).match(/<img\b[^>]*\bsrc=["']([^"']+)/i)?.[1];
  return img ? https(img) : '';
}
function parse(xml, src, take) {
  const out = [];
  for (const [item] of xml.matchAll(/<(item|entry)\b[\s\S]*?<\/\1>/gi)) {
    const t = plain(raw(item, 'title'));
    const say = short(plain(raw(item, 'description') || raw(item, 'summary') || raw(item, 'content:encoded') || raw(item, 'content')));
    const u = https(raw(item, 'link') || item.match(/<link\b[^>]*\bhref=["']([^"']+)/i)?.[1] || '');
    const at = Date.parse(raw(item, 'pubDate') || raw(item, 'published') || raw(item, 'updated') || raw(item, 'dc:date')) || 0;
    const when = at > Date.now() ? 0 : at; // some feeds (CTV) stamp stories in the future; better no time than a wrong one
    const img = picture(item);
    if (at && Date.now() - at > 7 * 864e5) continue; // a week old is not news
    if (t && u && img && !SKIP.test(t) && say.length > 30 && t.length < 130) out.push({ t, say, u, src, img: smaller(img), at: when });
    if (out.length >= take) break;
  }
  return out;
}
const get = async (url) => {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(6000), cf: { cacheTtl: KEEP, cacheEverything: true } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
};

export async function onRequestGet({ request }) {
  const check = new URL(request.url).searchParams.has('check');
  const [feeds, lives, lofi] = await Promise.all([
    Promise.allSettled(SOURCES.map(async ([name, url, take]) => parse(await get(url), name, take))),
    Promise.allSettled(Object.values(CHANNELS).map(async (h) => {
      const page = await get(`https://www.youtube.com/${h}/live`);
      const id = page.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})"/)?.[1];
      if (!id) throw new Error('no live stream found');
      return id;
    })),
    // Lofi Girl runs many streams at once, so look for the main one by its title: its picture's address comes just before
    get('https://www.youtube.com/@LofiGirl/streams').then((page) => {
      const end = page.indexOf('lofi hip hop radio');
      const ids = end < 0 ? [] : [...page.slice(0, end).matchAll(/\/vi\/([\w-]{11})\//g)];
      if (!ids.length) throw new Error('no main stream found');
      return ids.pop()[1];
    }).then((value) => ({ value }), (reason) => ({ reason })),
  ]);
  const lists = feeds.map((f) => (f.status === 'fulfilled' ? [...f.value] : []));
  const stories = [], seen = new Set();
  while (lists.some((l) => l.length)) for (const l of lists) { // one from each in turn
    const s = l.shift();
    if (s && !seen.has(s.u)) { seen.add(s.u); stories.push(s); }
  }
  const live = {};
  Object.keys(CHANNELS).forEach((k, i) => { if (lives[i].status === 'fulfilled') live[k] = lives[i].value; });
  if (lofi.value) live.lofi = lofi.value;
  const body = { at: Date.now(), stories, live };
  if (check) body.check = [...SOURCES.map(([n], i) => [n, feeds[i].status === 'fulfilled' ? feeds[i].value.length : String(feeds[i].reason)]), ...Object.keys(CHANNELS).map((k, i) => [k, lives[i].value || String(lives[i].reason)]), ['lofi', lofi.value || String(lofi.reason)]];
  return new Response(JSON.stringify(body), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': check || !stories.length ? 'no-store' : `public, max-age=${KEEP}` },
  });
}

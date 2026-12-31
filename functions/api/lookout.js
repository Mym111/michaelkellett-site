// Fresh stories and current stream ids for /lookout. Reads public news feeds, keeps each headline, the feed's own
// short description, its picture and its link, and sorts them into three moods: news, fun and weather.
// Nothing about the visitor is used, stored or logged. Add ?check to see how each source is doing.
const yt = (id) => `https://www.youtube.com/feeds/videos.xml?channel_id=${id}`;
const SOURCES = {
  // name, feed address, how many stories to take
  news: [
    // CBC's feed turns this server away (Dec 2026), so CTV stands in for it
    ['CTV News', 'https://www.ctvnews.ca/arc/outboundfeeds/rss/?outputType=xml', 4],
    ['Global News', 'https://globalnews.ca/feed/', 3],
    ['BBC News', 'https://feeds.bbci.co.uk/news/world/rss.xml', 3],
    ['The Guardian', 'https://www.theguardian.com/international/rss', 3],
  ],
  fun: [
    ['Polygon', 'https://www.polygon.com/feed/', 3],
    ['Rotten Tomatoes Trailers', yt('UCi8e0iOVk1fEOogdfu4YgfA'), 3],
    ['Variety', 'https://variety.com/feed/', 2],
    ['Dropout', yt('UCPDXXXJj9nax0fr0Wfc048g'), 2],
    ['Colossal', 'https://www.thisiscolossal.com/feed/', 1],
    ['AV Club', 'https://www.avclub.com/rss', 2],
    ['IGN', yt('UCKy1dAqELo0zrOtPkf0eTMw'), 2],
    ['Eurogamer', 'https://www.eurogamer.net/feed', 2],
    ['Critical Role', yt('UCpXBGqwsBkpvcYjsJBQ7LEQ'), 1],
    ['Hyperallergic', 'https://hyperallergic.com/rss/', 1],
    ['Kurzgesagt', yt('UCsXVk37bltHxD1rDPwtNM8Q'), 1],
    ['NASA', 'https://www.nasa.gov/feed/', 1],
    ['NPR Music', yt('UC4eYXhJI4-7wSWc8UNRwD4A'), 1],
    ['Ars Technica', 'https://feeds.arstechnica.com/arstechnica/index', 1],
  ],
};
const TRENDS = 'https://trends.google.com/trending/rss?geo=CA'; // what people in Canada are searching for, with a news story for each
const FORECAST = 'https://weather.gc.ca/rss/weather/43.37_-80.98_e.xml'; // Environment Canada, Stratford
const CHANNELS = { cbc: '@CBCNewsToronto', cbcn: '@CBCNews', aje: '@aljazeeraenglish', twn: '@weathernetwork', ross: '@bobross_thejoyofpainting', mst: '@MST3K', cats: '@kittenacademy', bay: '@MontereyBayAquarium' };
const KEEP = 600; // seconds
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; Lookout/1.0; +https://michaelkellett.com)', accept: 'application/rss+xml, application/xml, text/xml, text/html;q=0.8, */*;q=0.5', 'accept-language': 'en-CA,en;q=0.9' };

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
const smaller = (u) => u.replace(/(ctvnews\.ca\/resizer\/.*[?&]width=)\d+&height=\d+/, '$1480&height=360').replace(/(nasa\.gov\/.*[?&]w=)\d+/, '$1480').replace(/(variety\.com\/[^?]+)$/, '$1?w=480').replace(/(polygonimages\.com\/[^?]+)$/, '$1?fit=crop&w=480&h=360');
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
const blurb = (s) => s.split(/\s*(?:►|▶|https?:|Subscribe\b|SUBSCRIBE\b|Sign up\b|Buy Tickets\b|#\w)/)[0]; // video descriptions turn into adverts after the first lines
function parse(xml, src, take) {
  const out = [];
  for (const [item] of xml.matchAll(/<(item|entry)\b[\s\S]*?<\/\1>/gi)) {
    const video = raw(item, 'yt:videoId');
    const t = plain(raw(item, 'title'));
    let say = short(video ? blurb(plain(raw(item, 'media:description'))) : plain(raw(item, 'description') || raw(item, 'summary') || raw(item, 'content:encoded') || raw(item, 'content')));
    if (say.startsWith(t) || (video && /sponsor|^sources|^\W*$/i.test(say))) say = '';
    say = say.replace(/^.{0,40}\| \w+ \d+, \d{4} /, '');                      // NPR's byline and date
    const u = https(raw(item, 'link') || item.match(/<link\b[^>]*\bhref=["']([^"']+)/i)?.[1] || '');
    const at = Date.parse(raw(item, 'pubDate') || raw(item, 'published') || raw(item, 'updated') || raw(item, 'dc:date')) || 0;
    const when = at > Date.now() ? 0 : at; // some feeds (CTV) stamp stories in the future; better no time than a wrong one
    const img = video ? '' : picture(item);
    if (at && Date.now() - at > (video ? 21 : 7) * 864e5) continue; // a week old is not news
    if (!t || !u || SKIP.test(t) || t.length >= 130) continue;
    if (video) { if (!/\/shorts\//.test(u) && !/#short/i.test(item) && /^[\w-]{11}$/.test(video)) out.push({ t, say: say || `New from ${src}.`, u, src, yt: video, from: src, at: when }); }
    else if (img && (say.length > 30 || (!say && src === 'AV Club')) && !/\/the-curator\//.test(u)) out.push({ t, say, u, src, img: smaller(img), at: when });
    if (out.length >= take) break;
  }
  return out;
}
function trending(xml) {
  const out = [];
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)) {
    const q = plain(raw(item, 'title')), n = raw(item, 'ht:news_item');
    const t = plain(raw(n, 'ht:news_item_title')), u = https(raw(n, 'ht:news_item_url')), img = https(raw(n, 'ht:news_item_picture') || raw(item, 'ht:picture')), src = plain(raw(n, 'ht:news_item_source'));
    if (/[a-z]/i.test(q) && t && u && img && src && t.length < 130) out.push({ t, say: `Trending in Canada: people are searching for “${q}”.`, u, src, img, at: 0 });
    if (out.length >= 5) break;
  }
  return out;
}
// Environment Canada writes one entry for each day and each night. A day and its night share a mountain
const code = (s) => /thunder/i.test(s) ? 95 : /snow|flurr|blizzard|ice pellets/i.test(s) ? 73 : /rain|shower/i.test(s) ? 63 : /drizzle/i.test(s) ? 53 : /\bfog|mist|haze|smoke/i.test(s) ? 45 : /mix of sun|partly|cloudy periods|sunny periods|few clouds|clearing|increasing cloud/i.test(s) ? 2 : /cloud|overcast/i.test(s) ? 3 : 0;
const figures = (s) => s.replace(/\bminus (\d+)/gi, '−$1').replace(/\bplus (\d+)/gi, '$1').replace(/\b(High|Low|Temperature \w+ to) zero\b/gi, '$1 0').replace(/ percent/g, '%').replace(/\b(High|Low|Wind chill|Humidex) (−?\d+)/g, '$1 $2°');
function forecast(xml) {
  const days = [], alerts = [];let now = null;
  for (const [item] of xml.matchAll(/<entry>[\s\S]*?<\/entry>/gi)) {
    const title = plain(raw(item, 'title')), kind = item.match(/<category\b[^>]*term="([^"]*)/i)?.[1] || '', u = https(item.match(/<link\b[^>]*\bhref="([^"]+)/i)?.[1] || ''), src = 'Environment Canada';
    const text = figures(plain(raw(item, 'summary')).replace(/\s*Forecast issued .*$/i, ''));
    if (/^current conditions/i.test(title)) { const m = title.match(/:\s*(?:(.*?),\s*)?(-?[\d.]+)\s*°C/); if (m) now = { say: m[1] || '', temp: +m[2], code: code(m[1] || '') }; continue; }
    if (/warnings and watches/i.test(kind) || /\b(warning|watch|advisory|statement)\b/i.test(title.split(':')[0])) {
      if (!/^no /i.test(title)) { const t = title.replace(/,[^,]*$/, '').toLowerCase().replace(/ - /, ': '); alerts.push({ t: t[0].toUpperCase() + t.slice(1), say: `In effect for the Stratford area. ${text}`.trim(), u, src, wx: 95, light: 1, at: 0 }); }
      continue;
    }
    const m = title.match(/^([A-Za-z ]+):\s*(.*)$/);if (!m || !text) continue;
    const night = /night/i.test(m[1]), last = days[days.length - 1];
    if (night && last && last.light && m[1].startsWith(last.day)) last.say += ` Overnight: ${figures(m[2]).replace(/\s*POP.*$/, '').replace(/^[A-Z]/, (c) => c.toLowerCase())}`;
    else days.push({ day: m[1], t: `${m[1]}: ${(figures(m[2]).match(/(High|Low) −?\d+°/i)?.[0] || figures(m[2]).split('.')[0]).replace(/^[A-Z]/, (c) => c.toLowerCase())}`, say: text, u, src, wx: code(m[2]), light: night ? 0 : 1, at: 0 });
  }
  return { now, stories: [...alerts, ...days] };
}
const OUTSIDE = /\b(snow\w*|storms?|blizzard|flood\w*|hurricane|tornado\w*|heat ?wave|weather|freezing rain|wildfires?|polar vortex|cold snap|typhoon|cyclone)\b/i;
const get = async (url) => {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(6000), cf: { cacheTtl: KEEP, cacheEverything: true } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
};

const turns = (lists) => { // one from each in turn, so no source takes over
  const out = [], seen = new Set();lists = lists.map((l) => [...l]);
  while (lists.some((l) => l.length)) for (const l of lists) { const s = l.shift(); if (s && !seen.has(s.u)) { seen.add(s.u); out.push(s); } }
  return out;
};

export async function onRequestGet({ request }) {
  const check = new URL(request.url).searchParams.has('check'), report = [];
  const attempt = async (name, f, none) => { try { const v = await f(); report.push([name, Array.isArray(v) ? v.length : v.stories ? v.stories.length : v]); return v; } catch (e) { report.push([name, String(e)]); return none; } };
  const [news, fun, trends, sky, lives, lofi] = await Promise.all([
    Promise.all(SOURCES.news.map(([name, url]) => attempt(name, async () => parse(await get(url), name, 40), []))),
    Promise.all(SOURCES.fun.map(([name, url, take]) => attempt(name, async () => parse(await get(url), name, take), []))),
    attempt('Trending', async () => trending(await get(TRENDS)), []),
    attempt('Forecast', async () => forecast(await get(FORECAST)), { now: null, stories: [] }),
    Promise.all(Object.entries(CHANNELS).map(([k, h]) => attempt(k, async () => {
      const url = `https://www.youtube.com/${h}/live`, find = (page) => page.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})/)?.[1];
      let id = find(await get(url));
      // now and then YouTube answers with the channel's page instead, so ask once more, plainly
      if (!id) id = find(await (await fetch(url, { headers: { 'user-agent': UA['user-agent'], 'accept-language': 'en-CA,en' }, signal: AbortSignal.timeout(6000) })).text());
      if (!id) throw new Error('no live stream found');
      return id;
    }, ''))),
    // Lofi Girl runs many streams at once, so look for the main one by its title: its picture's address comes just before
    attempt('lofi', async () => {
      const page = await get('https://www.youtube.com/@LofiGirl/streams');
      const end = page.indexOf('lofi hip hop radio');
      const ids = end < 0 ? [] : [...page.slice(0, end).matchAll(/\/vi\/([\w-]{11})\//g)];
      if (!ids.length) throw new Error('no main stream found');
      return ids.pop()[1];
    }, ''),
  ]);
  const outside = turns(news.map((l) => l.filter((s) => OUTSIDE.test(s.t)))).slice(0, 5);
  const stories = {
    news: turns([trends, ...news.map((l, i) => l.slice(0, SOURCES.news[i][2]))]),
    fun: turns(fun),
    weather: [...sky.stories.map(({ day, ...s }) => s), ...outside],
  };
  const live = {};
  Object.keys(CHANNELS).forEach((k, i) => { if (lives[i]) live[k] = lives[i]; });
  if (lofi) live.lofi = lofi;
  const body = { at: Date.now(), stories, live, now: sky.now };
  if (check) return new Response(JSON.stringify({ check: report, now: sky.now }, null, 1), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  return new Response(JSON.stringify(body), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': !stories.news.length ? 'no-store' : `public, max-age=${KEEP}` },
  });
}

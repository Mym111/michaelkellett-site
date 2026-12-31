// Fresh stories and current stream ids for /lookout. Reads public news feeds, keeps each headline, the feed's own
// short description, its picture and its link, and mixes them by mood: news, local and fun.
// Nothing about the visitor is used, stored or logged. Ask for one mood at a time: ?mood=fun. Add &check to see how each source is doing.
const yt = (id) => `https://www.youtube.com/feeds/videos.xml?channel_id=${id}`;
const NEWS_LIVE = { cbc: '@CBCNewsToronto', cbcn: '@CBCNews', aje: '@aljazeeraenglish', twn: '@weathernetwork' }; // CBC's own feed turns this server away (Dec 2026), but its video is fine
// One entry for each mood. To add a mood: an entry here, and one with the same name in assets/lookout/feed.js.
//   feeds: name, address, how many stories to take, and if needed { days: how old a story may be, cover: true if the pictures are only on the articles, as: the name to show }
//   live:  a YouTube handle ('@name'), or a list to try in order, where a name without @ is a Twitch channel. The first one that is live wins
//   extra: 'trending' (what people are searching for) or 'today' (Stratford's weather today and any warnings), which need reading in their own way
const MOODS = {
  news: { // the world, and what people are looking up
    extra: ['trending'],
    feeds: [
      ['BBC News', 'https://feeds.bbci.co.uk/news/world/rss.xml', 4],
      ['The Guardian', 'https://www.theguardian.com/international/rss', 3],
      ['Al Jazeera', 'https://www.aljazeera.com/xml/rss/all.xml', 3, { cover: true }],
      ['CTV News', 'https://www.ctvnews.ca/arc/outboundfeeds/rss/category/world/?outputType=xml', 2],
      ['Global News', 'https://globalnews.ca/world/feed/', 2],
      // climate and environment
      ['The Guardian, environment', 'https://www.theguardian.com/environment/rss', 2, { as: 'The Guardian' }],
      ['CTV News, climate', 'https://www.ctvnews.ca/arc/outboundfeeds/rss/category/climate-and-environment/?outputType=xml', 2, { as: 'CTV News' }],
      ['The Narwhal', 'https://thenarwhal.ca/feed/', 1, { days: 14 }],
      ['Grist', 'https://grist.org/feed/', 1, { days: 14 }],
      ['NASA Earth Observatory', 'https://earthobservatory.nasa.gov/feeds/earth-observatory.rss', 1],
    ],
    live: NEWS_LIVE,
  },
  local: { // Stratford, then the region around it. (The Beacon Herald has no feed, and Global's Kitchener one isn't local)
    extra: ['today'],
    feeds: [
      ['Stratford Today', 'https://www.stratfordtoday.ca/rss/local-news', 8],
      ['CTV Kitchener', 'https://www.ctvnews.ca/arc/outboundfeeds/rss/category/kitchener/?outputType=xml', 5],
      ['Blackburn News', 'https://blackburnnews.com/midwestern-ontario/feed/', 4],
      ['CityNews Kitchener', 'https://kitchener.citynews.ca/feed/', 3, { cover: true }],
    ],
    live: NEWS_LIVE,
  },
  fun: {
    feeds: [
      ['N4G', 'https://n4g.com/feed', 4, { cover: true }],
      // Box office: Deadline, The Numbers and Variety
      ['Deadline', 'https://deadline.com/v/box-office/feed/', 3],
      ['EN World', 'https://www.enworld.org/ewr-porta/index.rss', 3],
      ['Rotten Tomatoes Trailers', yt('UCi8e0iOVk1fEOogdfu4YgfA'), 2],
      ['The Numbers', 'https://www.the-numbers.com/news/rss.php', 2],
      ['Polygon', 'https://www.polygon.com/feed/', 2],
      ['Dropout', yt('UCPDXXXJj9nax0fr0Wfc048g'), 2],
      ['Geek Native', 'https://www.geeknative.com/feed/', 2],
      ['Colossal', 'https://www.thisiscolossal.com/feed/', 1, { days: 14 }],
      ['Critical Role', yt('UCpXBGqwsBkpvcYjsJBQ7LEQ'), 1],
      ['Eurogamer', 'https://www.eurogamer.net/feed', 1],
      ['Rascal', 'https://www.rascal.news/rss/', 1],
      ['IGN', yt('UCKy1dAqELo0zrOtPkf0eTMw'), 2],
      ['Wargamer', 'https://www.wargamer.com/mainrss.xml', 2],
      ['Variety', 'https://variety.com/v/film/box-office/feed/', 1],
      ['Hyperallergic', 'https://hyperallergic.com/rss/', 1],
      ['Kurzgesagt', yt('UCsXVk37bltHxD1rDPwtNM8Q'), 1],
      ['NPR Music', yt('UC4eYXhJI4-7wSWc8UNRwD4A'), 1],
      ['Ars Technica', 'https://feeds.arstechnica.com/arstechnica/index', 1],
    ],
    live: {
      gaming: ['gamesdonequick', 'esamarathon', 'rpglimitbreak', 'eslcs', 'speedrun', 'twitchplayspokemon'],
      chess: ['chess', 'chess24', 'chessbrah', '@STLChessClub', 'gmhikaru', 'gothamchess'],
      ross: '@bobross_thejoyofpainting', mst: '@MST3K', cats: '@kittenacademy', bay: '@MontereyBayAquarium',
    },
  },
};
const TRENDS = [['US', 'the U.S.'], ['CA', 'Canada'], ['GB', 'the U.K.']]; // Google's lists go by country; each search comes with a news story
const searches = (place) => `https://trends.google.com/trending/rss?geo=${place}`;
const FORECAST = 'https://weather.gc.ca/rss/weather/43.37_-80.98_e.xml'; // Environment Canada, Stratford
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
  item = item.replace(/<img\b[^>]*emoji[^>]*>/gi, '').replace(/&lt;img\b[^&]*emoji/gi, '');
  if (found.length) return https(found.sort((a, b) => Math.abs(a[0] - 480) - Math.abs(b[0] - 480))[0][1]);
  const img = decode(item).match(/<img\b[^>]*\bsrc=["']([^"']+)/i)?.[1];
  return img ? https(img) : '';
}
const blurb = (s) => s.split(/\s*(?:►|▶|https?:|Subscribe\b|SUBSCRIBE\b|Sign up\b|Buy Tickets\b|#\w)/)[0]; // video descriptions turn into adverts after the first lines
function parse(xml, src, take, { days = 7, cover } = {}) {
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
    const img = video || cover ? '' : picture(item);
    if (at && Date.now() - at > (video ? 21 : days) * 864e5) continue; // a week old is not news
    if (!t || !u || SKIP.test(t) || t.length >= 130) continue;
    if (video) { if (!/\/shorts\//.test(u) && !/#short/i.test(item) && /^[\w-]{11}$/.test(video)) out.push({ t, say: say || `New from ${src}.`, u, src, yt: video, from: src, at: when }); }
    else if ((img || cover) && (say.length > 30) && !/\/the-curator\//.test(u)) out.push({ t, say, u, src, img: smaller(img), at: when });
    if (out.length >= take) break;
  }
  return out;
}
function trending(xml, where) {
  const out = [];
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)) {
    const q = plain(raw(item, 'title')), n = raw(item, 'ht:news_item');
    const t = plain(raw(n, 'ht:news_item_title')), u = https(raw(n, 'ht:news_item_url')), img = https(raw(n, 'ht:news_item_picture') || raw(item, 'ht:picture')), src = plain(raw(n, 'ht:news_item_source'));
    if (/\b(voici|les|des|une|pour|dans|cette|avec|sur)\b/i.test(t)) continue; // the page is in English
    if (/[a-z]/i.test(q) && t && u && img && src && t.length < 130) out.push({ t, say: `Trending in ${where}: people are searching for “${q}”.`, u, src, img, at: 0 });
    if (out.length >= 3) break;
  }
  return out;
}
// Environment Canada writes one entry for each day and each night. A day and its night share a mountain
const code = (s) => /thunder/i.test(s) ? 95 : /snow|flurr|blizzard|ice pellets/i.test(s) ? 73 : /rain|shower/i.test(s) ? 63 : /drizzle/i.test(s) ? 53 : /\bfog|mist|haze|smoke/i.test(s) ? 45 : /mix of sun|partly|cloudy periods|sunny periods|few clouds|clearing|increasing cloud/i.test(s) ? 2 : /cloud|overcast/i.test(s) ? 3 : 0;
const figures = (s) => s.replace(/\bminus (\d+)/gi, '−$1').replace(/\bplus (\d+)/gi, '$1').replace(/\b(High|Low|Temperature \w+ to) zero\b/gi, '$1 0').replace(/ percent/g, '%').replace(/\b(High|Low|Wind chill|Humidex) (−?\d+)/g, '$1 $2°');
function forecast(xml) {
  const days = [], alerts = [], week = [];let now = null;
  const at = (s, what) => { const m = figures(s).match(new RegExp(`${what}\\D{0,12}?(−?\\d+)°?`, 'i')); return m ? +m[1].replace('−', '-') : null; };
  for (const [item] of xml.matchAll(/<entry>[\s\S]*?<\/entry>/gi)) {
    const title = plain(raw(item, 'title')), kind = item.match(/<category\b[^>]*term="([^"]*)/i)?.[1] || '', u = https(item.match(/<link\b[^>]*\bhref="([^"]+)/i)?.[1] || ''), src = 'Environment Canada';
    const text = figures(plain(raw(item, 'summary')).replace(/\s*Forecast issued .*$/i, ''));
    if (/^current conditions/i.test(title)) { const m = title.match(/:\s*(?:(.*?),\s*)?(-?[\d.]+)\s*°C/); if (m) now = { say: m[1] || '', temp: +m[2], code: code(m[1] || '') }; continue; }
    if (/warnings and watches/i.test(kind) || /\b(warning|watch|advisory|statement)\b/i.test(title.split(':')[0])) {
      if (!/^no /i.test(title)) { const t = title.replace(/,[^,]*$/, '').toLowerCase().replace(/ - /, ': '); alerts.push({ t: t[0].toUpperCase() + t.slice(1), say: `In effect for the Stratford area. ${text}`.trim(), u, src, wx: 95, light: 1, at: 0, alert: 1 }); }
      continue;
    }
    const m = title.match(/^([A-Za-z ]+):\s*(.*)$/);if (!m || !text) continue;
    const isNight = /night/i.test(m[1]), before = week[week.length - 1]; // the same days as numbers, for the Forecast landscape
    if (isNight) { if (before && m[1].startsWith(before.day)) before.lo = at(m[2], 'Low'); }
    else week.push({ day: m[1], hi: at(m[2], 'High'), lo: null, code: code(m[2]), word: m[2].split('.')[0], pop: +(m[2].match(/POP (\d+)/)?.[1] || 0) });
    const night = /night/i.test(m[1]), last = days[days.length - 1];
    if (night && last && last.light && m[1].startsWith(last.day)) last.say += ` Overnight: ${figures(m[2]).replace(/\s*POP.*$/, '').replace(/^[A-Z]/, (c) => c.toLowerCase())}`;
    else days.push({ day: m[1], t: `${m[1]}: ${(figures(m[2]).match(/(High|Low) −?\d+°/i)?.[0] || figures(m[2]).split('.')[0]).replace(/^[A-Z]/, (c) => c.toLowerCase())}`, say: text, u, src, wx: code(m[2]), light: night ? 0 : 1, at: 0 });
  }
  return { now, week, stories: [...alerts, ...days] };
}
const get = async (url) => {
  let r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(6000), cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': KEEP, '300-599': 0 } } });
  if (r.status === 429) r = await plainly(url, { cache: 'no-store' }); // busy: Google says this now and then, and a second try often works
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
};
const turns = (lists) => { // one from each in turn, so no source takes over
  const out = [], seen = new Set();lists = lists.map((l) => [...l]);
  while (lists.some((l) => l.length)) for (const l of lists) { const s = l.shift(); if (s && !seen.has(s.u)) { seen.add(s.u); out.push(s); } }
  return out;
};


const plainly = (url, more) => fetch(url, { headers: { 'user-agent': UA['user-agent'], 'accept-language': 'en-CA,en' }, signal: AbortSignal.timeout(6000), ...more });
async function onYouTube(handle) {
  const url = `https://www.youtube.com/${handle}/live`, find = (page) => page.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})/)?.[1];
  // now and then YouTube answers with the channel's page instead, so ask once more, plainly
  return find(await get(url)) || find(await (await plainly(url)).text());
}
// Twitch keeps a preview picture of every channel that is live, and sends you elsewhere for one that isn't
const onTwitch = async (name) => (await plainly(`https://static-cdn.jtvnw.net/previews-ttv/live_user_${name}-320x180.jpg`, { redirect: 'manual' })).status === 200;
async function liveNow(who) {
  if (!Array.isArray(who)) { const id = await onYouTube(who); if (id) return id; throw new Error('no live stream found'); }
  const on = await Promise.all(who.map((w) => (w[0] === '@' ? 0 : onTwitch(w).catch(() => false))));
  for (const [i, w] of who.entries()) {
    if (w[0] !== '@') { if (on[i]) return { tw: w }; continue; }
    const id = await onYouTube(w).catch(() => ''); if (id) return { yt: id };
  }
  return { off: 1 };
}
async function lofiGirl() { // she runs many streams at once, so look for the main one by its title: its picture's address comes just before
  const page = await get('https://www.youtube.com/@LofiGirl/streams'), end = page.indexOf('lofi hip hop radio');
  const ids = end < 0 ? [] : [...page.slice(0, end).matchAll(/\/vi\/([\w-]{11})\//g)];
  if (!ids.length) throw new Error('no main stream found');
  return ids.pop()[1];
}

// Some feeds have no pictures, but their articles name one for sharing
const covered = (list) => Promise.all(list.map(async (s) => {
  const tag = await get(s.u).then((page) => page.match(/<meta\b[^>]*property=["']og:image["'][^>]*>/i)?.[0] || '', () => '');
  return { ...s, img: https(tag.match(/content=["']([^"']+)/i)?.[1] || '') };
}));

// The last good copy of each mood, source by source. It answers for the first few minutes, and fills in for a source that is having a bad day
const FRESH = 300, box = (name) => new Request(`https://michaelkellett.com/api/lookout-kept/5/${name}`);
const kept = async (name) => { try { const r = await caches.default.match(box(name)); return r ? await r.json() : null; } catch { return null; } };
const keep = async (name, v) => { try { await caches.default.put(box(name), new Response(JSON.stringify(v), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=86400' } })); } catch { /* it only saves work */ } };

export async function onRequestGet(context) {
  const { request } = context;
  const ask = new URL(request.url).searchParams, check = ask.has('check'), name = Object.hasOwn(MOODS, ask.get('mood')) ? ask.get('mood') : 'news', mood = MOODS[name], report = [];
  const old = await kept(name), send = (body, ok) => new Response(JSON.stringify(body, null, check ? 1 : 0), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': check || !ok ? 'no-store' : `public, max-age=${FRESH}` } });
  if (old && !check && Date.now() - old.body.at < FRESH * 1000) return send(old.body, true);
  const good = {};
  const attempt = async (what, f, none) => { try { const v = await f(); good[what] = v; report.push([what, Array.isArray(v) ? v.length : v.stories ? v.stories.length : v]); return v; } catch (e) { const was = old?.good?.[what]; if (was) good[what] = was; report.push([what, String(e) + (was ? ', so the last good copy is used' : '')]); return was || none; } };
  const [lists, trends, sky, lives, lofi] = await Promise.all([
    Promise.all(mood.feeds.map(([src, url, take, more]) => attempt(src, async () => { const list = parse(await get(url), more?.as || src, take, more); return more?.cover ? covered(list) : list; }, []))),
    mood.extra?.includes('trending') ? Promise.all(TRENDS.map(([place, where]) => attempt(`Trending ${place}`, async () => trending(await get(searches(place)), where), []))) : [],
    mood.extra?.includes('today') ? attempt('Forecast', async () => forecast(await get(FORECAST)), { now: null, stories: [] }) : null,
    Promise.all(Object.entries(mood.live).map(async ([k, who]) => [k, await attempt(k, () => liveNow(who), '')])),
    attempt('lofi', lofiGirl, ''),
  ]);
  const news = turns(lists.flatMap((l, i) => (trends[i] ? [trends[i], l] : [l]))); // a trending story, then a news story
  const days = sky ? sky.stories.map(({ day, ...s }) => ({ ...s, first: !!day })) : [], today = days.findIndex((s) => s.first);
  for (const s of days) delete s.first;
  const stories = [...days.slice(0, today + 1), ...news];
  const live = Object.fromEntries(lives.filter(([, v]) => v));
  if (lofi) live.lofi = lofi;
  const body = { at: Date.now(), stories, live, now: sky?.now, days: sky?.week };
  if (stories.length) { const saving = keep(name, { body, good }); if (context.waitUntil) context.waitUntil(saving); else await saving; }
  return send(check ? { mood: name, moods: Object.keys(MOODS), check: report, first: stories.slice(0, 8).map((s) => `${s.src}: ${s.t}`) } : body, stories.length);
}

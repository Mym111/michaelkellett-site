// Environment Canada's radar for the Stratford channel on /lookout (assets/lookout/radar.js). Only this one map, never any other address.
//   /api/radar?kind=snow            when the newest image was made
//   /api/radar?kind=snow&t=<time>   the image for that time (one every six minutes, going back three hours)
// Nothing about the visitor is used, stored, logged or passed on.
const GEO = 'https://geo.weather.gc.ca/geomet?SERVICE=WMS&VERSION=1.3.0';
const LAYERS = { rain: 'RADAR_1KM_RRAI', snow: 'RADAR_1KM_RSNO' };
const MAP = 'CRS=EPSG:3857&BBOX=-9317052,5198360,-8712252,5538560&WIDTH=960&HEIGHT=540'; // the same box as the drawing in radar.js
const reply = (body, status, type, keep) => new Response(body, { status, headers: { 'content-type': type, 'cache-control': keep ? `public, max-age=${keep}` : 'no-store' } });
const JSONTYPE = 'application/json; charset=utf-8';

export async function onRequestGet({ request }) {
  const ask = new URL(request.url).searchParams, layer = Object.hasOwn(LAYERS, ask.get('kind')) && LAYERS[ask.get('kind')], t = ask.get('t');
  if (!layer) return reply('{"error":"kind is rain or snow"}', 400, JSONTYPE);
  const from = (url, cacheTtl) => fetch(url, { signal: AbortSignal.timeout(12000), cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': cacheTtl, '300-599': 0 } } });
  try {
    if (t === null) {
      const text = await (await from(`${GEO}&REQUEST=GetCapabilities&LAYER=${layer}`, 60)).text();
      const latest = Date.parse(text.match(/<Dimension[^>]*name="time"[^>]*default="([^"]+)"/)?.[1]);
      if (!latest) throw new Error('no time given');
      return reply(JSON.stringify({ latest }), 200, JSONTYPE, 60);
    }
    const at = +t;
    if (!Number.isInteger(at) || at % 36e4 || at > Date.now() || Date.now() - at > 4 * 36e5) return reply('{"error":"no image for that time"}', 400, JSONTYPE);
    const r = await from(`${GEO}&REQUEST=GetMap&LAYERS=${layer}&STYLES=&${MAP}&FORMAT=image/png&TRANSPARENT=TRUE&TIME=${new Date(at).toISOString().replace('.000', '')}`, 14400);
    if (!r.ok || !/^image\/png/.test(r.headers.get('content-type') || '')) throw new Error('no image');
    return reply(r.body, 200, 'image/png', 14400);
  } catch {
    return reply('{"error":"radar unavailable"}', 502, JSONTYPE);
  }
}

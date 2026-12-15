// Rough, city-level location of the visitor, from Cloudflare's own request data.
// Used only to paint the home page sky and weather for where the visitor is.
// Nothing is stored or logged here.
export function onRequestGet({ request }) {
  const cf = request.cf || {};
  const num = (v) => (v === undefined || v === null || v === '' || isNaN(+v) ? null : +v);
  const body = {
    lat: num(cf.latitude),
    lon: num(cf.longitude),
    city: typeof cf.city === 'string' ? cf.city : null,
    tz: typeof cf.timezone === 'string' ? cf.timezone : null,
  };
  return new Response(JSON.stringify(body), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store' },
  });
}

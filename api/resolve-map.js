// /api/resolve-map?url=<encoded>
// Qisa xerite linklerini (maps.app.goo.gl, goo.gl/maps, yandex, apple) acib koordinat cixarir.

const MAX_HOPS = 6;
const ALLOWED_HOSTS = [
  /(^|\.)google\.[a-z.]+$/i,
  /(^|\.)goo\.gl$/i,
  /(^|\.)yandex\.[a-z.]+$/i,
  /(^|\.)ya\.ru$/i,
  /(^|\.)maps\.apple\.com$/i,
  /(^|\.)apple\.com$/i
];

const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

function isAllowed(u) {
  try {
    const x = new URL(u);
    if (x.protocol !== 'https:' && x.protocol !== 'http:') return false;
    return ALLOWED_HOSTS.some((re) => re.test(x.hostname));
  } catch (e) { return false; }
}

function toCoords(a, b) {
  let lat = parseFloat(a), lng = parseFloat(b);
  if (!isFinite(lat) || !isFinite(lng)) return null;
  if (Math.abs(lat) > 90 && Math.abs(lng) <= 90) { const t = lat; lat = lng; lng = t; }
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat: String(lat), lng: String(lng) };
}

function extractCoords(text) {
  if (!text) return null;
  let s = String(text);
  try { s = decodeURIComponent(s.replace(/\+/g, ' ')); } catch (e) { /* ignore */ }
  const num = '(-?\\d{1,3}(?:\\.\\d+)?)';
  let m = s.match(new RegExp('!3d' + num + '!4d' + num));
  if (m) { const c = toCoords(m[1], m[2]); if (c) return c; }
  m = s.match(new RegExp('[?&#@](?:q|query|destination|daddr|to)=(?:loc:)?' + num + '\\s*,\\s*' + num, 'i'));
  if (m) { const c = toCoords(m[1], m[2]); if (c) return c; }
  m = s.match(new RegExp('@' + num + ',' + num));
  if (m) { const c = toCoords(m[1], m[2]); if (c) return c; }
  m = s.match(new RegExp('[?&#](?:ll|sll|center)=' + num + '\\s*,\\s*' + num, 'i'));
  if (m) {
    const isYandex = /yandex\.|ya\.ru/i.test(s);
    const c = isYandex ? toCoords(m[2], m[1]) : toCoords(m[1], m[2]);
    if (c) return c;
  }
  m = s.match(new RegExp('[?&#](?:lat|latitude)=' + num + '[^\\d-]+(?:lng|lon|long|longitude)=' + num, 'i'));
  if (m) { const c = toCoords(m[1], m[2]); if (c) return c; }
  m = s.match(/\[\[\s*\[?\s*(-?\d{1,2}\.\d{4,})\s*,\s*(-?\d{1,3}\.\d{4,})/);
  if (m) { const c = toCoords(m[1], m[2]); if (c) return c; }
  return null;
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800');
  let rawUrl = (req.query && req.query.url) || '';
  if (Array.isArray(rawUrl)) rawUrl = rawUrl[0];
  rawUrl = String(rawUrl || '').trim();
  if (!rawUrl || !isAllowed(rawUrl)) {
    res.status(400).json({ ok: false, error: 'invalid_url' });
    return;
  }
  let current = rawUrl;
  let finalUrl = current;
  let coords = extractCoords(current);
  try {
    for (let hop = 0; hop < MAX_HOPS && !coords; hop++) {
      const r = await fetch(current, {
        method: 'GET',
        redirect: 'manual',
        headers: { 'User-Agent': UA, 'Accept': 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8', 'Accept-Language': 'az,en;q=0.8' }
      });
      const loc = r.headers.get('location');
      if (loc) {
        let next;
        try { next = new URL(loc, current).toString(); } catch (e) { break; }
        if (!isAllowed(next)) break;
        current = next;
        finalUrl = next;
        coords = extractCoords(finalUrl);
        continue;
      }
      const text = await r.text();
      coords = extractCoords(text);
      break;
    }
  } catch (e) {
    res.status(502).json({ ok: false, error: 'fetch_failed', detail: String((e && e.message) || e), finalUrl });
    return;
  }
  if (!coords) {
    res.status(404).json({ ok: false, error: 'coords_not_found', finalUrl });
    return;
  }
  res.status(200).json({ ok: true, coords, finalUrl });
};

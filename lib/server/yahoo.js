// Yahoo's chart API sends no CORS headers, so the browser talks to our own /api/yahoo/* routes instead.
const HOSTS = ['query1.finance.yahoo.com', 'query2.finance.yahoo.com'];
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

export const SYMBOL_OK = /^[A-Za-z0-9.^=\-_]{1,24}$/;

export async function yahooFetch(path) {
  let last = { status: 502, body: { error: 'Yahoo Finance did not respond' } };
  for (const h of HOSTS) {
    try {
      const r = await fetch(`https://${h}${path}`, { headers: { 'User-Agent': UA, Accept: 'application/json' }, cache: 'no-store' });
      if (r.ok) return { status: 200, body: await r.json() };
      last = { status: r.status, body: { error: `Yahoo Finance returned HTTP ${r.status}` } };
    } catch (e) {
      last = { status: 502, body: { error: 'Yahoo Finance is unreachable' } };
    }
  }
  return last;
}

export const send = (res, cache = 's-maxage=5, stale-while-revalidate=30') =>
  Response.json(res.body, {
    status: res.status,
    headers: { 'Cache-Control': res.status === 200 ? `public, ${cache}` : 'no-store' },
  });

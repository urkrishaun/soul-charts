import { SYMBOL_OK, yahooFetch, send } from '../../../../lib/server/yahoo';

export const dynamic = 'force-dynamic';
export const maxDuration = 15;

const INTERVALS = new Set(['1m', '5m', '15m', '30m', '60m', '1d', '1wk']);
const RANGES = new Set(['1d', '5d', '1mo', '3mo', '6mo', '1y', '2y', '5y', 'max']);

// GET /api/yahoo/chart?symbol=EURUSD=X&interval=5m&period1=...&period2=...   (or &range=1d)   [&tail=4]
export async function GET(req) {
  const q = new URL(req.url).searchParams;
  const symbol = q.get('symbol') || '';
  const interval = q.get('interval') || '';
  if (!SYMBOL_OK.test(symbol) || !INTERVALS.has(interval)) return Response.json({ error: 'bad request' }, { status: 400 });

  const qs = new URLSearchParams({ interval, includePrePost: 'false' });
  const range = q.get('range');
  if (range && RANGES.has(range)) qs.set('range', range);
  else {
    const p1 = Number(q.get('period1'));
    const p2 = Number(q.get('period2')) || Math.floor(Date.now() / 1000);
    if (!(p1 > 0)) return Response.json({ error: 'bad request' }, { status: 400 });
    qs.set('period1', String(Math.floor(p1)));
    qs.set('period2', String(Math.floor(p2)));
  }

  const res = await yahooFetch(`/v8/chart/${encodeURIComponent(symbol)}?${qs}`);
  const tail = Number(q.get('tail'));
  if (res.status === 200 && tail > 0) {
    const r = res.body?.chart?.result?.[0];
    if (r && r.timestamp) {
      r.timestamp = r.timestamp.slice(-tail);
      const quote = r.indicators?.quote?.[0];
      if (quote) for (const k of Object.keys(quote)) quote[k] = quote[k].slice(-tail);
    }
  }
  return send(res, 's-maxage=3, stale-while-revalidate=15');
}

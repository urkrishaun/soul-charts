import { SYMBOL_OK, yahooFetch } from '../../../../lib/server/yahoo';

export const dynamic = 'force-dynamic';
export const maxDuration = 20;

// GET /api/yahoo/quotes?symbols=EURUSD=X,^GSPC  -> { "EURUSD=X": { last, prev, high, low, vol } }
export async function GET(req) {
  const list = (new URL(req.url).searchParams.get('symbols') || '').split(',').filter(Boolean).slice(0, 30);
  if (!list.length || !list.every((s) => SYMBOL_OK.test(s))) return Response.json({ error: 'bad request' }, { status: 400 });

  const out = {};
  await Promise.all(
    list.map(async (s) => {
      const r = await yahooFetch(`/v8/chart/${encodeURIComponent(s)}?interval=1d&range=1d`);
      const m = r.body?.chart?.result?.[0]?.meta;
      if (r.status === 200 && m) {
        out[s] = {
          last: m.regularMarketPrice,
          prev: m.chartPreviousClose ?? m.previousClose,
          high: m.regularMarketDayHigh,
          low: m.regularMarketDayLow,
          vol: m.regularMarketVolume,
        };
      }
    })
  );
  return Response.json(out, { headers: { 'Cache-Control': 'public, s-maxage=5, stale-while-revalidate=30' } });
}

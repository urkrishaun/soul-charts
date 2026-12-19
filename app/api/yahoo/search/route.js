import { yahooFetch, send } from '../../../../lib/server/yahoo';

export const dynamic = 'force-dynamic';
export const maxDuration = 15;

const KEEP = { CURRENCY: 'forex', INDEX: 'index', FUTURE: 'commodity' };

// GET /api/yahoo/search?q=usdlkr  -> { results: [{ symbol, name, type, exchange }] }
export async function GET(req) {
  const q = (new URL(req.url).searchParams.get('q') || '').trim().slice(0, 40);
  if (q.length < 2) return Response.json({ results: [] });
  const res = await yahooFetch(`/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=25&newsCount=0&listsCount=0`);
  if (res.status !== 200) return send(res);
  const results = (res.body.quotes || [])
    .filter((x) => KEEP[x.quoteType])
    .map((x) => ({ symbol: x.symbol, name: x.longname || x.shortname || x.symbol, cls: KEEP[x.quoteType], exchange: x.exchDisp || '' }));
  return send({ status: 200, body: { results } }, 's-maxage=60, stale-while-revalidate=300');
}

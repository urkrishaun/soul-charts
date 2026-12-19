import { NAME_OK, oanda, reply } from '../../../../lib/server/oanda';

export const dynamic = 'force-dynamic';
export const maxDuration = 20;

// GET /api/oanda/quotes?instruments=EUR_USD,US30_USD -> { EUR_USD: { last, prev, high, low, vol } }
export async function GET(req) {
  const list = (new URL(req.url).searchParams.get('instruments') || '').split(',').filter(Boolean).slice(0, 30);
  if (!list.length || !list.every((s) => NAME_OK.test(s))) return Response.json({ error: 'bad request' }, { status: 400 });
  const out = {};
  let fail = null;
  await Promise.all(
    list.map(async (n) => {
      const r = await oanda(`/v3/instruments/${n}/candles?granularity=D&count=2&price=M`);
      if (r.status !== 200) {
        fail = r;
        return;
      }
      const c = r.body.candles || [];
      if (!c.length) return;
      const cur = c[c.length - 1];
      const prev = c.length > 1 ? c[c.length - 2] : null;
      out[n] = { last: +cur.mid.c, prev: prev ? +prev.mid.c : +cur.mid.o, high: +cur.mid.h, low: +cur.mid.l, vol: cur.volume };
    })
  );
  if (fail && !Object.keys(out).length) return reply(fail);
  return reply({ status: 200, body: out });
}

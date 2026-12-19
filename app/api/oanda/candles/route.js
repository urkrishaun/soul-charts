import { NAME_OK, oanda, reply } from '../../../../lib/server/oanda';

export const dynamic = 'force-dynamic';
export const maxDuration = 15;

const GRAN = new Set(['M1', 'M5', 'M15', 'M30', 'H1', 'H2', 'H4', 'H6', 'H12', 'D', 'W']);

// GET /api/oanda/candles?instrument=EUR_USD&granularity=M5&count=500  -> { candles: [[t,o,h,l,c,v,complete]] }
export async function GET(req) {
  const q = new URL(req.url).searchParams;
  const inst = q.get('instrument') || '';
  const gran = q.get('granularity') || '';
  const count = Math.max(1, Math.min(5000, Number(q.get('count')) || 500));
  if (!NAME_OK.test(inst) || !GRAN.has(gran)) return Response.json({ error: 'bad request' }, { status: 400 });
  const r = await oanda(`/v3/instruments/${inst}/candles?granularity=${gran}&count=${count}&price=M`);
  if (r.status !== 200) return reply(r);
  const candles = (r.body.candles || []).map((c) => [Number(c.time), +c.mid.o, +c.mid.h, +c.mid.l, +c.mid.c, c.volume, c.complete]);
  return reply({ status: 200, body: { candles } });
}

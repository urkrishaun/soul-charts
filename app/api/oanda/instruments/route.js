import { oanda, reply } from '../../../../lib/server/oanda';

export const dynamic = 'force-dynamic';

export async function GET() {
  const r = await oanda('/v3/accounts/{account}/instruments');
  if (r.status !== 200) return reply(r);
  const instruments = (r.body.instruments || []).map((i) => ({ name: i.name, type: i.type, displayName: i.displayName }));
  return reply({ status: 200, body: { instruments } });
}

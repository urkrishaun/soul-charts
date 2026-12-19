// OANDA token stays on the server. Set OANDA_TOKEN and OANDA_ACCOUNT_ID (and optionally OANDA_ENV=live).
export const NAME_OK = /^[A-Z0-9]{2,12}_[A-Z0-9]{2,12}$/;

export function cfg() {
  const token = process.env.OANDA_TOKEN;
  const account = process.env.OANDA_ACCOUNT_ID;
  const host = process.env.OANDA_ENV === 'live' ? 'https://api-fxtrade.oanda.com' : 'https://api-fxpractice.oanda.com';
  return { token, account, host, ok: Boolean(token && account) };
}

export async function oanda(path) {
  const c = cfg();
  if (!c.ok) {
    return { status: 503, body: { error: 'not_configured', message: 'OANDA is not configured. Add OANDA_TOKEN and OANDA_ACCOUNT_ID to your environment variables.' } };
  }
  try {
    const r = await fetch(c.host + path.replace('{account}', c.account), {
      headers: { Authorization: `Bearer ${c.token}`, 'Accept-Datetime-Format': 'UNIX' },
      cache: 'no-store',
    });
    const body = await r.json().catch(() => ({}));
    if (!r.ok) return { status: r.status, body: { error: 'oanda_error', message: body.errorMessage || `OANDA returned HTTP ${r.status}` } };
    return { status: 200, body };
  } catch {
    return { status: 502, body: { error: 'unreachable', message: 'OANDA is unreachable' } };
  }
}

export const reply = (res) => Response.json(res.body, { status: res.status, headers: { 'Cache-Control': 'no-store' } });

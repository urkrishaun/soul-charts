import { clean, getJson, openSocket } from './util';
import { cryptoEntry, guessCompact, tick } from './crypto-shared';

const API = 'https://www.okx.com/api/v5';
const BAR = { '1m': '1m', '5m': '5m', '15m': '15m', '30m': '30m', '1h': '1H', '2h': '2H', '4h': '4H', '6h': '6Hutc', '12h': '12Hutc', '1d': '1Dutc', '1w': '1Wutc' };
const row = (x) => ({ time: x[0] / 1000, open: +x[1], high: +x[2], low: +x[3], close: +x[4], volume: +x[5] });

export const okx = {
  id: 'OKX', name: 'OKX Spot & Perpetuals', short: 'OKX', color: '#9aa4c7', classes: ['crypto'],
  guess: (n) => {
    const swap = n.endsWith('-SWAP');
    const [b, q] = n.split('-');
    return cryptoEntry(n, b, q, { display: swap ? `${b}${q}.P` : `${b}${q}` });
  },

  async catalog() {
    const [spot, swap] = await Promise.all([
      getJson(`${API}/public/instruments?instType=SPOT`),
      getJson(`${API}/public/instruments?instType=SWAP`).catch(() => ({ data: [] })),
    ]);
    const out = [];
    (spot.data || []).forEach((s) => s.state === 'live' && out.push(cryptoEntry(s.instId, s.baseCcy, s.quoteCcy)));
    (swap.data || []).forEach((s) => {
      if (s.state !== 'live') return;
      const [b, q] = s.instId.split('-');
      out.push(cryptoEntry(s.instId, b, q, { display: `${b}${q}.P` }));
    });
    return out;
  },

  async candles(native, tf, limit) {
    const out = [];
    let after = '';
    for (let i = 0; i < 5 && out.length < limit; i++) {
      const j = await getJson(`${API}/market/candles?instId=${native}&bar=${BAR[tf]}&limit=300${after ? `&after=${after}` : ''}`);
      const d = j.data || [];
      if (!d.length) break;
      d.forEach((x) => out.push(row(x)));
      after = d[d.length - 1][0];
      if (d.length < 300) break;
    }
    return clean(out).slice(-limit);
  },

  stream(native, tf, emit) {
    const channel = `candle${BAR[tf]}`;
    return openSocket({
      url: 'wss://ws.okx.com:8443/ws/v5/business',
      onOpen: (ws) => ws.send(JSON.stringify({ op: 'subscribe', args: [{ channel, instId: native }] })),
      ping: 'ping',
      pingMs: 25000,
      onMessage: (d) => {
        if (d === 'pong') return;
        const m = JSON.parse(d);
        if (!m.data || !m.arg || m.arg.channel !== channel) return;
        m.data.forEach((x) => emit(row(x), x[8] === '1'));
      },
    });
  },

  async tickers(natives) {
    const out = {};
    await Promise.all(
      natives.map((n) =>
        getJson(`${API}/market/ticker?instId=${n}`)
          .then((j) => {
            const t = j.data[0];
            const last = +t.last;
            const open = +t.open24h;
            out[n] = tick(last, last - open, open ? ((last - open) / open) * 100 : NaN, t.high24h, t.low24h, t.vol24h);
          })
          .catch(() => {})
      )
    );
    return out;
  },
};

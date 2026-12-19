import { TF_SEC, clean, getJson, openSocket, tickBuilder, withDerived } from './util';
import { cryptoEntry, tick } from './crypto-shared';

const API = 'https://api.exchange.coinbase.com';
const SUP = ['1m', '5m', '15m', '1h', '6h', '1d']; // Coinbase only serves these; the rest are built from them

async function raw(native, tf, limit) {
  const gran = TF_SEC[tf];
  const pages = Math.min(12, Math.ceil(limit / 300));
  const out = [];
  let end = Math.floor(Date.now() / 1000);
  for (let i = 0; i < pages; i++) {
    const start = end - 300 * gran;
    const rows = await getJson(
      `${API}/products/${native}/candles?granularity=${gran}&start=${new Date(start * 1000).toISOString()}&end=${new Date(end * 1000).toISOString()}`
    );
    if (!Array.isArray(rows) || !rows.length) break;
    rows.forEach((r) => out.push({ time: r[0], low: r[1], high: r[2], open: r[3], close: r[4], volume: r[5] }));
    end = start;
  }
  return out;
}

export const coinbase = {
  id: 'COINBASE', name: 'Coinbase Exchange', short: 'Coinbase', color: '#2b6cff', classes: ['crypto'],
  guess: (n) => cryptoEntry(n, n.split('-')[0], n.split('-')[1]),

  async catalog() {
    const j = await getJson(`${API}/products`);
    return j
      .filter((p) => p.status === 'online' && !p.trading_disabled)
      .map((p) => cryptoEntry(p.id, p.base_currency, p.quote_currency));
  },

  candles: withDerived(SUP, raw),

  stream(native, tf, emit, { seed } = {}) {
    const build = tickBuilder(tf, seed, emit);
    return openSocket({
      url: 'wss://ws-feed.exchange.coinbase.com',
      onOpen: (ws) => ws.send(JSON.stringify({ type: 'subscribe', product_ids: [native], channels: ['ticker'] })),
      onMessage: (d) => {
        const m = JSON.parse(d);
        if (m.type !== 'ticker' || !m.price) return;
        build(+m.price, +m.last_size, m.time ? Date.parse(m.time) / 1000 : undefined);
      },
    });
  },

  async tickers(natives) {
    const out = {};
    await Promise.all(
      natives.map((n) =>
        getJson(`${API}/products/${n}/stats`)
          .then((s) => {
            const last = +s.last;
            const open = +s.open;
            out[n] = tick(last, last - open, open ? ((last - open) / open) * 100 : NaN, s.high, s.low, s.volume);
          })
          .catch(() => {})
      )
    );
    return out;
  },
};

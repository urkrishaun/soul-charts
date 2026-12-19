import { baseFor, clean, getJson, openSocket, tickBuilder, withDerived } from './util';
import { cryptoEntry, coinOf, tick } from './crypto-shared';

const API = 'https://api.kraken.com/0/public';
const SUP = ['1m', '5m', '15m', '30m', '1h', '4h', '1d', '1w'];
const MIN = { '1m': 1, '5m': 5, '15m': 15, '30m': 30, '1h': 60, '4h': 240, '1d': 1440, '1w': 10080 };

let alt = {}; // "BTC/USD" -> REST altname "XBTUSD"
let loading = null;

function loadPairs() {
  if (!loading) {
    loading = getJson(`${API}/AssetPairs`).then((j) => {
      const list = [];
      Object.values(j.result || {}).forEach((p) => {
        if (!p.wsname || (p.status && p.status !== 'online')) return;
        const [b, q] = p.wsname.split('/');
        const native = `${coinOf(b)}/${coinOf(q)}`;
        alt[native] = p.altname;
        list.push(cryptoEntry(native, b, coinOf(q), { display: `${coinOf(b)}${coinOf(q)}`, quote: coinOf(q) }));
      });
      return list;
    });
    loading.catch(() => (loading = null));
  }
  return loading;
}

async function raw(native, tf, limit) {
  await loadPairs();
  const pair = alt[native];
  if (!pair) throw new Error('Unknown Kraken pair');
  const j = await getJson(`${API}/OHLC?pair=${pair}&interval=${MIN[tf]}`);
  if (j.error && j.error.length) throw new Error(j.error[0]);
  const key = Object.keys(j.result).find((k) => k !== 'last');
  return j.result[key].map((x) => ({ time: x[0], open: +x[1], high: +x[2], low: +x[3], close: +x[4], volume: +x[6] }));
}

export const kraken = {
  id: 'KRAKEN', name: 'Kraken', short: 'Kraken', color: '#7b61ff', classes: ['crypto', 'forex'],
  guess: (n) => {
    const [b, q] = n.split('/');
    return cryptoEntry(n, b, q, { display: `${b}${q}` });
  },

  catalog: loadPairs,
  candles: withDerived(SUP, raw),

  stream(native, tf, emit, { seed } = {}) {
    const build = tickBuilder(tf, seed, emit);
    return openSocket({
      url: 'wss://ws.kraken.com/v2',
      onOpen: (ws) => ws.send(JSON.stringify({ method: 'subscribe', params: { channel: 'trade', symbol: [native] } })),
      ping: JSON.stringify({ method: 'ping' }),
      onMessage: (d) => {
        const m = JSON.parse(d);
        if (m.channel !== 'trade' || !m.data) return;
        m.data.forEach((t) => build(+t.price, +t.qty, t.timestamp ? Date.parse(t.timestamp) / 1000 : undefined));
      },
    });
  },

  async tickers(natives) {
    await loadPairs();
    const out = {};
    await Promise.all(
      natives.map((n) =>
        getJson(`${API}/Ticker?pair=${alt[n] || ''}`)
          .then((j) => {
            const t = Object.values(j.result)[0];
            const last = +t.c[0];
            const open = +t.o;
            out[n] = tick(last, last - open, open ? ((last - open) / open) * 100 : NaN, t.h[1], t.l[1], t.v[1]);
          })
          .catch(() => {})
      )
    );
    return out;
  },
};

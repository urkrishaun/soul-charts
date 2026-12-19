import { FX, OANDA_INDEX_CC, OANDA_COMMODITIES } from '../catalog';
import { getJson, pollCandles, clean } from './util';

const GRAN = { '1m': 'M1', '5m': 'M5', '15m': 'M15', '30m': 'M30', '1h': 'H1', '2h': 'H2', '4h': 'H4', '6h': 'H6', '12h': 'H12', '1d': 'D', '1w': 'W' };

function entry(native, type, displayName) {
  const [a, b] = native.split('_');
  if (type === 'CURRENCY') {
    return { native, display: a + b, name: displayName || `${a}/${b}`, cls: 'forex', base: a, quote: b };
  }
  if (type === 'METAL') {
    return { native, display: a + b, name: displayName || native, cls: 'commodity', base: a, quote: b, commodity: a };
  }
  if (OANDA_COMMODITIES.has(native)) {
    return { native, display: a, name: displayName || a, cls: 'commodity', base: a, quote: b, commodity: a };
  }
  return { native, display: a, name: displayName || a, cls: 'index', cc: OANDA_INDEX_CC[native] || (FX[b] ? FX[b][0] : undefined) };
}

const rows = (j) => clean(j.candles.map((c) => ({ time: c[0], open: c[1], high: c[2], low: c[3], close: c[4], volume: c[5] })));

export const oanda = {
  id: 'OANDA', name: 'OANDA (broker feed)', short: 'OANDA', color: '#e5242c',
  classes: ['forex', 'index', 'commodity'],
  needsServer: true,
  setup: 'Add OANDA_TOKEN and OANDA_ACCOUNT_ID in your Vercel environment variables (a free practice account works).',

  guess(native) {
    const [a, b] = native.split('_');
    if (OANDA_INDEX_CC[native]) return entry(native, 'CFD');
    if (OANDA_COMMODITIES.has(native)) return entry(native, 'CFD');
    if (/^X(AU|AG|PT|PD|CU)$/.test(a)) return entry(native, 'METAL');
    return entry(native, 'CURRENCY');
  },

  async catalog() {
    const j = await getJson('/api/oanda/instruments');
    return j.instruments.map((i) => entry(i.name, i.type, i.displayName));
  },

  async candles(native, tf, limit) {
    const j = await getJson(`/api/oanda/candles?instrument=${native}&granularity=${GRAN[tf]}&count=${Math.min(limit, 5000)}`);
    return rows(j);
  },

  stream(native, tf, emit) {
    return pollCandles(
      async () => rows(await getJson(`/api/oanda/candles?instrument=${native}&granularity=${GRAN[tf]}&count=3`)),
      2500,
      emit
    );
  },

  async tickers(natives) {
    const out = {};
    try {
      const j = await getJson(`/api/oanda/quotes?instruments=${natives.join(',')}`);
      Object.entries(j).forEach(([n, q]) => {
        const change = q.last - q.prev;
        out[n] = { last: q.last, change, pct: q.prev ? (change / q.prev) * 100 : NaN, high: q.high, low: q.low, vol: q.vol };
      });
    } catch {}
    return out;
  },
};

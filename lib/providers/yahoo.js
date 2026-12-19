import { FX, YAHOO_FOREX, YAHOO_INDICES, YAHOO_COMMODITIES } from '../catalog';
import { TF_SEC, aggregate, baseFor, clean, getJson, pollCandles, withDerived } from './util';

const SUP = ['1m', '5m', '15m', '30m', '1h', '1d', '1w'];
const IV = { '1m': '1m', '5m': '5m', '15m': '15m', '30m': '30m', '1h': '60m', '1d': '1d', '1w': '1wk' };
const MAX_DAYS = { '1m': 6.5, '5m': 59, '15m': 59, '30m': 59, '1h': 729 }; // limits Yahoo enforces
const RECENT = { '1m': '1d', '5m': '1d', '15m': '1d', '30m': '1d', '1h': '5d', '1d': '1mo', '1w': '3mo' };

const STATIC = {};
[...YAHOO_FOREX, ...YAHOO_INDICES, ...YAHOO_COMMODITIES].forEach((e) => (STATIC[e.native] = e));

function parse(j) {
  const r = j && j.chart && j.chart.result && j.chart.result[0];
  if (!r) {
    const msg = j && j.chart && j.chart.error && j.chart.error.description;
    throw new Error(msg || 'No data for this symbol');
  }
  const q = (r.indicators.quote || [])[0] || {};
  return (r.timestamp || []).map((t, i) => ({
    time: t, open: q.open[i], high: q.high[i], low: q.low[i], close: q.close[i], volume: q.volume ? q.volume[i] : 0,
  }));
}

async function raw(native, tf, limit) {
  const sec = TF_SEC[tf];
  const now = Math.floor(Date.now() / 1000);
  // markets close at weekends, so ask for a window much wider than limit * bar size
  let days = tf === '1d' || tf === '1w' ? (limit * sec * 1.6) / 86400 : (limit * sec * 2.4) / 86400 + 4;
  if (MAX_DAYS[tf]) days = Math.min(days, MAX_DAYS[tf]);
  const p1 = Math.floor(now - days * 86400);
  const j = await getJson(`/api/yahoo/chart?symbol=${encodeURIComponent(native)}&interval=${IV[tf]}&period1=${p1}&period2=${now}`);
  return parse(j);
}

async function recent(native, tf, tail) {
  const j = await getJson(`/api/yahoo/chart?symbol=${encodeURIComponent(native)}&interval=${IV[tf]}&range=${RECENT[tf]}&tail=${tail}`);
  return parse(j);
}

const unflag = (m) => m;

export const yahoo = {
  id: 'YAHOO', name: 'Yahoo Finance (forex · indices · commodities)', short: 'Yahoo', color: '#8b5cf6',
  classes: ['forex', 'index', 'commodity'],
  needsServer: true,
  guess(native) {
    if (STATIC[native]) return unflag(STATIC[native]);
    const fx = /^([A-Z]{3})([A-Z]{3})=X$/.exec(native);
    if (fx) return { native, display: fx[1] + fx[2], name: `${(FX[fx[1]] || [])[1] || fx[1]} / ${(FX[fx[2]] || [])[1] || fx[2]}`, cls: 'forex', base: fx[1], quote: fx[2] };
    if (native.endsWith('=F')) return { native, display: native.replace('=F', ''), name: native, cls: 'commodity' };
    if (native.startsWith('^')) return { native, display: native.slice(1), name: native, cls: 'index' };
    return { native, display: native, name: native, cls: 'other' };
  },

  async catalog() {
    return [...YAHOO_FOREX, ...YAHOO_INDICES, ...YAHOO_COMMODITIES];
  },

  candles: withDerived(SUP, raw),

  stream(native, tf, emit) {
    const [b, k] = baseFor(tf, SUP);
    return pollCandles(
      async () => {
        const list = clean(await recent(native, b, k * 3));
        return k === 1 ? list : aggregate(list, TF_SEC[tf]);
      },
      6000,
      emit
    );
  },

  async tickers(natives) {
    const out = {};
    try {
      const j = await getJson(`/api/yahoo/quotes?symbols=${encodeURIComponent(natives.join(','))}`);
      Object.entries(j).forEach(([n, q]) => {
        const change = q.last - q.prev;
        out[n] = { last: q.last, change, pct: q.prev ? (change / q.prev) * 100 : NaN, high: q.high, low: q.low, vol: q.vol || NaN };
      });
    } catch {}
    return out;
  },

  // Yahoo has no "list everything" endpoint, so anything outside the built-in catalog is found by search.
  async search(q) {
    const j = await getJson(`/api/yahoo/search?q=${encodeURIComponent(q)}`);
    return (j.results || []).map((x) => {
      const e = this.guess(x.symbol);
      return { ...e, native: x.symbol, name: x.name || e.name, cls: e.cls === 'other' ? x.cls : e.cls, note: x.exchange };
    });
  },
};

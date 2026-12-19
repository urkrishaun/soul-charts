import { TF_SEC, clean, getJson, openSocket } from './util';
import { cryptoEntry, guessCompact, tick } from './crypto-shared';

const SPOT = { api: 'https://data-api.binance.vision/api/v3', ws: 'wss://data-stream.binance.vision/ws' };
const FUT = { api: 'https://fapi.binance.com/fapi/v1', ws: 'wss://fstream.binance.com/ws' };

function make({ id, name, short, color, cfg, futures }) {
  const { api, ws } = cfg;
  const row = (x) => ({
    time: x[0] / 1000, open: +x[1], high: +x[2], low: +x[3], close: +x[4], volume: +x[5],
  });
  const t24 = (j) => tick(j.lastPrice, j.priceChange, j.priceChangePercent, j.highPrice, j.lowPrice, j.volume);
  return {
    id, name, short, color, classes: ['crypto'],
    guess: (n) => ({ ...guessCompact(n), display: futures ? `${n}.P` : n }),

    async catalog() {
      const j = await getJson(futures ? `${api}/exchangeInfo` : `${api}/exchangeInfo?showPermissionSets=false`);
      return j.symbols
        .filter((s) => s.status === 'TRADING' && (!futures || s.contractType === 'PERPETUAL'))
        .map((s) => cryptoEntry(s.symbol, s.baseAsset, s.quoteAsset, { display: futures ? `${s.symbol}.P` : s.symbol }));
    },

    async candles(native, tf, limit) {
      const cap = futures ? 1500 : 1000;
      const k = await getJson(`${api}/klines?symbol=${native}&interval=${tf}&limit=${Math.min(limit, cap)}`);
      return clean(k.map(row));
    },

    stream(native, tf, emit) {
      return openSocket({
        url: `${ws}/${native.toLowerCase()}@kline_${tf}`,
        onMessage: (d) => {
          const k = JSON.parse(d).k;
          if (!k) return;
          emit({ time: k.t / 1000, open: +k.o, high: +k.h, low: +k.l, close: +k.c, volume: +k.v }, !!k.x);
        },
      });
    },

    async tickers(natives) {
      const out = {};
      if (!futures && natives.length > 1) {
        try {
          const j = await getJson(`${api}/ticker/24hr?symbols=${encodeURIComponent(JSON.stringify(natives))}`);
          j.forEach((t) => (out[t.symbol] = t24(t)));
          return out;
        } catch {}
      }
      await Promise.all(
        natives.map((n) =>
          getJson(`${api}/ticker/24hr?symbol=${n}`)
            .then((t) => (out[n] = t24(t)))
            .catch(() => {})
        )
      );
      return out;
    },
  };
}

export const binance = make({ id: 'BINANCE', name: 'Binance Spot', short: 'Binance', color: '#f0b90b', cfg: SPOT, futures: false });
export const binanceFutures = make({ id: 'BINANCEF', name: 'Binance USDⓈ-M Futures', short: 'Binance Perp', color: '#f0b90b', cfg: FUT, futures: true });

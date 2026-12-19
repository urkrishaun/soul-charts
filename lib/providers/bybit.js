import { clean, getJson, openSocket } from './util';
import { cryptoEntry, guessCompact, tick } from './crypto-shared';

const API = 'https://api.bybit.com/v5';
const IV = { '1m': '1', '5m': '5', '15m': '15', '30m': '30', '1h': '60', '2h': '120', '4h': '240', '6h': '360', '12h': '720', '1d': 'D', '1w': 'W' };

function make({ id, name, short, category }) {
  const perp = category === 'linear';
  return {
    id, name, short, color: '#f7a600', classes: ['crypto'],
    guess: (n) => ({ ...guessCompact(n), display: perp ? `${n}.P` : n }),

    async catalog() {
      const out = [];
      let cursor = '';
      for (let i = 0; i < 10; i++) {
        const j = await getJson(`${API}/market/instruments-info?category=${category}&limit=1000${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`);
        const r = j.result || {};
        (r.list || []).forEach((s) => {
          if (s.status !== 'Trading') return;
          out.push(cryptoEntry(s.symbol, s.baseCoin, s.quoteCoin, { display: perp ? `${s.symbol}.P` : s.symbol }));
        });
        cursor = r.nextPageCursor;
        if (!cursor) break;
      }
      return out;
    },

    async candles(native, tf, limit) {
      const j = await getJson(`${API}/market/kline?category=${category}&symbol=${native}&interval=${IV[tf]}&limit=${Math.min(limit, 1000)}`);
      if (j.retCode && j.retCode !== 0) throw new Error(j.retMsg || 'Bybit error');
      return clean(
        (j.result.list || []).map((x) => ({
          time: x[0] / 1000, open: +x[1], high: +x[2], low: +x[3], close: +x[4], volume: +x[5],
        }))
      );
    },

    stream(native, tf, emit) {
      const topic = `kline.${IV[tf]}.${native}`;
      return openSocket({
        url: `wss://stream.bybit.com/v5/public/${category}`,
        onOpen: (ws) => ws.send(JSON.stringify({ op: 'subscribe', args: [topic] })),
        ping: JSON.stringify({ op: 'ping' }),
        onMessage: (d) => {
          const m = JSON.parse(d);
          if (m.topic !== topic || !m.data) return;
          m.data.forEach((k) =>
            emit({ time: k.start / 1000, open: +k.open, high: +k.high, low: +k.low, close: +k.close, volume: +k.volume }, !!k.confirm)
          );
        },
      });
    },

    async tickers(natives) {
      const out = {};
      await Promise.all(
        natives.map((n) =>
          getJson(`${API}/market/tickers?category=${category}&symbol=${n}`)
            .then((j) => {
              const t = j.result.list[0];
              out[n] = tick(t.lastPrice, +t.lastPrice - +t.prevPrice24h, +t.price24hPcnt * 100, t.highPrice24h, t.lowPrice24h, t.volume24h);
            })
            .catch(() => {})
        )
      );
      return out;
    },
  };
}

export const bybit = make({ id: 'BYBIT', name: 'Bybit Spot', short: 'Bybit', category: 'spot' });
export const bybitPerp = make({ id: 'BYBITP', name: 'Bybit USDT Perpetuals', short: 'Bybit Perp', category: 'linear' });

// Shared helpers for every data provider.
// Candle shape used everywhere: { time (unix seconds), open, high, low, close, volume }

export const TF_SEC = {
  '1m': 60, '5m': 300, '15m': 900, '30m': 1800, '1h': 3600, '2h': 7200,
  '4h': 14400, '6h': 21600, '12h': 43200, '1d': 86400, '1w': 604800,
};

const WEEK_OFFSET = 4 * 86400; // 1 Jan 1970 was a Thursday, so weeks start on Monday 4 days later

export const bucketStart = (t, sec) => {
  const off = sec === 604800 ? WEEK_OFFSET : 0;
  return Math.floor((t - off) / sec) * sec + off;
};

// sort ascending, drop duplicates and broken rows
export function clean(list) {
  const out = [];
  const seen = new Set();
  for (const c of list) {
    if (![c.time, c.open, c.high, c.low, c.close].every(Number.isFinite)) continue;
    if (seen.has(c.time)) continue;
    seen.add(c.time);
    out.push({ ...c, volume: Number.isFinite(c.volume) ? c.volume : 0 });
  }
  return out.sort((a, b) => a.time - b.time);
}

export function aggregate(candles, sec) {
  const out = [];
  let cur = null;
  for (const x of candles) {
    const b = bucketStart(x.time, sec);
    if (cur && cur.time === b) {
      cur.high = Math.max(cur.high, x.high);
      cur.low = Math.min(cur.low, x.low);
      cur.close = x.close;
      cur.volume += x.volume;
    } else {
      cur = { time: b, open: x.open, high: x.high, low: x.low, close: x.close, volume: x.volume };
      out.push(cur);
    }
  }
  return out;
}

// Pick the biggest natively-supported timeframe that divides the one we want.
export function baseFor(tf, supported) {
  if (supported.includes(tf)) return [tf, 1];
  const want = TF_SEC[tf];
  const ok = supported
    .filter((s) => TF_SEC[s] < want && want % TF_SEC[s] === 0)
    .sort((a, b) => TF_SEC[b] - TF_SEC[a]);
  return [ok[0] || supported[0], ok[0] ? want / TF_SEC[ok[0]] : 1];
}

// Wrap a "raw" candle fetcher so every timeframe works, building missing ones from smaller bars.
export function withDerived(supported, raw) {
  return async (native, tf, limit) => {
    const [b, k] = baseFor(tf, supported);
    if (k === 1) return clean(await raw(native, b, limit)).slice(-limit);
    const data = clean(await raw(native, b, limit * k + k));
    return aggregate(data, TF_SEC[tf]).slice(-limit);
  };
}

export async function getJson(url, opts) {
  const r = await fetch(url, opts);
  if (!r.ok) {
    let msg = `HTTP ${r.status}`;
    try {
      const j = await r.json();
      if (j && (j.message || j.error)) msg = j.message || j.error;
    } catch {}
    const e = new Error(msg);
    e.status = r.status;
    throw e;
  }
  return r.json();
}

// WebSocket with automatic reconnect and optional keep-alive ping. Returns a stop function.
export function openSocket({ url, onOpen, onMessage, ping, pingMs = 20000 }) {
  let ws;
  let dead = false;
  let retry;
  let timer;
  const connect = () => {
    if (dead) return;
    ws = new WebSocket(url);
    ws.onopen = () => {
      if (onOpen) onOpen(ws);
      if (ping) {
        timer = setInterval(() => {
          try {
            ws.send(ping);
          } catch {}
        }, pingMs);
      }
    };
    ws.onmessage = (e) => {
      if (!dead) onMessage(e.data, ws);
    };
    ws.onclose = () => {
      clearInterval(timer);
      if (!dead) retry = setTimeout(connect, 3000);
    };
    ws.onerror = () => {
      try {
        ws.close();
      } catch {}
    };
  };
  connect();
  return () => {
    dead = true;
    clearTimeout(retry);
    clearInterval(timer);
    if (ws) ws.close();
  };
}

export function poll(fn, ms) {
  let dead = false;
  let t;
  const tick = async () => {
    try {
      await fn();
    } catch {}
    if (!dead) t = setTimeout(tick, ms);
  };
  t = setTimeout(tick, ms);
  return () => {
    dead = true;
    clearTimeout(t);
  };
}

// Turns a stream of trades into the current candle. `seed` is the last candle from history,
// so the first live update keeps that candle's real open/high/low.
export function tickBuilder(tf, seed, emit) {
  const sec = TF_SEC[tf];
  let cur = seed ? { ...seed } : null;
  return (price, size, tsSec) => {
    if (!Number.isFinite(price)) return;
    const t = bucketStart(tsSec || Date.now() / 1000, sec);
    if (cur && t < cur.time) return;
    if (cur && cur.time === t) {
      cur.high = Math.max(cur.high, price);
      cur.low = Math.min(cur.low, price);
      cur.close = price;
      cur.volume += Number.isFinite(size) ? size : 0;
      emit({ ...cur }, false);
    } else {
      if (cur) emit({ ...cur }, true);
      cur = { time: t, open: price, high: price, low: price, close: price, volume: Number.isFinite(size) ? size : 0 };
      emit({ ...cur }, false);
    }
  };
}

// Poll "last few candles" and push the newest ones as live updates (Yahoo, OANDA).
export function pollCandles(fetchRecent, ms, emit) {
  let lastTime = 0;
  return poll(async () => {
    const list = await fetchRecent();
    for (const c of list.slice(-2)) {
      if (c.time < lastTime) continue;
      if (c.time > lastTime && lastTime) emit(list[list.length - 2] || c, true);
      lastTime = c.time;
      emit(c, false);
    }
  }, ms);
}

// Split a compact pair like BTCUSDT into base/quote.
const QUOTES = ['USDT', 'USDC', 'FDUSD', 'BUSD', 'TUSD', 'USDP', 'DAI', 'USD', 'EUR', 'GBP', 'TRY', 'BRL', 'JPY', 'AUD', 'RUB', 'UAH', 'ARS', 'MXN', 'PLN', 'RON', 'CZK', 'ZAR', 'NGN', 'IDR', 'BIDR', 'BTC', 'ETH', 'BNB', 'XRP', 'DOGE', 'TRX', 'SOL', 'VAI'];
export function splitPair(sym) {
  const q = QUOTES.find((x) => sym.endsWith(x) && sym.length > x.length);
  return q ? [sym.slice(0, -q.length), q] : [sym, ''];
}

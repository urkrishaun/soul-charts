'use client';
import { useEffect, useState } from 'react';
import Chart from '../components/Chart';

const API = 'https://data-api.binance.vision/api/v3';
const TFS = ['1m', '5m', '15m', '1h', '4h', '1d', '1w'];
const TYPES = [
  ['candles', 'Candles'],
  ['bars', 'Bars'],
  ['line', 'Line'],
  ['area', 'Area'],
];
const INDS = [
  ['vol', 'Volume'],
  ['sma', 'SMA 20'],
  ['ema', 'EMA 50'],
  ['bb', 'Bollinger 20, 2'],
  ['rsi', 'RSI 14'],
];
const TOOLS = [
  ['cursor', '+', 'Cursor'],
  ['trend', '╱', 'Trend line'],
  ['hline', '―', 'Horizontal line'],
  ['rect', '▭', 'Rectangle'],
  ['fib', 'Fib', 'Fib retracement'],
];
const DEFAULT_WATCH = ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'SOLUSDT', 'XRPUSDT', 'DOGEUSDT', 'ADAUSDT'];

const fmt = (n) => {
  n = Number(n);
  if (!isFinite(n)) return '—';
  if (n >= 100) return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
  return n >= 1 ? n.toFixed(4) : n.toFixed(6);
};

function useLocal(key, init) {
  const [v, setV] = useState(init);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const s = localStorage.getItem(key);
      if (s) setV(JSON.parse(s));
    } catch {}
    setReady(true);
  }, [key]);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {}
  }, [key, v, ready]);
  return [v, setV];
}

export default function Page() {
  const [symbol, setSymbol] = useLocal('cf:symbol', 'BTCUSDT');
  const [interval, setIntervalTf] = useLocal('cf:interval', '1h');
  const [chartType, setChartType] = useLocal('cf:type', 'candles');
  const [ind, setInd] = useLocal('cf:ind', { vol: true, sma: false, ema: false, bb: false, rsi: false });
  const [watch, setWatch] = useLocal('cf:watch', DEFAULT_WATCH);
  const [drawings, setDrawings] = useLocal('cf:drawings', {});
  const [notes, setNotes] = useLocal('cf:notes', '');
  const [trades, setTrades] = useLocal('cf:trades', { open: [], closed: [] });

  const [tool, setTool] = useState('cursor');
  const [last, setLast] = useState(null);
  const [ticks, setTicks] = useState({});
  const [rightTab, setRightTab] = useState('watch');
  const [bottomTab, setBottomTab] = useState('trade');
  const [bottomOpen, setBottomOpen] = useState(true);
  const [indOpen, setIndOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [qty, setQty] = useState('0.01');
  const [msg, setMsg] = useState('');

  const key = `${symbol}:${interval}`;
  const items = drawings[key] || [];

  useEffect(() => {
    let dead = false;
    const syms = [...new Set([...watch, symbol])];
    const go = async () => {
      try {
        const r = await fetch(`${API}/ticker/24hr?symbols=${encodeURIComponent(JSON.stringify(syms))}`);
        const j = await r.json();
        if (dead || !Array.isArray(j)) return;
        setTicks(Object.fromEntries(j.map((t) => [t.symbol, t])));
      } catch {}
    };
    go();
    const id = setInterval(go, 10000);
    return () => {
      dead = true;
      clearInterval(id);
    };
  }, [watch, symbol]);

  const addDrawing = (d) => setDrawings((p) => ({ ...p, [key]: [...(p[key] || []), d] }));
  const undo = () => setDrawings((p) => ({ ...p, [key]: (p[key] || []).slice(0, -1) }));
  const clearAll = () => setDrawings((p) => ({ ...p, [key]: [] }));

  const submitSearch = async (e) => {
    e.preventDefault();
    let s = query.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!s) return;
    if (!s.endsWith('USDT') && !s.endsWith('USDC') && !s.endsWith('BTC')) s += 'USDT';
    try {
      const r = await fetch(`${API}/ticker/price?symbol=${s}`);
      if (!r.ok) throw new Error('nope');
      setSymbol(s);
      setQuery('');
      setMsg('');
    } catch {
      setMsg(`Symbol "${s}" not found`);
      setTimeout(() => setMsg(''), 2500);
    }
  };

  const inWatch = watch.includes(symbol);
  const toggleWatch = () =>
    setWatch((w) => (w.includes(symbol) ? w.filter((x) => x !== symbol) : [...w, symbol]));

  const price = (sym) => Number(ticks[sym]?.lastPrice ?? (sym === symbol ? last : NaN));

  const trade = (side) => {
    const q = parseFloat(qty);
    if (!(q > 0) || !last) return;
    setTrades((t) => ({ ...t, open: [...t.open, { id: Date.now(), symbol, side, qty: q, entry: last }] }));
  };

  const closePos = (pos) => {
    const px = price(pos.symbol);
    const exit = isFinite(px) ? px : pos.entry;
    const pnl = (exit - pos.entry) * pos.qty * (pos.side === 'buy' ? 1 : -1);
    setTrades((t) => ({
      open: t.open.filter((o) => o.id !== pos.id),
      closed: [{ ...pos, exit, pnl }, ...t.closed].slice(0, 100),
    }));
  };

  const realized = trades.closed.reduce((a, c) => a + c.pnl, 0);
  const tk = ticks[symbol];

  return (
    <div className="app" style={{ gridTemplateRows: `46px minmax(0,1fr) ${bottomOpen ? '210px' : '32px'} 24px` }}>
      {/* TOP PANEL */}
      <header className="top">
        <div className="logo">Chart<span>Forge</span></div>
        <form onSubmit={submitSearch} className="search">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search symbol (${symbol})`}
          />
        </form>
        {msg && <span className="err">{msg}</span>}
        <div className="group">
          {TFS.map((t) => (
            <button key={t} className={interval === t ? 'on' : ''} onClick={() => setIntervalTf(t)}>
              {t}
            </button>
          ))}
        </div>
        <select value={chartType} onChange={(e) => setChartType(e.target.value)}>
          {TYPES.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
        <div className="menu">
          <button onClick={() => setIndOpen((o) => !o)}>Indicators ▾</button>
          {indOpen && (
            <div className="dropdown">
              {INDS.map(([k, l]) => (
                <label key={k}>
                  <input
                    type="checkbox"
                    checked={!!ind[k]}
                    onChange={() => setInd((p) => ({ ...p, [k]: !p[k] }))}
                  />
                  {l}
                </label>
              ))}
            </div>
          )}
        </div>
        <div className="spacer" />
        <div className="lastprice">{last ? fmt(last) : '—'}</div>
      </header>

      {/* LEFT TOOL PANEL */}
      <aside className="left">
        {TOOLS.map(([k, icon, label]) => (
          <button key={k} title={label} className={tool === k ? 'on' : ''} onClick={() => setTool(k)}>
            {icon}
          </button>
        ))}
        <div className="sep" />
        <button title="Undo last drawing" onClick={undo}>↶</button>
        <button title="Remove all drawings" onClick={clearAll}>🗑</button>
      </aside>

      {/* CENTER CHART */}
      <main className="center">
        <Chart
          symbol={symbol}
          interval={interval}
          chartType={chartType}
          ind={ind}
          tool={tool}
          setTool={setTool}
          items={items}
          onAdd={addDrawing}
          onPrice={setLast}
        />
      </main>

      {/* RIGHT PANEL */}
      <aside className="right">
        <div className="tabs">
          <button className={rightTab === 'watch' ? 'on' : ''} onClick={() => setRightTab('watch')}>Watchlist</button>
          <button className={rightTab === 'details' ? 'on' : ''} onClick={() => setRightTab('details')}>Details</button>
        </div>
        {rightTab === 'watch' ? (
          <div className="list">
            {watch.map((s) => {
              const t = ticks[s];
              const ch = t ? Number(t.priceChangePercent) : 0;
              return (
                <div key={s} className={`row ${s === symbol ? 'active' : ''}`} onClick={() => setSymbol(s)}>
                  <span className="sym">{s}</span>
                  <span>{t ? fmt(t.lastPrice) : '—'}</span>
                  <span className={ch >= 0 ? 'up' : 'down'}>{t ? `${ch.toFixed(2)}%` : ''}</span>
                  <button
                    className="x"
                    title="Remove"
                    onClick={(e) => {
                      e.stopPropagation();
                      setWatch((w) => w.filter((x) => x !== s));
                    }}
                  >
                    ×
                  </button>
                </div>
              );
            })}
            <button className="wide" onClick={toggleWatch}>
              {inWatch ? `Remove ${symbol}` : `+ Add ${symbol}`}
            </button>
          </div>
        ) : (
          <div className="details">
            <h3>{symbol}</h3>
            {tk ? (
              <>
                <p><span>Last</span><b>{fmt(tk.lastPrice)}</b></p>
                <p><span>24h change</span><b className={Number(tk.priceChangePercent) >= 0 ? 'up' : 'down'}>{Number(tk.priceChangePercent).toFixed(2)}%</b></p>
                <p><span>24h high</span><b>{fmt(tk.highPrice)}</b></p>
                <p><span>24h low</span><b>{fmt(tk.lowPrice)}</b></p>
                <p><span>24h volume</span><b>{Number(tk.volume).toLocaleString(undefined, { maximumFractionDigits: 0 })}</b></p>
                <p><span>Trades</span><b>{Number(tk.count).toLocaleString()}</b></p>
              </>
            ) : (
              <p>Loading…</p>
            )}
          </div>
        )}
      </aside>

      {/* BOTTOM PANEL */}
      <section className="bottom">
        <div className="tabs">
          <button className={bottomTab === 'trade' ? 'on' : ''} onClick={() => { setBottomTab('trade'); setBottomOpen(true); }}>Paper Trading</button>
          <button className={bottomTab === 'notes' ? 'on' : ''} onClick={() => { setBottomTab('notes'); setBottomOpen(true); }}>Notes</button>
          <div className="spacer" />
          <button onClick={() => setBottomOpen((o) => !o)}>{bottomOpen ? '▾' : '▴'}</button>
        </div>
        {bottomOpen && bottomTab === 'trade' && (
          <div className="trade">
            <div className="order">
              <span>{symbol} @ {last ? fmt(last) : '—'}</span>
              <input value={qty} onChange={(e) => setQty(e.target.value)} />
              <button className="buy" onClick={() => trade('buy')}>Buy</button>
              <button className="sell" onClick={() => trade('sell')}>Sell</button>
              <span className="muted">Realized: <b className={realized >= 0 ? 'up' : 'down'}>{realized.toFixed(2)}</b></span>
            </div>
            <div className="tbl">
              {trades.open.length === 0 && <div className="muted">No open positions</div>}
              {trades.open.map((p) => {
                const px = price(p.symbol);
                const pnl = isFinite(px) ? (px - p.entry) * p.qty * (p.side === 'buy' ? 1 : -1) : 0;
                return (
                  <div key={p.id} className="trow">
                    <span>{p.symbol}</span>
                    <span>{p.side.toUpperCase()}</span>
                    <span>{p.qty}</span>
                    <span>{fmt(p.entry)}</span>
                    <span className={pnl >= 0 ? 'up' : 'down'}>{pnl.toFixed(2)}</span>
                    <button onClick={() => closePos(p)}>Close</button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {bottomOpen && bottomTab === 'notes' && (
          <textarea
            className="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Trade ideas, levels, journal…"
          />
        )}
      </section>

      <footer className="foot">
        ChartForge · crypto data from Binance public API · charts by{' '}
        <a href="https://www.tradingview.com/" target="_blank" rel="noreferrer">TradingView Lightweight Charts</a>
      </footer>
    </div>
  );
}

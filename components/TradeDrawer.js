'use client';
import { describe } from '../lib/symbols';
import { fmt, fmtMoney } from '../lib/format';

export default function TradeDrawer({
  symbol, price, qty, setQty, onTrade, trades, priceOf, onClosePos, notes, setNotes, tab, setTab, msg,
}) {
  return (
    <section className="drawer">
      <div className="drawer-tabs">
        {[['pos', 'Positions'], ['hist', 'History'], ['notes', 'Notes']].map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
            {l}
            {k === 'pos' && trades.open.length > 0 ? ` (${trades.open.length})` : ''}
          </button>
        ))}
      </div>

      {tab === 'pos' && (
        <div className="drawer-body">
          <div className="ticket">
            <div className="ticket-sym">
              {describe(symbol).display} <b>{fmt(price)}</b>
            </div>
            <input value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Size (units)" />
            <div className="ticket-btns">
              <button className="buy" onClick={() => onTrade('buy')}>Buy</button>
              <button className="sell" onClick={() => onTrade('sell')}>Sell</button>
            </div>
            {msg && <div className="ticket-msg">{msg}</div>}
          </div>
          <div className="tbl">
            <div className="trow thead">
              <span>Symbol</span><span>Side</span><span>Size</span><span>Entry</span><span>P&amp;L</span><span />
            </div>
            {trades.open.length === 0 && <div className="muted pad">No open positions</div>}
            {trades.open.map((p) => {
              const px = priceOf(p.symbol);
              const pnl = isFinite(px) ? (px - p.entry) * p.qty * (p.side === 'buy' ? 1 : -1) : 0;
              return (
                <div key={p.id} className="trow">
                  <span>{describe(p.symbol).display}</span>
                  <span style={{ color: p.side === 'buy' ? 'var(--up)' : 'var(--down)' }}>{p.side.toUpperCase()}</span>
                  <span>{p.qty}</span>
                  <span>{fmt(p.entry)}</span>
                  <span style={{ color: pnl >= 0 ? 'var(--up)' : 'var(--down)' }}>{fmtMoney(pnl)}</span>
                  <button className="mini-btn" onClick={() => onClosePos(p)}>Close</button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'hist' && (
        <div className="drawer-body">
          <div className="tbl full">
            <div className="trow thead">
              <span>Symbol</span><span>Side</span><span>Size</span><span>Entry → Exit</span><span>P&amp;L</span><span />
            </div>
            {trades.closed.length === 0 && <div className="muted pad">No closed trades yet</div>}
            {trades.closed.map((p) => (
              <div key={p.id} className="trow">
                <span>{describe(p.symbol).display}</span>
                <span>{p.side.toUpperCase()}</span>
                <span>{p.qty}</span>
                <span>{fmt(p.entry)} → {fmt(p.exit)}</span>
                <span style={{ color: p.pnl >= 0 ? 'var(--up)' : 'var(--down)' }}>{fmtMoney(p.pnl)}</span>
                <span />
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'notes' && (
        <textarea
          className="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Trade ideas, levels, journal…"
        />
      )}
    </section>
  );
}

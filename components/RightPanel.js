'use client';
import { Plus, X } from 'lucide-react';
import Popover from './Popover';
import SymbolPicker from './SymbolPicker';
import SymbolBadge from './SymbolBadge';
import Sparkline from './Sparkline';
import { NAMES } from '../lib/constants';
import { baseOf, fmt, fmtPct } from '../lib/format';

export default function RightPanel({ open, onClose, watch, setWatch, ticks, prices, symbol, onPick, validate, theme }) {
  const lastOf = (s) => {
    const p = prices[s] ?? Number(ticks[s]?.lastPrice);
    return isFinite(p) ? p : NaN;
  };

  const base = baseOf(symbol);
  const t = ticks[symbol];
  const price = lastOf(symbol);
  const chgAbs = t ? Number(t.priceChange) : NaN;
  const chgPct = t ? Number(t.priceChangePercent) : NaN;
  const upDay = !(chgPct < 0);
  const col = upDay ? 'var(--up)' : 'var(--down)';

  return (
    <aside className={`right ${open ? '' : 'collapsed'}`}>
      <div className="right-inner">
        <section className="card watch">
          <div className="card-head">
            <span>Watchlist</span>
            <div className="card-actions">
              <Popover
                align="right"
                trigger={() => (
                  <button className="icon-btn" title="Add symbol">
                    <Plus size={16} />
                  </button>
                )}
              >
                {(close) => (
                  <SymbolPicker
                    watch={[]}
                    validate={validate}
                    onPick={(s) => setWatch((w) => (w.includes(s) ? w : [...w, s]))}
                    close={close}
                  />
                )}
              </Popover>
              <button className="icon-btn sheet-close" title="Close" onClick={onClose}>
                <X size={16} />
              </button>
            </div>
          </div>
          <div className="wl-head">
            <span>Symbol</span>
            <span>Last</span>
            <span>Chg%</span>
          </div>
          <div className="wl-list">
            {watch.map((s) => {
              const tk = ticks[s];
              const ch = tk ? Number(tk.priceChangePercent) : NaN;
              return (
                <div key={s} className={`wl-row ${s === symbol ? 'active' : ''}`} onClick={() => onPick(s)}>
                  <span className="wl-sym">
                    <SymbolBadge symbol={s} size={22} />
                    {s}
                  </span>
                  <span>{fmt(lastOf(s))}</span>
                  <span style={{ color: ch < 0 ? 'var(--down)' : 'var(--up)' }}>{fmtPct(ch)}</span>
                  <button
                    className="wl-x"
                    title="Remove"
                    onClick={(e) => {
                      e.stopPropagation();
                      setWatch((w) => w.filter((x) => x !== s));
                    }}
                  >
                    <X size={12} />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card details">
          <div className="card-head">
            <span>Details</span>
          </div>
          <div className="det-top">
            <SymbolBadge symbol={symbol} size={36} />
            <div>
              <div className="det-sym">{symbol}</div>
              <div className="muted">
                {NAMES[base] || base} / {symbol.slice(base.length)}
              </div>
            </div>
          </div>
          <div className="det-price">
            {fmt(price)} <small>{symbol.slice(base.length)}</small>
          </div>
          <div className="det-chg" style={{ color: col }}>
            {isFinite(chgAbs) ? `${chgAbs >= 0 ? '+' : ''}${fmt(chgAbs)}` : '—'}&nbsp;&nbsp;{fmtPct(chgPct)}
          </div>
          <Sparkline symbol={symbol} color={upDay ? theme.up : theme.down} />
          {t && (
            <div className="det-stats">
              <p><span>24h high</span><b>{fmt(t.highPrice)}</b></p>
              <p><span>24h low</span><b>{fmt(t.lowPrice)}</b></p>
              <p><span>24h volume</span><b>{Number(t.volume).toLocaleString(undefined, { maximumFractionDigits: 0 })}</b></p>
            </div>
          )}
        </section>
      </div>
    </aside>
  );
}

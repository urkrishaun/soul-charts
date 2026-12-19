'use client';
import { Plus, X } from 'lucide-react';
import Popover from './Popover';
import SymbolPicker from './SymbolPicker';
import SymbolBadge from './SymbolBadge';
import Sparkline from './Sparkline';
import { NAMES } from '../lib/constants';
import { describe, CLASS_LABEL } from '../lib/symbols';
import { PROVIDERS } from '../lib/providers';
import { fmt, fmtPct } from '../lib/format';

export default function RightPanel({ open, onClose, watch, setWatch, ticks, prices, symbol, onPick, sources, theme }) {
  const lastOf = (s) => {
    const p = prices[s] ?? Number(ticks[s]?.last);
    return isFinite(p) ? p : NaN;
  };

  const meta = describe(symbol);
  const prov = PROVIDERS[meta.prov];
  const t = ticks[symbol];
  const price = lastOf(symbol);
  const chgAbs = t ? Number(t.change) : NaN;
  const chgPct = t ? Number(t.pct) : NaN;
  const bigNum = (n) => (isFinite(n) && n > 0 ? Number(n).toLocaleString(undefined, { maximumFractionDigits: 0 }) : '—');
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
                    sources={sources}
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
              const ch = tk ? Number(tk.pct) : NaN;
              return (
                <div key={s} className={`wl-row ${s === symbol ? 'active' : ''}`} onClick={() => onPick(s)}>
                  <span className="wl-sym">
                    <SymbolBadge symbol={s} size={22} />
                    {describe(s).display}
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
              <div className="det-sym">{meta.display}</div>
              <div className="muted">
                {meta.cls === 'crypto' ? `${NAMES[meta.base] || meta.base} / ${meta.quote}` : meta.name}
              </div>
              <div className="det-tags">
                <span>{CLASS_LABEL[meta.cls] || ''}</span>
                {prov && (
                  <span className="src-pill" style={{ color: prov.color, background: `${prov.color}22` }}>
                    {prov.name}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="det-price">
            {fmt(price)} <small>{meta.quote || ''}</small>
          </div>
          <div className="det-chg" style={{ color: col }}>
            {isFinite(chgAbs) ? `${chgAbs >= 0 ? '+' : ''}${fmt(chgAbs)}` : '—'}&nbsp;&nbsp;{fmtPct(chgPct)}
          </div>
          <Sparkline symbol={symbol} color={upDay ? theme.up : theme.down} />
          {t && (
            <div className="det-stats">
              <p><span>24h high</span><b>{fmt(t.high)}</b></p>
              <p><span>24h low</span><b>{fmt(t.low)}</b></p>
              <p><span>24h volume</span><b>{bigNum(t.vol)}</b></p>
            </div>
          )}
        </section>
      </div>
    </aside>
  );
}

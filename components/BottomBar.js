'use client';
import { ChevronUp, ChevronDown } from 'lucide-react';
import { RANGES } from '../lib/constants';
import { fmtMoney } from '../lib/format';

export default function BottomBar({ live, range, onRange, balance, equity, pnl, pnlPct, drawerOpen, onToggleDrawer }) {
  return (
    <footer className="bottombar">
      <div className="status-left">
        <span className={`dot ${live ? 'on' : ''}`} />
        {live ? 'Connected' : 'Disconnected'}
        <span className="vsep" />
        <span className="muted">Account:</span> Demo (paper)
      </div>

      <div className="ranges">
        {Object.keys(RANGES).map((r) => (
          <button key={r} className={range === r ? 'on' : ''} onClick={() => onRange(r)}>
            {r}
          </button>
        ))}
      </div>

      <div className="status-right">
        <span className="opt"><span className="muted">Balance:</span> {fmtMoney(balance)}</span>
        <span className="opt"><span className="muted">Equity:</span> {fmtMoney(equity)}</span>
        <span className="pnl" style={{ color: pnl >= 0 ? 'var(--up)' : 'var(--down)' }}>
          P&amp;L: {pnl >= 0 ? '+' : ''}{fmtMoney(pnl)} ({pnl >= 0 ? '+' : ''}{pnlPct.toFixed(2)}%)
        </span>
        <button className="icon-btn" title="Trading panel" onClick={onToggleDrawer}>
          {drawerOpen ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
        </button>
      </div>
    </footer>
  );
}

'use client';
import { LAYOUTS, areasOf } from '../lib/constants';

export default function LayoutMenu({ layout, onPick, syncTf, onSync }) {
  return (
    <div className="layout-menu">
      <div className="menu-title">Chart layout</div>
      <div className="layout-grid">
        {LAYOUTS.map((L) => (
          <button
            key={L.id}
            title={L.label}
            className={`layout-opt ${layout === L.id ? 'on' : ''}`}
            onClick={() => onPick(L.id)}
          >
            <div
              className="mini"
              style={{ gridTemplateColumns: L.cols, gridTemplateRows: L.rows, gridTemplateAreas: areasOf(L) }}
            >
              {'abcdef'
                .slice(0, L.n)
                .split('')
                .map((c) => (
                  <i key={c} style={{ gridArea: c }} />
                ))}
            </div>
            <span>{L.label}</span>
          </button>
        ))}
      </div>
      <label className="check">
        <input type="checkbox" checked={syncTf} onChange={onSync} />
        Sync timeframe across charts
      </label>
    </div>
  );
}

'use client';
import { INDS } from '../lib/constants';

export default function IndicatorsMenu({ ind, onToggle }) {
  return (
    <div className="menu-list">
      <div className="menu-title">Indicators</div>
      {INDS.map(([k, label]) => (
        <label key={k} className="check">
          <input type="checkbox" checked={!!ind[k]} onChange={() => onToggle(k)} />
          {label}
        </label>
      ))}
    </div>
  );
}

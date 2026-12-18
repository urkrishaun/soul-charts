'use client';
import { X } from 'lucide-react';
import { SCHEMES } from '../lib/constants';

export default function SettingsModal({ settings, setSettings, onClose, onReset }) {
  return (
    <div className="modal-back" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>Settings</h3>
          <button className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="set-row">
          <span>Colour scheme</span>
          <div className="schemes">
            {Object.entries(SCHEMES).map(([k, s]) => (
              <button
                key={k}
                className={`scheme ${settings.scheme === k ? 'on' : ''}`}
                onClick={() => setSettings({ ...settings, scheme: k })}
              >
                <i style={{ background: s.up }} />
                <i style={{ background: s.down }} />
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <label className="set-row">
          <span>Grid lines</span>
          <input
            type="checkbox"
            checked={settings.grid}
            onChange={(e) => setSettings({ ...settings, grid: e.target.checked })}
          />
        </label>

        <label className="set-row">
          <span>Sync timeframe across charts</span>
          <input
            type="checkbox"
            checked={settings.syncTf}
            onChange={(e) => setSettings({ ...settings, syncTf: e.target.checked })}
          />
        </label>

        <div className="set-row">
          <span>Reset all saved data</span>
          <button className="btn-danger" onClick={onReset}>
            Reset
          </button>
        </div>
        <p className="about">
          Charts powered by TradingView Lightweight Charts™ (Apache-2.0). Coin logos from the open-source
          cryptocurrency-icons set (CC0).
        </p>
      </div>
    </div>
  );
}

'use client';
import { BarChart3, TrendingUp, Layers, Settings, Clock, ChevronDown, User } from 'lucide-react';
import Popover from './Popover';
import IndicatorsMenu from './IndicatorsMenu';
import { TEMPLATES, TIMEZONES } from '../lib/constants';

export function Logo() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="cf-logo" x1="0" y1="0" x2="34" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7c5cff" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <rect width="34" height="34" rx="10" fill="url(#cf-logo)" />
      <g stroke="#07101f" strokeWidth="2" strokeLinecap="round">
        <path d="M10 8v18M17 6v22M24 10v14" />
      </g>
      <g fill="#07101f">
        <rect x="8" y="12" width="4" height="8" rx="1" />
        <rect x="15" y="10" width="4" height="11" rx="1" />
        <rect x="22" y="13" width="4" height="7" rx="1" />
      </g>
    </svg>
  );
}

export default function TopNav({ ind, onToggleInd, onTemplate, onSettings, tz, setTz, live }) {
  const tzLabel = (TIMEZONES.find((t) => t[0] === tz) || TIMEZONES[0])[1];
  return (
    <header className="topnav">
      <div className="brand">
        <Logo />
        <span>
          Chart<b>Forge</b>
        </span>
      </div>

      <nav className="pills">
        <button className="pill on">
          <BarChart3 size={16} />
          <span className="lbl">Charts</span>
        </button>
        <Popover
          trigger={() => (
            <button className="pill" title="Indicators">
              <TrendingUp size={16} />
              <span className="lbl">Indicators</span>
            </button>
          )}
        >
          <IndicatorsMenu ind={ind} onToggle={onToggleInd} />
        </Popover>
        <Popover
          trigger={() => (
            <button className="pill" title="Templates">
              <Layers size={16} />
              <span className="lbl">Templates</span>
            </button>
          )}
        >
          {(close) => (
            <div className="menu-list">
              <div className="menu-title">Layout templates</div>
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  className="menu-item"
                  onClick={() => {
                    onTemplate(t);
                    close();
                  }}
                >
                  {t.name}
                </button>
              ))}
            </div>
          )}
        </Popover>
        <button className="pill" title="Settings" onClick={onSettings}>
          <Settings size={16} />
          <span className="lbl">Settings</span>
        </button>
      </nav>

      <div className="spacer" />

      <Popover
        align="right"
        trigger={() => (
          <button className="pill" title="Chart time zone">
            <Clock size={16} />
            <span className="lbl">{tzLabel}</span>
            <ChevronDown size={14} className="chev" />
          </button>
        )}
      >
        {(close) => (
          <div className="menu-list">
            <div className="menu-title">Chart time zone</div>
            {TIMEZONES.map(([v, l]) => (
              <button
                key={v}
                className={`menu-item ${tz === v ? 'sel' : ''}`}
                onClick={() => {
                  setTz(v);
                  close();
                }}
              >
                {l}
              </button>
            ))}
          </div>
        )}
      </Popover>

      <div className={`live ${live ? 'on' : ''}`}>
        <i />
        <span className="lbl">{live ? 'Live' : 'Offline'}</span>
      </div>
      <div className="avatar">
        <User size={18} />
      </div>
    </header>
  );
}

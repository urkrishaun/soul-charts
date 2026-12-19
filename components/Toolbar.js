'use client';
import {
  Search, ChevronDown, CandlestickChart, LineChart, BarChart3, Activity, TrendingUp,
  LayoutGrid, Undo2, Redo2, PanelRight, Camera, Maximize2, Minimize2, Save, X,
} from 'lucide-react';
import Popover from './Popover';
import SymbolPicker from './SymbolPicker';
import SymbolBadge from './SymbolBadge';
import IndicatorsMenu from './IndicatorsMenu';
import LayoutMenu from './LayoutMenu';
import { TFS, TYPES } from '../lib/constants';
import { describe } from '../lib/symbols';
import { PROVIDERS } from '../lib/providers';

const TYPE_ICON = { candles: CandlestickChart, bars: BarChart3, line: LineChart, area: Activity };

export default function Toolbar(props) {
  const {
    pane, sources, onSymbol, onInterval, onType, onToggleInd,
    layout, onLayout, syncTf, onSync, onUndo, onRedo,
    showRight, onToggleRight, onShot, onFullscreen, isFull,
    saved, onSave, onLoad, onDelete,
  } = props;
  const TypeIcon = TYPE_ICON[pane.type] || CandlestickChart;
  const meta = describe(pane.symbol);
  const prov = PROVIDERS[meta.prov];

  return (
    <div className="toolbar">
      <Popover
        trigger={() => (
          <button className="tb-btn wide">
            <Search size={16} />
            <SymbolBadge symbol={pane.symbol} size={20} />
            <b>{meta.display}</b>
            {prov && (
              <span className="src-tag" style={{ color: prov.color, background: `${prov.color}22` }}>
                {prov.short}
              </span>
            )}
            <ChevronDown size={14} />
          </button>
        )}
      >
        {(close) => <SymbolPicker sources={sources} onPick={onSymbol} close={close} />}
      </Popover>

      <Popover
        trigger={() => (
          <button className="tb-btn">
            <b>{pane.range || pane.interval}</b>
            <ChevronDown size={14} />
          </button>
        )}
      >
        {(close) => (
          <div className="menu-list tf-list">
            <div className="menu-title">Timeframe</div>
            {TFS.map((t) => (
              <button
                key={t}
                className={`menu-item ${pane.interval === t && !pane.range ? 'sel' : ''}`}
                onClick={() => {
                  onInterval(t);
                  close();
                }}
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </Popover>

      <div className="tb-sep" />

      <Popover
        trigger={() => (
          <button className="tb-btn icon" title="Chart type">
            <TypeIcon size={18} />
          </button>
        )}
      >
        {(close) => (
          <div className="menu-list">
            <div className="menu-title">Chart type</div>
            {TYPES.map(([v, l]) => {
              const I = TYPE_ICON[v];
              return (
                <button
                  key={v}
                  className={`menu-item with-icon ${pane.type === v ? 'sel' : ''}`}
                  onClick={() => {
                    onType(v);
                    close();
                  }}
                >
                  <I size={16} />
                  {l}
                </button>
              );
            })}
          </div>
        )}
      </Popover>

      <Popover
        trigger={() => (
          <button className="tb-btn icon" title="Indicators">
            <TrendingUp size={18} />
          </button>
        )}
      >
        <IndicatorsMenu ind={pane.ind} onToggle={onToggleInd} />
      </Popover>

      <Popover
        trigger={() => (
          <button className="tb-btn icon" title="Layouts">
            <LayoutGrid size={18} />
          </button>
        )}
      >
        {(close) => (
          <LayoutMenu
            layout={layout}
            onPick={(id) => {
              onLayout(id);
              close();
            }}
            syncTf={syncTf}
            onSync={onSync}
          />
        )}
      </Popover>

      <div className="tb-sep" />
      <button className="tb-btn icon" title="Undo drawing" onClick={onUndo}>
        <Undo2 size={18} />
      </button>
      <button className="tb-btn icon" title="Redo drawing" onClick={onRedo}>
        <Redo2 size={18} />
      </button>

      <div className="spacer" />

      <button className={`tb-btn icon ${showRight ? 'on' : ''}`} title="Toggle side panel" onClick={onToggleRight}>
        <PanelRight size={18} />
      </button>
      <button className="tb-btn icon" title="Save chart as image" onClick={onShot}>
        <Camera size={18} />
      </button>
      <button className="tb-btn icon" title="Fullscreen" onClick={onFullscreen}>
        {isFull ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
      </button>

      <Popover
        align="right"
        trigger={() => (
          <button className="tb-btn save">
            <Save size={15} />
            <span className="lbl">Save</span>
            <ChevronDown size={14} className="chev" />
          </button>
        )}
      >
        {(close) => (
          <div className="menu-list">
            <button
              className="menu-item"
              onClick={() => {
                onSave();
                close();
              }}
            >
              Save current layout…
            </button>
            {saved.length > 0 && <div className="menu-title">Saved layouts</div>}
            {saved.map((s) => (
              <div key={s.id} className="menu-row">
                <button
                  className="menu-item grow"
                  onClick={() => {
                    onLoad(s);
                    close();
                  }}
                >
                  {s.name}
                </button>
                <button className="x" title="Delete" onClick={() => onDelete(s.id)}>
                  <X size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </Popover>
    </div>
  );
}

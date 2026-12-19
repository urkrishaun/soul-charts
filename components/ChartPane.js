'use client';
import { forwardRef, useState } from 'react';
import { ChevronDown, Maximize2, Minimize2 } from 'lucide-react';
import Popover from './Popover';
import SymbolPicker from './SymbolPicker';
import SymbolBadge from './SymbolBadge';
import Chart from './Chart';
import { TFS } from '../lib/constants';
import { describe } from '../lib/symbols';
import { PROVIDERS } from '../lib/providers';
import { fmt, fmtPct } from '../lib/format';

const ChartPane = forwardRef(function ChartPane(props, ref) {
  const {
    index, pane, active, onActivate, sources, onSymbol, onInterval,
    tool, setTool, magnet, locked, items, onAdd, theme, grid, tz, limit, onPrice, onStatus,
    onMaximize, isMax, pseudo,
  } = props;

  const meta = describe(pane.symbol);
  const prov = PROVIDERS[meta.prov];
  const [hover, setHover] = useState(null);
  const [bar, setBar] = useState(null);

  const c = hover || bar;
  const upBar = c ? c.close >= c.open : true;
  const col = upBar ? 'var(--up)' : 'var(--down)';
  const chg = c ? c.close - c.open : 0;
  const pct = c && c.open ? (chg / c.open) * 100 : 0;

  return (
    <div
      className={`pane ${active ? 'active' : ''} ${pseudo ? 'pseudo-pane' : ''}`}
      data-pane={index}
      style={{ gridArea: 'abcdef'[index] }}
      onPointerDownCapture={onActivate}
    >
      <div className="pane-top">
        <div className="pane-chips">
          <Popover
            trigger={() => (
              <button className="chip">
                <SymbolBadge symbol={pane.symbol} size={24} />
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
              <button className="chip">
                <b>{pane.range ? pane.range : pane.interval}</b>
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
        </div>

        <div className="ohlc">
          {c ? (
            <>
              <span><i>O</i> <em style={{ color: col }}>{fmt(c.open)}</em></span>
              <span><i>H</i> <em style={{ color: col }}>{fmt(c.high)}</em></span>
              <span><i>L</i> <em style={{ color: col }}>{fmt(c.low)}</em></span>
              <span><i>C</i> <em style={{ color: col }}>{fmt(c.close)}</em></span>
              <span style={{ color: col }}>{`${chg >= 0 ? '+' : ''}${fmt(chg)} (${fmtPct(pct)})`}</span>
            </>
          ) : (
            <span className="muted">Loading…</span>
          )}
        </div>

        <button
          className="icon-btn pane-max"
          title={isMax ? 'Exit full screen' : 'Full screen this chart'}
          onClick={onMaximize}
        >
          {isMax ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
        </button>
      </div>

      <div className="pane-body">
        <Chart
          ref={ref}
          symbol={pane.symbol}
          interval={pane.interval}
          limit={limit}
          fit={!!pane.range}
          chartType={pane.type}
          ind={pane.ind}
          tool={locked ? 'cursor' : tool}
          setTool={setTool}
          magnet={magnet}
          items={items}
          onAdd={onAdd}
          theme={theme}
          grid={grid}
          tz={tz}
          onPrice={onPrice}
          onStatus={onStatus}
          onBar={setBar}
          onHover={setHover}
        />
      </div>
    </div>
  );
});

export default ChartPane;

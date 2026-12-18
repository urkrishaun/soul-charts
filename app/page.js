'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import TopNav from '../components/TopNav';
import Toolbar from '../components/Toolbar';
import LeftRail from '../components/LeftRail';
import ChartPane from '../components/ChartPane';
import FullscreenBar from '../components/FullscreenBar';
import RightPanel from '../components/RightPanel';
import BottomBar from '../components/BottomBar';
import TradeDrawer from '../components/TradeDrawer';
import SettingsModal from '../components/SettingsModal';
import { useLocal } from '../lib/storage';
import {
  API, LAYOUTS, DEFAULT_WATCH, DEFAULT_PANES, DEFAULT_IND, RANGES, SCHEMES,
  START_BALANCE, makePane, areasOf,
} from '../lib/constants';

export default function Page() {
  // saved state
  const [layoutId, setLayoutId] = useLocal('cf:layout', '2v');
  const [panes, setPanes] = useLocal('cf:panes', DEFAULT_PANES);
  const [watch, setWatch] = useLocal('cf:watch', DEFAULT_WATCH);
  const [drawings, setDrawings] = useLocal('cf:drawings:v2', {});
  const [settings, setSettings] = useLocal('cf:settings', { scheme: 'mint', grid: true, syncTf: false, tz: 'local' });
  const [trades, setTrades] = useLocal('cf:trades', { open: [], closed: [] });
  const [notes, setNotes] = useLocal('cf:notes', '');
  const [saved, setSaved] = useLocal('cf:saved', []);

  // session state
  const [activeIdx, setActiveIdx] = useState(0);
  const [tool, setTool] = useState('cursor');
  const [magnet, setMagnet] = useState(false);
  const [locked, setLocked] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [showRight, setShowRight] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState('pos');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [fs, setFs] = useState(null); // real full screen: null | 'all' | pane index
  const [pseudo, setPseudo] = useState(null); // fallback full screen (e.g. iPhone Safari)
  const [qty, setQty] = useState('0.01');
  const [msg, setMsg] = useState('');
  const [ticks, setTicks] = useState({});
  const [prices, setPrices] = useState({});
  const [liveMap, setLiveMap] = useState({});

  const priceRef = useRef({});
  const redoRef = useRef([]);
  const paneRefs = useRef([]);
  const panesRef = useRef(null);

  const layout = LAYOUTS.find((l) => l.id === layoutId) || LAYOUTS[1];
  const ai = Math.min(activeIdx, layout.n - 1);
  const ap = panes[ai] || DEFAULT_PANES[0];
  const apInd = ap.ind || DEFAULT_IND;
  const scheme = SCHEMES[settings.scheme] || SCHEMES.mint;
  const live = Object.values(liveMap).some((v) => v === 'ok');
  const fsNow = pseudo !== null ? pseudo : fs;

  // phones: start with a single chart and the side panel closed
  useEffect(() => {
    if (window.innerWidth <= 820) {
      setShowRight(false);
      if (!localStorage.getItem('cf:layout')) setLayoutId('1');
    }
  }, []);

  // throttle live prices into state
  useEffect(() => {
    const id = setInterval(() => setPrices({ ...priceRef.current }), 500);
    return () => clearInterval(id);
  }, []);
  const onPrice = useCallback((sym, p) => {
    priceRef.current[sym] = p;
  }, []);

  // 24h tickers for the watchlist + visible charts
  const visibleSyms = panes.slice(0, layout.n).map((p) => p.symbol);
  const symKey = [...new Set([...watch, ...visibleSyms])].join(',');
  useEffect(() => {
    let dead = false;
    const syms = symKey.split(',').filter(Boolean);
    const go = async () => {
      let list = null;
      try {
        const r = await fetch(`${API}/ticker/24hr?symbols=${encodeURIComponent(JSON.stringify(syms))}`);
        const j = await r.json();
        if (Array.isArray(j)) list = j;
      } catch {}
      if (!list) {
        const all = await Promise.all(
          syms.map((s) =>
            fetch(`${API}/ticker/24hr?symbol=${s}`)
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null)
          )
        );
        list = all.filter(Boolean);
      }
      if (!dead) setTicks(Object.fromEntries(list.map((t) => [t.symbol, t])));
    };
    go();
    const id = setInterval(go, 10000);
    return () => {
      dead = true;
      clearInterval(id);
    };
  }, [symKey]);

  // full screen tracking + Esc
  useEffect(() => {
    const onFs = () => {
      const el = document.fullscreenElement || document.webkitFullscreenElement;
      if (!el) setFs(null);
      else if (el === panesRef.current) setFs('all');
      else if (el.dataset && el.dataset.pane != null) setFs(Number(el.dataset.pane));
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setTool('cursor');
        setPseudo(null);
      }
    };
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('webkitfullscreenchange', onFs);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (locked) setTool('cursor');
  }, [locked]);

  const enterFs = (target) => {
    const el = target === 'all' ? panesRef.current : document.querySelector(`[data-pane="${target}"]`);
    if (!el) return;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (req) {
      const res = req.call(el);
      if (res && res.catch) res.catch(() => setPseudo(target));
    } else {
      setPseudo(target);
    }
  };
  const exitFs = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.webkitFullscreenElement && document.webkitExitFullscreen) document.webkitExitFullscreen();
    setPseudo(null);
  };
  const toggleFs = (target) => {
    if (fsNow !== null) exitFs();
    else enterFs(target);
  };

  const validate = async (raw) => {
    const s = String(raw).trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!s) return null;
    for (const cand of [s, `${s}USDT`]) {
      try {
        const r = await fetch(`${API}/ticker/price?symbol=${cand}`);
        if (r.ok) return cand;
      } catch {}
    }
    return null;
  };

  // pane helpers
  const updatePane = (i, patch) => setPanes((ps) => ps.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const setSymbol = (sym) => updatePane(ai, { symbol: sym });
  const setIntervalFor = (idx, tf) =>
    setPanes((ps) => ps.map((p, i) => (settings.syncTf || i === idx ? { ...p, interval: tf, range: null } : p)));
  const changeRange = (r) => updatePane(ai, { range: r, interval: RANGES[r].tf });
  const changeType = (t) => updatePane(ai, { type: t });
  const toggleInd = (k) => updatePane(ai, { ind: { ...apInd, [k]: !apInd[k] } });

  // drawings
  const addDrawing = (sym, item) => {
    redoRef.current = [];
    setDrawings((d) => ({ ...d, [sym]: [...(d[sym] || []), item] }));
  };
  const undo = () => {
    const list = drawings[ap.symbol] || [];
    if (!list.length) return;
    redoRef.current.push({ sym: ap.symbol, item: list[list.length - 1] });
    setDrawings((d) => ({ ...d, [ap.symbol]: (d[ap.symbol] || []).slice(0, -1) }));
  };
  const redo = () => {
    const r = redoRef.current.pop();
    if (!r) return;
    setDrawings((d) => ({ ...d, [r.sym]: [...(d[r.sym] || []), r.item] }));
  };
  const clearDrawings = () => setDrawings((d) => ({ ...d, [ap.symbol]: [] }));

  const shot = () => {
    const ref = paneRefs.current[ai];
    const c = ref && ref.screenshot();
    if (!c) return;
    c.toBlob((b) => {
      if (!b) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = `${ap.symbol}-${ap.interval}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
  };

  // layouts + templates
  const saveLayout = () => {
    const name = window.prompt('Name this layout');
    if (!name || !name.trim()) return;
    setSaved((s) => [...s, { id: Date.now(), name: name.trim(), layoutId, panes }]);
  };
  const loadLayout = (s) => {
    setLayoutId(s.layoutId);
    setPanes(s.panes);
    setActiveIdx(0);
  };
  const applyTemplate = (t) => {
    setLayoutId(t.layout);
    setPanes((ps) => DEFAULT_PANES.map((d, i) => (t.panes[i] ? makePane(t.panes[i][0], t.panes[i][1]) : ps[i] || d)));
    setActiveIdx(0);
  };
  const resetAll = () => {
    if (!window.confirm('Reset watchlist, layouts, drawings, notes and paper trades?')) return;
    Object.keys(localStorage)
      .filter((k) => k.startsWith('cf:'))
      .forEach((k) => localStorage.removeItem(k));
    window.location.reload();
  };

  // paper trading
  const priceOf = (sym) => {
    const p = prices[sym] ?? Number(ticks[sym]?.lastPrice);
    return isFinite(p) ? p : NaN;
  };
  const unreal = trades.open.reduce((a, p) => {
    const px = priceOf(p.symbol);
    return a + (isFinite(px) ? (px - p.entry) * p.qty * (p.side === 'buy' ? 1 : -1) : 0);
  }, 0);
  const realized = trades.closed.reduce((a, c) => a + c.pnl, 0);
  const balance = START_BALANCE + realized;
  const equity = balance + unreal;
  const pnl = equity - START_BALANCE;

  const flash = (m) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 2500);
  };
  const placeOrder = (side) => {
    const q = parseFloat(qty);
    const px = priceOf(ap.symbol);
    if (!(q > 0) || !isFinite(px)) return flash('Enter a valid size');
    if (q * px > equity) return flash('Order is larger than your equity');
    setTrades((t) => ({ ...t, open: [...t.open, { id: Date.now(), symbol: ap.symbol, side, qty: q, entry: px }] }));
  };
  const closePos = (pos) => {
    const px = priceOf(pos.symbol);
    const exit = isFinite(px) ? px : pos.entry;
    const pl = (exit - pos.entry) * pos.qty * (pos.side === 'buy' ? 1 : -1);
    setTrades((t) => ({
      open: t.open.filter((o) => o.id !== pos.id),
      closed: [{ ...pos, exit, pnl: pl }, ...t.closed].slice(0, 100),
    }));
  };

  return (
    <div className="shell" style={{ '--up': scheme.up, '--down': scheme.down }}>
      <TopNav
        ind={apInd}
        onToggleInd={toggleInd}
        onTemplate={applyTemplate}
        onSettings={() => setSettingsOpen(true)}
        tz={settings.tz}
        setTz={(tz) => setSettings({ ...settings, tz })}
        live={live}
      />

      <div className={`workspace ${showRight ? '' : 'no-right'}`}>
        <LeftRail
          tool={tool}
          setTool={setTool}
          magnet={magnet}
          setMagnet={setMagnet}
          locked={locked}
          setLocked={setLocked}
          hidden={hidden}
          setHidden={setHidden}
          onClear={clearDrawings}
          onUndo={undo}
          onRedo={redo}
        />

        <div className="main">
          <Toolbar
            pane={ap}
            watch={watch}
            validate={validate}
            onSymbol={setSymbol}
            onInterval={(tf) => setIntervalFor(ai, tf)}
            onType={changeType}
            onToggleInd={toggleInd}
            layout={layoutId}
            onLayout={setLayoutId}
            syncTf={settings.syncTf}
            onSync={() => setSettings({ ...settings, syncTf: !settings.syncTf })}
            onUndo={undo}
            onRedo={redo}
            showRight={showRight}
            onToggleRight={() => setShowRight((s) => !s)}
            onShot={shot}
            onFullscreen={() => toggleFs('all')}
            isFull={fsNow === 'all'}
            saved={saved}
            onSave={saveLayout}
            onLoad={loadLayout}
            onDelete={(id) => setSaved((s) => s.filter((x) => x.id !== id))}
          />

          <div
            ref={panesRef}
            className={`panes ${layout.n === 1 ? 'solo' : ''} ${pseudo === 'all' ? 'pseudo' : ''}`}
            style={{ gridTemplateColumns: layout.cols, gridTemplateRows: layout.rows, gridTemplateAreas: areasOf(layout) }}
          >
            {panes.slice(0, layout.n).map((p, i) => (
              <ChartPane
                key={i}
                ref={(el) => {
                  paneRefs.current[i] = el;
                }}
                index={i}
                pane={p}
                active={i === ai}
                onActivate={() => setActiveIdx(i)}
                watch={watch}
                validate={validate}
                onSymbol={(sym) => updatePane(i, { symbol: sym })}
                onInterval={(tf) => setIntervalFor(i, tf)}
                tool={tool}
                setTool={setTool}
                magnet={magnet}
                locked={locked}
                items={hidden ? [] : drawings[p.symbol] || []}
                onAdd={(item) => addDrawing(p.symbol, item)}
                theme={scheme}
                grid={settings.grid}
                tz={settings.tz}
                limit={p.range ? RANGES[p.range].limit : 500}
                onPrice={(price) => onPrice(p.symbol, price)}
                onStatus={(s) => setLiveMap((m) => (m[i] === s ? m : { ...m, [i]: s }))}
                onMaximize={() => toggleFs(i)}
                isMax={fsNow === i}
                pseudo={pseudo === i}
              />
            ))}
            <FullscreenBar tool={tool} setTool={setTool} onClear={clearDrawings} onExit={exitFs} />
          </div>
        </div>

        <RightPanel
          open={showRight}
          onClose={() => setShowRight(false)}
          watch={watch}
          setWatch={setWatch}
          ticks={ticks}
          prices={prices}
          symbol={ap.symbol}
          onPick={setSymbol}
          validate={validate}
          theme={scheme}
        />
      </div>

      <div className={`drawer-wrap ${drawerOpen ? 'open' : ''}`}>
        <div className="drawer-clip">
          <TradeDrawer
            symbol={ap.symbol}
            price={priceOf(ap.symbol)}
            qty={qty}
            setQty={setQty}
            onTrade={placeOrder}
            trades={trades}
            priceOf={priceOf}
            onClosePos={closePos}
            notes={notes}
            setNotes={setNotes}
            tab={drawerTab}
            setTab={setDrawerTab}
            msg={msg}
          />
        </div>
      </div>

      <BottomBar
        live={live}
        range={ap.range}
        onRange={changeRange}
        balance={balance}
        equity={equity}
        pnl={pnl}
        pnlPct={(pnl / START_BALANCE) * 100}
        drawerOpen={drawerOpen}
        onToggleDrawer={() => setDrawerOpen((o) => !o)}
      />

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          setSettings={setSettings}
          onClose={() => setSettingsOpen(false)}
          onReset={resetAll}
        />
      )}
    </div>
  );
}

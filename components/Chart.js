'use client';
import { useEffect, useRef, useState } from 'react';
import { createChart, CrosshairMode } from 'lightweight-charts';
import { sma, ema, bollinger, rsi } from '../lib/indicators';

const API = 'https://data-api.binance.vision/api/v3';
const WS = 'wss://data-stream.binance.vision/ws';
const UP = '#2ecc9a';
const DOWN = '#f0586b';
const FIB = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];

const base = {
  layout: { background: { color: '#0f1419' }, textColor: '#9aa4b2' },
  grid: { vertLines: { color: '#182029' }, horzLines: { color: '#182029' } },
  crosshair: { mode: CrosshairMode.Normal },
  rightPriceScale: { borderColor: '#2a3340' },
  timeScale: { borderColor: '#2a3340', timeVisible: true, secondsVisible: false },
  autoSize: true,
};

const lineOpts = (color) => ({
  color,
  lineWidth: 1,
  priceLineVisible: false,
  lastValueVisible: false,
  crosshairMarkerVisible: false,
});

const fmt = (n) => {
  n = Number(n);
  if (!isFinite(n)) return '—';
  return n >= 100 ? n.toFixed(2) : n >= 1 ? n.toFixed(4) : n.toFixed(6);
};

const shape = (d, type) =>
  type === 'line' || type === 'area' ? d.map((x) => ({ time: x.time, value: x.close })) : d;

function makeMain(R, type) {
  const r = R.current;
  if (!r.chart) return;
  if (r.main) r.chart.removeSeries(r.main);
  let s;
  if (type === 'candles') {
    s = r.chart.addCandlestickSeries({
      upColor: UP,
      downColor: DOWN,
      borderVisible: false,
      wickUpColor: UP,
      wickDownColor: DOWN,
    });
  } else if (type === 'bars') {
    s = r.chart.addBarSeries({ upColor: UP, downColor: DOWN });
  } else if (type === 'line') {
    s = r.chart.addLineSeries({ color: '#5b9cff', lineWidth: 2 });
  } else {
    s = r.chart.addAreaSeries({
      lineColor: '#5b9cff',
      topColor: 'rgba(91,156,255,0.35)',
      bottomColor: 'rgba(91,156,255,0)',
    });
  }
  s.setData(shape(r.data, type));
  r.main = s;
}

function applyInd(R, ind) {
  const r = R.current;
  if (!r.chart || !r.data || !r.data.length) return;
  const d = r.data;
  (r.ov || []).forEach((s) => r.chart.removeSeries(s));
  r.ov = [];
  const add = (color, data) => {
    const s = r.chart.addLineSeries(lineOpts(color));
    s.setData(data);
    r.ov.push(s);
  };
  if (ind.sma) add('#f5c542', sma(d, 20));
  if (ind.ema) add('#b27cff', ema(d, 50));
  if (ind.bb) {
    const b = bollinger(d);
    add('#5b9cff', b.upper);
    add('#5b9cff88', b.mid);
    add('#5b9cff', b.lower);
  }
  r.vol.setData(
    ind.vol
      ? d.map((x) => ({
          time: x.time,
          value: x.volume,
          color: x.close >= x.open ? 'rgba(46,204,154,0.35)' : 'rgba(240,88,107,0.35)',
        }))
      : []
  );
  r.rs.setData(ind.rsi ? rsi(d) : []);
}

function draw(R, cv, items) {
  const r = R.current;
  if (!cv || !r.chart || !r.main) return;
  const w = cv.clientWidth;
  const h = cv.clientHeight;
  const dpr = window.devicePixelRatio || 1;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  const ts = r.chart.timeScale();
  const right = w - r.chart.priceScale('right').width();
  g.save();
  g.beginPath();
  g.rect(0, 0, right, h);
  g.clip();
  const P = (a) => ({ x: ts.logicalToCoordinate(a.l), y: r.main.priceToCoordinate(a.p) });
  const all = [...items];
  if (r.draft) all.push(r.draft);
  g.lineWidth = 1.5;
  g.font = '11px system-ui, sans-serif';
  for (const it of all) {
    const A = P(it.a);
    if (A.y == null) continue;
    g.strokeStyle = '#f5c542';
    g.fillStyle = '#f5c542';
    if (it.type === 'hline') {
      g.beginPath();
      g.moveTo(0, A.y);
      g.lineTo(right, A.y);
      g.stroke();
      g.fillText(fmt(it.a.p), 6, A.y - 4);
      continue;
    }
    const B = P(it.b);
    if (A.x == null || B.x == null || B.y == null) continue;
    if (it.type === 'trend') {
      g.beginPath();
      g.moveTo(A.x, A.y);
      g.lineTo(B.x, B.y);
      g.stroke();
    } else if (it.type === 'rect') {
      g.strokeStyle = '#5b9cff';
      g.fillStyle = 'rgba(91,156,255,0.14)';
      g.fillRect(A.x, A.y, B.x - A.x, B.y - A.y);
      g.strokeRect(A.x, A.y, B.x - A.x, B.y - A.y);
    } else if (it.type === 'fib') {
      const x1 = Math.min(A.x, B.x);
      for (const lv of FIB) {
        const price = it.a.p + (it.b.p - it.a.p) * lv;
        const y = r.main.priceToCoordinate(price);
        if (y == null) continue;
        g.strokeStyle = lv === 0 || lv === 1 ? '#9aa4b2' : '#b27cff';
        g.beginPath();
        g.moveTo(x1, y);
        g.lineTo(right, y);
        g.stroke();
        g.fillStyle = '#b27cff';
        g.fillText(`${lv} (${fmt(price)})`, x1 + 4, y - 3);
      }
    }
  }
  g.restore();
}

export default function Chart({ symbol, interval, chartType, ind, tool, setTool, items, onAdd, onPrice }) {
  const wrap = useRef(null);
  const rsiWrap = useRef(null);
  const canvas = useRef(null);
  const R = useRef({});
  const typeRef = useRef(chartType);
  const indRef = useRef(ind);
  const itemsRef = useRef(items);
  const [legend, setLegend] = useState(null);
  const [status, setStatus] = useState('loading');

  typeRef.current = chartType;
  indRef.current = ind;
  itemsRef.current = items;

  // create charts once
  useEffect(() => {
    const chart = createChart(wrap.current, base);
    chart.priceScale('right').applyOptions({ scaleMargins: { top: 0.08, bottom: 0.22 } });
    const vol = chart.addHistogramSeries({
      priceFormat: { type: 'volume' },
      priceScaleId: 'vol',
      lastValueVisible: false,
      priceLineVisible: false,
    });
    chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });

    const rc = createChart(rsiWrap.current, base);
    const rs = rc.addLineSeries({ color: '#ff9f43', lineWidth: 1, priceLineVisible: false });
    [70, 30].forEach((price) =>
      rs.createPriceLine({ price, color: '#556070', lineWidth: 1, lineStyle: 2, axisLabelVisible: false })
    );

    let lock = false;
    const sync = (to) => (range) => {
      if (lock || !range) return;
      lock = true;
      to.timeScale().setVisibleLogicalRange(range);
      lock = false;
    };
    chart.timeScale().subscribeVisibleLogicalRangeChange(sync(rc));
    rc.timeScale().subscribeVisibleLogicalRangeChange(sync(chart));

    chart.subscribeCrosshairMove((p) => {
      const m = R.current.main;
      const d = p.seriesData && m ? p.seriesData.get(m) : null;
      setLegend(d || null);
    });

    R.current = { chart, vol, rc, rs, data: [], ov: [], main: null, draft: null };

    let raf;
    const loop = () => {
      draw(R, canvas.current, itemsRef.current);
      raf = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      chart.remove();
      rc.remove();
      R.current = {};
    };
  }, []);

  // load data + live stream
  useEffect(() => {
    let dead = false;
    let ws;
    setStatus('loading');
    fetch(`${API}/klines?symbol=${symbol}&interval=${interval}&limit=500`)
      .then((r) => r.json())
      .then((k) => {
        if (dead) return;
        if (!Array.isArray(k)) throw new Error('bad response');
        const r = R.current;
        r.data = k.map((x) => ({
          time: x[0] / 1000,
          open: +x[1],
          high: +x[2],
          low: +x[3],
          close: +x[4],
          volume: +x[5],
        }));
        makeMain(R, typeRef.current);
        applyInd(R, indRef.current);
        const n = r.data.length;
        r.chart.timeScale().setVisibleLogicalRange({ from: n - 120, to: n + 8 });
        onPrice(r.data[n - 1].close);
        setStatus('ok');

        ws = new WebSocket(`${WS}/${symbol.toLowerCase()}@kline_${interval}`);
        ws.onmessage = (e) => {
          const k2 = JSON.parse(e.data).k;
          if (!k2 || !R.current.main) return;
          const c = {
            time: k2.t / 1000,
            open: +k2.o,
            high: +k2.h,
            low: +k2.l,
            close: +k2.c,
            volume: +k2.v,
          };
          const rr = R.current;
          const last = rr.data[rr.data.length - 1];
          if (last && last.time === c.time) rr.data[rr.data.length - 1] = c;
          else rr.data.push(c);
          rr.main.update(shape([c], typeRef.current)[0]);
          if (indRef.current.vol) {
            rr.vol.update({
              time: c.time,
              value: c.volume,
              color: c.close >= c.open ? 'rgba(46,204,154,0.35)' : 'rgba(240,88,107,0.35)',
            });
          }
          if (k2.x) applyInd(R, indRef.current);
          onPrice(c.close);
        };
      })
      .catch(() => {
        if (!dead) setStatus('error');
      });
    return () => {
      dead = true;
      if (ws) ws.close();
    };
  }, [symbol, interval]);

  // chart type change
  useEffect(() => {
    const r = R.current;
    if (r.chart && r.data && r.data.length) {
      makeMain(R, chartType);
      applyInd(R, indRef.current);
    }
  }, [chartType]);

  // indicators change
  useEffect(() => {
    const r = R.current;
    if (r.chart && r.data && r.data.length) {
      applyInd(R, ind);
      setTimeout(() => {
        const rr = R.current;
        if (!rr.chart) return;
        const lr = rr.chart.timeScale().getVisibleLogicalRange();
        if (lr) rr.rc.timeScale().setVisibleLogicalRange(lr);
      }, 60);
    }
  }, [ind]);

  const pt = (e) => {
    const r = R.current;
    const b = canvas.current.getBoundingClientRect();
    const l = r.chart.timeScale().coordinateToLogical(e.clientX - b.left);
    const p = r.main.coordinateToPrice(e.clientY - b.top);
    return l == null || p == null ? null : { l, p };
  };

  const onDown = (e) => {
    if (tool === 'cursor' || !R.current.main) return;
    const p = pt(e);
    if (!p) return;
    if (tool === 'hline') {
      onAdd({ type: 'hline', a: p });
      setTool('cursor');
      return;
    }
    R.current.draft = { type: tool, a: p, b: p };
    canvas.current.setPointerCapture(e.pointerId);
  };

  const onMove = (e) => {
    const d = R.current.draft;
    if (!d) return;
    const p = pt(e);
    if (p) d.b = p;
  };

  const onUp = () => {
    const d = R.current.draft;
    if (!d) return;
    R.current.draft = null;
    if (Math.abs(d.a.l - d.b.l) > 0.3 || Math.abs(d.a.p - d.b.p) > 0) onAdd(d);
    setTool('cursor');
  };

  return (
    <div className="chartcol">
      <div className="mainwrap">
        <div ref={wrap} className="abs" />
        <canvas
          ref={canvas}
          className="abs"
          style={{ pointerEvents: tool === 'cursor' ? 'none' : 'auto', cursor: 'crosshair' }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
        />
        <div className="legend">
          <b>{symbol}</b> · {interval}
          {legend &&
            (legend.open != null ? (
              <>
                {' '}O {fmt(legend.open)} H {fmt(legend.high)} L {fmt(legend.low)} C {fmt(legend.close)}
              </>
            ) : (
              <> {fmt(legend.value)}</>
            ))}
        </div>
        {status !== 'ok' && (
          <div className="status">{status === 'loading' ? 'Loading…' : 'Could not load data'}</div>
        )}
      </div>
      <div ref={rsiWrap} className="rsi" style={{ display: ind.rsi ? 'block' : 'none' }} />
    </div>
  );
}

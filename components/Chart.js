'use client';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { createChart, CrosshairMode } from 'lightweight-charts';
import { sma, ema, bollinger, rsi } from '../lib/indicators';
import { providerOf } from '../lib/symbols';
import { fmt, precisionFor } from '../lib/format';

const FIB = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
const AMBER = '#ffd166';
const CYAN = '#22d3ee';
const VIOLET = '#a78bfa';

const hexA = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

const base = {
  layout: { background: { color: '#0c1122' }, textColor: '#8a93b5' },
  grid: { vertLines: { color: '#141b33' }, horzLines: { color: '#141b33' } },
  crosshair: {
    mode: CrosshairMode.Normal,
    vertLine: { color: '#5b6590', labelBackgroundColor: '#2a3363' },
    horzLine: { color: '#5b6590', labelBackgroundColor: '#2a3363' },
  },
  rightPriceScale: { borderColor: '#1a2242' },
  timeScale: { borderColor: '#1a2242', timeVisible: true, secondsVisible: false, rightOffset: 6 },
  handleScroll: { vertTouchDrag: false },
  autoSize: true,
};

const lineOpts = (color) => ({
  color,
  lineWidth: 1,
  priceLineVisible: false,
  lastValueVisible: false,
  crosshairMarkerVisible: false,
});

const shape = (d, type) =>
  type === 'line' || type === 'area' ? d.map((x) => ({ time: x.time, value: x.close })) : d;

// Drawings are stored as { t: time, p: price } so they stay put when data reloads or timeframe changes
const stepOf = (d) => (d.length > 1 ? d[d.length - 1].time - d[d.length - 2].time : 60);

function t2l(d, t) {
  const n = d.length;
  if (!n) return null;
  const st = stepOf(d);
  if (t <= d[0].time) return (t - d[0].time) / st;
  if (t >= d[n - 1].time) return n - 1 + (t - d[n - 1].time) / st;
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (d[m].time <= t) lo = m;
    else hi = m;
  }
  return lo + (t - d[lo].time) / (d[hi].time - d[lo].time);
}

function l2t(d, l) {
  const n = d.length;
  if (!n) return null;
  const st = stepOf(d);
  if (l <= 0) return d[0].time + l * st;
  if (l >= n - 1) return d[n - 1].time + (l - (n - 1)) * st;
  const i = Math.floor(l);
  return d[i].time + (l - i) * (d[i + 1].time - d[i].time);
}

function tzFormat(tz) {
  const zone = tz === 'local' ? undefined : tz;
  const mk = (o) => new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', ...o });
  const hm = mk({ hour: '2-digit', minute: '2-digit' });
  const hms = mk({ hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const day = mk({ day: 'numeric' });
  const mon = mk({ month: 'short' });
  const yr = mk({ year: 'numeric' });
  const full = mk({ day: '2-digit', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' });
  return {
    tick: (time, type) => {
      const d = new Date(time * 1000);
      if (type === 0) return yr.format(d);
      if (type === 1) return mon.format(d);
      if (type === 2) return day.format(d);
      if (type === 3) return hm.format(d);
      return hms.format(d);
    },
    full: (time) => full.format(new Date(time * 1000)),
  };
}

function makeMain(R, type) {
  const r = R.current;
  if (!r.chart) return;
  const { up, down } = r.theme;
  if (r.main) r.chart.removeSeries(r.main);
  const prec = r.prec || 2;
  const pf = { type: 'price', precision: prec, minMove: 1 / 10 ** prec };
  let s;
  if (type === 'candles') {
    s = r.chart.addCandlestickSeries({
      upColor: up,
      downColor: down,
      borderVisible: false,
      wickUpColor: up,
      wickDownColor: down,
      priceFormat: pf,
    });
  } else if (type === 'bars') {
    s = r.chart.addBarSeries({ upColor: up, downColor: down, priceFormat: pf });
  } else if (type === 'line') {
    s = r.chart.addLineSeries({ color: CYAN, lineWidth: 2, priceFormat: pf });
  } else {
    s = r.chart.addAreaSeries({
      lineColor: CYAN,
      topColor: 'rgba(34,211,238,0.30)',
      bottomColor: 'rgba(34,211,238,0)',
      priceFormat: pf,
    });
  }
  s.setData(shape(r.data, type));
  r.main = s;
}

function applyInd(R, ind) {
  const r = R.current;
  if (!r.chart || !r.data || !r.data.length) return;
  const d = r.data;
  const { up, down } = r.theme;
  (r.ov || []).forEach((s) => r.chart.removeSeries(s));
  r.ov = [];
  const add = (color, data) => {
    const s = r.chart.addLineSeries(lineOpts(color));
    s.setData(data);
    r.ov.push(s);
  };
  if (ind.sma) add(AMBER, sma(d, 20));
  if (ind.ema) add(VIOLET, ema(d, 50));
  if (ind.bb) {
    const b = bollinger(d);
    add(CYAN, b.upper);
    add('rgba(34,211,238,0.5)', b.mid);
    add(CYAN, b.lower);
  }
  r.vol.setData(
    ind.vol
      ? d.map((x) => ({
          time: x.time,
          value: x.volume,
          color: hexA(x.close >= x.open ? up : down, 0.35),
        }))
      : []
  );
  r.rs.setData(ind.rsi ? rsi(d) : []);
}

function draw(R, cv, items) {
  const r = R.current;
  if (!cv || !r.chart || !r.main || !r.data.length) return;
  const d = r.data;
  const th = r.theme;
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

  const P = (a) => {
    const l = t2l(d, a.t);
    return { x: l == null ? null : ts.logicalToCoordinate(l), y: r.main.priceToCoordinate(a.p) };
  };

  const all = [...items];
  if (r.draft && r.draft.type !== 'measure') all.push(r.draft);
  g.lineWidth = 1.6;
  g.font = '11px system-ui, sans-serif';

  for (const it of all) {
    const A = P(it.a);
    if (A.y == null) continue;
    g.strokeStyle = AMBER;
    g.fillStyle = AMBER;
    if (it.type === 'hline') {
      g.beginPath();
      g.moveTo(0, A.y);
      g.lineTo(right, A.y);
      g.stroke();
      g.fillText(fmt(it.a.p), 8, A.y - 5);
      continue;
    }
    if (it.type === 'text') {
      if (A.x == null) continue;
      g.font = '600 13px system-ui, sans-serif';
      g.fillText(it.text, A.x, A.y);
      g.font = '11px system-ui, sans-serif';
      continue;
    }
    const B = P(it.b);
    if (A.x == null || B.x == null || B.y == null) continue;
    if (it.type === 'trend' || it.type === 'arrow') {
      g.beginPath();
      g.moveTo(A.x, A.y);
      g.lineTo(B.x, B.y);
      g.stroke();
      if (it.type === 'arrow') {
        const ang = Math.atan2(B.y - A.y, B.x - A.x);
        const hl = 11;
        g.beginPath();
        g.moveTo(B.x, B.y);
        g.lineTo(B.x - hl * Math.cos(ang - 0.4), B.y - hl * Math.sin(ang - 0.4));
        g.lineTo(B.x - hl * Math.cos(ang + 0.4), B.y - hl * Math.sin(ang + 0.4));
        g.closePath();
        g.fill();
      }
    } else if (it.type === 'rect') {
      g.strokeStyle = CYAN;
      g.fillStyle = 'rgba(34,211,238,0.12)';
      g.fillRect(A.x, A.y, B.x - A.x, B.y - A.y);
      g.strokeRect(A.x, A.y, B.x - A.x, B.y - A.y);
    } else if (it.type === 'fib') {
      const x1 = Math.min(A.x, B.x);
      for (const lv of FIB) {
        const price = it.a.p + (it.b.p - it.a.p) * lv;
        const y = r.main.priceToCoordinate(price);
        if (y == null) continue;
        g.strokeStyle = lv === 0 || lv === 1 ? '#9aa4c7' : VIOLET;
        g.beginPath();
        g.moveTo(x1, y);
        g.lineTo(right, y);
        g.stroke();
        g.fillStyle = VIOLET;
        g.fillText(`${lv} (${fmt(price)})`, x1 + 5, y - 4);
      }
    }
  }

  // measure tool (temporary, not saved)
  const m = r.draft && r.draft.type === 'measure' ? r.draft : r.measure;
  if (m) {
    const A = P(m.a);
    const B = P(m.b);
    if (A.x != null && B.x != null && A.y != null && B.y != null) {
      const upm = m.b.p >= m.a.p;
      const col = upm ? th.up : th.down;
      g.fillStyle = hexA(col, 0.14);
      g.strokeStyle = col;
      g.setLineDash([5, 4]);
      g.fillRect(A.x, A.y, B.x - A.x, B.y - A.y);
      g.strokeRect(A.x, A.y, B.x - A.x, B.y - A.y);
      g.setLineDash([]);
      const diff = m.b.p - m.a.p;
      const pct = m.a.p ? (diff / m.a.p) * 100 : 0;
      const bars = Math.round(Math.abs((t2l(d, m.b.t) || 0) - (t2l(d, m.a.t) || 0)));
      const label = `${diff >= 0 ? '+' : ''}${fmt(diff)} (${pct.toFixed(2)}%) · ${bars} bars`;
      const tw = g.measureText(label).width + 16;
      const cx = (A.x + B.x) / 2;
      const by = upm ? Math.min(A.y, B.y) - 26 : Math.max(A.y, B.y) + 6;
      g.fillStyle = col;
      g.fillRect(cx - tw / 2, by, tw, 20);
      g.fillStyle = '#06101a';
      g.fillText(label, cx - tw / 2 + 8, by + 14);
    }
  }
  g.restore();
}

const Chart = forwardRef(function Chart(props, ref) {
  const { symbol, interval, limit = 500, fit, chartType, ind, tool, setTool, magnet, items, onAdd, theme, grid, tz } = props;
  const wrap = useRef(null);
  const rsiWrap = useRef(null);
  const canvas = useRef(null);
  const R = useRef({});
  const cb = useRef({});
  const typeRef = useRef(chartType);
  const indRef = useRef(ind);
  const itemsRef = useRef(items);
  const themeRef = useRef(theme);
  const magnetRef = useRef(magnet);
  const [status, setStatus] = useState('loading');
  const [errMsg, setErrMsg] = useState('');

  typeRef.current = chartType;
  indRef.current = ind;
  itemsRef.current = items;
  themeRef.current = theme;
  magnetRef.current = magnet;
  cb.current = { onPrice: props.onPrice, onStatus: props.onStatus, onBar: props.onBar, onHover: props.onHover };

  const report = (s) => {
    setStatus(s);
    if (cb.current.onStatus) cb.current.onStatus(s);
  };

  useImperativeHandle(ref, () => ({
    screenshot: () => {
      const r = R.current;
      if (!r.chart) return null;
      const shot = r.chart.takeScreenshot();
      const out = document.createElement('canvas');
      out.width = shot.width;
      out.height = shot.height;
      const g = out.getContext('2d');
      g.drawImage(shot, 0, 0);
      g.drawImage(canvas.current, 0, 0, out.width, out.height);
      return out;
    },
  }));

  // create the main chart and the RSI chart once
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
      rs.createPriceLine({ price, color: '#4a5478', lineWidth: 1, lineStyle: 2, axisLabelVisible: false })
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
      if (!cb.current.onHover) return;
      if (!p.time) {
        cb.current.onHover(null);
        return;
      }
      const d = R.current.data || [];
      let lo = 0;
      let hi = d.length - 1;
      let found = null;
      while (lo <= hi) {
        const m = (lo + hi) >> 1;
        if (d[m].time === p.time) {
          found = d[m];
          break;
        }
        if (d[m].time < p.time) lo = m + 1;
        else hi = m - 1;
      }
      cb.current.onHover(found);
    });

    R.current = { chart, vol, rc, rs, data: [], ov: [], main: null, draft: null, measure: null, theme: themeRef.current };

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

  // load history + live stream from whichever provider owns this symbol
  useEffect(() => {
    let dead = false;
    let stop = null;
    const { p, native } = providerOf(symbol);
    report('loading');
    setErrMsg('');
    if (!p) {
      setErrMsg('Unknown data source');
      report('error');
      return undefined;
    }
    p.candles(native, interval, limit)
      .then((data) => {
        if (dead) return;
        if (!data.length) throw new Error('No data for this symbol and timeframe');
        const r = R.current;
        r.theme = themeRef.current;
        r.data = data;
        r.prec = precisionFor(data[data.length - 1].close);
        makeMain(R, typeRef.current);
        applyInd(R, indRef.current);
        const n = r.data.length;
        if (fit) r.chart.timeScale().fitContent();
        else r.chart.timeScale().setVisibleLogicalRange({ from: n - 120, to: n + 8 });
        const lastBar = r.data[n - 1];
        if (cb.current.onPrice) cb.current.onPrice(lastBar.close);
        if (cb.current.onBar) cb.current.onBar(lastBar);
        report('ok');

        stop = p.stream(
          native,
          interval,
          (c, closed) => {
            const rr = R.current;
            if (dead || !rr.main) return;
            const last = rr.data[rr.data.length - 1];
            if (last && c.time < last.time) return;
            if (last && last.time === c.time) rr.data[rr.data.length - 1] = c;
            else rr.data.push(c);
            rr.main.update(shape([c], typeRef.current)[0]);
            if (indRef.current.vol) {
              rr.vol.update({
                time: c.time,
                value: c.volume,
                color: hexA(c.close >= c.open ? rr.theme.up : rr.theme.down, 0.35),
              });
            }
            if (closed) applyInd(R, indRef.current);
            if (cb.current.onPrice) cb.current.onPrice(c.close);
            if (cb.current.onBar) cb.current.onBar(c);
          },
          { seed: lastBar }
        );
      })
      .catch((e) => {
        if (dead) return;
        setErrMsg(e && e.message ? e.message : 'Could not load data');
        report('error');
      });
    return () => {
      dead = true;
      if (stop) stop();
    };
  }, [symbol, interval, limit]);

  // chart type
  useEffect(() => {
    const r = R.current;
    if (r.chart && r.data && r.data.length) {
      makeMain(R, chartType);
      applyInd(R, indRef.current);
    }
  }, [chartType]);

  // indicators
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

  // colour scheme
  useEffect(() => {
    const r = R.current;
    if (!r.chart) return;
    r.theme = theme;
    if (r.data && r.data.length) {
      makeMain(R, typeRef.current);
      applyInd(R, indRef.current);
    }
  }, [theme.up, theme.down]);

  // grid lines
  useEffect(() => {
    const r = R.current;
    if (!r.chart) return;
    const o = { grid: { vertLines: { visible: grid }, horzLines: { visible: grid } } };
    r.chart.applyOptions(o);
    r.rc.applyOptions(o);
  }, [grid]);

  // time zone
  useEffect(() => {
    const r = R.current;
    if (!r.chart) return;
    const f = tzFormat(tz);
    const o = { localization: { timeFormatter: f.full }, timeScale: { tickMarkFormatter: f.tick } };
    r.chart.applyOptions(o);
    r.rc.applyOptions(o);
  }, [tz]);

  useEffect(() => {
    if (tool !== 'measure' && R.current) R.current.measure = null;
  }, [tool]);

  const pt = (e) => {
    const r = R.current;
    if (!r.chart || !r.main || !r.data.length) return null;
    const b = canvas.current.getBoundingClientRect();
    const l = r.chart.timeScale().coordinateToLogical(e.clientX - b.left);
    let p = r.main.coordinateToPrice(e.clientY - b.top);
    if (l == null || p == null) return null;
    let t = l2t(r.data, l);
    if (magnetRef.current) {
      const i = Math.max(0, Math.min(r.data.length - 1, Math.round(l)));
      const c = r.data[i];
      t = c.time;
      const target = p;
      p = [c.open, c.high, c.low, c.close].reduce((a, v) => (Math.abs(v - target) < Math.abs(a - target) ? v : a));
    }
    return { t, p };
  };

  const onDown = (e) => {
    if (tool === 'cursor' || !R.current.main) return;
    const p = pt(e);
    if (!p) return;
    R.current.measure = null;
    if (tool === 'hline') {
      onAdd({ type: 'hline', a: p });
      setTool('cursor');
      return;
    }
    if (tool === 'text') {
      const text = window.prompt('Text label');
      if (text && text.trim()) onAdd({ type: 'text', a: p, text: text.trim() });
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
    const moved = d.a.t !== d.b.t || d.a.p !== d.b.p;
    if (!moved) return;
    if (d.type === 'measure') {
      R.current.measure = d;
      return;
    }
    onAdd(d);
    setTool('cursor');
  };

  return (
    <div className="chartcol">
      <div className="mainwrap">
        <div ref={wrap} className="abs" />
        <canvas
          ref={canvas}
          className="abs"
          style={{
            pointerEvents: tool === 'cursor' ? 'none' : 'auto',
            touchAction: tool === 'cursor' ? 'auto' : 'none',
            cursor: 'crosshair',
            zIndex: 10,
          }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
        />
        {status !== 'ok' && (
          <div className="status">{status === 'loading' ? 'Loading…' : errMsg || 'Could not load data'}</div>
        )}
      </div>
      <div className="rsiwrap" style={{ display: ind.rsi ? 'block' : 'none' }}>
        <span className="rsi-label">RSI 14</span>
        <div ref={rsiWrap} className="abs" />
      </div>
    </div>
  );
});

export default Chart;

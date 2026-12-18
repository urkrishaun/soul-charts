'use client';
import { useEffect, useState } from 'react';
import { API } from '../lib/constants';

export default function Sparkline({ symbol, color }) {
  const [pts, setPts] = useState([]);

  useEffect(() => {
    let dead = false;
    setPts([]);
    fetch(`${API}/klines?symbol=${symbol}&interval=1h&limit=48`)
      .then((r) => r.json())
      .then((k) => {
        if (!dead && Array.isArray(k)) setPts(k.map((x) => +x[4]));
      })
      .catch(() => {});
    return () => {
      dead = true;
    };
  }, [symbol]);

  if (pts.length < 2) return <div className="spark" />;

  const w = 240;
  const h = 64;
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min || 1;
  const xy = pts.map((p, i) => [(i / (pts.length - 1)) * w, h - 6 - ((p - min) / span) * (h - 12)]);
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const id = `sg-${symbol}`;

  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.35" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${w},${h} L0,${h} Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

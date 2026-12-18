'use client';
import { useEffect, useState } from 'react';
import { baseOf } from '../lib/format';

const PALETTE = [
  ['#f7931a', '#ffb74d'],
  ['#627eea', '#8fa4ff'],
  ['#f0b90b', '#ffd54f'],
  ['#14b8a6', '#5eead4'],
  ['#7c5cff', '#22d3ee'],
  ['#ff5c7a', '#ff9a8b'],
  ['#3b82f6', '#60a5fa'],
  ['#ff8f3f', '#ffd166'],
];

const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

// Shows the real coin logo (bundled in /public/icons, then an online fallback).
// If neither exists it falls back to a coloured badge with the coin's letters.
export default function SymbolBadge({ symbol, size = 24 }) {
  const b = baseOf(symbol);
  const lower = b.toLowerCase();
  const sources = [`/icons/${lower}.svg`, `https://assets.coincap.io/assets/icons/${lower}@2x.png`];
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [lower]);

  if (idx < sources.length) {
    return (
      <img
        className="badge-img"
        src={sources[idx]}
        width={size}
        height={size}
        alt={b}
        style={{ width: size, height: size }}
        onError={() => setIdx((i) => i + 1)}
      />
    );
  }

  const [c1, c2] = PALETTE[hash(b) % PALETTE.length];
  return (
    <span
      className="badge"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.36),
        background: `linear-gradient(135deg, ${c1}, ${c2})`,
      }}
    >
      {b.slice(0, 3)}
    </span>
  );
}

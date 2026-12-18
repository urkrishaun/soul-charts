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

// Original coloured badge (letters of the base asset)
export default function SymbolBadge({ symbol, size = 24 }) {
  const b = baseOf(symbol);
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

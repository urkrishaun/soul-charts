'use client';
import { useEffect, useState } from 'react';
import { Gem, Droplet, Flame, Fuel, Wheat, Coffee, Candy, Shirt, Citrus, Beef, TreePine, Sprout, Cookie, TrendingUp } from 'lucide-react';
import { describe } from '../lib/symbols';
import { coinOf } from '../lib/providers/crypto-shared';
import { commodityLook, flagOf } from '../lib/catalog';
import { LOGO_OVERRIDES, coinSources, flagUrl } from '../lib/logos';

const ICONS = {
  gem: Gem, droplet: Droplet, flame: Flame, fuel: Fuel, wheat: Wheat, coffee: Coffee, candy: Candy,
  shirt: Shirt, citrus: Citrus, beef: Beef, tree: TreePine, sprout: Sprout, cookie: Cookie,
};

const PALETTE = [
  ['#f7931a', '#ffb74d'], ['#627eea', '#8fa4ff'], ['#f0b90b', '#ffd54f'], ['#14b8a6', '#5eead4'],
  ['#7c5cff', '#22d3ee'], ['#ff5c7a', '#ff9a8b'], ['#3b82f6', '#60a5fa'], ['#ff8f3f', '#ffd166'],
];
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const BAD = new Set(); // image URLs that failed once, so we don't retry them for every row

function Letters({ text, size }) {
  const [c1, c2] = PALETTE[hash(text) % PALETTE.length];
  return (
    <span className="badge" style={{ width: size, height: size, fontSize: Math.round(size * 0.36), background: `linear-gradient(135deg, ${c1}, ${c2})` }}>
      {text.slice(0, 3)}
    </span>
  );
}

// Tries each URL in turn, then falls back to `fallback`.
function Img({ urls, size, alt, fallback, className = 'badge-img', style }) {
  const list = urls.filter((u) => !BAD.has(u));
  const key = urls.join('|');
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [key]);
  if (i >= list.length) return fallback;
  return (
    <img
      className={className}
      src={list[i]}
      width={size}
      height={size}
      alt={alt}
      loading="lazy"
      style={{ width: size, height: size, ...style }}
      onError={() => {
        BAD.add(list[i]);
        setI((n) => n + 1);
      }}
    />
  );
}

const Flag = ({ cc, size, label }) => (
  <Img urls={[flagUrl(cc)]} size={size} alt={label || cc} className="badge-img flag" fallback={<Letters text={(label || cc).toUpperCase()} size={size} />} />
);

export default function SymbolBadge({ symbol, size = 24 }) {
  const m = describe(symbol);
  const over = LOGO_OVERRIDES[m.id] || LOGO_OVERRIDES[m.base];
  if (over) return <Img urls={[over]} size={size} alt={m.display} fallback={<Letters text={m.display} size={size} />} />;

  if (m.cls === 'forex' && m.base) {
    const a = flagOf(m.base);
    const b = flagOf(m.quote);
    if (a && b) {
      const s = Math.round(size * 0.68);
      return (
        <span className="pair" style={{ width: size, height: size }}>
          <span className="p1"><Flag cc={a} size={s} label={m.base} /></span>
          <span className="p2"><Flag cc={b} size={s} label={m.quote} /></span>
        </span>
      );
    }
    if (a) return <Flag cc={a} size={size} label={m.base} />;
  }

  if (m.cls === 'index') {
    if (m.cc) return <Flag cc={m.cc} size={size} label={m.display} />;
    return (
      <span className="badge" style={{ width: size, height: size, background: 'linear-gradient(135deg,#3b4a8f,#22d3ee)' }}>
        <TrendingUp size={Math.round(size * 0.55)} />
      </span>
    );
  }

  if (m.cls === 'commodity') {
    const look = m.icon ? { icon: m.icon, color: m.color } : commodityLook(m.commodity || m.native);
    const Icon = ICONS[look.icon] || Gem;
    return (
      <span className="badge" style={{ width: size, height: size, background: look.color }}>
        <Icon size={Math.round(size * 0.55)} strokeWidth={2.2} />
      </span>
    );
  }

  const coin = coinOf(m.base || m.display);
  return <Img urls={coinSources(coin)} size={size} alt={coin} fallback={<Letters text={coin} size={size} />} />;
}

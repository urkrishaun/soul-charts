'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, ChevronDown } from 'lucide-react';
import SymbolBadge from './SymbolBadge';
import { PROVIDERS, PROVIDER_LIST } from '../lib/providers';
import { describe, loadCatalog, searchRemote } from '../lib/symbols';
import { NAMES, POPULAR } from '../lib/constants';

const CLASSES = [['all', 'All'], ['forex', 'Forex'], ['crypto', 'Crypto'], ['commodity', 'Commodities'], ['index', 'Indices']];
const CLASS_NAME = { crypto: 'Crypto', forex: 'Forex', index: 'Indices', commodity: 'Commodity', other: 'Other' };
const norm = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const QUOTE_PREF = { USDT: 0, USD: 1, USDC: 2, EUR: 3, BTC: 4 };

function rank(e, key) {
  const d = norm(e.display);
  const b = norm(e.base);
  const n = norm(e.name);
  if (d === key) return 0;
  if (b === key) return 1;
  if (d.startsWith(key)) return 2;
  if (n.startsWith(key)) return 3;
  if (d.includes(key)) return 4;
  if (n.includes(key)) return 5;
  return -1;
}

const descOf = (e) => (e.cls === 'crypto' ? `${NAMES[e.base] || e.base} / ${e.quote}` : e.name && e.name !== e.display ? e.name : '');

// Centre-screen symbol search: blurred backdrop, glass panel, filters, keyboard navigation.
export default function SymbolPicker({ sources = {}, onPick, onClose }) {
  const [q, setQ] = useState('');
  const [cls, setCls] = useState('all');
  const [src, setSrc] = useState('all');
  const [cats, setCats] = useState({});
  const [remote, setRemote] = useState([]);
  const [shown, setShown] = useState(80);
  const [active, setActive] = useState(0);
  const started = useRef(new Set());
  const listRef = useRef(null);

  const provs = PROVIDER_LIST.filter((p) => sources[p.id] !== false);

  useEffect(() => {
    let dead = false;
    provs.forEach((p) => {
      if (started.current.has(p.id)) return;
      started.current.add(p.id);
      setCats((c) => ({ ...c, [p.id]: { status: 'loading' } }));
      loadCatalog(p.id)
        .then((list) => !dead && setCats((c) => ({ ...c, [p.id]: { status: 'ok', list } })))
        .catch((e) => !dead && setCats((c) => ({ ...c, [p.id]: { status: 'error', error: e.message || 'failed' } })));
    });
    return () => {
      dead = true;
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, []);

  // anything not in a built-in catalog (any forex pair, index or future) is found through Yahoo search
  useEffect(() => {
    setRemote([]);
    const yahooOn = sources.YAHOO !== false && (src === 'all' || src === 'YAHOO') && cls !== 'crypto';
    if (!yahooOn || q.trim().length < 2) return undefined;
    let dead = false;
    const t = setTimeout(() => searchRemote(q.trim()).then((r) => !dead && setRemote(r)), 400);
    return () => {
      dead = true;
      clearTimeout(t);
    };
  }, [q, src, cls]);

  useEffect(() => {
    setShown(80);
    setActive(0);
  }, [q, cls, src]);

  const key = norm(q);
  const list = useMemo(() => {
    const pool = [];
    provs.forEach((p) => {
      if (src !== 'all' && src !== p.id) return;
      const c = cats[p.id];
      if (c && c.list) pool.push(...c.list);
    });
    remote.forEach((e) => (src === 'all' || src === e.prov) && pool.push(e));
    const seen = new Set();
    const ok = pool.filter((e) => (cls === 'all' || e.cls === cls) && !seen.has(e.id) && seen.add(e.id));

    if (!key) {
      if (cls === 'all' && src === 'all') return POPULAR.map(describe).filter((e) => sources[e.prov] !== false);
      return ok.sort((a, b) => (QUOTE_PREF[a.quote] ?? 9) - (QUOTE_PREF[b.quote] ?? 9) || a.display.length - b.display.length || a.display.localeCompare(b.display));
    }
    const scored = [];
    ok.forEach((e) => {
      const r = rank(e, key);
      if (r >= 0) scored.push([r, QUOTE_PREF[e.quote] ?? 9, e]);
    });
    return scored.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2].display.length - b[2].display.length).map((x) => x[2]);
  }, [cats, remote, key, cls, src, sources]);

  useEffect(() => {
    const el = listRef.current && listRef.current.querySelector(`[data-i="${active}"]`);
    if (el) el.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const pick = (e) => {
    onPick(e.id);
    onClose();
  };

  const onKeyDown = (e) => {
    const last = Math.min(list.length, shown) - 1;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, last));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (list[active]) pick(list[active]);
    }
  };

  const onScroll = (e) => {
    const t = e.currentTarget;
    if (t.scrollTop + t.clientHeight > t.scrollHeight - 240) setShown((n) => (n < list.length ? n + 100 : n));
  };

  const problems = provs.filter((p) => cats[p.id] && cats[p.id].status === 'error' && (src === 'all' || src === p.id));
  const loading = provs.some((p) => (!cats[p.id] || cats[p.id].status === 'loading') && (src === 'all' || src === p.id));

  return (
    <div
      className="ss-back"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ss-panel" role="dialog" aria-label="Symbol search">
        <div className="ss-head">
          <Search size={18} className="ss-mag" />
          <input
            autoFocus
            className="ss-input"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search (e.g. BTCUSDT, EURUSD, XAUUSD, US30)…"
            spellCheck={false}
            autoComplete="off"
          />
          <label className="ss-select">
            <select value={src} onChange={(e) => setSrc(e.target.value)}>
              <option value="all">All exchanges</option>
              {provs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.short}
                </option>
              ))}
            </select>
            <ChevronDown size={14} />
          </label>
          <button className="ss-x" title="Close (Esc)" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="ss-pills">
          {CLASSES.map(([v, l]) => (
            <button key={v} className={`ss-pill ${cls === v ? 'on' : ''}`} onClick={() => setCls(v)}>
              {l}
            </button>
          ))}
        </div>

        {problems.map((p) => (
          <div key={p.id} className="ss-warn">
            <b>{p.short}</b> {p.setup && /configured|OANDA/i.test(cats[p.id].error) ? p.setup : cats[p.id].error}
          </div>
        ))}

        <div className="ss-list" ref={listRef} onScroll={onScroll}>
          {list.slice(0, shown).map((e, i) => {
            const pv = PROVIDERS[e.prov];
            return (
              <button
                key={e.id}
                data-i={i}
                className={`ss-row ${i === active ? 'on' : ''}`}
                onClick={() => pick(e)}
                onMouseMove={() => i !== active && setActive(i)}
              >
                <SymbolBadge symbol={e.id} size={30} />
                <b className="ss-sym">{e.display}</b>
                <span className="ss-desc">{descOf(e)}</span>
                <span className="ss-cls">{CLASS_NAME[e.cls] || ''}</span>
                <span className="ss-src">
                  {pv.short}
                  <i style={{ background: pv.color }}>{pv.short.slice(0, 1)}</i>
                </span>
              </button>
            );
          })}
          {!list.length && <div className="ss-empty">{loading ? 'Loading symbols…' : key ? `No match for “${q}”` : 'Nothing to show'}</div>}
          {!!list.length && loading && <div className="ss-empty">Still loading more sources…</div>}
        </div>

        <div className="ss-foot">
          <span>↑ ↓ navigate · Enter select · Esc close</span>
          <span>{list.length.toLocaleString()} symbols</span>
        </div>
      </div>
    </div>
  );
}

'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import SymbolBadge from './SymbolBadge';
import { PROVIDERS, PROVIDER_LIST } from '../lib/providers';
import { CLASS_LABEL, describe, loadCatalog, searchRemote } from '../lib/symbols';
import { POPULAR } from '../lib/constants';

const CLASSES = [['all', 'All'], ['crypto', 'Crypto'], ['forex', 'Forex'], ['index', 'Indices'], ['commodity', 'Commodities']];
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

export default function SymbolPicker({ sources = {}, onPick, close }) {
  const [q, setQ] = useState('');
  const [cls, setCls] = useState('all');
  const [src, setSrc] = useState('all');
  const [cats, setCats] = useState({});
  const [remote, setRemote] = useState([]);
  const [shown, setShown] = useState(80);
  const started = useRef(new Set());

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

  useEffect(() => setShown(80), [q, cls, src]);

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

  const pick = (e) => {
    onPick(e.id);
    if (close) close();
  };

  const problems = provs.filter((p) => cats[p.id] && cats[p.id].status === 'error' && (src === 'all' || src === p.id));
  const loading = provs.some((p) => (!cats[p.id] || cats[p.id].status === 'loading') && (src === 'all' || src === p.id));

  return (
    <div className="picker wide">
      <form
        className="picker-search"
        onSubmit={(e) => {
          e.preventDefault();
          if (list[0]) pick(list[0]);
        }}
      >
        <Search size={15} />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search BTC, EURUSD, gold, S&P 500, USDLKR…" />
      </form>

      <div className="pk-chips">
        {CLASSES.map(([v, l]) => (
          <button key={v} className={`pk-chip ${cls === v ? 'on' : ''}`} onClick={() => setCls(v)}>
            {l}
          </button>
        ))}
      </div>
      <div className="pk-chips">
        <button className={`pk-chip ${src === 'all' ? 'on' : ''}`} onClick={() => setSrc('all')}>
          All sources
        </button>
        {provs.map((p) => {
          const c = cats[p.id];
          return (
            <button
              key={p.id}
              className={`pk-chip ${src === p.id ? 'on' : ''} ${c && c.status === 'error' ? 'err' : ''}`}
              title={c && c.status === 'error' ? c.error : p.name}
              onClick={() => setSrc(p.id)}
            >
              <i className="dotc" style={{ background: p.color }} />
              {p.short}
            </button>
          );
        })}
      </div>

      {problems.map((p) => (
        <div key={p.id} className="picker-err">
          {p.short}: {p.setup && /configured|OANDA/i.test(cats[p.id].error) ? p.setup : cats[p.id].error}
        </div>
      ))}

      <div className="picker-list tall">
        {list.slice(0, shown).map((e) => (
          <button key={e.id} className="picker-row" onClick={() => pick(e)}>
            <SymbolBadge symbol={e.id} size={26} />
            <span className="txt">
              <b>{e.display}</b>
              <span className="nm">{e.name && e.name !== e.display ? e.name : CLASS_LABEL[e.cls] || ''}</span>
            </span>
            <span className="tags">
              <em>{CLASS_LABEL[e.cls] || ''}</em>
              <span className="src-pill" style={{ color: PROVIDERS[e.prov].color, background: `${PROVIDERS[e.prov].color}22` }}>
                {PROVIDERS[e.prov].short}
              </span>
            </span>
          </button>
        ))}
        {list.length > shown && (
          <button className="picker-more" onClick={() => setShown((n) => n + 100)}>
            Show more ({list.length - shown} left)
          </button>
        )}
        {!list.length && <div className="muted pad">{loading ? 'Loading symbols…' : key ? `No match for “${q}”` : 'Nothing to show'}</div>}
        {!!list.length && loading && <div className="muted pad">Still loading more sources…</div>}
      </div>
    </div>
  );
}

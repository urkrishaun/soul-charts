'use client';
import { useState } from 'react';
import { Search } from 'lucide-react';
import SymbolBadge from './SymbolBadge';
import { POPULAR } from '../lib/constants';

export default function SymbolPicker({ watch = [], validate, onPick, close }) {
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');

  const all = [...new Set([...watch, ...POPULAR])];
  const key = q.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const list = key ? all.filter((s) => s.includes(key)) : all;

  const pick = (s) => {
    onPick(s);
    if (close) close();
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    const s = await validate(q);
    if (s) pick(s);
    else {
      setErr('Symbol not found');
      setTimeout(() => setErr(''), 2000);
    }
  };

  return (
    <div className="picker">
      <form onSubmit={submit} className="picker-search">
        <Search size={15} />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search, e.g. SOL or AVAXUSDT"
        />
      </form>
      {err && <div className="picker-err">{err}</div>}
      <div className="picker-list">
        {list.slice(0, 40).map((s) => (
          <button key={s} className="picker-row" onClick={() => pick(s)}>
            <SymbolBadge symbol={s} size={22} />
            <span>{s}</span>
          </button>
        ))}
        {list.length === 0 && <div className="muted pad">Press Enter to look up “{q}”</div>}
      </div>
    </div>
  );
}

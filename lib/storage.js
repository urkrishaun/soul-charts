import { useEffect, useState } from 'react';

// useState that persists to localStorage (safe for Next.js server rendering)
export function useLocal(key, init, migrate) {
  const [v, setV] = useState(init);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const s = localStorage.getItem(key);
      if (s) setV(migrate ? migrate(JSON.parse(s)) : JSON.parse(s));
    } catch {}
    setReady(true);
  }, [key]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {}
  }, [key, v, ready]);

  return [v, setV];
}

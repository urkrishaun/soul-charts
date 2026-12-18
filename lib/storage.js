import { useEffect, useState } from 'react';

// useState that persists to localStorage (safe for Next.js server rendering)
export function useLocal(key, init) {
  const [v, setV] = useState(init);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const s = localStorage.getItem(key);
      if (s) setV(JSON.parse(s));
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

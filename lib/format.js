export const fmt = (n) => {
  n = Number(n);
  if (!isFinite(n)) return '—';
  if (n >= 1000) return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
  if (n >= 100) return n.toFixed(3);
  if (n >= 10) return n.toFixed(4);
  if (n >= 1) return n.toFixed(5);
  return n.toFixed(6);
};

export const fmtPct = (n) => {
  n = Number(n);
  return isFinite(n) ? `${n >= 0 ? '+' : ''}${n.toFixed(2)}%` : '—';
};

export const fmtMoney = (n) => {
  n = Number(n);
  if (!isFinite(n)) return '—';
  return `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

// decimals the price axis should show, chosen from the price level (forex needs 5, indices 2, SHIB 8 ...)
export const precisionFor = (p) => {
  p = Math.abs(Number(p));
  if (!isFinite(p) || p === 0) return 2;
  if (p >= 1000) return 2;
  if (p >= 10) return 3;
  if (p >= 0.1) return 5;
  if (p >= 0.01) return 6;
  return 8;
};

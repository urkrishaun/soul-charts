export const fmt = (n) => {
  n = Number(n);
  if (!isFinite(n)) return '—';
  if (n >= 1000) return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
  if (n >= 100) return n.toFixed(2);
  if (n >= 1) return n.toFixed(4);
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

export const baseOf = (s) => s.replace(/(USDT|USDC|BUSD|FDUSD|BTC|ETH)$/, '') || s;

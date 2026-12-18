export const sma = (d, n) => {
  const out = [];
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    sum += d[i].close;
    if (i >= n) sum -= d[i - n].close;
    if (i >= n - 1) out.push({ time: d[i].time, value: sum / n });
  }
  return out;
};

export const ema = (d, n) => {
  const k = 2 / (n + 1);
  const out = [];
  let e = 0;
  for (let i = 0; i < d.length; i++) {
    e = i === 0 ? d[i].close : d[i].close * k + e * (1 - k);
    if (i >= n - 1) out.push({ time: d[i].time, value: e });
  }
  return out;
};

export const bollinger = (d, n = 20, mult = 2) => {
  const upper = [];
  const mid = [];
  const lower = [];
  for (let i = n - 1; i < d.length; i++) {
    let s = 0;
    for (let j = i - n + 1; j <= i; j++) s += d[j].close;
    const avg = s / n;
    let v = 0;
    for (let j = i - n + 1; j <= i; j++) v += (d[j].close - avg) ** 2;
    const sd = Math.sqrt(v / n);
    const time = d[i].time;
    upper.push({ time, value: avg + mult * sd });
    mid.push({ time, value: avg });
    lower.push({ time, value: avg - mult * sd });
  }
  return { upper, mid, lower };
};

export const rsi = (d, n = 14) => {
  const out = [];
  let g = 0;
  let l = 0;
  for (let i = 1; i < d.length; i++) {
    const c = d[i].close - d[i - 1].close;
    const up = Math.max(c, 0);
    const dn = Math.max(-c, 0);
    if (i <= n) {
      g += up;
      l += dn;
      if (i === n) {
        g /= n;
        l /= n;
        out.push({ time: d[i].time, value: l === 0 ? 100 : 100 - 100 / (1 + g / l) });
      }
    } else {
      g = (g * (n - 1) + up) / n;
      l = (l * (n - 1) + dn) / n;
      out.push({ time: d[i].time, value: l === 0 ? 100 : 100 - 100 / (1 + g / l) });
    }
  }
  return out;
};

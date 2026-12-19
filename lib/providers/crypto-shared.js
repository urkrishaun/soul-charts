import { FIAT } from '../catalog';
import { splitPair } from './util';

// strip contract-size prefixes (1000SHIB, 1MBABYDOGE) and Kraken's legacy tickers
export const coinOf = (b) => {
  const x = String(b || '').toUpperCase().replace(/^(1000000|1000|1M)(?=[A-Z])/, '');
  return x === 'XBT' ? 'BTC' : x === 'XDG' ? 'DOGE' : x;
};

export const cryptoEntry = (native, base, quote, extra = {}) => {
  const b = coinOf(base);
  return {
    native,
    display: extra.display || `${base}${quote}`.replace(/[-/]/g, ''),
    name: b,
    cls: FIAT.has(b) ? 'forex' : 'crypto', // EURUSDT & friends are really forex quotes
    base: b,
    quote,
    ...extra,
  };
};

export const guessCompact = (native) => {
  const [b, q] = splitPair(native.replace(/-SWAP$/, '').replace(/[-/_]/g, ''));
  return cryptoEntry(native, b, q, { display: native.replace(/[-/]/g, '') });
};

const num = (v) => (v === undefined || v === null || v === '' ? NaN : Number(v));
export const tick = (last, change, pct, high, low, vol) => ({
  last: num(last), change: num(change), pct: num(pct), high: num(high), low: num(low), vol: num(vol),
});

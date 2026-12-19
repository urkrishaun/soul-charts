import { PROVIDERS, PROVIDER_LIST } from './providers';

// A symbol id is "PROVIDER:NATIVE", e.g. BINANCE:BTCUSDT, YAHOO:EURUSD=X, OANDA:EUR_USD.
// Older saved data used bare Binance symbols ("BTCUSDT"); normId upgrades them.
export const normId = (id) => (String(id).includes(':') ? String(id) : `BINANCE:${id}`);

export function splitId(id) {
  const s = normId(id);
  const i = s.indexOf(':');
  return [s.slice(0, i), s.slice(i + 1)];
}

export const providerOf = (id) => {
  const [p, native] = splitId(id);
  return { p: PROVIDERS[p], native };
};

const META = new Map();
const CATALOG = new Map();

const finish = (prov, e) => ({ ...e, id: `${prov}:${e.native}`, prov });

// Everything the UI needs to draw a symbol (name, class, base/quote, logo hints).
export function describe(id) {
  id = normId(id);
  if (META.has(id)) return META.get(id);
  const { p, native } = providerOf(id);
  const g = p ? p.guess(native) : { native, display: native, name: native, cls: 'other' };
  return finish(p ? p.id : 'BINANCE', { ...g, native });
}

export function loadCatalog(provId) {
  if (!CATALOG.has(provId)) {
    const p = PROVIDERS[provId];
    const job = p.catalog().then((list) => {
      const out = list.map((e) => finish(provId, e));
      out.forEach((e) => META.set(e.id, e));
      return out;
    });
    job.catch(() => CATALOG.delete(provId)); // allow a retry
    CATALOG.set(provId, job);
  }
  return CATALOG.get(provId);
}

export async function searchRemote(q) {
  const out = [];
  for (const p of PROVIDER_LIST) {
    if (!p.search) continue;
    try {
      (await p.search(q)).forEach((e) => {
        const x = finish(p.id, e);
        META.set(x.id, META.get(x.id) || x);
        out.push(META.get(x.id));
      });
    } catch {}
  }
  return out;
}

export function register(e) {
  META.set(e.id, e);
}

// 24h stats for a mixed list of symbol ids, grouped per provider.
export async function fetchTickers(ids) {
  const groups = {};
  ids.forEach((id) => {
    const { p, native } = providerOf(id);
    if (p) (groups[p.id] = groups[p.id] || []).push(native);
  });
  const out = {};
  await Promise.all(
    Object.entries(groups).map(async ([pid, natives]) => {
      try {
        const t = await PROVIDERS[pid].tickers(natives);
        Object.entries(t).forEach(([n, v]) => (out[`${pid}:${n}`] = v));
      } catch {}
    })
  );
  return out;
}

export const CLASS_LABEL = { crypto: 'Crypto', forex: 'Forex', index: 'Indices', commodity: 'Commodities', other: 'Other' };

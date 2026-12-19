# ChartForge v3

Multi-asset charting with paper trading. Next.js 14 + TradingView Lightweight Charts.

## Data sources

| Source | Covers | How it connects | Key needed |
|---|---|---|---|
| Binance Spot / USDⓈ-M Futures | every trading crypto pair | browser → Binance | no |
| Bybit Spot / USDT Perpetuals | every trading pair | browser → Bybit | no |
| OKX | spot + perpetual swaps | browser → OKX | no |
| Coinbase Exchange | every online product | browser → Coinbase | no |
| Kraken | crypto + its fiat pairs | browser → Kraken | no |
| Yahoo Finance | ~100 forex pairs, ~45 indices, ~25 commodity futures, plus anything found by search | browser → `/api/yahoo/*` → Yahoo | no |
| OANDA | every instrument on your account: forex, index CFDs, metals, commodity CFDs, bonds | browser → `/api/oanda/*` → OANDA | free practice token |

Each exchange is a separate "broker" feed, so `BINANCE:BTCUSDT` and `KRAKEN:BTC/USD` are different symbols with their own prices and drawings. Symbol ids look like `PROVIDER:NATIVE`.

**Yahoo** is unofficial and has no "list everything" endpoint, so the picker ships a built-in catalog and falls back to Yahoo search for the rest (e.g. type `USDLKR`). Data can be delayed, and Yahoo sometimes rate-limits cloud IPs. The routes retry on a second host and set short CDN caches; if it is flaky for you, use OANDA for forex, indices and metals.

**OANDA** is the true broker-specific feed. Add `OANDA_TOKEN` and `OANDA_ACCOUNT_ID` in Vercel → Project → Settings → Environment Variables (see `.env.example`) and redeploy. The token stays on the server. Prices are polled every 2.5 s.

## Logos

Crypto uses each coin's own logo (`/public/icons`, then the cryptocurrency-icons CDN, then CoinCap, then a lettered badge). Forex pairs show both countries' flags, indices show the country flag, commodities show a coloured glyph. Index and commodity brand marks are trademarked, so none are bundled; to use official artwork you are licensed for, put it in `/public/logos` and map it in `lib/logos.js`.

## Adding a source

Create `lib/providers/<name>.js` exporting `{ id, name, short, color, classes, guess(native), catalog(), candles(native, tf, limit), stream(native, tf, onCandle, { seed }), tickers(natives) }` and add it to `lib/providers/index.js`. `withDerived`, `openSocket`, `pollCandles` and `tickBuilder` in `lib/providers/util.js` cover the common cases.

## Notes

- Paper-trade P&L is computed in the instrument's quote currency and shown as dollars, so it is only exact for USD-quoted instruments.
- Older saved data (bare symbols like `BTCUSDT`) is upgraded automatically on first load.

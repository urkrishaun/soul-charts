export const TFS = ['1m', '5m', '15m', '30m', '1h', '2h', '4h', '6h', '12h', '1d', '1w'];

// Bottom-bar range buttons: each one picks a timeframe and how many bars to load
export const RANGES = {
  '1D': { tf: '5m', limit: 288 },
  '1W': { tf: '30m', limit: 336 },
  '1M': { tf: '2h', limit: 360 },
  '3M': { tf: '6h', limit: 360 },
  '6M': { tf: '12h', limit: 360 },
  '1Y': { tf: '1d', limit: 365 },
  All: { tf: '1w', limit: 1000 },
};

export const TYPES = [
  ['candles', 'Candles'],
  ['bars', 'Bars'],
  ['line', 'Line'],
  ['area', 'Area'],
];

export const INDS = [
  ['vol', 'Volume'],
  ['sma', 'SMA 20'],
  ['ema', 'EMA 50'],
  ['bb', 'Bollinger 20, 2'],
  ['rsi', 'RSI 14'],
];

export const LAYOUTS = [
  { id: '1', n: 1, label: 'Single', cols: '1fr', rows: '1fr', areas: ['a'] },
  { id: '2v', n: 2, label: '2 columns', cols: '1fr 1fr', rows: '1fr', areas: ['a b'] },
  { id: '2h', n: 2, label: '2 rows', cols: '1fr', rows: '1fr 1fr', areas: ['a', 'b'] },
  { id: '3l', n: 3, label: '1 + 2 right', cols: '2fr 1fr', rows: '1fr 1fr', areas: ['a b', 'a c'] },
  { id: '3t', n: 3, label: '1 + 2 bottom', cols: '1fr 1fr', rows: '2fr 1fr', areas: ['a a', 'b c'] },
  { id: '3c', n: 3, label: '3 columns', cols: '1fr 1fr 1fr', rows: '1fr', areas: ['a b c'] },
  { id: '4', n: 4, label: '2 × 2 grid', cols: '1fr 1fr', rows: '1fr 1fr', areas: ['a b', 'c d'] },
  { id: '6', n: 6, label: '3 × 2 grid', cols: '1fr 1fr 1fr', rows: '1fr 1fr', areas: ['a b c', 'd e f'] },
];

export const areasOf = (L) => L.areas.map((r) => `"${r}"`).join(' ');

export const POPULAR = [
  'BINANCE:BTCUSDT', 'BINANCE:ETHUSDT', 'BINANCE:SOLUSDT', 'BINANCE:XRPUSDT', 'BINANCE:BNBUSDT', 'BINANCE:DOGEUSDT',
  'YAHOO:EURUSD=X', 'YAHOO:GBPUSD=X', 'YAHOO:USDJPY=X', 'YAHOO:USDLKR=X',
  'YAHOO:GC=F', 'YAHOO:SI=F', 'YAHOO:CL=F', 'YAHOO:NG=F',
  'YAHOO:^GSPC', 'YAHOO:^NDX', 'YAHOO:^DJI', 'YAHOO:^FTSE', 'YAHOO:^GDAXI', 'YAHOO:^N225',
];

export const DEFAULT_WATCH = [
  'BINANCE:BTCUSDT', 'BINANCE:ETHUSDT', 'BINANCE:SOLUSDT', 'YAHOO:EURUSD=X', 'YAHOO:USDJPY=X',
  'YAHOO:GC=F', 'YAHOO:CL=F', 'YAHOO:^GSPC', 'YAHOO:^NDX',
];

export const DEFAULT_IND = { vol: true, sma: false, ema: false, bb: false, rsi: false };

export const makePane = (symbol, interval = '1h') => ({
  symbol,
  interval,
  type: 'candles',
  ind: { ...DEFAULT_IND },
  range: null,
});

export const DEFAULT_PANES = ['BINANCE:BTCUSDT', 'YAHOO:EURUSD=X', 'BINANCE:ETHUSDT', 'YAHOO:GC=F', 'YAHOO:^GSPC', 'BINANCE:SOLUSDT'].map((s) =>
  makePane(s)
);

export const SCHEMES = {
  mint: { label: 'Mint / Coral', up: '#2ee6a6', down: '#ff5c7a' },
  classic: { label: 'Classic', up: '#26a69a', down: '#ef5350' },
  accessible: { label: 'Blue / Orange', up: '#4da3ff', down: '#ffa94d' },
};

export const TIMEZONES = [
  ['local', 'Local time'],
  ['UTC', 'UTC'],
  ['America/New_York', 'New York'],
  ['Europe/London', 'London'],
  ['Asia/Dubai', 'Dubai'],
  ['Asia/Kolkata', 'Mumbai'],
  ['Asia/Singapore', 'Singapore'],
  ['Asia/Tokyo', 'Tokyo'],
  ['Australia/Sydney', 'Sydney'],
];

export const TEMPLATES = [
  { id: 'focus', name: 'Focus: single chart', layout: '1', panes: [['BINANCE:BTCUSDT', '1h']] },
  { id: 'scalp', name: 'Scalping: 1m + 5m', layout: '2v', panes: [['BINANCE:BTCUSDT', '1m'], ['BINANCE:BTCUSDT', '5m']] },
  { id: 'swing', name: 'Swing: 1D / 4H / 1H', layout: '3l', panes: [['BINANCE:BTCUSDT', '1d'], ['BINANCE:BTCUSDT', '4h'], ['BINANCE:BTCUSDT', '1h']] },
  { id: 'macro', name: 'Macro: BTC / EURUSD / Gold', layout: '3c', panes: [['BINANCE:BTCUSDT', '4h'], ['YAHOO:EURUSD=X', '4h'], ['YAHOO:GC=F', '4h']] },
  { id: 'grid', name: 'Multi-asset 2 × 2', layout: '4', panes: [['BINANCE:BTCUSDT', '1h'], ['YAHOO:EURUSD=X', '1h'], ['YAHOO:GC=F', '1h'], ['YAHOO:^GSPC', '1h']] },
];

export const NAMES = {
  BTC: 'Bitcoin', ETH: 'Ethereum', BNB: 'BNB', SOL: 'Solana', XRP: 'XRP',
  DOGE: 'Dogecoin', ADA: 'Cardano', AVAX: 'Avalanche', LINK: 'Chainlink',
  TRX: 'TRON', EUR: 'Euro', PAXG: 'Gold (PAX Gold)',
};

export const START_BALANCE = 10000;

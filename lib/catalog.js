// Static catalogs for sources that have no "list everything" endpoint (Yahoo Finance),
// plus the lookup tables used for logos and for classifying OANDA instruments.

export const FX = {
  USD: ['us', 'US Dollar'], EUR: ['eu', 'Euro'], GBP: ['gb', 'British Pound'], JPY: ['jp', 'Japanese Yen'],
  CHF: ['ch', 'Swiss Franc'], AUD: ['au', 'Australian Dollar'], CAD: ['ca', 'Canadian Dollar'], NZD: ['nz', 'New Zealand Dollar'],
  CNY: ['cn', 'Chinese Yuan'], CNH: ['cn', 'Chinese Yuan (offshore)'], HKD: ['hk', 'Hong Kong Dollar'], SGD: ['sg', 'Singapore Dollar'],
  SEK: ['se', 'Swedish Krona'], NOK: ['no', 'Norwegian Krone'], DKK: ['dk', 'Danish Krone'], PLN: ['pl', 'Polish Zloty'],
  CZK: ['cz', 'Czech Koruna'], HUF: ['hu', 'Hungarian Forint'], TRY: ['tr', 'Turkish Lira'], ZAR: ['za', 'South African Rand'],
  MXN: ['mx', 'Mexican Peso'], BRL: ['br', 'Brazilian Real'], INR: ['in', 'Indian Rupee'], KRW: ['kr', 'South Korean Won'],
  THB: ['th', 'Thai Baht'], ILS: ['il', 'Israeli Shekel'], AED: ['ae', 'UAE Dirham'], SAR: ['sa', 'Saudi Riyal'],
  IDR: ['id', 'Indonesian Rupiah'], MYR: ['my', 'Malaysian Ringgit'], PHP: ['ph', 'Philippine Peso'], TWD: ['tw', 'Taiwan Dollar'],
  CLP: ['cl', 'Chilean Peso'], COP: ['co', 'Colombian Peso'], ARS: ['ar', 'Argentine Peso'], EGP: ['eg', 'Egyptian Pound'],
  LKR: ['lk', 'Sri Lankan Rupee'], PKR: ['pk', 'Pakistani Rupee'], BDT: ['bd', 'Bangladeshi Taka'], NGN: ['ng', 'Nigerian Naira'],
  KES: ['ke', 'Kenyan Shilling'], VND: ['vn', 'Vietnamese Dong'], RUB: ['ru', 'Russian Ruble'], RON: ['ro', 'Romanian Leu'],
};
export const flagOf = (ccy) => (FX[ccy] ? FX[ccy][0] : null);
export const FIAT = new Set(Object.keys(FX));

// conventional quoting order: the earlier currency is the base (EURUSD, GBPJPY, AUDNZD, USDCAD ...)
const ORDER = ['EUR', 'GBP', 'AUD', 'NZD', 'USD', 'CAD', 'CHF', 'JPY'];

function forexPairs() {
  const pairs = [];
  for (let i = 0; i < ORDER.length; i++) for (let j = i + 1; j < ORDER.length; j++) pairs.push([ORDER[i], ORDER[j]]);
  const usdQuoted = ['TRY', 'ZAR', 'MXN', 'SEK', 'NOK', 'DKK', 'PLN', 'CZK', 'HUF', 'SGD', 'HKD', 'CNY', 'CNH', 'INR', 'THB',
    'ILS', 'BRL', 'KRW', 'AED', 'SAR', 'IDR', 'MYR', 'PHP', 'TWD', 'CLP', 'COP', 'ARS', 'EGP', 'LKR', 'PKR', 'BDT', 'NGN', 'KES', 'VND', 'RON'];
  usdQuoted.forEach((c) => pairs.push(['USD', c]));
  ['SEK', 'NOK', 'DKK', 'PLN', 'CZK', 'HUF', 'TRY', 'ZAR', 'MXN', 'SGD', 'HKD', 'CNH', 'ILS', 'INR', 'LKR'].forEach((c) => pairs.push(['EUR', c]));
  ['SEK', 'NOK', 'DKK', 'PLN', 'TRY', 'ZAR', 'MXN', 'SGD', 'HKD', 'INR', 'LKR'].forEach((c) => pairs.push(['GBP', c]));
  ['SGD', 'HKD', 'CNH', 'ZAR', 'INR', 'LKR'].forEach((c) => pairs.push(['AUD', c]));
  ['SGD', 'HKD', 'INR', 'LKR'].forEach((c) => pairs.push(['JPY', c]));
  return pairs;
}

const yahooFx = (a, b) => ({
  native: `${a}${b}=X`,
  display: `${a}${b}`,
  name: `${FX[a][1]} / ${FX[b][1]}`,
  cls: 'forex',
  base: a,
  quote: b,
});

const seen = new Set();
export const YAHOO_FOREX = forexPairs()
  .filter(([a, b]) => a !== b && FX[a] && FX[b] && !seen.has(a + b) && seen.add(a + b))
  .map(([a, b]) => yahooFx(a, b));

// [yahoo symbol, name, country code]
const IDX = [
  ['^GSPC', 'S&P 500', 'us'], ['^DJI', 'Dow Jones Industrial Average', 'us'], ['^IXIC', 'Nasdaq Composite', 'us'],
  ['^NDX', 'Nasdaq 100', 'us'], ['^RUT', 'Russell 2000', 'us'], ['^MID', 'S&P MidCap 400', 'us'], ['^NYA', 'NYSE Composite', 'us'],
  ['^VIX', 'CBOE Volatility Index', 'us'], ['DX-Y.NYB', 'US Dollar Index', 'us'],
  ['ES=F', 'S&P 500 Futures', 'us'], ['NQ=F', 'Nasdaq 100 Futures', 'us'], ['YM=F', 'Dow Futures', 'us'], ['RTY=F', 'Russell 2000 Futures', 'us'],
  ['^FTSE', 'FTSE 100', 'gb'], ['^GDAXI', 'DAX 40', 'de'], ['^FCHI', 'CAC 40', 'fr'], ['^STOXX50E', 'Euro Stoxx 50', 'eu'],
  ['^STOXX', 'STOXX Europe 600', 'eu'], ['^AEX', 'AEX', 'nl'], ['^IBEX', 'IBEX 35', 'es'], ['FTSEMIB.MI', 'FTSE MIB', 'it'],
  ['^SSMI', 'Swiss Market Index', 'ch'], ['^BFX', 'BEL 20', 'be'], ['^ATX', 'ATX', 'at'], ['^OMX', 'OMX Stockholm 30', 'se'],
  ['^N225', 'Nikkei 225', 'jp'], ['^HSI', 'Hang Seng Index', 'hk'], ['000001.SS', 'SSE Composite', 'cn'], ['399001.SZ', 'SZSE Component', 'cn'],
  ['^AXJO', 'S&P/ASX 200', 'au'], ['^NZ50', 'S&P/NZX 50', 'nz'], ['^BSESN', 'BSE Sensex', 'in'], ['^NSEI', 'Nifty 50', 'in'],
  ['^KS11', 'KOSPI', 'kr'], ['^TWII', 'Taiwan Weighted', 'tw'], ['^STI', 'Straits Times Index', 'sg'], ['^JKSE', 'Jakarta Composite', 'id'],
  ['^KLSE', 'FTSE Bursa Malaysia KLCI', 'my'], ['^SET.BK', 'SET Index', 'th'],
  ['^GSPTSE', 'S&P/TSX Composite', 'ca'], ['^BVSP', 'Bovespa', 'br'], ['^MXX', 'S&P/BMV IPC', 'mx'], ['^MERV', 'MERVAL', 'ar'], ['^IPSA', 'S&P IPSA', 'cl'],
  ['^TA125.TA', 'TA-125', 'il'], ['^J203.JO', 'FTSE/JSE All Share', 'za'], ['^TASI.SR', 'Tadawul All Share', 'sa'],
];
export const YAHOO_INDICES = IDX.map(([native, name, cc]) => ({
  native,
  display: native.replace(/^\^/, '').replace(/=F$/, '').replace(/\..*$/, ''),
  name,
  cls: 'index',
  cc,
}));

// [yahoo symbol, name, icon key, colour]
const COM = [
  ['GC=F', 'Gold', 'gem', '#f5c542'], ['SI=F', 'Silver', 'gem', '#b8c1d1'], ['PL=F', 'Platinum', 'gem', '#9fb7c9'],
  ['PA=F', 'Palladium', 'gem', '#8aa0b4'], ['HG=F', 'Copper', 'gem', '#d9803f'],
  ['CL=F', 'Crude Oil WTI', 'droplet', '#3a4150'], ['BZ=F', 'Brent Crude Oil', 'droplet', '#2f3644'],
  ['NG=F', 'Natural Gas', 'flame', '#3b82f6'], ['HO=F', 'Heating Oil', 'fuel', '#e4572e'], ['RB=F', 'RBOB Gasoline', 'fuel', '#e8a33d'],
  ['ZC=F', 'Corn', 'wheat', '#e3b93c'], ['ZW=F', 'Wheat', 'wheat', '#c9a24a'], ['ZO=F', 'Oats', 'wheat', '#b79a62'],
  ['ZR=F', 'Rough Rice', 'wheat', '#cfc59a'], ['ZS=F', 'Soybeans', 'sprout', '#6aa84f'], ['ZL=F', 'Soybean Oil', 'droplet', '#c8b04b'],
  ['ZM=F', 'Soybean Meal', 'sprout', '#8f9a5b'], ['KC=F', 'Coffee', 'coffee', '#7b4a2e'], ['SB=F', 'Sugar', 'candy', '#e86aa6'],
  ['CC=F', 'Cocoa', 'cookie', '#6b3f2a'], ['CT=F', 'Cotton', 'shirt', '#8fa8d6'], ['OJ=F', 'Orange Juice', 'citrus', '#ff9f1c'],
  ['LE=F', 'Live Cattle', 'beef', '#b5483a'], ['HE=F', 'Lean Hogs', 'beef', '#d98a8a'], ['LBS=F', 'Lumber', 'tree', '#4f7f4f'],
  ['XAUUSD=X', 'Gold Spot / US Dollar', 'gem', '#f5c542'], ['XAGUSD=X', 'Silver Spot / US Dollar', 'gem', '#b8c1d1'],
];
export const YAHOO_COMMODITIES = COM.map(([native, name, icon, color]) => ({
  native,
  display: native.replace(/=[FX]$/, ''),
  name,
  cls: 'commodity',
  icon,
  color,
}));

// commodity icon + colour for anything we can recognise by name (OANDA, Yahoo search, ...)
const COM_BY_KEY = {};
COM.forEach(([n, , icon, color]) => (COM_BY_KEY[n] = { icon, color }));
const ALIASES = {
  XAU: 'GC=F', XAG: 'SI=F', XPT: 'PL=F', XPD: 'PA=F', XCU: 'HG=F', WTICO: 'CL=F', BCO: 'BZ=F', NATGAS: 'NG=F',
  CORN: 'ZC=F', WHEAT: 'ZW=F', SOYBN: 'ZS=F', SUGAR: 'SB=F',
};
export const commodityLook = (key) => COM_BY_KEY[key] || COM_BY_KEY[ALIASES[key]] || { icon: 'gem', color: '#8a93b5' };

// ---- OANDA: classify CFDs and give each a country ----
export const OANDA_INDEX_CC = {
  SPX500_USD: 'us', US30_USD: 'us', NAS100_USD: 'us', US2000_USD: 'us', DE30_EUR: 'de', UK100_GBP: 'gb', FR40_EUR: 'fr',
  EU50_EUR: 'eu', JP225_USD: 'jp', JP225Y_JPY: 'jp', AU200_AUD: 'au', HK33_HKD: 'hk', CN50_USD: 'cn', IN50_USD: 'in',
  NL25_EUR: 'nl', SG30_SGD: 'sg', TWIX_USD: 'tw', CH20_CHF: 'ch',
  USB02Y_USD: 'us', USB05Y_USD: 'us', USB10Y_USD: 'us', USB30Y_USD: 'us', DE10YB_EUR: 'de', UK10YB_GBP: 'gb',
};
export const OANDA_COMMODITIES = new Set([
  'BCO_USD', 'WTICO_USD', 'NATGAS_USD', 'XCU_USD', 'CORN_USD', 'SOYBN_USD', 'SUGAR_USD', 'WHEAT_USD',
]);

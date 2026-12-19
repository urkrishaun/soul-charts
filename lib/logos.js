// Where each kind of logo comes from.
//
//  crypto      the coin's own logo: /public/icons first, then the open-source cryptocurrency-icons set
//              (CC0) from jsDelivr, then CoinCap's icon CDN, then a lettered badge.
//  forex       the two countries' flags (flagcdn.com), overlapped.
//  indices     the country flag of the index.
//  commodities a coloured glyph (gold, oil, wheat, ...).
//
// Index and commodity brand marks (S&P, Dow, NYMEX, ...) are trademarks, so none are bundled. To use official
// artwork you are licensed to use, drop the file in /public/logos and map it here by symbol id or base asset:
//   'YAHOO:^GSPC': '/logos/sp500.svg',   GC: '/logos/gold.svg'
export const LOGO_OVERRIDES = {};

export const flagUrl = (cc) => `https://flagcdn.com/w80/${cc}.png`;

export const coinSources = (coin) => {
  const l = coin.toLowerCase();
  return [
    `/icons/${l}.svg`,
    `https://cdn.jsdelivr.net/npm/cryptocurrency-icons@0.18.1/svg/color/${l}.svg`,
    `https://assets.coincap.io/assets/icons/${l}@2x.png`,
  ];
};

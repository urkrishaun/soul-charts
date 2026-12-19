import { binance, binanceFutures } from './binance';
import { bybit, bybitPerp } from './bybit';
import { okx } from './okx';
import { coinbase } from './coinbase';
import { kraken } from './kraken';
import { yahoo } from './yahoo';
import { oanda } from './oanda';

export const PROVIDER_LIST = [binance, binanceFutures, bybit, bybitPerp, okx, coinbase, kraken, yahoo, oanda];
export const PROVIDERS = Object.fromEntries(PROVIDER_LIST.map((p) => [p.id, p]));

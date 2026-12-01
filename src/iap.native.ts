import type { Purchase } from 'expo-iap';
import { PRODUCTS, setStoreState } from './products';
import { grantProduct } from './save';

/**
 * The real store (Google Play Billing / StoreKit) through expo-iap.
 *
 * It needs a development or store build: Expo Go has no billing module, so there the
 * premium shelf shows as unavailable. Products are granted only from a completed purchase
 * reported by the store, and each transaction is granted once (see grantProduct).
 */
type Iap = typeof import('expo-iap');
let iap: Iap | null = null;
let started = false;

function load(): Iap | null {
  if (iap) return iap;
  try {
    // required lazily: in Expo Go the native module is missing and a static import would throw
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    iap = require('expo-iap') as Iap;
  } catch {
    iap = null;
  }
  return iap;
}

async function settle(p: Purchase) {
  const m = load();
  const def = PRODUCTS.find((d) => d.sku === p.productId);
  if (!m || !def) return;
  if (p.purchaseState === 'pending') {
    setStoreState({ busy: null, message: 'Payment pending. Your ginto arrives when the store confirms it.' });
    return;
  }
  if (p.purchaseState !== 'purchased') return;
  const granted = grantProduct(p.purchaseToken ?? p.id, def.grant);
  try {
    // consumables are used up so they can be bought again; the legends pack stays owned
    await m.finishTransaction({ purchase: p, isConsumable: def.consumable });
  } catch {
    // the store reports it again next launch; grantProduct ignores the repeat
  }
  setStoreState({ busy: null, message: granted ? `${def.name}: salamat! It is yours.` : null });
}

export async function initStore() {
  if (started) return;
  started = true;
  const m = load();
  if (!m) {
    setStoreState({ status: 'unavailable', message: 'The store needs the full app (not Expo Go).' });
    return;
  }
  try {
    await m.initConnection();
    m.purchaseUpdatedListener((p) => {
      void settle(p);
    });
    m.purchaseErrorListener((e) => {
      const cancelled = m.isUserCancelledError(e);
      setStoreState({ busy: null, message: cancelled ? null : `The store said: ${e.message}` });
    });
    const products = (await m.fetchProducts({ skus: PRODUCTS.map((p) => p.sku), type: 'in-app' })) ?? [];
    const prices: Record<string, string> = {};
    for (const p of products) if ('displayPrice' in p) prices[p.id] = p.displayPrice;
    setStoreState({ status: Object.keys(prices).length ? 'ready' : 'unavailable', prices, message: null });
    // anything bought but not yet granted (the app closed mid-purchase) is settled now
    for (const p of await m.getAvailablePurchases()) await settle(p);
  } catch {
    setStoreState({ status: 'unavailable', message: 'The store could not be reached.' });
  }
}

export async function buyProduct(sku: string) {
  const m = load();
  if (!m) return;
  setStoreState({ busy: sku, message: null });
  try {
    await m.requestPurchase({ type: 'in-app', request: { apple: { sku }, google: { skus: [sku] } } });
  } catch (e) {
    setStoreState({ busy: null, message: e instanceof Error ? e.message : 'The purchase did not start.' });
  }
}

/** Bring back one-time packs bought on another phone or before a reinstall. */
export async function restorePurchases() {
  const m = load();
  if (!m) return;
  setStoreState({ busy: 'restore', message: null });
  try {
    const owned = await m.getAvailablePurchases();
    for (const p of owned) await settle(p);
    setStoreState({ busy: null, message: owned.length ? 'Purchases restored.' : 'Nothing to restore.' });
  } catch {
    setStoreState({ busy: null, message: 'The store could not be reached.' });
  }
}

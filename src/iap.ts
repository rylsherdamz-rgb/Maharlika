import { setStoreState } from './products';

/** Web build: there is no store in the browser, so the premium shelf shows as unavailable. */
const NOTE = 'The store opens in the Android and iOS apps.';

export async function initStore() {
  setStoreState({ status: 'unavailable', message: NOTE });
}

export async function buyProduct(_sku: string) {
  setStoreState({ message: NOTE });
}

export async function restorePurchases() {
  setStoreState({ message: NOTE });
}

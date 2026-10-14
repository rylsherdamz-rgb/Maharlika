import { useSyncExternalStore } from 'react';
import { HeroId } from './game/data';

/**
 * The store's products. The ids must match the in-app products created in Google Play Console
 * (and App Store Connect): until they exist there, the store reports them missing and the
 * tindahan shows them as unavailable. Nothing is ever granted without a completed purchase.
 */
export interface ProductDef {
  sku: string;
  name: string;
  desc: string;
  consumable: boolean; // ginto packs can be bought again; the legends pack once
  grant: { ginto?: number; heroes?: HeroId[]; pack?: string };
  icon: 'ui_ginto' | 'ui_ginto_stack' | 'ui_balutan';
}

export const PRODUCTS: ProductDef[] = [
  { sku: 'ginto_100', name: 'Dakot ng Ginto', desc: 'A handful of ginto: 100.', consumable: true, grant: { ginto: 100 }, icon: 'ui_ginto' },
  { sku: 'ginto_550', name: 'Supot ng Ginto', desc: 'A pouch of ginto: 500, and 50 more for the voyage.', consumable: true, grant: { ginto: 550 }, icon: 'ui_ginto_stack' },
  { sku: 'ginto_1200', name: 'Baul ng Ginto', desc: 'A chest of ginto: 1000, and 200 more for the voyage.', consumable: true, grant: { ginto: 1200 }, icon: 'ui_ginto_stack' },
  {
    sku: 'pakete_alamat',
    name: 'Pakete ng Alamat',
    desc: 'The legends pack: Lam-ang and Urduja join your crew, with 300 ginto. Bought once; restorable on a new phone.',
    consumable: false,
    grant: { ginto: 300, heroes: ['lamang', 'urduja'], pack: 'alamat' },
    icon: 'ui_balutan',
  },
];

export type StoreStatus = 'connecting' | 'ready' | 'unavailable';

export interface StoreState {
  status: StoreStatus;
  prices: Record<string, string>; // localized price per sku, for products the store knows
  busy: string | null; // sku being bought, or 'restore'
  message: string | null; // the last outcome, for the tindahan to show
}

let state: StoreState = { status: 'connecting', prices: {}, busy: null, message: null };
const listeners = new Set<() => void>();

export function setStoreState(patch: Partial<StoreState>) {
  state = { ...state, ...patch };
  for (const l of listeners) l();
}

export function useStoreState(): StoreState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

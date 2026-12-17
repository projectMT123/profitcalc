import type { Db } from '../../data/db';
import { getEntitlement, removeEntitlement, saveEntitlement } from '../../data/entitlementsRepo';
import { PREMIUM_SKU } from './config';
import { findPremiumPurchase, hasPendingPremium, type StorePurchase } from './entitlement';

export interface StoreProductInfo {
  displayPrice: string;
  title: string;
}

export type StoreErrorKind = 'cancelled' | 'already-owned' | 'network' | 'unavailable' | 'pending' | 'unknown';

export class StoreError extends Error {
  constructor(
    public readonly kind: StoreErrorKind,
    message: string,
  ) {
    super(message);
    this.name = 'StoreError';
  }
}

/** Platform store abstraction. Implemented with expo-iap in storeAdapter.ts. */
export interface StoreAdapter {
  readonly platform: 'ios' | 'android';
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  fetchProduct(sku: string): Promise<StoreProductInfo | null>;
  /** Starts the native purchase sheet. The outcome arrives via onPurchase / onError. */
  requestPurchase(sku: string): Promise<void>;
  /** Asks the store to sync (iOS) and returns purchases the account owns. */
  restore(): Promise<StorePurchase[]>;
  /** Current owned purchases without forcing a sync / sign-in prompt. */
  ownedPurchases(): Promise<StorePurchase[]>;
  /** iOS: StoreKit 2 on-device JWS verification. Android: Play Billing already verified. */
  isVerified(purchase: StorePurchase): Promise<boolean>;
  finish(purchase: StorePurchase): Promise<void>;
  onPurchase(listener: (p: StorePurchase) => void): () => void;
  onError(listener: (e: StoreError) => void): () => void;
}

export type PremiumStatus = 'unknown' | 'free' | 'pending' | 'premium';

export interface PremiumState {
  status: PremiumStatus;
  product: StoreProductInfo | null;
  busy: boolean;
  lastError: StoreError | null;
}

type Listener = (s: PremiumState) => void;

/**
 * Owns the premium entitlement. The SQLite cache makes premium work offline;
 * the store is the source of truth whenever it can be reached.
 */
export class PremiumController {
  private state: PremiumState = { status: 'unknown', product: null, busy: false, lastError: null };
  private listeners = new Set<Listener>();
  private unsubscribers: (() => void)[] = [];
  private connected = false;

  constructor(
    private readonly db: Db,
    private readonly store: StoreAdapter | null,
    private readonly sku = PREMIUM_SKU,
    private readonly now: () => number = Date.now,
  ) {}

  getState(): PremiumState {
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private set(patch: Partial<PremiumState>) {
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l(this.state);
  }

  /** Loads the cached entitlement immediately, then syncs with the store in the background. */
  async start(): Promise<void> {
    const cached = await getEntitlement(this.db, this.sku);
    this.set({ status: cached ? 'premium' : 'free' });
    if (!this.store) return;

    this.unsubscribers.push(
      this.store.onPurchase((p) => {
        void this.handlePurchase(p);
      }),
      this.store.onError((e) => {
        if (e.kind === 'already-owned') {
          void this.restore();
          return;
        }
        this.set({ busy: false, lastError: e.kind === 'cancelled' ? null : e });
      }),
    );

    try {
      await this.store.connect();
      this.connected = true;
      const product = await this.store.fetchProduct(this.sku);
      this.set({ product });
      await this.reconcile(await this.store.ownedPurchases());
    } catch {
      // Offline or store unavailable: keep the cached state.
    }
  }

  async stop(): Promise<void> {
    for (const u of this.unsubscribers) u();
    this.unsubscribers = [];
    if (this.connected && this.store) await this.store.disconnect().catch(() => undefined);
    this.connected = false;
  }

  async purchase(): Promise<void> {
    if (!this.store) {
      this.set({ lastError: new StoreError('unavailable', 'In-app purchases are not available on this device.') });
      return;
    }
    this.set({ busy: true, lastError: null });
    try {
      if (!this.connected) {
        await this.store.connect();
        this.connected = true;
      }
      await this.store.requestPurchase(this.sku);
    } catch (e) {
      this.set({ busy: false, lastError: toStoreError(e) });
    }
  }

  /** Returns true if premium is owned after restoring. */
  async restore(): Promise<boolean> {
    if (!this.store) {
      this.set({ lastError: new StoreError('unavailable', 'In-app purchases are not available on this device.') });
      return false;
    }
    this.set({ busy: true, lastError: null });
    try {
      if (!this.connected) {
        await this.store.connect();
        this.connected = true;
      }
      await this.reconcile(await this.store.restore());
      this.set({ busy: false });
      return this.state.status === 'premium';
    } catch (e) {
      this.set({ busy: false, lastError: toStoreError(e) });
      return false;
    }
  }

  clearError() {
    this.set({ lastError: null });
  }

  /** Handles a purchase event from the store listener. */
  async handlePurchase(p: StorePurchase): Promise<void> {
    if (p.productId !== this.sku || !this.store) return;
    if (p.purchaseState === 'pending') {
      this.set({ status: this.state.status === 'premium' ? 'premium' : 'pending', busy: false });
      return;
    }
    if (p.purchaseState !== 'purchased') return;
    try {
      if (!(await this.store.isVerified(p))) {
        this.set({ busy: false, lastError: new StoreError('unknown', 'The purchase could not be verified.') });
        return;
      }
      await this.grant(p);
      // Finish only after the entitlement is stored, so a crash replays the transaction.
      await this.store.finish(p);
      this.set({ busy: false });
    } catch (e) {
      this.set({ busy: false, lastError: toStoreError(e) });
    }
  }

  /**
   * Aligns the cache with the purchases the store reports. Only a successful
   * store query can revoke premium (e.g. after a refund).
   */
  private async reconcile(purchases: StorePurchase[]): Promise<void> {
    const owned = findPremiumPurchase(purchases, this.sku);
    if (owned && this.store && (await this.store.isVerified(owned))) {
      await this.grant(owned);
      await this.store.finish(owned).catch(() => undefined);
      return;
    }
    if (hasPendingPremium(purchases, this.sku)) {
      await removeEntitlement(this.db, this.sku);
      this.set({ status: 'pending' });
      return;
    }
    await removeEntitlement(this.db, this.sku);
    this.set({ status: 'free' });
  }

  private async grant(p: StorePurchase): Promise<void> {
    await saveEntitlement(this.db, {
      sku: this.sku,
      platform: this.store?.platform ?? 'unknown',
      transactionId: p.transactionId ?? null,
      purchaseToken: p.purchaseToken ?? null,
      purchasedAt: p.transactionDate,
      updatedAt: this.now(),
    });
    this.set({ status: 'premium', lastError: null });
  }
}

export function toStoreError(e: unknown): StoreError {
  if (e instanceof StoreError) return e;
  const message = e instanceof Error ? e.message : 'Something went wrong with the store.';
  return new StoreError('unknown', message);
}

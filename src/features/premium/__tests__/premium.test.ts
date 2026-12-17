/**
 * @jest-environment node
 */
import { createTestDb } from '../../../data/__tests__/testDb';
import { getEntitlement } from '../../../data/entitlementsRepo';
import { migrate } from '../../../data/migrations';
import { PremiumController, StoreError, type StoreAdapter } from '../controller';
import { findPremiumPurchase, hasPendingPremium, type StorePurchase } from '../entitlement';

const SKU = 'profitcalc_premium';
const bought = (over: Partial<StorePurchase> = {}): StorePurchase => ({
  productId: SKU,
  purchaseState: 'purchased',
  transactionId: 't1',
  transactionDate: 10,
  ...over,
});

describe('entitlement rules', () => {
  it('grants only purchased, unrevoked purchases of the premium sku', () => {
    expect(findPremiumPurchase([bought()], SKU)).not.toBeNull();
    expect(findPremiumPurchase([bought({ purchaseState: 'pending' })], SKU)).toBeNull();
    expect(findPremiumPurchase([bought({ revocationDateIOS: 5 })], SKU)).toBeNull();
    expect(findPremiumPurchase([bought({ productId: 'other' })], SKU)).toBeNull();
    expect(findPremiumPurchase([], SKU)).toBeNull();
  });

  it('picks the latest purchase', () => {
    const p = findPremiumPurchase([bought({ transactionId: 'a', transactionDate: 1 }), bought({ transactionId: 'b', transactionDate: 9 })], SKU);
    expect(p?.transactionId).toBe('b');
  });

  it('detects pending purchases', () => {
    expect(hasPendingPremium([bought({ purchaseState: 'pending' })], SKU)).toBe(true);
    expect(hasPendingPremium([bought()], SKU)).toBe(false);
  });
});

class FakeStore implements StoreAdapter {
  platform = 'ios' as const;
  owned: StorePurchase[] = [];
  restorable: StorePurchase[] = [];
  verified = true;
  failConnect = false;
  finished: StorePurchase[] = [];
  purchaseListeners: ((p: StorePurchase) => void)[] = [];
  errorListeners: ((e: StoreError) => void)[] = [];
  requested: string[] = [];

  async connect() {
    if (this.failConnect) throw new StoreError('network', 'offline');
  }
  async disconnect() {}
  async fetchProduct() {
    return { displayPrice: '$3.99', title: 'Premium' };
  }
  async requestPurchase(sku: string) {
    this.requested.push(sku);
  }
  async restore() {
    return this.restorable;
  }
  async ownedPurchases() {
    return this.owned;
  }
  async isVerified() {
    return this.verified;
  }
  async finish(p: StorePurchase) {
    this.finished.push(p);
  }
  onPurchase(l: (p: StorePurchase) => void) {
    this.purchaseListeners.push(l);
    return () => undefined;
  }
  onError(l: (e: StoreError) => void) {
    this.errorListeners.push(l);
    return () => undefined;
  }
}

async function setup(store: FakeStore | null = new FakeStore()) {
  const db = createTestDb();
  await migrate(db);
  const c = new PremiumController(db, store, SKU, () => 1000);
  return { db, c, store };
}

const flush = () => new Promise((r) => setImmediate(r));

describe('PremiumController', () => {
  it('starts free with no purchases and loads the store price', async () => {
    const { c } = await setup();
    await c.start();
    expect(c.getState().status).toBe('free');
    expect(c.getState().product?.displayPrice).toBe('$3.99');
  });

  it('grants premium on a verified purchase, stores it, then finishes the transaction', async () => {
    const { c, db, store } = await setup();
    await c.start();
    await c.purchase();
    expect(store!.requested).toEqual([SKU]);
    expect(c.getState().busy).toBe(true);
    store!.purchaseListeners[0]!(bought());
    await flush();
    expect(c.getState().status).toBe('premium');
    expect(c.getState().busy).toBe(false);
    expect((await getEntitlement(db, SKU))?.transactionId).toBe('t1');
    expect(store!.finished).toHaveLength(1);
  });

  it('does not grant or finish an unverified purchase', async () => {
    const store = new FakeStore();
    store.verified = false;
    const { c } = await setup(store);
    await c.start();
    await c.handlePurchase(bought());
    expect(c.getState().status).toBe('free');
    expect(c.getState().lastError).not.toBeNull();
    expect(store.finished).toHaveLength(0);
  });

  it('shows pending for deferred payments without granting', async () => {
    const { c } = await setup();
    await c.start();
    await c.handlePurchase(bought({ purchaseState: 'pending' }));
    expect(c.getState().status).toBe('pending');
  });

  it('keeps cached premium when the store is unreachable', async () => {
    const store = new FakeStore();
    store.owned = [bought()];
    const first = await setup(store);
    await first.c.start();
    expect(first.c.getState().status).toBe('premium');

    const offline = new FakeStore();
    offline.failConnect = true;
    const c2 = new PremiumController(first.db, offline, SKU);
    await c2.start();
    expect(c2.getState().status).toBe('premium');
  });

  it('revokes cached premium when the store reports it is gone (refund)', async () => {
    const store = new FakeStore();
    store.owned = [bought()];
    const { c, db } = await setup(store);
    await c.start();
    store.owned = [bought({ revocationDateIOS: 99 })];
    const c2 = new PremiumController(db, store, SKU);
    await c2.start();
    expect(c2.getState().status).toBe('free');
  });

  it('restores purchases', async () => {
    const store = new FakeStore();
    const { c } = await setup(store);
    await c.start();
    store.restorable = [bought()];
    expect(await c.restore()).toBe(true);
    expect(c.getState().status).toBe('premium');
  });

  it('restore with nothing to restore stays free', async () => {
    const { c } = await setup();
    await c.start();
    expect(await c.restore()).toBe(false);
    expect(c.getState().status).toBe('free');
  });

  it('ignores user cancellation and restores on already-owned', async () => {
    const store = new FakeStore();
    const { c } = await setup(store);
    await c.start();
    await c.purchase();
    store.errorListeners[0]!(new StoreError('cancelled', 'x'));
    expect(c.getState().lastError).toBeNull();
    expect(c.getState().busy).toBe(false);
    store.restorable = [bought()];
    store.errorListeners[0]!(new StoreError('already-owned', 'x'));
    await flush();
    await flush();
    expect(c.getState().status).toBe('premium');
  });

  it('reports purchases as unavailable without a store (web, tests)', async () => {
    const { c } = await setup(null);
    await c.start();
    await c.purchase();
    expect(c.getState().lastError?.kind).toBe('unavailable');
  });

  it('ignores events for other products', async () => {
    const { c } = await setup();
    await c.start();
    await c.handlePurchase(bought({ productId: 'something_else' }));
    expect(c.getState().status).toBe('free');
  });
});

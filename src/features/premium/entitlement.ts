/** The subset of a store purchase that entitlement logic needs. */
export interface StorePurchase {
  productId: string;
  purchaseState: 'pending' | 'purchased' | 'unknown';
  transactionId?: string | null;
  purchaseToken?: string | null;
  transactionDate: number;
  /** iOS: set when Apple refunded or revoked the transaction. */
  revocationDateIOS?: number | null;
}

/** Returns the purchase that grants premium, or null. Pending or revoked purchases never grant it. */
export function findPremiumPurchase<T extends StorePurchase>(purchases: readonly T[], sku: string): T | null {
  const owned = purchases.filter(
    (p) => p.productId === sku && p.purchaseState === 'purchased' && !p.revocationDateIOS,
  );
  if (owned.length === 0) return null;
  return owned.reduce((a, b) => (b.transactionDate > a.transactionDate ? b : a));
}

export function hasPendingPremium(purchases: readonly StorePurchase[], sku: string): boolean {
  return purchases.some((p) => p.productId === sku && p.purchaseState === 'pending');
}

/** Store product id. Must match App Store Connect and Google Play Console exactly. */
export const PREMIUM_SKU = 'profitcalc_premium';

/** Shown only if the store price cannot be loaded (e.g. offline). */
export const PREMIUM_FALLBACK_PRICE = '$3.99';

export const FREE_LIMITS = {
  savedProducts: 5,
  historyEntries: 20,
} as const;

export type PremiumFeature =
  | 'unlimitedProducts'
  | 'unlimitedHistory'
  | 'discountSimulator'
  | 'targetPrice'
  | 'roas'
  | 'comparison'
  | 'export';

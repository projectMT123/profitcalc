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

export const PREMIUM_FEATURE_COPY: Record<PremiumFeature, { title: string; body: string }> = {
  unlimitedProducts: { title: 'Unlimited saved products', body: `Free keeps up to ${FREE_LIMITS.savedProducts}.` },
  unlimitedHistory: { title: 'Full calculation history', body: `Free keeps the last ${FREE_LIMITS.historyEntries}.` },
  discountSimulator: { title: 'Discount simulator', body: 'See how every discount level hits your profit and the sales lift you need.' },
  targetPrice: { title: 'Target margin pricing', body: 'Get the exact price for the margin or markup you want, after all fees.' },
  roas: { title: 'Contribution margin and ROAS', body: 'Know your break-even ROAS, max CPA and target ROAS before you spend on ads.' },
  comparison: { title: 'Product comparison', body: 'Compare products side by side and spot the most profitable ones.' },
  export: { title: 'CSV and PDF export', body: 'Share reports with your accountant or team.' },
};

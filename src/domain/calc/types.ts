import type { Decimal, DecimalInput } from './decimal';

export type FeeBase = 'gross' | 'net';

/**
 * Per-unit inputs for one product. Money values are in the product's currency.
 * Costs are entered excluding reclaimable VAT. Percentages are entered as
 * percentages (18 = 18%).
 */
export interface CalcInput {
  sellingPrice: DecimalInput;
  priceIncludesVat: boolean;
  vatRatePercent: DecimalInput;
  productCost: DecimalInput;
  shippingCost: DecimalInput;
  packagingCost: DecimalInput;
  advertisingCost: DecimalInput;
  otherCosts: DecimalInput;
  paymentFeePercent: DecimalInput;
  paymentFeeFixed: DecimalInput;
  marketplaceFeePercent: DecimalInput;
  marketplaceFeeFixed: DecimalInput;
  /** Which price the percentage fees are charged on. Most marketplaces charge on gross. */
  feeBase: FeeBase;
  discountPercent: DecimalInput;
}

export interface CalcResult {
  /** Entered price before discount, excluding VAT. */
  listPriceNet: Decimal;
  /** Entered price before discount, including VAT. */
  listPriceGross: Decimal;
  discountAmountGross: Decimal;
  /** Price the customer pays, including VAT. */
  grossRevenue: Decimal;
  /** Revenue the seller keeps before costs (excluding VAT). */
  netRevenue: Decimal;
  vatAmount: Decimal;
  marketplaceFee: Decimal;
  paymentFee: Decimal;
  totalFees: Decimal;
  /** All costs except advertising. */
  variableCosts: Decimal;
  totalCosts: Decimal;
  contributionMargin: Decimal;
  /** Contribution margin / net revenue. Null when net revenue is zero. */
  contributionMarginRatio: Decimal | null;
  profit: Decimal;
  /** Profit / net revenue (rate, 0.25 = 25%). Null when net revenue is zero. */
  margin: Decimal | null;
  /** Profit / total costs (rate). Null when total costs are zero. */
  markup: Decimal | null;
  /** Revenue basis used for ROAS (gross by default) divided by contribution margin. */
  breakEvenRoas: Decimal | null;
  /** 1 / break-even ROAS, as a rate. */
  breakEvenAcos: Decimal | null;
  /** Net (ex-VAT, after discount) price at which profit is exactly zero. */
  breakEvenPriceNet: Decimal | null;
  breakEvenPriceGross: Decimal | null;
  isProfitable: boolean;
}

export type RoasRevenueBasis = 'gross' | 'net';

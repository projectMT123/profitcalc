import {
  Decimal,
  ONE,
  ZERO,
  pct,
  safeDiv,
  sum,
  toDecimal,
} from './decimal';
import type { CalcInput, CalcResult, RoasRevenueBasis } from './types';

export class CalcInputError extends Error {
  constructor(
    public readonly field: keyof CalcInput,
    message: string,
  ) {
    super(message);
    this.name = 'CalcInputError';
  }
}

/** Parsed, validated inputs with rates as fractions. */
export interface NormalizedInput {
  sellingPrice: Decimal;
  priceIncludesVat: boolean;
  vatRate: Decimal;
  productCost: Decimal;
  shippingCost: Decimal;
  packagingCost: Decimal;
  advertisingCost: Decimal;
  otherCosts: Decimal;
  paymentFeeRate: Decimal;
  paymentFeeFixed: Decimal;
  marketplaceFeeRate: Decimal;
  marketplaceFeeFixed: Decimal;
  feeBase: CalcInput['feeBase'];
  discountRate: Decimal;
}

const NON_NEGATIVE_FIELDS = [
  'sellingPrice',
  'vatRatePercent',
  'productCost',
  'shippingCost',
  'packagingCost',
  'advertisingCost',
  'otherCosts',
  'paymentFeePercent',
  'paymentFeeFixed',
  'marketplaceFeePercent',
  'marketplaceFeeFixed',
  'discountPercent',
] as const satisfies readonly (keyof CalcInput)[];

const PERCENT_FIELDS_MAX_100 = [
  'paymentFeePercent',
  'marketplaceFeePercent',
  'discountPercent',
] as const satisfies readonly (keyof CalcInput)[];

function parseField(input: CalcInput, field: (typeof NON_NEGATIVE_FIELDS)[number]): Decimal {
  let value: Decimal;
  try {
    value = toDecimal(input[field]);
  } catch {
    throw new CalcInputError(field, `${field} is not a valid number`);
  }
  if (value.isNegative() && !value.isZero()) {
    throw new CalcInputError(field, `${field} cannot be negative`);
  }
  return value;
}

export function normalizeInput(input: CalcInput): NormalizedInput {
  const v = Object.fromEntries(
    NON_NEGATIVE_FIELDS.map((f) => [f, parseField(input, f)]),
  ) as Record<(typeof NON_NEGATIVE_FIELDS)[number], Decimal>;

  for (const f of PERCENT_FIELDS_MAX_100) {
    if (v[f].gt(100)) throw new CalcInputError(f, `${f} cannot exceed 100%`);
  }
  if (v.vatRatePercent.gt(100)) {
    throw new CalcInputError('vatRatePercent', 'VAT rate cannot exceed 100%');
  }

  return {
    sellingPrice: v.sellingPrice,
    priceIncludesVat: input.priceIncludesVat,
    vatRate: pct(v.vatRatePercent),
    productCost: v.productCost,
    shippingCost: v.shippingCost,
    packagingCost: v.packagingCost,
    advertisingCost: v.advertisingCost,
    otherCosts: v.otherCosts,
    paymentFeeRate: pct(v.paymentFeePercent),
    paymentFeeFixed: v.paymentFeeFixed,
    marketplaceFeeRate: pct(v.marketplaceFeePercent),
    marketplaceFeeFixed: v.marketplaceFeeFixed,
    feeBase: input.feeBase,
    discountRate: pct(v.discountPercent),
  };
}

export function netFromGross(gross: Decimal, vatRate: Decimal): Decimal {
  return gross.div(ONE.add(vatRate));
}

export function grossFromNet(net: Decimal, vatRate: Decimal): Decimal {
  return net.mul(ONE.add(vatRate));
}

/** Fixed per-unit costs that do not scale with price (advertising optional). */
export function fixedUnitCosts(n: NormalizedInput, includeAdvertising: boolean): Decimal {
  return sum([
    n.productCost,
    n.shippingCost,
    n.packagingCost,
    n.otherCosts,
    n.paymentFeeFixed,
    n.marketplaceFeeFixed,
    includeAdvertising ? n.advertisingCost : ZERO,
  ]);
}

/**
 * Effective percentage-fee rate expressed against the NET (ex-VAT) price.
 * If fees are charged on the gross price, each unit of net price incurs
 * rate × (1 + VAT) in fees.
 */
export function effectiveFeeRateOnNet(n: NormalizedInput): Decimal {
  const rate = n.paymentFeeRate.add(n.marketplaceFeeRate);
  return n.feeBase === 'gross' ? rate.mul(ONE.add(n.vatRate)) : rate;
}

export interface CalcOptions {
  roasRevenueBasis?: RoasRevenueBasis;
}

export function calculateNormalized(n: NormalizedInput, options: CalcOptions = {}): CalcResult {
  const roasBasis = options.roasRevenueBasis ?? 'gross';

  const listPriceNet = n.priceIncludesVat ? netFromGross(n.sellingPrice, n.vatRate) : n.sellingPrice;
  const listPriceGross = n.priceIncludesVat ? n.sellingPrice : grossFromNet(n.sellingPrice, n.vatRate);

  const netRevenue = listPriceNet.mul(ONE.sub(n.discountRate));
  const grossRevenue = grossFromNet(netRevenue, n.vatRate);
  const discountAmountGross = listPriceGross.sub(grossRevenue);
  const vatAmount = grossRevenue.sub(netRevenue);

  const feeBaseAmount = n.feeBase === 'gross' ? grossRevenue : netRevenue;
  const marketplaceFee = feeBaseAmount.mul(n.marketplaceFeeRate).add(n.marketplaceFeeFixed);
  const paymentFee = feeBaseAmount.mul(n.paymentFeeRate).add(n.paymentFeeFixed);
  const totalFees = marketplaceFee.add(paymentFee);

  const variableCosts = sum([n.productCost, n.shippingCost, n.packagingCost, n.otherCosts, totalFees]);
  const totalCosts = variableCosts.add(n.advertisingCost);

  const contributionMargin = netRevenue.sub(variableCosts);
  const profit = contributionMargin.sub(n.advertisingCost);

  const roasRevenue = roasBasis === 'gross' ? grossRevenue : netRevenue;
  const breakEvenRoas = contributionMargin.gt(0) ? roasRevenue.div(contributionMargin) : null;

  const breakEvenPriceNet = requiredNetPrice(n, ZERO, true);

  return {
    listPriceNet,
    listPriceGross,
    discountAmountGross,
    grossRevenue,
    netRevenue,
    vatAmount,
    marketplaceFee,
    paymentFee,
    totalFees,
    variableCosts,
    totalCosts,
    contributionMargin,
    contributionMarginRatio: safeDiv(contributionMargin, netRevenue),
    profit,
    margin: safeDiv(profit, netRevenue),
    markup: safeDiv(profit, totalCosts),
    breakEvenRoas,
    breakEvenAcos: breakEvenRoas ? ONE.div(breakEvenRoas) : null,
    breakEvenPriceNet,
    breakEvenPriceGross: breakEvenPriceNet ? grossFromNet(breakEvenPriceNet, n.vatRate) : null,
    isProfitable: profit.gt(0),
  };
}

/**
 * Net price (after discount, excluding VAT) that yields the given margin
 * (rate) on net revenue. Returns null when no finite price achieves it,
 * i.e. when percentage fees plus the target margin consume 100% or more of price.
 */
export function requiredNetPrice(
  n: NormalizedInput,
  targetMarginRate: Decimal,
  includeAdvertising: boolean,
): Decimal | null {
  const k = effectiveFeeRateOnNet(n);
  const denominator = ONE.sub(k).sub(targetMarginRate);
  if (denominator.lte(0)) return null;
  return fixedUnitCosts(n, includeAdvertising).div(denominator);
}

export function calculate(input: CalcInput, options: CalcOptions = {}): CalcResult {
  return calculateNormalized(normalizeInput(input), options);
}

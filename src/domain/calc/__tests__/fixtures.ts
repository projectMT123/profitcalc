import type { CalcInput } from '../types';

export const zeroInput: CalcInput = {
  sellingPrice: 0,
  priceIncludesVat: false,
  vatRatePercent: 0,
  productCost: 0,
  shippingCost: 0,
  packagingCost: 0,
  advertisingCost: 0,
  otherCosts: 0,
  paymentFeePercent: 0,
  paymentFeeFixed: 0,
  marketplaceFeePercent: 0,
  marketplaceFeeFixed: 0,
  feeBase: 'gross',
  discountPercent: 0,
};

export const make = (overrides: Partial<CalcInput>): CalcInput => ({ ...zeroInput, ...overrides });

/**
 * Worked example (hand calculated):
 * gross 118 incl. 18% VAT → net 100, VAT 18
 * marketplace 10% of 118 + 0.50 = 12.30, payment 2% of 118 + 0.30 = 2.66 → fees 14.96
 * variable = 50 + 5 + 1 + 14.96 = 70.96, contribution = 29.04, ads 4 → profit 25.04
 */
export const fullExample: CalcInput = make({
  sellingPrice: '118',
  priceIncludesVat: true,
  vatRatePercent: '18',
  productCost: '50',
  shippingCost: '5',
  packagingCost: '1',
  advertisingCost: '4',
  paymentFeePercent: '2',
  paymentFeeFixed: '0.30',
  marketplaceFeePercent: '10',
  marketplaceFeeFixed: '0.50',
});

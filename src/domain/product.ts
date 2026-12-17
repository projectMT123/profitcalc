import { z } from 'zod';
import { tryDecimal } from './calc/decimal';
import type { CalcInput, FeeBase } from './calc/types';
import { CURRENCIES, DEFAULT_CURRENCY, type CurrencyCode } from './currency';

const codes = CURRENCIES.map((c) => c.code) as [CurrencyCode, ...CurrencyCode[]];

/**
 * Validation messages are codes, translated by the UI (see i18n `errors`).
 */
export type FieldErrorCode = 'invalidNumber' | 'negative' | 'percentRange' | 'tooLong' | 'invalid';

/** A decimal kept as its exact string form. Empty means zero. */
export const decimalString = z
  .string()
  .max(32, { message: 'tooLong' })
  .refine((v) => v.trim() === '' || tryDecimal(v) !== null, { message: 'invalidNumber' });

export const nonNegativeDecimalString = decimalString.refine(
  (v) => {
    const d = tryDecimal(v);
    return d === null || !d.isNegative() || d.isZero();
  },
  { message: 'negative' },
);

export const percentString = nonNegativeDecimalString.refine(
  (v) => {
    const d = tryDecimal(v);
    return d === null || d.lte(100);
  },
  { message: 'percentRange' },
);

export const productFieldsSchema = z.object({
  name: z.string().trim().max(120, { message: 'tooLong' }),
  sku: z.string().trim().max(64, { message: 'tooLong' }),
  notes: z.string().max(1000, { message: 'tooLong' }),
  currency: z.enum(codes),
  sellingPrice: nonNegativeDecimalString,
  priceIncludesVat: z.boolean(),
  vatRatePercent: percentString,
  productCost: nonNegativeDecimalString,
  shippingCost: nonNegativeDecimalString,
  packagingCost: nonNegativeDecimalString,
  advertisingCost: nonNegativeDecimalString,
  otherCosts: nonNegativeDecimalString,
  paymentFeePercent: percentString,
  paymentFeeFixed: nonNegativeDecimalString,
  marketplaceFeePercent: percentString,
  marketplaceFeeFixed: nonNegativeDecimalString,
  feeBase: z.enum(['gross', 'net']),
  discountPercent: percentString,
});

export type ProductFields = z.infer<typeof productFieldsSchema>;

export const productSchema = productFieldsSchema.extend({
  id: z.string().min(1).max(64),
  createdAt: z.number().int().nonnegative(),
  updatedAt: z.number().int().nonnegative(),
});

export type Product = z.infer<typeof productSchema>;

export type NumericField = Exclude<
  keyof ProductFields,
  'name' | 'sku' | 'notes' | 'currency' | 'priceIncludesVat' | 'feeBase'
>;

export interface ProductDefaults {
  currency: CurrencyCode;
  vatRatePercent: string;
  priceIncludesVat: boolean;
  feeBase: FeeBase;
}

export const FACTORY_DEFAULTS: ProductDefaults = {
  currency: DEFAULT_CURRENCY,
  vatRatePercent: '18',
  priceIncludesVat: true,
  feeBase: 'gross',
};

export function emptyProductFields(defaults: ProductDefaults = FACTORY_DEFAULTS): ProductFields {
  return {
    name: '',
    sku: '',
    notes: '',
    currency: defaults.currency,
    sellingPrice: '',
    priceIncludesVat: defaults.priceIncludesVat,
    vatRatePercent: defaults.vatRatePercent,
    productCost: '',
    shippingCost: '',
    packagingCost: '',
    advertisingCost: '',
    otherCosts: '',
    paymentFeePercent: '',
    paymentFeeFixed: '',
    marketplaceFeePercent: '',
    marketplaceFeeFixed: '',
    feeBase: defaults.feeBase,
    discountPercent: '',
  };
}

export function toCalcInput(p: ProductFields): CalcInput {
  return {
    sellingPrice: p.sellingPrice,
    priceIncludesVat: p.priceIncludesVat,
    vatRatePercent: p.vatRatePercent,
    productCost: p.productCost,
    shippingCost: p.shippingCost,
    packagingCost: p.packagingCost,
    advertisingCost: p.advertisingCost,
    otherCosts: p.otherCosts,
    paymentFeePercent: p.paymentFeePercent,
    paymentFeeFixed: p.paymentFeeFixed,
    marketplaceFeePercent: p.marketplaceFeePercent,
    marketplaceFeeFixed: p.marketplaceFeeFixed,
    feeBase: p.feeBase,
    discountPercent: p.discountPercent,
  };
}

export type FieldErrors = Partial<Record<keyof ProductFields, FieldErrorCode>>;

export function validateFields(p: ProductFields): FieldErrors {
  const parsed = productFieldsSchema.safeParse(p);
  if (parsed.success) return {};
  const errors: FieldErrors = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string' && !(key in errors)) {
      errors[key as keyof ProductFields] = toCode(issue.message);
    }
  }
  return errors;
}

const CODES: readonly FieldErrorCode[] = ['invalidNumber', 'negative', 'percentRange', 'tooLong', 'invalid'];

function toCode(message: string): FieldErrorCode {
  return (CODES as readonly string[]).includes(message) ? (message as FieldErrorCode) : 'invalid';
}

/** Random, collision-resistant id that does not need a native crypto module. */
export function newId(): string {
  const time = Date.now().toString(36);
  let rand = '';
  for (let i = 0; i < 12; i += 1) rand += Math.floor(Math.random() * 36).toString(36);
  return `${time}-${rand}`;
}

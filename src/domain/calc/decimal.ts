import DecimalBase from 'decimal.js';

/**
 * Isolated Decimal constructor so global configuration elsewhere can never
 * change calculation precision or rounding.
 */
export const Decimal = DecimalBase.clone({
  precision: 40,
  rounding: DecimalBase.ROUND_HALF_UP,
  toExpNeg: -30,
  toExpPos: 40,
});
// eslint-disable-next-line @typescript-eslint/no-redeclare -- value + type pair, like a class
export type Decimal = InstanceType<typeof Decimal>;

export type DecimalInput = string | number | Decimal;

export const ZERO = new Decimal(0);
export const ONE = new Decimal(1);
export const HUNDRED = new Decimal(100);

/** Strictly parses user/stored input. Accepts "," as decimal separator. Throws on garbage. */
export function toDecimal(value: DecimalInput): Decimal {
  if (value instanceof Decimal) return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new RangeError(`Not a finite number: ${value}`);
    return new Decimal(value);
  }
  const normalized = normalizeNumericString(value);
  if (normalized === '') return ZERO;
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) {
    throw new RangeError(`Not a valid number: "${value}"`);
  }
  return new Decimal(normalized);
}

/** Like toDecimal but returns null instead of throwing. */
export function tryDecimal(value: DecimalInput | null | undefined): Decimal | null {
  if (value === null || value === undefined) return null;
  try {
    return toDecimal(value);
  } catch {
    return null;
  }
}

export function normalizeNumericString(value: string): string {
  let s = value.trim().replace(/[\s\u00A0\u202F']/g, '');
  if (s === '' || s === '-') return s === '-' ? '-' : '';
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  if (lastComma !== -1 && lastDot !== -1) {
    // Whichever separator comes last is the decimal separator; the other groups thousands.
    if (lastComma > lastDot) s = s.replace(/\./g, '').replace(',', '.');
    else s = s.replace(/,/g, '');
  } else if (lastComma !== -1) {
    const commas = s.split(',').length - 1;
    s = commas === 1 ? s.replace(',', '.') : s.replace(/,/g, '');
  }
  if (s.endsWith('.')) s = s.slice(0, -1);
  if (s.startsWith('.')) s = `0${s}`;
  if (s.startsWith('-.')) s = `-0${s.slice(1)}`;
  return s;
}

/** Converts a percentage (e.g. 18) to a rate (0.18). */
export function pct(value: DecimalInput): Decimal {
  return toDecimal(value).div(HUNDRED);
}

/** Converts a rate (0.18) to a percentage (18). */
export function toPercent(rate: Decimal): Decimal {
  return rate.mul(HUNDRED);
}

export function sum(values: readonly Decimal[]): Decimal {
  return values.reduce<Decimal>((acc, v) => acc.add(v), ZERO);
}

/** Division that yields null instead of Infinity/NaN when the divisor is zero. */
export function safeDiv(numerator: Decimal, denominator: Decimal): Decimal | null {
  if (denominator.isZero()) return null;
  return numerator.div(denominator);
}

/** Rounds for display/export only. */
export function roundMoney(value: Decimal, decimals = 2): Decimal {
  return value.toDecimalPlaces(decimals, Decimal.ROUND_HALF_UP);
}

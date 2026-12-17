import { Decimal, roundMoney } from './calc/decimal';

export interface CurrencyInfo {
  code: string;
  name: string;
  symbol: string;
  /** Minor unit digits used for display. */
  decimals: number;
  /** Whether the symbol goes after the amount (e.g. "100 ден."). */
  symbolAfter: boolean;
}

export const CURRENCIES = [
  { code: 'MKD', name: 'Macedonian denar', symbol: 'ден', decimals: 2, symbolAfter: true },
  { code: 'EUR', name: 'Euro', symbol: '€', decimals: 2, symbolAfter: false },
  { code: 'USD', name: 'US dollar', symbol: '$', decimals: 2, symbolAfter: false },
  { code: 'GBP', name: 'British pound', symbol: '£', decimals: 2, symbolAfter: false },
  { code: 'CHF', name: 'Swiss franc', symbol: 'CHF', decimals: 2, symbolAfter: false },
  { code: 'RSD', name: 'Serbian dinar', symbol: 'RSD', decimals: 2, symbolAfter: true },
  { code: 'BGN', name: 'Bulgarian lev', symbol: 'лв', decimals: 2, symbolAfter: true },
  { code: 'ALL', name: 'Albanian lek', symbol: 'L', decimals: 2, symbolAfter: true },
  { code: 'RON', name: 'Romanian leu', symbol: 'lei', decimals: 2, symbolAfter: true },
  { code: 'TRY', name: 'Turkish lira', symbol: '₺', decimals: 2, symbolAfter: false },
  { code: 'PLN', name: 'Polish złoty', symbol: 'zł', decimals: 2, symbolAfter: true },
  { code: 'CZK', name: 'Czech koruna', symbol: 'Kč', decimals: 2, symbolAfter: true },
  { code: 'HUF', name: 'Hungarian forint', symbol: 'Ft', decimals: 0, symbolAfter: true },
  { code: 'SEK', name: 'Swedish krona', symbol: 'kr', decimals: 2, symbolAfter: true },
  { code: 'NOK', name: 'Norwegian krone', symbol: 'kr', decimals: 2, symbolAfter: true },
  { code: 'DKK', name: 'Danish krone', symbol: 'kr', decimals: 2, symbolAfter: true },
  { code: 'CAD', name: 'Canadian dollar', symbol: 'CA$', decimals: 2, symbolAfter: false },
  { code: 'AUD', name: 'Australian dollar', symbol: 'A$', decimals: 2, symbolAfter: false },
  { code: 'JPY', name: 'Japanese yen', symbol: '¥', decimals: 0, symbolAfter: false },
  { code: 'INR', name: 'Indian rupee', symbol: '₹', decimals: 2, symbolAfter: false },
] as const satisfies readonly CurrencyInfo[];

export type CurrencyCode = (typeof CURRENCIES)[number]['code'];

export const DEFAULT_CURRENCY: CurrencyCode = 'MKD';

const BY_CODE: ReadonlyMap<string, CurrencyInfo> = new Map(CURRENCIES.map((c) => [c.code, c]));

export function isCurrencyCode(code: string): code is CurrencyCode {
  return BY_CODE.has(code);
}

export function getCurrency(code: string): CurrencyInfo {
  return BY_CODE.get(code) ?? BY_CODE.get(DEFAULT_CURRENCY)!;
}

export interface FormatOptions {
  /** Decimal/grouping separator style. */
  style?: NumberStyle;
  showSymbol?: boolean;
}

/** "1,234.56" (dot) or "1.234,56" (comma). Users in MK commonly prefer comma. */
export type NumberStyle = 'dot' | 'comma';

export function formatNumber(value: Decimal, decimals: number, style: NumberStyle = 'dot'): string {
  const rounded = roundMoney(value, decimals);
  const negative = rounded.isNegative() && !rounded.isZero();
  const [intPart = '0', fracPart] = rounded.abs().toFixed(decimals).split('.');
  const group = style === 'dot' ? ',' : '.';
  const decimalSep = style === 'dot' ? '.' : ',';
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, group);
  return `${negative ? '−' : ''}${grouped}${fracPart ? decimalSep + fracPart : ''}`;
}

export function formatMoney(value: Decimal, currencyCode: string, options: FormatOptions = {}): string {
  const c = getCurrency(currencyCode);
  const n = formatNumber(value, c.decimals, options.style);
  if (options.showSymbol === false) return n;
  if (c.symbolAfter) return `${n} ${c.symbol}`;
  return n.startsWith('−') ? `−${c.symbol}${n.slice(1)}` : `${c.symbol}${n}`;
}

/** Formats a rate (0.255) as "25.5%". */
export function formatPercent(rate: Decimal | null, style: NumberStyle = 'dot', decimals = 1): string {
  if (rate === null) return '—';
  return `${formatNumber(rate.mul(100), decimals, style)}%`;
}

/** Formats a ratio such as ROAS: "4.06×". */
export function formatRatio(value: Decimal | null, style: NumberStyle = 'dot'): string {
  if (value === null) return '—';
  return `${formatNumber(value, 2, style)}×`;
}

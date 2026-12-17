import { z } from 'zod';
import { CURRENCIES, DEFAULT_CURRENCY, type CurrencyCode } from './currency';
import { percentString, type ProductDefaults } from './product';

const codes = CURRENCIES.map((c) => c.code) as [CurrencyCode, ...CurrencyCode[]];

export const settingsSchema = z.object({
  language: z.enum(['system', 'en', 'mk']),
  themeMode: z.enum(['system', 'light', 'dark']),
  defaultCurrency: z.enum(codes),
  defaultVatPercent: percentString,
  priceIncludesVat: z.boolean(),
  feeBase: z.enum(['gross', 'net']),
  numberStyle: z.enum(['dot', 'comma']),
  roasBasis: z.enum(['gross', 'net']),
  historyEnabled: z.boolean(),
  onboardingCompleted: z.boolean(),
});

export type Settings = z.infer<typeof settingsSchema>;

export const DEFAULT_SETTINGS: Settings = {
  language: 'system',
  themeMode: 'system',
  defaultCurrency: DEFAULT_CURRENCY,
  defaultVatPercent: '18',
  priceIncludesVat: true,
  feeBase: 'gross',
  numberStyle: 'comma',
  roasBasis: 'gross',
  historyEnabled: true,
  onboardingCompleted: false,
};

/** Merges stored (possibly partial or outdated) values over defaults, dropping invalid keys. */
export function parseSettings(raw: Record<string, unknown>): Settings {
  const result: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  const shape = settingsSchema.shape;
  for (const [key, value] of Object.entries(raw)) {
    if (!(key in shape)) continue;
    const field = shape[key as keyof typeof shape];
    const parsed = field.safeParse(value);
    if (parsed.success) result[key] = parsed.data;
  }
  return settingsSchema.parse(result);
}

export function productDefaultsFrom(s: Settings): ProductDefaults {
  return {
    currency: s.defaultCurrency,
    vatRatePercent: s.defaultVatPercent,
    priceIncludesVat: s.priceIncludesVat,
    feeBase: s.feeBase,
  };
}

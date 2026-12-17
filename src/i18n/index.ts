import { en, type Strings } from './en';
import { mk } from './mk';

export type { Strings };
export type Language = 'en' | 'mk';
export type LanguageSetting = 'system' | Language;

export const LANGUAGES: Record<Language, { strings: Strings; nativeName: string }> = {
  en: { strings: en, nativeName: 'English' },
  mk: { strings: mk, nativeName: 'Македонски' },
};

/** Picks the app language from the setting and the device's preferred language codes. */
export function resolveLanguage(setting: LanguageSetting, deviceLanguageCodes: readonly (string | null | undefined)[]): Language {
  if (setting !== 'system') return setting;
  for (const code of deviceLanguageCodes) {
    const c = code?.toLowerCase();
    if (c === 'mk') return 'mk';
    if (c === 'en') return 'en';
  }
  return 'en';
}

export function stringsFor(language: Language): Strings {
  return LANGUAGES[language].strings;
}

export { en, mk };

/** Translates a validation code from the domain layer. */
export function errorText(t: Strings, code: string | undefined): string | undefined {
  if (!code) return undefined;
  return code in t.errors && typeof t.errors[code as keyof Strings['errors']] === 'string'
    ? (t.errors[code as keyof Strings['errors']] as string)
    : t.errors.invalid;
}

/** Localized currency name, falling back to the English catalogue name. */
export function currencyName(t: Strings, code: string, fallback: string): string {
  return t.currencyNames[code] ?? fallback;
}

import { emptyProductFields } from '../../domain/product';
import { CURRENCIES } from '../../domain/currency';
import { buildCsv } from '../../features/export/csv';
import { buildReportHtml } from '../../features/export/pdf';
import { currencyName, en, errorText, mk, resolveLanguage } from '..';

function leaves(o: unknown, path = ''): string[] {
  if (typeof o === 'string' || typeof o === 'function') return [path];
  if (Array.isArray(o)) return o.flatMap((v, i) => leaves(v, `${path}[${i}]`));
  if (o && typeof o === 'object') return Object.entries(o).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
  return [];
}

describe('i18n', () => {
  it('Macedonian has every English string (no gaps, no extras)', () => {
    const enKeys = leaves({ ...en, currencyNames: {} }).sort();
    const mkKeys = leaves({ ...mk, currencyNames: {} }).sort();
    expect(mkKeys).toEqual(enKeys);
  });

  it('Macedonian strings are actually translated', () => {
    const same = leaves(mk).filter((p) => {
      const get = (o: unknown) => p.split(/\.|\[|\]/).filter(Boolean).reduce<unknown>((a, k) => (a as Record<string, unknown>)?.[k], o);
      const a = get(mk);
      const b = get(en);
      return typeof a === 'string' && a === b && !/^(ROAS|mk|en|CSV|PDF)$/.test(a);
    });
    expect(same.filter((p) => p !== 'locale' && !p.startsWith('compare.roas'))).toEqual([]);
  });

  it('names every currency in Macedonian', () => {
    for (const c of CURRENCIES) expect(mk.currencyNames[c.code]).toBeTruthy();
    expect(currencyName(mk, 'MKD', 'Macedonian denar')).toBe('Македонски денар');
    expect(currencyName(en, 'MKD', 'Macedonian denar')).toBe('Macedonian denar');
  });

  it('resolves the language from the setting and the device', () => {
    expect(resolveLanguage('mk', ['en'])).toBe('mk');
    expect(resolveLanguage('en', ['mk'])).toBe('en');
    expect(resolveLanguage('system', ['mk', 'en'])).toBe('mk');
    expect(resolveLanguage('system', ['de', 'MK'])).toBe('mk');
    expect(resolveLanguage('system', ['de', null])).toBe('en');
    expect(resolveLanguage('system', [])).toBe('en');
  });

  it('translates validation codes', () => {
    expect(errorText(mk, 'percentRange')).toBe('Мора да биде помеѓу 0 и 100');
    expect(errorText(en, 'negative')).toBe('Must be zero or more');
    expect(errorText(mk, 'somethingElse')).toBe(mk.errors.invalid);
    expect(errorText(mk, undefined)).toBeUndefined();
  });

  it('exports CSV and PDF in Macedonian', () => {
    const item = { fields: { ...emptyProductFields(), name: 'Шолја', sellingPrice: '118', productCost: '50' } };
    const csv = buildCsv([item], 'comma', false, mk);
    expect(csv.startsWith('\uFEFFИме;Шифра;Валута')).toBe(true);
    expect(csv).toContain(';да;');
    const html = buildReportHtml([item], { title: 'Извештај', style: 'comma', strings: mk });
    expect(html).toContain('lang="mk"');
    expect(html).toContain('Добивка по единица');
  });
});

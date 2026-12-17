import { Decimal } from '../calc/decimal';
import { formatMoney, formatNumber, formatPercent, formatRatio, getCurrency, isCurrencyCode } from '../currency';

describe('currency', () => {
  it('includes MKD, EUR and USD', () => {
    expect(isCurrencyCode('MKD')).toBe(true);
    expect(isCurrencyCode('EUR')).toBe(true);
    expect(isCurrencyCode('USD')).toBe(true);
    expect(isCurrencyCode('XXX')).toBe(false);
  });

  it('falls back to the default currency', () => {
    expect(getCurrency('XXX').code).toBe('MKD');
  });

  it('formats numbers in both styles', () => {
    expect(formatNumber(new Decimal('1234567.891'), 2, 'dot')).toBe('1,234,567.89');
    expect(formatNumber(new Decimal('1234567.891'), 2, 'comma')).toBe('1.234.567,89');
    expect(formatNumber(new Decimal('-0.004'), 2)).toBe('0.00');
    expect(formatNumber(new Decimal('-12.5'), 2)).toBe('−12.50');
  });

  it('formats money with symbol placement', () => {
    expect(formatMoney(new Decimal('1500'), 'MKD', { style: 'comma' })).toBe('1.500,00 ден');
    expect(formatMoney(new Decimal('19.9'), 'EUR')).toBe('€19.90');
    expect(formatMoney(new Decimal('-5'), 'USD')).toBe('−$5.00');
    expect(formatMoney(new Decimal('1234.5'), 'JPY')).toBe('¥1,235');
  });

  it('formats percent and ratio, with placeholders for null', () => {
    expect(formatPercent(new Decimal('0.2504'))).toBe('25.0%');
    expect(formatPercent(null)).toBe('—');
    expect(formatRatio(new Decimal('4.0633'))).toBe('4.06×');
    expect(formatRatio(null)).toBe('—');
  });
});

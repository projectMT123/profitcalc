import { Decimal, normalizeNumericString, roundMoney, safeDiv, toDecimal, tryDecimal } from '../decimal';

describe('toDecimal / normalizeNumericString', () => {
  it.each([
    ['12', '12'],
    ['12.5', '12.5'],
    ['12,5', '12.5'],
    ['1.234,56', '1234.56'],
    ['1,234.56', '1234.56'],
    ['1 234,56', '1234.56'],
    ['1,234,567', '1234567'],
    [' 7. ', '7'],
    ['.5', '0.5'],
    ['-3,25', '-3.25'],
    ['', '0'],
  ])('parses %p as %p', (raw, expected) => {
    expect(toDecimal(raw).toString()).toBe(expected);
  });

  it.each(['abc', '1.2.3e', '12a', '--1', '1e5'])('rejects %p', (raw) => {
    expect(() => toDecimal(raw)).toThrow(RangeError);
    expect(tryDecimal(raw)).toBeNull();
  });

  it('rejects non-finite numbers', () => {
    expect(() => toDecimal(Number.NaN)).toThrow(RangeError);
    expect(() => toDecimal(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });

  it('keeps an exact decimal result where floats drift', () => {
    expect(0.1 + 0.2).not.toBe(0.3);
    expect(toDecimal('0.1').add(toDecimal('0.2')).eq(toDecimal('0.3'))).toBe(true);
  });

  it('normalizes a lone minus to itself so typing is not blocked', () => {
    expect(normalizeNumericString('-')).toBe('-');
  });
});

describe('helpers', () => {
  it('safeDiv returns null on zero divisor', () => {
    expect(safeDiv(new Decimal(1), new Decimal(0))).toBeNull();
    expect(safeDiv(new Decimal(1), new Decimal(4))?.toString()).toBe('0.25');
  });

  it('roundMoney rounds half up', () => {
    expect(roundMoney(new Decimal('2.345')).toString()).toBe('2.35');
    expect(roundMoney(new Decimal('2.344')).toString()).toBe('2.34');
    expect(roundMoney(new Decimal('-2.345')).toString()).toBe('-2.35');
  });
});

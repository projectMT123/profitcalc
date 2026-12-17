import { Decimal } from '../decimal';
import { CalcInputError, calculate } from '../profit';
import { fullExample, make, zeroInput } from './fixtures';

const s = (d: Decimal | null) => (d === null ? null : d.toDecimalPlaces(10).toString());

describe('calculate: zero values', () => {
  it('handles an all-zero input without dividing by zero', () => {
    const r = calculate(zeroInput);
    expect(r.profit.isZero()).toBe(true);
    expect(r.margin).toBeNull();
    expect(r.markup).toBeNull();
    expect(r.contributionMarginRatio).toBeNull();
    expect(r.breakEvenRoas).toBeNull();
    expect(r.breakEvenAcos).toBeNull();
    expect(s(r.breakEvenPriceNet)).toBe('0');
    expect(r.isProfitable).toBe(false);
  });

  it('zero cost gives 100% margin and undefined markup', () => {
    const r = calculate(make({ sellingPrice: 50 }));
    expect(s(r.margin)).toBe('1');
    expect(r.markup).toBeNull();
  });

  it('zero price with costs is a loss', () => {
    const r = calculate(make({ productCost: 10 }));
    expect(s(r.profit)).toBe('-10');
    expect(r.margin).toBeNull();
    expect(s(r.markup)).toBe('-1');
  });

  it('treats empty strings as zero', () => {
    const r = calculate(make({ sellingPrice: '100', productCost: '', shippingCost: '' }));
    expect(s(r.profit)).toBe('100');
  });
});

describe('calculate: basic margin and markup', () => {
  it('price 100, cost 60 → 40% margin, 66.67% markup', () => {
    const r = calculate(make({ sellingPrice: 100, productCost: 60 }));
    expect(s(r.profit)).toBe('40');
    expect(s(r.margin)).toBe('0.4');
    expect(s(r.markup)).toBe('0.6666666667');
    expect(s(r.breakEvenPriceNet)).toBe('60');
  });

  it('is exact with float-unfriendly values', () => {
    const r = calculate(make({ sellingPrice: '0.3', productCost: '0.1', shippingCost: '0.2' }));
    expect(r.profit.isZero()).toBe(true);
  });

  it('margin and markup satisfy markup = margin / (1 − margin)', () => {
    const r = calculate(fullExample);
    const m = r.margin!;
    expect(s(r.markup)).toBe(s(m.div(new Decimal(1).sub(m))));
  });
});

describe('calculate: VAT', () => {
  it('VAT-inclusive price extracts VAT', () => {
    const r = calculate(make({ sellingPrice: 118, priceIncludesVat: true, vatRatePercent: 18 }));
    expect(s(r.netRevenue)).toBe('100');
    expect(s(r.grossRevenue)).toBe('118');
    expect(s(r.vatAmount)).toBe('18');
  });

  it('VAT-exclusive price adds VAT', () => {
    const r = calculate(make({ sellingPrice: 100, priceIncludesVat: false, vatRatePercent: 18 }));
    expect(s(r.listPriceGross)).toBe('118');
    expect(s(r.vatAmount)).toBe('18');
    expect(s(r.netRevenue)).toBe('100');
  });

  it('VAT does not change profit when the price is ex-VAT', () => {
    const a = calculate(make({ sellingPrice: 100, productCost: 70, vatRatePercent: 0 }));
    const b = calculate(make({ sellingPrice: 100, productCost: 70, vatRatePercent: 18 }));
    expect(s(a.profit)).toBe(s(b.profit));
  });

  it('handles reduced rates with repeating decimals (5%)', () => {
    const r = calculate(make({ sellingPrice: 10, priceIncludesVat: true, vatRatePercent: 5 }));
    expect(s(r.netRevenue)).toBe('9.5238095238');
    expect(r.netRevenue.add(r.vatAmount).toDecimalPlaces(20).eq(10)).toBe(true);
  });

  it('0% VAT makes gross equal net', () => {
    const r = calculate(make({ sellingPrice: 42, priceIncludesVat: true }));
    expect(s(r.netRevenue)).toBe('42');
    expect(s(r.vatAmount)).toBe('0');
  });
});

describe('calculate: fees and commissions', () => {
  it('matches the hand-calculated full example', () => {
    const r = calculate(fullExample);
    expect(s(r.netRevenue)).toBe('100');
    expect(s(r.vatAmount)).toBe('18');
    expect(s(r.marketplaceFee)).toBe('12.3');
    expect(s(r.paymentFee)).toBe('2.66');
    expect(s(r.totalFees)).toBe('14.96');
    expect(s(r.variableCosts)).toBe('70.96');
    expect(s(r.contributionMargin)).toBe('29.04');
    expect(s(r.contributionMarginRatio)).toBe('0.2904');
    expect(s(r.profit)).toBe('25.04');
    expect(s(r.margin)).toBe('0.2504');
    expect(s(r.totalCosts)).toBe('74.96');
    expect(s(r.breakEvenRoas)).toBe('4.0633608815');
    expect(r.isProfitable).toBe(true);
  });

  it('percentage fees on the net base are smaller when VAT > 0', () => {
    const r = calculate({ ...fullExample, feeBase: 'net' });
    expect(s(r.marketplaceFee)).toBe('10.5');
    expect(s(r.paymentFee)).toBe('2.3');
  });

  it('fixed-only fees', () => {
    const r = calculate(make({ sellingPrice: 20, marketplaceFeeFixed: '1.25', paymentFeeFixed: '0.35' }));
    expect(s(r.totalFees)).toBe('1.6');
    expect(s(r.profit)).toBe('18.4');
  });

  it('100% commission eats the whole gross price', () => {
    const r = calculate(make({ sellingPrice: 50, marketplaceFeePercent: 100 }));
    expect(s(r.profit)).toBe('0');
    expect(r.breakEvenPriceNet).toBeNull();
  });

  it('break-even price yields zero profit', () => {
    const be = calculate(fullExample).breakEvenPriceNet!;
    const r = calculate({ ...fullExample, sellingPrice: be, priceIncludesVat: false });
    expect(r.profit.abs().lt('1e-20')).toBe(true);
  });

  it('break-even gross price matches net × (1 + VAT)', () => {
    const r = calculate(fullExample);
    expect(s(r.breakEvenPriceGross)).toBe(s(r.breakEvenPriceNet!.mul('1.18')));
  });
});

describe('calculate: discounts', () => {
  it('10% discount on the full example', () => {
    const r = calculate({ ...fullExample, discountPercent: 10 });
    expect(s(r.netRevenue)).toBe('90');
    expect(s(r.grossRevenue)).toBe('106.2');
    expect(s(r.discountAmountGross)).toBe('11.8');
    expect(s(r.totalFees)).toBe('13.544');
    expect(s(r.profit)).toBe('16.456');
  });

  it('100% discount leaves only costs', () => {
    const r = calculate({ ...fullExample, discountPercent: 100 });
    expect(s(r.netRevenue)).toBe('0');
    expect(s(r.profit)).toBe('-60.8');
    expect(r.margin).toBeNull();
  });
});

describe('calculate: ROAS basis', () => {
  it('net basis ROAS uses net revenue', () => {
    const r = calculate(fullExample, { roasRevenueBasis: 'net' });
    expect(s(r.breakEvenRoas)).toBe('3.4435261708');
    expect(s(r.breakEvenAcos)).toBe('0.2904');
  });

  it('no ROAS when contribution is not positive', () => {
    const r = calculate(make({ sellingPrice: 10, productCost: 10 }));
    expect(r.breakEvenRoas).toBeNull();
  });
});

describe('calculate: validation', () => {
  it.each([
    ['productCost', -1],
    ['sellingPrice', '-5'],
    ['marketplaceFeePercent', 101],
    ['discountPercent', 150],
    ['vatRatePercent', 120],
    ['shippingCost', 'abc'],
  ] as const)('rejects %s = %p', (field, value) => {
    expect(() => calculate(make({ [field]: value }))).toThrow(CalcInputError);
    try {
      calculate(make({ [field]: value }));
    } catch (e) {
      expect((e as CalcInputError).field).toBe(field);
    }
  });
});

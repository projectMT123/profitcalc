import { Decimal } from '../decimal';
import { analyzeRoas } from '../roas';
import { fullExample, make } from './fixtures';

const s = (d: Decimal | null) => (d === null ? null : d.toDecimalPlaces(10).toString());

describe('analyzeRoas', () => {
  it('break-even ROAS on gross revenue', () => {
    const a = analyzeRoas(fullExample);
    expect(s(a.contributionPerSale)).toBe('29.04');
    expect(s(a.breakEvenCpa)).toBe('29.04');
    expect(s(a.breakEvenRoas)).toBe(s(new Decimal(118).div('29.04')));
    expect(s(a.breakEvenAcos)).toBe(s(new Decimal('29.04').div(118)));
  });

  it('target ROAS for a 10% net margin', () => {
    const a = analyzeRoas(fullExample, { targetMarginPercent: 10 });
    expect(s(a.targetCpa)).toBe('19.04');
    expect(s(a.targetRoas)).toBe(s(new Decimal(118).div('19.04')));
  });

  it('net revenue basis', () => {
    const a = analyzeRoas(fullExample, { revenueBasis: 'net' });
    expect(s(a.revenuePerSale)).toBe('100');
    expect(s(a.breakEvenRoas)).toBe(s(new Decimal(100).div('29.04')));
  });

  it('ignores the advertising cost in the input', () => {
    const a = analyzeRoas({ ...fullExample, advertisingCost: 999 });
    expect(s(a.contributionPerSale)).toBe('29.04');
  });

  it('returns nulls when there is no contribution to spend', () => {
    const a = analyzeRoas(make({ sellingPrice: 10, productCost: 12 }));
    expect(a.breakEvenRoas).toBeNull();
    expect(a.breakEvenCpa).toBeNull();
    expect(a.targetRoas).toBeNull();
  });

  it('returns null target when the target margin exceeds contribution', () => {
    const a = analyzeRoas(make({ sellingPrice: 100, productCost: 80 }), { targetMarginPercent: 25 });
    expect(a.targetCpa).toBeNull();
    expect(a.targetRoas).toBeNull();
  });

  it('zero input', () => {
    const a = analyzeRoas(make({}));
    expect(a.breakEvenRoas).toBeNull();
  });
});

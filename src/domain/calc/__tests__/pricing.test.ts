import { Decimal } from '../decimal';
import { marginToMarkup, markupToMargin, priceForTarget } from '../pricing';
import { calculate } from '../profit';
import { fullExample, make } from './fixtures';

const s = (d: Decimal | null) => (d === null ? null : d.toDecimalPlaces(10).toString());

describe('priceForTarget', () => {
  it('simple 40% margin on cost 60 → price 100', () => {
    const out = priceForTarget(make({ productCost: 60 }), { kind: 'margin', targetPercent: 40 });
    expect(out.ok && s(out.value.netPrice)).toBe('100');
  });

  it('50% markup on cost 60 → price 90', () => {
    const out = priceForTarget(make({ productCost: 60 }), { kind: 'markup', targetPercent: 50 });
    expect(out.ok && s(out.value.netPrice)).toBe('90');
  });

  it('solves with percentage fees on gross and VAT, and round-trips', () => {
    const out = priceForTarget(fullExample, { kind: 'margin', targetPercent: 30 });
    if (!out.ok) throw new Error('expected ok');
    // 60.8 / (1 − 0.12 × 1.18 − 0.30)
    expect(s(out.value.netPrice)).toBe(s(new Decimal('60.8').div('0.5584')));
    const check = calculate({
      ...fullExample,
      sellingPrice: out.value.grossPrice,
      priceIncludesVat: true,
    });
    expect(check.margin!.toDecimalPlaces(20).toString()).toBe('0.3');
  });

  it('grosses the list price up for an existing discount', () => {
    const out = priceForTarget(make({ productCost: 60, discountPercent: 20 }), {
      kind: 'margin',
      targetPercent: 40,
    });
    if (!out.ok) throw new Error('expected ok');
    expect(s(out.value.listPriceNet)).toBe('125');
    const check = calculate(make({ productCost: 60, discountPercent: 20, sellingPrice: out.value.listPriceNet }));
    expect(s(check.margin)).toBe('0.4');
  });

  it('can exclude advertising', () => {
    const out = priceForTarget(make({ productCost: 60, advertisingCost: 10 }), {
      kind: 'margin',
      targetPercent: 0,
      includeAdvertising: false,
    });
    expect(out.ok && s(out.value.netPrice)).toBe('60');
  });

  it('reports unreachable targets', () => {
    expect(priceForTarget(make({ productCost: 10 }), { kind: 'margin', targetPercent: 100 })).toEqual({
      ok: false,
      reason: 'unreachable',
    });
    expect(
      priceForTarget(make({ productCost: 10, marketplaceFeePercent: 80 }), { kind: 'margin', targetPercent: 30 }),
    ).toEqual({ ok: false, reason: 'unreachable' });
  });

  it('reports a 100% discount', () => {
    expect(
      priceForTarget(make({ productCost: 10, discountPercent: 100 }), { kind: 'margin', targetPercent: 10 }),
    ).toEqual({ ok: false, reason: 'discount-100' });
  });

  it('zero costs and zero target gives zero price', () => {
    const out = priceForTarget(make({}), { kind: 'margin', targetPercent: 0 });
    expect(out.ok && s(out.value.netPrice)).toBe('0');
  });
});

describe('margin/markup conversion', () => {
  it('converts both ways', () => {
    expect(s(markupToMargin(new Decimal('0.5')))).toBe('0.3333333333');
    expect(s(marginToMarkup(new Decimal('0.25')))).toBe('0.3333333333');
    expect(marginToMarkup(new Decimal(1))).toBeNull();
  });
});

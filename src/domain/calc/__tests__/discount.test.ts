import { Decimal } from '../decimal';
import { simulateDiscounts } from '../discount';
import { fullExample, make } from './fixtures';

const s = (d: Decimal | null) => (d === null ? null : d.toDecimalPlaces(10).toString());

describe('simulateDiscounts', () => {
  it('ignores the input discount for the base scenario', () => {
    const sim = simulateDiscounts({ ...fullExample, discountPercent: 30 }, [10]);
    expect(s(sim.base.profit)).toBe('25.04');
    expect(s(sim.scenarios[0]!.result.profit)).toBe('16.456');
    expect(s(sim.scenarios[0]!.profitChange)).toBe('-8.584');
  });

  it('computes the volume increase needed to keep total profit', () => {
    const sim = simulateDiscounts(make({ sellingPrice: 100, productCost: 60 }), [10, 20]);
    // profit 40 → 30 needs +33.33%, 40 → 20 needs +100%
    expect(s(sim.scenarios[0]!.requiredVolumeIncrease)).toBe('0.3333333333');
    expect(s(sim.scenarios[1]!.requiredVolumeIncrease)).toBe('1');
  });

  it('flags discounts that cause a loss and gives no volume answer', () => {
    const sim = simulateDiscounts(make({ sellingPrice: 100, productCost: 60 }), [50]);
    expect(sim.scenarios[0]!.causesLoss).toBe(true);
    expect(sim.scenarios[0]!.requiredVolumeIncrease).toBeNull();
  });

  it('finds the break-even discount', () => {
    const sim = simulateDiscounts(make({ sellingPrice: 100, productCost: 60 }), []);
    expect(s(sim.maxBreakEvenDiscountPercent)).toBe('40');
  });

  it('break-even discount accounts for percentage fees', () => {
    const sim = simulateDiscounts(fullExample, []);
    // 25.04 / (100 × (1 − 0.1416)) × 100
    expect(s(sim.maxBreakEvenDiscountPercent)).toBe(s(new Decimal('25.04').div('85.84').mul(100)));
  });

  it('returns null break-even discount when already losing money', () => {
    const sim = simulateDiscounts(make({ sellingPrice: 10, productCost: 20 }), [5]);
    expect(sim.maxBreakEvenDiscountPercent).toBeNull();
    expect(sim.scenarios[0]!.causesLoss).toBe(false);
  });

  it('caps the break-even discount at 100% when no costs exist', () => {
    const sim = simulateDiscounts(make({ sellingPrice: 10 }), []);
    expect(s(sim.maxBreakEvenDiscountPercent)).toBe('100');
  });

  it('handles all-zero input', () => {
    const sim = simulateDiscounts(make({}), [0, 10]);
    expect(s(sim.maxBreakEvenDiscountPercent)).toBe('100');
    expect(sim.scenarios.every((x) => x.result.profit.isZero())).toBe(true);
  });
});

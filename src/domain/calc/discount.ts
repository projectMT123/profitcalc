import { Decimal, ONE, toDecimal } from './decimal';
import { calculate } from './profit';
import type { CalcInput, CalcResult } from './types';

export interface DiscountScenario {
  discountPercent: Decimal;
  result: CalcResult;
  profitChange: Decimal;
  /**
   * Extra sales volume (rate, 0.5 = +50%) needed for total profit to equal the
   * undiscounted scenario. Null when the discounted unit profit is ≤ 0 (no
   * volume can compensate) or the base profit is ≤ 0 (nothing to preserve).
   */
  requiredVolumeIncrease: Decimal | null;
  /** True when the discount turns a profitable product into a loss. */
  causesLoss: boolean;
}

export interface DiscountSimulation {
  base: CalcResult;
  scenarios: DiscountScenario[];
  /** Highest discount (percentage) that keeps profit ≥ 0, or null if base already loses money. */
  maxBreakEvenDiscountPercent: Decimal | null;
}

export const DEFAULT_DISCOUNT_STEPS = [5, 10, 15, 20, 25, 30, 40, 50] as const;

/**
 * Simulates the given discounts on top of the list price. Any discount in the
 * input itself is ignored: the base scenario is always the undiscounted price.
 */
export function simulateDiscounts(
  input: CalcInput,
  discounts: readonly (string | number)[] = DEFAULT_DISCOUNT_STEPS,
): DiscountSimulation {
  const baseInput: CalcInput = { ...input, discountPercent: 0 };
  const base = calculate(baseInput);

  const scenarios = discounts.map((d): DiscountScenario => {
    const discountPercent = toDecimal(d);
    const result = calculate({ ...baseInput, discountPercent });
    const profitChange = result.profit.sub(base.profit);
    const requiredVolumeIncrease =
      base.profit.gt(0) && result.profit.gt(0) ? base.profit.div(result.profit).sub(ONE) : null;
    return {
      discountPercent,
      result,
      profitChange,
      requiredVolumeIncrease,
      causesLoss: base.profit.gt(0) && result.profit.lt(0),
    };
  });

  return { base, scenarios, maxBreakEvenDiscountPercent: maxBreakEvenDiscount(baseInput, base) };
}

/**
 * Profit is linear in the discount rate d:
 *   profit(d) = profit(0) − d × listNet × (1 − feeRateOnNet)
 * so the break-even discount is profit(0) / (listNet × (1 − k)).
 */
function maxBreakEvenDiscount(baseInput: CalcInput, base: CalcResult): Decimal | null {
  if (base.profit.lt(0)) return null;
  const full = calculate({ ...baseInput, discountPercent: 100 });
  const slope = base.profit.sub(full.profit); // profit lost per 100% discount
  if (slope.lte(0)) return new Decimal(100);
  return Decimal.min(base.profit.div(slope).mul(100), new Decimal(100));
}

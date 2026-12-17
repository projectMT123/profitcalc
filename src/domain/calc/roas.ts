import { Decimal, ONE, pct, toDecimal } from './decimal';
import { calculate } from './profit';
import type { CalcInput, RoasRevenueBasis } from './types';

export interface RoasAnalysis {
  /** Revenue per sale used for ROAS (gross or net). */
  revenuePerSale: Decimal;
  /** Contribution margin per sale before advertising. */
  contributionPerSale: Decimal;
  /** Max ad spend per sale to break even (CPA). Equals contribution when positive. */
  breakEvenCpa: Decimal | null;
  breakEvenRoas: Decimal | null;
  breakEvenAcos: Decimal | null;
  /** Max ad spend per sale while still keeping the target profit margin. */
  targetCpa: Decimal | null;
  /** ROAS needed to keep the target profit margin after ad spend. */
  targetRoas: Decimal | null;
}

export interface RoasRequest {
  /** Desired profit margin after advertising, in percent of net revenue. */
  targetMarginPercent?: string | number;
  revenueBasis?: RoasRevenueBasis;
}

/** Break-even and target ROAS. Advertising cost in the input is ignored (it is what we solve for). */
export function analyzeRoas(input: CalcInput, request: RoasRequest = {}): RoasAnalysis {
  const basis = request.revenueBasis ?? 'gross';
  const r = calculate({ ...input, advertisingCost: 0 }, { roasRevenueBasis: basis });
  const revenuePerSale = basis === 'gross' ? r.grossRevenue : r.netRevenue;
  const contribution = r.contributionMargin;

  const positive = contribution.gt(0);
  const breakEvenRoas = positive ? revenuePerSale.div(contribution) : null;

  const targetMarginRate = pct(toDecimal(request.targetMarginPercent ?? 0));
  const targetCpaRaw = contribution.sub(r.netRevenue.mul(targetMarginRate));
  const targetCpa = targetCpaRaw.gt(0) ? targetCpaRaw : null;

  return {
    revenuePerSale,
    contributionPerSale: contribution,
    breakEvenCpa: positive ? contribution : null,
    breakEvenRoas,
    breakEvenAcos: breakEvenRoas ? ONE.div(breakEvenRoas) : null,
    targetCpa,
    targetRoas: targetCpa ? revenuePerSale.div(targetCpa) : null,
  };
}

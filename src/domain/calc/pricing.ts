import { Decimal, ONE, pct, toDecimal } from './decimal';
import { CalcInputError, grossFromNet, normalizeInput, requiredNetPrice } from './profit';
import type { CalcInput } from './types';

export type TargetKind = 'margin' | 'markup';

export interface TargetPriceRequest {
  /** Target expressed as a percentage, e.g. 30 for 30%. */
  targetPercent: string | number;
  kind: TargetKind;
  /** Whether advertising cost per unit must also be covered (default true). */
  includeAdvertising?: boolean;
}

export interface TargetPriceResult {
  /** Net price the customer must effectively pay (after discount, excl. VAT). */
  netPrice: Decimal;
  /** Gross price after discount (incl. VAT). */
  grossPrice: Decimal;
  /** Price to list before the input's discount is applied, excl. VAT. */
  listPriceNet: Decimal;
  /** Price to list before the input's discount is applied, incl. VAT. */
  listPriceGross: Decimal;
  /** Margin rate that the price achieves (equals target for margin targets). */
  marginRate: Decimal;
}

export type TargetPriceOutcome =
  | { ok: true; value: TargetPriceResult }
  | { ok: false; reason: 'unreachable' | 'discount-100' };

/** markup m (profit/cost) ⇔ margin m/(1+m) (profit/revenue). */
export function markupToMargin(markupRate: Decimal): Decimal {
  return markupRate.div(ONE.add(markupRate));
}

/** margin m ⇔ markup m/(1−m). Null for margin ≥ 100%. */
export function marginToMarkup(marginRate: Decimal): Decimal | null {
  const d = ONE.sub(marginRate);
  return d.lte(0) ? null : marginRate.div(d);
}

/**
 * Solves the selling price that achieves a target margin or markup after all
 * fees (including percentage fees that grow with price) and VAT.
 */
export function priceForTarget(input: CalcInput, request: TargetPriceRequest): TargetPriceOutcome {
  const n = normalizeInput(input);
  let target: Decimal;
  try {
    target = toDecimal(request.targetPercent);
  } catch {
    throw new CalcInputError('sellingPrice', 'Target is not a valid number');
  }
  if (request.kind === 'margin' && (target.gte(100) || target.lte(-100))) {
    return { ok: false, reason: 'unreachable' };
  }
  if (request.kind === 'markup' && target.lte(-100)) {
    return { ok: false, reason: 'unreachable' };
  }
  const marginRate = request.kind === 'margin' ? pct(target) : markupToMargin(pct(target));

  const netPrice = requiredNetPrice(n, marginRate, request.includeAdvertising ?? true);
  if (!netPrice) return { ok: false, reason: 'unreachable' };

  const keep = ONE.sub(n.discountRate);
  if (keep.lte(0)) return { ok: false, reason: 'discount-100' };

  const listPriceNet = netPrice.div(keep);
  return {
    ok: true,
    value: {
      netPrice,
      grossPrice: grossFromNet(netPrice, n.vatRate),
      listPriceNet,
      listPriceGross: grossFromNet(listPriceNet, n.vatRate),
      marginRate,
    },
  };
}

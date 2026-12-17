import { useMemo } from 'react';
import { calculate } from '../../domain/calc/profit';
import type { CalcResult, RoasRevenueBasis } from '../../domain/calc/types';
import { toCalcInput, validateFields, type FieldErrors, type ProductFields } from '../../domain/product';

export interface CalculationState {
  result: CalcResult | null;
  errors: FieldErrors;
  hasErrors: boolean;
}

export function computeCalculation(fields: ProductFields, roasBasis: RoasRevenueBasis = 'gross'): CalculationState {
  const errors = validateFields(fields);
  const hasErrors = Object.keys(errors).length > 0;
  if (hasErrors) return { result: null, errors, hasErrors };
  try {
    return { result: calculate(toCalcInput(fields), { roasRevenueBasis: roasBasis }), errors, hasErrors };
  } catch (e) {
    return { result: null, errors: { sellingPrice: e instanceof Error ? e.message : 'Invalid input' }, hasErrors: true };
  }
}

export function useCalculation(fields: ProductFields, roasBasis: RoasRevenueBasis = 'gross'): CalculationState {
  return useMemo(() => computeCalculation(fields, roasBasis), [fields, roasBasis]);
}

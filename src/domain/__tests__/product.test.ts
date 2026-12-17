import { calculate } from '../calc/profit';
import { emptyProductFields, newId, toCalcInput, validateFields } from '../product';

describe('product fields', () => {
  it('empty product uses MKD and 18% VAT defaults and calculates to zero', () => {
    const p = emptyProductFields();
    expect(p.currency).toBe('MKD');
    expect(p.vatRatePercent).toBe('18');
    expect(validateFields(p)).toEqual({});
    expect(calculate(toCalcInput(p)).profit.isZero()).toBe(true);
  });

  it('reports field errors', () => {
    const p = { ...emptyProductFields(), productCost: '-1', marketplaceFeePercent: '120', sellingPrice: 'x' };
    const errors = validateFields(p);
    expect(errors.productCost).toBeDefined();
    expect(errors.marketplaceFeePercent).toBeDefined();
    expect(errors.sellingPrice).toBeDefined();
  });

  it('accepts comma decimals', () => {
    expect(validateFields({ ...emptyProductFields(), sellingPrice: '12,50' })).toEqual({});
  });

  it('generates unique ids', () => {
    const ids = new Set(Array.from({ length: 1000 }, newId));
    expect(ids.size).toBe(1000);
  });
});

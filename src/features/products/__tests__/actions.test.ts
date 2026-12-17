/**
 * @jest-environment node
 */
import { createTestDb } from '../../../data/__tests__/testDb';
import { listHistory } from '../../../data/historyRepo';
import { migrate } from '../../../data/migrations';
import { countProducts } from '../../../data/productsRepo';
import { emptyProductFields } from '../../../domain/product';
import { FREE_LIMITS } from '../../premium/config';
import { saveProduct } from '../actions';

async function db() {
  const d = createTestDb();
  await migrate(d);
  return d;
}

const fields = { ...emptyProductFields(), name: '  ', sellingPrice: '100', productCost: '40' };

describe('saveProduct', () => {
  it('names untitled products and logs history', async () => {
    const d = await db();
    const out = await saveProduct(d, fields, { existingId: null, isPremium: false, logHistory: true });
    expect(out.ok && out.product.name).toBe('Untitled product');
    expect(await listHistory(d)).toHaveLength(1);
  });

  it('enforces the free product limit but allows updates', async () => {
    const d = await db();
    let lastId = '';
    for (let i = 0; i < FREE_LIMITS.savedProducts; i += 1) {
      const out = await saveProduct(d, fields, { existingId: null, isPremium: false, logHistory: false });
      if (out.ok) lastId = out.product.id;
    }
    expect(await saveProduct(d, fields, { existingId: null, isPremium: false, logHistory: false })).toEqual({
      ok: false,
      reason: 'limit',
    });
    const upd = await saveProduct(d, { ...fields, name: 'Edited' }, { existingId: lastId, isPremium: false, logHistory: false });
    expect(upd.ok && upd.created).toBe(false);
    const prem = await saveProduct(d, fields, { existingId: null, isPremium: true, logHistory: false });
    expect(prem.ok).toBe(true);
    expect(await countProducts(d)).toBe(FREE_LIMITS.savedProducts + 1);
  });
});

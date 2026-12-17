import type { Db } from '../../data/db';
import { addHistory } from '../../data/historyRepo';
import { countProducts, createProduct, updateProduct } from '../../data/productsRepo';
import type { Product, ProductFields } from '../../domain/product';
import { FREE_LIMITS } from '../premium/config';

export type SaveOutcome =
  | { ok: true; product: Product; created: boolean }
  | { ok: false; reason: 'limit' };

export function historyLimit(isPremium: boolean): number | null {
  return isPremium ? null : FREE_LIMITS.historyEntries;
}

/**
 * Saves a product (create or update) and logs the calculation to history.
 * Free users can update existing products but not create more than the limit.
 */
export async function saveProduct(
  db: Db,
  fields: ProductFields,
  options: { existingId: string | null; isPremium: boolean; logHistory: boolean; untitledName?: string },
): Promise<SaveOutcome> {
  const named: ProductFields = { ...fields, name: fields.name.trim() || (options.untitledName ?? 'Untitled product') };
  let product: Product;
  let created = false;
  if (options.existingId) {
    product = await updateProduct(db, options.existingId, named);
  } else {
    if (!options.isPremium && (await countProducts(db)) >= FREE_LIMITS.savedProducts) {
      return { ok: false, reason: 'limit' };
    }
    product = await createProduct(db, named);
    created = true;
  }
  if (options.logHistory) {
    await addHistory(db, named, { productId: product.id, limit: historyLimit(options.isPremium) });
  }
  return { ok: true, product, created };
}

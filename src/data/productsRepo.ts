import { newId, productFieldsSchema, productSchema, type Product, type ProductFields } from '../domain/product';
import { DataError, type Db } from './db';

interface ProductRow {
  id: string;
  data: string;
  created_at: number;
  updated_at: number;
}

function rowToProduct(row: ProductRow): Product | null {
  try {
    const fields = productFieldsSchema.parse(JSON.parse(row.data));
    return { ...fields, id: row.id, createdAt: row.created_at, updatedAt: row.updated_at };
  } catch {
    return null; // skip unreadable rows rather than crash the list
  }
}

export async function listProducts(db: Db, search = ''): Promise<Product[]> {
  const q = search.trim();
  const rows = q
    ? await db.getAllAsync<ProductRow>(
        `SELECT id, data, created_at, updated_at FROM products
         WHERE name LIKE ? ESCAPE '\\' OR sku LIKE ? ESCAPE '\\' ORDER BY updated_at DESC`,
        [likePattern(q), likePattern(q)],
      )
    : await db.getAllAsync<ProductRow>(
        'SELECT id, data, created_at, updated_at FROM products ORDER BY updated_at DESC',
        [],
      );
  return rows.map(rowToProduct).filter((p): p is Product => p !== null);
}

export async function countProducts(db: Db): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM products', []);
  return row?.n ?? 0;
}

export async function getProduct(db: Db, id: string): Promise<Product | null> {
  const row = await db.getFirstAsync<ProductRow>(
    'SELECT id, data, created_at, updated_at FROM products WHERE id = ?',
    [id],
  );
  return row ? rowToProduct(row) : null;
}

export async function createProduct(db: Db, fields: ProductFields, now = Date.now()): Promise<Product> {
  const parsed = productFieldsSchema.safeParse(fields);
  if (!parsed.success) throw new DataError('Product has invalid values', parsed.error);
  const product: Product = { ...parsed.data, id: newId(), createdAt: now, updatedAt: now };
  await upsertProduct(db, product);
  return product;
}

export async function updateProduct(db: Db, id: string, fields: ProductFields, now = Date.now()): Promise<Product> {
  const existing = await getProduct(db, id);
  if (!existing) throw new DataError('Product not found');
  const parsed = productFieldsSchema.safeParse(fields);
  if (!parsed.success) throw new DataError('Product has invalid values', parsed.error);
  const product: Product = { ...parsed.data, id, createdAt: existing.createdAt, updatedAt: now };
  await upsertProduct(db, product);
  return product;
}

export async function upsertProduct(db: Db, product: Product): Promise<void> {
  const p = productSchema.parse(product);
  const { id, createdAt, updatedAt, ...fields } = p;
  await db.runAsync(
    `INSERT OR REPLACE INTO products (id, name, sku, currency, data, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, fields.name, fields.sku, fields.currency, JSON.stringify(fields), createdAt, updatedAt],
  );
}

export async function deleteProduct(db: Db, id: string): Promise<void> {
  await db.runAsync('DELETE FROM products WHERE id = ?', [id]);
}

export async function duplicateProduct(db: Db, id: string, now = Date.now(), copySuffix = '(copy)'): Promise<Product> {
  const existing = await getProduct(db, id);
  if (!existing) throw new DataError('Product not found');
  const { id: _id, createdAt: _c, updatedAt: _u, ...fields } = existing;
  return createProduct(db, { ...fields, name: `${fields.name} ${copySuffix}`.slice(0, 120) }, now);
}

function likePattern(q: string): string {
  return `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
}

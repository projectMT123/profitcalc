import { calculate } from '../domain/calc/profit';
import { newId, productFieldsSchema, toCalcInput, type ProductFields } from '../domain/product';
import type { Db } from './db';

export interface HistoryEntry {
  id: string;
  productId: string | null;
  fields: ProductFields;
  /** Exact decimal strings captured at save time. */
  profit: string;
  margin: string | null;
  createdAt: number;
}

interface HistoryRow {
  id: string;
  product_id: string | null;
  data: string;
  profit: string;
  margin: string | null;
  created_at: number;
}

function rowToEntry(r: HistoryRow): HistoryEntry | null {
  try {
    return {
      id: r.id,
      productId: r.product_id,
      fields: productFieldsSchema.parse(JSON.parse(r.data)),
      profit: r.profit,
      margin: r.margin,
      createdAt: r.created_at,
    };
  } catch {
    return null;
  }
}

/**
 * Records a calculation. `limit` (free tier) prunes the oldest entries;
 * pass null for unlimited.
 */
export async function addHistory(
  db: Db,
  fields: ProductFields,
  options: { productId?: string | null; limit: number | null; now?: number },
): Promise<HistoryEntry> {
  const parsed = productFieldsSchema.parse(fields);
  const result = calculate(toCalcInput(parsed));
  const entry: HistoryEntry = {
    id: newId(),
    productId: options.productId ?? null,
    fields: parsed,
    profit: result.profit.toString(),
    margin: result.margin?.toString() ?? null,
    createdAt: options.now ?? Date.now(),
  };
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO history (id, product_id, name, currency, data, profit, margin, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        entry.id,
        entry.productId,
        parsed.name,
        parsed.currency,
        JSON.stringify(parsed),
        entry.profit,
        entry.margin,
        entry.createdAt,
      ],
    );
    if (options.limit !== null) await pruneHistory(db, options.limit);
  });
  return entry;
}

export async function pruneHistory(db: Db, keep: number): Promise<void> {
  await db.runAsync(
    `DELETE FROM history WHERE id NOT IN (
       SELECT id FROM history ORDER BY created_at DESC, rowid DESC LIMIT ?
     )`,
    [Math.max(0, keep)],
  );
}

export async function listHistory(db: Db, limit: number | null = null): Promise<HistoryEntry[]> {
  const rows = await db.getAllAsync<HistoryRow>(
    `SELECT id, product_id, data, profit, margin, created_at FROM history
     ORDER BY created_at DESC, rowid DESC LIMIT ?`,
    [limit ?? -1],
  );
  return rows.map(rowToEntry).filter((e): e is HistoryEntry => e !== null);
}

export async function deleteHistoryEntry(db: Db, id: string): Promise<void> {
  await db.runAsync('DELETE FROM history WHERE id = ?', [id]);
}

export async function clearHistory(db: Db): Promise<void> {
  await db.runAsync('DELETE FROM history', []);
}

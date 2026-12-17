import { z } from 'zod';
import { productFieldsSchema, productSchema, type Product } from '../domain/product';
import { parseSettings, type Settings } from '../domain/settings';
import type { Db } from './db';
import { listHistory, type HistoryEntry } from './historyRepo';
import { listProducts, upsertProduct } from './productsRepo';
import { loadSettings, saveSettings } from './settingsRepo';

export const BACKUP_FORMAT = 'profitcalc-backup';
export const BACKUP_VERSION = 1;

const historySchema = z.object({
  id: z.string().min(1).max(64),
  productId: z.string().max(64).nullable(),
  fields: productFieldsSchema,
  profit: z.string().max(64),
  margin: z.string().max(64).nullable(),
  createdAt: z.number().int().nonnegative(),
});

const backupSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.number().int().min(1).max(BACKUP_VERSION),
  exportedAt: z.string(),
  settings: z.record(z.string(), z.unknown()),
  products: z.array(productSchema).max(100_000),
  history: z.array(historySchema).max(1_000_000),
});

export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  settings: Settings;
  products: Product[];
  history: HistoryEntry[];
}

export type BackupErrorCode = 'notJson' | 'notOurs' | 'damaged' | 'tooLarge';

const BACKUP_MESSAGES: Record<BackupErrorCode, string> = {
  notJson: 'This file is not a valid ProfitCalc backup (not JSON).',
  notOurs: 'This file is not a ProfitCalc backup.',
  damaged: 'This backup is damaged or was made by a newer version of ProfitCalc.',
  tooLarge: 'This file is too large to be a ProfitCalc backup.',
};

/** `code` is translated by the UI; `message` is the English fallback. */
export class BackupError extends Error {
  constructor(public readonly code: BackupErrorCode) {
    super(BACKUP_MESSAGES[code]);
    this.name = 'BackupError';
  }
}

export async function createBackup(db: Db, now = new Date()): Promise<Backup> {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    settings: await loadSettings(db),
    products: await listProducts(db),
    history: await listHistory(db),
  };
}

export function parseBackup(json: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new BackupError('notJson');
  }
  const parsed = backupSchema.safeParse(raw);
  if (!parsed.success) {
    const isOurs = typeof raw === 'object' && raw !== null && (raw as { format?: unknown }).format === BACKUP_FORMAT;
    throw new BackupError(isOurs ? 'damaged' : 'notOurs');
  }
  return { ...parsed.data, format: BACKUP_FORMAT, settings: parseSettings(parsed.data.settings) };
}

export type RestoreMode = 'replace' | 'merge';

export interface RestoreSummary {
  products: number;
  history: number;
}

/**
 * Restores in a single transaction so a failure leaves existing data intact.
 * "merge" keeps existing rows and overwrites ones with the same id when the
 * backup copy is newer. Onboarding state is kept as it is on this device.
 */
export async function restoreBackup(db: Db, backup: Backup, mode: RestoreMode): Promise<RestoreSummary> {
  let products = 0;
  let history = 0;
  const current = await loadSettings(db);
  await db.withTransactionAsync(async () => {
    if (mode === 'replace') {
      await db.runAsync('DELETE FROM products', []);
      await db.runAsync('DELETE FROM history', []);
    }
    for (const p of backup.products) {
      if (mode === 'merge') {
        const existing = await db.getFirstAsync<{ updated_at: number }>(
          'SELECT updated_at FROM products WHERE id = ?',
          [p.id],
        );
        if (existing && existing.updated_at >= p.updatedAt) continue;
      }
      await upsertProduct(db, p);
      products += 1;
    }
    for (const h of backup.history) {
      const res = await db.runAsync(
        `INSERT OR IGNORE INTO history (id, product_id, name, currency, data, profit, margin, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [h.id, h.productId, h.fields.name, h.fields.currency, JSON.stringify(h.fields), h.profit, h.margin, h.createdAt],
      );
      history += res.changes;
    }
  });
  await saveSettings(db, { ...backup.settings, onboardingCompleted: current.onboardingCompleted });
  return { products, history };
}

export function backupFileName(now = new Date()): string {
  const d = now.toISOString().slice(0, 10);
  return `profitcalc-backup-${d}.json`;
}

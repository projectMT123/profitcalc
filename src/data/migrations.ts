import type { Db } from './db';

/**
 * Ordered, append-only migrations. Never edit a released migration: add a new one.
 * The index + 1 is stored in PRAGMA user_version.
 */
export const MIGRATIONS: readonly string[] = [
  `
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    sku TEXT NOT NULL DEFAULT '',
    currency TEXT NOT NULL,
    data TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_products_updated ON products(updated_at DESC);
  CREATE TABLE IF NOT EXISTS history (
    id TEXT PRIMARY KEY NOT NULL,
    product_id TEXT,
    name TEXT NOT NULL,
    currency TEXT NOT NULL,
    data TEXT NOT NULL,
    profit TEXT NOT NULL,
    margin TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_history_created ON history(created_at DESC);
  CREATE TABLE IF NOT EXISTS entitlements (
    sku TEXT PRIMARY KEY NOT NULL,
    platform TEXT NOT NULL,
    transaction_id TEXT,
    purchase_token TEXT,
    purchased_at INTEGER,
    updated_at INTEGER NOT NULL
  );
  `,
];

export const SCHEMA_VERSION = MIGRATIONS.length;

export async function migrate(db: Db): Promise<number> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  const current = row?.user_version ?? 0;
  if (current > SCHEMA_VERSION) {
    throw new Error(
      `Database schema ${current} is newer than this app supports (${SCHEMA_VERSION}). Update the app.`,
    );
  }
  for (let v = current; v < SCHEMA_VERSION; v += 1) {
    const sql = MIGRATIONS[v]!;
    await db.withTransactionAsync(async () => {
      await db.execAsync(sql);
      await db.execAsync(`PRAGMA user_version = ${v + 1}`);
    });
  }
  return SCHEMA_VERSION;
}

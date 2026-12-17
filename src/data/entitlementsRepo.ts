import type { Db } from './db';

export interface Entitlement {
  sku: string;
  platform: string;
  transactionId: string | null;
  purchaseToken: string | null;
  purchasedAt: number | null;
  updatedAt: number;
}

interface Row {
  sku: string;
  platform: string;
  transaction_id: string | null;
  purchase_token: string | null;
  purchased_at: number | null;
  updated_at: number;
}

export async function getEntitlement(db: Db, sku: string): Promise<Entitlement | null> {
  const r = await db.getFirstAsync<Row>('SELECT * FROM entitlements WHERE sku = ?', [sku]);
  return r
    ? {
        sku: r.sku,
        platform: r.platform,
        transactionId: r.transaction_id,
        purchaseToken: r.purchase_token,
        purchasedAt: r.purchased_at,
        updatedAt: r.updated_at,
      }
    : null;
}

export async function saveEntitlement(db: Db, e: Entitlement): Promise<void> {
  await db.runAsync(
    `INSERT OR REPLACE INTO entitlements (sku, platform, transaction_id, purchase_token, purchased_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [e.sku, e.platform, e.transactionId, e.purchaseToken, e.purchasedAt, e.updatedAt],
  );
}

export async function removeEntitlement(db: Db, sku: string): Promise<void> {
  await db.runAsync('DELETE FROM entitlements WHERE sku = ?', [sku]);
}

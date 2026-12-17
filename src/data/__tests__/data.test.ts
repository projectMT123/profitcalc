/**
 * @jest-environment node
 */
import { emptyProductFields } from '../../domain/product';
import { DEFAULT_SETTINGS } from '../../domain/settings';
import { BackupError, createBackup, parseBackup, restoreBackup } from '../backup';
import { getEntitlement, removeEntitlement, saveEntitlement } from '../entitlementsRepo';
import { addHistory, clearHistory, listHistory } from '../historyRepo';
import { MIGRATIONS, SCHEMA_VERSION, migrate } from '../migrations';
import {
  countProducts,
  createProduct,
  deleteProduct,
  duplicateProduct,
  getProduct,
  listProducts,
  updateProduct,
} from '../productsRepo';
import { loadSettings, saveSettings } from '../settingsRepo';
import { createTestDb } from './testDb';

async function freshDb() {
  const db = createTestDb();
  await migrate(db);
  return db;
}

const widget = { ...emptyProductFields(), name: 'Widget', sku: 'W-1', sellingPrice: '118', productCost: '50' };

describe('migrations', () => {
  it('migrates to the latest version and is idempotent', async () => {
    const db = createTestDb();
    expect(await migrate(db)).toBe(SCHEMA_VERSION);
    expect(await migrate(db)).toBe(SCHEMA_VERSION);
    const v = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
    expect(v?.user_version).toBe(MIGRATIONS.length);
  });

  it('refuses a database from a newer app version', async () => {
    const db = createTestDb();
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION + 1}`);
    await expect(migrate(db)).rejects.toThrow(/newer/);
  });
});

describe('settings', () => {
  it('returns defaults on an empty database', async () => {
    const db = await freshDb();
    expect(await loadSettings(db)).toEqual(DEFAULT_SETTINGS);
  });

  it('persists a patch and ignores corrupt values', async () => {
    const db = await freshDb();
    await saveSettings(db, { defaultCurrency: 'EUR', themeMode: 'dark' });
    await db.runAsync("UPDATE settings SET value = '{bad' WHERE key = 'numberStyle'", []);
    await db.runAsync("UPDATE settings SET value = '\"XYZ\"' WHERE key = 'feeBase'", []);
    const s = await loadSettings(db);
    expect(s.defaultCurrency).toBe('EUR');
    expect(s.themeMode).toBe('dark');
    expect(s.numberStyle).toBe(DEFAULT_SETTINGS.numberStyle);
    expect(s.feeBase).toBe(DEFAULT_SETTINGS.feeBase);
  });

  it('rejects invalid patches', async () => {
    const db = await freshDb();
    await expect(saveSettings(db, { defaultVatPercent: '150' })).rejects.toThrow();
  });
});

describe('products', () => {
  it('creates, reads, updates, duplicates, searches and deletes', async () => {
    const db = await freshDb();
    const p = await createProduct(db, widget, 1000);
    expect((await getProduct(db, p.id))?.name).toBe('Widget');

    const u = await updateProduct(db, p.id, { ...widget, name: 'Widget Pro' }, 2000);
    expect(u.createdAt).toBe(1000);
    expect(u.updatedAt).toBe(2000);

    const copy = await duplicateProduct(db, p.id, 3000);
    expect(copy.name).toBe('Widget Pro (copy)');
    expect(await countProducts(db)).toBe(2);

    const list = await listProducts(db);
    expect(list.map((x) => x.id)).toEqual([copy.id, p.id]);
    expect(await listProducts(db, 'w-1')).toHaveLength(2);
    expect(await listProducts(db, '100%')).toHaveLength(0);

    await deleteProduct(db, p.id);
    expect(await getProduct(db, p.id)).toBeNull();
  });

  it('rejects invalid values', async () => {
    const db = await freshDb();
    await expect(createProduct(db, { ...widget, productCost: '-3' })).rejects.toThrow('invalid');
  });

  it('skips corrupt rows instead of crashing', async () => {
    const db = await freshDb();
    await createProduct(db, widget);
    await db.runAsync(
      "INSERT INTO products (id, name, sku, currency, data, created_at, updated_at) VALUES ('x','x','','MKD','{oops',1,1)",
      [],
    );
    expect(await listProducts(db)).toHaveLength(1);
  });
});

describe('history', () => {
  it('records calculations with exact decimal results', async () => {
    const db = await freshDb();
    const e = await addHistory(db, widget, { limit: null, now: 5 });
    expect(e.profit).toBe('50');
    const [first] = await listHistory(db);
    expect(first?.fields.name).toBe('Widget');
  });

  it('prunes to the free-tier limit', async () => {
    const db = await freshDb();
    for (let i = 0; i < 25; i += 1) await addHistory(db, { ...widget, name: `#${i}` }, { limit: 20, now: i });
    const list = await listHistory(db);
    expect(list).toHaveLength(20);
    expect(list[0]?.fields.name).toBe('#24');
    expect(list[19]?.fields.name).toBe('#5');
    await clearHistory(db);
    expect(await listHistory(db)).toHaveLength(0);
  });
});

describe('entitlements', () => {
  it('saves, reads and removes', async () => {
    const db = await freshDb();
    await saveEntitlement(db, {
      sku: 'profitcalc_premium',
      platform: 'ios',
      transactionId: 't1',
      purchaseToken: null,
      purchasedAt: 1,
      updatedAt: 2,
    });
    expect((await getEntitlement(db, 'profitcalc_premium'))?.transactionId).toBe('t1');
    await removeEntitlement(db, 'profitcalc_premium');
    expect(await getEntitlement(db, 'profitcalc_premium')).toBeNull();
  });
});

describe('backup and restore', () => {
  it('round-trips through JSON with replace', async () => {
    const src = await freshDb();
    await saveSettings(src, { defaultCurrency: 'USD', onboardingCompleted: true });
    const p = await createProduct(src, widget);
    await addHistory(src, widget, { productId: p.id, limit: null });
    const json = JSON.stringify(await createBackup(src));

    const dst = await freshDb();
    await createProduct(dst, { ...widget, name: 'Will be replaced' });
    const summary = await restoreBackup(dst, parseBackup(json), 'replace');
    expect(summary).toEqual({ products: 1, history: 1 });
    const products = await listProducts(dst);
    expect(products.map((x) => x.name)).toEqual(['Widget']);
    const s = await loadSettings(dst);
    expect(s.defaultCurrency).toBe('USD');
    expect(s.onboardingCompleted).toBe(false); // device-local
  });

  it('merge keeps newer local rows and skips duplicate history', async () => {
    const db = await freshDb();
    const p = await createProduct(db, widget, 100);
    await addHistory(db, widget, { limit: null });
    const backup = await createBackup(db);
    await updateProduct(db, p.id, { ...widget, name: 'Newer local' }, 200);
    const summary = await restoreBackup(db, backup, 'merge');
    expect(summary).toEqual({ products: 0, history: 0 });
    expect((await getProduct(db, p.id))?.name).toBe('Newer local');
  });

  it('rejects files that are not backups', () => {
    expect(() => parseBackup('not json')).toThrow(BackupError);
    expect(() => parseBackup('{"hello":1}')).toThrow('not a ProfitCalc backup');
    expect(() => parseBackup('{"format":"profitcalc-backup","version":99}')).toThrow('damaged or was made by a newer');
  });

  it('rejects backups with invalid product values', async () => {
    const db = await freshDb();
    await createProduct(db, widget);
    const b = await createBackup(db);
    const tampered = JSON.parse(JSON.stringify(b));
    tampered.products[0].productCost = '-10';
    expect(() => parseBackup(JSON.stringify(tampered))).toThrow(BackupError);
  });

  it('a failing restore leaves data untouched', async () => {
    const db = await freshDb();
    await createProduct(db, widget);
    const b = await createBackup(db);
    const broken = { ...b, products: [{ ...b.products[0]!, id: '' }] };
    await expect(restoreBackup(db, broken, 'replace')).rejects.toThrow();
    expect(await listProducts(db)).toHaveLength(1);
  });
});

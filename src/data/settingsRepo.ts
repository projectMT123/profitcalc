import { DEFAULT_SETTINGS, parseSettings, settingsSchema, type Settings } from '../domain/settings';
import type { Db } from './db';

export async function loadSettings(db: Db): Promise<Settings> {
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings', []);
  const raw: Record<string, unknown> = {};
  for (const r of rows) {
    try {
      raw[r.key] = JSON.parse(r.value);
    } catch {
      // Ignore a corrupt value; the default will be used.
    }
  }
  return rows.length ? parseSettings(raw) : { ...DEFAULT_SETTINGS };
}

export async function saveSettings(db: Db, patch: Partial<Settings>): Promise<Settings> {
  const current = await loadSettings(db);
  const next = settingsSchema.parse({ ...current, ...patch });
  await db.withTransactionAsync(async () => {
    for (const [key, value] of Object.entries(next)) {
      await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, JSON.stringify(value)]);
    }
  });
  return next;
}

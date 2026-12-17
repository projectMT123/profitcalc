import type { SQLiteDatabase } from 'expo-sqlite';
import type { BindValue, Db } from './db';

/** Adapts expo-sqlite's database to the repositories' Db interface. */
export function fromExpoSqlite(db: SQLiteDatabase): Db {
  return {
    execAsync: (sql) => db.execAsync(sql),
    runAsync: async (sql, params: BindValue[]) => {
      const r = await db.runAsync(sql, params);
      return { changes: r.changes };
    },
    getAllAsync: <T,>(sql: string, params: BindValue[]) => db.getAllAsync<T>(sql, params),
    getFirstAsync: <T,>(sql: string, params: BindValue[]) => db.getFirstAsync<T>(sql, params),
    withTransactionAsync: (task) => db.withTransactionAsync(task),
  };
}

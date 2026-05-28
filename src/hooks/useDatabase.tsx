/**
 * Database access hook.
 *
 * Provides access to the IDatabase instance through React Context.
 * The actual database initialization and migration are handled by
 * the storage module and the bootstrap process.
 *
 * This hook will be fully implemented when the storage module is completed.
 */

import { createContext, useContext, type ReactNode } from 'react';

// Forward declaration of IDatabase interface (defined fully in src/storage/database.ts)
export interface IDatabase {
  query<T>(sql: string, params?: unknown[]): Promise<T[]>;
  execute(sql: string, params?: unknown[]): Promise<number>;
  transaction<T>(fn: (tx: ITransaction) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export interface ITransaction {
  query<T>(sql: string, params?: unknown[]): Promise<T[]>;
  execute(sql: string, params?: unknown[]): Promise<number>;
}

const DatabaseContext = createContext<IDatabase | null>(null);

export function DatabaseProvider({
  children,
  db,
}: {
  children: ReactNode;
  db: IDatabase;
}) {
  return <DatabaseContext.Provider value={db}>{children}</DatabaseContext.Provider>;
}

export function useDatabase(): IDatabase {
  const db = useContext(DatabaseContext);
  if (!db) {
    throw new Error('useDatabase must be used within a DatabaseProvider');
  }
  return db;
}

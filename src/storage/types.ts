/**
 * Storage layer type definitions.
 *
 * These types are shared across the storage layer (database, repositories, migrations).
 * Concrete entity types with their full schemas are defined in each repository module,
 * but common utility types live here.
 */

// ---------------------------------------------------------------------------
// Database abstraction interfaces (compatible with src/hooks/useDatabase.tsx)
// ---------------------------------------------------------------------------

/** Read/write transaction handle */
export interface ITransaction {
  query<T>(sql: string, params?: unknown[]): Promise<T[]>;
  execute(sql: string, params?: unknown[]): Promise<number>;
}

/** Database connection abstraction */
export interface IDatabase {
  /** Execute a read query, returning typed rows */
  query<T>(sql: string, params?: unknown[]): Promise<T[]>;
  /** Execute a write statement, returning the number of affected rows */
  execute(sql: string, params?: unknown[]): Promise<number>;
  /** Execute work inside a transaction (auto-rollback on failure) */
  transaction<T>(fn: (tx: ITransaction) => Promise<T>): Promise<T>;
  /** Close the database connection */
  close(): Promise<void>;
}

// ---------------------------------------------------------------------------
// Utility types
// ---------------------------------------------------------------------------

/** Represents a raw database row with snake_case columns */
export type Row<T> = {
  [K in keyof T]: T[K];
};

/** Common timestamp fields present on all entities */
export interface TimestampFields {
  created_at: number;
}

// ---------------------------------------------------------------------------
// Error types
// ---------------------------------------------------------------------------

/** Database error wrapper */
export class DatabaseError extends Error {
  constructor(
    message: string,
    public readonly sql?: string,
    public readonly cause?: Error,
  ) {
    super(message);
    this.name = 'DatabaseError';
  }
}

/** Validation error for business logic */
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

/** Entity not found error */
export class NotFoundError extends Error {
  constructor(entity: string, id: string) {
    super(`${entity} with id '${id}' not found`);
    this.name = 'NotFoundError';
  }
}

/** Data conflict error (e.g., import conflicts) */
export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

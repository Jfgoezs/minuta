import { Pool, type QueryResultRow } from 'pg';

const global = globalThis as { minutaPool?: Pool };

// Una sola conexión compartida, también cuando Next recarga en desarrollo
function obtener(): Pool {
  global.minutaPool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 5_000 });
  return global.minutaPool;
}

export const consultar = async <T extends QueryResultRow>(sql: string, valores: unknown[] = []): Promise<T[]> =>
  (await obtener().query<T>(sql, valores)).rows;

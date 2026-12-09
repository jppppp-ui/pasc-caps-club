import "server-only";
import { Pool, types, type PoolClient, type QueryResultRow } from "pg";

declare global {
  // eslint-disable-next-line no-var
  var __pascPool: Pool | undefined;
}

function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Falta la variable de entorno DATABASE_URL");
  const ssl =
    process.env.DATABASE_SSL === "false" || /localhost|127\.0\.0\.1/.test(connectionString)
      ? undefined
      : { rejectUnauthorized: false };
  const p = new Pool({ connectionString, ssl, max: Number(process.env.DATABASE_POOL_MAX ?? 5) });
  return p;
}

export function pool(): Pool {
  if (!globalThis.__pascPool) globalThis.__pascPool = createPool();
  return globalThis.__pascPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) {
  const res = await pool().query<T>(text, params);
  return res.rows;
}

export async function one<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

/** Ejecuta fn dentro de una transacción SERIALIZABLE-safe (READ COMMITTED + bloqueos de fila). */
export async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

// Devuelve las columnas DATE como texto 'YYYY-MM-DD' (evita desfases de zona horaria)
types.setTypeParser(1082, (v: string) => v);
// numeric -> number
types.setTypeParser(1700, (v: string) => Number(v));
// bigint (count) -> number
types.setTypeParser(20, (v: string) => Number(v));

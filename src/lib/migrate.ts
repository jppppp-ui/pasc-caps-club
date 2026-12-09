import { pool } from "./db";
import { SCHEMA_SQL, SCHEMA_VERSION } from "./schema.generated";

/**
 * Crea o actualiza las tablas automáticamente al arrancar el servidor.
 * Solo ejecuta el esquema si la versión guardada es distinta (un candado evita ejecuciones simultáneas).
 */
export async function ensureSchema() {
  if (!process.env.DATABASE_URL) {
    console.error("[PASC CLUB] Falta la variable DATABASE_URL");
    return;
  }
  const client = await pool().connect();
  try {
    const exists = await client.query("SELECT to_regclass('public.settings') IS NOT NULL AS ok");
    if (exists.rows[0].ok) {
      const v = await client.query("SELECT value #>> '{}' AS v FROM settings WHERE key = 'schema_version'");
      if (v.rows[0]?.v === SCHEMA_VERSION) return;
    }
    await client.query("SELECT pg_advisory_lock(727272)");
    try {
      await client.query(SCHEMA_SQL);
      await client.query(
        `INSERT INTO settings (key, value) VALUES ('schema_version', $1)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
        [JSON.stringify(SCHEMA_VERSION)],
      );
      console.log(`[PASC CLUB] Base de datos lista (esquema ${SCHEMA_VERSION})`);
    } finally {
      await client.query("SELECT pg_advisory_unlock(727272)");
    }
  } catch (e) {
    console.error("[PASC CLUB] No se pudo preparar la base de datos:", e);
  } finally {
    client.release();
  }
}

import type { PoolClient } from "pg";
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
      if (v.rows[0]?.v === SCHEMA_VERSION) return await fixRuleText(client);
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
      await fixRuleText(client);
    } finally {
      await client.query("SELECT pg_advisory_unlock(727272)");
    }
  } catch (e) {
    console.error("[PASC CLUB] No se pudo preparar la base de datos:", e);
  } finally {
    client.release();
  }
}

/**
 * Regla v2 (3 puntos por cada $100): actualiza el texto de beneficio de MEMBER solo si sigue siendo
 * el texto original de fábrica y la regla configurada es 3 × $100. Corre una sola vez y nunca en
 * despliegues de vista previa, para que producción no muestre la regla nueva antes de publicarla.
 */
async function fixRuleText(client: PoolClient) {
  if (process.env.VERCEL_ENV === "preview") return;
  const OLD = "Acumula 1 punto por cada $100 MXN";
  const NEW = "Acumula 3 puntos por cada $100 MXN";
  await client.query(
    `WITH mark AS (INSERT INTO settings (key, value) VALUES ('fix_rule_text_v2', 'true') ON CONFLICT (key) DO NOTHING RETURNING 1)
     UPDATE levels SET benefits = array_replace(benefits, $1, $2), updated_at = now()
     WHERE rank = 1 AND EXISTS (SELECT 1 FROM mark) AND $1 = ANY(benefits)
       AND (SELECT value #>> '{}' FROM settings WHERE key = 'points_per_block') = '3'
       AND (SELECT value #>> '{}' FROM settings WHERE key = 'money_per_point') = '100'`,
    [OLD, NEW],
  );
}

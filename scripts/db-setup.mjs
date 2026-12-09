// Crea/actualiza las tablas. Uso: npm run db:setup  (lee DATABASE_URL de .env.local o del entorno)
import { readFileSync, existsSync } from "node:fs";
import pg from "pg";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Falta DATABASE_URL");
  process.exit(1);
}
const ssl = /localhost|127\.0\.0\.1/.test(url) || process.env.DATABASE_SSL === "false" ? undefined : { rejectUnauthorized: false };
const client = new pg.Client({ connectionString: url, ssl });
await client.connect();
await client.query(readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8"));
await client.end();
console.log("✔ Base de datos lista");

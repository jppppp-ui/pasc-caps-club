// Copia db/schema.sql a un módulo TS para que el servidor cree/actualice las tablas solo al arrancar.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const sql = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8");
const version = createHash("sha256").update(sql).digest("hex").slice(0, 16);
writeFileSync(new URL("../src/lib/schema.generated.ts", import.meta.url),
  `// Archivo generado por scripts/gen-schema.mjs a partir de db/schema.sql. No editar a mano.\nexport const SCHEMA_VERSION = ${JSON.stringify(version)};\nexport const SCHEMA_SQL = ${JSON.stringify(sql)};\n`);
console.log("✔ schema.generated.ts", version);

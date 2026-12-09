// Respaldo completo en JSON.
//   npm run db:backup                         → backups/pasc-club-AAAA-MM-DD.json
//   npm run db:restore -- backups/archivo.json → restaura en una base recién creada (después de db:setup)
import { writeFileSync, readFileSync, mkdirSync, existsSync } from "node:fs";
import pg from "pg";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.DATABASE_URL;
const ssl = /localhost|127\.0\.0\.1/.test(url ?? "") || process.env.DATABASE_SSL === "false" ? undefined : { rejectUnauthorized: false };
const TABLES = ["users", "settings", "levels", "images", "customers", "purchases", "rewards", "redemptions", "point_movements", "promotions", "notifications", "audit_log"];
const JSON_COLS = { settings: ["value"], audit_log: ["details"] };

const client = new pg.Client({ connectionString: url, ssl });
await client.connect();

if (process.argv[2] === "restore") {
  const data = JSON.parse(readFileSync(process.argv[3], "utf8"));
  await client.query("BEGIN");
  await client.query("ALTER TABLE point_movements DISABLE TRIGGER point_movements_immutable");
  for (const t of TABLES) {
    const rows = data.tables[t] ?? [];
    for (const r of rows) {
      if (t === "images" && r.data) r.data = Buffer.from(r.data, "base64");
      for (const c of JSON_COLS[t] ?? []) r[c] = JSON.stringify(r[c]);
      const cols = Object.keys(r);
      const upsert = t === "settings" || t === "levels"
        ? `ON CONFLICT (${t === "settings" ? "key" : "rank"}) DO UPDATE SET ${cols.map((c) => `"${c}"=EXCLUDED."${c}"`).join(",")}`
        : "ON CONFLICT DO NOTHING";
      await client.query(
        `INSERT INTO ${t} (${cols.map((c) => `"${c}"`).join(",")}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(",")}) ${upsert}`,
        cols.map((c) => r[c]),
      );
    }
    console.log(`  ${t}: ${rows.length}`);
  }
  for (const t of ["point_movements", "notifications", "audit_log"]) {
    await client.query(`SELECT setval('${t}_id_seq', greatest(1, (SELECT coalesce(max(id), 1) FROM ${t})))`);
  }
  await client.query("ALTER TABLE point_movements ENABLE TRIGGER point_movements_immutable");
  await client.query("COMMIT");
  console.log("✔ Restauración completa");
} else {
  const out = { app: "PASC CAPS CLUB", created_at: new Date().toISOString(), tables: {} };
  for (const t of TABLES) {
    const { rows } = await client.query(`SELECT * FROM ${t}`);
    if (t === "images") rows.forEach((r) => (r.data = r.data.toString("base64")));
    out.tables[t] = rows;
  }
  mkdirSync("backups", { recursive: true });
  const f = `backups/pasc-club-${new Date().toISOString().slice(0, 10)}.json`;
  writeFileSync(f, JSON.stringify(out));
  console.log(`✔ Respaldo guardado en ${f}`);
}
await client.end();

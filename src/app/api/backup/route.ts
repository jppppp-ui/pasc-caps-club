import { getSessionUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { auditLog } from "@/lib/loyalty";

const TABLES = ["users", "settings", "levels", "images", "customers", "purchases", "rewards", "redemptions", "point_movements", "promotions", "notifications", "audit_log"];

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "owner") return new Response("No autorizado", { status: 403 });
  const out: Record<string, unknown> = { app: "PASC CAPS CLUB", created_at: new Date().toISOString(), tables: {} };
  for (const t of TABLES) {
    const rows = await query(`SELECT * FROM ${t}`);
    if (t === "images") rows.forEach((r) => (r.data = (r.data as Buffer).toString("base64")));
    (out.tables as Record<string, unknown>)[t] = rows;
  }
  await auditLog(user.id, "create", "backup", null, {});
  const name = `pasc-club-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
  return new Response(JSON.stringify(out), {
    headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" },
  });
}

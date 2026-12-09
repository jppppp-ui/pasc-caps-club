import { getSessionUser } from "@/lib/auth";
import { searchCustomers } from "@/lib/search";
import { getLevels, levelInfo } from "@/lib/loyalty";

/** Búsqueda dinámica de clientes para el panel (solo administradores). */
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role === "customer") return Response.json({ error: "No autorizado" }, { status: 403 });
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return Response.json({ results: [] });
  const [levels, { rows }] = await Promise.all([getLevels(), searchCustomers({ q, pageSize: 8 })]);
  return Response.json(
    {
      results: rows.map((c) => {
        const l = levelInfo(c.lifetime_points, levels).current;
        return { id: c.id, name: c.full_name, code: c.code, phone: c.phone, points: c.points_balance, active: c.active, level: { name: l.name, accent: l.accent, rank: l.rank } };
      }),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

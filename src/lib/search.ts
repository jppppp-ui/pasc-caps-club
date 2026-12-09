import "server-only";
import { query } from "./db";
import { normalizePhone } from "./format";
import { getLevels } from "./loyalty";

export type CustomerRow = {
  id: string; code: string; full_name: string; phone: string; email: string | null; active: boolean;
  points_balance: number; lifetime_points: number; total_spent: number; purchases_count: number; created_at: string;
};

/** Busca por nombre, teléfono o código. Filtra por nivel (rango) y estado. */
export async function searchCustomers(opts: { q?: string; level?: number; status?: string; page?: number; pageSize?: number }) {
  const where: string[] = [];
  const params: unknown[] = [];
  const q = opts.q?.trim();
  if (q) {
    const code = q.toUpperCase().replace(/^PASCCLUB:/, "");
    const phone = normalizePhone(q);
    params.push(`%${q.toLowerCase()}%`, code, phone.length >= 4 ? `%${phone}%` : "__none__");
    where.push(`(lower(full_name) LIKE $${params.length - 2} OR code = $${params.length - 1} OR phone LIKE $${params.length})`);
  }
  if (opts.level) {
    const levels = await getLevels();
    const l = levels.find((x) => x.rank === opts.level);
    const next = levels.find((x) => x.rank === (opts.level ?? 0) + 1);
    if (l) {
      params.push(l.min_points);
      where.push(`lifetime_points >= $${params.length}`);
      if (next) { params.push(next.min_points); where.push(`lifetime_points < $${params.length}`); }
    }
  }
  if (opts.status === "activos") where.push("active");
  if (opts.status === "inactivos") where.push("NOT active");
  const size = opts.pageSize ?? 25;
  const page = Math.max(1, opts.page ?? 1);
  params.push(size + 1, (page - 1) * size);
  const rows = await query<CustomerRow>(
    `SELECT id, code, full_name, phone, email, active, points_balance, lifetime_points, total_spent, purchases_count, created_at
       FROM customers ${where.length ? "WHERE " + where.join(" AND ") : ""}
      ORDER BY ${q ? "(code = $2) DESC, " : ""}created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
  return { rows: rows.slice(0, size), hasMore: rows.length > size, page };
}

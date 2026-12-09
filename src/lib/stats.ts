import "server-only";
import { one, query } from "./db";
import { getLevels } from "./loyalty";

export async function kpis() {
  const levels = await getLevels();
  const vip = levels.find((l) => l.rank === 5)!;
  const premium = levels.find((l) => l.rank === 4)!;
  return one<{
    customers: number; new_week: number; vip: number; premium: number; purchases: number; purchases_week: number; revenue: number;
    points_issued: number; points_redeemed: number; pending_redemptions: number; balance_total: number;
  }>(
    `SELECT
      (SELECT count(*) FROM customers WHERE active)::int AS customers,
      (SELECT count(*) FROM customers WHERE created_at >= now() - interval '7 days')::int AS new_week,
      (SELECT count(*) FROM customers WHERE active AND lifetime_points >= $1)::int AS vip,
      (SELECT count(*) FROM customers WHERE active AND lifetime_points >= $2 AND lifetime_points < $1)::int AS premium,
      (SELECT count(*) FROM purchases WHERE status='valid')::int AS purchases,
      (SELECT count(*) FROM purchases WHERE status='valid' AND created_at >= now() - interval '7 days')::int AS purchases_week,
      (SELECT coalesce(sum(amount),0) FROM purchases WHERE status='valid') AS revenue,
      (SELECT coalesce(sum(points),0) FROM point_movements WHERE points > 0 AND type IN ('purchase','manual_add','correction'))::int
        - (SELECT coalesce(sum(-points),0) FROM point_movements WHERE type = 'purchase_void' OR (type='correction' AND points < 0))::int AS points_issued,
      (SELECT coalesce(sum(points_spent),0) FROM redemptions WHERE status <> 'cancelled')::int AS points_redeemed,
      (SELECT count(*) FROM redemptions WHERE status='pending')::int AS pending_redemptions,
      (SELECT coalesce(sum(points_balance),0) FROM customers)::int AS balance_total`,
    [vip.min_points, premium.min_points],
  );
}

/** Serie semanal de las últimas N semanas (lunes a domingo, hora de México). */
export async function weekly(weeks = 12) {
  return query<{ week: string; new_customers: number; purchases: number; revenue: number; issued: number; redeemed: number }>(
    `WITH w AS (
       SELECT generate_series(date_trunc('week', now() AT TIME ZONE 'America/Mexico_City') - ($1::int - 1) * interval '1 week', date_trunc('week', now() AT TIME ZONE 'America/Mexico_City'), interval '1 week') AS wk
     )
     SELECT to_char(w.wk, 'DD/MM') AS week,
       (SELECT count(*) FROM customers c WHERE date_trunc('week', c.created_at AT TIME ZONE 'America/Mexico_City') = w.wk)::int AS new_customers,
       (SELECT count(*) FROM purchases p WHERE p.status='valid' AND date_trunc('week', p.created_at AT TIME ZONE 'America/Mexico_City') = w.wk)::int AS purchases,
       (SELECT coalesce(sum(amount),0) FROM purchases p WHERE p.status='valid' AND date_trunc('week', p.created_at AT TIME ZONE 'America/Mexico_City') = w.wk) AS revenue,
       (SELECT coalesce(sum(points),0) FROM point_movements m WHERE m.points > 0 AND m.type IN ('purchase','manual_add','correction') AND date_trunc('week', m.created_at AT TIME ZONE 'America/Mexico_City') = w.wk)::int AS issued,
       (SELECT coalesce(sum(points_spent),0) FROM redemptions r WHERE r.status <> 'cancelled' AND date_trunc('week', r.created_at AT TIME ZONE 'America/Mexico_City') = w.wk)::int AS redeemed
     FROM w ORDER BY w.wk`,
    [weeks],
  );
}

export async function topCustomers(limit = 8) {
  return query<{ id: string; full_name: string; code: string; purchases_count: number; total_spent: number; lifetime_points: number }>(
    `SELECT id, full_name, code, purchases_count, total_spent, lifetime_points FROM customers
      WHERE active AND purchases_count > 0 ORDER BY purchases_count DESC, total_spent DESC LIMIT $1`,
    [limit],
  );
}

export async function levelDistribution() {
  const levels = await getLevels();
  const rows = await query<{ lifetime_points: number }>("SELECT lifetime_points FROM customers WHERE active");
  return levels.map((l, i) => {
    const next = levels[i + 1];
    return { level: l, count: rows.filter((r) => r.lifetime_points >= l.min_points && (!next || r.lifetime_points < next.min_points)).length };
  });
}

import "server-only";
import { cache } from "react";
import { one, query } from "./db";
import { getLevels, getSettings, levelInfo } from "./loyalty";
import type { Promo } from "@/components/promo-card";

export const getMe = cache(async (customerId: string) => {
  const [c, levels, settings] = await Promise.all([
    one<{ id: string; code: string; full_name: string; phone: string; email: string | null; points_balance: number; lifetime_points: number;
      total_spent: number; purchases_count: number; level_seen_rank: number; created_at: string }>(
      "SELECT id, code, full_name, phone, email, points_balance, lifetime_points, total_spent, purchases_count, level_seen_rank, created_at FROM customers WHERE id = $1",
      [customerId]),
    getLevels(), getSettings(),
  ]);
  return { c: c!, levels, settings, info: levelInfo(c!.lifetime_points, levels) };
});

export type RewardView = { id: string; name: string; description: string; image_id: string | null; points_cost: number; min_level_rank: number; ends_at: string | null; stock: number | null };

export async function visibleRewards() {
  return query<RewardView>(
    `SELECT id, name, description, image_id, points_cost, min_level_rank, ends_at, stock FROM rewards
      WHERE active AND deleted_at IS NULL AND (starts_at IS NULL OR starts_at <= mx_today()) AND (ends_at IS NULL OR ends_at >= mx_today())
      ORDER BY points_cost`);
}

/** Promociones vigentes para el nivel del cliente (las vencidas nunca se muestran). */
export async function visiblePromos(rank: number, limit = 50) {
  return query<Promo>(
    `SELECT id, title, description, image_id, old_price, promo_price, category, min_level_rank, starts_at, ends_at, active FROM promotions
      WHERE active AND deleted_at IS NULL AND starts_at <= mx_today() AND ends_at >= mx_today() AND min_level_rank <= $1
      ORDER BY min_level_rank DESC, ends_at LIMIT $2`, [rank, limit]);
}

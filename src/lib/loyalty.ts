import "server-only";
import type { PoolClient } from "pg";
import { one, query, tx } from "./db";
import { newRedemptionCode } from "./codes";
import { num } from "./format";

// ───────────────────────── Tipos ─────────────────────────
export type Level = {
  rank: number;
  name: string;
  tagline: string;
  min_points: number;
  color: string;
  accent: string;
  benefits: string[];
};
export type Settings = {
  /** Importe en MXN de cada bloque de compra (ej. 100) */
  money_per_point: number;
  /** Puntos que otorga cada bloque (ej. 3) */
  points_per_block: number;
  near_reward_percent: number;
  slogan: string;
  allow_self_signup: boolean;
};
export class LoyaltyError extends Error {}

// ───────────────────────── Configuración ─────────────────────────
export async function getSettings(c?: PoolClient): Promise<Settings> {
  const sql = "SELECT key, value FROM settings";
  const rows = c ? (await c.query(sql)).rows : await query(sql);
  const m = Object.fromEntries(rows.map((r: { key: string; value: unknown }) => [r.key, r.value]));
  return {
    money_per_point: Number(m.money_per_point ?? 100),
    points_per_block: Number(m.points_per_block ?? 1),
    near_reward_percent: Number(m.near_reward_percent ?? 80),
    slogan: String(m.slogan ?? "Comprar tiene recompensas"),
    allow_self_signup: m.allow_self_signup !== false,
  };
}

export async function getLevels(c?: PoolClient): Promise<Level[]> {
  const sql = "SELECT rank, name, tagline, min_points, color, accent, benefits FROM levels ORDER BY rank";
  return c ? (await c.query<Level>(sql)).rows : await query<Level>(sql);
}

/** El nivel se calcula con los puntos históricos ganados (canjear no hace bajar de nivel). */
export function levelInfo(lifetime: number, levels: Level[]) {
  const sorted = [...levels].sort((a, b) => a.rank - b.rank);
  let current = sorted[0];
  for (const l of sorted) if (lifetime >= l.min_points) current = l;
  const next = sorted.find((l) => l.rank > current.rank) ?? null;
  const progress = next
    ? Math.max(0, Math.min(1, (lifetime - current.min_points) / Math.max(1, next.min_points - current.min_points)))
    : 1;
  const missing = next ? Math.max(0, next.min_points - lifetime) : 0;
  return { current, next, progress, missing };
}

/** Puntos = piso(importe × puntos_por_bloque ÷ importe_del_bloque). Ej.: $100 → 3, $500 → 15, $150 → 4. */
export const pointsForAmount = (amount: number, block: number, pointsPerBlock = 1) =>
  block > 0 ? Math.floor((amount * pointsPerBlock) / block + 1e-9) : 0;

// ───────────────────────── Libro de puntos ─────────────────────────
type MovementInput = {
  customerId: string;
  type: "purchase" | "purchase_void" | "manual_add" | "manual_deduct" | "correction" | "redemption" | "redemption_refund";
  points: number; // con signo
  affectsLevel: boolean;
  actorId: string | null;
  reason?: string | null;
  purchaseId?: string | null;
  redemptionId?: string | null;
  reversesId?: number | null;
};

/**
 * Único punto de escritura de puntos. Bloquea la fila del cliente (FOR UPDATE) para que dos
 * operaciones simultáneas no se pisen, valida que el saldo nunca sea negativo y deja el movimiento
 * en el historial inmutable. Genera las notificaciones correspondientes.
 */
async function applyMovement(c: PoolClient, m: MovementInput) {
  const cur = (
    await c.query<{ points_balance: number; lifetime_points: number; active: boolean }>(
      "SELECT points_balance, lifetime_points, active FROM customers WHERE id = $1 FOR UPDATE",
      [m.customerId],
    )
  ).rows[0];
  if (!cur) throw new LoyaltyError("Cliente no encontrado");
  const balance = cur.points_balance + m.points;
  const lifetime = m.affectsLevel ? Math.max(0, cur.lifetime_points + m.points) : cur.lifetime_points;
  if (balance < 0)
    throw new LoyaltyError(`Saldo insuficiente: el cliente tiene ${num(cur.points_balance)} puntos disponibles`);

  await c.query("UPDATE customers SET points_balance = $2, lifetime_points = $3, updated_at = now() WHERE id = $1", [
    m.customerId,
    balance,
    lifetime,
  ]);
  const mv = (
    await c.query<{ id: number }>(
      `INSERT INTO point_movements (customer_id, type, points, affects_level, balance_after, lifetime_after,
                                    purchase_id, redemption_id, reverses_id, reason, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
      [m.customerId, m.type, m.points, m.affectsLevel, balance, lifetime, m.purchaseId ?? null,
       m.redemptionId ?? null, m.reversesId ?? null, m.reason ?? null, m.actorId],
    )
  ).rows[0];

  await notifyAfterMovement(c, m, cur.lifetime_points, lifetime, balance);
  return { movementId: mv.id, balance, lifetime };
}

async function notify(c: PoolClient, customerId: string, type: string, title: string, body: string, dedupe?: string) {
  await c.query(
    `INSERT INTO notifications (customer_id, type, title, body, dedupe_key) VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (dedupe_key) DO NOTHING`,
    [customerId, type, title, body, dedupe ?? null],
  );
}

async function notifyAfterMovement(c: PoolClient, m: MovementInput, oldLifetime: number, lifetime: number, balance: number) {
  if (m.points > 0 && (m.type === "purchase" || m.type === "manual_add" || m.type === "correction")) {
    await notify(c, m.customerId, "points", `+${num(m.points)} puntos`,
      m.type === "purchase" ? `Gracias por tu compra. Ahora tienes ${num(balance)} puntos.` : `Se agregaron puntos a tu cuenta. Saldo: ${num(balance)}.`);
  }
  if (lifetime > oldLifetime) {
    const levels = await getLevels(c);
    const before = levelInfo(oldLifetime, levels).current;
    const after = levelInfo(lifetime, levels).current;
    if (after.rank > before.rank) {
      await notify(c, m.customerId, "level_up", `¡Subiste a ${after.name}!`,
        `Bienvenido al nivel ${after.name}. Descubre tus nuevos beneficios.`, `level:${m.customerId}:${after.rank}`);
    }
  }
  if (m.points > 0) await nearRewardNotices(c, m.customerId, balance, lifetime);
}

/** Aviso cuando el cliente está cerca de desbloquear una recompensa (una sola vez por recompensa). */
async function nearRewardNotices(c: PoolClient, customerId: string, balance: number, lifetime: number) {
  const settings = await getSettings(c);
  const rank = levelInfo(lifetime, await getLevels(c)).current.rank;
  const pct = settings.near_reward_percent / 100;
  const rewards = (
    await c.query<{ id: string; name: string; points_cost: number }>(
      `SELECT id, name, points_cost FROM rewards
        WHERE active AND deleted_at IS NULL AND min_level_rank <= $1
          AND (starts_at IS NULL OR starts_at <= mx_today()) AND (ends_at IS NULL OR ends_at >= mx_today())
          AND (stock IS NULL OR stock > 0)`,
      [rank],
    )
  ).rows;
  for (const r of rewards) {
    if (balance >= r.points_cost) {
      await notify(c, customerId, "reward_ready", `Ya puedes canjear: ${r.name}`,
        `Tienes los ${num(r.points_cost)} puntos necesarios.`, `ready:${customerId}:${r.id}:${r.points_cost}`);
    } else if (balance >= r.points_cost * pct) {
      await notify(c, customerId, "reward_near", `Estás cerca de: ${r.name}`,
        `Te faltan ${num(r.points_cost - balance)} puntos para desbloquearla.`, `near:${customerId}:${r.id}:${r.points_cost}`);
    }
  }
}

async function audit(c: PoolClient, actorId: string | null, action: string, entity: string, entityId: string | null, details: object = {}) {
  await c.query("INSERT INTO audit_log (actor_id, action, entity, entity_id, details) VALUES ($1,$2,$3,$4,$5)", [
    actorId, action, entity, entityId, JSON.stringify(details),
  ]);
}
export async function auditLog(actorId: string | null, action: string, entity: string, entityId: string | null, details: object = {}) {
  await query("INSERT INTO audit_log (actor_id, action, entity, entity_id, details) VALUES ($1,$2,$3,$4,$5)", [
    actorId, action, entity, entityId, JSON.stringify(details),
  ]);
}

// ───────────────────────── Compras ─────────────────────────
export async function registerPurchase(actorId: string, input: {
  customerId: string; amount: number; ticketRef: string | null; awardsPoints: boolean; notes: string | null; idempotencyKey: string;
}) {
  if (!(input.amount > 0) || input.amount > 1_000_000) throw new LoyaltyError("Importe inválido");
  return tx(async (c) => {
    // Idempotencia: si el mismo formulario se envía dos veces, se devuelve la compra original.
    const dup = (await c.query("SELECT id, points_awarded FROM purchases WHERE idempotency_key = $1", [input.idempotencyKey])).rows[0];
    if (dup) return { purchaseId: dup.id as string, points: dup.points_awarded as number, duplicate: true, balance: null as number | null, levelUp: null as string | null };

    const cust = (await c.query("SELECT id, active FROM customers WHERE id = $1 FOR UPDATE", [input.customerId])).rows[0];
    if (!cust) throw new LoyaltyError("Cliente no encontrado");
    if (!cust.active) throw new LoyaltyError("La cuenta del cliente está desactivada");

    if (input.ticketRef) {
      const t = (await c.query("SELECT id FROM purchases WHERE upper(ticket_ref) = upper($1) AND status = 'valid'", [input.ticketRef])).rows[0];
      if (t) throw new LoyaltyError(`El ticket ${input.ticketRef} ya fue registrado. No se duplicó la compra.`);
    }

    const settings = await getSettings(c);
    const points = input.awardsPoints ? pointsForAmount(input.amount, settings.money_per_point, settings.points_per_block) : 0;
    const p = (
      await c.query<{ id: string }>(
        `INSERT INTO purchases (customer_id, amount, points_awarded, awards_points, money_per_point, points_per_block, ticket_ref, idempotency_key, notes, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
        [input.customerId, input.amount, points, input.awardsPoints, settings.money_per_point, settings.points_per_block, input.ticketRef,
         input.idempotencyKey, input.notes, actorId],
      )
    ).rows[0];
    await c.query(
      "UPDATE customers SET total_spent = total_spent + $2, purchases_count = purchases_count + 1, updated_at = now() WHERE id = $1",
      [input.customerId, input.amount],
    );
    const before = (await c.query<{ points_balance: number; lifetime_points: number }>("SELECT points_balance, lifetime_points FROM customers WHERE id = $1", [input.customerId])).rows[0];
    let balance = before.points_balance, lifetime = before.lifetime_points;
    if (points > 0) {
      const r = await applyMovement(c, { customerId: input.customerId, type: "purchase", points, affectsLevel: true, actorId,
        purchaseId: p.id, reason: input.ticketRef ? `Ticket ${input.ticketRef}` : null });
      balance = r.balance; lifetime = r.lifetime;
    }
    const levels = await getLevels(c);
    const lvBefore = levelInfo(before.lifetime_points, levels).current, lvAfter = levelInfo(lifetime, levels).current;
    return { purchaseId: p.id, points, duplicate: false, balance, levelUp: lvAfter.rank > lvBefore.rank ? lvAfter.name : null };
  });
}

export async function voidPurchase(actorId: string, purchaseId: string, reason: string) {
  return tx(async (c) => {
    const p = (await c.query("SELECT * FROM purchases WHERE id = $1 FOR UPDATE", [purchaseId])).rows[0];
    if (!p) throw new LoyaltyError("Compra no encontrada");
    if (p.status === "voided") throw new LoyaltyError("La compra ya estaba anulada");
    const cust = (await c.query("SELECT points_balance FROM customers WHERE id = $1 FOR UPDATE", [p.customer_id])).rows[0];
    if (p.points_awarded > cust.points_balance)
      throw new LoyaltyError("El cliente ya usó parte de esos puntos. Cancela primero el canje o descuenta manualmente.");
    await c.query("UPDATE purchases SET status='voided', voided_at=now(), voided_by=$2, void_reason=$3 WHERE id=$1", [purchaseId, actorId, reason]);
    await c.query(
      "UPDATE customers SET total_spent = greatest(0, total_spent - $2), purchases_count = greatest(0, purchases_count - 1) WHERE id = $1",
      [p.customer_id, p.amount],
    );
    if (p.points_awarded > 0)
      await applyMovement(c, { customerId: p.customer_id, type: "purchase_void", points: -p.points_awarded, affectsLevel: true,
        actorId, purchaseId, reason });
    await audit(c, actorId, "void", "purchase", purchaseId, { reason, amount: p.amount });
  });
}

// ───────────────────────── Ajustes manuales ─────────────────────────
export type AdjustKind = "add" | "deduct" | "correction_add" | "correction_deduct";
export async function adjustPoints(actorId: string, customerId: string, kind: AdjustKind, points: number, reason: string) {
  if (!Number.isInteger(points) || points <= 0 || points > 100000) throw new LoyaltyError("Cantidad de puntos inválida");
  if (!reason.trim()) throw new LoyaltyError("Indica el motivo del ajuste");
  const map = {
    add: { type: "manual_add", sign: 1, level: true },
    deduct: { type: "manual_deduct", sign: -1, level: false },
    correction_add: { type: "correction", sign: 1, level: true },
    correction_deduct: { type: "correction", sign: -1, level: true },
  } as const;
  const k = map[kind];
  return tx((c) => applyMovement(c, { customerId, type: k.type, points: k.sign * points, affectsLevel: k.level, actorId, reason }));
}

/** Corrige un movimiento manual creando el movimiento inverso (el original queda en el historial). */
export async function reverseMovement(actorId: string, movementId: number, reason: string) {
  return tx(async (c) => {
    const mv = (await c.query("SELECT * FROM point_movements WHERE id = $1", [movementId])).rows[0];
    if (!mv) throw new LoyaltyError("Movimiento no encontrado");
    if (!["manual_add", "manual_deduct", "correction"].includes(mv.type))
      throw new LoyaltyError("Las compras se corrigen anulándolas y los canjes cancelándolos");
    const already = (await c.query("SELECT 1 FROM point_movements WHERE reverses_id = $1", [movementId])).rows[0];
    if (already) throw new LoyaltyError("Este movimiento ya fue corregido");
    return applyMovement(c, { customerId: mv.customer_id, type: "correction", points: -mv.points, affectsLevel: mv.affects_level,
      actorId, reversesId: movementId, reason: `Corrige movimiento #${movementId}: ${reason}` });
  });
}

// ───────────────────────── Canjes ─────────────────────────
export async function redeemReward(customerId: string, rewardId: string, actorId: string | null) {
  return tx(async (c) => {
    const r = (await c.query("SELECT * FROM rewards WHERE id = $1 FOR UPDATE", [rewardId])).rows[0];
    if (!r || r.deleted_at || !r.active) throw new LoyaltyError("Esta recompensa no está disponible");
    const vigente = (await c.query(
      "SELECT ($1::date IS NULL OR $1::date <= mx_today()) AND ($2::date IS NULL OR $2::date >= mx_today()) AS ok",
      [r.starts_at, r.ends_at])).rows[0].ok;
    if (!vigente) throw new LoyaltyError("Esta recompensa no está vigente");
    if (r.stock !== null && r.stock <= 0) throw new LoyaltyError("Recompensa agotada");
    const cust = (await c.query("SELECT points_balance, lifetime_points, active FROM customers WHERE id = $1 FOR UPDATE", [customerId])).rows[0];
    if (!cust?.active) throw new LoyaltyError("Cuenta inactiva");
    const lvl = levelInfo(cust.lifetime_points, await getLevels(c)).current;
    if (lvl.rank < r.min_level_rank) throw new LoyaltyError("Tu nivel aún no permite esta recompensa");
    if (cust.points_balance < r.points_cost) throw new LoyaltyError("No tienes puntos suficientes");

    let code = newRedemptionCode();
    for (let i = 0; i < 5 && (await c.query("SELECT 1 FROM redemptions WHERE code=$1", [code])).rowCount; i++) code = newRedemptionCode();
    const red = (
      await c.query<{ id: string }>(
        `INSERT INTO redemptions (code, customer_id, reward_id, reward_name, points_spent, created_by)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
        [code, customerId, rewardId, r.name, r.points_cost, actorId],
      )
    ).rows[0];
    if (r.stock !== null) await c.query("UPDATE rewards SET stock = stock - 1 WHERE id = $1", [rewardId]);
    await applyMovement(c, { customerId, type: "redemption", points: -r.points_cost, affectsLevel: false, actorId,
      redemptionId: red.id, reason: r.name });
    await notify(c, customerId, "redemption", `Canje generado: ${r.name}`, `Presenta el código ${code} en tienda para recibir tu recompensa.`);
    return { code, redemptionId: red.id };
  });
}

export async function validateRedemption(actorId: string, redemptionId: string) {
  return tx(async (c) => {
    const red = (await c.query("SELECT * FROM redemptions WHERE id = $1 FOR UPDATE", [redemptionId])).rows[0];
    if (!red) throw new LoyaltyError("Canje no encontrado");
    if (red.status !== "pending") throw new LoyaltyError(red.status === "validated" ? "Este código ya fue validado" : "Este canje fue cancelado");
    await c.query("UPDATE redemptions SET status='validated', resolved_at=now(), resolved_by=$2 WHERE id=$1", [redemptionId, actorId]);
    await notify(c, red.customer_id, "redemption_ok", "Recompensa entregada", `Tu canje ${red.code} (${red.reward_name}) fue validado. ¡Disfrútalo!`);
    await audit(c, actorId, "validate", "redemption", redemptionId, { code: red.code });
  });
}

export async function cancelRedemption(actorId: string, redemptionId: string, reason: string) {
  return tx(async (c) => {
    const red = (await c.query("SELECT * FROM redemptions WHERE id = $1 FOR UPDATE", [redemptionId])).rows[0];
    if (!red) throw new LoyaltyError("Canje no encontrado");
    if (red.status !== "pending") throw new LoyaltyError("Solo se pueden cancelar canjes pendientes");
    await c.query("UPDATE redemptions SET status='cancelled', resolved_at=now(), resolved_by=$2, cancel_reason=$3 WHERE id=$1", [redemptionId, actorId, reason]);
    await c.query("UPDATE rewards SET stock = stock + 1 WHERE id = $1 AND stock IS NOT NULL", [red.reward_id]);
    await applyMovement(c, { customerId: red.customer_id, type: "redemption_refund", points: red.points_spent, affectsLevel: false,
      actorId, redemptionId, reason });
    await notify(c, red.customer_id, "redemption_cancel", "Canje cancelado", `Se devolvieron ${num(red.points_spent)} puntos a tu cuenta.`);
    await audit(c, actorId, "cancel", "redemption", redemptionId, { reason });
  });
}

export async function getCustomerById(id: string) {
  return one(
    `SELECT c.*, u.email AS login_email, u.must_change_password, u.last_login_at
       FROM customers c LEFT JOIN users u ON u.id = c.user_id WHERE c.id = $1`,
    [id],
  );
}

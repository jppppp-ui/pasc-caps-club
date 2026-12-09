"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { query, one, tx } from "@/lib/db";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { normalizePhone, CATEGORIES } from "@/lib/format";
import { newTempPassword } from "@/lib/codes";
import { createCustomer } from "@/lib/customers";
import { saveUploadedImage } from "@/lib/images";
import {
  LoyaltyError, adjustPoints, auditLog, cancelRedemption, registerPurchase, reverseMovement, validateRedemption, voidPurchase,
  type AdjustKind,
} from "@/lib/loyalty";
import type { ActionState } from "@/components/forms";

const done = (ok: string, data?: Record<string, unknown>): ActionState => ({ ok, data, at: Date.now() });
const fail = (error: string): ActionState => ({ error, at: Date.now() });
const refresh = () => {
  revalidatePath("/admin", "layout");
  revalidatePath("/app", "layout");
};

/** Envuelve una acción: errores de negocio se muestran al usuario, el resto se registra. */
async function guard(fn: () => Promise<ActionState>): Promise<ActionState> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof LoyaltyError) return fail(e.message);
    if (e instanceof z.ZodError) return fail(e.issues[0].message);
    if (e && typeof e === "object" && "digest" in e) throw e; // redirect()
    const code = (e as { code?: string })?.code;
    if (code === "23505") return fail("Ya existe un registro con esos datos (duplicado)");
    console.error(e);
    return fail("Ocurrió un error inesperado. Intenta de nuevo.");
  }
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const optStr = (fd: FormData, k: string) => str(fd, k) || null;

// ───────────────────────── Clientes ─────────────────────────
const phoneSchema = z.string().transform(normalizePhone).refine((p) => /^\d{10}$/.test(p), "El teléfono debe tener 10 dígitos");
const emailSchema = z.string().trim().toLowerCase().email("Correo inválido").nullable();

export async function createCustomerAction(_: ActionState, fd: FormData) {
  return guard(async () => {
    const admin = await requireAdmin();
    const fullName = z.string().min(3, "Nombre demasiado corto").max(80).parse(str(fd, "fullName"));
    const phone = phoneSchema.parse(str(fd, "phone"));
    const email = emailSchema.parse(optStr(fd, "email")?.toLowerCase() ?? null);
    const temp = newTempPassword();
    const cust = await tx((c) => createCustomer(c, { fullName, phone, email, password: temp, mustChange: true, actorId: admin.id }));
    await auditLog(admin.id, "create", "customer", cust.id, { code: cust.code });
    refresh();
    return done(`Cliente ${cust.code} registrado`, { id: cust.id, code: cust.code, phone, tempPassword: temp });
  });
}

export async function updateCustomerAction(_: ActionState, fd: FormData) {
  return guard(async () => {
    const admin = await requireAdmin();
    const id = z.string().uuid().parse(str(fd, "id"));
    const fullName = z.string().min(3).max(80).parse(str(fd, "fullName"));
    const phone = phoneSchema.parse(str(fd, "phone"));
    const email = emailSchema.parse(optStr(fd, "email")?.toLowerCase() ?? null);
    const notes = optStr(fd, "notes");
    await tx(async (c) => {
      const cur = (await c.query("SELECT user_id FROM customers WHERE id = $1", [id])).rows[0];
      if (!cur) throw new LoyaltyError("Cliente no encontrado");
      await c.query("UPDATE customers SET full_name=$2, phone=$3, email=$4, notes=$5, updated_at=now() WHERE id=$1", [id, fullName, phone, email, notes]);
      if (cur.user_id) await c.query("UPDATE users SET full_name=$2, phone=$3, email=$4 WHERE id=$1", [cur.user_id, fullName, phone, email]);
    });
    await auditLog(admin.id, "update", "customer", id, { fullName, phone, email });
    refresh();
    return done("Datos actualizados");
  });
}

export async function setCustomerActiveAction(_: ActionState, fd: FormData) {
  return guard(async () => {
    const admin = await requireAdmin();
    const id = z.string().uuid().parse(str(fd, "id"));
    const active = str(fd, "active") === "true";
    const c = await one<{ user_id: string | null }>("UPDATE customers SET active=$2, updated_at=now() WHERE id=$1 RETURNING user_id", [id, active]);
    if (c?.user_id) {
      await query("UPDATE users SET active=$2 WHERE id=$1", [c.user_id, active]);
      if (!active) await query("DELETE FROM sessions WHERE user_id=$1", [c.user_id]);
    }
    await auditLog(admin.id, active ? "activate" : "deactivate", "customer", id);
    refresh();
    return done(active ? "Cuenta reactivada" : "Cuenta desactivada");
  });
}

/** Elimina definitivamente solo si no hay historial; si lo hay, se debe desactivar (se conserva el registro). */
export async function deleteCustomerAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const r = await guard(async () => {
    const admin = await requireAdmin();
    const id = z.string().uuid().parse(str(fd, "id"));
    await tx(async (c) => {
      const h = (await c.query(
        `SELECT (SELECT count(*) FROM purchases WHERE customer_id=$1) + (SELECT count(*) FROM point_movements WHERE customer_id=$1)
              + (SELECT count(*) FROM redemptions WHERE customer_id=$1) AS n`, [id])).rows[0];
      if (Number(h.n) > 0) throw new LoyaltyError("Este cliente tiene historial: desactívalo en lugar de eliminarlo para conservar el registro.");
      const cust = (await c.query("SELECT user_id, code FROM customers WHERE id=$1", [id])).rows[0];
      if (!cust) throw new LoyaltyError("Cliente no encontrado");
      await c.query("DELETE FROM notifications WHERE customer_id=$1", [id]);
      await c.query("DELETE FROM customers WHERE id=$1", [id]);
      if (cust.user_id) await c.query("DELETE FROM users WHERE id=$1", [cust.user_id]);
      await c.query("INSERT INTO audit_log (actor_id, action, entity, entity_id, details) VALUES ($1,'delete','customer',$2,$3)", [admin.id, id, JSON.stringify({ code: cust.code })]);
    });
    return done("eliminado");
  });
  if (r.ok) {
    refresh();
    redirect("/admin/clientes?ok=eliminado");
  }
  return r;
}

export async function resetCustomerPasswordAction(_: ActionState, fd: FormData) {
  return guard(async () => {
    const admin = await requireAdmin();
    const id = z.string().uuid().parse(str(fd, "id"));
    const c = await one<{ user_id: string | null }>("SELECT user_id FROM customers WHERE id=$1", [id]);
    if (!c?.user_id) throw new LoyaltyError("Este cliente no tiene cuenta de acceso");
    const temp = newTempPassword();
    await query("UPDATE users SET password_hash=$2, must_change_password=true WHERE id=$1", [c.user_id, await hashPassword(temp)]);
    await query("DELETE FROM sessions WHERE user_id=$1", [c.user_id]);
    await auditLog(admin.id, "reset_password", "customer", id);
    return done("Contraseña temporal generada", { tempPassword: temp });
  });
}

// ───────────────────────── Compras y puntos ─────────────────────────
export async function registerPurchaseAction(_: ActionState, fd: FormData) {
  return guard(async () => {
    const admin = await requireAdmin();
    const customerId = z.string().uuid("Selecciona un cliente").parse(str(fd, "customerId"));
    const amount = z.coerce.number({ message: "Importe inválido" }).positive("El importe debe ser mayor a 0").max(1_000_000).parse(str(fd, "amount").replace(/[$,\s]/g, ""));
    const idem = z.string().uuid().parse(str(fd, "idem"));
    const r = await registerPurchase(admin.id, {
      customerId, amount: Math.round(amount * 100) / 100, ticketRef: optStr(fd, "ticketRef")?.slice(0, 60) ?? null,
      awardsPoints: str(fd, "noPoints") !== "on", notes: optStr(fd, "notes")?.slice(0, 300) ?? null, idempotencyKey: idem,
    });
    refresh();
    return done(r.duplicate ? "Esta compra ya se había registrado (no se duplicó)" : r.points > 0 ? `Compra registrada: +${r.points} puntos` : "Compra registrada sin puntos", { points: r.points, purchaseId: r.purchaseId, balance: r.balance, levelUp: r.levelUp, amount });
  });
}

export async function voidPurchaseAction(_: ActionState, fd: FormData) {
  return guard(async () => {
    const admin = await requireAdmin();
    const reason = z.string().trim().min(3, "Indica el motivo").parse(str(fd, "reason"));
    await voidPurchase(admin.id, z.string().uuid().parse(str(fd, "purchaseId")), reason);
    refresh();
    return done("Compra anulada y puntos revertidos");
  });
}

export async function adjustPointsAction(_: ActionState, fd: FormData) {
  return guard(async () => {
    const admin = await requireAdmin();
    const kind = z.enum(["add", "deduct", "correction_add", "correction_deduct"]).parse(str(fd, "kind")) as AdjustKind;
    const points = z.coerce.number().int("Usa números enteros").positive("Cantidad inválida").max(100000).parse(str(fd, "points"));
    const r = await adjustPoints(admin.id, z.string().uuid().parse(str(fd, "customerId")), kind, points, str(fd, "reason").slice(0, 200));
    refresh();
    return done(`Ajuste aplicado. Saldo actual: ${r.balance} puntos`);
  });
}

export async function reverseMovementAction(_: ActionState, fd: FormData) {
  return guard(async () => {
    const admin = await requireAdmin();
    const reason = z.string().trim().min(3, "Indica el motivo").parse(str(fd, "reason"));
    await reverseMovement(admin.id, z.coerce.number().int().parse(str(fd, "movementId")), reason);
    refresh();
    return done("Movimiento corregido");
  });
}

// ───────────────────────── Canjes ─────────────────────────
export async function findRedemptionAction(_: ActionState, fd: FormData) {
  return guard(async () => {
    await requireAdmin();
    const code = str(fd, "code").toUpperCase().replace(/\s/g, "");
    const r = await one(
      `SELECT r.id, r.code, r.status, r.reward_name, r.points_spent, r.created_at, c.full_name, c.code AS customer_code
         FROM redemptions r JOIN customers c ON c.id = r.customer_id WHERE r.code = $1`, [code]);
    if (!r) throw new LoyaltyError("Código de canje no encontrado");
    return done("Canje encontrado", r);
  });
}

export async function validateRedemptionAction(_: ActionState, fd: FormData) {
  return guard(async () => {
    const admin = await requireAdmin();
    await validateRedemption(admin.id, z.string().uuid().parse(str(fd, "id")));
    refresh();
    return done("Canje validado: entrega la recompensa");
  });
}

export async function cancelRedemptionAction(_: ActionState, fd: FormData) {
  return guard(async () => {
    const admin = await requireAdmin();
    await cancelRedemption(admin.id, z.string().uuid().parse(str(fd, "id")), str(fd, "reason") || "Cancelado por administrador");
    refresh();
    return done("Canje cancelado y puntos devueltos");
  });
}

// ───────────────────────── Niveles ─────────────────────────
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Color inválido");
export async function saveLevelsAction(_: ActionState, fd: FormData) {
  return guard(async () => {
    const admin = await requireAdmin();
    const levels = [1, 2, 3, 4, 5].map((rank) => ({
      rank,
      name: z.string().trim().min(2, "Nombre de nivel muy corto").max(20).parse(str(fd, `name_${rank}`)).toUpperCase(),
      tagline: str(fd, `tagline_${rank}`).slice(0, 60),
      min_points: rank === 1 ? 0 : z.coerce.number().int().min(1, "Los puntos deben ser mayores a 0").parse(str(fd, `min_${rank}`)),
      color: hex.parse(str(fd, `color_${rank}`)),
      accent: hex.parse(str(fd, `accent_${rank}`)),
      benefits: str(fd, `benefits_${rank}`).split("\n").map((b) => b.trim()).filter(Boolean).slice(0, 12),
    }));
    for (let i = 1; i < levels.length; i++)
      if (levels[i].min_points <= levels[i - 1].min_points)
        throw new LoyaltyError(`${levels[i].name} debe requerir más puntos que ${levels[i - 1].name}`);
    await tx(async (c) => {
      for (const l of levels)
        await c.query(
          "UPDATE levels SET name=$2, tagline=$3, min_points=$4, color=$5, accent=$6, benefits=$7, updated_at=now(), updated_by=$8 WHERE rank=$1",
          [l.rank, l.name, l.tagline, l.min_points, l.color, l.accent, l.benefits, admin.id],
        );
    });
    await auditLog(admin.id, "update", "levels", null, { levels: levels.map((l) => ({ rank: l.rank, name: l.name, min: l.min_points })) });
    refresh();
    revalidatePath("/");
    return done("Niveles guardados. Los clientes se reclasifican automáticamente.");
  });
}

// ───────────────────────── Recompensas ─────────────────────────
const dateOpt = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable();
export async function saveRewardAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const r = await guard(async () => {
    const admin = await requireAdmin();
    const id = optStr(fd, "id");
    const name = z.string().trim().min(3, "Nombre muy corto").max(80).parse(str(fd, "name"));
    const description = str(fd, "description").slice(0, 500);
    const points = z.coerce.number().int().positive("Puntos necesarios inválidos").parse(str(fd, "points_cost"));
    const minLevel = z.coerce.number().int().min(1).max(5).parse(str(fd, "min_level_rank"));
    const starts = dateOpt.parse(optStr(fd, "starts_at"));
    const ends = dateOpt.parse(optStr(fd, "ends_at"));
    if (starts && ends && ends < starts) throw new LoyaltyError("La fecha de vencimiento es anterior al inicio");
    const stockRaw = optStr(fd, "stock");
    const stock = stockRaw === null ? null : z.coerce.number().int().min(0, "Cantidad inválida").parse(stockRaw);
    const active = str(fd, "active") === "on";
    const imageId = await saveUploadedImage(fd.get("image"), admin.id);
    if (id) {
      await query(
        `UPDATE rewards SET name=$2, description=$3, points_cost=$4, min_level_rank=$5, starts_at=$6, ends_at=$7, stock=$8, active=$9,
                image_id=coalesce($10, image_id), updated_at=now() WHERE id=$1 AND deleted_at IS NULL`,
        [id, name, description, points, minLevel, starts, ends, stock, active, imageId]);
      await auditLog(admin.id, "update", "reward", id, { name, points });
    } else {
      const n = await one<{ id: string }>(
        `INSERT INTO rewards (name, description, points_cost, min_level_rank, starts_at, ends_at, stock, active, image_id, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
        [name, description, points, minLevel, starts, ends, stock, active, imageId, admin.id]);
      await auditLog(admin.id, "create", "reward", n!.id, { name, points });
    }
    return done("ok");
  });
  if (r.ok) {
    refresh();
    redirect("/admin/recompensas?ok=guardada");
  }
  return r;
}

export async function toggleRewardAction(_: ActionState, fd: FormData) {
  return guard(async () => {
    const admin = await requireAdmin();
    const id = z.string().uuid().parse(str(fd, "id"));
    await query("UPDATE rewards SET active = NOT active, updated_at=now() WHERE id=$1", [id]);
    await auditLog(admin.id, "toggle", "reward", id);
    refresh();
    return done("Estado actualizado");
  });
}

export async function deleteRewardAction(_: ActionState, fd: FormData) {
  return guard(async () => {
    const admin = await requireAdmin();
    const id = z.string().uuid().parse(str(fd, "id"));
    // Borrado lógico: los canjes históricos conservan la referencia.
    await query("UPDATE rewards SET deleted_at=now(), active=false WHERE id=$1", [id]);
    await auditLog(admin.id, "delete", "reward", id);
    refresh();
    return done("Recompensa eliminada");
  });
}

// ───────────────────────── Promociones ─────────────────────────
export async function savePromotionAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const r = await guard(async () => {
    const admin = await requireAdmin();
    const id = optStr(fd, "id");
    const title = z.string().trim().min(3, "Título muy corto").max(90).parse(str(fd, "title"));
    const description = str(fd, "description").slice(0, 600);
    const money = (k: string) => {
      const v = optStr(fd, k);
      return v === null ? null : z.coerce.number().nonnegative("Precio inválido").parse(v.replace(/[$,\s]/g, ""));
    };
    const oldPrice = money("old_price");
    const promoPrice = money("promo_price");
    const category = z.enum(CATEGORIES, { message: "Selecciona una categoría" }).parse(str(fd, "category"));
    const minLevel = z.coerce.number().int().min(1).max(5).parse(str(fd, "min_level_rank"));
    const starts = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha de inicio requerida").parse(str(fd, "starts_at"));
    const ends = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha de fin requerida").parse(str(fd, "ends_at"));
    if (ends < starts) throw new LoyaltyError("La fecha de fin es anterior al inicio");
    const active = str(fd, "active") === "on";
    const imageId = await saveUploadedImage(fd.get("image"), admin.id);
    if (id) {
      await query(
        `UPDATE promotions SET title=$2, description=$3, old_price=$4, promo_price=$5, category=$6, min_level_rank=$7, starts_at=$8,
                ends_at=$9, active=$10, image_id=coalesce($11, image_id), updated_at=now() WHERE id=$1 AND deleted_at IS NULL`,
        [id, title, description, oldPrice, promoPrice, category, minLevel, starts, ends, active, imageId]);
      await auditLog(admin.id, "update", "promotion", id, { title });
    } else {
      const n = await one<{ id: string }>(
        `INSERT INTO promotions (title, description, old_price, promo_price, category, min_level_rank, starts_at, ends_at, active, image_id, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
        [title, description, oldPrice, promoPrice, category, minLevel, starts, ends, active, imageId, admin.id]);
      await auditLog(admin.id, "create", "promotion", n!.id, { title });
    }
    return done("ok");
  });
  if (r.ok) {
    refresh();
    redirect("/admin/promociones?ok=guardada");
  }
  return r;
}

export async function togglePromotionAction(_: ActionState, fd: FormData) {
  return guard(async () => {
    const admin = await requireAdmin();
    const id = z.string().uuid().parse(str(fd, "id"));
    await query("UPDATE promotions SET active = NOT active, updated_at=now() WHERE id=$1", [id]);
    await auditLog(admin.id, "toggle", "promotion", id);
    refresh();
    return done("Estado actualizado");
  });
}

export async function deletePromotionAction(_: ActionState, fd: FormData) {
  return guard(async () => {
    const admin = await requireAdmin();
    const id = z.string().uuid().parse(str(fd, "id"));
    await query("UPDATE promotions SET deleted_at=now(), active=false WHERE id=$1", [id]);
    await auditLog(admin.id, "delete", "promotion", id);
    refresh();
    return done("Promoción eliminada");
  });
}

// ───────────────────────── Configuración (solo propietario) ─────────────────────────
async function setSetting(key: string, value: unknown, by: string) {
  await query(
    `INSERT INTO settings (key, value, updated_at, updated_by) VALUES ($1,$2,now(),$3)
     ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now(), updated_by=EXCLUDED.updated_by`,
    [key, JSON.stringify(value), by]);
}

export async function saveSettingsAction(_: ActionState, fd: FormData) {
  return guard(async () => {
    const admin = await requireAdmin({ ownerOnly: true });
    const mpp = z.coerce.number().positive("El importe debe ser mayor a 0").max(100000).parse(str(fd, "money_per_point"));
    const ppb = z.coerce.number().int("Usa puntos enteros").min(1, "Mínimo 1 punto").max(1000).parse(str(fd, "points_per_block"));
    const near = z.coerce.number().int().min(50, "Usa un valor entre 50 y 99").max(99, "Usa un valor entre 50 y 99").parse(str(fd, "near_reward_percent"));
    const slogan = z.string().trim().min(3).max(60).parse(str(fd, "slogan"));
    const signup = str(fd, "allow_self_signup") === "on";
    await setSetting("money_per_point", mpp, admin.id);
    await setSetting("points_per_block", ppb, admin.id);
    await setSetting("near_reward_percent", near, admin.id);
    await setSetting("slogan", slogan, admin.id);
    await setSetting("allow_self_signup", signup, admin.id);
    await auditLog(admin.id, "update", "settings", null, { money_per_point: mpp, points_per_block: ppb, near_reward_percent: near, slogan, signup });
    refresh();
    revalidatePath("/");
    return done("Configuración guardada");
  });
}

export async function uploadLogoAction(_: ActionState, fd: FormData) {
  return guard(async () => {
    const admin = await requireAdmin({ ownerOnly: true });
    const id = await saveUploadedImage(fd.get("logo"), admin.id);
    if (!id) throw new LoyaltyError("Selecciona un archivo");
    await setSetting("logo_image_id", id, admin.id);
    await auditLog(admin.id, "update", "logo", id);
    revalidatePath("/", "layout");
    return done("Logo actualizado en toda la app");
  });
}

export async function removeLogoAction(_: ActionState) {
  return guard(async () => {
    const admin = await requireAdmin({ ownerOnly: true });
    await query("DELETE FROM settings WHERE key='logo_image_id'");
    await auditLog(admin.id, "remove", "logo", null);
    revalidatePath("/", "layout");
    return done("Se restauró el logotipo de texto");
  });
}

export async function createAdminAction(_: ActionState, fd: FormData) {
  return guard(async () => {
    const owner = await requireAdmin({ ownerOnly: true });
    const fullName = z.string().trim().min(3).max(80).parse(str(fd, "fullName"));
    const email = z.string().trim().toLowerCase().email("Correo inválido").parse(str(fd, "email"));
    const temp = newTempPassword() + newTempPassword().slice(0, 3);
    const u = await one<{ id: string }>(
      "INSERT INTO users (role, full_name, email, password_hash, must_change_password) VALUES ('admin',$1,$2,$3,true) RETURNING id",
      [fullName, email, await hashPassword(temp)]);
    await auditLog(owner.id, "create", "admin", u!.id, { email });
    refresh();
    return done(`Administrador ${email} creado`, { tempPassword: temp });
  });
}

export async function setAdminActiveAction(_: ActionState, fd: FormData) {
  return guard(async () => {
    const owner = await requireAdmin({ ownerOnly: true });
    const id = z.string().uuid().parse(str(fd, "id"));
    const active = str(fd, "active") === "true";
    const r = await one("UPDATE users SET active=$2 WHERE id=$1 AND role='admin' RETURNING id", [id, active]);
    if (!r) throw new LoyaltyError("Administrador no encontrado");
    if (!active) await query("DELETE FROM sessions WHERE user_id=$1", [id]);
    await auditLog(owner.id, active ? "activate" : "deactivate", "admin", id);
    refresh();
    return done(active ? "Administrador reactivado" : "Acceso revocado");
  });
}

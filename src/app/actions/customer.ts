"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { query } from "@/lib/db";
import { requireCustomer } from "@/lib/auth";
import { LoyaltyError, redeemReward } from "@/lib/loyalty";
import type { ActionState } from "@/components/forms";

// Los clientes solo pueden: canjear (descuenta puntos, validado en servidor), marcar avisos como leídos y editar su correo.
// No existe ninguna acción que permita a un cliente sumar puntos ni modificar compras o niveles.

export async function redeemAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireCustomer();
  const rewardId = z.string().uuid().safeParse(String(fd.get("rewardId") ?? ""));
  if (!rewardId.success) return { error: "Recompensa inválida", at: Date.now() };
  try {
    const r = await redeemReward(me.customer_id, rewardId.data, me.id);
    revalidatePath("/app", "layout");
    revalidatePath("/admin", "layout");
    return { ok: "¡Canje generado!", data: { code: r.code }, at: Date.now() };
  } catch (e) {
    if (e instanceof LoyaltyError) return { error: e.message, at: Date.now() };
    throw e;
  }
}

export async function markNotificationsReadAction() {
  const me = await requireCustomer();
  await query("UPDATE notifications SET read_at = now() WHERE customer_id = $1 AND read_at IS NULL", [me.customer_id]);
  revalidatePath("/app", "layout");
}

export async function markLevelSeenAction(rank: number) {
  const me = await requireCustomer();
  if (!Number.isInteger(rank) || rank < 1 || rank > 5) return;
  // Solo guarda qué animación ya vio; no afecta puntos ni nivel.
  await query("UPDATE customers SET level_seen_rank = $2 WHERE id = $1", [me.customer_id, rank]);
}

export async function updateEmailAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireCustomer();
  const raw = String(fd.get("email") ?? "").trim().toLowerCase();
  const email = raw ? z.string().email().safeParse(raw) : { success: true as const, data: null };
  if (!email.success) return { error: "Correo inválido", at: Date.now() };
  try {
    await query("UPDATE users SET email = $2 WHERE id = $1", [me.id, email.data]);
    await query("UPDATE customers SET email = $2, updated_at = now() WHERE id = $1", [me.customer_id, email.data]);
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return { error: "Ese correo ya está en uso", at: Date.now() };
    throw e;
  }
  revalidatePath("/app/perfil");
  return { ok: "Correo actualizado", at: Date.now() };
}

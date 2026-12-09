"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { one, query, tx } from "@/lib/db";
import {
  createSession, destroySession, getSessionUser, hashPassword, recordAttempt, tooManyAttempts, verifyPassword, type Role,
} from "@/lib/auth";
import { normalizePhone } from "@/lib/format";
import { createCustomer } from "@/lib/customers";
import { getSettings, LoyaltyError } from "@/lib/loyalty";
import type { ActionState } from "@/components/forms";

const safeNext = (n: unknown) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : null);

export async function loginAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const raw = String(fd.get("identifier") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  if (!raw || !password) return { error: "Escribe tu teléfono o correo y tu contraseña", at: Date.now() };
  const isEmail = raw.includes("@");
  const identifier = isEmail ? raw.toLowerCase() : normalizePhone(raw);
  if (await tooManyAttempts(identifier))
    return { error: "Demasiados intentos. Espera 15 minutos e inténtalo de nuevo.", at: Date.now() };
  const user = await one<{ id: string; role: Role; password_hash: string; active: boolean; must_change_password: boolean }>(
    isEmail
      ? "SELECT id, role, password_hash, active, must_change_password FROM users WHERE lower(email) = $1"
      : "SELECT id, role, password_hash, active, must_change_password FROM users WHERE phone = $1",
    [identifier],
  );
  const ok = user ? await verifyPassword(password, user.password_hash) : false;
  await recordAttempt(identifier, ok);
  if (!user || !ok) return { error: "Datos de acceso incorrectos", at: Date.now() };
  if (!user.active) return { error: "Esta cuenta está desactivada. Contacta a PASC CAPS.", at: Date.now() };
  await createSession(user.id, user.role);
  if (user.must_change_password) redirect("/cambiar-clave");
  const next = safeNext(fd.get("next"));
  if (user.role === "customer") redirect(next?.startsWith("/app") ? next : "/app");
  redirect(next?.startsWith("/admin") ? next : "/admin");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

const signupSchema = z.object({
  fullName: z.string().trim().min(3, "Escribe tu nombre completo").max(80),
  phone: z.string().transform(normalizePhone).refine((p) => /^\d{10}$/.test(p), "El teléfono debe tener 10 dígitos"),
  email: z.string().trim().toLowerCase().email("Correo inválido").max(120).optional().or(z.literal("").transform(() => undefined)),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(100),
});

export async function signupAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const settings = await getSettings();
  if (!settings.allow_self_signup) return { error: "El registro en línea está cerrado. Regístrate en tienda.", at: Date.now() };
  const parsed = signupSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message, at: Date.now() };
  if (fd.get("password") !== fd.get("password2")) return { error: "Las contraseñas no coinciden", at: Date.now() };
  const d = parsed.data;
  let userId: string;
  try {
    userId = await tx(async (c) => {
      await createCustomer(c, { fullName: d.fullName, phone: d.phone, email: d.email ?? null, password: d.password, mustChange: false, actorId: null });
      return (await c.query("SELECT id FROM users WHERE phone = $1", [d.phone])).rows[0].id as string;
    });
  } catch (e) {
    if (e instanceof LoyaltyError)
      return { error: `${e.message}. Si ya eres cliente, pide tu acceso en tienda.`, at: Date.now() };
    throw e;
  }
  await createSession(userId, "customer");
  redirect("/app?bienvenida=1");
}

export async function changePasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("password") ?? "");
  if (next.length < 8) return { error: "La nueva contraseña debe tener al menos 8 caracteres", at: Date.now() };
  if (next !== fd.get("password2")) return { error: "Las contraseñas no coinciden", at: Date.now() };
  const row = await one<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = $1", [user.id]);
  if (!row || !(await verifyPassword(current, row.password_hash))) return { error: "La contraseña actual no es correcta", at: Date.now() };
  await query("UPDATE users SET password_hash = $2, must_change_password = false WHERE id = $1", [user.id, await hashPassword(next)]);
  await query("DELETE FROM sessions WHERE user_id = $1", [user.id]);
  await createSession(user.id, user.role);
  redirect(user.role === "customer" ? "/app?ok=clave" : "/admin?ok=clave");
}

/** Crea la cuenta del propietario la primera vez. Requiere SETUP_KEY y solo funciona si aún no hay propietario. */
export async function setupOwnerAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const key = process.env.SETUP_KEY;
  if (!key) return { error: "Configura la variable SETUP_KEY en el servidor", at: Date.now() };
  if (fd.get("key") !== key) return { error: "Clave de instalación incorrecta", at: Date.now() };
  const s = z.object({
    fullName: z.string().trim().min(3).max(80),
    email: z.string().trim().toLowerCase().email("Correo inválido"),
    password: z.string().min(10, "Usa al menos 10 caracteres para la cuenta de propietario"),
  }).safeParse(Object.fromEntries(fd));
  if (!s.success) return { error: s.error.issues[0].message, at: Date.now() };
  const id = await tx(async (c) => {
    await c.query("LOCK TABLE users IN EXCLUSIVE MODE");
    if ((await c.query("SELECT 1 FROM users WHERE role = 'owner'")).rowCount) return null;
    return (await c.query<{ id: string }>(
      "INSERT INTO users (role, full_name, email, password_hash) VALUES ('owner',$1,$2,$3) RETURNING id",
      [s.data.fullName, s.data.email, await hashPassword(s.data.password)],
    )).rows[0].id;
  });
  if (!id) return { error: "El propietario ya fue configurado. Inicia sesión.", at: Date.now() };
  await createSession(id, "owner");
  redirect("/admin");
}

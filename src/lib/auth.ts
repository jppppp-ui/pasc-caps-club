import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { one, query } from "./db";

export const SESSION_COOKIE = "pcc_session";

export type Role = "owner" | "admin" | "customer";
export type SessionUser = {
  id: string;
  role: Role;
  full_name: string;
  email: string | null;
  phone: string | null;
  must_change_password: boolean;
};

const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 12);
}
export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export async function createSession(userId: string, role: Role) {
  const token = randomBytes(32).toString("base64url");
  const hours = role === "customer" ? 24 * 30 : 12;
  const expires = new Date(Date.now() + hours * 3600_000);
  const ua = (await headers()).get("user-agent")?.slice(0, 250) ?? null;
  await query("INSERT INTO sessions (token_hash, user_id, expires_at, user_agent) VALUES ($1,$2,$3,$4)", [
    hashToken(token),
    userId,
    expires,
    ua,
  ]);
  await query("UPDATE users SET last_login_at = now() WHERE id = $1", [userId]);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
  store.delete(SESSION_COOKIE);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return one<SessionUser>(
    `SELECT u.id, u.role, u.full_name, u.email, u.phone, u.must_change_password
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now() AND u.active`,
    [hashToken(token)],
  );
}

/** Garantiza un administrador (owner o admin). Se usa en cada página y acción de /admin. */
export async function requireAdmin(opts: { ownerOnly?: boolean } = {}) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role === "customer") redirect("/app");
  if (user.must_change_password) redirect("/cambiar-clave");
  if (opts.ownerOnly && user.role !== "owner") redirect("/admin?e=permiso");
  return user;
}

export type CustomerSession = SessionUser & { customer_id: string };

/** Garantiza un cliente con su ficha activa. */
export async function requireCustomer(): Promise<CustomerSession> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "customer") redirect("/admin");
  if (user.must_change_password) redirect("/cambiar-clave");
  const c = await one<{ id: string; active: boolean }>("SELECT id, active FROM customers WHERE user_id = $1", [user.id]);
  if (!c || !c.active) {
    await destroySession();
    redirect("/login?e=inactiva");
  }
  return { ...user, customer_id: c.id };
}

/** Bloquea fuerza bruta: 6 intentos fallidos por identificador cada 15 minutos. */
export async function tooManyAttempts(identifier: string) {
  const r = await one<{ n: number }>(
    `SELECT count(*)::int AS n FROM login_attempts
      WHERE identifier = $1 AND NOT success AND created_at > now() - interval '15 minutes'`,
    [identifier],
  );
  return (r?.n ?? 0) >= 6;
}
export async function recordAttempt(identifier: string, success: boolean) {
  await query("INSERT INTO login_attempts (identifier, success) VALUES ($1,$2)", [identifier, success]);
}

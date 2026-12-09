import "server-only";
import type { PoolClient } from "pg";
import { hashPassword } from "./auth";
import { newCustomerCode } from "./codes";
import { LoyaltyError } from "./loyalty";

export async function createCustomer(c: PoolClient, input: {
  fullName: string; phone: string; email: string | null; password: string; mustChange: boolean; actorId: string | null;
}) {
  const exists = (await c.query("SELECT 1 FROM customers WHERE phone = $1", [input.phone])).rowCount;
  if (exists) throw new LoyaltyError("Ya existe un cliente con ese teléfono");
  if ((await c.query("SELECT 1 FROM users WHERE phone = $1", [input.phone])).rowCount)
    throw new LoyaltyError("Ese teléfono ya tiene una cuenta");
  if (input.email && (await c.query("SELECT 1 FROM users WHERE lower(email) = lower($1)", [input.email])).rowCount)
    throw new LoyaltyError("Ese correo ya está en uso");
  const user = (
    await c.query<{ id: string }>(
      `INSERT INTO users (role, full_name, email, phone, password_hash, must_change_password)
       VALUES ('customer',$1,$2,$3,$4,$5) RETURNING id`,
      [input.fullName, input.email, input.phone, await hashPassword(input.password), input.mustChange],
    )
  ).rows[0];
  let code = newCustomerCode();
  while ((await c.query("SELECT 1 FROM customers WHERE code = $1", [code])).rowCount) code = newCustomerCode();
  const cust = (
    await c.query<{ id: string; code: string }>(
      `INSERT INTO customers (user_id, code, full_name, phone, email, created_by) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id, code`,
      [user.id, code, input.fullName, input.phone, input.email, input.actorId],
    )
  ).rows[0];
  await c.query(
    `INSERT INTO notifications (customer_id, type, title, body) VALUES ($1,'welcome',$2,$3)`,
    [cust.id, "Bienvenido a PASC CAPS CLUB", "Cada compra suma puntos. Muestra tu tarjeta en tienda y empieza a subir de nivel."],
  );
  return cust;
}

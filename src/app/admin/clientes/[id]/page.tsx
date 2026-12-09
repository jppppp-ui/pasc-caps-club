import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { getCustomerById, getLevels, levelInfo } from "@/lib/loyalty";
import { num, mxn, fecha, fechaHora, MOVEMENT_LABEL } from "@/lib/format";
import { PageHeader, Stat, Progress, LevelPill, Empty, movementColor } from "@/components/ui";
import { MemberCard } from "@/components/member-card";
import { ActionForm, SubmitButton, ConfirmSubmit } from "@/components/forms";
import {
  adjustPointsAction, cancelRedemptionAction, deleteCustomerAction, resetCustomerPasswordAction, reverseMovementAction,
  setCustomerActiveAction, updateCustomerAction, validateRedemptionAction, voidPurchaseAction,
} from "@/app/actions/admin";

export const metadata = { title: "Perfil de cliente" };

type Purchase = { id: string; amount: number; points_awarded: number; awards_points: boolean; ticket_ref: string | null; notes: string | null; status: string; created_at: string; void_reason: string | null; admin: string };
type Movement = { id: number; type: string; points: number; balance_after: number; reason: string | null; created_at: string; admin: string | null; reversed: boolean; reverses_id: number | null };
type Redemption = { id: string; code: string; reward_name: string; points_spent: number; status: string; created_at: string; resolved_at: string | null; cancel_reason: string | null; admin: string | null };

export default async function ClientePerfil({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const c = await getCustomerById(id);
  if (!c) notFound();
  const [levels, purchases, movements, redemptions] = await Promise.all([
    getLevels(),
    query<Purchase>(`SELECT p.*, u.full_name AS admin FROM purchases p JOIN users u ON u.id = p.created_by WHERE customer_id=$1 ORDER BY created_at DESC LIMIT 50`, [id]),
    query<Movement>(`SELECT m.id, m.type, m.points, m.balance_after, m.reason, m.created_at, m.reverses_id, u.full_name AS admin,
                       EXISTS (SELECT 1 FROM point_movements r WHERE r.reverses_id = m.id) AS reversed
                       FROM point_movements m LEFT JOIN users u ON u.id = m.created_by WHERE customer_id=$1 ORDER BY m.created_at DESC LIMIT 100`, [id]),
    query<Redemption>(`SELECT r.*, u.full_name AS admin FROM redemptions r LEFT JOIN users u ON u.id = r.resolved_by WHERE customer_id=$1 ORDER BY created_at DESC LIMIT 50`, [id]),
  ]);
  const info = levelInfo(c.lifetime_points, levels);

  return (
    <>
      <PageHeader eyebrow={`Cliente · ${c.code}`} title={c.full_name}>
        <Link href="/admin/clientes" className="btn btn-ghost">← Clientes</Link>
        {c.active && <Link href={`/admin/compra?cliente=${c.id}`} className="btn btn-red">＋ Registrar compra</Link>}
      </PageHeader>
      {!c.active && <p className="mb-4 rounded-xl border border-red/40 bg-red/10 px-4 py-3 text-sm">Esta cuenta está desactivada: el cliente no puede entrar y no se le pueden registrar compras.</p>}

      <div className="grid gap-4 lg:grid-cols-[400px_1fr]">
        <div className="space-y-4">
          <MemberCard name={c.full_name} code={c.code} level={info.current} points={c.points_balance} since={c.created_at} />
          <div className="panel p-5">
            <div className="mb-2 flex items-center justify-between text-sm">
              <LevelPill level={info.current} />
              <span className="text-mute">{info.next ? `${num(info.missing)} pts para ${info.next.name}` : "Nivel máximo"}</span>
            </div>
            <Progress value={info.progress} color={info.current.accent} />
            <p className="mt-2 text-xs text-mute">Puntos históricos (para nivel): {num(c.lifetime_points)}</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Compras" value={num(c.purchases_count)} />
            <Stat label="Total gastado" value={mxn(c.total_spent)} />
          </div>

          <div className="panel p-5">
            <p className="mb-3 font-semibold">Ajustar puntos</p>
            <ActionForm action={adjustPointsAction} className="space-y-3" resetOnSuccess>
              <input type="hidden" name="customerId" value={c.id} />
              <select name="kind" className="input" defaultValue="add">
                <option value="add">Agregar puntos (cuenta para nivel)</option>
                <option value="deduct">Descontar puntos (no afecta nivel)</option>
                <option value="correction_add">Corrección a favor (afecta nivel)</option>
                <option value="correction_deduct">Corrección en contra (afecta nivel)</option>
              </select>
              <input name="points" type="number" min={1} step={1} className="input" placeholder="Cantidad de puntos" required />
              <input name="reason" className="input" placeholder="Motivo (obligatorio)" required minLength={3} />
              <SubmitButton className="btn btn-white w-full">Aplicar ajuste</SubmitButton>
            </ActionForm>
          </div>
        </div>

        <div className="space-y-4 min-w-0">
          <div className="panel p-5">
            <p className="mb-3 font-semibold">Información</p>
            <ActionForm action={updateCustomerAction} className="grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="id" value={c.id} />
              <label className="field"><span>Nombre completo</span><input className="input" name="fullName" defaultValue={c.full_name} required /></label>
              <label className="field"><span>Teléfono</span><input className="input" name="phone" defaultValue={c.phone} required /></label>
              <label className="field"><span>Correo</span><input className="input" name="email" type="email" defaultValue={c.email ?? ""} /></label>
              <label className="field"><span>Registro</span><input className="input" disabled value={`${fecha(c.created_at)} · Último acceso: ${c.last_login_at ? fechaHora(c.last_login_at) : "nunca"}`} /></label>
              <label className="field sm:col-span-2"><span>Notas internas</span><textarea className="input" name="notes" rows={2} defaultValue={c.notes ?? ""} /></label>
              <div className="sm:col-span-2"><SubmitButton className="btn btn-white">Guardar cambios</SubmitButton></div>
            </ActionForm>
            <div className="mt-5 flex flex-wrap gap-2 border-t border-white/5 pt-4">
              <ActionForm action={resetCustomerPasswordAction}><input type="hidden" name="id" value={c.id} /><ConfirmSubmit confirmText="¿Generar nueva?">Restablecer contraseña</ConfirmSubmit></ActionForm>
              <ActionForm action={setCustomerActiveAction}>
                <input type="hidden" name="id" value={c.id} /><input type="hidden" name="active" value={c.active ? "false" : "true"} />
                <ConfirmSubmit confirmText={c.active ? "¿Desactivar?" : "¿Reactivar?"}>{c.active ? "Desactivar cuenta" : "Reactivar cuenta"}</ConfirmSubmit>
              </ActionForm>
              <ActionForm action={deleteCustomerAction}><input type="hidden" name="id" value={c.id} /><ConfirmSubmit confirmText="¿Eliminar definitivamente?">Eliminar</ConfirmSubmit></ActionForm>
            </div>
          </div>

          <div className="panel p-5">
            <p className="mb-3 font-semibold">Compras</p>
            {purchases.length === 0 ? <Empty title="Sin compras registradas" /> : (
              <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Fecha</th><th>Importe</th><th>Puntos</th><th>Ticket</th><th>Registró</th><th></th></tr></thead><tbody>
                {purchases.map((p) => (
                  <tr key={p.id} className={p.status === "voided" ? "opacity-50" : ""}>
                    <td className="text-mute whitespace-nowrap">{fechaHora(p.created_at)}</td>
                    <td className={p.status === "voided" ? "line-through" : "font-semibold"}>{mxn(p.amount)}</td>
                    <td>{p.awards_points ? `+${num(p.points_awarded)}` : <span className="text-xs text-mute">Sin puntos (promo)</span>}</td>
                    <td className="font-mono text-xs">{p.ticket_ref ?? "—"}</td>
                    <td className="text-mute">{p.admin}</td>
                    <td>{p.status === "voided" ? <span className="text-xs text-red" title={p.void_reason ?? ""}>Anulada</span> : (
                      <ActionForm action={voidPurchaseAction} className="flex gap-1.5">
                        <input type="hidden" name="purchaseId" value={p.id} />
                        <input name="reason" className="input !py-1.5 !text-xs w-28" placeholder="Motivo" required minLength={3} />
                        <ConfirmSubmit confirmText="¿Anular?">Anular</ConfirmSubmit>
                      </ActionForm>
                    )}</td>
                  </tr>
                ))}
              </tbody></table></div>
            )}
          </div>

          <div className="panel p-5">
            <p className="mb-3 font-semibold">Canjes</p>
            {redemptions.length === 0 ? <Empty title="Sin canjes" /> : (
              <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Código</th><th>Recompensa</th><th>Puntos</th><th>Estado</th><th></th></tr></thead><tbody>
                {redemptions.map((r) => (
                  <tr key={r.id}>
                    <td className="font-mono text-xs">{r.code}</td><td>{r.reward_name}<p className="text-xs text-mute">{fechaHora(r.created_at)}</p></td><td>{num(r.points_spent)}</td>
                    <td>{r.status === "pending" ? <span className="badge border-amber-400/40 text-amber-300">Pendiente</span> : r.status === "validated" ? <span className="badge border-emerald-400/40 text-emerald-300">Entregado</span> : <span className="badge text-mute">Cancelado</span>}
                      {r.admin && <p className="mt-1 text-xs text-mute">{r.admin}</p>}</td>
                    <td>{r.status === "pending" && (
                      <div className="flex gap-1.5">
                        <ActionForm action={validateRedemptionAction}><input type="hidden" name="id" value={r.id} /><SubmitButton className="btn btn-red btn-sm">Validar</SubmitButton></ActionForm>
                        <ActionForm action={cancelRedemptionAction}><input type="hidden" name="id" value={r.id} /><ConfirmSubmit confirmText="¿Cancelar y devolver?">Cancelar</ConfirmSubmit></ActionForm>
                      </div>
                    )}</td>
                  </tr>
                ))}
              </tbody></table></div>
            )}
          </div>

          <div className="panel p-5">
            <p className="mb-3 font-semibold">Historial de puntos</p>
            {movements.length === 0 ? <Empty title="Sin movimientos" /> : (
              <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>#</th><th>Fecha</th><th>Tipo</th><th>Puntos</th><th>Saldo</th><th>Motivo</th><th>Por</th><th></th></tr></thead><tbody>
                {movements.map((m) => (
                  <tr key={m.id}>
                    <td className="text-xs text-mute">{m.id}</td>
                    <td className="text-mute whitespace-nowrap">{fechaHora(m.created_at)}</td>
                    <td>{MOVEMENT_LABEL[m.type]}</td>
                    <td className={`font-semibold ${movementColor(m.points)}`}>{m.points > 0 ? "+" : ""}{num(m.points)}</td>
                    <td>{num(m.balance_after)}</td>
                    <td className="max-w-[220px] truncate text-mute" title={m.reason ?? ""}>{m.reason ?? "—"}</td>
                    <td className="text-mute">{m.admin ?? "Cliente"}</td>
                    <td>{["manual_add", "manual_deduct", "correction"].includes(m.type) && !m.reversed && !m.reverses_id && (
                      <ActionForm action={reverseMovementAction} className="flex gap-1.5">
                        <input type="hidden" name="movementId" value={m.id} />
                        <input name="reason" className="input !py-1.5 !text-xs w-24" placeholder="Motivo" required minLength={3} />
                        <ConfirmSubmit confirmText="¿Revertir?">Corregir</ConfirmSubmit>
                      </ActionForm>
                    )}{m.reversed && <span className="text-xs text-mute">Corregido</span>}</td>
                  </tr>
                ))}
              </tbody></table></div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

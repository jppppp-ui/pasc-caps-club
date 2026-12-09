import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { one, query } from "@/lib/db";
import { num, fechaHora } from "@/lib/format";
import { PageHeader, Empty } from "@/components/ui";
import { ActionForm, SubmitButton, ConfirmSubmit } from "@/components/forms";
import { cancelRedemptionAction, validateRedemptionAction } from "@/app/actions/admin";

export const metadata = { title: "Validar canjes" };

type Row = { id: string; code: string; reward_name: string; points_spent: number; status: string; created_at: string; resolved_at: string | null; full_name: string; customer_code: string; customer_id: string; admin: string | null; cancel_reason: string | null };
const SQL = `SELECT r.id, r.code, r.reward_name, r.points_spent, r.status, r.created_at, r.resolved_at, r.cancel_reason,
                    c.full_name, c.code AS customer_code, c.id AS customer_id, u.full_name AS admin
               FROM redemptions r JOIN customers c ON c.id = r.customer_id LEFT JOIN users u ON u.id = r.resolved_by`;

function Status({ s }: { s: string }) {
  if (s === "pending") return <span className="badge border-amber-400/40 text-amber-300">Pendiente</span>;
  if (s === "validated") return <span className="badge border-emerald-400/40 text-emerald-300">Entregado</span>;
  return <span className="badge text-mute">Cancelado</span>;
}

function Actions({ id }: { id: string }) {
  return (
    <div className="flex gap-2">
      <ActionForm action={validateRedemptionAction}><input type="hidden" name="id" value={id} /><SubmitButton className="btn btn-red btn-sm">Validar entrega</SubmitButton></ActionForm>
      <ActionForm action={cancelRedemptionAction}><input type="hidden" name="id" value={id} /><ConfirmSubmit confirmText="¿Cancelar y devolver puntos?">Cancelar</ConfirmSubmit></ActionForm>
    </div>
  );
}

export default async function Canjes({ searchParams }: { searchParams: Promise<{ codigo?: string }> }) {
  await requireAdmin();
  const { codigo } = await searchParams;
  const code = codigo?.trim().toUpperCase().replace(/\s/g, "");
  const found = code ? await one<Row>(`${SQL} WHERE r.code = $1`, [code]) : null;
  const [pending, recent] = await Promise.all([
    query<Row>(`${SQL} WHERE r.status = 'pending' ORDER BY r.created_at`),
    query<Row>(`${SQL} WHERE r.status <> 'pending' ORDER BY r.resolved_at DESC LIMIT 20`),
  ]);
  return (
    <>
      <PageHeader eyebrow="Recompensas" title="Validar canjes">
        <Link href="/admin/escanear" className="btn btn-ghost">⌗ Escanear código</Link>
      </PageHeader>
      <form className="panel mb-5 flex gap-2 p-4">
        <input name="codigo" defaultValue={codigo} className="input font-mono uppercase" placeholder="Código de canje: RC-XXXX-XXXX" />
        <button className="btn btn-white">Buscar</button>
      </form>

      {code && (
        found ? (
          <div className="panel mb-6 border-red/40 p-6 rise">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-mono text-2xl tracking-widest">{found.code}</p>
                <p className="mt-1 text-xl font-semibold">{found.reward_name}</p>
                <p className="text-sm text-mute"><Link className="hover:text-white" href={`/admin/clientes/${found.customer_id}`}>{found.full_name} · {found.customer_code}</Link> · {num(found.points_spent)} pts · {fechaHora(found.created_at)}</p>
              </div>
              <Status s={found.status} />
            </div>
            <div className="mt-5">
              {found.status === "pending" ? <Actions id={found.id} /> : (
                <p className="text-sm text-mute">{found.status === "validated" ? `Ya fue entregado el ${fechaHora(found.resolved_at!)} por ${found.admin}. No lo entregues de nuevo.` : `Cancelado: ${found.cancel_reason ?? ""}`}</p>
              )}
            </div>
          </div>
        ) : <p className="mb-6 text-sm text-red">No existe un canje con el código {code}.</p>
      )}

      <p className="eyebrow mb-3">Pendientes de entrega ({pending.length})</p>
      {pending.length === 0 ? <Empty title="No hay canjes pendientes" /> : (
        <div className="panel overflow-x-auto"><table className="tbl"><thead><tr><th>Código</th><th>Recompensa</th><th>Cliente</th><th>Puntos</th><th>Fecha</th><th></th></tr></thead><tbody>
          {pending.map((r) => (
            <tr key={r.id}><td className="font-mono">{r.code}</td><td className="font-semibold">{r.reward_name}</td>
              <td><Link href={`/admin/clientes/${r.customer_id}`} className="hover:text-red">{r.full_name}</Link></td><td>{num(r.points_spent)}</td>
              <td className="text-mute">{fechaHora(r.created_at)}</td><td><Actions id={r.id} /></td></tr>
          ))}
        </tbody></table></div>
      )}

      <p className="eyebrow mb-3 mt-8">Resueltos recientemente</p>
      {recent.length === 0 ? <Empty title="Sin historial todavía" /> : (
        <div className="panel overflow-x-auto"><table className="tbl"><thead><tr><th>Código</th><th>Recompensa</th><th>Cliente</th><th>Estado</th><th>Resuelto</th><th>Por</th></tr></thead><tbody>
          {recent.map((r) => (
            <tr key={r.id}><td className="font-mono text-xs">{r.code}</td><td>{r.reward_name}</td><td>{r.full_name}</td><td><Status s={r.status} /></td>
              <td className="text-mute">{r.resolved_at ? fechaHora(r.resolved_at) : "—"}</td><td className="text-mute">{r.admin ?? "—"}</td></tr>
          ))}
        </tbody></table></div>
      )}
    </>
  );
}

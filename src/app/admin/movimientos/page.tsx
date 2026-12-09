import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { num, fechaHora, MOVEMENT_LABEL } from "@/lib/format";
import { PageHeader, Empty, Pager, movementColor } from "@/components/ui";

export const metadata = { title: "Movimientos de puntos" };

const ACTION_LABEL: Record<string, string> = { create: "Creó", update: "Modificó", delete: "Eliminó", toggle: "Activó/desactivó", void: "Anuló", validate: "Validó", cancel: "Canceló", activate: "Reactivó", deactivate: "Desactivó", reset_password: "Restableció contraseña de", remove: "Quitó" };
const ENTITY_LABEL: Record<string, string> = { customer: "cliente", purchase: "compra", reward: "recompensa", promotion: "promoción", redemption: "canje", levels: "niveles", settings: "configuración", logo: "logo", admin: "administrador" };

export default async function Movimientos({ searchParams }: { searchParams: Promise<{ tipo?: string; admin?: string; desde?: string; hasta?: string; vista?: string; p?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.p) || 1);
  const size = 40;
  const admins = await query<{ id: string; full_name: string }>("SELECT id, full_name FROM users WHERE role IN ('owner','admin') ORDER BY full_name");

  const where: string[] = [];
  const params: unknown[] = [];
  if (sp.admin) { params.push(sp.admin); where.push(`${sp.vista === "bitacora" ? "a.actor_id" : "m.created_by"} = $${params.length}`); }
  if (sp.desde && /^\d{4}-\d{2}-\d{2}$/.test(sp.desde)) { params.push(sp.desde); where.push(`${sp.vista === "bitacora" ? "a" : "m"}.created_at >= $${params.length}::date`); }
  if (sp.hasta && /^\d{4}-\d{2}-\d{2}$/.test(sp.hasta)) { params.push(sp.hasta); where.push(`${sp.vista === "bitacora" ? "a" : "m"}.created_at < $${params.length}::date + 1`); }
  if (sp.tipo && sp.vista !== "bitacora" && MOVEMENT_LABEL[sp.tipo]) { params.push(sp.tipo); where.push(`m.type = $${params.length}`); }
  params.push(size + 1, (page - 1) * size);
  const W = where.length ? "WHERE " + where.join(" AND ") : "";
  const L = `LIMIT $${params.length - 1} OFFSET $${params.length}`;

  const isLog = sp.vista === "bitacora";
  const rows = isLog
    ? await query<{ id: number; action: string; entity: string; entity_id: string | null; details: Record<string, unknown>; created_at: string; actor: string | null }>(
        `SELECT a.*, u.full_name AS actor FROM audit_log a LEFT JOIN users u ON u.id = a.actor_id ${W} ORDER BY a.created_at DESC ${L}`, params)
    : await query<{ id: number; type: string; points: number; balance_after: number; reason: string | null; created_at: string; full_name: string; code: string; customer_id: string; admin: string | null }>(
        `SELECT m.id, m.type, m.points, m.balance_after, m.reason, m.created_at, c.full_name, c.code, c.id AS customer_id, u.full_name AS admin
           FROM point_movements m JOIN customers c ON c.id = m.customer_id LEFT JOIN users u ON u.id = m.created_by ${W} ORDER BY m.created_at DESC ${L}`, params);
  const hasMore = rows.length > size;
  const list = rows.slice(0, size);
  const qs = new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && k !== "p") as [string, string][]).toString();

  return (
    <>
      <PageHeader eyebrow="Trazabilidad" title={isLog ? "Bitácora administrativa" : "Movimientos de puntos"} />
      <div className="mb-4 flex gap-2">
        <Link href="/admin/movimientos" className={`btn btn-sm ${!isLog ? "btn-white" : "btn-ghost"}`}>Puntos</Link>
        <Link href="/admin/movimientos?vista=bitacora" className={`btn btn-sm ${isLog ? "btn-white" : "btn-ghost"}`}>Bitácora de cambios</Link>
      </div>
      <form className="panel mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        {isLog && <input type="hidden" name="vista" value="bitacora" />}
        {!isLog && (
          <select name="tipo" className="input" defaultValue={sp.tipo ?? ""}>
            <option value="">Todos los tipos</option>
            {Object.entries(MOVEMENT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        )}
        <select name="admin" className="input" defaultValue={sp.admin ?? ""}>
          <option value="">Cualquier usuario</option>
          {admins.map((a) => <option key={a.id} value={a.id}>{a.full_name}</option>)}
        </select>
        <input type="date" name="desde" className="input" defaultValue={sp.desde} aria-label="Desde" />
        <input type="date" name="hasta" className="input" defaultValue={sp.hasta} aria-label="Hasta" />
        <button className="btn btn-white">Filtrar</button>
      </form>
      {list.length === 0 ? <Empty title="Sin registros con estos filtros" /> : (
        <div className="panel overflow-x-auto">
          {isLog ? (
            <table className="tbl"><thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Detalle</th></tr></thead><tbody>
              {(list as { id: number; action: string; entity: string; entity_id: string | null; details: Record<string, unknown>; created_at: string; actor: string | null }[]).map((a) => (
                <tr key={a.id}><td className="text-mute whitespace-nowrap">{fechaHora(a.created_at)}</td><td>{a.actor ?? "—"}</td>
                  <td>{ACTION_LABEL[a.action] ?? a.action} {ENTITY_LABEL[a.entity] ?? a.entity}</td>
                  <td className="max-w-md truncate font-mono text-xs text-mute" title={JSON.stringify(a.details)}>{Object.keys(a.details).length ? JSON.stringify(a.details) : "—"}</td></tr>
              ))}
            </tbody></table>
          ) : (
            <table className="tbl"><thead><tr><th>#</th><th>Fecha</th><th>Cliente</th><th>Tipo</th><th>Puntos</th><th>Saldo</th><th>Motivo</th><th>Realizado por</th></tr></thead><tbody>
              {(list as { id: number; type: string; points: number; balance_after: number; reason: string | null; created_at: string; full_name: string; code: string; customer_id: string; admin: string | null }[]).map((m) => (
                <tr key={m.id}><td className="text-xs text-mute">{m.id}</td><td className="text-mute whitespace-nowrap">{fechaHora(m.created_at)}</td>
                  <td><Link href={`/admin/clientes/${m.customer_id}`} className="font-semibold hover:text-red">{m.full_name}</Link><p className="font-mono text-xs text-mute">{m.code}</p></td>
                  <td>{MOVEMENT_LABEL[m.type]}</td><td className={`font-semibold ${movementColor(m.points)}`}>{m.points > 0 ? "+" : ""}{num(m.points)}</td>
                  <td>{num(m.balance_after)}</td><td className="max-w-[240px] truncate text-mute" title={m.reason ?? ""}>{m.reason ?? "—"}</td><td className="text-mute">{m.admin ?? "Cliente (canje)"}</td></tr>
              ))}
            </tbody></table>
          )}
        </div>
      )}
      <Pager page={page} hasMore={hasMore} base={`/admin/movimientos${qs ? "?" + qs : ""}`} />
    </>
  );
}

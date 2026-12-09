import { requireCustomer } from "@/lib/auth";
import { query } from "@/lib/db";
import { num, mxn, fechaHora, MOVEMENT_LABEL } from "@/lib/format";
import { Empty, movementColor } from "@/components/ui";
import Link from "next/link";

export const metadata = { title: "Mi historial" };

export default async function Historial({ searchParams }: { searchParams: Promise<{ vista?: string }> }) {
  const me = await requireCustomer();
  const { vista } = await searchParams;
  const compras = vista === "compras";
  const [moves, purchases] = await Promise.all([
    compras ? [] : query<{ id: number; type: string; points: number; balance_after: number; reason: string | null; created_at: string }>(
      "SELECT id, type, points, balance_after, reason, created_at FROM point_movements WHERE customer_id=$1 ORDER BY created_at DESC LIMIT 200", [me.customer_id]),
    compras ? query<{ id: string; amount: number; points_awarded: number; awards_points: boolean; status: string; created_at: string }>(
      "SELECT id, amount, points_awarded, awards_points, status, created_at FROM purchases WHERE customer_id=$1 ORDER BY created_at DESC LIMIT 200", [me.customer_id]) : [],
  ]);
  return (
    <>
      <div className="rise mb-6"><p className="eyebrow">Todo tu movimiento</p><h1 className="font-display text-4xl uppercase">Mi historial</h1></div>
      <div className="mb-4 flex gap-2">
        <Link href="/app/historial" className={`btn btn-sm ${!compras ? "btn-white" : "btn-ghost"}`}>Puntos</Link>
        <Link href="/app/historial?vista=compras" className={`btn btn-sm ${compras ? "btn-white" : "btn-ghost"}`}>Compras</Link>
      </div>
      {compras ? (
        purchases.length === 0 ? <Empty title="Aún no hay compras registradas" /> : (
          <div className="panel overflow-x-auto"><table className="tbl"><thead><tr><th>Fecha</th><th>Importe</th><th>Puntos</th></tr></thead><tbody>
            {purchases.map((p) => <tr key={p.id} className={p.status === "voided" ? "opacity-50" : ""}><td className="text-mute">{fechaHora(p.created_at)}</td>
              <td className={p.status === "voided" ? "line-through" : "font-semibold"}>{mxn(p.amount)}</td>
              <td>{p.status === "voided" ? "Anulada" : p.awards_points ? `+${num(p.points_awarded)}` : "Promoción sin puntos"}</td></tr>)}
          </tbody></table></div>
        )
      ) : moves.length === 0 ? <Empty title="Sin movimientos todavía" /> : (
        <div className="panel divide-y divide-white/5">
          {moves.map((m) => (
            <div key={m.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
              <div className="min-w-0"><p className="font-semibold">{MOVEMENT_LABEL[m.type]}</p><p className="truncate text-xs text-mute">{fechaHora(m.created_at)}{m.reason ? ` · ${m.reason}` : ""}</p></div>
              <div className="text-right"><p className={`font-display text-2xl ${movementColor(m.points)}`}>{m.points > 0 ? "+" : ""}{num(m.points)}</p><p className="text-xs text-mute">Saldo {num(m.balance_after)}</p></div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

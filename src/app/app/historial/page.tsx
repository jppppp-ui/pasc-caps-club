import { requireCustomer } from "@/lib/auth";
import { query } from "@/lib/db";
import { num, mxn, fecha, fechaHora, MOVEMENT_LABEL } from "@/lib/format";
import { Empty, PageHeader, movementColor } from "@/components/ui";
import { Reveal, Segmented } from "@/components/motion";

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
  // Agrupar por día
  const groups = new Map<string, typeof moves>();
  for (const m of moves) { const k = fecha(m.created_at); groups.set(k, [...(groups.get(k) ?? []), m]); }
  return (
    <>
      <PageHeader eyebrow="Todo tu movimiento" title="Mi historial" />
      <div className="mb-6"><Segmented items={[{ href: "/app/historial", label: "Puntos" }, { href: "/app/historial?vista=compras", label: "Compras" }]} active={compras ? 1 : 0} /></div>
      {compras ? (
        purchases.length === 0 ? <Empty title="Aún no hay compras registradas" /> : (
          <div className="grid gap-3 sm:grid-cols-2">
            {purchases.map((p, i) => (
              <Reveal key={p.id} delay={(i % 6) * 50}>
                <div className={`panel flex items-center justify-between gap-3 p-4 ${p.status === "voided" ? "opacity-50" : ""}`}>
                  <div><p className={`font-display text-2xl ${p.status === "voided" ? "line-through" : ""}`}>{mxn(p.amount)}</p><p className="font-mono text-[.62rem] text-mute">{fechaHora(p.created_at)}</p></div>
                  <span className={p.status === "voided" ? "tag tag-dark" : p.awards_points ? "tag tag-red" : "tag"}>{p.status === "voided" ? "Anulada" : p.awards_points ? `+${num(p.points_awarded)} pts` : "Promo sin pts"}</span>
                </div>
              </Reveal>
            ))}
          </div>
        )
      ) : moves.length === 0 ? <Empty title="Sin movimientos todavía" /> : (
        <div className="space-y-8">
          {[...groups.entries()].map(([day, list]) => (
            <Reveal key={day}>
              <p className="eyebrow mb-3 flex items-center gap-3">{day}<span className="h-px flex-1 bg-white/10" /></p>
              <div className="relative space-y-2 pl-6 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-white/10">
                {list.map((m) => (
                  <div key={m.id} className="relative">
                    <span className={`absolute -left-6 top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full border-2 border-ink ${m.points >= 0 ? "bg-emerald-400" : "bg-red"}`} />
                    <div className="panel flex items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0"><p className="font-bold">{MOVEMENT_LABEL[m.type]}</p><p className="truncate font-mono text-[.62rem] text-mute">{fechaHora(m.created_at).split(",").pop()}{m.reason ? ` · ${m.reason}` : ""}</p></div>
                      <div className="text-right"><p className={`font-display text-2xl leading-none ${movementColor(m.points)}`}>{m.points > 0 ? "+" : ""}{num(m.points)}</p><p className="font-mono text-[.6rem] text-mute">SALDO {num(m.balance_after)}</p></div>
                    </div>
                  </div>
                ))}
              </div>
            </Reveal>
          ))}
        </div>
      )}
    </>
  );
}

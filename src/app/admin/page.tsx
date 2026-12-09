import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { kpis, weekly, topCustomers, levelDistribution } from "@/lib/stats";
import { query } from "@/lib/db";
import { num, mxn, fechaHora, MOVEMENT_LABEL } from "@/lib/format";
import { PageHeader, Stat, Empty, LevelBadge, Flash, movementColor } from "@/components/ui";
import { BarChart, LineChart } from "@/components/charts";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ ok?: string; e?: string }> }) {
  const user = await requireAdmin();
  const sp = await searchParams;
  const [k, w, top, dist, recent] = await Promise.all([
    kpis(), weekly(8), topCustomers(6), levelDistribution(),
    query<{ id: number; type: string; points: number; created_at: string; full_name: string; customer_id: string; admin: string | null }>(
      `SELECT m.id, m.type, m.points, m.created_at, c.full_name, c.id AS customer_id, u.full_name AS admin
         FROM point_movements m JOIN customers c ON c.id = m.customer_id LEFT JOIN users u ON u.id = m.created_by
        ORDER BY m.created_at DESC LIMIT 8`),
  ]);
  const total = Math.max(1, dist.reduce((a, d) => a + d.count, 0));
  return (
    <>
      <Flash ok={sp.ok === "clave" ? "Contraseña actualizada" : undefined} error={sp.e === "permiso" ? "Solo el propietario puede abrir esa sección" : undefined} />
      <PageHeader eyebrow={`Hola, ${user.full_name.split(" ")[0]}`} title="Dashboard">
        <Link href="/admin/escanear" className="btn btn-ghost">⌗ Escanear QR</Link>
        <Link href="/admin/compra" className="btn btn-red">＋ Registrar compra</Link>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Clientes registrados" value={num(k!.customers)} hint={`+${num(k!.new_week)} esta semana`} />
        <Stat label="Clientes nuevos (7 días)" value={num(k!.new_week)} />
        <Stat label="Clientes VIP" value={num(k!.vip)} hint={`${num(k!.premium)} en PREMIUM`} accent />
        <Stat label="Compras registradas" value={num(k!.purchases)} hint={`${mxn(k!.revenue)} en total`} />
        <Stat label="Puntos emitidos" value={num(k!.points_issued)} />
        <Stat label="Puntos canjeados" value={num(k!.points_redeemed)} />
        <Stat label="Puntos en circulación" value={num(k!.balance_total)} />
        <Link href="/admin/canjes" className="block"><Stat label="Recompensas pendientes" value={num(k!.pending_redemptions)} hint="Canjes por entregar →" accent={k!.pending_redemptions > 0} /></Link>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="panel p-5">
          <p className="eyebrow">Actividad · últimas 8 semanas</p>
          <p className="mb-3 mt-1 font-semibold">Compras registradas por semana</p>
          <BarChart data={w.map((r) => ({ label: r.week, value: r.purchases }))} />
        </div>
        <div className="panel p-5">
          <p className="eyebrow">Distribución</p>
          <p className="mb-4 mt-1 font-semibold">Clientes por nivel</p>
          <div className="space-y-3">
            {dist.map(({ level, count }) => (
              <div key={level.rank} className="flex items-center gap-3">
                <LevelBadge level={level} size={28} />
                <div className="flex-1">
                  <div className="mb-1 flex justify-between text-sm"><span className="font-semibold" style={{ color: level.accent }}>{level.name}</span><span className="text-mute">{num(count)}</span></div>
                  <div className="h-1.5 rounded-full bg-white/5"><div className="grow h-full rounded-full" style={{ width: `${(count / total) * 100}%`, background: level.accent }} /></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="panel p-5">
          <p className="eyebrow">Crecimiento</p>
          <p className="mb-3 mt-1 font-semibold">Puntos emitidos vs. canjeados</p>
          <LineChart labels={w.map((r) => r.week)} series={[
            { name: "Emitidos", color: "#e3141d", values: w.map((r) => r.issued) },
            { name: "Canjeados", color: "#d9dde3", values: w.map((r) => r.redeemed) },
          ]} />
        </div>
        <div className="panel p-5">
          <div className="mb-3 flex items-center justify-between"><p className="font-semibold">Clientes más frecuentes</p><Link href="/admin/estadisticas" className="text-xs text-mute hover:text-white">Ver estadísticas →</Link></div>
          {top.length === 0 ? <Empty title="Aún no hay compras registradas">Registra la primera compra para ver a tus clientes más frecuentes.</Empty> : (
            <table className="tbl"><thead><tr><th>Cliente</th><th>Compras</th><th>Gastado</th></tr></thead><tbody>
              {top.map((c, i) => (
                <tr key={c.id}><td><Link href={`/admin/clientes/${c.id}`} className="font-semibold hover:text-red"><span className="mr-2 text-mute">{i + 1}.</span>{c.full_name}</Link></td><td>{num(c.purchases_count)}</td><td>{mxn(c.total_spent)}</td></tr>
              ))}
            </tbody></table>
          )}
        </div>
      </div>

      <div className="panel mt-4 p-5">
        <div className="mb-3 flex items-center justify-between"><p className="font-semibold">Últimos movimientos de puntos</p><Link href="/admin/movimientos" className="text-xs text-mute hover:text-white">Ver todos →</Link></div>
        {recent.length === 0 ? <Empty title="Sin movimientos todavía" /> : (
          <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Fecha</th><th>Cliente</th><th>Tipo</th><th>Puntos</th><th>Realizado por</th></tr></thead><tbody>
            {recent.map((m) => (
              <tr key={m.id}><td className="text-mute">{fechaHora(m.created_at)}</td><td><Link className="hover:text-red" href={`/admin/clientes/${m.customer_id}`}>{m.full_name}</Link></td><td>{MOVEMENT_LABEL[m.type]}</td>
                <td className={`font-semibold ${movementColor(m.points)}`}>{m.points > 0 ? "+" : ""}{num(m.points)}</td><td className="text-mute">{m.admin ?? "Cliente"}</td></tr>
            ))}
          </tbody></table></div>
        )}
      </div>
    </>
  );
}

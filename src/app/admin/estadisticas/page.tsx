import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { weekly, topCustomers, levelDistribution, kpis } from "@/lib/stats";
import { num, mxn } from "@/lib/format";
import { PageHeader, Stat, LevelBadge, Empty } from "@/components/ui";
import { BarChart, LineChart } from "@/components/charts";

export const metadata = { title: "Estadísticas" };

export default async function Estadisticas() {
  await requireAdmin();
  const [k, w, top, dist, rewards] = await Promise.all([
    kpis(), weekly(12), topCustomers(15), levelDistribution(),
    query<{ reward_name: string; n: number; pts: number }>(`SELECT reward_name, count(*)::int AS n, sum(points_spent)::int AS pts FROM redemptions WHERE status <> 'cancelled' GROUP BY reward_name ORDER BY n DESC LIMIT 8`),
  ]);
  const ticket = k!.purchases ? k!.revenue / k!.purchases : 0;
  return (
    <>
      <PageHeader eyebrow="Últimas 12 semanas" title="Estadísticas" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Ventas registradas" value={mxn(k!.revenue)} />
        <Stat label="Ticket promedio" value={mxn(ticket)} />
        <Stat label="Tasa de canje" value={k!.points_issued ? `${Math.round((k!.points_redeemed / k!.points_issued) * 100)}%` : "—"} hint="Puntos canjeados / emitidos" />
        <Stat label="Compras esta semana" value={num(k!.purchases_week)} accent />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="panel p-5"><p className="mb-3 font-semibold">Clientes nuevos por semana</p><BarChart data={w.map((r) => ({ label: r.week, value: r.new_customers }))} color="#d9dde3" /></div>
        <div className="panel p-5"><p className="mb-3 font-semibold">Ventas registradas por semana</p><BarChart data={w.map((r) => ({ label: r.week, value: Number(r.revenue) }))} format={(n) => (n >= 1000 ? `$${Math.round(n / 1000)}k` : `$${Math.round(n)}`)} /></div>
        <div className="panel p-5"><p className="mb-3 font-semibold">Compras por semana</p><BarChart data={w.map((r) => ({ label: r.week, value: r.purchases }))} /></div>
        <div className="panel p-5"><p className="mb-3 font-semibold">Puntos emitidos vs. canjeados</p>
          <LineChart labels={w.map((r) => r.week)} series={[{ name: "Emitidos", color: "#e3141d", values: w.map((r) => r.issued) }, { name: "Canjeados", color: "#d9dde3", values: w.map((r) => r.redeemed) }]} /></div>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="panel p-5">
          <p className="mb-3 font-semibold">Clientes más frecuentes</p>
          {top.length === 0 ? <Empty title="Sin compras todavía" /> : (
            <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>#</th><th>Cliente</th><th>Compras</th><th>Gastado</th><th>Pts históricos</th></tr></thead><tbody>
              {top.map((c, i) => <tr key={c.id}><td className="text-mute">{i + 1}</td><td><Link className="font-semibold hover:text-red" href={`/admin/clientes/${c.id}`}>{c.full_name}</Link></td><td>{num(c.purchases_count)}</td><td>{mxn(c.total_spent)}</td><td>{num(c.lifetime_points)}</td></tr>)}
            </tbody></table></div>
          )}
        </div>
        <div className="space-y-4">
          <div className="panel p-5">
            <p className="mb-3 font-semibold">Clientes por nivel</p>
            {dist.map(({ level, count }) => (
              <div key={level.rank} className="flex items-center justify-between border-b border-white/5 py-2 last:border-0">
                <span className="flex items-center gap-2"><LevelBadge level={level} size={24} /><span style={{ color: level.accent }} className="font-semibold">{level.name}</span></span>
                <span className="font-display text-xl">{num(count)}</span>
              </div>
            ))}
          </div>
          <div className="panel p-5">
            <p className="mb-3 font-semibold">Recompensas más canjeadas</p>
            {rewards.length === 0 ? <p className="text-sm text-mute">Sin canjes todavía.</p> : rewards.map((r) => (
              <div key={r.reward_name} className="flex justify-between border-b border-white/5 py-2 text-sm last:border-0"><span>{r.reward_name}</span><span className="text-mute">{num(r.n)} · {num(r.pts)} pts</span></div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

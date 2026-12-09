import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { kpis, weekly, topCustomers, levelDistribution } from "@/lib/stats";
import { query } from "@/lib/db";
import { num, mxn, fechaHora, MOVEMENT_LABEL } from "@/lib/format";
import { Stat, Empty, Flash, movementColor } from "@/components/ui";
import { LevelBadge } from "@/components/level-badge";
import { BarChart, LineChart, Donut } from "@/components/charts";
import { CountUp, Reveal } from "@/components/motion";
import { IPlus, IScan, IUsers } from "@/components/icons";
import { MovementIcon } from "@/components/movement-icon";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ ok?: string; e?: string }> }) {
  const user = await requireAdmin();
  const sp = await searchParams;
  const [k, w, top, dist, recent] = await Promise.all([
    kpis(), weekly(8), topCustomers(6), levelDistribution(),
    query<{ id: number; type: string; points: number; created_at: string; full_name: string; customer_id: string; admin: string | null }>(
      `SELECT m.id, m.type, m.points, m.created_at, c.full_name, c.id AS customer_id, u.full_name AS admin
         FROM point_movements m JOIN customers c ON c.id = m.customer_id LEFT JOIN users u ON u.id = m.created_by
        ORDER BY m.created_at DESC LIMIT 7`),
  ]);
  const hour = Number(new Intl.DateTimeFormat("es-MX", { hour: "numeric", hour12: false, timeZone: "America/Mexico_City" }).format(new Date()));
  const greet = hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";
  const thisWeek = w[w.length - 1];
  return (
    <>
      <Flash ok={sp.ok === "clave" ? "Contraseña actualizada" : undefined} error={sp.e === "permiso" ? "Solo el propietario puede abrir esa sección" : undefined} />

      {/* Encabezado */}
      <section className="relative mb-8 overflow-hidden">
        <span aria-hidden className="text-outline pointer-events-none absolute -right-6 -top-6 hidden select-none font-display text-[11rem] leading-none lg:block">CLUB</span>
        <p className="eyebrow rise">{greet}, {user.full_name.split(" ")[0]}</p>
        <h1 className="rise rise-1 mt-2 font-display text-5xl uppercase leading-[.9] sm:text-7xl">Dashboard</h1>
        <div className="rise rise-2 mt-6 grid grid-cols-2 gap-3 sm:flex">
          <Link href="/admin/compra" className="btn btn-red py-4 sm:py-3"><IPlus size={18} /> Registrar compra</Link>
          <Link href="/admin/escanear" className="btn btn-ghost py-4 sm:py-3"><IScan size={18} /> Escanear QR</Link>
          <Link href="/admin/clientes/nuevo" className="btn btn-ghost hidden sm:inline-flex"><IUsers size={18} /> Nuevo cliente</Link>
        </div>
      </section>

      {/* Indicadores */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon="◉" label="Clientes registrados" value={k!.customers} hint={`+${num(k!.new_week)} esta semana`} />
        <Stat icon="↗" label="Nuevos · 7 días" value={k!.new_week} delay={50} />
        <Stat icon="♛" label="Clientes VIP" value={k!.vip} hint={`${num(k!.premium)} en PREMIUM`} accent delay={100} />
        <Stat icon="▤" label="Compras registradas" value={k!.purchases} hint={`${mxn(k!.revenue)} en total`} delay={150} />
        <Stat icon="＋" label="Puntos emitidos" value={k!.points_issued} delay={200} />
        <Stat icon="◆" label="Puntos canjeados" value={k!.points_redeemed} delay={250} />
        <Stat icon="◎" label="Puntos en circulación" value={k!.balance_total} delay={300} />
        <Link href="/admin/canjes" className="block"><Stat icon="✓" label="Canjes por entregar" value={k!.pending_redemptions} hint="Validar entregas →" accent={k!.pending_redemptions > 0} delay={350} /></Link>
      </div>

      {/* Gráficas */}
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Reveal>
          <div className="panel h-full p-5 sm:p-6">
            <div className="mb-4 flex items-end justify-between">
              <div><p className="eyebrow">Actividad · 8 semanas</p><p className="mt-1 font-display text-2xl uppercase">Compras por semana</p></div>
              <div className="text-right"><p className="font-display text-3xl text-red"><CountUp value={thisWeek?.purchases ?? 0} /></p><p className="font-mono text-[.58rem] tracking-widest text-mute">ESTA SEMANA</p></div>
            </div>
            <BarChart data={w.map((r) => ({ label: r.week, value: r.purchases }))} />
          </div>
        </Reveal>
        <Reveal delay={100}>
          <div className="panel h-full p-5 sm:p-6">
            <p className="eyebrow">Distribución</p>
            <p className="mt-1 font-display text-2xl uppercase">Clientes por nivel</p>
            <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row lg:flex-col xl:flex-row">
              <Donut parts={dist.map((d) => ({ label: d.level.name, value: d.count, color: d.level.rank === 1 ? "#f5f5f6" : d.level.accent }))}
                center={<><p className="font-display text-4xl leading-none"><CountUp value={dist.reduce((a, d) => a + d.count, 0)} /></p><p className="font-mono text-[.55rem] tracking-widest text-mute">CLIENTES</p></>} />
              <div className="w-full flex-1 space-y-2.5">
                {dist.map(({ level, count }) => (
                  <div key={level.rank} className="flex items-center gap-3">
                    <LevelBadge level={level} size={24} />
                    <span className="flex-1 text-sm font-bold" style={{ color: level.rank === 1 ? "#f5f5f6" : level.accent }}>{level.name}</span>
                    <span className="font-display text-lg"><CountUp value={count} /></span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Reveal>
          <div className="panel h-full p-5 sm:p-6">
            <p className="eyebrow">Crecimiento</p>
            <p className="mb-4 mt-1 font-display text-2xl uppercase">Puntos emitidos vs. canjeados</p>
            <LineChart labels={w.map((r) => r.week)} series={[
              { name: "Emitidos", color: "#ff1f2d", values: w.map((r) => r.issued) },
              { name: "Canjeados", color: "#c9ccd1", values: w.map((r) => r.redeemed) },
            ]} />
          </div>
        </Reveal>
        <Reveal delay={100}>
          <div className="panel h-full p-5 sm:p-6">
            <div className="mb-4 flex items-end justify-between"><div><p className="eyebrow">Ranking</p><p className="mt-1 font-display text-2xl uppercase">Más frecuentes</p></div><Link href="/admin/estadisticas" className="font-mono text-[.65rem] uppercase tracking-widest text-mute hover:text-white">Estadísticas →</Link></div>
            {top.length === 0 ? <Empty title="Aún no hay compras">Registra la primera compra para ver el ranking.</Empty> : (
              <div className="space-y-1.5">
                {top.map((c, i) => (
                  <Link key={c.id} href={`/admin/clientes/${c.id}`} className="rise group flex items-center gap-4 rounded-xl px-3 py-2.5 transition hover:bg-white/[.04]" style={{ ["--d" as string]: `${i * 60}ms` }}>
                    <span className={`font-display text-2xl ${i === 0 ? "text-red" : "text-white/25"}`}>{String(i + 1).padStart(2, "0")}</span>
                    <span className="min-w-0 flex-1 truncate font-bold group-hover:text-red">{c.full_name}</span>
                    <span className="font-mono text-xs text-mute">{num(c.purchases_count)} compras</span>
                    <span className="w-24 text-right font-display text-lg">{mxn(c.total_spent)}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </Reveal>
      </div>

      <Reveal className="mt-4">
        <div className="panel p-5 sm:p-6">
          <div className="mb-4 flex items-end justify-between"><div><p className="eyebrow">En vivo</p><p className="mt-1 font-display text-2xl uppercase">Últimos movimientos</p></div><Link href="/admin/movimientos" className="font-mono text-[.65rem] uppercase tracking-widest text-mute hover:text-white">Ver todos →</Link></div>
          {recent.length === 0 ? <Empty title="Sin movimientos todavía" /> : (
            <div className="space-y-1">
              {recent.map((m, i) => (
                <div key={m.id} className="rise flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-white/[.03]" style={{ ["--d" as string]: `${i * 50}ms` }}>
                  <MovementIcon type={m.type} points={m.points} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm"><Link className="font-bold hover:text-red" href={`/admin/clientes/${m.customer_id}`}>{m.full_name}</Link> <span className="text-white/50">· {MOVEMENT_LABEL[m.type]}</span></p>
                    <p className="font-mono text-[.6rem] text-mute">{fechaHora(m.created_at)} · {m.admin ?? "Cliente"}</p>
                  </div>
                  <span className={`font-display text-xl ${movementColor(m.points)}`}>{m.points > 0 ? "+" : ""}{num(m.points)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </Reveal>
    </>
  );
}


import Link from "next/link";
import { requireCustomer } from "@/lib/auth";
import { query } from "@/lib/db";
import { getMe, visiblePromos, visibleRewards } from "@/lib/customer-view";
import { num, mxn, fechaHora, MOVEMENT_LABEL } from "@/lib/format";
import { MemberCard } from "@/components/member-card";
import { Progress, Stat, Empty, Flash, movementColor } from "@/components/ui";
import { PromoCard } from "@/components/promo-card";
import { RewardCard } from "@/components/reward-card";

export default async function Inicio({ searchParams }: { searchParams: Promise<{ bienvenida?: string; ok?: string }> }) {
  const me = await requireCustomer();
  const sp = await searchParams;
  const { c, info, levels } = await getMe(me.customer_id);
  const [rewards, promos, moves] = await Promise.all([
    visibleRewards(), visiblePromos(info.current.rank, 3),
    query<{ id: number; type: string; points: number; created_at: string; reason: string | null }>(
      "SELECT id, type, points, created_at, reason FROM point_movements WHERE customer_id=$1 ORDER BY created_at DESC LIMIT 5", [c.id]),
  ]);
  const available = rewards.filter((r) => r.min_level_rank <= info.current.rank && r.points_cost <= c.points_balance && (r.stock === null || r.stock > 0));
  const nextReward = rewards.filter((r) => r.min_level_rank <= info.current.rank && r.points_cost > c.points_balance).sort((a, b) => a.points_cost - b.points_cost)[0];
  const first = c.full_name.split(" ")[0];
  return (
    <>
      <Flash ok={sp.bienvenida ? "¡Bienvenido a PASC CAPS CLUB! Muestra tu tarjeta en tienda para sumar puntos." : sp.ok === "clave" ? "Contraseña actualizada" : undefined} />
      <div className="rise mb-6">
        <p className="eyebrow">Bienvenido de vuelta</p>
        <h1 className="font-display text-4xl uppercase sm:text-5xl">Hola, {first}</h1>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,460px)_1fr]">
        <div className="rise rise-1">
          <Link href="/app/tarjeta" className="block transition hover:-translate-y-1"><MemberCard name={c.full_name} code={c.code} level={info.current} points={c.points_balance} since={c.created_at} /></Link>
        </div>
        <div className="space-y-4 rise rise-2">
          <div className="panel p-5">
            <div className="mb-3 flex items-end justify-between">
              <div><p className="eyebrow">Tu nivel</p><p className="font-display text-3xl tracking-widest" style={{ color: info.current.accent }}>{info.current.name}</p></div>
              <p className="text-right text-sm text-mute">{info.next ? <>Te faltan <b className="text-white">{num(info.missing)} pts</b><br />para {info.next.name}</> : "Nivel máximo alcanzado"}</p>
            </div>
            <Progress value={info.progress} color={info.next?.accent ?? info.current.accent} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Stat label="Puntos" value={num(c.points_balance)} accent />
            <Stat label="Compras" value={num(c.purchases_count)} />
            <Stat label="Gastado" value={<span className="text-2xl sm:text-3xl">{mxn(c.total_spent)}</span>} />
          </div>
          {nextReward && available.length === 0 && (
            <div className="panel flex items-center gap-4 p-4">
              <span className="font-display text-3xl text-red">◎</span>
              <p className="text-sm">Estás a <b>{num(nextReward.points_cost - c.points_balance)} puntos</b> de <b>{nextReward.name}</b>.</p>
            </div>
          )}
        </div>
      </div>

      <section className="mt-10">
        <div className="mb-4 flex items-end justify-between"><h2 className="font-display text-2xl uppercase">Recompensas disponibles</h2><Link href="/app/recompensas" className="text-sm text-mute hover:text-white">Ver todas →</Link></div>
        {available.length === 0 ? <Empty title="Aún no tienes recompensas para canjear">Sigue sumando puntos con cada compra. {nextReward && `Tu próxima recompensa: ${nextReward.name} (${num(nextReward.points_cost)} pts).`}</Empty> : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{available.slice(0, 3).map((r) => <RewardCard key={r.id} r={r} balance={c.points_balance} rank={info.current.rank} levels={levels} />)}</div>
        )}
      </section>

      <section className="mt-10">
        <div className="mb-4 flex items-end justify-between"><h2 className="font-display text-2xl uppercase">Promos de la semana</h2><Link href="/app/promociones" className="text-sm text-mute hover:text-white">Ver todas →</Link></div>
        {promos.length === 0 ? <Empty title="No hay promociones activas en este momento" /> : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{promos.map((p) => <PromoCard key={p.id} p={p} level={levels.find((l) => l.rank === p.min_level_rank)!} />)}</div>
        )}
      </section>

      <section className="mt-10 grid gap-4 lg:grid-cols-2">
        <div className="panel p-5">
          <p className="mb-3 font-semibold">Beneficios de tu nivel {info.current.name}</p>
          <ul className="space-y-2 text-sm">{info.current.benefits.map((b) => <li key={b} className="flex gap-2"><span style={{ color: info.current.accent }}>◆</span>{b}</li>)}</ul>
          {info.next && <p className="mt-4 border-t border-white/5 pt-3 text-xs text-mute">En {info.next.name}: {info.next.benefits.slice(0, 2).join(" · ")}</p>}
        </div>
        <div className="panel p-5">
          <div className="mb-3 flex justify-between"><p className="font-semibold">Actividad reciente</p><Link href="/app/historial" className="text-xs text-mute hover:text-white">Historial →</Link></div>
          {moves.length === 0 ? <p className="text-sm text-mute">Aquí verás tus puntos en cuanto registremos tu primera compra.</p> : moves.map((m) => (
            <div key={m.id} className="flex items-center justify-between border-b border-white/5 py-2.5 last:border-0">
              <div><p className="text-sm font-semibold">{MOVEMENT_LABEL[m.type]}</p><p className="text-xs text-mute">{fechaHora(m.created_at)}</p></div>
              <span className={`font-display text-xl ${movementColor(m.points)}`}>{m.points > 0 ? "+" : ""}{num(m.points)}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

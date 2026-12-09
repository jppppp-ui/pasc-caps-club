import { requireCustomer } from "@/lib/auth";
import { query } from "@/lib/db";
import { getMe } from "@/lib/customer-view";
import { num, fechaHora, mxn } from "@/lib/format";
import { PageHeader, Progress, Stat, Empty } from "@/components/ui";
import { LevelCardPreview } from "@/components/member-card";
import { Reveal } from "@/components/motion";

export const metadata = { title: "Mis puntos" };

export default async function Puntos() {
  const me = await requireCustomer();
  const { c, info, levels, settings } = await getMe(me.customer_id);
  const redemptions = await query<{ id: string; code: string; reward_name: string; points_spent: number; status: string; created_at: string }>(
    "SELECT id, code, reward_name, points_spent, status, created_at FROM redemptions WHERE customer_id=$1 ORDER BY created_at DESC LIMIT 30", [c.id]);
  const used = redemptions.filter((r) => r.status !== "cancelled").reduce((a, r) => a + r.points_spent, 0);
  return (
    <>
      <PageHeader eyebrow="Tu progreso" title="Mis puntos" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Disponibles" value={c.points_balance} accent />
        <Stat label="Históricos" value={c.lifetime_points} hint="Cuentan para tu nivel" delay={60} />
        <Stat label="Canjeados" value={used} delay={120} />
        <Stat label="Regla" value={<>{settings.points_per_block}<span className="text-lg text-mute"> pts</span></>} hint={`por cada ${mxn(settings.money_per_point)}`} delay={180} />
      </div>

      <Reveal className="mt-10">
        <p className="eyebrow mb-1">El camino</p>
        <h2 className="mb-6 font-display text-4xl uppercase">Cinco niveles</h2>
        <div className="relative space-y-4 before:absolute before:bottom-6 before:left-[27px] before:top-6 before:w-px before:bg-gradient-to-b before:from-red before:via-white/15 before:to-transparent sm:before:left-[31px]">
          {levels.map((l, i) => {
            const reached = c.lifetime_points >= l.min_points;
            const current = l.rank === info.current.rank;
            return (
              <Reveal key={l.rank} delay={i * 80}>
                <div className={`relative grid grid-cols-[56px_1fr] items-center gap-4 sm:grid-cols-[64px_1fr_220px] ${current ? "" : ""}`}>
                  <div className={`relative z-10 grid h-14 w-14 place-items-center rounded-full border-2 font-display text-xl sm:h-16 sm:w-16 ${current ? "border-red bg-red text-white shadow-[0_0_30px_rgba(255,31,45,.7)]" : reached ? "border-white/40 bg-ink" : "border-white/10 bg-ink text-white/30"}`}>{l.rank}</div>
                  <div className={`panel p-4 ${current ? "edge" : ""} ${reached ? "" : "opacity-60"}`}>
                    <div className="flex items-baseline justify-between gap-2">
                      <p className={`font-display text-2xl tracking-[.12em] ${l.rank === 3 && reached ? "text-gold" : ""}`} style={l.rank === 3 && reached ? undefined : { color: reached ? (l.rank === 1 ? "#f5f5f6" : l.accent) : undefined }}>{l.name}</p>
                      <span className="font-mono text-[.62rem] tracking-wider text-mute">{l.min_points === 0 ? "INICIO" : `${num(l.min_points)} PTS`}</span>
                    </div>
                    <p className="text-xs text-mute">{l.tagline}{current ? " · Tu nivel actual" : reached ? " · Alcanzado" : ""}</p>
                    {current && info.next && <div className="mt-3"><Progress value={info.progress} color={info.next.accent} /><p className="mt-1.5 text-xs text-mute">{num(info.missing)} pts para {info.next.name}</p></div>}
                  </div>
                  <div className={`hidden sm:block ${reached ? "" : "opacity-40 grayscale"}`}><LevelCardPreview level={l} /></div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </Reveal>

      <Reveal className="mt-12">
        <h2 className="mb-4 font-display text-3xl uppercase">Mis canjes</h2>
        {redemptions.length === 0 ? <Empty title="Aún no has canjeado recompensas" /> : (
          <div className="grid gap-3 sm:grid-cols-2">
            {redemptions.map((r) => (
              <div key={r.id} className={`panel flex items-center gap-4 p-4 ${r.status === "cancelled" ? "opacity-50" : ""}`}>
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/5 font-display text-xl text-red">◆</div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{r.reward_name}</p>
                  <p className="font-mono text-xs tracking-wider text-white/70">{r.code}</p>
                  <p className="font-mono text-[.6rem] text-mute">{fechaHora(r.created_at)} · -{num(r.points_spent)} pts</p>
                </div>
                {r.status === "pending" ? <span className="tag tag-red">Por recoger</span> : r.status === "validated" ? <span className="tag">Entregado</span> : <span className="tag tag-dark">Cancelado</span>}
              </div>
            ))}
          </div>
        )}
      </Reveal>
    </>
  );
}

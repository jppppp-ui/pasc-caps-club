import Link from "next/link";
import { requireCustomer } from "@/lib/auth";
import { query } from "@/lib/db";
import { getMe, visiblePromos, visibleRewards } from "@/lib/customer-view";
import { num, mxn, fechaHora, MOVEMENT_LABEL, ownPerks } from "@/lib/format";
import { MemberCard, LevelCardPreview } from "@/components/member-card";
import { Ring, Empty, Flash, SectionTitle, Progress, movementColor } from "@/components/ui";
import { LevelBadge } from "@/components/level-badge";
import { PromoCard, PromoHero } from "@/components/promo-card";
import { RewardCard, rewardState } from "@/components/reward-card";
import { Carousel, CountUp, Reveal } from "@/components/motion";
import { ILock } from "@/components/icons";

const ORDER = { ready: 0, progress: 1, level: 2, soldout: 3 } as const;

export default async function Inicio({ searchParams }: { searchParams: Promise<{ bienvenida?: string; ok?: string }> }) {
  const me = await requireCustomer();
  const sp = await searchParams;
  const { c, info, levels, settings } = await getMe(me.customer_id);
  const [rewards, promos, moves] = await Promise.all([
    visibleRewards(), visiblePromos(info.current.rank, 8),
    query<{ id: number; type: string; points: number; created_at: string; reason: string | null }>(
      "SELECT id, type, points, created_at, reason FROM point_movements WHERE customer_id=$1 ORDER BY created_at DESC LIMIT 5", [c.id]),
  ]);
  const rank = info.current.rank;
  const sorted = [...rewards].sort((a, b) => ORDER[rewardState(a, c.points_balance, rank)] - ORDER[rewardState(b, c.points_balance, rank)] || a.points_cost - b.points_cost);
  const readyCount = sorted.filter((r) => rewardState(r, c.points_balance, rank) === "ready").length;
  const next = sorted.find((r) => rewardState(r, c.points_balance, rank) === "progress");
  const first = c.full_name.split(" ")[0];
  const [hero, ...restPromos] = promos;
  const lvColor = rank === 1 ? "#f5f5f6" : info.current.accent;

  return (
    <>
      <Flash ok={sp.bienvenida ? "¡Bienvenido a PASC CAPS CLUB! Muestra tu tarjeta en tienda para sumar puntos." : sp.ok === "clave" ? "Contraseña actualizada" : undefined} />

      {/* ═══ HERO ═══ */}
      <section className="relative -mx-4 overflow-hidden px-4 pb-6 pt-2 sm:mx-0 sm:px-0">
        <span aria-hidden className="text-outline pointer-events-none absolute -right-4 top-0 select-none font-display text-[38vw] leading-[.8] opacity-60 sm:text-[16rem] lg:text-[20rem]"
          style={{ transform: "translateY(calc(var(--sy, 0) * .18px))" }}>{info.current.name}</span>
        <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_1.05fr]">
          <div className="order-1">
            <p className="eyebrow rise flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-red pulse-red" />Bienvenido al club</p>
            <h1 className="rise rise-1 mt-3 font-display text-[clamp(3.2rem,14vw,6.5rem)] uppercase leading-[.85]">
              Hola,<br /><span className="text-chrome">{first}</span>
            </h1>
            <div className="rise rise-2 mt-5 flex items-center gap-3">
              <LevelBadge level={info.current} size={40} glow />
              <div>
                <p className="font-mono text-[.6rem] uppercase tracking-[.25em] text-mute">Tu nivel</p>
                <p className={`font-display text-2xl tracking-[.14em] ${rank === 3 ? "text-gold" : ""}`} style={rank === 3 ? undefined : { color: lvColor }}>{info.current.name}</p>
              </div>
            </div>
          </div>

          <div className="order-2 lg:row-span-2">
            <div className="rise rise-2 mx-auto max-w-[480px]">
              <MemberCard name={c.full_name} code={c.code} level={info.current} points={c.points_balance} since={c.created_at} animate morph showQr={false} />
            </div>
            <div className="mt-4 flex justify-center">
              <Link href="/app/tarjeta" className="btn btn-ghost btn-sm">Mostrar mi QR en tienda →</Link>
            </div>
          </div>

          <div className="order-3 grid grid-cols-[auto_1fr] items-center gap-5 rise rise-3">
            <Ring value={info.progress} size={118} color={info.next?.accent ?? info.current.accent}>
              <p className="font-display text-3xl leading-none"><CountUp value={Math.round(info.progress * 100)} format="pct" /></p>
              <p className="font-mono text-[.5rem] tracking-[.2em] text-mute">NIVEL</p>
            </Ring>
            <div>
              {info.next ? (
                <>
                  <p className="text-sm text-white/70">Te faltan</p>
                  <p className="font-display text-4xl leading-none"><CountUp value={info.missing} /> <span className="text-lg text-mute">pts</span></p>
                  <p className="mt-1 text-sm">para <b style={{ color: info.next.accent }}>{info.next.name}</b></p>
                </>
              ) : (
                <><p className="font-display text-3xl uppercase text-red">Nivel máximo</p><p className="text-sm text-white/70">Estás en la cima del club.</p></>
              )}
              <div className="mt-3 flex gap-2">
                <span className="rounded-full border border-white/10 bg-white/[.04] px-3 py-1 font-mono text-[.62rem] tracking-wider">{num(c.purchases_count)} COMPRAS</span>
                <span className="rounded-full border border-white/10 bg-white/[.04] px-3 py-1 font-mono text-[.62rem] tracking-wider">{mxn(c.total_spent)}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══ Marquesina ═══ */}
      <div className="marquee -mx-4 my-8 border-y border-white/[.07] bg-white/[.015] py-3 sm:mx-0 sm:rounded-full sm:border-x">
        {[0, 1].map((k) => (
          <div key={k} aria-hidden={k === 1}>
            {["No es solamente comprar", "Es pertenecer", `${settings.points_per_block} pts por cada ${mxn(settings.money_per_point)}`, "PASC CAPS CLUB", `Nivel ${info.current.name}`].map((t, i) => (
              <span key={i} className="flex items-center gap-10 whitespace-nowrap font-display text-lg uppercase tracking-[.12em] text-white/70">{t}<span className="text-red">✦</span></span>
            ))}
          </div>
        ))}
      </div>

      {/* ═══ Próxima recompensa ═══ */}
      {next && (
        <Reveal>
          <Link href="/app/recompensas" data-spot className="panel panel-hover group mb-10 grid items-center gap-5 overflow-hidden p-5 sm:grid-cols-[auto_1fr_auto] sm:p-6">
            <div className="relative h-24 w-24 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-graphite to-ink">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {next.image_id ? <img src={`/api/images/${next.image_id}`} alt="" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" /> : <span className="grid h-full place-items-center font-display text-4xl text-red">◆</span>}
            </div>
            <div>
              <p className="eyebrow">Tu próxima recompensa</p>
              <p className="mt-1 font-display text-3xl uppercase leading-none">{next.name}</p>
              <div className="mt-3 max-w-md"><Progress value={c.points_balance / next.points_cost} /></div>
            </div>
            <p className="text-right"><span className="font-display text-5xl text-red text-glow-red"><CountUp value={next.points_cost - c.points_balance} /></span><br /><span className="font-mono text-[.6rem] tracking-[.2em] text-mute">PTS PARA DESBLOQUEAR</span></p>
          </Link>
        </Reveal>
      )}

      {/* ═══ Recompensas ═══ */}
      <section className="mb-12">
        <Reveal><SectionTitle eyebrow={readyCount ? `${readyCount} disponible${readyCount > 1 ? "s" : ""} para ti` : "Canjea tus puntos"} title="Recompensas" href="/app/recompensas" /></Reveal>
        {sorted.length === 0 ? <Empty title="Pronto habrá recompensas">Sigue sumando puntos con cada compra.</Empty> : (
          <Carousel label="Recompensas" itemClass="w-[78%] sm:w-[44%] lg:w-[30%]">
            {sorted.slice(0, 10).map((r) => <RewardCard key={r.id} r={r} balance={c.points_balance} rank={rank} levels={levels} />)}
          </Carousel>
        )}
      </section>

      {/* ═══ Promociones ═══ */}
      <section className="mb-12">
        <Reveal><SectionTitle eyebrow="Campaña activa" title="Promos de la semana" href="/app/promociones" /></Reveal>
        {!hero ? <Empty title="No hay promociones activas en este momento">Publicamos promociones nuevas cada semana.</Empty> : (
          <>
            <Reveal><PromoHero p={hero} level={levels.find((l) => l.rank === hero.min_level_rank)!} /></Reveal>
            {restPromos.length > 0 && (
              <div className="mt-5">
                <Carousel label="Más promociones" itemClass="w-[72%] sm:w-[40%] lg:w-[28%]">
                  {restPromos.map((p) => <PromoCard key={p.id} p={p} level={levels.find((l) => l.rank === p.min_level_rank)!} />)}
                </Carousel>
              </div>
            )}
          </>
        )}
      </section>

      {/* ═══ Beneficios + siguiente nivel ═══ */}
      <section className="mb-12 grid gap-4 lg:grid-cols-[1.25fr_1fr]">
        <Reveal className="h-full">
          <div className="panel relative h-full overflow-hidden p-6 sm:p-8">
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full blur-3xl" style={{ background: `${info.current.accent}33` }} />
            <p className="eyebrow">Tus beneficios</p>
            <p className={`mt-1 font-display text-4xl uppercase ${rank === 3 ? "text-gold" : ""}`} style={rank === 3 ? undefined : { color: lvColor }}>Nivel {info.current.name}</p>
            <ol className="mt-6 space-y-3">
              {info.current.benefits.map((b, i) => (
                <li key={b} className="flex items-center gap-4 border-b border-white/5 pb-3 last:border-0">
                  <span className="font-display text-2xl text-white/20">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-[.95rem]">{b}</span>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>
        {info.next ? (
          <Reveal delay={120} className="h-full">
            <div className="panel relative h-full overflow-hidden p-6">
              <p className="eyebrow">Siguiente nivel</p>
              <div className="relative mt-4">
                <div className="opacity-60 saturate-50"><LevelCardPreview level={info.next} /></div>
                <div className="absolute inset-0 grid place-items-center">
                  <span className="grid h-14 w-14 place-items-center rounded-full border border-white/20 bg-black/70 backdrop-blur"><ILock size={22} /></span>
                </div>
              </div>
              <p className="mt-4 text-sm text-white/70">Suma <b className="text-white">{num(info.missing)} pts</b> más y desbloquea:</p>
              <ul className="mt-2 space-y-1 text-sm">{ownPerks(info.next.benefits).slice(0, 3).map((b) => <li key={b} className="flex gap-2"><span style={{ color: info.next!.accent }}>◆</span>{b}</li>)}</ul>
            </div>
          </Reveal>
        ) : (
          <Reveal delay={120} className="h-full">
            <div className="panel grid h-full place-items-center p-8 text-center">
              <div><p className="font-display text-5xl uppercase text-red text-glow-red">Élite</p><p className="mt-2 text-sm text-white/70">Formas parte del nivel más exclusivo de PASC CAPS CLUB.</p></div>
            </div>
          </Reveal>
        )}
      </section>

      {/* ═══ Actividad ═══ */}
      <Reveal>
        <SectionTitle eyebrow="Tus movimientos" title="Actividad" href="/app/historial" linkText="Historial" />
        <div className="panel p-2 sm:p-3">
          {moves.length === 0 ? <p className="p-6 text-center text-sm text-mute">Aquí verás tus puntos en cuanto registremos tu primera compra.</p> : moves.map((m, i) => (
            <div key={m.id} className="rise flex items-center gap-4 rounded-2xl px-3 py-3 transition hover:bg-white/[.03]" style={{ ["--d" as string]: `${i * 60}ms` }}>
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 ${m.points >= 0 ? "bg-emerald-400/10 text-emerald-400" : "bg-red/10 text-red"}`}>{m.points >= 0 ? "＋" : "−"}</span>
              <div className="min-w-0 flex-1"><p className="text-sm font-bold">{MOVEMENT_LABEL[m.type]}</p><p className="truncate font-mono text-[.62rem] text-mute">{fechaHora(m.created_at)}{m.reason ? ` · ${m.reason}` : ""}</p></div>
              <span className={`font-display text-2xl ${movementColor(m.points)}`}>{m.points > 0 ? "+" : ""}{num(m.points)}</span>
            </div>
          ))}
        </div>
      </Reveal>
    </>
  );
}

import type { Level } from "@/lib/loyalty";
import type { RewardView } from "@/lib/customer-view";
import { num, fecha } from "@/lib/format";
import { Progress } from "./ui";
import { RedeemButton } from "./redeem";
import { ILock } from "./icons";
import { redeemAction } from "@/app/actions/customer";

export function rewardState(r: RewardView, balance: number, rank: number) {
  if (rank < r.min_level_rank) return "level" as const;
  if (r.stock !== null && r.stock <= 0) return "soldout" as const;
  if (balance >= r.points_cost) return "ready" as const;
  return "progress" as const;
}

/** Recompensa con tres estados claros: disponible, en progreso (faltan X pts) o bloqueada por nivel. */
export function RewardCard({ r, balance, rank, levels }: { r: RewardView; balance: number; rank: number; levels: Level[] }) {
  const req = levels.find((l) => l.rank === r.min_level_rank)!;
  const st = rewardState(r, balance, rank);
  const ready = st === "ready";
  return (
    <article data-spot className={`group relative h-full overflow-hidden rounded-[1.4rem] border bg-carbon transition duration-500 hover:-translate-y-1 ${ready ? "border-red/50 shadow-[0_20px_60px_-25px_rgba(255,31,45,.8)]" : "border-white/10 hover:border-white/20"}`}>
      {ready && <div className="pointer-events-none absolute inset-0 z-10 rounded-[1.4rem] ring-1 ring-red/40" style={{ animation: "pulse-red 2.6s infinite" }} />}
      <div className="relative aspect-[5/4] overflow-hidden">
        {r.image_id ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/images/${r.image_id}`} alt={r.name} loading="lazy" className={`h-full w-full object-cover transition duration-700 group-hover:scale-105 ${st === "level" ? "scale-110 blur-md grayscale" : ""}`} />
        ) : (
          <div className={`grid h-full place-items-center ${st === "level" ? "blur-[2px]" : ""}`} style={{ background: `radial-gradient(90% 80% at 50% 30%, ${ready ? "#ff1f2d55" : `${req.accent}33`}, transparent 60%), linear-gradient(160deg,#18181c,#060607)` }}>
            <span className={`font-display text-7xl ${ready ? "text-red text-glow-red" : "text-white/15"}`}>◆</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-carbon via-transparent to-transparent" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {ready && <span className="tag tag-red pop">Disponible</span>}
          {r.min_level_rank > 1 && <span className="tag tag-dark" style={{ color: req.accent }}>{req.name}{r.min_level_rank < 5 ? "+" : ""}</span>}
        </div>
        <span className="absolute right-3 top-3 rounded-full border border-white/15 bg-black/70 px-3 py-1 font-display text-lg backdrop-blur">{num(r.points_cost)}<span className="ml-1 font-mono text-[.55rem] text-mute">PTS</span></span>
        {st === "level" && (
          <div className="absolute inset-0 grid place-items-center bg-black/40 backdrop-blur-[2px]">
            <div className="text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-white/20 bg-black/60"><ILock size={20} /></span>
              <p className="mt-2 font-mono text-[.62rem] uppercase tracking-[.2em]">Se desbloquea en <b style={{ color: req.accent }}>{req.name}</b></p>
            </div>
          </div>
        )}
      </div>
      <div className="relative p-4 pt-2">
        <h3 className="font-display text-2xl uppercase leading-tight">{r.name}</h3>
        {r.description && <p className="mt-1 line-clamp-2 text-sm text-white/60">{r.description}</p>}
        <div className="mt-2 flex flex-wrap gap-x-3 font-mono text-[.6rem] uppercase tracking-wider text-mute">
          {r.ends_at && <span>Vence {fecha(r.ends_at + "T12:00")}</span>}
          {r.stock !== null && <span>{st === "soldout" ? "Agotada" : `Quedan ${num(r.stock)}`}</span>}
        </div>
        <div className="mt-4">
          {ready ? <RedeemButton action={redeemAction} rewardId={r.id} cost={r.points_cost} name={r.name} balance={balance} imageId={r.image_id} />
            : st === "progress" ? (
              <div>
                <div className="mb-2 flex items-baseline justify-between"><span className="text-sm">Te faltan <b className="font-display text-lg text-red">{num(r.points_cost - balance)}</b> pts</span><span className="font-mono text-[.6rem] text-mute">{Math.floor((balance / r.points_cost) * 100)}%</span></div>
                <Progress value={balance / r.points_cost} />
              </div>
            ) : st === "level" ? <p className="text-xs text-mute">Sube a {req.name} para poder canjearla.</p>
            : <p className="text-xs text-mute">Agotada por ahora.</p>}
        </div>
      </div>
    </article>
  );
}

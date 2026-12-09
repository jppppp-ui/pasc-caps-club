import type { Level } from "@/lib/loyalty";
import type { RewardView } from "@/lib/customer-view";
import { num, fecha } from "@/lib/format";
import { Progress } from "./ui";
import { RedeemButton } from "./redeem";
import { redeemAction } from "@/app/actions/customer";

export function RewardCard({ r, balance, rank, levels }: { r: RewardView; balance: number; rank: number; levels: Level[] }) {
  const req = levels.find((l) => l.rank === r.min_level_rank)!;
  const levelOk = rank >= r.min_level_rank;
  const soldOut = r.stock !== null && r.stock <= 0;
  const enough = balance >= r.points_cost;
  const can = levelOk && enough && !soldOut;
  return (
    <article className={`panel overflow-hidden ${can ? "border-red/30" : ""}`}>
      <div className="relative aspect-[16/10] bg-gradient-to-br from-graphite to-ink">
        {r.image_id ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/images/${r.image_id}`} alt={r.name} className={`h-full w-full object-cover ${levelOk ? "" : "grayscale"}`} />
        ) : <div className="grid h-full place-items-center font-display text-6xl text-white/[.07]">◆</div>}
        <span className="absolute right-3 top-3 rounded-full bg-black/75 px-3 py-1 font-display text-lg">{num(r.points_cost)} <span className="text-xs text-mute">PTS</span></span>
        {r.min_level_rank > 1 && <span className="badge absolute left-3 top-3 bg-black/75" style={{ color: req.accent, borderColor: `${req.accent}88` }}>{req.name}{r.min_level_rank < 5 ? "+" : ""}</span>}
        {!levelOk && <div className="absolute inset-0 grid place-items-center bg-black/55 text-sm font-semibold">🔒 Desbloquea en {req.name}</div>}
      </div>
      <div className="p-4">
        <h3 className="font-semibold">{r.name}</h3>
        {r.description && <p className="mt-1 text-sm text-mute">{r.description}</p>}
        <div className="mt-2 flex gap-3 text-xs text-mute">
          {r.ends_at && <span>Vence {fecha(r.ends_at + "T12:00")}</span>}
          {r.stock !== null && <span>{soldOut ? "Agotada" : `Quedan ${num(r.stock)}`}</span>}
        </div>
        {can ? <RedeemButton action={redeemAction} rewardId={r.id} cost={r.points_cost} name={r.name} /> : levelOk && !soldOut && (
          <div className="mt-4"><Progress value={balance / r.points_cost} /><p className="mt-1.5 text-xs text-mute">Te faltan {num(r.points_cost - balance)} puntos</p></div>
        )}
      </div>
    </article>
  );
}

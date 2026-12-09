import type { Level } from "@/lib/loyalty";
import { mxn, fecha, CATEGORY_LABEL } from "@/lib/format";

export type Promo = {
  id: string; title: string; description: string; image_id: string | null; old_price: number | null; promo_price: number | null;
  category: string; min_level_rank: number; starts_at: string; ends_at: string; active: boolean;
};

export function PromoCard({ p, level, children }: { p: Promo; level: Level; children?: React.ReactNode }) {
  const exclusive = p.min_level_rank > 1;
  const off = p.old_price && p.promo_price && p.old_price > p.promo_price ? Math.round((1 - p.promo_price / p.old_price) * 100) : null;
  return (
    <article className="panel panel-hover group overflow-hidden">
      <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-graphite to-ink">
        {p.image_id ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/images/${p.image_id}`} alt={p.title} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
        ) : <div className="grid h-full place-items-center font-display text-6xl uppercase text-white/[.06]">{CATEGORY_LABEL[p.category]}</div>}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
        <div className="absolute left-3 top-3 flex gap-1.5">
          {exclusive ? <span className="badge bg-black/70" style={{ color: level.accent, borderColor: `${level.accent}88` }}>Exclusiva {level.name}{p.min_level_rank < 5 ? "+" : ""}</span>
            : <span className="badge bg-black/70">Todos</span>}
          <span className="badge bg-black/70 text-white/70">{CATEGORY_LABEL[p.category]}</span>
        </div>
        {off !== null && <span className="absolute right-3 top-3 rounded-full bg-red px-3 py-1 font-display text-lg">-{off}%</span>}
      </div>
      <div className="p-4">
        <h3 className="font-display text-xl uppercase leading-tight">{p.title}</h3>
        {p.description && <p className="mt-1.5 text-sm text-white/65">{p.description}</p>}
        <div className="mt-3 flex items-end justify-between gap-2">
          <div className="flex items-baseline gap-2">
            {p.promo_price !== null && <span className="font-display text-2xl text-red">{mxn(p.promo_price)}</span>}
            {p.old_price !== null && <span className="text-sm text-mute line-through">{mxn(p.old_price)}</span>}
          </div>
          <span className="text-xs text-mute">Hasta {fecha(p.ends_at + "T12:00")}</span>
        </div>
        {children}
      </div>
    </article>
  );
}

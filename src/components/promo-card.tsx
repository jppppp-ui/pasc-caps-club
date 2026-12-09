import type { Level } from "@/lib/loyalty";
import { mxn, CATEGORY_LABEL, endsLabel } from "@/lib/format";

export type Promo = {
  id: string; title: string; description: string; image_id: string | null; old_price: number | null; promo_price: number | null;
  category: string; min_level_rank: number; starts_at: string; ends_at: string; active: boolean;
};

const off = (p: Promo) => (p.old_price && p.promo_price && p.old_price > p.promo_price ? Math.round((1 - p.promo_price / p.old_price) * 100) : null);
const exclusiveLabel = (p: Promo, level: Level) => (p.min_level_rank <= 1 ? null : p.min_level_rank >= 5 ? `SOLO ${level.name}` : `${level.name}+`);

function Visual({ p, level, big }: { p: Promo; level: Level; big?: boolean }) {
  if (p.image_id)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/api/images/${p.image_id}`} alt={p.title} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-[1.2s] ease-out group-hover:scale-[1.06]" />;
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: `radial-gradient(120% 80% at 80% 0%, ${level.accent}55, transparent 55%), linear-gradient(160deg, #18181c, #050506)` }}>
      <span className={`text-outline absolute -bottom-[6%] -left-[3%] font-display uppercase leading-none ${big ? "text-[10rem] sm:text-[16rem]" : "text-[7.5rem]"}`}>{CATEGORY_LABEL[p.category]}</span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-256.png" alt="" className={`absolute rounded-full opacity-90 drop-shadow-[0_20px_40px_rgba(0,0,0,.8)] transition duration-700 group-hover:rotate-[-8deg] group-hover:scale-105 ${big ? "left-6 top-6 w-[28%] max-w-[230px] sm:left-auto sm:right-[10%] sm:top-1/2 sm:w-[24%] sm:-translate-y-1/2" : "right-[8%] top-[11%] w-[30%] max-w-[160px]"}`} />
    </div>
  );
}

function Price({ p, big }: { p: Promo; big?: boolean }) {
  if (p.promo_price === null && p.old_price === null) return null;
  return (
    <div className="flex items-baseline gap-2.5">
      {p.promo_price !== null && <span className={`font-display text-red text-glow-red ${big ? "text-5xl sm:text-6xl" : "text-3xl"}`}>{mxn(p.promo_price)}</span>}
      {p.old_price !== null && <span className={`text-white/50 line-through ${big ? "text-lg" : "text-sm"}`}>{mxn(p.old_price)}</span>}
    </div>
  );
}

/** Póster de campaña (carruseles y cuadrículas). */
export function PromoCard({ p, level, children }: { p: Promo; level: Level; children?: React.ReactNode }) {
  const pct = off(p);
  const ex = exclusiveLabel(p, level);
  return (
    <article data-spot className="group relative overflow-hidden rounded-[1.4rem] border border-white/10 bg-carbon transition duration-500 hover:-translate-y-1 hover:border-white/25">
      <div className="relative aspect-[4/5] overflow-hidden">
        <Visual p={p} level={level} />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
        {ex && <span className="tape -right-10 top-6 rotate-[35deg] !px-12 !text-[.7rem]" style={{ background: level.rank === 1 ? "#f5f5f6" : level.accent, color: level.rank === 2 ? "#111" : "#fff" }}>{ex}</span>}
        <div className="absolute left-4 top-4 flex gap-1.5"><span className="tag tag-dark">{CATEGORY_LABEL[p.category]}</span></div>
        <div className="absolute inset-x-0 bottom-0 p-5">
          <p className="mb-2 font-mono text-[.6rem] uppercase tracking-[.25em] text-white/60">{endsLabel(p.ends_at)}</p>
          <h3 className="font-display text-3xl uppercase leading-[.92]">{p.title}</h3>
          {p.description && <p className="mt-2 line-clamp-2 text-sm text-white/70">{p.description}</p>}
          <div className="mt-3 flex items-end justify-between gap-3">
            <Price p={p} />
            {pct !== null && <span className="sticker h-14 w-14 shrink-0 text-lg">-{pct}%</span>}
          </div>
          {children}
        </div>
      </div>
    </article>
  );
}

/** Portada editorial de la promoción destacada. */
export function PromoHero({ p, level }: { p: Promo; level: Level }) {
  const pct = off(p);
  const ex = exclusiveLabel(p, level);
  return (
    <article className="group relative overflow-hidden rounded-[1.8rem] border border-white/10">
      <div className="relative aspect-[4/5] sm:aspect-[16/8]">
        <Visual p={p} level={level} big />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent sm:bg-gradient-to-r sm:from-black sm:via-black/60" />
        <div className="absolute inset-0 flex flex-col justify-end p-6 sm:max-w-[60%] sm:justify-center sm:p-10">
          <div className="mb-4 flex flex-wrap gap-2">
            <span className="tag tag-red">Drop de la semana</span>
            {ex && <span className="tag">{ex}</span>}
            <span className="tag tag-dark">{CATEGORY_LABEL[p.category]}</span>
          </div>
          <h3 className="font-display text-[clamp(2.6rem,9vw,5.5rem)] uppercase leading-[.86]">{p.title}</h3>
          {p.description && <p className="mt-3 max-w-md text-white/75">{p.description}</p>}
          <div className="mt-5 flex flex-wrap items-end gap-5"><Price p={p} big /><span className="font-mono text-[.65rem] uppercase tracking-[.25em] text-white/55">{endsLabel(p.ends_at)} · Pídela en tienda</span></div>
        </div>
        {pct !== null && <span className="sticker absolute right-5 top-5 h-20 w-20 text-2xl sm:right-10 sm:top-10 sm:h-28 sm:w-28 sm:text-4xl">-{pct}%</span>}
      </div>
    </article>
  );
}

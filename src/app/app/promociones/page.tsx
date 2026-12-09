import { requireCustomer } from "@/lib/auth";
import { getMe, visiblePromos } from "@/lib/customer-view";
import { CATEGORIES, CATEGORY_LABEL } from "@/lib/format";
import { Empty, PageHeader } from "@/components/ui";
import { PromoCard, PromoHero } from "@/components/promo-card";
import { Reveal, Segmented } from "@/components/motion";

export const metadata = { title: "Promos de la semana" };

export default async function Promos({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const me = await requireCustomer();
  const { cat } = await searchParams;
  const { info, levels } = await getMe(me.customer_id);
  const all = await visiblePromos(info.current.rank);
  const promos = cat ? all.filter((p) => p.category === cat) : all;
  const tabs = [{ href: "/app/promociones", label: "Todas" }, ...CATEGORIES.map((c) => ({ href: `/app/promociones?cat=${c}`, label: CATEGORY_LABEL[c] }))];
  const active = cat ? CATEGORIES.indexOf(cat as (typeof CATEGORIES)[number]) + 1 : 0;
  const [hero, ...rest] = promos;
  const lv = (r: number) => levels.find((l) => l.rank === r)!;
  return (
    <>
      <PageHeader eyebrow="Solo para miembros" title="Promos de la semana" big />
      <div className="mb-6 rise rise-2"><Segmented items={tabs} active={Math.max(0, active)} /></div>
      {promos.length === 0 ? <Empty title="No hay promociones activas aquí">Publicamos promociones nuevas cada semana.</Empty> : (
        <>
          <Reveal key={cat ?? "all"}><PromoHero p={hero} level={lv(hero.min_level_rank)} /></Reveal>
          {rest.length > 0 && (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((p, i) => <Reveal key={p.id} delay={(i % 3) * 90}><PromoCard p={p} level={lv(p.min_level_rank)} /></Reveal>)}
            </div>
          )}
        </>
      )}
    </>
  );
}

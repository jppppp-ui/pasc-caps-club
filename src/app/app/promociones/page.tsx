import { requireCustomer } from "@/lib/auth";
import { getMe, visiblePromos } from "@/lib/customer-view";
import { CATEGORIES, CATEGORY_LABEL } from "@/lib/format";
import { Empty } from "@/components/ui";
import { PromoCard } from "@/components/promo-card";
import Link from "next/link";

export const metadata = { title: "Promos de la semana" };

export default async function Promos({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const me = await requireCustomer();
  const { cat } = await searchParams;
  const { info, levels } = await getMe(me.customer_id);
  const all = await visiblePromos(info.current.rank);
  const promos = cat ? all.filter((p) => p.category === cat) : all;
  return (
    <>
      <div className="rise mb-6"><p className="eyebrow">Solo para miembros</p><h1 className="font-display text-4xl uppercase sm:text-5xl">Promos de la semana</h1></div>
      <div className="mb-5 flex flex-wrap gap-2">
        <Link href="/app/promociones" className={`btn btn-sm ${!cat ? "btn-white" : "btn-ghost"}`}>Todas</Link>
        {CATEGORIES.map((c) => <Link key={c} href={`/app/promociones?cat=${c}`} className={`btn btn-sm ${cat === c ? "btn-white" : "btn-ghost"}`}>{CATEGORY_LABEL[c]}</Link>)}
      </div>
      {promos.length === 0 ? <Empty title="No hay promociones activas en esta categoría">Vuelve pronto: publicamos promociones nuevas cada semana.</Empty> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{promos.map((p) => <PromoCard key={p.id} p={p} level={levels.find((l) => l.rank === p.min_level_rank)!} />)}</div>
      )}
    </>
  );
}
